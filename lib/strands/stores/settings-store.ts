"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

type SettingsState = {
  hapticsEnabled: boolean;
  setHapticsEnabled: (enabled: boolean) => void;
};

/** App-wide prefs (localStorage). Readable outside React via getState(). */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      hapticsEnabled: true,
      setHapticsEnabled: (hapticsEnabled) => set({ hapticsEnabled }),
    }),
    {
      name: "strands-settings",
      partialize: (state) => ({ hapticsEnabled: state.hapticsEnabled }),
    },
  ),
);
