import type { Settings } from "../ui/windows.ts";

const KEY = "bumstars.settings";

export function loadSettings(): Settings {
  const usual: Settings = { effects: 0.8, music: 0.35, mouse: 1, quality: "auto" };
  try {
    return { ...usual, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return usual;
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Private windows may not allow this. The settings then last until the page closes.
  }
}
