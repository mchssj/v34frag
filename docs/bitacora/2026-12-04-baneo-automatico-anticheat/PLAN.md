# Plan: baneo automático por un cheat conocido del anticheat

> Planeación original. Estado: **aprobado por Daniel** (2026-12-04), con las tres decisiones de abajo.

Pedido por Daniel (2026-12-04): el anticheat detectó `L Project (2).exe` (bajado de Telegram) en la cuenta de Dr. Lemon (SteamID `76561199942895820`) durante el mix `fd33e803` del #1. Es un wallhack externo para ClientMod v34: abre el proceso del juego para leer su memoria (`handle_to_game`) y dibuja encima una ventana transparente de clase `CmEspOvCls_v34` (`overlay`). Daniel quiere que, si el anticheat ve uno de esos procesos, banee solo a quien lo usa: cuenta, SteamID, máquina (HWID) e IP, con un motivo que diga que se detectó un proceso malicioso y cuál.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Con qué coincide | **El hash SHA-256 del `.exe` o la clase de la ventana que dibuja** (Daniel) | La clase lo sigue atrapando si le cambian el nombre o sale otra versión con otro hash. El nombre del archivo no banea: cualquiera puede llamar así a un programa inofensivo |
| Dónde se carga | En la lista de firmas que ya existe (`ac_signatures`, veredicto `bad`), con dos columnas nuevas: `overlay_class` y `auto_ban` | Reusa la regla de "trampa conocida" (`ac_flag_event`); una firma `bad` sin `auto_ban` sigue solo marcando, como hoy |
| Duración | **Permanente** en todo (Daniel) | Igual que un baneo manual por "Cheats confirmados"; un admin lo levanta si fue un error |
| IP | **Solo la IP exacta** (Daniel): la última IP del agente de esa sesión (`ac_devices.last_ip`), permanente | Menos daño a otros clientes del mismo proveedor que un rango |
| Motivo | Código `cheats` ("Cheats confirmados") y la descripción "Proceso malicioso detectado por CMLeague Anticheat: `<archivo>` (`<etiqueta de la firma>`)" | El jugador ve el motivo compuesto (`ban_compose_reason`); la etiqueta de la firma dice qué es |
| Origen del baneo | `source = 'anticheat'`, puesto por "CMLeague Anticheat" | Se distingue en Baneos de uno manual; hoy la web mostraría "Web, por —" |
| Si falla el baneo | La evidencia y la marca se guardan igual (el baneo va en un bloque con `exception`) | Nunca se pierde la prueba por un error al banear |
| Dos veces | Si la ficha ya tiene un baneo permanente activo, no se crea otro; la máquina y la IP se banean igual si faltan | No pisar un baneo manual ni duplicar |
| Dr. Lemon | Se le aplica la misma función a su sesión `b6992e64…` al desplegar, con el OK de Daniel | La detección fue antes de que existiera el baneo automático |

## 1. El flujo completo

```mermaid
sequenceDiagram
    participant G as Agente (PC del jugador)
    participant A as API
    participant B as Base
    participant S as Servidores
    G->>A: evento: overlay o handle de "L Project (2).exe"
    A->>B: insert en ac_process_events
    B->>B: ac_flag_event: ¿firma bad por hash o clase?
    B->>B: marca grave (signature)
    alt la firma tiene auto_ban
        B->>B: ac_auto_ban: ficha y SteamID, máquina, IP
    end
    S->>B: lista de baneos (reporter 2.12+)
    S-->>G: expulsado al sincronizar
```

## 2. Base de datos (replanteo `174_baneo_automatico_anticheat.sql`)

- `ac_signatures`: columnas `overlay_class text` (la clase exacta de la ventana) y `auto_ban boolean not null default false`. La regla `ac_signatures_algo` pasa a aceptar hash, nombre **o** clase.
- `bans.source` acepta `'anticheat'`.
- `ac_flag_event` (reemplazo de la de la 157): la búsqueda de firma `bad` también coincide con un evento `overlay` cuya `detail->>'class'` sea `overlay_class`. Si la firma tiene `auto_ban`, llama a `ac_auto_ban(sesión, evento, firma)`.
- `ac_auto_ban(p_session, p_event, p_sig)` (security definer, sin permisos para `anon` ni `authenticated`):
  1. Ficha de la sesión (`player_id`, o la dueña de la SteamID); si no tiene ficha pero sí SteamID, banea la SteamID; si tiene un permanente activo, lo reusa.
  2. `ban_insert(…, 'anticheat', …, 'cheats', descripción)` permanente: cubre todas las SteamID de la ficha y la saca del matchmaking.
  3. `ac_machine_bans` de la máquina de la sesión, ligado al baneo (las otras cuentas de esa máquina quedan baneadas por evasión en su próximo latido, como ya hace la 158).
  4. `ban_ips` con la IP exacta del agente, permanente.
  5. Un registro en `ac_admin_actions` (`auto_ban`) con la firma, el evento y lo que se baneó.
  Todo dentro de `begin … exception when others` que deja un `raise warning` y no corta el insert del evento.
- Firmas iniciales de L Project, con `auto_ban`: el hash `5bbaa81f…f81c0` y la clase `CmEspOvCls_v34`, etiqueta "L Project (wallhack externo para ClientMod v34, Telegram)".
- Inversa en `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/174_baneo_automatico_anticheat.sql`.

## 3. API y web

- `web/backend/src/schemas/bans.ts`: `source` suma `anticheat` (y `evasion`, que ya existía en la base y faltaba).
- Web, Baneos: origen "Anticheat" (y "Evasión"), puesto por "CMLeague Anticheat"; el filtro por origen los incluye.
- Cargar firmas con clase o `auto_ban` desde el panel **no** entra en este pedido: las de L Project se cargan con la migración.

## 4. Manual, términos y privacidad

- `docs/manual/admin/anticheat.md` y `moderador/banear-jugador.md` si nombra los orígenes: qué es un baneo del anticheat y cómo se levanta.
- `/terminos` (y `terms/`): el anticheat puede banear solo, de forma permanente, por cuenta, SteamID, equipo e IP, al detectar un programa de trampa conocido; se revisa a pedido.
- `/privacidad`: la IP y el identificador de la máquina se usan también para baneos automáticos.
- `CHANGELOG_DISCORD.txt`.

## 5. Requisitos antes de empezar

Túnel a la base de producción (abierto por Daniel).

## 6. Orden de implementación

1. Replanteo 174 y su inversa; probar con `rollback` contra producción, con un evento falso de la sesión de Dr. Lemon.
2. API y web (origen `anticheat`), pruebas.
3. Manual, términos, privacidad y changelog.
4. Con el OK de Daniel: aplicar la 174, banear la sesión de Dr. Lemon y desplegar API y web.
