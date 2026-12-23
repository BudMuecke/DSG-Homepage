import { NextResponse } from "next/server";
import { startSession } from "@/lib/mitglied/session";
import { fail, guard, readBody } from "@/lib/mitglied/whitelister";

/** Trades a ticket from the auth service for a session of the members' area. */
export async function POST(req: Request) {
  const { config, error } = guard(req);
  if (error) return error;
  const { ticket } = await readBody(req);
  try {
    if (typeof ticket !== "string" || !(await startSession(config, ticket))) {
      return fail(401, "Die Anmeldung ist abgelaufen. Bitte melde dich noch einmal an.");
    }
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    console.error("[mitglied] ticket could not be redeemed:", err);
    return fail(502, "Die Anmeldung ist gerade nicht erreichbar. Bitte versuch es gleich noch einmal.");
  }
}
