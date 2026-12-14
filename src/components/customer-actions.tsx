"use client";

import { useActionState, useState } from "react";
import { deleteCustomer, markDuplicateRefunded, type SimpleState } from "@/lib/actions";
import { Spinner, btn, btnBase, cx } from "@/components/ui";

/** "Ya lo devolví": marca un pago doble como devuelto (con confirmación en dos pasos). */
export function RefundButton({ chargeId, amountLabel }: { chargeId: string; amountLabel: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState<SimpleState>(markDuplicateRefunded.bind(null, chargeId), {});

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className={cx(btnBase, "w-full rounded-2xl bg-white px-4 py-3 text-sm text-rose-800 ring-1 ring-rose-300 hover:bg-rose-50")}>
        Ya lo devolví
      </button>
    );
  }
  return (
    <div className="space-y-2">
      <p className="text-sm text-rose-900">¿Ya le regresaste los {amountLabel} (por transferencia o en efectivo)?</p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setConfirming(false)} disabled={pending} className={btn.secondary}>
          Todavía no
        </button>
        <form action={action}>
          <button type="submit" disabled={pending} className={cx(btn.primary, "w-full")}>
            {pending && <Spinner />}
            Sí, ya se lo devolví
          </button>
        </form>
      </div>
      {state.error && !pending && (
        <p role="alert" className="text-sm text-rose-700">
          {state.error}
        </p>
      )}
    </div>
  );
}

const dangerBtn =
  "inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-rose-700 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60";

/** "Eliminar cliente" con confirmación. El servidor lo bloquea si tiene un cobro CoDi que todavía puede pagar. */
export function DeleteCustomerButton({ customerId, name }: { customerId: string; name: string }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState<SimpleState>(deleteCustomer.bind(null, customerId), {});

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className={cx(btn.ghost, "w-full text-rose-700 hover:bg-rose-50 hover:text-rose-800")}>
        Eliminar cliente
      </button>
    );
  }
  return (
    <div className="space-y-2 rounded-2xl bg-rose-50 p-3 ring-1 ring-inset ring-rose-200">
      <p className="text-sm text-rose-900">
        ¿Borrar a {name}? Se borran sus planes y su historial de pagos, y el link de su cuenta deja de funcionar. No se puede deshacer.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setConfirming(false)} disabled={pending} className={btn.secondary}>
          No, regresar
        </button>
        <form action={action}>
          <button type="submit" disabled={pending} className={dangerBtn}>
            {pending && <Spinner />}
            Sí, borrarlo
          </button>
        </form>
      </div>
      {state.error && !pending && (
        <p role="alert" className="text-sm font-medium text-rose-700">
          {state.error}
        </p>
      )}
    </div>
  );
}
