import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Impressum – DSG",
};

export default function Impressum() {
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
            Impressum
          </h1>

          <div className="space-y-10 text-[#7A7872] leading-relaxed">
            <section>
              <h2
                className="text-base font-bold uppercase text-[#F0EDE8] tracking-wider mb-3"
                style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
              >
                Angaben gemäß § 5 TMG
              </h2>
              <p>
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
                Haftung für Inhalte
              </h2>
              <div className="space-y-4">
                <p>
                  Als Diensteanbieter sind wir gemäß § 7 Abs.1 TMG für eigene Inhalte auf diesen Seiten nach
                  den allgemeinen Gesetzen verantwortlich. Nach §§ 8 bis 10 TMG sind wir als Diensteanbieter
                  jedoch nicht verpflichtet, übermittelte oder gespeicherte fremde Informationen zu überwachen
                  oder nach Umständen zu forschen, die auf eine rechtswidrige Tätigkeit hinweisen.
                </p>
                <p>
                  Verpflichtungen zur Entfernung oder Sperrung der Nutzung von Informationen nach den
                  allgemeinen Gesetzen bleiben hiervon unberührt. Eine diesbezügliche Haftung ist jedoch erst
                  ab dem Zeitpunkt der Kenntnis einer konkreten Rechtsverletzung möglich. Bei Bekanntwerden
                  von entsprechenden Rechtsverletzungen werden wir diese Inhalte umgehend entfernen.
                </p>
              </div>
            </section>

            <section>
              <h2
                className="text-base font-bold uppercase text-[#F0EDE8] tracking-wider mb-3"
                style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
              >
                Haftung für Links
              </h2>
              <div className="space-y-4">
                <p>
                  Unser Angebot enthält Links zu externen Websites Dritter, auf deren Inhalte wir keinen
                  Einfluss haben. Deshalb können wir für diese fremden Inhalte auch keine Gewähr übernehmen.
                  Für die Inhalte der verlinkten Seiten ist stets der jeweilige Anbieter oder Betreiber der
                  Seiten verantwortlich. Die verlinkten Seiten wurden zum Zeitpunkt der Verlinkung auf
                  mögliche Rechtsverstöße überprüft. Rechtswidrige Inhalte waren zum Zeitpunkt der Verlinkung
                  nicht erkennbar.
                </p>
                <p>
                  Eine permanente inhaltliche Kontrolle der verlinkten Seiten ist jedoch ohne konkrete
                  Anhaltspunkte einer Rechtsverletzung nicht zumutbar. Bei Bekanntwerden von
                  Rechtsverletzungen werden wir derartige Links umgehend entfernen.
                </p>
              </div>
            </section>

            <section>
              <h2
                className="text-base font-bold uppercase text-[#F0EDE8] tracking-wider mb-3"
                style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
              >
                Urheberrecht
              </h2>
              <div className="space-y-4">
                <p>
                  Die durch die Seitenbetreiber erstellten Inhalte und Werke auf diesen Seiten unterliegen
                  dem deutschen Urheberrecht. Die Vervielfältigung, Bearbeitung, Verbreitung und jede Art der
                  Verwertung außerhalb der Grenzen des Urheberrechtes bedürfen der schriftlichen Zustimmung
                  des jeweiligen Autors bzw. Erstellers. Downloads und Kopien dieser Seite sind nur für den
                  privaten, nicht kommerziellen Gebrauch gestattet.
                </p>
                <p>
                  Soweit die Inhalte auf dieser Seite nicht vom Betreiber erstellt wurden, werden die
                  Urheberrechte Dritter beachtet. Insbesondere werden Inhalte Dritter als solche
                  gekennzeichnet. Sollten Sie trotzdem auf eine Urheberrechtsverletzung aufmerksam werden,
                  bitten wir um einen entsprechenden Hinweis. Bei Bekanntwerden von Rechtsverletzungen werden
                  wir derartige Inhalte umgehend entfernen.
                </p>
              </div>
            </section>

            <section>
              <h2
                className="text-base font-bold uppercase text-[#F0EDE8] tracking-wider mb-3"
                style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
              >
                Datenschutz
              </h2>
              <div className="space-y-4">
                <p>
                  Die Nutzung unserer Webseite ist in der Regel ohne Angabe personenbezogener Daten möglich.
                  Soweit auf unseren Seiten personenbezogene Daten (beispielsweise Name, Anschrift oder
                  eMail-Adressen) erhoben werden, erfolgt dies, soweit möglich, stets auf freiwilliger Basis.
                  Diese Daten werden ohne Ihre ausdrückliche Zustimmung nicht an Dritte weitergegeben.
                </p>
                <p>
                  Wir weisen darauf hin, dass die Datenübertragung im Internet (z.B. bei der Kommunikation
                  per E-Mail) Sicherheitslücken aufweisen kann. Ein lückenloser Schutz der Daten vor dem
                  Zugriff durch Dritte ist nicht möglich.
                </p>
                <p>
                  Der Nutzung von im Rahmen der Impressumspflicht veröffentlichten Kontaktdaten durch Dritte
                  zur Übersendung von nicht ausdrücklich angeforderter Werbung und Informationsmaterialien
                  wird hiermit ausdrücklich widersprochen. Die Betreiber der Seiten behalten sich ausdrücklich
                  rechtliche Schritte im Falle der unverlangten Zusendung von Werbeinformationen, etwa durch
                  Spam-Mails, vor.
                </p>
              </div>
            </section>

            <section>
              <h2
                className="text-base font-bold uppercase text-[#F0EDE8] tracking-wider mb-3"
                style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
              >
                Markenzeichen
              </h2>
              <p>
                Die Markenzeichen Squad und Offworld Industries sind nicht im Besitz der Deutschen Squad
                Gemeinschaft und gehören den jeweiligen Rechte-Inhabern. Die Benutzung urheberrechtlich
                geschützten Materials in Relation zu genannten Markenzeichen erfolgt mit Erlaubnis der
                jeweiligen Rechte-Inhaber.
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
