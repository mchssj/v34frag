# Baneo automático por un cheat conocido: documentación

## Qué hace

Una firma de trampa de CMLeague Anticheat (`ac_signatures`, veredicto `bad`) puede llevar **baneo automático** (`auto_ban`). Coincide por el hash SHA-256 del `.exe` o por la clase exacta de la ventana que dibuja encima del juego (`overlay_class`), nunca solo por el nombre del archivo. Cuando un evento del agente coincide, además de la marca grave de siempre, la base banea para siempre a quien lo usa: su ficha (todas sus SteamID) o su SteamID, su máquina y la IP exacta del agente.

El motivo es **Cheats confirmados**, con la descripción "Proceso malicioso detectado por CMLeague Anticheat: `<archivo>` (`<qué es>`)". El baneo tiene origen `anticheat` y lo pone "CMLeague Anticheat". El primero es L Project, un wallhack externo para ClientMod v34 que se reparte por Telegram y que se detectó el 2026-12-04 en la cuenta de Dr. Lemon.

```mermaid
flowchart TD
    E[Evento del agente] --> F{¿Firma bad por hash,<br/>clase o nombre?}
    F -- no --> R[Reglas de siempre]
    F -- sí --> M[Marca grave]
    M --> A{¿auto_ban?}
    A -- no --> X[Fin: lo revisa el staff]
    A -- sí --> B[ac_auto_ban]
    B --> B1[Ficha o SteamID: permanente]
    B --> B2[Máquina]
    B --> B3[IP exacta del agente]
```

## Reglas

| Regla | Detalle |
|---|---|
| Con qué banea | Hash o clase de ventana (`ac_signatures_auto_ban` no deja un `auto_ban` solo por nombre: cualquiera puede llamar así a un programa inofensivo) |
| Duración | Permanente: la cuenta, la máquina y la IP (`ban_ips.expires_at = infinity`) |
| IP | Solo la última del agente (`ac_devices.last_ip`), no el rango. Si es ilegible, se banea lo demás |
| Ya baneado | Si la ficha tiene un permanente activo, se usa ese (no se crea otro). La máquina y la IP se suman si faltan |
| Repeticiones | El agente manda el mismo programa muchas veces: solo la primera crea algo, y queda una acción `auto_ban` en `ac_admin_actions` |
| Si falla | La evidencia y la marca se guardan igual: el baneo va en un bloque con `exception` y deja un `warning` en el log de Postgres |
| Levantarlo | Desde Baneos (también se levanta la IP, que cuelga del baneo) y la máquina desde la evidencia de la sesión |

## Datos

- `ac_signatures.overlay_class` y `ac_signatures.auto_ban` (replanteo `174`). La regla de la firma pasa a ser hash, nombre **o** clase.
- `bans.source` acepta `anticheat`.
- `ac_auto_ban(sesión, evento, firma)`: sin permisos para `anon` ni `authenticated`; la llama `ac_flag_event`.
- La marca de una firma por clase se llama `signature_class`.
- Firmas cargadas: L Project por hash (`5bbaa81f…f81c0`) y por la clase `CmEspOvCls_v34`.

## Web

En Baneos, el origen se muestra **Anticheat** (y **Evasión**, que ya existía en la base y se veía como "Web"), puesto por "CMLeague Anticheat", y el filtro **Origen** los incluye. La API suma `anticheat` y `evasion` a `source`.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Admin | Los baneos automáticos del anticheat, cómo se ven en Baneos y cómo se levantan | `admin/anticheat.md` |
| Jugador | Con un cheat conocido abierto, queda baneado solo y para siempre (lo dicen los términos) | — |
| Los demás | Nada | — |

## Términos y privacidad

- `/terminos` (y `terms/terminos.html`), sección CMLeague Anticheat: el sistema no sanciona solo **salvo** un programa de trampa ya conocido, que banea para siempre la cuenta, sus SteamID, la PC y la IP, con el motivo; se pide la revisión en el Discord.
- `/privacidad` (y `terms/privacidad.html`): la huella de la PC y la IP de la conexión se usan para el baneo automático.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Migración e inversa | `supabase/replanteo/174_baneo_automatico_anticheat.sql`, `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/174_baneo_automatico_anticheat.sql` |
| Prueba con `rollback` | `docs/bitacora/2026-12-04-baneo-automatico-anticheat/pruebas/probar_174.sql` |
| API | `web/backend/src/schemas/bans.ts` |
| Web | `web/frontend/src/features/admin/bans/` (`lib/bans.ts`, `components/BanPanel.tsx`, `lib/search.ts`, `pages/AdminBansPage.tsx`) y `src/api/schema.d.ts` |
| Manual | `docs/manual/admin/anticheat.md` |
| Legales | `web/frontend/src/features/legal/pages/TermsPage.tsx`, `PrivacyPage.tsx`, `terms/terminos.html`, `terms/privacidad.html` |
