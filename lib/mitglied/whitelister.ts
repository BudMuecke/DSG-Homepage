import { NextResponse } from "next/server";
import { memberConfig, type MemberConfig } from "./config";
import { readMember, type Member } from "./session";

/**
 * The one way to the whitelister, which owns every rule: who is an ambassador, how much
 * somebody may pay in. This backend only vouches for who is asking.
 */
export async function askWhitelister(config: MemberConfig, member: Member, method: string, path = "", body?: unknown) {
  return fetch(`${config.whitelister.url}/api/web/members/${member.id}${path}`, {
    method,
    headers: {
      "X-Api-Key": config.whitelister.key,
      // Encoded, because a header cannot carry every character of a Discord name.
      "X-Panel-Actor": encodeURIComponent(member.name),
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
}

export function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
}

/**
 * Checks shared by all routes the website's code calls.
 *
 * Writes must come from the website itself. SameSite does not help here: to a browser all
 * of *.dsg-gaming.de is the same site, the AAR included.
 */
export function guard(req: Request): { config: MemberConfig; error?: undefined } | { config?: undefined; error: NextResponse } {
  const config = memberConfig();
  if (!config) return { error: fail(503, "Dieser Bereich ist noch nicht eingerichtet.") };
  if (req.method !== "GET" && req.headers.get("origin") !== config.frontend) {
    return { error: fail(403, "Diese Anfrage kam nicht von der DSG-Webseite.") };
  }
  return { config };
}

const DOWN = "Die DSG-Coins sind gerade nicht erreichbar. Bitte versuch es in ein paar Minuten noch einmal.";

/** Signed in? Then hand the request on and pass the whitelister's answer back. */
export async function relay(req: Request, method: string, path = "", body?: unknown): Promise<NextResponse> {
  const { config, error } = guard(req);
  if (error) return error;
  try {
    const member = await readMember(config);
    if (!member) return fail(401, "Bitte melde dich an.");
    const res = await askWhitelister(config, member, method, path, body);
    const answer = await res.json();
    // A wrong key is our problem and must not look like a missing login.
    if (res.status === 401 || res.status >= 500) {
      console.error(`[mitglied] whitelister answered ${res.status}:`, answer.error);
      return fail(502, DOWN);
    }
    if (!res.ok) return fail(res.status, answer.error ?? DOWN);
    return NextResponse.json(answer, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[mitglied] request failed:", err);
    return fail(502, DOWN);
  }
}

export async function readBody(req: Request): Promise<Record<string, unknown>> {
  const body = await req.json().catch(() => null);
  return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
}
