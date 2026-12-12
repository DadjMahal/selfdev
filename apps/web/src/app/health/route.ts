import manifest from "../../../package.json";
import { defaultGitDir, readRepoInfo, UNKNOWN, type RepoInfo } from "@/lib/git-info";
import { persistPath } from "@/mocks/persist";

export const dynamic = "force-dynamic";

/**
 * Момент старту процесу: обчислюється один раз на модуль, тому між запитами не змінюється.
 * Не залежить від часу людини й не бере участі в демо-станах.
 */
const STARTED_AT = new Date().toISOString();

/**
 * Службова перевірка готовності (T-108, T-138, T-140): CI і compose чекають на неї.
 *
 * У dev-режимі коміт і гілка читаються з `.git` на кожен запит, тому мітка показує
 * поточний код без перезапуску контейнера. У production-збиранні значення вбудовані
 * під час збирання (`NEXT_PUBLIC_BUILD_SHA`, `GIT_BRANCH`). Даних людини тут немає.
 */
/** Порожнє значення змінної збирання означає `unknown`, а не порожній рядок. */
function fromEnv(value: string | undefined): string {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? UNKNOWN : trimmed;
}

export function GET(): Response {
  const isDev = process.env.NODE_ENV !== "production";

  const repo: RepoInfo = isDev
    ? readRepoInfo({ gitDir: defaultGitDir() })
    : { commit: UNKNOWN, branch: UNKNOWN };

  const commit = isDev ? repo.commit : fromEnv(process.env.NEXT_PUBLIC_BUILD_SHA ?? process.env.GIT_SHA);
  const branch = isDev ? repo.branch : fromEnv(process.env.GIT_BRANCH);

  return Response.json(
    {
      status: "ok",
      version: manifest.version,
      commit,
      branch,
      mode: isDev ? "development" : "production",
      started_at: STARTED_AT,
      /* Дані живуть у файлі або лише в пам'яті (T-200). Шляху тут немає. */
      data: persistPath() ? "file" : "memory",
    },
    { headers: { "cache-control": "no-store" } },
  );
}
