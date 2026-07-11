"use client";

import useSWR from "swr";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import type {
  CommunityResponse,
  ActivityHeatmap,
  RivalryPair,
} from "@/lib/aar-types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

function fmt(n: number) {
  return n.toLocaleString("de-DE");
}

// ── shared primitives ─────────────────────────────────────────────────────────

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2
      className="text-xs tracking-widest uppercase text-[var(--color-text-muted)] mb-4"
      style={{ fontFamily: "var(--font-display), sans-serif" }}
    >
      {children}
    </h2>
  );
}

function StatBox({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
}) {
  return (
    <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded p-4 flex flex-col gap-1">
      <span
        className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)]"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
      >
        {label}
      </span>
      <span
        className="text-2xl font-black leading-none text-[var(--color-text-primary)]"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
      >
        {value}
      </span>
      {sub && <span className="text-xs text-[var(--color-text-muted)]">{sub}</span>}
    </div>
  );
}

function Th({ children, right }: { children: React.ReactNode; right?: boolean }) {
  return (
    <th
      className={`px-4 py-3 text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] font-semibold ${right ? "text-right" : "text-left"}`}
      style={{ fontFamily: "var(--font-display), sans-serif" }}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  right,
  dim,
}: {
  children: React.ReactNode;
  right?: boolean;
  dim?: boolean;
}) {
  return (
    <td
      className={`px-4 py-3 text-sm ${right ? "text-right" : ""} ${
        dim ? "text-[var(--color-text-muted)]" : "text-[var(--color-text-primary)]"
      }`}
    >
      {children}
    </td>
  );
}

// ── community stats section ───────────────────────────────────────────────────

function CommunityNumbers({ data }: { data: CommunityResponse }) {
  const s = data.stats;
  return (
    <section>
      <SectionHeading>DSG in Zahlen</SectionHeading>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        <StatBox label="Matches"      value={fmt(s.totalMatches)} />
        <StatBox label="Kills"        value={fmt(s.totalKills)} />
        <StatBox label="Heilungen"    value={fmt(s.totalRevives)} />
        <StatBox label="Spieler"      value={fmt(s.totalPlayers)} />
        <StatBox label="Stunden"      value={fmt(s.totalHoursPlayed)} />
        <StatBox label="∅ Spieler"    value={s.avgPlayersPerMatch.toFixed(1)} sub="pro Match" />
      </div>
    </section>
  );
}

// ── activity heatmap ──────────────────────────────────────────────────────────

const DOW_LABELS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];
const HOUR_LABELS = Array.from({ length: 24 }, (_, i) =>
  i % 6 === 0 ? `${String(i).padStart(2, "0")}h` : "",
);

