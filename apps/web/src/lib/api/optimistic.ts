/**
 * Оптимістичні зміни (правило 3 SPRINT-01): інтерфейс змінюється одразу, при помилці
 * стан відкочується, а текст, який ввела людина, не втрачається.
 *
 * Помічник чистий: він не знає про React і TanStack Query, тому його легко тестувати.
 */
export interface OptimisticJob<T> {
  /** Що показати одразу. */
  apply: () => void;
  /** Що зробити на сервері. */
  commit: () => Promise<T>;
  /** Повернути попередній стан, якщо сервер відмовив. */
  rollback: () => void;
}

export interface OptimisticResult<T> {
  ok: boolean;
  value?: T;
  error?: unknown;
}

/** Виконує зміну негайно і відкочує її, якщо сервер відповів помилкою. */
export async function runOptimistic<T>(job: OptimisticJob<T>): Promise<OptimisticResult<T>> {
  job.apply();
  try {
    const value = await job.commit();
    return { ok: true, value };
  } catch (error) {
    job.rollback();
    return { ok: false, error };
  }
}

/** Чи можна повторити дію без втрати введеного тексту. */
export function keepsUserText(before: string, after: string): boolean {
  return after.trim().length > 0 && after.length >= Math.min(before.length, 1);
}
