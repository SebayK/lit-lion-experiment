---
description: "ES2024 Redux Toolkit slice and manual thunk standards (slice-bound createThunk, State from initialState, JSDoc + .ts contracts)"
applyTo: "**/*.thunks.js,**/*.slice.js"
---

# ES2024 Redux Slices & Manual Thunks Standards

Author Redux Toolkit slices (`*.slice.js`) and manual thunks (`*.thunks.js`) in ES2024 JavaScript (`// @ts-check`) backed by type-only `.ts` contracts, without `createAsyncThunk` or RTK Query.

> **Adopter setup:** When copying this template into a target repository, replace the placeholder imports (`buildCreateThunk`, `normalizeError`, and service/Radio helpers) with your project's actual module paths, and enforce the unidirectional import boundary with `dependency-cruiser`.

## 1. Architecture & Dependency Direction

- Start every new `*.slice.js` and `*.thunks.js` file with `// @ts-check` and import type contracts via `/** @import { ... } from '...' */`.
- Maintain a strict unidirectional dependency graph:
  `*.types.ts` → `*.slice.js` → `*.thunks.js` → UI / controllers
- Keep `*.slice.js` completely free of imports from `*.thunks.js` or UI modules. If you detect a circular or reverse dependency, report it immediately and recommend fixing/enforcing the rule in `.dependency-cruiser.*`.

## 2. Slices, `initialState`, and `State` (`*.slice.js`)

- **Derive `initialState` typing from `.ts` contracts:** Define the slice `interface` in `*.types.ts` and annotate `initialState` in `*.slice.js` with `/** @type {OrdersState} */` (so `[]`, `null`, and `undefined` fields do not widen to `any` / `any[]` under JS type checking).
- **Discriminated-union slice states:** Validate with `@satisfies` and widen with a parenthesized `@type` cast (`const initialState = /** @type {LoadableState} */ (/** @satisfies {LoadableState} */ ({ status: 'idle' }));`).
- **Keep `initialState` mutable for Immer:** Reserve `/** @type {const} */` for constant lookup maps, never on `initialState`, so `createSlice` draft mutations stay writable.
- **Model lifecycle as a state machine:** Track async state with `status: 'idle' | 'loading' | 'succeeded' | 'failed'` and `error: SerializedAppError | null`, exposing derived boolean selectors (such as `selectOrdersLoading`) for UI or test callers when needed.
- **Model actions as domain events:** Name reducers after domain events (`submissionStarted`, `submissionSucceeded`, `submissionFailed`) rather than field setters (`setLoading`, `setError`), expose a `reset...` action for test isolation, and expose slice-level selectors (`slice.selectors` or `State`-scoped functions) usable directly on local slice `State`.

```js
// @ts-check
import { createSlice } from '@reduxjs/toolkit';
// ADOPTER TODO: import your project's slice thunk helper (e.g. buildCreateThunk)
/** @import { PayloadAction } from '@reduxjs/toolkit' */
/** @import { OrdersState, OrderSubmissionPayload, SerializedAppError } from './orders.types.ts' */

/** @type {OrdersState} */
const initialState = {
  items: [],
  status: 'idle',
  error: null,
};

export const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    submissionStarted: (state) => {
      state.status = 'loading';
      state.error = null;
    },
    /** @param {PayloadAction<OrderSubmissionPayload>} action */
    submissionSucceeded: (state, action) => {
      state.status = 'succeeded';
      state.items.push(action.payload.receipt);
    },
    /** @param {PayloadAction<SerializedAppError>} action */
    submissionFailed: (state, action) => {
      state.status = 'failed';
      state.error = action.payload;
    },
    resetOrders: () => initialState,
  },
  selectors: {
    selectOrdersStatus: (state) => state.status,
    selectOrdersLoading: (state) => state.status === 'loading',
    selectCanSubmitOrder: (state) => state.status !== 'loading',
    selectOrdersError: (state) => state.error,
  },
});

export const { submissionStarted, submissionSucceeded, submissionFailed, resetOrders } =
  ordersSlice.actions;
export const { selectOrdersStatus, selectOrdersLoading, selectCanSubmitOrder, selectOrdersError } =
  ordersSlice.selectors;
```

