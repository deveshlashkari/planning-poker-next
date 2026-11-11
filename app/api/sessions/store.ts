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
  /** Timestamp of the latest vote change (lets admin peek detect re-votes). */
  votedAt?: number;
  role: PlayerRole;
  joinedAt: number;
  lastSeenAt: number;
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

/** Drop players who haven't heartbeated within this window */
export const PRESENCE_TIMEOUT_MS = 10_800_000;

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

/**
 * Remove ghosts (stale lastSeenAt). If host was pruned, reassign hostId.
 * Mutates nothing — returns new players + hostId.
 */
function pruneStalePlayers(
  players: Player[],
  hostId: string | null,
  at = now()
): { players: Player[]; hostId: string | null; pruned: boolean } {
  const alive = players.filter((p) => {
    const seen = p.lastSeenAt ?? p.joinedAt ?? 0;
    return at - seen < PRESENCE_TIMEOUT_MS;
  });
  const pruned = alive.length !== players.length;
  let nextHost = hostId;
  if (pruned && hostId && !alive.some((p) => p.id === hostId)) {
    nextHost = pickNextHost(alive);
  }
  return { players: alive, hostId: nextHost, pruned };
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
  options?: { role?: PlayerRole; asHost?: boolean }
): Promise<{ player: Player; alreadyExists: boolean; session: Session } | undefined> {
  const ref = sessionRef(id);
  const role: PlayerRole = options?.role === "spectator" ? "spectator" : "voter";
  const asHost = Boolean(options?.asHost);

  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return undefined;

    const session = snap.data() as Session;
    const pruned = pruneStalePlayers(session.players ?? [], session.hostId ?? null);

    const existing = pruned.players.find(
      (p) => p.name.toLowerCase() === name.trim().toLowerCase()
    );
    if (existing) {
      // Refresh presence on re-join with same name
      const players = pruned.players.map((p) =>
        p.id === existing.id ? { ...p, lastSeenAt: now() } : p
      );
      let hostId = pruned.hostId;
      let createdByName = session.createdByName ?? null;
      if (asHost && !hostId && (existing.role ?? "voter") === "voter") {
        hostId = existing.id;
        if (!createdByName) createdByName = existing.name;
      }
      const next: Session = { ...session, players, hostId, createdByName };
      tx.update(ref, { players, hostId, createdByName });
      return {
        player: players.find((p) => p.id === existing.id)!,
        alreadyExists: true,
        session: next,
      };
    }

    const t = now();
    const player: Player = {
      id: crypto.randomUUID(),
      name: name.trim().slice(0, 32),
      role,
      joinedAt: t,
      lastSeenAt: t,
    };

    const players = [...pruned.players, player];
    let hostId = pruned.hostId;
    let createdByName = session.createdByName ?? null;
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
    const pruned = pruneStalePlayers(session.players ?? [], session.hostId ?? null);
    let players = pruned.players.filter((p) => p.id !== playerId);
    let hostId = pruned.hostId;

    if (hostId === playerId) {
      hostId = pickNextHost(players);
    }

    const next: Session = { ...session, players, hostId };
    tx.update(ref, { players, hostId });
    tx.set(votesRef(sessionId), { [playerId]: FieldValue.delete() }, { merge: true });
    return next;
  });
}

export async function touchPresence(
  sessionId: string,
  playerId: string
): Promise<Session | undefined> {
  const ref = sessionRef(sessionId);

  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return undefined;

    const session = snap.data() as Session;
    const pruned = pruneStalePlayers(session.players ?? [], session.hostId ?? null);

    if (!pruned.players.some((p) => p.id === playerId)) {
      // Player already pruned / not in session
      if (pruned.pruned) {
        tx.update(ref, { players: pruned.players, hostId: pruned.hostId });
      }
      return { ...session, players: pruned.players, hostId: pruned.hostId };
    }

    const players = pruned.players.map((p) =>
      p.id === playerId ? { ...p, lastSeenAt: now() } : p
    );
    const next: Session = { ...session, players, hostId: pruned.hostId };
    tx.update(ref, { players, hostId: pruned.hostId });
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
    const pruned = pruneStalePlayers(session.players ?? [], session.hostId ?? null);
    const player = pruned.players.find((p) => p.id === playerId);
    const unchanged = { ...session, players: pruned.players, hostId: pruned.hostId };
    if (!player) return unchanged;
    if ((player.role ?? "voter") === "spectator") return unchanged;
    if (session.revealed) return unchanged;
    if (!session.deck.includes(value)) return unchanged;

    // Public doc only records *that* the player voted, never the value.
    const players = pruned.players.map((p) => {
      if (p.id !== playerId) return p;
      const { vote: _legacy, ...rest } = p;
      return { ...rest, hasVoted: true, votedAt: now(), lastSeenAt: now() };
    });
    tx.update(ref, { players, hostId: pruned.hostId });
    tx.set(votesRef(sessionId), { [playerId]: value }, { merge: true });
    return { ...session, players, hostId: pruned.hostId };
  });
}

/** Unrevealed votes keyed by playerId. Server-side use only (admin peek). */
export async function getPrivateVotes(
  sessionId: string
): Promise<Record<string, string> | undefined> {
  const sessionSnap = await sessionRef(sessionId).get();
  if (!sessionSnap.exists) return undefined;
  const votesSnap = await votesRef(sessionId).get();
  const data = (votesSnap.exists ? votesSnap.data() : {}) as Record<string, string>;
  const players = (sessionSnap.data() as Session).players ?? [];
  const out: Record<string, string> = {};
  for (const p of players) {
    const v = data[p.id] ?? p.vote;
    if (typeof v === "string") out[p.id] = v;
  }
  return out;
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
    ({ vote: _v, hasVoted: _h, votedAt: _t, ...rest }) => rest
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

export async function claimHost(
  sessionId: string,
  playerId: string
): Promise<Session | undefined> {
  const ref = sessionRef(sessionId);

  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return undefined;

    const session = snap.data() as Session;
    const pruned = pruneStalePlayers(session.players ?? [], session.hostId ?? null);

    // Claim only when there is no living host
    const hostAlive =
      pruned.hostId != null && pruned.players.some((p) => p.id === pruned.hostId);
    if (hostAlive) {
      tx.update(ref, { players: pruned.players, hostId: pruned.hostId });
      return { ...session, players: pruned.players, hostId: pruned.hostId };
    }

    const claimer = pruned.players.find((p) => p.id === playerId);
    if (!claimer || (claimer.role ?? "voter") === "spectator") {
      tx.update(ref, { players: pruned.players, hostId: null });
      return { ...session, players: pruned.players, hostId: null };
    }

    tx.update(ref, { players: pruned.players, hostId: playerId });
    return { ...session, players: pruned.players, hostId: playerId };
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
