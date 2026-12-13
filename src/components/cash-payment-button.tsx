"use client";

import { useActionState, useState } from "react";
import { registerCashPayment, type SimpleState } from "@/lib/actions";
import { Spinner, btn, cx } from "@/components/ui";

/** "Registrar pago en efectivo" con confirmación en dos pasos. */
export function CashPaymentButton({ installmentId, amountLabel }: { installmentId: string; amountLabel: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState<SimpleState>(registerCashPayment.bind(null, installmentId), {});

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className={cx(btn.ghost, "w-full")}>
        Registrar pago en efectivo
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded-2xl bg-stone-50 p-3 ring-1 ring-inset ring-stone-200">
      <p className="text-[0.95rem] text-stone-800">¿Ya te pagó los {amountLabel} en efectivo? El abono queda pagado y se cancela el cobro CoDi pendiente.</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setConfirming(false)} disabled={pending} className={btn.secondary}>
          No, regresar
        </button>
        <form action={action}>
          <button type="submit" disabled={pending} className={cx(btn.primary, "w-full")}>
            {pending && <Spinner />}
            Sí, ya me pagó
          </button>
        </form>
      </div>
      {state.error && !pending && <p role="alert" className="text-sm text-rose-700">{state.error}</p>}
    </div>
  );
}
