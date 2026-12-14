# Al Corriente — descripción para el Portal (≤ 500 palabras)

**Al Corriente: tus abonos se cobran solos por CoDi. El negocio y su cliente ven la misma cuenta.**

## El problema
Millones de compras en México se pagan en abonos. El registro es una libreta que solo ve el negocio, cada pago se discute ("yo ya te pagué") y el negocio paga a un cobrador que va casa por casa. Otras apps anotan o cobran a mano; Al Corriente **cobra sola cada abono en su fecha**.

## Por qué CoDi
Con SPEI quien paga inicia y el negocio concilia capturas a mano. Con CoDi **quien cobra arma el cobro** (monto y referencia "Abono 3 de 6") y quien paga solo lo aprueba en su banco, así que cada pago se concilia solo. **SPEI te paga; CoDi te deja cobrar.**

## Qué hace Al Corriente
1. **El negocio da de alta al cliente y su plan** en un minuto (nombre, celular con consentimiento, precio, número de pagos y frecuencia) y Al Corriente arma el calendario. **Sin intereses ni recargos:** el total en abonos no puede superar el precio de contado. El plazo lo da el negocio; Al Corriente no presta ni toca el dinero.
2. **En cada fecha le llega al celular el cobro CoDi** "Abono 3 de 6". El cliente lo acepta en la app de su banco y el abono **se marca solo**. El dinero entra directo a la cuenta del negocio, sin comisión.
3. **Si no paga, Al Corriente reacciona:** el cobro vence, el abono pasa a atrasado y sale un recordatorio escalonado (primero al celular, luego un QR con link para WhatsApp). Máximo 3 por abono.
4. **Cuenta compartida:** el cliente tiene su link privado "Mi cuenta con Mueblería López" con total, pagado, lo que le falta y el folio CoDi de cada abono. Paga ahí con QR o pide que le llegue al celular.
5. Pagos en efectivo se registran para que el saldo no mienta.

## Cómo usa la API de pey
- `POST /codi/pn`: cobro CoDi por notificación push al celular del cliente, con concepto "Abono N de M".
- `POST /codi/qr`: cobro CoDi por QR para la página de pago (`/pay/<id>`) y la cuenta del cliente.
- **Webhooks firmados** (Standard Webhooks, verificación de firma e idempotencia): al llegar el pago, el abono se marca pagado y el tablero y la página del cliente se actualizan solos.
- `GET /transaction/{id}`: respaldo. Si un webhook no llega, Al Corriente consulta a pey antes de dar un cobro por vencido.
- Cron diario: cobros que vencen y recordatorios.

Todo corre en producción con dinero real (probado con pagos desde BBVA). En la demo cobra la cuenta de prueba de pey: tu banco mostrará como beneficiario a su titular, "Ramón Orraca Lascurain".

## Para quién
Negocios que venden en abonos y hoy cobran con libreta, WhatsApp y cobrador. El mismo motor sirve para rentas, colegiaturas o cuotas.

*Proyecto integrado con el API de pey. No es un producto oficial de pey ni de Banco de México.*
