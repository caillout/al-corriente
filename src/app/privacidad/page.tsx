import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Card, Logo, PeyFooter } from "@/components/ui";

export const metadata: Metadata = {
  title: "Aviso de privacidad",
  description: "Qué datos guarda Al Corriente, para qué los usa, con quién los comparte y cómo ejercer tus derechos ARCO.",
};

// BORRADOR. Los datos marcados [RELLENAR: …] los debe completar el responsable; el texto completo
// necesita revisión legal (LFPDPPP) antes de usarse en producción.
const RESPONSABLE = "[RELLENAR: nombre del responsable]";
const DOMICILIO = "[RELLENAR: domicilio]";
const CORREO = "[RELLENAR: correo de contacto]";
const PLAZO_CONSERVACION = "[RELLENAR: plazo de conservación]";
const FECHA = "[RELLENAR: fecha de última actualización]";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-bold tracking-tight text-stone-900">{title}</h2>
      <div className="space-y-2 text-[0.95rem] leading-relaxed text-stone-700">{children}</div>
    </section>
  );
}

function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="list-disc space-y-1 pl-5 marker:text-brand-600">
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}

export default function PrivacyPage() {
  return (
    <div className="flex flex-1 flex-col items-center px-4 py-8 sm:py-12">
      <div className="w-full max-w-2xl space-y-6">
        <Link href="/" className="inline-flex rounded-xl" aria-label="Al Corriente">
          <Logo />
        </Link>

        <Card className="space-y-6 p-6 sm:p-8">
          <div className="space-y-3">
            <p className="rounded-2xl bg-amber-50 px-3 py-2 text-sm font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
              Borrador, pendiente de revisión legal.
            </p>
            <h1 className="text-2xl font-bold tracking-tight">Aviso de privacidad</h1>
            <p className="text-[0.95rem] leading-relaxed text-stone-700">
              Este aviso explica qué datos personales trata Al Corriente, para qué y cómo puedes ejercer tus derechos, conforme a
              la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP).
            </p>
          </div>

          <Section title="1. Quién es responsable de tus datos">
            <p>
              {RESPONSABLE}, con domicilio en {DOMICILIO}, es responsable del tratamiento de los datos personales que se
              registran en Al Corriente. Contacto: {CORREO}.
            </p>
            <p>
              Al Corriente es una libreta de abonos sin intereses: el negocio registra a su cliente y cada abono se cobra con
              CoDi®. Al Corriente no presta dinero ni lo retiene; los pagos van directo de la cuenta del cliente a la del negocio.
            </p>
          </Section>

          <Section title="2. Qué datos guardamos">
            <p>
              <strong className="font-semibold text-stone-900">Del negocio:</strong>
            </p>
            <List
              items={[
                "Nombre del negocio y correo electrónico.",
                "Nombre del titular y CLABE de la cuenta donde recibe los pagos, y el estado de su registro en CoDi.",
              ]}
            />
            <p>
              <strong className="font-semibold text-stone-900">Del cliente del negocio:</strong>
            </p>
            <List
              items={[
                "Nombre y número de celular (10 dígitos), al que llegan los cobros CoDi.",
                "Notas que el negocio escriba sobre el cliente (opcionales).",
                "El plan de abonos: qué compró, monto total, precio de contado, número de abonos, frecuencia y fechas.",
                "El estado de cada abono (pendiente, enviado, pagado, vencido), cómo se pagó (CoDi o efectivo) y cuándo.",
                "Los cobros CoDi generados: monto, referencia, folio y estado que reporta el procesador de pagos.",
                "La fecha y hora en que el negocio confirmó que el cliente aceptó recibir cobros CoDi en su celular.",
              ]}
            />
            <p>
              No pedimos datos personales sensibles. No guardamos datos de tarjetas ni contraseñas bancarias: el pago se autoriza
              dentro de la app del banco del cliente.
            </p>
          </Section>

          <Section title="3. Para qué los usamos">
            <List
              items={[
                "Registrar el plan de abonos acordado entre el negocio y su cliente.",
                "Enviar las solicitudes de cobro CoDi y sus recordatorios al celular del cliente, a través de Pey.",
                "Mostrar al cliente su cuenta (abonos pagados y pendientes) en su link privado, y al negocio su tablero de cobranza.",
              ]}
            />
            <p>Son finalidades necesarias para el servicio. No usamos tus datos para publicidad ni los vendemos.</p>
          </Section>

          <Section title="4. Con quién los compartimos">
            <List
              items={[
                <>
                  <strong className="font-semibold text-stone-900">Pey</strong>: procesa los cobros CoDi. Recibe el celular del
                  cliente, el monto, el concepto y la CLABE del negocio.
                </>,
                <>
                  <strong className="font-semibold text-stone-900">Vercel</strong>: aloja la aplicación (hosting).
                </>,
                <>
                  <strong className="font-semibold text-stone-900">Prisma Postgres</strong>: guarda la base de datos.
                </>,
              ]}
            />
            <p>
              Estos proveedores tratan los datos solo para prestar su servicio. Fuera de ellos, solo compartiremos datos si una
              autoridad competente lo requiere conforme a la ley.
            </p>
          </Section>

          <Section title="5. Cookies">
            <p>
              Solo usamos una cookie de sesión para que el negocio entre a su tablero. No usamos cookies de analítica ni de
              publicidad, ni herramientas de rastreo. Quien abre el link de su cuenta o de un cobro no recibe cookies.
            </p>
          </Section>

          <Section title="6. Cuánto tiempo los guardamos">
            <p>
              Guardamos los datos mientras el plan de abonos esté activo y, después, durante {PLAZO_CONSERVACION} para
              aclaraciones y obligaciones legales. Si el negocio elimina a un cliente, se borran también sus planes, abonos y
              cobros.
            </p>
          </Section>

          <Section title="7. Tus derechos ARCO">
            <p>
              Puedes <strong className="font-semibold text-stone-900">acceder</strong> a tus datos,{" "}
              <strong className="font-semibold text-stone-900">rectificarlos</strong> si están mal,{" "}
              <strong className="font-semibold text-stone-900">cancelarlos</strong> u{" "}
              <strong className="font-semibold text-stone-900">oponerte</strong> a su uso. También puedes revocar tu
              consentimiento para recibir cobros CoDi.
            </p>
            <p>
              Para hacerlo, escribe a {CORREO} con: tu nombre, tu celular registrado, qué derecho quieres ejercer y una copia de
              una identificación (o de la de tu representante). Te responderemos en un máximo de 20 días hábiles y, si procede, lo
              aplicaremos dentro de los 15 días hábiles siguientes.
            </p>
            <p>
              Si eres cliente de un negocio, también puedes pedírselo directamente al negocio que te registró. Si crees que no se
              respetaron tus derechos, puedes acudir al INAI o a la autoridad que haga sus funciones.
            </p>
          </Section>

          <Section title="8. Cambios a este aviso">
            <p>
              Si cambiamos este aviso, lo publicaremos en esta misma página. Última actualización: {FECHA}.
            </p>
          </Section>
        </Card>

        <footer className="flex flex-col items-center gap-3 pt-2 text-center">
          <PeyFooter />
        </footer>
      </div>
    </div>
  );
}
