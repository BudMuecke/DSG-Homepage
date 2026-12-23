import { readBody, relay } from "@/lib/mitglied/whitelister";

export async function POST(req: Request) {
  const { amount } = await readBody(req);
  return relay(req, "POST", "/clan/deposit", { amount: Number.isSafeInteger(amount) ? amount : null });
}
