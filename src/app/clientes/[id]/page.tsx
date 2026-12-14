import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/app-shell";
import { AutoRefresh } from "@/components/auto-refresh";
import { PaidCelebration } from "@/components/celebration";
import { CashPaymentButton } from "@/components/cash-payment-button";
import { ChargeActions } from "@/components/charge-actions";
import { beneficiaryName } from "@/lib/beneficiary";
import { CopyButton } from "@/components/copy-button";
import { DeleteCustomerButton, RefundButton } from "@/components/customer-actions";
import { DemoAdvance } from "@/components/demo-advance";
import { QrImage } from "@/components/qr-image";
import {
  Avatar,
  Card,
  Chip,
  CustomerStatusChip,
  NoCreditNote,
  ProgressBar,
  Skeleton,
  WhatsAppIcon,
  btn,
  cx,
} from "@/components/ui";
import { getBusiness, getCustomerDetail, getUnrefundedDuplicates, summarizeItems } from "@/lib/queries";
import {
  FREQUENCY_LABEL,
  daysFromToday,
  firstName,
  money,
  moneyShort,
  prettyPhone,
  relativeDay,
  shortDate,
  startOfTodayMX,
  time,
} from "@/lib/format";
import { getBaseUrl } from "@/lib/url";
import { PUSH_RESEND_AFTER_MS, expireStaleCharges } from "@/lib/charges";
import { MAX_REMINDERS } from "@/lib/cobros";
import { demoModeEnabled } from "@/lib/demo";

export const metadata: Metadata = { title: "Cliente" };

