"use client";

import useSWR from "swr";
import type { ServerStatus } from "@/lib/types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function ServerStatus() {
  const { data, error, isLoading } = useSWR<ServerStatus>("/api/server-status", fetcher, {
    refreshInterval: 60_000,
  });

  return (
    <section
      id="server"
      className="relative py-20 overflow-hidden"
      style={{
        backgroundImage: "url('/dsg_images/SQ_humvvee.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-[#0D0F0E]/88" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0D0F0E]/50 to-[#0D0F0E]/95" />
      <div className="relative z-10 max-w-7xl mx-auto px-6">
        {/* Section header */}
        <SectionHeader eyebrow="Live" title="Server Status" />

        <div className="mt-10 max-w-2xl">
          {isLoading && <ServerSkeleton />}
          {error && !isLoading && <ErrorState />}
          {data && !error && "error" in data && <ErrorState />}
          {data && !error && !("error" in data) && <ServerCard server={data} />}
        </div>
      </div>
    </section>
  );
}

function ServerCard({ server }: { server: ServerStatus }) {
  const fill = Math.round((server.players / server.maxPlayers) * 100);

  return (
    <div className="border border-[#2A2D2B] bg-[#1A1C1B] p-6 group">
      {/* Header row */}
      <div className="flex items-start justify-between gap-4 mb-5">
        <div>
          <h3
            className="text-xl font-bold uppercase text-[#F0EDE8] leading-tight"
            style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
          >
            {server.name}
          </h3>
          {server.map && (
            <p className="text-[#7A7872] text-sm mt-0.5 uppercase tracking-wider"
              style={{ fontFamily: "var(--font-barlow), sans-serif" }}>
              {server.map}
            </p>
          )}
        </div>
        <StatusBadge online={server.online} />
      </div>

      {/* Player count */}
      <div className="mb-3 flex items-baseline gap-1.5">
        <span
          className="text-4xl font-black text-[#FFC40B]"
          style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 900 }}
        >
          {server.players}
        </span>
        <span className="text-[#7A7872] text-lg">/ 100</span>
        <span
          className="text-[#7A7872] text-xs uppercase tracking-widest ml-1"
          style={{ fontFamily: "var(--font-barlow), sans-serif" }}
        >
          Spieler
        </span>
      </div>

      {/* Fill bar */}
      <div className="h-1.5 bg-[#2A2D2B] w-full rounded-sm overflow-hidden">
        <div
          className="h-full bg-[#FFC40B] transition-all duration-700"
          style={{ width: `${fill}%` }}
        />
      </div>

      {server.address && (
        <p className="text-[#7A7872] text-xs mt-3 font-mono">{server.address}</p>
      )}
    </div>
  );
}

function StatusBadge({ online }: { online: boolean }) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      <div
        className={`h-2 w-2 rounded-full ${online ? "bg-green-400 shadow-[0_0_6px_#4ade80]" : "bg-[#7A7872]"}`}
      />
      <span
        className={`text-xs uppercase tracking-widest font-bold ${online ? "text-green-400" : "text-[#7A7872]"}`}
        style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
      >
        {online ? "Online" : "Offline"}
      </span>
    </div>
  );
}

function ServerSkeleton() {
  return (
    <div className="border border-[#2A2D2B] bg-[#1A1C1B] p-6 animate-pulse">
      <div className="h-6 bg-[#2A2D2B] rounded w-2/3 mb-3" />
      <div className="h-4 bg-[#2A2D2B] rounded w-1/3 mb-5" />
      <div className="h-10 bg-[#2A2D2B] rounded w-1/4 mb-3" />
      <div className="h-1.5 bg-[#2A2D2B] rounded w-full" />
    </div>
  );
}

function ErrorState() {
  return (
    <div className="border border-[#2A2D2B] bg-[#1A1C1B] p-6 text-[#7A7872] text-sm">
      Server-Status momentan nicht verfügbar.
    </div>
  );
}

function SectionHeader({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="flex items-start gap-4">
      <div className="flex flex-col items-center gap-2 mt-1">
        <div className="h-px w-6 bg-[#FFC40B]" />
        <div className="w-1 h-1 bg-[#FFC40B] rounded-full" />
      </div>
      <div>
        <p
          className="text-[#FFC40B] text-xs font-bold uppercase tracking-[0.25em] mb-1"
          style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
        >
          {eyebrow}
        </p>
        <h2
          className="text-4xl md:text-5xl font-black uppercase text-[#F0EDE8] leading-none"
          style={{ fontFamily: "var(--font-barlow), 'Arial Narrow', sans-serif", fontWeight: 900 }}
        >
          {title}
        </h2>
      </div>
    </div>
  );
}
