'use client';

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { Loader } from "@/components/ui/loader";
import { Deck } from "@/components/deck";
import { JoinScreen } from "@/components/join-screen";
import { PlayerGrid } from "@/components/player-grid";
import { PlayerSidebar } from "@/components/player-sidebar";
import { ResultsPanel } from "@/components/results-panel";
import { RoomHeader } from "@/components/room-header";
import { SessionActions } from "@/components/session-actions";
import { SessionNotFound } from "@/components/session-not-found";
import { useSession } from "@/hooks/useSession";
import { useIdentity } from "@/hooks/useIdentity";
import { useConfetti } from "@/hooks/useConfetti";
import { useRevealSound } from "@/hooks/useRevealSound";
import {
  FloatingReactionsProvider,
  useRemoteReactionBursts,
} from "@/components/floating-reactions";
import type { PlayerRole } from "@/app/api/sessions/store";
import { getVoteStats } from "@/lib/votes";
import {
  joinSession,
  castVote,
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
  const [copied, setCopied] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [voting, setVoting] = useState(false);
  const [optimisticVote, setOptimisticVote] = useState<string | null>(null);
  /** Prevents flashing the join form when identity is cleared on leave/kick */
  const exitingRef = useRef(false);
  /** Only treat removal as a kick after we've been seen in the players list once */
  const wasPresentRef = useRef(false);
  /** Joined in this tab, so our seat may take a moment to show up in the live data */
  const justJoinedRef = useRef(false);

  const { fire: fireConfetti } = useConfetti();
  const { soundEnabled, setSoundEnabled, playRevealSound, playCountdownSound } =
    useRevealSound();
  const prevRevealed = useRef<boolean | undefined>(undefined);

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
      playRevealSound(getVoteStats(session).consensus);
    }
    prevRevealed.current = session.revealed;
  }, [session, session?.revealed, fireConfetti, playRevealSound]);

  // If the host removed us or we left from another tab, go home
  useEffect(() => {
    if (!session || !identity || exitingRef.current) return;
    const stillHere = session.players.some((p) => p.id === identity.playerId);
    if (stillHere) {
      wasPresentRef.current = true;
      return;
    }
    if (!wasPresentRef.current) {
      // Saved seat from an earlier visit is gone: ask to join again
      if (!justJoinedRef.current) clearIdentity();
      return;
    }
    exitingRef.current = true;
    clearIdentity();
    router.replace("/");
  }, [session, identity, clearIdentity, router]);

  async function handleJoin(name: string, role: PlayerRole, avatar?: string) {
    if (!id || joining) return;
    setJoining(true);
    try {
      const asHost = urlWantsHost && role === "voter";
      const { player, sessionId } = await joinSession(id, name, {
        role,
        asHost,
        avatar,
      });
      justJoinedRef.current = true;
      saveIdentity({
        sessionId,
        playerId: player.id,
        name: player.name,
        isHost: asHost,
      });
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
        setCopied(true);
        setTimeout(() => setCopied(false), 1600);
      })
      .catch(() => {});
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
      <JoinScreen
        session={session}
        joining={joining}
        onJoin={handleJoin}
        copied={copied}
        onCopyLink={handleCopyLink}
      />
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <FloatingReactionsProvider>
        <RemoteReactionWatcher
          reactions={session.reactions}
          selfPlayerId={identity.playerId}
        />
        <main className="flex h-dvh flex-col overflow-hidden">
          <RoomHeader
            sessionId={id}
            session={session}
            playerId={identity.playerId}
            playerName={identity.name}
            playerAvatar={currentPlayer?.avatar}
            isHost={isHost}
            soundEnabled={soundEnabled}
            onToggleSound={() => setSoundEnabled(!soundEnabled)}
            copied={copied}
            onInvite={handleCopyLink}
            onLeave={handleLeave}
            onClosed={() => {
              clearIdentity();
              router.replace("/");
            }}
          />

          <div className="flex min-h-0 flex-1">
            <PlayerSidebar
              sessionId={id}
              session={session}
              currentPlayerId={identity.playerId}
            />

            <div className="flex min-w-0 flex-1 flex-col">
              {/* Scrolls on its own, so players are never hidden behind the deck */}
              <div className="flex min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
                <div className="m-auto w-full px-3 py-4">
                  <PlayerGrid
                    session={session}
                    currentPlayerId={identity.playerId}
                    centerContent={
                      <SessionActions
                        sessionId={id}
                        session={session}
                        playerId={identity.playerId}
                        isHost={isHost}
                        isSpectator={isSpectator}
                        playCountdownSound={playCountdownSound}
                      />
                    }
                  />
                </div>
              </div>

              <div className="safe-bottom shrink-0 px-3 pt-3">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={session.revealed ? "results" : "deck"}
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 40 }}
                    transition={{ duration: 0.22 }}
                  >
                    {session.revealed ? (
                      <ResultsPanel
                        sessionId={id}
                        session={session}
                        playerId={identity.playerId}
                      />
                    ) : isSpectator ? (
                      <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                        👀 You&apos;re watching this round
                      </p>
                    ) : (
                      <Deck
                        selected={optimisticVote ?? undefined}
                        voting={voting}
                        onSelect={handleVote}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Balances the sidebar so the table stays centred */}
            <div className="hidden w-60 shrink-0 xl:block" />
          </div>

          {leaving && <Loader fullscreen label="Leaving session…" />}
        </main>
      </FloatingReactionsProvider>
    </MotionConfig>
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
