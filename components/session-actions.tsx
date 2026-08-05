"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader } from "@/components/ui/loader";
import type { Session } from "@/app/api/sessions/store";
import { revealCards, resetRound, closeSession } from "@/services/sessions";

type SessionActionsProps = {
  sessionId: string;
  session: Session;
  isHost: boolean;
  compact?: boolean;
  onClose?: () => void;
};

const COUNTDOWN_DIGITS = [3, 2, 1] as const;
/** How long each digit stays on screen (scale animation). */
const DIGIT_HOLD_MS = 700;
/** Short exit so the next digit isn't skipped under AnimatePresence mode="wait". */
const DIGIT_EXIT_MS = 180;

export function SessionActions({
  sessionId,
  session,
  isHost,
  compact = false,
  onClose,
}: SessionActionsProps) {
  const [pending, setPending] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [countdownDigit, setCountdownDigit] = useState<number | null>(null);

  const participants = session.players.length;
  const votes = session.players.filter((p) => p.vote != null).length;

  async function runCountdownThenReveal() {
    for (const digit of COUNTDOWN_DIGITS) {
      setCountdownDigit(digit);
      // Hold for the zoom animation, then allow exit to finish before next digit
      await new Promise((resolve) =>
        setTimeout(resolve, DIGIT_HOLD_MS + DIGIT_EXIT_MS)
      );
    }
    setCountdownDigit(null);
    await revealCards(sessionId);
  }

  async function handleReveal() {
    if (pending || countdownDigit != null) return;
    // Start countdown immediately so the pending fullscreen loader doesn't flash first
    setCountdownDigit(COUNTDOWN_DIGITS[0]);
    setPending(true);
    try {
      await runCountdownThenReveal();
    } finally {
      setPending(false);
      setCountdownDigit(null);
    }
  }

  async function handleReset() {
    if (pending) return;
    setPending(true);
    try { await resetRound(sessionId); } finally { setPending(false); }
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
                      transition: { duration: DIGIT_EXIT_MS / 1000, ease: "easeIn" },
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
                      : `${votes}/${participants} voted`}
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="flex w-full min-h-11 items-center justify-center">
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
                          className="border-rose-400/60 bg-rose-50 text-rose-600 hover:bg-rose-100 hover:text-rose-700 dark:border-rose-500/60 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 dark:hover:text-rose-200"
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
                      transition={{ duration: 0.15 }}
                      className="flex justify-center"
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:text-rose-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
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
            <div className="flex flex-col items-center gap-2 text-center">
              <Badge>Waiting for host</Badge>
              {session.revealed ? (
                <div className="text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                  Cards revealed
                </div>
              ) : (
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {votes}/{participants} voted
                </div>
              )}
            </div>
          )}
        </motion.div>
      </>
    );
  }

  // Full status bar (non-compact)
  return (
    <>
      {countdownOverlay}
      {pending && countdownDigit == null && (
        <Loader fullscreen label="Updating session…" />
      )}
      <motion.div
        className="mt-4 flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white/80 p-3 shadow-sm backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between dark:border-slate-800/90 dark:bg-slate-950/80 dark:shadow-inner dark:shadow-slate-950/80"
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <div className="flex items-center gap-3">
          <Badge className="hidden sm:inline-flex">Live session</Badge>
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
            <span>{participants} {participants === 1 ? "participant" : "participants"}</span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span>{votes}/{participants} voted</span>
            {session.revealed && (
              <>
                <span className="text-slate-300 dark:text-slate-600">•</span>
                <span className="text-emerald-600 dark:text-emerald-300">Cards revealed</span>
              </>
            )}
          </div>
        </div>

        {isHost && (
          <div className="flex flex-wrap items-center gap-2">
            <AnimatePresence mode="wait">
              {session.revealed ? (
                <motion.div
                  key="new-round"
                  initial={{ opacity: 0, x: 6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  <Button
                    type="button"
                    variant="default"
                    size="default"
                    disabled={pending || countdownDigit != null}
                    onClick={handleReset}
                  >
                    New round
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  key="reveal"
                  initial={{ opacity: 0, x: 6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                  transition={{ duration: 0.18 }}
                >
                  <Button
                    type="button"
                    variant="default"
                    size="default"
                    disabled={pending || countdownDigit != null}
                    onClick={handleReveal}
                  >
                    Reveal cards
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>

            <AnimatePresence mode="wait">
              {confirmClose ? (
                <motion.div
                  key="confirm"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ duration: 0.15 }}
                  className="flex items-center gap-1.5"
                >
                  <span className="text-xs text-slate-500 dark:text-slate-400">Sure?</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="border-rose-400/60 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-500/60 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20 dark:hover:text-rose-200"
                    disabled={pending}
                    onClick={handleClose}
                  >
                    {pending ? "Closing…" : "Yes, close"}
                  </Button>
                  <Button type="button" variant="ghost" size="sm" disabled={pending} onClick={() => setConfirmClose(false)}>
                    Cancel
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  key="idle"
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  transition={{ duration: 0.15 }}
                >
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-rose-500 hover:bg-rose-50 hover:text-rose-600 dark:text-rose-400 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                    disabled={pending}
                    onClick={() => setConfirmClose(true)}
                  >
                    Close session
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </motion.div>
    </>
  );
}
