import { readBody, relay } from "@/lib/mitglied/whitelister";

/** Ambassadors only; the whitelister checks that. */
export async function POST(req: Request) {
  const { playerId } = await readBody(req);
  return relay(req, "POST", "/clan/members", { playerId: String(playerId ?? "") });
}
