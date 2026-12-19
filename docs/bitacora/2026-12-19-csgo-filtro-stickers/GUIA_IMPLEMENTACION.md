# Filtro de stickers: guía de implementación

**Estado (2026-12-19): en producción, versión `17095f7f9638`.**

| Archivo | Cambio |
|---|---|
| `csgo_port/supabase/198_colecciones_stickers.sql` y su reversa | La colección de los 6945 stickers |
| `csgo_port/skins/catalogo.mjs` | La calcula |
| `web/backend/src/lib/sticker-collections.ts` | Nombres y orden |
| `web/backend/src/routes/shop-csgo.ts`, `schemas/skins.ts` | `collection`, `signed` y `collections` |
| `web/frontend/src/features/shop/CsgoPanel.tsx`, `csgo.ts` | Los selectores |

## Pruebas

- El `198` deja los 6945 con colección, todas con nombre en la API. Su inversa devuelve la base a como estaba.
- API: los filtros y los conteos, con pruebas y contra la base local.
- Web: elegir torneo, autógrafos y cápsula, y quitar el filtro.

## Despliegue

1. Replanteo `198`, primero en ensayo.
2. API, **antes** que la web: la web nueva necesita `collections`.
3. Web.

**Vuelta atrás:** web y API anteriores; después, la reversa del `198`.
