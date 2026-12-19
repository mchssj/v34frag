# Plan: cuenta oficial de Steam para jugar CS:GO

> Planeación original. Estado: **aprobado** por Daniel el 2026-12-18, con las dos propuestas de "A confirmar" (implementación en local).

En CS:GO el jugador vincula su cuenta oficial de Steam con un botón en la web, y sin eso no puede buscar partida. En ClientMod (v34) no cambia nada: se sigue usando el SteamID del juego, con `!claim`.

## Decisiones tomadas

| Tema | Decisión | Por qué |
|---|---|---|
| Cuándo aplica | **Solo con CS:GO elegido en el selector de juego** de la barra de arriba. Con CS:S v34 (o CSSO) no se pide Steam, no sale ningún pop-up y no se consulta a Steam | Pedido de Daniel |
| v34 | Sin cambios: `!claim`, hasta 3 SteamID por ficha | El SteamID de v34 es el del juego, no el de una cuenta de Steam (Daniel) |
| CS:GO | "Vincular con Steam" en Mi perfil › Vinculación, con el login oficial (OpenID 2.0) | Steam confirma de quién es la cuenta. CMLeague nunca ve la contraseña |
| Cuántas | Una cuenta de Steam por ficha y una ficha por cuenta de Steam. No cuenta en el tope de 3 | Propuesto por Claude, aceptado por Daniel |
| Separación | El SteamID de CS:GO va en una tabla propia. Ninguno sirve para el otro juego | El de v34 no lo asigna Steam: podría coincidir con la cuenta real de otra persona |
| Buscar partida en CS:GO | Exige la cuenta de Steam vinculada. Si no la tiene, sale un pop-up para vincularla | Pedido de Daniel |
| Tener el juego | **No se valida.** Es responsabilidad del jugador; la web solo le avisa que es gratis y le da el link | Decisión de Daniel (2026-12-18), después de la prueba de la sección 3 |
| `!claim` en CS:GO | Queda como alternativa y guarda el SteamID como cuenta de CS:GO | Aceptado por Daniel. Solo sirve a quien ya puede entrar a un servidor: para la cola hace falta vincular antes |
| CSSO | Fuera de este plan: sigue como hoy | El pedido es solo de CS:GO |

### A confirmar por Daniel

| Pregunta | Propuesta |
|---|---|
| ¿El jugador puede cambiar o desvincular solo su cuenta de Steam? | No: lo hace un admin. Así no se usa para esquivar un baneo ni para empezar de nuevo el ELO |
| ¿Se muestra la cuenta de Steam en el perfil público? | No: la ven el dueño y el staff. A diferencia del SteamID de v34, lleva a su perfil real de Steam |

## 1. El flujo completo

```mermaid
flowchart TD
  B[Clic en Buscar partida] --> J{¿Juego elegido?}
  J -- v34 o CSSO --> N[Cola de siempre, sin cambios]
  J -- CS:GO --> V{¿Steam vinculado?}
  V -- Sí --> Q[Entra a la cola]
  V -- No --> P1[Pop-up: vincula tu cuenta de Steam]
  P1 --> L[Login en steamcommunity.com]
  L --> K[Cuenta vinculada, vuelve a Jugar]
  K --> B
```

## 2. El pop-up de "Buscar partida"

Solo con CS:GO elegido en el selector de juego. Hoy el botón está en `PlayBar.tsx`. En la base, la misma regla mira el juego del modo (`mm_mode_game`), así que una cola de v34 nunca la pasa.

| Caso | Texto | Botones |
|---|---|---|
| Sin cuenta vinculada | "Para jugar CS:GO vincula tu cuenta de Steam. Necesitas tener CS:GO instalado en esa cuenta: es gratis." | **Vincular con Steam** · **Abrir CS:GO en Steam** · Cancelar |
| Le falta a alguien del grupo | "A <alias> le falta vincular su cuenta de Steam" | Cerrar |

