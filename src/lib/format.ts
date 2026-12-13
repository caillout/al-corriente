// Formato de dinero y fechas para México. Todas las fechas se interpretan en CDMX.
export const TZ = "America/Mexico_City";

const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" });
const mxnShort = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});

type Moneyish = number | string | { toString(): string };

export function toNumber(v: Moneyish): number {
  return typeof v === "number" ? v : Number(v.toString());
}

export function toCents(v: Moneyish): number {
  return Math.round(toNumber(v) * 100);
}

/** $1,234.50 */
export function money(v: Moneyish): string {
  return mxn.format(toNumber(v));
}

/** $1,235 (sin centavos si es entero) */
export function moneyShort(v: Moneyish): string {
  const n = toNumber(v);
  return Number.isInteger(n) ? mxnShort.format(n) : mxn.format(n);
}

const keyFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "2026-12-13" según el calendario de CDMX. */
export function dateKey(d: Date): string {
  return keyFmt.format(d);
}

/** Hoy en CDMX, como "YYYY-MM-DD". */
export function todayKey(now: Date = new Date()): string {
  return dateKey(now);
}

/** Inicio del día de hoy en CDMX como instante UTC (CDMX es UTC-6 todo el año desde 2022). */
export function startOfTodayMX(now: Date = new Date()): Date {
  const [y, m, d] = todayKey(now).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 6));
}

/** Inicio del mes actual en CDMX como instante UTC. */
export function startOfMonthMX(now: Date = new Date()): Date {
  const [y, m] = todayKey(now).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1, 6));
}

const dayFmt = new Intl.DateTimeFormat("es-MX", { timeZone: TZ, day: "numeric", month: "short" });
const dayYearFmt = new Intl.DateTimeFormat("es-MX", {
  timeZone: TZ,
  day: "numeric",
  month: "short",
  year: "numeric",
});
const longFmt = new Intl.DateTimeFormat("es-MX", {
  timeZone: TZ,
  weekday: "long",
  day: "numeric",
  month: "long",
});
const timeFmt = new Intl.DateTimeFormat("es-MX", { timeZone: TZ, hour: "numeric", minute: "2-digit" });

function clean(s: string) {
  return s.replace(/\./g, "");
}

/** "13 dic" (agrega el año si no es el actual) */
export function shortDate(d: Date, now: Date = new Date()): string {
  const sameYear = dateKey(d).slice(0, 4) === todayKey(now).slice(0, 4);
  return clean((sameYear ? dayFmt : dayYearFmt).format(d));
}

/** "domingo 13 de diciembre" */
export function longDate(d: Date): string {
  return longFmt.format(d);
}

export function time(d: Date): string {
  return timeFmt.format(d);
}

/** Días entre hoy (CDMX) y la fecha: negativo = ya pasó. */
export function daysFromToday(d: Date, now: Date = new Date()): number {
  const a = Date.parse(dateKey(d) + "T00:00:00Z");
  const b = Date.parse(todayKey(now) + "T00:00:00Z");
  return Math.round((a - b) / 86_400_000);
}

/** "hoy", "mañana", "en 5 días", "hace 3 días" */
export function relativeDay(d: Date, now: Date = new Date()): string {
  const n = daysFromToday(d, now);
  if (n === 0) return "hoy";
  if (n === 1) return "mañana";
  if (n === -1) return "ayer";
  if (n > 1) return `en ${n} días`;
  return `hace ${-n} días`;
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** 4421234567 -> 442 123 4567 */
export function prettyPhone(p: string): string {
  return p.length === 10 ? `${p.slice(0, 3)} ${p.slice(3, 6)} ${p.slice(6)}` : p;
}

export const FREQUENCY_LABEL = {
  WEEKLY: "semanal",
  BIWEEKLY: "quincenal",
  MONTHLY: "mensual",
} as const;