## 3. Authoring Thunks (`*.thunks.js`)

- **Use thunks intentionally:** Dispatch slice actions directly for pure synchronous updates that need neither I/O nor `getState()`. Introduce a thunk when orchestrating async I/O, reading `getState()` before acting, or where a single-purpose command thunk is genuinely warranted by the feature boundary.
- **Use the slice-bound `createThunk` builder:** Author every thunk via the project's slice-aware thunk builder (`buildCreateThunk` / slice-bound `createThunk`) with the 2-argument `(dispatch, getState)` signature—use it instead of `createAsyncThunk`, RTK Query, `extraArgument`, or raw `(dispatch, getState) => ...` arrows so `getState()` is automatically typed with the slice `State`.
- **JSDoc on exported thunk creators:** Document input parameters with `@param`, and **omit `@returns`** so TypeScript infers the return type directly from `createThunk(...)` (an intentional exception to the general exported-function `@returns` rule in `es2024-javascript-jsdoc.instructions.md`).
- **Read `getState()` through slice selectors:** Call exported slice-level selectors (`selectCanSubmitOrder(getState())`) instead of reading nested properties inline. Re-read `getState()` after synchronous `dispatch(...)` if updated state is needed, and **always re-read `getState()` after every `await`** before making post-await decisions.

```js
// @ts-check
import {
  buildCreateThunk, // ADOPTER TODO: replace with your slice helper / buildCreateThunk import
  ordersSlice,
  selectCanSubmitOrder,
  selectOrdersStatus,
  submissionFailed,
  submissionStarted,
  submissionSucceeded,
} from './orders.slice.js';
import { submitOrderRequest } from './orders.service.js';
import { normalizeError } from '../../shared/normalize-error.js'; // ADOPTER TODO
/** @import { SubmitOrderParams } from './orders.types.ts' */

const createThunk = buildCreateThunk(ordersSlice);

/**
 * Submits an order draft and records the receipt or normalized error.
 *
 * @param {SubmitOrderParams} params
 */
export const submitOrder = (params) =>
  createThunk(async (dispatch, getState) => {
    if (!selectCanSubmitOrder(getState())) {
      return;
    }

    dispatch(submissionStarted());

    try {
      const receipt = await submitOrderRequest(params);
      if (selectOrdersStatus(getState()) !== 'loading') {
        return; // e.g., slice was reset while request was in flight
      }
      dispatch(submissionSucceeded({ receipt }));
    } catch (error) {
      dispatch(submissionFailed(normalizeError(error)));
    }
  });
```

## 4. Async Control Flow, Errors, and I/O Boundaries

- **One semantic dispatch per logical step:** Dispatch a single event action (`submissionSucceeded`) with the complete serializable payload and let the reducer transition `status`, data, and `error` together rather than dispatching sequential setter actions.
- **Pre-flight and race-condition guards:** Guard duplicate submissions via `getState()` before starting async work. When newer calls can supersede older in-flight calls (e.g., search, filtering, reloads), track a `requestId` or forward an `AbortController` `signal` and ignore stale or aborted settlements.
- **Catch-and-dispatch with normalized errors:** Always wrap async work in `try / catch` so `'loading'` never stays stuck and errors are never swallowed silently. Pass `unknown` caught values through a shared `normalizeError(error)` helper to produce a flat, serializable payload (never dispatch raw `Error` instances or non-serializable values), dispatch the failure event action, and resolve cleanly.
- **Strict I/O boundary:** Route external requests exclusively through dedicated service modules or Marionette Radio (`request` / `trigger`), keeping `fetch`, DOM manipulation, and UI/view imports out of `*.thunks.js`.
