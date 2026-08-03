const assert = require('assert');
const os = require('os');
const path = require('path');
const jetpack = require('fs-jetpack');

const preparePackage = require('../dist/index.js');

// Command that always exits non-zero
const FAILING_COMMAND = 'node -e "process.exit(1)"';

// Build a throwaway consumer package that runs a failing `after` hook
function createFixture(name, hooks) {
  const cwd = path.join(os.tmpdir(), `prepare-package-test-${name}-${Date.now()}`);

  jetpack.write(path.join(cwd, 'package.json'), {
    name: `fixture-${name}`,
    version: '1.0.0',
    main: 'dist/index.js',
    preparePackage: {
      input: 'src',
      output: 'dist',
      hooks: hooks,
    },
  });

  jetpack.write(path.join(cwd, 'src', 'index.js'), 'module.exports = {};\n');

  return cwd;
}

/*
 * ============
 *  Test Cases
 * ============
 */
describe('hooks.afterBlocking', () => {

  it('throws when the after hook fails and afterBlocking is true', async () => {
    const cwd = createFixture('blocking', {
      after: FAILING_COMMAND,
      afterBlocking: true,
    });

    try {
      await preparePackage({ cwd: cwd, purge: false });
      throw new Error('Expected prepare to reject');
    } catch (e) {
      assert.match(e.message, /Command exited with code 1/);
    } finally {
      jetpack.remove(cwd);
    }
  });

  it('warns and continues when the after hook fails and afterBlocking is unset', async () => {
    const cwd = createFixture('non-blocking', {
      after: FAILING_COMMAND,
    });

    try {
      await preparePackage({ cwd: cwd, purge: false });

      // The copy step still completed
      assert.equal(jetpack.exists(path.join(cwd, 'dist', 'index.js')), 'file');
    } finally {
      jetpack.remove(cwd);
    }
  });

});
