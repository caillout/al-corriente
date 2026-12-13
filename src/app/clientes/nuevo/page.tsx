import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/app-shell";
import { NewCustomerForm } from "@/components/new-customer-form";
import { Skeleton, backLinkClass } from "@/components/ui";
import { todayKey } from "@/lib/format";

export const metadata: Metadata = { title: "Nuevo cliente" };

export default function NewCustomerPage() {
  return (
    <AppShell active="nuevo">
      <div className="mx-auto max-w-xl space-y-6">
        <div>
          <Link href="/" className={backLinkClass()}>
            ← Clientes
          </Link>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Nuevo cliente</h1>
          <p className="mt-0.5 text-stone-600">Toma menos de un minuto. Después le cobras con un botón.</p>
        </div>
        <Suspense fallback={<Skeleton className="h-[520px] rounded-3xl" />}>
          <FormWithToday />
        </Suspense>
      </div>
    </AppShell>
  );
}

async function FormWithToday() {
  await connection();
  return <NewCustomerForm today={todayKey()} />;
}
