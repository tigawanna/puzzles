"use client";

import { ThemeToggle } from "@/components/strands/ThemeToggle";

/** Shared settings body for the in-game modal and `/settings` page. */
export function SettingsPanel() {
  return (
    <ul className="overflow-hidden rounded-2xl bg-background/60 ring-1 ring-border">
      <li className="flex items-center justify-between gap-4 px-4 py-4">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">Appearance</p>
          <p className="mt-0.5 text-xs leading-5 text-muted">Switch between light and dark mode.</p>
        </div>
        <ThemeToggle iconOnly />
      </li>
    </ul>
  );
}
