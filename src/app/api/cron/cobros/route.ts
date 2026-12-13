// GET /api/cron/cobros — Vercel Cron (Authorization: Bearer ${CRON_SECRET}).
// Vence los cobros que expiraron sin pagarse y manda el cobro de los abonos que
// vencen hoy o antes (hora de CDMX), con escalamiento y tope. Lógica en @/lib/cobros.
import { runCobros } from "@/lib/cobros";

export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return Response.json({ error: "CRON_SECRET no configurado" }, { status: 500 });
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "No autorizado" }, { status: 401 });
  }
  const summary = await runCobros();
  return Response.json(summary);
}
