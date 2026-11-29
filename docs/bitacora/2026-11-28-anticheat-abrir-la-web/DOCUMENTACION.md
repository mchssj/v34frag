# "Abrir la web otra vez" no abre nada: documentación

## Qué hace

Un jugador avisó que al tocar **Abrir la web otra vez** en CMLeague Anticheat no se abría nada. El agente le pedía a Windows abrir el link de vinculación y no revisaba si lo había hecho.

Desde la 0.6.1, al abrir un link (vincular, **Abrir la web otra vez** y la política de privacidad), el agente:

1. Le permite al navegador pasar al frente. Si ya estaba abierto, antes podía abrir la pestaña detrás de las demás ventanas.
2. Si Windows no lo abre (sin navegador predeterminado o con la asociación rota), prueba por el Explorador.
3. Si tampoco, lo anota en el log (`no se pudo abrir el navegador: <código>`), copia el link al portapapeles y muestra "No se pudo abrir el navegador. Copiamos el link: pégalo en la barra de direcciones".

```mermaid
sequenceDiagram
    participant J as Jugador
    participant A as Agente
    participant W as Windows
    J->>A: Abrir la web otra vez
    A->>W: abrir el link (con permiso de pasar al frente)
    alt no abrió
        A->>W: explorer.exe link
        alt tampoco
            A->>A: log + portapapeles
            A-->>J: "Copiamos el link: pégalo…"
        end
    end
```

La página `/anticheat/vincular` no deja escribir el código a mano: necesita el link entero, con el código.

## Actualización

Los agentes vinculados se actualizan solos a la 0.6.1 por el latido, fuera de una sesión (`ac_config.agent_latest`). El jugador que no pudo vincular no tiene latido: tiene que bajarlo de nuevo desde [Anticheat](https://cmleague.lat/anticheat) y abrirlo (se instala encima).

## Qué cambia para cada rol

| Rol | Qué cambia | Página del manual |
|---|---|---|
| Jugador | Si no se abre la web al vincular, el link queda copiado para pegarlo | `jugador/anticheat.md` |

## Términos y privacidad

Sin cambios: el portapapeles es local y no se manda nada nuevo.

## Dónde está cada cosa

| Qué | Dónde |
|---|---|
| Abrir links | `OpenWeb` en `agent/src/main.cpp` |
| Versión | `AC_VERSION` en `agent/src/core.h` |
