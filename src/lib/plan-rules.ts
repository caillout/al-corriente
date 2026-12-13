// Reglas de un plan de pagos, compartidas entre el formulario (cliente) y las Server Actions.
// Sin dependencias para que el navegador no cargue nada de más.

export const MIN_PLAN_CENTS = 1; // $0.01
export const MAX_PLAN_PESOS = 9_999_999;
export const MAX_PAYMENTS = 120;

export const MSG = {
  moneyFormat: "Escribe el monto en pesos, por ejemplo 12500 o 12500.50",
  moneyMin: "El monto debe ser de al menos $0.01",
  moneyMax: "Ese monto es demasiado grande",
  // Candado anti-crédito: lo que paga en abonos es exactamente el precio de contado.
  totalAboveCash: "Al Corriente no permite intereses ni recargos: el total debe ser igual al precio de contado",
  totalBelowCash: "El total debe ser igual al precio de contado",
  tooManyPayments: "Cada abono debe ser de al menos $0.01: baja el número de pagos o sube el total",
} as const;

/** "$12,500.50" -> 12500.5; null si no es un monto válido de al menos $0.01. */
export function parseMoneyInput(s: string): number | null {
  const clean = s.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const n = Number(clean);
  return Math.round(n * 100) >= MIN_PLAN_CENTS ? n : null;
}

/** Error del candado anti-crédito (total vs. contado), o undefined si cuadran. */
export function cashMismatch(totalCents: number, cashCents: number): string | undefined {
  if (totalCents > cashCents) return MSG.totalAboveCash;
  if (totalCents < cashCents) return MSG.totalBelowCash;
  return undefined;
}

/** Cada abono debe ser de al menos un centavo. */
export function paymentsFit(totalCents: number, count: number): boolean {
  return totalCents >= count * MIN_PLAN_CENTS;
}
