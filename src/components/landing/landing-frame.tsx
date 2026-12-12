"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n/config";
import { LocaleProvider } from "@/lib/i18n/client";
import { messages } from "@/lib/i18n/messages";
import { LanguageSwitch } from "./language-switch";

const BG_VIDEO = "/landing/hero.mp4";

const delay = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

/** Kursora mark and name, used in the header and the footer. */
export function LandingLogo({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <Link href="/" className={`logo ${className}`} style={style} aria-label="Kursora">
      {/* eslint-disable-next-line @next/next/no-img-element -- a 16 KB static mark, no optimisation needed */}
      <img className="logo-mark" src="/kursora-mark.png" alt="" width={28} height={28} />
      <span>Kursora</span>
    </Link>
  );
}

/**
 * Background layers, header, mobile menu and footer of the public pages. The menu state lives here
 * because the stylesheet drives the open menu from a `menu-open` class on the `.landing` root.
 */
export function LandingFrame({ locale, children, scroll = false }: { locale: Locale; children: ReactNode; scroll?: boolean }) {
  const t = messages[locale];
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const nav = [
    { href: "/#features", label: t.nav.features },
    { href: "/#how", label: t.nav.how },
    { href: "/#pricing", label: t.nav.pricing },
    { href: "/#faq", label: t.nav.faq },
  ];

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

  // A backdrop appears behind the header once the page scrolls. Below the first screen the sections
  // cover the video, so it pauses there instead of decoding frames nobody sees.
  useEffect(() => {
    let wasPast = false;
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      const v = video.current;
      const past = window.scrollY > window.innerHeight;
      if (!v?.getAttribute("src") || past === wasPast) return;
      wasPast = past;
      if (past) v.pause();
      else v.play().catch(() => {});
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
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
    <LocaleProvider locale={locale}>
      <div className={open ? "landing menu-open" : "landing"}>
        <div className="grain" aria-hidden="true" />
        <div className="hero-photo" aria-hidden="true">
          <video ref={video} muted loop playsInline preload="none" />
        </div>

        <div className={scroll ? "page page--scroll" : "page"}>
          <div className="menu-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />

          <header className={scrolled ? "header is-scrolled" : "header"}>
            <LandingLogo className="appear appear--scale" style={delay(0.08)} />

            <nav className="nav" id="site-nav" aria-label={t.nav.primary}>
              {nav.map((l, i) => (
                <a
                  key={l.href}
                  href={l.href}
                  className={`nav-link appear ${i % 2 ? "appear--soft" : "appear--scale"}`}
                  style={delay(0.16 + i * 0.08)}
                  onClick={() => setOpen(false)}
                >
                  {l.label}
                </a>
              ))}
              <LanguageSwitch className="nav-lang" />
            </nav>

            <div className="header-end appear appear--scale" style={delay(0.34)}>
              <LanguageSwitch className="header-lang" />
              <a href="/signin" className="btn btn-solid header-cta">{t.nav.signIn}</a>
            </div>

            <button
              type="button"
              className="burger appear appear--scale"
              style={delay(0.34)}
              aria-controls="site-nav"
              aria-expanded={open}
              aria-label={open ? t.nav.closeMenu : t.nav.openMenu}
              onClick={() => setOpen((o) => !o)}
            >
              <span className="burger-bar" />
              <span className="burger-bar" />
              <span className="burger-bar" />
            </button>
          </header>

          {children}

          <footer className="site-footer">
            <div className="site-footer__row">
              <LandingLogo />
              <nav className="site-footer__links" aria-label={t.nav.legal}>
                <a href="/pricing">{t.nav.pricing}</a>
                <a href="/privacy">{t.nav.privacy}</a>
                <a href="/signin">{t.nav.signIn}</a>
              </nav>
            </div>
            <p className="site-footer__note">
              © {new Date().getFullYear()} {t.footer.rights}. {t.footer.disclaimer}
            </p>
          </footer>
        </div>
      </div>
    </LocaleProvider>
  );
}
