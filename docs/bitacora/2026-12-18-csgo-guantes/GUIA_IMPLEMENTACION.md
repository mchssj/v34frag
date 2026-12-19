# Guantes de CS:GO y `!gloves`: guía de implementación

## Estado

**Desplegado el 2026-12-19** (15:28 a 15:30 UTC): replanteos 190, 191 y 192 en la base de producción, API y web `30377928` desde `main`, 72 imágenes en el R2 y los plugins en el CS:GO #1 de MVZG. **CS:GO quedó deshabilitado**, sin avisar a nadie. Respaldo previo: `20261219T152343Z` (también en R2). Daniel vio los guantes en el servidor local: bien en primera persona, en T y en CT, en Dust2. Mirage no llegó a cargar en esa prueba.

## Archivos

| Archivo | Cambio |
|---|---|
| `csgo_port/skins/catalogo.mjs`, `catalogo_csgo.json`, `catalogo_guantes.sql` | Los 72 guantes |
| `csgo_port/skins/imagenes.mjs` | Modo `guantes`; además, ahora funciona con espacios en la ruta |
| `csgo_port/supabase/192_guantes.sql`, `reversas/192_guantes.sql` | Replanteo 192 y su inversa |
| `csgo_port/scripting/cml_skins.sp`, `plugins/cml_skins.smx` | 1.3.0: los guantes, `!gloves` y `cml_gloves` |
| `web/backend/src/routes/shop-csgo.ts`, `src/schemas/skins.ts` | Tipo `glove`, filtro `type` y lugar `gloves` |
| `web/frontend/src/features/shop/`, `CsgoInventoryTab.tsx`, `src/api/schema.d.ts` | Pestaña Guantes, Ajustar, presets y perfil |
| `docs/manual/`, `terms/`, páginas legales | Los guantes |

## Despliegue (hecho el 2026-12-19)

| Hora (UTC) | Paso | Resultado |
|---|---|---|
| 15:18 | Servidor CS:GO #1: lote nuevo por la API del panel | Ver la [guía del servidor](../2026-12-18-servidor-csgo-1/GUIA_IMPLEMENTACION.md), "Rearmado" |
| 15:22 | Ensayo en producción con `rollback` (`pruebas/generar_sql_190_192.py ensayo`), con las pruebas del 190 y el 192 | 2 s, 100 bien y 0 mal. La prueba del 191 no se corre ahí: vacía la cola mientras dura |
| 15:23 | Imágenes a `cmleague-descargas/csgo/` con `aws s3 cp` | 72 archivos, 830 128 bytes; 6 bajadas con el mismo hash |
| 15:23 | `cmleague-respaldar` | `20261219T152343Z` |
| 15:28 | Commit `30377928` a `main` y `generar_sql_190_192.py aplicar`, sin salas abiertas | 0,6 s. `csgo=false`, 0 avisos, 72 guantes |
| 15:29 | `desplegar.sh api --sin-pruebas` y `web --sin-pruebas` | `/api/health` da `30377928df60`; la web responde 200 |

CS:GO se deshabilitó en la misma transacción, con un `update` directo: `admin_set_game_enabled` le avisa a todas las cuentas. Estaba habilitado desde el 2026-12-16 (lo hizo un admin). Mientras siga así, la base rechaza comprar y cambiar con `!gloves`.

Antes de compilar la web hay que sacar `web/frontend/public/csgo/` (las imágenes locales, ignoradas por git): si no, viajan en el build.

No toca los servidores de v34.

## Pruebas

### Base (copia local)

- `bash pruebas/c192.sh`: 29 comprobaciones, sin dejar nada.
- `bash pruebas/c192.sh ciclo`: además aplica la inversa y compara: las funciones, las reglas y los artículos quedan como antes, lo comprado queda copiado y los puntos vuelven. 31 de 31 (`pruebas/salida_prueba_192.txt`).

### API y web

- Pruebas nuevas en `shop-csgo-routes.test.ts`, `csgo.test.tsx` y `CsgoInventoryTab.test.tsx`. API 870/870; web completa 993/993; tipos, lint y formato sin avisos.
- En el navegador, con una cuenta VIP de prueba: comprar, ponérselos, cambiar el desgaste y la semilla, verlos en el inventario y en el perfil, y la tienda en el ancho de un celular.

### Falta probar

En el servidor local o en el de MVZG, con una persona mirando:

1. Hecho el 2026-12-19: `cml_skins.smx` 1.3.0 y `cml_gloves "1"` están en `E:\csgo_ds`, y `cml_prueba_guantes.smx` salió. Lo anterior está en `E:\csgo_ds\respaldo-2026-12-19-guantes\`. Se levanta con `iniciar-prueba-steam.ps1`.
2. Primera persona y desde otro jugador, en T y en CT, en varios mapas, al reaparecer y al cambiar de equipo.
3. `!gloves`, el cambio desde la web en la ronda siguiente, perder el VIP, usar un preset y `cml_gloves "0"`.

## En qué se apartó del plan

- **El orden:** el paso 1 (verlos en el juego) queda para el final, por pedido de Daniel el 2026-12-18. El riesgo es que, si no se ven bien, haya que cambiar el plugin.
- **Se pagan con puntos, no con monedas VIP.** El plan decía monedas VIP, pero las skins y los stickers se cobran en puntos desde el replanteo 179, y los guantes siguen la misma regla.
- **El precio no se cambia en Administración › Tienda:** esa pantalla no muestra nada de CS:GO. Es igual que con las skins.
- `csgo_loadout_snapshot`, `csgo_preset_apply`, `csgo_item_cost`, `csgo_visible_loadout`, `my_loadout` e `item_mods_target` no hizo falta cambiarlas.
- `jugador/tienda-y-cosmeticos.md` no nombra lo de CS:GO, así que no cambió.

## Incidentes durante las pruebas

- **Error 500 al filtrar:** con otro filtro, la web pedía por adelantado la página 2 de una lista que ya no tenía dos páginas, y la API respondía con error. Ya pasaba con las skins. Ahora la web espera la respuesta nueva y la API devuelve una lista vacía, como los demás listados.

## Cómo revertir

1. Base: `reversas/192_guantes.sql`, antes que la inversa del `191`. Borra los guantes y deja copia de lo comprado y lo puesto en `guantes_comprados_192` y `guantes_puestos_192`. Los puntos gastados vuelven solos.
2. API y web: la versión anterior.
3. Plugin: alcanza con `cml_gloves "0"`.
