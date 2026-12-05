# Baneo automático por un cheat conocido: guía de implementación

## Estado

**Desplegado el 2026-12-05 (01:38 a 01:44 UTC):** base `174`, API `831b372b6fdc-local12050142` y web `831b372b6fdc-local12050144`, sin commit. Dr. Lemon quedó con su IP baneada. Falta verlo en el navegador, el commit y publicar el changelog.

## Archivos

| Archivo | Cambio |
|---|---|
| `supabase/replanteo/174_baneo_automatico_anticheat.sql` | Nuevo: `overlay_class` y `auto_ban` en `ac_signatures`, origen `anticheat` en `bans`, `ac_auto_ban`, `ac_flag_event` con clase y baneo, firmas de L Project |
| `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/174_baneo_automatico_anticheat.sql` | Nuevo: inversa |
| `docs/bitacora/2026-12-04-baneo-automatico-anticheat/pruebas/probar_174.sql` | Nuevo: la `174`, dos eventos falsos en la sesión de Dr. Lemon y la inversa, en una transacción con `rollback` |
| `web/backend/src/schemas/bans.ts` | `source` con `evasion` y `anticheat` |
| `web/frontend/src/api/schema.d.ts` | Los mismos tres `source` (a mano, igual a lo que genera `pnpm gen:api`) |
| `web/frontend/src/features/admin/bans/lib/bans.ts` | Origen "Anticheat" y "Evasión", por "CMLeague Anticheat" |
| `web/frontend/src/features/admin/bans/lib/bans.test.ts` | Casos de los dos orígenes |
| `web/frontend/src/features/admin/bans/components/BanPanel.tsx` | Origen y autor desde `banOrigin` |
| `web/frontend/src/features/admin/bans/lib/search.ts`, `pages/AdminBansPage.tsx` | Filtro por los dos orígenes |
| `web/frontend/src/features/legal/pages/TermsPage.tsx`, `terms/terminos.html` | El anticheat banea solo con un cheat conocido |
| `web/frontend/src/features/legal/pages/PrivacyPage.tsx`, `terms/privacidad.html` | La huella de la PC y la IP se usan para ese baneo |
| `docs/manual/admin/anticheat.md` | Sección "Baneo automático por un cheat conocido" |

## Despliegue (hecho el 2026-12-05)

| Paso | Resultado |
|---|---|
| Prueba | `probar_174.sql` como `supabase_admin` (`ssh ubuntu@$VPS_HOST "sudo docker exec -i supabase-db psql -X -U supabase_admin -d postgres" < …`), terminada en `rollback`: todo bien (ver Pruebas) |
| Respaldo | `sudo cmleague-respaldar` → `20261205T013321Z` con `base.dump` y `permisos.sql` completos. El `tar` de Storage se cortó ("file changed as we read it", la evidencia del anticheat): el script falló, avisó en #estado-web y **no** subió ese respaldo a R2 |
| Base `174` | 01:38:35 UTC, como `supabase_admin` con `lock_timeout = 5s`. Dos firmas con `auto_ban` |
| Dr. Lemon | Ya tenía, a mano (2026-12-05 00:47), su baneo permanente y su máquina baneada. `ac_auto_ban(sesión b6992e64…, evento 215516, firma por clase)` reusó ese baneo y le sumó la IP `2802:8013:…:c011`, permanente |
| API | Primero `desplegar.sh api` desde el árbol de trabajo (01:39:39): llevó los cambios sin commit del torneo con draft, que piden la `173` (sin aplicar), y el detalle de un torneo fallaba por `team_source`. Vuelta a `00de126748da-local12021320` a las 01:40:07. Después, desde un worktree limpio de `831b372b` con solo estos archivos: `831b372b6fdc-local12050142` (01:42); el detalle de un torneo responde 200 |
| Web | Desde el mismo worktree: `831b372b6fdc-local12050144` |
| Legales estáticos | `terms/*.html` quedan en el repo |

## Pruebas

### Base

Por el túnel de `PG_*` no se puede (`must be owner of table ac_signatures`). Como `supabase_admin`, con `rollback`: con los baneos de Dr. Lemon levantados dentro de la transacción, un overlay renombrado con otro hash (lo atrapa la clase) y un handle con el hash dieron **un** baneo `anticheat` permanente ("Cheats confirmados: Proceso malicioso detectado por CMLeague Anticheat: otro nombre.exe (…)"), la máquina, la IP con `infinity`, **una** acción `auto_ban` y las marcas `signature_class` y `signature`. Con el baneo manual activo, `ac_auto_ban` lo reusa (`new_ban = false`). La inversa deja la base sin `ac_auto_ban`.

### Backend

`pnpm typecheck` sin errores.

### Frontend

`tsc --noEmit` sin errores, `eslint` de `features/admin/bans` sin avisos y `vitest` de `features/admin/bans`: 27 de 27. No se probó en el navegador.

## En qué se apartó del plan

- La web también muestra el origen `evasion` (de la `158`), que existía en la base y se veía como "Web".
- `probar_174.sql` levanta, dentro de la transacción, los baneos manuales de Dr. Lemon: con ellos activos no se veía el camino completo.

## Incidentes durante las pruebas

- **API con el torneo con draft (01:39:39 a 01:40:07 UTC):** `desplegar.sh` sube el árbol de trabajo, que tenía cambios sin commit de otro requerimiento que piden la `173`. Se volvió a la versión anterior en 28 s y se desplegó desde un worktree limpio. Desplegar siempre desde un árbol sin cambios ajenos.
- **Respaldo fallido:** ver Despliegue. El automático de las 09:00 UTC sigue igual.

## Cómo revertir

1. Levantar los baneos con origen **Anticheat** que no correspondan (Baneos) y sus máquinas (evidencia de la sesión).
2. Cambiar a `web` los `source = 'anticheat'` que queden y aplicar la inversa como `supabase_admin`.
3. Revertir el commit de la API y la web.
