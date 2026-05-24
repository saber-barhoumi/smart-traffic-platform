require('dotenv').config();
const express = require('express');
const { ApolloServer } = require('apollo-server-express');
const cors = require('cors');
const sequelize = require('./config/database');
const typeDefs = require('./graphql/schema');
const resolvers = require('./graphql/resolvers');
const logger = require('./utils/logger');
const { Umzug, SequelizeStorage } = require('umzug');

const app = express();
const PORT = process.env.PORT || 4004;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'OK', service: 'incident-service' });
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
  logger.info('Incident migrations completed');
}

async function startServer() {
  const server = new ApolloServer({
    schema: buildSubgraphSchema([{ typeDefs, resolvers }]),
    context: ({ req }) => ({ req }),
    introspection: process.env.NODE_ENV !== 'production',
    formatError: (error) => ({
      message: error.message,
      code: error.extensions?.code || 'INTERNAL_SERVER_ERROR'
    })
  });

  await server.start();
  server.applyMiddleware({ app, path: '/graphql' });

  await sequelize.sync({ alter: true });
  await runMigrations();
  logger.info('Incident database synced');

  app.listen(PORT, () => {
    logger.info(`Incident Service running on http://localhost:${PORT}`);
    logger.info(`GraphQL endpoint: http://localhost:${PORT}/graphql`);
  });
}

startServer().catch(err => logger.error('Incident startup failed', { error: err.message }));
