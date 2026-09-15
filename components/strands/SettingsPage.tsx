"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { SettingsPanel } from "@/components/strands/SettingsPanel";

/** Standalone route for deep links; in-game settings opens a modal instead. */
export function SettingsPage() {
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
        <SettingsPanel />
      </main>
    </div>
  );
}
