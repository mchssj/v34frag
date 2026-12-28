# Plan: auditoría integral y pulido del frontend nuevo

> Planeación aprobada por el usuario el 2026-12-28. Estado: **en curso**. Trabajo exclusivo en `kyan/newcmleague`.

## Decisiones tomadas

| Tema | Decisión | Motivo |
|---|---|---|
| Rama | `kyan/newcmleague` | Mantener `main` intacta y separar el trabajo nuevo. |
| Identidad visual | Naranja, negro y grises de la web nueva | Respetar los tokens y el handoff existentes; no recuperar la paleta rosa anterior. |
| Alcance | Solo `web/frontend/` y esta bitácora | No cambiar API, base de datos, plugins, infraestructura ni producción. |
| Orden | Auditoría antes de cambios amplios | Evitar rediseños arbitrarios y corregir primero problemas reproducibles. |
| Dependencias | No agregar ni actualizar paquetes | El stack actual ya cubre las necesidades previstas. |
| Entrega | Commits pequeños y descriptivos | Facilitar revisión y reversión. No crear PR, merge ni desplegar. |

## 1. Flujo de trabajo

```mermaid
flowchart TD
  A[Inventariar rutas y módulos] --> B[Revisar contratos y pendientes]
  B --> C[Auditar estados, permisos y navegación]
  C --> D[Revisar responsive y accesibilidad]
  D --> E[Priorizar hallazgos]
  E --> F[Implementar correcciones acotadas]
  F --> G[Pruebas disponibles]
  G --> H[Documentar y commitear]
```

La auditoría cubre las rutas de React, componentes compartidos y módulos funcionales. Cada hallazgo se clasifica como crítico, alto, medio o bajo. Los cambios se hacen por tandas; no se mezclan rediseños visuales con cambios de reglas de negocio.

## 2. Criterios de revisión

1. **Corrección:** errores de renderizado, estados imposibles, datos ausentes, acciones que no responden y navegación rota.
2. **Permisos:** coherencia de lo que cada rol ve y puede iniciar, sin considerar el frontend como barrera de seguridad.
3. **Estados de consulta:** carga, vacío, error, reintento, datos parciales y actualización.
4. **Listas:** paginación real cuando corresponda, filtros claros, scroll utilizable y controles accesibles.
5. **Responsive:** escritorio, tablet y móvil; sin desbordes horizontales accidentales ni controles inaccesibles.
6. **Accesibilidad:** foco visible, navegación por teclado, nombres accesibles, etiquetas, contraste y movimiento reducido.
7. **Consistencia visual:** componentes y tokens existentes, tema claro/oscuro y paleta naranja/negro.
8. **Rendimiento:** consultas duplicadas, renders evitables y contenido pesado; sin introducir optimizaciones especulativas.

## 3. Prioridades iniciales

| Prioridad | Área | Trabajo |
|---|---|---|
| P0 | Errores y seguridad de interfaz | Corregir fallos reproducibles y estados que bloqueen tareas. |
| P1 | Navegación y shell | Revisar navegación, títulos, retorno, estados de sesión y adaptación móvil. |
| P1 | Administración | Revisar tablas, filtros, paginación, confirmaciones y feedback de acciones. |
| P1 | Formularios | Revisar validación, errores, etiquetas e incorporación progresiva de `InfoTip` a formularios existentes. |
| P1 | Matchmaking y partidas | Revisar transiciones, estados vacíos, reconexión, veto y vistas de sala. |
| P2 | Perfiles, ranking, equipos y torneos | Revisar coherencia de datos, filtros, tablas y presentación. |
| P2 | Accesibilidad y pulido | Teclado, foco, contraste, textos y detalles responsive. |

Los pendientes que requieren endpoints, datos o decisiones del backend se documentan como dependencias; no se simulan ni se resuelven modificando la base de datos.

## 4. Requisitos antes de empezar

- Leer `docs/PENDIENTES.md` y `web/frontend/CLAUDE.md`.
- Mantener `main` sin cambios.
- No leer, copiar ni mostrar secretos de archivos de entorno.
- No levantar ni reiniciar servicios locales si no están disponibles.
- No probar contra producción ni datos reales.
- No afirmar que build, typecheck, lint o pruebas pasaron si no se ejecutaron.

## 5. Orden de implementación

1. Completar inventario estático de rutas, componentes compartidos y pendientes frontend.
2. Revisar el shell, navegación y tokens visuales sin cambiar la identidad naranja/negra.
3. Auditar los módulos por prioridad y registrar hallazgos con archivo y evidencia.
4. Implementar correcciones de frontend con alcance acotado y pruebas asociadas cuando sea viable.
5. Ejecutar únicamente las pruebas disponibles y autorizadas en el entorno local; registrar limitaciones.
6. Actualizar documentación y el índice de bitácora.
7. Crear commits en `kyan/newcmleague`; dejar la rama sin PR, merge ni despliegue.
