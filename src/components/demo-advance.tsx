"use client";

import { useActionState } from "react";
import { demoAdvance, type SimpleState } from "@/lib/actions";
import { Spinner, btn, cx } from "@/components/ui";

/** Caja "Modo demo": adelanta el calendario del plan y corre el cobro del día (cobro real). */
export function DemoAdvance({ planId }: { planId: string }) {
  const [state, action, pending] = useActionState<SimpleState>(demoAdvance.bind(null, planId), {});
  return (
    <div className="space-y-2 rounded-3xl border-2 border-dashed border-violet-300 bg-violet-50/60 p-4">
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-violet-600 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">Modo demo</span>
        <span className="text-xs text-violet-800">Solo para la presentación</span>
      </div>
      <p className="text-sm text-violet-900/80">
        Mueve las fechas para que el siguiente abono venza hoy (o, si ya vencía hoy, quede atrasado) y manda el cobro del día como lo haría
        Al Corriente sola. Es un cobro CoDi real por el monto del abono.
      </p>
      <form action={action}>
        <button type="submit" disabled={pending} className={cx(btn.secondary, "w-full ring-violet-300")}>
          {pending && <Spinner />}
          {pending ? "Adelantando…" : "Adelantar al siguiente vencimiento"}
        </button>
      </form>
      {state.message && !pending && (
        <p role="status" className="text-sm text-violet-900">
          {state.message}
        </p>
      )}
      {state.error && !pending && (
        <p role="alert" className="text-sm text-rose-700">
          {state.error}
        </p>
      )}
    </div>
  );
}
