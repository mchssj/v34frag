# Plan: CMLeague Anticheat para Windows de 32 bits

> Planeación original. Estado: **aprobado por Kyan** (2026-11-29: "q pasa con los de 32bits" → "sí"). Toca la base y la API: falta el OK de Daniel para desplegar.

Hoy el agente (`CMLeagueAC.exe`) se compila solo para x64. En un Windows de 32 bits no abre ("no es una aplicación válida"), pero ClientMod sí corre, porque `CMLauncher.exe` es x86. Con "Anticheat obligatorio" en **Todos**, ese jugador no puede jugar: el servidor lo saca con `AC-1` y la cola no lo deja entrar. Este plan suma una versión de 32 bits del agente, con su descarga y su actualización automática.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Qué se compila | El mismo código, para x86: `CMLeagueAC32.exe`. Instalado se llama igual que el de 64 (`CMLeagueAC.exe`, en la misma carpeta) | Ya compila sin avisos con `/W4 /WX`. Con el mismo nombre instalado, la desinstalación, el acceso directo y la actualización no cambian |
| Windows de 64 bits | La versión de 32 **no abre** en un Windows de 64 bits: avisa que baje la normal y se cierra | Un proceso de 32 bits en un Windows de 64 (WOW64) ve menos del sistema (módulos y handles de procesos de 64 bits). Así nadie elige la versión que ve menos |
| Actualización | `ac_config.agent_latest` suma `url_x86` y `sha256_x86` (opcionales). El latido los devuelve como `update_url_x86` y `update_sha256_x86`. El agente de 32 usa solo esos; si faltan, no se actualiza | Nunca se instala el .exe de 64 en un Windows de 32. El de 64 sigue igual |
| Hashes permitidos | El hash del .exe de 32 se suma a la lista de hashes permitidos, como cualquier otro | Sin cambios en la base para eso |
| Descarga | En la web, el botón principal sigue bajando el de 64. Debajo, un link chico: "¿Windows de 32 bits? Baja esta versión" | Casi todos tienen 64 bits. El navegador no siempre dice la arquitectura con certeza: no se adivina |
| Dónde se publica | `descargas.cmleague.lat/anticheat/CMLeagueAC32.exe` (la última) y `<versión>/CMLeagueAC32.exe`, como el de 64 | Lo mismo que hoy |

## 1. Flujo

```mermaid
flowchart TD
    A[El jugador baja el agente] --> B{¿Qué versión?}
    B -- CMLeagueAC.exe --> C[x64: igual que hoy]
    B -- CMLeagueAC32.exe --> D{¿Windows de 64 bits?}
    D -- Sí --> E[Avisa que baje la normal y se cierra]
    D -- No --> F[Se instala como CMLeagueAC.exe]
    F --> G[Latido]
    G --> H{¿update_url_x86?}
    H -- Sí --> I[Baja, compara el SHA-256 y se reemplaza]
    H -- No --> J[No se actualiza]
```

## 2. Agente (0.6.2)

- `build.bat`: también compila `build\CMLeagueAC32.exe` con `vcvars32.bat`.
- `main.cpp`: en x86, si `IsWow64Process` dice que Windows es de 64 bits, avisa y se cierra. `TryUpdate` usa `update_url_x86` y `update_sha256_x86` en x86.

## 3. Base (`167_anticheat_32_bits.sql`, con su inversa)

- `ac_heartbeat`: la de la 160 más `update_url_x86` y `update_sha256_x86`, que salen de `agent_latest`.
- `agent_latest` ya acepta claves de más: no cambia el `check`.

## 4. API

- `anticheat-staff.ts`: `agent_latest` acepta `url_x86` (de cmleague.lat) y `sha256_x86`, opcionales y de a dos.

## 5. Web

- `site.ts`: `ANTICHEAT.downloadUrl32`.
- `/anticheat`: el link para Windows de 32 bits.
- Administración › Anticheat › Agente: los dos campos nuevos.

## 6. Manual, términos y privacidad

- `jugador/anticheat.md`: qué versión bajar.
- `admin/anticheat.md`: cómo publicar las dos versiones.
- Términos y privacidad: sin cambios. No se guarda ni se manda nada nuevo.

## 7. Ramas

Base, API y agente: en `main` (donde está el anticheat desde el 2026-11-28). Web: en `main`.

## 8. Orden

1. Agente y `build.bat`, compilados en los dos.
2. Replanteo `167` y su inversa.
3. API y sus pruebas.
4. Web.
5. Manual, documentación y guía.
6. Despliegue (con el OK de Daniel): base, API, web, y los dos .exe en `descargas.cmleague.lat`.
