// Reads the StatusNeo colours from the CSS variables on <html>, so charts
// follow the light / dark switch without any extra configuration.

export interface ChartTheme {
  text: string;
  textMuted: string;
  border: string;
  surface: string;
  accent: string;
  fontFamily: string;
}

function readVariable(styles: CSSStyleDeclaration, name: string, fallback: string) {
  const value = styles.getPropertyValue(name).trim();
  return value || fallback;
}

export function readChartTheme(): ChartTheme {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return {
      text: "#bdbcb2",
      textMuted: "#85847a",
      border: "#2b2b2b",
      surface: "#121212",
      accent: "#ffd60a",
      fontFamily: "sans-serif",
    };
  }

  const styles = window.getComputedStyle(document.documentElement);
  return {
    text: readVariable(styles, "--sn-text-2", "#bdbcb2"),
    textMuted: readVariable(styles, "--sn-text-muted", "#85847a"),
    border: readVariable(styles, "--sn-border", "#2b2b2b"),
    surface: readVariable(styles, "--sn-surface-2", "#1a1a1a"),
    accent: readVariable(styles, "--sn-accent", "#ffd60a"),
    fontFamily: readVariable(styles, "--sn-font-body", "sans-serif"),
  };
}
