# Plan: la web se traba al terminar una partida

> Planeación original. Estado: **aprobada** por Daniel (2026-12-29) para preparar los puntos 1 a 4, sin desplegar.

## El problema, medido en producción

En los 37 finales de sala del 2026-12-26 al 2026-12-29, los pedidos pasan de unos 50 a 220-400 cada 10 segundos y el 10 % más lento pasa de 0,5 a 7,5 s. `GET /players/{id}` da 503 en 294 de 714 pedidos del primer minuto. La carga del VPS llegó a 10,6 con 3 núcleos. Es CPU de la base, no disco.

Lo del 2026-11-22 (el ranking de clips) ya no aparece entre lo más pesado.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Alcance | Consultas de la base (replanteo `202`) y las fotos de los destacados (API y web). Mismas respuestas que hoy |
| Más CPU en el VPS | No por ahora: en la simulación, el doble de CPU mejora menos que estos cambios |
| Estadísticas de la sala una sola vez, caché en la API | Quedan para después de medir en producción |
| Índices | Uno, para el tiempo estimado de la cola. Otro por usuario se descartó: esa consulta ya tarda 0,1 ms |

## 1. El flujo completo

```mermaid
flowchart LR
  F[Termina la partida] --> V[Los 10 vuelven a la web]
  V --> P[Perfiles: clutches 1,1 s]
  V --> S[Sala: 10 tarjetas por persona]
  V --> L[Listas: permiso por partida]
  P & S & L --> C[CPU al tope y conexiones ocupadas]
  C --> T[Todo lo demás espera]
```

## 2. Base de datos: replanteo `202`

1. `player_clutches_by_game`: parte de los SteamID de la ficha, en vez de buscar el dueño de cada clip. CS:GO sigue por `interno.steam_owner_in`, porque sus cuentas de Steam no son públicas.
2. `mm_player_card`: lee el historial del jugador una vez y saca de ahí la racha, el mapa favorito, la tendencia y los promedios. `mm_meetings` y `mm_player_elo` van directo a las tablas. En un empate, el mapa favorito se decide por nombre (hoy no está definido).
3. Política `partidas: ver`: los torneos visibles se calculan una vez por consulta, con la política de `events`, que tiene la misma regla que `event_visible`.
4. Índice `mm_queue_log_espera` para el tiempo estimado de la cola.

## 3. API y web: las fotos de los destacados

La página de una partida terminada pide hasta 5 perfiles completos para mostrar fotos. `GET /matches/{id}` suma `photo_url` a cada jugador, con la misma regla de privacidad del perfil, y la web deja de pedir los perfiles.

## 4. Requisitos antes de empezar

La Supabase local con el replanteo `198`. Ningún acceso de escritura a producción.

## 5. Orden de implementación

1. Replanteo `202` y su inversa.
2. Pruebas: mismos resultados, permisos por rol e inversa, en una transacción con rollback.
3. API y web, con sus pruebas.
4. Documentación, pendientes y changelog.
5. Despliegue, cuando Daniel lo pida: base, API y web, en ese orden.
