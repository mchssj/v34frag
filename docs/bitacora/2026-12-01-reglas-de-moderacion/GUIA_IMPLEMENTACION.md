# Reglas de moderación y motivos en el baneo: guía de implementación

## Estado

**Desplegado el 2026-12-01 (20:02-20:08 UTC):** base `170`, API y web `00de126748da`. Falta probarlo en el navegador. Pasan las pruebas del backend (762 de 762) y del frontend (931 de 931 en la corrida completa; después se sumaron 2 en `BanDialog.test.tsx`, que pasa 5 de 5), el typecheck, el lint del frontend y el build del backend, que valida el manual (84 páginas). El replanteo `170` y su inversa, probados con `rollback` sobre la copia local y contra producción. **Falta** regenerar los tipos y desplegar (base, API y web).

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/170_motivos_de_baneo.sql` | Nuevo: `bans.reason_code` y `bans.description`, `ban_reason_label`, `ban_compose_reason`, firmas nuevas de `ban_create` y `ban_update`, `ban_insert` con dos parámetros opcionales y `ban_list` con las dos columnas |
| `docs/bitacora/.../pruebas/prueba_170.sql` | Nuevo: 11 bloques de prueba, termina en `rollback` |
| `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/170_motivos_de_baneo.sql` | Nuevo: la inversa. Aborta si hay baneos con motivo o descripción |
| `supabase/replanteo/README.md` | Fila del `170` |
| `docs/bitacora/.../pruebas/reglas-doc.md` | Nuevo: copia del doc de reglas con los cambios de Daniel |
| `web/backend/src/lib/ban-reasons.ts` | Nuevo: códigos, labels y `composeBanReason` |
| `web/backend/src/schemas/bans.ts` | `BanCreate` y `BanPatch` con `reason_code` y `description` (sin `reason`); `Ban` las expone |
| `web/backend/src/services/bans.ts` | `BAN_FIELDS` y `toBan` con las dos columnas |
| `web/backend/src/routes/bans.ts` | `POST` y `PATCH` de `/admin/bans` pasan `p_reason_code` y `p_description` |
| `web/backend/src/db/types.ts` | Firmas de `ban_create`, `ban_update`, `ban_insert` y las dos funciones nuevas, **a mano** |
| `web/backend/test/unit/bans-routes.test.ts`, `support-routes.test.ts` | Al formato nuevo, más casos de motivo y descripción |
| `web/frontend/src/api/schema.d.ts` | `Ban`, `BanCreate` y `BanPatch`, **a mano** |
| `web/frontend/src/features/admin/bans/lib/ban-reasons.ts` | Nuevo: catálogo con labels, recomendado y si el soporte escala |
| `web/frontend/src/features/admin/bans/components/BanDialog.tsx` | Dropdown de motivo, descripción, aviso con el recomendado o "Pásale el caso a un moderador" |
| `web/frontend/src/features/admin/bans/components/BanDialog.test.tsx` | Al formato nuevo, más el recomendado, el aviso del soporte y "Otros" |
| `web/frontend/src/features/admin/bans/pages/AdminBansPage.tsx` | Columna Motivo: chip con el motivo y la descripción debajo |
| `docs/manual/jugador/reglas-de-convivencia.md` | Nueva |
| `docs/manual/soporte/reglas-de-moderacion.md` | Nueva |
| `docs/manual/moderador/reglas-de-moderacion.md` | Nueva |
| `docs/manual/soporte/banear-jugador.md`, `moderador/banear-jugador.md` | Pasos de motivo y descripción |

## Despliegue (hecho el 2026-12-01)

| Paso | Resultado |
|---|---|
| Commit | `main` `00de1267` (sin push). No va a `feat/frontend-fase-1`: esa rama no tiene el `117`, el `121` ni el `147` (sus baneos son los del `31`), y no es matchmaking. Tampoco a `feat/mm-claim-en-sala` |
| Momento | 1 sala en vivo (un mix jugándose), 5 en la cola, 2 mixes en vivo y ninguna sala aceptando, revisado justo antes de la base. El `170` solo toca `bans` y `ban_list`; los mixes le escriben a la base, no a la API |
| Pruebas antes | API 762 de 762 y web 933 de 933 sobre `00de1267`, así que la API y la web se subieron con `--sin-pruebas`, para que el rato sin poder banear fuera corto |
| Respaldo | `20261201T200208Z` (`cmleague-respaldar`, VPS y R2) |
| Base `170` | Por SSH al contenedor, con `lock_timeout = 5s`. Quedaron `ban_create(uuid, text, text, text, timestamptz)` y `ban_update(uuid, text, text, timestamptz, boolean)`; `ban_list` con los 45 baneos, ninguno con código |
| API | `desplegar.sh api --sin-pruebas` → `00de126748da`, `/api/health` bien (20:07). Las tres páginas nuevas del manual en `/srv/cmleague/api/current/manual/` |
| Web | `desplegar.sh web --sin-pruebas` → `00de126748da` |
| Después | `GET /api/v1/bans` devuelve `reason_code` y `description` (en `null` en los viejos). `cmleague-api` y `cmleague-mm` activos; la misma sala en vivo y los 5 en la cola |

Entre la base (20:05) y la web (20:08) no se pudo banear desde la web: primero la API vieja con la base nueva y después la web vieja con la API nueva. No se creó ningún baneo en ese rato (siguieron siendo 45); si alguien lo intentó, le dio error y no quedó nada a medias.

### Los pasos, como estaban planeados

En este orden: la base primero, porque la API nueva llama a `ban_create` con la firma nueva (y la vieja deja de existir).

1. ~~Probar el replanteo en la base local y contra producción con `rollback`~~ **Hecho el 2026-12-01** (ver Pruebas).
2. Regenerar los tipos y compararlos con lo escrito a mano: `pnpm db:types` (backend) y, con la API levantada, `pnpm gen:api` (frontend). Hace falta una base local con todos los replanteos (la copia del 2026-11-20 no los tiene: refrescarla con `copia-produccion.sh` o hacerlo después del despliegue). Si difieren, quedarse con lo generado.
3. Aplicar `170_motivos_de_baneo.sql` en producción (VPS, por el túnel de `PG_*`).
4. Desplegar la API y la web juntas: entre el paso 3 y este, la API vieja llama a `ban_create(p_player, p_steam, p_reason, p_expires)`, que ya no existe, y nadie puede banear desde la web. Conviene hacer 3 y 4 seguidos.

El plugin no cambia: `csstv_ban_add` (el `!ban` del juego) sigue igual.

## Pruebas

### Base (2026-12-01, copia local de producción del 2026-11-20)

La copia local llega hasta el replanteo ~146 (los del anticheat, del `156` al `168`, a medias), así que se aplicaron solo el `147` (del que depende el `170`) y el `170`, en **una sola transacción terminada en `rollback`**, como `supabase_admin` (el `147` y otros lo piden):

```bash
{ echo '\set ON_ERROR_STOP 1'; echo 'begin;';
  for f in supabase/replanteo/147_*.sql supabase/replanteo/170_*.sql; do grep -viE '^\s*(begin|commit);\s*$' "$f"; done;
  cat docs/bitacora/2026-12-01-reglas-de-moderacion/pruebas/prueba_170.sql; echo 'rollback;'; } \
  | docker exec -i supabase_db_v34frag-api psql -U supabase_admin -d postgres -q
