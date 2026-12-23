"use client";

import type { ReactionEmoji } from "@/app/api/sessions/store";
import { cn } from "@/lib/utils";

const OPTIONS: { emoji: ReactionEmoji; label: string; glyph: string }[] = [
  { emoji: "thumb", label: "Thumbs up", glyph: "👍" },
  { emoji: "think", label: "Thinking", glyph: "🤔" },
  { emoji: "fire", label: "Fire", glyph: "🔥" },
];

export function reactionGlyph(emoji: ReactionEmoji | undefined): string | null {
  if (!emoji) return null;
  return OPTIONS.find((o) => o.emoji === emoji)?.glyph ?? null;
}

type ReactionPickerProps = {
  selected?: ReactionEmoji;
  disabled?: boolean;
  onSelect: (emoji: ReactionEmoji) => void;
  className?: string;
};

export function ReactionPicker({
  selected,
  disabled,
  onSelect,
  className,
}: ReactionPickerProps) {
  return (
    <div
      className={cn("flex items-center justify-center gap-2", className)}
      role="group"
      aria-label="Reactions"
    >
      {OPTIONS.map(({ emoji, label, glyph }) => (
        <button
          key={emoji}
          type="button"
          title={label}
          disabled={disabled}
          onClick={() => onSelect(emoji)}
          className={cn(
            "flex h-10 w-10 items-center justify-center rounded-xl border text-lg transition-colors",
            selected === emoji
              ? "border-violet-400 bg-violet-500/15 ring-2 ring-violet-500/30"
              : "border-slate-300 bg-white/80 hover:border-violet-400 hover:bg-violet-50 dark:border-slate-700 dark:bg-slate-900/70 dark:hover:bg-slate-800",
            disabled && "cursor-not-allowed opacity-50"
          )}
        >
          <span aria-hidden>{glyph}</span>
          <span className="sr-only">{label}</span>
        </button>
      ))}
    </div>
  );
}
