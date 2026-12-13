import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { AutoRefresh } from "@/components/auto-refresh";
import { PaidCelebration } from "@/components/celebration";
import { QrImage } from "@/components/qr-image";
import { Card, Chip, Logo, PeyFooter, Skeleton } from "@/components/ui";
import { getPublicCharge } from "@/lib/queries";
import { reconcilePendingCharges } from "@/lib/charges";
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
        <div className="flex flex-col items-center gap-3 pt-2">
          <span className="text-xs text-stone-400">
            Cobro generado con <Logo className="ml-1 align-middle text-stone-600 [&_svg]:size-5 [&_span]:text-sm" />
          </span>
          <PeyFooter />
        </div>
      </div>
    </div>
  );
}

const STEPS_QR = [
  "Abre la app de tu banco y entra a CoDi (o “Pagar con QR”).",
  "Escanea este código. Si estás en el mismo celular, toma captura y súbela desde la galería.",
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

  const expired = c.status === "EXPIRED" || (c.status === "PENDING" && c.expiresAt !== null && c.expiresAt < now);
  const paid = c.status === "PAID";
  const failed = c.status === "FAILED";
  const pending = !paid && !expired && !failed;

  return (
    <>
      <AutoRefresh active={pending} ms={3000} />
      <div className="text-center">
        <p className="text-sm text-stone-500">Cobro de</p>
        <h1 className="text-2xl font-bold tracking-tight">{c.businessName}</h1>
      </div>

      {paid ? (
        <PaidCelebration title="¡Pagado!">
          Gracias, {c.customerFirstName}. {c.businessName} ya recibió tu abono
          {c.paidAt ? ` (${shortDate(c.paidAt, now)}, ${time(c.paidAt)})` : ""}. Puedes cerrar esta página.
        </PaidCelebration>
      ) : null}

      <Card className="overflow-hidden">
        <div className="space-y-1 px-6 pb-5 pt-6 text-center">
          <p className="text-sm text-stone-500">
            {c.concept} · abono {c.number} de {c.of}
          </p>
          <p className="text-5xl font-bold tracking-tight tabular">{money(c.amount)}</p>
          <div className="pt-2">
            {paid ? (
              <Chip tone="green">Pagado</Chip>
            ) : expired ? (
              <Chip tone="neutral">Este cobro ya venció</Chip>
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
                <div className="mx-auto w-fit rounded-3xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
                  <QrImage value={c.qrString} size={232} />
                </div>
                <ol className="space-y-3 text-sm text-stone-700">
                  {STEPS_QR.map((s, i) => (
                    <li key={i} className="flex gap-3">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-800">
                        {i + 1}
                      </span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <div className="space-y-4 text-center">
                <span className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-brand-50 text-3xl" aria-hidden>
                  📲
                </span>
                <div>
                  <p className="text-lg font-semibold">Abre la app de tu banco y acepta el cobro CoDi</p>
                  <p className="mt-1 text-sm text-stone-600">
                    Te llegó una notificación de cobro por {money(c.amount)} de {c.businessName}. Revisa que el monto sea correcto y acéptala. No
                    tienes que capturar CLABE ni mandar comprobante.
                  </p>
                </div>
              </div>
            )}
            <p className="text-center text-xs text-stone-500">
              {c.expiresAt
                ? `Tienes hasta ${daysFromToday(c.expiresAt, now) === 0 ? "hoy" : `el ${shortDate(c.expiresAt, now)}`} a las ${time(c.expiresAt)} para pagar. `
                : ""}Esta página se actualiza sola cuando entre tu pago.
            </p>
          </div>
        )}

        {(expired || failed) && (
          <div className="border-t border-stone-100 px-6 py-5 text-center text-sm text-stone-600">
            Pídele a {c.businessName} que te mande un cobro nuevo. No se te cobró nada.
          </div>
        )}
      </Card>
    </>
  );
}
