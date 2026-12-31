# Paginador en "Lo que tienes puesto": guía

## Estado

**En producción desde el 2026-12-31** (web `4463b8586545`, antes `6f53afd2eadf`). Falta publicar el changelog.

## Archivos

- `web/frontend/src/features/shop/CsgoParts.tsx`: `paged` en `LoadoutShowcase`.
- `web/frontend/src/features/player/components/tabs/CsgoInventoryTab.tsx`: 10 por página.
- `CsgoInventoryTab.test.tsx`: prueba con 12 artículos.
- `docs/manual/jugador/jugar-en-csgo.md`.

## Despliegue

Solo la web (`deploy/vps/desplegar.sh web`), desde un árbol limpio.

## Pruebas (2026-12-31)

Tipos, lint, formato y toda la suite del frontend (1032). Falta verlo en el navegador.

## Cómo revertir

Volver a la web anterior.

## En qué se apartó del plan

En nada.
