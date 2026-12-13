import Link from "next/link";
import { Logo, btn } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 px-4 py-16 text-center">
      <Logo size="lg" />
      <div>
        <h1 className="text-2xl font-bold tracking-tight">No encontramos esta página</h1>
        <p className="mx-auto mt-2 max-w-sm text-stone-600">Puede que el link esté incompleto o que ya no exista. Si te lo mandó un negocio, pídele que te lo comparta otra vez.</p>
      </div>
      <Link href="/" className={btn.secondary}>
        Volver al inicio
      </Link>
    </div>
  );
}
