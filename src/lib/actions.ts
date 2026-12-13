"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getBusiness } from "@/lib/queries";
import { buildSchedule } from "@/lib/schedule";
import { expireStaleCharges, sendInstallmentCharge, type ChargeKind } from "@/lib/charges";
import { MAX_REMINDERS, runCobros } from "@/lib/cobros";
import { demoModeEnabled } from "@/lib/demo";
import { daysFromToday } from "@/lib/format";
import { looksLikeAccessToken, newAccessToken } from "@/lib/token";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  checkPassword,
  createSessionToken,
  gateEnabled,
  verifySessionToken,
} from "@/lib/session";

export type FormState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
};

/** Cada acción vuelve a revisar la sesión: el proxy es solo un filtro optimista. */
async function requireAuth() {
  if (!gateEnabled()) return;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!verifySessionToken(token)) redirect("/login");
}

function issuesToFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

function formValues(formData: FormData): Record<string, string> {
  const v: Record<string, string> = {};
  for (const [k, val] of formData.entries()) if (typeof val === "string") v[k] = val;
  return v;
}

// ---------- Acceso ----------

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  const from = String(formData.get("from") ?? "/");
  if (!checkPassword(password)) {
    return { error: "Esa contraseña no es. Revisa mayúsculas y vuelve a intentar." };
  }
  (await cookies()).set(SESSION_COOKIE, createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
  redirect(from.startsWith("/") && !from.startsWith("//") ? from : "/");
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}

// ---------- Alta de cliente + plan ----------

const money = z
  .string()
  .trim()
  .transform((s) => s.replace(/[$,\s]/g, ""))
  .pipe(
    z
      .string()
      .regex(/^\d+(\.\d{1,2})?$/, "Escribe el monto en pesos, por ejemplo 12500 o 12500.50")
      .transform(Number)
      .refine((n) => n >= 1, "El monto debe ser de al menos $1")
      .refine((n) => n <= 9_999_999, "Ese monto es demasiado grande"),
  );

const newCustomerSchema = z
  .object({
    name: z.string().trim().min(2, "Escribe el nombre del cliente").max(80, "Nombre muy largo"),
    phone: z
      .string()
      .transform((s) => s.replace(/\D/g, "").replace(/^52(?=\d{10}$)/, ""))
      .pipe(z.string().regex(/^\d{10}$/, "El celular debe tener 10 dígitos")),
    concept: z.string().trim().min(2, "¿Qué está pagando? Ej. Sala 3 piezas").max(60, "Máximo 60 letras"),
    cashPrice: money,
    total: money,
    count: z
      .string()
      .trim()
      .min(1, "Escribe cuántos pagos")
      .transform(Number)
      .pipe(
        z
          .number({ message: "Escribe cuántos pagos" })
          .int("Debe ser un número entero")
          .min(1, "Al menos 1 pago")
          .max(120, "Máximo 120 pagos"),
      ),
    frequency: z.enum(["WEEKLY", "BIWEEKLY", "MONTHLY"], { message: "Elige cada cuándo paga" }),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elige la fecha del primer pago"),
    notes: z.string().trim().max(300).optional(),
    consent: z.literal("on", { message: "Confirma que tu cliente aceptó recibir sus cobros por CoDi en este celular" }),
  })
  // Candado anti-crédito: lo que paga en abonos es exactamente el precio de contado.
  .refine((d) => Math.round(d.total * 100) <= Math.round(d.cashPrice * 100), {
    path: ["total"],
    message: "Abona no permite intereses ni recargos: el total debe ser igual al precio de contado",
  })
  .refine((d) => Math.round(d.total * 100) >= Math.round(d.cashPrice * 100), {
    path: ["total"],
    message: "El total debe ser igual al precio de contado",
  })
  .refine((d) => Math.round(d.total * 100) >= d.count, {
    path: ["count"],
    message: "Son demasiados pagos para ese monto",
  });

export async function createCustomerWithPlan(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAuth();
  const values = formValues(formData);
  const parsed = newCustomerSchema.safeParse(values);
  if (!parsed.success) {
    return { fieldErrors: issuesToFieldErrors(parsed.error), values };
  }
  const d = parsed.data;
  const totalCents = Math.round(d.total * 100);
  const schedule = buildSchedule(totalCents, d.count, d.frequency, d.startDate);

  let customerId: string;
  try {
    const business = await getBusiness();
    const customer = await db.customer.create({
      data: {
        businessId: business.id,
        name: d.name,
        phone: d.phone,
        notes: d.notes || null,
        accessToken: newAccessToken(),
        consentAt: new Date(),
        plans: {
          create: {
            concept: d.concept,
            totalAmount: (totalCents / 100).toFixed(2),
            cashPrice: (Math.round(d.cashPrice * 100) / 100).toFixed(2),
            installments: d.count,
            frequency: d.frequency,
            startDate: schedule[0].dueDate,
            items: { create: schedule },
          },
        },
      },
    });
    customerId = customer.id;
  } catch (e) {
    console.error("createCustomerWithPlan", e);
    return { error: "No pudimos guardar al cliente. Intenta de nuevo.", values };
  }
  revalidatePath("/");
  redirect(`/clientes/${customerId}?nuevo=1`);
}

