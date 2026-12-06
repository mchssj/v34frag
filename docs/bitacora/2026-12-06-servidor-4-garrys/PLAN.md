# Plan: servidor #4 en Garrys Host

> Planeación original. Estado: **aprobado** por Daniel el 2026-12-06 en el chat (urgencia: MVZG lleva más de 24 horas caído y con él el #1, el #2 y el #3). Daniel eligió que Claude cree la fila en producción y que el servidor tome salas del matchmaking de una vez, como "CM League #4".

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Referencia | La copia de flow que está en el repo (`flow/cstrike/`, 2026-10-27), que salió del #1, más los plugins y cfg de `server/` en `main` | No se puede entrar al #1: MVZG está caído. flow trae los binarios Linux de terceros (Stripper, System2, Socket, ClientMod, KACR…) |
| Plugin | `.smx` genérico (reporter 2.13.3) | Es nuestro: lo pagó Daniel |
| Fila en la base | "CM League #4", `mix`, `45.235.98.247:27090`, `tv_port` 27091, HUD en el puerto 27503 | Igual que el #2 y el #3. Claude la crea por el túnel, con la misma lógica que `admin_create_server` |
| Matchmaking | `csstv_mm "1"` desde el arranque | Pedido de Daniel: no hay otros servidores |
| Mapas | Los del pool de mixes y del `mapcycle.txt`, de la copia local del servidor de pruebas y del cliente de Daniel (`E:\CSS v34 eXpandedCS`) | No hay FastDL al que llegar sin MVZG |
| Metamod y SourceMod | Los del host (SourceMod 1.10.0.6490, el mismo que el #1) | Funcionan; pisarlos no aporta y suma riesgo |
| Firewall del VPS | Agregar `45.235.98.247` a `PERMITIDOS` | Sin eso, su HUD no llega al relay |

## 1. El flujo completo

```mermaid
flowchart LR
  R[Repo: flow/cstrike + server/] --> E[Carpeta armada]
  M[Mapas locales] --> E
  B[(Base: fila CM League #4)] -->|token y HUD| E
  E -->|SFTP| G[Garrys Host #4]
  G -->|reporter| DB[(db.cmleague.lat)]
  G -->|UDP HUD| V[Relay del VPS]
```

## 2. Pasos

1. Conectar por SFTP (`GARRYS_HOST_*`) y respaldar `addons/` y `cfg/`.
2. Armar la carpeta: base de flow, plugins y cfg de `server/`, `Anti_Wallhack_Lite` en `disabled/`, mapas.
3. Crear la fila en `game_servers` y guardar token y clave del HUD en el `.env`.
4. Completar los cfg propios y subir solo lo que cambia (los archivos que se pisan quedan como `.bak_original`).
5. Agregar la IP al firewall del VPS.
6. Reinicio desde el panel del host (no hay API ni RCON) y verificación en el log de SourceMod y en la base.
