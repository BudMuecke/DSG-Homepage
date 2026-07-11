import Image from "next/image";

const DISCORD_INVITE = process.env.NEXT_PUBLIC_DISCORD_INVITE ?? "https://discord.gg/dsg";

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-end overflow-hidden">
      {/* Background image — flipped horizontally */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "url('/dsg_images/umzugNologo-flip.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
          transform: "scaleX(-1)",
        }}
      />
      {/* Layered overlays — leaner than before, let the image breathe */}
      <div className="absolute inset-0 bg-[oklch(8.3%_0.006_152)]/35" />
      <div className="absolute inset-0 bg-gradient-to-t from-[oklch(8.3%_0.006_152)] via-[oklch(8.3%_0.006_152)]/20 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-[oklch(8.3%_0.006_152)]/50 via-transparent to-transparent" />

      {/* Content pinned to bottom */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 pb-20 pt-40">
        <div className="max-w-4xl">

          {/* Founded badge — single, earned, not repeated grammar */}
          <p
            className="text-[oklch(52.3%_0.009_67)] text-xs uppercase tracking-[0.35em] mb-6 font-semibold"
            style={{ fontFamily: "var(--font-barlow), sans-serif" }}
          >
            Seit 2017
          </p>

          {/* Logo mark */}
          <div className="mb-5">
            <Image
              src="/images/logo.svg"
              alt="DSG Logo"
              width={80}
              height={56}
              className="h-16 w-auto"
              style={{ width: "auto" }}
            />
          </div>

          {/* Main headline — Apple-scale: massive, condensed, authoritative */}
          <h1
            className="font-black uppercase leading-[0.92] tracking-[-0.01em] text-[oklch(94.4%_0.006_74)] mb-6"
            style={{
              fontFamily: "var(--font-barlow), 'Arial Narrow', sans-serif",
              fontWeight: 900,
              fontSize: "clamp(3rem, 8.5vw, 6rem)",
              textWrap: "balance",
            }}
          >
            Deutsche Squad
            <br />
            Gemeinschaft
          </h1>

          {/* Divider */}
          <div className="w-12 h-px bg-[oklch(82.6%_0.179_82)] mb-6" />

          {/* Tagline */}
          <p
            className="text-[oklch(72%_0.006_74)] text-lg md:text-xl leading-relaxed mb-10 max-w-lg"
            style={{ fontFamily: "var(--font-body), system-ui, sans-serif" }}
          >
            Taktisches Teamplay, geordnete Strukturen — Squad gespielt so wie
            es gedacht ist. Deutschlands beste Squad Community.
          </p>

          {/* CTAs */}
          <div className="flex flex-wrap gap-4">
            <a
              href={DISCORD_INVITE}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2.5 rounded-xl bg-[oklch(82.6%_0.179_82)] text-[oklch(8.3%_0.006_152)] px-8 py-3.5 text-sm font-black uppercase tracking-widest hover:bg-[oklch(72.1%_0.161_82)] transition-colors duration-200"
              style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 900 }}
            >
              <DiscordIcon />
              Discord beitreten
            </a>

            <a
              href="#server"
              className="inline-flex items-center gap-2.5 rounded-xl border border-[oklch(94.4%_0.006_74)]/20 text-[oklch(94.4%_0.006_74)]/80 px-8 py-3.5 text-sm font-bold uppercase tracking-widest hover:border-[oklch(94.4%_0.006_74)]/50 hover:text-[oklch(94.4%_0.006_74)] transition-colors duration-200"
              style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
            >
              Server Status
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M2 6h8M6 2l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          </div>
        </div>
      </div>

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 opacity-40">
        <div className="w-px h-8 bg-[oklch(94.4%_0.006_74)] animate-pulse" />
        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" aria-hidden="true">
          <path d="M1 1l4 4 4-4" stroke="oklch(94.4% 0.006 74)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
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
