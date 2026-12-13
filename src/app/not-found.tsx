import Link from "next/link";
import { Logo, btn } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <Logo />
      <div>
        <h1 className="text-2xl font-bold tracking-tight">No encontramos esta página</h1>
        <p className="mt-1 text-stone-500">Puede que el link esté incompleto o que ya no exista.</p>
      </div>
      <Link href="/" className={btn.secondary}>
        Volver al inicio
      </Link>
    </div>
  );
}
