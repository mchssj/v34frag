---
titulo: Vincular tu cuenta del juego
resumen: En CS:S v34, tu SteamID con el comando !claim. En CS:GO, tu cuenta de Steam desde la web.
orden: 2
---

Vincular tu cuenta le dice a CM League que lo que juegas es tuyo. Desde ese momento, tus partidas suman a tu perfil y a tu ELO. Cómo se hace depende del juego:

| Juego | Qué vinculas | Cómo |
|---|---|---|
| CS:S v34 (ClientMod) | El SteamID que te da el juego. No es tu cuenta oficial de Steam | Con `!claim` en el chat, en tu primera partida |
| CS:GO | Tu cuenta oficial de Steam | Desde la web, antes de buscar partida |

Son dos cosas aparte: tener una no reemplaza a la otra, y puedes tener las dos.

## CS:GO: tu cuenta de Steam

Para buscar partida de CS:GO tienes que tener tu cuenta de Steam vinculada.

1. Elige **CS:GO** en el selector de juego de arriba.
2. Entra a **Mi perfil** › [Vinculación](/profile/link) y toca **Vincular con Steam**. Si tocas **Buscar partida** sin tenerla, la web te ofrece lo mismo.
3. Inicia sesión en la página de Steam. CM League nunca ve tu contraseña.
4. Steam te devuelve a la web con la cuenta ya vinculada.

Necesitas tener [CS:GO](https://store.steampowered.com/app/4465480/) en esa cuenta: es gratis. La web no lo revisa, así que asegúrate de vincular la cuenta con la que juegas.

- Es **una cuenta por jugador**. Para cambiarla o quitarla, escríbele a un admin.
- Es **información pública**: queda en los datos de las partidas que juegas, aunque tu perfil no la muestre.
- Si entras al servidor con otra cuenta de Steam, no te reconoce: sal y vuelve con la que vinculaste.
- En el launcher, Steam se abre en tu navegador. Inicia sesión ahí con la misma cuenta de CM League; el launcher se actualiza solo.

| Mensaje | Qué hacer |
|---|---|
| Esa cuenta de Steam ya es de otro jugador | Si es tuya, escríbele a un admin |
| Este intento de vincular venció o ya se usó | Empieza de nuevo: cada intento dura 10 minutos |
| Steam no confirmó la cuenta | Vuelve a tocar **Vincular con Steam** |
| Steam no responde en este momento | Espera unos minutos: es de Steam, no de la web |
| A un jugador de tu grupo le falta vincular su cuenta | La tiene que vincular ese jugador, desde su cuenta |

## CS:S v34: tu SteamID, paso a paso

No hace falta vincularlo antes de jugar: lo haces en tu primera partida.

1. Busca partida en [Jugar](/play) (ver [Buscar partida en el matchmaking](/help/jugador/buscar-partida)).
2. Cuando entres al servidor de la partida, la sala de la web te muestra el comando con tu código, por ejemplo `!claim ABC123`. También lo puedes generar en **Mi perfil** › [Vinculación](/profile/link).
3. Escríbelo en el chat del juego.
4. El servidor te responde en el chat y la web se actualiza sola: tu cuenta aparece en **Cuentas de juego**.

> **Ojo:** el código dura 10 minutos y se usa una sola vez. Si se vence, genera otro. Puedes generar hasta 5 por hora.

> **Ojo:** en los servidores que exigen CMLeague Anticheat tienes **90 segundos** desde que entras para escribir el `!claim`. Si no, el servidor te saca y tienes que volver a entrar (ver [Jugar con CMLeague Anticheat](/help/jugador/anticheat)).

## Si ya jugabas antes de vincular

No pierdes nada. Si jugaste con ese SteamID antes de tener cuenta en la web, al vincularla se suman a tu perfil todas esas partidas y tu ELO se calcula con ellas.

## Si juegas desde otra PC

En v34 tu SteamID puede cambiar de una PC a otra. Si entras a una partida con un SteamID que no está vinculado, el servidor te deja de espectador y te pide el `!claim`:

1. Genera un código en **Mi perfil** › [Vinculación](/profile/link).
2. Escribe `!claim` y el código en el chat de la partida.
3. El SteamID nuevo se suma a tu perfil al instante y pasas a tu equipo.

Puedes tener hasta {{claim.max_steam_ids}} SteamID de CS:S v34 en tu perfil. Si llegaste al máximo, desvincula una (**Desvincular**, en su fila) o pídele a un admin que te suba el tope.

## Qué significa cada respuesta del servidor

| Mensaje | Qué pasó y qué hacer |
|---|---|
| Listo: tu cuenta quedó vinculada | Todo bien |
| Listo: sumamos este SteamID a tu ficha | Era una cuenta extra y ya quedó sumada |
| Listo: sumamos este SteamID a tu ficha. Tu ELO se junta en uno o dos minutos | Esa cuenta ya tenía partidas: quedó sumada, y su ELO se junta con el de tu ficha en uno o dos minutos |
| Código inválido o vencido | Genera otro código en la web |
| Ese SteamID pertenece a otra cuenta | Ese SteamID ya está vinculado a otra cuenta de la web. Si es tuya, habla con un admin |
| Ese SteamID es de otra ficha | Ese SteamID tiene historial en otro perfil. Pídele a un admin que lo revise |
| Llegaste al máximo de SteamID | Ya tienes {{claim.max_steam_ids}} cuentas: desvincula una o habla con un admin |
| Demasiados intentos | Espera unos minutos y vuelve a probar |
