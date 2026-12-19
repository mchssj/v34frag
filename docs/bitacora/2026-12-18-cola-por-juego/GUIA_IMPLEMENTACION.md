# La cola de cada juego por separado: guía de implementación

## Estado

**Desplegado el 2026-12-19** (15:28 a 15:30 UTC): replanteos 190, 191 y 192 en la base de producción, API y web `30377928` desde `main`, 72 imágenes en el R2 y los plugins en el CS:GO #1 de MVZG. **CS:GO quedó deshabilitado**, sin avisar a nadie. Respaldo previo: `20261219T152343Z` (también en R2).

**"Buscando" solo en el juego de la cola (2026-12-19):** desplegado en la web el 2026-12-19. No toca la base ni la API.

## Despliegue

1. Base: `csgo_port/supabase/191_cola_por_juego.sql`, después del `190`.
2. Web. Con la base anterior sigue mostrando los totales, así que el orden no rompe nada.

No toca la API ni los servidores.

## Pruebas

- `pruebas/prueba_191.sql` (termina en `rollback`): 12 comprobaciones correctas. La ida y vuelta con la inversa deja las funciones y los permisos idénticos.
- Web: pruebas de matchmaking, Inicio y la barra (191), tipos y lint.

## Cómo revertir

Base: `csgo_port/supabase/reversas/191_cola_por_juego.sql`, antes que la inversa del `190`. No se pierden datos.
