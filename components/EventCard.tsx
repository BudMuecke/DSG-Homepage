"use client";

import { useState } from "react";
import type { DiscordEvent } from "@/lib/types";

const ease = "cubic-bezier(0.16, 1, 0.3, 1)";

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      style={{
        transition: `transform 0.4s ${ease}`,
        transform: open ? "rotate(180deg)" : "rotate(0deg)",
        flexShrink: 0,
      }}
    >
      <path
        d="M2.5 5L7 9.5L11.5 5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ExternalArrow() {
  return (
    <svg
      width="9"
      height="9"
      viewBox="0 0 9 9"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <path
        d="M1.5 7.5L7.5 1.5M7.5 1.5H3.5M7.5 1.5V5.5"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EventCard({ event }: { event: DiscordEvent }) {
  const [open, setOpen] = useState(false);

  const date = new Date(event.scheduledStartTime);
  const dayNum = date.toLocaleDateString("de-DE", { day: "2-digit" });
  const monthShort = date.toLocaleDateString("de-DE", { month: "short" });
  const dayMonth = date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
  const time = date.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const weekday = date.toLocaleDateString("de-DE", { weekday: "long" });
  const weekdayShort = date.toLocaleDateString("de-DE", { weekday: "short" });

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => setOpen((v) => !v)}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setOpen((v) => !v)}
      className="group cursor-pointer select-none"
      style={{
        border: `1px solid ${open ? "oklch(82.6% 0.179 82 / 0.22)" : "oklch(94.4% 0.006 74 / 0.08)"}`,
        backgroundColor: open ? "oklch(13.8% 0.007 152)" : "oklch(11.2% 0.005 152)",
        borderRadius: "12px",
        transition: `background-color 0.3s ${ease}, border-color 0.3s ${ease}`,
      }}
    >
      {/* ── Mobile ── */}
      <div className="flex items-start gap-4 p-5 md:hidden">
        {/* Date badge */}
        <div
          className="shrink-0 w-11 flex flex-col items-center justify-center py-1.5"
          style={{ backgroundColor: "oklch(82.6% 0.179 82)", color: "oklch(8.3% 0.006 152)", borderRadius: "6px" }}
        >
          <span
            className="font-black leading-none text-lg"
            style={{ fontFamily: "var(--font-barlow)", fontWeight: 900 }}
          >
            {dayNum}
          </span>
          <span
            className="font-bold text-[8px] uppercase tracking-widest leading-none mt-0.5"
            style={{ fontFamily: "var(--font-barlow)", fontWeight: 700 }}
          >
            {monthShort}
          </span>
        </div>

        <div className="flex-1 min-w-0 py-0.5">
          {/* Time + chevron */}
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <p
              className="text-[10px] uppercase tracking-[0.1em] font-semibold"
              style={{ fontFamily: "var(--font-barlow)", color: "oklch(50% 0.009 67)" }}
            >
              {weekdayShort} · {time} Uhr
            </p>
            <span
              style={{
                color: open ? "oklch(82.6% 0.179 82)" : "oklch(46% 0.007 67)",
                transition: `color 0.3s ${ease}`,
              }}
            >
              <Chevron open={open} />
            </span>
          </div>

          {/* Title */}
          <h3
            className="font-black uppercase leading-tight"
            style={{
              fontFamily: "var(--font-barlow)",
              fontWeight: 900,
              fontSize: "15px",
              color: open ? "oklch(82.6% 0.179 82)" : "oklch(94.4% 0.006 74)",
              transition: `color 0.3s ${ease}`,
            }}
          >
            {event.name}
          </h3>

          {/* Accordion body */}
          <div
            style={{
              display: "grid",
              gridTemplateRows: open ? "1fr" : "0fr",
              transition: `grid-template-rows 0.45s ${ease}`,
            }}
          >
            <div style={{ overflow: "hidden" }}>
              <div className="pt-3">
                {event.description && (
                  <p
                    className="text-[13px] leading-relaxed"
                    style={{ color: "oklch(58% 0.008 67)" }}
                  >
                    {event.description}
                  </p>
                )}
                {event.userCount != null && (
                  <p
                    className="text-[10px] uppercase tracking-[0.1em] mt-3 font-semibold"
                    style={{ fontFamily: "var(--font-barlow)", color: "oklch(43% 0.007 67)" }}
                  >
                    {event.userCount} Interessiert
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Always-visible link */}
          <a
            href={event.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 mt-3 text-[10px] font-black uppercase tracking-[0.1em] hover:underline underline-offset-2"
            style={{ fontFamily: "var(--font-barlow)", color: "oklch(82.6% 0.179 82)", fontWeight: 900 }}
          >
            Teilnehmen
            <ExternalArrow />
          </a>
        </div>
      </div>

      {/* ── Desktop ── */}
      <div className="hidden md:flex flex-col p-7">
        {/* Date + time + chevron */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div
              className="px-2 py-0.5"
              style={{ backgroundColor: "oklch(82.6% 0.179 82)", color: "oklch(8.3% 0.006 152)", borderRadius: "4px" }}
            >
              <span
                className="text-[11px] font-black uppercase"
                style={{ fontFamily: "var(--font-barlow)", fontWeight: 900 }}
              >
                {dayMonth}
              </span>
            </div>
            <span
              className="text-[11px] uppercase tracking-[0.08em] font-semibold"
              style={{ fontFamily: "var(--font-barlow)", color: "oklch(50% 0.009 67)" }}
            >
              {weekday} · {time} Uhr
            </span>
          </div>
          <span
            style={{
              color: open ? "oklch(82.6% 0.179 82)" : "oklch(46% 0.007 67)",
              transition: `color 0.3s ${ease}`,
            }}
          >
            <Chevron open={open} />
          </span>
        </div>

        {/* Title */}
        <h3
          className="font-black uppercase leading-tight mb-5"
          style={{
            fontFamily: "var(--font-barlow)",
            fontWeight: 900,
            fontSize: "16px",
            color: open ? "oklch(82.6% 0.179 82)" : "oklch(94.4% 0.006 74)",
            transition: `color 0.3s ${ease}`,
          }}
        >
          {event.name}
        </h3>

        {/* Accordion body */}
        <div
          style={{
            display: "grid",
            gridTemplateRows: open ? "1fr" : "0fr",
            transition: `grid-template-rows 0.45s ${ease}`,
          }}
        >
          <div style={{ overflow: "hidden" }}>
            <div className="pb-5">
              {event.description && (
                <p
                  className="text-[13px] leading-relaxed"
                  style={{ color: "oklch(58% 0.008 67)" }}
                >
                  {event.description}
                </p>
              )}
              {event.userCount != null && (
                <p
                  className="text-[10px] uppercase tracking-[0.1em] mt-3 font-semibold"
                  style={{ fontFamily: "var(--font-barlow)", color: "oklch(43% 0.007 67)" }}
                >
                  {event.userCount} Interessiert
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Separator + link */}
        <div
          className="mt-auto"
          style={{ borderTop: "1px solid oklch(94.4% 0.006 74 / 0.07)", paddingTop: "16px" }}
        >
          <a
            href={event.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.1em] hover:underline underline-offset-2"
            style={{ fontFamily: "var(--font-barlow)", color: "oklch(82.6% 0.179 82)", fontWeight: 900 }}
          >
            Teilnehmen
            <ExternalArrow />
          </a>
        </div>
      </div>
    </div>
  );
}
