# Plan: portada más nítida y tamaño recomendado

> Planeación original. Estado: **aprobada** (pedido de Daniel, 2026-12-05).

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Subir el límite de 1 MB | No. A 2400×800 un JPEG con calidad 0,9 casi nunca pasa de 1 MB, así que el límite casi nunca baja la calidad. Subirlo además obliga a cambiar el bucket y la API. |
| Causa del pixelado | El canvas que recorta la imagen usa `imageSmoothingQuality` `"low"` (el valor por defecto). Al achicar una foto grande, los bordes quedan serruchados. Se pasa a `"high"` en `cropImage`, y eso también mejora el avatar, el logo y el banner. |
| Imagen chica o con mucho zoom | Se agranda hasta 2400×800 y se ve borrosa. No se bloquea: se avisa con una `InfoTip`. |
| Dónde avisar | Una `InfoTip` al lado de "Portada y cosméticos" en Mi perfil, porque los jugadores siempre preguntan el tamaño. |

## 1. El flujo completo

```mermaid
flowchart LR
  A[Elige imagen] --> B[Encuadra 3:1] --> C[cropImage a 2400×800<br/>suavizado alto] --> D[JPEG ≤ 1 MB] --> E[API /me/cover]
```

## 2. Web

- `src/lib/image.ts`: `ctx.imageSmoothingQuality = "high"`.
- `src/features/shop/CoverCard.tsx`: `InfoTip` con el tamaño recomendado.

## 3. Requisitos antes de empezar

Ninguno.

## 4. Orden de implementación

1. Los dos cambios de la web.
2. El manual (`jugador/tienda-y-cosmeticos.md`).
3. La documentación y el changelog.
