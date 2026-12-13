// Datos demo: un negocio y 4 clientes con estados mezclados (atrasado, al corriente, liquidado).
// Las fechas se calculan a partir de HOY para que el tablero siempre se vea realista.
// Correr: npx prisma db seed   (o npm run db:seed)
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { buildSchedule, type Frequency } from "../src/lib/schedule";
import { todayKey } from "../src/lib/format";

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
}

async function main() {
  const today = todayKey();

  const business = await db.business.upsert({
    where: { email: DEMO_EMAIL },
    update: { name: "Casa Hernández" },
    create: { name: "Casa Hernández", email: DEMO_EMAIL },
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
      start: shiftKey(today, { days: -42 }),
      paid: [1, 2, 3, 4],
    },
    {
      name: "Guadalupe Sánchez",
      phone: "4429876543",
      concept: "Renta depto 2",
      total: 78000,
      count: 12,
      frequency: "MONTHLY",
      start: shiftKey(today, { months: -3, days: 3 }),
      paid: [1, 2, 3],
    },
    {
      name: "Jorge Medina",
      phone: "4425550199",
      notes: "Colegiatura de Sofía, 2° de kínder.",
      concept: "Colegiatura Sofía",
      total: 32000,
      count: 10,
      frequency: "MONTHLY",
      start: shiftKey(today, { months: -2 }),
      paid: [1, 2],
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
  ];

  for (const [ci, c] of customers.entries()) {
    const totalCents = Math.round(c.total * 100);
    const schedule = buildSchedule(totalCents, c.count, c.frequency, c.start);
    const allPaid = c.paid.length === c.count;
    await db.customer.create({
      data: {
        businessId: business.id,
        name: c.name,
        phone: c.phone,
        notes: c.notes,
        // Que el más reciente aparezca primero en caso de empate.
        createdAt: new Date(Date.now() - (customers.length - ci) * 60_000),
        plans: {
          create: {
            concept: c.concept,
            totalAmount: (totalCents / 100).toFixed(2),
            installments: c.count,
            frequency: c.frequency,
            startDate: schedule[0].dueDate,
            status: allPaid ? "COMPLETED" : "ACTIVE",
            items: {
              create: schedule.map((s) => {
                const paid = c.paid.includes(s.number);
                return {
                  ...s,
                  status: paid ? ("PAID" as const) : ("PENDING" as const),
                  // pagado el mismo día, entre 10:00 y 17:00 de CDMX
                  paidAt: paid ? new Date(s.dueDate.getTime() + (4 + ((s.number * 3) % 7)) * 3_600_000) : null,
                };
              }),
            },
          },
        },
      },
    });
  }

  console.log(`Seed listo: "${business.name}" con ${customers.length} clientes (hoy ${today}).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
