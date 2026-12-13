"use client";

import Link from "next/link";
import { useActionState } from "react";
import { payFromAccount, type AccountPayState } from "@/lib/actions";
import { Spinner, btn, cx } from "@/components/ui";

/** Botones del cliente en "Mi cuenta": pagar con QR o que le llegue el cobro al celular. */
export function AccountPayActions({
  token,
  installmentId,
  liveKind,
}: {
  token: string;
  installmentId: string;
  liveKind?: "PUSH" | "QR";
}) {
  const [qrState, qrAction, qrPending] = useActionState<AccountPayState>(
    payFromAccount.bind(null, token, installmentId, "QR"),
    {},
  );
  const [pushState, pushAction, pushPending] = useActionState<AccountPayState>(
    payFromAccount.bind(null, token, installmentId, "PUSH"),
    {},
  );
  const busy = qrPending || pushPending;
  const last = (qrState.at ?? 0) >= (pushState.at ?? 0) ? qrState : pushState;

  return (
    <div className="space-y-2">
      {liveKind !== "QR" && (
        <form action={qrAction}>
          <button type="submit" disabled={busy} className={cx(btn.primary, "w-full py-3.5 text-base")}>
            {qrPending && <Spinner />}
            {qrPending ? "Generando tu cobro…" : liveKind === "PUSH" ? "Mejor muéstrame el QR" : "Pagar este abono"}
          </button>
        </form>
      )}
      <form action={pushAction}>
        <button type="submit" disabled={busy} className={cx(btn.secondary, "w-full")}>
          {pushPending && <Spinner />}
          {pushPending ? "Enviando…" : liveKind === "PUSH" ? "No me llegó, mándamelo otra vez" : "Mándamelo al celular"}
        </button>
      </form>
      {last.error && !busy && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
          {last.error}
        </p>
      )}
      {last.chargeId && !last.error && !busy && (
        <p className="text-center text-sm text-stone-600">
          Listo.{" "}
          <Link href={`/pay/${last.chargeId}`} className="font-medium text-brand-700 underline-offset-2 hover:underline">
            Abrir la página de pago
          </Link>
        </p>
      )}
    </div>
  );
}
