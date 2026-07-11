import Reveal from "./Reveal";

const pillars = [
  {
    title: "Koordiniert",
    description:
      "Festgelegte Rollen, klare Kommandos. DSG-Squads sind keine Pub-Gruppe — jeder Squad Leader weiß, was sein Team tut.",
  },
  {
    title: "Verwurzelt",
    description:
      "Gegründet 2017. Nicht das nächste Discord-Experiment. Eine Gemeinschaft, die Squad überlebt hat.",
  },
  {
    title: "Deutschsprachig",
    description:
      "Kein Sprachgemisch im Funk. Jedes Kommando kommt an — weil es auf Deutsch kommt.",
  },
];

export default function AboutSection() {
  return (
    <section
      id="community"
      className="relative py-16 md:py-36 overflow-hidden"
      style={{
        backgroundImage: "url('/dsg_images/Breach_in.webp')",
        backgroundSize: "cover",
        backgroundPosition: "center top",
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-[oklch(8.3%_0.006_152)]/95 via-[oklch(8.3%_0.006_152)]/70 to-[oklch(8.3%_0.006_152)]/40" />

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        <div className="grid md:grid-cols-2 gap-12 md:gap-24 items-start">

          {/* Left: statement */}
          <div>
            <Reveal variant="fade">
              <h2
                className="font-black uppercase leading-[0.9] text-[oklch(94.4%_0.006_74)] mb-8"
                style={{
                  fontFamily: "var(--font-barlow), 'Arial Narrow', sans-serif",
                  fontWeight: 900,
                  fontSize: "clamp(2.5rem, 5vw, 4.25rem)",
                  textWrap: "balance",
                }}
              >
                Squad spielen
                <br />
                <span className="text-[oklch(82.6%_0.179_82)]">wie es gemeint ist.</span>
              </h2>
            </Reveal>
            <Reveal delay={120}>
              <div className="space-y-4 text-[oklch(60%_0.008_70)] leading-relaxed max-w-sm">
                <p>
                  Seit 2017 bringen wir deutschsprachige Squad-Spieler zusammen. Was als
                  kleine Gruppe begann, ist heute die beste ihrer Art — mit über 125
                  Mitgliedern.
                </p>
                <p>
                  Bei der DSG geht es nicht ums K/D-Ratio. Es geht um Kommunikation,
                  Koordination und das Gefühl, als Einheit zu gewinnen.
                </p>
              </div>
            </Reveal>
          </div>

          {/* Right: pillars */}
          <div>
            {pillars.map((p, i) => (
              <Reveal key={p.title} delay={i * 130} variant="rise">
                <div className="border-b border-[oklch(19.4%_0.006_152)] py-7 first:border-t">
                  <h3
                    className="text-xl font-black uppercase text-[oklch(94.4%_0.006_74)] mb-2 tracking-wide"
                    style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 900 }}
                  >
                    {p.title}
                  </h3>
                  <p className="text-[oklch(52.3%_0.009_67)] text-sm leading-relaxed">
                    {p.description}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}
