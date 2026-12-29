# Clips favoritos: guía

## Estado

Hecho y probado en local, con el `200` aplicado en la copia local. **Sin desplegar.**

## Despliegue

1. **Base**, con respaldo y `lock_timeout`: `200` y `201` (independientes entre sí).
2. **API** y después **web**, en la misma tanda: la web nueva lee `favorites` de `GET /me/clips`.

## Pruebas (2026-12-29)

- **Base:** ida y vuelta con la inversa.
- **API local con datos reales:** un VIP marca un clip suyo (204) y uno ajeno (404); sin VIP, marcar da 403 y sacar 204; sin sesión, 401; otra cuenta no ve los favoritos.
- **Navegador:** marcar, recargar, filtrar y sacar, con una cuenta de 325 clips, en escritorio y celular.
- Pruebas unitarias de la API y de la web.

**Error encontrado y corregido:** `GET /me/clips` pedía hasta 200 clips con los ids en la URL, al borde del largo que acepta la base. Con uno más respondía 500. `featuredItems` ahora pide de a 100.

## En qué se apartó del plan

Nada.

## Cómo revertir

API y web anteriores, y la inversa del `200`, que borra los favoritos marcados.
