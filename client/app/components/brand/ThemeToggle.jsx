import React from "react";
import PropTypes from "prop-types";
import classNames from "classnames";
import { toggleTheme, useTheme } from "@/services/theme";

import "./ThemeToggle.less";

function SunIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4.2" />
      <path
        d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path
        d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

// Switches the whole interface between the dark and the light palette.
export default function ThemeToggle({ className, showLabel }) {
  const theme = useTheme();
  const nextTheme = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      className={classNames("sn-theme-toggle", className)}
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} mode`}
      title={`Switch to ${nextTheme} mode`}
      data-test="ThemeToggle"
    >
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
      {showLabel && <span className="sn-theme-toggle-label">{theme === "dark" ? "Light mode" : "Dark mode"}</span>}
    </button>
  );
}

ThemeToggle.propTypes = {
  className: PropTypes.string,
  showLabel: PropTypes.bool,
};

ThemeToggle.defaultProps = {
  className: null,
  showLabel: false,
};
