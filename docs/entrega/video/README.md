# Video de Al Corriente: cómo lo hacemos

**Qué es:** el video de demo para el portal pey.build. Máximo **3:00**. Fecha límite de entrega: **15 dic 2026, 23:59 (CDMX)**.

Es el mismo método que usamos en Recreo (`recreo/docs/entrega/video/README.md`): tú grabas la pantalla en silencio, y Claude pone la voz con ElevenLabs y arma el video con ffmpeg.

> **Para la sesión de Claude que abra esto:** el guion de Al Corriente **todavía no existe como archivo**. Lo primero es escribir `docs/entrega/guion-video.md` (sección 2), mostrárselo al usuario y esperar su visto bueno. Después siguen las secciones 3 a 5.

---

## La idea

| Quién | Qué hace |
|---|---|
| **El usuario** | Graba la pantalla de la compu siguiendo el guion, **sin hablar**. Graba el celular cuando llega el cobro CoDi y lo paga. |
| **Claude** | Escribe el guion. Genera la voz con **ElevenLabs** (MCP ElevenCreative). Arma el video con **ffmpeg**: cortes, acercamientos, celular en una esquina, subtítulos y voz sincronizada. |

**Por qué así:**
- Claude no puede grabar video de la pantalla; su navegador solo saca capturas fijas.
- El pago CoDi tiene que ser **real y grabado por el usuario**. Es lo que el jurado tiene que ver: el **30 % de la calificación es CoDi/API**.

---

## 1. Conectar ElevenLabs (una sola vez)

1. En la app de Claude abre **Configuración → Conectores**, busca **ElevenCreative** y dale **Conectar**. Inicia sesión con la cuenta de ElevenLabs y autoriza hasta que regrese a Claude.
   - La versión del directorio trae voz, voces, efectos y transcripción. Es suficiente.
   - Para música de fondo, en vez de eso usa **Agregar conector personalizado**, con nombre `ElevenCreative` y URL `https://api.elevenlabs.io/v1/mcp-creative`.
   - No conectes las dos versiones a la vez.
2. Abre una **sesión nueva** de Claude Code en esta carpeta (o en el **+ → Conectores** de la caja de mensaje, prende ElevenCreative). Las herramientas solo aparecen en sesiones que arrancan con el conector ya conectado.
3. Comprobar que aparecen herramientas como `creative_generate_speech` y `creative_list_voices`.

**Datos del servicio:**
- Cada generación gasta créditos del workspace.
- Planes Go, Starter y Creator: máximo 1,000 generaciones al día.
- **Los enlaces del audio caducan en ~2 horas:** descargar cada audio en cuanto se genera.
- No reintentar una generación que sigue en curso, porque cobra otra vez.

---

## 2. El guion (escribirlo primero)

**Fuentes:**
- `docs/entrega/descripcion.md` (el problema, por qué CoDi, qué hace).
- `docs/entrega/instrucciones.md` (el flujo de la demo, paso a paso).
- `docs/council/council-report-2026-12-13.html` (solo local; recomienda: problema ~20 s, cobro real en vivo, tablero, reintento).

**Formato:** el mismo que `recreo/docs/entrega/guion-video.md`. Por cada sección:
- Tiempo.
- **En pantalla:** qué se ve y qué se toca, con los textos exactos de los botones.
- **Voz:** el texto que se va a narrar.
- Al principio, una sección **"Antes de grabar"** con la preparación.

**Estructura propuesta (≤ 3:00):**

| Tiempo | Sección | En pantalla |
|---|---|---|
| 0:00 – 0:20 | **El problema:** la libreta de abonos que solo ve el negocio, "yo ya te pagué", el cobrador casa por casa | Portada |
| 0:20 – 0:50 | **Alta de cliente y plan:** nombre, celular con consentimiento, plan. Intentar un total mayor al precio de contado: no deja. Sin intereses ni recargos | `/clientes/nuevo` y el plan |
| 0:50 – 1:50 | **El cobro CoDi, de principio a fin (obligatorio):** "Cobrar al celular" (o "Generar QR") → llega al banco con el concepto "Abono N de M" → pagar → **se marca solo** en verde, sin tocar nada | Detalle del cliente y `/pay/[chargeId]`, más el celular en una esquina |
| 1:50 – 2:20 | **La libreta compartida:** "Copiar link de su cuenta" → "Mi cuenta con Mueblería López", con cada abono, su folio CoDi y "Pagar este abono" | `/c/[token]` en el celular |
| 2:20 – 2:45 | **Si no paga:** "Adelantar al siguiente vencimiento" → atrasado en rojo y el recordatorio sale solo (máximo 3, uno por día) | Detalle del cliente y tablero |
| 2:45 – 3:00 | **Cierre:** "SPEI te paga; CoDi te deja cobrar." Al Corriente no presta ni toca el dinero | Tablero o portada |

