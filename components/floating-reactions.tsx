"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import type { ReactionEmoji } from "@/app/api/sessions/store";
import { reactionGlyph } from "@/components/reaction-picker";

type Floater = {
  id: string;
  glyph: string;
  left: number;
  drift: number;
  duration: number;
  delay: number;
  scale: number;
  rotate: number;
};

type FloatingReactionsContextValue = {
  /** Spawn a Teams-style burst of floating emojis from the bottom */
  burst: (emoji: ReactionEmoji) => void;
};

const FloatingReactionsContext =
  createContext<FloatingReactionsContextValue | null>(null);

export function useFloatingReactions() {
  const ctx = useContext(FloatingReactionsContext);
  if (!ctx) {
    return { burst: (_emoji: ReactionEmoji) => {} };
  }
  return ctx;
}

function makeBurst(emoji: ReactionEmoji): Floater[] {
  const glyph = reactionGlyph(emoji);
  if (!glyph) return [];

  const count = 6 + Math.floor(Math.random() * 5); // 6–10
  const floaters: Floater[] = [];

  for (let i = 0; i < count; i++) {
    floaters.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      glyph,
      left: 8 + Math.random() * 84,
      drift: (Math.random() - 0.5) * 120,
      duration: 2.2 + Math.random() * 1.4,
      delay: Math.random() * 0.35,
      scale: 0.85 + Math.random() * 0.55,
      rotate: (Math.random() - 0.5) * 40,
    });
  }
  return floaters;
}

export function FloatingReactionsProvider({ children }: { children: ReactNode }) {
  const [floaters, setFloaters] = useState<Floater[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const burst = useCallback((emoji: ReactionEmoji) => {
    const next = makeBurst(emoji);
    setFloaters((prev) => [...prev, ...next].slice(-60));
  }, []);

  const remove = useCallback((id: string) => {
    setFloaters((prev) => prev.filter((f) => f.id !== id));
  }, []);

  const value = useMemo(() => ({ burst }), [burst]);

  const overlay =
    mounted && typeof document !== "undefined"
      ? createPortal(
          <div
            className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
            aria-hidden
          >
            <AnimatePresence>
              {floaters.map((f) => (
                <motion.span
                  key={f.id}
                  className="absolute select-none drop-shadow-md"
                  style={{
                    left: `${f.left}%`,
                    bottom: "4%",
                    fontSize: `${1.75 * f.scale}rem`,
                  }}
                  initial={{
                    y: 40,
                    x: 0,
                    opacity: 0,
                    scale: 0.35,
                    rotate: f.rotate * -0.5,
                  }}
                  animate={{
                    y:
                      typeof window !== "undefined"
                        ? -window.innerHeight * 0.92
                        : -800,
                    x: f.drift,
                    opacity: [0, 1, 1, 0],
                    scale: [0.35, f.scale * 1.15, f.scale, f.scale * 0.9],
                    rotate: f.rotate,
                  }}
                  exit={{ opacity: 0 }}
                  transition={{
                    duration: f.duration,
                    delay: f.delay,
                    ease: [0.22, 1, 0.36, 1],
                    opacity: {
                      duration: f.duration,
                      delay: f.delay,
                      times: [0, 0.12, 0.75, 1],
                    },
                  }}
                  onAnimationComplete={() => remove(f.id)}
                >
                  {f.glyph}
                </motion.span>
              ))}
            </AnimatePresence>
          </div>,
          document.body
        )
      : null;

  return (
    <FloatingReactionsContext.Provider value={value}>
      {children}
      {overlay}
    </FloatingReactionsContext.Provider>
  );
}

/**
 * Burst floats when other players' reactions change via Firestore.
 * Own reactions are skipped (burst is fired immediately on click instead).
 */
export function useRemoteReactionBursts(
  reactions: Record<string, ReactionEmoji> | undefined,
  selfPlayerId: string | undefined
) {
  const { burst } = useFloatingReactions();
  const prevRef = useRef<Record<string, ReactionEmoji>>({});

  useEffect(() => {
    const next = reactions ?? {};
    const prev = prevRef.current;

    for (const [playerId, emoji] of Object.entries(next)) {
      if (prev[playerId] === emoji) continue;
      if (playerId === selfPlayerId) continue;
      burst(emoji);
    }

    prevRef.current = { ...next };
  }, [reactions, burst, selfPlayerId]);
}
