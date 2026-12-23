"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronLeft,
  Crown,
  LogOut,
  Settings,
  UserMinus,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { Player, Session } from "@/app/api/sessions/store";
import { PlayerAvatar } from "@/components/player-avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";
import { isSpectator } from "@/lib/votes";
import { closeSession, removePlayer, transferHost } from "@/services/sessions";

type RoomHeaderProps = {
  sessionId: string;
  session: Session;
  playerId: string;
  playerName: string;
  playerAvatar?: string;
  isHost: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  copied: boolean;
  onInvite: () => void;
  onLeave: () => void;
  onClosed: () => void;
};

const iconButton =
  "flex h-9 w-9 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 shadow-sm transition-colors hover:border-violet-400 hover:text-violet-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-violet-500 dark:hover:text-violet-300";

const menuItem =
  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800";

export function RoomHeader({
  sessionId,
  session,
  playerId,
  playerName,
  playerAvatar,
  isHost,
  soundEnabled,
  onToggleSound,
  copied,
  onInvite,
  onLeave,
  onClosed,
}: RoomHeaderProps) {
  return (
    <header className="z-30 flex shrink-0 items-center justify-between gap-3 px-4 py-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden
          className="card-back hidden h-10 w-8 shrink-0 -rotate-6 items-center justify-center rounded-lg text-lg text-white shadow-md shadow-violet-600/30 sm:flex"
        >
          ♠
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold sm:text-base" title={session.name}>
            {session.name}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {new Date(session.createdAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <span title={playerName} className="mr-1 hidden sm:block">
          <PlayerAvatar
            name={playerName}
            avatar={playerAvatar}
            className="h-9 w-9 border-2 border-violet-500"
          />
        </span>
        <motion.button
          type="button"
          onClick={onInvite}
          whileTap={{ scale: 0.94 }}
          aria-label={copied ? "Link copied" : "Invite others"}
          className="flex h-9 items-center gap-2 rounded-lg border border-violet-500 bg-white px-3 text-sm font-medium text-violet-700 shadow-sm transition-colors hover:bg-violet-50 dark:bg-slate-900 dark:text-violet-300 dark:hover:bg-violet-500/10"
        >
          {copied ? <Check className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
          <span className="hidden sm:inline">{copied ? "Link copied!" : "Invite others"}</span>
        </motion.button>
        <button
          type="button"
          aria-label={soundEnabled ? "Mute sounds" : "Turn on sounds"}
          title={soundEnabled ? "Mute sounds" : "Turn on sounds"}
          onClick={onToggleSound}
          className={iconButton}
        >
          {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
        </button>
        <ThemeToggle />
        <RoomMenu
          sessionId={sessionId}
          session={session}
          playerId={playerId}
          isHost={isHost}
          onLeave={onLeave}
          onClosed={onClosed}
        />
      </div>
    </header>
  );
}

type RoomMenuProps = Pick<
  RoomHeaderProps,
  "sessionId" | "session" | "playerId" | "isHost" | "onLeave" | "onClosed"
>;

function RoomMenu({ sessionId, session, playerId, isHost, onLeave, onClosed }: RoomMenuProps) {
  const [view, setView] = useState<"menu" | "transfer" | "remove" | "close" | null>(null);
  /** Player picked in the "remove" view, waiting for confirmation */
  const [removing, setRemoving] = useState<Player | null>(null);
  const [pending, setPending] = useState(false);
  const others = session.players.filter((p) => p.id !== playerId);
  const candidates = others.filter((p) => !isSpectator(p));

  useEffect(() => {
    if (!view) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setView(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view]);

  async function run(action: () => Promise<unknown>, onDone?: () => void) {
    if (pending) return;
    setPending(true);
    try {
      await action();
      setView(null);
      onDone?.();
    } finally {
      setPending(false);
    }
  }

  const back = (
    <button type="button" className={menuItem} onClick={() => setView("menu")}>
      <ChevronLeft className="h-4 w-4" /> Back
    </button>
  );

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Room options"
        aria-expanded={view != null}
        onClick={() => setView(view ? null : "menu")}
        className={iconButton}
      >
        <Settings
          className={cn("h-4 w-4 transition-transform duration-300", view && "rotate-90")}
        />
      </button>

      {view && (
        <div className="fixed inset-0" aria-hidden onClick={() => setView(null)} />
      )}
      <AnimatePresence>
        {view && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: -8 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-11 w-60 origin-top-right rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            {view === "menu" && (
              <>
                {isHost && (
                  <>
                    <button type="button" className={menuItem} onClick={() => setView("transfer")}>
                      <Crown className="h-4 w-4 text-amber-500" /> Transfer host
                    </button>
                    <button
                      type="button"
                      className={menuItem}
                      onClick={() => {
                        setRemoving(null);
                        setView("remove");
                      }}
                    >
                      <UserMinus className="h-4 w-4" /> Remove player
                    </button>
                  </>
                )}
                <button type="button" className={menuItem} onClick={onLeave}>
                  <LogOut className="h-4 w-4" /> Leave room
                </button>
                {isHost && (
                  <button
                    type="button"
                    className={cn(menuItem, "text-rose-600 dark:text-rose-400")}
                    onClick={() => setView("close")}
                  >
                    <X className="h-4 w-4" /> Close session
                  </button>
                )}
              </>
            )}

            {view === "transfer" && (
              <>
                {back}
                <div className="max-h-60 overflow-y-auto">
                  {candidates.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={pending}
                      className={menuItem}
                      onClick={() => run(() => transferHost(sessionId, playerId, p.id))}
                    >
                      <PlayerAvatar name={p.name} avatar={p.avatar} className="h-6 w-6" />
                      <span className="truncate">{p.name}</span>
                    </button>
                  ))}
                </div>
                {candidates.length === 0 && (
                  <p className="px-3 py-2 text-sm text-slate-500">No other voters yet.</p>
                )}
              </>
            )}

            {view === "remove" && !removing && (
              <>
                {back}
                <div className="max-h-60 overflow-y-auto">
                  {others.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={menuItem}
                      onClick={() => setRemoving(p)}
                    >
                      <PlayerAvatar name={p.name} avatar={p.avatar} className="h-6 w-6" />
                      <span className="truncate">{p.name}</span>
                    </button>
                  ))}
                </div>
                {others.length === 0 && (
                  <p className="px-3 py-2 text-sm text-slate-500">Nobody else is here yet.</p>
                )}
              </>
            )}

            {view === "remove" && removing && (
              <>
                <button type="button" className={menuItem} onClick={() => setRemoving(null)}>
                  <ChevronLeft className="h-4 w-4" /> Back
                </button>
                <p className="break-words px-3 py-2 text-sm text-slate-600 dark:text-slate-300">
                  Remove {removing.name}? They can join again with the link.
                </p>
                <button
                  type="button"
                  disabled={pending}
                  className="w-full rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-60"
                  onClick={() => run(() => removePlayer(sessionId, playerId, removing.id))}
                >
                  {pending ? "Removing…" : "Remove"}
                </button>
              </>
            )}

            {view === "close" && (
              <>
                {back}
                <p className="px-3 py-2 text-sm text-slate-600 dark:text-slate-300">
                  This deletes the session for everyone.
                </p>
                <button
                  type="button"
                  disabled={pending}
                  className="w-full rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:opacity-60"
                  onClick={() => run(() => closeSession(sessionId), onClosed)}
                >
                  {pending ? "Closing…" : "Close session"}
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
