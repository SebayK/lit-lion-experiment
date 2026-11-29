# Webpack 5 `splitChunks`, Bundle Analysis, Local/Dev Config & `rstackjs/agent-skills` Patterns (Research for GitHub Copilot Custom Instructions)

This document captures primary-source findings on the skill architecture of `rstackjs/agent-skills`, Webpack 5 `optimization.splitChunks` and long-term caching, bundle/build analysis tooling (`stats`, `webpack-bundle-analyzer`, Rsdoctor), local/development build performance (`webpack-dev-server` v5, persistent filesystem caching, `devtool`), and GitHub Copilot's `.github/instructions/*.instructions.md` specification. It is intended as the factual foundation for authoring `.github/instructions/*.instructions.md` files and/or diagnostic skills.

---

## 1. `rstackjs/agent-skills` Architecture & Diagnostic Skill Patterns

[`rstackjs/agent-skills`](https://github.com/rstackjs/agent-skills) is an official collection of vendor-neutral Agent Skills (packaged in the `SKILL.md` format) for the Rstack toolchain (Rspack, Rsbuild, Rslib, Rspress, Rsdoctor, Rstest, Rslint) ([`rstackjs/agent-skills`](https://github.com/rstackjs/agent-skills); [Rspack docs](https://rspack.rs/)).

### 1.1 Repository Structure, Installation & Verified Skills

* **Directory layout:** Skills live under `skills/<skill-name>/SKILL.md` (with optional supporting directories such as `scripts/` or `references/`) ([`rstackjs/agent-skills`](https://github.com/rstackjs/agent-skills)).
* **Installation channels:** Individual skills can be installed via `npx skills add rstackjs/agent-skills --skill <skill-name>`, via npm/pnpm (`pnpm add -D @rstackjs/skills`), or as a plugin marketplace (`claude plugin marketplace add rstackjs/agent-skills` / `claude plugin install rstack@rstack`) ([`rstackjs/agent-skills`](https://github.com/rstackjs/agent-skills); [Rslib docs](https://rslib.dev/)).
* **Skills verified from repository and official Rstack ecosystem references:**
  * **Rspack:** `rspack-best-practices`, `rspack-split-chunks`, `rspack-v2-upgrade`, `rspack-debugging`, `rspack-tracing` ([`rstackjs/agent-skills`](https://github.com/rstackjs/agent-skills)).
  * **Rsbuild:** `rsbuild-best-practices`, `rsbuild-v2-upgrade`, `migrate-to-rsbuild`, `storybook-rsbuild` ([`rstackjs/agent-skills`](https://github.com/rstackjs/agent-skills); [Rsbuild docs](https://rsbuild.rs/)).
  * **Rslib:** `rslib-best-practices`, `rslib-modern-package`, `migrate-to-rslib` ([Rslib docs](https://rslib.dev/)).
  * **Rsdoctor:** `rsdoctor-analysis` (also referenced in some repo listings/indexes as `rsdoctor-bundle-analysis`), plus Rsdoctor v1-to-v2 migration guidance ([`rstackjs/agent-skills`](https://github.com/rstackjs/agent-skills); [Rsdoctor docs](https://rsdoctor.rs/)).
  * *Verification note:* Because a complete raw directory listing of `skills/` in `rstackjs/agent-skills` was not directly retrievable in full via search snippets, additional skill folder names for Rspress, Rstest, and Rslint are mentioned as categories in repo docs without an exhaustive verified folder list.

### 1.2 Pattern of `rspack-split-chunks` and `rsdoctor-analysis`

Rather than dumping static config snippets, `rstackjs/agent-skills` structures optimization and debugging skills as an actionable diagnostic pipeline:

1. **Symptom -> Diagnostics -> Root Cause -> Config Fix (`rspack-split-chunks`):**
   * **Symptoms:** Duplicate modules / vendor bloat across chunks; route over-fetching / oversized initial chunks; cache invalidation thrashing when a small app file changes; exceeding parallel request limits or chunk size thresholds ([`rstackjs/agent-skills`](https://github.com/rstackjs/agent-skills)).
   * **Diagnostics:** Inspect bundle composition with Rsdoctor (`rsdoctor-data.json`) or emit compiler stats (`--profile --json=stats.json`), and verify whether custom `cacheGroups.*.test` predicates match intended module paths ([`rstackjs/agent-skills`](https://github.com/rstackjs/agent-skills); [Rspack `splitChunks`](https://rspack.rs/)).
   * **Decision Tree by Architecture Target:**
     * *Web App / SPA:* Set `chunks: 'all'` (retaining default cache groups) and isolate unusually heavy dependencies (e.g., rich-text/code editors, charting libs) into dedicated `cacheGroups` with explicit `test` and higher `priority` ([Rspack `splitChunks`](https://rspack.rs/)).
     * *Module Federation Provider:* Prefer `chunks: 'async'` (or avoid aggressive initial splitting that alters remote entry graphs) ([`rstackjs/agent-skills`](https://github.com/rstackjs/agent-skills)).
     * *Node.js / SSR:* Single-entry SSR uses minimal async-only splitting (`chunks: 'async'`, `minSize: 0` without default vendor fragmentation); multi-entry SSR uses `chunks: 'all'` with `minSize: 0` to deduplicate across server entries ([Rsbuild docs](https://rsbuild.rs/)).
   * **Encoded Anti-Patterns:**
     * *Windows path separator trap:* Writing `/node_modules/` instead of `/[\\/]node_modules[\\/]/`, which silently fails on Windows backslashes ([Rspack `splitChunks`](https://rspack.rs/)).
     * *Over-splitting (micro-chunk explosion):* Splitting every npm package into its own file destroys HTTP/caching efficiency and increases manifest/runtime overhead.
     * *Name collisions:* Setting a cache group `name` equal to an existing `entry` name, which removes/collides with the entry chunk ([Webpack `SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/); [Rspack `splitChunks`](https://rspack.rs/)).
     * *Leaving `chunks: 'async'` on SPAs:* Preventing initial vendor/common deduplication ([Rspack `splitChunks`](https://rspack.rs/)).
2. **Evidence-Driven Bundle Inspection (`rsdoctor-analysis`):**
   * Consumes structured local build artifacts (`rsdoctor-data.json` generated in Rsdoctor `brief` mode) via `@rsdoctor/agent-cli` or `@rsdoctor/mcp-server` to query chunk graphs, module sizes, duplicate packages, side-effect-heavy modules, and loader timings before recommending config edits ([Rsdoctor docs](https://rsdoctor.rs/); [`rstackjs/agent-skills`](https://github.com/rstackjs/agent-skills)).

---

## 2. Webpack 5 `optimization.splitChunks` & Long-Term Caching

Primary sources: [`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/), [Code Splitting Guide](https://webpack.js.org/guides/code-splitting/), [Caching Guide](https://webpack.js.org/guides/caching/), [Tree Shaking Guide](https://webpack.js.org/guides/tree-shaking/), and [Webpack `lib/config/defaults.js`](https://github.com/webpack/webpack/blob/main/lib/config/defaults.js).

### 2.1 Verified Webpack 5 `optimization.splitChunks` Defaults

In Webpack 5, several defaults changed significantly from Webpack 4 (`minSize` changed from `30000` to `20000`, request limits rose from `3`/`5` to `30` for HTTP/2, `vendors` was renamed `defaultVendors`, and `minRemainingSize` / `enforceSizeThreshold` / `minSizeReduction` were added) ([`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/); [Webpack `defaults.js`](https://github.com/webpack/webpack/blob/main/lib/config/defaults.js)):

| Option | Webpack 5 Default (`production`) | Non-production / Notes | Primary Source |
| --- | --- | --- | --- |
| `chunks` | `'async'` | `'async'` \| `'initial'` \| `'all'` \| `(chunk) => boolean` | [`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/) |
| `minSize` | `20000` (20 KB pre-minify) | `10000` in `development` mode | [Webpack `defaults.js`](https://github.com/webpack/webpack/blob/main/lib/config/defaults.js) |
| `minRemainingSize` | Matches `minSize` (`20000`) | `0` in non-production modes; prevents tiny leftover chunks after splitting | [Webpack `defaults.js`](https://github.com/webpack/webpack/blob/main/lib/config/defaults.js) |
| `minSizeReduction` | `0` | Minimum total size reduction (bytes) required to justify a split | [Webpack `defaults.js`](https://github.com/webpack/webpack/blob/main/lib/config/defaults.js) |
| `minChunks` | `1` | Minimum number of chunks sharing a module before splitting | [`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/) |
| `maxAsyncRequests` | `30` | `Infinity` in `development` mode | [Webpack `defaults.js`](https://github.com/webpack/webpack/blob/main/lib/config/defaults.js) |
| `maxInitialRequests` | `30` | `Infinity` in `development` mode | [Webpack `defaults.js`](https://github.com/webpack/webpack/blob/main/lib/config/defaults.js) |
| `enforceSizeThreshold` | `50000` (50 KB) | `30000` in `development`; forces split ignoring `minRemainingSize`, `maxAsyncRequests`, `maxInitialRequests`, `minChunks` | [`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/); [Webpack `defaults.js`](https://github.com/webpack/webpack/blob/main/lib/config/defaults.js) |
| `maxSize` / `maxAsyncSize` / `maxInitialSize` | `0` | Soft ceiling to subdivide chunks larger than threshold (respecting `minSize`) | [`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/) |
| `automaticNameDelimiter` | `'~'` | Delimiter for auto-generated chunk names | [`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/); [Webpack `defaults.js`](https://github.com/webpack/webpack/blob/main/lib/config/defaults.js) |
| `usedExports` | Inherits `optimization.usedExports` (`true` in `production`) | Coordinates export-usage analysis with chunk splitting | [`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/); [Tree Shaking](https://webpack.js.org/guides/tree-shaking/) |
| `cacheGroups.defaultVendors` | `{ test: /[\\/]node_modules[\\/]/, priority: -10, reuseExistingChunk: true }` | Replaces Webpack 4 `vendors`; disable with `defaultVendors: false` | [`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/) |
| `cacheGroups.default` | `{ minChunks: 2, priority: -20, reuseExistingChunk: true }` | Shared app-code fallback; disable with `default: false` | [`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/) |

### 2.2 `chunks` Filter Trade-Offs

* **`'async'` (default):** Only optimizes dynamically imported chunks (`import(...)`). Leaves initial entry chunks untouched so static HTML `<script>` tags do not change automatically ([`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/)).
* **`'initial'`:** Only splits modules from initial entry chunks; async chunks keep their own copies unless also shared via `'all'`.
* **`'all'`:** Optimizes and shares modules across both initial and async chunks ([`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/)). Recommended for most applications when HTML generation (`html-webpack-plugin` or asset manifests) automatically injects all initial chunks.
* **Function filter `(chunk) => boolean`:** Excludes specific entries (e.g., `chunk.name !== 'polyfills'` or excluding dedicated worker/legacy entries) from splitting ([`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/)).

### 2.3 `cacheGroups` Options, CSS Extraction & Common Pitfalls

Key `cacheGroups.<group>` options ([`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/)):

* **`test`**: RegExp, string, or `(module, { chunkGraph }) => boolean`. Always match cross-platform separators via `[\\/]` (e.g., `/[\\/]node_modules[\\/]/`).
* **`priority`**: Custom groups default to `0`, overriding `defaultVendors` (`-10`) and `default` (`-20`). Higher numbers win when a module matches multiple groups.
* **`reuseExistingChunk`**: Default `true`; reuses an already-split chunk containing the exact modules rather than creating a duplicate chunk.
* **`enforce`**: Default `false`; ignores `minSize`, `minChunks`, `maxAsyncRequests`, and `maxInitialRequests` for that group.
* **`name` vs. `idHint`**:
  * `name: false` (default in Webpack 5 production) avoids tying chunk names to parent chunk names, preventing cache-busting renames when unrelated chunks change ([`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/)).
  * Providing a static string `name` (e.g., `name: 'vendors'`) merges **all** matching modules into one single chunk; if paired with `chunks: 'all'`, modules only used in async routes are merged into that shared `vendors` chunk rather than staying lazy-loaded unless scoped or split separately ([`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/)). Assigning a `name` that matches an entry point removes the entry point ([`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/)).
  * `idHint` supplies a readable prefix/hint for chunk ID generation without forcing all matches into a single monolithic named chunk ([`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/)).
* **`filename`**: Overrides output filename template for chunks in that group; **only permitted for initial chunks** ([`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/)).
* **CSS extraction (`mini-css-extract-plugin`):** Combine `MiniCssExtractPlugin.loader` with a dedicated cache group using `type: 'css/mini-extract'`, `chunks: 'all'`, and `enforce: true` to consolidate styles into a single CSS chunk (note: when using Webpack's native `experiments.css`, built-in CSS modules obey `splitChunks` without `mini-css-extract-plugin`) ([`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/)).

### 2.4 Long-Term Caching, Runtime/ID Stability & Tree Shaking

* **`optimization.runtimeChunk`:** Extracts Webpack's runtime and chunk manifest from entry bundles so editing an app or async module does not change the `[contenthash]` of untouched vendor chunks ([Caching Guide](https://webpack.js.org/guides/caching/)).
  * Use `'single'` when multiple entry points may execute on the **same HTML page**; using `true` or `'multiple'` creates separate runtime instances per entry, isolating module state and breaking shared singletons ([Caching Guide](https://webpack.js.org/guides/caching/); [`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/)).
* **Deterministic IDs:** `optimization.moduleIds: 'deterministic'` and `optimization.chunkIds: 'deterministic'` (enabled by default in `production` mode) compute stable short numeric/hash IDs instead of sequential `'natural'` IDs that shift whenever an import is added or removed ([Caching Guide](https://webpack.js.org/guides/caching/)).
* **Content hashing:** Pair with `output.filename: '[name].[contenthash].js'` and `output.chunkFilename: '[name].[contenthash].chunk.js'` (plus `output.clean: true`) ([Caching Guide](https://webpack.js.org/guides/caching/)).
* **Tree shaking interaction (`usedExports` & `sideEffects`):**
  * `package.json` `"sideEffects": false` (or an array of side-effectful globs such as `["*.css"]`) lets Webpack skip entire unused module subtrees during bundling ([Tree Shaking Guide](https://webpack.js.org/guides/tree-shaking/)).
  * `optimization.usedExports` (default `true` in `production`) marks unused exports for dead-code elimination by the minifier, and `splitChunks.usedExports` uses this export-usage information when deciding how modules are split and deduplicated ([Tree Shaking Guide](https://webpack.js.org/guides/tree-shaking/); [`SplitChunksPlugin`](https://webpack.js.org/plugins/split-chunks-plugin/)).

---

## 3. Webpack Bundle & Build Analysis Tooling

### 3.1 Compiler Stats JSON & CLI Profiling

Primary source: [Webpack `stats` Configuration](https://webpack.js.org/configuration/stats/).

* **Generating stats:** Run `npx webpack --profile --json=stats.json` (or `compilation-stats.json`). `--json=<file>` writes machine-readable JSON instead of console text, while `--profile` records per-module timing data (factory/build timings) ([Webpack `stats`](https://webpack.js.org/configuration/stats/)).
* **Key `stats` fields for bundle triage:**

| Option | Default (`toJson()`) | Diagnostic Purpose | Primary Source |
| --- | --- | --- | --- |
| `stats.reasons` | `true` | Explains **why** each module entered the graph (importing parent & request) | [Webpack `stats`](https://webpack.js.org/configuration/stats/) |
| `stats.chunkModules` | `true` | Lists built modules nested inside each chunk | [Webpack `stats`](https://webpack.js.org/configuration/stats/) |
| `stats.orphanModules` | `false` | Reveals modules compiled but absent from final chunks (e.g., concatenated/tree-shaken) | [Webpack `stats`](https://webpack.js.org/configuration/stats/) |
| `stats.assets` | `true` | Lists emitted output assets and sizes | [Webpack `stats`](https://webpack.js.org/configuration/stats/) |
| `stats.entrypoints` | `true` (`'auto'` in `toString()`) | Maps entry points to their initial chunk bundles | [Webpack `stats`](https://webpack.js.org/configuration/stats/) |

### 3.2 `webpack-bundle-analyzer`

Primary source: [`webpack-contrib/webpack-bundle-analyzer`](https://github.com/webpack-contrib/webpack-bundle-analyzer).

* **Core `BundleAnalyzerPlugin` options:**
  * `analyzerMode`: `'server'` (default interactive HTTP UI) | `'static'` (standalone HTML report) | `'json'` (JSON report) | `'disabled'` (suppress UI, e.g., when only writing stats in CI).
  * `generateStatsFile` (default `false`) and `statsFilename` (default `'stats.json'`): emit the raw Webpack stats JSON alongside or without the HTML report.
  * `defaultSizes`: `'parsed'` (default) | `'stat'` | `'gzip'` | `'brotli'` | `'zstd'`.
* **Size metric distinction:**
  * **`stat`**: Input source size *before* bundling, tree shaking, or minification.
  * **`parsed`**: Emitted size *after* bundling and minification (actual JS parsed/executed by the browser).
  * **`gzip` / `brotli` / `zstd`**: Compressed network transfer size ([`webpack-bundle-analyzer`](https://github.com/webpack-contrib/webpack-bundle-analyzer)).
* **Diagnostic workflow:** Use the treemap to spot oversized vendor modules, duplicate libraries bundled into multiple chunks (candidate for `splitChunks.chunks: 'all'` or `resolve.alias`), and large libraries loaded synchronously in initial chunks (candidate for dynamic `import()`).

### 3.3 Rsdoctor (`@rsdoctor/webpack-plugin`)

Primary source: [Rsdoctor Docs](https://rsdoctor.rs/).

* **Setup in Webpack 5:** Gate `@rsdoctor/webpack-plugin` behind an env flag (e.g., `process.env.RSDOCTOR && new RsdoctorWebpackPlugin(...)`) so normal builds pay zero overhead ([Rsdoctor Docs](https://rsdoctor.rs/)).
* **Duplicate package detection:** Built-in `duplicate-package` linter rule flags multiple versions of the same package (configurable `checkVersion: 'major' | 'minor'` and `ignore` allowlist) and provides **"Show Relations"** dependency reference chains showing exact import locations ([Rsdoctor Docs](https://rsdoctor.rs/)).
* **Bundle diff:** Compare baseline vs. current build manifests via `npx rsdoctor bundle-diff --baseline=... --current=... --html --output=result.html` (or `--json` for CI PR bots via `rsdoctor-action`) ([Rsdoctor Docs](https://rsdoctor.rs/)).
* **Loader timing analysis:** Tracks per-loader inputs/outputs and **estimated** execution times (estimated rather than exact wall-clock because loaders execute across parallel/async event-loop queues) to pinpoint slow transforms (`ts-loader`, `babel-loader`, `css-loader`) ([Rsdoctor Docs](https://rsdoctor.rs/)).
* **Headless / AI agent mode:** Configure `output: { mode: 'brief', options: { type: ['json'] } }` to emit `rsdoctor-data.json` (with `jsonOptions.sections.chunkGraph`), which can be queried programmatically via `@rsdoctor/agent-cli` or `@rsdoctor/mcp-server` ([Rsdoctor Docs](https://rsdoctor.rs/)).

---

## 4. Local & Development Configuration Best Practices

Primary sources: [Build Performance Guide](https://webpack.js.org/guides/build-performance/), [Cache Configuration](https://webpack.js.org/configuration/cache/), [Devtool Configuration](https://webpack.js.org/configuration/devtool/), [Watch Configuration](https://webpack.js.org/configuration/watch/), [DevServer Configuration](https://webpack.js.org/configuration/dev-server/), and [`webpack-dev-server` v5 Migration Guide](https://github.com/webpack/webpack-dev-server/blob/master/migration-v5.md).

### 4.1 Persistent Filesystem Cache

```js
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);

export default {
  cache: {
    type: 'filesystem',
    buildDependencies: {
      config: [__filename], // invalidates cache when webpack config or its imports change
    },
  },
};
```

Webpack automatically tracks itself and loaders as build dependencies; adding `config: [__filename]` ensures config edits invalidate stale caches ([Cache Configuration](https://webpack.js.org/configuration/cache/)).

### 4.2 `devtool` Selection (Dev vs. Prod)

* **Development (`eval-cheap-module-source-map`):** Wraps modules in `eval()` for fast incremental module caching during rebuilds, omits column mappings (`cheap`), and preserves original source maps from transpilers/loaders (`module`) ([Devtool Configuration](https://webpack.js.org/configuration/devtool/)). Avoid `source-map` in dev because it cannot cache per-module maps efficiently.
* **Production (`source-map` or `hidden-source-map`):** Emits full line-and-column external `.map` files without polluting bundle `eval` wrappers ([Devtool Configuration](https://webpack.js.org/configuration/devtool/)).

### 4.3 Avoiding Production Overhead in Development

* **Skip production-only tooling in dev:** Omit JS/CSS minifiers and avoid `[contenthash]` in `output.filename` (use `[name].js` locally so incremental hashing doesn't invalidate caching) ([Build Performance](https://webpack.js.org/guides/build-performance/)).
* **Disable costly dev graph optimizations when prioritizing rebuild speed:**
  * `output.pathinfo: false` (default is `true` in `development`; disabling saves comment-generation overhead) ([Build Performance](https://webpack.js.org/guides/build-performance/)).
  * `optimization.removeAvailableModules: false`, `optimization.removeEmptyChunks: false`, and `optimization.splitChunks: false` (or minimal splitting) when fast incremental rebuilds outweigh bundle size locally ([Build Performance](https://webpack.js.org/guides/build-performance/)).
* **`optimization.runtimeChunk` in dev/HMR:** The Build Performance guide ("Minimal Entry Chunk") recommends `optimization.runtimeChunk: true` so HMR invalidations only re-emit a tiny entry/runtime chunk rather than the full entry bundle ([Build Performance](https://webpack.js.org/guides/build-performance/)). **Caveat for multi-entry pages:** if multiple entry points load on the same HTML page, use `runtimeChunk: 'single'` instead of `true`/`'multiple'` so entries share one runtime and do not duplicate module instances or break HMR/singletons ([Caching Guide](https://webpack.js.org/guides/caching/)).
* **Scope loaders tightly:** Always set `include` (e.g., `include: path.resolve(__dirname, 'src')`) on expensive rules such as Babel/TS loaders so `node_modules` are skipped ([Build Performance](https://webpack.js.org/guides/build-performance/)).

### 4.4 `watchOptions` & `webpack-dev-server` v5

* **`watchOptions`:**
  * `ignored: /node_modules/` (or glob array) reduces file-watcher memory/CPU overhead ([Watch Configuration](https://webpack.js.org/configuration/watch/)).
  * `aggregateTimeout: 300` (default `300` ms) batches rapid saves into one rebuild ([Watch Configuration](https://webpack.js.org/configuration/watch/)).
  * `poll: false` (default `false`; set e.g. `1000` ms only in NFS/VM/Docker environments where native FS events fail, as polling increases CPU/I/O) ([Watch Configuration](https://webpack.js.org/configuration/watch/)).
* **`webpack-dev-server` v5 (`devServer`):**
  * `hot: true` is enabled by default in v5 ([DevServer Configuration](https://webpack.js.org/configuration/dev-server/)).
  * `static: { directory: ... }` replaces legacy `contentBase` (`static: false` disables static file serving) ([DevServer Configuration](https://webpack.js.org/configuration/dev-server/)).
  * `historyApiFallback: true` (or `{ rewrites: [...] }`) serves `index.html` on 404s for client-side SPA routers ([DevServer Configuration](https://webpack.js.org/configuration/dev-server/)).
  * **`proxy` breaking change in v5:** `devServer.proxy` **only accepts an array** of rule objects (`[{ context: ['/api'], target: 'http://localhost:3000', changeOrigin: true }]`); the v4 object-map syntax was removed and `bypass` was deprecated in favor of `router` and `context` ([`webpack-dev-server` v5 Migration Guide](https://github.com/webpack/webpack-dev-server/blob/master/migration-v5.md); [DevServer Configuration](https://webpack.js.org/configuration/dev-server/)).

---

## 5. GitHub Copilot Instructions Specification (Metadata Rules for Authoring)

Primary sources: [Adding repository custom instructions for GitHub Copilot](https://docs.github.com/en/copilot/customizing-copilot/adding-repository-custom-instructions-for-github-copilot) and [Custom instructions for GitHub Copilot](https://docs.github.com/en/copilot/customizing-copilot/custom-instructions-for-github-copilot).

* **`.github/copilot-instructions.md`:** Repository-wide instructions applied across all Copilot interactions; no YAML frontmatter required. Keep concise (repo architecture, build/test commands, global guardrails).
* **`.github/instructions/<name>.instructions.md`:** Path-specific instructions with YAML frontmatter:
  * `applyTo` *(required for automatic path matching)*: Glob or comma-separated globs (e.g., `applyTo: "**/webpack*.js,**/webpack*.mjs,**/webpack*.ts"`).
  * `description` *(optional)*: Concise summary of scope.
  * `excludeAgent` *(optional)*: `"code-review"` or `"cloud-agent"` / `"coding-agent"`; omit to apply to all supported agents.
* **Precedence & merging:** Matching `.instructions.md` files are combined **alongside** `.github/copilot-instructions.md` (priority order: Personal > Path-specific `.instructions.md` > Repo-wide `copilot-instructions.md` > Organization).
* **`.instructions.md` vs. `SKILL.md` split:** Put always-on configuration rules and anti-patterns (e.g., Webpack 5 `splitChunks` defaults, `devServer.proxy` v5 array syntax, `cache` / `devtool` rules) in `.github/instructions/webpack.instructions.md`, and reserve `SKILL.md` (under `.agents/skills/`) for interactive multi-step diagnostic workflows (e.g., running `--profile --json` / `webpack-bundle-analyzer` / Rsdoctor to triage chunk bloat, modeled after `rstackjs/agent-skills`).
