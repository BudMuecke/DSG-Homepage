import { NextResponse } from "next/server";

// Clan role member count is expensive (full member pagination) — cache for 1 hour
export const revalidate = 3600;

const DISCORD_API = "https://discord.com/api/v10";

async function fetchJson<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Authorization: `Bot ${token}` },
    next: { revalidate: 3600 },
  });
  if (!res.ok) throw new Error(`Discord API ${res.status}: ${url}`);
  return res.json() as Promise<T>;
}

async function countMembersPerClan(
  guildId: string,
  token: string,
  clans: Array<{ name: string; roleId: string }>
): Promise<Array<{ name: string; count: number }>> {
  const counts = new Map<string, number>(clans.map((c) => [c.roleId, 0]));
  const roleIdSet = new Set(clans.map((c) => c.roleId));
  let after = "0";

  while (true) {
    const members = await fetchJson<
      Array<{ user: { id: string }; roles: string[] }>
    >(
      `${DISCORD_API}/guilds/${guildId}/members?limit=1000&after=${after}`,
      token
    );

    if (members.length === 0) break;

    for (const member of members) {
      for (const roleId of member.roles) {
        if (roleIdSet.has(roleId)) {
          counts.set(roleId, (counts.get(roleId) ?? 0) + 1);
        }
      }
    }

    after = members[members.length - 1].user.id;
    if (members.length < 1000) break;
  }

  return clans.map((c) => ({ name: c.name, count: counts.get(c.roleId) ?? 0 }));
}

export async function GET() {
  const guildId = process.env.DISCORD_GUILD_ID;
  const botToken = process.env.DISCORD_BOT_TOKEN;

  if (!guildId || !botToken) {
    return NextResponse.json(
      { error: "Discord env vars not configured" },
      { status: 503 }
    );
  }

  const clanDefs = [
    { name: "Bomb Squad",             roleId: process.env.DISCORD_ROLE_ID_BS ?? "" },
    { name: "Infanterie Regiment 58", roleId: process.env.DISCORD_ROLE_ID_IR58 ?? "" },
    { name: "1. Jäger-Kompanie",      roleId: process.env.DISCORD_ROLE_ID_1JGKP ?? "" },
  ].filter((c) => c.roleId !== "");

  try {
    const [guildData, clanCounts] = await Promise.all([
      fetchJson<{
        id: string;
        name: string;
        icon: string | null;
        approximate_member_count: number;
        approximate_presence_count: number;
      }>(`${DISCORD_API}/guilds/${guildId}?with_counts=true`, botToken),

      clanDefs.length > 0
        ? countMembersPerClan(guildId, botToken, clanDefs)
        : Promise.resolve(null),
    ]);

    const totalClanMembers = clanCounts
      ? clanCounts.reduce((sum, c) => sum + c.count, 0)
      : null;

    return NextResponse.json({
      id: guildData.id,
      name: guildData.name,
      iconUrl: guildData.icon
        ? `https://cdn.discordapp.com/icons/${guildData.id}/${guildData.icon}.webp?size=128`
        : null,
      memberCount: guildData.approximate_member_count,
      onlineCount: guildData.approximate_presence_count,
      totalClanMembers,
      clanCounts,
    });
  } catch (err) {
    console.error("Discord guild error:", err);
    return NextResponse.json({ error: "Failed to fetch Discord guild" }, { status: 502 });
  }
}
