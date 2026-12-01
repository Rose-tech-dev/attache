export const THEME_COOKIE = "theme";
export const THEME_VALUES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEME_VALUES)[number];

export function isTheme(value: string | undefined): value is Theme {
  return !!value && (THEME_VALUES as readonly string[]).includes(value);
}

// A minimal external store (cookie + DOM class) that useSyncExternalStore
// can read/subscribe to. This keeps ThemeToggle free of useState/useEffect:
// getServerSnapshot returns undefined (no highlighted option) on the server
// and on the client's first hydration pass, matching exactly — no mismatch
// — then getSnapshot takes over once mounted, reading the real value.
const listeners = new Set<() => void>();

export function subscribeTheme(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function getTheme(): Theme {
  const match = document.cookie.match(/(?:^|; )theme=([^;]*)/);
  const value = match ? decodeURIComponent(match[1]) : undefined;
  return isTheme(value) ? value : "system";
}

export function getServerTheme(): Theme {
  return "system";
}

export function setTheme(theme: Theme): void {
  const isDark =
    theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", isDark);
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
  for (const listener of listeners) listener();
}
