"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { getBusiness } from "@/lib/queries";
import { buildSchedule } from "@/lib/schedule";
import { sendInstallmentCharge, type ChargeKind } from "@/lib/charges";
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
        plans: {
          create: {
            concept: d.concept,
            totalAmount: (totalCents / 100).toFixed(2),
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
