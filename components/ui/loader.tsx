"use client";

import { createPortal } from "react-dom";
import { Suit, type SuitName } from "@/components/landing/shapes";
import { cn } from "@/lib/utils";

type LoaderProps = {
  /** Optional status text under the cards */
  label?: string;
  /** Full-viewport dimmed overlay (blocks interaction) */
  fullscreen?: boolean;
  /** Card height in px */
  size?: number;
};

const CARDS: { suit: SuitName; color: string }[] = [
  { suit: "spade", color: "bg-violet-600 text-white" },
  { suit: "heart", color: "bg-rose-400 text-white" },
  { suit: "diamond", color: "bg-amber-400 text-violet-700" },
  { suit: "club", color: "bg-teal-400 text-white" },
];

/** A little deck that keeps shuffling: the front card slides out and goes to the back. */
export function Loader({ label, fullscreen = false, size = 104 }: LoaderProps) {
  const deck = (
    <div
      className="flex flex-col items-center justify-center gap-7"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div aria-hidden className="relative isolate" style={{ height: size, width: size * 0.72 }}>
        {CARDS.map(({ suit, color }, i) => (
          <span
            key={suit}
            className={cn(
              "loader-card absolute inset-0 flex items-center justify-center rounded-2xl shadow-lg shadow-violet-950/15",
              color
            )}
            style={{ animationDelay: `${i * -0.7}s` }}
          >
            <Suit name={suit} className="h-2/5" />
          </span>
        ))}
      </div>
      {label ? (
        <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
          {label}
        </span>
      ) : null}
    </div>
  );

  if (!fullscreen) return deck;

  if (typeof document === "undefined") return null;
  // Portal to body so parent transforms (e.g. Framer Motion) don't trap `fixed`
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-50/85 px-6 backdrop-blur-md dark:bg-slate-950/85">
      {deck}
    </div>,
    document.body
  );
}
