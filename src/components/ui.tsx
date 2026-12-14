// Piezas visuales compartidas (sirven en Server y Client Components: no usan hooks).
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

/**
 * Logo de Al Corriente: el mismo símbolo del favicon (public/brand, src/app/icon.svg) + la palabra.
 * Degradado brand-500 (#12b76a) → brand-800 (#05603a). El id del degradado es fijo: si el logo sale dos veces en
 * la misma página, ambas definiciones son idénticas y se ven igual.
 */
export function Logo({ className = "", size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  return (
    <span
      className={cx(
        "inline-flex items-center whitespace-nowrap font-bold tracking-[-0.03em] text-stone-900",
        size === "sm" ? "gap-1.5 text-sm" : size === "lg" ? "gap-2.5 text-3xl" : "gap-2 text-lg sm:text-xl",
        className,
      )}
    >
      <svg viewBox="0 0 512 512" className={size === "sm" ? "size-5" : size === "lg" ? "size-10" : "size-8"} aria-hidden>
        <defs>
          <linearGradient id="al-corriente-logo-g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#12b76a" />
            <stop offset="1" stopColor="#05603a" />
          </linearGradient>
        </defs>
        <rect width="512" height="512" rx="114" fill="url(#al-corriente-logo-g)" />
        <g transform="translate(256 256) scale(1.16) translate(-274 -285)" stroke="#fff" fill="none" strokeWidth="56">
          <circle cx="214" cy="290" r="84" />
          <path d="M306 196 V372 L418 252" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
      <span>Al Corriente</span>
    </span>
  );
}

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cx("rounded-3xl bg-white shadow-[0_1px_2px_rgba(28,25,23,0.06)] ring-1 ring-stone-200/70", className)}
      {...props}
    />
  );
}

export type ChipTone = "green" | "red" | "neutral" | "amber" | "blue";

const toneClass: Record<ChipTone, string> = {
  green: "bg-brand-50 text-brand-700 ring-brand-600/20",
  red: "bg-rose-50 text-rose-700 ring-rose-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/25",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/20",
  neutral: "bg-stone-100 text-stone-600 ring-stone-500/15",
};

export function Chip({ tone, children, dot }: { tone: ChipTone; children: ReactNode; dot?: boolean }) {
  return (
    <span
      className={cx(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold leading-none ring-1 ring-inset",
        toneClass[tone],
      )}
    >
      {dot && (
        <span className="relative flex size-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
          <span className="relative inline-flex size-1.5 rounded-full bg-current" />
        </span>
      )}
      {children}
    </span>
  );
}

export function CustomerStatusChip({ status }: { status: "AL_CORRIENTE" | "ATRASADO" | "LIQUIDADO" }) {
  if (status === "ATRASADO") return <Chip tone="red">Atrasado</Chip>;
  if (status === "LIQUIDADO") return <Chip tone="neutral">✓ Liquidado</Chip>;
  return <Chip tone="green">Al corriente</Chip>;
}

