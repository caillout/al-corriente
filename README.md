# Abona

> Nombre provisional. Proyecto para el **Hackatón México** (CoDi + API de Pey). Cierre: **15 de diciembre de 2026, 23:59, hora de CDMX**.

Abona es una herramienta de cobranza para negocios chicos que venden en abonos o cobran cada mes: mueblerías que fían, rentas, colegiaturas, gimnasios. El negocio registra a su cliente y su plan de pagos. En cada fecha de pago, Abona genera un cobro CoDi con la API de Pey y se lo manda al cliente. Cuando el pago entra, se refleja solo.

Se acabaron las libretas, las capturas de transferencia por WhatsApp y el "¿ya te pagó Don Toño?".

---

## El problema

Si tienes un negocio chico y das crédito o cobras rentas, cobrar es la parte más cansada:

- El cliente tiene que pedirte la CLABE, escribir el concepto y mandarte una captura. La mitad de las veces se le olvida.
- Si te paga en efectivo o en tienda de conveniencia, pierdes tiempo, comisiones o las dos cosas.
- Saber quién va al corriente y quién no lo vuelve a resolver la libreta o un Excel que nadie actualiza.

Del lado del cliente también estorba: pagar un abono no debería costarle más esfuerzo que aceptar una notificación.

## La solución

1. El negocio da de alta al cliente: nombre, teléfono, monto total, número de pagos y frecuencia.
2. Abona arma el calendario de pagos.
3. En cada fecha, Abona genera un **mensaje de cobro CoDi** (link de pago o QR) por la API de Pey, ya con el monto y la referencia. El dinero entra **directo a la cuenta del negocio**.
4. El cliente abre el link, lo acepta en la app de su banco y listo.
5. Pey avisa por **webhook** el resultado del cobro. Abona marca el pago, actualiza el saldo y suspende los recordatorios.
6. El negocio ve en un tablero quién va al corriente, quién trae atraso y cuánto falta por cobrar.

## Qué NO es

- **No presta dinero.** Abona solo cobra deudas que el negocio ya tiene con sus clientes.
- **No toca el dinero.** Cada cobro se liquida en la cuenta del negocio, nunca en la del proyecto. (El reglamento prohíbe concentrar pagos de terceros en la cuenta propia del proyecto.)
- **No cobra tarjetas de banco ni departamentales.** Esos cobros solo los puede generar el emisor.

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
  id, businessId, name, phone, notes, createdAt

PaymentPlan
  id, customerId, concept, totalAmount, installments,
  frequency (WEEKLY | BIWEEKLY | MONTHLY), startDate, status

Installment
  id, planId, number, amount, dueDate,
  status (PENDING | SENT | PAID | FAILED | EXPIRED | OVERDUE), paidAt

Charge
  id, installmentId, peyChargeId, paymentUrl, qrData,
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
APP_URL=                # URL pública (ej. https://abona.vercel.app)
```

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
| Sáb 13 / Dom 14 | Registro en pey.build, leer docs, correo a legal. Scaffold, base de datos, alta de clientes y planes. Primer cobro real con la API. |
| Lun 14 | Webhook, tablero, página de pago, deploy a producción. Probar un cobro completo con dinero real (monto mínimo). |
| Mar 15 | Pulir UI, grabar video, escribir descripción e instrucciones. **Enviar antes de las 20:00** para tener margen. |

## Guion del video (3 min)

1. **0:00–0:30** El problema: un negocio que cobra abonos con libreta y capturas de pantalla.
2. **0:30–1:00** Alta de cliente y plan en Abona.
3. **1:00–2:00** Se genera el cobro CoDi → el cliente abre el link → paga desde su banco → el tablero se actualiza solo (que se vea el webhook en vivo).
4. **2:00–2:40** Tablero: quién va al corriente, quién está atrasado, cuánto falta por cobrar.
5. **2:40–3:00** Cierre: impacto para negocios chicos y siguiente paso.

---

## Equipo

- Norman Caillou Tinoco Rico — Ingeniería Aeroespacial, ENES Juriquilla (UNAM)

## Componentes de terceros

Next.js, Prisma, Tailwind, shadcn/ui, API de Pey. Nada se hizo antes del periodo del hackatón.

---

*Abona no es un producto oficial de Pey ni de Banco de México.*
