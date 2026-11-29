# ES2024 Copilot Instructions Template (JS + JSDoc with Type-Only `.ts`)

Reusable GitHub Copilot instruction templates for codebases that write runtime logic in **ES2024 JavaScript + JSDoc (`// @ts-check`)** and keep **`.ts` / `.mts` files strictly for type contracts and generic process types**.

## Files

- [.github/instructions/es2024-javascript-jsdoc.instructions.md](.github/instructions/es2024-javascript-jsdoc.instructions.md) — `applyTo: "**/*.js,**/*.mjs,**/*.cjs"`
- [.github/instructions/typescript-type-contracts.instructions.md](.github/instructions/typescript-type-contracts.instructions.md) — `applyTo: "**/*.ts,**/*.mts"`
- [.github/instructions/redux-slices-thunks.instructions.md](.github/instructions/redux-slices-thunks.instructions.md) — `applyTo: "**/*.thunks.js,**/*.slice.js"` (ES2024 RTK slices with `initialState` typed from `.ts` contracts and slice-bound `createThunk` without RTK Query / `createAsyncThunk`)
- [.github/instructions/redux-tdd-mocha-jasmine.instructions.md](.github/instructions/redux-tdd-mocha-jasmine.instructions.md) — `applyTo: "**/*.spec.js"` (ES2024 TDD practices for RTK `createSlice`, custom `createThunk`, Mocha runner, Jasmine assertions/spies, and Marionette `spyOnRequest` / `spyOnChannel`)

## Installation in a Target Repository

Copy the `.github/instructions/` directory into the root of your target repository and configure TypeScript **5.7+** (for `--lib es2024`, `@import`, `@satisfies`, `@overload`) in `tsconfig.json` for type checking (`tsc --noEmit`):

```json
{
  "compilerOptions": {
    "target": "es2024",
    "lib": ["es2024", "dom"],
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "allowJs": true,
    "checkJs": false,
    "noEmit": true,
    "strict": true,
    "verbatimModuleSyntax": true,
    "erasableSyntaxOnly": true
  },
  "include": ["src/**/*.js", "src/**/*.mjs", "src/**/*.ts"]
}
```

> **Notes:**
>
> - `"erasableSyntaxOnly"` requires TypeScript **5.8+**; omit it if the target project uses TypeScript 5.7.
> - `"checkJs": false` enables incremental adoption via per-file `// @ts-check`.
> - With `"module": "NodeNext"` and `"verbatimModuleSyntax": true`, ensure `"type": "module"` is set in `package.json` for ESM `.js` files (otherwise use `"module": "ESNext"` with `"moduleResolution": "Bundler"` for bundler-based projects).
