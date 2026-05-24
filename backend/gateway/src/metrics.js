const client = require('prom-client');
client.collectDefaultMetrics({ prefix: 'smart_traffic_' });

const httpDuration = new client.Histogram({
  name: 'graphql_request_duration_seconds',
  help: 'GraphQL request duration',
  labelNames: ['operation', 'status'],
  buckets: [0.1, 0.3, 0.5, 1, 2, 5]
});

const activeConnections = new client.Gauge({
  name: 'graphql_active_connections',
  help: 'Active WebSocket connections'
});

module.exports = { client, httpDuration, activeConnections };
