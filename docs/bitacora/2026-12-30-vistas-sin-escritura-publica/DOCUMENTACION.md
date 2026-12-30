# Nadie escribe en los servidores por una vista pública: documentación

## Qué hace

Sin sesión, por la dirección pública de la base, se podía cambiar el nombre, el modo, la región, el juego y la visibilidad de cualquier servidor a través de `game_servers_public`. El replanteo `204` deja esa vista y `admin_demo_worker_list` solo para leer.

No se podía cambiar la dirección de un servidor ni borrar los que tienen partidas. Por `admin_demo_worker_list` solo un admin alcanzaba alguna fila.

## Permisos

| Rol | Leer | Escribir |
|---|---|---|
| `anon` y `authenticated` | Sí | No |
| `service_role` (la API) | Sí | Sí |

## Para no repetirlo

Supabase da escritura a `anon` y `authenticated` sobre todo lo que se crea en `public`. En una tabla la frena la RLS, pero en una vista simple sin `security_invoker` no la frena nada. Al crear una vista así hay que quitarles la escritura. El control del final del `204` sirve para buscar las que falten.

## Qué cambia para cada rol

Nada para los usuarios. Administrar servidores va por la API, no por estas vistas.

## Términos y privacidad

Sin cambios.

## Dónde está cada cosa

| Qué | Archivo / ubicación |
|---|---|
| Arreglo | `supabase/replanteo/204_vistas_sin_escritura_publica.sql` |
| Inversa | `docs/bitacora/2026-10-14-replanteo-modelo-datos/reversas/204_vistas_sin_escritura_publica.sql` |
| Prueba por rol | `pruebas/prueba_204.sql` |
