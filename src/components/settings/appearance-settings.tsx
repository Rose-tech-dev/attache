"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { Logo } from "@/components/logo";
import { getTheme, getServerTheme, setTheme, subscribeTheme, type Theme } from "@/lib/theme";
import { getPreferenceSnapshot, getServerPreferenceSnapshot, resetPreferences, setPreferences, subscribePreferences } from "@/lib/preference-store";
import { parsePreferences } from "@/lib/preferences";
import { getWorkspaceLinks, type WorkspaceRole } from "@/lib/workspace-links";

const themes = [{ value: "light", label: "Light", icon: Sun }, { value: "dark", label: "Dark", icon: Moon }, { value: "system", label: "System", icon: Monitor }] as const;
export function AppearanceSettings({ role, logbookAvailable = true }: { role: WorkspaceRole; logbookAvailable?: boolean }) {
  const links = getWorkspaceLinks(role, logbookAvailable);
  const theme = useSyncExternalStore(subscribeTheme, getTheme, getServerTheme);
  const raw = useSyncExternalStore(subscribePreferences, getPreferenceSnapshot, getServerPreferenceSnapshot);
  const preferences = useMemo(() => parsePreferences(raw), [raw]);
  const [resetMessage, setResetMessage] = useState("");
  return <section className="settings-panel">
    <div className="settings-panel__heading"><div><h2>Your look, your rhythm.</h2><p>Changes here apply to this browser.</p></div>
      <button type="button" className="subtle-button" onClick={() => { setTheme("system"); resetPreferences(); setResetMessage("Appearance reset to the defaults."); }}>Reset appearance</button>
    </div>
    <fieldset className="theme-options"><legend className="sr-only">Color theme</legend>
      {themes.map((option) => <label key={option.value} className={"theme-option" + (theme === option.value ? " is-selected" : "")}>
        <input type="radio" name="theme" value={option.value} checked={theme === option.value} onChange={() => setTheme(option.value as Theme)} />
        <span className={"theme-preview theme-preview--" + option.value} aria-hidden="true"><span className="theme-preview__rail"><Logo size={18} withWordmark={false} /><i /><i /><i /></span><span className="theme-preview__body"><i /><span><i /><i /></span><i /><i /></span></span>
        <span className="theme-option__label"><option.icon size={18} /><span>{option.label}</span><span className="theme-option__check">{theme === option.value && <Check size={13} strokeWidth={3} />}</span></span>
      </label>)}
    </fieldset>
    <div className="setting-row"><div><h3>Page spacing</h3><p>Choose your browsing comfort.</p></div>
      <fieldset className="segmented-control"><legend className="sr-only">Page spacing</legend>{(["comfortable", "compact"] as const).map((value) => <label key={value}><input type="radio" name="density" value={value} checked={preferences.density === value} onChange={() => setPreferences({ density: value })} /><span>{value === "comfortable" ? "Comfortable" : "Compact"}</span></label>)}</fieldset>
    </div>
    <div className="setting-row"><div><h3>Text size</h3><p>Keep things easy to read.</p></div>
      <fieldset className="segmented-control"><legend className="sr-only">Text size</legend>{(["default", "large"] as const).map((value) => <label key={value}><input type="radio" name="textSize" value={value} checked={preferences.textSize === value} onChange={() => setPreferences({ textSize: value })} /><span>{value === "default" ? "Default" : "Large"}</span></label>)}</fieldset>
    </div>
    <div className="setting-row"><div><h3>Reduce motion</h3><p>Limit animations and smooth scrolling.</p></div><button type="button" className="settings-switch" role="switch" aria-checked={preferences.motion === "reduced"} aria-label="Reduce motion" onClick={() => setPreferences({ motion: preferences.motion === "reduced" ? "system" : "reduced" })}><span /></button></div>
    <div className="setting-row"><div><label htmlFor="startPage">Start page</label><p>Where you land after signing in.</p></div><select id="startPage" className="field-input start-page-select" value={links.some((item) => item.key === preferences.startPage) ? preferences.startPage : "dashboard"} onChange={(event) => setPreferences({ startPage: event.target.value })}>{links.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></div>
    <p className="settings-save-note" role="status">{resetMessage || "Your choices save automatically."}</p>
  </section>;
}
