# La cámara del clip con un jugador que se reconecta al empezar la ronda: guía de implementación

## Estado

Hecho y probado sin el juego el 2026-12-26 en la PC de Daniel. Commiteado en `main`. Falta llevarlo al portátil y reprocesar el clip.

## Cómo se encontró

El ACE de "キラー nachyz" (`a2bec807`, `srv1-20261226T025033-ffba`, mirage_rc1, ronda 13) salió con la cámara en un compañero desde la segunda kill.

- En la demo, `rbkkk` (lugar 7; nachyz es el 9 y el 8 ya estaba muerto) se desconectó en la ronda 12 y volvió al CT 5,65 s después del `round_start` de la 13. No mató ni murió en esa ronda.
- El render mandó `spec_player "Frag"` (o `"Mww"`) y un `spec_next`, que se detuvo en `rbkkk`. En la primera kill el ancla era PELUDITO (lugar 8), todavía vivo, y por eso salió bien.
- El video lo confirma: las 5 kills son con AWP y desde la segunda se ve una AK o un cuchillo. Después de la cuarta, el juego muestra "Mww: 1 vs 2".

## Archivos

| Archivo | Cambio |
|---|---|
| `render/leer_demo.py` | `JOIN_SECONDS` y `_spawned`, y `_round_at` cuenta como vivo al que aparece con la ronda empezada |
| `pruebas/reconectado.py` | Casos armados a mano, sin demo |
| `pruebas/entradas_tarde.py` | Los que entran con la ronda empezada en demos reales, y si `alive_at` los ve vivos |

## Despliegue (pendiente)

1. Commit en `main` (hecho el 2026-12-26) y `git pull` en el portátil, con la tarea "CMLeague clips" sin una corrida a mitad.
2. Reprocesar el clip `a2bec807` desde Administración › Clips.
3. Ver el video nuevo antes de aprobarlo. El malo ya se publicó en Discord.

## Pruebas

- `python pruebas/reconectado.py`: OK. Con el código anterior falla en "el que se reconecta al principio está vivo".
- `python pruebas/entradas_tarde.py <demos>`, con 24 partidas del 2026-12-20 al 2026-12-26: 19 entradas con la ronda empezada. Los 7 que mataron o murieron antes del fin de la ronda salen vivos (entraron entre los 8,4 s y los 43,0 s).
- Los comandos de la cámara de todos los clips grabados de esas 24 partidas (520 tramos), antes y después: solo cambian los 4 tramos rotos del ACE, que ahora van con `spec_player "rbkkk"` y un `spec_next`. Ninguno falla.
- **No se probó con el juego:** no se volvió a grabar el clip.

## En qué se apartó del plan

- **La ventana de 35 s no alcanzaba.** En las demos, `neonnn.` entró a los 37,7 s (`srv1-20261222T020034-91b8`) y `tam` a los 43,0 s (`srv3-20261223T171237-ba45`), y los dos jugaron la ronda. Lo más probable es una pausa, que alarga el congelamiento. Se sumó la segunda señal: matar o morir antes de la ronda siguiente.

## Cómo revertir

Revertir el commit y `git pull` en el portátil. No hay cambios en la base ni en los servidores.
