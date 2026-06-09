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
      className="relative py-20 overflow-hidden"
      style={{
        backgroundImage: "url('/dsg_images/HighresScreenshot00001.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-[#0D0F0E]/87" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0D0F0E] via-[#0D0F0E]/60 to-[#0D0F0E]/80" />
      <div className="relative z-10 max-w-7xl mx-auto px-6">
        <SectionHeader eyebrow="Community" title="Anstehende Events" />

        <div className="mt-10">
          {events.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function EventCard({ event }: { event: DiscordEvent }) {
  const date = new Date(event.scheduledStartTime);
  const day = date.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
  const time = date.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
  const weekday = date.toLocaleDateString("de-DE", { weekday: "long" });

  return (
    <a
      href={event.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col border border-[#2A2D2B] bg-[#1A1C1B] p-5 hover:border-[#FFC40B]/50 hover:bg-[#222523] transition-all duration-200"
    >
      {/* Date badge */}
      <div className="flex items-center gap-2 mb-4">
        <div className="bg-[#FFC40B] text-[#0D0F0E] px-2.5 py-1 leading-none">
          <span
            className="text-sm font-black uppercase"
            style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 900 }}
          >
            {day}
          </span>
        </div>
        <div className="text-[#7A7872] text-xs uppercase tracking-wider"
          style={{ fontFamily: "var(--font-barlow), sans-serif" }}>
          {weekday} · {time} Uhr
        </div>
      </div>

      <h3
        className="text-lg font-bold uppercase text-[#F0EDE8] group-hover:text-[#FFC40B] transition-colors leading-tight mb-2"
        style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
      >
        {event.name}
      </h3>

      {event.description && (
        <p className="text-[#7A7872] text-sm leading-relaxed line-clamp-2 flex-1">
          {event.description}
        </p>
      )}

      <div className="flex items-center justify-between mt-4 pt-4 border-t border-[#2A2D2B]">
        {event.userCount != null && (
          <span className="text-[#7A7872] text-xs"
            style={{ fontFamily: "var(--font-barlow), sans-serif" }}>
            {event.userCount} Interessiert
          </span>
        )}
        <span
          className="text-[#FFC40B] text-xs font-bold uppercase tracking-wider ml-auto group-hover:translate-x-0.5 transition-transform"
          style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
        >
          Teilnehmen →
        </span>
      </div>
    </a>
  );
}

function EmptyState() {
  return (
    <div className="border border-[#2A2D2B] bg-[#1A1C1B] p-8 text-center">
      <p className="text-[#7A7872] text-sm">Keine bevorstehenden Events.</p>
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
