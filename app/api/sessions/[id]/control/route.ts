import { NextResponse } from "next/server";
import {
  getSession,
  revealVotes,
  resetRound,
  transferHost,
  claimHost,
  removePlayer,
  setReaction,
  type ReactionEmoji,
} from "../../../sessions/store";

interface Params {
  params: Promise<{ id: string }>;
}

const REACTIONS: ReactionEmoji[] = ["thumb", "think", "fire"];

export async function POST(req: Request, { params }: Params) {
  const { id } = await params;

  const session = await getSession(id);
  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const action = body?.action as
    | "reveal"
    | "reset"
    | "transfer"
    | "claim"
    | "remove"
    | "react"
    | undefined;

  if (!action) {
    return NextResponse.json({ error: "action is required" }, { status: 400 });
  }

  let updated = session;

  if (action === "reveal") {
    updated = (await revealVotes(id)) ?? session;
  } else if (action === "reset") {
    updated = (await resetRound(id)) ?? session;
  } else if (action === "transfer") {
    const fromPlayerId = body?.fromPlayerId as string | undefined;
    const toPlayerId = body?.toPlayerId as string | undefined;
    if (!fromPlayerId || !toPlayerId) {
      return NextResponse.json(
        { error: "fromPlayerId and toPlayerId are required" },
        { status: 400 }
      );
    }
    updated = (await transferHost(id, fromPlayerId, toPlayerId)) ?? session;
  } else if (action === "claim") {
    const playerId = body?.playerId as string | undefined;
    if (!playerId) {
      return NextResponse.json({ error: "playerId is required" }, { status: 400 });
    }
    updated = (await claimHost(id, playerId)) ?? session;
  } else if (action === "remove") {
    const playerId = body?.playerId as string | undefined;
    const targetPlayerId = body?.targetPlayerId as string | undefined;
    if (!playerId || !targetPlayerId) {
      return NextResponse.json(
        { error: "playerId and targetPlayerId are required" },
        { status: 400 }
      );
    }
    updated = (await removePlayer(id, playerId, targetPlayerId)) ?? session;
  } else if (action === "react") {
    const playerId = body?.playerId as string | undefined;
    const emoji = body?.emoji as ReactionEmoji | undefined;
    if (!playerId || !emoji || !REACTIONS.includes(emoji)) {
      return NextResponse.json(
        { error: "playerId and valid emoji are required" },
        { status: 400 }
      );
    }
    updated = (await setReaction(id, playerId, emoji)) ?? session;
  } else {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  return NextResponse.json({ session: updated });
}
