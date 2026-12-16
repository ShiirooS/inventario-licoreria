module.exports = {
  ...require('./jest.config.js'),
  displayName: 'api-e2e',
  roots: ['<rootDir>/test'],
  testRegex: '\\.e2e-spec\\.ts$',
  testTimeout: 30000,
};
