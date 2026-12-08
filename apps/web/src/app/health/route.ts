import { readFileSync } from "node:fs";
import { join } from "node:path";

export const dynamic = "force-dynamic";

/**
 * Службова перевірка готовності (T-108): CI і compose чекають на неї, а не на `/today`.
 * Віддає лише статус і версію — без даних людини.
 */
export function GET(): Response {
  let version = "0.0.0";
  try {
    const manifest = JSON.parse(readFileSync(join(process.cwd(), "apps/web/package.json"), "utf8")) as {
      version?: string;
    };
    version = manifest.version ?? version;
  } catch {
    // у зібраному образі шлях може відрізнятися — версія не критична для перевірки
  }

  return Response.json(
    { status: "ok", version },
    { headers: { "cache-control": "no-store" } },
  );
}
