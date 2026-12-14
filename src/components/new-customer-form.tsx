"use client";

import { useActionState, useState } from "react";
import { createCustomerWithPlan, createPlanForCustomer, type FormState } from "@/lib/actions";
import { MAX_PAYMENTS, cashMismatch, parseMoneyInput, paymentsFit } from "@/lib/plan-rules";
import { dueDates, splitCents, type Frequency } from "@/lib/schedule";
import { FREQUENCY_LABEL, money, shortDate } from "@/lib/format";
import { Card, Field, NoCreditNote, PrivacyLink, Spinner, btn, cx, inputClass, optionCard } from "@/components/ui";
import type { ReactNode } from "react";

function StepTitle({ n, title, children }: { n: number; title: string; children?: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-700 text-sm font-bold text-white" aria-hidden>
        {n}
      </span>
      <div>
        <h2 className="text-lg font-bold leading-7 tracking-tight">{title}</h2>
        {children && <p className="text-sm text-stone-600">{children}</p>}
      </div>
    </div>
  );
}

const FREQS: { value: Frequency; label: string; hint: string }[] = [
  { value: "WEEKLY", label: "Semanal", hint: "cada 7 días" },
  { value: "BIWEEKLY", label: "Quincenal", hint: "cada 15 días" },
  { value: "MONTHLY", label: "Mensual", hint: "mismo día" },
];

/**
 * Alta de cliente + plan. Con `customer`, es "Nuevo plan" para un cliente que ya existe:
 * no se vuelven a pedir nombre, celular ni consentimiento.
 */
