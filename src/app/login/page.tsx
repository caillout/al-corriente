import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";
import { Card, Logo, PeyFooter, PrivacyLink, Skeleton, btn } from "@/components/ui";
import { gateEnabled } from "@/lib/session";

export const metadata: Metadata = { title: "Entrar" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-8 px-4 py-12">
      <Logo size="lg" />
      <Card className="w-full max-w-sm space-y-5 p-6 sm:p-7">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Hola de nuevo</h1>
          <p className="mt-0.5 text-[0.95rem] text-stone-600">Entra para ver quién ya te pagó y quién no.</p>
        </div>
        <Suspense fallback={<Skeleton className="h-36" />}>
          <LoginBody searchParams={searchParams} />
        </Suspense>
      </Card>
      <div className="flex flex-col items-center gap-2">
        <PeyFooter />
        <PrivacyLink />
      </div>
    </div>
  );
}

async function LoginBody({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const sp = await searchParams;
  const raw = typeof sp.from === "string" ? sp.from : "/";
  const from = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/";
  if (!gateEnabled()) {
    return (
      <div className="space-y-4">
        <p className="rounded-2xl bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-inset ring-amber-200">
          No hay contraseña configurada (ADMIN_PASSWORD), así que en desarrollo el tablero está abierto.
        </p>
        <Link href="/" className={btn.primary + " w-full py-3.5 text-base"}>
          Ir al tablero
        </Link>
      </div>
    );
  }
  return <LoginForm from={from} />;
}
