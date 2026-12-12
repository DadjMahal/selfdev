import type { Metadata } from "next";
import { TodayScreen } from "@/features/today/TodayScreen";
import { getDictionary } from "@/i18n";

export function generateMetadata(): Metadata {
  return { title: getDictionary().today.title };
}

export default function TodayPage() {
  return <TodayScreen />;
}
