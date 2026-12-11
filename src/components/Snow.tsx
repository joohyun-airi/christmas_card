"use client";

import { useEffect, useRef } from "react";

type Flake = {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
  sway: number;
  alpha: number;
};

/**
 * 화면 전체에 잔잔하게 눈을 내린다. 클릭은 통과하고, 탭이 숨겨지면 requestAnimationFrame이 멈춘다.
 * 크림색 배경에서도 보이도록 눈송이 스프라이트에 옅은 그림자를 넣는다.
 */
export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const sprite = document.createElement("canvas");
    sprite.width = sprite.height = 32;
    const s = sprite.getContext("2d")!;
    s.shadowColor = "rgba(80, 95, 120, 0.5)";
    s.shadowBlur = 5;
    s.fillStyle = "#ffffff";
    s.beginPath();
    s.arc(16, 16, 9, 0, Math.PI * 2);
    s.fill();

    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    const spawn = (anywhere: boolean): Flake => ({
      x: Math.random() * w,
      y: anywhere ? Math.random() * h : -10,
      r: 1.6 + Math.random() * 2.8,
      speed: 0.35 + Math.random() * 0.75,
      phase: Math.random() * Math.PI * 2,
      sway: 0.3 + Math.random() * 0.7,
      alpha: 0.55 + Math.random() * 0.45,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(90, Math.max(25, (w * h) / 15000)));
      flakes = Array.from(
        { length: count },
        (_, i) => flakes[i] ?? spawn(true),
      );
    };
    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(now - last, 50) / 16.67; // 60fps 기준 배수
      last = now;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.speed * dt * (0.6 + f.r / 4);
        f.x += Math.sin(f.phase + f.y / 45) * f.sway * 0.35 * dt;
        if (f.y > h + 10 || f.x < -10 || f.x > w + 10) flakes[i] = spawn(false);
        ctx.globalAlpha = f.alpha;
        const size = f.r * 3.6; // 스프라이트 안 원(반지름 9/32)에 맞춘 크기
        ctx.drawImage(sprite, f.x - size / 2, f.y - size / 2, size, size);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[8000]"
    />
  );
}
