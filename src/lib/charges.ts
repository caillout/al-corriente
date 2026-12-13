// CONTRATO compartido entre la UI y la integración con Pey.
// sendInstallmentCharge(installmentId, kind) genera un cobro CoDi real en Pey.
import "server-only";
import { randomInt } from "node:crypto";
import type { Charge, ChargeOrigin, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { createPushCharge, createQrCharge, getTransaction, listQrTransactions, PeyError } from "@/lib/pey";
import { processPeyEvent } from "@/lib/webhook";

export type ChargeKind = "PUSH" | "QR";

/** Error con código HTTP sugerido, para que las rutas respondan bien. */
export class ChargeError extends Error {
  readonly status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "ChargeError";
    this.status = status;
  }
}

// Vigencia de los cobros (segundos). Pey exige >= 360.
const PUSH_EXPIRATION_S = Math.max(360, Number(process.env.PEY_PUSH_EXPIRATION_SECONDS) || 3600); // 1 h
const QR_EXPIRATION_S = Math.max(360, Number(process.env.PEY_QR_EXPIRATION_SECONDS) || 86400); // 24 h

/** Referencia numérica CoDi de 7 dígitos (1000000-9999999). */
function newNumRef(): string {
  return String(randomInt(1_000_000, 10_000_000));
}

function buildConcept(number: number, total: number, concept: string): string {
  return `Abono ${number} de ${total} ${concept}`.replace(/\s+/g, " ").trim().slice(0, 40);
}

/** Teléfono a 10 dígitos (quita espacios, guiones y lada +52 / 52 / 521). */
function normalizePhone(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 13 && digits.startsWith("521")) digits = digits.slice(3);
  if (digits.length === 12 && digits.startsWith("52")) digits = digits.slice(2);
  return digits;
}

/** Un push nuevo para el mismo abono solo se permite (con resend) cuando el anterior tiene al menos esto. */
export const PUSH_RESEND_AFTER_MS = 10 * 60_000;

export type SentCharge = Charge & { reused: boolean };

/** Un intento de cobro que no recibió respuesta de Pey en este tiempo se da por fallido. */
const STUCK_CHARGE_MS = 5 * 60_000;

/**
 * Cobros que el cliente todavía puede pagar en la app de su banco: los que no han llegado a su
 * vencimiento en Pey, aunque aquí ya no estén PENDING (CANCELLED porque el abono se pagó por otro
 * lado, o EXPIRED por el modo demo): Pey no permite cancelarlos y siguen vivos hasta que vencen.
 */
export function payableInBankWhere(now: Date = new Date()): Prisma.ChargeWhereInput {
  return {
    OR: [
      { status: "PENDING", OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] },
      { status: { in: ["CANCELLED", "EXPIRED"] }, expiresAt: { gt: now } },
    ],
  };
}

/**
 * Genera un cobro CoDi real en Pey para un abono y lo guarda en la tabla Charge.
 * PUSH: notificación al celular del cliente (POST /codi/pn).
 * QR: código QR que el cliente escanea (POST /codi/qr).
 * Marca el Installment como SENT. Lanza Error con mensaje legible si Pey falla.
 *
 * Sin duplicados: si el abono ya tiene un cobro PENDING vigente del mismo tipo, lo regresa
 * (reused = true) en vez de crear otro. Pey no permite cancelar cobros, así que cada push de más
 * es una solicitud extra en la app del banco del cliente (y un posible pago doble).
 * Excepción: `resend: true` con un push pendiente de más de 10 minutos manda uno nuevo.
 */
