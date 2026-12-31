# El volumen y el tono de las voces en los clips automáticos: documentación

## Qué hace

En los clips que graba el render con el CS:S v34 normal (`"client": "v34"`), las voces se sacan de la demo y se mezclan con el sonido del juego ([`2026-11-14-render-voces-opus`](../2026-11-14-render-voces-opus/)). Este cambio corrige dos cosas:

- **Se escuchaban muy bajas.** Todas llevaban la misma ganancia (0,4), sin importar el micrófono. Ahora cada jugador se lleva al mismo volumen, parecido al del juego.
- **Sonaban agudas.** Se reproducían un 8,8 % más rápido de lo que se grabaron (casi un semitono y medio). Ahora suenan con su tono real.

```mermaid
flowchart LR
    A[Voz de cada jugador en la demo] --> B[Decodificar con Opus]
    B --> C[Leer las muestras a 44,1 kHz]
    C --> D[Medir su volumen y llevarlo a -18 dBFS]
    D --> E[Sumar a los demás]
    E --> F[Mezclar con el juego y limitar]
```

## El volumen

| Regla | Valor (`render/voces.py`) | Por qué |
|---|---|---|
| Volumen de cada jugador | `LEVEL`, -18 dBFS mientras habla | En las demos medidas iba de -11 a -41 dBFS según el jugador |
| Con qué se mide | Lo del tramo y hasta `LEVEL_FRAMES` cuadros anteriores (unos 33 s hablados) | Una frase corta sola no alcanza para saber cómo es su micrófono |
| Qué cuenta como hablar | Los cuadros a menos de 20 dB de los más fuertes | Que las pausas no suban la ganancia |
| Tope | `MAX_GAIN`, +26 dB | Un micrófono casi en silencio no se vuelve puro ruido |

Dentro de lo que dice un jugador se respeta la diferencia entre hablar y gritar. Las voces pasan a FFmpeg en coma flotante y el limitador de la mezcla recorta los picos, también cuando el tramo no tiene sonido del juego.

## El tono

ClientMod captura el micrófono a 44,1 kHz y le pasa las muestras a Opus como si fueran de 48 kHz. Opus las devuelve igual, así que hay que reproducirlas a 44,1 kHz. Por eso en la demo llegan unos 92 cuadros por segundo y no 100. Afectaba a todos los jugadores.

## Qué cambia para cada rol

Nada que usar distinto: los clips automáticos nuevos se escuchan mejor. El manual no cambia.

## Términos y privacidad

Sin cambios: `/privacidad` ya dice que los clips incluyen el chat de voz de la jugada.

## Dónde está cada cosa

| Qué | Archivo |
|---|---|
| Decodificar, emparejar y sumar las voces | `render/voces.py` (`level_gain`, `track`) |
| La mezcla con el juego | `render/render_clip.py` (`ffmpeg_segment`, `encode`) |
| Pruebas | `pruebas/` |
