"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Shuffle } from "lucide-react";
import { PlayerAvatar } from "@/components/player-avatar";
import { AVATAR_GROUPS } from "@/lib/avatars";
import { cn } from "@/lib/utils";

type AvatarPickerProps = {
  /** Used for the monster that is generated from the name */
  name: string;
  /** Undefined means that generated monster */
  value: string | undefined;
  onChange: (avatar: string | undefined) => void;
};

export function AvatarPicker({ name, value, onChange }: AvatarPickerProps) {
  const [tab, setTab] = useState(0);
  const group = AVATAR_GROUPS[tab];
  const options: { id: string | undefined; label: string }[] =
    group.title === "Monsters"
      ? [{ id: undefined, label: "Made from your name" }, ...group.avatars]
      : group.avatars;

  function shuffle() {
    const others = options.filter((o) => o.id !== value);
    onChange(others[Math.floor(Math.random() * others.length)].id);
  }

  return (
    <div role="group" aria-label="Avatar" className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-sm font-semibold">
        Pick an avatar
        <button
          type="button"
          onClick={shuffle}
          className="group flex items-center gap-1.5 rounded-lg px-1.5 py-0.5 font-medium text-violet-700 transition-colors hover:text-violet-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 dark:text-violet-300"
        >
          <Shuffle className="h-4 w-4 transition-transform duration-300 group-active:rotate-180" />
          Shuffle
        </button>
      </div>

      <div className="grid grid-cols-3 border-b border-slate-200 dark:border-slate-800">
        {AVATAR_GROUPS.map(({ title }, i) => (
          <button
            key={title}
            type="button"
            aria-pressed={i === tab}
            onClick={() => setTab(i)}
            className={cn(
              "relative rounded-t-lg py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500",
              i === tab
                ? "text-violet-700 dark:text-violet-300"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            )}
          >
            {title}
            {i === tab && (
              <motion.span
                layoutId="avatar-tab"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
                className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-violet-600 dark:bg-violet-400"
              />
            )}
          </button>
        ))}
      </div>

      <div key={tab} className="grid grid-cols-6 gap-2 pt-1">
        {options.map((option, i) => {
          const selected = option.id === value;
          return (
            <motion.button
              key={option.id ?? "generated"}
              type="button"
              aria-label={option.label}
              title={option.label}
              aria-pressed={selected}
              onClick={() => onChange(option.id)}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ y: -3, scale: 1.06 }}
              whileTap={{ scale: 0.9 }}
              transition={{ type: "spring", stiffness: 480, damping: 24, delay: i * 0.015 }}
              className={cn(
                "aspect-square rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950",
                selected &&
                  "ring-[3px] ring-violet-600 ring-offset-2 ring-offset-slate-50 dark:ring-violet-400 dark:ring-offset-slate-950"
              )}
            >
              <PlayerAvatar name={name} avatar={option.id} className="h-full w-full rounded-2xl" />
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
