---
description: "Type-only TypeScript contracts and generic process types for JS + JSDoc codebases"
applyTo: "**/*.ts,**/*.mts"
---

# TypeScript Type-Contract Standards

In this architecture, `.ts` and `.mts` files are **strictly type-only contract modules** consumed by `.js` / `.mjs` modules via JSDoc `@import`.

## 1. Strict Type-Only Boundary

- Author only erasable type-level declarations (`interface`, `type`, `declare`, and generic type utilities/process contracts); keep all executable functions, classes, and runtime constants in `.js` / `.mjs` files.
- Use `import type` and `export type` on every import and re-export so type modules remain 100% compatible with `verbatimModuleSyntax` and `erasableSyntaxOnly`.
- Model discrete variants as string literal unions (`export type StepStatus = 'idle' | 'pending' | 'done';`). When runtime iteration or lookup objects are needed, define `/** @type {const} */` maps in `.js` rather than `enum`, `const enum`, or value-bearing `namespace` declarations.

## 2. Modeling & ES2024 Contract Idioms

- Use `interface` for extensible entity models, configuration contracts, and public object shapes; use `type` for unions, intersections, mapped/conditional types, tuples, and function signatures.
- Model unvalidated boundaries with `unknown` rather than `any`.
- Use `NoInfer<T>` (TS 5.4+) on generic fallback or default type positions so invalid defaults trigger type errors instead of widening `T`.
- Reflect ES2024 return shapes accurately in contracts:
  - `Object.groupBy` outputs: `Partial<Record<K, T[]>>` (keys may be absent).
  - Deferred handles: `PromiseWithResolvers<T>`.
  - `Atomics.waitAsync` results: the discriminated `{ async: false; value: ... } | { async: true; value: Promise<...> }` union.

## 3. JSDoc Inside `.ts` Files

- Use JSDoc in `.ts` / `.mts` files solely for prose descriptions and documentation tags (`@deprecated`, `@see`, `@link`, `@template` explanations).
- Express all parameter, return, and property types in native TypeScript syntax—keep `{Type}` braces out of JSDoc comments in `.ts` files, where TypeScript ignores them.