**Vocabulario:**
- **Decir:** "le llega al celular", "se marca solo", "abono", "plan de abonos", "cobranza de cuentas que ya existen".
- **Nunca decir:** "domiciliación" ni "crédito". Al Corriente no presta: el plazo lo da el negocio, sin intereses ni recargos.
- Nombrar a pey y a CoDi; enseñar el concepto del cobro y el webhook que lo marca pagado. Es lo que suma en la rúbrica.

**Prueba real:** para el push, dar de alta un cliente nuevo con el celular del usuario (con consentimiento) y un plan de **$0.01** por abono. No mandar cobros a los clientes demo.

---

## 3. Lo que graba el usuario

**Tomas** (una por sección del guion, archivos aparte, en silencio):
- `01-problema.mp4`, `02-alta-plan.mp4`, `03-cobro-compu.mp4`.
- `04-cobro-celular.mp4`: **grabación de pantalla del celular**, desde que llega el CoDi hasta que se paga.
- `05-libreta.mp4`, `06-atrasado.mp4`, `07-cierre.mp4`.
- *(Opcional, muy recomendable)* `08-toma-continua.mp4`: otro celular filmando compu y celular **juntos** durante el pago, sin cortes.

**Cómo grabar:**
- **Compu:** `Win + Alt + R` (barra de juegos) o OBS, a 1920×1080. Navegador en pantalla completa (`F11`), zoom al 110–125 %.
- **Celular:** grabación de pantalla del propio celular.
- **Sin prisa:** pausas de 2–3 s entre clics.
- **Que no salga nada privado:** contraseña del negocio, saldo del banco, otras notificaciones, el número completo. Grabar con la sesión ya iniciada.

**Dónde dejar los archivos:** `C:\Users\Caillou\Videos\al-corriente-video\crudo\`, **fuera del repo**.

---

## 4. Lo que hace Claude (pasos)

1. **Revisar las tomas:** duración con `ffprobe`, y capturas para ver que se lee y que no hay datos privados.
2. **Elegir la voz:** 2–3 voces de ElevenLabs en **español de México**, naturales. Una frase de muestra con cada una, y que el usuario elija. Si en Recreo ya se eligió una, usar la misma da coherencia.
3. **Generar la narración:** un audio por sección, con el texto exacto de los bloques **"Voz:"** del guion. Descargar cada uno de inmediato a `C:\Users\Caillou\Videos\al-corriente-video\voz\`. Si una sección no cabe en su tiempo, ajustar la velocidad o el texto.
   - Al servicio solo se manda el texto del guion: nada de contraseñas, llaves ni datos de clientes.
4. **Armar con ffmpeg** (en `C:/Users/Caillou/AppData/Local/Programs/Python/Python312/Scripts/`; es un build viejo, revisar qué filtros trae):
   - Cortar cada toma al largo de su audio. Acelerar las esperas, nunca el pago.
   - En el segmento del cobro, el celular como **recuadro en una esquina** sobre la compu, o la toma continua si existe.
   - Acercamientos en lo importante: "Abono N de M", el abono que pasa a verde, "atrasado" en rojo.
   - **Subtítulos** quemados (SRT). Si el build no trae `subtitles`/`libass`, usar `drawtext` o entregar el `.srt` aparte.
   - Mezclar la voz; música solo si hay conector completo, muy baja.
   - Exportar a 1080p, H.264 + AAC, **≤ 3:00**.
5. **Revisar:** duración, una captura por sección y que no aparezcan "domiciliación" ni "crédito".
6. **Entregar:** `C:\Users\Caillou\Videos\al-corriente-video\al-corriente-demo.mp4`, más el `.srt`.

**Archivos de trabajo:** en `C:\Users\Caillou\Videos\al-corriente-video\trabajo\`. Nunca dentro del repo.

---

## 5. Reglas que no se rompen

- **El cobro CoDi va completo:** generarlo, llegar al banco, pagar y que Al Corriente reaccione solo. Si hay que recortar, se recorta lo demás.
- **Total ≤ 3:00.**
- **Al Corriente no presta ni retiene dinero.** El dinero va directo a la cuenta del negocio.
- **Beneficiario:** "Ramón Orraca Lascurain" es el titular de la cuenta de prueba de pey. La página de pago lo dice; no hace falta taparlo.

---

## 6. Después del video

1. Subirlo a YouTube como **no listado** (o a Drive con "cualquiera con el enlace") y probar el link en una ventana de incógnito.
2. En pey.build, pegar el link en "demo".
3. Marcar el video como hecho en `PENDIENTES.md` (punto 2).
