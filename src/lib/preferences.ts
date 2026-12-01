import { WORKSPACE_LINKS, workspaceRole, getWorkspaceLinks } from "./workspace-links";

export const PREFERENCES_COOKIE = "attache-preferences";
export type Preferences = {
  density: "comfortable" | "compact";
  textSize: "default" | "large";
  motion: "system" | "reduced";
  startPage: string;
};
export const DEFAULT_PREFERENCES: Preferences = {
  density: "comfortable", textSize: "default", motion: "system", startPage: "dashboard",
};
const START_KEYS = new Set<string>(Object.values(WORKSPACE_LINKS).flatMap((items) => items.map((item) => item.key)));
export function parsePreferences(raw: string | null | undefined): Preferences {
  try {
    const value: unknown = JSON.parse(raw ?? "{}");
    if (!value || typeof value !== "object" || Array.isArray(value)) return { ...DEFAULT_PREFERENCES };
    const p = value as Record<string, unknown>;
    return {
      density: p.density === "compact" ? "compact" : "comfortable",
      textSize: p.textSize === "large" ? "large" : "default",
      motion: p.motion === "reduced" ? "reduced" : "system",
      startPage: typeof p.startPage === "string" && START_KEYS.has(p.startPage) ? p.startPage : "dashboard",
    };
  } catch { return { ...DEFAULT_PREFERENCES }; }
}
export function getStartPage(role: string, key: string, logbookAvailable = true): string {
  const links = getWorkspaceLinks(workspaceRole(role), logbookAvailable);
  return links.find((item) => item.key === key)?.href ?? links[0].href;
}
