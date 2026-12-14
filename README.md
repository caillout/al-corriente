# Al Corriente

<img src="public/brand/alcorriente-logo.png" alt="Al Corriente" width="360">

> Antes se llamaba "Abona"; se renombró porque abona.mx ya existe con el mismo nombre y giro.

> Proyecto para el **Hackatón México** (CoDi + API de Pey). Cierre: **15 de diciembre de 2026, 23:59, hora de CDMX**.

**Al Corriente: tus abonos se cobran solos por CoDi. El negocio y su cliente ven la misma cuenta.** Cada abono es un CoDi con rastro bancario, así que el saldo deja de discutirse. Al Corriente no presta, no retiene dinero y no cobra intereses.

Está pensada para la mueblería o tienda de barrio que vende en abonos (también sirve para rentas, colegiaturas o gimnasios). El negocio da de alta al cliente y su plan; en cada fecha **le llega al celular** el cobro CoDi, el cliente lo aprueba en la app de su banco y **se marca solo**. El cliente tiene su propio link, "Mi cuenta con Mueblería López", donde ve lo mismo que el negocio.

---

## El problema

- La libreta de papel es la única "verdad" y el cliente no la ve: cada abono se discute ("yo ya te pagué").
- El cliente tiene que pedir la CLABE, escribir el concepto y mandar una captura. La mitad de las veces se le olvida.
- Saber quién va al corriente y quién no lo resuelve una libreta o un Excel que nadie actualiza.

## Qué hace Al Corriente

1. **Alta del cliente y su plan**: nombre, celular (con su consentimiento para recibir cobros CoDi), precio de contado, número de pagos y frecuencia. Al Corriente arma el calendario.
2. **El cobro llega solo en la fecha**: cada mañana Al Corriente manda el cobro CoDi de los abonos que vencen (API de Pey). Es una solicitud que el cliente aprueba en dos toques, no un cargo automático. El dinero entra **directo a la cuenta del negocio**.
3. **Si no paga, Al Corriente reacciona**: el cobro vence, el abono se pinta **atrasado** en rojo y se manda un recordatorio: primero le llega al celular, después un QR con link para WhatsApp. Máximo 3 recordatorios por abono y uno por día.
4. **Libreta compartida**: el cliente abre su link privado `/c/<token>` y ve total, pagado, saldo, cada abono con su folio CoDi y el botón **"Pagar este abono"** (QR) o **"Mándamelo al celular"**.
5. **Pagos en efectivo**: el negocio puede registrar un abono pagado en efectivo para que el saldo no mienta.
6. Pey avisa por **webhook**; el tablero y la página del cliente se actualizan solos.

## Qué NO es

- **No presta dinero ni cobra intereses.** El total en abonos debe ser igual al precio de contado; la app no deja guardar recargos ("Sin intereses ni recargos. Al Corriente no presta ni retiene dinero.").
- **No toca el dinero.** Cada cobro se liquida en la cuenta del negocio, nunca en la del proyecto.
- **No es un cargo automático.** Cada cobro CoDi es una solicitud que el cliente aprueba en la app de su banco.
- **No es buró.** No hay calificaciones ni historial compartido entre negocios.

> Pendiente: confirmar con legal@pey.mx que el caso de uso (cobranza de abonos ya pactados, sin otorgar crédito) entra en las reglas.

---

## Requisitos del hackatón (checklist)

- [ ] Integración **real** con la API de Pey: generar al menos un mensaje de cobro CoDi y reaccionar a su resultado (webhook). Nada simulado.
- [ ] Integración CoDi hecha dentro del periodo (14 nov – cierre).
- [ ] App **en producción** con link público. Si pide login, incluir credenciales de prueba.
- [ ] Video de máximo 3 minutos con un cobro CoDi completo: creación del mensaje → pago → la app reacciona.
- [ ] Descripción de máximo 500 palabras: problema, qué hace y cómo usa la API de Pey.
- [ ] Instrucciones de prueba (máximo 1,000 palabras).
- [ ] Declaración de componentes previos o de terceros.
- [ ] Lista final del equipo, igual a la del Portal.
- [ ] Repo (opcional, recomendado).
- [ ] Demo, video y repo disponibles al menos hasta el 19 de diciembre (mejor hasta el 31 de enero de 2027).

**Criterios de evaluación:** uso de CoDi y API de Pey 30%, impacto 25%, ejecución técnica 15%, experiencia y diseño 15%, originalidad 15%.

---

## Stack propuesto

