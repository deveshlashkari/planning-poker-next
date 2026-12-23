import { randomBytes } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/firebase-admin";

export type PlayerRole = "voter" | "spectator";

export type ReactionEmoji = "thumb" | "think" | "fire";

export type Player = {
  id: string;
  name: string;
  /**
   * Revealed vote value. Only present on the public document after the round
   * is revealed; before that, the real value lives in the private votes doc.
   */
  vote?: string;
  /** True once the player has cast a vote this round (value is not exposed). */
  hasVoted?: boolean;
  role: PlayerRole;
  /** Picked avatar (see lib/avatars.ts); without one it is generated from the name */
  avatar?: string;
  joinedAt: number;
};

export type Session = {
  id: string;
  createdAt: number;
  name: string;
  players: Player[];
  revealed: boolean;
  deck: string[];
  hostId: string | null;
  /** Display name of the person who first hosted (does not change on transfer) */
  createdByName: string | null;
  /** One reaction per player; cleared on new round */
  reactions?: Record<string, ReactionEmoji>;
};

const FIB_DECK = ["0", "1", "2", "3", "5", "8", "13", "20", "40", "100", "?"];

function sessionRef(id: string) {
  return adminDb.collection("sessions").doc(id);
}

/**
 * Server-only document holding unrevealed votes: { [playerId]: value }.
 * Firestore client rules must deny reads on this subcollection.
 */
function votesRef(id: string) {
  return sessionRef(id).collection("private").doc("votes");
}

const SHORT_ID_ALPHABET =
  "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const SHORT_ID_LENGTH = 8;

/** Random short, unambiguous ID (no 0/O/1/l/I), ~46 bits of entropy. */
function generateShortId(): string {
  const limit = 256 - (256 % SHORT_ID_ALPHABET.length);
  let out = "";
  while (out.length < SHORT_ID_LENGTH) {
    for (const byte of randomBytes(SHORT_ID_LENGTH * 2)) {
      if (byte >= limit) continue; // avoid modulo bias
      out += SHORT_ID_ALPHABET[byte % SHORT_ID_ALPHABET.length];
      if (out.length === SHORT_ID_LENGTH) break;
    }
  }
  return out;
}

function now() {
  return Date.now();
}

/** Earliest remaining voter by joinedAt, or null */
function pickNextHost(players: Player[]): string | null {
  const voters = players
    .filter((p) => (p.role ?? "voter") === "voter")
    .sort((a, b) => a.joinedAt - b.joinedAt);
  return voters[0]?.id ?? null;
}

export async function createSession(name?: string): Promise<Session> {
  const base = {
    createdAt: now(),
    name: name?.trim().slice(0, 80) || "Untitled session",
    players: [] as Player[],
    revealed: false,
    deck: FIB_DECK,
    hostId: null,
    createdByName: null,
    reactions: {},
  };

  for (let attempt = 0; attempt < 5; attempt++) {
    const id = generateShortId();
    const session: Session = { id, ...base };
    try {
      // create() fails if the document already exists (ID collision)
      await sessionRef(id).create(session);
      return session;
    } catch (err) {
      const code = (err as { code?: number | string })?.code;
      if (code === 6 || code === "already-exists") continue;
      throw err;
    }
  }
  throw new Error("Could not allocate a unique session ID");
}

export async function getSession(id: string): Promise<Session | undefined> {
  const snap = await sessionRef(id).get();
  if (!snap.exists) return undefined;
  return snap.data() as Session;
}

