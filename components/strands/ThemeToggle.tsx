"use client";

import { Moon, Sun } from "lucide-react";
import { useSettingsStore } from "@/lib/strands/stores/settings-store";
import { useIsClient } from "@/lib/strands/use-is-client";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSettingsStore((state) => state.theme);
  const toggleTheme = useSettingsStore((state) => state.toggleTheme);
  const ready = useIsClient();
  const dark = ready ? theme === "dark" : true;

  return (
    <button
      type="button"
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className={`inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 text-sm font-medium text-foreground ring-1 ring-border ${className}`}
      onClick={toggleTheme}
    >
      {dark ? <Sun className="size-3.5" /> : <Moon className="size-3.5" />}
      {dark ? "Light" : "Dark"}
    </button>
  );
}
