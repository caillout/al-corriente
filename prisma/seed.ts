// Datos demo: "Mueblería López" con clientes en estados mezclados (atrasado con 1 recordatorio,
// vence hoy, al corriente con un abono en efectivo, liquidado) y un cliente de prueba de $0.01.
// Las fechas se calculan a partir de HOY para que el tablero siempre se vea realista.
// Correr: npx prisma db seed   (o npm run db:seed)
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { buildSchedule, type Frequency } from "../src/lib/schedule";
import { todayKey } from "../src/lib/format";
import { newAccessToken } from "../src/lib/token";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const DEMO_EMAIL = "demo@abona.mx";

function shiftKey(key: string, { days = 0, months = 0 }: { days?: number; months?: number }) {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + months, d + days));
  return dt.toISOString().slice(0, 10);
}

interface DemoCustomer {
  name: string;
  phone: string;
  notes?: string;
  concept: string;
  total: number; // pesos
  count: number;
  frequency: Frequency;
  start: string;
  paid: number[]; // números de abono ya pagados
  cash?: number[]; // de los pagados, cuáles fueron en efectivo
  reminders?: { number: number; count: number }[]; // recordatorios automáticos ya enviados (vencidos sin pagar)
}

function numRef(seed: number): string {
  return String(1_000_000 + ((seed * 7_919_993) % 9_000_000));
}

async function main() {
  const today = todayKey();

  const business = await db.business.upsert({
    where: { email: DEMO_EMAIL },
    update: { name: "Mueblería López" },
    create: { name: "Mueblería López", email: DEMO_EMAIL },
  });

  // Borra solo los clientes del negocio demo (en cascada: planes, abonos y cobros).
  // La CLABE registrada en Pey se conserva.
  await db.customer.deleteMany({ where: { businessId: business.id } });

  const customers: DemoCustomer[] = [
    {
      name: "Antonio Ramírez",
      phone: "4421234567",
      notes: "Se llevó la sala en el Buen Fin. Paga los viernes.",
      concept: "Sala 3 piezas",
      total: 12500,
      count: 10,
      frequency: "WEEKLY",
      start: shiftKey(today, { days: -38 }),
      paid: [1, 2, 3, 4, 5],
      reminders: [{ number: 6, count: 1 }], // el abono 6 venció hace 3 días: ya le llegó 1 recordatorio
    },
    {
      name: "Jorge Medina",
      phone: "4425550199",
      concept: "Colchón matrimonial con base",
      total: 7200,
      count: 8,
      frequency: "BIWEEKLY",
      start: shiftKey(today, { days: -45 }),
      paid: [1, 2, 3], // el abono 4 vence hoy
    },
    {
      name: "Guadalupe Sánchez",
      phone: "4429876543",
      notes: "El segundo abono lo pagó en la tienda, en efectivo.",
      concept: "Comedor 6 sillas",
      total: 9600,
      count: 6,
      frequency: "MONTHLY",
      start: shiftKey(today, { months: -3, days: 3 }),
      paid: [1, 2, 3],
      cash: [2],
    },
    {
      name: "Rosa Elena Torres",
      phone: "4421112233",
      concept: "Refrigerador Mabe 11 pies",
      total: 8999,
      count: 6,
      frequency: "BIWEEKLY",
      start: shiftKey(today, { days: -80 }),
      paid: [1, 2, 3, 4, 5, 6],
    },
    {
      // Para probar un cobro real de punta a punta con $0.01 desde "Mi cuenta".
      name: "Cliente de Prueba",
      phone: process.env.SEED_DEMO_PHONE?.replace(/\D/g, "").slice(-10) || "5500000000",
      notes: "Cliente para probar: abonos de $0.01. Abre su cuenta y paga con el QR.",
      concept: "Abono de prueba CoDi",
      total: 0.03,
      count: 3,
      frequency: "WEEKLY",
      start: shiftKey(today, { days: 7 }),
      paid: [],
    },
  ];

  const baseUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/+$/, "");
  const links: string[] = [];
  let refSeed = 1;

  for (const [ci, c] of customers.entries()) {
    const totalCents = Math.round(c.total * 100);
    const schedule = buildSchedule(totalCents, c.count, c.frequency, c.start);
    const allPaid = c.paid.length === c.count;
    const createdAt = new Date(Date.now() - (customers.length - ci) * 60_000);
    const accessToken = newAccessToken();
    const amount = (totalCents / 100).toFixed(2);
    await db.customer.create({
      data: {
        businessId: business.id,
        name: c.name,
        phone: c.phone,
        notes: c.notes,
        accessToken,
        consentAt: createdAt,
        // Que el más reciente aparezca primero en caso de empate.
        createdAt,
        plans: {
          create: {
            concept: c.concept,
            totalAmount: amount,
            cashPrice: amount, // sin intereses ni recargos
            installments: c.count,
            frequency: c.frequency,
            startDate: schedule[0].dueDate,
            status: allPaid ? "COMPLETED" : "ACTIVE",
            items: {
              create: schedule.map((s) => {
                const paid = c.paid.includes(s.number);
                const cash = paid && (c.cash ?? []).includes(s.number);
                // pagado el mismo día, entre 10:00 y 17:00 de CDMX
                const paidAt = paid ? new Date(s.dueDate.getTime() + (4 + ((s.number * 3) % 7)) * 3_600_000) : null;
                const reminders = c.reminders?.find((r) => r.number === s.number)?.count ?? 0;
                const charges = paid && !cash
                  ? [
                      {
                        kind: "PUSH" as const,
                        origin: "AUTO" as const,
                        amount: s.amount,
                        numRef: numRef(refSeed++),
                        status: "PAID" as const,
                        expiresAt: new Date(paidAt!.getTime() + 3_600_000),
                        paidAt,
                        createdAt: new Date(s.dueDate.getTime() + 3 * 3_600_000),
                      },
                    ]
                  : Array.from({ length: reminders }, (_, i) => ({
                      // Recordatorio que llegó al celular y venció sin pagarse.
                      kind: (i === 0 ? "PUSH" : "QR") as "PUSH" | "QR",
                      origin: "AUTO" as const,
                      amount: s.amount,
                      numRef: numRef(refSeed++),
                      status: "EXPIRED" as const,
                      createdAt: new Date(s.dueDate.getTime() + (3 + i * 24) * 3_600_000),
                      expiresAt: new Date(s.dueDate.getTime() + (4 + i * 24) * 3_600_000),
                    }));
                return {
                  ...s,
                  status: paid ? ("PAID" as const) : ("PENDING" as const),
                  paidAt,
                  method: paid ? (cash ? ("CASH" as const) : ("CODI" as const)) : null,
                  charges: { create: charges },
                };
              }),
            },
          },
        },
      },
    });
    links.push(`  ${c.name.padEnd(20)} ${baseUrl}/c/${accessToken}`);
  }

  console.log(`Seed listo: "${business.name}" con ${customers.length} clientes (hoy ${today}).`);
  console.log("Links de \"Mi cuenta\" (privados, uno por cliente):");
  console.log(links.join("\n"));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
