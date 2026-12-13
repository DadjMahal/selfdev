import type { Metadata } from "next";

import { InboxScreen } from "@/features/inbox/InboxScreen";
import { getDictionary } from "@/i18n";

export function generateMetadata(): Metadata {
  return { title: getDictionary().inbox.title };
}

export default function InboxPage() {
  return <InboxScreen />;
}
