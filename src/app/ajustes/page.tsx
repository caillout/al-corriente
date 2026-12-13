import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/app-shell";
import { BusinessForm } from "@/components/business-form";
import { BankAccountForm } from "@/components/bank-account-form";
import { Card, Chip, Skeleton, btn, cx, type ChipTone } from "@/components/ui";
import { getBusiness } from "@/lib/queries";
import { logout } from "@/lib/actions";
import { gateEnabled } from "@/lib/session";

export const metadata: Metadata = { title: "Ajustes" };

export default function SettingsPage() {
  return (
    <AppShell active="ajustes">
      <div className="mx-auto max-w-xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Ajustes</h1>
          <p className="mt-0.5 text-stone-600">Tu negocio y la cuenta donde te llegan los abonos.</p>
        </div>
        <Suspense fallback={<Skeleton className="h-[640px] rounded-3xl" />}>
          <Settings />
        </Suspense>
      </div>
    </AppShell>
  );
}

const CODI_STATUS: Record<string, { tone: ChipTone; label: string; help: string }> = {
  ACTIVE: { tone: "green", label: "Lista para cobrar", help: "Tu CLABE ya está activa en CoDi. Cada abono cae directo ahí." },
  PENDING: {
    tone: "amber",
    label: "En revisión",
    help: "Banxico está validando tu CLABE para CoDi. Puede tardar hasta 5 días hábiles.",
  },
  PROCESSING: {
    tone: "amber",
    label: "En revisión",
    help: "Banxico está validando tu CLABE para CoDi. Puede tardar hasta 5 días hábiles.",
  },
  ERROR: {
    tone: "red",
    label: "Hubo un problema",
    help: "CoDi no pudo activar esta CLABE. Revisa que sea correcta y que tu banco tenga CoDi.",
  },
};

async function Settings() {
  await connection();
  const business = await getBusiness();
  const status = business.peyCodiStatus ? CODI_STATUS[business.peyCodiStatus] : undefined;
  const masked = business.clabe ? `•••• •••• •••• ${business.clabe.slice(-4)}` : null;

  return (
    <div className="space-y-6">
      <Card className="space-y-4 p-5 sm:p-6">
        <h2 className="text-lg font-bold tracking-tight">Tu negocio</h2>
        <BusinessForm name={business.name} email={business.email} />
      </Card>

      <Card className="space-y-5 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight">Cuenta para recibir CoDi</h2>
            <p className="mt-0.5 text-sm text-stone-600">El dinero va directo de tu cliente a tu cuenta. Al Corriente nunca lo toca.</p>
          </div>
          {status ? <Chip tone={status.tone}>{status.label}</Chip> : <Chip tone="neutral">Sin registrar</Chip>}
        </div>

        {masked && (
          <div className="rounded-2xl bg-stone-50 px-4 py-3 ring-1 ring-inset ring-stone-200">
            <p className="text-xs text-stone-500">CLABE registrada</p>
            <p className="font-mono text-base tracking-wider">{masked}</p>
            {business.legalName && <p className="mt-0.5 text-sm text-stone-600">{business.legalName}</p>}
            {status && <p className="mt-2 text-sm text-stone-600">{status.help}</p>}
          </div>
        )}

        <details className="group" open={!masked}>
          <summary className="-mx-2 inline-flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-xl px-2 text-sm font-semibold text-brand-700 hover:bg-brand-50 [&::-webkit-details-marker]:hidden">
            {masked ? "Cambiar CLABE" : "Registrar mi CLABE"}
            <span aria-hidden className="inline-block transition group-open:rotate-90">›</span>
          </summary>
          <div className="mt-4">
            <BankAccountForm businessId={business.id} defaultLegalName={business.legalName ?? ""} />
          </div>
        </details>
      </Card>

      {gateEnabled() && (
        <form action={logout}>
          <button type="submit" className={cx(btn.ghost, "text-stone-500")}>
            Cerrar sesión
          </button>
        </form>
      )}
    </div>
  );
}
