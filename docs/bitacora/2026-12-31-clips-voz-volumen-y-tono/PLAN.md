# Plan: el volumen y el tono de las voces en los clips automáticos

> Planeación original. Estado: **pedido por Daniel (2026-12-31)**: "en los clips automáticos se escucha muy baja la voz (incluso en algunos casos han dicho que se les 'agudiza' la voz)".

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Alcance | Solo los clips que graba el render con `"client": "v34"`, donde las voces las mezcla `render/voces.py`. Los del launcher y los grabados con ClientMod no cambian |
| Volumen | Hoy todas las voces llevan la misma ganancia (0,4), y el volumen de los micrófonos va de -11 a -41 dBFS según el jugador. Cada jugador se lleva al mismo volumen, medido con lo último que habló hasta el final del tramo |
| Tono | ClientMod captura a 44,1 kHz y le pasa las muestras a Opus como si fueran de 48 kHz. Se reproducían a 48 kHz: un 8,8 % más agudas y rápidas. Se reproducen a 44,1 kHz |
| Corrimiento | Los 280 ms se midieron con la velocidad equivocada: se vuelven a medir contra un clip de ClientMod |
| Saturación | Las voces pasan a FFmpeg en coma flotante, para que el limitador de la mezcla sea el único que recorta |

## 1. El flujo completo

```mermaid
flowchart LR
    A[Voz de cada jugador en la demo] --> B[Decodificar y leer a 44,1 kHz]
    B --> C[Medir su volumen y emparejarlo]
    C --> D[Sumar a los demás]
    D --> E[Mezclar con el juego y limitar]
```

## 2. Orden de implementación

1. `render/voces.py` y el formato de las voces en `render/render_clip.py`.
2. Medir el corrimiento y comparar la mezcla con la de antes, en demos reales.
3. Documentación, `docs/PENDIENTES.md` y changelog.
4. `git pull` en el portátil (Daniel).
