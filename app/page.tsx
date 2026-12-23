'use client';

import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { ArrowRight, Eye, Smartphone } from "lucide-react";
import { motion, MotionConfig, useMotionValue, useSpring } from "framer-motion";
import { DemoTable } from "@/components/landing/demo-table";
import { FloatingSuit, ShapeStrip, Suit, type SuitName } from "@/components/landing/shapes";
import { PlayerAvatar } from "@/components/player-avatar";
import { ThemeToggle } from "@/components/theme-toggle";
import { Loader } from "@/components/ui/loader";
import { cn } from "@/lib/utils";
import { createSession } from "@/services/sessions";

const STEPS: { suit: SuitName; color: string; title: string; text: string }[] = [
  {
    suit: "spade",
    color: "bg-violet-600 text-white",
    title: "Open a room",
    text: "Name your session and you're in. You are the host.",
  },
  {
    suit: "heart",
    color: "bg-rose-400 text-rose-950",
    title: "Share the link",
    text: "Teammates type a name and take a seat at the table.",
  },
  {
    suit: "diamond",
    color: "bg-amber-400 text-amber-950",
    title: "Vote and reveal",
    text: "Everyone picks a card. All votes flip at the same moment.",
  },
];

const SPREAD = [
  { value: "3", height: 34 },
  { value: "5", height: 100 },
  { value: "8", height: 56 },
  { value: "13", height: 22 },
];

