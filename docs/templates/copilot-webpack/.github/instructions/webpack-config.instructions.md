---
description: "Webpack 5 optimization.splitChunks, long-term caching, local dev performance with babel-loader, webpack-dev-server v5, and Module Federation guardrails"
applyTo: "**/webpack*.js,**/webpack*.mjs,**/webpack*.cjs,**/webpack*.ts,**/webpack*.mts,**/webpack*.cts,**/webpack/**/*.js,**/webpack/**/*.mjs,**/webpack/**/*.ts"
---

# Webpack 5 Configuration Standards

Author and refactor Webpack 5 configurations with explicit separation between **production bundle splitting** and **fast local development**.

## 1. `optimization.splitChunks` & Long-Term Caching (Production)

- **SPA baseline (`chunks: 'all'`):** Prefer `chunks: 'all'` over Webpack's default `'async'` for SPAs whose HTML plugin (`html-webpack-plugin`) or asset manifest injects initial chunks automatically, so shared modules deduplicate across both initial and async chunks.
- **Keep Webpack 5 chunk naming decoupled (`idHint`, not monolithic `name`):**
  - Keep `name: false` (Webpack 5 default) or use `idHint` (e.g., `idHint: 'vendors'`) on custom `cacheGroups` so unrelated chunks are not merged into one synchronous bundle and parent renames do not bust caches.
  - Reserve static string `name` only for an intentionally consolidated chunk (such as a single CSS chunk), and ensure a cache group `name` never matches an existing `entry` name.
- **Cross-platform `cacheGroups` predicates:** Always match `node_modules` with `/[\\/]node_modules[\\/]/` (both `/` and `\`). Give custom cache groups explicit `priority` (`> 0` to beat `defaultVendors` at `-10` and `default` at `-20`) and keep `reuseExistingChunk: true`.
- **Isolate heavy optional libraries cleanly:** Extract large dependencies used only on specific routes (charts, rich-text editors, PDF/crypto libs) into higher-priority `cacheGroups` without forcing them into an initial `vendors` bundle; keep `chunks: 'async'` on groups meant to load strictly on demand.
- **CSS extraction:** When using `mini-css-extract-plugin`, consolidate styles via a dedicated cache group (`type: 'css/mini-extract'`, `chunks: 'all'`, `enforce: true`).
- **Deterministic IDs & runtime separation:**
  - Keep `optimization.moduleIds: 'deterministic'` and `optimization.chunkIds: 'deterministic'` (production defaults) paired with `[contenthash]` filenames (`output.filename`, `output.chunkFilename`) and `output.clean: true`.
  - When multiple entry points execute on the **same HTML page**, set `optimization.runtimeChunk: 'single'` so entries share one module registry; use `true` / `'multiple'` only for strictly separate HTML pages.
- **Tree shaking synergy:** Keep `optimization.usedExports: true` (production default) and preserve ES modules in Babel so `splitChunks.usedExports` and dead-code elimination operate on static `import`/`export` graphs.

## 2. Module Federation Guardrails

- **Separate `splitChunks` from MF `shared`:** Let `ModuleFederationPlugin` `shared` (`singleton`, `requiredVersion`) govern cross-app dependencies rather than forcing shared federation packages into conflicting custom `splitChunks` groups.
- **Protect `remoteEntry`:** Exclude federation remote entries (`chunks: (chunk) => chunk.name !== 'remoteEntry'`) from aggressive `splitChunks` merging, and avoid `optimization.runtimeChunk: 'single'` on remote builds unless container initialization hoisting is explicitly verified.
- **Async boundary over `eager: true`:** Prefer an async `import('./bootstrap')` boundary in entry files rather than setting `eager: true` on large `shared` dependencies, which pulls them into the initial payload.

## 3. Local Development Performance & `babel-loader`

Keep local rebuilds **tight** by disabling production-only graph work and enabling persistent caching:

- **Persistent filesystem cache:** Configure `cache: { type: 'filesystem', buildDependencies: { config: [__filename] } }` (using `fileURLToPath(import.meta.url)` in ESM configs) so config edits invalidate stale caches automatically.
- **Fast source maps:** Use `devtool: 'eval-cheap-module-source-map'` in development (preserves Babel source maps with fast per-module `eval` caching) and `devtool: 'source-map'` or `'hidden-source-map'` in production.
- **Skip production overhead in development:**
  - Omit JS/CSS minifiers and `[contenthash]` in `output.filename` (use `[name].js` locally).
  - Set `output.pathinfo: false`, `optimization.removeAvailableModules: false`, `optimization.removeEmptyChunks: false`, and `optimization.splitChunks: false` (or minimal defaults) when optimizing local rebuild speed.
  - Use `optimization.runtimeChunk: true` in single-entry dev builds for minimal HMR entry re-emission (or `'single'` if multiple entries share one dev page).
- **`babel-loader` rules:**
  - Scope tightly with `include` (e.g., `path.resolve(__dirname, 'src')`) and `exclude: /node_modules/`.
  - Enable `cacheDirectory: true` with `cacheCompression: false` to skip per-file gzip CPU overhead during cold/non-persistent builds.
  - Ensure `@babel/preset-env` preserves ES modules (`modules: false`, or rely on `babel-loader`'s `supportsStaticESM` caller without overriding to `'commonjs'`).
- **Native file watching:** Set `watchOptions: { ignored: /node_modules/, aggregateTimeout: 300 }` and keep `poll: false` (native FS watchers).

## 4. `webpack-dev-server` v5

- **Defaults & static serving:** `hot: true` is the default in v5; use `static: { directory: ... }` (replacing legacy `contentBase`) and `historyApiFallback: true` for SPA client routing.
- **Array-only `proxy` syntax:** Always write `devServer.proxy` as an array of rule objects (`[{ context: ['/api'], target: 'http://localhost:3000', changeOrigin: true }]`); object-map `proxy` configs and `bypass` are removed/deprecated in v5 (use `context` and `router`).
