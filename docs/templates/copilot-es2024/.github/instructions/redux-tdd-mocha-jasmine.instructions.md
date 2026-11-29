---
description: "ES2024 TDD practices for Redux Toolkit (createSlice, createThunk) tests using Mocha runner, Jasmine assertions/spies, and Marionette stubs"
applyTo: "**/*.spec.js"
---

# ES2024 Redux TDD Standards (Mocha + Jasmine + Marionette)

Author unit and integration tests for Redux Toolkit (`createSlice`, selectors, `createThunk`) in ES2024 JavaScript using Mocha as the test runner and Jasmine for assertions and spies.

## 1. Type-Checking in `.spec.js` (`// @ts-check`)

- `// @ts-check` is **optional** in `.spec.js` files. Before authoring or updating tests in a repository without an established convention in existing `.spec.js` files, ask the user whether `// @ts-check` should also be enabled for test files.
- When `// @ts-check` is enabled in `.spec.js`, pull `.ts` state/payload contracts with `/** @import { ... } from '...' */` and annotate `Promise.withResolvers()` explicitly (`/** @type {PromiseWithResolvers<T>} */ (Promise.withResolvers())`).

## 2. TDD Flow & Anti-Gaming

- **Vertical slices (Red → Green):** Write one failing test for one behavior, implement only the code needed to pass it, then repeat. Build tests incrementally rather than authoring a full horizontal test suite ahead of implementation.
- **Test at public seams:** Describe *what* the slice or thunk guarantees from a caller's perspective so tests survive internal refactors.
- **Independent expected values:** Assert against known-good literals or worked examples rather than recomputing expectations with production logic (avoid tautological tests).
- **Anti-Gaming:** Implement generic domain logic rather than branching on test inputs. When working from pre-authored specification or ticket tests, adapt the implementation rather than editing test assertions.

## 3. Mocha Runner & Jasmine Assertions

- Use global Mocha lifecycle hooks (`describe`, `it`, `beforeEach`, `afterEach`) and global Jasmine assertions/spies (`expect`, `jasmine.createSpy`, `jasmine.createSpyObj`, `spyOn`, `jasmine.clock()`). Keep Jest (`jest.*`), Vitest (`vi.*`), and Chai APIs out of `.spec.js` files.
- Use `function ()` instead of an arrow function on `describe` or `it` only when accessing Mocha's `this` context (such as `this.timeout(...)`).
- Restore any installed test clocks (`jasmine.clock().uninstall()`) and temporary spies in `afterEach`.
- Keep focused/skipped markers (`it.only`, `describe.only`, `it.skip`) out of finished test files.

## 4. Redux Toolkit Seams (`createSlice` & `createThunk`)

- **Shared store + `beforeEach` reset:** Import the shared `store` and slice `reset...` actions; reset the slice under test (and any collaborating slices touched by `extraReducers` or `getState()`) inside `beforeEach`:
  ```js
  beforeEach(() => {
    store.dispatch(resetOrders());
    store.dispatch(resetClientProfile());
  });
  ```
- **Assert through selectors:** Dispatch actions or thunks against `store` and observe state via exported selectors instead of testing private helpers or reading unexposed internal structure.
- **Custom `createThunk` pattern:** Author and test async/side-effect logic exclusively through the project's `createThunk` helper rather than `createAsyncThunk` or ad-hoc `(dispatch, getState) => ...` functions:
  ```js
  const submitOrder = (params) =>
    createThunk(async (dispatch, getState) => {
      // dispatch explicit slice actions for loading, success, and error states
    });
  ```
- **Explicit state transitions:** Because `createThunk` does not emit automatic `.pending`, `.fulfilled`, or `.rejected` lifecycle actions, test both success and failure paths by invoking `await store.dispatch(submitOrder(params))` and asserting the state produced by the explicitly dispatched slice actions.

## 5. System Boundaries (Marionette `spyOnRequest` & `spyOnChannel`)

- Stub external API/service communication strictly at the Marionette Radio boundary using `spyOnRequest` and `spyOnChannel` rather than mocking `fetch` or internal slice collaborators.
- Both helpers accept callbacks/functions as well as static values or promises. When verifying request payloads or call counts, pass a Jasmine spy as the handler:
  ```js
  const requestSpy = jasmine.createSpy('fetchProfile').and.resolveTo(profileFixture);
  spyOnRequest({
    'service:profile:request': requestSpy,
  });

  await store.dispatch(loadProfile({ id: '123' }));
  expect(requestSpy).toHaveBeenCalledWith({ id: '123' });
  ```

## 6. ES2024 Idioms in Redux Tests

- **Intermediate states & async races (`Promise.withResolvers`):** Hold a stubbed request open to assert loading state before settlement, or control settlement order across concurrent dispatches:
  ```js
  const { promise, resolve } = Promise.withResolvers();
  const loadSpy = jasmine.createSpy('loadItems').and.returnValue(promise);
  spyOnRequest({ 'service:items:request': loadSpy });

  const pendingDispatch = store.dispatch(loadItems());
  expect(selectItemsLoading(store.getState())).toBe(true);

  resolve([itemFixture]);
  await pendingDispatch;
  expect(selectItems(store.getState())).toEqual([itemFixture]);
  ```
- **Grouping selectors (`Object.groupBy` / `Map.groupBy`):** `Object.groupBy` returns a `null`-prototype object (`Partial<Record<K, T[]>>`), which can mismatch plain `{}` literals in strict prototype-checking `toEqual` matchers. Assert per bucket (`expect(grouped.active ?? []).toEqual([...])`) or normalize with `{ ...grouped }`.
- **Immutable fixture variants:** Derive per-test fixture variations with non-mutating methods (`toSorted()`, `toReversed()`, `toSpliced()`, `with()`) or object spreads so shared fixtures stay untouched across tests.

## 7. Verification Before Finishing

- Run the project's Mocha test command and confirm all relevant `.spec.js` suites pass.
- When `// @ts-check` is active for tests, also run `tsc --noEmit` and confirm zero errors.
