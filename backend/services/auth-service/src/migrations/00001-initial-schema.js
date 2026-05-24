'use strict';

module.exports = {
  async up({ context: queryInterface }) {
    // Tables are managed by sequelize.sync({ alter: true })
    // This migration file serves as a versioned record
    // Future schema changes should be added as new migration files
  },
  async down({ context: queryInterface }) {
    // no-op for initial schema
  }
};
