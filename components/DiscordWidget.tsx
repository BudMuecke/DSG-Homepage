"use client";

import useSWR from "swr";
import type { DiscordGuild } from "@/lib/types";
import Reveal from "./Reveal";

const DISCORD_INVITE = process.env.NEXT_PUBLIC_DISCORD_INVITE ?? "https://discord.gg/dsg";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

export default function DiscordWidget() {
  const { data, error, isLoading } = useSWR<DiscordGuild>("/api/discord-guild", fetcher, {
    refreshInterval: 300_000,
  });

  return (
    <section
      className="relative py-16 md:py-36 overflow-hidden border-t border-[oklch(19.4%_0.006_152)]"
      style={{
        backgroundImage: "url('/dsg_images/HighresScreenshot00016.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-[oklch(8.3%_0.006_152)]/35" />
      <div className="absolute inset-0 bg-gradient-to-b from-[oklch(8.3%_0.006_152)]/10 to-[oklch(8.3%_0.006_152)]/55" />
      <div className="relative z-10 max-w-7xl mx-auto px-6">
        <div className="grid md:grid-cols-2 gap-10 md:gap-16 items-center">

          {/* Left: CTA */}
          <div>
            <h2
              className="font-black uppercase leading-[0.9] text-[oklch(94.4%_0.006_74)] mb-6"
              style={{
                fontFamily: "var(--font-barlow), 'Arial Narrow', sans-serif",
                fontWeight: 900,
                fontSize: "clamp(2.75rem, 5.5vw, 4.75rem)",
                textWrap: "balance",
              }}
            >
              Werde Teil
              <br />
              <span className="text-[oklch(82.6%_0.179_82)]">der DSG</span>
            </h2>
            <p className="text-[oklch(52.3%_0.009_67)] leading-relaxed mb-10 max-w-md">
              Discord beitreten, vorstellen, mitspielen. Koordinierte Squads,
              geplante Operationen, eine Gemeinschaft, die seit 2017 besteht.
            </p>

            <a
              href={DISCORD_INVITE}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 rounded-xl bg-[oklch(82.6%_0.179_82)] text-[oklch(8.3%_0.006_152)] px-8 py-4 text-sm font-black uppercase tracking-widest hover:bg-[oklch(72.1%_0.161_82)] transition-colors duration-200"
              style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 900 }}
            >
              <DiscordIcon />
              Discord beitreten
            </a>
          </div>

          {/* Right: Guild stats card */}
          <Reveal delay={150} variant="scale">
            {isLoading && <GuildSkeleton />}
            {(error || (data && "error" in data)) && !isLoading && <GuildFallback />}
            {data && !error && !("error" in data) && <GuildCard guild={data} invite={DISCORD_INVITE} />}
          </Reveal>

        </div>
      </div>
    </section>
  );
}

function GuildCard({ guild, invite }: { guild: DiscordGuild; invite: string }) {
  return (
    <div className="rounded-2xl border border-[oklch(94.4%_0.006_74/0.12)] bg-[oklch(8.3%_0.006_152/0.45)] backdrop-blur-sm p-6 md:p-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        {guild.iconUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={guild.iconUrl}
            alt={guild.name}
            width={48}
            height={48}
            className="rounded-full border border-[oklch(19.4%_0.006_152)]"
          />
        ) : (
          <div className="w-12 h-12 rounded-full bg-[oklch(19.4%_0.006_152)] flex items-center justify-center">
            <DiscordIcon size={22} className="text-[oklch(52.3%_0.009_67)]" />
          </div>
        )}
        <div>
          <h3
            className="text-lg font-black uppercase text-[oklch(94.4%_0.006_74)] leading-tight"
            style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 900 }}
          >
            {guild.name}
          </h3>
          <p
            className="text-[10px] uppercase tracking-[0.2em] font-black text-[oklch(52.3%_0.009_67)] mt-0.5"
            style={{ fontFamily: "var(--font-barlow), sans-serif" }}
          >
            Discord Server
          </p>
        </div>
      </div>

      {/* Discord stats */}
      <div className="grid grid-cols-2 gap-4 mb-8">
        <StatBlock
          value={guild.memberCount.toLocaleString("de-DE")}
          label="Mitglieder"
        />
        <StatBlock
          value={guild.onlineCount.toLocaleString("de-DE")}
          label="Online"
          accent
        />
      </div>

      <div className="h-px bg-[oklch(94.4%_0.006_74/0.10)] mb-8" />

      <a
        href={invite}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 rounded-xl border border-[oklch(82.6%_0.179_82)] text-[oklch(82.6%_0.179_82)] px-6 py-3 text-xs font-black uppercase tracking-widest hover:bg-[oklch(82.6%_0.179_82)] hover:text-[oklch(8.3%_0.006_152)] transition-colors duration-200 w-full"
        style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 900 }}
      >
        <DiscordIcon size={14} />
        Server beitreten
      </a>
    </div>
  );
}

