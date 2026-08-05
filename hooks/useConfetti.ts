"use client";

import { useCallback, useEffect, useRef } from "react";

type ConfettiPiece = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rot: number;
  vr: number;
};

const COLORS = ["#0ea5e9", "#38bdf8", "#34d399", "#fbbf24", "#f472b6", "#a78bfa"];

/**
 * Lightweight canvas confetti — no extra dependency.
 * Call `fire()` when cards are revealed.
 */
export function useConfetti() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pieces = useRef<ConfettiPiece[]>([]);
  const raf = useRef<number | null>(null);

  const ensureCanvas = useCallback(() => {
    if (typeof document === "undefined") return null;
    if (canvasRef.current) return canvasRef.current;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText =
      "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:60";
    document.body.appendChild(canvas);
    canvasRef.current = canvas;
    return canvas;
  }, []);

  const tick = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    ctx.clearRect(0, 0, w, h);
    pieces.current = pieces.current.filter((p) => p.y < h + 40);
    for (const p of pieces.current) {
      p.vy += 0.18;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    if (pieces.current.length > 0) {
      raf.current = requestAnimationFrame(tick);
    } else {
      raf.current = null;
      ctx.clearRect(0, 0, w, h);
    }
  }, []);

  const fire = useCallback(() => {
    const canvas = ensureCanvas();
    if (!canvas) return;
    const w = window.innerWidth;
    const count = Math.min(120, Math.floor(w / 8));
    for (let i = 0; i < count; i++) {
      pieces.current.push({
        x: w * 0.5 + (Math.random() - 0.5) * w * 0.4,
        y: -20 - Math.random() * 40,
        vx: (Math.random() - 0.5) * 8,
        vy: Math.random() * 4 + 2,
        w: 6 + Math.random() * 6,
        h: 8 + Math.random() * 8,
        color: COLORS[i % COLORS.length],
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
      });
    }
    if (raf.current == null) {
      raf.current = requestAnimationFrame(tick);
    }
  }, [ensureCanvas, tick]);

  useEffect(() => {
    return () => {
      if (raf.current != null) cancelAnimationFrame(raf.current);
      canvasRef.current?.remove();
      canvasRef.current = null;
    };
  }, []);

  return { fire };
}
