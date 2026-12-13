import "server-only";
import { db } from "@/lib/db";
import { startOfMonthMX, startOfTodayMX, toCents } from "@/lib/format";

export const DEMO_BUSINESS_EMAIL = "demo@abona.mx";

/** Por ahora hay un solo negocio (demo). Si la base está vacía, lo crea. */
export async function getBusiness() {
  const existing = await db.business.findFirst({ orderBy: { createdAt: "asc" } });
  if (existing) return existing;
  return db.business.upsert({
    where: { email: DEMO_BUSINESS_EMAIL },
    update: {},
    create: { name: "Mi negocio", email: DEMO_BUSINESS_EMAIL },
  });
}

export type CustomerStatus = "AL_CORRIENTE" | "ATRASADO" | "LIQUIDADO";

type ItemLite = { status: string; dueDate: Date; amount: { toString(): string }; paidAt: Date | null };

export function summarizeItems(items: ItemLite[], now = new Date()) {
  const today = startOfTodayMX(now);
  let paidCents = 0;
  let totalCents = 0;
  let overdueCents = 0;
  let overdueCount = 0;
  let paidCount = 0;
  let next: ItemLite | null = null;
  for (const it of items) {
    const c = toCents(it.amount);
    totalCents += c;
    if (it.status === "PAID") {
      paidCents += c;
      paidCount++;
      continue;
    }
    if (it.dueDate < today) {
      overdueCents += c;
      overdueCount++;
    }
    if (!next || it.dueDate < next.dueDate) next = it;
  }
  const status: CustomerStatus =
    items.length > 0 && paidCount === items.length
      ? "LIQUIDADO"
      : overdueCount > 0
        ? "ATRASADO"
        : "AL_CORRIENTE";
  return {
    status,
    paidCents,
    totalCents,
    pendingCents: totalCents - paidCents,
    overdueCents,
    overdueCount,
    paidCount,
    count: items.length,
    next,
  };
}

export async function getDashboard(businessId: string, now = new Date()) {
  const customers = await db.customer.findMany({
    where: { businessId },
    orderBy: { createdAt: "desc" },
    include: {
      plans: {
        where: { status: { not: "CANCELLED" } },
        orderBy: { createdAt: "asc" },
        include: { items: { orderBy: { number: "asc" } } },
      },
    },
  });

  const monthStart = startOfMonthMX(now);
  let porCobrar = 0;
  let atrasado = 0;
  let cobradoMes = 0;
  let pagosMes = 0;

  const rows = customers.map((c) => {
    const items = c.plans.flatMap((p) => p.items);
    const s = summarizeItems(items, now);
    porCobrar += s.pendingCents;
    atrasado += s.overdueCents;
    for (const it of items) {
      if (it.status === "PAID" && it.paidAt && it.paidAt >= monthStart) {
        cobradoMes += toCents(it.amount);
        pagosMes++;
      }
    }
    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      concepts: c.plans.map((p) => p.concept),
      ...s,
      nextDue: s.next ? { dueDate: s.next.dueDate, cents: toCents(s.next.amount) } : null,
    };
  });

  const order: Record<CustomerStatus, number> = { ATRASADO: 0, AL_CORRIENTE: 1, LIQUIDADO: 2 };
  rows.sort((a, b) => {
    if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
    const ad = a.nextDue?.dueDate.getTime() ?? Infinity;
    const bd = b.nextDue?.dueDate.getTime() ?? Infinity;
    return ad - bd;
  });

  return {
    rows,
    totals: { porCobrar, atrasado, cobradoMes, pagosMes },
    counts: {
      atrasados: rows.filter((r) => r.status === "ATRASADO").length,
      total: rows.length,
    },
  };
}

export async function getCustomerDetail(customerId: string, businessId: string) {
  return db.customer.findFirst({
    where: { id: customerId, businessId },
    include: {
      business: { select: { name: true } },
      plans: {
        orderBy: { createdAt: "desc" },
        include: {
          items: {
            orderBy: { number: "asc" },
            include: { charges: { orderBy: { createdAt: "desc" }, take: 1 } },
          },
        },
      },
    },
  });
}

/** Lo mínimo que necesita ver el cliente final. Nada de teléfonos, ids internos ni CLABE. */
export async function getPublicCharge(chargeId: string) {
  const charge = await db.charge.findUnique({
    where: { id: chargeId },
    select: {
      kind: true,
      amount: true,
      status: true,
      qrString: true,
      expiresAt: true,
      paidAt: true,
      createdAt: true,
      installment: {
        select: {
          number: true,
          dueDate: true,
          plan: {
            select: {
              concept: true,
              installments: true,
              customer: { select: { name: true, business: { select: { name: true } } } },
            },
          },
        },
      },
    },
  });
  if (!charge) return null;
  const plan = charge.installment.plan;
  return {
    kind: charge.kind,
    amount: charge.amount.toString(),
    status: charge.status,
    qrString: charge.qrString,
    expiresAt: charge.expiresAt,
    paidAt: charge.paidAt,
    number: charge.installment.number,
    of: plan.installments,
    dueDate: charge.installment.dueDate,
    concept: plan.concept,
    customerFirstName: plan.customer.name.trim().split(/\s+/)[0],
    businessName: plan.customer.business.name,
  };
}
