import { resetDb } from "@/mocks/db";

export const dynamic = "force-dynamic";

/**
 * Службова адреса поза контрактом: скидає демо-дані до початкових (T-109).
 * Потрібна власнику, щоб побачити порожній перший запуск, не чіпаючи код.
 */
export function POST(): Response {
  resetDb();
  return Response.json({ data: { status: "reset" } }, { headers: { "cache-control": "no-store" } });
}
