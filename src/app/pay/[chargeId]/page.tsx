import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { AutoRefresh } from "@/components/auto-refresh";
import { PaidCelebration } from "@/components/celebration";
import { QrImage } from "@/components/qr-image";
import { Card, Chip, IconBadge, Logo, NoCreditNote, PeyFooter, PrivacyLink, PhoneBellIcon, Skeleton, Steps } from "@/components/ui";
import { getPublicCharge } from "@/lib/queries";
import { reconcilePendingCharges } from "@/lib/charges";
import { beneficiaryName } from "@/lib/beneficiary";
import { daysFromToday, money, shortDate, time } from "@/lib/format";

export const metadata: Metadata = {
  title: "Paga tu abono",
  robots: { index: false, follow: false },
};

export default function PayPage({ params }: PageProps<"/pay/[chargeId]">) {
  return (
    <div className="flex flex-1 flex-col items-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-md space-y-6">
        <Suspense fallback={<Skeleton className="h-[560px] rounded-3xl" />}>
          <PayContent params={params} />
        </Suspense>
        <footer className="flex flex-col items-center gap-3 pt-2 text-center">
          <NoCreditNote className="justify-center text-xs" />
          <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
            Cobro generado con <Logo size="sm" />
          </span>
          <PeyFooter />
          <PrivacyLink />
        </footer>
      </div>
    </div>
  );
}

const STEPS_QR = [
  "Abre la app de tu banco y entra a CoDi (o “Pagar con QR”).",
  "Escanea este código. ¿Estás en este mismo celular? Guárdalo con el botón y súbelo desde tu galería.",
  "Revisa el monto y acepta. Aquí se marca pagado solo.",
];

async function PayContent({ params }: { params: PageProps<"/pay/[chargeId]">["params"] }) {
  const { chargeId } = await params;
  await connection();
  await reconcilePendingCharges({ chargeId });
  const c = await getPublicCharge(chargeId);
  if (!c) {
    return (
      <Card className="px-6 py-10 text-center">
        <p className="text-lg font-semibold">No encontramos este cobro</p>
        <p className="mt-1 text-sm text-stone-500">Revisa que el link esté completo o pídele al negocio que te lo mande otra vez.</p>
      </Card>
    );
  }
  const now = new Date();
  const beneficiary = beneficiaryName();

  const expired = c.status === "EXPIRED" || (c.status === "PENDING" && c.expiresAt !== null && c.expiresAt < now);
  const paid = c.status === "PAID";
  const failed = c.status === "FAILED";
  // El abono se pagó por otro lado (otro cobro o en efectivo): este ya no se debe pagar.
  const cancelled = c.status === "CANCELLED";
  const pending = !paid && !expired && !failed && !cancelled;

  return (
    <>
      <AutoRefresh active={pending} ms={3000} />
      <div className="text-center">
        <p className="text-sm font-medium text-stone-500">{paid ? "Pagaste a" : "Pagas a"}</p>
        <h1 className="text-2xl font-bold tracking-tight text-balance">{c.businessName}</h1>
      </div>

      {paid ? (
        <PaidCelebration title="¡Pagado!">
          Gracias, {c.customerFirstName}. {c.businessName} ya recibió tu abono
          {c.paidAt ? ` (${shortDate(c.paidAt, now)}, ${time(c.paidAt)})` : ""}. Puedes cerrar esta página.
        </PaidCelebration>
      ) : null}

      <Card className="overflow-hidden">
        <div className="space-y-1 px-6 pb-5 pt-6 text-center">
          <p className="text-sm text-stone-600">
            {c.concept} · abono {c.number} de {c.of}
          </p>
          <p className="text-5xl font-bold tracking-tight tabular">{money(c.amount)}</p>
          {beneficiary ? (
            <p className="text-sm text-stone-500">
              Recibe: <span className="font-medium text-stone-700">{beneficiary}</span>. El dinero va directo a la cuenta bancaria del negocio; Al
              Corriente nunca lo guarda.
            </p>
          ) : (
            <p className="text-sm text-stone-500">El dinero va directo a la cuenta de {c.businessName}.</p>
          )}
          <div className="pt-2">
            {paid ? (
              <Chip tone="green">Pagado</Chip>
            ) : expired ? (
              <Chip tone="neutral">Este cobro ya venció</Chip>
            ) : cancelled ? (
              <Chip tone="green">Este abono ya está pagado</Chip>
            ) : failed ? (
              <Chip tone="red">No se completó</Chip>
            ) : (
              <Chip tone="amber" dot>
                Esperando tu pago
              </Chip>
            )}
          </div>
        </div>

        {pending && (
          <div className="space-y-5 border-t border-stone-100 bg-stone-50/60 px-6 py-6">
            {c.kind === "QR" && c.qrString ? (
              <>
                <div className="mx-auto w-fit rounded-3xl bg-white p-4 pb-2 shadow-sm ring-1 ring-stone-200">
                  <QrImage value={c.qrString} size={232} downloadName={`cobro-codi-${c.number}.png`} />
                </div>
                <Steps steps={STEPS_QR} />
              </>
            ) : (
              <div className="space-y-4 text-center">
                <IconBadge className="mx-auto size-16">
                  <PhoneBellIcon className="size-8" />
                </IconBadge>
                <div>
                  <p className="text-lg font-semibold">Abre la app de tu banco y acepta el cobro CoDi</p>
                  <p className="mt-1 text-[0.95rem] text-stone-600">
                    Te llegó una notificación de cobro por {money(c.amount)} de {c.businessName}. Revisa que el monto sea correcto y acéptala. No
                    tienes que capturar CLABE ni mandar comprobante.
                  </p>
                  <p className="mt-2 text-sm text-stone-500">¿No te llegó? Abre la app de tu banco y busca la sección CoDi.</p>
                </div>
              </div>
            )}
            <p className="text-center text-sm text-stone-500">
              {c.expiresAt
                ? `Tienes hasta ${daysFromToday(c.expiresAt, now) === 0 ? "hoy" : `el ${shortDate(c.expiresAt, now)}`} a las ${time(c.expiresAt)} para pagar. `
                : ""}Esta página se actualiza sola cuando entre tu pago.
            </p>
          </div>
        )}

        {cancelled && (
          <div className="border-t border-stone-100 px-6 py-5 text-center text-sm text-stone-600">
            Este abono ya quedó pagado. No lo pagues otra vez; si te llega este cobro en tu banco, recházalo.
          </div>
        )}

        {(expired || failed) && (
          <div className="border-t border-stone-100 px-6 py-5 text-center text-[0.95rem] text-stone-700">
            <p className="font-semibold">No se te cobró nada.</p>
            <p className="mt-0.5 text-stone-600">Pídele a {c.businessName} que te mande un cobro nuevo.</p>
          </div>
        )}
      </Card>
    </>
  );
}
