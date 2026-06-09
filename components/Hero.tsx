import Image from "next/image";

const DISCORD_INVITE = process.env.NEXT_PUBLIC_DISCORD_INVITE ?? "https://discord.gg/dsg";

export default function Hero() {
  return (
    <section
      className="relative min-h-screen flex items-center justify-center overflow-hidden"
      style={{ backgroundImage: "url('/dsg_images/umzugNologo.webp')", backgroundSize: "cover", backgroundPosition: "center" }}
    >
      {/* Dark overlays */}
      <div className="absolute inset-0 bg-[#0D0F0E]/50" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#0D0F0E] via-[#0D0F0E]/30 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#0D0F0E]/60 via-[#0D0F0E]/20 to-transparent" />

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 pt-24 pb-32">
        <div className="max-w-3xl">
          {/* Eyebrow */}
          <div className="flex items-center gap-3 mb-6">
            <div className="h-px w-8 bg-[#FFC40B]" />
            <span
              className="text-[#FFC40B] text-xs font-bold uppercase tracking-[0.25em]"
              style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
            >
              Seit 2017
            </span>
          </div>

          {/* Logo + Headline */}
          <div className="flex items-center gap-5 mb-4">
            <Image
              src="/images/logo.svg"
              alt="DSG Logo"
              width={64}
              height={44}
              className="h-14 w-auto"
              style={{ width: "auto" }}
            />
          </div>

          <p
            className="text-3xl md:text-4xl font-bold uppercase leading-tight text-[#F0EDE8] mb-3"
            style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
          >
            Deutsche Squad Gemeinschaft
          </p>

          <p className="text-[#C8C4BE] text-lg md:text-xl leading-relaxed mb-10 max-w-xl">
            Deutschlands größte deutschsprachige Squad-Community. Taktisches
            Teamplay, geordnete Strukturen — wir spielen Squad so wie es gedacht ist.
          </p>

          {/* CTAs */}
          <div className="flex flex-wrap gap-4">
            <a
              href={DISCORD_INVITE}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 bg-[#FFC40B] text-[#0D0F0E] px-8 py-3.5 text-sm font-black uppercase tracking-widest hover:bg-[#CC9D09] transition-colors"
              style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 900 }}
            >
              <DiscordIcon />
              Discord beitreten
            </a>

            <a
              href="#server"
              className="inline-flex items-center gap-2 border border-[#F0EDE8]/30 text-[#F0EDE8] px-8 py-3.5 text-sm font-bold uppercase tracking-widest hover:border-[#FFC40B] hover:text-[#FFC40B] transition-colors"
              style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
            >
              Server Status
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2 6h8M6 2l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      {/* Bottom scroll hint */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-40">
        <div className="w-px h-8 bg-[#F0EDE8] animate-pulse" />
        <span className="text-[10px] uppercase tracking-widest text-[#F0EDE8]"
          style={{ fontFamily: "var(--font-barlow), sans-serif" }}>
          Scroll
        </span>
      </div>
    </section>
  );
}

function DiscordIcon() {
  return (
    <svg width="18" height="14" viewBox="0 0 18 14" fill="currentColor" aria-hidden="true">
      <path d="M15.247 1.23A14.773 14.773 0 0011.52.04a.055.055 0 00-.059.028c-.16.286-.339.66-.463.953a13.631 13.631 0 00-4.09 0 9.716 9.716 0 00-.47-.953A.057.057 0 006.38.04 14.734 14.734 0 002.651 1.23a.052.052 0 00-.024.02C.384 4.573-.23 7.831.072 11.048a.061.061 0 00.023.042 14.842 14.842 0 004.47 2.261.058.058 0 00.062-.02c.344-.47.651-.966.913-1.485a.057.057 0 00-.031-.079 9.773 9.773 0 01-1.396-.666.057.057 0 01-.006-.095c.094-.07.188-.143.278-.217a.055.055 0 01.057-.008c2.929 1.337 6.101 1.337 8.995 0a.055.055 0 01.058.007c.09.074.184.148.279.218a.057.057 0 01-.005.095c-.446.261-.91.482-1.397.665a.057.057 0 00-.03.08c.268.518.575 1.013.913 1.484a.057.057 0 00.062.021 14.803 14.803 0 004.477-2.261.058.058 0 00.023-.041c.375-3.88-.628-7.247-2.657-10.138a.046.046 0 00-.022-.02zM6.003 9.07c-.882 0-1.608-.81-1.608-1.804 0-.994.712-1.804 1.608-1.804.903 0 1.622.817 1.608 1.804 0 .994-.712 1.804-1.608 1.804zm5.946 0c-.882 0-1.608-.81-1.608-1.804 0-.994.712-1.804 1.608-1.804.903 0 1.622.817 1.608 1.804 0 .994-.705 1.804-1.608 1.804z" />
    </svg>
  );
}
