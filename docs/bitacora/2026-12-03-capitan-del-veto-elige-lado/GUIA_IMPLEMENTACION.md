# El capitán del veto elige el lado tras el cuchillo: guía de implementación

## Estado

Base `172` en producción desde el 2026-12-04 (01:34 UTC). Reporter 2.13.3 subido a **#1 y #2** el 2026-12-04 (01:36 UTC) y al **#3** a las 02:04:56 UTC, por el vigía, 49 s después de que terminara su mix (resultado enviado a las 02:04:23). Entra en el próximo cambio de mapa de cada uno. Commits: `main` `7a716cc9` (sobre `597625c5`, la 2.13.2, que estaba subida y sin commit), `feat/frontend-fase-1` `86d586d1` y `feat/mm-claim-en-sala` `48a10641`.

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/172_mm_capitan_en_el_servidor.sql` | `csstv_mm_poll` suma `cap1=` y `cap2=` antes de `forfeit=` |
| `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/172_mm_capitan_en_el_servidor.sql` | Inversa: saca las líneas del `172` |
| `server/addons/sourcemod/scripting/csstv/mm.inc` | `g_sMmCaptain`, `Mm_ReadCaptains` (en `Mm_Take` y `Mm_UpdateRoster`), `Mm_IsCaptain`, `Mm_ApplyCaptains`, reconexión del capitán en `Mm_OnClientJoin`, se borra en `Mm_Forget` |
| `server/addons/sourcemod/scripting/csstv_reporter.sp` | 2.13.3; `Mm_ApplyCaptains()` después de `Match_ApplyTeamNames()` en `StartMatch` |
| `server/addons/sourcemod/plugins/csstv_reporter.smx` | 2.13.3, `55a8b20d4e2cd97e84cb9f0be88a50de`, `spcomp` 1.8.0.5963, sin avisos |
| `docs/manual/jugador/buscar-partida.md`, `docs/manual/capitan/comandos-en-el-servidor.md` | El capitán del veto es el que elige el lado |

La 2.13.3 va sobre la 2.13.2 ([`2026-11-28-desbloqueo-kacr`](../2026-11-28-desbloqueo-kacr/)), que está subida a los tres servidores y sin commit: el `.smx` y los cambios de `bans.inc` y `connblocks.inc` van juntos.

## Despliegue (hecho el 2026-12-04)

| Paso | Resultado |
|---|---|
| Prueba contra producción | `pruebas/prueba_172.sql` en una transacción con `rollback` y `lock_timeout = 3s` (sala `team_lephyxzx` vs `team_romanxz`, en un servidor sin sala en curso): 5 de 5 y la inversa bien |
| Respaldo | `20261204T012738Z` (`cmleague-respaldar`, VPS y R2) |
| Base `172` | Por el túnel de `PG_*`, con `lock_timeout = 5s`, a las 01:34 UTC, con un mix en vivo en el #3 (no cambia firmas). Los tres servidores siguieron consultando bien con la 2.13.2 |
| Commits | `main`: `597625c5` (la 2.13.2 de [`2026-11-28-desbloqueo-kacr`](../2026-11-28-desbloqueo-kacr/), con su `.sp` y su `.smx`) y `7a716cc9` (todo esto). `feat/frontend-fase-1` `86d586d1`: el `172`, su inversa, la bitácora, el manual y las filas de los índices. `feat/mm-claim-en-sala` `48a10641`: el `172`, su inversa y la bitácora, como el `169`. **El reporter no va a esas ramas:** tienen la 2.10.0 y la 2.9.1 (de la 2.11 a la 2.13 no se portaron) e ignoran `cap1`/`cap2` |
| Plugin | [`pruebas/desplegar_2.13.3.py`](pruebas/desplegar_2.13.3.py) por la API del panel: solo sube a un servidor libre (sin sala ni reserva en la base y sin partida abierta en el log), con la 2.13.2 en `disabled/`. **#1 y #2 a las 01:36 UTC** (se borró la 2.12.1 de `disabled/`). **#3** tenía un mix en vivo: el script lo vigiló cada 60 s y lo subió a las 02:04:56 UTC, con la partida ya cerrada en su log (terminada a las 02:04:07 y enviada a las 02:04:23). A las 02:06 los tres tenían la 2.13.3. Salida en `pruebas/despliegue_2.13.3.log` |

### Los pasos, como estaban planeados

El orden entre la base y el plugin da igual: cada uno funciona sin el otro.

1. **Base:** probar el `172` con `rollback` (copia local o producción, en una transacción con `lock_timeout`) y aplicarlo con respaldo antes. No cambia firmas: no hace falta tocar la API ni la web.
2. **Plugin:** subir `csstv_reporter.smx` 2.13.3 a **#1, #2 y #3** en la misma tanda por SFTP (`SFTP_CSS_*_MVZG`), a `addons/sourcemod/plugins/`, sin recargarlo: entra en el próximo cambio de mapa de cada uno.
3. Confirmar en el log de cada uno la 2.13.3 después del cambio de mapa.

## Pruebas

### Plugin

Compilado sin avisos. **No se probó en el servidor local** todavía. Para probarlo: una sala con `cap1`/`cap2`, empezar con cuchillo y ver que el aviso nombra al capitán de la web, que otro del equipo recibe "El lado lo elige el capitán, …" y que, si el capitán se reconecta durante el cuchillo, puede elegir.

### Base

Probado el 2026-12-03 sobre la copia local, en una transacción con `rollback` ([`pruebas/prueba_172.sql`](pruebas/prueba_172.sql), con el uso en su cabecera). Toma la última sala terminada con dos capitanes (`team_Jose2006` vs `team_Vice`), la vuelve `assigned` con un token de prueba y llama a `csstv_mm_poll`. **5 de 5 bien:**

- `cap1` y `cap2` traen los SteamID del `is_captain` de cada equipo (y cada uno está en su `t1`/`t2`).
- Con el capitán del equipo 1 reemplazado (`mm_replacements` en `taken`), `cap1` va vacío y `cap2` sigue igual.
- Sin capitanes marcados, los dos van vacíos y la respuesta sigue entera.
- La inversa saca `cap1`/`cap2` y deja el `forfeit=`.

Después del `rollback`, la copia local quedó sin el `172`. Falta probarlo contra producción (con `lock_timeout`) antes de aplicarlo.

## En qué se apartó del plan

- La inversa va en `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/`, donde están las demás (el plan decía `supabase/replanteo/inversas/`).

## Cómo revertir

- **Base:** correr la inversa. El plugin 2.13.3 sigue andando (capitán al azar).
- **Plugin:** volver a subir la 2.13.2 a los tres (`git show` del `.smx` anterior o el commit que la tenga). Entra en el próximo cambio de mapa.
