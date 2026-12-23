"use client";

import { useState } from "react";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowRight, Check, Eye, LinkIcon } from "lucide-react";
import type { PlayerRole, Session } from "@/app/api/sessions/store";
import { AvatarPicker } from "@/components/avatar-picker";
import { FloatingSuit, Suit } from "@/components/landing/shapes";
import { PlayerAvatar } from "@/components/player-avatar";
import { FloatingThemeToggle } from "@/components/theme-toggle";
import { Input } from "@/components/ui/input";
import { Loader } from "@/components/ui/loader";
import { cn } from "@/lib/utils";

type JoinScreenProps = {
  session: Session;
  joining: boolean;
  onJoin: (name: string, role: PlayerRole, avatar?: string) => void;
  copied: boolean;
  onCopyLink: () => void;
};

const ROLES: { role: PlayerRole; title: string; text: string }[] = [
  { role: "voter", title: "Voter", text: "Pick cards and vote" },
  { role: "spectator", title: "Spectator", text: "Watch without voting" },
];

const MAX_FACES = 5;

function describePlayers(names: string[]) {
  if (names.length === 0) return "You're the first one here";
  if (names.length === 1) return `${names[0]} is already here`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are already here`;
  return `${names[0]}, ${names[1]} and ${names.length - 2} more are already here`;
}

/** One side of the player card. */
function CardFace({
  name,
  avatar,
  spectator,
}: {
  name: string;
  avatar?: string;
  spectator: boolean;
}) {
  const icon = spectator ? (
    <Eye className="h-full w-full" />
  ) : (
    <Suit name="spade" className="h-full w-full" />
  );

  return (
    <div
      className={cn(
        "absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl bg-white p-4 shadow-2xl shadow-violet-950/40 [backface-visibility:hidden] dark:bg-slate-900 sm:gap-5",
        spectator
          ? "text-teal-600 [transform:rotateY(180deg)] dark:text-teal-300"
          : "text-violet-600 dark:text-violet-300"
      )}
    >
      <span className="absolute left-3 top-3 h-5 w-5 sm:left-4 sm:top-4 sm:h-7 sm:w-7">{icon}</span>
      <span className="absolute bottom-3 right-3 h-5 w-5 rotate-180 sm:bottom-4 sm:right-4 sm:h-7 sm:w-7">
        {icon}
      </span>
      <motion.div
        key={avatar ?? name.toLowerCase()}
        initial={{ scale: 0.75, rotate: -10 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 500, damping: 13 }}
      >
        <PlayerAvatar name={name} avatar={avatar} className="h-20 w-20 sm:h-36 sm:w-36" />
      </motion.div>
      <span className="line-clamp-2 max-w-full break-words text-center text-sm font-bold leading-tight text-slate-900 dark:text-white sm:text-xl">
        {name || "Your name"}
      </span>
    </div>
  );
}

/** Invitation page: your player card comes to life while you fill in the form. */
export function JoinScreen({ session, joining, onJoin, copied, onCopyLink }: JoinScreenProps) {
  const [name, setName] = useState("");
  const [role, setRole] = useState<PlayerRole>("voter");
  const [avatar, setAvatar] = useState<string>();
  const trimmed = name.trim();
  const { players } = session;

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, { stiffness: 80, damping: 16 });
  const y = useSpring(pointerY, { stiffness: 80, damping: 16 });
  const rotateY = useTransform(x, [-0.5, 0.5], [-24, 24]);
  const rotateX = useTransform(y, [-0.5, 0.5], [18, -18]);

  return (
    <MotionConfig reducedMotion="user">
      <main
        className="relative flex min-h-dvh items-center overflow-x-clip px-5 py-16 sm:px-8 lg:py-10"
        onPointerMove={(e) => {
          pointerX.set(e.clientX / window.innerWidth - 0.5);
          pointerY.set(e.clientY / window.innerHeight - 0.5);
        }}
      >
        <FloatingThemeToggle />

        <div className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-20">
          {/* Stage: player card on a stack of shapes */}
          <div className="relative mx-auto flex h-64 w-full max-w-xs items-center justify-center sm:h-[30rem] sm:max-w-md lg:h-[36rem] lg:max-w-none">
            <motion.div
              aria-hidden
              initial={{ scale: 0.6, rotate: -20, opacity: 0 }}
              animate={{ scale: 1, rotate: -5, opacity: 1 }}
              transition={{ type: "spring", stiffness: 120, damping: 16 }}
              className={cn(
                "absolute inset-0 rounded-[2.5rem] rounded-tr-[7rem] transition-colors duration-500 sm:rounded-[3rem] sm:rounded-tr-[11rem]",
                role === "voter" ? "bg-violet-600" : "bg-teal-500"
              )}
            />
            <motion.div
              aria-hidden
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 140, damping: 15, delay: 0.15 }}
              className="absolute -bottom-6 -left-4 h-28 w-28 rounded-full bg-amber-400 sm:-bottom-10 sm:-left-8 sm:h-48 sm:w-48"
            />
            <motion.div
              aria-hidden
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 140, damping: 15, delay: 0.25 }}
              className="absolute -right-2 -top-4 h-20 w-20 rounded-bl-full bg-rose-400 sm:h-36 sm:w-36"
            />
            <FloatingSuit name="heart" className="bottom-2 right-0 h-14 w-14 text-rose-400 sm:-right-6 sm:bottom-10 sm:h-28 sm:w-28" x={x} y={y} depth={60} rotate={14} delay={0.35} />
            <FloatingSuit name="diamond" className="left-1 top-3 h-12 w-12 text-amber-400 sm:left-4 sm:top-10 sm:h-24 sm:w-24" x={x} y={y} depth={-44} rotate={-12} delay={0.45} />
            <FloatingSuit name="club" className="bottom-6 left-14 hidden h-20 w-20 text-violet-300 sm:block" x={x} y={y} depth={-70} rotate={-16} delay={0.55} />

            <motion.div
              aria-hidden
              initial={{ y: 120, opacity: 0, rotate: 12 }}
              animate={{ y: 0, opacity: 1, rotate: 3 }}
              transition={{ type: "spring", stiffness: 140, damping: 15, delay: 0.2 }}
              className="relative h-52 w-36 [perspective:1000px] sm:h-96 sm:w-64"
            >
              <motion.div
                style={{ rotateX, rotateY }}
                className="h-full w-full [transform-style:preserve-3d]"
              >
                <motion.div
                  initial={false}
                  animate={{ rotateY: role === "spectator" ? 180 : 0 }}
                  transition={{ type: "spring", stiffness: 120, damping: 14 }}
                  className="relative h-full w-full [transform-style:preserve-3d]"
                >
                  <CardFace name={trimmed} avatar={avatar} spectator={false} />
                  <CardFace name={trimmed} avatar={avatar} spectator />
                </motion.div>
              </motion.div>
            </motion.div>
          </div>

          {/* Invitation and form */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="relative mx-auto w-full max-w-md lg:mx-0"
          >
            <p className="font-medium text-violet-700 dark:text-violet-300">
              You&apos;re invited to
            </p>
            <h1 className="mt-1 line-clamp-3 break-words text-3xl font-bold leading-tight tracking-tight sm:text-5xl sm:leading-[1.1]">
              {session.name}
            </h1>

            <div className="mt-5 flex min-h-10 items-center gap-3">
              {players.length > 0 && (
                <div aria-hidden className="flex shrink-0 -space-x-3">
                  <AnimatePresence initial={false}>
                    {players.slice(0, MAX_FACES).map((p) => (
                      <motion.span
                        key={p.id}
                        initial={{ scale: 0, x: 20 }}
                        animate={{ scale: 1, x: 0 }}
                        exit={{ scale: 0 }}
                        whileHover={{ y: -6 }}
                        transition={{ type: "spring", stiffness: 400, damping: 18 }}
                      >
                        <PlayerAvatar
                          name={p.name}
                          avatar={p.avatar}
                          className="h-10 w-10 border-2 border-slate-50 dark:border-slate-950"
                        />
                      </motion.span>
                    ))}
                  </AnimatePresence>
                </div>
              )}
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {describePlayers(players.map((p) => p.name))}
              </p>
            </div>

            <form
              className="mt-8 flex flex-col gap-5"
              onSubmit={(e) => {
                e.preventDefault();
                if (trimmed) onJoin(trimmed, role, avatar);
              }}
            >
              <label className="flex flex-col gap-2 text-sm font-semibold">
                Your name
                <Input
                  id="name"
                  autoComplete="off"
                  required
                  maxLength={32}
                  placeholder="Shown on your card"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-14 rounded-2xl bg-white px-5 text-base font-normal placeholder:text-slate-500 dark:placeholder:text-slate-400"
                />
              </label>

              <AvatarPicker name={trimmed} value={avatar} onChange={setAvatar} />

              <div
                role="group"
                aria-label="Join as"
                className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-200/70 p-1.5 dark:bg-slate-800"
              >
                {ROLES.map((option) => {
                  const active = role === option.role;
                  return (
                    <button
                      key={option.role}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setRole(option.role)}
                      className="relative rounded-xl px-3 py-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                    >
                      {active && (
                        <motion.span
                          layoutId="join-role"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-xl bg-white shadow-md dark:bg-slate-950"
                        />
                      )}
                      <span className="relative flex items-center gap-2 text-sm font-semibold">
                        {option.role === "voter" ? (
                          <Suit name="spade" className="h-4 w-4 text-violet-600 dark:text-violet-300" />
                        ) : (
                          <Eye className="h-4 w-4 text-teal-600 dark:text-teal-300" />
                        )}
                        {option.title}
                      </span>
                      <span className="relative mt-0.5 block text-xs text-slate-600 dark:text-slate-300">
                        {option.text}
                      </span>
                    </button>
                  );
                })}
              </div>

              <motion.button
                type="submit"
                disabled={joining}
                whileHover={joining ? undefined : { scale: 1.02 }}
                whileTap={joining ? undefined : { scale: 0.97 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
                className="group flex h-14 items-center justify-center gap-2 rounded-2xl bg-violet-600 font-semibold text-white shadow-lg shadow-violet-600/25 transition-colors hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 disabled:opacity-60 dark:focus-visible:ring-offset-slate-950"
              >
                {role === "voter" ? "Take a seat" : "Watch the session"}
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </motion.button>
            </form>

            <button
              type="button"
              onClick={onCopyLink}
              className="mt-5 flex items-center gap-2 rounded-lg text-sm font-medium text-slate-600 transition-colors hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-slate-300 dark:hover:text-violet-300"
            >
              {copied ? <Check className="h-4 w-4" /> : <LinkIcon className="h-4 w-4" />}
              {copied ? "Link copied!" : "Copy invite link"}
            </button>
          </motion.div>
        </div>

        {joining && <Loader fullscreen label="Joining session…" />}
      </main>
    </MotionConfig>
  );
}
