import { NextResponse } from "next/server";
import type { DiscordEvent } from "@/lib/types";

export const revalidate = 300;

export async function GET() {
  const guildId = process.env.DISCORD_GUILD_ID;
  const botToken = process.env.DISCORD_BOT_TOKEN;

  if (!guildId || !botToken) {
    return NextResponse.json(
      { error: "Discord env vars not configured" },
      { status: 503 }
    );
  }

  try {
    const res = await fetch(
      `https://discord.com/api/v10/guilds/${guildId}/scheduled-events?with_user_count=true`,
      {
        headers: { Authorization: `Bot ${botToken}` },
        next: { revalidate: 300 },
      }
    );

    if (!res.ok) {
      throw new Error(`Discord API returned ${res.status}`);
    }

    const raw: Array<{
      id: string;
      name: string;
      description?: string;
      scheduled_start_time: string;
      scheduled_end_time?: string;
      entity_type: number;
      status: number;
      user_count?: number;
    }> = await res.json();

    const now = Date.now();
    const events: DiscordEvent[] = raw
      .filter((e) => new Date(e.scheduled_start_time).getTime() > now)
      .sort(
        (a, b) =>
          new Date(a.scheduled_start_time).getTime() -
          new Date(b.scheduled_start_time).getTime()
      )
      .slice(0, 5)
      .map((e) => ({
        id: e.id,
        name: e.name,
        description: e.description ?? null,
        scheduledStartTime: e.scheduled_start_time,
        scheduledEndTime: e.scheduled_end_time ?? null,
        entityType: e.entity_type,
        status: e.status,
        url: `https://discord.com/events/${guildId}/${e.id}`,
        userCount: e.user_count,
      }));

    return NextResponse.json(events);
  } catch (err) {
    console.error("Discord events error:", err);
    return NextResponse.json({ error: "Failed to fetch Discord events" }, { status: 502 });
  }
}
