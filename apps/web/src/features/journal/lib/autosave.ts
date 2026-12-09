/**
 * Автозбереження запису (T-114): чистий редюсер станів.
 * Компонент не тримає логіку в собі, тому її можна перевірити тестами.
 */
export type SaveStatus = "idle" | "saving" | "saved" | "error";

export interface SaveState {
  status: SaveStatus;
  savedAt: string | null;
  dirty: boolean;
}

export type SaveEvent =
  | { type: "edit" }
  | { type: "save-start" }
  | { type: "save-ok"; at: string }
  | { type: "save-fail" };

export const initialSaveState: SaveState = { status: "idle", savedAt: null, dirty: false };

/** Повертає новий стан; вхідний не змінює. */
export function saveReducer(state: SaveState, event: SaveEvent): SaveState {
  switch (event.type) {
    case "edit":
      return { ...state, dirty: true, status: "idle" };
    case "save-start":
      return { ...state, status: "saving" };
    case "save-ok":
      return { status: "saved", savedAt: event.at, dirty: false };
    case "save-fail":
      return { ...state, status: "error", dirty: true };
    default:
      return state;
  }
}

/** Запис створюється лише коли є текст (T-114): порожня чернетка не йде на сервер. */
export function shouldPersist(entryId: string | null, body: string): boolean {
  if (entryId) return true;
  return body.trim().length > 0;
}
