"use client";

import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { Check, Clock, Crown, Eye, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Player, Session } from "@/app/api/sessions/store";
import { PlayerAvatar } from "@/components/player-avatar";
import { cn } from "@/lib/utils";
import { hasVoted, isSpectator } from "@/lib/votes";
import { removePlayer } from "@/services/sessions";

/** Everyone in the room; people glide from "Waiting" to "Voted" as they vote. */
export function PlayerSidebar({
  sessionId,
  session,
  currentPlayerId,
}: {
  sessionId: string;
  session: Session;
  currentPlayerId: string;
}) {
  const isHost = session.hostId === currentPlayerId;
  const voters = session.players.filter((p) => !isSpectator(p));
  const groups: { title: string; icon: ReactNode; accent?: boolean; players: Player[] }[] = [
    {
      title: session.revealed ? "Didn't vote" : "Waiting",
      icon: <Clock className="h-4 w-4" />,
      players: voters.filter((p) => !hasVoted(p)),
    },
    {
      title: "Voted",
      icon: <Check className="h-4 w-4" />,
      accent: true,
      players: voters.filter(hasVoted),
    },
    {
      title: "Watching",
      icon: <Eye className="h-4 w-4" />,
      players: session.players.filter(isSpectator),
    },
  ];

  return (
    <aside
      aria-label="Players"
      className="hidden w-60 shrink-0 flex-col gap-5 overflow-y-auto overflow-x-hidden px-5 py-3 lg:flex"
    >
      <LayoutGroup>
        {groups
          .filter((group) => group.players.length > 0)
          .map((group) => (
            <motion.section key={group.title} layout="position">
              <h2
                className={cn(
                  "mb-2 flex items-center gap-2 text-sm font-semibold",
                  group.accent
                    ? "text-violet-600 dark:text-violet-400"
                    : "text-slate-500 dark:text-slate-400"
                )}
              >
                {group.title}
                {group.icon}
                <span className="ml-auto text-xs font-medium tabular-nums">
                  {group.players.length}
                </span>
              </h2>
              <ul className="flex flex-col gap-1.5">
                <AnimatePresence initial={false}>
                  {group.players.map((player) => (
                    <motion.li
                      key={player.id}
                      layoutId={`sidebar-${player.id}`}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                      className="relative flex items-center gap-2.5 overflow-hidden rounded-xl border border-slate-200 bg-white p-1 pr-3 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                    >
                      <PlayerAvatar
                        name={player.name}
                        avatar={player.avatar}
                        className={cn(
                          "h-8 w-8 rounded-lg border-2",
                          group.accent ? "border-violet-500" : "border-transparent"
                        )}
                      />
                      <span className="min-w-0 flex-1 truncate text-sm font-medium" title={player.name}>
                        {player.name}
                      </span>
                      {player.id === currentPlayerId && (
                        <span className="text-xs text-slate-500 dark:text-slate-400">You</span>
                      )}
                      {player.id === session.hostId && (
                        <Crown className="h-3.5 w-3.5 shrink-0 text-amber-500" aria-label="Host" />
                      )}
                      {session.revealed && player.vote != null && (
                        <span className="text-sm font-bold tabular-nums text-violet-600 dark:text-violet-400">
                          {player.vote}
                        </span>
                      )}
                      {isHost && player.id !== currentPlayerId && (
                        <RemoveButton
                          name={player.name}
                          onRemove={() => removePlayer(sessionId, currentPlayerId, player.id)}
                        />
                      )}
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </motion.section>
          ))}
      </LayoutGroup>
    </aside>
  );
}

/** Host only: a cross that asks for confirmation inside the player's row. */
function RemoveButton({ name, onRemove }: { name: string; onRemove: () => Promise<unknown> }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleRemove() {
    if (pending) return;
    setPending(true);
    try {
      await onRemove();
    } catch {
      // Still in the list, so the host can try again
    } finally {
      setPending(false);
      setConfirming(false);
    }
  }

  if (!confirming) {
    return (
      <button
        type="button"
        aria-label={`Remove ${name}`}
        title={`Remove ${name}`}
        onClick={() => setConfirming(true)}
        className="-mr-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:text-slate-500 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    );
  }

  return (
    <motion.div
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 36 }}
      onKeyDown={(e) => e.key === "Escape" && setConfirming(false)}
      className="absolute inset-0 flex items-center gap-1.5 bg-white p-1 dark:bg-slate-900"
    >
      <button
        type="button"
        autoFocus
        disabled={pending}
        aria-label={`Confirm removing ${name}`}
        onClick={handleRemove}
        className="h-full min-w-0 flex-1 truncate rounded-lg bg-rose-600 px-2 text-xs font-semibold text-white transition-colors hover:bg-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:opacity-60"
      >
        {pending ? "Removing…" : `Remove ${name.split(" ")[0]}`}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => setConfirming(false)}
        className="h-full rounded-lg px-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-slate-300 dark:hover:bg-slate-800"
      >
        Cancel
      </button>
    </motion.div>
  );
}
