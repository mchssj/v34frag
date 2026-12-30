# Nadie escribe en los servidores por una vista pública: guía de implementación

## Estado

**Desplegado en producción el 2026-12-30 (05:55 UTC).** Solo la base.

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/204_vistas_sin_escritura_publica.sql` | Nuevo: el `revoke` y sus dos controles |
| `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/204_vistas_sin_escritura_publica.sql` | Nuevo: la inversa |

## Despliegue (hecho el 2026-12-30)

El archivo, por SSH, con `psql` dentro de `supabase-db`. No hizo falta desplegar la API ni la web, ni tocar los servidores de juego.

Verificado después:

- `anon` y `authenticated`, sin escritura en las dos vistas; `service_role`, igual que antes.
- Sin sesión se siguen leyendo los 6 servidores activos.
- Los datos de `game_servers` son los mismos antes y después (misma huella).
- La API siguió respondiendo, sin errores nuevos de permisos en PostgREST durante el minuto siguiente.

No se probó una escritura real contra producción: se comprobaron los permisos.

## Pruebas

### Base local (con rollback)

Sin sesión, jugador y admin leen igual y reciben `42501` al cambiar, crear o borrar. Antes, los tres podían cambiar los 12 servidores.

### Por HTTP, en local

`PATCH /rest/v1/game_servers_public` sin sesión: antes 204, ahora 401. `GET`: 200 en los dos casos. Lo mismo con `admin_demo_worker_list`.

### API

Integración de servidores, demos, en vivo, PCW y mixes: 31 de 34. Las 3 que fallan fallan igual sin el `204` (`live`, `servers` y `mixes-perfil-ranking`).

### Si alguien lo usó

El log de Caddy de `db.cmleague.lat`, del 2026-12-28 al 2026-12-30, solo tiene lecturas de estas vistas. No hay registros anteriores.

## En qué se apartó del plan

Ninguno. Sin changelog: no cambia nada para los jugadores.

## Cómo revertir

La inversa, pero reabre el agujero. Si algo necesitara escribir, tiene que ir por la API.
