# Plan: guantes de CS:GO y el comando `!gloves`

> Planeación original. Estado: **propuesta**, pendiente de aprobación. Pedido por Daniel el 2026-12-18, al probar `cml_skins` en el servidor local. Se implementa después de cerrar la prueba de la cuenta de Steam ([`2026-12-18-steam-oficial-csgo`](../2026-12-18-steam-oficial-csgo/)).

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Juego | Solo CS:GO | En v34 no hay guantes |
| Comando | `!gloves` | Daniel, 2026-12-18 |
| Sistema | El mismo de cuchillos y skins: `shop_items`, `game_loadouts`, `csstv_loadout` y `cml_skins` | Ya tiene compra, inventario, presets, perfil y VIP |

## Propuestas, a confirmar al aprobar

| Tema | Propuesta | Por qué |
|---|---|---|
| Quién | Solo VIP, con monedas VIP, uno por uno. Sin VIP quedan en el inventario y no se ven | Igual que las skins |
| Precio | 3000 monedas VIP cada uno. Se cambia en Administración › Tienda | Lo que cuestan hoy las skins más caras de arma (de 3000 a 3600). El juego no da una rareza que los distinga bien entre sí |
| Equipos | Un solo par para T y CT | Como el cuchillo |
| Ajustes | Desgaste (de 0.06 a 0.80) y semilla. Sin StatTrak, nombre ni stickers | En el juego, los guantes no los tienen. Los guantes no traen un rango de desgaste propio en `items_game.txt`: ese es el general del juego y se confirma en el paso 1 |

## 1. El flujo completo

```mermaid
sequenceDiagram
  participant J as Jugador
  participant W as Web
  participant B as Base
  participant S as Servidor de CS:GO
  J->>W: Compra unos guantes y los equipa
  W->>B: set_my_loadout, lugar "gloves"
  J->>S: Entra o empieza una ronda
  S->>B: csstv_loadout
  B-->>S: Cuchillo, skins y guantes
  S->>J: Al aparecer, guantes puestos
  J->>S: !gloves
  S->>B: csstv_loadout_set
```

## 2. Catálogo

Sale de los archivos del juego, con `csgo_port/skins/catalogo.mjs` e `imagenes.mjs`. Son **72**:

| Guantes | `def_index` | Acabados |
|---|---|---|
| Bloodhound | 5027 | 4 |
| Hydra | 5035 | 4 |
| Colmillo roto (Broken Fang) | 4725 | 4 |
| Deportivos | 5030 | 12 |
| De conductor | 5031 | 12 |
| Vendas | 5032 | 12 |
| De motociclista | 5033 | 12 |
| De especialista | 5034 | 12 |

Los nombres finales salen de `csgo_english.txt`, como los de las skins. Las imágenes van al mismo lugar que las de las skins (R2 en producción).

## 3. Base: replanteo 192, después del 191

- `shop_items`: tipo nuevo `glove`, con `def_index` y `paint_kit`, y siempre `vip_only`. Hoy las reglas de la tabla no dejan tener los dos a la vez, y `weapon` solo acepta `weapon_…`.
- `game_loadouts`: lugar nuevo `gloves`.
- `loadout_set`, `my_loadout` y `csstv_loadout_set` aceptan ese lugar.
- `csstv_loadout` suma dos tipos de línea: los guantes puestos y los que tiene. El plugin actual ignora las líneas que no conoce (leído en `cml_skins.sp`), así que el orden no rompe nada.
- Presets y perfil: `csgo_loadout_snapshot`, `csgo_preset_json`, `csgo_preset_apply`, `csgo_item_cost`, `csgo_visible_loadout` y `player_csgo_inventory`.
- `item_mods_target` rechaza el nombre, el StatTrak y los stickers en guantes.
- Con su inversa, que borra los guantes comprados: se guarda antes una copia.

## 4. Plugin: `cml_skins` 1.3.0

- **Ponerlos:** al aparecer se crea un `wearable_item` con el `def_index`, el acabado, el desgaste y la semilla, se asigna al jugador (`m_hMyWearables`) y se quita el modelo de brazos del mapa (`m_szArmsModel`). Después se vuelve a sacar el arma para que el cliente los vea.
- **Quitarlos:** se borra la entidad al morir, al cambiar de equipo y al salir, para no dejar entidades sueltas.
- **`!gloves`:** elige primero el tipo y después el acabado, entre los que tiene, o "los de siempre". Sin guantes, dice que se compran en la web. Sin VIP, dice que son de VIP.
- **Cambio en el momento:** si está vivo, se ven al instante. Si el cliente no los refresca, en la próxima ronda.

## 5. API y web

- **API:** las rutas de `/api/v1/shop/csgo` aceptan el tipo `glove` y el lugar `gloves`.
- **Tienda:** pestaña Guantes, con filtro por tipo.
- **Inventario y Ajustar:** equipar, desgaste y semilla. Los campos nuevos llevan InfoTip.
- **Presets y perfil:** los guantes aparecen con el cuchillo.
- **Administración › Tienda:** precio y activo, como los demás.

## 6. Manual, legales y changelog

- **Manual:** `jugador/comandos-en-el-servidor.md` (`!gloves`), `jugador/jugar-en-csgo.md`, `jugador/tienda-y-cosmeticos.md` y la página de la tienda del admin.
- **Términos y privacidad:** revisar si nombran los artículos de CS:GO uno por uno. No se guardan datos nuevos.
- `CHANGELOG_DISCORD.txt`.

## 7. Riesgos

| Riesgo | Qué se hace |
|---|---|
| A Valve no le gusta que un servidor dé objetos que el jugador no tiene, y puede bloquear el token (GSLT) | Es el mismo riesgo de las skins. `cml_skins "0"` apaga todo, y se agrega `cml_gloves "0"` para apagar solo los guantes |
| Que se vean mal con algún personaje o dejen los brazos invisibles | Se prueba antes que nada, con un plugin de prueba (paso 1) |
| Que choquen con el cambio de cuchillo y de skins, que también vuelve a dar armas al aparecer | Los guantes van después del cuchillo y las armas, en el mismo paso |

## 8. Requisitos antes de empezar

- La prueba de Steam cerrada, con `!knife` y `!ws` comprobados en el juego.
- Daniel con el cliente de CS:GO para mirar el paso 1: los bots no sirven para ver si se ven bien.

## 9. Orden de implementación

1. Plugin de prueba en el servidor local, con dos guantes: primera persona, otro jugador mirando, T y CT, varios mapas, reaparecer y cambiar de equipo. **Si no se ven bien, se para acá.**
2. Catálogo e imágenes.
3. Replanteo 192, su inversa y `prueba_192.sql`, en la copia local.
4. `cml_skins` 1.3.0 con `!gloves`.
5. API y web, con sus pruebas.
6. Prueba completa: comprar, equipar en la web, verlos en el juego, cambiarlos con `!gloves`, perder el VIP y cargar un preset.
7. Manual, documentación y guía.

Todo en local. El commit y el despliegue, cuando Daniel los pida.
