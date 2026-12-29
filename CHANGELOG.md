# CHANGELOG

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## Changelog Categories

- `BREAKING` for breaking changes.
- `Added` for new features.
- `Changed` for changes in existing functionality.
- `Deprecated` for soon-to-be removed features.
- `Removed` for now removed features.
- `Fixed` for any bug fixes.
- `Security` in case of vulnerabilities.

---
## [Unreleased]

### Fixed
- [#1](https://github.com/itw-creative-works/prepare-package/issues/1) - A publish no longer deletes your `.env` files. It stops when the package would hold one, and names the file and the line that keeps it out.

## [2.3.0] - 2026-12-28

### Changed
- (no issue) - Needs `wonderful-fetch` 2.0.8 or newer, which no longer brings the install counter `itwcw-package-analytics`.

### Fixed
- (no issue) - A fresh clone installs before its `dist/` is built.

---

## [2.2.1] - 2026-08-03
### Fixed
- (no issue) — Postinstall no longer initializes a `package.json` that has no `preparePackage` block. It runs from npm's `INIT_CWD`, so a transitive install could scaffold an uninvolved project root (scripts, config block, `main`); non-opted-in roots are now left byte-unchanged.
## [2.2.0] - 2026-08-03
### Added
- (no issue) — `hooks.afterBlocking` config: set it to `true` to make `after` hook failures throw and abort the prepare flow. Defaults to `false`, so existing consumers keep the warn-and-continue behavior.

---
## [2.1.0] - 2026-04-10
### Added
- `hooks.before` and `hooks.after` config — run arbitrary shell commands before or after the copy/bundle step. Commands can be a single string or an array of strings. `before` hook failures block the prepare flow; `after` hook failures warn and continue. Hooks are skipped in watch mode and during postinstall.

---
## [2.0.8] - 2026-04-07
### Changed
- Bumped `esbuild` dependency from ^0.27.4 to ^0.28.0
- Bumped `wonderful-fetch` dependency from ^2.0.4 to ^2.0.5

---
## [2.0.7] - 2026-03-15
### Changed
- Removed `.default` from `wonderful-fetch` require() since Node.js v22+ handles ESM default exports natively
- Bumped `wonderful-fetch` dependency from ^2.0.1 to ^2.0.4
- Added documentation for CJS default export footer configuration in README

---
## [2.0.6] - 2026-03-15
### Added
- Default CJS footer that unwraps `export default` so `require()` returns the function/class directly instead of `{ default: fn }`
- Configurable via `preparePackage.build.cjs.footer` for custom override

---
## [2.0.3] - 2026-03-14
### Fixed
- esbuild watch mode not detecting file changes due to onLoad plugin intercepting file loading
- Added `watchFiles` to one-shot build's onLoad plugin for proper dependency tracking
- Debounced rebuild logging across format contexts in watch mode

---
## [2.0.0] - 2026-03-14
### Added
- Bundle mode (`type: "bundle"`) using esbuild for ESM, CJS, and IIFE multi-format builds
- Interactive CLI (`npx pp` / `npx prepare-package`) for project setup
- Watch mode support for bundle type via esbuild context API
- `preparePackage.build` config for formats, entry, target, platform, external, sourcemap, and IIFE options
- CLAUDE.md project documentation

### Changed
- Upgraded chalk to ^5.6.2 (ESM)
- Upgraded chokidar to ^5.0.0 (ESM)
- Upgraded mocha to ^11.7.5
- Added esbuild ^0.27.4 as a dependency
- Rewrote README.md with full configuration reference for both modes

---
## [1.0.0] - 2024-06-19
### Added
- Initial release of the project 🚀
