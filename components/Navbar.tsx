"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

const DISCORD_INVITE = process.env.NEXT_PUBLIC_DISCORD_INVITE ?? "https://discord.gg/dsg";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled
          ? "bg-[#0D0F0E]/95 backdrop-blur-md border-b border-[#2A2D2B]"
          : "bg-transparent"
        }`}
    >
      <nav className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <a href="#" className="flex items-center gap-3 group">
          <Image
            src="/images/logo.svg"
            alt="DSG Logo"
            width={40}
            height={28}
            className="h-7 w-auto"
            style={{ width: "auto" }}
          />
        </a>

        <div className="flex items-center gap-8">
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {[
              { label: "Community", href: "/#community" },
              { label: "Server", href: "/#server" },
              { label: "Events", href: "/#events" },
              { label: "Clans", href: "/#clans" },
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="text-[#7A7872] hover:text-[#F0EDE8] transition-colors tracking-wide uppercase text-xs"
                style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 600 }}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <a
            href={DISCORD_INVITE}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-[#FFC40B] text-[#0D0F0E] px-4 py-2 text-sm font-bold uppercase tracking-widest hover:bg-[#CC9D09] transition-colors"
            style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
          >
            Discord
          </a>
        </div>
      </nav>
    </header>
  );
}
