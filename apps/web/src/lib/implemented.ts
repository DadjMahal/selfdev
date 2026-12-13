/**
 * Модулі, які вже мають власну сторінку, а не заглушку.
 * Єдине джерело для карти світів: «Готово N із 25» рахується звідси.
 */
export const IMPLEMENTED_MODULE_IDS: readonly string[] = ["today", "inbox", "journal", "growth"];

export function isImplemented(moduleId: string): boolean {
  return IMPLEMENTED_MODULE_IDS.includes(moduleId);
}
