import React from "react";

const barHeights = [38, 62, 46, 78, 58, 90, 70, 100];

// A decorative "data console" built purely from HTML and CSS.
export default function HeroVisual() {
  return (
    <div className="sn-hero-visual" aria-hidden="true">
      <div className="sn-orbit sn-orbit-one" />
      <div className="sn-orbit sn-orbit-two" />

      <div className="sn-console">
        <div className="sn-console-bar">
          <span className="sn-dot" />
          <span className="sn-dot" />
          <span className="sn-dot" />
          <span className="sn-console-title">revenue_by_quarter.sql</span>
        </div>

        <pre className="sn-console-code">
          <span className="sn-kw">SELECT</span> quarter,
          {"\n"}
          {"       "}
          <span className="sn-kw">SUM</span>(amount) <span className="sn-kw">AS</span> revenue
          {"\n"}
          <span className="sn-kw">FROM</span> orders
          {"\n"}
          <span className="sn-kw">GROUP BY</span> quarter;
        </pre>

        <div className="sn-console-chart">
          {barHeights.map((height, index) => (
            <span key={index} className="sn-bar" style={{ height: `${height}%`, animationDelay: `${index * 90}ms` }} />
          ))}
        </div>

        <div className="sn-console-foot">
          <span className="sn-pulse" />
          Query finished in 0.42s
        </div>
      </div>

      <div className="sn-chip sn-chip-one">+24.8% growth</div>
      <div className="sn-chip sn-chip-two">Alert armed</div>
    </div>
  );
}
