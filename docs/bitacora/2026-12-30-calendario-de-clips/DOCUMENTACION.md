# Calendario para filtrar los clips por día: documentación

`DayPicker` (`components/brand/`) reemplaza la lista de días de `useClipFilters`.

- **Día con clips:** marco del color del tema. **Sin clips:** gris y deshabilitado. **Elegido:** relleno. **Hoy:** subrayado.
- Abre en el mes del día elegido o, si no hay, en el último con clips. Las flechas van del primer mes con clips al último.
- Al elegir un día se cierra. Tocar el elegido o **Todos los días** saca el filtro.
- **Color del tema:** el tema del perfil pinta solo su página, así que el calendario se abre dentro de ella (`container` en `PopoverContent`). La lista de mapas sigue abriéndose afuera, con los colores de la web.

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Elige el día en un calendario | [`jugador/clips-y-demos.md`](../../manual/jugador/clips-y-demos.md) |

## Términos y privacidad

Sin cambios.
