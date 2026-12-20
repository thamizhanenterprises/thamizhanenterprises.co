"use client";

import { useEffect, useRef } from "react";

/**
 * The old site's starfield, rebuilt to be cheap: fewer stars on small
 * screens, capped device-pixel-ratio, paused when off-screen or when the
 * tab is hidden, and a single static frame for reduced-motion users.
 */
export function StarField() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = 0;
    let h = 0;
    let raf = 0;
    let visible = true;

    type Star = { x: number; y: number; r: number; v: number; a: number; da: number };
    let stars: Star[] = [];
    let shoot: { x: number; y: number; len: number; v: number; life: number } | null = null;
    let nextShoot = performance.now() + 2500;
    // Star colour comes from the theme (--star = "r, g, b"); lighter touch in light mode.
    let rgb = "255, 255, 255";
    let strength = 1;
    const readTheme = () => {
      rgb = getComputedStyle(document.documentElement).getPropertyValue("--star").trim() || "255, 255, 255";
      strength = document.documentElement.classList.contains("dark") ? 1 : 0.35;
    };
    readTheme();

    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(220, (w * h) / 6500));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: Math.random() * 1.2 + 0.2,
        v: Math.random() * 0.25 + 0.05,
        a: Math.random(),
        da: (Math.random() * 0.012 + 0.003) * (Math.random() < 0.5 ? -1 : 1),
      }));
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        if (!reduce) {
          s.y += s.v;
          if (s.y > h) {
            s.y = 0;
            s.x = Math.random() * w;
          }
          s.a += s.da;
          if (s.a <= 0.1 || s.a >= 1) s.da = -s.da;
        }
        ctx.globalAlpha = s.a * strength;
        ctx.fillStyle = `rgb(${rgb})`;
        ctx.fillRect(s.x, s.y, s.r * 1.6, s.r * 1.6);
      }
      ctx.globalAlpha = 1;

      if (!reduce) {
        if (!shoot && t > nextShoot) {
          shoot = { x: Math.random() * w * 0.7, y: Math.random() * h * 0.3, len: 90 + Math.random() * 90, v: 9 + Math.random() * 5, life: 1 };
        }
        if (shoot) {
          shoot.x += shoot.v * 0.85;
          shoot.y += shoot.v * 0.5;
          shoot.life -= 0.012;
          const g = ctx.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.len * 0.85, shoot.y - shoot.len * 0.5);
          g.addColorStop(0, `rgba(${rgb},${shoot.life * strength})`);
          g.addColorStop(1, `rgba(${rgb},0)`);
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(shoot.x, shoot.y);
          ctx.lineTo(shoot.x - shoot.len * 0.85, shoot.y - shoot.len * 0.5);
          ctx.stroke();
          if (shoot.life <= 0 || shoot.x > w + 100 || shoot.y > h + 100) {
            shoot = null;
            nextShoot = t + 4000 + Math.random() * 5000;
          }
        }
      }
    };

    const loop = (t: number) => {
      draw(t);
      if (visible && !document.hidden && !reduce) raf = requestAnimationFrame(loop);
    };
    const start = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(loop);
    };

    resize();
    start();

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);
    const onVis = () => !document.hidden && visible && start();
    document.addEventListener("visibilitychange", onVis);
    const mo = new MutationObserver(() => {
      readTheme();
      if (reduce) draw(0);
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    const ro = new ResizeObserver(() => {
      resize();
      if (reduce) draw(0);
    });
    ro.observe(canvas);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return <canvas ref={ref} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />;
}
