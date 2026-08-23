import { Suspense } from "react";
import { EditorShell } from "@/components/strands/EditorShell";
import { getLatestServerDraft } from "@/lib/strands/queries/games";

/** Admin: stream the latest draft into EditorShell. */
export const dynamic = "force-dynamic";

export default function AdminPage() {
  const draftPromise = getLatestServerDraft();

  return (
    <Suspense
      fallback={
        <div className="flex min-h-full items-center justify-center text-sm text-muted">
          Loading editor…
        </div>
      }
    >
      <EditorShell draftPromise={draftPromise} />
    </Suspense>
  );
}