- Al volver de Steam desde el pop-up, regresa a Jugar con CS:GO elegido. No entra solo a la cola: tiene que volver a hacer clic.
- Los textos finales siguen el estilo de la web, y los campos nuevos llevan su ayuda "i".

## 3. Por qué no se valida que tenga el juego

Se probó el 2026-12-18 con `IPlayerService/GetOwnedGames` y la app `4465480`:

| Cuenta | Respuesta de Steam |
|---|---|
| Con CS:GO jugado | Aparece, pidiendo los juegos gratis (`include_played_free_games`) |
| La secundaria de los GSLT, que debería tenerlo agregado (no se confirmó si se abrió) | **No aparece**, igual que si no lo tuviera |
| Biblioteca privada | Respuesta vacía |

Validarlo obligaría, al parecer, a abrir el juego una vez y a hacer pública la biblioteca. Como es gratis y sin él no se puede entrar al servidor, se deja a cargo del jugador. Quien entra a la cola sin el juego y no se conecta recibe la sanción de siempre.

Así, la vinculación usa solo el login de Steam, que **no necesita clave de API**.

## 4. Base de datos: replanteo `190`

En `csgo_port/supabase/`. Antes de aplicarlo se revisa que `190` siga libre.

- **Tabla `player_steam_accounts`:** `player_id` (clave primaria), `steam_id` (único), `source` (`openid`, `claim` o `admin`) y `linked_at`. Con RLS: la leen el dueño y el staff.
- **Tabla `steam_link_states`:** el pedido de vinculación en curso, con el hash del `state`, el usuario y el vencimiento (10 minutos). De un solo uso.
- **`steam_owner_in(steam, juego)`:** la ficha dueña de un SteamID. Para `csgo` busca en la tabla nueva; para lo demás, igual que `steam_owner`.
- **Revisar las 48 funciones** que hoy usan `steam_owner` o `player_steam_all`, una por una, y pasar a la nueva las que atienden CS:GO: resultados, planteles de la sala, alias, skins, `!whois`, baneos y anticheat.
- **Baneos:** el de una ficha alcanza también a su cuenta de Steam.
- **ELO:** la clave de CS:GO pasa a ser `csgo:` más la cuenta de Steam. Hoy usa el SteamID principal de v34, que no existe para quien solo juega CS:GO. Si un admin cambia la cuenta, el ELO y el historial siguen en la ficha.
- **`claim_with_code`:** mira el juego del servidor. En `csgo` guarda en la tabla nueva; si la ficha ya tiene otra cuenta, responde que la cambie un admin.
- **`mm_join`, `mm_replace_take` y `mm_party_respond`:** en modos de CS:GO revisan que haya cuenta vinculada; `mm_join`, en todo el grupo. La regla vive en la base, no solo en el pop-up.

El 2026-12-18 no hay en producción partidas, ELO, ajustes ni `!claim` de CS:GO, así que **no hay datos que migrar**. Conviene aplicarlo antes de abrir CS:GO.

## 5. API

| Ruta | Qué hace |
|---|---|
| `POST /api/v1/steam/link` | Crea el `state` y devuelve la URL de Steam |
| `POST /api/v1/steam/link/complete` | Recibe lo que devolvió Steam, lo verifica y guarda la cuenta |
| `GET /api/v1/steam/account` | Mi cuenta de Steam vinculada |
| Rutas de admin | Ver, cambiar y quitar la cuenta de una ficha, con registro de quién lo hizo |

Códigos de error nuevos, para que la web sepa qué mostrar: `STEAM_NOT_LINKED` y `STEAM_ACCOUNT_TAKEN`.

```mermaid
sequenceDiagram
  participant W as Web
  participant A as API
  participant S as Steam
  W->>A: Vincular con Steam
  A-->>W: URL con state de un solo uso
  W->>S: Login oficial
  S-->>W: Vuelve a cmleague.lat
  W->>A: Respuesta de Steam
  A->>S: ¿Es auténtica?
  S-->>A: Sí, y el SteamID
  A-->>W: Vinculada
```

