const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const jetpack = require('fs-jetpack');

const LIBRARY = path.join(__dirname, '..', 'dist', 'index.js');

// Build a throwaway consumer package holding the given extra files
function createFixture(name, packageJSON, files) {
  const cwd = path.join(os.tmpdir(), `prepare-package-test-${name}-${Date.now()}`);

  jetpack.write(path.join(cwd, 'package.json'), {
    name: `fixture-${name}`,
    version: '1.0.0',
    main: 'dist/index.js',
    preparePackage: {
      input: 'src',
      output: 'dist',
    },
    ...packageJSON,
  });

  jetpack.write(path.join(cwd, 'src', 'index.js'), 'module.exports = {};\n');

  files.forEach((file) => jetpack.write(path.join(cwd, file), 'KEY="value"\n'));

  // npm 10 runs the package's own `prepare` script while it lists the files, so the tool has to be found there
  jetpack.dir(path.join(cwd, 'node_modules'));
  fs.symlinkSync(path.join(__dirname, '..'), path.join(cwd, 'node_modules', 'prepare-package'), 'junction');

  return cwd;
}

// Run prepare the way `npm publish` does: a child process whose own environment names the command
function preparePublish(cwd) {
  return spawnSync(process.execPath, ['-e', `require(${JSON.stringify(LIBRARY)})({ purge: false })`], {
    cwd: cwd,
    encoding: 'utf8',
    env: { ...process.env, npm_command: 'publish' },
  });
}

describe('publish', () => {

  it('keeps every .env file when the package holds none of them', () => {
    const files = ['.env', '.env.local', '.env.development', 'config/.env.production'];
    const cwd = createFixture('keeps-env', { files: ['dist'] }, files);

    try {
      const result = preparePublish(cwd);

      assert.equal(result.status, 0, result.stderr);
      files.forEach((file) => assert.equal(jetpack.read(path.join(cwd, file)), 'KEY="value"\n', file));
    } finally {
      jetpack.remove(cwd);
    }
  });

  it('still removes the files a system or a tool leaves behind', () => {
    const cwd = createFixture('removes-junk', { files: ['dist'] }, ['firebase-debug.log', 'src/.DS_Store']);

    try {
      const result = preparePublish(cwd);

      assert.equal(result.status, 0, result.stderr);
      assert.equal(jetpack.exists(path.join(cwd, 'firebase-debug.log')), false);
      assert.equal(jetpack.exists(path.join(cwd, 'src/.DS_Store')), false);
    } finally {
      jetpack.remove(cwd);
    }
  });

  it('stops when `files` lets a .env file in, until the line it names is added', () => {
    const cwd = createFixture('files', { files: ['dist'] }, ['src/.env']);
    const packageJSONPath = path.join(cwd, 'package.json');

    try {
      const stopped = preparePublish(cwd);

      assert.notEqual(stopped.status, 0);
      assert.match(stopped.stderr, /Publishing blocked/);
      assert.ok(stopped.stderr.includes('dist/.env: add "!dist/.env" to `files` in package.json'), stopped.stderr);
      assert.equal(jetpack.exists(path.join(cwd, 'src/.env')), 'file');

      jetpack.write(packageJSONPath, { ...jetpack.read(packageJSONPath, 'json'), files: ['dist', '!dist/.env'] });

      const passed = preparePublish(cwd);

      assert.equal(passed.status, 0, passed.stderr);
    } finally {
      jetpack.remove(cwd);
    }
  });

  it('stops for every .env.<name> file, not for a few names', () => {
    const cwd = createFixture('every-name', { files: ['dist'] }, ['src/.env.staging', 'src/.env.production.local']);

    try {
      const stopped = preparePublish(cwd);

      assert.notEqual(stopped.status, 0);
      assert.match(stopped.stderr, /Publishing blocked/);
      assert.ok(stopped.stderr.includes('dist/.env.staging: '), stopped.stderr);
      assert.ok(stopped.stderr.includes('dist/.env.production.local: '), stopped.stderr);
    } finally {
      jetpack.remove(cwd);
    }
  });

  it('lets the .env files that are made to be shared through', () => {
    const files = ['src/.env.example', 'src/.env.sample', 'src/.env.template'];
    const cwd = createFixture('shared-names', { files: ['dist'] }, files);

    try {
      const result = preparePublish(cwd);

      assert.equal(result.status, 0, result.stderr);
    } finally {
      jetpack.remove(cwd);
    }
  });

  it('says to take the entry out when `files` names the .env file itself', () => {
    const cwd = createFixture('named-entry', { files: ['dist', './.env'] }, ['.env']);
    const packageJSONPath = path.join(cwd, 'package.json');

    try {
      const stopped = preparePublish(cwd);

      assert.notEqual(stopped.status, 0);
      assert.ok(stopped.stderr.includes('.env: take "./.env" out of `files` in package.json'), stopped.stderr);

      jetpack.write(packageJSONPath, { ...jetpack.read(packageJSONPath, 'json'), files: ['dist'] });

      const passed = preparePublish(cwd);

      assert.equal(passed.status, 0, passed.stderr);
    } finally {
      jetpack.remove(cwd);
    }
  });

  ['.npmignore', '.gitignore'].forEach((ignoreFile) => {
    it(`stops when ${ignoreFile} lets a .env file in, until the line it names is added`, () => {
      const cwd = createFixture(`ignore${ignoreFile}`, {}, ['.env.local']);

      jetpack.write(path.join(cwd, ignoreFile), 'logs\n');

      try {
        const stopped = preparePublish(cwd);

        assert.notEqual(stopped.status, 0);
        assert.match(stopped.stderr, /Publishing blocked/);
        assert.ok(stopped.stderr.includes(`.env.local: add /.env.local to ${ignoreFile}`), stopped.stderr);
        assert.equal(jetpack.exists(path.join(cwd, '.env.local')), 'file');

        jetpack.append(path.join(cwd, ignoreFile), '/.env.local\n');

        const passed = preparePublish(cwd);

        assert.equal(passed.status, 0, passed.stderr);
      } finally {
        jetpack.remove(cwd);
      }
    });
  });

});
