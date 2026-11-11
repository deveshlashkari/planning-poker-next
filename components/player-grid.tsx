"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { ReactNode } from "react";
import type { Player, ReactionEmoji, Session } from "@/app/api/sessions/store";
import { reactionGlyph } from "@/components/reaction-picker";
import { cn } from "@/lib/utils";

type PlayerGridProps = {
  session: Session;
  currentPlayerId?: string;
  centerContent?: ReactNode;
  /** Admin-only: unrevealed votes keyed by playerId (translucent preview). */
  peekVotes?: Record<string, string>;
};

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}

type SizeConfig = {
  card: string;
  cardText: string;
  avatar: string;
  avatarText: string;
  nameText: string;
  nameMax: string;
  gap: string;
};

function getSizeConfig(count: number): SizeConfig {
  if (count <= 4)
    return {
      card: "h-28 w-20",
      cardText: "text-lg",
      avatar: "h-12 w-12",
      avatarText: "text-sm",
      nameText: "text-sm",
      nameMax: "max-w-[100px]",
      gap: "gap-4",
    };
  if (count <= 8)
    return {
      card: "h-24 w-16",
      cardText: "text-base",
      avatar: "h-11 w-11",
      avatarText: "text-[13px]",
      nameText: "text-[13px]",
      nameMax: "max-w-[88px]",
      gap: "gap-3",
    };
  if (count <= 12)
    return {
      card: "h-20 w-13",
      cardText: "text-sm",
      avatar: "h-9 w-9",
      avatarText: "text-[11px]",
      nameText: "text-[11px]",
      nameMax: "max-w-[72px]",
      gap: "gap-2.5",
    };
  return {
    card: "h-16 w-11",
    cardText: "text-xs",
    avatar: "h-8 w-8",
    avatarText: "text-[10px]",
    nameText: "text-[10px]",
    nameMax: "max-w-[60px]",
    gap: "gap-2",
  };
}

type PlayerCardProps = {
  player: Player;
  index: number;
  isYou: boolean;
  isHost: boolean;
  revealed: boolean;
  reaction?: ReactionEmoji;
  peekVote?: string;
  sizes: SizeConfig;
  rowAlign: "end" | "start";
};

