"use client";

import type { Session } from "@/app/api/sessions/store";
import { computeVoteStats } from "@/lib/vote-stats";
import { cn } from "@/lib/utils";

type VoteSummaryProps = {
  session: Session;
  className?: string;
};

export function VoteSummary({ session, className }: VoteSummaryProps) {
  if (!session.revealed) return null;

  const votes = session.players
    .filter((p) => (p.role ?? "voter") === "voter")
    .map((p) => p.vote);

  const stats = computeVoteStats(votes, session.deck);
  if (stats.totalVotes === 0) {
    return (
      <div className={cn("w-full text-center text-xs text-slate-500", className)}>
        No votes to summarize
      </div>
    );
  }

  const maxCount = Math.max(...stats.distribution.map((d) => d.count), 1);
  const modeLabel =
    stats.mode == null
      ? "—"
      : stats.mode.length > 1
        ? stats.mode.join(", ")
        : stats.mode[0];

  return (
    <div className={cn("w-full space-y-3", className)}>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-slate-100/80 px-2 py-2 dark:bg-slate-800/60">
          <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Avg
          </div>
          <div className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {stats.average ?? "—"}
          </div>
        </div>
        <div className="rounded-xl bg-slate-100/80 px-2 py-2 dark:bg-slate-800/60">
          <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Median
          </div>
          <div className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {stats.median ?? "—"}
          </div>
        </div>
        <div className="rounded-xl bg-slate-100/80 px-2 py-2 dark:bg-slate-800/60">
          <div className="text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Mode
          </div>
          <div className="text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {modeLabel}
          </div>
        </div>
      </div>

      <div className="flex items-end justify-center gap-1.5 pt-1">
        {stats.distribution.map(({ value, count }) => (
          <div key={value} className="flex w-7 flex-col items-center gap-1 sm:w-8">
            <span className="text-[10px] font-medium tabular-nums text-slate-500 dark:text-slate-400">
              {count}
            </span>
            <div
              className="w-full rounded-t-md bg-sky-500/90 dark:bg-sky-400"
              style={{
                height: `${Math.max(6, Math.round((count / maxCount) * 56))}px`,
              }}
              title={`${value}: ${count}`}
            />
            <span className="text-[10px] font-semibold text-slate-700 dark:text-slate-200">
              {value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
