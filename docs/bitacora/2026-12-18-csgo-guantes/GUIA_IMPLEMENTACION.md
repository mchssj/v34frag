# Guantes de CS:GO y `!gloves`: guía de implementación

## Estado

Base, API y web implementadas y probadas **en local** el 2026-12-18 (rama `feat/steam-csgo`). El plugin compila, **sin probar en el juego**: falta ver que los guantes se vean bien. Sin commit ni despliegue.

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

## Despliegue (pendiente)

1. **Antes que nada, verlos en el servidor local** (ver "Falta probar"). Si no se ven bien, no se despliega.
2. Base, después del `191`: `192_guantes.sql` y después `skins/catalogo_guantes.sql`.
3. Imágenes al R2 (`cmleague-descargas`, carpeta `csgo/`): `node skins/imagenes.mjs "<carpeta csgo>" <playwright> <salida> guantes` (72, 0.8 MB).
4. API y web juntas.
5. `cml_skins.smx` al CS:GO #1. El plugin viejo ignora las líneas nuevas y el nuevo sin el 192 deja los guantes de siempre, así que el orden no rompe nada. Si ya existe `cfg/sourcemod/cml_skins.cfg`, `cml_gloves` no se agrega solo: vale 1 igual, y para apagarlo se escribe ahí.

No toca los servidores de v34.

## Pruebas

### Base (copia local)

- `bash pruebas/c192.sh`: 29 comprobaciones, sin dejar nada.
- `bash pruebas/c192.sh ciclo`: además aplica la inversa y compara: las funciones, las reglas y los artículos quedan como antes, lo comprado queda copiado y los puntos vuelven. 31 de 31 (`pruebas/salida_prueba_192.txt`).

### API y web

- Pruebas nuevas en `shop-csgo-routes.test.ts`, `csgo.test.tsx` y `CsgoInventoryTab.test.tsx`. API 870/870; tienda, inventario del perfil y legales 77/77; tipos, lint y formato sin avisos.
- En el navegador, con una cuenta VIP de prueba: comprar, ponérselos, cambiar el desgaste y la semilla, verlos en el inventario y en el perfil, y la tienda en el ancho de un celular.

### Falta probar

En el servidor local, con una persona mirando:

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
