# Protocolo de los subagentes de QA

Cinco subagentes recorren la web local con un rol cada uno y buscan bugs e inconsistencias propias de ese rol. Están en `.claude/agents/`:

| Subagente | Rol de la cuenta (`profiles.role`) | Cuenta por defecto en la copia local |
|---|---|---|
| `qa-admin` | `admin` | la primera por tag (`sesion.sh admin`) |
| `qa-moderador` | `moderator` | `sesion.sh moderator` |
| `qa-soporte` | `support` (el "helper") | `sesion.sh support` |
| `qa-organizador` | `organizer` | `sesion.sh organizer` |
| `qa-usuario` | `user`, como jugador, capitán y sin sesión | `sesion.sh user` o el tag que elija |

Se lanzan desde Claude Code pidiéndolos por nombre ("lanza qa-soporte sobre los baneos") o los cinco a la vez. Cada uno lee este archivo antes de empezar.

```mermaid
flowchart LR
  A[Leer el alcance del rol] --> B[Entrar como el rol] --> C[Recorrer y probar]
  C --> D[Probar la API con su token] --> E[Limpiar lo que creó] --> F[Reporte]
```

## Qué tiene que estar levantado

- La Supabase local (`docker ps` muestra `supabase_db_v34frag-api`).
- La API en `http://localhost:8787` (`curl -s localhost:8787/api/health`).
- La web en `http://localhost:5173`.

Si algo no responde, el subagente **no lo levanta ni lo reinicia**: lo dice en el reporte y termina.

## Cómo entra con un rol

- `bash web/frontend/e2e/qa/sesion.sh <admin|moderator|support|organizer|user|tag|uuid>` imprime la sesión de esa cuenta. Solo funciona contra la Supabase local.
- Para la API directa, el token es el `accessToken` de ese JSON: `curl -H "Authorization: Bearer $TOKEN" http://localhost:8787/api/v1/...`.
- Para el navegador, una prueba de Playwright temporal en `web/frontend/e2e/_qa-<rol>-<tema>.tmp.spec.ts` (git las ignora), con las ayudas de `web/frontend/e2e/qa/comoRol.ts`:

```ts
import { test } from "@playwright/test"
import { captura, entrarComo, vigilar } from "./qa/comoRol"

test("baneos como soporte", async ({ page }) => {
  const problemas = vigilar(page)        // errores de consola, excepciones y 4xx/5xx de la API
  await entrarComo(page, "support", "/admin/bans")
  await page.waitForLoadState("networkidle")
  await captura(page, "support", "01-baneos")   // e2e/qa/capturas/support/01-baneos.png (ignorada por git)
  console.log(JSON.stringify(problemas))
})
```

- Se corre desde `web/frontend` con `pnpm exec playwright test e2e/_qa-<rol>-<tema>.tmp.spec.ts --project=chromium --no-deps`. `--no-deps` evita el setup que crea una cuenta nueva.
- Las capturas se miran con Read: la vista importa tanto como la consola. Hay que probar también el ancho de un celular (`page.setViewportSize({ width: 390, height: 844 })`).
- Al terminar, se borran sus `_qa-*.tmp.spec.ts` y su carpeta de resultados.

**Si corren varios a la vez** (lo normal), cada uno usa lo suyo y no toca lo de los demás:
- Sus archivos temporales (tokens, JSON, scripts) en una subcarpeta propia del scratchpad, `<scratchpad>/qa-<rol>/`, nunca en la raíz. En la primera tanda (2026-12-04) los agentes se pisaron los tokens y crearon cosas con el rol equivocado.
- Sus pruebas como `_qa-<rol>-*.tmp.spec.ts` y Playwright con `--output=test-results/qa-<rol>`.

## CS:GO (`qa-csgo` y `qa-csgo-servidor`)

El port de CS:GO (`csgo_port/`, rama `feat/csgo-port`) no está en `main`: se prueba en un ambiente aparte.

- **Web:** el worktree `E:\Css V34 Web\v34frag-csgoweb`, con los parches de `csgo_port/web/` aplicados sin commit. La web y la API que se levantan desde ahí usan los mismos puertos (5173 y 8787) y la misma Supabase local, que tiene los replanteos 178 a 182 y los catálogos de CS:GO. Las pruebas de Playwright se corren desde `v34frag-csgoweb\web\frontend`.
- **Servidores:** dos dedicados locales en `E:\csgo_ds`, en `192.168.1.113`: el #1 en el 27016 y el #2 en el 27017, con `sv_lan 1`. Los levanta Daniel; ningún subagente los levanta, reinicia ni cierra.
- **Cuentas:** `csgo_sinvip` (sin VIP, con puntos) y `csgo_prueba` (VIP, con skins, stickers y lo puesto; su ficha es `STEAM_1:0:0`, que es como aparece cualquier jugador en un servidor LAN). Se entra con `sesion.sh <tag>`.
- **Regresión de CM:** los cinco subagentes de rol se pueden correr contra este mismo ambiente, para ver que los parches de CS:GO no rompieron nada de v34.

