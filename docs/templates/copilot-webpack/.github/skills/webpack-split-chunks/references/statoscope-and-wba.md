# `webpack-bundle-analyzer` & Optional `Statoscope` Diagnostics

Load this reference when `analyze-stats.mjs` alone is not enough — specifically for treemap size inspection (`parsed` vs. `gzip`), cross-branch PR diffs, or automated CI bundle budgets.

## 1. `webpack-bundle-analyzer` (Size Semantics & Headless Mode)

Use `BundleAnalyzerPlugin` when you need a treemap or compressed size breakdown (`gzip` / `brotli` / `zstd`):

- **Size metrics:**
  - `stat`: Pre-bundle, pre-minification source size. Overstates bundled cost when tree shaking removes unused exports.
  - `parsed`: Emitted JS size *after* bundling, tree shaking, and minification (default). Reflects actual browser parse/eval cost.
  - `gzip` / `brotli` / `zstd`: Compressed network transfer size.
- **Automation-friendly options:**
  ```js
  new BundleAnalyzerPlugin({
    analyzerMode: process.env.CI ? 'json' : 'static',
    openAnalyzer: false,
    generateStatsFile: true,
    statsFilename: 'stats.json',
    defaultSizes: 'gzip',
  });
  ```
  If you already generated `stats.json` via `webpack --profile --json=stats.json`, inspect it offline without modifying config:
  ```bash
  npx webpack-bundle-analyzer stats.json dist/
  ```

## 2. Optional Tier 2: `Statoscope` (`@statoscope/webpack-plugin` & `@statoscope/cli`)

Adopt Statoscope when you need **branch-vs-branch bundle diffs**, full package-duplication graphs, or **CI regression gates**:

- **Generate Statoscope report in Webpack 5 (gated behind env var):**
  ```js
  import StatoscopeWebpackPlugin from '@statoscope/webpack-plugin';

  const plugins = [
    process.env.STATOSCOPE &&
      new StatoscopeWebpackPlugin({
        name: 'spa-app',
        saveStatsTo: 'statoscope-stats.json',
        open: false,
      }),
  ].filter(Boolean);
  ```
- **Compare two builds (`main` baseline vs. current branch):**
  - Open both `stats.json` files side-by-side locally via `@statoscope/cli` or in [statoscope.tech](https://statoscope.tech) to inspect added/removed modules, entrypoint download deltas, and duplicate packages.
- **CI validation rules (`@statoscope/cli`):**
  - `diff-entry-download-size-limits`: Fail when an entrypoint's download size grows past a threshold vs. the baseline stats file.
  - `diff-build-time-limits`: Catch build-time regressions between baseline and PR stats.
  - `diff-deprecated-modules`: Flag newly introduced imports of banned/legacy packages.
