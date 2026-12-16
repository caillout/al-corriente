# Guion del video de Al Corriente (máximo 3:00)

**Lo que exige la convocatoria:** que se vea un cobro CoDi desde que se genera hasta que Al Corriente reacciona. Aquí es del minuto 0:40 al 1:52. Si hay que recortar, se recorta lo demás, nunca eso.

**Idea en una frase:** el negocio que vende en abonos deja la libreta. Cada abono le llega al cliente como cobro CoDi, el cliente lo aprueba en su banco y se marca pagado solo. El negocio y el cliente ven la misma cuenta.

*Versión corregida por el council del 14 dic 2026 (ver `docs/council/council-video-2026-12-14.md`, solo local). Voz: 328 palabras. Generada el 14 dic con la voz "Arturo" (ElevenLabs): **1:49 de voz en total** (camino principal), así que los tiempos de cada sección quedan holgados y el video debe cerrar entre ~2:20 y ~2:40 con las esperas. Audios en `C:\Users\Caillou\Videos\al-corriente-video\voz\`.*

---

## Antes de grabar

1. **Sesión iniciada** en https://al-corriente-theta.vercel.app como Mueblería López. Que la contraseña no salga en ninguna toma.
2. **El alta del cliente se graba en vivo.** Ten a la mano:
   - Nombre: el que quieras que salga. Celular: el tuyo, con CoDi activo.
   - Concepto **"Prueba video"**, precio de contado **$0.03**, **3** pagos, **Semanal**, primer pago hoy. Cada abono queda de **$0.01**.
3. **Celular:** notificaciones activadas, app del banco con sesión iniciada, "No molestar" para todo lo demás. Nada privado a la vista.
4. **Compu:** navegador en pantalla completa (`F11`), zoom al 110–125 %. Graba con `Win + Alt + R` u OBS a 1920×1080.
5. **Graba la compu y el celular por separado** y, si se puede, **un tercer celular filmando ambos durante el pago**.
6. **Graba el cobro push dos o tres veces** y nos quedamos con la mejor toma. Si la notificación no llega en ~90 s después de tres intentos, usa el **Plan B (QR)**.
7. **Mide los tiempos** de la mejor toma: cuánto tarda en llegar la notificación y cuánto tarda en aparecer "¡Pagado!" después de aprobar.

**Reglas de edición (las hace Claude):**
- La espera del pago va **a velocidad real, sin cortes y sin voz**. Las demás esperas sí se aceleran.
- **Tu número de celular se difumina** en la toma del alta.
- El nombre del titular de la cuenta de prueba se deja visible (pey lo publica y la página de pago lo muestra), pero **sin zoom**.
- **Subtítulos de la voz quemados en todo el video**, más los rótulos de cada sección.
- Si la espera real del pago pasa de 18 s, se quita el clip 3d (QR) y su toma. **Nunca pasar de 2:58.**

---

## Guion

### 1 · El problema (0:00–0:18) · 39 palabras
**Toma:** `01-problema.mp4`
**En pantalla:** portada de Al Corriente, scroll lento.
**Rótulo:** **"Abonos cobrados a mano = discusiones y visitas"**
**Voz (clip 1):**
> "En México, muebles, celulares y colegiaturas se pagan en abonos. El registro es una libreta que solo ve el negocio: cada pago se discute y alguien va casa por casa a cobrar. Al Corriente cobra cada abono con Codi."

### 2 · Alta del cliente y candado (0:18–0:40) · 39 palabras
**Toma:** `02-alta-plan.mp4`
**En pantalla:**
1. **"Nuevo cliente"**: nombre, celular (se difumina) y la casilla **"Mi cliente aceptó recibir sus cobros por CoDi en este celular"**.
2. Concepto, **Precio de contado** $0.03, **¿En cuántos pagos?** 3, **¿Cada cuándo paga?** Semanal.
3. Cambia **Total en abonos** a $0.04: sale **"Al Corriente no permite intereses ni recargos: el total debe ser igual al precio de contado"**. Déjalo 2–3 s.
4. Regrésalo a $0.03, muestra el calendario y toca **"Crear plan de pagos"**.

**Rótulo (en el error):** **"Sin intereses: total = precio de contado"**
**Voz (clip 2):**
> "El negocio da de alta a su cliente: nombre, celular con su permiso, qué compró y en cuántos pagos. Y hay un candado: si intento cobrar más que el precio de contado, no me deja. Sin intereses ni recargos."

### 3 · El cobro CoDi de principio a fin (0:40–1:52) · lo obligatorio
**Tomas:** `03-cobro-compu.mp4`, `04-cobro-celular.mp4` y, si existe, `08-toma-continua.mp4`.
Cuatro clips de voz y una espera en silencio.

**3a · Se genera el cobro (0:40–0:58) · 41 palabras**
**En pantalla:** en el detalle del cliente, toca **"Cobrar al celular"** en el abono 1. Aparece "📲 Le llegó el cobro CoDi a su celular a las HH:MM. En cuanto lo acepte en la app de su banco, aquí se marca solo".
**Rótulos:** **"POST /codi/pn · API de pey"** y **"Monto de prueba: $0.01 · dinero real, en producción"**
**Voz (clip 3a):**
> "Llega la fecha del abono. Con un botón, Al Corriente genera un cobro Codi, el cobro digital del Banco de México, a través de la API de pey. Y esto es dinero real, en producción: un centavo, para la demo."

**3b · Le llega al cliente (0:58–1:14) · 38 palabras**
**En pantalla:** celular con la notificación del banco abierta: concepto **"Abono 1 de 3"**, $0.01 y beneficiario (sin zoom al nombre).
**Rótulo:** **"Beneficiario: cuenta de prueba de pey (la cuenta propia del negocio tarda 5 días hábiles en activarse)"**
**Voz (clip 3b):**
> "Le llega a la app de su banco con el concepto 'Abono uno de tres'. El nombre que ves es el del titular de la cuenta de prueba de pey, a donde cae el dinero en esta demo."

**3c1 · Aprobación (1:14–1:16) · 4 palabras**
**En pantalla:** el dedo aprueba el pago en el celular.
**Voz (clip 3c1):**
> "El cliente lo aprueba."

**Espera (1:16–~1:26) · sin voz, a velocidad real, sin cortes**
**En pantalla:** compu y celular lado a lado (o la toma continua del tercer celular). Nadie toca la compu.
**Rótulo:** **"Velocidad real · sin tocar la compu"**

**3c2 · Al Corriente reacciona (1:26–1:46) · 44 palabras**
**En pantalla:** aparece **"¡Pagado!"** con confeti y el abono 1 en verde. Zoom a **"CoDi, folio …"** en la ficha.
**Rótulos:** **"Webhook firmado de pey (Standard Webhooks, idempotente)"** y **"Respaldo: GET /transaction/{id}"**
**Voz (clip 3c2, entra justo cuando aparece "¡Pagado!"):**
> "Y sin tocar nada, el abono se marca pagado solo. pey le avisa a Al Corriente, y si ese aviso fallara, Al Corriente se lo pregunta a pey. Con su cuenta propia, el dinero le llega directo al negocio: Al Corriente nunca lo toca."

**3d · También por QR (1:46–1:52) · 12 palabras** *(se quita si la espera pasó de 18 s)*
**En pantalla:** toca **"Generar QR"** en el abono 2 y se ve la página de pago con el QR. No se paga.
**Rótulo:** **"POST /codi/qr"**
**Voz (clip 3d):**
> "Si el cliente prefiere, también puede pagar escaneando un código cu erre Codi."

**Plan B (si la notificación no llega después de tres intentos):**
- Se paga escaneando el QR del abono 1 ("Generar QR").
- Mismo clip 3a; el rótulo cambia a **"POST /codi/qr · API de pey"**.
- El clip 3b se cambia por **3b-QR**. 3c1 y 3c2 quedan igual. Se quita 3d.

**Voz (clip 3b-QR) · 37 palabras:**
> "El cliente escanea el código cu erre Codi con la app de su banco. El nombre que ves es el del titular de la cuenta de prueba de pey, a donde cae el dinero en esta demo."

### 4 · La libreta compartida (1:52–2:12) · 36 palabras
**Toma:** `05-libreta.mp4`
**En pantalla:**
1. En el detalle del cliente toca **"Copiar link de su cuenta"** y ábrelo en el celular.
2. **"Mi cuenta con Mueblería López"**: total, pagado y lo que falta.
3. Abono 1 pagado con su folio CoDi; abono 2 con **"Pagar este abono"** y **"Mándamelo al celular"**.

**Rótulo:** **"Link privado del cliente"**
**Voz (clip 4):**
> "Y aquí cambia la relación: el cliente tiene su propia libreta. Un link privado donde ve cuánto lleva pagado, cuánto le falta y el folio Codi de cada abono. Se acabó el 'yo ya te pagué'."

### 5 · Si no paga (2:12–2:34) · 42 palabras
**Toma:** `06-atrasado.mp4`
**En pantalla:**
1. Toca **"Adelantar al siguiente vencimiento"**.
2. El abono 2 queda **Atrasado** en rojo.
3. Llega el recordatorio al celular. No lo pagues.
4. Tablero con el cliente en **Atrasado** y **"Por cobrar"**.

**Rótulos:** **"Simulación: pasa una semana"** (al tocar el botón) y **"Máx. 3 recordatorios por abono · 1 por día"**
**Voz (clip 5):**
> "Si el cliente no paga a tiempo, el abono pasa a atrasado y Al Corriente le manda un recordatorio al celular: máximo tres por abono, uno por día. Y el negocio ve en su tablero quién va al corriente y quién no."

### 6 · Cierre (2:34–2:50, logo hasta ~2:55) · 33 palabras
**Toma:** `07-cierre.mp4`
**En pantalla:** tablero, luego la portada con el logo.
**Rótulo final:** **"Al Corriente · CoDi + API de pey · en producción"**
**Voz (clip 6):**
> "Hoy es una mueblería; mañana, colegiaturas, rentas o gimnasios: todo lo que se paga en partes. Al Corriente: cada abono llega al celular de tu cliente, y los dos ven la misma cuenta."

---

## Si algo sale mal durante la grabación
- **No llega la notificación:** app del banco → CoDi → cobros pendientes. Si tampoco está, Plan B (QR), con el clip 3b-QR.
- **"¡Pagado!" tarda:** no cortes; la ficha se actualiza sola (webhook o respaldo). Si la espera pasa de 18 s, se quita el clip 3d.
- **Te equivocaste en un clic:** sigue grabando y repite el paso; se corta después.

## Palabras
- **Sí:** "le llega al celular", "el cliente lo aprueba", "se marca pagado solo", "abono".
- **Nunca:** "domiciliación", "crédito", "sin comisión", "se cobran solos". Nada de anécdotas inventadas.

## Entrega
Subir el video a las 20:00 del 15 dic, como meta. Revisar el archivo ya subido: audio, subtítulos y duración ≤ 2:58.
