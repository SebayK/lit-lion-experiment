# Redux Toolkit Thunks Without RTK Query or `createAsyncThunk`: Primary-Source Best Practices (ES2024 JS + JSDoc & Type-Only `.ts`)

This document captures primary-source best practices from the official Redux and Redux Toolkit documentation, the installed `@reduxjs/toolkit` (`2.12.0`) and `redux-thunk` (`3.1.0`) type declarations, and the TypeScript Handbook for writing **manual Redux thunks without RTK Query and without `createAsyncThunk`**. Every pattern is aligned with an **ES2024 JavaScript + JSDoc (`// @ts-check`)** codebase that keeps **`.ts` files strictly for type-only contracts** and derives thunk `State` from `initialState` / store state ([`copilot-es2024` README](file:///Users/sebastian/Projects/lit-lion-experiment/docs/templates/copilot-es2024/README.md); [`es2024-javascript-jsdoc.instructions.md`](file:///Users/sebastian/Projects/lit-lion-experiment/docs/templates/copilot-es2024/.github/instructions/es2024-javascript-jsdoc.instructions.md); [`typescript-type-contracts.instructions.md`](file:///Users/sebastian/Projects/lit-lion-experiment/docs/templates/copilot-es2024/.github/instructions/typescript-type-contracts.instructions.md)).

---

## 1. Plain / Manual Thunks vs. `createAsyncThunk` & RTK Query (Redux Style Guide)

Although the Redux Style Guide recommends RTK Query for standard server-data caching and `createAsyncThunk` when you want auto-generated promise lifecycle actions ([Redux Style Guide](https://redux.js.org/style-guide/); [Writing Logic with Thunks](https://redux.js.org/usage/writing-logic-with-thunks)), `configureStore` includes `redux-thunk` by default so custom thunks remain a first-class, officially supported pattern for async workflows, complex synchronous orchestration, and side effects ([`index.d.ts` `ConfigureStoreOptions` / `ThunkMiddlewareFor`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@reduxjs/toolkit/dist/index.d.ts#L459-L590)).

### 1.1 Redux Style Guide Rules That Govern Manual Thunks

| Priority | Style Guide Rule | Impact on Manual Thunks | Primary Source |
| --- | --- | --- | --- |
| **Priority A (Essential)** | **Do Not Mutate State / Reducers Must Not Have Side Effects** | Keep all async I/O, timers, `Date.now()`, `Math.random()`, and external service calls inside thunks or middleware—never inside slice reducers. | [Redux Style Guide](https://redux.js.org/style-guide/) |
| **Priority A (Essential)** | **Do Not Put Non-Serializable Values in State or Actions** | Thunk *functions* are intercepted by `redux-thunk` before reaching reducers, which is allowed; however, every action object a thunk dispatches and every field stored in state must stay serializable (no `Promise`, `Error` instances, `Map`/`Set`, functions, or `AbortController` in state or dispatched payloads). RTK's `serializableCheck` (`SerializableStateInvariantMiddleware`) warns in dev if non-serializable values slip in. | [Redux Style Guide](https://redux.js.org/style-guide/); [Serializable State Invariant Middleware](https://redux-toolkit.js.org/api/serializableStateInvariantMiddleware) |
| **Priority B (Strongly Recommended)** | **Put as Much Logic as Possible in Reducers** | Thunks should coordinate side effects and dispatch concise event actions; state derivations, flag transitions, and entity updates belong inside `createSlice` reducers so logic stays pure and testable. | [Redux Style Guide](https://redux.js.org/style-guide/) |
| **Priority B (Strongly Recommended)** | **Treat Reducers as State Machines** | Reducers should inspect current `state` as well as `action` (e.g., only transitioning to `'succeeded'` when currently `'loading'`), rather than blindly overwriting state regardless of prior transitions. | [Redux Style Guide](https://redux.js.org/style-guide/) |
| **Priority B (Strongly Recommended)** | **Model Actions as Events, Not Setters** & **Allow Many Reducers to Respond to the Same Action** | Dispatch domain events (`orders/submissionSucceeded`, `orders/submissionFailed`) rather than granular field setters (`setLoading`, `setError`, `setOrder`). Multiple slices can subscribe to the same event via `extraReducers`. | [Redux Style Guide](https://redux.js.org/style-guide/) |
| **Priority B (Strongly Recommended)** | **Avoid Dispatching Many Actions Sequentially** | Do not dispatch 3–4 setter actions back-to-back in a thunk for one logical step; each dispatch triggers store subscribers and UI updates. Dispatch one semantic event action carrying the complete payload. | [Redux Style Guide](https://redux.js.org/style-guide/) |
| **Priority C (Recommended)** | **Feature-Folder Colocation & Slice Naming** | Colocate slice definitions, selectors, and thunks by domain feature, and name slice state keys for the data they hold (`orders`, not `ordersReducer`). | [Redux Style Guide](https://redux.js.org/style-guide/) |

### 1.2 Manual Thunk Patterns & `createThunk` Wrappers

A Redux thunk has two layers ([Writing Logic with Thunks](https://redux.js.org/usage/writing-logic-with-thunks); [`redux-thunk.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/redux-thunk/dist/redux-thunk.d.ts#L22-L35)):

1. **Thunk function:** `(dispatch, getState, extraArgument) => result`, intercepted and executed by the `redux-thunk` middleware.
2. **Thunk action creator:** An outer function taking caller arguments and returning the thunk function, e.g. `const submitOrder = (params) => createThunk(async (dispatch, getState) => { ... })`.

In this repo's conventions, async/side-effect logic is wrapped in a project `createThunk` helper rather than `createAsyncThunk` or ad-hoc untyped arrows ([`redux-tdd-mocha-jasmine.instructions.md`](file:///Users/sebastian/Projects/lit-lion-experiment/docs/templates/copilot-es2024/.github/instructions/redux-tdd-mocha-jasmine.instructions.md#L39-L46)):

```js
// @ts-check
/** @import { AppThunk } from './store.types.ts' */

/**
 * Identity wrapper that supplies contextual `AppThunk` typing for manual thunks.
 *
 * @template [TReturn=Promise<void>]
 * @param {AppThunk<TReturn>} thunkFn
 * @returns {AppThunk<TReturn>}
 */
export const createThunk = (thunkFn) => thunkFn;
```

### 1.3 Return Values & Explicit Lifecycle Actions

* **`dispatch(thunk())` forwards the inner return value:** Per [`ThunkDispatch` in `redux-thunk.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/redux-thunk/dist/redux-thunk.d.ts#L14-L21), calling `store.dispatch(thunkAction)` returns whatever the inner thunk function returns—commonly a `Promise` for `async` thunks ([Writing Logic with Thunks](https://redux.js.org/usage/writing-logic-with-thunks)). Callers can `await store.dispatch(submitOrder(params))` to coordinate post-completion UI flows (navigation, closing dialogs).
* **No automatic `.pending` / `.fulfilled` / `.rejected` actions:** Without `createAsyncThunk`, you must dispatch explicit slice actions for status transitions (such as `'idle' | 'loading' | 'succeeded' | 'failed'`) ([Redux Essentials, Part 5](https://redux.js.org/tutorials/essentials/part-5-async-logic); [`redux-tdd-mocha-jasmine.instructions.md`](file:///Users/sebastian/Projects/lit-lion-experiment/docs/templates/copilot-es2024/.github/instructions/redux-tdd-mocha-jasmine.instructions.md#L46)).
* **No `.unwrap()` magic:** Because plain `async` thunks return standard Promises (not `createAsyncThunk`'s wrapped action-promise), callers do *not* call `.unwrap()`. They either observe store state via selectors or `await` a Promise that resolves/rejects directly according to the thunk's error-handling contract (see [Section 3.2](#32-error-handling-normalization-and-never-sticking-loading-flags)).

---

## 2. `getState()` Best Practices & State Inference from `initialState`

### 2.1 Reading State Through Selectors and Avoiding Stale Snapshots

* **Use exported selectors rather than deep raw paths:** Call `selectX(getState())` inside thunks instead of coupling thunk logic to `getState().feature.nested.field` ([Writing Logic with Thunks](https://redux.js.org/usage/writing-logic-with-thunks); [`redux-tdd-mocha-jasmine.instructions.md`](file:///Users/sebastian/Projects/lit-lion-experiment/docs/templates/copilot-es2024/.github/instructions/redux-tdd-mocha-jasmine.instructions.md#L38)). In RTK 2.0+, `createSlice({ selectors: ... })` also generates `slice.selectors` and `slice.selectSlice(rootState)` (`index.d.ts` [`CreateSliceOptions`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@reduxjs/toolkit/dist/index.d.ts#L1683-L1686); [RTK `createSlice` API](https://redux-toolkit.js.org/api/createSlice)).
* **Re-read `getState()` *after* `dispatch(...)` and *after* `await`:**
  * Reducers run synchronously on `dispatch(action)`, so calling `getState()` immediately after `dispatch(...)` reflects the new state ([Writing Logic with Thunks](https://redux.js.org/usage/writing-logic-with-thunks)).
  * Any `await` pauses the thunk while other actions may mutate the store. **Never** rely on state read before an `await` for decisions made after the `await`; call `getState()` again after the `await` boundary ([Writing Logic with Thunks](https://redux.js.org/usage/writing-logic-with-thunks)).
* **Parameters vs. `getState()`:** Pass caller-specific inputs, identifiers, and transient UI submission payloads (`orderId`, `{ draftItem }`) as arguments to the thunk action creator; read shared application state, cached entities, auth context, or current request status via `getState()` ([Writing Logic with Thunks](https://redux.js.org/usage/writing-logic-with-thunks)).

```js
// @ts-check
import { createThunk } from './create-thunk.js';
import {
  orderSubmissionFailed,
  orderSubmissionStarted,
  orderSubmissionSucceeded,
  selectCanSubmitOrder,
  selectOrderDraft,
} from './orders-slice.js';

/**
 * @param {string} orderId
 */
export const submitOrder = (orderId) =>
  createThunk(async (dispatch, getState, { ordersApi }) => {
    if (!selectCanSubmitOrder(getState())) {
      return;
    }

    const draft = selectOrderDraft(getState(), orderId);
    dispatch(orderSubmissionStarted({ orderId }));

    try {
      const result = await ordersApi.submit(orderId, draft);
      // Re-read getState() AFTER await if post-response decisions depend on current store state
      const latestDraft = selectOrderDraft(getState(), orderId);
      dispatch(orderSubmissionSucceeded({ orderId, result, wasModified: latestDraft !== draft }));
    } catch (error) {
      dispatch(orderSubmissionFailed({ orderId, error: normalizeError(error) }));
    }
  });
```

### 2.2 Deriving `State` from `initialState`, `combineReducers`, or `combineSlices`

Redux documentation supports deriving types at two levels ([Redux Usage with TypeScript](https://redux.js.org/usage/usage-with-typescript); [RTK Usage with TypeScript](https://redux-toolkit.js.org/usage/usage-with-typescript)):

1. **Slice `State`:** Define a `SliceState` contract (an `interface` in a `.ts` contract module) and annotate/check `initialState` against it (see [Section 4.3](#43-deriving-state-from-initialstate-in-ts-check-js-without-any-or-readonly-traps) for JS+JSDoc nuances).
2. **`RootState` & `AppDispatch`:**
   * **Standard store:** `type RootState = ReturnType<typeof store.getState>` and `type AppDispatch = typeof store.dispatch`.
   * **`combineReducers` / `combineSlices`:** Define `const rootReducer = combineReducers(...)` or `combineSlices(...)` first, then `type RootState = ReturnType<typeof rootReducer>` ([Redux Usage with TypeScript](https://redux.js.org/usage/usage-with-typescript); [RTK `combineSlices`](https://redux-toolkit.js.org/api/combineSlices)). For lazy-loaded process steps or slices (`await import(...)`), RTK 2.x `combineSlices(...).withLazyLoadedSlices<LazyLoadedSlices>()` combined with `WithSlice<typeof lazySlice>` models dynamically injected slices cleanly ([`index.d.ts` `CombinedSliceReducer`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@reduxjs/toolkit/dist/index.d.ts#L1305-L1335)).

### 2.3 Circular Type Inference Pitfalls (and How Type-Only `.ts` Contracts Break Them)

Importing `RootState` or `AppDispatch` from `store.js` into a slice or thunk module creates a module-graph cycle (`store.js` imports slice reducers ↔ slice/thunk imports `RootState` / `AppThunk` from `store.js`):

* **When type-only imports work:** TypeScript erases `import type` (in `.ts`) and `/** @import { ... } from '...' */` (in `.js`), so plain type-only imports of `RootState` for selectors do not fail at runtime and usually compile ([Redux Usage with TypeScript](https://redux.js.org/usage/usage-with-typescript); [RTK Usage with TypeScript](https://redux-toolkit.js.org/usage/usage-with-typescript)).
* **When circular *type inference* still breaks:** If `RootState` is inferred via `ReturnType<typeof store.getState>` while `store` depends on custom middleware or inline slice thunks whose inferred types depend back on `RootState` or `AppDispatch`, TypeScript hits a circular inference error (`implicitly has type 'any' because it does not have a type annotation and is referenced directly or indirectly in its own initializer`) ([Redux Usage with TypeScript](https://redux.js.org/usage/usage-with-typescript)).
* **Recommended fixes in a JS + type-only `.ts` architecture:**
  1. **Put `RootState` / slice state interfaces in a type-only `.ts` contract module** (e.g., `store.types.ts` importing `import type { OrdersState } from './orders.types.ts'` and defining `export interface RootState { orders: OrdersState; ... }`), or infer `RootState` from a neutral `rootReducer` (`ReturnType<typeof rootReducer>`) rather than `store.getState` ([Redux Usage with TypeScript](https://redux.js.org/usage/usage-with-typescript)).
  2. **Scope `getState` to what the thunk needs—or break slice-local cycles with explicit return types:** If a thunk belongs to a single feature and only reads that feature's slice (or a narrow `State` contract derived from `initialState`), typing `ThunkAction` against `RootState` defined in a neutral `.ts` contract file eliminates any cycle back to `configureStore` in `.js`. When defining a thunk whose body dispatches or awaits self-referential types, give the thunk creator an explicit `@returns {AppThunk<Promise<Result>>}` JSDoc annotation ([Redux Usage with TypeScript](https://redux.js.org/usage/usage-with-typescript)).

---

## 3. Async Control Flow, Error Handling, Cancellation & Race Conditions

Because manual thunks do not receive `createAsyncThunk`'s automatic `requestId`, `condition`, or `AbortController` `signal`, you must handle concurrency, errors, and cancellation explicitly ([Writing Logic with Thunks](https://redux.js.org/usage/writing-logic-with-thunks)).

### 3.1 Preventing Duplicate Requests & Stale-Response Races

1. **Pre-flight state guard (`getState()`):** Before starting an async operation, check current status via a selector (e.g. `if (selectOrdersStatus(getState()) === 'loading') return;`). Pair this with reducer state-machine guards so duplicate actions are ignored ([Redux Essentials, Part 5](https://redux.js.org/tutorials/essentials/part-5-async-logic); [Redux Style Guide](https://redux.js.org/style-guide/)).
2. **Request ID / sequence token (last-write-wins):** For searches or reloads where a newer request supersedes an older in-flight one, track a `latestRequestId` (e.g. an incrementing counter or `crypto.randomUUID()`). Store `activeRequestId` in state (via the `started` action) or in a module-scoped coordinator, and **after `await`**, check `selectActiveRequestId(getState()) === requestId` before dispatching `succeeded` or `failed` so an older slow response cannot overwrite newer data.
3. **`AbortController` / `AbortSignal` forwarding:** When underlying transports (`fetch`, Web APIs, or cancellable service adapters) support cancellation, accept an optional `signal` parameter or manage an `AbortController` at the thunk/coordinator level and abort superseded requests. In `catch`, check `signal?.aborted` (or `error instanceof DOMException && error.name === 'AbortError'`) so intentional aborts do not overwrite state with an error banner.

### 3.2 Error Handling, Normalization, and Never Sticking Loading Flags

* **Always wrap async work in `try / catch`:** Never leave `'loading'` / `isLoading` stuck `true` when a service throws or rejects. Every failure path must dispatch an explicit failure action (or run cleanup in `finally`) to transition status to `'failed'` or `'idle'` ([Writing Logic with Thunks](https://redux.js.org/usage/writing-logic-with-thunks); [Redux Essentials, Part 5](https://redux.js.org/tutorials/essentials/part-5-async-logic)).
* **Normalize `unknown` errors into serializable payloads:** In `// @ts-check` with `strict: true`, `catch (error)` binds `error` as `unknown` (or `useUnknownInCatchVariables`). Never put a raw `Error` instance into a dispatched action or Redux state—`Error` is non-serializable and triggers RTK's `serializableCheck` warning ([Redux Style Guide](https://redux.js.org/style-guide/); [Serializable State Invariant Middleware](https://redux-toolkit.js.org/api/serializableStateInvariantMiddleware)). Normalize it into a plain serializable object (matching RTK's `SerializedError` shape `{ name?, message?, stack?, code? }` or a domain `{ message, code }` contract from [`index.d.ts` `SerializedError`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@reduxjs/toolkit/dist/index.d.ts#L793-L798)):

```js
// @ts-check
/** @import { SerializedAppError } from './store.types.ts' */

/**
 * Normalizes an unknown thrown value into a serializable error payload.
 *
 * @param {unknown} error
 * @returns {SerializedAppError}
 */
export const normalizeError = (error) => {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      ...(typeof (/** @type {{ code?: unknown }} */ (error).code) === 'string'
        ? { code: /** @type {{ code: string }} */ (error).code }
        : {}),
    };
  }
  if (typeof error === 'string') {
    return { message: error };
  }
  return { message: 'An unexpected error occurred' };
};
```

* **Catch-and-dispatch vs. rethrow contract:**
  * **Default (catch-and-dispatch):** Catch the error, dispatch the failure event action, and resolve cleanly. This prevents unhandled promise rejections when UI event handlers fire `store.dispatch(loadItems())` without `try / catch`.
  * **Catch-dispatch-and-rethrow:** Only rethrow `error` after dispatching the failure action when callers explicitly `await store.dispatch(submitForm(data))` to branch locally (e.g., keeping a modal open). Document the contract in the thunk's `@returns` / JSDoc prose so callers know whether the returned Promise can reject.

### 3.3 Side-Effect Boundaries (`extraArgument` vs. Explicit Boundary Adapters)

* **`extraArgument` (`thunk.withExtraArgument` / `configureStore`):** `redux-thunk` supports injecting a single dependency container (e.g., `{ api, radio, logger }`) as the third argument to every thunk via `getDefaultMiddleware({ thunk: { extraArgument } })` or `withExtraArgument(extra)` ([Writing Logic with Thunks](https://redux.js.org/usage/writing-logic-with-thunks); [`redux-thunk.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/redux-thunk/dist/redux-thunk.d.ts#L53-L58); [`index.d.ts` `ThunkMiddlewareFor`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@reduxjs/toolkit/dist/index.d.ts#L459-L465)).
* **Explicit boundary adapters (e.g., Marionette Radio):** Whether dependencies arrive via `extraArgument` or an imported request/channel adapter module, keep external I/O behind a single boundary so tests can stub requests cleanly (such as `spyOnRequest` / `spyOnChannel` in [`redux-tdd-mocha-jasmine.instructions.md`](file:///Users/sebastian/Projects/lit-lion-experiment/docs/templates/copilot-es2024/.github/instructions/redux-tdd-mocha-jasmine.instructions.md#L48-L60)) without mocking `fetch` or UI components.

---

## 4. TypeScript + ES2024 JS + JSDoc (`// @ts-check`) Typing Patterns

### 4.1 How `ThunkAction` and `ThunkDispatch` Work in `redux-thunk` / RTK

From [`node_modules/redux-thunk/dist/redux-thunk.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/redux-thunk/dist/redux-thunk.d.ts#L14-L35) (re-exported by `@reduxjs/toolkit` at [`index.d.ts` line 9](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@reduxjs/toolkit/dist/index.d.ts#L9)):

```ts
type ThunkAction<ReturnType, State, ExtraThunkArg, BasicAction extends Action> = (
  dispatch: ThunkDispatch<State, ExtraThunkArg, BasicAction>,
  getState: () => State,
  extraArgument: ExtraThunkArg,
) => ReturnType;
```

* `ThunkDispatch<State, ExtraThunkArg, BasicAction>` has three call overloads: dispatching a `ThunkAction<ReturnType, ...>` returns `ReturnType`, dispatching a `BasicAction` returns that action, plus a union overload for inference ([`redux-thunk.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/redux-thunk/dist/redux-thunk.d.ts#L14-L21)).
* `UnknownAction` (replaces legacy `AnyAction` in Redux 5 / RTK 2) serves as the default `BasicAction` in `ThunkMiddlewareFor` ([`index.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@reduxjs/toolkit/dist/index.d.ts#L459-L465)).

### 4.2 Type-Only `.ts` Contract + ES2024 JS (`// @ts-check`) `createThunk` Setup

Keep all type definitions in `.ts` contract modules using only erasable type declarations (`interface`, `type`, `import type`, `export type`)—compatible with `verbatimModuleSyntax` and `erasableSyntaxOnly` ([`typescript-type-contracts.instructions.md`](file:///Users/sebastian/Projects/lit-lion-experiment/docs/templates/copilot-es2024/.github/instructions/typescript-type-contracts.instructions.md); [JSDoc Reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html)):

```ts
// store.types.ts (strictly type-only)
import type { Action, ThunkAction, ThunkDispatch, UnknownAction } from '@reduxjs/toolkit';

export interface SerializedAppError {
  name?: string;
  message: string;
  code?: string;
}

export interface ThunkDependencies {
  ordersApi: {
    submit: (orderId: string, draft: OrderDraft) => Promise<OrderReceipt>;
  };
}

export interface OrderDraft {
  items: string[];
  notes: string;
}

export interface OrderReceipt {
  id: string;
  submittedAt: string;
}

export type RequestStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface OrdersState {
  items: OrderReceipt[];
  draftsById: Record<string, OrderDraft>;
  status: RequestStatus;
  error: SerializedAppError | null;
}

export interface RootState {
  orders: OrdersState;
}

export type AppDispatch = ThunkDispatch<RootState, ThunkDependencies, UnknownAction>;

export type AppThunk<
  TReturn = Promise<void>,
  TState = RootState,
  TExtra = ThunkDependencies,
  TAction extends Action = UnknownAction,
> = ThunkAction<TReturn, TState, TExtra, TAction>;
```

Now consume those contracts in `.js` with `// @ts-check` and `/** @import ... */` (TS 5.5+) ([JSDoc Reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html)). Notice how `createThunk` uses `@template` so `dispatch`, `getState()` (`() => RootState`), and `extra` are inferred automatically inside every thunk body without repeating annotations per thunk:

```js
// @ts-check
/** @import { AppThunk, RootState, ThunkDependencies } from './store.types.ts' */

/**
 * Wraps a manual Redux thunk so `dispatch`, `getState()`, and `extraArgument`
 * receive full type inference from `AppThunk`.
 *
 * @template [TReturn=Promise<void>]
 * @template [TState=RootState]
 * @template [TExtra=ThunkDependencies]
 * @param {AppThunk<TReturn, TState, TExtra>} thunkFn
 * @returns {AppThunk<TReturn, TState, TExtra>}
 */
export const createThunk = (thunkFn) => thunkFn;
```

> **Note on `State` flexibility:** Making `TState` default to `RootState` gives cross-slice thunks full store state by default, while allowing a single-slice helper or isolated test to specialize `TState` (or pass a narrow slice `State` contract derived from `initialState`) via a `@returns {AppThunk<Promise<void>, OrdersState>}` or `@type` annotation when needed.

### 4.3 Deriving `State` from `initialState` in `// @ts-check` JS Without `any` or `readonly` Traps

When deriving `State` from `initialState` in a TypeScript-checked `.js` file, three specific TS JSDoc behaviors require care:

1. **Empty array & `null`/`undefined` inference trap in `.js`:** According to [Type Checking JavaScript Files](https://www.typescriptlang.org/docs/handbook/type-checking-javascript-files.html), in `.js` files (unlike `.ts` files), properties initialized to `null` or `undefined` default to `any`, and properties initialized to `[]` default to `any[]`—**even when `strictNullChecks: true` is enabled**. If you write `const initialState = { items: [], error: null, status: 'idle' }` with no JSDoc type, `typeof initialState` becomes `{ items: any[]; error: any; status: string }`, silently losing type safety across reducers, selectors, and `getState()`.
2. **`/** @type {const} */` (`as const`) `readonly` trap:** Conversely, annotating `initialState` with `/** @type {const} */` marks every property `readonly` and turns `[]` into `readonly []`, which breaks mutable Immer draft updates inside `createSlice` reducers (`state.items.push(...)` or `state.status = 'loading'`) ([RTK Usage with TypeScript](https://redux-toolkit.js.org/usage/usage-with-typescript)). Reserve `/** @type {const} */` strictly for immutable lookup maps/tuples ([`es2024-javascript-jsdoc.instructions.md`](file:///Users/sebastian/Projects/lit-lion-experiment/docs/templates/copilot-es2024/.github/instructions/es2024-javascript-jsdoc.instructions.md#L33-L39)).
3. **Recommended pattern (`@type` or `@satisfies` + cast):**
   * **Standard slices:** Define the `interface` in `.ts` and annotate `initialState` with `/** @type {OrdersState} */`:
     ```js
     // @ts-check
     import { createSlice } from '@reduxjs/toolkit';
     /** @import { OrdersState } from './store.types.ts' */

     /** @type {OrdersState} */
     const initialState = {
       items: [],
       draftsById: {},
       status: 'idle',
       error: null,
     };
     ```
   * **Discriminated union slice states (preserving narrowed initial variant):** When `initialState` is one branch of a discriminated union (e.g., `{ status: 'idle' } | { status: 'loaded'; items: OrderReceipt[] }`), RTK recommends `satisfies SliceState as SliceState` ([RTK Usage with TypeScript](https://redux-toolkit.js.org/usage/usage-with-typescript)). The JSDoc equivalent validates the shape with `@satisfies` while widening the variable to the full union via a parenthesized `@type` cast ([JSDoc Reference](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html)):
     ```js
     /** @import { LoadableOrdersState } from './store.types.ts' */

     const initialState = /** @type {LoadableOrdersState} */ (
       /** @satisfies {LoadableOrdersState} */ ({
         status: 'idle',
       })
     );
     ```
   * **Local `tsconfig.json` note:** While the `copilot-es2024` templates target TS 5.7+ (`target: "es2024"`, `allowJs: true`, `checkJs: false`, `strict: true`, `verbatimModuleSyntax: true`) ([`copilot-es2024` README](file:///Users/sebastian/Projects/lit-lion-experiment/docs/templates/copilot-es2024/README.md#L13-L37)), this repo's root [`tsconfig.json`](file:///Users/sebastian/Projects/lit-lion-experiment/tsconfig.json#L1-L15) currently lists `"target": "es2021"` and `"include": ["src/**/*.ts"]`, so adding `"allowJs": true` (and updating `"target"`/`"lib"` to `"es2024"` and `"include"` to cover `.js`) is required for `tsc --noEmit` to check `// @ts-check` `.js` files in the project build.

---

## References / Primary Sources

* **Redux Style Guide:** [https://redux.js.org/style-guide/](https://redux.js.org/style-guide/)
* **Redux Usage — Writing Logic with Thunks:** [https://redux.js.org/usage/writing-logic-with-thunks](https://redux.js.org/usage/writing-logic-with-thunks)
* **Redux Usage — Usage with TypeScript:** [https://redux.js.org/usage/usage-with-typescript](https://redux.js.org/usage/usage-with-typescript)
* **Redux Essentials, Part 5 — Async Logic and Data Fetching:** [https://redux.js.org/tutorials/essentials/part-5-async-logic](https://redux.js.org/tutorials/essentials/part-5-async-logic)
* **Redux Toolkit — Usage with TypeScript:** [https://redux-toolkit.js.org/usage/usage-with-typescript](https://redux-toolkit.js.org/usage/usage-with-typescript)
* **Redux Toolkit — `createSlice` API:** [https://redux-toolkit.js.org/api/createSlice](https://redux-toolkit.js.org/api/createSlice)
* **Redux Toolkit — `combineSlices` API:** [https://redux-toolkit.js.org/api/combineSlices](https://redux-toolkit.js.org/api/combineSlices)
* **Redux Toolkit — `SerializableStateInvariantMiddleware`:** [https://redux-toolkit.js.org/api/serializableStateInvariantMiddleware](https://redux-toolkit.js.org/api/serializableStateInvariantMiddleware)
* **TypeScript Handbook — Type Checking JavaScript Files:** [https://www.typescriptlang.org/docs/handbook/type-checking-javascript-files.html](https://www.typescriptlang.org/docs/handbook/type-checking-javascript-files.html)
* **TypeScript Handbook — JSDoc Reference:** [https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html](https://www.typescriptlang.org/docs/handbook/jsdoc-supported-types.html)
* **Local Package Declarations:** [`redux-thunk.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/redux-thunk/dist/redux-thunk.d.ts), [`@reduxjs/toolkit/dist/index.d.ts`](file:///Users/sebastian/Projects/lit-lion-experiment/node_modules/@reduxjs/toolkit/dist/index.d.ts)
* **Repo Instruction Templates:** [`copilot-es2024/README.md`](file:///Users/sebastian/Projects/lit-lion-experiment/docs/templates/copilot-es2024/README.md), [`es2024-javascript-jsdoc.instructions.md`](file:///Users/sebastian/Projects/lit-lion-experiment/docs/templates/copilot-es2024/.github/instructions/es2024-javascript-jsdoc.instructions.md), [`typescript-type-contracts.instructions.md`](file:///Users/sebastian/Projects/lit-lion-experiment/docs/templates/copilot-es2024/.github/instructions/typescript-type-contracts.instructions.md), [`redux-tdd-mocha-jasmine.instructions.md`](file:///Users/sebastian/Projects/lit-lion-experiment/docs/templates/copilot-es2024/.github/instructions/redux-tdd-mocha-jasmine.instructions.md)
