import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Datenschutz – DSG",
};

export default function Datenschutz() {
  return (
    <>
      <Navbar />
      <main className="flex-1 pt-32 pb-24">
        <div className="max-w-3xl mx-auto px-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="h-px w-8 bg-[#FFC40B]" />
            <span
              className="text-[#FFC40B] text-xs font-bold uppercase tracking-[0.25em]"
              style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
            >
              Rechtliches
            </span>
          </div>

          <h1
            className="text-5xl font-black uppercase text-[#F0EDE8] leading-none mb-12"
            style={{ fontFamily: "var(--font-barlow), 'Arial Narrow', sans-serif", fontWeight: 900 }}
          >
            Datenschutz&shy;erklärung
          </h1>

          <div className="space-y-10 text-[#7A7872] leading-relaxed">
            <section>
              <h2
                className="text-base font-bold uppercase text-[#F0EDE8] tracking-wider mb-3"
                style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
              >
                1. Verantwortlicher
              </h2>
              <p>
                Verantwortlicher im Sinne der Datenschutz-Grundverordnung (DSGVO) ist:
              </p>
              <p className="mt-3">
                Lukas Schröder<br />
                Berliner Str. 42<br />
                53332 Bornheim
              </p>
            </section>

            <section>
              <h2
                className="text-base font-bold uppercase text-[#F0EDE8] tracking-wider mb-3"
                style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
              >
                2. Erhebung und Speicherung personenbezogener Daten
              </h2>
              <div className="space-y-4">
                <p>
                  Diese Website erhebt und speichert keine personenbezogenen Daten über Besucher. Es werden
                  keine Cookies gesetzt, kein Tracking durchgeführt und keine Analyse-Tools eingesetzt.
                </p>
                <p>
                  Beim Aufruf dieser Website werden durch den Hosting-Anbieter technisch notwendige
                  Server-Logdaten erfasst. Dazu gehören IP-Adresse, Zeitpunkt des Zugriffs, aufgerufene
                  URL sowie verwendeter Browser. Diese Daten werden ausschließlich zur Sicherstellung des
                  Betriebs und zur Abwehr von Angriffen verarbeitet (Rechtsgrundlage: Art. 6 Abs. 1 lit. f
                  DSGVO) und nach spätestens 7 Tagen gelöscht.
                </p>
              </div>
            </section>

            <section>
              <h2
                className="text-base font-bold uppercase text-[#F0EDE8] tracking-wider mb-3"
                style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
              >
                3. Drittanbieter-Dienste
              </h2>
              <div className="space-y-6">
                <div>
                  <h3
                    className="text-sm font-bold uppercase text-[#F0EDE8] tracking-wider mb-2"
                    style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
                  >
                    Discord Widget
                  </h3>
                  <p>
                    Diese Seite bindet ein Widget von Discord (Discord Inc., 444 De Haro Street, Suite 200,
                    San Francisco, CA 94107, USA) als eingebetteten iFrame ein. Beim Laden des Widgets stellt
                    Ihr Browser eine direkte Verbindung zu Servern von Discord her. Discord kann dabei Ihre
                    IP-Adresse sowie weitere technische Daten erfassen. Rechtsgrundlage ist Art. 6 Abs. 1
                    lit. f DSGVO (berechtigtes Interesse an der Darstellung von Community-Inhalten).
                    Informationen zum Datenschutz bei Discord finden Sie unter{" "}
                    <a
                      href="https://discord.com/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#FFC40B] hover:underline"
                    >
                      discord.com/privacy
                    </a>
                    .
                  </p>
                </div>

                <div>
                  <h3
                    className="text-sm font-bold uppercase text-[#F0EDE8] tracking-wider mb-2"
                    style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
                  >
                    BattleMetrics (Server-Status)
                  </h3>
                  <p>
                    Zur Anzeige des aktuellen Server-Status wird die öffentliche API von BattleMetrics
                    (BattleMetrics LLC, USA) serverseitig abgefragt. Dabei werden keine personenbezogenen
                    Daten der Seitenbesucher an BattleMetrics übermittelt. Es werden ausschließlich
                    öffentlich zugängliche Serverdaten abgerufen.
                  </p>
                </div>

                <div>
                  <h3
                    className="text-sm font-bold uppercase text-[#F0EDE8] tracking-wider mb-2"
                    style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
                  >
                    Externe Links
                  </h3>
                  <p>
                    Diese Website enthält Links zu externen Diensten wie Discord, Steam und anderen
                    Drittanbieter-Plattformen. Beim Aufruf dieser Links gelten ausschließlich die
                    Datenschutzbestimmungen des jeweiligen Anbieters. Wir haben keinen Einfluss auf deren
                    Datenverarbeitung.
                  </p>
                </div>
              </div>
            </section>

            <section>
              <h2
                className="text-base font-bold uppercase text-[#F0EDE8] tracking-wider mb-3"
                style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
              >
                4. Ihre Rechte
              </h2>
              <p className="mb-4">
                Ihnen stehen gegenüber dem Verantwortlichen folgende Rechte zu:
              </p>
              <ul className="space-y-2 list-none">
                {[
                  "Recht auf Auskunft (Art. 15 DSGVO)",
                  "Recht auf Berichtigung (Art. 16 DSGVO)",
                  "Recht auf Löschung (Art. 17 DSGVO)",
                  "Recht auf Einschränkung der Verarbeitung (Art. 18 DSGVO)",
                  "Recht auf Datenübertragbarkeit (Art. 20 DSGVO)",
                  "Recht auf Widerspruch gegen die Verarbeitung (Art. 21 DSGVO)",
                ].map((right) => (
                  <li key={right} className="flex items-start gap-2">
                    <span className="text-[#FFC40B] mt-0.5 shrink-0">—</span>
                    <span>{right}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4">
                Darüber hinaus besteht ein Beschwerderecht bei der zuständigen Datenschutz-Aufsichtsbehörde.
                Für Nordrhein-Westfalen ist dies der Landesbeauftragte für Datenschutz und
                Informationsfreiheit (LDI NRW),{" "}
                <a
                  href="https://www.ldi.nrw.de"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#FFC40B] hover:underline"
                >
                  www.ldi.nrw.de
                </a>
                .
              </p>
            </section>

            <section>
              <h2
                className="text-base font-bold uppercase text-[#F0EDE8] tracking-wider mb-3"
                style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
              >
                5. Aktualität
              </h2>
              <p>
                Diese Datenschutzerklärung ist aktuell gültig. Durch die Weiterentwicklung der Website oder
                gesetzliche Änderungen kann eine Anpassung erforderlich werden.
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
