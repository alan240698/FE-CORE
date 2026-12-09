"use client";

import { useRef } from "react";
import { Provider } from "react-redux";
import { makeStore } from "./index";
import type { ReducersMapObject } from "./index";

/**
 * One store per mount (RTK's Next.js App Router pattern); apps pass `extraReducers`.
 * Use from a "use client" providers.tsx, not layout.tsx: reducers can't cross the
 * Server->Client boundary.
 */
export function StoreProvider<TExtra extends ReducersMapObject>({
  extraReducers,
  children,
}: {
  extraReducers?: TExtra;
  children: React.ReactNode;
}) {
  const storeRef = useRef<ReturnType<typeof makeStore<TExtra>> | null>(null);
  storeRef.current ??= makeStore(extraReducers as TExtra);

  return <Provider store={storeRef.current}>{children}</Provider>;
}
