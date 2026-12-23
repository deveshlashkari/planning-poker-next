"use client";

import { useCallback, useEffect, useState } from "react";
import { countdownSound, revealSound, soundOnSound } from "@/lib/sounds";

const STORAGE_KEY = "planning-poker-sound";
/** If the browser unblocks audio later than this, the moment has passed: stay silent */
const MAX_LATE_MS = 300;

let audioContext: AudioContext | null = null;

function play(sound: (ctx: AudioContext, out: AudioNode, at: number) => void) {
  try {
    audioContext ??= new AudioContext();
  } catch {
    return; // Web Audio unavailable
  }
  const ctx = audioContext;
  const start = () => sound(ctx, ctx.destination, ctx.currentTime + 0.02);
  if (ctx.state === "running") {
    start();
    return;
  }
  // Browsers keep audio suspended until the user has interacted with the page
  const requested = performance.now();
  ctx
    .resume()
    .then(() => {
      if (performance.now() - requested < MAX_LATE_MS) start();
    })
    .catch(() => {});
}

export function useRevealSound() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    try {
      setEnabled(window.localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      setEnabled(false);
    }
  }, []);

  const setSoundEnabled = useCallback((next: boolean) => {
    setEnabled(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // ignore
    }
    if (next) play(soundOnSound);
  }, []);

  const playRevealSound = useCallback(
    (consensus: boolean) => {
      if (enabled) play((ctx, out, at) => revealSound(ctx, out, at, consensus));
    },
    [enabled]
  );

  const playCountdownSound = useCallback(
    (digit: number) => {
      if (enabled) play((ctx, out, at) => countdownSound(ctx, out, at, digit));
    },
    [enabled]
  );

  return {
    soundEnabled: enabled,
    setSoundEnabled,
    playRevealSound,
    playCountdownSound,
  };
}
