'use strict';

module.exports = {
  async up({ context: queryInterface }) {
    // Tables are managed by sequelize.sync({ alter: true })
  },
  async down({ context: queryInterface }) {
    // no-op for initial schema
  }
};
