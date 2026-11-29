# Webpack 5 Copilot Instructions & Diagnostics Skill Template

Reusable GitHub Copilot custom instructions and Agent Skill pack for **Webpack 5** projects (**SPA** with a migration path to **Module Federation**, using **`babel-loader`** and local dev servers).

Modeled after the diagnostic workflow in `rstackjs/agent-skills` (`rspack-split-chunks`), this template splits responsibilities cleanly:

- **`.github/instructions/webpack-config.instructions.md`** — Always-on rules loaded automatically when editing Webpack config files (`applyTo` scoped strictly to Webpack configs to avoid context bloat). Covers `optimization.splitChunks`, long-term caching, Module Federation guardrails, `babel-loader` & local filesystem caching, and `webpack-dev-server` v5 syntax.
- **`.github/skills/webpack-split-chunks/`** — On-demand Agent Skill loaded when diagnosing bundle bloat, tuning `splitChunks`, analyzing `stats.json`, or debugging local rebuilds / Module Federation chunk boundaries:
  - `SKILL.md` — Evidence-driven *Measure → Classify → Fix → Verify* workflow, symptom-to-fix table, and decision tree.
  - `scripts/analyze-stats.mjs` — Zero-dependency Node script that summarizes entrypoints, initial vs. async chunks, duplicate npm packages, and import `reasons` from `stats.json` so Copilot does not overflow its context window with raw multi-megabyte JSON.
  - `references/module-federation.md` — Host/Remote `splitChunks`, `runtimeChunk`, `shared`, and async `bootstrap.js` patterns.
  - `references/statoscope-and-wba.md` — `webpack-bundle-analyzer` size semantics (`stat` vs. `parsed` vs. `gzip`) and optional `@statoscope/webpack-plugin` / `@statoscope/cli` branch diffing and CI budgets.

## Files

```text
.github/
├── instructions/
│   └── webpack-config.instructions.md
└── skills/
    └── webpack-split-chunks/
        ├── SKILL.md
        ├── references/
        │   ├── module-federation.md
        │   └── statoscope-and-wba.md
        └── scripts/
            └── analyze-stats.mjs
```

## Installation in a Target Repository

1. Copy `.github/instructions/webpack-config.instructions.md` and `.github/skills/webpack-split-chunks/` into the root `.github/` directory of your target Webpack 5 repository.
2. Ensure the target repo has a script (or ad-hoc CLI command) to generate Webpack stats:
   ```bash
   npx webpack --mode production --profile --json=stats.json
   ```
3. *(Optional)* Add `stats.json` to `.gitignore`.
4. *(Optional)* Test the bundled stats summary script directly with Node 18+:
   ```bash
   node .github/skills/webpack-split-chunks/scripts/analyze-stats.mjs stats.json
   ```

## Design Notes

- **Context hygiene:** Application source files (`src/**`) do not trigger `webpack-config.instructions.md`; dynamic `import()` and Module Federation `bootstrap.js` guidance lives in the on-demand `webpack-split-chunks` skill.
- **No monorepo/Docker assumptions:** Local config rules assume native filesystem watching (`watchOptions.ignored: /node_modules/`, `poll: false`) and single-repo `babel-loader` scoping (`include` on source directories, `exclude: /node_modules/`).
- **Primary-source research:** Built on verified Webpack 5, `webpack-dev-server` v5, `webpack-bundle-analyzer`, `Statoscope`, and GitHub Copilot specifications documented in [`docs/research/webpack-splitchunks-local-config-best-practices.md`](../../research/webpack-splitchunks-local-config-best-practices.md).
