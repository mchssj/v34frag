# Filtros de clips y la estrella en la ficha pública: guía

## Estado

**En producción desde el 2026-12-30** (web `4185210a`, antes `8df1f3c5`). Falta publicar el changelog.

## Despliegue

Solo la web (`deploy/vps/desplegar.sh web`). Sin base, API ni servidores.

## Pruebas (2026-12-30)

- Pruebas de `ClipsSection` y `PlayerProfile`: filtros combinados, quitar filtros, y la estrella solo para el dueño.
- **Navegador**, web local con los datos públicos de producción (solo lectura) y la sesión simulada: ficha propia y Mi perfil en 1366 y 390 px, y la ficha vista por otro jugador.

**No se probó** guardar un favorito desde la ficha contra una API real: usa el mismo pedido que Mi perfil, ya en producción.

## Cómo revertir

Volver a la web anterior.
