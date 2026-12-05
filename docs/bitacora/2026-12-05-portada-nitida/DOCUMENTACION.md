# Portada más nítida y tamaño recomendado: documentación

## Qué hace

Las imágenes que se recortan en la web (portada, avatar, logo de equipo, banner de torneo, imagen del inicio de sesión) ahora se achican con el suavizado alto del navegador. Antes usaban el bajo, que es el que viene por defecto, y las fotos grandes quedaban con los bordes serruchados.

En Mi perfil, al lado de "Portada y cosméticos", hay una **i** que indica el tamaño recomendado de la portada: 2400×800 px o más grande. Si es más chica, se agranda y se ve borrosa.

```mermaid
flowchart LR
  A[Foto original] --> B[Encuadre] --> C[Canvas 2400×800<br/>imageSmoothingQuality high] --> D[JPEG 0,9 → 0,6 hasta ≤ 1 MB]
```

## Por qué no se subió el límite de 1 MB

`cropImage` empieza con calidad 0,9 y solo la baja si pasa de 1 MB, algo que a 2400×800 casi nunca ocurre. El pixelado venía del achicado, no de la compresión.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Portadas y avatares más nítidos al subirlos de nuevo; tamaño recomendado en la **i** | `jugador/tienda-y-cosmeticos.md` |

## Términos y privacidad

Sin cambios.

## Dónde está cada cosa

| Qué | Archivo |
|---|---|
| Recorte y suavizado | `web/frontend/src/lib/image.ts` |
| Tarjeta de la portada | `web/frontend/src/features/shop/CoverCard.tsx` |
