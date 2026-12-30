# Calendario para filtrar los clips por día: guía

## Estado

**En producción desde el 2026-12-30** (web `db8b0425`, antes `4185210a`). Falta publicar el changelog, que está en `2026-12-30-filtros-de-clips`.

## Despliegue

Solo la web (`deploy/vps/desplegar.sh web`).

## Pruebas (2026-12-30)

- `DayPicker` (meses, semana en lunes, días deshabilitados) y `ClipsSection` (junto con mapa y tipo).
- **Navegador**, web local con los datos públicos de producción (solo lectura) y la sesión simulada: ficha con tema y Mi perfil, en 1366 y 390 px.

## Cómo revertir

Volver a la web anterior.
