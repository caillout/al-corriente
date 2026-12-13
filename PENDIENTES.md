# Abona: qué falta (actualizado 13 dic 2026, ~04:00 CDMX)

**Cierre: 15 dic 2026, 23:59 CDMX en https://pey.build. Meta: entregar antes de las 20:00.**
Producción: https://abona-theta.vercel.app (se despliega solo con cada push a `main`).

## ✅ Ya funciona en producción
- Cobro CoDi real por celular (push) y por QR con la API de Pey; probado con pagos reales desde BBVA.
- El webhook de Pey marca el abono pagado al instante (verificado: logs `-> paid`). Respaldo: si el webhook falla, la app consulta a Pey (`GET /transaction/{id}`).
- Tablero, alta de cliente + plan, cuenta del cliente `/c/<token>`, página de pago `/pay/<id>`, recordatorios con escalamiento (máx. 3), modo demo "Adelantar al siguiente vencimiento", candado sin intereses, pago en efectivo, consentimiento, login.
- Configuración lista: CoDi BBVA, CLABE en Pey (en validación), API key, webhook + secreto en Vercel, Prisma Postgres.

## 🐞 Bugs encontrados en pruebas (sin arreglar en producción)
1. **Cobros repetidos:** cada clic en "Cobrar al celular" crea otra solicitud CoDi (Pey no permite cancelar). Debe reutilizar el pendiente y solo permitir "Reenviar" tras 10 min.
2. **Pago doble invisible:** si el cliente paga QR y push del mismo abono, el segundo pago llega (`already_paid` en logs) pero la app no lo muestra. Debe guardarse y salir en rojo: "pagó dos veces, devuélvele $X" + botón "Ya lo devolví".
3. **Rechazos:** CoDi/Pey NO avisa cuando el cliente rechaza (la transacción queda PENDING). Solo se puede dejar vencer y mostrar el aviso en pantalla.

➡️ Trabajo a medias de un agente detenido está en la rama local **`wip/duplicados`** (commit `f86ac1c`, NO subida). Incluye migración `20261213230000_duplicates_cancelled`, `src/lib/settle.ts`, `src/lib/plan-rules.ts`. **No hacer push de esa rama**: Preview usa la misma base de datos que producción y aplicaría la migración. Retomar: revisar, terminar, probar en local con un Pey simulado y luego juntar a `main`.

## 🆕 Funciones pedidas (no hechas)
- Plan nuevo para un cliente que ya existe (sin recapturar datos). Parcial en `wip/duplicados`.
- Botón **Eliminar cliente** con confirmación; bloquear si tiene un cobro CoDi pendiente.
- Bajar el mínimo de $1 a $0.01 por abono.
- Consejo LLM de **estética/presentación** (asesores críticos de desarrollo web) y aplicar cambios solo en UI. La sesión paralela "abona-estetica" se arrancó pero no hizo nada.

## 📦 Entrega (pey.build)
1. Revisar en https://pey.build que el proyecto "Abona" exista con todos los integrantes y ver qué campos pide.
2. Datos de demo en producción: negocio "Mueblería López" + cliente de prueba de $0.01 para que el jurado pague por QR (correr el seed contra producción o crearlo a mano). Usuario y contraseña de prueba para el jurado (`ADMIN_PASSWORD` está en `.env.vercel.local`).
3. Descripción ≤500 palabras: problema → libreta compartida → cómo usa la API de Pey (`/codi/pn`, `/codi/qr`, webhooks firmados, `/transaction` como respaldo). Mencionar que la demo cobra a la cuenta de prueba de Pey porque la CLABE tarda 5 días hábiles en activarse.
4. Instrucciones de prueba ≤1000 palabras.
5. Declaración de terceros: Next.js, React, Tailwind, Prisma, Prisma Postgres, Vercel, `standardwebhooks`, `qrcode`, `zod`, API de Pey. Todo hecho dentro del periodo.
6. Video ≤3 min (guion en `docs/council/council-report-2026-12-13.html`): libreta con tachones → llega "abono N de M" al celular → paga → tablero de rojo a verde en vivo → cuenta del cliente → "Adelantar" muestra atraso y recordatorio. Palabras: "le llega al celular", "se marca solo". Nada de "domiciliación".
7. Repo: dar acceso de lectura al jurado o hacerlo público (hoy es privado).

## 🗺️ Hoja de ruta (después del hackatón)
- Precio pactado por el negocio con desglose transparente (calculadora con interés). Descartada para el hackatón por el consejo 4–1; ver `docs/council/council-calculadora-2026-12-13.md`.
- Varios negocios con su propia CLABE.
