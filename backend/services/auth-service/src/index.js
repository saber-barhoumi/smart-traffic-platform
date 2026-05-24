require('dotenv').config();
const express = require('express');
const { ApolloServer } = require('apollo-server-express');
const cors = require('cors');
const sequelize = require('./config/database');
const typeDefs = require('./graphql/schema');
const resolvers = require('./graphql/resolvers');
const User = require('./models/User');
const bcrypt = require('bcryptjs');
const logger = require('./utils/logger');
const { Umzug, SequelizeStorage } = require('umzug');

const app = express();
const PORT = process.env.PORT || 4001;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'auth-service', timestamp: new Date().toISOString() });
});

const { buildSubgraphSchema } = require('@apollo/subgraph');

async function runMigrations() {
  const umzug = new Umzug({
    migrations: { glob: 'src/migrations/*.js' },
    context: sequelize.getQueryInterface(),
    storage: new SequelizeStorage({ sequelize }),
    logger: console,
  });
  await umzug.up();
  logger.info('Auth migrations completed');
}

async function startServer() {
  const server = new ApolloServer({
    schema: buildSubgraphSchema([{ typeDefs, resolvers }]),
    context: ({ req }) => ({ authHeader: req.headers.authorization || '' }),
    introspection: process.env.NODE_ENV !== 'production',
    formatError: (error) => ({
      message: error.message,
      code: error.extensions?.code || 'INTERNAL_SERVER_ERROR',
      path: error.path
    })
  });

  await server.start();
  server.applyMiddleware({ app, path: '/graphql' });

  await sequelize.sync({ alter: true });
  await runMigrations();
  logger.info('Auth database synced');

  const adminExists = await User.findOne({ where: { role: 'ADMIN' } });
  if (!adminExists) {
    await User.create({
      email: 'admin@smarttraffic.tn',
      password: await bcrypt.hash('admin123', 12),
      firstName: 'Admin',
      lastName: 'System',
      role: 'ADMIN'
    });
    logger.info('Default admin created: admin@smarttraffic.tn / admin123');
  }

  app.listen(PORT, () => {
    logger.info(`Auth Service running on http://localhost:${PORT}`);
    logger.info(`GraphQL endpoint: http://localhost:${PORT}/graphql`);
  });
}

startServer().catch(err => logger.error('Auth startup failed', { error: err.message }));
