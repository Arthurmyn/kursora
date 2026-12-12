"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const BG_VIDEO = "/landing/hero.mp4";

export interface LandingLink { href: string; label: string }

const delay = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

/**
 * Background layers, header and mobile menu of the landing page. The menu state lives here because
 * the stylesheet drives the open menu from a `menu-open` class on the `.landing` root.
 */
export function LandingFrame({ nav, cta, children, scroll = false }: { nav: LandingLink[]; cta: LandingLink; children: ReactNode; scroll?: boolean }) {
  const [open, setOpen] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  // React does not reliably render the `muted` attribute, and browsers only autoplay muted video.
  useEffect(() => {
    const v = video.current;
    if (!v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // The video is decoration (about 9 MB): skip it when the visitor asked to save data.
    if ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    v.src = BG_VIDEO;
    v.muted = true;
    v.play().catch(() => {
      // Autoplay refused (data saver, low power mode): the still gradient behind it is enough.
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const desktop = window.matchMedia("(min-width: 901px)");
    const onWide = (e: MediaQueryListEvent) => e.matches && setOpen(false);
    document.addEventListener("keydown", onKey);
    desktop.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <div className={open ? "landing menu-open" : "landing"}>
      <div className="grain" aria-hidden="true" />
      <div className="hero-photo" aria-hidden="true">
        <video ref={video} muted loop playsInline preload="none" />
      </div>

      <div className={scroll ? "page page--scroll" : "page"}>
        <div className="menu-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />

        <header className="header">
          <a href="#top" className="logo appear appear--scale" style={delay(0.08)} aria-label="Kursora">
            <svg className="logo-mark" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <g transform="rotate(-30 12 12)">
                <circle cx="7.3" cy="3.2" r="1.45" />
                <rect x="5.5" y="4.7" width="3.6" height="14.6" rx="1.8" />
                <rect x="14.9" y="4.7" width="3.6" height="14.6" rx="1.8" />
                <circle cx="16.7" cy="20.8" r="1.45" />
              </g>
            </svg>
            <span>Kursora</span>
          </a>

          <nav className="nav" id="site-nav" aria-label="Primary">
            {nav.map((l, i) => (
              <a
                key={l.href}
                href={l.href}
                className={`nav-link appear ${i % 2 ? "appear--soft" : "appear--scale"}`}
                style={delay(0.16 + i * 0.12)}
                onClick={() => setOpen(false)}
              >
                {l.label}
              </a>
            ))}
          </nav>

          <a href={cta.href} className="btn btn-solid header-cta appear appear--scale" style={delay(0.34)}>
            {cta.label}
          </a>

          <button
            type="button"
            className="burger appear appear--scale"
            style={delay(0.34)}
            aria-controls="site-nav"
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="burger-bar" />
            <span className="burger-bar" />
            <span className="burger-bar" />
          </button>
        </header>

        {children}

        <nav className="legal" aria-label="Legal">
          <a href="/pricing">Pricing</a>
          <a href="/privacy">Privacy Policy</a>
          <a href="/signin">Sign in</a>
        </nav>
      </div>
    </div>
  );
}