export async function sendInstallmentCharge(
  installmentId: string,
  kind: ChargeKind,
  opts: { origin?: ChargeOrigin; resend?: boolean } = {},
): Promise<SentCharge> {
  const origin = opts.origin ?? "BUSINESS";
  if (kind !== "PUSH" && kind !== "QR") throw new ChargeError("Tipo de cobro inválido (PUSH o QR).");

  const installment = await db.installment.findUnique({
    where: { id: installmentId },
    include: { plan: { include: { customer: { include: { business: true } } } } },
  });
  if (!installment) throw new ChargeError("No existe ese abono.", 404);
  if (installment.status === "PAID") throw new ChargeError("Este abono ya está pagado.", 409);
  if (installment.plan.status !== "ACTIVE") throw new ChargeError("El plan de pagos no está activo.", 409);

  const { plan } = installment;
  const { customer } = plan;
  const { business } = customer;
  const amount = Number(installment.amount.toFixed(2));
  if (!(amount > 0) || amount > 1_000_000) {
    throw new ChargeError("El monto del abono debe ser mayor a 0 y hasta 1,000,000 MXN.");
  }

  const phoneNumber = normalizePhone(customer.phone);
  if (kind === "PUSH" && phoneNumber.length !== 10) {
    throw new ChargeError("El teléfono del cliente debe tener 10 dígitos para mandar el cobro CoDi.");
  }

  const concept = buildConcept(installment.number, plan.installments, plan.concept);
  const bankAccountId = business.peyBankAccountId || process.env.PEY_DEFAULT_BANK_ACCOUNT_ID || undefined;
  const numRef = newNumRef();

  // 1) Bajo candado de la fila del abono (dos clics seguidos no crean dos cobros): si ya hay uno
  //    vigente del mismo tipo lo regresamos; si no, registramos el intento antes de llamar a Pey
  //    (si el webhook llega muy rápido, ya existe el Charge con su chargeId en metadata).
  const started = await db.$transaction(async (tx): Promise<{ reused: Charge } | { created: Charge }> => {
    await tx.$queryRaw`SELECT id FROM "Installment" WHERE id = ${installmentId} FOR UPDATE`;
    const now = Date.now();
    const live = await tx.charge.findFirst({
      where: {
        installmentId,
        kind,
        status: "PENDING",
        // Un QR se puede pagar varias veces mientras está vigente: reutilizarlo evita pagos dobles.
        OR: [
          { expiresAt: { gt: new Date(now + 60_000) }, ...(kind === "QR" ? { qrString: { not: null } } : {}) },
          { expiresAt: null, createdAt: { gt: new Date(now - 60_000) } }, // otro clic lo está generando ahorita
        ],
      },
      orderBy: { createdAt: "desc" },
    });
    if (live) {
      const canResend = kind === "PUSH" && opts.resend && now - live.createdAt.getTime() >= PUSH_RESEND_AFTER_MS;
      if (!canResend) return { reused: live };
    }
    const created = await tx.charge.create({
      data: { installmentId, kind, origin, amount: installment.amount, numRef, status: "PENDING" },
    });
    return { created };
  });
  if ("reused" in started) return { ...started.reused, reused: true };
  const charge = started.created;
  const metadata = { installmentId, chargeId: charge.id };

  try {
    let updated: Charge;
    if (kind === "PUSH") {
      const res = await createPushCharge({
        amount,
        phoneNumber,
        concept,
        expiration: PUSH_EXPIRATION_S,
        numRef,
        bankAccountId,
        metadata,
      });
      updated = await db.charge.update({
        where: { id: charge.id },
        data: {
          peyTransactionId: res.transactionId,
          peyCodiId: res.codiId ?? null,
          expiresAt: new Date(Date.now() + PUSH_EXPIRATION_S * 1000),
        },
      });
    } else {
      const res = await createQrCharge({
        amount,
        concept,
        expiration: QR_EXPIRATION_S,
        numRef,
        generateImage: false, // la UI arma la imagen con qrString
        bankAccountId,
        metadata,
      });
      updated = await db.charge.update({
        where: { id: charge.id },
        data: {
          peyQrId: res.id,
          qrString: res.qrString,
          expiresAt: new Date(Date.now() + QR_EXPIRATION_S * 1000),
        },
      });
    }

    // Si el webhook ya lo marcó PAID mientras esperábamos, no lo regresamos a SENT.
    await db.installment.updateMany({
      where: { id: installmentId, status: { not: "PAID" } },
      data: { status: "SENT" },
    });
    return { ...updated, reused: false };
  } catch (err) {
    await db.charge
      .update({ where: { id: charge.id }, data: { status: "FAILED" } })
      .catch((e) => console.error("[charges] no se pudo marcar FAILED", charge.id, e));

    if (err instanceof PeyError) {
      let status = 502; // error del proveedor
      if (err.status === 429 || err.status === 503) status = err.status;
      else if (err.type === "CONFIG") status = 500;
      else if (err.status === 400 || err.type === "INVALID_PARAMETER") status = 400;
      throw new ChargeError(err.message, status);
    }
    console.error("[charges] error inesperado", err);
    throw new ChargeError("No se pudo generar el cobro CoDi. Intenta de nuevo.", 500);
  }
}

/**
 * Respaldo del webhook: le pregunta a Pey por los cobros que todavía se pueden pagar (o que se
 * pudieron pagar hace poco) y, si ya se pagaron, los aplica con la misma lógica idempotente del
 * webhook (eventId "reconcile:<transactionId>"; además processPeyEvent deduplica por transactionId).
 * Incluye cobros CANCELLED/EXPIRED recientes (en Pey siguen vivos hasta su vencimiento: un pago
 * tardío es un pago doble que hay que devolver) y QR ya pagados pero vigentes (se pueden pagar dos veces).
 * Nunca lanza: si Pey falla, se reintenta en la siguiente carga.
 */
