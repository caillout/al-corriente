# Instrucciones para probar Al Corriente (≤ 1000 palabras)

**Demo:** https://al-corriente-theta.vercel.app
**Contraseña del negocio de prueba (Mueblería López):** está en las instrucciones enviadas en el Portal (no se publica aquí).
No hace falta instalar nada: es una web que funciona en el celular y en la computadora.

## Prueba rápida (2 minutos): paga un abono de $0.01 desde tu propio celular
1. Abre la demo y entra con la contraseña de arriba. Verás el tablero de Mueblería López: cuánto se ha cobrado, cuánto falta y quién va atrasado.
2. Entra al cliente **"Cliente de Prueba"**. Tiene un plan de abonos de $0.01.
3. En el siguiente abono pendiente pulsa **"Generar QR"**. Se abre la página de pago con un QR CoDi generado en ese momento con el API de pey.
4. Abre la app de tu banco, entra a CoDi (o "Pagar con QR") y escanea el código. Acepta el cobro de $0.01. Tu banco mostrará como beneficiario a **"Ramón Orraca Lascurain"**: es el titular de la cuenta de prueba de pey, donde caen los cobros de la demo (la página de pago lo dice).
5. Sin tocar nada, la página de pago cambia a **"¡Pagado!"** y el abono aparece en verde en el tablero. Eso lo hace el webhook firmado de pey.

> Si tu banco no tiene CoDi activo: casi todas las apps bancarias lo activan en "CoDi" o "Cobrar y pagar con QR" en menos de un minuto. También puedes ver el flujo completo en el video.

## Cobro al celular (push)
En el detalle del cliente, **"Cobrar al celular"** manda un cobro CoDi por notificación al número del cliente. Para probarlo con tu celular, da de alta un cliente nuevo con tu número (paso siguiente). El cobro llega a la app de tu banco con el concepto "Abono N de M".

## Dar de alta un cliente y su plan
1. **"Nuevo cliente"**: nombre, celular y la casilla de consentimiento para recibir cobros CoDi.
2. Plan: qué compró, precio de contado, número de pagos y frecuencia (semanal, quincenal o mensual). Al Corriente arma el calendario.
3. Prueba poner un total mayor al precio de contado: Al Corriente no lo deja guardar. **Sin intereses ni recargos**; Al Corriente no presta dinero.

## La libreta compartida (lo que ve el cliente)
En el detalle del cliente pulsa **"Copiar link de su cuenta"** y ábrelo en otra ventana o en tu celular. Es "Mi cuenta con Mueblería López": total, pagado, saldo, cada abono con su folio CoDi y los botones **"Pagar este abono"** (QR) y **"Mándamelo al celular"**. No pide contraseña porque el link es privado.

## Qué pasa si el cliente no paga (modo demo)
En el detalle del cliente pulsa **"Adelantar al siguiente vencimiento"**. Simula que pasó el tiempo: el abono queda atrasado en rojo y Al Corriente manda el recordatorio (primero al celular, después un QR con link para WhatsApp; máximo 3 por abono, uno por día). En producción esto lo hace un cron diario.

## Pago en efectivo
**"Registrar pago en efectivo"** marca un abono pagado sin CoDi, para que el saldo no mienta.

## Qué revisar de la integración con pey
- `POST /codi/pn` y `POST /codi/qr` para generar cobros (concepto "Abono N de M", vencimiento).
- Webhook en `/api/webhooks/pey` con verificación de firma (Standard Webhooks) e idempotencia.
- Respaldo con `GET /transaction/{id}`: si un webhook no llega, Al Corriente consulta a pey antes de dar el cobro por vencido.
- Cron diario `/api/cron/cobros` protegido con secreto.
- Repositorio (público): https://github.com/caillout/al-corriente

## Notas
- La demo cobra a la cuenta de prueba de pey (titular: Ramón Orraca Lascurain) porque la activación de la CLABE propia tarda 5 días hábiles. Con la CLABE propia basta cambiar la variable `PEY_BENEFICIARY_NAME`.
- Todos los datos de clientes de la demo son ficticios.
