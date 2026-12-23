"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { Session } from "@/app/api/sessions/store";
import { PlayerGrid } from "@/components/player-grid";
import { getVoteStats } from "@/lib/votes";

const PLAYERS = [
  { name: "Mila", vote: "5" },
  { name: "Omar", vote: "8" },
  { name: "Sofia", vote: "5" },
  { name: "Theo", vote: "5" },
  { name: "Yuki", vote: "3" },
  { name: "Lars", vote: "5" },
];
/** Seats vote in this order, so it doesn't look scripted */
const VOTE_ORDER = [1, 4, 0, 5, 2, 3];
const REVEAL_STEP = PLAYERS.length + 2;
const LAST_STEP = REVEAL_STEP + 5;
const STEP_MS = 850;

/** The real voting table, playing a pretend round on a loop. */
export function DemoTable() {
  const reducedMotion = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(
      () => setStep((s) => (reducedMotion ? REVEAL_STEP : s >= LAST_STEP ? 0 : s + 1)),
      STEP_MS
    );
    return () => clearInterval(timer);
  }, [reducedMotion]);

  const revealed = step >= REVEAL_STEP;
  const session: Session = {
    id: "demo",
    createdAt: 0,
    name: "Demo",
    revealed,
    deck: ["3", "5", "8"],
    hostId: "0",
    createdByName: null,
    players: PLAYERS.map(({ name, vote }, i) => {
      const hasVoted = step > VOTE_ORDER.indexOf(i);
      return {
        id: String(i),
        name,
        role: "voter",
        joinedAt: 0,
        hasVoted,
        vote: revealed ? vote : undefined,
      };
    }),
  };
  const votes = Math.min(step, PLAYERS.length);
  const stats = getVoteStats(session);
  const status = revealed
    ? `Average ${stats.average?.toFixed(1)}`
    : votes === PLAYERS.length
      ? "Everyone has voted!"
      : `${votes} of ${PLAYERS.length} voted`;

  return (
    <div
      role="img"
      aria-label="Example round: six teammates vote, then all cards flip at once and show an average of 5.2"
      className="pointer-events-none select-none"
    >
      <div aria-hidden>
        <PlayerGrid
          session={session}
          centerContent={
            <div className="relative flex h-20 items-center justify-center overflow-hidden rounded-2xl border-2 border-violet-200 bg-white dark:border-violet-500/30 dark:bg-slate-900">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={status}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.15 }}
                  className={
                    revealed
                      ? "text-xl font-bold text-violet-700 dark:text-violet-300"
                      : "text-sm font-medium text-slate-600 dark:text-slate-300"
                  }
                >
                  {status}
                </motion.p>
              </AnimatePresence>
              <motion.div
                className="absolute inset-x-0 bottom-0 h-1 origin-left bg-violet-500"
                initial={false}
                animate={{ scaleX: votes / PLAYERS.length }}
              />
            </div>
          }
        />
      </div>
    </div>
  );
}
