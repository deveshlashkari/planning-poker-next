"use client";

import { createPortal } from "react-dom";
import { InfinitySpin } from "react-loader-spinner";
import { cn } from "@/lib/utils";

type LoaderProps = {
  /** Optional status text under the spinner */
  label?: string;
  /** Full-viewport dimmed overlay (blocks interaction) */
  fullscreen?: boolean;
  /**
   * Approximate display width in px (clamped for small screens).
   * InfinitySpin’s path is drawn for a fixed viewBox — we scale via CSS.
   */
  size?: number;
  className?: string;
};

const SKY = "#0ea5e9"; // sky-500 — matches primary UI accent
/** Native InfinitySpin design width — keep this so the path stays centered in the viewBox */
const INFINITY_NATIVE_WIDTH = 200;

export function Loader({
  label,
  fullscreen = false,
  size = 220,
  className,
}: LoaderProps) {
  const displayWidth = `min(${size}px, 55vw)`;

  const spinner = (
    <div
      className={cn(
        "flex w-full flex-col items-center justify-center gap-3",
        className
      )}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      {/*
        InfinitySpin only accepts `width`/`color`. Passing a larger width expands
        the viewBox and left-shifts the fixed path — so we keep native width and
        scale the SVG with CSS instead.
      */}
      <div
        className="flex items-center justify-center [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:w-full"
        style={{ width: displayWidth }}
      >
        <InfinitySpin width={String(INFINITY_NATIVE_WIDTH)} color={SKY} />
      </div>
      {label ? (
        <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {label}
        </span>
      ) : null}
    </div>
  );

  if (!fullscreen) return spinner;

  // Portal to body so parent transforms (e.g. Framer Motion) don't trap `fixed`
  const overlay = (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-50/80 backdrop-blur-sm dark:bg-slate-950/80">
      <div className="flex max-w-[min(100%,20rem)] flex-col items-center justify-center px-6">
        {spinner}
      </div>
    </div>
  );

  if (typeof document === "undefined") return null;
  return createPortal(overlay, document.body);
}
