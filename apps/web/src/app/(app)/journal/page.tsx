import type { Metadata } from "next";
import { JournalFeedScreen } from "@/features/journal/JournalFeedScreen";
import { getDictionary } from "@/i18n";

// Стрічка читає фільтри з адреси, тому рендериться на кожен запит.
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return { title: getDictionary().journal.title };
}

export default function JournalPage() {
  return <JournalFeedScreen />;
}