function PlayerCard({
  player,
  index,
  isYou,
  isHost,
  revealed,
  reaction,
  peekVote,
  sizes,
  rowAlign,
}: PlayerCardProps) {
  const isSpectator = (player.role ?? "voter") === "spectator";
  const hasVoted = Boolean(player.hasVoted) || player.vote != null;
  const peeking = !revealed && hasVoted && peekVote != null;
  const glyph = reactionGlyph(reaction);

  return (
    <motion.div
      key={player.id}
      layout
      initial={{ opacity: 0, y: rowAlign === "end" ? -14 : 14, scale: 0.88 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.88 }}
      transition={{ duration: 0.3, delay: index * 0.03, ease: [0.16, 1, 0.3, 1] }}
      className={cn(
        "flex flex-col items-center",
        sizes.gap,
        rowAlign === "end" ? "justify-end" : "justify-start",
        isSpectator && "opacity-80"
      )}
    >
      {/* Playing card — spectators get a muted observer tile */}
      {isSpectator ? (
        <div
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-dashed border-slate-300 bg-slate-100/60 px-1 text-center text-slate-500 dark:border-slate-600 dark:bg-slate-800/50 dark:text-slate-400",
            sizes.card
          )}
        >
          <span className="text-base leading-none sm:text-lg" aria-hidden>
            👻
          </span>
          <span className="text-[9px] font-semibold uppercase tracking-wide sm:text-[10px]">
            Ghost
          </span>
        </div>
      ) : (
        <div className={cn("relative [perspective:800px]", sizes.card)}>
          <motion.div
            className={cn(
              "absolute inset-0 flex items-center justify-center rounded-lg border-2 font-bold shadow-md [transform-style:preserve-3d]",
              sizes.cardText,
              !revealed
                ? hasVoted
                  ? peeking
                    ? "border-dashed border-sky-400/50 bg-sky-500/15 text-sky-700/80 dark:text-sky-200/80"
                    : "border-sky-400/90 bg-sky-500/80 text-white dark:text-sky-950"
                  : "border-slate-300 bg-white/80 text-slate-400 dark:border-slate-700/60 dark:bg-slate-800/70 dark:text-slate-500"
                : "border-sky-400 bg-sky-500 text-white shadow-[0_6px_22px_rgba(14,165,233,0.35)] dark:text-slate-950 dark:shadow-[0_6px_22px_rgba(56,189,248,0.45)]"
            )}
            initial={false}
            animate={
              revealed
                ? { rotateY: 0, scale: 1 }
                : hasVoted
                  ? { rotateY: 0, scale: [1, 1.06, 1] }
                  : { rotateY: 0, scale: 1 }
            }
            transition={
              revealed
                ? {
                    rotateY: {
                      duration: 0.55,
                      delay: index * 0.06,
                      ease: [0.16, 1, 0.3, 1],
                    },
                    scale: { duration: 0.28 },
                  }
                : { duration: 0.28 }
            }
            style={{ transformOrigin: "center" }}
          >
            <AnimatePresence mode="wait">
              {revealed ? (
                <motion.span
                  key="revealed"
                  initial={{ opacity: 0, rotateY: -90, scale: 0.6 }}
                  animate={{ opacity: 1, rotateY: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: index * 0.06,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="tabular-nums"
                >
                  {player.vote ?? "—"}
                </motion.span>
              ) : (
                <motion.span
                  key="hidden"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="tabular-nums"
                >
                  {peeking ? peekVote : null}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}

      {/* Avatar */}
      <div className="relative">
        <div
          className={cn(
            "flex items-center justify-center rounded-full border font-bold shadow",
            sizes.avatar,
            sizes.avatarText,
            "border-slate-300 bg-slate-700 text-white dark:border-slate-600/50 dark:bg-slate-200 dark:text-slate-900",
            isYou && "border-sky-400/80 ring-2 ring-sky-500/30",
            isHost && "ring-2 ring-amber-400/50"
          )}
        >
          {initials(player.name)}
        </div>
        {glyph && (
          <span className="absolute -right-1 -top-1 text-sm drop-shadow-sm" aria-hidden>
            {glyph}
          </span>
        )}
      </div>

      {/* Name — reserve "You" line height on every card so rows stay aligned */}
      <div className="flex min-h-[1.75rem] flex-col items-center justify-start text-center">
        <p
          className={cn(
            "truncate font-semibold leading-none text-slate-800 dark:text-slate-100",
            sizes.nameText,
            sizes.nameMax
          )}
        >
          {player.name}
        </p>
        <p
          className={cn(
            "mt-0.5 text-[8px] font-medium uppercase tracking-widest",
            isYou
              ? "text-sky-500 dark:text-sky-400"
              : isSpectator
                ? "text-slate-400 dark:text-slate-500"
                : "invisible text-sky-500"
          )}
          aria-hidden={!isYou && !isSpectator}
        >
          {isYou ? "You" : isSpectator ? "Ghost" : "You"}
        </p>
      </div>
    </motion.div>
  );
}

export function PlayerGrid({
  session,
  currentPlayerId,
  centerContent,
  peekVotes,
}: PlayerGridProps) {
  const { players, revealed, hostId, reactions } = session;
  const count = players.length;
  const sizes = getSizeConfig(count);

  const topCount = Math.ceil(count / 2);
  const topPlayers = players.slice(0, topCount);
  const bottomPlayers = players.slice(topCount);

  return (
    <div className="flex flex-1 flex-col" style={{ minHeight: "240px" }}>
      <div className="flex flex-1 flex-wrap items-end justify-center gap-x-4 gap-y-2 px-4 pb-3">
        <AnimatePresence>
          {topPlayers.map((player, i) => (
            <PlayerCard
              key={player.id}
              player={player}
              index={i}
              isYou={player.id === currentPlayerId}
              isHost={player.id === hostId}
              revealed={revealed}
              reaction={reactions?.[player.id]}
              peekVote={peekVotes?.[player.id]}
              sizes={sizes}
              rowAlign="end"
            />
          ))}
        </AnimatePresence>
      </div>

      <motion.div
        className="flex shrink-0 items-center justify-center px-4 py-2"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="flex w-full max-w-sm flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white/80 px-5 py-4 shadow-[0_12px_50px_rgba(148,163,184,0.2)] backdrop-blur-xl dark:border-slate-800/80 dark:bg-slate-950/80 dark:shadow-[0_12px_50px_rgba(2,6,23,0.9)]">
          {centerContent}
        </div>
      </motion.div>

      <div className="flex flex-1 flex-wrap items-start justify-center gap-x-4 gap-y-2 px-4 pt-3">
        <AnimatePresence>
          {bottomPlayers.map((player, i) => (
            <PlayerCard
              key={player.id}
              player={player}
              index={topCount + i}
              isYou={player.id === currentPlayerId}
              isHost={player.id === hostId}
              revealed={revealed}
              reaction={reactions?.[player.id]}
              peekVote={peekVotes?.[player.id]}
              sizes={sizes}
              rowAlign="start"
            />
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
