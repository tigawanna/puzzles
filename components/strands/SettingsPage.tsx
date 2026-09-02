"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/strands/ThemeToggle";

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
        <ul className="overflow-hidden rounded-2xl bg-surface ring-1 ring-border">
          <li className="flex items-center justify-between gap-4 px-4 py-4">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">Appearance</p>
              <p className="mt-0.5 text-xs leading-5 text-muted">Switch between light and dark mode.</p>
            </div>
            <ThemeToggle iconOnly />
          </li>
        </ul>
      </main>
    </div>
  );
}