export function ProgressBar({
  value,
  max,
  tone = "green",
  label = "Avance de pagos",
  size = "sm",
}: {
  value: number;
  max: number;
  tone?: "green" | "red";
  label?: string;
  size?: "sm" | "md";
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div
      className={cx("w-full overflow-hidden rounded-full bg-stone-200/80", size === "md" ? "h-2.5" : "h-1.5")}
      role="progressbar"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuetext={`${pct}% pagado`}
    >
      <div
        className={cx("h-full rounded-full transition-[width] duration-700", tone === "red" ? "bg-rose-500" : "bg-brand-500")}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

const avatarColors = [
  "bg-amber-100 text-amber-800",
  "bg-sky-100 text-sky-800",
  "bg-violet-100 text-violet-800",
  "bg-rose-100 text-rose-800",
  "bg-teal-100 text-teal-800",
  "bg-orange-100 text-orange-800",
];

export function Avatar({ name, className = "" }: { name: string; className?: string }) {
  const parts = name.trim().split(/\s+/);
  const initials = ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase();
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span
      className={cx(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-2xl text-sm font-semibold",
        avatarColors[h % avatarColors.length],
        className,
      )}
      aria-hidden
    >
      {initials}
    </span>
  );
}

// Todos los botones miden al menos 44 px de alto (dedo de adulto mayor) y tienen foco visible.
export const btnBase =
  "inline-flex min-h-11 select-none items-center justify-center gap-2 text-center font-semibold transition duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand-600";

export const btn = {
  primary: `${btnBase} rounded-2xl bg-brand-700 px-4 py-3 text-sm text-white shadow-sm shadow-brand-900/20 hover:bg-brand-800`,
  secondary: `${btnBase} rounded-2xl bg-white px-4 py-3 text-sm text-stone-800 ring-1 ring-stone-300 hover:bg-stone-50 hover:ring-stone-400`,
  ghost: `${btnBase} rounded-xl px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-200/60 hover:text-stone-900`,
  whatsapp: `${btnBase} rounded-2xl bg-[#25D366] px-4 py-3 text-sm text-[#06361b] shadow-sm hover:brightness-95`,
};

export const inputClass =
  "block min-h-12 w-full rounded-2xl border-0 bg-white px-4 py-3 text-base text-stone-900 ring-1 ring-stone-300 transition-shadow placeholder:text-stone-400 hover:ring-stone-400 focus:outline-none focus:ring-2 focus:ring-brand-600 aria-[invalid=true]:bg-rose-50/40 aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-rose-400";

/** Tarjetas de opción (radio) como en "¿Cada cuándo paga?": el input real va oculto pero el foco se ve. */
export function optionCard(selected: boolean) {
  return cx(
    "cursor-pointer rounded-2xl ring-1 transition has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-brand-600",
    selected ? "bg-brand-50 text-brand-800 ring-2 ring-brand-600" : "bg-white text-stone-800 ring-stone-300 hover:bg-stone-50 hover:ring-stone-400",
  );
}

/** "← Clientes": link de regreso con área de toque cómoda. */
export function backLinkClass() {
  return "-ml-2 inline-flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-medium text-stone-600 transition hover:bg-stone-200/60 hover:text-stone-900";
}

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-stone-800">
        {label}
      </label>
      {children}
      {error ? (
        <p className="flex items-start gap-1.5 text-sm font-medium text-rose-700" id={`${htmlFor}-error`} role="alert">
          <svg viewBox="0 0 20 20" className="mt-0.5 size-4 shrink-0" fill="currentColor" aria-hidden>
            <path d="M10 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm-.75 4.5a.75.75 0 0 1 1.5 0v4a.75.75 0 0 1-1.5 0v-4ZM10 14.5a1 1 0 1 1 0-2 1 1 0 0 1 0 2Z" />
          </svg>
          {error}
        </p>
      ) : hint ? (
        <p className="text-sm text-stone-500" id={`${htmlFor}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function WhatsAppIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M17.47 14.38c-.3-.15-1.75-.86-2.02-.96-.27-.1-.47-.15-.67.15-.2.3-.77.96-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.25-.46-2.38-1.47-.88-.79-1.47-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.2-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.75-.72 2-1.41.25-.69.25-1.29.17-1.41-.07-.12-.27-.2-.57-.35M12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.24-9.44 9.45-9.44 2.52 0 4.89.99 6.67 2.77a9.37 9.37 0 0 1 2.76 6.68c0 5.2-4.24 9.43-9.45 9.43m8.04-17.47A11.3 11.3 0 0 0 12.05.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.96 1.52 5.68L.58 23.7l6.1-1.6a11.3 11.3 0 0 0 5.37 1.37h.01c6.26 0 11.36-5.1 11.37-11.36 0-3.04-1.18-5.89-3.33-8.04" />
    </svg>
  );
}

export function Spinner({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx("animate-spin", className)} fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-2xl bg-stone-200/70", className)} aria-hidden />;
}

/** Ícono redondo para estados vacíos y avisos (en lugar de emojis sueltos). */
export function IconBadge({ children, tone = "green", className = "" }: { children: ReactNode; tone?: "green" | "amber" | "neutral"; className?: string }) {
  return (
    <span
      className={cx(
        "flex size-14 shrink-0 items-center justify-center rounded-2xl",
        tone === "green" ? "bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200" : tone === "amber" ? "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200" : "bg-stone-100 text-stone-600",
        className,
      )}
      aria-hidden
    >
      {children}
    </span>
  );
}

export function BookIcon({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5v-15Z" />
      <path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3" />
      <path d="M9 8h6M9 11.5h4" />
    </svg>
  );
}

export function PhoneBellIcon({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="6" y="2.5" width="12" height="19" rx="3" />
      <path d="M11 18.5h2" />
      <path d="M12 7v4l2 1.5" />
    </svg>
  );
}

/** Pasos numerados (1, 2, 3) para pagar con CoDi. Mismo diseño en la página de pago y en "Mi cuenta". */
export function Steps({ steps }: { steps: readonly ReactNode[] }) {
  return (
    <ol className="space-y-3 text-[0.95rem] leading-snug text-stone-700">
      {steps.map((s, i) => (
        <li key={i} className="flex gap-3">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-700 text-sm font-bold text-white tabular" aria-hidden>
            {i + 1}
          </span>
          <span className="pt-0.5">{s}</span>
        </li>
      ))}
    </ol>
  );
}

export function PeyFooter() {
  return (
    <p className="text-center text-xs leading-relaxed text-stone-500">
      Cobros con CoDi® vía Pey. Al Corriente no es un producto oficial de Pey ni de Banco de México.
    </p>
  );
}

/** Link discreto al aviso de privacidad (/privacidad, página pública). */
export function PrivacyLink({ className = "" }: { className?: string }) {
  return (
    <Link
      href="/privacidad"
      className={cx("text-xs text-stone-500 underline decoration-stone-300 underline-offset-2 transition hover:text-stone-800", className)}
    >
      Aviso de privacidad
    </Link>
  );
}

export const NO_CREDIT_LINE = "Sin intereses ni recargos. Al Corriente no presta ni retiene dinero.";

/** Candado anti-crédito visible: lo mostramos en el alta, en el cliente y en "Mi cuenta". */
export function NoCreditNote({ className = "" }: { className?: string }) {
  return (
    <p className={cx("flex items-start gap-2 text-sm text-stone-600", className)}>
      <svg viewBox="0 0 24 24" className="mt-0.5 size-4 shrink-0 text-brand-600" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3Z" />
        <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{NO_CREDIT_LINE}</span>
    </p>
  );
}
