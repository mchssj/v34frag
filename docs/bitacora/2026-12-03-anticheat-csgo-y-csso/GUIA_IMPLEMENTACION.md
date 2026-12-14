# El anticheat en CS:GO y CSSO: guía de implementación

## Estado

Probado el 2026-12-04 en una copia local de la base, en una copia de `web/` y con el agente en esta PC. **Sin aplicar ni desplegar:** va después del 178, que espera el visto bueno de Daniel.

## Archivos

| Archivo | Cambio |
|---|---|
| `csgo_port/agent/agente_0.7.3_juegos.patch` | Agente 0.7.3: `core.h`, `evidence.cpp`, `main.cpp` |
| `csgo_port/supabase/181_anticheat_juegos.sql` | Nuevo: replanteo 181 |
| `csgo_port/supabase/reversas/181_anticheat_juegos.sql` | Nuevo: su inversa |
| `csgo_port/web/181_anticheat_juegos.patch` | `schemas/anticheat.ts`, `db/types.ts`, `api/schema.d.ts` y la prueba `anticheat-heartbeat.test.ts` |
| `csgo_port/scripting/cml_anticheat_bridge.sp`, `csso_port/scripting/cml_anticheat_bridge.sp` y sus `.smx` | Bridge 1.4.1-juegos |
| `csgo_port/pruebas/prueba_181.sql`, `pruebas/c181.sh`, `pruebas/salida_prueba_171.txt` | La prueba de la base |

## Despliegue (no hecho)

Después del 178 y en este orden, cuando Daniel apruebe:

1. **Base:** `csgo_port/supabase/181_anticheat_juegos.sql`.
2. **API:** `git apply csgo_port/web/181_anticheat_juegos.patch` (después de `178_juegos.patch`).
3. **Agente:** aplicar el parche en `agent/`, compilar con `agent/build.bat` (64 y 32 bits) y publicarlo como siempre (`url`, `sha256`, `url_x86`, `sha256_x86`). Cuando esté publicado, `agent_min_version` a `0.7.3`.
4. **Bridge 1.4.1-juegos** en los servidores de CS:GO y CSSO (hoy no hay ninguno), con cambio de mapa.
5. **El mismo commit:** la página del anticheat del manual, privacidad y el changelog con su número de versión.

## Pruebas

### Base (copia local `c181`, PostgreSQL 17)

`pruebas/c181.sh` arma la copia (178 y 181), hace la ida y vuelta con la inversa (**idéntica**) y corre `csgo_port/pruebas/prueba_181.sql`. Todo dio lo esperado (`pruebas/salida_prueba_171.txt`):

| Lo abierto | Servidor CS:GO | v34 | CSSO |
|---|---|---|---|
| CS:GO | ok | `game_not_seen` | `game_not_seen` |
| CSSO | `game_not_seen` | `game_not_seen` | ok |
| ClientMod y hl2.exe | `game_not_seen` | `hl2_detected` | `game_not_seen` |
| CS:GO con hl2.exe y el EAC prendidos | ok | `hl2_detected` | — |
| Agente viejo (sin `csgo` ni `csso`) con ClientMod | `game_not_seen` | ok | — |

### Agente (esta PC, `CMLeagueAC_test.exe --detect`)

- Con CS:GO legacy abierto de verdad: `csgo=1`, `exe=csgo.exe` y la carpeta del juego.
- Con un `csgo.exe` falso (un `ping.exe` renombrado, sin carpeta `csgo\`) abierto al mismo tiempo: el agente lo ignora y se queda con el CS:GO de verdad.

### API (copia de `web/`)

`tsc` y todas las pruebas unitarias (57 archivos), con una nueva: el latido con `game.csgo` y `game.csso` llega igual a `ac_heartbeat`.

### Sin probar

- CSSO real: está instalado en esta PC (en la carpeta de Counter-Strike Source), pero no se probó: con CS:GO abierto el agente toma el primer juego que encuentra, y CS:GO estaba abierto. Hay que repetirlo con CS:GO cerrado y CSSO abierto.
- El Bridge 1.4.1-juegos contra una API con el 181, en un servidor de CS:GO o CSSO.

## Cómo revertir

1. Volver al Bridge anterior en los servidores de CS:GO y CSSO, y `agent_min_version` a la de antes.
2. Revertir el commit del parche 181 de la API.
3. En la base, `csgo_port/supabase/reversas/181_anticheat_juegos.sql`.
