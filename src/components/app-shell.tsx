import Link from "next/link";
import type { ReactNode } from "react";
import { Logo, btn, cx } from "@/components/ui";

export function AppShell({ children, active }: { children: ReactNode; active?: "clientes" | "ajustes" | "nuevo" }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <a
        href="#contenido"
        className="sr-only z-30 rounded-xl bg-white px-4 py-2 font-medium text-stone-900 shadow focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Saltar al contenido
      </a>
      <header className="sticky top-0 z-20 border-b border-stone-200/80 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-3 px-4">
          <Link href="/" aria-label="Al Corriente, ir a mis clientes" className="-ml-1 rounded-xl px-1 py-1">
            <Logo />
          </Link>
          <nav aria-label="Principal" className="flex items-center gap-1">
            <Link
              href="/"
              aria-current={active === "clientes" ? "page" : undefined}
              className={cx(btn.ghost, "max-sm:hidden", active === "clientes" && "bg-white text-stone-900 ring-1 ring-stone-200")}
            >
              Clientes
            </Link>
            <Link
              href="/ajustes"
              aria-current={active === "ajustes" ? "page" : undefined}
              className={cx(btn.ghost, "max-sm:w-11 max-sm:px-0", active === "ajustes" && "bg-white text-stone-900 ring-1 ring-stone-200")}
              aria-label="Ajustes"
            >
              <svg viewBox="0 0 24 24" className="size-5 sm:hidden" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
                <path d="M10.3 4.3c.4-1.7 3-1.7 3.4 0a1.7 1.7 0 0 0 2.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 0 0 1 2.5c1.8.5 1.8 3 0 3.5a1.7 1.7 0 0 0-1 2.6c.9 1.5-.9 3.3-2.4 2.4a1.7 1.7 0 0 0-2.6 1c-.4 1.8-3 1.8-3.4 0a1.7 1.7 0 0 0-2.6-1c-1.5.9-3.3-.9-2.4-2.4a1.7 1.7 0 0 0-1-2.6c-1.8-.4-1.8-3 0-3.4a1.7 1.7 0 0 0 1-2.6c-.9-1.5.9-3.3 2.4-2.4 1 .6 2.3 0 2.6-1.1Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span className="hidden sm:inline">Ajustes</span>
            </Link>
            {active !== "nuevo" && (
              <Link href="/clientes/nuevo" className={cx(btn.primary, "ml-1 px-3.5 py-2.5")}>
                <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden>
                  <path d="M12 5v14M5 12h14" />
                </svg>
                <span>
                  Nuevo<span className="hidden sm:inline"> cliente</span>
                </span>
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main id="contenido" className="mx-auto w-full max-w-3xl flex-1 px-4 pb-20 pt-6 sm:pt-8">
        {children}
      </main>
    </div>
  );
}
