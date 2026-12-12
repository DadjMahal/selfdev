import { Suspense } from "react";

import { JournalEditorScreen } from "@/features/journal/JournalEditorScreen";

// Читає параметри адреси (kind, date, prompt), тому рендериться на кожен запит.
export const dynamic = "force-dynamic";

export default function NewJournalEntryPage() {
  return (
    <Suspense>
      <JournalEditorScreen entryId={null} />
    </Suspense>
  );
}
