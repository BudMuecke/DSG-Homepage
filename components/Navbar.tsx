"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

const DISCORD_INVITE = process.env.NEXT_PUBLIC_DISCORD_INVITE ?? "https://discord.gg/dsg";

const NAV_LINKS = [
  { label: "Community", href: "/#community" },
  { label: "Server", href: "/#server" },
  { label: "Events", href: "/#events" },
  { label: "Clans", href: "/#clans" },
  { label: "Statistiken", href: "/stats" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 48);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled || menuOpen
          ? "bg-[oklch(8.3%_0.006_152)]/95 backdrop-blur-xl border-b border-[oklch(19.4%_0.006_152)]"
          : "bg-transparent"
          }`}
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <nav className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <a href="#" className="flex items-center shrink-0" aria-label="DSG Startseite">
            <Image
              src="/images/logo.svg"
              alt="DSG Logo"
              width={40}
              height={28}
              className="h-7 w-auto"
              style={{ width: "auto" }}
            />
          </a>

          {/* Center nav — desktop only */}
          <div className="hidden md:flex items-center gap-7">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-[oklch(52.3%_0.009_67)] hover:text-[oklch(94.4%_0.006_74)] transition-colors duration-200 text-[11px] uppercase tracking-[0.2em] font-semibold"
                style={{ fontFamily: "var(--font-barlow), sans-serif" }}
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {/* Discord CTA — desktop only */}
            <a
              href={DISCORD_INVITE}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden md:inline-flex rounded-lg bg-[oklch(82.6%_0.179_82)] text-[oklch(8.3%_0.006_152)] px-5 py-2 text-[11px] font-black uppercase tracking-widest hover:bg-[oklch(72.1%_0.161_82)] transition-colors duration-200"
              style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 900 }}
            >
              Discord
            </a>

            {/* Hamburger — mobile only */}
            <button
              className="md:hidden w-11 h-11 flex items-center justify-center"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? "Menü schließen" : "Menü öffnen"}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
            >
              <span className="relative block w-5 h-4">
                <span
                  className={`absolute left-0 block h-0.5 w-full bg-[oklch(94.4%_0.006_74)] origin-center transition-all duration-300 ${menuOpen ? "top-[7px] rotate-45" : "top-0"
                    }`}
                />
                <span
                  className={`absolute left-0 top-[7px] block h-0.5 w-full bg-[oklch(94.4%_0.006_74)] transition-all duration-300 ${menuOpen ? "opacity-0" : "opacity-100"
                    }`}
                />
                <span
                  className={`absolute left-0 block h-0.5 w-full bg-[oklch(94.4%_0.006_74)] origin-center transition-all duration-300 ${menuOpen ? "bottom-[7px] -rotate-45" : "bottom-0"
                    }`}
                />
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile fullscreen menu */}
      <div
        id="mobile-nav"
        className={`fixed inset-0 z-40 md:hidden flex flex-col transition-all duration-300 ${menuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          }`}
        style={{
          background: "oklch(8.3% 0.006 152)",
          paddingTop: "calc(4rem + env(safe-area-inset-top))",
          paddingBottom: "max(2rem, env(safe-area-inset-bottom))",
          transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
        }}
        aria-hidden={!menuOpen}
      >
        <nav className="flex flex-col flex-1 px-6 pt-6 overflow-y-auto">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="flex items-center py-5 border-b border-[oklch(19.4%_0.006_152)] font-black uppercase text-[oklch(94.4%_0.006_74)] hover:text-[oklch(82.6%_0.179_82)] active:text-[oklch(82.6%_0.179_82)] transition-colors duration-200"
              style={{
                fontFamily: "var(--font-barlow), sans-serif",
                fontWeight: 900,
                fontSize: "clamp(1.75rem, 7vw, 2.5rem)",
              }}
            >
              {link.label}
            </a>
          ))}

          <div className="mt-auto pt-8">
            <a
              href={DISCORD_INVITE}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMenuOpen(false)}
              className="flex items-center justify-center gap-2.5 rounded-xl bg-[oklch(82.6%_0.179_82)] text-[oklch(8.3%_0.006_152)] py-4 text-sm font-black uppercase tracking-widest"
              style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 900 }}
            >
              Discord beitreten
            </a>
          </div>
        </nav>
      </div>
    </>
  );
}
