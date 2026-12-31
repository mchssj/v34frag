# Paginador en "Lo que tienes puesto": documentación

En el perfil › Inventario (CS:GO), la lista de lo puesto va de a 10, con **Anterior** y **Siguiente** si hay más de 10. El orden no cambia (cuchillo, su skin, guantes y armas) y el artículo en grande es el mismo en todas las páginas. Vale para el perfil propio y el de los demás.

`LoadoutShowcase` (`features/shop/CsgoParts.tsx`) recibe `paged`: con él, `limit` es el tamaño de página. Sin él (la vista previa de la tienda) sigue mostrando los primeros 6 y "y N más".

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Ve lo puesto en CS:GO de a 10 | [`jugador/jugar-en-csgo.md`](../../manual/jugador/jugar-en-csgo.md) |

## Términos y privacidad

Sin cambios.
