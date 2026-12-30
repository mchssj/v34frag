# Clips favoritos: documentación

En **Mi perfil › Clips**, una estrella en cada clip lo guarda como favorito y el botón **Favoritos** filtra la lista.

| | Favoritos (estrella) | Destacados (pin) |
|---|---|---|
| Quién los ve | Solo su dueño | Todos, en la ficha pública |
| Quién puede | VIP para marcar; sacar, siempre | Todos, con más lugares para VIP |
| Se guarda | Al tocar | Con **Guardar** |
| Tope | Sin tope | El de Administración › Clips |

- **Base (replanteo `200`):** `clip_favorites`, con RLS (cada cuenta lee las suyas), y `clip_favorite_set`. Solo clips propios con video. Si se borra el clip o la cuenta, se van.
- **API:** `PUT` y `DELETE /me/clips/{id}/favorite`; `GET /me/clips` suma `favorites`. La lista trae los últimos 200 clips y, además, los favoritos más viejos.
- **Web:** `VipStar` es la estrella que ya usaba Partidas, ahora compartida.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | La estrella guarda favoritos (VIP); los destacados se eligen con el pin | [`jugador/clips-y-demos.md`](../../manual/jugador/clips-y-demos.md) |

## Términos y privacidad

`/privacidad`: los clips favoritos entre los datos que se guardan, quién los ve y el plazo. `/terminos`: entre los beneficios VIP y qué pasa al vencer. Se quitó "En preparación" de las partidas favoritas y las búsquedas guardadas, que ya están en producción.
