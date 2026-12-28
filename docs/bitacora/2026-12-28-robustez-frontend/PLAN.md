# Plan: robustez de salas y listas del frontend

> Planeación original. Estado: **aprobado por el usuario el 2026-12-28**. Alcance exclusivo de frontend; no incluye base de datos, API, infraestructura ni producción.

## Decisiones tomadas

| Tema | Decisión | Motivo |
|---|---|---|
| Rama | Trabajar solo en `kyan/newcmleague` | `main` es fuente de verdad y queda intacta |
| Contrato de veto | Aceptar `pool: null` además de array | El backend ya puede entregar null en modos sin mapas |
| Presentación del veto | Tratar pool ausente como lista vacía; conservar bans e información disponible | Evitar pantalla rota sin inventar mapas |
| Listas largas | Scroll interno en paneles que pueden crecer | Mantener acciones y filtros accesibles |
| Conjuntos limitados por API | Incorporar paginación cuando el endpoint ya la soporte | Scroll no debe ocultar registros fuera del límite consultado |
| Tablas | Mantener scroll horizontal existente y paginación | Evitar scroll vertical anidado innecesario |
| Validación | Pruebas unitarias/componentes y responsive cuando el entorno lo permita | No declarar validación no ejecutada |

## 1. El flujo completo

```mermaid
flowchart TD
  A[Respuesta de sala o panel] --> B[Normalizar datos opcionales]
  B --> C[Renderizar contenido seguro]
  C --> D[Aplicar scroll en listas extensas]
  D --> E[Paginar conjuntos mayores al límite]
  E --> F[Pruebas de componentes y responsive]
  F --> G[Documentar resultados y límites]
```

La sala debe tolerar datos incompletos del veto sin romperse. En administración, las listas extensas deben tener un área de desplazamiento propia cuando sea apropiado, sin encerrar filtros, formularios ni acciones. Si el backend ofrece paginación, la interfaz debe permitir llegar a todos los resultados.

## 2. Sala de matchmaking y veto

- Cambiar el tipo `MmVeto.pool` para aceptar `null`.
- Revisar todos los accesos a `pool` en `MatchRoom`, `VetoBoard`, `RoomOverview` y `roomData`.
- Usar una colección vacía para operaciones de búsqueda, mapeo y sugerencias cuando no haya pool.
- Mantener el historial de bans y el mapa elegido aunque el pool no esté disponible.
- Agregar o ampliar pruebas para `pool: null`, `pool: []` y pool poblado.

## 3. Listas y paneles administrativos

- Bloqueos de compañeros: scroll vertical interno para la lista; dejar buscador y controles fuera.
- Bloqueos por reconexión: conservar paginación; agregar scroll interno solo si el layout del panel lo necesita y sin ocultar el paginador.
- IPs sin ficha: revisar paginación del endpoint y exponer páginas; scroll interno en la lista visible.
- IPs/rangos y candidatos de IP en detalle de baneo: permitir recorrer todos los resultados que devuelve el endpoint, no solo los primeros 50.
- Excepciones de rango: scroll interno accesible y búsqueda/paginación si la fuente puede superar el límite actual.
- Otros baneos: contener visualmente listas largas y verificar si el endpoint admite paginación.
- Mantener controles, filtros, formularios, botones y paginadores fuera del área desplazable.

## 4. Accesibilidad y responsive

- Los contenedores desplazables deben ser identificables y poder recibir foco cuando corresponda.
- Evitar scroll horizontal global; las tablas anchas conservan su contenedor horizontal.
- Revisar layouts estrechos y diálogos con altura limitada.
- No introducir scroll anidado si la lista es corta o si la página ya resuelve correctamente el desplazamiento.

## 5. Pruebas y documentación

- Agregar pruebas de regresión para pool nulo y estados vacíos.
- Cubrir paginación, límites y listas extensas con pruebas de componentes.
- Revisar los tests existentes antes de modificarlos.
- Documentar archivos, resultados reales, validaciones no ejecutadas y rollback.
- Actualizar el índice de bitácora y manuales solo si cambia el uso visible de una función.

## 6. Requisitos antes de empezar

- Rama `kyan/newcmleague` disponible y verificada.
- No se requieren credenciales ni cambios de backend.
- No instalar dependencias.
- No tocar `main`, producción, base de datos, servidores, R2 ni Discord.

## 7. Orden de implementación

1. Crear esta planeación antes de los cambios.
2. Confirmar contratos y componentes existentes en la rama.
3. Corregir el contrato y todos los accesos a `veto.pool`.
4. Implementar scroll y paginación donde los endpoints lo soporten.
5. Añadir pruebas de regresión.
6. Actualizar documentación de resultado, guía de implementación e índice.
7. Revisar diff y comparar la rama con `main`.
8. Informar por separado lo implementado, lo probado y lo pendiente de validación local.
