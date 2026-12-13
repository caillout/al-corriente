// Webhook de Pey: codi.pn.payment_received, codi.qr.payment_received, bank.account.updated.
// Registrar en el portal de Pey: https://<app>/api/webhooks/pey
import { processPeyEvent, verifyPeyWebhook } from "@/lib/webhook";

export const maxDuration = 30;

export async function POST(request: Request) {
  const rawBody = await request.text(); // cuerpo crudo: la firma se calcula sobre él

  const verified = verifyPeyWebhook(rawBody, request.headers);
  if (!verified.ok) return Response.json({ error: verified.error }, { status: verified.status });

  const eventId = request.headers.get("webhook-id");
  if (!eventId) return Response.json({ error: "Falta el header webhook-id" }, { status: 400 });

  try {
    const result = await processPeyEvent(eventId, verified.payload);
    console.log(`[webhook] ${eventId} -> ${result.status}`);
    return Response.json({ received: true, ...result });
  } catch (err) {
    // 500 => Pey reintenta la entrega; la idempotencia evita dobles efectos.
    console.error(`[webhook] error procesando ${eventId}`, err);
    return Response.json({ error: "Error procesando el evento" }, { status: 500 });
  }
}
