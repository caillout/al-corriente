"use client";

import { useActionState } from "react";
import { updateBusiness, type FormState } from "@/lib/actions";
import { Field, Spinner, btn, cx, inputClass } from "@/components/ui";

export function BusinessForm({ name, email }: { name: string; email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateBusiness, {});
  const v = state.values ?? { name, email };
  const fe = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4">
      <Field label="Nombre del negocio" htmlFor="b-name" error={fe.name} hint="Lo ven tus clientes en la página de pago">
        <input id="b-name" name="name" defaultValue={v.name} autoComplete="organization" className={inputClass} aria-invalid={!!fe.name} />
      </Field>
      <Field label="Correo" htmlFor="b-email" error={fe.email}>
        <input id="b-email" name="email" type="email" inputMode="email" autoComplete="email" defaultValue={v.email} className={inputClass} aria-invalid={!!fe.email} />
      </Field>
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className={btn.primary}>
          {pending && <Spinner />}
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
        {state.ok && !pending && (
          <span role="status" className={cx("text-sm font-medium text-brand-700 animate-rise")}>
            Listo, guardado ✓
          </span>
        )}
      </div>
    </form>
  );
}