function StatBlock({
  value,
  label,
  accent = false,
}: {
  value: string;
  label: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-[oklch(94.4%_0.006_74/0.10)] bg-[oklch(8.3%_0.006_152/0.30)] p-4">
      <div
        className="font-black leading-none mb-1"
        style={{
          fontFamily: "var(--font-barlow), sans-serif",
          fontWeight: 900,
          fontSize: "clamp(1.75rem, 3vw, 2.5rem)",
          color: accent ? "oklch(82.6% 0.179 82)" : "oklch(94.4% 0.006 74)",
        }}
      >
        {value}
      </div>
      <div
        className="text-[10px] uppercase tracking-[0.18em] font-black text-[oklch(52.3%_0.009_67)]"
        style={{ fontFamily: "var(--font-barlow), sans-serif" }}
      >
        {label}
      </div>
    </div>
  );
}

function GuildSkeleton() {
  return (
    <div className="rounded-2xl border border-[oklch(19.4%_0.006_152)] bg-[oklch(12.2%_0.005_152)] p-6 md:p-8 animate-pulse">
      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 rounded-full bg-[oklch(19.4%_0.006_152)]" />
        <div>
          <div className="h-5 bg-[oklch(19.4%_0.006_152)] rounded-lg w-32 mb-1.5" />
          <div className="h-3 bg-[oklch(19.4%_0.006_152)] rounded w-20" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 mb-8">
        <div className="rounded-xl border border-[oklch(19.4%_0.006_152)] bg-[oklch(10.2%_0.005_152)] p-4 h-20" />
        <div className="rounded-xl border border-[oklch(19.4%_0.006_152)] bg-[oklch(10.2%_0.005_152)] p-4 h-20" />
      </div>
      <div className="h-px bg-[oklch(19.4%_0.006_152)] mb-8" />
      <div className="h-11 bg-[oklch(19.4%_0.006_152)] rounded-xl w-full" />
    </div>
  );
}

function GuildFallback() {
  return (
    <div className="rounded-2xl border border-[oklch(19.4%_0.006_152)] bg-[oklch(12.2%_0.005_152)] p-6 md:p-8 flex flex-col items-center justify-center gap-4 min-h-[240px]">
      <DiscordIcon size={32} className="text-[oklch(38%_0.006_67)]" />
      <p className="text-[oklch(52.3%_0.009_67)] text-sm text-center">
        Discord-Daten momentan nicht verfügbar.
      </p>
    </div>
  );
}

function DiscordIcon({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.78)}
      viewBox="0 0 18 14"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M15.247 1.23A14.773 14.773 0 0011.52.04a.055.055 0 00-.059.028c-.16.286-.339.66-.463.953a13.631 13.631 0 00-4.09 0 9.716 9.716 0 00-.47-.953A.057.057 0 006.38.04 14.734 14.734 0 002.651 1.23a.052.052 0 00-.024.02C.384 4.573-.23 7.831.072 11.048a.061.061 0 00.023.042 14.842 14.842 0 004.47 2.261.058.058 0 00.062-.02c.344-.47.651-.966.913-1.485a.057.057 0 00-.031-.079 9.773 9.773 0 01-1.396-.666.057.057 0 01-.006-.095c.094-.07.188-.143.278-.217a.055.055 0 01.057-.008c2.929 1.337 6.101 1.337 8.995 0a.055.055 0 01.058.007c.09.074.184.148.279.218a.057.057 0 01-.005.095c-.446.261-.91.482-1.397.665a.057.057 0 00-.03.08c.268.518.575 1.013.913 1.484a.057.057 0 00.062.021 14.803 14.803 0 004.477-2.261.058.058 0 00.023-.041c.375-3.88-.628-7.247-2.657-10.138a.046.046 0 00-.022-.02zM6.003 9.07c-.882 0-1.608-.81-1.608-1.804 0-.994.712-1.804 1.608-1.804.903 0 1.622.817 1.608 1.804 0 .994-.712 1.804-1.608 1.804zm5.946 0c-.882 0-1.608-.81-1.608-1.804 0-.994.712-1.804 1.608-1.804.903 0 1.622.817 1.608 1.804 0 .994-.705 1.804-1.608 1.804z" />
    </svg>
  );
}