export async function reconcilePendingCharges(
  scope: { customerId?: string; planId?: string; chargeId?: string } = {},
  now: Date = new Date(),
): Promise<number> {
  if (!process.env.PEY_API_KEY) return 0;
  const recent = new Date(now.getTime() - 48 * 3600_000);
  const where: Prisma.ChargeWhereInput = {
    OR: [
      { status: "PENDING" },
      { status: { in: ["EXPIRED", "CANCELLED"] }, OR: [{ expiresAt: null }, { expiresAt: { gte: recent } }], updatedAt: { gte: recent } },
      { status: "PAID", kind: "QR", duplicate: false, peyQrId: { not: null }, expiresAt: { gt: now } },
    ],
    AND: [{ OR: [{ peyTransactionId: { not: null } }, { peyQrId: { not: null } }] }],
  };
  if (scope.chargeId) where.id = scope.chargeId;
  if (scope.planId) where.installment = { planId: scope.planId };
  if (scope.customerId) where.installment = { plan: { customerId: scope.customerId } };

  const charges = await db.charge.findMany({
    where,
    // PENDING primero (el orden del enum): son los que el cliente todavía puede estar pagando.
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
    take: 8,
    select: { id: true, kind: true, peyTransactionId: true, peyQrId: true },
  });

  let applied = 0;
  for (const c of charges) {
    try {
      type Paid = { id: string; amount?: number; datePaid?: number | null; metadata?: Record<string, unknown> | null };
      let paid: Paid[] = [];
      let type: "codi.pn.payment_received" | "codi.qr.payment_received" = "codi.pn.payment_received";
      if (c.kind === "QR" && c.peyQrId) {
        type = "codi.qr.payment_received";
        // Cada pago al QR es una transacción: todas cuentan (un QR pagado dos veces = pago doble).
        paid = (await listQrTransactions(c.peyQrId)).filter((t) => t.status === "PAID");
      } else if (c.peyTransactionId) {
        const t = await getTransaction(c.peyTransactionId);
        if (t.status === "PAID") paid = [t];
      }
      for (const p of paid) {
        const r = await processPeyEvent(`reconcile:${p.id}`, {
          type,
          transactionId: p.id,
          ...(type === "codi.qr.payment_received" ? { codiQrId: c.peyQrId } : {}),
          amount: p.amount,
          datePaid: p.datePaid ?? undefined,
          metadata: { ...(p.metadata ?? {}), chargeId: c.id },
        });
        if (r.status === "paid" || r.status === "duplicate_payment") applied++;
      }
    } catch (err) {
      console.warn(`[reconcile] no se pudo consultar Pey para Charge ${c.id}:`, err instanceof Error ? err.message : err);
    }
  }
  return applied;
}

/**
 * Cobros que vencieron sin pagarse: Charge PENDING con expiresAt ya pasado -> EXPIRED,
 * y su abono regresa a PENDING (si ya no le queda otro cobro vigente). Así el abono
 * vuelve a verse "atrasado" y el cobro diario puede mandar el siguiente recordatorio.
 * `scope` limita el barrido (p. ej. a un cliente o a un plan) para usarlo al cargar páginas.
 */
export async function expireStaleCharges(
  scope: { customerId?: string; planId?: string } = {},
  now: Date = new Date(),
): Promise<{ expiredCharges: number; reopenedInstallments: number }> {
  // Antes de dar algo por vencido, confirma con Pey que no se haya pagado ya.
  await reconcilePendingCharges(scope, now);
  const instScope: Prisma.InstallmentWhereInput = {};
  if (scope.planId) instScope.planId = scope.planId;
  if (scope.customerId) instScope.plan = { customerId: scope.customerId };

  const expired = await db.charge.updateMany({
    where: { status: "PENDING", expiresAt: { lt: now }, installment: instScope },
    data: { status: "EXPIRED" },
  });

  // Un cobro sin vencimiento es uno que nunca terminó de crearse en Pey (el proceso se cortó entre
  // guardar el intento y la respuesta de Pey). Pasados unos minutos ya no va a llegar: FAILED, para
  // que no bloquee cobros nuevos ni el borrado del cliente.
  await db.charge.updateMany({
    where: {
      status: "PENDING",
      expiresAt: null,
      peyTransactionId: null,
      peyQrId: null,
      createdAt: { lt: new Date(now.getTime() - STUCK_CHARGE_MS) },
      installment: instScope,
    },
    data: { status: "FAILED" },
  });

  const reopened = await db.installment.updateMany({
    where: {
      ...instScope,
      status: "SENT",
      charges: { none: { status: "PENDING", OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] } },
    },
    data: { status: "PENDING" },
  });

  return { expiredCharges: expired.count, reopenedInstallments: reopened.count };
}
