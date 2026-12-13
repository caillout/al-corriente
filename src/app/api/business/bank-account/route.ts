// POST /api/business/bank-account  body: { businessId, legalName, clabe, entity, taxId? }
//   Registra la CLABE del negocio en Pey (queda PENDING hasta que Banxico la active).
// GET  /api/business/bank-account?businessId=...
//   Consulta en Pey el estado CoDi y lo guarda.
import type { NextRequest } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getBankAccount, PeyError, registerBankAccount } from "@/lib/pey";

const bodySchema = z.object({
  businessId: z.string().min(1),
  legalName: z.string().trim().min(1).max(255),
  clabe: z.string().regex(/^[0-9]{18}$/, "La CLABE debe tener 18 dígitos"),
  entity: z.enum(["BUSINESS", "PERSON"]),
  taxId: z.string().trim().min(12).max(13).optional(),
});

function peyErrorResponse(err: unknown) {
  if (err instanceof PeyError) {
    const status = err.status === 0 ? (err.type === "CONFIG" ? 500 : 502) : err.status >= 500 ? 502 : err.status;
    return Response.json({ error: err.message }, { status: err.status === 503 ? 503 : status });
  }
  console.error("[api/bank-account]", err);
  return Response.json({ error: "Error inesperado" }, { status: 500 });
}

export async function POST(request: NextRequest) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return Response.json({ error: parsed.error.issues[0]?.message ?? "Datos inválidos" }, { status: 400 });
  }
  const { businessId, legalName, clabe, entity, taxId } = parsed.data;

  const business = await db.business.findUnique({ where: { id: businessId } });
  if (!business) return Response.json({ error: "No existe el negocio" }, { status: 404 });

  try {
    const res = await registerBankAccount({ alias: business.name, name: legalName, clabe, entity, taxId });
    const updated = await db.business.update({
      where: { id: businessId },
      data: { legalName, clabe, peyBankAccountId: res.id, peyCodiStatus: res.codiStatus },
      select: { id: true, legalName: true, clabe: true, peyBankAccountId: true, peyCodiStatus: true },
    });
    return Response.json({ business: updated }, { status: 201 });
  } catch (err) {
    return peyErrorResponse(err);
  }
}

export async function GET(request: NextRequest) {
  const businessId = request.nextUrl.searchParams.get("businessId");
  if (!businessId) return Response.json({ error: "Falta businessId" }, { status: 400 });

  const business = await db.business.findUnique({ where: { id: businessId } });
  if (!business) return Response.json({ error: "No existe el negocio" }, { status: 404 });
  if (!business.peyBankAccountId) {
    return Response.json({ error: "El negocio no tiene CLABE registrada en Pey" }, { status: 404 });
  }

  try {
    const account = await getBankAccount(business.peyBankAccountId);
    const updated = await db.business.update({
      where: { id: businessId },
      data: { peyCodiStatus: account.codiStatus },
      select: { id: true, legalName: true, clabe: true, peyBankAccountId: true, peyCodiStatus: true },
    });
    return Response.json({ business: updated, errorMessage: account.errorMessage ?? null });
  } catch (err) {
    return peyErrorResponse(err);
  }
}
