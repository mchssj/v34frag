# "Abrir la web otra vez" no abre nada: guía de implementación

## Qué se cambió

| Archivo | Cambio |
|---|---|
| `agent/src/main.cpp` | `OpenWeb`: `AllowSetForegroundWindow`, revisa lo que devuelve `ShellExecuteW`, respaldo con `explorer.exe`, y si falla, log, link al portapapeles y aviso |
| `agent/src/core.h` | `AC_VERSION` `0.6.1` |
| `docs/manual/jugador/anticheat.md` | Paso 2: qué hacer si no se abre la web |

## Pruebas

| Prueba | Resultado |
|---|---|
| `agent/build.bat` (`/W4 /WX`) | Compila sin advertencias. SHA-256 de `CMLeagueAC.exe`: `d6739780eceec721e7c335f7888f24de162f435b89580091500dd4fd30544205` |
| En una PC donde el navegador no se abre | **No se probó**: no se tiene el log del jugador ni una PC así |

## Despliegue

1. **Daniel, por el panel de Cloudflare**, en el R2 `cmleague-descargas` (la llave `*_R2_APP_DOWNLOAD` del `.env` sigue sin permiso: `AccessDenied`):
   - `anticheat/0.6.1/CMLeagueAC.exe` (nuevo).
   - `anticheat/CMLeagueAC.exe` (pisar el de la 0.6.0: es el link de **Descargar para Windows**).
2. Confirmar que las dos URLs de `descargas.cmleague.lat` dan el hash de arriba.
3. Recién ahí, en la base (`ac_config`), sumar el hash y apuntar la última versión. Si se hace antes, los agentes bajan un archivo que no existe:

```sql
update public.ac_config set
  agent_hashes = array_append(agent_hashes, 'd6739780eceec721e7c335f7888f24de162f435b89580091500dd4fd30544205'),
  agent_latest = '{"version":"0.6.1","url":"https://descargas.cmleague.lat/anticheat/0.6.1/CMLeagueAC.exe","sha256":"d6739780eceec721e7c335f7888f24de162f435b89580091500dd4fd30544205"}',
  updated_at = now();
```

4. El hash de la 0.6.0 se queda en `agent_hashes` hasta que nadie la use: los agentes en sesión se actualizan recién al salir.

### Hecho el 2026-11-28

| Paso | Resultado |
|---|---|
| Daniel subió el `.exe` a `anticheat/0.6.1/` y `anticheat/` por el panel | Las dos URLs dan `d6739780…544205`, también el link fijo sin saltar la caché |
| SQL de `ac_config` en el VPS | `agent_hashes` con 0.6.0 y 0.6.1; `agent_latest` en 0.6.1 |

El manual ya estaba en `/help` (salió con la API `f4ca86fa9b57`). Falta publicar el changelog 2.9.83.

## Qué hace el jugador

- **Ya vinculado:** nada. El agente se actualiza solo en el próximo latido fuera de una sesión y se reinicia.
- **El que no pudo vincular** (el del reporte): bajarlo de nuevo desde [Anticheat](https://cmleague.lat/anticheat) y abrirlo; se instala encima. Mientras tanto, se le puede pasar el link a mano.
