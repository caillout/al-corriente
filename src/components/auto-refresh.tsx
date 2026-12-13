"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * Mientras haya un cobro esperando pago, vuelve a pedir la página cada `ms`.
 * Así el webhook de Pey "aparece" solo en pantalla, sin recargar a mano.
 * Espera a que termine cada refresh antes de programar el siguiente (no se encima).
 */
export function AutoRefresh({ active, ms = 4000 }: { active: boolean; ms?: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!active || pending) return;
    const t = setTimeout(() => {
      if (document.visibilityState === "visible") {
        startTransition(() => router.refresh());
      }
      setTick((n) => n + 1);
    }, ms);
    return () => clearTimeout(t);
  }, [active, pending, tick, ms, router]);

  return null;
}
