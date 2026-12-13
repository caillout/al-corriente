"use client";

import type { CSSProperties, ReactNode } from "react";

const COLORS = ["#12b76a", "#32d583", "#fdb022", "#f97066", "#36bffa", "#ffffff"];

// Piezas de confeti deterministas (sin Math.random para que el render sea estable).
const PIECES = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2;
  const dist = 90 + ((i * 37) % 70);
  return {
    dx: Math.round(Math.cos(angle) * dist),
    dy: Math.round(Math.sin(angle) * dist * 0.7 - 30),
    rot: (i * 47) % 360,
    color: COLORS[i % COLORS.length],
    delay: (i % 5) * 40,
    w: 6 + (i % 3) * 2,
  };
});

/** Tarjeta verde de "¡Pagado!" con un estallido de confeti al aparecer. */
export function PaidCelebration({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="relative animate-pop overflow-hidden rounded-3xl bg-linear-to-br from-brand-700 to-brand-800 px-5 py-6 text-white shadow-lg shadow-brand-900/20"
    >
      <div className="pointer-events-none absolute left-14 top-10" aria-hidden>
        {PIECES.map((p, i) => (
          <span
            key={i}
            className="absolute block animate-confetti rounded-[2px]"
            style={
              {
                width: p.w,
                height: p.w * 0.45,
                background: p.color,
                animationDelay: `${p.delay}ms`,
                "--dx": `${p.dx}px`,
                "--dy": `${p.dy}px`,
                "--rot": `${p.rot}deg`,
              } as CSSProperties
            }
          />
        ))}
      </div>
      <div className="relative flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
          <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="text-2xl font-bold tracking-tight">{title}</p>
          {children && <div className="mt-1 leading-relaxed text-brand-50">{children}</div>}
        </div>
      </div>
    </div>
  );
}
