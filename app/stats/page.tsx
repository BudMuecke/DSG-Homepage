"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import type {
  Season,
  LeaderboardCategory,
  LeaderboardResponse,
  MatchesResponse,
  MapStat,
  FactionStat,
  PlayerSearchResult,
  SeasonSnapshot,
} from "@/lib/aar-types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

type Tab = "leaderboard" | "matches" | "maps" | "factions" | "halloffame";

const CATEGORY_LABELS: Record<LeaderboardCategory, string> = {
  kills:   "Kills",
  deaths:  "Tode",
  revives: "Heilungen",
  wounds:  "Wunden",
  kd:      "K/T",
  matches: "Matches",
};

const CATEGORIES: LeaderboardCategory[] = ["kills", "deaths", "revives", "wounds", "kd", "matches"];

function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}

function fmt(n: number) {
  return n.toLocaleString("de-DE");
}

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function formatDuration(mins: number | null) {
  if (mins == null) return "—";
  return `${mins} Min`;
}

// ── player search ─────────────────────────────────────────────────────────────

function PlayerSearch() {
  const router  = useRouter();
  const [query, setQuery]   = useState("");
  const [open,  setOpen]    = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  const { data } = useSWR<PlayerSearchResult[]>(
    query.length >= 2 ? `/api/aar/players?search=${encodeURIComponent(query)}&limit=8` : null,
    fetcher,
  );

  const results = Array.isArray(data) ? data : [];

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={wrapRef} className="relative w-full sm:w-64">
      <input
        type="text"
        placeholder="Spieler suchen…"
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        className="w-full bg-[var(--color-bg-base)] border border-[var(--color-border)] text-[var(--color-text-primary)] text-sm px-3 py-2 rounded focus:outline-none focus:border-[var(--color-accent)] transition-colors placeholder:text-[var(--color-text-muted)]"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
      />
      {open && query.length >= 2 && results.length > 0 && (
        <ul className="absolute z-50 mt-1 w-full bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded shadow-lg overflow-hidden">
          {results.map((r) => (
            <li key={r.id}>
              <button
                onClick={() => {
                  if (r.steamId) {
                    router.push(`/stats/players/${r.steamId}`);
                    setOpen(false);
                    setQuery("");
                  }
                }}
                disabled={!r.steamId}
                className="w-full text-left px-4 py-2 text-sm hover:bg-[var(--color-bg-card-hover)] transition-colors flex justify-between items-center disabled:opacity-50"
              >
                <span className="text-[var(--color-text-primary)]">{r.name}</span>
                <span className="text-[var(--color-text-muted)] text-xs ml-2">{r.totalMatches} Matches</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── shared UI primitives ─────────────────────────────────────────────────────

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 text-xs tracking-widest uppercase font-semibold transition-colors duration-150 border-b-2 ${
        active
          ? "border-[var(--color-accent)] text-[var(--color-accent)]"
          : "border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
      }`}
      style={{ fontFamily: "var(--font-display), sans-serif" }}
    >
      {children}
    </button>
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

function EmptyRow({ cols, msg }: { cols: number; msg: string }) {
  return (
    <tr>
      <td
        colSpan={cols}
        className="px-4 py-12 text-center text-sm text-[var(--color-text-muted)]"
      >
        {msg}
      </td>
    </tr>
  );
}

// ── leaderboard tab ───────────────────────────────────────────────────────────

function LeaderboardTab({ season }: { season: string }) {
  const [category, setCategory] = useState<LeaderboardCategory>("kills");
  const [page, setPage] = useState(0);
  const limit = 25;

  const { data, isLoading } = useSWR<LeaderboardResponse>(
    `/api/aar/leaderboard?category=${category}&season=${season}&limit=${limit}&offset=${page * limit}`,
    fetcher,
  );

  const entries = data && !("error" in data) ? data.entries : [];
  const total   = data && !("error" in data) ? data.total : 0;
  const pages   = Math.ceil(total / limit);

  return (
    <div className="space-y-4">
      {/* category tabs */}
      <div className="flex flex-wrap gap-1 border-b border-[var(--color-border)]">
        {CATEGORIES.map((cat) => (
          <TabButton
            key={cat}
            active={category === cat}
            onClick={() => { setCategory(cat); setPage(0); }}
          >
            {CATEGORY_LABELS[cat]}
          </TabButton>
        ))}
      </div>

      <div className="overflow-x-auto rounded border border-[var(--color-border)]">
        <table className="w-full text-left">
          <thead className="bg-[var(--color-bg-card)]">
            <tr>
              <Th>#</Th>
              <Th>Spieler</Th>
              <Th right>Kills</Th>
              <Th right>Tode</Th>
              <Th right>K/T</Th>
              <Th right>Heilungen</Th>
              <Th right>Matches</Th>
              <Th right>Siege</Th>
              <Th right>Win %</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {isLoading ? (
              <EmptyRow cols={9} msg="Lädt…" />
            ) : entries.length === 0 ? (
              <EmptyRow cols={9} msg="Keine Daten" />
            ) : (
              entries.map((e, i) => (
                <tr
                  key={e.playerId}
                  className={`transition-colors hover:bg-[var(--color-bg-card-hover)] ${i % 2 === 0 ? "" : "bg-[oklch(9.5%_0.005_152)]"}`}
                >
                  <Td dim>{e.rank}</Td>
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
                  <Td right>{fmt(e.totalKills)}</Td>
                  <Td right>{fmt(e.totalDeaths)}</Td>
                  <Td right>{e.kd.toFixed(2)}</Td>
                  <Td right>{fmt(e.totalRevives)}</Td>
                  <Td right>{fmt(e.totalMatches)}</Td>
                  <Td right>{fmt(e.totalWins)}</Td>
                  <Td right dim>{pct(e.winRate)}</Td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* pagination */}
      {pages > 1 && (
        <div className="flex items-center gap-3 justify-end text-sm text-[var(--color-text-muted)]">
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

// ── matches tab ───────────────────────────────────────────────────────────────

function MatchesTab({ season }: { season: string }) {
  const [page, setPage] = useState(0);
  const limit = 25;

  const { data, isLoading } = useSWR<MatchesResponse>(
    `/api/aar/matches?season=${season}&limit=${limit}&offset=${page * limit}`,
    fetcher,
  );

  const matches = data && !("error" in data) ? data.matches : [];
  const total   = data && !("error" in data) ? data.total : 0;
  const pages   = Math.ceil(total / limit);

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded border border-[var(--color-border)]">
        <table className="w-full text-left">
          <thead className="bg-[var(--color-bg-card)]">
            <tr>
              <Th>Karte</Th>
              <Th>Layer</Th>
              <Th>Modus</Th>
              <Th>Team 1</Th>
              <Th right>Tickets</Th>
              <Th>Team 2</Th>
              <Th right>Tickets</Th>
              <Th right>Dauer</Th>
              <Th right>Spieler</Th>
              <Th right>Datum</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {isLoading ? (
              <EmptyRow cols={10} msg="Lädt…" />
            ) : matches.length === 0 ? (
              <EmptyRow cols={10} msg="Keine Matches" />
            ) : (
              matches.map((m, i) => (
                <tr
                  key={m.id}
                  className={`transition-colors hover:bg-[var(--color-bg-card-hover)] ${i % 2 === 0 ? "" : "bg-[oklch(9.5%_0.005_152)]"}`}
                >
                  <Td>{m.map ?? "—"}</Td>
                  <Td dim>{m.layer ?? "—"}</Td>
                  <Td dim>{m.gamemode ?? "—"}</Td>
                  <Td>
                    <span className={m.winner === 1 ? "text-[var(--color-accent)] font-semibold" : ""}>
                      {m.team1Name ?? "Team 1"}
                    </span>
                  </Td>
                  <Td right>{m.team1Tickets != null ? fmt(m.team1Tickets) : "—"}</Td>
                  <Td>
                    <span className={m.winner === 2 ? "text-[var(--color-accent)] font-semibold" : ""}>
                      {m.team2Name ?? "Team 2"}
                    </span>
                  </Td>
                  <Td right>{m.team2Tickets != null ? fmt(m.team2Tickets) : "—"}</Td>
                  <Td right dim>{formatDuration(m.durationMinutes)}</Td>
                  <Td right dim>{m.playerCount != null ? fmt(m.playerCount) : "—"}</Td>
                  <Td right dim>{formatDate(m.endedAt)}</Td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="flex items-center gap-3 justify-end text-sm text-[var(--color-text-muted)]">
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

// ── maps tab ─────────────────────────────────────────────────────────────────

function MapsTab({ season }: { season: string }) {
  const { data, isLoading } = useSWR<MapStat[]>(
    `/api/aar/maps?season=${season}`,
    fetcher,
  );

  const maps = Array.isArray(data) ? data : [];

  return (
    <div className="overflow-x-auto rounded border border-[var(--color-border)]">
      <table className="w-full text-left">
        <thead className="bg-[var(--color-bg-card)]">
          <tr>
            <Th>Karte</Th>
            <Th right>Matches</Th>
            <Th right>Ø Dauer</Th>
            <Th right>Team 1 WR</Th>
            <Th right>Team 2 WR</Th>
            <Th right>Unentschieden</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {isLoading ? (
            <EmptyRow cols={6} msg="Lädt…" />
          ) : maps.length === 0 ? (
            <EmptyRow cols={6} msg="Keine Daten" />
          ) : (
            maps.map((m, i) => (
              <tr
                key={m.map}
                className={`transition-colors hover:bg-[var(--color-bg-card-hover)] ${i % 2 === 0 ? "" : "bg-[oklch(9.5%_0.005_152)]"}`}
              >
                <Td>{m.map}</Td>
                <Td right>{fmt(m.matchCount)}</Td>
                <Td right dim>{m.avgDurationMinutes != null ? `${m.avgDurationMinutes} Min` : "—"}</Td>
                <Td right>{pct(m.team1WinRate)}</Td>
                <Td right>{pct(m.team2WinRate)}</Td>
                <Td right dim>{pct(m.drawRate)}</Td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

// ── factions tab ──────────────────────────────────────────────────────────────

function FactionsTab({ season }: { season: string }) {
  const { data, isLoading } = useSWR<FactionStat[]>(
    `/api/aar/factions?season=${season}`,
    fetcher,
  );

  const factions = Array.isArray(data) ? data : [];

  return (
    <div className="overflow-x-auto rounded border border-[var(--color-border)]">
      <table className="w-full text-left">
        <thead className="bg-[var(--color-bg-card)]">
          <tr>
            <Th>Fraktion</Th>
            <Th right>Matches</Th>
            <Th right>Win %</Th>
            <Th right>Ø Tickets</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {isLoading ? (
            <EmptyRow cols={4} msg="Lädt…" />
          ) : factions.length === 0 ? (
            <EmptyRow cols={4} msg="Keine Daten" />
          ) : (
            factions.map((f, i) => (
              <tr
                key={f.faction}
                className={`transition-colors hover:bg-[var(--color-bg-card-hover)] ${i % 2 === 0 ? "" : "bg-[oklch(9.5%_0.005_152)]"}`}
              >
                <Td>{f.faction}</Td>
                <Td right>{fmt(f.matchCount)}</Td>
                <Td right>{pct(f.winRate)}</Td>
                <Td right dim>{f.avgTickets != null ? fmt(f.avgTickets) : "—"}</Td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

// ── hall of fame tab ──────────────────────────────────────────────────────────

function HallOfFameTab({ seasons }: { seasons: Season[] }) {
  const closed = seasons.filter((s) => s.endDate != null && s.snapshot != null);

  if (closed.length === 0) {
    return (
      <p className="text-[var(--color-text-muted)] text-sm">Noch keine abgeschlossenen Saisons.</p>
    );
  }

  function SnapshotPodium({
    title,
    entries,
    decimal,
  }: {
    title: string;
    entries: SeasonSnapshot[keyof SeasonSnapshot];
    decimal?: boolean;
  }) {
    return (
      <div>
        <p
          className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] mb-2"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          {title}
        </p>
        <ol className="space-y-1">
          {entries.slice(0, 3).map((e, i) => (
            <li key={i} className="flex items-center justify-between text-sm gap-3">
              <span
                className={`font-bold w-5 text-right shrink-0 ${
                  i === 0
                    ? "text-yellow-400"
                    : i === 1
                    ? "text-slate-300"
                    : "text-amber-600"
                }`}
              >
                {i + 1}.
              </span>
              <span className="flex-1 truncate text-[var(--color-text-primary)]">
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
              </span>
              <span className="text-[var(--color-text-muted)] shrink-0">
                {decimal ? e.value.toFixed(2) : fmt(e.value)}
              </span>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {closed.map((s) => (
        <div
          key={s.id}
          className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded p-6"
        >
          <div className="flex items-baseline justify-between mb-5 gap-4 flex-wrap">
            <h2
              className="text-2xl font-black uppercase tracking-tight text-[var(--color-accent)]"
              style={{ fontFamily: "var(--font-display), sans-serif" }}
            >
              {s.name}
            </h2>
            <span className="text-xs text-[var(--color-text-muted)]">
              {formatDate(s.startDate)} — {formatDate(s.endDate)}
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <SnapshotPodium title="Top Kills"      entries={s.snapshot!.topKills} />
            <SnapshotPodium title="Top Heilungen"  entries={s.snapshot!.topRevives} />
            <SnapshotPodium title="Top Siege"      entries={s.snapshot!.topWins} />
            <SnapshotPodium title="Bestes K/T"     entries={s.snapshot!.bestKD} decimal />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── page ──────────────────────────────────────────────────────────────────────

export default function StatsPage() {
  const [tab, setTab]     = useState<Tab>("leaderboard");
  const [season, setSeason] = useState<string>("alltime");

  const { data: seasons } = useSWR<Season[]>("/api/aar/seasons", fetcher);
  const seasonList = Array.isArray(seasons) ? seasons : [];

  return (
    <>
      <Navbar />
      <main className="flex-1 min-h-screen">
        {/* page header */}
        <div className="border-b border-[var(--color-border)] bg-[var(--color-bg-card)]">
          <div className="max-w-7xl mx-auto px-6 py-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p
                className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] mb-1"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                DSG · Squad
              </p>
              <h1
                className="text-4xl md:text-5xl font-black uppercase leading-none tracking-tight text-[var(--color-text-primary)]"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                Statistiken
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/stats/community"
                className="text-[10px] tracking-widest uppercase font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-accent)] transition-colors"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                Community →
              </Link>
              <Link
                href="/stats/compare"
                className="text-[10px] tracking-widest uppercase font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-accent)] transition-colors"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                Vergleichen →
              </Link>
              <PlayerSearch />

              {/* season selector — hidden on Hall of Fame tab */}
              {tab !== "halloffame" && (
                <select
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                  className="bg-[var(--color-bg-base)] border border-[var(--color-border)] text-[var(--color-text-primary)] text-sm px-3 py-2 rounded focus:outline-none focus:border-[var(--color-accent)] transition-colors"
                  style={{ fontFamily: "var(--font-display), sans-serif" }}
                >
                  <option value="alltime">Allzeit</option>
                  {seasonList.map((s) => (
                    <option key={s.id} value={String(s.id)}>
                      {s.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* main tabs */}
          <div className="max-w-7xl mx-auto px-6 flex gap-1">
            {(["leaderboard", "matches", "maps", "factions", "halloffame"] as Tab[]).map((t) => (
              <TabButton key={t} active={tab === t} onClick={() => setTab(t)}>
                {t === "leaderboard" ? "Bestenliste"
                  : t === "matches"    ? "Matches"
                  : t === "maps"       ? "Karten"
                  : t === "factions"   ? "Fraktionen"
                  : "Hall of Fame"}
              </TabButton>
            ))}
          </div>
        </div>

        {/* content */}
        <div className="max-w-7xl mx-auto px-6 py-8">
          {tab === "leaderboard" && <LeaderboardTab season={season} />}
          {tab === "matches"     && <MatchesTab     season={season} />}
          {tab === "maps"        && <MapsTab        season={season} />}
          {tab === "factions"    && <FactionsTab    season={season} />}
          {tab === "halloffame"  && <HallOfFameTab  seasons={seasonList} />}
        </div>
      </main>
      <Footer />
    </>
  );
}
