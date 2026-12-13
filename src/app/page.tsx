import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/app-shell";
import { Avatar, Card, CustomerStatusChip, ProgressBar, Skeleton, btn, cx } from "@/components/ui";
import { getBusiness, getDashboard } from "@/lib/queries";
import { longDate, moneyShort, relativeDay, shortDate } from "@/lib/format";

export default function DashboardPage() {
  return (
    <AppShell active="clientes">
      <Suspense fallback={<DashboardSkeleton />}>
        <Dashboard />
      </Suspense>
    </AppShell>
  );
}

const monthName = new Intl.DateTimeFormat("es-MX", { timeZone: "America/Mexico_City", month: "long" });

async function Dashboard() {
  await connection();
  const now = new Date();
  const business = await getBusiness();
  const { rows, totals, counts } = await getDashboard(business.id, now);

  return (
    <div className="space-y-8">
      <section className="space-y-1">
        <p className="text-sm text-stone-500 first-letter:uppercase">{longDate(now)}</p>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{business.name}</h1>
        <p className="max-w-xl pt-1 text-sm text-stone-600">
          Tu libreta de abonos, compartida con cada cliente. Cada abono es un CoDi con rastro bancario, así que el saldo ya no se discute.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div className="col-span-2 rounded-3xl bg-brand-800 p-5 text-white shadow-lg shadow-brand-900/15 sm:p-6">
          <p className="text-sm text-brand-100">Cobrado en {monthName.format(now)}</p>
          <p className="mt-1 text-4xl font-bold tracking-tight tabular sm:text-5xl">{moneyShort(totals.cobradoMes / 100)}</p>
          <p className="mt-2 text-sm text-brand-100/90">
            {totals.pagosMes === 0
              ? "Todavía no entra ningún abono este mes."
              : `${totals.pagosMes} ${totals.pagosMes === 1 ? "abono pagado" : "abonos pagados"} con CoDi, directo a tu cuenta.`}
          </p>
        </div>
        <Card className="p-4 sm:p-5">
          <p className="text-sm text-stone-500">Por cobrar</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight tabular">{moneyShort(totals.porCobrar / 100)}</p>
          <p className="mt-1 text-xs text-stone-500">de todos los planes activos</p>
        </Card>
        <Card className={cx("p-4 sm:p-5", totals.atrasado > 0 && "bg-rose-50 ring-rose-200")}>
          <p className={cx("text-sm", totals.atrasado > 0 ? "text-rose-700" : "text-stone-500")}>Atrasado</p>
          <p className={cx("mt-1 text-2xl font-semibold tracking-tight tabular", totals.atrasado > 0 && "text-rose-700")}>
            {moneyShort(totals.atrasado / 100)}
          </p>
          <p className={cx("mt-1 text-xs", totals.atrasado > 0 ? "text-rose-600" : "text-stone-500")}>
            {counts.atrasados === 0 ? "nadie se ha atrasado 🙌" : `${counts.atrasados} ${counts.atrasados === 1 ? "cliente" : "clientes"}`}
          </p>
        </Card>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-semibold">Clientes</h2>
          {counts.total > 0 && <span className="text-sm text-stone-500">{counts.total}</span>}
        </div>

        {rows.length === 0 ? (
          <Card className="flex flex-col items-center px-6 py-12 text-center">
            <span className="flex size-16 items-center justify-center rounded-3xl bg-brand-50 text-3xl" aria-hidden>
              📒
            </span>
            <h3 className="mt-4 text-lg font-semibold">Aquí va tu libreta de abonos, la misma que ve tu cliente</h3>
            <p className="mt-1 max-w-sm text-sm text-stone-500">
              Da de alta a tu primer cliente con su plan de pagos. En cada fecha le llega el cobro CoDi al celular, lo aprueba en su banco y
              aquí se marca solo. Tu cliente tiene su propio link para ver su saldo.
            </p>
            <p className="mt-3 max-w-sm text-xs text-stone-500">Sin intereses ni recargos. Abona no presta ni retiene dinero.</p>
            <Link href="/clientes/nuevo" className={cx(btn.primary, "mt-6")}>
              + Agregar mi primer cliente
            </Link>
          </Card>
        ) : (
          <Card className="divide-y divide-stone-100 overflow-hidden">
            {rows.map((r) => (
              <Link
                key={r.id}
                href={`/clientes/${r.id}`}
                className="flex items-center gap-3 px-4 py-4 transition hover:bg-stone-50 active:bg-stone-100 sm:px-5"
              >
                <Avatar name={r.name} />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-semibold">{r.name}</p>
                    <CustomerStatusChip status={r.status} />
                  </div>
                  <p className="truncate text-sm text-stone-500">{r.concepts.join(" · ") || "Sin plan"}</p>
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <ProgressBar value={r.paidCents} max={r.totalCents} tone={r.status === "ATRASADO" ? "red" : "green"} />
                    </div>
                    <span className="shrink-0 text-xs text-stone-500 tabular">
                      {r.paidCount}/{r.count}
                    </span>
                  </div>
                  <p className="text-xs text-stone-600">
                    {r.status === "ATRASADO" ? (
                      <span className="font-medium text-rose-700">
                        Debe {moneyShort(r.overdueCents / 100)} · {r.overdueCount} {r.overdueCount === 1 ? "abono atrasado" : "abonos atrasados"}
                        {r.remindersSent !== null && (
                          <span className="font-normal text-rose-600/80">
                            {" "}
                            · Recordatorios enviados: {r.remindersSent} de {r.maxReminders}
                          </span>
                        )}
                      </span>
                    ) : r.nextDue ? (
                      <>
                        Próximo: <span className="font-medium tabular">{moneyShort(r.nextDue.cents / 100)}</span> el {shortDate(r.nextDue.dueDate, now)}{" "}
                        <span className="text-stone-400">({relativeDay(r.nextDue.dueDate, now)})</span>
                      </>
                    ) : (
                      <span className="text-stone-500">Pagó todo. ¡Cliente cumplido!</span>
                    )}
                  </p>
                </div>
              </Link>
            ))}
          </Card>
        )}
      </section>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-8" aria-busy>
      <div className="space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-8 w-56" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="col-span-2 h-36 rounded-3xl" />
        <Skeleton className="h-28 rounded-3xl" />
        <Skeleton className="h-28 rounded-3xl" />
      </div>
      <Skeleton className="h-72 rounded-3xl" />
    </div>
  );
}
