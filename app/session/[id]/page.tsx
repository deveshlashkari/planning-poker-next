'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { LinkIcon, LogOut, Plus, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader } from "@/components/ui/loader";
import { Deck } from "@/components/deck";
import { PlayerGrid } from "@/components/player-grid";
import { SessionActions } from "@/components/session-actions";
import { SessionNotFound } from "@/components/session-not-found";
import { useSession } from "@/hooks/useSession";
import { useIdentity } from "@/hooks/useIdentity";
import { usePresence } from "@/hooks/usePresence";
import { usePeek } from "@/hooks/usePeek";
import { useConfetti } from "@/hooks/useConfetti";
import { useRevealSound } from "@/hooks/useRevealSound";
import {
  FloatingReactionsProvider,
  useRemoteReactionBursts,
} from "@/components/floating-reactions";
import type { PlayerRole } from "@/app/api/sessions/store";
import {
  joinSession,
  castVote,
  closeSession,
  leaveSession,
} from "@/services/sessions";

export default function SessionPage() {
  return (
    <Suspense
      fallback={
        <main className="flex flex-1 items-center justify-center">
          <Loader label="Loading session…" />
        </main>
      }
    >
      <SessionPageInner />
    </Suspense>
  );
}

function SessionPageInner() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const router = useRouter();
  const searchParams = useSearchParams();

  const { session, loading, error } = useSession(id);
  const { identity, saveIdentity, clearIdentity } = useIdentity(id);

  const [joining, setJoining] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [joinRole, setJoinRole] = useState<PlayerRole>("voter");
  const [copyLabel, setCopyLabel] = useState<"Copy link" | "Copied!">("Copy link");
  const [confirmNewSession, setConfirmNewSession] = useState(false);
  const [creatingNew, setCreatingNew] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [voting, setVoting] = useState(false);
  const [optimisticVote, setOptimisticVote] = useState<string | null>(null);
  /** Prevents flashing the join form when identity is cleared on leave/kick */
  const exitingRef = useRef(false);
  /** Only treat removal as a kick after we've been seen in the players list once */
  const wasPresentRef = useRef(false);

  const { fire: fireConfetti } = useConfetti();
  const { soundEnabled, setSoundEnabled, playRevealSound, playCountdownSound } =
    useRevealSound();
  const prevRevealed = useRef<boolean | undefined>(undefined);

  usePresence(id, identity?.playerId);
  const peekVotes = usePeek(id, session);

  // Want host from URL only for first join
  const urlWantsHost = useMemo(() => {
    const flag = searchParams.get("host");
    return flag === "1" || flag === "true";
  }, [searchParams]);

  const isHost = Boolean(
    identity && session?.hostId && session.hostId === identity.playerId
  );

  const currentPlayer = useMemo(
    () => session?.players.find((p) => p.id === identity?.playerId),
    [session, identity]
  );

  const isSpectator = (currentPlayer?.role ?? "voter") === "spectator";

  // Unrevealed votes never reach the browser, so our own selection is kept
  // locally (and in localStorage so a reload doesn't lose it).
  const voteStorageKey =
    id && identity?.playerId ? `pp-myvote:${id}:${identity.playerId}` : null;

  useEffect(() => {
    if (!voteStorageKey) return;
    try {
      setOptimisticVote(window.localStorage.getItem(voteStorageKey));
    } catch {
      // storage unavailable
    }
  }, [voteStorageKey]);

  const persistMyVote = useCallback(
    (value: string | null) => {
      setOptimisticVote(value);
      if (!voteStorageKey) return;
      try {
        if (value == null) window.localStorage.removeItem(voteStorageKey);
        else window.localStorage.setItem(voteStorageKey, value);
      } catch {
        // storage unavailable
      }
    },
    [voteStorageKey]
  );

  const prevHasVotedRef = useRef<boolean | undefined>(undefined);
  const hasVoted = currentPlayer
    ? Boolean(currentPlayer.hasVoted || currentPlayer.vote != null)
    : undefined;

  useEffect(() => {
    if (hasVoted === undefined) return;
    const prev = prevHasVotedRef.current;
    prevHasVotedRef.current = hasVoted;
    if (voting || hasVoted) return;
    // Round was reset (true -> false), or stale local vote from an old round
    if (prev === true || prev === undefined) persistMyVote(null);
  }, [hasVoted, voting, persistMyVote]);

  // Confetti + sound when reveal flips on (for all clients)
  useEffect(() => {
    if (!session) return;
    if (prevRevealed.current === false && session.revealed === true) {
      fireConfetti();
      playRevealSound();
    }
    prevRevealed.current = session.revealed;
  }, [session, session?.revealed, fireConfetti, playRevealSound]);

  // If we were pruned/left remotely, go home (don't drop into the join form)
  useEffect(() => {
    if (!session || !identity || exitingRef.current) return;
    const stillHere = session.players.some((p) => p.id === identity.playerId);
    if (stillHere) {
      wasPresentRef.current = true;
      return;
    }
    // Wait until we've appeared in the room at least once (avoids join race)
    if (!wasPresentRef.current) return;
    exitingRef.current = true;
    clearIdentity();
    router.replace("/");
  }, [session, identity, clearIdentity, router]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    if (!id || !nameInput.trim()) return;
    setJoining(true);
    try {
      const asHost = urlWantsHost && joinRole === "voter";
      const { player, sessionId } = await joinSession(id, nameInput.trim(), {
        role: joinRole,
        asHost,
      });
      saveIdentity({
        sessionId,
        playerId: player.id,
        name: player.name,
        isHost: asHost,
      });
      setNameInput("");
      router.replace(`/session/${id}`);
    } catch {
      // ignore
    } finally {
      setJoining(false);
    }
  }

  async function handleVote(value: string) {
    if (!id || !identity || voting || session?.revealed || isSpectator) return;
    const previous = optimisticVote;
    setVoting(true);
    persistMyVote(value);
    try {
      await castVote(id, identity.playerId, value);
    } catch {
      persistMyVote(previous);
    } finally {
      setVoting(false);
    }
  }

  function handleCopyLink() {
    if (typeof window === "undefined") return;
    const cleanUrl = `${window.location.origin}/s/${id}`;
    navigator.clipboard
      .writeText(cleanUrl)
      .then(() => {
        setCopyLabel("Copied!");
        setTimeout(() => setCopyLabel("Copy link"), 1600);
      })
      .catch(() => {});
  }

  async function handleCreateNewSession() {
    if (!id || creatingNew) return;
    setCreatingNew(true);
    try {
      await closeSession(id);
      clearIdentity();
      router.replace("/");
    } catch {
      setCreatingNew(false);
      setConfirmNewSession(false);
    }
  }

  async function handleLeave() {
    if (!id || !identity || leaving || exitingRef.current) return;
    setLeaving(true);
    exitingRef.current = true;
    const playerId = identity.playerId;
    // Navigate home immediately so we never flash the join screen for this session
    clearIdentity();
    router.replace("/");
    try {
      await leaveSession(id, playerId);
    } catch {
      // Already left locally; ignore API errors
    }
  }

  if (loading) {
    return (
      <main className="flex flex-1 items-center justify-center">
        <Loader label="Preparing your planning session…" />
      </main>
    );
  }

  if (error || !session) {
    return (
      <SessionNotFound
        message={
          error ??
          "It may have been closed or removed. The link no longer leads to an active planning room."
        }
      />
    );
  }

  if (!identity) {
    // Leaving / kicked — keep a loader up while navigation completes
    if (leaving || exitingRef.current) {
      return (
        <main className="flex flex-1 items-center justify-center">
          <Loader label="Leaving session…" />
        </main>
      );
    }

    return (
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="mb-8 flex flex-col items-center gap-2 text-center"
        >
          <span className="text-xs font-medium uppercase tracking-[0.2em] text-sky-600 dark:text-sky-400">
            You&apos;re invited to
          </span>
          <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-50 sm:text-3xl">
            {session.name}
          </h1>
          <button
            type="button"
            onClick={handleCopyLink}
            className="mt-2 flex items-center gap-2 rounded-lg border border-slate-300 bg-white/80 px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-600 dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-sky-500/50 dark:hover:bg-sky-500/10 dark:hover:text-sky-300"
          >
            <LinkIcon className="h-4 w-4" />
            {copyLabel}
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.4, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md"
        >
          <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-8 shadow-[0_20px_60px_rgba(148,163,184,0.2)] backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/80 dark:shadow-[0_20px_60px_rgba(2,6,23,0.8)]">
            <h2 className="mb-1 text-lg font-semibold text-slate-900 dark:text-slate-50">
              Join this session
            </h2>
            <p className="mb-7 text-sm text-slate-500 dark:text-slate-400">
              Enter your name — no account needed.
            </p>

            <form className="flex flex-col gap-4" onSubmit={handleJoin}>
              <label className="flex flex-col gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                Your name
                <Input
                  id="name"
                  autoComplete="off"
                  required
                  maxLength={32}
                  placeholder="Visible on your card"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="h-12 rounded-xl border-slate-700/80 bg-slate-900/70 px-4 text-base placeholder:text-slate-500 focus-visible:ring-sky-500/40"
                />
              </label>

              <fieldset className="flex flex-col gap-2">
                <legend className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Join as
                </legend>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setJoinRole("voter")}
                    className={
                      joinRole === "voter"
                        ? "rounded-xl border border-sky-500 bg-sky-500/15 px-3 py-2.5 text-sm font-semibold text-sky-700 dark:text-sky-300"
                        : "rounded-xl border border-slate-300 bg-white/80 px-3 py-2.5 text-sm font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300"
                    }
                  >
                    Voter
                  </button>
                  <button
                    type="button"
                    onClick={() => setJoinRole("spectator")}
                    className={
                      joinRole === "spectator"
                        ? "rounded-xl border border-sky-500 bg-sky-500/15 px-3 py-2.5 text-sm font-semibold text-sky-700 dark:text-sky-300"
                        : "rounded-xl border border-slate-300 bg-white/80 px-3 py-2.5 text-sm font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-300"
                    }
                  >
                    Spectator
                  </button>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {joinRole === "spectator"
                    ? "Watch the session without voting."
                    : "Vote with Fibonacci cards."}
                </p>
              </fieldset>

              <motion.button
                type="submit"
                disabled={joining}
                whileHover={!joining ? { scale: 1.02, y: -1 } : undefined}
                whileTap={!joining ? { scale: 0.97 } : undefined}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-sky-500 text-sm font-semibold text-slate-950 shadow-lg shadow-sky-500/25 transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {joining ? "Joining…" : "Join session"}
              </motion.button>
            </form>
          </div>
        </motion.div>

        {joining && <Loader fullscreen label="Joining session…" />}
      </main>
    );
  }

  return (
    <FloatingReactionsProvider>
      <RemoteReactionWatcher
        reactions={session.reactions}
        selfPlayerId={identity.playerId}
      />
      <main className="flex flex-1 flex-col gap-2">
      <div className="flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-50 sm:text-base">
            {session.name}
          </h1>
          <p className="text-[11px] text-slate-500 dark:text-slate-500">
            {isSpectator ? "Observing as" : "Voting as"}{" "}
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {identity.name}
            </span>
            {isHost && (
              <span className="ml-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-300">
                Host
              </span>
            )}
            {isSpectator && (
              <span className="ml-1.5 rounded-full border border-slate-400/30 bg-slate-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Observer
              </span>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            title={soundEnabled ? "Mute reveal sound" : "Enable reveal sound"}
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white/80 text-slate-600 transition-colors hover:border-sky-400 hover:text-sky-600 dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-sky-500/50 dark:hover:text-sky-300"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            disabled={leaving}
            onClick={handleLeave}
            className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-white/80 px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800 sm:px-4 sm:py-2"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">{leaving ? "Leaving…" : "Leave"}</span>
          </button>

          {confirmNewSession ? (
            <div className="flex items-center gap-1.5">
              <span className="hidden text-xs text-slate-500 dark:text-slate-400 sm:inline">
                Close this session?
              </span>
              <button
                type="button"
                disabled={creatingNew}
                onClick={handleCreateNewSession}
                className="rounded-lg border border-rose-400/60 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-100 dark:border-rose-500/60 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 sm:px-4 sm:py-2"
              >
                {creatingNew ? "Closing…" : "Yes"}
              </button>
              <button
                type="button"
                disabled={creatingNew}
                onClick={() => setConfirmNewSession(false)}
                className="rounded-lg border border-slate-300 bg-white/80 px-3 py-1.5 text-sm font-medium text-slate-600 dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-300 sm:px-4 sm:py-2"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmNewSession(true)}
              className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-white/80 px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-600 dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-sky-500/50 dark:hover:bg-sky-500/10 dark:hover:text-sky-300 sm:px-4 sm:py-2"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Create new session</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyLink}
            className="flex shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-white/80 px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:border-sky-400 hover:bg-sky-50 hover:text-sky-600 dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-sky-500/50 dark:hover:bg-sky-500/10 dark:hover:text-sky-300 sm:px-4 sm:py-2"
          >
            <LinkIcon className="h-4 w-4" />
            <span className="hidden sm:inline">{copyLabel}</span>
          </button>
        </div>
      </div>

      <PlayerGrid
        session={session}
        currentPlayerId={identity.playerId}
        peekVotes={peekVotes}
        centerContent={
          <SessionActions
            sessionId={id!}
            session={session}
            playerId={identity.playerId}
            isHost={isHost}
            isSpectator={isSpectator}
            compact
            playCountdownSound={playCountdownSound}
            onClose={() => {
              clearIdentity();
              router.replace("/");
            }}
          />
        }
      />

      {!isSpectator && (
        <div className="deck-sticky sticky bottom-0 -mx-4 shrink-0 border-t border-slate-200/80 bg-slate-50/95 px-4 pt-2 backdrop-blur-sm dark:border-slate-800/60 dark:bg-slate-950/95 sm:-mx-6 sm:px-6">
          <Deck
            selected={currentPlayer?.vote ?? optimisticVote ?? undefined}
            disabled={session.revealed}
            voting={voting}
            onSelect={handleVote}
          />
        </div>
      )}

      {(creatingNew || leaving) && (
        <Loader
          fullscreen
          label={leaving ? "Leaving session…" : "Closing session…"}
        />
      )}
    </main>
    </FloatingReactionsProvider>
  );
}

function RemoteReactionWatcher({
  reactions,
  selfPlayerId,
}: {
  reactions: Record<string, import("@/app/api/sessions/store").ReactionEmoji> | undefined;
  selfPlayerId: string;
}) {
  useRemoteReactionBursts(reactions, selfPlayerId);
  return null;
}
