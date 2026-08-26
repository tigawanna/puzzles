"use client";

import { useEffect } from "react";
import { Toaster } from "react-hot-toast";
import { useSettingsStore } from "@/lib/strands/stores/settings-store";

export function Providers({ children }: { children: React.ReactNode }) {
  const theme = useSettingsStore((state) => state.theme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  return (
    <>
      {children}
      <Toaster
        position="top-center"
        toastOptions={{
          duration: 2200,
          style: {
            fontFamily: "var(--font-sans)",
            fontWeight: 600,
            background: "var(--surface)",
            color: "var(--foreground)",
            border: "1px solid var(--border)",
          },
        }}
      />
    </>
  );
}
