// CONTRATO compartido entre la UI y la integración con Pey.
// sendInstallmentCharge(installmentId, kind) genera un cobro CoDi real en Pey.
import "server-only";
import { randomInt } from "node:crypto";
import type { Charge, ChargeOrigin, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { createPushCharge, createQrCharge, PeyError } from "@/lib/pey";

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
  return `Abono ${number}/${total} ${concept}`.replace(/\s+/g, " ").trim().slice(0, 40);
}

/** Teléfono a 10 dígitos (quita espacios, guiones y lada +52 / 52 / 521). */
function normalizePhone(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 13 && digits.startsWith("521")) digits = digits.slice(3);
  if (digits.length === 12 && digits.startsWith("52")) digits = digits.slice(2);
  return digits;
}

/**
 * Genera un cobro CoDi real en Pey para un abono y lo guarda en la tabla Charge.
 * PUSH: notificación al celular del cliente (POST /codi/pn).
 * QR: código QR que el cliente escanea (POST /codi/qr).
 * Marca el Installment como SENT. Lanza Error con mensaje legible si Pey falla.
 */
export async function sendInstallmentCharge(
  installmentId: string,
  kind: ChargeKind,
  opts: { origin?: ChargeOrigin } = {},
): Promise<Charge> {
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

  // Un QR se puede pagar varias veces mientras está vigente: si ya hay uno
  // pendiente y vigente para este abono, lo reutilizamos para no duplicar pagos.
  if (kind === "QR") {
    const existing = await db.charge.findFirst({
      where: {
        installmentId,
        kind: "QR",
        status: "PENDING",
        qrString: { not: null },
        expiresAt: { gt: new Date(Date.now() + 60_000) },
      },
      orderBy: { createdAt: "desc" },
    });
    if (existing) return existing;
  }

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

  // 1) Registramos el intento antes de llamar a Pey (si el webhook llega muy
  //    rápido, ya existe el Charge con su chargeId en metadata).
  const charge = await db.charge.create({
    data: { installmentId, kind, origin, amount: installment.amount, numRef, status: "PENDING" },
  });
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
    return updated;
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
 * Cobros que vencieron sin pagarse: Charge PENDING con expiresAt ya pasado -> EXPIRED,
 * y su abono regresa a PENDING (si ya no le queda otro cobro vigente). Así el abono
 * vuelve a verse "atrasado" y el cobro diario puede mandar el siguiente recordatorio.
 * `scope` limita el barrido (p. ej. a un cliente o a un plan) para usarlo al cargar páginas.
 */
export async function expireStaleCharges(
  scope: { customerId?: string; planId?: string } = {},
  now: Date = new Date(),
): Promise<{ expiredCharges: number; reopenedInstallments: number }> {
  const instScope: Prisma.InstallmentWhereInput = {};
  if (scope.planId) instScope.planId = scope.planId;
  if (scope.customerId) instScope.plan = { customerId: scope.customerId };

  const expired = await db.charge.updateMany({
    where: { status: "PENDING", expiresAt: { lt: now }, installment: instScope },
    data: { status: "EXPIRED" },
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
