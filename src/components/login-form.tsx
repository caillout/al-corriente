"use client";

import { useActionState } from "react";
import { login, type FormState } from "@/lib/actions";
import { Field, Spinner, btn, cx, inputClass } from "@/components/ui";

export function LoginForm({ from }: { from: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(login, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="from" value={from} />
      <Field label="Contraseña del negocio" htmlFor="password" error={state.error}>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          className={inputClass}
          aria-invalid={!!state.error}
          aria-describedby={state.error ? "password-error" : undefined}
        />
      </Field>
      <button type="submit" disabled={pending} className={cx(btn.primary, "w-full py-3.5 text-base")}>
        {pending && <Spinner />}
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
