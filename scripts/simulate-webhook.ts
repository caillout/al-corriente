// SOLO PARA DEMO / PRUEBAS LOCALES. Firma un webhook falso de Pey con
// PEY_WEBHOOK_SECRET (Standard Webhooks) y lo manda a ${APP_URL}/api/webhooks/pey.
//
// Uso:
//   npx tsx scripts/simulate-webhook.ts --transactionId 01J... [--amount 0.01]
//   npx tsx scripts/simulate-webhook.ts --type qr --qrId 35a13c183a [--chargeId ckx...]
//   npx tsx scripts/simulate-webhook.ts --chargeId ckx...        (busca por metadata)
//   Opcionales: --eventId msg_... (repetirlo prueba la idempotencia), --url http://...
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { Webhook } from "standardwebhooks";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const secret = process.env.PEY_WEBHOOK_SECRET;
  if (!secret) throw new Error("Define PEY_WEBHOOK_SECRET (ej. whsec_<base64>) en tu shell o .env");

  const type = arg("type") === "qr" ? "codi.qr.payment_received" : "codi.pn.payment_received";
  const transactionId = arg("transactionId") ?? `SIM${Date.now()}`;
  const chargeId = arg("chargeId");
  const amount = Number(arg("amount") ?? "0.01");
  const baseUrl = (arg("url") ?? process.env.APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");

  // Formato plano igual al de https://docs.pey.mx/en/docs/webhooks/codi/pn/
  const payload: Record<string, unknown> = {
    amount,
    apiKeyId: "SIMULATED",
    concept: "Abono simulado",
    datePaid: Math.floor(Date.now() / 1000),
    metadata: {
      description: "Abono simulado",
      trackingKey: "SIMULATED",
      externalMetadata: chargeId ? { chargeId } : {},
    },
    numRef: "1234567",
    transactionId,
    type,
  };
  if (type === "codi.qr.payment_received") payload.codiQrId = arg("qrId") ?? "SIMQR";

  const body = JSON.stringify(payload);
  const msgId = arg("eventId") ?? `msg_${randomUUID()}`;
  const now = new Date();
  const signature = new Webhook(secret).sign(msgId, now, body);

  const res = await fetch(`${baseUrl}/api/webhooks/pey`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "webhook-id": msgId,
      "webhook-timestamp": String(Math.floor(now.getTime() / 1000)),
      "webhook-signature": signature,
    },
    body,
  });
  console.log(`POST ${baseUrl}/api/webhooks/pey  webhook-id=${msgId}`);
  console.log(res.status, await res.text());
  if (!res.ok) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
