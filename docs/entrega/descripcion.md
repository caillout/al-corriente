# Abona — descripción para el Portal (≤ 500 palabras)

**Abona: tus abonos llegan solos por CoDi. El negocio y su cliente ven la misma cuenta.**

## El problema
En México millones de compras se pagan en abonos: la mueblería, la tienda de electrodomésticos, el apartado de fin de año. El registro es una libreta de papel que solo ve el negocio. Cada pago se discute ("yo ya te pagué"), el cliente tiene que pedir la CLABE, escribir el concepto y mandar captura, y el negocio paga a un cobrador que va casa por casa. Nadie sabe con certeza quién va al corriente.

## Qué hace Abona
1. **El negocio da de alta al cliente y su plan** en un minuto: nombre, celular (con su consentimiento), precio de contado, número de pagos y frecuencia. Abona arma el calendario. **Sin intereses ni recargos:** el total en abonos no puede superar el precio de contado. El plazo lo da el negocio; Abona no presta, no evalúa a nadie y no toca el dinero.
2. **En cada fecha le llega al celular el cobro CoDi** "Abono 3 de 6". El cliente lo acepta en la app de su banco en dos toques y el abono **se marca solo**. El dinero entra directo a la cuenta del negocio, sin comisión.
3. **Si no paga, Abona reacciona:** el cobro vence, el abono se pinta atrasado y sale un recordatorio escalonado (primero al celular, luego un QR con link para WhatsApp). Máximo 3 por abono.
4. **Libreta compartida:** el cliente tiene su link privado "Mi cuenta con Mueblería López" con total, pagado, saldo y el folio CoDi de cada abono. Los dos ven la misma verdad; el saldo deja de discutirse.
5. Pagos en efectivo se registran para que el saldo no mienta.

## Cómo usa la API de pey
- `POST /codi/pn`: cobro CoDi por notificación push al celular del cliente, con concepto "Abono N de M".
- `POST /codi/qr`: cobro CoDi por QR para la página de pago (`/pay/<id>`) y la cuenta del cliente.
- **Webhooks firmados** (Standard Webhooks, verificación de firma e idempotencia): al llegar el pago, el abono se marca pagado y el tablero y la página del cliente se actualizan solos.
- `GET /transaction/{id}`: respaldo. Si un webhook no llega, Abona consulta a pey antes de dar un cobro por vencido.
- Un cron diario manda los cobros de los abonos que vencen y los recordatorios.

Todo corre en producción con dinero real (probado con pagos desde BBVA). La demo cobra a la cuenta de prueba de pey porque la CLABE propia tarda 5 días hábiles en activarse.

## Para quién
Negocios de barrio que venden en abonos y hoy cobran con libreta, WhatsApp y cobrador. Abona reemplaza las tres cosas con CoDi: sin comisión, instantáneo y con rastro bancario.

*Proyecto integrado con el API de pey. No es un producto oficial de pey ni de Banco de México.*
