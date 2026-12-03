import React from "react";
import PropTypes from "prop-types";
import classNames from "classnames";

import "./StatusNeoLogo.less";

// The StatusNeo mark is drawn entirely in SVG so it scales cleanly
// and follows the active light / dark theme colours.
export function StatusNeoMark({ size, className }) {
  return (
    <svg
      className={classNames("sn-mark", className)}
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label="StatusNeo"
    >
      <polygon
        className="sn-mark-hex"
        points="24,3 42,13.5 42,34.5 24,45 6,34.5 6,13.5"
        fill="none"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path className="sn-mark-n" d="M16 33 V15 L32 33 V15" fill="none" strokeWidth="3.6" strokeLinecap="square" />
      <circle className="sn-mark-dot" cx="38" cy="10" r="2.6" />
    </svg>
  );
}

StatusNeoMark.propTypes = {
  size: PropTypes.number,
  className: PropTypes.string,
};

StatusNeoMark.defaultProps = {
  size: 36,
  className: null,
};

export default function StatusNeoLogo({ size, showWordmark, subtitle, className }) {
  return (
    <span className={classNames("sn-logo", className)}>
      <StatusNeoMark size={size} />
      {showWordmark && (
        <span className="sn-logo-text">
          <span className="sn-logo-word">
            STATUS<span className="sn-logo-accent">NEO</span>
          </span>
          {subtitle && <span className="sn-logo-subtitle">{subtitle}</span>}
        </span>
      )}
    </span>
  );
}

StatusNeoLogo.propTypes = {
  size: PropTypes.number,
  showWordmark: PropTypes.bool,
  subtitle: PropTypes.string,
  className: PropTypes.string,
};

StatusNeoLogo.defaultProps = {
  size: 36,
  showWordmark: true,
  subtitle: null,
  className: null,
};
