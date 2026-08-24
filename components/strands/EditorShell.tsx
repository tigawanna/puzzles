"use client";

import { use } from "react";
import { PuzzleEditor } from "@/components/strands/PuzzleEditor";
import type { EditorDraftFields } from "@/lib/strands/stores/defaults";
import { EditorStoreProvider } from "@/lib/strands/stores/editor-store";

/** Client boundary: unwrap the RSC draft promise and mount the editor store. */
export function EditorShell({
  draftPromise,
  persistLocal = true,
  storeKey = "scratch",
}: {
  draftPromise: Promise<EditorDraftFields | null>;
  /** When false, load server draft only (edit-by-id) — skip localStorage overlay. */
  persistLocal?: boolean;
  storeKey?: string;
}) {
  const serverDraft = use(draftPromise);

  return (
    <EditorStoreProvider
      key={storeKey}
      initialDraft={serverDraft ?? undefined}
      persistLocal={persistLocal}
    >
      <PuzzleEditor />
    </EditorStoreProvider>
  );
}