export default function CustomerPage({ params, searchParams }: PageProps<"/clientes/[id]">) {
  return (
    <AppShell>
      <Suspense fallback={<DetailSkeleton />}>
        <CustomerDetail params={params} searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}

type Detail = NonNullable<Awaited<ReturnType<typeof getCustomerDetail>>>;
type Plan = Detail["plans"][number];
type Item = Plan["items"][number];

function isLive(charge: Item["charges"][number] | undefined, now: Date) {
  return !!charge && charge.status === "PENDING" && (!charge.expiresAt || charge.expiresAt > now);
}

function waLink(phone: string, text: string) {
  return `https://wa.me/52${phone}?text=${encodeURIComponent(text)}`;
}

function reminderText(opts: {
  customer: string;
  business: string;
  concept: string;
  number: number;
  of: number;
  amount: string;
  dueDate: Date;
  now: Date;
  payUrl?: string;
}) {
  const d = daysFromToday(opts.dueDate, opts.now);
  const cuando =
    d === 0 ? "vence hoy" : d < 0 ? `venció el ${shortDate(opts.dueDate, opts.now)}` : `vence el ${shortDate(opts.dueDate, opts.now)}`;
  const base = `Hola ${firstName(opts.customer)}, ¿cómo estás? Te escribo de ${opts.business}. Tu abono ${opts.number} de ${opts.of} de "${opts.concept}" por ${money(opts.amount)} ${cuando}.`;
  return opts.payUrl
    ? `${base} Puedes pagarlo con CoDi desde la app de tu banco aquí: ${opts.payUrl}\n¡Muchas gracias!`
    : `${base} Te voy a mandar el cobro CoDi a tu celular para que lo aceptes desde la app de tu banco, sin transferencias ni capturas. ¡Muchas gracias!`;
}

async function CustomerDetail({
  params,
  searchParams,
}: {
  params: PageProps<"/clientes/[id]">["params"];
  searchParams: PageProps<"/clientes/[id]">["searchParams"];
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  await connection();
  const business = await getBusiness();
  // Si algún cobro venció sin pagarse, el abono regresa a "atrasado" antes de pintar.
  await expireStaleCharges({ customerId: id });
  const [customer, duplicates] = await Promise.all([getCustomerDetail(id, business.id), getUnrefundedDuplicates(business.id, id)]);
  if (!customer) {
    return (
      <Card className="px-6 py-10 text-center">
        <p className="text-lg font-semibold">No encontramos a este cliente</p>
        <Link href="/" className={cx(btn.secondary, "mt-4")}>
          Volver a clientes
        </Link>
      </Card>
    );
  }

  const now = new Date();
  const baseUrl = await getBaseUrl();
  const allItems = customer.plans.flatMap((p) => p.items);
  const summary = summarizeItems(allItems, now);
  const waiting = allItems.some((it) => it.status !== "PAID" && it.charges.some((c) => isLive(c, now)));
  const accountUrl = `${baseUrl}/c/${customer.accessToken}`;
  const accountText = `Hola ${firstName(customer.name)}, te comparto tu cuenta con ${customer.business.name}. Ahí ves cuánto llevas pagado, tus abonos con su folio CoDi y puedes pagar el siguiente: ${accountUrl}`;
  const showDemo = demoModeEnabled();

  // "¡Pagado!" si algún abono entró en los últimos 10 minutos.
  const recent = allItems
    .filter((it) => it.status === "PAID" && it.paidAt && now.getTime() - it.paidAt.getTime() < 10 * 60_000)
    .sort((a, b) => b.paidAt!.getTime() - a.paidAt!.getTime())[0];
  const recentPlan = recent ? customer.plans.find((p) => p.id === recent.planId) : undefined;

  const beneficiary = beneficiaryName();

  return (
    <div className="space-y-6">
      <AutoRefresh active={waiting} />
      <Link href="/" className="text-sm text-stone-500 hover:text-stone-800">
        ← Clientes
      </Link>

      <Card className="p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <Avatar name={customer.name} className="size-14 text-base" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-bold tracking-tight">{customer.name}</h1>
              <CustomerStatusChip status={summary.status} />
            </div>
            <a href={`tel:+52${customer.phone}`} className="text-sm text-stone-500 hover:text-stone-800">
              {prettyPhone(customer.phone)}
            </a>
          </div>
        </div>
        <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-stone-100 pt-4 text-center">
          <div>
            <dt className="text-xs text-stone-500">Pagado</dt>
            <dd className="font-semibold tabular text-brand-700">{moneyShort(summary.paidCents / 100)}</dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500">Le falta</dt>
            <dd className="font-semibold tabular">{moneyShort(summary.pendingCents / 100)}</dd>
          </div>
          <div>
            <dt className="text-xs text-stone-500">Atrasado</dt>
            <dd className={cx("font-semibold tabular", summary.overdueCents > 0 ? "text-rose-600" : "text-stone-400")}>
              {moneyShort(summary.overdueCents / 100)}
            </dd>
          </div>
        </dl>
        {customer.notes && <p className="mt-4 rounded-2xl bg-stone-50 px-3 py-2 text-sm text-stone-600">{customer.notes}</p>}
        <div className="mt-4 space-y-2 border-t border-stone-100 pt-4">
          <p className="text-sm font-medium text-stone-700">Su cuenta, compartida</p>
          <p className="text-sm text-stone-500">
            {firstName(customer.name)} ve lo mismo que tú: saldo, abonos pagados con su folio CoDi y el botón para pagar el siguiente.
          </p>
          <div className="grid grid-cols-2 gap-2">
            <CopyButton text={accountUrl} label="Copiar link de su cuenta" className="px-2.5" />
            <a href={waLink(customer.phone, accountText)} target="_blank" rel="noopener noreferrer" className={cx(btn.whatsapp, "px-2.5")}>
              <WhatsAppIcon /> Mandar por WhatsApp
            </a>
          </div>
          <a href={accountUrl} target="_blank" rel="noopener noreferrer" className="block text-center text-xs text-stone-500 underline-offset-2 hover:underline">
            Ver su cuenta como la ve {firstName(customer.name)} ↗
          </a>
        </div>
        <div className="mt-4 space-y-1 border-t border-stone-100 pt-4">
          <NoCreditNote />
          {beneficiary && <p className="pl-6 text-xs text-stone-500">Cada cobro cae directo en: {beneficiary}.</p>}
          {customer.consentAt && (
            <p className="pl-6 text-xs text-stone-500">Aceptó recibir sus cobros por CoDi en este celular ({shortDate(customer.consentAt, now)}).</p>
          )}
        </div>
      </Card>

      {recent && recentPlan && (
        <PaidCelebration key={recent.id + recent.paidAt!.toISOString()} title="¡Pagado!">
          {firstName(customer.name)} pagó su abono {recent.number} de {recentPlan.installments} ({recentPlan.concept}) por{" "}
          <strong className="tabular text-white">{money(recent.amount.toString())}</strong> ({time(recent.paidAt!)}). Ya está en tu cuenta.
        </PaidCelebration>
      )}

      {duplicates.length > 0 && (
        // No es <Card>: Card trae bg-white y ring gris, y cx no resuelve conflictos de clases, así que el rojo no se veía.
        <div role="alert" className="divide-y divide-rose-200 rounded-3xl border-2 border-rose-500 bg-rose-50 p-5 text-rose-900 shadow-sm">
          {duplicates.map((d) => {
            const amount = money(d.cents / 100);
            const refundText = `Hola ${firstName(customer.name)}, te escribe ${customer.business.name}. Vimos que el abono ${d.number} de "${d.concept}" se pagó dos veces (${amount} de más). Te lo vamos a devolver: ¿nos pasas tu CLABE o prefieres que te lo entreguemos en efectivo en la tienda?`;
            return (
              <div key={d.id} className="space-y-2 py-4 first:pt-0 last:pb-0">
                <p className="flex items-start gap-2 font-bold text-rose-700">
                  <svg viewBox="0 0 24 24" className="mt-0.5 size-5 shrink-0" fill="currentColor" aria-hidden>
                    <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 5a1.25 1.25 0 0 1 1.25 1.25v4.5a1.25 1.25 0 0 1-2.5 0v-4.5A1.25 1.25 0 0 1 12 7Zm0 10.5a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Z" />
                  </svg>
                  <span>
                    Pagó dos veces el abono {d.number}: devuélvele <span className="tabular">{amount}</span>
                  </span>
                </p>
                <p className="text-sm text-rose-800">
                  Le entró un segundo pago del abono {d.number} de {d.of} ({d.concept}) el {shortDate(d.paidAt, now)} a las {time(d.paidAt)}.
                  Regrésaselo por transferencia o en efectivo y márcalo aquí.
                </p>
                <a href={waLink(customer.phone, refundText)} target="_blank" rel="noopener noreferrer" className={cx(btn.whatsapp, "w-full")}>
                  <WhatsAppIcon /> Avisarle por WhatsApp
                </a>
                <RefundButton chargeId={d.id} amountLabel={amount} />
              </div>
            );
          })}
        </div>
      )}

      {sp.nuevo === "1" && !recent && (
        <div className="animate-rise rounded-3xl bg-brand-50 px-5 py-4 text-brand-900 ring-1 ring-inset ring-brand-200">
          <p className="font-semibold">¡Listo! El plan de {firstName(customer.name)} ya está armado.</p>
          <p className="text-sm text-brand-800/80">Cuando quieras, cóbrale el primer abono con un botón.</p>
        </div>
      )}

      {customer.plans.length === 0 && (
        <Card className="p-6 text-center text-stone-500">Este cliente todavía no tiene planes de pago.</Card>
      )}

      {customer.plans.map((plan) => (
        <PlanSection
          key={plan.id}
          plan={plan}
          customer={customer}
          businessName={customer.business.name}
          baseUrl={baseUrl}
          now={now}
          showDemo={showDemo}
        />
      ))}

      <div className="space-y-2">
        <Link href={`/clientes/${customer.id}/plan-nuevo`} className={cx(btn.secondary, "w-full")}>
          + Nuevo plan para {firstName(customer.name)}
        </Link>
        <DeleteCustomerButton customerId={customer.id} name={customer.name} />
      </div>
    </div>
  );
}

function PlanSection({
  plan,
  customer,
  businessName,
  baseUrl,
  now,
  showDemo,
}: {
  plan: Plan;
  customer: Detail;
  businessName: string;
  baseUrl: string;
  now: Date;
  showDemo: boolean;
}) {
  const s = summarizeItems(plan.items, now);
  const nextUnpaid = plan.items.find((it) => it.status !== "PAID");
  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between gap-3 px-1">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold">{plan.concept}</h2>
          <p className="text-sm text-stone-500">
            {moneyShort(plan.totalAmount.toString())} en {plan.installments} {plan.installments === 1 ? "pago" : "pagos"}{" "}
            {FREQUENCY_LABEL[plan.frequency]}
            {plan.installments === 1 ? "" : "es"}
            {" · "}contado {moneyShort(plan.cashPrice.toString())}, sin intereses
          </p>
        </div>
        <p className="shrink-0 text-sm text-stone-500 tabular">
          {s.paidCount} de {s.count}
        </p>
      </div>
      <div className="px-1">
        <ProgressBar value={s.paidCents} max={s.totalCents} tone={s.status === "ATRASADO" ? "red" : "green"} />
      </div>

      <Card className="divide-y divide-stone-100 overflow-hidden">
        {plan.items.map((it) => (
          <InstallmentRow
            key={it.id}
            item={it}
            plan={plan}
            customer={customer}
            businessName={businessName}
            baseUrl={baseUrl}
            now={now}
            featured={it.id === nextUnpaid?.id}
          />
        ))}
      </Card>

      {showDemo && plan.status === "ACTIVE" && <DemoAdvance planId={plan.id} />}
    </section>
  );
}

function InstallmentRow({
  item,
  plan,
  customer,
  businessName,
  baseUrl,
  now,
  featured,
}: {
  item: Item;
  plan: Plan;
  customer: Detail;
  businessName: string;
  baseUrl: string;
  now: Date;
  featured: boolean;
}) {
  const paid = item.status === "PAID";
  // Puede haber a la vez un cobro al celular y un QR esperando pago: mostramos los dos.
  const livePush = paid ? undefined : item.charges.find((c) => c.kind === "PUSH" && isLive(c, now));
  const liveQr = paid ? undefined : item.charges.find((c) => c.kind === "QR" && !!c.qrString && isLive(c, now));
  const live = !!(livePush || liveQr);
  const charge = liveQr ?? livePush ?? item.charges[0];
  const resendAt = livePush ? new Date(livePush.createdAt.getTime() + PUSH_RESEND_AFTER_MS) : undefined;
  const overdue = !paid && item.dueDate < startOfTodayMX(now);
  const dueToday = !paid && daysFromToday(item.dueDate, now) === 0;
  const lastFailed = !paid && !live && charge && charge.status !== "PAID";
  const reminders = item._count.charges;
  const paidCharge = item.charges.find((c) => c.status === "PAID" && !c.duplicate);
  const folio = paidCharge ? (paidCharge.peyCodiId ?? paidCharge.numRef) : null;

  let chip;
  if (paid) chip = <Chip tone="green">Pagado</Chip>;
  else if (live && overdue) chip = <Chip tone="red" dot>Atrasado · esperando pago</Chip>;
  else if (live) chip = <Chip tone="amber" dot>Esperando pago</Chip>;
  else if (overdue) chip = <Chip tone="red">Atrasado</Chip>;
  else if (dueToday) chip = <Chip tone="amber">Vence hoy</Chip>;
  else chip = <Chip tone="neutral">Pendiente</Chip>;

  const payUrl = charge ? `${baseUrl}/pay/${charge.id}` : undefined;
  const text = reminderText({
    customer: customer.name,
    business: businessName,
    concept: plan.concept,
    number: item.number,
    of: plan.installments,
    amount: item.amount.toString(),
    dueDate: item.dueDate,
    now,
    payUrl: live ? payUrl : undefined,
  });

  const header = (
    <div className="flex items-center gap-3">
      <span
        className={cx(
          "flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular",
          paid ? "bg-brand-600 text-white" : overdue ? "bg-rose-100 text-rose-700" : "bg-stone-100 text-stone-600",
        )}
      >
        {paid ? (
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-label="Pagado">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        ) : (
          item.number
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cx("font-medium", paid && "text-stone-500")}>Abono {item.number}</p>
        <p className="text-sm text-stone-500">
          {paid && item.paidAt ? (
            <>
              Pagado el {shortDate(item.paidAt, now)}
              <span className="text-stone-400">
                {" · "}
                {item.method === "CASH" ? "en efectivo" : folio ? `CoDi, folio ${folio}` : "CoDi"}
              </span>
            </>
          ) : (
            <>
              {shortDate(item.dueDate, now)} <span className="text-stone-400">· {relativeDay(item.dueDate, now)}</span>
            </>
          )}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className={cx("font-semibold tabular", paid && "text-stone-500")}>{money(item.amount.toString())}</span>
        {chip}
      </div>
    </div>
  );

  if (paid) {
    return <div className={cx("px-4 py-3 sm:px-5", item.paidAt && now.getTime() - item.paidAt.getTime() < 10 * 60_000 && "bg-brand-50 animate-rise")}>{header}</div>;
  }

  const panel = (
    <div className="mt-4 space-y-3">
      {live && charge && (
        <div className="space-y-3 rounded-2xl bg-amber-50/70 p-4 ring-1 ring-inset ring-amber-200">
          {liveQr?.qrString && (
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="rounded-2xl bg-white p-3 shadow-sm ring-1 ring-stone-200">
                <QrImage value={liveQr.qrString} size={200} />
              </div>
              <p className="text-sm text-stone-700">Que lo escanee desde la app de su banco (CoDi). En cuanto pague, aquí se marca solo.</p>
            </div>
          )}
          {livePush && (
            <div className="space-y-1">
              <p className="text-sm text-stone-700">
                📲 Le llegó el cobro CoDi a su celular a las {time(livePush.createdAt)}. En cuanto lo acepte en la app de su banco, aquí se
                marca solo.
              </p>
              <p className="text-xs text-stone-500">
                Si lo rechazó o no lo ve, su banco no nos avisa: el cobro sigue esperando hasta que vence.{" "}
                {resendAt && resendAt > now ? `A partir de las ${time(resendAt)} puedes reenviarlo` : "Ya puedes reenviarlo"}
                {liveQr ? "." : " o mostrarle un QR."}
              </p>
            </div>
          )}
          {charge.expiresAt && (
            <p className="text-xs text-stone-500">
              Vence {daysFromToday(charge.expiresAt, now) === 0 ? "hoy" : `el ${shortDate(charge.expiresAt, now)}`} a las {time(charge.expiresAt)}
            </p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <a href={waLink(customer.phone, text)} target="_blank" rel="noopener noreferrer" className={btn.whatsapp}>
              <WhatsAppIcon /> Mandar link
            </a>
            {payUrl && <CopyButton text={payUrl} />}
          </div>
          {payUrl && (
            <a href={payUrl} target="_blank" rel="noopener noreferrer" className="block text-center text-xs text-stone-500 underline-offset-2 hover:underline">
              Ver la página de pago del cliente ↗
            </a>
          )}
        </div>
      )}
      {(reminders > 0 || overdue) && (
        <p className={cx("text-xs", reminders >= MAX_REMINDERS ? "font-medium text-rose-700" : "text-stone-500")}>
          Recordatorios enviados: {reminders} de {MAX_REMINDERS}
          {reminders >= MAX_REMINDERS ? " · ya no se manda otro solo, cóbrale a mano o en efectivo" : ""}
        </p>
      )}
      {lastFailed && (
        <p className="text-sm text-stone-500">
          {charge.status === "FAILED"
            ? "El último cobro no se pudo completar."
            : "El último cobro venció sin pagarse (si lo rechazó en su banco, así se ve: el banco no nos avisa)."}{" "}
          Puedes mandar otro.
        </p>
      )}
      <ChargeActions
        installmentId={item.id}
        pushWaiting={!!livePush}
        resendReady={!!resendAt && resendAt <= now}
        resendAtLabel={resendAt ? time(resendAt) : undefined}
        qrLive={!!liveQr}
      />
      {!live && (
        <a href={waLink(customer.phone, text)} target="_blank" rel="noopener noreferrer" className={cx(btn.ghost, "w-full text-[#128C4B]")}>
          <WhatsAppIcon /> Mandar recordatorio por WhatsApp
        </a>
      )}
      <CashPaymentButton installmentId={item.id} amountLabel={money(item.amount.toString())} />
    </div>
  );

  if (featured || live) {
    return <div className={cx("px-4 py-4 sm:px-5", featured && "bg-stone-50/60")}>{header}{panel}</div>;
  }

  return (
    <details className="group px-4 py-3.5 sm:px-5">
      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">{header}</summary>
      {panel}
    </details>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-6" aria-busy>
      <Skeleton className="h-4 w-20" />
      <Skeleton className="h-44 rounded-3xl" />
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-96 rounded-3xl" />
    </div>
  );
}
