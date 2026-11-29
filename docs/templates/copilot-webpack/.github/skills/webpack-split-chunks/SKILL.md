---
name: webpack-split-chunks
description: "Diagnose and tune Webpack 5 splitChunks, bundle size, duplicate packages, Module Federation chunk boundaries, and local dev rebuild speed using stats.json, webpack-bundle-analyzer, and Statoscope. Use when analyzing Webpack stats, reducing initial bundle size, splitting vendor chunks, fixing Module Federation shared/eager errors, or speeding up local babel-loader builds."
---

# Webpack 5 `splitChunks` & Bundle Diagnostics

Diagnose Webpack 5 chunk splitting, bundle bloat, and local build bottlenecks **from measured build artifacts** rather than guessing from config files alone.

## Step 1: Measure Before Editing

Gather real build evidence before proposing any `splitChunks`, `cacheGroups`, or loader change:

1. Generate Webpack stats with timing data (if no fresh `stats.json` exists):
   ```bash
   npx webpack --mode production --profile --json=stats.json
   ```
   For multi-config builds (`--config`), pass the target production or dev config explicitly.
2. Run the bundled summary script so raw multi-megabyte JSON does not flood context:
   ```bash
   node .github/skills/webpack-split-chunks/scripts/analyze-stats.mjs stats.json
   ```
   Pass `--entry <name>` to inspect a specific entrypoint or `--top 20` to widen module/chunk output.
3. For visual treemaps, compressed (`gzip`/`brotli`) vs. `parsed` sizes, or branch-to-branch PR diffs (`Statoscope`), consult [`references/statoscope-and-wba.md`](references/statoscope-and-wba.md).

**Completion criterion:** Do not edit Webpack config until you have observed exact entrypoint initial sizes, top chunks, duplicate npm packages (with chunk lists), and `reasons` chains for the offending modules.

## Step 2: Classify Architecture & Symptom

### Architecture Decision Tree

1. **Standard SPA (`html-webpack-plugin` or asset manifest injects initial chunks):**
   - Set `optimization.splitChunks.chunks: 'all'` (Webpack 5 defaults to `'async'`).
   - Keep `name: false` (or use `idHint`) so lazy modules stay out of initial bundles.
   - Isolate route-specific heavy libraries (charts, rich-text editors, PDF tools) into dedicated higher-priority `cacheGroups` (`priority > 0`, `chunks: 'async'` if only used lazily).
2. **Multi-entry on one HTML page:**
   - Add `optimization.runtimeChunk: 'single'` so entries share one runtime registry and singleton module instances.
3. **Module Federation (Host or Remote):**
   - Read [`references/module-federation.md`](references/module-federation.md) before modifying `splitChunks`, `runtimeChunk`, or `shared`.

### Symptom → Root Cause → Targeted Fix

| Symptom in `analyze-stats.mjs` / Analyzer | Root Cause | Targeted Config or Code Fix |
| --- | --- | --- |
| Same npm package appears in initial + multiple async chunks | `splitChunks.chunks` left at `'async'`, or module size `< minSize` (`20000` bytes) | Set `chunks: 'all'` for SPA; adjust `minSize` only if tiny shared modules warrant an extra request |
| One package appears twice under different paths/versions (e.g. `lodash@4.17.20` and `4.17.21`) | Nested `node_modules` resolution or mismatched semver ranges | Deduplicate in lockfile (`npm dedupe` / package overrides) or pin via `resolve.alias`; `splitChunks` alone cannot merge two distinct paths |
| Lazy route library pulled into `vendors` initial bundle | Static string `name: 'vendors'` paired with `chunks: 'all'` forces all `node_modules` into one initial chunk | Replace `name: 'vendors'` with `name: false` or `idHint: 'vendors'`, or add a higher-priority `chunks: 'async'` cache group for the heavy library |
| `defaultVendors` rule never matches on Windows | `/node_modules/` regex missing `\` separator | Use `/[\\/]node_modules[\\/]/` |
| Entry point disappears or fails to load | Cache group `name` equals an `entry` name | Rename the cache group or use `idHint` instead of `name` |
| Vendor `[contenthash]` changes on every app edit | Missing `runtimeChunk` or non-deterministic IDs | Set `optimization.runtimeChunk: 'single'` (or `true` for single entry) and keep `moduleIds: 'deterministic'` + `chunkIds: 'deterministic'` |
| `Shared module is not available for eager consumption` | Entry imports an MF `shared` module synchronously without an async boundary | Split entry into `index.js` -> `import('./bootstrap')`; reserve `eager: true` only for tiny critical modules |
| Unused library exports survive into bundles | `@babel/preset-env` compiling ESM to CommonJS, or missing `sideEffects` | Preserve ESM (`modules: false`) in Babel config and keep `optimization.usedExports: true` |
| Slow local rebuilds / high CPU in dev | Prod `splitChunks`/minifier/`contenthash` active in dev, `devtool: 'source-map'`, or unscoped `babel-loader` | Enable `cache: { type: 'filesystem', buildDependencies: { config: [__filename] } }`, set `devtool: 'eval-cheap-module-source-map'`, `optimization.splitChunks: false` (or minimal), `removeAvailableModules: false`, `pathinfo: false`, and scope `babel-loader` with `include` + `cacheDirectory: true, cacheCompression: false` |

## Step 3: Apply Fix & Re-Verify

1. Apply the minimal change to the Webpack config (or `bootstrap.js` boundary for Module Federation).
2. Re-run the production build + `analyze-stats.mjs` (and dev server / HMR smoke check if local config changed):
   ```bash
   npx webpack --mode production --profile --json=stats.json
   node .github/skills/webpack-split-chunks/scripts/analyze-stats.mjs stats.json
   ```
3. Report **before vs. after** measurements: initial entrypoint byte delta, eliminated duplicate packages, and confirmation that lazy chunks remain out of initial entrypoints.

**Completion criterion:** Every targeted symptom from Step 1 is verified resolved in the post-edit `analyze-stats.mjs` output (or `Statoscope` diff), with no new duplicate chunks or entry regressions.
