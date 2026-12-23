import { relay } from "@/lib/mitglied/whitelister";

/** Coins, reserved slot and guest clan of the person signed in. */
export async function GET(req: Request) {
  return relay(req, "GET");
}
