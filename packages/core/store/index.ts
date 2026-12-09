import { configureStore, createListenerMiddleware } from "@reduxjs/toolkit";
import type { Reducer, ReducersMapObject } from "@reduxjs/toolkit";
import { authReducer, setCredentials, signedOut } from "../auth/authSlice";
import type { AuthState } from "../auth/authSlice";
import { sessionApi } from "../auth/authSession";
import { baseApi } from "./baseApi";

/** Core-owned state keys; reusing one in `extraReducers` would silently replace core's reducer. */
export const CORE_REDUCER_KEYS = ["auth", baseApi.reducerPath, sessionApi.reducerPath] as const;

function assertNoCoreKeys(extraReducers: ReducersMapObject | undefined): void {
  const clash = Object.keys(extraReducers ?? {}).filter((key) =>
    (CORE_REDUCER_KEYS as readonly string[]).includes(key),
  );
  if (clash.length > 0) {
    throw new Error(
      `extraReducers may not use a key core already owns: ${clash.join(", ")}. ` +
        "Name the module's reducer after the module instead.",
    );
  }
}

/**
 * Wipes the API cache when the user changes (`signedOut`, or a session for a different
 * user), so the next user never sees the previous user's data. Not on
 * `clearCredentials`: a reset there makes mounted queries refetch into the same 401.
 */
function createSessionCacheListener() {
  const listener = createListenerMiddleware();
  const resetApiCaches = (dispatch: (action: unknown) => unknown) => {
    dispatch(baseApi.util.resetApiState());
    dispatch(sessionApi.util.resetApiState());
  };

  listener.startListening({
    actionCreator: signedOut,
    effect: (_action, api) => resetApiCaches(api.dispatch),
  });
  listener.startListening({
    actionCreator: setCredentials,
    effect: (action, api) => {
      const previousUserId = (api.getOriginalState() as { auth: AuthState }).auth.user?.id;
      const nextUserId = action.payload.user?.id;
      if (previousUserId && nextUserId && previousUserId !== nextUserId) {
        resetApiCaches(api.dispatch);
      }
    },
  });
  return listener;
}

/**
 * Apps add state via `extraReducers`; never edit this file for a module. Called by
 * `StoreProvider`, so apps type state with `InferRootState<TExtra>` (inferring from
 * `makeStore`'s return type loses TExtra's keys) and react-redux `.withTypes<T>()`.
 */
export function makeStore<TExtra extends ReducersMapObject>(extraReducers?: TExtra) {
  assertNoCoreKeys(extraReducers);
  // Per store, never module-level, so it can't dispatch into another store.
  const sessionCacheListener = createSessionCacheListener();

  return configureStore({
    reducer: {
      auth: authReducer,
      [baseApi.reducerPath]: baseApi.reducer,
      [sessionApi.reducerPath]: sessionApi.reducer,
      ...extraReducers,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware()
        .prepend(sessionCacheListener.middleware)
        .concat(baseApi.middleware, sessionApi.middleware),
  });
}

// Types for apps without extraReducers. Apps with them use InferRootState.
export type AppStore = ReturnType<typeof makeStore<Record<string, never>>>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];

// Core RootState plus each extra reducer's state. AppDispatch needs no variant.
export type InferRootState<TExtra extends ReducersMapObject> = RootState & {
  [K in keyof TExtra]: TExtra[K] extends Reducer<infer TState> ? TState : never;
};

export { baseApi };
export type { Reducer, ReducersMapObject };
