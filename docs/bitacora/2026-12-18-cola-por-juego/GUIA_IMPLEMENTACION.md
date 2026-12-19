# La cola de cada juego por separado: guía de implementación

## Estado

Implementado y probado **en local** el 2026-12-18 (rama `feat/steam-csgo`). Sin commit ni despliegue.

## Despliegue

1. Base: `csgo_port/supabase/191_cola_por_juego.sql`, después del `190`.
2. Web. Con la base anterior sigue mostrando los totales, así que el orden no rompe nada.

No toca la API ni los servidores.

## Pruebas

- `pruebas/prueba_191.sql` (termina en `rollback`): 12 comprobaciones correctas. La ida y vuelta con la inversa deja las funciones y los permisos idénticos.
- Web: pruebas de matchmaking, Inicio y la barra (191), tipos y lint.

## Cómo revertir

Base: `csgo_port/supabase/reversas/191_cola_por_juego.sql`, antes que la inversa del `190`. No se pierden datos.
