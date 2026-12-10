import manifest from "../../../package.json";

export const dynamic = "force-dynamic";

/**
 * Службова перевірка готовності (T-108, T-138): CI і compose чекають на неї.
 * Віддає версію з `package.json` і мітку коміту збирання — без даних людини.
 */
export function GET(): Response {
  const commit = process.env.NEXT_PUBLIC_BUILD_SHA ?? process.env.GIT_SHA ?? "unknown";
  return Response.json(
    { status: "ok", version: manifest.version, commit },
    { headers: { "cache-control": "no-store" } },
  );
}