export async function joinSession(
  id: string,
  name: string,
  options?: { role?: PlayerRole; asHost?: boolean; avatar?: string }
): Promise<{ player: Player; alreadyExists: boolean; session: Session } | undefined> {
  const ref = sessionRef(id);
  const role: PlayerRole = options?.role === "spectator" ? "spectator" : "voter";
  const asHost = Boolean(options?.asHost);
  const avatar = options?.avatar;

  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return undefined;

    const session = snap.data() as Session;
    const currentPlayers = session.players ?? [];
    let hostId = session.hostId ?? null;
    let createdByName = session.createdByName ?? null;

    const existing = currentPlayers.find(
      (p) => p.name.toLowerCase() === name.trim().toLowerCase()
    );
    if (existing) {
      // Re-joining with the same name returns to the same seat
      if (asHost && !hostId && (existing.role ?? "voter") === "voter") {
        hostId = existing.id;
        if (!createdByName) createdByName = existing.name;
      }
      const player = avatar ? { ...existing, avatar } : existing;
      const players = currentPlayers.map((p) => (p.id === player.id ? player : p));
      tx.update(ref, { players, hostId, createdByName });
      return {
        player,
        alreadyExists: true,
        session: { ...session, players, hostId, createdByName },
      };
    }

    const player: Player = {
      id: crypto.randomUUID(),
      name: name.trim().slice(0, 32),
      role,
      ...(avatar ? { avatar } : {}),
      joinedAt: now(),
    };

    const players = [...currentPlayers, player];
    if (asHost && role === "voter" && !hostId) {
      hostId = player.id;
      if (!createdByName) createdByName = player.name;
    }

    const next: Session = { ...session, players, hostId, createdByName };
    tx.update(ref, { players, hostId, createdByName });
    return { player, alreadyExists: false, session: next };
  });
}

export async function leaveSession(
  sessionId: string,
  playerId: string
): Promise<Session | undefined> {
  const ref = sessionRef(sessionId);

  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return undefined;

    const session = snap.data() as Session;
    const players = (session.players ?? []).filter((p) => p.id !== playerId);
    let hostId = session.hostId ?? null;

    if (hostId === playerId) {
      hostId = pickNextHost(players);
    }

    const next: Session = { ...session, players, hostId };
    tx.update(ref, { players, hostId });
    tx.set(votesRef(sessionId), { [playerId]: FieldValue.delete() }, { merge: true });
    return next;
  });
}

export async function setVote(
  sessionId: string,
  playerId: string,
  value: string
): Promise<Session | undefined> {
  const ref = sessionRef(sessionId);

  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return undefined;

    const session = snap.data() as Session;
    const player = session.players.find((p) => p.id === playerId);
    if (!player) return session;
    if ((player.role ?? "voter") === "spectator") return session;
    if (session.revealed) return session;
    if (!session.deck.includes(value)) return session;

    // Public doc only records *that* the player voted, never the value.
    const players = session.players.map((p) => {
      if (p.id !== playerId) return p;
      const { vote: _legacy, ...rest } = p;
      return { ...rest, hasVoted: true };
    });
    tx.update(ref, { players });
    tx.set(votesRef(sessionId), { [playerId]: value }, { merge: true });
    return { ...session, players };
  });
}

export async function revealVotes(sessionId: string): Promise<Session | undefined> {
  const ref = sessionRef(sessionId);

  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return undefined;
    const session = snap.data() as Session;
    if (session.revealed) return session;

    const votesSnap = await tx.get(votesRef(sessionId));
    const votes = (votesSnap.exists ? votesSnap.data() : {}) as Record<string, string>;

    // Copy private votes into the public doc only now that cards are revealed.
    const players = (session.players ?? []).map((p) => {
      const v = votes[p.id] ?? p.vote;
      return typeof v === "string" ? { ...p, vote: v, hasVoted: true } : p;
    });
    tx.update(ref, { revealed: true, players });
    return { ...session, revealed: true, players };
  });
}

export async function resetRound(sessionId: string): Promise<Session | undefined> {
  const ref = sessionRef(sessionId);
  const snap = await ref.get();
  if (!snap.exists) return undefined;

  const session = snap.data() as Session;
  const players = session.players.map(
    ({ vote: _v, hasVoted: _h, ...rest }) => rest
  ) as Player[];
  await Promise.all([
    ref.update({ revealed: false, players, reactions: {} }),
    votesRef(sessionId).set({}),
  ]);
  return { ...session, revealed: false, players, reactions: {} };
}