function HeatBar({
  value,
  max,
  label,
  width,
}: {
  value: number;
  max: number;
  label?: string;
  width?: string;
}) {
  const intensity = max > 0 ? value / max : 0;
  return (
    <div
      className="flex flex-col items-center gap-1"
      style={{ width: width ?? "auto" }}
      title={`${value} Spieler`}
    >
      <div className="w-full h-8 rounded overflow-hidden bg-[var(--color-border)] relative">
        <div
          className="absolute inset-0 rounded transition-all duration-300"
          style={{
            background: `oklch(82.6% 0.179 82 / ${0.12 + intensity * 0.88})`,
          }}
        />
        {value > 0 && (
          <span
            className="absolute inset-0 flex items-center justify-center text-[10px] font-semibold"
            style={{
              color: intensity > 0.4 ? "oklch(9% 0.005 152)" : "oklch(82.6% 0.179 82)",
            }}
          >
            {value}
          </span>
        )}
      </div>
      {label && (
        <span
          className="text-[10px] text-[var(--color-text-muted)]"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

function BarChart({
  values,
  labels,
  maxHeight,
}: {
  values: number[];
  labels: string[];
  maxHeight?: number;
}) {
  const max = Math.max(...values, 1);
  const h = maxHeight ?? 80;
  return (
    <div className="flex items-end gap-[2px]" style={{ height: h + 20 }}>
      {values.map((v, i) => (
        <div
          key={i}
          className="flex flex-col items-center justify-end gap-0.5 flex-1"
          title={`${labels[i]}: ${v}`}
        >
          <div
            className="w-full rounded-t transition-all duration-300"
            style={{
              height: `${Math.max((v / max) * h, v > 0 ? 3 : 0)}px`,
              background: `oklch(82.6% 0.179 82 / ${0.2 + (v / max) * 0.8})`,
            }}
          />
          {labels[i] && (
            <span
              className="text-[9px] text-[var(--color-text-muted)] text-center"
              style={{ fontFamily: "var(--font-display), sans-serif" }}
            >
              {labels[i]}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function ActivitySection({ data }: { data: ActivityHeatmap }) {
  const maxHour = Math.max(...data.byHour, 1);
  const maxDow = Math.max(...data.byDow, 1);

  return (
    <section className="space-y-8">
      <SectionHeading>Server-Aktivität</SectionHeading>

      {/* By hour of day */}
      <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded p-5">
        <p
          className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] mb-4"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          Ø Spieler nach Uhrzeit (UTC)
        </p>
        <div className="flex gap-[3px]">
          {data.byHour.map((v, i) => (
            <HeatBar
              key={i}
              value={v}
              max={maxHour}
              label={HOUR_LABELS[i]}
              width={`${100 / 24}%`}
            />
          ))}
        </div>
      </div>

      {/* By day of week */}
      <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded p-5">
        <p
          className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] mb-4"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          Ø Spieler nach Wochentag
        </p>
        <div className="flex gap-3">
          {data.byDow.map((v, i) => (
            <HeatBar
              key={i}
              value={v}
              max={maxDow}
              label={DOW_LABELS[i]}
              width={`${100 / 7}%`}
            />
          ))}
        </div>
      </div>

      {/* 30-day history */}
      {data.history.length > 0 && (
        <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded p-5">
          <p
            className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] mb-4"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            Ø Spieler — letzte 30 Tage
          </p>
          <BarChart
            values={data.history.map((h) => h.avg)}
            labels={data.history.map((h) => {
              const d = new Date(h.date);
              return d.getDate() % 5 === 0
                ? `${d.getDate()}.${d.getMonth() + 1}`
                : "";
            })}
            maxHeight={80}
          />
        </div>
      )}
    </section>
  );
}

// ── rivalry board ─────────────────────────────────────────────────────────────

function RivalryBoard({ pairs }: { pairs: RivalryPair[] }) {
  if (pairs.length === 0) {
    return (
      <section>
        <SectionHeading>Rivalitäten</SectionHeading>
        <p className="text-sm text-[var(--color-text-muted)]">Noch keine Daten.</p>
      </section>
    );
  }

  return (
    <section>
      <SectionHeading>Rivalitäten</SectionHeading>
      <div className="overflow-x-auto rounded border border-[var(--color-border)]">
        <table className="w-full text-left">
          <thead className="bg-[var(--color-bg-card)]">
            <tr>
              <Th>#</Th>
              <Th>Duell</Th>
              <Th right>Bilanz</Th>
              <Th right>Gesamt</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {pairs.map((p, i) => {
              const aLeads = p.aKilledB >= p.bKilledA;
              const leader = aLeads ? p.playerA : p.playerB;
              const leaderKills = aLeads ? p.aKilledB : p.bKilledA;
              const loserKills  = aLeads ? p.bKilledA : p.aKilledB;
              const loser = aLeads ? p.playerB : p.playerA;

              return (
                <tr
                  key={i}
                  className={`transition-colors hover:bg-[var(--color-bg-card-hover)] ${
                    i % 2 === 0 ? "" : "bg-[oklch(9.5%_0.005_152)]"
                  }`}
                >
                  <Td dim>{i + 1}</Td>
                  <Td>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <PlayerLink player={p.playerA} />
                      <span className="text-[var(--color-text-muted)] text-xs">vs</span>
                      <PlayerLink player={p.playerB} />
                    </span>
                  </Td>
                  <Td right>
                    <span className="text-[var(--color-accent)] font-semibold">
                      <PlayerLink player={leader} /> führt {fmt(leaderKills)}:{fmt(loserKills)}
                    </span>
                  </Td>
                  <Td right dim>{fmt(p.total)}</Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function PlayerLink({ player }: { player: { steamId: string | null; name: string } }) {
  if (!player.steamId) return <span>{player.name}</span>;
  return (
    <Link
      href={`/stats/players/${player.steamId}`}
      className="hover:text-[var(--color-accent)] transition-colors"
    >
      {player.name}
    </Link>
  );
}

// ── hall of shame ─────────────────────────────────────────────────────────────

function HallOfShame({ data }: { data: CommunityResponse }) {
  const entries = data.hallOfShame;
  if (entries.length === 0) return null;

  return (
    <section>
      <SectionHeading>Ruhmeshalle der Schande</SectionHeading>
      <div className="overflow-x-auto rounded border border-[var(--color-border)]">
        <table className="w-full text-left">
          <thead className="bg-[var(--color-bg-card)]">
            <tr>
              <Th>#</Th>
              <Th>Spieler</Th>
              <Th right>Teamkills</Th>
              <Th right>TK/Match</Th>
              <Th right>Matches</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {entries.map((e, i) => (
              <tr
                key={e.playerId}
                className={`transition-colors hover:bg-[var(--color-bg-card-hover)] ${
                  i % 2 === 0 ? "" : "bg-[oklch(9.5%_0.005_152)]"
                }`}
              >
                <Td dim>{i + 1}</Td>
                <Td>
                  {e.steamId ? (
                    <Link
                      href={`/stats/players/${e.steamId}`}
                      className="hover:text-[var(--color-accent)] transition-colors"
                    >
                      {e.name}
                    </Link>
                  ) : (
                    e.name
                  )}
                </Td>
                <Td right>
                  <span className="text-red-400 font-semibold">{fmt(e.totalTeamkills)}</span>
                </Td>
                <Td right dim>{e.tkPerMatch.toFixed(2)}</Td>
                <Td right dim>{fmt(e.totalMatches)}</Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-[var(--color-text-muted)]">
        Mindestens 5 Matches. Mit Humor zu genießen.
      </p>
    </section>
  );
}

// ── page ──────────────────────────────────────────────────────────────────────

export default function CommunityPage() {
  const { data: communityData, isLoading: communityLoading } =
    useSWR<CommunityResponse>("/api/aar/community", fetcher);

  const { data: activityData, isLoading: activityLoading } =
    useSWR<ActivityHeatmap>("/api/aar/activity", fetcher);

  const { data: rivalriesData, isLoading: rivalriesLoading } =
    useSWR<RivalryPair[]>("/api/aar/rivalries", fetcher);

  const community = communityData && !("error" in communityData) ? communityData : null;
  const activity  = activityData  && !("error" in activityData)  ? activityData  : null;
  const rivalries = Array.isArray(rivalriesData) ? rivalriesData : [];

  const loading = communityLoading || activityLoading || rivalriesLoading;

  return (
    <>
      <Navbar />
      <main className="flex-1 min-h-screen">
        {/* page header */}
        <div className="border-b border-[var(--color-border)] bg-[var(--color-bg-card)]">
          <div className="max-w-7xl mx-auto px-6 py-8">
            <p
              className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] mb-1"
              style={{ fontFamily: "var(--font-display), sans-serif" }}
            >
              <Link href="/stats" className="hover:text-[var(--color-accent)] transition-colors">
                Statistiken
              </Link>
              {" · Community"}
            </p>
            <h1
              className="text-4xl md:text-5xl font-black uppercase leading-none tracking-tight text-[var(--color-text-primary)]"
              style={{ fontFamily: "var(--font-display), sans-serif" }}
            >
              Community
            </h1>
          </div>
        </div>

        <div className="max-w-7xl mx-auto px-6 py-8">
          {loading ? (
            <div className="py-16 text-center text-sm text-[var(--color-text-muted)]">
              Lädt…
            </div>
          ) : (
            <div className="space-y-12">
              {community && <CommunityNumbers data={community} />}
              {activity && <ActivitySection data={activity} />}
              {!rivalriesLoading && <RivalryBoard pairs={rivalries} />}
              {community && <HallOfShame data={community} />}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