| Capa | Elección | Por qué |
|---|---|---|
| App | Next.js (App Router) + TypeScript | Front y API en un solo repo, se despliega rápido |
| UI | Tailwind + shadcn/ui | Tablero decente en poco tiempo |
| Base de datos | Postgres (Neon o Supabase) | Gratis, sirve en producción |
| ORM | Prisma | Migraciones rápidas |
| Hosting | Vercel | Deploy por push y cron jobs incluidos |
| Tareas programadas | Vercel Cron | Genera los cobros del día |
| Notificaciones | Link de WhatsApp (`wa.me`) prellenado | Sin integrar otra API para el MVP |

Si en Claude Code sale más rápido otro stack, se cambia. Lo que no se negocia es la integración con Pey y estar en producción.

---

## Arquitectura

```
Negocio (tablero) ──► Next.js API ──► Postgres
                          │
                          ├──► Pey API: crear cobro CoDi (link/QR)
                          │
Cliente ◄── link/QR ──────┘
   │
   └── acepta en la app de su banco
                          
Pey ──webhook──► /api/webhooks/pey ──► marca pago, actualiza saldo
Vercel Cron ──► /api/cron/cobros ──► genera los cobros que vencen hoy
```

## Modelo de datos (borrador)

```
Business
  id, name, email, peyApiKey (cifrada) / peyAccountId, createdAt

Customer
  id, businessId, name, phone, notes, accessToken (link /c/<token>), consentAt, createdAt

PaymentPlan
  id, customerId, concept, totalAmount, cashPrice (= totalAmount), installments,
  frequency (WEEKLY | BIWEEKLY | MONTHLY), startDate, status

Installment
  id, planId, number, amount, dueDate,
  status (PENDING | SENT | PAID | FAILED | EXPIRED), paidAt, method (CODI | CASH)

Charge
  id, installmentId, kind (PUSH | QR), origin (BUSINESS | CUSTOMER | AUTO), numRef,
  peyTransactionId, peyCodiId, peyQrId, qrString, expiresAt,
  status, rawWebhook (json), createdAt, updatedAt

WebhookEvent
  id, peyEventId (único, para idempotencia), type, payload, processedAt
```

## Endpoints

| Método | Ruta | Qué hace |
|---|---|---|
| POST | `/api/customers` | Alta de cliente |
| POST | `/api/plans` | Crea un plan y genera sus `Installment` |
| GET | `/api/plans/:id` | Detalle del plan con saldo |
| POST | `/api/installments/:id/charge` | Genera el cobro CoDi de un abono (manual) |
| GET | `/api/cron/cobros` | Genera los cobros que vencen hoy (protegido con `CRON_SECRET`) |
| POST | `/api/webhooks/pey` | Recibe el resultado del cobro desde Pey |
| GET | `/pay/:chargeId` | Página pública para el cliente con el link o QR |
| GET | `/c/:token` | "Mi cuenta": libreta compartida del cliente (saldo, folios, pagar el siguiente) |

## Flujo del webhook

1. Verificar la firma del webhook (según la documentación de Pey).
2. Buscar `peyEventId` en `WebhookEvent`. Si ya existe, responder 200 y no hacer nada (idempotencia).
3. Ubicar el `Charge` por `peyChargeId` y actualizar su estado.
4. Si quedó pagado: `Installment` → `PAID`, guardar `paidAt` y recalcular el saldo del plan.
5. Si todos los abonos están pagados: `PaymentPlan` → `COMPLETED`.
6. Responder 200 rápido y no hacer trabajo pesado dentro del handler.

---

## Variables de entorno

```bash
DATABASE_URL=
PEY_API_KEY=            # llave del negocio de prueba
PEY_API_BASE_URL=       # sandbox o producción, según docs de Pey
PEY_WEBHOOK_SECRET=     # para verificar firmas
CRON_SECRET=            # protege /api/cron/cobros
APP_URL=                # URL pública (ej. https://al-corriente-theta.vercel.app)
ADMIN_PASSWORD=         # contraseña del tablero del negocio
SESSION_SECRET=         # firma de la cookie de sesión
DEMO_MODE=true          # muestra la caja "Modo demo" (en desarrollo siempre aparece)
SEED_DEMO_PHONE=        # opcional: celular del "Cliente de Prueba" del seed (abonos de $0.01)
```

## Cobro diario y recordatorios (`src/lib/cobros.ts`)

`runCobros()` lo llaman `/api/cron/cobros` (Vercel Cron, 9:00 CDMX) y el botón del modo demo:

