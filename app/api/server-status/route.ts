import { NextResponse } from "next/server";
import type { ServerStatus } from "@/lib/types";

export const revalidate = 60;

export async function GET() {
  const serverId = process.env.BATTLEMETRICS_SERVER_ID;

  if (!serverId) {
    return NextResponse.json(
      { error: "BATTLEMETRICS_SERVER_ID not configured" },
      { status: 503 }
    );
  }

  try {
    const res = await fetch(
      `https://api.battlemetrics.com/servers/${serverId}`,
      { next: { revalidate: 60 } }
    );

    if (!res.ok) {
      throw new Error(`BattleMetrics returned ${res.status}`);
    }

    const json = await res.json();
    const attr = json.data?.attributes;

    const status: ServerStatus = {
      id: json.data.id,
      name: attr.name,
      players: attr.players,
      maxPlayers: attr.maxPlayers,
      map: attr.details?.map ?? null,
      online: attr.status === "online",
      address: attr.ip ? `${attr.ip}:${attr.port}` : null,
    };

    return NextResponse.json(status);
  } catch (err) {
    console.error("BattleMetrics error:", err);
    return NextResponse.json({ error: "Failed to fetch server status" }, { status: 502 });
  }
}
