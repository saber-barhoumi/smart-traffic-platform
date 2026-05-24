const { verifyTokenCached } = require('../utils/authCache');

const authMiddleware = async (req) => {
  const authHeader = req.headers.authorization;
  return await verifyTokenCached(authHeader);
};

module.exports = { authMiddleware };
