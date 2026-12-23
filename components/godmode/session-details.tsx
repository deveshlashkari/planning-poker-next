"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Crown, ExternalLink, Eye, RefreshCw, X } from "lucide-react";
import type { RoundRecord, SessionDetails } from "@/app/api/sessions/store";
import { PlayerAvatar } from "@/components/player-avatar";
import { Loader } from "@/components/ui/loader";
import { cn } from "@/lib/utils";
import { getVoteStats } from "@/lib/votes";

const iconButton =
  "flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white";

/** Time of day, with the date when it wasn't today */
function time(ts: number) {
  const date = new Date(ts);
  const clock = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  if (date.toDateString() === new Date().toDateString()) return clock;
  return `${date.toLocaleDateString([], { day: "numeric", month: "short" })}, ${clock}`;
}

const formatAverage = (n: number | null) =>
  n == null ? "–" : String(Math.round(n * 10) / 10);

function roundStats(round: RoundRecord, deck: string[]) {
  return getVoteStats({
    deck,
    players: round.votes.map((v) => ({ role: "voter", vote: v.value ?? undefined })),
  });
}

function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div>
      <p className="text-2xl font-bold tabular-nums text-violet-700 dark:text-violet-300">{value}</p>
      <p className="text-xs text-slate-600 dark:text-slate-400">{label}</p>
    </div>
  );
}

function Round({ number, round, deck }: { number: number; round: RoundRecord; deck: string[] }) {
  const { average, agreement, consensus, counts, top } = roundStats(round, deck);
  const highest = Math.max(1, ...counts.map((c) => c.count));

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h4 className="font-semibold">Round {number}</h4>
          <p className="text-xs text-slate-600 dark:text-slate-400">Revealed at {time(round.revealedAt)}</p>
          {consensus && (
            <p className="mt-2 w-fit rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
              Everyone agreed
            </p>
          )}
        </div>
        <div className="flex gap-5 text-right">
          <Stat value={formatAverage(average)} label="Average" />
          <Stat value={`${Math.round(agreement * 100)}%`} label="Agreement" />
        </div>
      </div>

      <ul className="mt-4 flex flex-col gap-1.5" aria-label="Votes per card">
        {counts.map(({ value, count }) => (
          <li key={value} className="flex items-center gap-3 text-sm">
            <span className="w-8 shrink-0 text-right font-bold tabular-nums">{value}</span>
            <span
              className={cn(
                "h-2.5 rounded-full",
                top.includes(value) ? "bg-violet-600" : "bg-violet-300 dark:bg-violet-500/50"
              )}
              style={{ width: `${(count / highest) * 60}%` }}
            />
            <span className="text-xs tabular-nums text-slate-600 dark:text-slate-400">{count}</span>
          </li>
        ))}
      </ul>

      <ul className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
        {round.votes.map((v) => (
          <li
            key={v.playerId}
            className="flex max-w-full items-center gap-1.5 rounded-full bg-slate-100 py-0.5 pl-0.5 pr-2.5 text-xs dark:bg-slate-800"
          >
            <PlayerAvatar name={v.name} avatar={v.avatar} className="h-6 w-6" />
            <span className="truncate">{v.name}</span>
            {v.value == null ? (
              <span className="shrink-0 text-slate-500 dark:text-slate-400">no vote</span>
            ) : (
              <span className="font-bold text-violet-700 dark:text-violet-300">{v.value}</span>
            )}
          </li>
        ))}
      </ul>
    </li>
  );
}

