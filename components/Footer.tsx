import Image from "next/image";

const DISCORD_INVITE = process.env.NEXT_PUBLIC_DISCORD_INVITE ?? "https://discord.gg/dsg";
const SQUADMS_URL = "https://dsg-gaming.de";

export default function Footer() {
  return (
    <footer className="border-t border-[#2A2D2B] bg-[#0D0F0E] mt-auto">
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid md:grid-cols-3 gap-10">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3 mb-4">
              <Image
                src="/images/logo.svg"
                alt="DSG Logo"
                width={36}
                height={25}
                className="h-6 w-auto"
                style={{ width: "auto" }}
              />
            </div>
            <p className="text-[#7A7872] text-sm leading-relaxed max-w-xs">
              Deutsche Squad Gemeinschaft — seit 2017.
            </p>
          </div>

          {/* Links */}
          <div>
            <h4
              className="text-[#F0EDE8] text-xs font-bold uppercase tracking-widest mb-4"
              style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
            >
              Community
            </h4>
            <ul className="space-y-2">
              {[
                { label: "Discord beitreten", href: DISCORD_INVITE, external: true },
                { label: "SquadMS (Mitgliederbereich)", href: SQUADMS_URL, external: true },
                { label: "Steam Community", href: "https://steamcommunity.com/groups/dsg-gaming", external: true },
              ].map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target={link.external ? "_blank" : undefined}
                    rel={link.external ? "noopener noreferrer" : undefined}
                    className="text-[#7A7872] hover:text-[#FFC40B] text-sm transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4
              className="text-[#F0EDE8] text-xs font-bold uppercase tracking-widest mb-4"
              style={{ fontFamily: "var(--font-barlow), sans-serif", fontWeight: 700 }}
            >
              Rechtliches
            </h4>
            <ul className="space-y-2">
              {[
                { label: "Impressum", href: "/impressum" },
                { label: "Datenschutz", href: "/datenschutz" },
              ].map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-[#7A7872] hover:text-[#FFC40B] text-sm transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-10 pt-6 border-t border-[#2A2D2B] flex flex-col md:flex-row items-center justify-between gap-3">
          <p className="text-[#7A7872] text-xs">
            © {new Date().getFullYear()} Deutsche Squad Gemeinschaft. Alle Rechte vorbehalten.
          </p>
          <p className="text-[#7A7872] text-xs">
            Squad ist ein Produkt von{" "}
            <a
              href="https://joinsquad.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#FFC40B] transition-colors"
            >
              Offworld Industries
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
