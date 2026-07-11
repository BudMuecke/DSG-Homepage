"use client";

import useSWR from "swr";
import type { AarServerStatusPayload } from "@/lib/aar-types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function LiveMatchBanner() {
  const { data } = useSWR<AarServerStatusPayload>(
    "/api/aar/server-status",
    fetcher,
    { refreshInterval: 30_000 },
  );

  if (!data?.isLive) return null;

  return (
    <div
      className="fixed top-16 left-0 right-0 z-40 border-b border-[oklch(19.4%_0.006_152)]"
      style={{ background: "oklch(8.3% 0.006 152 / 0.92)", backdropFilter: "blur(8px)" }}
    >
      <div className="max-w-7xl mx-auto px-6 h-9 flex items-center gap-3">
        {/* Pulse dot + LIVE label */}
        <span className="flex items-center gap-1.5 shrink-0">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
          <span
            className="text-[10px] font-black uppercase tracking-widest text-[oklch(82.6%_0.179_82)]"
            style={{ fontFamily: "var(--font-barlow), sans-serif" }}
          >
            Live
          </span>
        </span>

        <span className="text-[oklch(30%_0.006_152)] select-none">·</span>

        <span className="text-[11px] text-[oklch(94.4%_0.006_74)] truncate">
          {data.currentMap ?? "—"}
        </span>

        {data.currentLayer && (
          <span className="text-[11px] text-[oklch(52.3%_0.009_67)] truncate hidden sm:block">
            {data.currentLayer}
          </span>
        )}

        <span className="text-[oklch(30%_0.006_152)] select-none">·</span>

        <span className="text-[11px] text-[oklch(52.3%_0.009_67)] shrink-0">
          {data.playerCount} Spieler
        </span>

        {data.matchDuration != null && (
          <>
            <span className="text-[oklch(30%_0.006_152)] select-none">·</span>
            <span className="text-[11px] text-[oklch(52.3%_0.009_67)] shrink-0">
              {data.matchDuration} Min
            </span>
          </>
        )}
      </div>
    </div>
  );
}
