import { db, resetDb } from "@/mocks/db";
import { persistReset } from "@/mocks/persist";

export const dynamic = "force-dynamic";

/*
 * Службова адреса поза контрактом: скидає демо-дані до початкових (T-109, T-147).
 * Сегмент динамічний, бо тека з назвою, що починається з «_», у Next.js
 * не потрапляє в маршрути — саме через це POST /mock-api/__dev/reset раніше
 * віддавав 404 і тести не мали чистого стану.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ scope: string }> },
): Promise<Response> {
  const { scope } = await context.params;
  /* Поза службовим режимом адреси немає (T-201): у CI змінна задана. */
  if (process.env.NEXT_PUBLIC_DEV_TOOLS !== "1" || (scope !== "__dev" && scope !== "dev")) {
    /* Текст у словнику не потрібен: службова відповідь для тестів, не для екрана. */
    return Response.json({ title: "404" }, { status: 404 });
  }
  resetDb();
  /* Перезапуск після скидання не повертає старих записів (T-201). */
  persistReset(db);
  return Response.json({ data: { status: "reset" } }, { headers: { "cache-control": "no-store" } });
}
