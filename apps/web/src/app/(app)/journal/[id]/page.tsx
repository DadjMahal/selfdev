import { Suspense } from "react";

import { JournalEditorScreen } from "@/features/journal/JournalEditorScreen";

export const dynamic = "force-dynamic";

export default async function JournalEntryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense>
      <JournalEditorScreen entryId={id} />
    </Suspense>
  );
}
