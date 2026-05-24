const Redis = require('ioredis');
const crypto = require('crypto');
const axios = require('axios');
const logger = require('./logger');

let redis = null;
try {
  redis = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
    maxRetriesPerRequest: 3,
    retryStrategy(times) {
      if (times > 3) return null;
      return Math.min(times * 200, 2000);
    }
  });
  redis.on('error', (err) => logger.warn('Redis connection error', { error: err.message }));
} catch (e) {
  logger.warn('Redis not available, auth caching disabled');
}

const TOKEN_CACHE_TTL = 300; // 5 minutes

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

async function verifyTokenCached(authHeader) {
  if (!authHeader) throw new Error('Authentification requise');

  const token = authHeader.replace('Bearer ', '');
  const cacheKey = `auth:user:${hashToken(token)}`;

  // Try cache first
  if (redis) {
    try {
      const cached = await redis.get(cacheKey);
      if (cached) return JSON.parse(cached);
    } catch (e) {
      logger.warn('Redis get failed', { error: e.message });
    }
  }

  // Fallback to HTTP call to auth-service
  try {
    const response = await axios.post(
      `${process.env.AUTH_SERVICE_URL || 'http://localhost:4001'}/graphql`,
      { query: 'query { me { id email role firstName lastName } }' },
      { headers: { Authorization: authHeader } }
    );
    if (response.data.errors) throw new Error(response.data.errors[0].message);
    const user = response.data.data.me;

    // Cache the result
    if (redis) {
      try {
        await redis.setex(cacheKey, TOKEN_CACHE_TTL, JSON.stringify(user));
      } catch (e) {
        logger.warn('Redis setex failed', { error: e.message });
      }
    }

    return user;
  } catch (error) {
    throw new Error('Token invalide');
  }
}

module.exports = { verifyTokenCached };
