"use client";

import useSWR from "swr";
import type { ServerStatus } from "@/lib/types";
import Reveal from "./Reveal";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function ServerStatus() {
  const { data, error, isLoading } = useSWR<ServerStatus>("/api/server-status", fetcher, {
    refreshInterval: 60_000,
  });

  return (
    <section
      id="server"
      className="relative py-14 md:py-24 overflow-hidden"
      style={{
        backgroundImage: "url('/dsg_images/SQ_humvvee.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-[oklch(8.3%_0.006_152)]/55" />
      <div className="absolute inset-0 bg-gradient-to-b from-[oklch(8.3%_0.006_152)]/20 to-[oklch(8.3%_0.006_152)]/75" />

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        <Reveal variant="fade">
          <h2
            className="font-black uppercase leading-none text-[oklch(94.4%_0.006_74)] mb-8"
            style={{
              fontFamily: "var(--font-barlow), 'Arial Narrow', sans-serif",
              fontWeight: 900,
              fontSize: "clamp(1.25rem, 2vw, 1.75rem)",
            }}
          >
            Server Status
          </h2>
        </Reveal>

        <Reveal delay={100} variant="scale" className="max-w-2xl">
          {isLoading && <ServerSkeleton />}
          {error && !isLoading && <ErrorState />}
          {data && !error && "error" in data && <ErrorState />}
          {data && !error && !("error" in data) && <ServerCard server={data} />}
        </Reveal>
      </div>
    </section>
  );
}

function ServerCard({ server }: { server: ServerStatus }) {
  const fill = Math.round((server.players / server.maxPlayers) * 100);

  return (
    <div className="rounded-2xl border border-[oklch(19.4%_0.006_152)] bg-[oklch(12.2%_0.005_152)] p-5 md:p-8">
      <div className="flex items-start justify-between gap-4 mb-7">
        <div>
          <h3
            className="text-2xl font-black uppercase text-[oklch(94.4%_0.006_74)] leading-tight mb-1"
            style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 900 }}
          >
            {server.name}
          </h3>
          {server.map && (
            <p
              className="text-[oklch(52.3%_0.009_67)] text-xs uppercase tracking-wider font-semibold"
              style={{ fontFamily: "var(--font-barlow), sans-serif" }}
            >
              {server.map}
            </p>
          )}
        </div>
        <StatusBadge online={server.online} />
      </div>

      <div className="mb-4 flex items-baseline gap-1.5">
        <span
          className="font-black text-[oklch(82.6%_0.179_82)] leading-none"
          style={{
            fontFamily: "var(--font-barlow), sans-serif",
            fontWeight: 900,
            fontSize: "clamp(2.5rem, 4vw, 3.5rem)",
          }}
        >
          {server.players}
        </span>
        <span className="text-[oklch(52.3%_0.009_67)] text-xl">/ 100</span>
        <span
          className="text-[oklch(52.3%_0.009_67)] text-xs uppercase tracking-widest ml-1 font-semibold"
          style={{ fontFamily: "var(--font-barlow), sans-serif" }}
        >
          Spieler
        </span>
      </div>

      <div className="h-0.5 rounded-full bg-[oklch(19.4%_0.006_152)] w-full overflow-hidden">
        <div
          className="h-full rounded-full bg-[oklch(82.6%_0.179_82)] transition-all duration-700"
          style={{ width: `${fill}%` }}
        />
      </div>

      {server.address && (
        <p className="text-[oklch(52.3%_0.009_67)] text-xs mt-4 font-mono">{server.address}</p>
      )}
    </div>
  );
}

function StatusBadge({ online }: { online: boolean }) {
  return (
    <div className="flex items-center gap-2 shrink-0">
      <div
        className="h-2 w-2 rounded-full"
        style={online ? {
          backgroundColor: "oklch(72% 0.18 142)",
          boxShadow: "0 0 6px oklch(72% 0.18 142 / 0.45)",
        } : {
          backgroundColor: "oklch(38% 0.006 67)",
        }}
      />
      <span
        className="text-[10px] uppercase tracking-[0.2em] font-black"
        style={{
          fontFamily: "var(--font-barlow), sans-serif",
          color: online ? "oklch(72% 0.18 142)" : "oklch(38% 0.006 67)",
        }}
      >
        {online ? "Online" : "Offline"}
      </span>
    </div>
  );
}

function ServerSkeleton() {
  return (
    <div className="rounded-2xl border border-[oklch(19.4%_0.006_152)] bg-[oklch(12.2%_0.005_152)] p-8 animate-pulse">
      <div className="h-7 bg-[oklch(19.4%_0.006_152)] rounded-lg w-2/3 mb-2" />
      <div className="h-3 bg-[oklch(19.4%_0.006_152)] rounded w-1/3 mb-7" />
      <div className="h-12 bg-[oklch(19.4%_0.006_152)] rounded-lg w-1/4 mb-4" />
      <div className="h-0.5 bg-[oklch(19.4%_0.006_152)] rounded-full w-full" />
    </div>
  );
}

function ErrorState() {
  return (
    <div className="rounded-2xl border border-[oklch(19.4%_0.006_152)] bg-[oklch(12.2%_0.005_152)] p-8 text-[oklch(52.3%_0.009_67)] text-sm">
      Server-Status momentan nicht verfügbar.
    </div>
  );
}
