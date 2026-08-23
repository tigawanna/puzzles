"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useStore, type StoreApi } from "zustand";

/** Factory: React context + Zustand store scoped to a provider tree. */
export function createContextStore<TState>() {
  const StoreContext = createContext<StoreApi<TState> | null>(null);

  function StoreProvider({
    children,
    createStoreFn,
  }: {
    children: ReactNode;
    createStoreFn: () => StoreApi<TState>;
  }) {
    const [store] = useState(() => createStoreFn());
    return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
  }

  function useStoreApi() {
    const store = useContext(StoreContext);
    if (!store) {
      throw new Error("Store hook used outside of its provider");
    }
    return store;
  }

  function useStoreContext<TSelected>(selector: (state: TState) => TSelected): TSelected {
    const store = useStoreApi();
    return useStore(store, selector);
  }

  return { StoreProvider, useStoreApi, useStoreContext };
}
