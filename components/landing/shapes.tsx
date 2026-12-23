"use client";

import { motion, useTransform, type MotionValue } from "framer-motion";
import { cn } from "@/lib/utils";

const SUITS = {
  spade:
    "M12 2C17 8 21 10.5 21 14.5 21 17.5 19 19 17 19c-1.6 0-3-.7-3.8-2 .2 2 1 3.6 2.3 5h-7c1.3-1.4 2.1-3 2.3-5C10 18.3 8.6 19 7 19c-2 0-4-1.5-4-4.5C3 10.5 7 8 12 2Z",
  heart:
    "M12 21C5 15 2 11.5 2 7.8 2 5 4.2 3 6.8 3 9 3 11 4.2 12 6c1-1.8 3-3 5.2-3C19.8 3 22 5 22 7.8 22 11.5 19 15 12 21Z",
  diamond: "M12 2 20 12 12 22 4 12Z",
  club: "M12 2a4.6 4.6 0 0 1 4.2 6.6A4.6 4.6 0 1 1 13.2 16c.2 2.4 1 4.4 2.3 6h-7c1.3-1.6 2.1-3.6 2.3-6A4.6 4.6 0 1 1 7.8 8.6 4.6 4.6 0 0 1 12 2Z",
};

export type SuitName = keyof typeof SUITS;

export function Suit({ name, className }: { name: SuitName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
      <path d={SUITS[name]} />
    </svg>
  );
}

type FloatingSuitProps = {
  name: SuitName;
  /** Position, size and colour */
  className: string;
  /** Pointer position, -0.5 to 0.5 */
  x: MotionValue<number>;
  y: MotionValue<number>;
  /** How far it follows the pointer, in px */
  depth: number;
  rotate: number;
  delay: number;
};

/** Pops in, bobs gently and drifts with the pointer. */
export function FloatingSuit({ name, className, x, y, depth, rotate, delay }: FloatingSuitProps) {
  const dx = useTransform(x, (v) => v * depth);
  const dy = useTransform(y, (v) => v * depth);

  return (
    <motion.div
      aria-hidden
      className={cn("pointer-events-none absolute", className)}
      style={{ x: dx, y: dy }}
    >
      <motion.div
        initial={{ scale: 0, rotate: rotate - 90 }}
        animate={{ scale: 1, rotate }}
        transition={{ type: "spring", stiffness: 160, damping: 14, delay }}
      >
        <motion.div
          animate={{ y: [0, -12, 0], rotate: [0, 5, 0] }}
          transition={{ duration: 5 + delay * 4, repeat: Infinity, ease: "easeInOut" }}
        >
          <Suit name={name} className="h-full w-full" />
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

const V = "#6f49d0";
const L = "#c3b1f0";
const Y = "#fbbf24";
const P = "#fb7185";
const T = "#2dd4bf";

/** One 40x40 tile each: background, shape colour, shape */
const TILES: [string, string, "quarter" | "half" | "circle" | "leaf" | SuitName, number][] = [
  [V, Y, "quarter", 0],
  [L, V, "spade", 0],
  [Y, P, "half", 90],
  [T, V, "leaf", 0],
  [P, "#fff", "heart", 0],
  [V, L, "circle", 0],
  [L, P, "quarter", 180],
  [Y, V, "diamond", 0],
  [V, T, "half", 180],
  [P, Y, "leaf", 90],
  [T, "#fff", "club", 0],
  [L, V, "quarter", 270],
];

/** Row of colourful geometric tiles; each one spins a quarter turn on hover. */
export function ShapeStrip({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("grid grid-cols-6 overflow-hidden lg:grid-cols-12", className)}>
      {TILES.map(([background, fill, shape, angle], i) => (
        <motion.div
          key={i}
          className="aspect-square"
          style={{ background }}
          initial={{ scale: 0.4, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 240, damping: 20, delay: i * 0.04 }}
        >
          <motion.svg
            viewBox="0 0 40 40"
            className="h-full w-full"
            whileHover={{ rotate: 90 }}
            transition={{ type: "spring", stiffness: 200, damping: 14 }}
          >
            <g fill={fill} transform={`rotate(${angle} 20 20)`}>
              {shape === "quarter" && <path d="M0 0H40A40 40 0 0 1 0 40Z" />}
              {shape === "half" && <path d="M0 20A20 20 0 0 1 40 20Z" />}
              {shape === "circle" && <circle cx="20" cy="20" r="12" />}
              {shape === "leaf" && <path d="M0 0H20A20 20 0 0 1 40 20V40H20A20 20 0 0 1 0 20Z" />}
              {shape in SUITS && (
                <path d={SUITS[shape as SuitName]} transform="translate(8 8)" />
              )}
            </g>
          </motion.svg>
        </motion.div>
      ))}
    </div>
  );
}
