# Portada más nítida y tamaño recomendado: guía de implementación

## Estado

Hecho el 2026-12-05. Sin commit ni desplegar.

## Archivos

| Archivo | Cambio |
|---|---|
| `web/frontend/src/lib/image.ts` | `imageSmoothingQuality = "high"` en `cropImage` |
| `web/frontend/src/features/shop/CoverCard.tsx` | `InfoTip` con el tamaño recomendado |
| `docs/manual/jugador/tienda-y-cosmeticos.md` | Tamaño recomendado de la portada |

## Despliegue

Solo la web, desde `main` (también va en `feat/frontend-fase-1`). No toca la API, la base ni los servidores.

## Pruebas

- `pnpm typecheck`: sin errores.
- `vitest run src/features/shop`: 51 de 51.
- No se probó a mano en el navegador comparando una portada antes y después.

## En qué se apartó del plan

En nada.

## Cómo revertir

Revertir el commit. Las portadas ya subidas no cambian.
