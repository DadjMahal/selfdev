export type ThemeChoice = "shadow" | "light" | "system";
export type ResolvedTheme = "shadow" | "light";

export const THEME_STORAGE_KEY = "ms-theme";
export const THEME_COOKIE_NAME = "ms-theme";

export const THEME_CHOICES: readonly ThemeChoice[] = ["shadow", "light", "system"];

export function isThemeChoice(value: unknown): value is ThemeChoice {
  return value === "shadow" || value === "light" || value === "system";
}

export function resolveTheme(choice: ThemeChoice, prefersLight: boolean): ResolvedTheme {
  if (choice === "system") return prefersLight ? "light" : "shadow";
  return choice;
}

export function parseStoredTheme(value: string | null | undefined): ThemeChoice {
  return isThemeChoice(value) ? value : "system";
}

/**
 * Скрипт виконується до першого малювання: бере тему з localStorage, інакше з
 * prefers-color-scheme, і ставить data-theme на <html>. Так немає миготіння при перезавантаженні.
 */
export const themeInitScript = `(function(){try{var k="${THEME_STORAGE_KEY}";var v=localStorage.getItem(k);if(v!=="shadow"&&v!=="light"&&v!=="system"){v="system";}var m=window.matchMedia("(prefers-color-scheme: light)").matches;var r=v==="system"?(m?"light":"shadow"):v;document.documentElement.setAttribute("data-theme",r);document.documentElement.dataset.themeChoice=v;document.documentElement.style.colorScheme=r==="light"?"light":"dark";}catch(e){document.documentElement.setAttribute("data-theme","shadow");}})();`;