const rise = {
  initial: { opacity: 0, y: 40 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
};

function BentoCard({
  title,
  text,
  className,
  children,
}: {
  title: string;
  text: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <motion.article
      {...rise}
      whileHover={{ y: -6 }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      className={cn(
        "relative flex min-h-72 flex-col justify-between gap-8 overflow-hidden rounded-[2rem] p-7",
        className
      )}
    >
      <div className="flex flex-1 items-center justify-center" aria-hidden>
        {children}
      </div>
      <div className="relative">
        <h3 className="text-xl font-semibold">{title}</h3>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed opacity-85">{text}</p>
      </div>
    </motion.article>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [sessionName, setSessionName] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, { stiffness: 60, damping: 18 });
  const y = useSpring(pointerY, { stiffness: 60, damping: 18 });

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    try {
      const { id } = await createSession(sessionName || undefined);
      router.push(`/session/${id}?host=1`);
    } catch {
      setCreating(false);
    }
  }

  function backToForm() {
    window.scrollTo({ top: 0, behavior: "smooth" });
    document.body.scrollTo({ top: 0, behavior: "smooth" });
    inputRef.current?.focus({ preventScroll: true });
  }

  return (
    <MotionConfig reducedMotion="user">
      <main
        className="overflow-x-clip"
        onPointerMove={(e) => {
          pointerX.set(e.clientX / window.innerWidth - 0.5);
          pointerY.set(e.clientY / window.innerHeight - 0.5);
        }}
      >
        <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3 font-semibold">
            <span
              aria-hidden
              className="card-back flex h-10 w-8 -rotate-6 items-center justify-center rounded-lg text-white shadow-md shadow-violet-600/30"
            >
              <Suit name="spade" className="h-4 w-4" />
            </span>
            Planning Poker
          </div>
          <ThemeToggle />
        </header>

        {/* Hero */}
        <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-8 sm:px-8 lg:min-h-[calc(100dvh-4.5rem)] lg:grid-cols-[1fr_1.05fr] lg:gap-12 lg:pb-24 lg:pt-4">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10"
          >
            <h1 className="text-balance text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">
              Estimate stories together,{" "}
              <span className="relative inline-block whitespace-nowrap text-violet-600 dark:text-violet-400">
                in seconds.
                <svg
                  aria-hidden
                  viewBox="0 0 200 12"
                  preserveAspectRatio="none"
                  className="absolute -bottom-2 left-0 h-3 w-full text-amber-400"
                >
                  <motion.path
                    d="M3 8 C40 2 70 11 105 6 S170 3 197 7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                    strokeLinecap="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.7, delay: 0.6 }}
                  />
                </svg>
              </span>
            </h1>
            <p className="mt-7 max-w-md text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
              Start a room, share the link, and vote with Fibonacci cards. No sign-up needed.
            </p>

            <form
              onSubmit={handleCreateSession}
              className="mt-8 flex max-w-lg flex-col gap-2 rounded-3xl border border-slate-200 bg-white p-2.5 shadow-xl shadow-violet-900/5 dark:border-slate-800 dark:bg-slate-900 sm:flex-row"
            >
              <input
                ref={inputRef}
                type="text"
                maxLength={80}
                aria-label="Session name"
                placeholder="Session name, e.g. Sprint 24"
                className="h-13 min-w-0 rounded-2xl bg-transparent px-4 text-base placeholder:text-slate-500 focus-visible:outline-none sm:flex-1 focus-visible:ring-2 focus-visible:ring-violet-500 dark:placeholder:text-slate-400"
                value={sessionName}
                onChange={(e) => setSessionName(e.target.value)}
              />
              <motion.button
                type="submit"
                disabled={creating}
                whileHover={creating ? undefined : { scale: 1.03 }}
                whileTap={creating ? undefined : { scale: 0.96 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
                className="group flex h-13 items-center justify-center gap-2 rounded-2xl bg-violet-600 px-6 font-semibold text-white transition-colors hover:bg-violet-700 disabled:opacity-60"
              >
                {creating ? "Creating…" : "Start a room"}
                <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </motion.button>
            </form>
          </motion.div>

          {/* Live demo on a stack of shapes */}
          <div className="relative mx-auto w-full max-w-xl">
            <motion.div
              aria-hidden
              initial={{ scale: 0.6, rotate: -20, opacity: 0 }}
              animate={{ scale: 1, rotate: -5, opacity: 1 }}
              transition={{ type: "spring", stiffness: 120, damping: 16 }}
              className="absolute inset-0 rounded-[3rem] rounded-tr-[9rem] bg-violet-600"
            />
            <motion.div
              aria-hidden
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 140, damping: 15, delay: 0.15 }}
              className="absolute -bottom-10 -left-8 h-36 w-36 rounded-full bg-amber-400 sm:h-44 sm:w-44"
            />
            <motion.div
              aria-hidden
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 140, damping: 15, delay: 0.25 }}
              className="absolute -right-3 -top-6 h-28 w-28 rounded-bl-full bg-teal-400 sm:h-32 sm:w-32"
            />
            <motion.div
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 160, damping: 20, delay: 0.2 }}
              className="relative m-4 rounded-[2rem] bg-slate-50 px-2 py-7 shadow-2xl shadow-violet-950/30 dark:bg-slate-950 sm:m-8 sm:px-6"
            >
              <DemoTable />
            </motion.div>
            <FloatingSuit name="heart" className="-right-2 bottom-6 h-16 w-16 text-rose-400 sm:-right-8 sm:h-24 sm:w-24" x={x} y={y} depth={50} rotate={14} delay={0.4} />
            <FloatingSuit name="diamond" className="-left-3 top-4 h-14 w-14 text-rose-400 sm:-left-8 sm:h-20 sm:w-20" x={x} y={y} depth={-36} rotate={-12} delay={0.5} />
            <FloatingSuit name="club" className="-bottom-12 right-1/4 h-16 w-16 text-teal-500 sm:h-20 sm:w-20" x={x} y={y} depth={-60} rotate={-16} delay={0.6} />
          </div>
        </section>

        <ShapeStrip />

        {/* How it works */}
        <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28">
          <motion.h2 {...rise} className="max-w-xl text-balance text-3xl font-bold tracking-tight sm:text-5xl">
            From link to estimate in three moves
          </motion.h2>
          <ol className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
            {STEPS.map((step, i) => (
              <motion.li
                key={step.title}
                {...rise}
                transition={{ type: "spring", stiffness: 200, damping: 22, delay: i * 0.1 }}
                className="flex items-center gap-6 md:flex-col md:items-start"
              >
                {/* A playing card: number in the corners, suit in the middle */}
                <motion.div
                  aria-hidden
                  whileHover={{ rotate: 0, y: -8 }}
                  style={{ rotate: (i - 1) * 5 }}
                  className={cn(
                    "relative flex h-36 w-26 shrink-0 items-center justify-center rounded-2xl shadow-lg md:h-56 md:w-40",
                    step.color
                  )}
                >
                  <span className="absolute left-3 top-2 text-lg font-bold md:text-2xl">{i + 1}</span>
                  <Suit name={step.suit} className="h-12 w-12 md:h-20 md:w-20" />
                  <span className="absolute bottom-2 right-3 rotate-180 text-lg font-bold md:text-2xl">{i + 1}</span>
                </motion.div>
                <div>
                  <h3 className="text-xl font-semibold">{step.title}</h3>
                  <p className="mt-1.5 max-w-xs leading-relaxed text-slate-600 dark:text-slate-300">{step.text}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </section>

        {/* Features */}
        <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8 sm:pb-28">
          <motion.h2 {...rise} className="max-w-xl text-balance text-3xl font-bold tracking-tight sm:text-5xl">
            Made for the way teams actually vote
          </motion.h2>
          <div className="mt-12 grid gap-4 sm:gap-5 md:grid-cols-6">
            <BentoCard
              title="No peeking"
              text="Votes stay hidden on the server until the reveal, so nobody anchors on the first number."
              className="bg-violet-600 text-white md:col-span-4"
            >
              <span className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-violet-500" />
              <span className="absolute -bottom-20 right-24 h-44 w-44 rotate-45 rounded-3xl bg-violet-700/60" />
              <div className="relative flex">
                {[-2, -1, 0, 1, 2].map((n) => (
                  <motion.span
                    key={n}
                    initial={{ rotate: 0, y: 40 }}
                    whileInView={{ rotate: n * 10, y: Math.abs(n) * 9 }}
                    viewport={{ once: true }}
                    transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.2 }}
                    className="-mx-2 flex h-24 w-16 items-center sm:h-28 sm:w-20 justify-center rounded-xl border-2 border-violet-200 bg-white text-violet-600 shadow-lg"
                  >
                    <Suit name="spade" className="h-8 w-8" />
                  </motion.span>
                ))}
              </div>
            </BentoCard>

            <BentoCard
              title="See the spread"
              text="Average, agreement and every vote, right after the flip."
              className="bg-amber-400 text-amber-950 md:col-span-2"
            >
              <div className="flex h-32 items-end gap-3">
                {SPREAD.map(({ value, height }, i) => (
                  <div key={value} className="flex flex-col items-center gap-1">
                    <motion.span
                      style={{ height }}
                      initial={{ scaleY: 0 }}
                      whileInView={{ scaleY: 1 }}
                      viewport={{ once: true }}
                      transition={{ type: "spring", stiffness: 180, damping: 14, delay: 0.2 + i * 0.08 }}
                      className={cn(
                        "w-10 origin-bottom rounded-lg",
                        value === "5" ? "bg-violet-600" : "bg-amber-950/25"
                      )}
                    />
                    <span className="text-sm font-bold">{value}</span>
                  </div>
                ))}
              </div>
            </BentoCard>

            <BentoCard
              title="A face for every name"
              text="Type your name and get your own little creature. Same name, same creature."
              className="bg-rose-400 text-rose-950 md:col-span-2"
            >
              <div className="grid grid-cols-3 gap-3">
                {["Mila", "Omar", "Sofia", "Theo", "Yuki", "Lars"].map((name) => (
                  <motion.span key={name} whileHover={{ scale: 1.15, rotate: 8 }}>
                    <PlayerAvatar name={name} className="h-16 w-16 border-4 border-white" />
                  </motion.span>
                ))}
              </div>
            </BentoCard>

            <BentoCard
              title="Just watching?"
              text="Join as a spectator to follow along without voting."
              className="bg-teal-400 text-teal-950 md:col-span-2"
            >
              <span className="absolute -left-14 -top-14 h-48 w-48 rounded-br-full bg-teal-300" />
              <span className="relative flex h-28 w-28 items-center justify-center rounded-full bg-white">
                <Eye className="h-12 w-12" />
              </span>
            </BentoCard>

            <BentoCard
              title="Works on your phone"
              text="The whole table fits a small screen, in light or dark mode."
              className="bg-slate-900 text-white dark:bg-slate-800 md:col-span-2"
            >
              <span className="absolute -right-10 -top-10 h-40 w-40 rotate-12 rounded-3xl bg-violet-600" />
              <Smartphone className="relative h-28 w-28" strokeWidth={1.25} />
            </BentoCard>
          </div>
        </section>

        {/* Closing call to action */}
        <section className="px-5 pb-8 sm:px-8">
          <div className="relative mx-auto flex max-w-7xl flex-col items-center overflow-hidden rounded-[2.5rem] bg-violet-600 px-6 py-20 text-center text-white sm:py-28">
            <span aria-hidden className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-amber-400" />
            <span aria-hidden className="absolute -right-10 -top-10 h-44 w-44 rounded-bl-full bg-teal-400" />
            <Suit name="heart" className="absolute -bottom-6 right-8 h-28 w-28 rotate-12 text-rose-400 sm:right-24 sm:h-40 sm:w-40" />
            <h2 className="relative text-balance text-3xl font-bold tracking-tight sm:text-5xl">
              Your team is one link away
            </h2>
            <motion.button
              type="button"
              onClick={backToForm}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="relative mt-8 rounded-2xl bg-white px-8 py-4 font-semibold text-violet-700 shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/50"
            >
              Start a room
            </motion.button>
          </div>
        </section>

        <footer className="px-5 pb-8 text-center text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
          Made with ❤️ by Cursor using Claude Sonnet 4.6 — for the mankind
        </footer>

        {creating && <Loader fullscreen label="Creating session…" />}
      </main>
    </MotionConfig>
  );
}
