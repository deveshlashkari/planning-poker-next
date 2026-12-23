"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Crown } from "lucide-react";
import type { ReactNode } from "react";
import type { Player, ReactionEmoji, Session } from "@/app/api/sessions/store";
import { PlayerAvatar } from "@/components/player-avatar";
import { reactionGlyph } from "@/components/reaction-picker";
import { cn } from "@/lib/utils";
import { getVoteStats, hasVoted, isSpectator } from "@/lib/votes";

type SizeConfig = { seat: string; card: string; avatar: string };

function getSizeConfig(count: number): SizeConfig {
  if (count <= 10)
    return { seat: "w-16 sm:w-20", card: "h-18 w-12 text-lg sm:h-20 sm:w-14 sm:text-xl", avatar: "h-11 w-11 sm:h-13 sm:w-13" };
  if (count <= 16)
    return { seat: "w-14 sm:w-16", card: "h-15 w-10 text-base sm:h-18 sm:w-12", avatar: "h-10 w-10 sm:h-11 sm:w-11" };
  return { seat: "w-12 sm:w-14", card: "h-13 w-9 text-sm", avatar: "h-8 w-8 sm:h-9 sm:w-9" };
}

/** First name for the small seat label, plus an initial if two people share it. */
function seatLabel(player: Player, players: Player[]) {
  const [first, ...rest] = player.name.split(/\s+/);
  const shared = players.some(
    (p) => p.id !== player.id && p.name.split(/\s+/)[0].toLowerCase() === first.toLowerCase()
  );
  return shared && rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first;
}

type CardProps = {
  player: Player;
  revealed: boolean;
  isTop: boolean;
  /** Position around the table, staggers the flip */
  index: number;
  side: "top" | "bottom";
  className: string;
};

function PlayingCard({ player, revealed, isTop, index, side, className }: CardProps) {
  const voted = hasVoted(player);

  return (
    <div className={cn("[perspective:700px]", className)}>
      <motion.div
        className="relative h-full w-full [transform-style:preserve-3d]"
        initial={false}
        animate={{ rotateY: revealed ? 180 : 0 }}
        transition={{
          duration: revealed ? 0.65 : 0.3,
          delay: revealed ? index * 0.09 : 0,
          ease: [0.34, 1.4, 0.64, 1],
        }}
      >
        {/* Face down */}
        <div className="absolute inset-0 [backface-visibility:hidden]">
          <div className="flex h-full items-center justify-center gap-1 rounded-xl border-2 border-dashed border-slate-300 bg-white/60 dark:border-slate-700 dark:bg-slate-900/60">
            {!voted &&
              [0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className="thinking-dot h-1 w-1 rounded-full bg-slate-400 dark:bg-slate-500"
                  style={{ animationDelay: `${dot * 0.18}s` }}
                />
              ))}
          </div>
          <AnimatePresence initial={false}>
            {voted && (
              <motion.div
                key="back"
                initial={{ y: side === "top" ? -44 : 44, rotate: -14, scale: 0.7, opacity: 0 }}
                animate={{ y: 0, rotate: 0, scale: 1, opacity: 1 }}
                exit={{ scale: 0.7, opacity: 0 }}
                transition={{ type: "spring", stiffness: 420, damping: 22 }}
                className="card-back absolute inset-0 flex items-center justify-center rounded-xl text-white shadow-lg shadow-violet-600/30"
              >
                <span className="text-[1.2em] leading-none drop-shadow" aria-hidden>
                  ♠
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Face up */}
        <div
          className={cn(
            "absolute inset-0 flex items-center justify-center rounded-xl border-2 font-bold tabular-nums [backface-visibility:hidden] [transform:rotateY(180deg)]",
            player.vote == null
              ? "border-slate-200 bg-slate-100 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-600"
              : isTop
                ? "border-violet-600 bg-violet-600 text-white shadow-lg shadow-violet-600/40"
                : "border-violet-300 bg-white text-violet-700 shadow-md dark:border-violet-500/50 dark:bg-slate-900 dark:text-violet-300"
          )}
        >
          {revealed ? (player.vote ?? "–") : null}
        </div>
      </motion.div>
    </div>
  );
}