// ---------- Cobros CoDi ----------

export type ChargeState = { error?: string; ok?: boolean; at?: number };

export async function chargeInstallment(
  installmentId: string,
  kind: ChargeKind,
  _prev: ChargeState,
): Promise<ChargeState> {
  void _prev;
  await requireAuth();
  const business = await getBusiness();
  const inst = await db.installment.findFirst({
    where: { id: installmentId, plan: { customer: { businessId: business.id } } },
    select: { status: true },
  });
  if (!inst) return { error: "Ese abono ya no existe." };
  if (inst.status === "PAID") return { error: "Ese abono ya está pagado. 🎉" };
  try {
    await sendInstallmentCharge(installmentId, kind);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Algo falló al generar el cobro.";
    return { error: msg, at: Date.now() };
  }
  refresh();
  return { ok: true, at: Date.now() };
}

// ---------- Pago en efectivo (registrado a mano) ----------

export type SimpleState = { ok?: boolean; error?: string; message?: string; at?: number };

export async function registerCashPayment(installmentId: string, _prev: SimpleState): Promise<SimpleState> {
  void _prev;
  await requireAuth();
  const business = await getBusiness();
  const inst = await db.installment.findFirst({
    where: { id: installmentId, plan: { customer: { businessId: business.id } } },
    select: { id: true, status: true, planId: true },
  });
  if (!inst) return { error: "Ese abono ya no existe.", at: Date.now() };
  if (inst.status === "PAID") return { error: "Ese abono ya está pagado.", at: Date.now() };

  const now = new Date();
  await db.$transaction(async (tx) => {
    await tx.installment.update({ where: { id: inst.id }, data: { status: "PAID", paidAt: now, method: "CASH" } });
    // Los cobros CoDi que seguían vigentes ya no aplican.
    await tx.charge.updateMany({ where: { installmentId: inst.id, status: "PENDING" }, data: { status: "EXPIRED" } });
    const remaining = await tx.installment.count({ where: { planId: inst.planId, status: { not: "PAID" } } });
    if (remaining === 0) await tx.paymentPlan.update({ where: { id: inst.planId }, data: { status: "COMPLETED" } });
  });
  revalidatePath("/");
  refresh();
  return { ok: true, at: Date.now() };
}

// ---------- Modo demo: adelantar al siguiente vencimiento ----------

export async function demoAdvance(planId: string, _prev: SimpleState): Promise<SimpleState> {
  void _prev;
  await requireAuth();
  if (!demoModeEnabled()) return { error: "El modo demo no está activo.", at: Date.now() };
  const business = await getBusiness();
  const plan = await db.paymentPlan.findFirst({
    where: { id: planId, customer: { businessId: business.id } },
    select: {
      id: true,
      status: true,
      items: { where: { status: { not: "PAID" } }, orderBy: { number: "asc" }, select: { id: true, number: true, dueDate: true } },
    },
  });
  if (!plan) return { error: "Ese plan ya no existe.", at: Date.now() };
  if (plan.status !== "ACTIVE" || plan.items.length === 0) {
    return { error: "Este plan ya no tiene abonos por cobrar.", at: Date.now() };
  }

  const now = new Date();
  const next = plan.items[0];
  const d = daysFromToday(next.dueDate, now);
  // Si el siguiente abono es a futuro, lo traemos a hoy. Si ya vence hoy, lo dejamos atrasado un día.
  const shiftDays = d > 0 ? -d : d === 0 ? -1 : 0;

  await db.$transaction(async (tx) => {
    if (shiftDays !== 0) {
      for (const it of plan.items) {
        await tx.installment.update({
          where: { id: it.id },
          data: { dueDate: new Date(it.dueDate.getTime() + shiftDays * 86_400_000) },
        });
      }
    }
    // El tiempo "pasó": los cobros que seguían esperando pago se dan por vencidos.
    await tx.charge.updateMany({
      where: { status: "PENDING", installment: { planId: plan.id } },
      data: { status: "EXPIRED" },
    });
  });
  await expireStaleCharges({ planId: plan.id }, now);

  const summary = await runCobros({ planId: plan.id, now, ignoreDailyLimit: true, maxSends: 1 });
  refresh();

  const r = summary.results.find((x) => x.installmentId === next.id) ?? summary.results[0];
  const when = shiftDays === -1 || d < 0 ? "Ahora el abono está atrasado." : "El abono vence hoy.";
  if (!r) return { ok: true, message: `${when} No había nada que cobrar.`, at: Date.now() };
  if (r.skipped === "cap") {
    return {
      ok: true,
      message: `${when} Ya se mandaron los ${MAX_REMINDERS} recordatorios de este abono; ya no se manda otro solo. Puedes cobrarle a mano.`,
      at: Date.now(),
    };
  }
  if (!r.ok) return { error: `${when} No se pudo mandar el cobro: ${r.error ?? "error desconocido"}`, at: Date.now() };
  const how = r.kind === "PUSH" ? "le llegó el cobro CoDi al celular" : "se generó un QR con link para mandarle por WhatsApp";
  return { ok: true, message: `${when} Listo: ${how} (recordatorio ${r.attempt} de ${MAX_REMINDERS}).`, at: Date.now() };
}

