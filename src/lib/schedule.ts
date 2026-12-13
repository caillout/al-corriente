// Matemáticas del calendario de pagos. Sin dependencias de DB para poder probarlas solas.
export type Frequency = "WEEKLY" | "BIWEEKLY" | "MONTHLY";

/**
 * Reparte un total (en centavos) en n pagos iguales. Los centavos que sobran
 * se los lleva el último pago, así la suma siempre cuadra exacto.
 */
export function splitCents(totalCents: number, n: number): number[] {
  if (!Number.isInteger(totalCents) || totalCents <= 0) throw new Error("Monto inválido");
  if (!Number.isInteger(n) || n < 1) throw new Error("Número de pagos inválido");
  const base = Math.floor(totalCents / n);
  const out = Array.from({ length: n }, () => base);
  out[n - 1] = totalCents - base * (n - 1);
  return out;
}

export function centsToDecimalString(cents: number): string {
  return (cents / 100).toFixed(2);
}

/**
 * Convierte "YYYY-MM-DD" (fecha de calendario en CDMX) a un instante guardable.
 * Usamos las 12:00 UTC (06:00 en CDMX) para que la fecha no se mueva de día
 * al formatearla en cualquier zona de América.
 */
export function calendarDateToUTC(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12));
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

/**
 * Fechas de vencimiento a partir de la fecha de inicio (primer pago = fecha de inicio).
 * Semanal: cada 7 días. Quincenal: cada 15 días. Mensual: mismo día de cada mes
 * (si el mes es más corto, cae en su último día: 31 ene -> 28 feb -> 31 mar).
 */
export function dueDates(startKey: string, n: number, frequency: Frequency): Date[] {
  const [y, m, d] = startKey.split("-").map(Number);
  const dates: Date[] = [];
  for (let i = 0; i < n; i++) {
    if (frequency === "MONTHLY") {
      const mi = m - 1 + i;
      const year = y + Math.floor(mi / 12);
      const month = ((mi % 12) + 12) % 12;
      const day = Math.min(d, daysInMonth(year, month));
      dates.push(new Date(Date.UTC(year, month, day, 12)));
    } else {
      const step = frequency === "WEEKLY" ? 7 : 15;
      dates.push(new Date(Date.UTC(y, m - 1, d + i * step, 12)));
    }
  }
  return dates;
}

export interface ScheduledInstallment {
  number: number;
  amount: string; // decimal con 2 cifras, listo para Prisma
  dueDate: Date;
}

export function buildSchedule(
  totalCents: number,
  n: number,
  frequency: Frequency,
  startKey: string,
): ScheduledInstallment[] {
  const amounts = splitCents(totalCents, n);
  const dates = dueDates(startKey, n, frequency);
  return amounts.map((cents, i) => ({
    number: i + 1,
    amount: centsToDecimalString(cents),
    dueDate: dates[i],
  }));
}
