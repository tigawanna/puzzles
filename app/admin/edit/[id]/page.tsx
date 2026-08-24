import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EditorShell } from "@/components/strands/EditorShell";
import { getEditorDraftById } from "@/lib/strands/queries/games";

export const dynamic = "force-dynamic";

export default async function AdminEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const draft = await getEditorDraftById(id);
  if (!draft) notFound();

  return (
    <Suspense
      fallback={
        <div className="flex min-h-full items-center justify-center text-sm text-muted">
          Loading game…
        </div>
      }
    >
      <EditorShell
        draftPromise={Promise.resolve(draft)}
        persistLocal={false}
        storeKey={id}
      />
    </Suspense>
  );
}
