import Image from "next/image";
import type { Clan } from "@/lib/types";

const clans: Clan[] = [
  {
    name: "Bomb Squad",
    logoSrc: "/images/bs.webp",
    url: "https://discord.gg/8YvE6WArzv",
    urlLabel: "Discord",
  },
  {
    name: "Infanterie Regiment 58",
    logoSrc: "/images/Wappen_IR58.webp",
    url: "https://ir58.de/",
    urlLabel: "Website",
  },
  {
    name: "1. Jäger-Kompanie",
    logoSrc: "/images/1jgkp.webp",
    url: "https://discord.gg/1jgkp",
    urlLabel: "Discord",
  },
];

export default function ClanShowcase() {
  return (
    <section
      id="clans"
      className="relative py-20 overflow-hidden"
      style={{
        backgroundImage: "url('/dsg_images/USinMutaha.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-[#0D0F0E]/65 to-[#0D0F0E]/85" />

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        <SectionHeader eyebrow="Verbündete" title="Partnerclans" />

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {clans.map((clan) => (
            <ClanCard key={clan.name} clan={clan} />
          ))}
        </div>
      </div>
    </section>
  );
}

function ClanCard({ clan }: { clan: Clan }) {
  return (
    <a
      href={clan.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group relative flex flex-col items-center border border-[#2A2D2B] bg-[#1A1C1B]/80 backdrop-blur-sm p-10 hover:border-[#FFC40B]/50 hover:bg-[#222523]/90 transition-all duration-200"
    >
      <div className="absolute left-0 top-6 bottom-6 w-0.5 bg-[#FFC40B] opacity-0 group-hover:opacity-100 transition-opacity" />

      <div className="relative h-24 w-24 mb-6">
        <Image
          src={clan.logoSrc}
          alt={`${clan.name} Logo`}
          fill
          className="object-contain"
          sizes="96px"
        />
      </div>

      <h3
        className="text-lg font-bold uppercase text-[#F0EDE8] mb-4 group-hover:text-[#FFC40B] transition-colors text-center"
        style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
      >
        {clan.name}
      </h3>

      <span
        className="text-[#FFC40B] text-xs font-bold uppercase tracking-wider group-hover:translate-x-0.5 transition-transform inline-block"
        style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
      >
        {clan.urlLabel} →
      </span>
    </a>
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
