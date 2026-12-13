// Marcar un abono como pagado, con la misma regla en todos lados (webhook, reconciliación, efectivo).
import "server-only";
import type { PaymentMethod, Prisma } from "@/generated/prisma/client";

type Tx = Prisma.TransactionClient;

/**
 * Marca el abono PAID solo si todavía no lo estaba (UPDATE condicional: si dos pagos llegan a la vez,
 * Postgres serializa la fila y el segundo ve count = 0, así que se trata como pago doble).
 * Si lo marcó: cancela en nuestra base los demás cobros pendientes del abono (en Pey siguen vivos
 * hasta que vencen; Pey no tiene endpoint para cancelar) y cierra el plan si ya no queda nada.
 */
export async function settleInstallment(
  tx: Tx,
  installmentId: string,
  paidAt: Date,
  method: PaymentMethod,
  exceptChargeId?: string,
): Promise<{ settled: false } | { settled: true; planCompleted: boolean }> {
  const r = await tx.installment.updateMany({
    where: { id: installmentId, status: { not: "PAID" } },
    data: { status: "PAID", paidAt, method },
  });
  if (r.count === 0) return { settled: false };

  await tx.charge.updateMany({
    where: { installmentId, status: "PENDING", ...(exceptChargeId ? { id: { not: exceptChargeId } } : {}) },
    data: { status: "CANCELLED" },
  });

  const inst = await tx.installment.findUniqueOrThrow({ where: { id: installmentId }, select: { planId: true } });
  const remaining = await tx.installment.count({ where: { planId: inst.planId, status: { not: "PAID" } } });
  if (remaining === 0) {
    await tx.paymentPlan.update({ where: { id: inst.planId }, data: { status: "COMPLETED" } });
    return { settled: true, planCompleted: true };
  }
  return { settled: true, planCompleted: false };
}
