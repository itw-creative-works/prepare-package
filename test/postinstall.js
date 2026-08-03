const assert = require('assert');
const os = require('os');
const path = require('path');
const jetpack = require('fs-jetpack');

const preparePackage = require('../dist/index.js');

// Build a throwaway consumer package, optionally opted in via a preparePackage block
function createFixture(name, preparePackageConfig) {
  const cwd = path.join(os.tmpdir(), `prepare-package-test-${name}-${Date.now()}`);

  const packageJSON = {
    name: `fixture-${name}`,
    version: '1.0.0',
  };

  if (preparePackageConfig) {
    packageJSON.preparePackage = preparePackageConfig;
  }

  jetpack.write(path.join(cwd, 'package.json'), `${JSON.stringify(packageJSON, null, 2)}\n`);
  jetpack.write(path.join(cwd, 'src', 'index.js'), 'module.exports = {};\n');

  return cwd;
}

/*
 * ============
 *  Test Cases
 * ============
 */
describe('postinstall', () => {

  it('leaves a package.json without a preparePackage block untouched', async () => {
    const cwd = createFixture('no-opt-in', null);
    const packageJSONPath = path.join(cwd, 'package.json');
    const before = jetpack.read(packageJSONPath);

    try {
      await preparePackage({ cwd: cwd, purge: false, isPostInstall: true });

      assert.equal(jetpack.read(packageJSONPath), before);
      assert.equal(jetpack.exists(path.join(cwd, 'dist')), false);
    } finally {
      jetpack.remove(cwd);
    }
  });

  it('still prepares a package.json with a preparePackage block', async () => {
    const cwd = createFixture('opted-in', {
      input: 'src',
      output: 'dist',
    });

    try {
      await preparePackage({ cwd: cwd, purge: false, isPostInstall: true });

      assert.equal(jetpack.exists(path.join(cwd, 'dist', 'index.js')), 'file');
    } finally {
      jetpack.remove(cwd);
    }
  });

});
