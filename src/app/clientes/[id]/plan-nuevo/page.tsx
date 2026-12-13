import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/app-shell";
import { NewCustomerForm } from "@/components/new-customer-form";
import { Card, Skeleton, btn, cx } from "@/components/ui";
import { db } from "@/lib/db";
import { firstName, todayKey } from "@/lib/format";
import { getBusiness } from "@/lib/queries";

export const metadata: Metadata = { title: "Nuevo plan" };

/** Plan nuevo para un cliente que ya existe: mismo formulario, sin volver a pedir sus datos. */
export default function NewPlanPage({ params }: PageProps<"/clientes/[id]/plan-nuevo">) {
  return (
    <AppShell>
      <div className="mx-auto max-w-xl space-y-6">
        <Suspense fallback={<Skeleton className="h-[520px] rounded-3xl" />}>
          <NewPlanContent params={params} />
        </Suspense>
      </div>
    </AppShell>
  );
}

async function NewPlanContent({ params }: { params: PageProps<"/clientes/[id]/plan-nuevo">["params"] }) {
  const { id } = await params;
  await connection();
  const business = await getBusiness();
  const customer = await db.customer.findFirst({ where: { id, businessId: business.id }, select: { id: true, name: true } });
  if (!customer) {
    return (
      <Card className="px-6 py-10 text-center">
        <p className="text-lg font-semibold">No encontramos a este cliente</p>
        <Link href="/" className={cx(btn.secondary, "mt-4")}>
          Volver a clientes
        </Link>
      </Card>
    );
  }
  return (
    <>
      <div>
        <Link href={`/clientes/${customer.id}`} className="text-sm text-stone-500 hover:text-stone-800">
          ← {customer.name}
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight">Nuevo plan para {firstName(customer.name)}</h1>
        <p className="text-stone-500">Usamos su celular y su cuenta de siempre. Solo dinos qué va a pagar.</p>
      </div>
      <NewCustomerForm today={todayKey()} customer={customer} />
    </>
  );
}
