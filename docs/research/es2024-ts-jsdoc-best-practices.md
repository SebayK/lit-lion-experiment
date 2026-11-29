# ES2024 Best Practices for TypeScript and JavaScript + JSDoc (Research for GitHub Copilot Custom Instructions)

This document captures primary-source findings on ECMAScript 2024 (ES2024), TypeScript configuration and idioms for ES2024, TypeScript-checked JavaScript with JSDoc, and GitHub Copilot's `.github/instructions/*.instructions.md` specification. It is intended as the factual foundation for authoring `.github/instructions/*.instructions.md` files.

---

## 1. Exact ES2024 (ECMA-262 15th Edition) Features vs. ES2023

ECMAScript 2024 (ES2024) is the **15th Edition of ECMA-262**, finalized in June 2024 ([ECMA-262 2024](https://tc39.es/ecma262/2024/)). It is distinct from ECMAScript 2023 (ES2023, the 14th Edition of ECMA-262), so instruction files must not misclassify ES2023 array/collection additions as ES2024 features ([ECMA-262 2023](https://tc39.es/ecma262/2023/)).

### 1.1 ES2023 vs. ES2024 Boundary

| Edition | Key Standard Library & Syntax Additions | Primary Source |
| --- | --- | --- |
| **ES2023 (14th Ed.)** | Non-mutating `Array.prototype` & `TypedArray.prototype` methods (`toSorted`, `toReversed`, `toSpliced`, `with`); search-from-end (`findLast`, `findLastIndex`); `Symbol` keys in weak collections (`WeakMap`, `WeakSet`, `WeakRef`, `FinalizationRegistry`); Hashbang grammar (`#!`) | [ECMA-262 2023](https://tc39.es/ecma262/2023/); local [`lib.es2023.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2023.d.ts), [`lib.es2023.array.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2023.array.d.ts), [`lib.es2023.collection.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2023.collection.d.ts) |
| **ES2024 (15th Ed.)** | `Object.groupBy`, `Map.groupBy`, `Promise.withResolvers`, `RegExp` `v` flag (`unicodeSets`), `String.prototype.isWellFormed`, `String.prototype.toWellFormed`, `ArrayBuffer` resize/transfer (`resize`, `transfer`, `transferToFixedLength`, `resizable`, `maxByteLength`, `detached`), `SharedArrayBuffer.prototype.grow` (`growable`, `maxByteLength`), `Atomics.waitAsync` | [ECMA-262 2024](https://tc39.es/ecma262/2024/); local [`lib.es2024.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.d.ts) |

---

### 1.2 `Object.groupBy()` and `Map.groupBy()`

* **`Object.groupBy(items, callbackFn)`** groups elements of an iterable into a **null-prototype plain object** (`Object.create(null)`) keyed by the string or symbol returned by `callbackFn(item, index)` ([MDN `Object.groupBy`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/groupBy); [ECMA-262 2024](https://tc39.es/ecma262/2024/)).
  * **Key coercion:** Non-symbol return values (such as numbers or booleans) are automatically coerced to strings ([MDN `Object.groupBy`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/groupBy)).
  * **Null-prototype safety & caveat:** Because the returned object has a `null` prototype, keys like `"toString"` or `"constructor"` do not collide with `Object.prototype` properties—**and** inherited methods like `grouped.hasOwnProperty(...)` do not exist (`undefined`). Use `Object.hasOwn(grouped, key)`, the `in` operator, or nullish coalescing (`grouped[key] ?? []`) ([MDN `Object.groupBy`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/groupBy)).
  * **TypeScript signature & caveat:** In TypeScript's ES2024 lib, `Object.groupBy` returns `Partial<Record<K, T[]>>` because any given key in `K` might have zero matching items ([`lib.es2024.object.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.object.d.ts#L17-L27); [TypeScript Release Notes](https://www.typescriptlang.org/docs/handbook/release-notes/)). Always handle the `undefined` case when indexing into the result (`grouped[key] ?? []`).
* **`Map.groupBy(items, callbackFn)`** groups elements of an iterable into a `Map<K, T[]>` ([MDN `Map.groupBy`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map/groupBy); [`lib.es2024.collection.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.collection.d.ts#L17-L27)).
  * **Arbitrary keys & `SameValueZero`:** Keys are not coerced to strings; they can be objects, numbers, symbols, or any value, compared using the `SameValueZero` algorithm (`NaN` equals `NaN`, `-0` equals `+0`, and objects are compared by reference identity) ([MDN `Map.groupBy`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map/groupBy)).
  * **When to prefer which:** Prefer `Map.groupBy` when keys are objects, numbers/booleans whose types must be preserved, or user-controlled arbitrary keys where prototype-free `Map` methods (`.get()`, `.has()`, `.entries()`) are cleaner; prefer `Object.groupBy` when producing string/symbol-keyed records (e.g., for serialization or destructuring).

```ts
const byStatus = Object.groupBy(tasks, (task) => task.status);
const openTasks = byStatus.open ?? []; // Partial<Record<...>> requires handling undefined

const byOwner = Map.groupBy(tasks, (task) => task.owner); // Object keys preserved by identity
```

---

### 1.3 `Promise.withResolvers()`

* **API & Types:** Returns `{ promise, resolve, reject }` (`PromiseWithResolvers<T>`) in the current scope, avoiding outer `let resolve, reject;` boilerplate ([MDN `Promise.withResolvers`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/withResolvers); [`lib.es2024.promise.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.promise.d.ts#L17-L33)).
* **Primary use cases:** Bridging event-driven or stream-based APIs (e.g., converting streams/listeners to promises or async iterables) where settlement functions must be invoked outside the `new Promise` executor callback ([MDN `Promise.withResolvers`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/withResolvers)).
* **Subclassing:** Generic over `this`—calling `Promise.withResolvers.call(MyPromiseSubclass)` constructs an instance of `MyPromiseSubclass` provided it accepts the standard executor signature ([MDN `Promise.withResolvers`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/withResolvers)).
* **Best practice for cleanup & TypeScript generics:**
  * Always attach cleanup (such as `AbortSignal` listeners or timers) inside `try { ... } finally { ... }` or `.finally(...)` so external event listeners do not leak if the promise settles via another path.
  * When destructuring without a contextual return type, supply the explicit type argument (`Promise.withResolvers<Result>()`), otherwise `T` defaults to `unknown` ([`lib.es2024.promise.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.promise.d.ts#L28-L32)).

```ts
const { promise, resolve, reject } = Promise.withResolvers<string>();
```

---

### 1.4 `RegExp` `v` Flag (`unicodeSets`) vs. `u` Flag

* **Overview:** The `/v` flag (`RegExp.prototype.unicodeSets`) is an upgrade to `/u` (`unicode`). `u` and `v` are mutually exclusive; combining them throws a `SyntaxError` ([MDN `RegExp.prototype.unicodeSets`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/unicodeSets); [`lib.es2024.regexp.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.regexp.d.ts#L17-L23)).
* **Set notation & nested character classes:** Inside `[...]`, `/v` supports nested `[...]` character classes, intersection (`&&`), and subtraction (`--`), e.g., `[\p{Number}--[0-9]]` or `[A-Z&&[A-E]]` ([ECMA-262 2024](https://tc39.es/ecma262/2024/); [MDN `RegExp.prototype.unicodeSets`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/unicodeSets)).
* **Properties of strings & `\q{...}`:** Unlike `/u` (code points only), `/v` allows `\p{...}` to match multi-code-point **properties of strings** (such as `\p{RGI_Emoji}` for ZWJ sequences like `🧑‍💻`), and adds `\q{...}` to match exact multi-character string literals or alternatives inside character classes (e.g., `/^[\q{abc|def}]$/v`) ([ECMA-262 2024](https://tc39.es/ecma262/2024/)).
* **Breaking syntax differences vs. `/u`:**
  * **Strict escaping & double punctuators:** Characters and double-punctuator sequences (`&&`, `!!`, `##`, `$$`, `%%`, `**`, `++`, `,,`, `..`, `::`, `;;`, `<<`, `==`, `>>`, `??`, `@@`, `^^`, `` `` ``, `~~`) are reserved/restricted inside character classes under `/v` and must be escaped if meant literally, or a `SyntaxError` is thrown ([ECMA-262 2024](https://tc39.es/ecma262/2024/)).
  * **Case-insensitive complement fix (`/vi` vs `/ui`):** Under `/u` with `/i`, case-folding occurs *after* character-class complementation (`[^...]` or `\P{...}`), which causes counterintuitive results (e.g., `/[^\P{Lowercase_Letter}]/iu`). Under `/v`, case-folding is applied *before* complementation/subtraction (`caseFold(all) - caseFold(set)`), making negated sets consistent under `/vi` ([MDN `RegExp.prototype.unicodeSets`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/unicodeSets)).
* **Best practice:** Prefer `/v` over `/u` for new Unicode regular expressions targeting ES2024+, especially when combining `/i` with negated classes or matching emoji/Unicode sets—while escaping punctuation inside `[...]`.

---

### 1.5 `String.prototype.isWellFormed()` and `String.prototype.toWellFormed()`

* **Why they exist:** JavaScript strings are UTF-16 code-unit sequences ([MDN `String.prototype.isWellFormed`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/isWellFormed)). A **lone surrogate** (unpaired high surrogate `0xD800`–`0xDBFF` or low surrogate `0xDC00`–`0xDFFF`) makes a string ill-formed; passing ill-formed strings to `encodeURI()` / `encodeURIComponent()` throws `URIError` ([MDN `String.prototype.isWellFormed`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/isWellFormed); [MDN `String.prototype.toWellFormed`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/toWellFormed)).
* **`str.isWellFormed()`** returns `boolean` (`true` if no lone surrogates are present) ([`lib.es2024.string.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.string.d.ts#L17-L27); [MDN `String.prototype.isWellFormed`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/isWellFormed)). Use to validate untrusted strings before rejecting invalid input.
* **`str.toWellFormed()`** returns a new `string` with all lone/out-of-order surrogates replaced by the Unicode replacement character `U+FFFD` (``) ([`lib.es2024.string.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.string.d.ts#L23-L26); [MDN `String.prototype.toWellFormed`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/toWellFormed)). Use to sanitize untrusted text before calling `encodeURI` / `encodeURIComponent` or crossing UTF-8 boundaries (JSON/Web APIs).

---

### 1.6 `ArrayBuffer` Resize/Transfer, `SharedArrayBuffer.prototype.grow()`, and `Atomics.waitAsync()`

* **Resizable `ArrayBuffer`:** `new ArrayBuffer(byteLength, { maxByteLength })` creates a buffer with `resizable: true` and `maxByteLength` ([`lib.es2024.arraybuffer.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.arraybuffer.d.ts#L17-L63)).
  * `resize(newByteLength?)` shrinks or grows (zero-filling new bytes) in place; throws `TypeError` if not resizable or detached, and `RangeError` if `newByteLength > maxByteLength` ([MDN `ArrayBuffer.prototype.resize`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/ArrayBuffer/resize)).
  * `transfer(newByteLength?)` creates a new `ArrayBuffer` with the same byte contents (preserving resizability, truncating or zero-extending if `newByteLength` is specified) and detaches the original (`detached === true`); throws `TypeError` if already detached or `RangeError` if out of bounds ([MDN `ArrayBuffer.prototype.transfer`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/ArrayBuffer/transfer); [`lib.es2024.arraybuffer.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.arraybuffer.d.ts#L40-L58)).
  * `transferToFixedLength(newByteLength?)` behaves like `transfer()` but always produces a non-resizable `ArrayBuffer` (`resizable === false`) ([`lib.es2024.arraybuffer.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.arraybuffer.d.ts#L53-L58)).
* **Growable `SharedArrayBuffer`:** `new SharedArrayBuffer(byteLength, { maxByteLength })` exposes `growable` and `maxByteLength`, and `grow(newByteLength?)` increases size (zero-filling new bytes) up to `maxByteLength` ([`lib.es2024.sharedmemory.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.sharedmemory.d.ts#L41-L66); [MDN `SharedArrayBuffer.prototype.grow`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer/grow)). Unlike `ArrayBuffer.resize()`, a `SharedArrayBuffer` can **only grow** (never shrink or detach); passing `newByteLength < currentByteLength` or `> maxByteLength` throws `RangeError`, and calling `grow()` on a non-growable buffer throws `TypeError` ([MDN `SharedArrayBuffer.prototype.grow`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer/grow)).
* **`Atomics.waitAsync(typedArray, index, value, timeout?)`:** Non-blocking counterpart to `Atomics.wait()`, safe on the browser main thread for shared `Int32Array` or `BigInt64Array` ([MDN `Atomics.waitAsync`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Atomics/waitAsync); [`lib.es2024.sharedmemory.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.sharedmemory.d.ts#L19-L39)).
  * Returns a discriminated union: `{ async: false; value: "not-equal" | "timed-out" } | { async: true; value: Promise<"ok" | "timed-out"> }`. Always branch on `result.async` before `await`ing `result.value`.

---

## 2. TypeScript Configuration & Idioms for ES2024

### 2.1 `tsconfig.json` `target` and `lib` History & Local Repo State

* **TS 5.4** added type definitions for `Object.groupBy` and `Map.groupBy` (requiring `esnext` before `es2024` existed) and introduced `NoInfer<Type>` ([TypeScript Release Notes](https://www.typescriptlang.org/docs/handbook/release-notes/)).
* **TS 5.5** added inferred type predicates and JSDoc `@import` ([TypeScript Release Notes](https://www.typescriptlang.org/docs/handbook/release-notes/)).
* **TS 5.7** officially added `--target es2024` and `--lib es2024` ([TypeScript Release Notes](https://www.typescriptlang.org/docs/handbook/release-notes/); [TypeScript TSConfig](https://www.typescriptlang.org/tsconfig/)).
* **Local repo observation (`lit-lion-experiment`):**
  * [`package.json`](file:///Users/sebastian/Projects/lit-lion-experiment/package.json#L32) specifies `"typescript": "^7.0.2"`, and running `./node_modules/.bin/tsc --version` confirms **Version `7.0.2`** (the Go-based native TypeScript 7.0 compiler).
  * Installed ES2024 declaration files exist locally at [`lib.es2024.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.d.ts), [`lib.es2024.full.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.full.d.ts), and modular sub-libs (`arraybuffer`, `collection`, `object`, `promise`, `regexp`, `sharedmemory`, `string`).
  * However, [`tsconfig.json`](file:///Users/sebastian/Projects/lit-lion-experiment/tsconfig.json#L2-L7) currently still configures `"target": "es2021"` and `"lib": ["es2021", "dom"]`. Unless `"target"`/`"lib"` is updated to `"es2024"` (or `"es2024"` is included in `"lib"`), ES2024 APIs such as `Object.groupBy` and `Promise.withResolvers` will not be in type scope. Note also that setting `"target": "es2024"` / `"lib": ["es2024", "dom"]` only supplies compile-time types and modern emit—your runtime (browser/Node/WebView) must natively support ES2024 or polyfill missing methods ([TypeScript TSConfig](https://www.typescriptlang.org/tsconfig/)).

### 2.2 Key TypeScript Idioms & ES2024 Gotchas

1. **`satisfies` (TS 4.9+):** Validate shape against a contract without widening literal types or losing discriminated union precision ([TypeScript Release Notes](https://www.typescriptlang.org/docs/handbook/release-notes/)).
2. **`as const`:** Produce deeply `readonly` literal/tuple types for lookup tables, action maps, and configuration objects (prefer over `enum`/`const enum`).
3. **`unknown` + narrowing & type guards:** Use `unknown` for unvalidated boundaries (JSON, `catch` errors, external events) and narrow with `typeof`, `in`, `instanceof`, `Array.isArray`, or user-defined type predicates (`x is T`).
4. **Inferred type predicates (TS 5.5+):** Functions like `(item) => item !== undefined` automatically infer `item is Exclude<T, undefined>` in `.filter()`, reducing manual type-guard boilerplate ([TypeScript Release Notes](https://www.typescriptlang.org/docs/handbook/release-notes/)).
5. **`NoInfer<T>` (TS 5.4+):** Wrap fallback/default parameters (`defaultValue: NoInfer<T>`) so an invalid default causes a type error instead of widening `T` ([TypeScript Release Notes](https://www.typescriptlang.org/docs/handbook/release-notes/)).
6. **ES2024 typing gotchas:**
   * `Object.groupBy` returns `Partial<Record<K, T[]>>` ([`lib.es2024.object.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.object.d.ts#L23-L26)): always narrow or coalesce (`groups[k] ?? []`), and never call `.hasOwnProperty()` on the null-prototype object.
   * `Promise.withResolvers<T>()`: annotate `<T>` explicitly if `resolve` / `promise` lacks contextual inference ([`lib.es2024.promise.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.promise.d.ts#L28-L32)).
   * `Atomics.waitAsync(...)`: narrow on `if (res.async)` before `await res.value` ([`lib.es2024.sharedmemory.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@typescript/typescript-darwin-arm64/lib/lib.es2024.sharedmemory.d.ts#L28-L38)).

---

## 3. JavaScript + JSDoc (TypeScript-Checked JS) Best Practices

TypeScript can type-check plain `.js` / `.mjs` / `.cjs` files with zero build step via `"checkJs": true` in `tsconfig.json`/`jsconfig.json` or per-file `// @ts-check` ([Type Checking JavaScript Files](https://www.typescriptlang.org/docs/handbook/type-checking-javascript-files.html); [JSDoc Reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html)).

### 3.1 Core Directives & Supported Tags

| Construct | Purpose & Version Notes | Source |
| --- | --- | --- |
| `// @ts-check` / `// @ts-nocheck` | Opt individual `.js` files into/out of type checking; `// @ts-expect-error` suppresses a single expected error line | [Type Checking JavaScript Files](https://www.typescriptlang.org/docs/handbook/type-checking-javascript-files.html) |
| `@import` *(TS 5.5+)* | Import types for JSDoc without emitting runtime imports: `/** @import { Pet } from "./types.js" */` | [JSDoc Reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html); [TS Release Notes](https://www.typescriptlang.org/docs/handbook/release-notes/) |
| `@type` & casting | Annotate variables (`/** @type {string \| number} */`) or cast parenthesized expressions: `/** @type {HTMLElement} */ (el)` and `/** @type {const} */ ([1, 2])` | [JSDoc Reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html) |
| `@satisfies` *(TS 5.0+)* | Check expression compatibility without widening (JSDoc counterpart to TS 4.9 `satisfies`): `/** @satisfies {Config} */ const cfg = { ... };` | [JSDoc Reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html); [TS 5.0 Release Notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-0.html) |
| `@typedef` & `@callback` | Define reusable object/union types (`@typedef`) and reusable function signatures (`@callback`) | [JSDoc Reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html) |
| `@template` | Declare generic type parameters on functions, classes, or `@typedef`s (`/** @template T */`) | [JSDoc Reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html) |
| `@overload` *(TS 5.0+)* | Declare multiple call signatures using a **separate** `/** @overload ... */` JSDoc block per overload immediately above the implementation block | [JSDoc Reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html); [TS Release Notes](https://www.typescriptlang.org/docs/handbook/release-notes/) |
| `@param` & `@returns` | Parameter types (optional `[param]` or `[param=default]`) and return types (`@returns {T}` / `@return {T}`) | [JSDoc Reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html) |

### 3.2 `.js` vs. `.ts` JSDoc Rules (Critical Distinction)

* **In `.js` / `.mjs` files:** Use `// @ts-check` (or `checkJs: true`), `@import` (instead of inline `import("./...").Type` clutter), `@typedef` / `@callback`, `@satisfies`, and `/** @type {T} */ (expr)` casts. Note that `Promise.withResolvers()` in JS+JSDoc may require a `/** @type {PromiseWithResolvers<MyType>} */` annotation or `/** @returns {Promise<MyType>} */` enclosing function to avoid `unknown`.
* **In `.ts` files:** TypeScript **ignores JSDoc type annotations** (`@type`, `@param {Type}`, `@returns {Type}`, `@typedef`) and uses TypeScript syntax exclusively for types ([JSDoc Reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html)). In `.ts` files, use JSDoc **only** for documentation tags and prose (`@deprecated`, `@see`, `@link`, `@param name - description` without `{Type}`, `@returns description`). Never duplicate TypeScript types inside JSDoc `{...}` braces in `.ts` files, as they go stale and confuse readers.

---

## 4. GitHub Copilot `.instructions.md` Format & Authoring

Official GitHub Docs specification: [Custom instructions for GitHub Copilot](https://docs.github.com/en/copilot/customizing-copilot/custom-instructions-for-github-copilot) and [Adding repository custom instructions for GitHub Copilot](https://docs.github.com/en/copilot/customizing-copilot/adding-repository-custom-instructions-for-github-copilot).

### 4.1 File Locations & Frontmatter Schema

1. **Repository-wide instructions:** `.github/copilot-instructions.md`
   * Always included across all Copilot interactions in the repository; no YAML frontmatter required ([Adding repository custom instructions](https://docs.github.com/en/copilot/customizing-copilot/adding-repository-custom-instructions-for-github-copilot)).
2. **Path-specific instructions:** `.github/instructions/*.instructions.md` (or `.github/instructions/**/*.instructions.md`)
   * Scoped via YAML frontmatter ([Adding repository custom instructions](https://docs.github.com/en/copilot/customizing-copilot/adding-repository-custom-instructions-for-github-copilot)):
     * **`applyTo`** *(required for automatic path matching)*: Glob pattern string, or **comma-separated** globs for multiple patterns (e.g., `applyTo: "**/*.ts,**/*.tsx"` or `applyTo: "**/*.js,**/*.mjs"` or `applyTo: "**"`).
     * **`description`** *(optional)*: Short summary of what the instruction file covers.
     * **`excludeAgent`** *(optional)*: Excludes the file from specific Copilot agent surfaces; supported values are `"code-review"` (Copilot Code Review) and `"cloud-agent"` (Copilot Cloud/Coding Agent). Omit to apply to all supported agents.

```markdown
---
description: "ES2024 TypeScript conventions"
applyTo: "**/*.ts,**/*.tsx"
excludeAgent: "code-review"
---

- Target ES2024 idioms (`Object.groupBy`, `Map.groupBy`, `Promise.withResolvers`, `String.prototype.toWellFormed`).
- ...
```

### 4.2 Combining & Precedence Behavior

* Multiple matching instruction sources are **combined/merged** into Copilot's context rather than completely replacing one another: matching `.github/instructions/*.instructions.md` files (filtered by `applyTo` and `excludeAgent`) are loaded **alongside** `.github/copilot-instructions.md` ([Custom instructions for GitHub Copilot](https://docs.github.com/en/copilot/customizing-copilot/custom-instructions-for-github-copilot)).
* Priority/layering order from highest to lowest: **Personal instructions** > **Repository path-specific instructions** (`.github/instructions/*.instructions.md`) > **Repository-wide instructions** (`.github/copilot-instructions.md`) > **Organization-level instructions** ([Custom instructions for GitHub Copilot](https://docs.github.com/en/copilot/customizing-copilot/custom-instructions-for-github-copilot)).
* **Authoring best practice:** Keep `.github/copilot-instructions.md` focused on repository-wide architecture, build/test commands, and shared conventions, and put language/runtime-specific rules into focused `.github/instructions/*.instructions.md` files (e.g., separate globs for `**/*.ts` vs. `**/*.js,**/*.mjs` so TypeScript syntax rules do not leak into JS+JSDoc files and JSDoc type-tag rules do not leak into `.ts` files). Avoid contradictory rules across global and path-specific files, and state exact `tsconfig.json` constraints explicitly when a repo's `tsconfig.json` `target`/`lib` lags behind the installed compiler.
