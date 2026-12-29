# El baneo en el perfil y banear desde ahí: guía

## Estado

En producción desde el 2026-12-29 (commit `4a40e580`). Solo web: no toca la base ni la API.

## Archivos

| Archivo | Cambio |
|---|---|
| `web/frontend/src/features/player/components/BanNotice.tsx` | El aviso y el botón |
| `web/frontend/src/features/player/pages/PlayerProfile.tsx` | Los muestra |
| `web/frontend/src/features/player/api/queries.ts` | `activeBansOptions`, bajo `["player"]`: se refresca al banear, cambiar o levantar |
| `web/frontend/src/features/admin/bans/lib/bans.ts` | `publicBanReason` |
| `TermsPage.tsx`, `terms/*.html`, `legal/lib/meta.ts` | Términos |

## Pruebas

- `PlayerProfile.test.tsx`: qué dice el aviso, que no publica la nota ni quién baneó, y la ventana de cada rol.
- En el navegador, contra la copia local: un usuario ve el aviso de un baneado sin el texto viejo; `user` y `organizer` no ven el botón; soporte solo ve minutos y admin ve Permanente; un moderador baneó desde el perfil y el aviso apareció solo.

## En qué se apartó del plan

El plan decía mostrar el texto de "Otros" y de los baneos viejos. Al ver los reales, no se muestra.

## Para tener en cuenta

`GET /players/{id}/bans` es pública desde antes y devuelve también la descripción y quién baneó. La web no lo muestra, pero quien llame a la API lo ve.
