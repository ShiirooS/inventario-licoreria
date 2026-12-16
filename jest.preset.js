const path = require('node:path');

const src = (dir) => path.join(__dirname, 'libs', dir, 'src', '$1');

module.exports = {
  moduleNameMapper: {
    '^@licoreria/contracts/(.*)$': src('shared/contracts'),
    '^@licoreria/(core|hooks|ui-primitives|ui-compounds|ui-blocks|features)/(.*)$': path.join(
      __dirname,
      'libs/web/$1/src/$2',
    ),
    '\\.css$': path.join(__dirname, 'tools', 'style-stub.js'),
  },
  clearMocks: true,
};
