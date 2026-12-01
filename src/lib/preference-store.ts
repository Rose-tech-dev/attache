"use client";

import { DEFAULT_PREFERENCES, PREFERENCES_COOKIE, parsePreferences, type Preferences } from "./preferences";
const listeners = new Set<() => void>();
export function subscribePreferences(callback: () => void) {
  listeners.add(callback);
  return () => { listeners.delete(callback); };
}
export function getPreferenceSnapshot(): string | null {
  try {
    const value = document.cookie.split("; ").find((part) => part.startsWith(PREFERENCES_COOKIE + "="));
    return value ? decodeURIComponent(value.slice(PREFERENCES_COOKIE.length + 1)) : null;
  } catch { return null; }
}
export function getServerPreferenceSnapshot() { return null; }
export function setPreferences(update: Partial<Preferences>) {
  const preferences = parsePreferences(JSON.stringify({ ...parsePreferences(getPreferenceSnapshot()), ...update }));
  document.cookie = PREFERENCES_COOKIE + "=" + encodeURIComponent(JSON.stringify(preferences)) + "; path=/; max-age=31536000; samesite=lax" + (location.protocol === "https:" ? "; secure" : "");
  const root = document.documentElement;
  root.dataset.density = preferences.density;
  root.dataset.textSize = preferences.textSize;
  root.dataset.motion = preferences.motion;
  for (const listener of listeners) listener();
}
export function resetPreferences() { setPreferences(DEFAULT_PREFERENCES); }
