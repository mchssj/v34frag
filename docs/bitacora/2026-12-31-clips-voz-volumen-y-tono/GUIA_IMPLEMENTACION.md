# El volumen y el tono de las voces en los clips automáticos: guía de implementación

## Estado

Hecho y probado sin el juego en la PC de Daniel el 2026-12-31, commiteado en `main` ese día. Falta que Daniel lo escuche y llevarlo al portátil.

## Archivos

| Archivo | Cambio |
|---|---|
| `render/voces.py` | `SR` pasa a 44.100 (Opus se decodifica con `OPUS_SR`). `level_gain` reemplaza a la ganancia fija `GAIN`. `track` escribe PCM float de 32 bits en vez de un `.wav` |
| `render/render_clip.py` | `ffmpeg_segment` lee ese formato y limita también cuando solo hay voces |

## Despliegue

1. Commit y push a `main`.
2. `git pull` en el portátil, con la tarea "CMLeague clips" sin una corrida a mitad. No hay claves nuevas en `config.json`.
3. Los clips ya publicados quedan como están; para corregir uno hay que reprocesarlo mientras exista su demo.

## Pruebas

- **El tono, contra ClientMod:** la voz de la demo `srv1-20261113T211038-37da` comparada con el audio de `prueba_lephy_r26_4k_v2.mp4`, donde la reprodujo el juego. A 44,1 kHz la onda coincide hasta 0,99; a 48 kHz, 0,52 como mucho.
- **El corrimiento** (`pruebas/corrimiento.js`): entre 264 y 308 ms en los cuatro tramos. Los 280 ms de `voice_delay` siguen bien.
- **El volumen**, con el 4k de spr en cbble (3 tramos):

| Audio | Antes | Ahora |
|---|---|---|
| Voces solas | -35,1 LUFS | -18,3 LUFS |
| Sonido del juego | -19,2 LUFS | igual |
| Mezcla | -19,0 LUFS | -17,2 LUFS |

- **`pruebas/probar_voces.py`:** el emparejado con tonos de -38 a -4 dBFS, y `encode` con juego y voces, solo voces y solo juego. Bien.
- **Para escuchar:** `D:\CMLeague_Render\videos\prueba_voces_nuevas_cbble_spr.mp4`, contra `prueba_v34_voces_cbble_spr.mp4` de la misma carpeta (la mezcla anterior). El sonido del juego de la nueva sale de restarle las voces a la anterior.
- **Sin probar:** una grabación nueva con el juego, y el portátil.

## En qué se apartó del plan

En nada.

## Cómo revertir

Revertir el commit y `git pull` en el portátil.
