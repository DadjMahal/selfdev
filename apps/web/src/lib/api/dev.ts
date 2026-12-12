/**
 * Службові виклики поза контрактом (T-109). Компоненти не звертаються до fetch
 * напряму — це перевіряє src/lib/api/seam.test.ts.
 */
export async function resetDemoData(): Promise<void> {
  await fetch("/mock-api/__dev/reset", { method: "POST" });
}

/** Мітка версії зі службової перевірки (T-140). */
export type ServiceInfo = {
  version: string;
  commit: string;
  branch: string;
  mode: string;
  /** `file` — дані переживають перезапуск, `memory` — лише до нього (T-200). */
  data: "file" | "memory" | "";
};

/**
 * Читає `/health`. Помилка читання не є збоєм інтерфейсу: без мітки рядок «Версія»
 * просто не показується, тому тут повертається `null`, а не виняток.
 */
export async function fetchServiceInfo(): Promise<ServiceInfo | null> {
  try {
    const response = await fetch("/health", { cache: "no-store" });
    if (!response.ok) return null;
    const data = (await response.json()) as Partial<ServiceInfo>;
    if (typeof data.commit !== "string" || typeof data.branch !== "string") return null;
    return {
      version: typeof data.version === "string" ? data.version : "",
      commit: data.commit,
      branch: data.branch,
      mode: typeof data.mode === "string" ? data.mode : "",
      data: data.data === "file" ? "file" : data.data === "memory" ? "memory" : "",
    };
  } catch {
    return null;
  }
}
