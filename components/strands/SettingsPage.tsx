"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSettingsStore } from "@/lib/strands/stores/settings-store";

export function SettingsPage() {
  const hapticsEnabled = useSettingsStore((state) => state.hapticsEnabled);
  const setHapticsEnabled = useSettingsStore((state) => state.setHapticsEnabled);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setReady(true);
  }, []);

  // Persist may rehydrate before React hydrates — keep SSR/first paint stable.
  const on = ready ? hapticsEnabled : true;

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center gap-3 px-4 py-3 md:px-8">
        <Link
          href="/"
          aria-label="Back to game"
          className="rounded-full p-1.5 text-muted hover:bg-surface hover:text-foreground"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <h1 className="text-lg font-semibold tracking-tight">Settings</h1>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-4 pb-10">
        <ul className="divide-y divide-border overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
          <li className="flex items-center justify-between gap-4 px-4 py-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Haptics</p>
              <p className="mt-0.5 text-xs leading-5 text-muted">
                Vibration feedback when selecting letters and finding words.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-label="Haptics"
              data-on={on ? "true" : undefined}
              className="relative h-7 w-12 shrink-0 rounded-full bg-faint/55 transition-colors data-[on=true]:bg-accent"
              onClick={() => setHapticsEnabled(!hapticsEnabled)}
            >
              <span
                data-on={on ? "true" : undefined}
                className="absolute top-0.5 left-0.5 size-6 rounded-full bg-background shadow-sm transition-transform data-[on=true]:translate-x-5"
              />
            </button>
          </li>
        </ul>
      </main>
    </div>
  );
}
