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
            fontFamily: "var(--font-sans)",
            fontWeight: 600,
          },
        }}
      />
    </>
  );
}
