"use client";

import { useActionState, useState } from "react";
import { createCustomerWithPlan, type FormState } from "@/lib/actions";
import { dueDates, splitCents, type Frequency } from "@/lib/schedule";
import { FREQUENCY_LABEL, money, shortDate } from "@/lib/format";
import { Card, Field, Spinner, btn, cx, inputClass } from "@/components/ui";

const FREQS: { value: Frequency; label: string; hint: string }[] = [
  { value: "WEEKLY", label: "Semanal", hint: "cada 7 días" },
  { value: "BIWEEKLY", label: "Quincenal", hint: "cada 15 días" },
  { value: "MONTHLY", label: "Mensual", hint: "mismo día" },
];

function parseMoney(s: string): number | null {
  const clean = s.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const n = Number(clean);
  return n >= 1 ? n : null;
}

export function NewCustomerForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createCustomerWithPlan, {});
  const v = state.values ?? {};
  const fe = state.fieldErrors ?? {};

  const [total, setTotal] = useState(v.total ?? "");
  const [count, setCount] = useState(v.count ?? "");
  const [frequency, setFrequency] = useState<Frequency>((v.frequency as Frequency) ?? "WEEKLY");
  const [startDate, setStartDate] = useState(v.startDate ?? today);

  const totalNum = parseMoney(total);
  const countNum = /^\d+$/.test(count) ? Number(count) : null;
  const canPreview =
    totalNum !== null && countNum !== null && countNum >= 1 && countNum <= 120 && Math.round(totalNum * 100) >= countNum && /^\d{4}-\d{2}-\d{2}$/.test(startDate);
  const preview = canPreview
    ? (() => {
        const cents = splitCents(Math.round(totalNum! * 100), countNum!);
        const dates = dueDates(startDate, countNum!, frequency);
        return { cents, dates };
      })()
    : null;

  return (
    <form action={action} className="space-y-5" noValidate>
      <Card className="space-y-5 p-5 sm:p-6">
        <div>
          <h2 className="text-base font-semibold">¿Quién te va a pagar?</h2>
          <p className="text-sm text-stone-500">Con su celular le mandamos el cobro CoDi directo a su app del banco.</p>
        </div>
        <Field label="Nombre" htmlFor="name" error={fe.name}>
          <input id="name" name="name" defaultValue={v.name} autoComplete="off" placeholder="Ej. Antonio Ramírez" className={inputClass} aria-invalid={!!fe.name} />
        </Field>
        <Field label="Celular" htmlFor="phone" error={fe.phone} hint="10 dígitos, el que tiene ligado a su banco">
          <input
            id="phone"
            name="phone"
            defaultValue={v.phone}
            inputMode="numeric"
            autoComplete="off"
            placeholder="442 123 4567"
            className={inputClass}
            aria-invalid={!!fe.phone}
          />
        </Field>
      </Card>

      <Card className="space-y-5 p-5 sm:p-6">
        <div>
          <h2 className="text-base font-semibold">¿Qué te va a pagar?</h2>
          <p className="text-sm text-stone-500">Abona arma el calendario y reparte los centavos para que cuadre exacto.</p>
        </div>
        <Field label="Concepto" htmlFor="concept" error={fe.concept} hint="Así lo va a ver tu cliente en su banco">
          <input id="concept" name="concept" defaultValue={v.concept} placeholder="Ej. Sala 3 piezas, Renta depto 2, Colegiatura" className={inputClass} aria-invalid={!!fe.concept} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Monto total" htmlFor="total" error={fe.total}>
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
                aria-invalid={!!fe.total}
              />
            </div>
          </Field>
          <Field label="Número de pagos" htmlFor="count" error={fe.count}>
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
          <legend className="mb-1.5 block text-sm font-medium text-stone-700">¿Cada cuándo paga?</legend>
          <div className="grid grid-cols-3 gap-2">
            {FREQS.map((f) => (
              <label
                key={f.value}
                className={cx(
                  "flex cursor-pointer flex-col items-center rounded-2xl px-2 py-3 text-center ring-1 transition",
                  frequency === f.value ? "bg-brand-50 text-brand-800 ring-2 ring-brand-600" : "bg-white ring-stone-300 hover:bg-stone-50",
                )}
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
                <span className="text-xs text-stone-500">{f.hint}</span>
              </label>
            ))}
          </div>
          {fe.frequency && <p className="text-sm text-rose-600">{fe.frequency}</p>}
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
      </Card>

      <Card className={cx("p-5 sm:p-6 transition", preview ? "opacity-100" : "opacity-60")}>
        <h2 className="text-sm font-medium text-stone-500">Así queda el plan</h2>
        {preview ? (
          <div className="mt-2 space-y-4 animate-rise">
            <p className="text-lg font-semibold leading-snug">
              {countNum} {countNum === 1 ? "pago" : "pagos"} {FREQUENCY_LABEL[frequency]}
              {countNum === 1 ? "" : "es"} de <span className="tabular text-brand-700">{money(preview.cents[0] / 100)}</span>
              {preview.cents.at(-1) !== preview.cents[0] && (
                <span className="text-base font-normal text-stone-500">
                  {" "}
                  (el último de <span className="tabular">{money(preview.cents.at(-1)! / 100)}</span>)
                </span>
              )}
            </p>
            <ol className="divide-y divide-stone-100 text-sm">
              {preview.dates.slice(0, 3).map((d, i) => (
                <li key={i} className="flex justify-between py-2">
                  <span className="text-stone-600">
                    Pago {i + 1} · {shortDate(d)}
                  </span>
                  <span className="tabular font-medium">{money(preview.cents[i] / 100)}</span>
                </li>
              ))}
              {preview.dates.length > 3 && (
                <li className="flex justify-between py-2 text-stone-500">
                  <span>
                    … último pago · {shortDate(preview.dates.at(-1)!)}
                  </span>
                  <span className="tabular">{money(preview.cents.at(-1)! / 100)}</span>
                </li>
              )}
            </ol>
          </div>
        ) : (
          <p className="mt-2 text-sm text-stone-500">Escribe el monto y el número de pagos para ver el calendario.</p>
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
