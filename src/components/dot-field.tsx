"use client";

import { useEffect, useRef } from "react";

const GAP = 26;
const RADIUS = 190;
const IDLE_AFTER = 4000;

/**
 * Site wide background: a faint dot grid with a light that follows the
 * pointer. When the pointer is idle (or on touch screens) the light drifts
 * slowly on its own.
 */
export function DotField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const accent =
      getComputedStyle(document.documentElement)
        .getPropertyValue("--accent")
        .trim() || "#7ee0b5";

    let width = 0;
    let height = 0;
    let dpr = 1;
    let frame = 0;
    const base = document.createElement("canvas");

    const pointer = { x: 0, y: 0, lastMove: -Infinity };
    const light = { x: -1000, y: -1000 };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;

      for (const c of [canvas, base]) {
        c.width = Math.round(width * dpr);
        c.height = Math.round(height * dpr);
      }
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      // The static grid is drawn once and copied on every frame
      const b = base.getContext("2d")!;
      b.setTransform(dpr, 0, 0, dpr, 0, 0);
      b.clearRect(0, 0, width, height);
      b.fillStyle = "rgba(139, 146, 156, 0.16)";
      for (let x = GAP / 2; x < width; x += GAP) {
        for (let y = GAP / 2; y < height; y += GAP) {
          b.beginPath();
          b.arc(x, y, 1, 0, Math.PI * 2);
          b.fill();
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduceMotion) {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(base, 0, 0, width, height);
      }
    };

    const draw = (time: number) => {
      const idle = time - pointer.lastMove > IDLE_AFTER;
      const targetX = idle
        ? width * (0.5 + 0.38 * Math.sin(time / 9000))
        : pointer.x;
      const targetY = idle
        ? height * (0.4 + 0.3 * Math.sin(time / 6500 + 1.3))
        : pointer.y;

      if (light.x < -500) {
        light.x = targetX;
        light.y = targetY;
      }
      const ease = idle ? 0.02 : 0.15;
      light.x += (targetX - light.x) * ease;
      light.y += (targetY - light.y) * ease;

      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(base, 0, 0, width, height);

      // Soft glow under the light
      const glow = ctx.createRadialGradient(
        light.x,
        light.y,
        0,
        light.x,
        light.y,
        RADIUS * 1.6,
      );
      glow.addColorStop(0, `${accent}1f`);
      glow.addColorStop(1, `${accent}00`);
      ctx.fillStyle = glow;
      ctx.fillRect(
        light.x - RADIUS * 1.6,
        light.y - RADIUS * 1.6,
        RADIUS * 3.2,
        RADIUS * 3.2,
      );

      // Dots near the light grow and take the accent color
      ctx.fillStyle = accent;
      const startX = Math.floor((light.x - RADIUS) / GAP) * GAP + GAP / 2;
      const startY = Math.floor((light.y - RADIUS) / GAP) * GAP + GAP / 2;
      for (let x = startX; x < light.x + RADIUS; x += GAP) {
        for (let y = startY; y < light.y + RADIUS; y += GAP) {
          const distance = Math.hypot(x - light.x, y - light.y);
          if (distance >= RADIUS) continue;
          const strength = (1 - distance / RADIUS) ** 1.6;
          ctx.globalAlpha = 0.15 + strength * 0.85;
          ctx.beginPath();
          ctx.arc(x, y, 1 + strength * 1.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      frame = requestAnimationFrame(draw);
    };

    const onPointerMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.lastMove = performance.now();
    };

    const onVisibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) frame = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener("resize", resize);

    if (!reduceMotion) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);
      frame = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10"
    />
  );
}
