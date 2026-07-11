"use client";

import Image from "next/image";
import useSWR from "swr";
import type { Clan, DiscordGuild } from "@/lib/types";
import Reveal from "./Reveal";

const clans: Clan[] = [
  {
    name: "Bomb Squad",
    logoSrc: "/images/bs.webp",
    url: "https://discord.gg/8YvE6WArzv",
    urlLabel: "Discord",
  },
  {
    name: "Infanterie Regiment 58",
    logoSrc: "/images/IR58_Patch.webp",
    url: "https://ir58.de/",
    urlLabel: "Website",
  },
  {
    name: "1. Jäger-Kompanie",
    logoSrc: "/images/1jgkp.webp",
    url: "https://discord.gg/1jgkp",
    urlLabel: "Discord",
  },
];

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function ClanShowcase() {
  const { data } = useSWR<DiscordGuild>("/api/discord-guild", fetcher, {
    refreshInterval: 3_600_000,
  });

  const countMap = new Map<string, number>(
    data && !("error" in data) && data.clanCounts
      ? data.clanCounts.map((c) => [c.name, c.count])
      : []
  );

  return (
    <section
      id="clans"
      className="relative py-10 md:py-16 overflow-hidden"
      style={{
        backgroundImage: "url('/dsg_images/USinMutaha.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Lighter overlay — let the battlefield image breathe */}
      <div className="absolute inset-0 bg-gradient-to-b from-[oklch(8.3%_0.006_152)]/55 to-[oklch(8.3%_0.006_152)]/88" />

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        {/* Section heading */}
        <Reveal variant="fade">
          <div className="mb-8 md:mb-10 flex items-end gap-8">
            <h2
              className="font-black uppercase leading-none text-[oklch(94.4%_0.006_74)] shrink-0"
              style={{
                fontFamily: "var(--font-barlow), 'Arial Narrow', sans-serif",
                fontWeight: 900,
                fontSize: "clamp(2rem, 4vw, 3.5rem)",
              }}
            >
              Partner
              <br />
              <span style={{ color: "oklch(82.6% 0.179 82)" }}>clans</span>
            </h2>
            <div
              className="hidden md:block flex-1 mb-3"
              style={{ height: "1px", backgroundColor: "oklch(82.6% 0.179 82 / 0.25)" }}
            />
          </div>
        </Reveal>

        {/* Clan rows */}
        <div
          className="border-t"
          style={{ borderColor: "oklch(94.4% 0.006 74 / 0.10)" }}
        >
          {clans.map((clan, i) => (
            <Reveal key={clan.name} delay={i * 100} variant="rise">
              <ClanRow
                clan={clan}
                memberCount={countMap.get(clan.name) ?? null}
              />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function ClanRow({
  clan,
  memberCount,
}: {
  clan: Clan;
  memberCount: number | null;
}) {
  return (
    <a
      href={clan.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex items-center justify-between py-5 md:py-7 border-b transition-all duration-300"
      style={{ borderColor: "oklch(94.4% 0.006 74 / 0.10)" }}
    >
      {/* Left: logo + name */}
      <div className="flex items-center gap-6 md:gap-10 min-w-0">
        <div
          className="relative shrink-0 transition-transform duration-300 group-hover:scale-105"
          style={{ width: 128, height: 128 }}
        >
          <Image
            src={clan.logoSrc}
            alt={`${clan.name} Logo`}
            fill
            className="object-contain opacity-75 group-hover:opacity-100 transition-opacity duration-300"
            sizes="128px"
          />
        </div>

        <span
          className="font-black uppercase leading-none transition-colors duration-200 truncate"
          style={{
            fontFamily: "var(--font-barlow), sans-serif",
            fontWeight: 900,
            fontSize: "clamp(1.1rem, 2.2vw, 2rem)",
            color: "oklch(94.4% 0.006 74)",
            letterSpacing: "-0.01em",
          }}
        >
          {clan.name}
        </span>
      </div>

      {/* Right: member count + link */}
      <div className="flex items-center gap-8 md:gap-12 shrink-0 ml-6">
        {memberCount !== null && (
          <div className="hidden sm:flex flex-col items-center">
            <span
              className="font-black leading-none tabular-nums"
              style={{
                fontFamily: "var(--font-barlow), sans-serif",
                fontWeight: 900,
                fontSize: "clamp(1.5rem, 2.5vw, 2.25rem)",
                color: "oklch(82.6% 0.179 82)",
              }}
            >
              {memberCount.toLocaleString("de-DE")}
            </span>
            <span
              className="text-[9px] uppercase tracking-[0.22em] font-black mt-0.5"
              style={{
                fontFamily: "var(--font-barlow), sans-serif",
                color: "oklch(50% 0.009 67)",
              }}
            >
              Mitglieder
            </span>
          </div>
        )}

        <span
          className="text-[11px] font-black uppercase tracking-[0.12em] transition-all duration-200 group-hover:translate-x-1"
          style={{
            fontFamily: "var(--font-barlow), sans-serif",
            color: "oklch(46% 0.007 67)",
          }}
        >
          {clan.urlLabel} →
        </span>
      </div>
    </a>
  );
}
