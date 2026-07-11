import Reveal from "./Reveal";
import { EventCard } from "./EventCard";
import type { DiscordEvent } from "@/lib/types";

async function getEvents(): Promise<DiscordEvent[]> {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";
    const res = await fetch(`${baseUrl}/api/discord-events`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return data;
  } catch {
    return [];
  }
}

export default async function DiscordEvents() {
  const events = await getEvents();

  return (
    <section
      id="events"
      className="relative py-16 md:py-32 overflow-hidden"
      style={{
        backgroundImage: "url('/dsg_images/HighresScreenshot00001.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-[oklch(8.3%_0.006_152)]/55" />
      <div className="absolute inset-0 bg-gradient-to-t from-[oklch(8.3%_0.006_152)]/90 via-[oklch(8.3%_0.006_152)]/40 to-[oklch(8.3%_0.006_152)]/30" />

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        <Reveal variant="fade">
          <div className="mb-10 md:mb-14">
            <h2
              className="font-black uppercase leading-none text-[oklch(94.4%_0.006_74)]"
              style={{
                fontFamily: "var(--font-barlow), 'Arial Narrow', sans-serif",
                fontWeight: 900,
                fontSize: "clamp(2rem, 4vw, 3.25rem)",
              }}
            >
              Anstehende Events
            </h2>
          </div>
        </Reveal>

        {events.length === 0 ? (
          <Reveal delay={80} variant="fade">
            <EmptyState />
          </Reveal>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:gap-4 md:grid-cols-2 lg:grid-cols-3">
            {events.map((event, i) => (
              <Reveal key={event.id} delay={i * 60} variant="rise" className="min-w-0">
                <EventCard event={event} />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function EmptyState() {
  return (
    <div
      className="p-10 text-center"
      style={{ border: "1px solid oklch(94.4% 0.006 74 / 0.08)", borderRadius: "12px" }}
    >
      <p
        className="text-sm"
        style={{ color: "oklch(50% 0.009 67)" }}
      >
        Keine bevorstehenden Events.
      </p>
    </div>
  );
}
