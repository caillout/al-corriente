import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/app-shell";
import { Avatar, BookIcon, Card, CustomerStatusChip, IconBadge, NO_CREDIT_LINE, ProgressBar, Skeleton, btn, cx } from "@/components/ui";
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
        <p className="text-sm font-medium text-stone-500 first-letter:uppercase">{longDate(now)}</p>
        <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight sm:text-3xl">{business.name}</h1>
        <p className="max-w-xl pt-0.5 text-[0.95rem] text-stone-600">
          Tu libreta de abonos, la misma que ve cada cliente. Cada pago llega por CoDi con rastro de tu banco.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div className="relative col-span-2 overflow-hidden rounded-3xl bg-linear-to-br from-brand-800 to-brand-950 p-5 text-white shadow-lg shadow-brand-900/20 sm:p-6">
          <span aria-hidden className="pointer-events-none absolute -right-10 -top-12 size-44 rounded-full bg-brand-500/15" />
          <p className="relative text-sm font-medium text-brand-100">Cobrado en {monthName.format(now)}</p>
          <p className="relative mt-1 text-4xl font-bold tracking-tight tabular sm:text-5xl">{moneyShort(totals.cobradoMes / 100)}</p>
          <p className="relative mt-2 text-sm text-brand-100">
            {totals.pagosMes === 0
              ? "Todavía no entra ningún abono este mes."
              : `${totals.pagosMes} ${totals.pagosMes === 1 ? "abono pagado" : "abonos pagados"} con CoDi, directo a tu cuenta.`}
          </p>
        </div>
        <Card className="p-4 sm:p-5">
          <p className="text-sm font-medium text-stone-600">Por cobrar</p>
          <p className="mt-1 text-2xl font-bold tracking-tight tabular">{moneyShort(totals.porCobrar / 100)}</p>
          <p className="mt-1 text-xs text-stone-500">lo que falta en todos los planes</p>
        </Card>
        <Card className={cx("p-4 sm:p-5", totals.atrasado > 0 && "bg-rose-50 ring-rose-200")}>
          <p className={cx("text-sm font-medium", totals.atrasado > 0 ? "text-rose-700" : "text-stone-600")}>Atrasado</p>
          <p className={cx("mt-1 text-2xl font-bold tracking-tight tabular", totals.atrasado > 0 && "text-rose-700")}>
            {moneyShort(totals.atrasado / 100)}
          </p>
          <p className={cx("mt-1 text-xs", totals.atrasado > 0 ? "font-medium text-rose-700" : "text-stone-500")}>
            {counts.atrasados === 0 ? "nadie va atrasado" : `${counts.atrasados} ${counts.atrasados === 1 ? "cliente" : "clientes"}`}
          </p>
        </Card>
      </section>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-lg font-bold tracking-tight">Clientes</h2>
          {counts.total > 0 && (
            <span className="text-sm text-stone-500 tabular">
              {counts.total} {counts.total === 1 ? "cliente" : "clientes"}
            </span>
          )}
        </div>

        {rows.length === 0 ? (
          <Card className="flex flex-col items-center px-6 py-10 text-center sm:py-12">
            <IconBadge>
              <BookIcon />
            </IconBadge>
            <h3 className="mt-4 text-lg font-bold tracking-tight">Tu libreta está vacía</h3>
            <p className="mt-1 max-w-sm text-[0.95rem] text-stone-600">Agrega a tu primer cliente y su plan de pagos. Toma menos de un minuto.</p>
            <ol className="mt-5 w-full max-w-sm space-y-2.5 text-left text-sm text-stone-700">
              {[
                "Escribes su nombre, celular y cuánto te va a pagar.",
                "En cada fecha le llega el cobro CoDi a la app de su banco.",
                "Cuando paga, aquí se marca solo. Él ve lo mismo en su link.",
              ].map((t, i) => (
                <li key={i} className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800" aria-hidden>
                    {i + 1}
                  </span>
                  <span>{t}</span>
                </li>
              ))}
            </ol>
            <Link href="/clientes/nuevo" className={cx(btn.primary, "mt-6 w-full max-w-sm py-3.5 text-base")}>
              Agregar mi primer cliente
            </Link>
            <p className="mt-3 max-w-sm text-xs text-stone-500">{NO_CREDIT_LINE}</p>
          </Card>
        ) : (
          <Card className="divide-y divide-stone-100 overflow-hidden">
            {rows.map((r) => (
              <Link
                key={r.id}
                href={`/clientes/${r.id}`}
                className="group flex items-center gap-3 px-4 py-4 transition hover:bg-stone-50 focus-visible:-outline-offset-3 active:bg-stone-100 sm:px-5"
              >
                <Avatar name={r.name} />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-[1.05rem] font-semibold">{r.name}</p>
                    <CustomerStatusChip status={r.status} />
                  </div>
                  <p className="truncate text-sm text-stone-600">{r.concepts.join(" · ") || "Sin plan"}</p>
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <ProgressBar
                        value={r.paidCents}
                        max={r.totalCents}
                        tone={r.status === "ATRASADO" ? "red" : "green"}
                        label={`Avance de ${r.name}`}
                      />
                    </div>
                    <span className="shrink-0 text-xs text-stone-600 tabular">
                      {r.paidCount} de {r.count}
                    </span>
                  </div>
                  <p className="text-[0.8rem] leading-snug text-stone-600">
                    {r.status === "ATRASADO" ? (
                      <span className="font-medium text-rose-700">
                        Debe {moneyShort(r.overdueCents / 100)} · {r.overdueCount} {r.overdueCount === 1 ? "abono atrasado" : "abonos atrasados"}
                        {r.remindersSent !== null && (
                          <span className="font-normal text-rose-700/90">
                            {" "}
                            · {r.remindersSent} de {r.maxReminders} recordatorios
                          </span>
                        )}
                      </span>
                    ) : r.nextDue ? (
                      <>
                        Próximo: <span className="font-medium tabular">{moneyShort(r.nextDue.cents / 100)}</span> el {shortDate(r.nextDue.dueDate, now)}{" "}
                        <span className="text-stone-500">({relativeDay(r.nextDue.dueDate, now)})</span>
                      </>
                    ) : (
                      <span className="font-medium text-brand-700">Pagó todo. ¡Cliente cumplido!</span>
                    )}
                  </p>
                </div>
                <svg
                  viewBox="0 0 20 20"
                  className="size-5 shrink-0 text-stone-400 transition group-hover:translate-x-0.5 group-hover:text-stone-600"
                  fill="currentColor"
                  aria-hidden
                >
                  <path d="M7.2 4.3a1 1 0 0 1 1.4 0l5 5a1 1 0 0 1 0 1.4l-5 5a1 1 0 1 1-1.4-1.4L11.5 10 7.2 5.7a1 1 0 0 1 0-1.4Z" />
                </svg>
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
