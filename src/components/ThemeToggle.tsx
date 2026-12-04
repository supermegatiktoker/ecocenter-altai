"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type Theme = "light" | "dark";
type ThemeMode = "auto" | Theme;
const modeKey = "vd-theme-mode";

function automaticTheme(): Theme {
  const hour = new Date().getHours();
  return hour >= 7 && hour < 19 ? "light" : "dark";
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

function savedMode(): ThemeMode {
  const saved = localStorage.getItem(modeKey);
  if (saved === "light" || saved === "dark" || saved === "auto") return saved;
  const legacy = localStorage.getItem("vd-theme");
  return legacy === "light" || legacy === "dark" ? legacy : "light";
}

export default function ThemeToggle() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<ThemeMode>(() => typeof window === "undefined" ? "auto" : savedMode());

  useEffect(() => {
    if (mode === "auto") applyTheme(automaticTheme());
  }, [mode, pathname]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, []);

  function choose(next: ThemeMode) {
    localStorage.setItem(modeKey, next);
    setMode(next);
    applyTheme(next === "auto" ? automaticTheme() : next);
    setOpen(false);
  }

  const currentTheme = typeof document === "undefined" ? "dark" : document.documentElement.dataset.theme === "light" ? "light" : "dark";
  const names: Record<ThemeMode, string> = { auto: "Авто", light: "Светлая", dark: "Тёмная" };
  return <div className="theme-control">
    <button type="button" className="theme-toggle" onClick={() => setOpen((value) => !value)} aria-label="Выбрать тему оформления" aria-haspopup="menu" aria-expanded={open} title="Тема оформления">
      <span aria-hidden="true" className={currentTheme === "light" ? "theme-toggle__icon theme-toggle__sun is-visible" : "theme-toggle__icon theme-toggle__sun"}>☀</span>
      <span aria-hidden="true" className={currentTheme === "dark" ? "theme-toggle__icon theme-toggle__moon is-visible" : "theme-toggle__icon theme-toggle__moon"}>☾</span>
    </button>
    {open && <div className="theme-menu" role="menu" aria-label="Режим темы">{(["auto", "light", "dark"] as ThemeMode[]).map((item) => <button key={item} type="button" role="menuitemradio" aria-checked={mode === item} className={mode === item ? "theme-menu__item is-active" : "theme-menu__item"} onClick={() => choose(item)}><span aria-hidden="true">{item === "auto" ? "◐" : item === "light" ? "☀" : "☾"}</span>{names[item]}</button>)}</div>}
  </div>;
}
