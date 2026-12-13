import "server-only";
import { db } from "@/lib/db";
import { firstName, startOfMonthMX, startOfTodayMX, toCents } from "@/lib/format";
import { MAX_REMINDERS, reminderChargeWhere } from "@/lib/cobros";
import { looksLikeAccessToken } from "@/lib/token";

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
        include: {
          items: {
            orderBy: { number: "asc" },
            include: { _count: { select: { charges: { where: reminderChargeWhere } } } },
          },
        },
      },
    },
  });

  const today = startOfTodayMX(now);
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
    // Recordatorios del abono atrasado más viejo (el que importa para cobrar).
    const oldestOverdue = items
      .filter((it) => it.status !== "PAID" && it.dueDate < today)
      .sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime())[0];
    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      concepts: c.plans.map((p) => p.concept),
      remindersSent: oldestOverdue ? oldestOverdue._count.charges : null,
      maxReminders: MAX_REMINDERS,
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
            include: {
              charges: { orderBy: { createdAt: "desc" }, take: 10 },
              _count: { select: { charges: { where: reminderChargeWhere } } },
            },
          },
        },
      },
    },
  });
}

/**
 * Pagos de más que el negocio todavía no devuelve (Charge PAID con duplicate = true y sin refundedAt).
 * `customerId` limita a un cliente.
 */
export async function getUnrefundedDuplicates(businessId: string, customerId?: string) {
  const rows = await db.charge.findMany({
    where: {
      duplicate: true,
      status: "PAID",
      refundedAt: null,
      installment: { plan: { customer: { businessId, ...(customerId ? { id: customerId } : {}) } } },
    },
    orderBy: { paidAt: "asc" },
    select: {
      id: true,
      amount: true,
      paidAt: true,
      createdAt: true,
      installment: {
        select: {
          number: true,
          plan: { select: { concept: true, installments: true, customer: { select: { id: true, name: true } } } },
        },
      },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    cents: toCents(r.amount),
    paidAt: r.paidAt ?? r.createdAt,
    number: r.installment.number,
    of: r.installment.plan.installments,
    concept: r.installment.plan.concept,
    customerId: r.installment.plan.customer.id,
    customerName: r.installment.plan.customer.name,
  }));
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

/**
 * "Mi cuenta": la libreta que ve el cliente con su link privado (/c/<token>).
 * Solo lo necesario: primer nombre, negocio, planes, abonos y folios. Nada de teléfono ni CLABE.
 */
export async function getCustomerAccount(token: string) {
  if (!looksLikeAccessToken(token)) return null;
  const customer = await db.customer.findUnique({
    where: { accessToken: token },
    select: {
      id: true,
      name: true,
      business: { select: { name: true } },
      plans: {
        where: { status: { not: "CANCELLED" } },
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          concept: true,
          totalAmount: true,
          cashPrice: true,
          installments: true,
          frequency: true,
          status: true,
          items: {
            orderBy: { number: "asc" },
            select: {
              id: true,
              number: true,
              amount: true,
              dueDate: true,
              status: true,
              paidAt: true,
              method: true,
              charges: {
                orderBy: { createdAt: "desc" },
                take: 10,
                select: {
                  id: true,
                  kind: true,
                  status: true,
                  numRef: true,
                  peyCodiId: true,
                  duplicate: true,
                  qrString: true,
                  expiresAt: true,
                  paidAt: true,
                  createdAt: true,
                },
              },
            },
          },
        },
      },
    },
  });
  if (!customer) return null;
  // Pagos de más que el negocio le tiene que devolver (solo el monto, nada interno).
  const owed = await db.charge.findMany({
    where: { duplicate: true, status: "PAID", refundedAt: null, installment: { plan: { customerId: customer.id } } },
    select: { amount: true },
  });
  return {
    customerId: customer.id,
    owedCents: owed.reduce((a, c) => a + toCents(c.amount), 0),
    firstName: firstName(customer.name),
    businessName: customer.business.name,
    plans: customer.plans,
  };
}
