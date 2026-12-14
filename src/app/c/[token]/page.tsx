import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AccountPayActions } from "@/components/account-pay-actions";
import { AutoRefresh } from "@/components/auto-refresh";
import { PaidCelebration } from "@/components/celebration";
import { QrImage } from "@/components/qr-image";
import { Card, Chip, Logo, NoCreditNote, PeyFooter, PrivacyLink, ProgressBar, Skeleton, Steps, cx } from "@/components/ui";
import { expireStaleCharges } from "@/lib/charges";
import { getCustomerAccount } from "@/lib/queries";
import { FREQUENCY_LABEL, daysFromToday, money, moneyShort, shortDate, startOfTodayMX, time, toCents } from "@/lib/format";

export const metadata: Metadata = {
  title: "Mi cuenta",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function AccountPage({ params }: PageProps<"/c/[token]">) {
  return (
    <div className="flex flex-1 flex-col items-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md space-y-6">
        <Suspense fallback={<Skeleton className="h-[640px] rounded-3xl" />}>
          <AccountContent params={params} />
        </Suspense>
        <footer className="flex flex-col items-center gap-3 pt-2 text-center">
          <NoCreditNote className="justify-center text-xs" />
          <p className="max-w-xs text-xs leading-relaxed text-stone-500">
            Esta página es privada: solo la ve quien tiene el link. Cada abono pagado con CoDi queda registrado en tu banco.
          </p>
          <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
            Libreta compartida con <Logo size="sm" />
          </span>
          <PeyFooter />
          <PrivacyLink />
        </footer>
      </div>
    </div>
  );
}

type Account = NonNullable<Awaited<ReturnType<typeof getCustomerAccount>>>;
type Plan = Account["plans"][number];
type Item = Plan["items"][number];
type ChargeLite = Item["charges"][number];

function liveCharge(item: Item, now: Date): ChargeLite | undefined {
  if (item.status === "PAID") return undefined;
  return item.charges.find((c) => c.status === "PENDING" && c.expiresAt !== null && c.expiresAt > now);
}

const STEPS_QR = [
  "Abre la app de tu banco y entra a CoDi (o “Pagar con QR”).",
  "Escanea el código. ¿Estás en este mismo celular? Guárdalo con el botón y súbelo desde tu galería.",
  "Revisa el monto y acepta. Aquí se marca pagado solo.",
];

async function AccountContent({ params }: { params: PageProps<"/c/[token]">["params"] }) {
  const { token } = await params;
  await connection();
  let acct = await getCustomerAccount(token);
  if (!acct) {
    return (
      <Card className="px-6 py-10 text-center">
        <p className="text-lg font-semibold">No encontramos esta cuenta</p>
        <p className="mt-1 text-sm text-stone-500">Revisa que el link esté completo o pídele al negocio que te lo mande otra vez.</p>
      </Card>
    );
  }
  // Si un cobro venció sin pagarse, el abono vuelve a quedar pendiente (o atrasado).
  const swept = await expireStaleCharges({ customerId: acct.customerId });
  if (swept.expiredCharges > 0 || swept.reopenedInstallments > 0) acct = (await getCustomerAccount(token)) ?? acct;

  const now = new Date();
  const allItems = acct.plans.flatMap((p) => p.items);
  const waiting = allItems.some((it) => !!liveCharge(it, now));
  const recent = allItems
    .filter((it) => it.status === "PAID" && it.paidAt && now.getTime() - it.paidAt.getTime() < 10 * 60_000)
    .sort((a, b) => b.paidAt!.getTime() - a.paidAt!.getTime())[0];

  return (
    <>
      <AutoRefresh active={waiting} ms={3000} />
      <div className="text-center">
        <p className="text-[0.95rem] font-medium text-stone-600">Hola, {acct.firstName}</p>
        <h1 className="text-2xl font-bold tracking-tight text-balance">Mi cuenta con {acct.businessName}</h1>
      </div>

      {recent && (
        <PaidCelebration key={recent.id + recent.paidAt!.toISOString()} title="¡Pagado!">
          Gracias, {acct.firstName}. {acct.businessName} ya recibió tu abono {recent.number} por{" "}
          <strong className="tabular text-white">{money(recent.amount.toString())}</strong> ({time(recent.paidAt!)}).
        </PaidCelebration>
      )}

      {acct.owedCents > 0 && (
        <Card className="px-5 py-4 text-sm text-stone-700">
          Nos llegó tu pago dos veces. {acct.businessName} te va a devolver{" "}
          <strong className="tabular">{money(acct.owedCents / 100)}</strong>.
        </Card>
      )}

      {acct.plans.length === 0 && (
        <Card className="px-6 py-10 text-center text-sm text-stone-500">Todavía no tienes abonos con {acct.businessName}.</Card>
      )}

      {acct.plans.map((plan) => (
        <PlanBlock key={plan.id} plan={plan} token={token} businessName={acct.businessName} now={now} />
      ))}
    </>
  );
}

function PlanBlock({ plan, token, businessName, now }: { plan: Plan; token: string; businessName: string; now: Date }) {
  const today = startOfTodayMX(now);
  const totalCents = plan.items.reduce((a, it) => a + toCents(it.amount), 0);
  const paidItems = plan.items.filter((it) => it.status === "PAID");
  const paidCents = paidItems.reduce((a, it) => a + toCents(it.amount), 0);
  const saldoCents = totalCents - paidCents;
  const next = plan.items.find((it) => it.status !== "PAID");
  const overdueAny = plan.items.some((it) => it.status !== "PAID" && it.dueDate < today);

  return (
    <section className="space-y-4">
      <Card className="overflow-hidden">
        <div className="space-y-4 px-6 pb-5 pt-6">
          <div className="text-center">
            <p className="font-semibold text-stone-800">{plan.concept}</p>
            <p className="text-xs text-stone-500">
              {plan.installments} {plan.installments === 1 ? "abono" : "abonos"} {FREQUENCY_LABEL[plan.frequency]}
              {plan.installments === 1 ? "" : "es"} · precio de contado {moneyShort(plan.cashPrice.toString())}
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-2 text-center">
            <div>
              <dt className="text-xs text-stone-500">Total</dt>
              <dd className="text-lg font-bold tabular">{moneyShort(totalCents / 100)}</dd>
            </div>
            <div>
              <dt className="text-xs text-stone-500">Pagado</dt>
              <dd className="text-lg font-bold tabular text-brand-700">{moneyShort(paidCents / 100)}</dd>
            </div>
            <div>
              <dt className="text-xs text-stone-500">Me falta</dt>
              <dd className={cx("text-lg font-bold tabular", overdueAny && "text-rose-700")}>{moneyShort(saldoCents / 100)}</dd>
            </div>
          </dl>
          <div className="space-y-1.5">
            <ProgressBar value={paidCents} max={totalCents} tone={overdueAny ? "red" : "green"} size="md" label={`Avance de ${plan.concept}`} />
            <p className="text-center text-xs text-stone-600 tabular">
              {paidItems.length} de {plan.items.length} abonos pagados
            </p>
          </div>
        </div>

        {next ? (
          <NextInstallment item={next} plan={plan} token={token} businessName={businessName} now={now} />
        ) : (
          <div className="border-t border-stone-100 bg-brand-50 px-6 py-5 text-center">
            <p className="text-lg font-bold text-brand-800">¡Liquidaste {plan.concept}!</p>
            <p className="text-sm text-brand-800/80">Ya no debes nada de este plan.</p>
          </div>
        )}
      </Card>

      <div className="space-y-2">
        <h2 className="px-1 text-base font-bold tracking-tight text-stone-800">Mis abonos</h2>
        <Card className="divide-y divide-stone-100 overflow-hidden">
          {plan.items.map((it) => (
            <InstallmentLine key={it.id} item={it} now={now} />
          ))}
        </Card>
      </div>
    </section>
  );
}

function NextInstallment({
  item,
  plan,
  token,
  businessName,
  now,
}: {
  item: Item;
  plan: Plan;
  token: string;
  businessName: string;
  now: Date;
}) {
  const live = liveCharge(item, now);
  const d = daysFromToday(item.dueDate, now);
  const overdue = d < 0;

  return (
    <div className={cx("space-y-4 border-t px-6 py-5", overdue ? "border-rose-100 bg-rose-50/60" : "border-stone-100 bg-stone-50/60")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-stone-600">
            Siguiente abono · {item.number} de {plan.installments}
          </p>
          <p className="text-4xl font-bold tracking-tight tabular">{money(item.amount.toString())}</p>
          <p className={cx("text-sm", overdue ? "font-medium text-rose-700" : "text-stone-600")}>
            {overdue
              ? `Atrasado: venció el ${shortDate(item.dueDate, now)}`
              : d === 0
                ? "Vence hoy"
                : `Vence el ${shortDate(item.dueDate, now)}`}
          </p>
        </div>
        {live ? (
          <Chip tone="amber" dot>
            Esperando tu pago
          </Chip>
        ) : overdue ? (
          <Chip tone="red">Atrasado</Chip>
        ) : null}
      </div>

      {live && live.kind === "QR" && live.qrString && (
        <div className="space-y-4">
          <div className="mx-auto w-fit rounded-3xl bg-white p-4 pb-2 shadow-sm ring-1 ring-stone-200">
            <QrImage value={live.qrString} size={220} downloadName={`abono-${item.number}-codi.png`} />
          </div>
          <Steps steps={STEPS_QR} />
          <p className="text-center text-sm text-stone-500">
            {live.expiresAt ? `Este código vale hasta el ${shortDate(live.expiresAt, now)} a las ${time(live.expiresAt)}. ` : ""}
            <Link href={`/pay/${live.id}`} className="font-medium text-brand-700 underline-offset-2 hover:underline">
              Abrir la página de pago
            </Link>
          </p>
        </div>
      )}

      {live && live.kind === "PUSH" && (
        <div className="space-y-1 rounded-2xl bg-white px-4 py-3 text-[0.95rem] text-stone-700 ring-1 ring-inset ring-amber-200">
          <p className="font-semibold">Te llegó el cobro a tu celular a las {time(live.createdAt)}.</p>
          <p className="text-stone-600">
            Ábrelo en la app de tu banco y acéptalo. Es de {businessName} por {money(item.amount.toString())}. Aquí se marca solo.
          </p>
        </div>
      )}

      <AccountPayActions token={token} installmentId={item.id} liveKind={live?.kind} />
      <p className="text-center text-sm text-stone-500">Pagas desde la app de tu banco con CoDi. Sin capturas ni comprobantes.</p>
    </div>
  );
}

function InstallmentLine({ item, now }: { item: Item; now: Date }) {
  const paid = item.status === "PAID";
  const live = liveCharge(item, now);
  const d = daysFromToday(item.dueDate, now);
  const overdue = !paid && d < 0;
  const paidCharge = item.charges.find((c) => c.status === "PAID" && !c.duplicate);
  const folio = paidCharge ? (paidCharge.peyCodiId ?? paidCharge.numRef) : null;

  let chip;
  if (paid) chip = <Chip tone="green">Pagado</Chip>;
  else if (live) chip = <Chip tone="amber" dot>Esperando pago</Chip>;
  else if (overdue) chip = <Chip tone="red">Atrasado</Chip>;
  else if (d === 0) chip = <Chip tone="amber">Vence hoy</Chip>;
  else chip = <Chip tone="neutral">Pendiente</Chip>;

  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span
        className={cx(
          "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular",
          paid ? "bg-brand-600 text-white" : overdue ? "bg-rose-100 text-rose-700" : "bg-stone-100 text-stone-600",
        )}
      >
        {paid ? "✓" : item.number}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cx("text-[0.95rem] font-semibold", paid && "text-stone-600")}>Abono {item.number}</p>
        <p className="truncate text-sm text-stone-500">
          {paid && item.paidAt ? (
            <>
              Pagado el {shortDate(item.paidAt, now)}
              {item.method === "CASH" ? " · en efectivo" : folio ? ` · CoDi, folio ${folio}` : " · CoDi"}
            </>
          ) : (
            <>Vence el {shortDate(item.dueDate, now)}</>
          )}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className={cx("text-[0.95rem] font-semibold tabular", paid && "text-stone-600")}>{money(item.amount.toString())}</span>
        {chip}
      </div>
    </div>
  );
}
