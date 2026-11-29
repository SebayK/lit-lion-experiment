# Module Federation `splitChunks`, `runtimeChunk` & `shared` Patterns

Load this reference when configuring or debugging Webpack 5 `ModuleFederationPlugin` hosts or remotes.

## 1. Async Bootstrap Boundary (Default Pattern)

Module Federation initializes its `shareScope` asynchronously before resolving shared modules. Importing a shared dependency synchronously in the entry file triggers:

`Uncaught Error: Shared module is not available for eager consumption`

**Preferred fix (preserves lazy sharing):**

```js
// src/index.js (entry)
import('./bootstrap');
```

```js
// src/bootstrap.js
import { appInit } from './app.js';
appInit();
```

Use `eager: true` inside `ModuleFederationPlugin({ shared: ... })` **only** when an async boundary is impossible, because `eager: true` bundles the dependency directly into the initial chunk and downloads it upfront.

## 2. Separating `splitChunks` from MF `shared`

- **Local vs. federated scope:** `optimization.splitChunks` optimizes chunks *inside one build*; `ModuleFederationPlugin.shared` negotiates versions across *host and remotes* at runtime (`singleton: true`, `strictVersion`, `requiredVersion`).
- **Protect `remoteEntry`:** Never merge a remote's `remoteEntry.js` into shared `splitChunks` groups. Filter explicitly when using `chunks: 'all'` on a remote:
  ```js
  optimization: {
    splitChunks: {
      chunks(chunk) {
        return chunk.name !== 'remoteEntry';
      },
    },
  }
  ```

## 3. `runtimeChunk` Caveats in Module Federation

- **Remote builds:** Avoid `optimization.runtimeChunk: 'single'` on federation remotes unless container initialization hoisting is explicitly tested; splitting the runtime out of `remoteEntry` can cause `failed to init external` when loaded by a host.
- **Host builds:** When a host uses `runtimeChunk: 'single'` with multiple entries or eager shared modules, verify the generated `remoteEntry` / external container initialization hoists cleanly into the shared runtime chunk.

## 4. `webpack-dev-server` v5 Checklist for MF

- Remotes must expose stable `output.publicPath` (e.g., `'auto'` or explicit dev URL `http://localhost:3001/`) so federated async chunks resolve back to the remote origin instead of the host origin.
- Enable CORS headers on remote dev servers (`devServer.headers: { 'Access-Control-Allow-Origin': '*' }` locally only) when host and remote run on different local ports.
