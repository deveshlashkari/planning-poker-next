"use client";

import { useState } from "react";
import Link from "next/link";
import {
  motion,
  MotionConfig,
  useAnimationControls,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";
import { FloatingSuit, Suit } from "@/components/landing/shapes";
import { PlayerAvatar } from "@/components/player-avatar";
import { FloatingThemeToggle } from "@/components/theme-toggle";
import { Input } from "@/components/ui/input";
import { Loader } from "@/components/ui/loader";

/** Admin sign-in. The guard's card turns face down while the password is being typed. */
export function GodmodeLogin({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const card = useAnimationControls();

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, { stiffness: 80, damping: 16 });
  const y = useSpring(pointerY, { stiffness: 80, damping: 16 });
  const rotateY = useTransform(x, [-0.5, 0.5], [-24, 24]);
  const rotateX = useTransform(y, [-0.5, 0.5], [18, -18]);

  const faceDown = typing && !visible && password.length > 0;

  function fail(message: string) {
    setError(message);
    setTyping(false);
    void card.start({ x: [0, -18, 16, -12, 8, 0], transition: { duration: 0.5 } });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        fail(res.status === 401 ? "That password isn't right. Try again." : data.error ?? "Login failed");
        return;
      }
      onSuccess();
    } catch {
      fail("Could not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  }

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
          {/* Form */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="order-2 mx-auto w-full max-w-md lg:order-1 lg:mx-0"
          >
            <h1 className="text-4xl font-bold leading-tight tracking-tight sm:text-6xl sm:leading-[1.05]">
              Godmode
            </h1>
            <p className="mt-3 text-slate-600 dark:text-slate-300 sm:text-lg">
              See every session, who joined and how each round ended.
            </p>

            <form className="mt-8 flex flex-col gap-5" onSubmit={handleSubmit}>
              <div className="flex flex-col gap-2">
                <label htmlFor="admin-password" className="text-sm font-semibold">
                  Admin password
                </label>
                <div className="relative">
                  <Input
                    id="admin-password"
                    type={visible ? "text" : "password"}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setTyping(true);
                      setError(null);
                    }}
                    onFocus={() => setTyping(true)}
                    onBlur={() => setTyping(false)}
                    aria-invalid={error != null}
                    aria-describedby={error ? "admin-password-error" : undefined}
                    className="h-14 rounded-2xl bg-white pl-5 pr-14 text-base aria-invalid:border-rose-500"
                  />
                  <button
                    type="button"
                    aria-label={visible ? "Hide password" : "Show password"}
                    onClick={() => setVisible((v) => !v)}
                    className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-slate-500 transition-colors hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-slate-400 dark:hover:text-violet-300"
                  >
                    {visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                  </button>
                </div>
                {error && (
                  <p
                    id="admin-password-error"
                    role="alert"
                    className="text-sm font-medium text-rose-600 dark:text-rose-400"
                  >
                    {error}
                  </p>
                )}
              </div>

              <motion.button
                type="submit"
                disabled={pending}
                whileHover={pending ? undefined : { scale: 1.02 }}
                whileTap={pending ? undefined : { scale: 0.97 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
                className="group flex h-14 items-center justify-center gap-2 rounded-2xl bg-violet-600 font-semibold text-white shadow-lg shadow-violet-600/25 transition-colors hover:bg-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 disabled:opacity-60 dark:focus-visible:ring-offset-slate-950"
              >
                Enter godmode
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </motion.button>
            </form>

            <Link
              href="/"
              className="mt-5 inline-flex items-center gap-2 rounded-lg text-sm font-medium text-slate-600 transition-colors hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-slate-300 dark:hover:text-violet-300"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to planning poker
            </Link>
          </motion.div>

          {/* Guard on a stack of shapes */}
          <div
            aria-hidden
            className="relative order-1 mx-auto flex h-64 w-full max-w-xs items-center justify-center sm:h-[30rem] sm:max-w-md lg:order-2 lg:h-[36rem] lg:max-w-none"
          >
            <motion.div
              initial={{ scale: 0.6, rotate: 20, opacity: 0 }}
              animate={{ scale: 1, rotate: 5, opacity: 1 }}
              transition={{ type: "spring", stiffness: 120, damping: 16 }}
              className="absolute inset-0 rounded-[2.5rem] rounded-tl-[7rem] bg-violet-950 dark:bg-violet-900 sm:rounded-[3rem] sm:rounded-tl-[11rem]"
            />
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 140, damping: 15, delay: 0.15 }}
              className="absolute -left-2 -top-4 h-24 w-24 rounded-full bg-amber-400 sm:-left-6 sm:-top-8 sm:h-44 sm:w-44"
            />
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 140, damping: 15, delay: 0.25 }}
              className="absolute -bottom-4 -right-2 h-20 w-20 rounded-tl-full bg-teal-400 sm:h-40 sm:w-40"
            />
            <FloatingSuit name="heart" className="bottom-2 left-1 h-14 w-14 text-rose-400 sm:-left-6 sm:bottom-14 sm:h-28 sm:w-28" x={x} y={y} depth={60} rotate={-14} delay={0.35} />
            <FloatingSuit name="diamond" className="right-3 top-4 h-12 w-12 text-amber-400 sm:right-6 sm:top-12 sm:h-24 sm:w-24" x={x} y={y} depth={-44} rotate={12} delay={0.45} />

            <motion.div
              initial={{ y: 120, opacity: 0, rotate: -12 }}
              animate={{ y: 0, opacity: 1, rotate: -3 }}
              transition={{ type: "spring", stiffness: 140, damping: 15, delay: 0.2 }}
              className="relative h-52 w-36 [perspective:1000px] sm:h-96 sm:w-64"
            >
              <motion.div
                animate={card}
                style={{ rotateX, rotateY }}
                className="h-full w-full [transform-style:preserve-3d]"
              >
                <motion.div
                  initial={false}
                  animate={{ rotateY: faceDown ? 180 : 0 }}
                  transition={{ type: "spring", stiffness: 120, damping: 14 }}
                  className="relative h-full w-full [transform-style:preserve-3d]"
                >
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-3xl bg-white p-4 text-violet-700 shadow-2xl shadow-black/40 [backface-visibility:hidden] dark:bg-slate-900 dark:text-violet-300 sm:gap-5">
                    <span className="absolute left-3 top-2 text-xl font-bold sm:left-5 sm:top-4 sm:text-3xl">K</span>
                    <span className="absolute bottom-2 right-3 rotate-180 text-xl font-bold sm:bottom-4 sm:right-5 sm:text-3xl">K</span>
                    <PlayerAvatar name="" avatar="iron-villain" className="h-20 w-20 sm:h-40 sm:w-40" />
                    <span className="text-center text-sm font-bold text-slate-900 dark:text-white sm:text-xl">
                      {error ? "Nice try." : "Who goes there?"}
                    </span>
                  </div>
                  <div className="card-back absolute inset-0 flex items-center justify-center rounded-3xl border-4 border-white text-white shadow-2xl shadow-black/40 [backface-visibility:hidden] [transform:rotateY(180deg)] dark:border-slate-900">
                    <Suit name="spade" className="h-16 w-16 sm:h-28 sm:w-28" />
                  </div>
                </motion.div>
              </motion.div>
            </motion.div>
          </div>
        </div>

        {pending && <Loader fullscreen label="Signing in…" />}
      </main>
    </MotionConfig>
  );
}
