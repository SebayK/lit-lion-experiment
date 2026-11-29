---
description: "ES2024 idioms and TypeScript-checked JSDoc rules for JavaScript modules"
applyTo: "**/*.js,**/*.mjs,**/*.cjs"
---

# ES2024 JavaScript + JSDoc Standards

Author runtime modules in modern native ES2024 JavaScript checked incrementally by TypeScript (TS 5.7+ with `lib` including `"es2024"`).

## 1. Incremental Type Checking (`// @ts-check`)

- Start every **new** production `.js`, `.mjs`, and `.cjs` file with `// @ts-check` on line 1 (projects using these rules keep `allowJs: true` and `checkJs: false`).
- `.spec.js` test files follow `redux-tdd-mocha-jasmine.instructions.md`, where `// @ts-check` is optional and enabled only when requested or already established in existing `.spec.js` files.
- When editing an **existing** file without `// @ts-check`, keep small fixes scoped; add `// @ts-check` only during larger refactors or when explicitly requested.

## 2. TypeScript-Checked JSDoc Conventions

- **Import `.ts` type contracts via `@import` (TS 5.5+):** Pull interfaces and generic process types from type-only `.ts` modules without emitting runtime imports:
  ```js
  /** @import { ProcessStep, StepResult } from './types.ts' */
  ```
- **Model unknowns safely:** Annotate unvalidated external inputs (API payloads, JSON, `catch` bindings, DOM events) as `unknown` and narrow with `typeof`, `in`, `Array.isArray`, or type-predicate helpers (`/** @param {unknown} val @returns {val is User} */`) rather than `any` or `*`.
- **Preserve literal precision with `@satisfies` (TS 5.0+):** Validate shape against a contract without widening literal types. Wrap inline expressions (including `export const` and `return`) in parentheses:
  ```js
  /** @satisfies {Record<string, number>} */
  const limits = { min: 1, max: 10 };

  export const CONFIG = /** @satisfies {AppConfig} */ ({
    mode: 'strict',
    retries: 3,
  });
  ```
- **Immutable lookup maps:** Use `/** @type {const} */` on frozen/constant lookup objects and tuples when runtime iteration is needed:
  ```js
  export const Channel = /** @type {const} */ ({
    Email: 'email',
    Phone: 'phone',
  });
  ```
- **Casts, generics, and overloads:**
  - Cast parenthesized expressions via `/** @type {HTMLElement} */ (element)`.
  - Parameterize reusable helpers and process abstractions with `@template T` (and `@typedef` / `@callback`).
  - Declare polymorphic signatures using a separate `/** @overload ... */` JSDoc block for each overload immediately above the implementation block.
  - Annotate `@param` and `@returns` on all exported functions.

## 3. ES2024 Language & Standard Library Idioms

- **Grouping (`Object.groupBy` / `Map.groupBy`):**
  - Use `Object.groupBy(items, keyFn)` for string or symbol keys. Because it returns a **null-prototype** `Partial<Record<K, T[]>>`, read buckets with nullish coalescing (`grouped[key] ?? []`) and test keys with `Object.hasOwn(grouped, key)` or `in` (inherited `Object.prototype` methods such as `.hasOwnProperty()` are absent).
  - Use `Map.groupBy(items, keyFn)` when keys are objects, numbers/booleans whose types must be preserved, or arbitrary untrusted values (`SameValueZero` comparison, `.get()` / `.has()`).
- **Deferred promises (`Promise.withResolvers`):**
  - Use `Promise.withResolvers()` to bridge event listeners, streams, or external cancellation instead of outer `let resolve, reject` bindings.
  - Supply an explicit type (`/** @type {PromiseWithResolvers<T>} */ (Promise.withResolvers())` or an enclosing `@returns {Promise<T>}`) so `T` does not default to `unknown`, and clean up listeners/timers in `finally`.
- **UTF-16 safe strings (`isWellFormed` / `toWellFormed`):**
  - Validate untrusted strings with `str.isWellFormed()` or sanitize lone surrogates with `str.toWellFormed()` (replaces unpaired surrogates with `U+FFFD`) before calling `encodeURI` / `encodeURIComponent` or crossing UTF-8 boundaries.
- **Unicode RegExp (`/v` flag):**
  - Prefer `/v` (`unicodeSets`) over `/u` for new Unicode patterns requiring set intersection (`&&`), subtraction (`--`), nested `[...]`, string properties (`\p{RGI_Emoji}`), `\q{...}`, or consistent case-insensitive negation (`/vi`). Escape literal punctuation and double punctuators (`&&`, `!!`, `..`, etc.) inside character classes.
- **Binary buffers and workers (when applicable):**
  - Use resizable/transferable `ArrayBuffer` (`{ maxByteLength }`, `resize()`, `transfer()`, `transferToFixedLength()`, checking `.detached` after transfer) and grow-only `SharedArrayBuffer.prototype.grow()`.
  - On the main thread, synchronize shared typed arrays with `Atomics.waitAsync(...)` and always branch on `result.async` before `await result.value`.
- **Non-mutating arrays (ES2023 baseline):** Continue preferring `toSorted()`, `toReversed()`, `toSpliced()`, and `with()` over in-place array mutations.
