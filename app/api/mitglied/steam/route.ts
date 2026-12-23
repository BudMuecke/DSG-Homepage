import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { readMember, setSteamState } from "@/lib/mitglied/session";
import { steamLoginUrl } from "@/lib/mitglied/steam";
import { guard } from "@/lib/mitglied/whitelister";

/** Opened as a page, not fetched: sends the person to Steam. */
export async function GET(req: Request) {
  const { config, error } = guard(req);
  if (error) return error;
  const member = await readMember(config).catch(() => null);
  if (!member) return NextResponse.redirect(`${config.frontend}/meine-dsg-coins?steam=anmeldung`);

  const state = randomBytes(16).toString("base64url");
  await setSteamState(config, state, member);
  return NextResponse.redirect(steamLoginUrl(config, state));
}
