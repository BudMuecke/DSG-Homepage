import { NextResponse } from "next/server";

// Phase 2: After-action report storage
// Expected POST body schema:
// {
//   serverId: string,
//   matchId: string,
//   team1: { name: string, score: number },
//   team2: { name: string, score: number },
//   map: string,
//   duration: number, // seconds
//   players: Array<{ steamId: string, name: string, kills: number, deaths: number, revives: number }>
// }

export async function POST() {
  return NextResponse.json(
    { error: "After-action reports not yet implemented" },
    { status: 501 }
  );
}

export async function GET() {
  return NextResponse.json(
    { error: "After-action reports not yet implemented" },
    { status: 501 }
  );
}
