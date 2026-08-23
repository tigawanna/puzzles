"use client";

import { use } from "react";
import { PuzzleEditor } from "@/components/strands/PuzzleEditor";
import type { EditorDraftFields } from "@/lib/strands/stores/defaults";
import { EditorStoreProvider } from "@/lib/strands/stores/editor-store";

/** Client boundary: unwrap the RSC draft promise and mount the editor store. */
export function EditorShell({ draftPromise }: { draftPromise: Promise<EditorDraftFields | null> }) {
  const serverDraft = use(draftPromise);

  return (
    <EditorStoreProvider initialDraft={serverDraft ?? undefined}>
      <PuzzleEditor />
    </EditorStoreProvider>
  );
}
