import { readBody, relay } from "@/lib/mitglied/whitelister";

type Context = { params: Promise<{ playerId: string }> };

const pathOf = async ({ params }: Context) => `/clan/members/${encodeURIComponent((await params).playerId)}`;

/** Ambassadors only; the whitelister checks that. */
export async function PATCH(req: Request, context: Context) {
  const { funded } = await readBody(req);
  return relay(req, "PATCH", await pathOf(context), { funded: typeof funded === "boolean" ? funded : null });
}

export async function DELETE(req: Request, context: Context) {
  return relay(req, "DELETE", await pathOf(context));
}
