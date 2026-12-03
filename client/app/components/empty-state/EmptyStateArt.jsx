import React from "react";
import PropTypes from "prop-types";

import "./EmptyStateArt.less";

// Decorative artwork for empty screens. It is drawn in SVG and coloured with
// the theme variables, so it follows the light / dark switch.
const scenes = {
  dashboard: (
    <>
      <rect className="art-panel" x="30" y="40" width="120" height="70" rx="8" />
      <rect className="art-panel" x="162" y="40" width="108" height="32" rx="8" />
      <rect className="art-panel" x="162" y="82" width="108" height="78" rx="8" />
      <rect className="art-panel" x="30" y="122" width="120" height="38" rx="8" />
      <rect className="art-bar" x="46" y="86" width="12" height="16" />
      <rect className="art-bar" x="66" y="72" width="12" height="30" />
      <rect className="art-bar" x="86" y="60" width="12" height="42" />
      <rect className="art-bar" x="106" y="78" width="12" height="24" />
      <polyline className="art-line" points="176,140 198,118 218,128 240,100 258,108" />
    </>
  ),
  query: (
    <>
      <rect className="art-panel" x="40" y="36" width="220" height="128" rx="10" />
      <line className="art-rule" x1="40" y1="60" x2="260" y2="60" />
      <circle className="art-dot" cx="54" cy="48" r="3.5" />
      <circle className="art-dot art-dot-dim" cx="68" cy="48" r="3.5" />
      <line className="art-line" x1="58" y1="82" x2="130" y2="82" />
      <line className="art-code" x1="58" y1="100" x2="190" y2="100" />
      <line className="art-code" x1="74" y1="116" x2="220" y2="116" />
      <line className="art-code" x1="58" y1="132" x2="160" y2="132" />
      <rect className="art-bar" x="166" y="126" width="8" height="12" />
    </>
  ),
  alert: (
    <>
      <path className="art-panel" d="M150 38c-24 0-42 18-42 42v32l-14 22h112l-14-22V80c0-24-18-42-42-42Z" />
      <path className="art-line" d="M136 148a14 14 0 0 0 28 0" />
      <circle className="art-dot" cx="198" cy="56" r="5" />
      <path className="art-line" d="M214 44a22 22 0 0 1 8 18M226 36a34 34 0 0 1 12 28" />
    </>
  ),
  "no-query-results": (
    <>
      <rect className="art-panel" x="48" y="44" width="204" height="112" rx="10" />
      <line className="art-rule" x1="48" y1="72" x2="252" y2="72" />
      <line className="art-rule" x1="48" y1="100" x2="252" y2="100" />
      <line className="art-rule" x1="48" y1="128" x2="252" y2="128" />
      <line className="art-rule" x1="116" y1="44" x2="116" y2="156" />
      <circle className="art-lens" cx="196" cy="112" r="22" />
      <line className="art-line" x1="212" y1="128" x2="232" y2="148" />
    </>
  ),
};

export default function EmptyStateArt({ variant, width }) {
  return (
    <svg className="empty-state-art" viewBox="0 0 300 200" width={width} role="img" aria-label={`${variant} artwork`}>
      <ellipse className="art-glow" cx="150" cy="100" rx="130" ry="80" />
      {scenes[variant] || scenes.dashboard}
    </svg>
  );
}

EmptyStateArt.propTypes = {
  variant: PropTypes.string,
  width: PropTypes.string,
};

EmptyStateArt.defaultProps = {
  variant: "dashboard",
  width: "75%",
};
