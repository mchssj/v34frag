# Auth conserva sus conexiones a la base: guía de implementación

## Estado

**En producción desde el 2026-12-31 (18:17 UTC)**. Falta medir una hora pico y publicar el changelog.

## Archivos

| Archivo | Cambio |
|---|---|
| `deploy/supabase/cmleague.yml` | Las dos variables del pool en `auth` |

## Despliegue (hecho)

Sin salas abiertas ni partidas en vivo:

1. Copia de lo anterior en `/srv/supabase/cmleague.yml.antes_pool`.
2. El archivo nuevo en `/srv/supabase/cmleague.yml`.
3. `sudo sb up -d --no-deps auth`. Quedó sano en 6 s; solo cambió ese contenedor.

No toca la API, la web ni los servidores de juego.

## Medición

Log de Caddy, sin el anticheat en la fila de la API. "Antes" son los minutos previos al cambio.

| | Antes: mitad y 10 % más lento | Después: mitad y 10 % más lento |
|---|---|---|
| `/auth/v1/user` | 0,142 y 0,622 s (75 pedidos) | 0,006 y 0,009 s (54) |
| Toda la API (`GET`) | 0,174 y 0,714 s (77) | 0,033 y 0,085 s (60) |
| `/api/v1/mixes` | 0,129 s (14) | 0,030 s (12) |
| `/api/v1/ranking/players` | 0,269 s (6) | 0,116 s (6) |

En los 5 minutos previos, `/auth/v1/user` daba 0,152 y 0,779 s (369 pedidos). Las conexiones nuevas a Postgres pasaron de unas 14 por segundo (medido el día anterior, con más tráfico) a menos de 1.

**Es una muestra de unos 2 minutos con poca gente**: falta confirmarla en una hora pico.

## Pruebas

- Validado antes en el VPS con `docker compose config`: solo cambiaba `auth`.
- Después: `/auth/v1/health` da 200, el login de una cuenta que no existe da 400, y los límites en 10 en el registro.
- Desde el cambio, ningún 5xx de la API ni errores en el registro de Auth.
- La persona que estaba en cola siguió en cola.
- **Sin probar:** un inicio de sesión real hecho a propósito, ni el cambio en un Auth de prueba (Docker local estaba apagado).

## En qué se apartó del plan

Se aplicó con una persona en cola: llevaba más de una hora y Daniel lo aprobó sin salas abiertas.

## Cómo revertir

En el VPS, sin salas abiertas:

```bash
sudo cp -p /srv/supabase/cmleague.yml.antes_pool /srv/supabase/cmleague.yml
sudo sb up -d --no-deps auth
```
