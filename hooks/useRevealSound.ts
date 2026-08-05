"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const STORAGE_KEY = "planning-poker-sound";
/** Audience applause SFX on reveal (Mixkit — free license). */
const CLAP_SRC = "/sounds/applause.mp3";
/** Short tick SFX on each countdown digit (Mixkit — free license). */
const TICK_SRC = "/sounds/tick.mp3";
/** Keep applause punchy — full file is longer */
const APPLAUSE_MAX_MS = 3000;
const APPLAUSE_FADE_MS = 400;

function playClip(audio: HTMLAudioElement | null, fallbackSrc: string, volume = 0.7) {
  const clip = audio ?? new Audio(fallbackSrc);
  clip.volume = volume;
  clip.currentTime = 0;
  void clip.play().catch(() => {
    // Autoplay blocked until user enables sound via the toggle
  });
}

export function useRevealSound() {
  const [enabled, setEnabled] = useState(false);
  const clapRef = useRef<HTMLAudioElement | null>(null);
  const tickRef = useRef<HTMLAudioElement | null>(null);
  const applauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fadeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    try {
      setEnabled(window.localStorage.getItem(STORAGE_KEY) === "1");
    } catch {
      setEnabled(false);
    }
  }, []);

  // Preload both clips so countdown / reveal stay snappy
  useEffect(() => {
    if (typeof window === "undefined") return;
    const clap = new Audio(CLAP_SRC);
    const tick = new Audio(TICK_SRC);
    clap.preload = "auto";
    tick.preload = "auto";
    clap.volume = 0.7;
    tick.volume = 0.55;
    clapRef.current = clap;
    tickRef.current = tick;
    return () => {
      if (applauseTimerRef.current) clearTimeout(applauseTimerRef.current);
      if (fadeTimerRef.current) clearInterval(fadeTimerRef.current);
      clap.pause();
      tick.pause();
      clapRef.current = null;
      tickRef.current = null;
    };
  }, []);

  const setSoundEnabled = useCallback((next: boolean) => {
    setEnabled(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // ignore
    }
    // Unlock audio on user gesture when enabling
    if (next && tickRef.current) {
      void tickRef.current
        .play()
        .then(() => {
          tickRef.current?.pause();
          if (tickRef.current) tickRef.current.currentTime = 0;
        })
        .catch(() => {});
    }
  }, []);

  const playRevealSound = useCallback(() => {
    if (!enabled || typeof window === "undefined") return;

    const clip = clapRef.current ?? new Audio(CLAP_SRC);
    clapRef.current = clip;

    if (applauseTimerRef.current) clearTimeout(applauseTimerRef.current);
    if (fadeTimerRef.current) clearInterval(fadeTimerRef.current);

    const peak = 0.7;
    clip.volume = peak;
    clip.currentTime = 0;
    void clip.play().catch(() => {});

    // Fade out in the last slice, then stop at ~3s
    applauseTimerRef.current = setTimeout(() => {
      const startVol = clip.volume;
      const steps = 8;
      const stepMs = APPLAUSE_FADE_MS / steps;
      let i = 0;
      fadeTimerRef.current = setInterval(() => {
        i += 1;
        clip.volume = Math.max(0, startVol * (1 - i / steps));
        if (i >= steps) {
          if (fadeTimerRef.current) clearInterval(fadeTimerRef.current);
          fadeTimerRef.current = null;
          clip.pause();
          clip.currentTime = 0;
          clip.volume = peak;
        }
      }, stepMs);
    }, APPLAUSE_MAX_MS - APPLAUSE_FADE_MS);
  }, [enabled]);

  const playCountdownSound = useCallback(() => {
    if (!enabled || typeof window === "undefined") return;
    playClip(tickRef.current, TICK_SRC, 0.55);
  }, [enabled]);

  return {
    soundEnabled: enabled,
    setSoundEnabled,
    playRevealSound,
    playCountdownSound,
  };
}
