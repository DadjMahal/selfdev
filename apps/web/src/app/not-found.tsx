import Link from "next/link";
import { WorldSign } from "@/components/worlds/WorldSign";
import { getDictionary } from "@/i18n";

export default function NotFound() {
  const t = getDictionary();
  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-5 px-6 text-center">
      <WorldSign world="outer" size={48} className="text-accent" />
      <p className="font-mono text-sm text-fg-muted">404</p>
      <h1 className="font-display text-3xl leading-tight text-fg">{t.errors.notFoundTitle}</h1>
      <p className="measure text-sm text-fg-secondary">{t.errors.notFoundDescription}</p>
      <Link
        href="/map"
        className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 text-sm text-on-accent"
      >
        {t.errors.notFoundAction}
      </Link>
    </div>
  );
}
