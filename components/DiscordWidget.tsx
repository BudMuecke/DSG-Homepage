const DISCORD_INVITE = process.env.NEXT_PUBLIC_DISCORD_INVITE ?? "https://discord.gg/dsg";
const DISCORD_GUILD_ID = process.env.NEXT_PUBLIC_DISCORD_GUILD_ID ?? "";

export default function DiscordWidget() {
  return (
    <section className="py-20 bg-[#0F1110] border-y border-[#2A2D2B]">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Left: CTA copy */}
          <div>
            <p
              className="text-[#FFC40B] text-xs font-bold uppercase tracking-[0.25em] mb-3"
              style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
            >
              Community
            </p>
            <h2
              className="text-4xl md:text-5xl font-black uppercase text-[#F0EDE8] leading-tight mb-4"
              style={{ fontFamily: "var(--font-barlow), 'Arial Narrow', sans-serif", fontWeight: 900 }}
            >
              Werde Teil <br />
              <span className="text-[#FFC40B]">der DSG</span>
            </h2>
            <p className="text-[#7A7872] leading-relaxed mb-8 max-w-md">
              Finde dein Squad, nimm an Events teil und erlebe taktisches Teamplay
              mit der größten deutschsprachigen Squad-Community.
            </p>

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
          </div>

          {/* Right: Discord widget iframe */}
          <div className="border border-[#2A2D2B] overflow-hidden">
            {DISCORD_GUILD_ID ? (
              <iframe
                src={`https://discord.com/widget?id=${DISCORD_GUILD_ID}&theme=dark`}
                width="100%"
                height="350"
                sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"
                title="DSG Discord Widget"
                className="block"
              />
            ) : (
              <div className="h-[350px] bg-[#1A1C1B] flex flex-col items-center justify-center gap-3">
                <DiscordIcon size={32} className="text-[#7A7872]" />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function DiscordIcon({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={Math.round(size * 0.78)} viewBox="0 0 18 14" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M15.247 1.23A14.773 14.773 0 0011.52.04a.055.055 0 00-.059.028c-.16.286-.339.66-.463.953a13.631 13.631 0 00-4.09 0 9.716 9.716 0 00-.47-.953A.057.057 0 006.38.04 14.734 14.734 0 002.651 1.23a.052.052 0 00-.024.02C.384 4.573-.23 7.831.072 11.048a.061.061 0 00.023.042 14.842 14.842 0 004.47 2.261.058.058 0 00.062-.02c.344-.47.651-.966.913-1.485a.057.057 0 00-.031-.079 9.773 9.773 0 01-1.396-.666.057.057 0 01-.006-.095c.094-.07.188-.143.278-.217a.055.055 0 01.057-.008c2.929 1.337 6.101 1.337 8.995 0a.055.055 0 01.058.007c.09.074.184.148.279.218a.057.057 0 01-.005.095c-.446.261-.91.482-1.397.665a.057.057 0 00-.03.08c.268.518.575 1.013.913 1.484a.057.057 0 00.062.021 14.803 14.803 0 004.477-2.261.058.058 0 00.023-.041c.375-3.88-.628-7.247-2.657-10.138a.046.046 0 00-.022-.02zM6.003 9.07c-.882 0-1.608-.81-1.608-1.804 0-.994.712-1.804 1.608-1.804.903 0 1.622.817 1.608 1.804 0 .994-.712 1.804-1.608 1.804zm5.946 0c-.882 0-1.608-.81-1.608-1.804 0-.994.712-1.804 1.608-1.804.903 0 1.622.817 1.608 1.804 0 .994-.705 1.804-1.608 1.804z" />
    </svg>
  );
}
