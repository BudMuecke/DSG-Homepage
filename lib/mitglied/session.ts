import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { MemberConfig } from "./config";

/**
 * The members' area has its own session instead of trusting the login cookie shared by all
 * DSG sites. That one also reaches the AAR on somebody else's server, and here people move
 * coins. The website fetches a one-time ticket from the auth service and trades it in.
 *
 * The cookie is signed and carries the central session's id. Every request asks the auth
 * service whether that session still exists, so signing out anywhere ends it here too.
 */

const SECURE = process.env.NODE_ENV === "production";
// __Host- keeps every other subdomain from setting this cookie.
const SESSION_COOKIE = SECURE ? "__Host-dsg_mitglied" : "dsg_mitglied";
const STEAM_COOKIE = SECURE ? "__Host-dsg_steam" : "dsg_steam";
const SESSION_SECONDS = 8 * 60 * 60;
const STEAM_SECONDS = 10 * 60;

export interface Member {
  /** Discord user id. */
  id: string;
  name: string;
  /** Central session at the auth service. */
  sid: string;
}

function mac(config: MemberConfig, purpose: string, payload: string): Buffer {
  return createHmac("sha256", config.sessionSecret).update(`${purpose}.${payload}`).digest();
}

/** `purpose` is signed too, so one kind of cookie never passes for the other. */
export function seal(config: MemberConfig, purpose: string, value: object, seconds: number): string {
  const payload = Buffer.from(JSON.stringify({ ...value, exp: Date.now() + seconds * 1000 })).toString("base64url");
  return `${payload}.${mac(config, purpose, payload).toString("base64url")}`;
}

export function unseal<T>(config: MemberConfig, purpose: string, token: string | undefined): T | null {
  const [payload, signature] = (token ?? "").split(".");
  if (!payload || !signature) return null;
  const given = Buffer.from(signature, "base64url");
  const expected = mac(config, purpose, payload);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  const value = JSON.parse(Buffer.from(payload, "base64url").toString()) as T & { exp: number };
  return value.exp > Date.now() ? value : null;
}

const options = (maxAge: number) =>
  ({ httpOnly: true, secure: SECURE, sameSite: "lax", path: "/", maxAge }) as const;

async function askAuth(config: MemberConfig, path: string, init: RequestInit = {}) {
  const res = await fetch(`${config.auth.url}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${config.auth.key}`, "Content-Type": "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`auth service answered ${res.status}`);
  return res.json();
}

/** Trades a ticket for a session cookie. False if the ticket is used, expired or made up. */
export async function startSession(config: MemberConfig, ticket: string): Promise<boolean> {
  const { user, sessionId } = await askAuth(config, "/api/ticket", {
    method: "POST",
    body: JSON.stringify({ ticket }),
  });
  if (!user) return false;
  const member: Member = { id: user.id, name: user.name, sid: sessionId };
  (await cookies()).set(SESSION_COOKIE, seal(config, "session", member, SESSION_SECONDS), options(SESSION_SECONDS));
  return true;
}

export async function readMember(config: MemberConfig): Promise<Member | null> {
  const member = unseal<Member>(config, "session", (await cookies()).get(SESSION_COOKIE)?.value);
  if (!member) return null;
  const { active } = await askAuth(config, `/api/session-status?id=${encodeURIComponent(member.sid)}`);
  return active ? member : null;
}

export async function setSteamState(config: MemberConfig, state: string, member: Member) {
  (await cookies()).set(
    STEAM_COOKIE,
    seal(config, "steam", { state, id: member.id }, STEAM_SECONDS),
    options(STEAM_SECONDS),
  );
}

/** The state of a Steam login in progress. Gone after reading: it counts once. */
export async function takeSteamState(config: MemberConfig) {
  const store = await cookies();
  const pending = unseal<{ state: string; id: string }>(config, "steam", store.get(STEAM_COOKIE)?.value);
  store.delete(STEAM_COOKIE);
  return pending;
}
