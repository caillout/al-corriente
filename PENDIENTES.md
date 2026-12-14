# Al Corriente: qué falta (actualizado 13 dic 2026, noche)

**Cierre: 15 dic 2026, 23:59 CDMX en https://pey.build. Meta: entregar antes de las 20:00.**
Producción: https://al-corriente-theta.vercel.app (se despliega solo con cada push a `main`).
El dominio viejo `abona-theta.vercel.app` sigue activo porque el webhook de Pey apunta ahí: no quitarlo.
Repo: https://github.com/caillout/al-corriente (privado).

## Para entregar
1. **Prueba real de $0.01** en producción con "Cliente de Prueba": QR, push, pago doble y "Ya lo devolví".
2. **Aviso de privacidad** (borrador, página `/privacidad` enlazada desde el alta de cliente y "Mi cuenta"): se guardan celulares de clientes.
3. **Usuario y contraseña de prueba** para el jurado; pegarlos en `docs/entrega/instrucciones.md` junto con el link del repo.
4. **Video** ≤3 min (guion en `docs/council/council-report-2026-12-13.html`). Decir "le llega al celular", "se marca solo"; nada de "domiciliación".
5. **Repo:** acceso de lectura a `pey-review` o hacerlo público.
6. **Portal pey.build:** borrar el proyecto "Prueba", renombrar "Abona" a Al Corriente, y en "Enviar proyecto": product = URL de producción, demo = link del video, instrucciones = `docs/entrega/instrucciones.md`. Descripción y terceros en `docs/entrega/`.

## Si sobra tiempo
- Enlace de pago de Pey (`POST /payment-link/create`, spec en https://docs.pey.mx/openapi.json).
- Probar los botones "Abrir mi banco" antes de dejarlos.
- Limpiar ramas viejas (`wip/duplicados`, `fix/cobros-duplicados`, `worktree-agent-*`) y la base local `abona_wt_test`.

## Después del hackatón
- Avisos propios de cobro (Web Push desde "Mi cuenta"); en iPhone solo si agregan la página a la pantalla de inicio.
- Precio con interés y desglose transparente (`docs/council/council-calculadora-2026-12-13.md`).
- Varios negocios, cada uno con su propia CLABE.
- Segundo proyecto **Recreo** (la cuenta del día de la tiendita escolar): diseñado, no iniciado. Ver `docs/council/council-segundo-proyecto-2026-12-13.md`.
