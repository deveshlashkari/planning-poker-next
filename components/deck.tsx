'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

const CARD_VALUES = ['0', '1', '2', '3', '5', '8', '13', '20', '40', '100', '?'];

type DeckProps = {
  selected?: string;
  /** True while a vote API call is in flight */
  voting?: boolean;
  onSelect: (value: string) => void;
};

export function Deck({ selected, voting = false, onSelect }: DeckProps) {
  return (
    <div>
      <p className="mb-5 text-center text-sm font-medium text-slate-600 dark:text-slate-300">
        {selected ? 'Changed your mind? Pick another card' : 'Choose your card'}
      </p>
      <div className="flex flex-wrap items-end justify-center gap-x-2 gap-y-3 sm:gap-2.5">
        {CARD_VALUES.map((value, index) => {
          const isActive = selected === value;
          const isPending = voting && isActive;

          return (
            // Outer element deals the card in, inner one handles hover and selection
            <motion.div
              key={value}
              initial={{ y: 90, opacity: 0, rotate: (index - 5) * 4 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 20, delay: index * 0.035 }}
            >
              <motion.button
                type="button"
                disabled={voting}
                initial={false}
                animate={{ y: isActive ? -12 : 0 }}
                whileHover={voting ? undefined : { y: isActive ? -14 : -9, rotate: isActive ? 0 : -2 }}
                whileTap={voting ? undefined : { scale: 0.92 }}
                transition={{ type: 'spring', stiffness: 500, damping: 22 }}
                aria-pressed={isActive}
                aria-busy={isPending || undefined}
                onClick={() => onSelect(value)}
                className={cn(
                  'relative flex h-15 w-11 items-center justify-center rounded-xl border text-base font-bold tabular-nums shadow-md transition-colors sm:h-20 sm:w-13 sm:text-lg',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950',
                  isActive
                    ? 'border-violet-600 bg-violet-600 text-white shadow-lg shadow-violet-600/40'
                    : 'border-slate-200 bg-white text-violet-700 hover:border-violet-400 dark:border-slate-700 dark:bg-slate-900 dark:text-violet-300 dark:hover:border-violet-400'
                )}
              >
                {/* Chasing border while vote is saving */}
                {isPending && (
                  <span
                    aria-hidden
                    className="vote-pending-ring pointer-events-none absolute -inset-[3px] rounded-[0.9rem]"
                  >
                    <span className="vote-pending-spin" />
                  </span>
                )}
                <span className="relative z-10">{value}</span>
              </motion.button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
