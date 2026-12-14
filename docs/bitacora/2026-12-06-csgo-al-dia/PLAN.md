# Plan: poner al día el port de CS:GO (`kyan/csgo`) con `main`

> Planeación original (2026-12-06), pedida por Daniel después de revisar la rama `kyan/csgo`. Estado: **en curso**, sin commit.

Kyan armó `csgo_port/` sobre el `main` del 2026-11-28. Desde entonces `main` sumó los replanteos 167 a 175, el agente 0.7.0 a 0.7.2, el reporter 2.13.2 y 2.13.3 y cambios en la web y el launcher. La rama ya no se puede aplicar tal cual.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Dónde se trabaja | Worktree `v34frag-csgo` en la rama local `kyan/csgo`, con `main` unido (`merge --no-commit`) | No tocar el árbol de `main`, que tiene cambios sin commit de Daniel. Sin commit ni push hasta que Daniel lo pida |
| Lo de 32 bits de la rama | Se queda lo de `main` (agente 0.7.1, replanteo `168`) | Ya está unido y desplegado; lo de la rama era la versión vieja (agente 0.6.2, replanteo `167`) |
| Números de replanteo | 168 → `176`, 169 → `177`, 170 → `178`, 171 → `179`, 172 → `180` | `main` ocupa del 167 al 175 (el 173 y el 175 están sin commit en el árbol de Daniel) |
| Versión del agente | 0.7.0 de Kyan → `0.7.3` | `main` ya usó 0.7.0, 0.7.1 y 0.7.2 |
| Versiones de los plugins | `<versión de main>-juegos` (reporter `2.13.3-juegos`, Bridge `1.4.1-juegos`…) | Kyan usó números que `main` todavía no usó (2.14.0, 2.15.0, 1.7.0…): chocarían con las próximas de `main`. El sufijo dice de qué versión de `main` parte |
| Reporter | Se le aplican los cambios de `main` (2.13.2 y 2.13.3) a la copia de `csgo_port/scripting` | Unificar con `server/` cambia el plugin de producción de v34: queda como decisión aparte |
| Parches de la web y del launcher | Se rehacen sobre el `main` de hoy, en el mismo orden | No entraban (`web/.gitignore` inexistente, rutas de la PC de Kyan en los del launcher) |
| Manual, términos y privacidad | En un parche más (`manual_y_legales.patch`), que se aplica con la web | Describen cosas que recién existen cuando se aplica la web; así no se publican antes |
| HUD | Nombres de las armas de CS:GO e íconos de sus equivalentes de CS:S (`hud_armas_csgo.patch`) | La fuente del kill feed es de ClientMod: no tiene las armas de CS:GO |
| Fuera de alcance | ELO por juego en el perfil, el historial y Jugar; temporadas por juego; torneos y PCW en CS:GO; probar con un cliente o en Linux; servidor real | Son funciones nuevas o necesitan un servidor y personas |

## 1. El flujo

```mermaid
flowchart LR
  A[kyan/csgo] -->|merge main| B[Conflictos de 32 bits: gana main]
  B --> C[Renumerar 176-180]
  C --> D[Base: aplicar, pruebas de Kyan, ida y vuelta]
  B --> E[Reporter + 2.13.2 y 2.13.3]
  B --> F[Agente 0.7.3 sobre 0.7.2]
  B --> G[Parches de web y launcher sobre main]
  G --> H[tsc y pruebas]
  G --> I[Manual, términos, privacidad y HUD]
```

## 2. Base

- Renombrar archivos y referencias (incluidos `replanteoNNN_funciones`, los mensajes de error y los scripts de prueba). Los `PLAN.md` y las salidas viejas de pruebas no se tocan.
- Aplicar del 176 al 180 y los catálogos sobre una copia del esquema de la Supabase local (`csgo_base`, en el mismo contenedor), correr las pruebas de Kyan y la ida y vuelta con las inversas.

## 3. Plugins y agente

- Reporter: `git apply` de los cambios de `main` sobre `csgo_port/scripting/`.
- Agente: el parche de Kyan sobre el `agent/` de `main` (0.7.2), compilado con `agent/build.bat`.
- Compilar los plugins.

## 4. Web y launcher

Aplicar en un worktree temporal (`v34frag-csgoweb`), en orden: `176_juegos`, `177_cuchillos_y_skins`, `tienda_csgo_imagenes`, `tienda_csgo_vista_previa`, `180_nombre_stattrak_stickers`, `179_anticheat_juegos`, `launcher_juegos`, `game.rs`, `lib.rs` y `games.rs`. Resolver lo que no entre y volver a sacar cada parche.

## 5. Requisitos

- La Supabase local de Docker (`supabase_db_v34frag-api`), sin tocar su base `postgres`.
- Build Tools de C++ para el agente; pnpm para la web.

## 6. Orden

1. Merge y conflictos.
2. Renumeración y prueba de la base.
3. Reporter, versiones y agente.
4. Parches de la web y del launcher, con `tsc` y pruebas.
5. Manual, términos, privacidad y HUD.
6. Bitácora y README de `csgo_port`.
