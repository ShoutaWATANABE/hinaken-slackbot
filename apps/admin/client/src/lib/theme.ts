import { useCallback, useEffect, useSyncExternalStore } from "react";

export type ThemePreference = "light" | "dark" | "system";

/** index.html のインラインスクリプトと同じキー */
const STORAGE_KEY = "theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";

function readPreference(): ThemePreference {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === "light" || value === "dark" || value === "system") return value;
  } catch {
    // localStorage が使えない環境では OS の設定に従う
  }
  return "system";
}

function applyTheme(pref: ThemePreference): void {
  const dark = pref === "dark" || (pref === "system" && window.matchMedia(DARK_QUERY).matches);
  document.documentElement.classList.toggle("dark", dark);
}

// 同じ画面内の複数の useTheme() を同期させるための購読者
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** テーマの選択(ライト / ダーク / OS に従う)を読み書きする */
export function useTheme() {
  const preference = useSyncExternalStore(subscribe, readPreference);

  // 「OS に従う」のときは OS 側の切り替えにも追従する
  useEffect(() => {
    applyTheme(preference);
    if (preference !== "system") return;
    const media = window.matchMedia(DARK_QUERY);
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [preference]);

  const setPreference = useCallback((next: ThemePreference) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // 保存できなくても、この画面の間は反映する
    }
    applyTheme(next);
    listeners.forEach((l) => l());
  }, []);

  return { preference, setPreference };
}
