"use client";

import useSWR from "swr";
import type { DiscordGuild } from "@/lib/types";
import type { AarStatsResponse } from "@/lib/aar-types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function StatsBar() {
  const { data: guildData } = useSWR<DiscordGuild>("/api/discord-guild", fetcher, {
    refreshInterval: 3_600_000,
  });
  const { data: statsData } = useSWR<AarStatsResponse>("/api/aar/stats", fetcher, {
    refreshInterval: 300_000,
  });

  const memberLabel = (() => {
    if (!guildData || "error" in guildData) return "125+ Mitglieder";
    const count = guildData.totalClanMembers ?? guildData.memberCount;
    return `${count.toLocaleString("de-DE")} Mitglieder`;
  })();

  const hasStats = statsData && !("error" in statsData) && statsData.totalMatches > 0;

  return (
    <div className="border-b border-[oklch(19.4%_0.006_152)]">
      <div className="max-w-7xl mx-auto px-6 py-4 md:py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <span
            className="font-black uppercase text-[oklch(94.4%_0.006_74)] leading-none"
            style={{
              fontFamily: "var(--font-barlow), sans-serif",
              fontWeight: 900,
              fontSize: "clamp(0.8rem, 1.3vw, 0.95rem)",
              letterSpacing: "0.08em",
            }}
          >
            Deutsche Squad Gemeinschaft
          </span>

          <div
            className="flex flex-wrap items-center gap-x-5 gap-y-1"
            style={{
              fontFamily: "var(--font-barlow), sans-serif",
              fontWeight: 600,
              fontSize: "10px",
              letterSpacing: "0.2em",
              textTransform: "uppercase",
            }}
          >
            <span
              className="text-[oklch(40%_0.006_67)] hover:text-[oklch(82.6%_0.179_82)] transition-colors duration-200 cursor-default"
            >Gegründet 2017</span>
            <span aria-hidden="true" style={{ color: "oklch(22% 0.005 152)", userSelect: "none" }}>·</span>
            <span
              className="text-[oklch(40%_0.006_67)] hover:text-[oklch(82.6%_0.179_82)] transition-colors duration-200 cursor-default"
            >{memberLabel}</span>
            <span aria-hidden="true" className="hidden sm:inline" style={{ color: "oklch(22% 0.005 152)", userSelect: "none" }}>·</span>
            <span
              className="hidden sm:inline text-[oklch(40%_0.006_67)] hover:text-[oklch(82.6%_0.179_82)] transition-colors duration-200 cursor-default"
            >Squad · Deutschland</span>
            {hasStats && (
              <>
                <span aria-hidden="true" style={{ color: "oklch(22% 0.005 152)", userSelect: "none" }}>·</span>
                <span className="text-[oklch(40%_0.006_67)] hover:text-[oklch(82.6%_0.179_82)] transition-colors duration-200 cursor-default">
                  {statsData!.totalMatches.toLocaleString("de-DE")} Matches
                </span>
                <span aria-hidden="true" style={{ color: "oklch(22% 0.005 152)", userSelect: "none" }}>·</span>
                <span className="text-[oklch(40%_0.006_67)] hover:text-[oklch(82.6%_0.179_82)] transition-colors duration-200 cursor-default">
                  {statsData!.totalKills.toLocaleString("de-DE")} Kills
                </span>
                {statsData!.topMap && (
                  <>
                    <span aria-hidden="true" className="hidden md:inline" style={{ color: "oklch(22% 0.005 152)", userSelect: "none" }}>·</span>
                    <span className="hidden md:inline text-[oklch(40%_0.006_67)] hover:text-[oklch(82.6%_0.179_82)] transition-colors duration-200 cursor-default">
                      {statsData!.topMap}
                    </span>
                  </>
                )}
                <span aria-hidden="true" className="hidden sm:inline" style={{ color: "oklch(22% 0.005 152)", userSelect: "none" }}>·</span>
                <span className="hidden sm:inline text-[oklch(40%_0.006_67)] hover:text-[oklch(82.6%_0.179_82)] transition-colors duration-200 cursor-default">
                  {statsData!.activePlayers.toLocaleString("de-DE")} Spieler
                </span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
