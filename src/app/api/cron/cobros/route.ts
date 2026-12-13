// GET /api/cron/cobros — Vercel Cron (Authorization: Bearer ${CRON_SECRET}).
// Manda cobros PUSH de los abonos PENDING que vencen hoy o antes (hora de CDMX).
import { ChargeError, sendInstallmentCharge } from "@/lib/charges";
import { db } from "@/lib/db";

export const maxDuration = 60;

const BATCH_SIZE = 25;

/** Fin del día de hoy en America/Mexico_City (sin horario de verano desde 2022: UTC-6). */
function endOfTodayMexicoCity(now = new Date()): Date {
  const ymd = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now); // YYYY-MM-DD
  return new Date(`${ymd}T23:59:59.999-06:00`);
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET no configurado" }, { status: 500 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }

  const cutoff = endOfTodayMexicoCity();
  const due = await db.installment.findMany({
    where: { status: "PENDING", dueDate: { lte: cutoff }, plan: { status: "ACTIVE" } },
    orderBy: { dueDate: "asc" },
    take: BATCH_SIZE,
    select: { id: true },
  });

  const results: { installmentId: string; ok: boolean; chargeId?: string; error?: string }[] = [];
  let stoppedEarly = false;

  // Secuencial para respetar el límite de llamadas de Pey.
  for (const { id } of due) {
    try {
      const charge = await sendInstallmentCharge(id, "PUSH");
      results.push({ installmentId: id, ok: true, chargeId: charge.id });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      results.push({ installmentId: id, ok: false, error: message });
      if (err instanceof ChargeError && (err.status === 429 || err.status === 503)) {
        stoppedEarly = true; // límite de llamadas o mantenimiento: lo demás espera al siguiente cron
        break;
      }
    }
  }

  const sent = results.filter((r) => r.ok).length;
  console.log(`[cron/cobros] candidatos=${due.length} enviados=${sent} fallidos=${results.length - sent}`);
  return Response.json({
    cutoff: cutoff.toISOString(),
    candidates: due.length,
    sent,
    failed: results.length - sent,
    stoppedEarly,
    results,
  });
}
