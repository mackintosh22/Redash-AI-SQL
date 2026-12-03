import React, { useCallback, useEffect } from "react";

import Link from "@/components/Link";
import routes from "@/services/routes";
import StatusNeoLogo from "@/components/brand/StatusNeoLogo";
import ThemeToggle from "@/components/brand/ThemeToggle";

import HeroVisual from "./HeroVisual";
import LandingIcon from "./LandingIcons";
import { capabilities, dataSourceNames, quickLinks, workflowSteps } from "./landingContent";

import "./Landing.less";

function scrollToSection(sectionId) {
  const section = document.getElementById(sectionId);
  if (section) {
    section.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function LandingHeader() {
  return (
    <header className="sn-landing-header">
      <Link href="./" className="sn-landing-brand" aria-label="StatusNeo home">
        <StatusNeoLogo subtitle="Data Studio" />
      </Link>

      <nav className="sn-landing-nav" aria-label="Page sections">
        <button type="button" className="sn-nav-link" onClick={() => scrollToSection("capabilities")}>
          Capabilities
        </button>
        <button type="button" className="sn-nav-link" onClick={() => scrollToSection("workflow")}>
          Workflow
        </button>
        <button type="button" className="sn-nav-link" onClick={() => scrollToSection("platform")}>
          Platform
        </button>
      </nav>

      <div className="sn-landing-actions">
        <ThemeToggle />
        <Link href="home" className="sn-btn sn-btn-primary" data-test="LandingLaunchHeader">
          Launch Platform
        </Link>
      </div>
    </header>
  );
}

function LandingHero() {
  return (
    <section className="sn-hero">
      <div className="sn-hero-copy">
        <span className="sn-eyebrow">
          <LandingIcon name="spark" size={14} /> Authentic AI · Data Intelligence
        </span>

        <h1 className="sn-hero-title">
          Turn raw data into <span className="sn-gradient-text">decisions</span> at the speed of thought.
        </h1>

        <p className="sn-hero-text">
          StatusNeo Data Studio brings every query, chart and dashboard into one futuristic workspace. Connect your
          data, ask better questions and share answers your whole team can trust.
        </p>

        <div className="sn-hero-buttons">
          <Link href="home" className="sn-btn sn-btn-primary sn-btn-lg" data-test="LandingLaunchHero">
            Launch Platform
            <LandingIcon name="arrow" size={18} />
          </Link>
          <button
            type="button"
            className="sn-btn sn-btn-ghost sn-btn-lg"
            onClick={() => scrollToSection("capabilities")}
          >
            Explore capabilities
          </button>
        </div>

        <ul className="sn-hero-points">
          <li>Any data source</li>
          <li>Live dashboards</li>
          <li>Scheduled alerts</li>
        </ul>
      </div>

      <HeroVisual />
    </section>
  );
}

function SourcesTicker() {
  // The list is rendered twice so the CSS marquee can loop without a visible gap.
  const names = [...dataSourceNames, ...dataSourceNames];

  return (
    <section className="sn-ticker" aria-label="Supported data sources">
      <div className="sn-ticker-label">Connects to</div>
      <div className="sn-ticker-viewport">
        <ul className="sn-ticker-track">
          {names.map((name, index) => (
            <li key={`${name}-${index}`}>{name}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Capabilities() {
  return (
    <section className="sn-section" id="capabilities">
      <div className="sn-section-head">
        <span className="sn-kicker">Capabilities</span>
        <h2>Everything you need to work with data</h2>
        <p>One platform from first query to final dashboard, built for analysts, engineers and decision makers.</p>
      </div>

      <div className="sn-card-grid">
        {capabilities.map((item) => (
          <article className="sn-card" key={item.key}>
            <span className="sn-card-icon">
              <LandingIcon name={item.icon} />
            </span>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <Link href={item.href} className="sn-card-link">
              {item.linkText}
              <LandingIcon name="arrow" size={16} />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}

function Workflow() {
  return (
    <section className="sn-section" id="workflow">
      <div className="sn-section-head">
        <span className="sn-kicker">Workflow</span>
        <h2>From connection to insight in four steps</h2>
      </div>

      <ol className="sn-steps">
        {workflowSteps.map((step, index) => (
          <li className="sn-step" key={step.key}>
            <span className="sn-step-number">{String(index + 1).padStart(2, "0")}</span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

function PlatformLinks() {
  return (
    <section className="sn-section" id="platform">
      <div className="sn-section-head">
        <span className="sn-kicker">Platform</span>
        <h2>Jump straight into your workspace</h2>
        <p>Choose where to start. You may be asked to sign in the first time.</p>
      </div>

      <div className="sn-tile-grid">
        {quickLinks.map((item) => (
          <Link href={item.href} className="sn-tile" key={item.key}>
            <span className="sn-tile-title">{item.title}</span>
            <span className="sn-tile-text">{item.text}</span>
            <span className="sn-tile-arrow">
              <LandingIcon name="arrow" size={18} />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function CallToAction() {
  return (
    <section className="sn-cta">
      <h2>Ready to explore your data?</h2>
      <p>Open the platform and start turning questions into answers.</p>
      <Link href="home" className="sn-btn sn-btn-primary sn-btn-lg" data-test="LandingLaunchFooter">
        Launch Platform
        <LandingIcon name="arrow" size={18} />
      </Link>
    </section>
  );
}

function LandingFooter() {
  return (
    <footer className="sn-landing-footer">
      <StatusNeoLogo size={30} subtitle="Data Studio" />

      <nav className="sn-footer-links" aria-label="Footer">
        <Link href="home">Home</Link>
        <Link href="dashboards">Dashboards</Link>
        <Link href="queries">Queries</Link>
        <Link href="alerts">Alerts</Link>
      </nav>

      <div className="sn-footer-meta">
        <ThemeToggle showLabel />
        <span className="sn-copyright">© {new Date().getFullYear()} StatusNeo. All rights reserved.</span>
      </div>
    </footer>
  );
}

export default function Landing() {
  useEffect(() => {
    document.body.classList.add("sn-landing-body");
    return () => document.body.classList.remove("sn-landing-body");
  }, []);

  // Reveal sections as they scroll into view.
  const observe = useCallback((node) => {
    if (!node || typeof IntersectionObserver === "undefined") {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("sn-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    node.querySelectorAll(".sn-section, .sn-cta").forEach((section) => {
      observer.observe(section);
    });
  }, []);

  return (
    <div className="sn-landing" ref={observe}>
      <div className="sn-landing-bg" aria-hidden="true" />
      <LandingHeader />
      <main>
        <LandingHero />
        <SourcesTicker />
        <Capabilities />
        <Workflow />
        <PlatformLinks />
        <CallToAction />
      </main>
      <LandingFooter />
    </div>
  );
}

routes.register("Landing", {
  path: "/",
  title: "StatusNeo Data Studio",
  render: (currentRoute) => <Landing key={currentRoute.key} />,
});
