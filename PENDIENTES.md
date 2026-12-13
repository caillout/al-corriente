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
- Consejo LLM de **estética/presentación** (asesores críticos de desarrollo web) y aplicar cambios solo en UI. La sesión paralela "abona-estetica" no arrancó: Claude Desktop pide primero pulsar **"Trust repository"** en esa sesión. Confiar el repo antes de volver a lanzarla (o hacerlo en la sesión principal).

## 📦 Entrega (pey.build)
1. Revisar en https://pey.build que el proyecto "Abona" exista con todos los integrantes y ver qué campos pide.
2. Datos de demo en producción: negocio "Mueblería López" + cliente de prueba de $0.01 para que el jurado pague por QR (correr el seed contra producción o crearlo a mano). Usuario y contraseña de prueba para el jurado (`ADMIN_PASSWORD` está en `.env.vercel.local`).
3. Descripción ≤500 palabras: problema → libreta compartida → cómo usa la API de Pey (`/codi/pn`, `/codi/qr`, webhooks firmados, `/transaction` como respaldo). Mencionar que la demo cobra a la cuenta de prueba de Pey porque la CLABE tarda 5 días hábiles en activarse.
4. Instrucciones de prueba ≤1000 palabras.
5. Declaración de terceros: Next.js, React, Tailwind, Prisma, Prisma Postgres, Vercel, `standardwebhooks`, `qrcode`, `zod`, API de Pey. Todo hecho dentro del periodo.
6. Video ≤3 min (guion en `docs/council/council-report-2026-12-13.html`): libreta con tachones → llega "abono N de M" al celular → paga → tablero de rojo a verde en vivo → cuenta del cliente → "Adelantar" muestra atraso y recordatorio. Palabras: "le llega al celular", "se marca solo". Nada de "domiciliación".
7. Repo: dar acceso de lectura al usuario de GitHub del jurado **`pey-review`** (FAQ del portal) o hacerlo público (hoy es privado).
8. Portal: proyecto "Abona" creado, equipo "Abona" (1/10, Norman). Descripción ya actualizada. Estado "Sin enviar". ✅ Visto con un proyecto de prueba ("Prueba", **borrarlo**): el formulario "Enviar proyecto" dice "Puedes reenviarlo mientras el hackatón siga abierto" y pide 3 campos: **product** (URL → https://abona-theta.vercel.app; no hace falta app de teléfono, una web sirve), **demo** (URL → link del video ≤3 min, p. ej. YouTube no listado o Drive público) e **Instrucciones para probarlo** (opcional → usuario/contraseña de prueba y pasos). Descripción y demás datos van en "Editar".
Antes era: las reglas dicen un solo envío por proyecto (el FAQ dice que se puede editar hasta el cierre, pero no arriesgar). Tener a la mano antes: link demo, video, descripción, instrucciones + credenciales de prueba, declaración de terceros, repo con acceso.

## 🗺️ Hoja de ruta (después del hackatón)
- Precio pactado por el negocio con desglose transparente (calculadora con interés). Descartada para el hackatón por el consejo 4–1; ver `docs/council/council-calculadora-2026-12-13.md`.
- Varios negocios con su propia CLABE.

## 🔄 Sesión en curso (13 dic, mañana) — para retomar si se corta
- ✅ Logo nuevo (a + palomita) conectado: favicon, icon.svg, apple-icon, opengraph-image, manifest. Archivos en `public/brand`, script `docs/brand/generar-logo.js`. Commit local en `main` (sin push).
- ✅ Consejo 1 (nombre/logo/idea): `docs/council/council-nombre-logo-idea-2026-12-13.html`.
- ✅ Borradores de entrega en `docs/entrega/` (descripción, instrucciones, terceros). Falta pegar contraseña de prueba y link del repo.
- ⚠️ Investigación: **abona.mx ya existe** (mismo nombre y giro, sin CoDi) y hay 3–5 proyectos casi iguales en el hackatón (QuincenaYa, Cartoncitos, Qadra, Al Día, Saldado). Ver `docs/council/investigacion-mercado-2026-12-13.md`.
- ⏳ Consejo 2 (¿quedarse, reposicionar o pivotar? criterio por criterio): en curso.
- ⏳ Agente en worktree: bugs (cobros repetidos, pago doble, rechazos) + plan nuevo, eliminar cliente, mínimo $0.01. Rama a juntar cuando termine.
- ⏳ Agente en worktree: consejo estético + cambios de UI. Rama a juntar cuando termine.
- Después: juntar ramas en `main`, `tsc` + `lint` + `next build`, probar, y solo entonces push (despliega a producción).

## 💡 Segundo proyecto: "Recreo" (decidido, NO iniciado — esperar indicación)
Diseño en `docs/council/council-segundo-proyecto-2026-12-13.md`. Modelo elegido: **la cuenta del día**.
- El niño pide en la tiendita escolar; el POS lo anota en su cuenta sin cobrar en ese momento.
- La cuenta nunca pasa del **tope diario de mamá** ni incluye lo que ella bloqueó ("sin refrescos").
- Al terminar el día sale **un solo cobro CoDi** a mamá con el detalle ("Hoy Sofía comió torta + agua: $25").
- Si mamá no pagó lo de ayer, el niño ya no puede anotar (efectivo sigue normal).
- Sin intereses ni plazos: no es crédito ni fiado, y no se parece a Al Corriente (sin planes ni abonos).
- Proyecto aparte: repo, base de datos, Vercel y marca nuevos; tienda y API key propias en pey.build (el usuario confirmó que el portal lo permite; él pega las llaves en Vercel).
- Datos mínimos de menores (nombre de pila y grado), consentimiento del tutor, aviso de privacidad. Demo: "recibe [titular de la cuenta]".
