"use client";

import { useActionState } from "react";
import { chargeInstallment, type ChargeState } from "@/lib/actions";
import { Spinner, btn, cx } from "@/components/ui";

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <rect x="6" y="2.5" width="12" height="19" rx="3" />
      <path d="M11 18.5h2" />
    </svg>
  );
}

function QrIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.2" />
      <rect x="14" y="3.5" width="6.5" height="6.5" rx="1.2" />
      <rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2" />
      <path d="M14 14h2.5v2.5H14zM18 18h2.5v2.5H18zM14 19h1.5M19.5 14v1.5" />
    </svg>
  );
}

/**
 * Botones "Cobrar al celular" y "Generar QR" para un abono pendiente.
 * Pey no deja cancelar cobros, así que no mandamos uno nuevo si ya hay otro esperando:
 * - `pushWaiting`: ya hay un cobro al celular vigente. Se puede "Reenviar" solo cuando `resendReady`
 *   (pasaron 10 minutos); antes, el botón dice a qué hora se habilita (`resendAtLabel`).
 * - `qrLive`: ya hay un QR vigente (se ve arriba); generar otro regresaría el mismo.
 */
export function ChargeActions({
  installmentId,
  pushWaiting = false,
  resendReady = false,
  resendAtLabel,
  qrLive = false,
}: {
  installmentId: string;
  pushWaiting?: boolean;
  resendReady?: boolean;
  resendAtLabel?: string;
  qrLive?: boolean;
}) {
  const resend = pushWaiting && resendReady;
  const [pushState, pushAction, pushPending] = useActionState<ChargeState>(
    chargeInstallment.bind(null, installmentId, "PUSH", resend),
    {},
  );
  const [qrState, qrAction, qrPending] = useActionState<ChargeState>(
    chargeInstallment.bind(null, installmentId, "QR", false),
    {},
  );
  const busy = pushPending || qrPending;
  // Mostramos el mensaje más reciente de los dos botones.
  const latest = (pushState.at ?? 0) >= (qrState.at ?? 0) ? pushState : qrState;
  const error = latest.error;
  const notice = latest.notice;
  const pushBlocked = pushWaiting && !resendReady;

  return (
    <div className="space-y-2">
      <div className={cx("grid gap-2", qrLive ? "grid-cols-1" : "grid-cols-2")}>
        <form action={pushAction}>
          <button type="submit" className={cx(btn.primary, "w-full whitespace-nowrap px-2.5")} disabled={busy || pushBlocked}>
            {pushPending ? <Spinner /> : <PhoneIcon />}
            {pushPending
              ? "Enviando…"
              : pushBlocked
                ? resendAtLabel
                  ? `Reenviar a las ${resendAtLabel}`
                  : "Cobro enviado"
                : resend
                  ? "Reenviar al celular"
                  : "Cobrar al celular"}
          </button>
        </form>
        {!qrLive && (
          <form action={qrAction}>
            <button type="submit" className={cx(btn.secondary, "w-full whitespace-nowrap px-2.5")} disabled={busy}>
              {qrPending ? <Spinner /> : <QrIcon />}
              {qrPending ? "Generando…" : "Generar QR"}
            </button>
          </form>
        )}
      </div>
      {error && !busy && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
          {error}
        </p>
      )}
      {!error && notice && !busy && (
        <p role="status" className="rounded-2xl bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
          {notice}
        </p>
      )}
    </div>
  );
}