export async function transferHost(
  sessionId: string,
  fromPlayerId: string,
  toPlayerId: string
): Promise<Session | undefined> {
  const ref = sessionRef(sessionId);

  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return undefined;

    const session = snap.data() as Session;
    if (session.hostId !== fromPlayerId) return session;

    const target = session.players.find((p) => p.id === toPlayerId);
    if (!target || (target.role ?? "voter") === "spectator") return session;

    tx.update(ref, { hostId: toPlayerId });
    return { ...session, hostId: toPlayerId };
  });
}

/** Host only: take another player out of the room, along with their vote. */
export async function removePlayer(
  sessionId: string,
  hostPlayerId: string,
  targetPlayerId: string
): Promise<Session | undefined> {
  const ref = sessionRef(sessionId);

  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return undefined;

    const session = snap.data() as Session;
    if (session.hostId !== hostPlayerId || targetPlayerId === hostPlayerId) return session;

    const players = session.players.filter((p) => p.id !== targetPlayerId);
    if (players.length === session.players.length) return session;

    tx.update(ref, { players });
    tx.set(votesRef(sessionId), { [targetPlayerId]: FieldValue.delete() }, { merge: true });
    return { ...session, players };
  });
}

export async function claimHost(
  sessionId: string,
  playerId: string
): Promise<Session | undefined> {
  const ref = sessionRef(sessionId);

  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return undefined;

    const session = snap.data() as Session;
    // Claim only when the host is no longer in the room
    if (session.players.some((p) => p.id === session.hostId)) return session;

    const claimer = session.players.find((p) => p.id === playerId);
    if (!claimer || (claimer.role ?? "voter") === "spectator") return session;

    tx.update(ref, { hostId: playerId });
    return { ...session, hostId: playerId };
  });
}

export async function setReaction(
  sessionId: string,
  playerId: string,
  emoji: ReactionEmoji
): Promise<Session | undefined> {
  const ref = sessionRef(sessionId);

  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return undefined;

    const session = snap.data() as Session;
    if (!session.revealed) return session;
    if (!session.players.some((p) => p.id === playerId)) return session;

    const reactions = { ...(session.reactions ?? {}), [playerId]: emoji };
    tx.update(ref, { reactions });
    return { ...session, reactions };
  });
}

export async function deleteSession(sessionId: string): Promise<boolean> {
  const ref = sessionRef(sessionId);
  const snap = await ref.get();
  if (!snap.exists) return false;
  await Promise.all([ref.delete(), votesRef(sessionId).delete()]);
  return true;
}

export type SessionListItem = {
  id: string;
  name: string;
  createdAt: number;
  playerCount: number;
  hostId: string | null;
  createdByName: string | null;
  revealed: boolean;
};

/** Best-effort creator name for older sessions without createdByName */
function resolveCreatedByName(data: Session): string | null {
  if (data.createdByName) return data.createdByName;
  const players = data.players ?? [];
  if (data.hostId) {
    const host = players.find((p) => p.id === data.hostId);
    if (host?.name) return host.name;
  }
  const earliest = [...players].sort((a, b) => a.joinedAt - b.joinedAt)[0];
  return earliest?.name ?? null;
}

export async function listSessions(): Promise<SessionListItem[]> {
  const snap = await adminDb
    .collection("sessions")
    .orderBy("createdAt", "desc")
    .get();

  return snap.docs.map((doc) => {
    const data = doc.data() as Session;
    return {
      id: data.id ?? doc.id,
      name: data.name ?? "Untitled session",
      createdAt: data.createdAt ?? 0,
      playerCount: Array.isArray(data.players) ? data.players.length : 0,
      hostId: data.hostId ?? null,
      createdByName: resolveCreatedByName(data),
      revealed: Boolean(data.revealed),
    };
  });
}

export async function deleteSessions(ids: string[]): Promise<number> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return 0;

  let deleted = 0;
  // Firestore batch limit is 500
  for (let i = 0; i < unique.length; i += 500) {
    const chunk = unique.slice(i, i + 500);
    const batch = adminDb.batch();
    for (const id of chunk) {
      batch.delete(sessionRef(id));
      batch.delete(votesRef(id));
    }
    await batch.commit();
    deleted += chunk.length;
  }
  return deleted;
}
