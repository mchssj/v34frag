# La cámara del clip con un jugador que se reconecta al empezar la ronda: documentación

## Qué hace

Cuando el nombre del jugador de un clip no se puede escribir en la consola ("キラー nachyz"), el render sigue a otro jugador y pasa con `spec_next` hasta llegar a él. Para saber cuántos pasos dar, `render/leer_demo.py` calcula quién está vivo.

Ese cálculo daba por muerto a todo el que entraba a un equipo con la ronda empezada, aunque hubiera aparecido. El `spec_next` se detenía en él y el clip salía con su cámara. Ahora se cuenta como vivo a quien aparece en la ronda.

```mermaid
flowchart TD
    A[Entra a T o CT con la ronda empezada] --> B{¿Viene de fuera de T y CT?}
    B -- no --> X[Muerto en esta ronda]
    B -- sí --> C{¿Entró en los primeros 35 s?}
    C -- sí --> V[Vivo hasta que muera]
    C -- no --> E{¿Mata o muere antes de la ronda siguiente?}
    E -- sí --> V
    E -- no --> X
```

## Las reglas

- **35 s** (`JOIN_SECONDS`): `mp_freezetime 15` de `live.cfg` más los 20 s en que el juego todavía deja aparecer. Si cambia `mp_freezetime`, hay que cambiar esta constante.
- **Matar o morir:** una pausa alarga el congelamiento y la demo no trae el evento de su fin, así que se puede aparecer después de los 35 s. Si mata o muere antes de la ronda siguiente, estaba vivo.
- **Cambiar entre T y CT** con la ronda empezada sigue contando como muerto.
- **Límite conocido:** con una pausa, el que entra después de los 35 s y no mata ni muere cuenta como muerto, y la cámara podría volver a quedarse en él. Para resolverlo hay que leer `m_bFreezePeriod` de las entidades de la demo, que el lector no decodifica.

Solo afecta a los clips de jugadores con nombre que no se puede escribir. Los demás van con `spec_player "<nombre>"`.

## Qué cambia para cada rol

Nada para los usuarios.

## Términos y privacidad

Sin cambios.

## Dónde está cada cosa

| Qué | Archivo |
|---|---|
| Quién aparece en la ronda | `render/leer_demo.py`, `_spawned` y `JOIN_SECONDS` |
| Quién juega la ronda y quién está vivo | `render/leer_demo.py`, `_round_at` (la usan `alive_at` e `in_round_at`) |
| Los comandos de la cámara | `render/render_clip.py`, `spec_target` (sin cambios) |
