"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import useSWR from "swr";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import type {
  PlayerProfile,
  PlayerMatchHistoryResponse,
  WeaponStat,
  RivalsResponse,
  BadgeEntry,
} from "@/lib/aar-types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

function fmt(n: number) {
  return n.toLocaleString("de-DE");
}

function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
}

// ── shared primitives ─────────────────────────────────────────────────────────

function StatBox({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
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
      {sub && (
        <span className="text-xs text-[var(--color-text-muted)]">{sub}</span>
      )}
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

function Td({ children, right, dim }: { children: React.ReactNode; right?: boolean; dim?: boolean }) {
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

// ── career header ─────────────────────────────────────────────────────────────

function CareerHeader({ profile }: { profile: PlayerProfile }) {
  return (
    <div className="border-b border-[var(--color-border)] bg-[var(--color-bg-card)]">
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="mb-2 flex items-center justify-between">
          <p
            className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)]"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            <Link href="/stats" className="hover:text-[var(--color-accent)] transition-colors">
              Statistiken
            </Link>
            {" · Spielerprofil"}
          </p>
          {profile.steamId && (
            <Link
              href={`/stats/compare?a=${profile.steamId}`}
              className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] hover:text-[var(--color-accent)] transition-colors"
              style={{ fontFamily: "var(--font-display), sans-serif" }}
            >
              Vergleichen →
            </Link>
          )}
        </div>
        <h1
          className="text-4xl md:text-5xl font-black uppercase leading-none tracking-tight text-[var(--color-text-primary)] mb-6"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          {profile.name}
        </h1>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
          <StatBox label="K/T" value={profile.kd.toFixed(2)} />
          <StatBox label="Matches" value={fmt(profile.totalMatches)} />
          <StatBox label="Siege" value={fmt(profile.totalWins)} sub={pct(profile.winRate)} />
          <StatBox label="Kills" value={fmt(profile.totalKills)} />
          <StatBox label="Heilungen" value={fmt(profile.totalRevives)} />
          <StatBox label="SL-Siege" value={fmt(profile.totalSlWins)} sub={profile.totalSlMatches > 0 ? pct(profile.slWinRate) : undefined} />
        </div>

        {/* Depth stats row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-3">
          <StatBox label="Beste Karte" value={profile.bestMap ?? "—"} />
          <StatBox label="Akt. Siegesserie" value={profile.currentWinStreak} />
          <StatBox label="Beste Siegesserie" value={profile.bestWinStreak} />
        </div>
      </div>
    </div>
  );
}

// ── stats grid ────────────────────────────────────────────────────────────────

function StatsGrid({ profile }: { profile: PlayerProfile }) {
  const stats = [
    { label: "Kills",      value: fmt(profile.totalKills) },
    { label: "Tode",       value: fmt(profile.totalDeaths) },
    { label: "Wunden",     value: fmt(profile.totalWounds) },
    { label: "Heilungen",  value: fmt(profile.totalRevives) },
    { label: "Teamkills",  value: fmt(profile.totalTeamkills) },
    { label: "SL-Matches", value: fmt(profile.totalSlMatches) },
  ];

  return (
    <div>
      <h2
        className="text-xs tracking-widest uppercase text-[var(--color-text-muted)] mb-3"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
      >
        Karriere-Statistiken
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
        {stats.map((s) => (
          <StatBox key={s.label} label={s.label} value={s.value} />
        ))}
      </div>
      <p className="mt-2 text-xs text-[var(--color-text-muted)]">
        Dabei seit {formatDate(profile.firstSeen)} · Zuletzt gesehen {formatDate(profile.lastSeen)}
      </p>
    </div>
  );
}

// ── match history ─────────────────────────────────────────────────────────────

function MatchHistory({ steamId }: { steamId: string }) {
  const [page, setPage] = useState(0);
  const limit = 20;

  const { data, isLoading } = useSWR<PlayerMatchHistoryResponse>(
    `/api/aar/players/${steamId}/matches?limit=${limit}&offset=${page * limit}`,
    fetcher,
  );

  const matches = data && !("error" in data) ? data.matches : [];
  const total   = data && !("error" in data) ? data.total : 0;
  const pages   = Math.ceil(total / limit);

  return (
    <div>
      <h2
        className="text-xs tracking-widest uppercase text-[var(--color-text-muted)] mb-3"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
      >
        Match-Verlauf
      </h2>
      <div className="overflow-x-auto rounded border border-[var(--color-border)]">
        <table className="w-full text-left">
          <thead className="bg-[var(--color-bg-card)]">
            <tr>
              <Th>Karte</Th>
              <Th>Ergebnis</Th>
              <Th right>Kills</Th>
              <Th right>Tode</Th>
              <Th right>K/T</Th>
              <Th right>Heilungen</Th>
              <Th right>Dauer</Th>
              <Th right>Datum</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {isLoading ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-sm text-[var(--color-text-muted)]">Lädt…</td>
              </tr>
            ) : matches.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-12 text-center text-sm text-[var(--color-text-muted)]">Keine Matches</td>
              </tr>
            ) : (
              matches.map((m, i) => {
                const won = m.winner !== null && m.winner === m.team;
                const lost = m.winner !== null && m.winner !== m.team;
                const kd = (m.kills / Math.max(m.deaths, 1)).toFixed(2);
                return (
                  <tr
                    key={m.matchId}
                    className={`transition-colors hover:bg-[var(--color-bg-card-hover)] ${i % 2 === 0 ? "" : "bg-[oklch(9.5%_0.005_152)]"}`}
                  >
                    <Td>
                      <Link
                        href={`/stats/matches/${m.matchId}`}
                        className="hover:text-[var(--color-accent)] transition-colors"
                      >
                        {m.map ?? "—"}
                      </Link>
                    </Td>
                    <Td>
                      <span
                        className={
                          won  ? "text-[var(--color-accent)] font-semibold" :
                          lost ? "text-red-400" :
                          "text-[var(--color-text-muted)]"
                        }
                      >
                        {won ? "Sieg" : lost ? "Niederlage" : "—"}
                      </span>
                    </Td>
                    <Td right>{fmt(m.kills)}</Td>
                    <Td right>{fmt(m.deaths)}</Td>
                    <Td right dim>{kd}</Td>
                    <Td right>{fmt(m.revives)}</Td>
                    <Td right dim>{m.durationMinutes != null ? `${m.durationMinutes} Min` : "—"}</Td>
                    <Td right dim>{formatDate(m.endedAt)}</Td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center gap-3 justify-end mt-3 text-sm text-[var(--color-text-muted)]">
          <button
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1 border border-[var(--color-border)] rounded disabled:opacity-30 hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] transition-colors"
          >
            ←
          </button>
          <span>{page + 1} / {pages}</span>
          <button
            disabled={page >= pages - 1}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1 border border-[var(--color-border)] rounded disabled:opacity-30 hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] transition-colors"
          >
            →
          </button>
        </div>
      )}
    </div>
  );
}

// ── badges ────────────────────────────────────────────────────────────────────

const BADGE_ICONS: Record<string, string> = {
  special:   "★",
  milestone: "◆",
  season:    "🏆",
};

function BadgesPanel({ badges }: { badges: BadgeEntry[] }) {
  if (badges.length === 0) return null;

  const special   = badges.filter((b) => b.category === "special");
  const milestone = badges.filter((b) => b.category === "milestone");
  const season    = badges.filter((b) => b.category === "season");

  function BadgeChip({ b }: { b: BadgeEntry }) {
    const icon = BADGE_ICONS[b.category] ?? "◆";
    const isSpecial = b.category === "special" || b.category === "season";
    return (
      <div
        title={b.description}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold border ${
          isSpecial
            ? "border-[var(--color-accent)] text-[var(--color-accent)] bg-[var(--color-accent)]/5"
            : "border-[var(--color-border)] text-[var(--color-text-muted)] bg-[var(--color-bg-card)]"
        }`}
      >
        <span className="text-[10px]">{icon}</span>
        <span>{b.name}</span>
      </div>
    );
  }

  return (
    <div>
      <h2
        className="text-xs tracking-widest uppercase text-[var(--color-text-muted)] mb-3"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
      >
        Abzeichen
      </h2>
      <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded p-4 space-y-4">
        {season.length > 0 && (
          <div>
            <p className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] mb-2">
              Saisonauszeichnungen
            </p>
            <div className="flex flex-wrap gap-2">
              {season.map((b) => <BadgeChip key={`${b.key}-${b.seasonId}`} b={b} />)}
            </div>
          </div>
        )}
        {special.length > 0 && (
          <div>
            <p className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] mb-2">
              Besondere Abzeichen
            </p>
            <div className="flex flex-wrap gap-2">
              {special.map((b) => <BadgeChip key={b.key} b={b} />)}
            </div>
          </div>
        )}
        {milestone.length > 0 && (
          <div>
            <p className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] mb-2">
              Meilensteine
            </p>
            <div className="flex flex-wrap gap-2">
              {milestone.map((b) => <BadgeChip key={b.key} b={b} />)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── weapons + rivals ──────────────────────────────────────────────────────────

function WeaponsPanel({ steamId }: { steamId: string }) {
  const { data, isLoading } = useSWR<WeaponStat[]>(
    `/api/aar/players/${steamId}/weapons`,
    fetcher,
  );

  const weapons = Array.isArray(data) ? data : [];
  const maxKills = weapons[0]?.kills ?? 1;

  return (
    <div>
      <h2
        className="text-xs tracking-widest uppercase text-[var(--color-text-muted)] mb-3"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
      >
        Top-Waffen
      </h2>
      <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded p-4 space-y-3">
        {isLoading ? (
          <p className="text-sm text-[var(--color-text-muted)]">Lädt…</p>
        ) : weapons.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">Keine Daten</p>
        ) : (
          weapons.slice(0, 5).map((w) => (
            <div key={w.weapon}>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-[var(--color-text-primary)] truncate max-w-[180px]">{w.weapon}</span>
                <span className="text-[var(--color-text-muted)] ml-2">{fmt(w.kills)} Kills</span>
              </div>
              <div className="h-1.5 bg-[var(--color-border)] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[var(--color-accent)] rounded-full transition-all duration-500"
                  style={{ width: `${(w.kills / maxKills) * 100}%` }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function RivalsPanel({ steamId }: { steamId: string }) {
  const { data, isLoading } = useSWR<RivalsResponse>(
    `/api/aar/players/${steamId}/rivals`,
    fetcher,
  );

  const rivals = data && !("error" in data) ? data : null;

  function RivalCard({ title, entry }: { title: string; entry: RivalsResponse["nemesis"] }) {
    return (
      <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded p-4 flex-1">
        <p
          className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] mb-2"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          {title}
        </p>
        {isLoading ? (
          <p className="text-sm text-[var(--color-text-muted)]">Lädt…</p>
        ) : !entry ? (
          <p className="text-sm text-[var(--color-text-muted)]">Keine Daten</p>
        ) : (
          <>
            <p className="font-semibold text-[var(--color-text-primary)]">
              {entry.steamId ? (
                <Link href={`/stats/players/${entry.steamId}`} className="hover:text-[var(--color-accent)] transition-colors">
                  {entry.name}
                </Link>
              ) : entry.name}
            </p>
            <p className="text-sm text-[var(--color-text-muted)]">{fmt(entry.kills)} Kills</p>
          </>
        )}
      </div>
    );
  }

  return (
    <div>
      <h2
        className="text-xs tracking-widest uppercase text-[var(--color-text-muted)] mb-3"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
      >
        Rivalen
      </h2>
      <div className="flex gap-3">
        <RivalCard title="Nemesis" entry={rivals?.nemesis ?? null} />
        <RivalCard title="Lieblingsopfer" entry={rivals?.favoriteVictim ?? null} />
      </div>
    </div>
  );
}

// ── page ──────────────────────────────────────────────────────────────────────

export default function PlayerProfilePage() {
  const params  = useParams<{ steamId: string }>();
  const steamId = params.steamId;

  const { data, isLoading } = useSWR<PlayerProfile>(
    `/api/aar/players/${steamId}`,
    fetcher,
  );

  const profile = data && !("error" in data) ? data : null;

  return (
    <>
      <Navbar />
      <main className="flex-1 min-h-screen">
        {isLoading ? (
          <div className="max-w-7xl mx-auto px-6 py-16 text-center text-[var(--color-text-muted)]">
            Lädt…
          </div>
        ) : !profile ? (
          <div className="max-w-7xl mx-auto px-6 py-16 text-center">
            <p className="text-[var(--color-text-muted)] mb-4">Spieler nicht gefunden.</p>
            <Link href="/stats" className="text-[var(--color-accent)] hover:underline text-sm">
              ← Zurück zur Bestenliste
            </Link>
          </div>
        ) : (
          <>
            <CareerHeader profile={profile} />
            <div className="max-w-7xl mx-auto px-6 py-8 space-y-10">
              <StatsGrid profile={profile} />
              {profile.badges.length > 0 && (
                <BadgesPanel badges={profile.badges} />
              )}
              <div className="grid md:grid-cols-2 gap-6">
                <WeaponsPanel steamId={steamId} />
                <RivalsPanel steamId={steamId} />
              </div>
              <MatchHistory steamId={steamId} />
            </div>
          </>
        )}
      </main>
      <Footer />
    </>
  );
}