export function NewCustomerForm({ today, customer }: { today: string; customer?: { id: string; name: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    customer ? createPlanForCustomer.bind(null, customer.id) : createCustomerWithPlan,
    {},
  );
  const v = state.values ?? {};
  const fe = state.fieldErrors ?? {};

  const [cashPrice, setCashPrice] = useState(v.cashPrice ?? "");
  const [total, setTotal] = useState(v.total ?? "");
  const [count, setCount] = useState(v.count ?? "");
  const [frequency, setFrequency] = useState<Frequency>((v.frequency as Frequency) ?? "WEEKLY");
  const [startDate, setStartDate] = useState(v.startDate ?? today);

  const totalNum = parseMoneyInput(total);
  const cashNum = parseMoneyInput(cashPrice);
  const totalCents = totalNum !== null ? Math.round(totalNum * 100) : null;
  const cashCents = cashNum !== null ? Math.round(cashNum * 100) : null;
  const mismatch = totalCents !== null && cashCents !== null ? cashMismatch(totalCents, cashCents) : undefined;
  const countNum = /^\d+$/.test(count) ? Number(count) : null;
  const canPreview =
    totalNum !== null && countNum !== null && countNum >= 1 && countNum <= MAX_PAYMENTS && paymentsFit(Math.round(totalNum * 100), countNum) && /^\d{4}-\d{2}-\d{2}$/.test(startDate);
  const preview = canPreview
    ? (() => {
        const cents = splitCents(Math.round(totalNum! * 100), countNum!);
        const dates = dueDates(startDate, countNum!, frequency);
        return { cents, dates };
      })()
    : null;

  return (
    <form action={action} className="space-y-5" noValidate>
      {!customer && (
        <Card className="space-y-5 p-5 sm:p-6">
          <StepTitle n={1} title="¿Quién te va a pagar?">
            Con su celular le mandamos el cobro CoDi directo a la app de su banco.
          </StepTitle>
          <Field label="Nombre" htmlFor="name" error={fe.name}>
            <input id="name" name="name" defaultValue={v.name} autoComplete="off" autoCapitalize="words" placeholder="Ej. Antonio Ramírez" className={inputClass} aria-invalid={!!fe.name} />
          </Field>
          <Field label="Celular" htmlFor="phone" error={fe.phone} hint="10 dígitos, el que tiene ligado a su banco">
            <input
              id="phone"
              name="phone"
              defaultValue={v.phone}
              type="tel"
              inputMode="numeric"
              autoComplete="off"
              placeholder="442 123 4567"
              className={inputClass}
              aria-invalid={!!fe.phone}
            />
          </Field>
          <div className="space-y-1.5">
            <label
              htmlFor="consent"
              className={cx(
                "flex min-h-12 cursor-pointer items-start gap-3 rounded-2xl px-3 py-3 ring-1 ring-inset transition has-[:checked]:bg-brand-50 has-[:checked]:ring-brand-300",
                fe.consent ? "bg-rose-50/60 ring-rose-300" : "bg-stone-50 ring-stone-200",
              )}
            >
              <input
                id="consent"
                name="consent"
                type="checkbox"
                defaultChecked={v.consent === "on"}
                className="mt-0.5 size-5 shrink-0 accent-brand-700"
                aria-invalid={!!fe.consent}
              />
              <span className="text-[0.95rem] text-stone-800">Mi cliente aceptó recibir sus cobros por CoDi en este celular</span>
            </label>
            {fe.consent && <p className="text-sm font-medium text-rose-700">{fe.consent}</p>}
            <p className="px-1 text-xs text-stone-500">
              Sus datos se usan solo para registrar el plan y cobrarle por CoDi. <PrivacyLink />
            </p>
          </div>
        </Card>
      )}

      <Card className="space-y-5 p-5 sm:p-6">
        <StepTitle n={customer ? 1 : 2} title="¿Qué te va a pagar?">
          Al Corriente arma el calendario y reparte los centavos para que cuadre exacto.
        </StepTitle>
        <Field label="Concepto" htmlFor="concept" error={fe.concept} hint="Así lo va a ver tu cliente en su banco">
          <input id="concept" name="concept" defaultValue={v.concept} placeholder="Ej. Sala 3 piezas, Renta depto 2, Colegiatura" className={inputClass} aria-invalid={!!fe.concept} />
        </Field>
        <Field
          label="Precio de contado"
          htmlFor="cashPrice"
          error={fe.cashPrice}
          hint="Lo que cuesta si lo pagara hoy en una sola exhibición"
        >
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-stone-400">$</span>
            <input
              id="cashPrice"
              name="cashPrice"
              inputMode="decimal"
              value={cashPrice}
              onChange={(e) => {
                const next = e.target.value;
                // Si el total iba igual al contado (o vacío), lo seguimos llenando solo.
                if (total === "" || total === cashPrice) setTotal(next);
                setCashPrice(next);
              }}
              placeholder="12,500"
              className={cx(inputClass, "pl-8 tabular")}
              aria-invalid={!!fe.cashPrice}
            />
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Total en abonos" htmlFor="total" error={fe.total ?? mismatch}>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-stone-400">$</span>
              <input
                id="total"
                name="total"
                inputMode="decimal"
                value={total}
                onChange={(e) => setTotal(e.target.value)}
                placeholder="12,500"
                className={cx(inputClass, "pl-8 tabular")}
                aria-invalid={!!(fe.total ?? mismatch)}
              />
            </div>
          </Field>
          <Field label="¿En cuántos pagos?" htmlFor="count" error={fe.count}>
            <input
              id="count"
              name="count"
              inputMode="numeric"
              value={count}
              onChange={(e) => setCount(e.target.value.replace(/\D/g, ""))}
              placeholder="10"
              className={cx(inputClass, "tabular")}
              aria-invalid={!!fe.count}
            />
          </Field>
        </div>

        <fieldset className="space-y-1.5">
          <legend className="mb-1.5 block text-sm font-semibold text-stone-800">¿Cada cuándo paga?</legend>
          <div className="grid grid-cols-3 gap-2">
            {FREQS.map((f) => (
              <label
                key={f.value}
                className={cx(optionCard(frequency === f.value), "flex min-h-14 flex-col items-center justify-center px-2 py-3 text-center")}
              >
                <input
                  type="radio"
                  name="frequency"
                  value={f.value}
                  checked={frequency === f.value}
                  onChange={() => setFrequency(f.value)}
                  className="sr-only"
                />
                <span className="text-sm font-semibold">{f.label}</span>
                <span className={cx("text-xs", frequency === f.value ? "text-brand-700" : "text-stone-500")}>{f.hint}</span>
              </label>
            ))}
          </div>
          {fe.frequency && <p className="text-sm font-medium text-rose-700">{fe.frequency}</p>}
        </fieldset>

        <Field label="Primer pago" htmlFor="startDate" error={fe.startDate}>
          <input
            id="startDate"
            name="startDate"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className={inputClass}
            aria-invalid={!!fe.startDate}
          />
        </Field>

        <NoCreditNote className="rounded-2xl bg-brand-50/70 px-3 py-2.5 text-brand-900 ring-1 ring-inset ring-brand-200" />
      </Card>

      <Card className={cx("space-y-1 p-5 transition sm:p-6", !preview && "bg-white/70")}>
        <StepTitle n={customer ? 2 : 3} title="Así queda el plan" />
        {preview ? (
          <div className="space-y-4 pt-2 animate-rise">
            <p className="text-lg font-semibold leading-snug">
              {countNum} {countNum === 1 ? "pago" : "pagos"} {FREQUENCY_LABEL[frequency]}
              {countNum === 1 ? "" : "es"} de <span className="whitespace-nowrap tabular text-brand-700">{money(preview.cents[0] / 100)}</span>
              {preview.cents.at(-1) !== preview.cents[0] && (
                <span className="text-base font-normal text-stone-500">
                  {" "}
                  (el último de <span className="tabular">{money(preview.cents.at(-1)! / 100)}</span>)
                </span>
              )}
            </p>
            <ol className="divide-y divide-stone-100 rounded-2xl bg-stone-50 px-4 text-sm ring-1 ring-inset ring-stone-200">
              {preview.dates.slice(0, 3).map((d, i) => (
                <li key={i} className="flex justify-between gap-3 py-2.5">
                  <span className="text-stone-600">
                    Pago {i + 1} · {shortDate(d)}
                  </span>
                  <span className="tabular font-medium">{money(preview.cents[i] / 100)}</span>
                </li>
              ))}
              {preview.dates.length > 3 && (
                <li className="flex justify-between gap-3 py-2.5 text-stone-600">
                  <span>
                    … último pago · {shortDate(preview.dates.at(-1)!)}
                  </span>
                  <span className="tabular">{money(preview.cents.at(-1)! / 100)}</span>
                </li>
              )}
            </ol>
          </div>
        ) : (
          <p className="pl-10 text-sm text-stone-500">Escribe el precio y en cuántos pagos para ver el calendario aquí.</p>
        )}
      </Card>

      {state.error && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className={cx(btn.primary, "w-full py-4 text-base")}>
        {pending && <Spinner />}
        {pending ? "Guardando…" : "Crear plan de pagos"}
      </button>
    </form>
  );
}
