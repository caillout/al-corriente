// POST /api/installments/:id/charge  body: { kind: "PUSH" | "QR" }
import type { NextRequest } from "next/server";
import { ChargeError, sendInstallmentCharge, type ChargeKind } from "@/lib/charges";

export const maxDuration = 30;

export async function POST(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;

  let kind: ChargeKind = "PUSH";
  try {
    const body = (await request.json().catch(() => ({}))) as { kind?: unknown };
    if (body.kind !== undefined) {
      if (body.kind !== "PUSH" && body.kind !== "QR") {
        return Response.json({ error: "kind debe ser PUSH o QR" }, { status: 400 });
      }
      kind = body.kind;
    }
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  try {
    const charge = await sendInstallmentCharge(id, kind);
    return Response.json({ charge }, { status: 201 });
  } catch (err) {
    if (err instanceof ChargeError) return Response.json({ error: err.message }, { status: err.status });
    console.error("[api/charge]", err);
    return Response.json({ error: "No se pudo generar el cobro" }, { status: 500 });
  }
}
