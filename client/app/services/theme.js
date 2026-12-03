import { useEffect, useState } from "react";

const STORAGE_KEY = "statusneo-theme";
const CHANGE_EVENT = "statusneo-theme-change";

export function getTheme() {
  const applied = document.documentElement.getAttribute("data-theme");
  if (applied === "light" || applied === "dark") {
    return applied;
  }

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") {
      return saved;
    }
  } catch (_error) {
    // localStorage may be unavailable, use the default below
  }
  return "dark";
}

export function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch (_error) {
    // the theme still changes for this page view
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: theme }));
}

export function toggleTheme() {
  setTheme(getTheme() === "dark" ? "light" : "dark");
}

export function useTheme() {
  const [theme, setThemeState] = useState(getTheme());

  useEffect(() => {
    const onChange = () => setThemeState(getTheme());
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CHANGE_EVENT, onChange);
  }, []);

  return theme;
}
