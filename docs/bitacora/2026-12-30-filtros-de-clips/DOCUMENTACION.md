# Filtros de clips y la estrella en la ficha pública: documentación

- **`useClipFilters`** (`features/series/lib/`): tipo, mapa y día. Cada filtro ofrece solo lo que hay con los otros dos puestos y no sale si no hay entre qué elegir. **Quitar filtros** los saca juntos. El día es el de la partida, en la hora de quien mira.
- **`ClipStar`** (`features/profile/components/`): la estrella de un clip propio. En la ficha pública está al lado del título del clip elegido y solo la ve el dueño.

| Pantalla | Clips que filtra | Estrella |
|---|---|---|
| Ficha pública › Clips | Los destacados | Solo en la ficha propia |
| Mi perfil › Clips | Los últimos 200 con video y los favoritos más viejos | En todos |

Los filtros no se guardan en la URL: al recargar vuelven a "Todos".

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Filtra clips por tipo, mapa y día, y marca favoritos (VIP) también desde su ficha | [`jugador/clips-y-demos.md`](../../manual/jugador/clips-y-demos.md) |

## Términos y privacidad

Sin cambios: los favoritos siguen siendo privados y no se guarda nada nuevo.
