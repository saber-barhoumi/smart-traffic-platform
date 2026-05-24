'use strict';

module.exports = {
  async up({ context: queryInterface }) {
    // Tables are managed by sequelize.sync({ alter: true })
    // This migration file serves as a versioned record
  },
  async down({ context: queryInterface }) {
    // no-op for initial schema
  }
};
