import { adminDb } from "@/lib/firebase-admin";

export type PlayerRole = "voter" | "spectator";

export type ReactionEmoji = "thumb" | "think" | "fire";

export type Player = {
  id: string;
  name: string;
  vote?: string;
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
  const id = crypto.randomUUID();
  const session: Session = {
    id,
    createdAt: now(),
    name: name?.trim().slice(0, 80) || "Untitled session",
    players: [],
    revealed: false,
    deck: FIB_DECK,
    hostId: null,
    createdByName: null,
    reactions: {},
  };
  await sessionRef(id).set(session);
  return session;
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
    if (!player) return { ...session, players: pruned.players, hostId: pruned.hostId };
    if ((player.role ?? "voter") === "spectator") {
      return { ...session, players: pruned.players, hostId: pruned.hostId };
    }
    if (!session.deck.includes(value)) {
      return { ...session, players: pruned.players, hostId: pruned.hostId };
    }

    const players = pruned.players.map((p) =>
      p.id === playerId ? { ...p, vote: value, lastSeenAt: now() } : p
    );
    tx.update(ref, { players, hostId: pruned.hostId });
    return { ...session, players, hostId: pruned.hostId };
  });
}

export async function revealVotes(sessionId: string): Promise<Session | undefined> {
  const ref = sessionRef(sessionId);
  const snap = await ref.get();
  if (!snap.exists) return undefined;
  await ref.update({ revealed: true });
  return { ...(snap.data() as Session), revealed: true };
}

export async function resetRound(sessionId: string): Promise<Session | undefined> {
  const ref = sessionRef(sessionId);
  const snap = await ref.get();
  if (!snap.exists) return undefined;

  const session = snap.data() as Session;
  const players = session.players.map(({ vote: _v, ...rest }) => rest) as Player[];
  await ref.update({ revealed: false, players, reactions: {} });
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
  await ref.delete();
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
    }
    await batch.commit();
    deleted += chunk.length;
  }
  return deleted;
}
