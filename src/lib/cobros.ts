// Cobro diario: lo corre el cron (/api/cron/cobros) y el botón "Adelantar" del modo demo.
// 1) Vence los cobros que expiraron sin pagarse (el abono vuelve a "atrasado").
// 2) Manda el cobro de los abonos que vencen hoy o antes, con escalamiento:
//    primer intento le llega al celular (push CoDi); los siguientes, un QR con link
//    para mandar por WhatsApp. Tope: 3 recordatorios por abono y máximo 1 por día.
import "server-only";
import type { ChargeKind } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { ChargeError, expireStaleCharges, sendInstallmentCharge } from "@/lib/charges";
import { startOfTodayMX } from "@/lib/format";

export const MAX_REMINDERS = 3;
const BATCH_SIZE = 25; // cobros nuevos por corrida
const SCAN_LIMIT = 500; // abonos revisados por corrida (los que ya llegaron al tope se saltan)

/** Un recordatorio "cuenta" si se generó en Pey (los FAILED no le llegaron al cliente; los pagos dobles no son recordatorios). */
export const reminderChargeWhere = { origin: "AUTO", status: { not: "FAILED" }, duplicate: false } as const;

/** Fin del día de hoy en CDMX (UTC-6 todo el año desde 2022). */
export function endOfTodayMX(now = new Date()): Date {
  return new Date(startOfTodayMX(now).getTime() + 86_400_000 - 1);
}

export type CobroResult = {
  installmentId: string;
  ok: boolean;
  attempt?: number;
  kind?: ChargeKind;
  chargeId?: string;
  error?: string;
  skipped?: "cap" | "today";
};

export type CobrosSummary = {
  cutoff: string;
  expiredCharges: number;
  reopenedInstallments: number;
  candidates: number;
  sent: number;
  failed: number;
  skipped: number;
  stoppedEarly: boolean;
  results: CobroResult[];
};

export async function runCobros(
  opts: { planId?: string; now?: Date; ignoreDailyLimit?: boolean; maxSends?: number } = {},
): Promise<CobrosSummary> {
  const now = opts.now ?? new Date();
  const todayStart = startOfTodayMX(now);
  const cutoff = endOfTodayMX(now);

  const { expiredCharges, reopenedInstallments } = await expireStaleCharges(
    opts.planId ? { planId: opts.planId } : {},
    now,
  );

  // Solo abonos sin cobro vigente (PENDING). Los SENT ya tienen uno esperando pago.
  const due = await db.installment.findMany({
    where: {
      status: "PENDING",
      dueDate: { lte: cutoff },
      plan: { status: "ACTIVE", ...(opts.planId ? { id: opts.planId } : {}) },
    },
    orderBy: [{ dueDate: "asc" }, { number: "asc" }],
    take: SCAN_LIMIT,
    select: {
      id: true,
      charges: {
        where: { origin: "AUTO", duplicate: false },
        select: { status: true, createdAt: true },
      },
    },
  });

  const results: CobroResult[] = [];
  let stoppedEarly = false;
  let attempted = 0;

  // Secuencial para respetar el límite de llamadas de Pey.
  for (const inst of due) {
    const sentBefore = inst.charges.filter((c) => c.status !== "FAILED").length;
    if (sentBefore >= MAX_REMINDERS) {
      results.push({ installmentId: inst.id, ok: false, skipped: "cap" });
      continue;
    }
    if (!opts.ignoreDailyLimit && inst.charges.some((c) => c.createdAt >= todayStart)) {
      results.push({ installmentId: inst.id, ok: false, skipped: "today" });
      continue;
    }

    if (attempted >= (opts.maxSends ?? BATCH_SIZE)) break;
    attempted++;

    const attempt = sentBefore + 1;
    const kind: ChargeKind = attempt === 1 ? "PUSH" : "QR";
    try {
      const charge = await sendInstallmentCharge(inst.id, kind, { origin: "AUTO" });
      results.push({ installmentId: inst.id, ok: true, attempt, kind, chargeId: charge.id });
    } catch (err) {
      if (err instanceof ChargeError && (err.status === 429 || err.status === 503)) {
        results.push({ installmentId: inst.id, ok: false, attempt, kind, error: err.message });
        stoppedEarly = true; // límite de llamadas o mantenimiento: lo demás espera al siguiente día
        break;
      }
      // Plan B: si no le pudo llegar al celular (p. ej. su banco no tiene CoDi activo), probamos con QR.
      if (kind === "PUSH") {
        try {
          const charge = await sendInstallmentCharge(inst.id, "QR", { origin: "AUTO" });
          results.push({ installmentId: inst.id, ok: true, attempt, kind: "QR", chargeId: charge.id });
          continue;
        } catch (err2) {
          results.push({
            installmentId: inst.id,
            ok: false,
            attempt,
            kind: "QR",
            error: err2 instanceof Error ? err2.message : String(err2),
          });
          continue;
        }
      }
      results.push({ installmentId: inst.id, ok: false, attempt, kind, error: err instanceof Error ? err.message : String(err) });
    }
  }

  const sent = results.filter((r) => r.ok).length;
  const skipped = results.filter((r) => r.skipped).length;
  const failed = results.length - sent - skipped;
  console.log(
    `[cobros] plan=${opts.planId ?? "todos"} vencidos=${expiredCharges} candidatos=${due.length} enviados=${sent} omitidos=${skipped} fallidos=${failed}`,
  );
  return {
    cutoff: cutoff.toISOString(),
    expiredCharges,
    reopenedInstallments,
    candidates: due.length,
    sent,
    failed,
    skipped,
    stoppedEarly,
    results,
  };
}
