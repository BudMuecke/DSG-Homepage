import Image from "next/image";

const DISCORD_INVITE = process.env.NEXT_PUBLIC_DISCORD_INVITE ?? "https://discord.gg/dsg";

export default function Footer() {
  return (
    <footer
      className="border-t border-[oklch(19.4%_0.006_152)] bg-[oklch(8.3%_0.006_152)]"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="max-w-7xl mx-auto px-6 py-10 md:py-16">
        <div className="grid md:grid-cols-3 gap-8 md:gap-12">

          {/* Brand */}
          <div>
            <Image
              src="/images/logo.svg"
              alt="DSG Logo"
              width={36}
              height={25}
              className="h-6 w-auto mb-4"
              style={{ width: "auto" }}
            />
            <p className="text-[oklch(52.3%_0.009_67)] text-sm leading-relaxed max-w-xs">
              Deutsche Squad Gemeinschaft — seit 2017.
            </p>
          </div>

          {/* Community links */}
          <div>
            <h4
              className="text-[oklch(94.4%_0.006_74)] text-[10px] font-black uppercase tracking-[0.25em] mb-5"
              style={{ fontFamily: "var(--font-barlow), sans-serif" }}
            >
              Community
            </h4>
            <ul className="space-y-2.5">
              {[
                { label: "Discord beitreten", href: DISCORD_INVITE, external: true },
                { label: "Steam Community", href: "https://steamcommunity.com/groups/deutsche-squad-gemeinschaft", external: true },
              ].map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    target={link.external ? "_blank" : undefined}
                    rel={link.external ? "noopener noreferrer" : undefined}
                    className="text-[oklch(52.3%_0.009_67)] hover:text-[oklch(82.6%_0.179_82)] text-sm transition-colors duration-200"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal links */}
          <div>
            <h4
              className="text-[oklch(94.4%_0.006_74)] text-[10px] font-black uppercase tracking-[0.25em] mb-5"
              style={{ fontFamily: "var(--font-barlow), sans-serif" }}
            >
              Rechtliches
            </h4>
            <ul className="space-y-2.5">
              {[
                { label: "Impressum", href: "/impressum" },
                { label: "Datenschutz", href: "/datenschutz" },
              ].map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-[oklch(52.3%_0.009_67)] hover:text-[oklch(82.6%_0.179_82)] text-sm transition-colors duration-200"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[oklch(19.4%_0.006_152)] flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <p className="text-[oklch(52.3%_0.009_67)] text-xs">
              © {new Date().getFullYear()} Deutsche Squad Gemeinschaft. Alle Rechte vorbehalten.
            </p>
            <p className="text-[oklch(43%_0.007_67)] text-xs">
              Fotos: SGM_ghost · Entwicklung: Shignet
            </p>
          </div>
          <p className="text-[oklch(52.3%_0.009_67)] text-xs">
            Squad ist ein Produkt von{" "}
            <a
              href="https://joinsquad.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[oklch(82.6%_0.179_82)] transition-colors duration-200"
            >
              Offworld Industries
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