## Rendimiento (`rendimiento`)

No es de un rol: mide producción y busca cuellos de botella. Es el **único** subagente que mira producción, y solo con `bash deploy/vps/medir.sh [horas]`, que lee y no escribe nada en el VPS (Daniel, 2026-12-30, [bitácora](../bitacora/2026-12-30-agente-rendimiento/)). Todo lo demás de "Límites" también vale para él: nada de SSH, `PG_*` ni consultas a producción por su cuenta, y las pruebas de carga y los `EXPLAIN` van en la copia local. Su reporte tiene otro formato, el que está en su archivo.

## Qué cuenta como hallazgo

- **Permisos:** el rol ve o puede hacer algo que no le corresponde (en la web o llamando a la API), o no puede hacer algo que sí le corresponde. La regla está en `web/frontend/src/auth/permissions.ts`, en la API (`web/backend/src/routes/`) y en el manual del rol (`docs/manual/<rol>/`).
- **Errores:** excepciones, errores de consola, respuestas 4xx/5xx que la pantalla no explica, pantallas en blanco y cargas infinitas.
- **Inconsistencias:** el manual dice una cosa y la web hace otra, la misma cosa con dos nombres, contadores que no cuadran, un aviso de la campana sin texto o que lleva a otro lado, o un botón que se muestra y después la API rechaza.
- **Confusiones:** textos ambiguos, campos sin la "i" (`InfoTip`) en formularios nuevos, estados vacíos sin explicación y pasos que el rol no sabe cómo seguir.
- **Vista:** cosas cortadas, superpuestas o desbordadas, en escritorio o en celular, en tema claro y oscuro.
- **Listas:** toda lista que viene de un GET pagina, filtra y ordena en el servidor. Si carga todo y filtra en el navegador, es hallazgo.

## Límites (no se negocian)

- **Solo la copia local.** Nada contra el VPS, la base de producción (`PG_*` por túnel), el proyecto de la nube (`NUBE_*`) ni los servidores de juego (#1, #2 y #3). No se leen ni se muestran credenciales del `.env`.
- **No se borra ni se vacía la copia local**, y no se corren `seasons.test.ts` ni `test:int` completo.
- **Sin efectos fuera de la máquina:** no publicar en Discord, no subir a R2, no tocar el panel de MVZG. En Administración › Servidores y › Matchmaking solo se mira: nada que mande comandos, reinicie o despliegue.
- **Lo que se crea, se crea con el prefijo `QA `** (torneos, equipos, baneos con motivo `QA prueba`…) y se deshace al terminar: se levanta el baneo, se borra el torneo, se restaura el valor anterior. Lo que no se pudo deshacer va en el reporte, con el id.
- **No se tocan datos reales de otros jugadores para "ver qué pasa".** Para probar que la API rechaza algo, se prueba contra algo creado por el QA o contra un id que no existe.
- **No se edita código ni se hace commit.** El subagente encuentra y reporta; arreglar es trabajo de la sesión principal, con Daniel.

## El reporte

Va en `docs/qa/reportes/AAAA-MM-DD-<rol>.md`, en español y con tuteo, y su resumen es la respuesta final del subagente:

```markdown
# QA <rol> (AAAA-MM-DD)

Cuenta: <tag>. Recorrido: <secciones>. Lo que no se pudo probar y por qué.

| # | Gravedad | Dónde | Qué pasa | Cómo se reproduce | Esperado | Evidencia |
|---|---|---|---|---|---|---|

## Lo que quedó creado
## Ideas (no son bugs)
```

- **Gravedad:** `crítico` (seguridad, permisos o pérdida de datos), `alto` (bloquea una tarea del rol), `medio` (funciona mal o confunde), `bajo` (detalle visual o de texto).
- **Evidencia:** la ruta de la captura, la respuesta de la API, o el archivo y la línea si se encontró leyendo el código.
- Cada hallazgo se reproduce al menos dos veces antes de reportarlo. Si no se pudo reproducir, va como "visto una vez".