// ---------- Mi cuenta (página pública del cliente) ----------

export type AccountPayState = { error?: string; chargeId?: string; at?: number };

const CUSTOMER_CHARGES_PER_HOUR = 6;

export async function payFromAccount(
  token: string,
  installmentId: string,
  kind: ChargeKind,
  _prev: AccountPayState,
): Promise<AccountPayState> {
  void _prev;
  if (kind !== "PUSH" && kind !== "QR") return { error: "Opción no válida.", at: Date.now() };
  if (!looksLikeAccessToken(token)) return { error: "Este link ya no es válido.", at: Date.now() };

  const inst = await db.installment.findFirst({
    where: { id: installmentId, plan: { customer: { accessToken: token } } },
    select: {
      id: true,
      status: true,
      planId: true,
      plan: { select: { status: true, customerId: true, customer: { select: { business: { select: { name: true } } } } } },
    },
  });
  if (!inst) return { error: "Este link ya no es válido. Pídele uno nuevo al negocio.", at: Date.now() };
  if (inst.status === "PAID") return { error: "Este abono ya está pagado. ¡Gracias!", at: Date.now() };
  if (inst.plan.status !== "ACTIVE") return { error: "Este plan ya no está activo.", at: Date.now() };

  await expireStaleCharges({ planId: inst.planId });
  const now = new Date();

  // Si ya hay un cobro vigente de ese tipo, lo reutilizamos: no se generan cobros de más.
  // (Al celular se puede volver a mandar, pero no antes de 3 minutos.)
  const live = await db.charge.findFirst({
    where: {
      installmentId: inst.id,
      kind,
      status: "PENDING",
      expiresAt: { gt: new Date(now.getTime() + 60_000) },
      ...(kind === "PUSH" ? { createdAt: { gt: new Date(now.getTime() - 3 * 60_000) } } : {}),
    },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (live) {
    refresh();
    return { chargeId: live.id, at: Date.now() };
  }

  // Tope por cliente para que nadie use el link para mandar cobros sin fin.
  const recent = await db.charge.count({
    where: {
      origin: "CUSTOMER",
      createdAt: { gte: new Date(now.getTime() - 3_600_000) },
      installment: { plan: { customerId: inst.plan.customerId } },
    },
  });
  if (recent >= CUSTOMER_CHARGES_PER_HOUR) {
    return {
      error: `Ya se generaron varios cobros en la última hora. Intenta más tarde o escríbele a ${inst.plan.customer.business.name}.`,
      at: Date.now(),
    };
  }

  try {
    const charge = await sendInstallmentCharge(inst.id, kind, { origin: "CUSTOMER" });
    refresh();
    return { chargeId: charge.id, at: Date.now() };
  } catch (e) {
    // Al cliente no le mostramos detalles técnicos del proveedor.
    console.error("[payFromAccount]", e instanceof Error ? e.message : e);
    return { error: "No pudimos generar tu cobro en este momento. Intenta de nuevo en unos minutos.", at: Date.now() };
  }
}

// ---------- Ajustes ----------

const businessSchema = z.object({
  name: z.string().trim().min(2, "Escribe el nombre de tu negocio").max(80),
  email: z.email("Correo no válido").trim().toLowerCase(),
});

export async function updateBusiness(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAuth();
  const values = formValues(formData);
  const parsed = businessSchema.safeParse(values);
  if (!parsed.success) return { fieldErrors: issuesToFieldErrors(parsed.error), values };
  const business = await getBusiness();
  try {
    await db.business.update({ where: { id: business.id }, data: parsed.data });
  } catch {
    return { fieldErrors: { email: "Ese correo ya lo usa otro negocio" }, values };
  }
  revalidatePath("/", "layout");
  return { ok: true, values };
}
