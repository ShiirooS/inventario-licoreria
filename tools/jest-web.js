const path = require('node:path');

module.exports = {
  ...require('../jest.preset.js'),
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: [path.join(__dirname, 'jest-dom.ts')],
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        diagnostics: false,
        tsconfig: {
          jsx: 'react-jsx',
          module: 'CommonJS',
          moduleResolution: 'Node',
          esModuleInterop: true,
          isolatedModules: true,
          target: 'ES2022',
        },
      },
    ],
  },
};
