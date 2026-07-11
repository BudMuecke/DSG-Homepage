"use client";

import { useState, useCallback, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import useSWR from "swr";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import type { CompareResponse, PlayerSearchResult } from "@/lib/aar-types";

const fetcher = (url: string) => fetch(url).then((r) => r.json());

function fmt(n: number) {
  return n.toLocaleString("de-DE");
}

function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}

// ── player search input ───────────────────────────────────────────────────────

function PlayerSearchInput({
  label,
  selectedName,
  onSelect,
}: {
  label: string;
  selectedName: string | null;
  onSelect: (player: PlayerSearchResult) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const handleChange = useCallback((val: string) => {
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedQuery(val);
      setOpen(true);
    }, 300);
  }, []);

  const { data } = useSWR<PlayerSearchResult[]>(
    debouncedQuery.length >= 2 ? `/api/aar/players?search=${encodeURIComponent(debouncedQuery)}&limit=6` : null,
    fetcher,
  );

  const results = Array.isArray(data) ? data : [];

  function pick(player: PlayerSearchResult) {
    setQuery(player.name);
    setOpen(false);
    onSelect(player);
  }

  return (
    <div className="relative flex-1">
      <label
        className="block text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] mb-2"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
      >
        {label}
      </label>
      <input
        type="text"
        value={query}
        onChange={(e) => handleChange(e.target.value)}
        onFocus={() => debouncedQuery.length >= 2 && setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder={selectedName ?? "Spielername…"}
        className="w-full bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded px-4 py-2.5 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-accent)] transition-colors"
      />
      {open && results.length > 0 && (
        <ul className="absolute top-full left-0 right-0 mt-1 bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded shadow-xl z-10 overflow-hidden">
          {results.map((p) => (
            <li key={p.id}>
              <button
                onMouseDown={() => pick(p)}
                className="w-full text-left px-4 py-2.5 text-sm text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card-hover)] transition-colors flex items-center justify-between"
              >
                <span>{p.name}</span>
                <span className="text-xs text-[var(--color-text-muted)]">{fmt(p.totalMatches)} Matches</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── stat row (side-by-side) ───────────────────────────────────────────────────

function StatRow({
  label,
  a,
  b,
  higherIsBetter = true,
  format = (v: number) => fmt(v),
}: {
  label: string;
  a: number;
  b: number;
  higherIsBetter?: boolean;
  format?: (v: number) => string;
}) {
  const aWins = higherIsBetter ? a > b : a < b;
  const bWins = higherIsBetter ? b > a : b < a;

  return (
    <tr className="border-b border-[var(--color-border)] last:border-0">
      <td className={`px-4 py-3 text-sm font-semibold text-right ${aWins ? "text-[var(--color-accent)]" : "text-[var(--color-text-primary)]"}`}>
        {format(a)}
      </td>
      <td
        className="px-4 py-3 text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] text-center"
        style={{ fontFamily: "var(--font-display), sans-serif" }}
      >
        {label}
      </td>
      <td className={`px-4 py-3 text-sm font-semibold ${bWins ? "text-[var(--color-accent)]" : "text-[var(--color-text-primary)]"}`}>
        {format(b)}
      </td>
    </tr>
  );
}

// ── h2h bar ───────────────────────────────────────────────────────────────────

function H2HBar({ aVal, bVal, aLabel, bLabel }: { aVal: number; bVal: number; aLabel: string; bLabel: string }) {
  const total = aVal + bVal;
  if (total === 0) {
    return (
      <p className="text-sm text-[var(--color-text-muted)] text-center">Keine Daten</p>
    );
  }
  const aPct = Math.round((aVal / total) * 100);
  const bPct = 100 - aPct;

  return (
    <div>
      <div className="flex justify-between text-xs text-[var(--color-text-muted)] mb-1">
        <span className="font-semibold text-[var(--color-text-primary)]">{aLabel}: {fmt(aVal)}</span>
        <span className="font-semibold text-[var(--color-text-primary)]">{bLabel}: {fmt(bVal)}</span>
      </div>
      <div className="h-3 flex rounded-full overflow-hidden">
        <div
          className="bg-[var(--color-accent)] transition-all duration-700"
          style={{ width: `${aPct}%` }}
        />
        <div
          className="bg-[var(--color-border)] transition-all duration-700"
          style={{ width: `${bPct}%` }}
        />
      </div>
      <div className="flex justify-between text-[10px] text-[var(--color-text-muted)] mt-1">
        <span>{aPct}%</span>
        <span>{bPct}%</span>
      </div>
    </div>
  );
}

// ── comparison view ───────────────────────────────────────────────────────────

function CompareView({ steamIdA, steamIdB }: { steamIdA: string; steamIdB: string }) {
  const { data, isLoading } = useSWR<CompareResponse>(
    `/api/aar/compare?a=${steamIdA}&b=${steamIdB}`,
    fetcher,
  );

  if (isLoading) {
    return <div className="py-16 text-center text-[var(--color-text-muted)] text-sm">Lädt…</div>;
  }
  if (!data || "error" in data) {
    return (
      <div className="py-16 text-center text-[var(--color-text-muted)] text-sm">
        {(data as { error: string } | undefined)?.error ?? "Fehler beim Laden"}
      </div>
    );
  }

  const { playerA, playerB, h2h } = data;

  return (
    <div className="space-y-8">
      {/* Player name headers */}
      <div className="grid grid-cols-3 gap-4">
        <div className="text-right">
          <Link
            href={`/stats/players/${playerA.steamId}`}
            className="text-2xl md:text-3xl font-black uppercase leading-none text-[var(--color-text-primary)] hover:text-[var(--color-accent)] transition-colors"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            {playerA.name}
          </Link>
        </div>
        <div className="flex items-center justify-center">
          <span
            className="text-lg font-black text-[var(--color-text-muted)] uppercase tracking-widest"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            VS
          </span>
        </div>
        <div>
          <Link
            href={`/stats/players/${playerB.steamId}`}
            className="text-2xl md:text-3xl font-black uppercase leading-none text-[var(--color-text-primary)] hover:text-[var(--color-accent)] transition-colors"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            {playerB.name}
          </Link>
        </div>
      </div>

      {/* Career stats comparison */}
      <div>
        <h2
          className="text-xs tracking-widest uppercase text-[var(--color-text-muted)] mb-3"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          Karriere-Vergleich
        </h2>
        <div className="overflow-x-auto rounded border border-[var(--color-border)]">
          <table className="w-full">
            <tbody className="bg-[var(--color-bg-card)] divide-y divide-[var(--color-border)]">
              <StatRow label="K/T"        a={playerA.kd}            b={playerB.kd}            format={(v) => v.toFixed(2)} />
              <StatRow label="Matches"    a={playerA.totalMatches}  b={playerB.totalMatches} />
              <StatRow label="Siege"      a={playerA.totalWins}     b={playerB.totalWins} />
              <StatRow label="Siegrate"   a={playerA.winRate}       b={playerB.winRate}       format={pct} />
              <StatRow label="Kills"      a={playerA.totalKills}    b={playerB.totalKills} />
              <StatRow label="Tode"       a={playerA.totalDeaths}   b={playerB.totalDeaths}   higherIsBetter={false} />
              <StatRow label="Heilungen"  a={playerA.totalRevives}  b={playerB.totalRevives} />
              <StatRow label="Wunden"     a={playerA.totalWounds}   b={playerB.totalWounds} />
              <StatRow label="Teamkills"  a={playerA.totalTeamkills} b={playerB.totalTeamkills} higherIsBetter={false} />
              <StatRow label="SL-Matches" a={playerA.totalSlMatches} b={playerB.totalSlMatches} />
              <StatRow label="SL-Siege"   a={playerA.totalSlWins}   b={playerB.totalSlWins} />
              <StatRow label="SL-Rate"    a={playerA.slWinRate}     b={playerB.slWinRate}     format={pct} />
              <StatRow label="Akt. Serie" a={playerA.currentWinStreak} b={playerB.currentWinStreak} />
              <StatRow label="Best Serie" a={playerA.bestWinStreak} b={playerB.bestWinStreak} />
            </tbody>
          </table>
        </div>
      </div>

      {/* H2H */}
      <div>
        <h2
          className="text-xs tracking-widest uppercase text-[var(--color-text-muted)] mb-3"
          style={{ fontFamily: "var(--font-display), sans-serif" }}
        >
          Direkte Duelle
        </h2>
        <div className="grid md:grid-cols-2 gap-4">
          <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded p-4 space-y-3">
            <p
              className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)]"
              style={{ fontFamily: "var(--font-display), sans-serif" }}
            >
              Kills gegeneinander
            </p>
            <H2HBar
              aVal={h2h.aKilledB}
              bVal={h2h.bKilledA}
              aLabel={playerA.name}
              bLabel={playerB.name}
            />
          </div>
          <div className="bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded p-4 space-y-3">
            <p
              className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)]"
              style={{ fontFamily: "var(--font-display), sans-serif" }}
            >
              Gemeinsame Matches: {fmt(h2h.commonMatches)}
            </p>
            <H2HBar
              aVal={h2h.aWinsInCommon}
              bVal={h2h.bWinsInCommon}
              aLabel={playerA.name}
              bLabel={playerB.name}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── page inner (uses useSearchParams — must be inside Suspense) ───────────────

function ComparePageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramA = searchParams.get("a");
  const paramB = searchParams.get("b");

  const [selectedA, setSelectedA] = useState<PlayerSearchResult | null>(null);
  const [selectedB, setSelectedB] = useState<PlayerSearchResult | null>(null);

  function handleCompare() {
    const a = selectedA?.steamId ?? paramA;
    const b = selectedB?.steamId ?? paramB;
    if (a && b) {
      router.push(`/stats/compare?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`);
    }
  }

  const canCompare = (selectedA ?? paramA) && (selectedB ?? paramB);

  return (
    <>
      <div className="border-b border-[var(--color-border)] bg-[var(--color-bg-card)]">
        <div className="max-w-7xl mx-auto px-6 py-8">
          <p
            className="text-[10px] tracking-widest uppercase text-[var(--color-text-muted)] mb-3"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            <Link href="/stats" className="hover:text-[var(--color-accent)] transition-colors">
              Statistiken
            </Link>
            {" · Vergleich"}
          </p>
          <h1
            className="text-4xl md:text-5xl font-black uppercase leading-none tracking-tight text-[var(--color-text-primary)] mb-6"
            style={{ fontFamily: "var(--font-display), sans-serif" }}
          >
            Spieler Vergleichen
          </h1>

          <div className="flex flex-col sm:flex-row items-end gap-3">
            <PlayerSearchInput
              label="Spieler A"
              selectedName={selectedA?.name ?? null}
              onSelect={setSelectedA}
            />
            <div className="hidden sm:flex items-center pb-2.5">
              <span
                className="text-[var(--color-text-muted)] font-black text-lg"
                style={{ fontFamily: "var(--font-display), sans-serif" }}
              >
                VS
              </span>
            </div>
            <PlayerSearchInput
              label="Spieler B"
              selectedName={selectedB?.name ?? null}
              onSelect={setSelectedB}
            />
            <button
              onClick={handleCompare}
              disabled={!canCompare}
              className="shrink-0 px-6 py-2.5 text-sm font-black uppercase tracking-widest rounded bg-[var(--color-accent)] text-[oklch(8.3%_0.006_152)] hover:opacity-90 transition-opacity disabled:opacity-30"
              style={{ fontFamily: "var(--font-display), sans-serif" }}
            >
              Vergleichen
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        {paramA && paramB ? (
          <CompareView steamIdA={paramA} steamIdB={paramB} />
        ) : (
          <p className="text-center text-[var(--color-text-muted)] text-sm py-16">
            Zwei Spieler auswählen und vergleichen.
          </p>
        )}
      </div>
    </>
  );
}

// ── page ──────────────────────────────────────────────────────────────────────

export default function ComparePage() {
  return (
    <>
      <Navbar />
      <main className="flex-1 min-h-screen">
        <Suspense fallback={<div className="max-w-7xl mx-auto px-6 py-16 text-center text-[var(--color-text-muted)] text-sm">Lädt…</div>}>
          <ComparePageInner />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