1. **Vence cobros**: todo `Charge` PENDING con `expiresAt` pasado queda `EXPIRED` y su abono vuelve a `PENDING` (se ve "atrasado" si ya pasó la fecha). Lo mismo se hace al abrir la ficha del cliente o `/c/<token>`.
2. **Manda cobros** de los abonos que vencen hoy o antes sin cobro vigente. Intento 1: push al celular (si falla, QR). Intentos 2 y 3: QR, con link para WhatsApp en la ficha del cliente.
3. **Tope**: 3 recordatorios por abono (`Charge.origin = AUTO`, sin contar los FAILED) y máximo 1 por día.

**Modo demo** (`DEMO_MODE=true`): en la ficha del cliente, "Adelantar al siguiente vencimiento" mueve las fechas del plan para que el siguiente abono venza hoy (o, si ya vencía hoy, quede atrasado), da por vencidos los cobros pendientes y corre el cobro del día solo para ese plan. **Manda un cobro real** por el monto del abono.

**Página del cliente** (`/c/<token>`): pública solo con link (token aleatorio de 192 bits en `Customer.accessToken`). Reutiliza el cobro vigente en vez de crear otro, permite reenviar al celular después de 3 minutos y tiene un tope de 6 cobros por hora por cliente.

> ⚠️ Antes de programar la integración, revisar en la documentación de Pey (pey.build): endpoint para crear cobros, formato del webhook, cómo se firma, estados posibles y si cada negocio necesita su propia cuenta o si existen cuentas conectadas. Ajustar el modelo `Business` según eso.

## Correr en local

```bash
git clone <repo>
cd abona
npm install
cp .env.example .env      # llenar variables
npx prisma migrate dev
npm run dev
```

Para probar webhooks en local, exponer el puerto con `ngrok http 3000` o `cloudflared tunnel` y registrar esa URL en Pey.

## Deploy

1. Subir el repo a GitHub y conectarlo a Vercel.
2. Crear la base en Neon o Supabase y poner `DATABASE_URL`.
3. Cargar las variables de entorno en Vercel.
4. Configurar el cron en `vercel.json`:

```json
{
  "crons": [{ "path": "/api/cron/cobros", "schedule": "0 15 * * *" }]
}
```

(15:00 UTC son las 9:00 en CDMX.)

5. Registrar `https://<app>/api/webhooks/pey` como URL de webhook en Pey.

---

## Alcance

**MVP (lo que entra sí o sí):**
- Alta de cliente y plan de pagos
- Generar el cobro CoDi real por la API de Pey
- Página de pago para el cliente
- Webhook que marca el pago
- Tablero con saldo, al corriente / atrasado
- Botón para mandar el link por WhatsApp

**Si sobra tiempo:**
- Cron automático de cobros diarios
- Recordatorios antes del vencimiento y avisos de atraso
- Métricas del negocio: % cobrado a tiempo, días promedio de atraso
- Importar clientes desde CSV

**Fuera de esta versión:**
- Varios negocios con cuentas de Pey propias (si la API no lo facilita)
- Integración formal con la API de WhatsApp
- Cualquier cosa que implique prestar dinero o retener fondos

---

## Plan de trabajo

| Día | Qué |
|---|---|
| Dom 13 | Libreta compartida (`/c/<token>`), reacción cuando no pagan (vencer + recordatorios con tope), modo demo, candado anti-crédito, efectivo y consentimiento. Deploy a Vercel y primer cobro real de $0.01 de punta a punta. |
| Lun 14 | Webhook apuntando a producción, probar con otro celular/banco y con QR. Grabar el video. |
| Mar 15 | Pulir, escribir descripción e instrucciones de prueba. **Enviar antes de las 20:00** para tener margen. |

## Guion del video (3 min)

1. **0:00–0:30** El problema: un negocio que cobra abonos con libreta y capturas de pantalla.
2. **0:30–1:00** Alta de cliente y plan en Al Corriente.
3. **1:00–2:00** Se genera el cobro CoDi → el cliente abre el link → paga desde su banco → el tablero se actualiza solo (que se vea el webhook en vivo).
4. **2:00–2:40** Tablero: quién va al corriente, quién está atrasado, cuánto falta por cobrar.
5. **2:40–3:00** Cierre: impacto para negocios chicos y siguiente paso.

---

## Equipo

- Norman Caillou Tinoco Rico — Ingeniería Aeroespacial, ENES Juriquilla (UNAM)

## Componentes de terceros

Next.js, Prisma, Tailwind, shadcn/ui, API de Pey. Nada se hizo antes del periodo del hackatón.

---

*Al Corriente no es un producto oficial de Pey ni de Banco de México.*
