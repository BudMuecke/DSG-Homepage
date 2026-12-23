import { NextResponse } from "next/server";
import { readMember, takeSteamState } from "@/lib/mitglied/session";
import { verifySteam } from "@/lib/mitglied/steam";
import { askWhitelister, guard } from "@/lib/mitglied/whitelister";

/** Steam sends people back here. The page they land on explains the outcome in words. */
export async function GET(req: Request) {
  const { config, error } = guard(req);
  if (error) return error;
  const done = (outcome: string) => NextResponse.redirect(`${config.frontend}/meine-dsg-coins?steam=${outcome}`);

  try {
    const query = new URL(req.url).searchParams;
    const pending = await takeSteamState(config);
    const member = await readMember(config);
    // The login must have been started in this browser, by whoever is still signed in.
    if (!member || !pending || pending.id !== member.id || pending.state !== query.get("state")) {
      return done("anmeldung");
    }
    if (query.get("openid.mode") === "cancel") return done("abgebrochen");

    const steamId = await verifySteam(config, query, pending.state);
    if (!steamId) return done("fehler");

    const res = await askWhitelister(config, member, "POST", "/steam", { steamId });
    if (res.ok) return done("ok");
    if (res.status === 404) return done("unbekannt");
    if (res.status === 409) return done("vergeben");
    throw new Error(`whitelister answered ${res.status}`);
  } catch (err) {
    console.error("[mitglied] Steam link failed:", err);
    return done("fehler");
  }
}
