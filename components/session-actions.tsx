"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import type { Session } from "@/app/api/sessions/store";
import { revealCards, resetRound, claimHost } from "@/services/sessions";
import { cn } from "@/lib/utils";
import { hasVoted, isSpectator as isSpectatorPlayer } from "@/lib/votes";

type SessionActionsProps = {
  sessionId: string;
  session: Session;
  playerId: string;
  isHost: boolean;
  isSpectator: boolean;
  /** Played on each countdown digit when sound is enabled */
  playCountdownSound?: (digit: number) => void;
};

const COUNTDOWN_DIGITS = [3, 2, 1] as const;
const DIGIT_HOLD_MS = 700;
const DIGIT_EXIT_MS = 180;

/** Centre of the table: voting progress plus the host's reveal / new round button. */
export function SessionActions({
  sessionId,
  session,
  playerId,
  isHost,
  isSpectator,
  playCountdownSound,
}: SessionActionsProps) {
  const [pending, setPending] = useState(false);
  const [countdownDigit, setCountdownDigit] = useState<number | null>(null);

  const voters = session.players.filter((p) => !isSpectatorPlayer(p));
  const votes = voters.filter(hasVoted).length;
  const everyoneVoted = voters.length > 0 && votes === voters.length;
  const ready = everyoneVoted && !session.revealed;
  const hostMissing =
    !session.hostId || !session.players.some((p) => p.id === session.hostId);
  const canClaim = !isSpectator && hostMissing;

  async function handleReveal() {
    if (pending || countdownDigit != null) return;
    setCountdownDigit(COUNTDOWN_DIGITS[0]);
    playCountdownSound?.(COUNTDOWN_DIGITS[0]);
    setPending(true);
    try {
      // Skip the first digit — already shown + sounded above
      for (const digit of COUNTDOWN_DIGITS.slice(1)) {
        await new Promise((resolve) =>
          setTimeout(resolve, DIGIT_HOLD_MS + DIGIT_EXIT_MS)
        );
        setCountdownDigit(digit);
        playCountdownSound?.(digit);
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

  async function run(action: () => Promise<unknown>) {
    if (pending) return;
    setPending(true);
    try {
      await action();
    } finally {
      setPending(false);
    }
  }

  const countdownOverlay =
    typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {countdownDigit != null && (
              <motion.div
                key="countdown-overlay"
                className="fixed inset-0 z-50 flex items-center justify-center bg-violet-950/60 backdrop-blur-sm"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <AnimatePresence mode="wait">
                  <motion.span
                    key={countdownDigit}
                    className="select-none text-[min(40vw,12rem)] font-bold leading-none text-white drop-shadow-[0_0_40px_rgba(167,139,250,0.8)]"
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

  const status = session.revealed
    ? "Votes revealed"
    : ready
      ? "Everyone has voted!"
      : `${votes} of ${voters.length} voted`;

  return (
    <>
      {countdownOverlay}
      <div
        className={cn(
          "relative flex min-h-28 flex-col items-center justify-center gap-2.5 overflow-hidden rounded-2xl border-2 bg-white px-5 py-4 text-center transition-colors dark:bg-slate-900",
          ready
            ? "table-ready border-violet-500"
            : "border-violet-200 dark:border-violet-500/30"
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={status}
            role="status"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            {status}
          </motion.p>
        </AnimatePresence>

        {isHost ? (
          <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.95 }}>
            <Button
              type="button"
              size="lg"
              variant={ready || session.revealed ? "default" : "outline"}
              disabled={pending}
              onClick={
                session.revealed
                  ? () => run(() => resetRound(sessionId))
                  : handleReveal
              }
            >
              {session.revealed ? "Start new round" : "Reveal votes"}
            </Button>
          </motion.div>
        ) : canClaim ? (
          <Button
            type="button"
            size="sm"
            disabled={pending}
            onClick={() => run(() => claimHost(sessionId, playerId))}
          >
            No host here. Become host
          </Button>
        ) : (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {session.revealed
              ? "The host will start the next round"
              : "The host will reveal the votes"}
          </p>
        )}

        {/* Progress along the table edge */}
        <motion.div
          aria-hidden
          className="absolute inset-x-0 bottom-0 h-1 origin-left bg-violet-500"
          initial={false}
          animate={{ scaleX: voters.length ? votes / voters.length : 0 }}
          transition={{ type: "spring", stiffness: 160, damping: 22 }}
        />
      </div>
    </>
  );
}
