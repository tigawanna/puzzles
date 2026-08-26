"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type ThemeMode = "dark" | "light";

type SettingsState = {
  hapticsEnabled: boolean;
  theme: ThemeMode;
  setHapticsEnabled: (enabled: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
};

function applyTheme(theme: ThemeMode) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

/** App-wide prefs (localStorage). Readable outside React via getState(). */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      hapticsEnabled: true,
      theme: "dark",
      setHapticsEnabled: (hapticsEnabled) => set({ hapticsEnabled }),
      setTheme: (theme) => {
        applyTheme(theme);
        set({ theme });
      },
      toggleTheme: () => {
        const theme = get().theme === "dark" ? "light" : "dark";
        applyTheme(theme);
        set({ theme });
      },
    }),
    {
      name: "strands-settings",
      partialize: (state) => ({
        hapticsEnabled: state.hapticsEnabled,
        theme: state.theme,
      }),
      onRehydrateStorage: () => (state) => {
        if (!state) return;
        applyTheme(state.theme);
      },
    },
  ),
);
