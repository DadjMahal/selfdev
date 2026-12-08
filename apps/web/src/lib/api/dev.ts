/**
 * Службові виклики поза контрактом (T-109). Компоненти не звертаються до fetch
 * напряму — це перевіряє src/lib/api/seam.test.ts.
 */
export async function resetDemoData(): Promise<void> {
  await fetch("/mock-api/__dev/reset", { method: "POST" });
}
