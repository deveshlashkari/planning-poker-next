"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FloatingThemeToggle } from "@/components/theme-toggle";

type SessionNotFoundProps = {
  /** Optional override for the supporting sentence */
  message?: string | null;
};

export function SessionNotFound({ message }: SessionNotFoundProps) {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center px-4 py-12 text-center">
      <FloatingThemeToggle />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="flex w-full max-w-md flex-col items-center"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
          className="relative mb-2 w-full max-w-[280px] sm:max-w-[320px]"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/illustrations/session-gone.svg"
            alt="Empty poker cards fading into mist"
            width={420}
            height={320}
            className="h-auto w-full dark:opacity-90"
          />
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          className="text-balance text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl"
        >
          This session has vanished
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="mt-3 max-w-sm text-balance text-sm leading-relaxed text-slate-600 dark:text-slate-400 sm:text-base"
        >
          {message ??
            "It may have been closed or removed. The link no longer leads to an active planning room."}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="mt-8"
        >
          <Button asChild size="lg" className="gap-2 px-6">
            <Link href="/">
              <Home className="h-4 w-4" />
              Back to home
            </Link>
          </Button>
        </motion.div>
      </motion.div>
    </main>
  );
}
