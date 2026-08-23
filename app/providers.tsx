"use client";

import { DbProvider } from "@tanstack/react-db";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "react-hot-toast";
import { getDbClient, getQueryClient } from "@/lib/strands/db/client";

const dbClient = getDbClient();
const queryClient = getQueryClient();

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <DbProvider client={dbClient}>
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            duration: 2200,
            style: {
              background: "var(--surface-raised)",
              color: "var(--foreground)",
              border: "1px solid var(--border)",
              fontFamily: "var(--font-sans)",
            },
          }}
        />
      </DbProvider>
    </QueryClientProvider>
  );
}
