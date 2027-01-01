# Plan: la primera carga de la web y el estado de los servidores

> Planeación original. Estado: **aprobada** por Daniel (2027-01-01) para implementarla y probarla en local. El despliegue se confirma aparte.

## Decisiones tomadas

| Tema | Decisión |
|---|---|
| Por qué pesa la primera carga | Seis rutas de Administración importan su lista de pestañas o filtros desde el archivo de la página, y el router no puede separarla: la descargan todos |
| Arreglo | Cada lista, a su `lib/search.ts`, como ya hace Baneos |
| Que no vuelva a pasar | Una prueba: las rutas no importan nada de un archivo de página que no sea la página |
| Por qué el #4 sale apagado | El VPS no recibe respuesta de Garrys a la consulta directa (A2S). Desde otra red responde. Nuestro firewall no interviene |
| Arreglo | Si no responde, cuenta como en línea cuando su plugin consultó la base en el último minuto (`mm_server_state.last_poll_at`). Sin mapa ni jugadores, que no se saben |
| La espera | De 1500 a 600 ms. Los que responden tardan unos 40 ms por envío |

## 1. El flujo completo

```mermaid
flowchart TD
  P[Estado de los servidores] --> Q{¿Responde la consulta directa en 600 ms?}
  Q -->|sí| A[En línea, con mapa y jugadores]
  Q -->|no| L{¿Su plugin consultó la base hace menos de 1 minuto?}
  L -->|sí| B[En línea, sin mapa ni jugadores]
  L -->|no| C[Fuera de línea]
```

## 2. Requisitos antes de empezar

Ninguno.

## 3. Orden de implementación

1. Las seis rutas, su prueba y el peso antes y después.
2. El estado de los servidores y sus pruebas.
3. Despliegue de la API y la web, cuando Daniel lo confirme.
4. Aparte: preguntarle a Garrys por qué no responde al VPS.
