"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Field, Spinner, btn, cx, inputClass, optionCard } from "@/components/ui";

// Primeros 3 dígitos de la CLABE = banco. Solo para mostrar algo amable mientras escriben.
const BANKS: Record<string, string> = {
  "002": "Banamex",
  "012": "BBVA",
  "014": "Santander",
  "021": "HSBC",
  "030": "BanBajío",
  "036": "Inbursa",
  "044": "Scotiabank",
  "058": "Banregio",
  "072": "Banorte",
  "127": "Banco Azteca",
  "137": "BanCoppel",
  "638": "Nu México",
  "646": "STP",
  "722": "Mercado Pago",
};

export function BankAccountForm({ businessId, defaultLegalName }: { businessId: string; defaultLegalName: string }) {
  const router = useRouter();
  const [clabe, setClabe] = useState("");
  const [legalName, setLegalName] = useState(defaultLegalName);
  const [entity, setEntity] = useState<"PERSON" | "BUSINESS">("PERSON");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  const bank = clabe.length >= 3 ? BANKS[clabe.slice(0, 3)] : undefined;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(false);
    if (legalName.trim().length < 3) return setError("Escribe el nombre del titular tal como aparece en el banco.");
    if (!/^\d{18}$/.test(clabe)) return setError("La CLABE debe tener 18 dígitos.");
    startTransition(async () => {
      try {
        const res = await fetch("/api/business/bank-account", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ businessId, legalName: legalName.trim(), clabe, entity }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data?.error || data?.message || `No se pudo registrar la CLABE (error ${res.status}).`);
          return;
        }
        setDone(true);
        setClabe("");
        router.refresh();
      } catch {
        setError("No hay conexión. Revisa tu internet e intenta de nuevo.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Titular de la cuenta" htmlFor="legalName" hint="Nombre o razón social, como lo tiene registrado tu banco">
        <input id="legalName" value={legalName} onChange={(e) => setLegalName(e.target.value)} autoComplete="name" className={inputClass} />
      </Field>
      <Field label="CLABE interbancaria" htmlFor="clabe" hint={bank ? `Banco: ${bank} · ${clabe.length} de 18 dígitos` : clabe.length > 0 ? `${clabe.length} de 18 dígitos` : "18 dígitos. Ahí te llega cada abono."}>
        <input
          id="clabe"
          inputMode="numeric"
          value={clabe}
          onChange={(e) => setClabe(e.target.value.replace(/\D/g, "").slice(0, 18))}
          placeholder="012 180 0000 0000 0000"
          className={cx(inputClass, "font-mono tracking-wider")}
        />
      </Field>
      <fieldset>
        <legend className="mb-1.5 block text-sm font-semibold text-stone-800">La cuenta es de</legend>
        <div className="grid grid-cols-2 gap-2">
          {(
            [
              ["PERSON", "Persona física"],
              ["BUSINESS", "Empresa"],
            ] as const
          ).map(([value, label]) => (
            <label
              key={value}
              className={cx(optionCard(entity === value), "flex min-h-12 items-center justify-center px-3 py-3 text-center text-sm font-semibold")}
            >
              <input type="radio" name="entity" value={value} checked={entity === value} onChange={() => setEntity(value)} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="rounded-2xl bg-rose-50 px-3 py-2 text-sm text-rose-700 ring-1 ring-inset ring-rose-200">
          {error}
        </p>
      )}
      {done && (
        <p role="status" className="rounded-2xl bg-brand-50 px-3 py-2 text-sm text-brand-800 ring-1 ring-inset ring-brand-200">
          ¡Listo! Mandamos tu CLABE a revisión de CoDi.
        </p>
      )}
      <button type="submit" disabled={pending} className={btn.primary}>
        {pending && <Spinner />}
        {pending ? "Registrando…" : "Registrar CLABE"}
      </button>
    </form>
  );
}