function Body({ session }: { session: SessionDetails }) {
  const { rounds, people, deck } = session;
  const stats = rounds.map((r) => roundStats(r, deck));
  const agreement = stats.length
    ? Math.round((stats.reduce((sum, s) => sum + s.agreement, 0) / stats.length) * 100)
    : null;
  const voters = people.filter((p) => p.here && p.role === "voter");
  const voted = voters.filter((p) => p.hasVoted).length;

  return (
    <div className="flex flex-col gap-8">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat value={people.length} label="People joined" />
        <Stat value={rounds.length} label="Rounds" />
        <Stat value={stats.filter((s) => s.consensus).length} label="Full agreement" />
        <Stat value={agreement == null ? "–" : `${agreement}%`} label="Average agreement" />
      </div>

      <section>
        <h3 className="mb-3 text-lg font-semibold">People</h3>
        {people.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-400">Nobody has joined yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {people.map((p) => (
              <li key={p.id} className="flex items-center gap-3 px-3 py-2.5">
                <PlayerAvatar
                  name={p.name}
                  avatar={p.avatar}
                  className={cn("h-9 w-9", !p.here && "opacity-50 grayscale")}
                />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-sm font-medium">
                    <span className="truncate">{p.name}</span>
                    {p.id === session.hostId && (
                      <Crown className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-label="Host" />
                    )}
                    {p.role === "spectator" && (
                      <Eye className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-300" aria-label="Spectator" />
                    )}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Joined {time(p.joinedAt)}</p>
                </div>
                <span
                  className={cn(
                    "shrink-0 text-xs font-medium",
                    p.here ? "text-emerald-700 dark:text-emerald-300" : "text-slate-600 dark:text-slate-400"
                  )}
                >
                  {p.here
                    ? "In the room"
                    : `${p.removed ? "Removed" : "Left"}${p.leftAt ? ` ${time(p.leftAt)}` : ""}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="mb-3 text-lg font-semibold">Rounds</h3>
        <ul className="flex flex-col gap-3">
          {!session.revealed && voters.length > 0 && (
            <li className="rounded-2xl border-2 border-dashed border-violet-300 p-4 text-sm dark:border-violet-500/40">
              <span className="font-semibold">Voting now:</span> {voted} of {voters.length} voted. The
              result appears here after the reveal.
            </li>
          )}
          {rounds
            .map((round, i) => <Round key={round.revealedAt} number={i + 1} round={round} deck={deck} />)
            .reverse()}
        </ul>
        {rounds.length === 0 && (
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
            {session.roundCount == null
              ? "This session started before round history was recorded, so earlier rounds can't be shown."
              : "No rounds have been revealed yet."}
          </p>
        )}
      </section>
    </div>
  );
}

/** Slides in from the right with everything recorded about one session. */
export function SessionDetailsPanel({
  sessionId,
  onClose,
  onUnauthorized,
}: {
  sessionId: string;
  onClose: () => void;
  onUnauthorized: () => void;
}) {
  const [session, setSession] = useState<SessionDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/sessions/${sessionId}`, {
        credentials: "include",
        cache: "no-store",
      });
      if (res.status === 401) return onUnauthorized();
      if (res.status === 404) {
        setError("This session no longer exists.");
        return;
      }
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { session: SessionDetails };
      setSession(data.session);
      setError(null);
    } catch {
      setError("Could not load this session. Try refreshing.");
    }
  }, [sessionId, onUnauthorized]);

  useEffect(() => {
    const timer = setTimeout(load);
    return () => clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40">
      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-950/40"
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={session ? `Details of ${session.name}` : "Session details"}
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 320, damping: 36 }}
        className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col bg-slate-50 shadow-2xl dark:bg-slate-950"
      >
        <header className="flex items-start gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0 flex-1">
            <h2 className="line-clamp-2 break-words text-xl font-bold">{session?.name ?? "Session"}</h2>
            {session && (
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                {session.createdByName ? `Started by ${session.createdByName}, ` : ""}
                {new Date(session.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
              </p>
            )}
          </div>
          <button
            type="button"
            aria-label="Refresh details"
            title="Refresh details"
            disabled={refreshing}
            onClick={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
            className={iconButton}
          >
            <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
          </button>
          <a
            href={`/session/${sessionId}`}
            target="_blank"
            rel="noreferrer"
            aria-label="Open the room"
            title="Open the room"
            className={iconButton}
          >
            <ExternalLink className="h-4 w-4" />
          </a>
          <button type="button" autoFocus aria-label="Close details" onClick={onClose} className={iconButton}>
            <X className="h-5 w-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-6">
          {error ? (
            <p className="py-16 text-center text-sm text-rose-600 dark:text-rose-400">{error}</p>
          ) : session ? (
            <Body session={session} />
          ) : (
            <div className="flex justify-center py-24">
              <Loader label="Loading details…" size={80} />
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
