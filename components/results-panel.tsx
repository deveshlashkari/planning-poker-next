"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import type { ReactionEmoji, Session } from "@/app/api/sessions/store";
import { useFloatingReactions } from "@/components/floating-reactions";
import { ReactionPicker } from "@/components/reaction-picker";
import { cn } from "@/lib/utils";
import { getVoteStats } from "@/lib/votes";
import { sendReaction } from "@/services/sessions";

/** Let the cards flip before the numbers come in */
const RESULTS_DELAY = 0.5;

function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  const motionValue = useMotionValue(0);
  const decimals = Number.isInteger(value) ? 0 : 1;
  const text = useTransform(motionValue, (v) => v.toFixed(decimals) + suffix);

  useEffect(() => {
    const controls = animate(motionValue, value, {
      duration: 0.9,
      delay: RESULTS_DELAY,
      ease: "easeOut",
    });
    return () => controls.stop();
  }, [motionValue, value]);

  return <motion.span>{text}</motion.span>;
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex w-20 flex-col items-center sm:w-24">
      <span className="text-2xl font-bold tabular-nums text-violet-700 dark:text-violet-300 sm:text-3xl">
        {children}
      </span>
      <span className="text-xs text-slate-500 dark:text-slate-400">{label}</span>
    </div>
  );
}

/** Takes the deck's place once the votes are revealed. */
export function ResultsPanel({
  sessionId,
  session,
  playerId,
}: {
  sessionId: string;
  session: Session;
  playerId: string;
}) {
  const { burst } = useFloatingReactions();
  const { total, counts, average, top, agreement, consensus } = getVoteStats(session);
  const highest = Math.max(1, ...counts.map((c) => c.count));

  async function handleReact(emoji: ReactionEmoji) {
    burst(emoji);
    try {
      await sendReaction(sessionId, playerId, emoji);
    } catch {
      // ignore
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      {total === 0 ? (
        <p className="py-6 text-sm text-slate-500 dark:text-slate-400">
          Nobody voted this round.
        </p>
      ) : (
        <>
          {consensus && (
            <motion.p
              initial={{ scale: 0, rotate: -6 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 14, delay: RESULTS_DELAY }}
              className="rounded-full bg-emerald-100 px-4 py-1 text-sm font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
            >
              🎉 Everyone agrees!
            </motion.p>
          )}
          <div className="flex w-full max-w-2xl items-end justify-center gap-2 sm:gap-6">
            <Stat label="Average">
              {average == null ? "–" : <CountUp value={Math.round(average * 10) / 10} />}
            </Stat>

            <ul className="flex min-w-0 items-end justify-center gap-1.5 sm:gap-3" aria-label="Votes per card">
              {counts.map(({ value, count }, i) => (
                <li
                  key={value}
                  aria-label={`${value}: ${count} ${count === 1 ? "vote" : "votes"}`}
                  className="flex flex-col items-center gap-1"
                >
                  <span className="text-[11px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
                    {count}
                  </span>
                  <motion.span
                    className={cn(
                      "w-6 origin-bottom rounded-md sm:w-9",
                      top.includes(value) ? "bg-violet-600" : "bg-violet-300 dark:bg-violet-500/40"
                    )}
                    style={{ height: 12 + (count / highest) * 44 }}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ type: "spring", stiffness: 220, damping: 16, delay: RESULTS_DELAY + i * 0.08 }}
                  />
                  <span className="text-sm font-bold tabular-nums">{value}</span>
                </li>
              ))}
            </ul>

            <Stat label="Agreement">
              <CountUp value={Math.round(agreement * 100)} suffix="%" />
            </Stat>
          </div>
        </>
      )}
      <ReactionPicker selected={session.reactions?.[playerId]} onSelect={handleReact} />
    </div>
  );
}