**Seguridad:**
- La respuesta de Steam se valida en el servidor (`check_authentication`), nunca con lo que diga el navegador.
- Se comprueban la dirección de Steam, la de regreso, los campos firmados y la forma del SteamID. Cada respuesta se acepta una sola vez.
- El `state` tiene que ser del mismo usuario que tiene la sesión abierta. Si no, alguien podría hacer que otro vincule su Steam a una cuenta ajena.

## 6. Web

- **Jugar:** el pop-up de la sección 2.
- **Mi perfil › Vinculación:** según el juego elegido. Con v34, lo de hoy (`!claim` y los SteamID del juego); con CS:GO, la cuenta de Steam.
- **Sala de CS:GO:** sin la tarjeta del `!claim`, porque ya se entra vinculado.
- **Administración › Fichas:** la cuenta de Steam de CS:GO, aparte de los SteamID de v34.
- **Launcher:** su ventana solo navega por `cmleague.lat` y manda lo demás al navegador, donde puede no haber sesión. Ahí el botón abre Vinculación en el navegador, y el launcher actualiza el estado al volver. No hace falta publicar otra versión del launcher.

## 7. Plugins de CS:GO

- `csstv_validate_steamid "1"` en el cfg del port y en el servidor de CS:GO #1 (`38935e89`). Con `0` se acepta un SteamID que Steam todavía no validó.
- Textos del `!claim` y del aviso del Bridge (`AC-1`): mandar primero a vincular con Steam en la web.
- Los plugins de v34 (#1, #2, #3 y #4) **no se tocan**.

## 8. Manual, términos y privacidad

- **Manual:** `jugador/vincular-steamid.md`, `jugador/buscar-partida.md`, `jugador/comandos-en-el-servidor.md`, `jugador/crear-cuenta.md`, `jugador/anticheat.md`, `admin/usuarios-y-fichas.md` y `admin/anticheat.md`. Se corrige de paso que el de vincular llame "cuentas de Steam" a los SteamID de v34.
- **Privacidad:** dato nuevo (el SteamID de la cuenta de Steam; no se consulta la biblioteca), para qué se usa, quién lo ve, cuánto se guarda, y Steam como servicio externo.
- **Términos:** para jugar CS:GO hace falta una cuenta de Steam propia, una por persona. Tener el juego instalado es responsabilidad del jugador.
- Los dos, en la web y en su `.html` de `terms/`, en el mismo commit. Además, el changelog para jugadores.

## 9. Requisitos antes de empezar

- La aprobación de este plan y las dos respuestas de "A confirmar por Daniel".
- Para probar: dos cuentas de Steam.

## 10. Orden de implementación

1. Replanteo `190` en la copia local, con pruebas en una transacción con `rollback`, incluido el mismo SteamID en v34 y en CS:GO.
2. API con pruebas: respuesta falsa, repetida, vencida, de otro usuario y Steam caído.
3. Web, con el pop-up y la vinculación, y los subagentes `qa-csgo`, `qa-usuario` y `qa-admin`.
4. Plugins y cfg en el servidor local de CS:GO.
5. Manual, términos, privacidad y changelog.
6. Con el visto bueno de Daniel: respaldo, ensayo del `190` con `rollback` en producción, base, API, web y servidor de CS:GO #1, con su confirmación antes de reiniciarlo.
7. Probar en producción con una cuenta real antes de activar los modos de CS:GO.

## 11. Cómo se sabe que está bien

- Sin Steam vinculado sale el pop-up, y la base lo rechaza aunque se llame directo a la API.
- Con la cuenta vinculada entra a la cola, y el servidor lo reconoce con su alias sin escribir `!claim`.
- Un grupo con un integrante sin vincular no entra a la cola, y el mensaje dice quién falta.
- Con v34 elegido, un jugador sin Steam vinculado busca partida sin ver ningún pop-up, y la API no consulta a Steam. Al cambiar el selector a CS:GO, el pop-up sí sale.
- En v34, `!claim`, la cola, el ELO y los baneos funcionan igual que antes.
