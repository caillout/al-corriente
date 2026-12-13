// CONTRATO compartido entre la UI y la integración con Pey.
// La implementación real la escribe el agente de integración; esta es solo la firma.
import type { Charge } from "@/generated/prisma/client";

export type ChargeKind = "PUSH" | "QR";

/**
 * Genera un cobro CoDi real en Pey para un abono y lo guarda en la tabla Charge.
 * PUSH: notificación al celular del cliente (POST /codi/pn).
 * QR: código QR que el cliente escanea (POST /codi/qr).
 * Marca el Installment como SENT. Lanza Error con mensaje legible si Pey falla.
 */
export async function sendInstallmentCharge(
  installmentId: string,
  kind: ChargeKind,
): Promise<Charge> {
  void installmentId;
  void kind;
  throw new Error("sendInstallmentCharge aún no implementado");
}
