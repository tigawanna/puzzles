"use client";

import { Toaster } from "react-hot-toast";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <>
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
    </>
  );
}
