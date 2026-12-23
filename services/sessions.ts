/**
 * sessions.ts — client-side service layer
 */

import type {
  Player,
  PlayerRole,
  ReactionEmoji,
  Session,
} from "@/app/api/sessions/store";

export type CreateSessionResult = { id: string; session: Session };
export type JoinSessionResult = {
  player: Player;
  sessionId: string;
  session?: Session;
};
export type ActionResult = { session: Session };

export async function createSession(
  name?: string
): Promise<CreateSessionResult> {
  const res = await fetch("/api/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: name?.trim() || undefined }),
  });
  if (!res.ok) throw new Error("Failed to create session");
  return res.json() as Promise<CreateSessionResult>;
}

export async function joinSession(
  sessionId: string,
  name: string,
  options?: { role?: PlayerRole; asHost?: boolean; avatar?: string }
): Promise<JoinSessionResult> {
  const res = await fetch(`/api/sessions/${sessionId}/join`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name,
      role: options?.role ?? "voter",
      asHost: options?.asHost ?? false,
      avatar: options?.avatar,
    }),
  });
  if (!res.ok) throw new Error("Failed to join session");
  return res.json() as Promise<JoinSessionResult>;
}

export async function leaveSession(
  sessionId: string,
  playerId: string
): Promise<ActionResult> {
  const res = await fetch(`/api/sessions/${sessionId}/leave`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId }),
  });
  if (!res.ok) throw new Error("Failed to leave session");
  return res.json() as Promise<ActionResult>;
}

export async function castVote(
  sessionId: string,
  playerId: string,
  value: string
): Promise<ActionResult> {
  const res = await fetch(`/api/sessions/${sessionId}/vote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId, value }),
  });
  if (!res.ok) throw new Error("Failed to cast vote");
  return res.json() as Promise<ActionResult>;
}

export async function revealCards(sessionId: string): Promise<ActionResult> {
  const res = await fetch(`/api/sessions/${sessionId}/control`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "reveal" }),
  });
  if (!res.ok) throw new Error("Failed to reveal cards");
  return res.json() as Promise<ActionResult>;
}

export async function resetRound(sessionId: string): Promise<ActionResult> {
  const res = await fetch(`/api/sessions/${sessionId}/control`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "reset" }),
  });
  if (!res.ok) throw new Error("Failed to reset round");
  return res.json() as Promise<ActionResult>;
}

export async function transferHost(
  sessionId: string,
  fromPlayerId: string,
  toPlayerId: string
): Promise<ActionResult> {
  const res = await fetch(`/api/sessions/${sessionId}/control`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "transfer", fromPlayerId, toPlayerId }),
  });
  if (!res.ok) throw new Error("Failed to transfer host");
  return res.json() as Promise<ActionResult>;
}

export async function claimHost(
  sessionId: string,
  playerId: string
): Promise<ActionResult> {
  const res = await fetch(`/api/sessions/${sessionId}/control`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "claim", playerId }),
  });
  if (!res.ok) throw new Error("Failed to claim host");
  return res.json() as Promise<ActionResult>;
}

export async function removePlayer(
  sessionId: string,
  playerId: string,
  targetPlayerId: string
): Promise<ActionResult> {
  const res = await fetch(`/api/sessions/${sessionId}/control`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "remove", playerId, targetPlayerId }),
  });
  if (!res.ok) throw new Error("Failed to remove player");
  return res.json() as Promise<ActionResult>;
}

export async function sendReaction(
  sessionId: string,
  playerId: string,
  emoji: ReactionEmoji
): Promise<ActionResult> {
  const res = await fetch(`/api/sessions/${sessionId}/control`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "react", playerId, emoji }),
  });
  if (!res.ok) throw new Error("Failed to send reaction");
  return res.json() as Promise<ActionResult>;
}

export async function closeSession(sessionId: string): Promise<void> {
  const res = await fetch(`/api/sessions/${sessionId}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to close session");
}
