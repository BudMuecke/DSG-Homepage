const pillars = [
  {
    icon: "◈",
    title: "Kommunikation",
    description:
      "Klare Ansagen, koordinierte Squads. Bei der DSG kommt kein Infanterist allein durch.",
  },
  {
    icon: "◉",
    title: "Teamplay",
    description:
      "Von Squad Leader bis Rifleman — jeder kennt seine Rolle. Gemeinsam gewinnen wir.",
  },
  {
    icon: "◎",
    title: "Struktur",
    description:
      "Koordinierte Angriffe, geordnete Verteidigung. Squad wie es sein soll.",
  },
];

export default function AboutSection() {
  return (
    <section
      id="community"
      className="relative py-24 overflow-hidden"
      style={{
        backgroundImage: "url('/dsg_images/Breach_in.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center top",
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-[#0D0F0E]/90 via-[#0D0F0E]/60 to-[#0D0F0E]/30" />

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        <div className="grid md:grid-cols-2 gap-16 items-start">
          {/* Left */}
          <div>
            <p
              className="text-[#FFC40B] text-xs font-bold uppercase tracking-[0.25em] mb-3"
              style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
            >
              Über uns
            </p>
            <h2
              className="text-4xl md:text-5xl font-black uppercase text-[#F0EDE8] leading-tight mb-6"
              style={{ fontFamily: "var(--font-barlow), 'Arial Narrow', sans-serif", fontWeight: 900 }}
            >
              Squad spielen <br />
              <span className="text-[#FFC40B]">wie es gemeint ist.</span>
            </h2>
            <div className="space-y-4 text-[#7A7872] leading-relaxed">
              <p>
                Seit 2017 bringen wir deutschsprachige Squad-Spieler zusammen. Was als
                kleine Gruppe begann, ist heute die größte ihrer Art — über 125+
                Mitglieder stark.
              </p>
              <p>
                Bei der DSG geht es nicht ums K/D-Ratio. Es geht um Kommunikation,
                Koordination und das Gefühl, als Einheit zu gewinnen.
              </p>
            </div>
          </div>

          {/* Right: pillars */}
          <div className="space-y-4">
            {pillars.map((p) => (
              <div
                key={p.title}
                className="flex items-start gap-4 border border-[#2A2D2B] bg-[#1A1C1B]/80 backdrop-blur-sm p-5 hover:border-[#FFC40B]/30 transition-colors group"
              >
                <span className="text-[#FFC40B] text-xl mt-0.5 shrink-0">{p.icon}</span>
                <div>
                  <h3
                    className="text-base font-bold uppercase text-[#F0EDE8] mb-1"
                    style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
                  >
                    {p.title}
                  </h3>
                  <p className="text-[#7A7872] text-sm leading-relaxed">{p.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
