"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader } from "@/components/ui/loader";
import { VoteSummary } from "@/components/vote-summary";
import { ReactionPicker } from "@/components/reaction-picker";
import { useFloatingReactions } from "@/components/floating-reactions";
import type { ReactionEmoji, Session } from "@/app/api/sessions/store";
import {
  revealCards,
  resetRound,
  closeSession,
  transferHost,
  claimHost,
  sendReaction,
} from "@/services/sessions";

type SessionActionsProps = {
  sessionId: string;
  session: Session;
  playerId: string;
  isHost: boolean;
  isSpectator: boolean;
  compact?: boolean;
  onClose?: () => void;
  /** Played on each countdown digit when sound is enabled */
  playCountdownSound?: () => void;
};

const COUNTDOWN_DIGITS = [3, 2, 1] as const;
const DIGIT_HOLD_MS = 700;
const DIGIT_EXIT_MS = 180;

export function SessionActions({
  sessionId,
  session,
  playerId,
  isHost,
  isSpectator,
  compact = false,
  onClose,
  playCountdownSound,
}: SessionActionsProps) {
  const [pending, setPending] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [countdownDigit, setCountdownDigit] = useState<number | null>(null);
  const { burst } = useFloatingReactions();

  const participants = session.players.length;
  const voters = session.players.filter((p) => (p.role ?? "voter") === "voter");
  const votes = voters.filter((p) => p.vote != null).length;
  const hostMissing =
    !session.hostId || !session.players.some((p) => p.id === session.hostId);
  const canClaim = !isSpectator && hostMissing;

  async function handleReveal() {
    if (pending || countdownDigit != null) return;
    // Start digit immediately so the pending loader doesn't flash first
    setCountdownDigit(COUNTDOWN_DIGITS[0]);
    playCountdownSound?.();
    setPending(true);
    try {
      // Skip the first digit — already shown + sounded above
      for (const digit of COUNTDOWN_DIGITS.slice(1)) {
        await new Promise((resolve) =>
          setTimeout(resolve, DIGIT_HOLD_MS + DIGIT_EXIT_MS)
        );
        setCountdownDigit(digit);
        playCountdownSound?.();
      }
      await new Promise((resolve) =>
        setTimeout(resolve, DIGIT_HOLD_MS + DIGIT_EXIT_MS)
      );
      setCountdownDigit(null);
      await revealCards(sessionId);
    } finally {
      setPending(false);
      setCountdownDigit(null);
    }
  }

  async function handleReset() {
    if (pending) return;
    setPending(true);
    try {
      await resetRound(sessionId);
    } finally {
      setPending(false);
    }
  }

  async function handleClose() {
    if (pending) return;
    setPending(true);
    try {
      await closeSession(sessionId);
      onClose?.();
    } finally {
      setPending(false);
      setConfirmClose(false);
    }
  }

  async function handleTransfer(toPlayerId: string) {
    if (pending) return;
    setPending(true);
    try {
      await transferHost(sessionId, playerId, toPlayerId);
      setShowTransfer(false);
    } finally {
      setPending(false);
    }
  }

  async function handleClaim() {
    if (pending) return;
    setPending(true);
    try {
      await claimHost(sessionId, playerId);
    } finally {
      setPending(false);
    }
  }

  async function handleReact(emoji: ReactionEmoji) {
    burst(emoji);
    try {
      await sendReaction(sessionId, playerId, emoji);
    } catch {
      // ignore
    }
  }

  const countdownOverlay =
    typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {countdownDigit != null && (
              <motion.div
                key="countdown-overlay"
                className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <AnimatePresence mode="wait">
                  <motion.span
                    key={countdownDigit}
                    className="select-none text-[min(40vw,12rem)] font-bold leading-none text-sky-400 drop-shadow-[0_0_40px_rgba(14,165,233,0.45)]"
                    initial={{ opacity: 0, scale: 2.2 }}
                    animate={{
                      opacity: 1,
                      scale: 0.6,
                      transition: {
                        duration: DIGIT_HOLD_MS / 1000,
                        ease: [0.16, 1, 0.3, 1],
                      },
                    }}
                    exit={{
                      opacity: 0,
                      scale: 0.4,
                      transition: {
                        duration: DIGIT_EXIT_MS / 1000,
                        ease: "easeIn",
                      },
                    }}
                  >
                    {countdownDigit}
                  </motion.span>
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )
      : null;

  const postRevealExtras = session.revealed ? (
    <div className="mt-3 w-full space-y-3 border-t border-slate-200 pt-3 dark:border-slate-800/60">
      <VoteSummary session={session} />
      <ReactionPicker
        selected={session.reactions?.[playerId]}
        disabled={pending}
        onSelect={handleReact}
      />
    </div>
  ) : null;

  if (compact) {
    return (
      <>
        {countdownOverlay}
        {pending && countdownDigit == null && (
          <Loader fullscreen label="Updating session…" />
        )}
        <motion.div
          className="flex w-full flex-col items-center justify-center gap-4"
          initial={{ opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          {isHost ? (
            <>
              <div className="flex w-full flex-col items-center gap-1 text-center">
                <div className="text-xs font-medium uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                  Host controls
                </div>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={session.revealed ? "revealed" : "voting"}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.18 }}
                    className="text-sm font-semibold text-slate-900 dark:text-slate-50"
                  >
                    {session.revealed
                      ? "Cards are revealed"
                      : `${votes}/${voters.length} voted`}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="flex min-h-11 w-full items-center justify-center">
                <AnimatePresence mode="wait">
                  {session.revealed ? (
                    <motion.div
                      key="new-round"
                      className="w-full"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Button
                        type="button"
                        variant="default"
                        size="lg"
                        className="w-full"
                        disabled={pending || countdownDigit != null}
                        onClick={handleReset}
                      >
                        New round
                      </Button>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="reveal"
                      className="w-full"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Button
                        type="button"
                        variant="default"
                        size="lg"
                        className="w-full"
                        disabled={pending || countdownDigit != null}
                        onClick={handleReveal}
                      >
                        Reveal cards
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {postRevealExtras}

              {/* Transfer host */}
              <div className="w-full border-t border-slate-200 pt-3 dark:border-slate-800/60">
                <AnimatePresence mode="wait">
                  {showTransfer ? (
                    <motion.div
                      key="transfer"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="flex flex-col items-center gap-2"
                    >
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Transfer host to
                      </p>
                      <div className="flex max-h-28 w-full flex-col gap-1 overflow-y-auto">
                        {voters
                          .filter((p) => p.id !== playerId)
                          .map((p) => (
                            <Button
                              key={p.id}
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={pending}
                              onClick={() => handleTransfer(p.id)}
                            >
                              {p.name}
                            </Button>
                          ))}
                        {voters.filter((p) => p.id !== playerId).length === 0 && (
                          <p className="text-center text-xs text-slate-400">
                            No other voters
                          </p>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowTransfer(false)}
                      >
                        Cancel
                      </Button>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="transfer-idle"
                      className="flex justify-center"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={pending}
                        onClick={() => setShowTransfer(true)}
                      >
                        Transfer host
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <div className="w-full border-t border-slate-200 pt-3 dark:border-slate-800/60">
                <AnimatePresence mode="wait">
                  {confirmClose ? (
                    <motion.div
                      key="confirm"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.15 }}
                      className="flex flex-col items-center gap-2"
                    >
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        This will delete the session for everyone.
                      </p>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="border-rose-400/60 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-500/60 dark:bg-rose-500/10 dark:text-rose-300"
                          disabled={pending}
                          onClick={handleClose}
                        >
                          {pending ? "Closing…" : "Yes, close it"}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={pending}
                          onClick={() => setConfirmClose(false)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="idle"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      className="flex justify-center"
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:text-rose-400 dark:hover:bg-rose-500/10"
                        disabled={pending}
                        onClick={() => setConfirmClose(true)}
                      >
                        Close session
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <div className="flex w-full flex-col items-center gap-3 text-center">
              <Badge>{isSpectator ? "Observing" : "Waiting for host"}</Badge>
              {session.revealed ? (
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                  Cards revealed
                </div>
              ) : (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {votes}/{voters.length} voted · {participants} in room
                </div>
              )}
              {canClaim && (
                <Button
                  type="button"
                  variant="subtle"
                  size="sm"
                  disabled={pending}
                  onClick={handleClaim}
                >
                  Claim host
                </Button>
              )}
              {postRevealExtras}
            </div>
          )}
        </motion.div>
      </>
    );
  }

  // Non-compact fallback (rarely used)
  return (
    <>
      {countdownOverlay}
      {pending && countdownDigit == null && (
        <Loader fullscreen label="Updating session…" />
      )}
      <motion.div
        className="mt-4 flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white/80 p-3 dark:border-slate-800/90 dark:bg-slate-950/80"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
      >
        {isHost ? (
          <div className="flex flex-wrap gap-2">
            {!session.revealed ? (
              <Button disabled={pending} onClick={handleReveal}>
                Reveal cards
              </Button>
            ) : (
              <Button disabled={pending} onClick={handleReset}>
                New round
              </Button>
            )}
          </div>
        ) : (
          <Badge>Waiting for host</Badge>
        )}
        {postRevealExtras}
      </motion.div>
    </>
  );
}