```

- `prueba_170.sql`: **11 de 11** (los dos helpers, las validaciones de `ban_create`, el reemplazo del activo, los cambios de `ban_update` con la descripción en blanco, un baneo viejo intacto y `ban_list`).
- La inversa, igual (`147` + `170` + inversa): `bans.reason_code` desaparece, vuelve `ban_create(uuid, text, text, timestamptz)` y `ban_list` lee los 19 baneos.
- Después del `rollback`, la copia sigue igual (sin `reason_code`, 19 baneos).

### Base de producción, con `rollback` (2026-12-01)

Por el túnel de `PG_*` (la SSH de Git Bash no encuentra la llave; la de Windows, `C:\Windows\System32\OpenSSH\ssh.exe`, sí). Producción tenía el `147` y el `169`, no el `170`; 45 baneos (11 activos) y 2 mixes en vivo. Por eso:

- La prueba elige un jugador que no esté en ninguna sala ni en la cola (el baneo dispara `bans_mm_kick`; `mm_ban_kick` no hace nada fuera de la base, así que el `rollback` lo deshace todo).
- `set local lock_timeout = '3s'`, para que el `alter table bans` no deje esperando a los servidores.

Resultados:

- `170` + `prueba_170.sql`: **11 de 11**.
- `170` + inversa: `reason_code` desaparece, vuelve la `ban_create` vieja y `ban_list` lee los 45.
- Después de cada una, producción sigue igual: sin `reason_code`, 45 baneos, `ban_create(uuid, text, text, timestamptz)`.

### Backend

`pnpm test`: 762 de 762. `pnpm typecheck` sin errores. `pnpm build`: el manual compila con las tres páginas nuevas y sus links.

### Frontend

`pnpm test`: 155 archivos, todos en verde (la corrida completa se hizo antes de sumar las dos pruebas del recomendado; `BanDialog.test.tsx` corre 5 de 5 después). `pnpm typecheck` y `pnpm lint` sin errores.

### En el navegador

Sin probar: hace falta la base local.

## En qué se apartó del plan

- **Columna `description` en la base.** El plan decía que la API componía `reason`. Se guardan las dos cosas por separado y la base compone `reason` (`ban_compose_reason`), para poder editar la descripción sin partir el texto y para que la regla esté en un solo lugar.
- **El link del recomendado va siempre a `soporte/reglas-de-moderacion`.** El plan lo mandaba a la del moderador para los moderadores, pero esa página solo tiene las reglas internas; los tiempos están en la del soporte, que el moderador también ve.
- **Las páginas `banear-jugador.md` del soporte y del moderador** también se actualizaron (los pasos del motivo), además de las tres nuevas.
- **Tipos regenerados a mano** (`db/types.ts` y `schema.d.ts`), porque sin Docker no se pudo correr `pnpm db:types` ni `pnpm gen:api`.
- **Sin prueba de que los catálogos coinciden.** El plan proponía una prueba que comparara la lista del backend con la del frontend. No se hizo: los dos están en proyectos distintos, sin código compartido. Queda anotado en los dos archivos que tienen que coincidir con `ban_reason_label()`.

## Cómo revertir

1. Web y API: revertir el commit.
2. Base: `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/170_motivos_de_baneo.sql`. Aborta si ya hay baneos con `reason_code` o `description`: antes de correrla, pasar esos baneos a texto libre (`update bans set reason_code = null, description = null where …`; `reason` ya tiene el texto compuesto, así que no se pierde lo que ve el jugador).