type SeatProps = Omit<CardProps, "className"> & {
  label: string;
  isYou: boolean;
  isHost: boolean;
  reaction?: ReactionEmoji;
  sizes: SizeConfig;
};

function Seat({ label, isYou, isHost, reaction, sizes, ...card }: SeatProps) {
  const { player, side } = card;
  const glyph = reactionGlyph(reaction);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.5, y: side === "top" ? -24 : 24 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.5 }}
      transition={{ type: "spring", stiffness: 380, damping: 26 }}
      className={cn(
        "flex items-center gap-2",
        side === "top" ? "flex-col" : "flex-col-reverse",
        sizes.seat
      )}
    >
      <div className="flex w-full flex-col items-center" title={player.name}>
        <div className="relative">
          <PlayerAvatar
            name={player.name}
            avatar={player.avatar}
            className={cn(
              "border-2 bg-white shadow-sm",
              sizes.avatar,
              isYou ? "border-violet-500" : "border-white dark:border-slate-700"
            )}
          />
          {isHost && (
            <span
              title="Host"
              className="absolute -left-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-amber-950 shadow"
            >
              <Crown className="h-3 w-3" aria-label="Host" />
            </span>
          )}
          <AnimatePresence>
            {glyph && (
              <motion.span
                key={glyph}
                initial={{ scale: 0, rotate: -40 }}
                animate={{ scale: 1, rotate: 0 }}
                exit={{ scale: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 15 }}
                className="absolute -right-2 -top-1 text-lg drop-shadow"
                aria-hidden
              >
                {glyph}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <span
          className={cn(
            "relative -mt-1.5 max-w-full truncate rounded-full border px-2 py-0.5 text-[10px] font-medium leading-tight shadow-sm sm:text-[11px]",
            isYou
              ? "border-violet-600 bg-violet-600 text-white"
              : "border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          )}
        >
          {isYou ? "You" : label}
        </span>
      </div>

      <PlayingCard {...card} className={sizes.card} />
    </motion.div>
  );
}

type PlayerGridProps = {
  session: Session;
  currentPlayerId?: string;
  centerContent?: ReactNode;
};

/** The table: voters sit above and below it, cards towards the middle. */
export function PlayerGrid({ session, currentPlayerId, centerContent }: PlayerGridProps) {
  const { players, revealed, hostId, reactions } = session;
  const voters = players.filter((p) => !isSpectator(p));
  const spectators = players.filter(isSpectator);
  const sizes = getSizeConfig(voters.length);
  const topCount = Math.ceil(voters.length / 2);
  const topVotes = revealed ? getVoteStats(session).top : [];

  const renderRow = (row: Player[], side: "top" | "bottom", offset: number) => (
    <div
      className={cn(
        "flex flex-wrap justify-center gap-x-1 gap-y-3 sm:gap-x-2",
        side === "top" ? "items-end" : "items-start"
      )}
    >
      <AnimatePresence mode="popLayout">
        {row.map((player, i) => (
          <Seat
            key={player.id}
            player={player}
            label={seatLabel(player, voters)}
            index={offset + i}
            side={side}
            revealed={revealed}
            isTop={player.vote != null && topVotes.includes(player.vote)}
            isYou={player.id === currentPlayerId}
            isHost={player.id === hostId}
            reaction={reactions?.[player.id]}
            sizes={sizes}
          />
        ))}
      </AnimatePresence>
    </div>
  );

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3">
      {renderRow(voters.slice(0, topCount), "top", 0)}
      <div className="w-full max-w-sm">{centerContent}</div>
      {renderRow(voters.slice(topCount), "bottom", topCount)}
      {spectators.length > 0 && (
        <p className="mt-1 text-center text-xs text-slate-500 dark:text-slate-400 lg:hidden">
          👀 Watching: {spectators.map((p) => p.name).join(", ")}
        </p>
      )}
    </div>
  );
}
