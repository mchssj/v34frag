---
titulo: Grabar tus clips con el launcher
resumen: Guarda tus mejores jugadas con F8 (o solas, en un 3K, 4K, ACE o clutch), mira, recorta y ordena tus clips. Todo queda en tu PC.
orden: 25
oculta: true
---

El launcher de CMLeague puede grabar tus jugadas, como Medal o ShadowPlay: mientras el launcher está abierto, guarda los últimos segundos de toda tu pantalla, con o sin el juego, y cuando aprietas **F8** los pasa a un video. No es lo mismo que los clips destacados de la web, que salen de las demos del servidor (ver [Clips, demos y lo más destacado](/help/jugador/clips-y-demos)): estos son tuyos, en tu PC, de cualquier servidor.

No toca el juego: graba la pantalla como lo hace Windows, así que no tiene problemas con el anticheat de CMLeague ni con el de ClientMod. Usa la placa de video, así que casi no se nota en los FPS.

## Prenderlo

1. Abre el launcher (ver [Usar el launcher de CMLeague](/help/jugador/launcher)).
2. Clic derecho en el ícono de CMLeague en la bandeja › **Clips**.
3. Prende **Grabar clips**. No hace falta bajar nada: graba en la memoria con tu placa de video. Solo si después prendes la cámara o los filtros del micrófono, el launcher baja una vez el programa que hace eso (unos 140 MB).
4. Arriba a la derecha de la ventana de Clips dice **Grabando**.

Graba toda la pantalla (el monitor que elijas en **Monitor**) mientras el launcher está abierto, juegues o no. El audio del juego se suma cuando abres ClientMod. Si apagas **Grabar clips**, no graba nada.

> **Ojo:** se graba todo lo que se ve en ese monitor, también tus otras ventanas y las notificaciones. Si no quieres que algo quede en los últimos segundos, apaga **Grabar clips** un momento.

## Guardar un clip

Aprieta **F8**, en el juego o fuera de él. Se guardan los últimos 30 segundos y escuchas un "bip" corto. Si no escuchas el bip, mira la ventana de Clips: ahí dice qué pasó.

También puedes tocar **Guardar clip** en la ventana de Clips.

Los clips van a tu carpeta **Videos › CMLeague Clips**, con la fecha, el mapa y el tipo en el nombre (por ejemplo «2026-11-28 19-55-09 de_dust2 4K»). **Abrir carpeta** la abre.

## Clips automáticos

En **Clips › Configuración › Clips automáticos** puedes hacer que se guarden solos:

- **3K, 4K y ACE**: cuando haces 3 kills o más seguidas, con menos de 20 segundos entre una y otra.
- **Clutch**: cuando ganas un 1 vs 2 o más en los servidores de CMLeague.

Para darse cuenta, el launcher lee la consola del juego. Al prenderlos, agrega `-condebug` a tu ClientMod, y lo saca cuando los apagas. **Funcionan desde la próxima vez que abras ClientMod.**

> **Ojo:** usa tu nombre del juego. Si lo cambias en medio de una partida, los automáticos dejan de contar tus kills hasta que vuelvas a abrir ClientMod.

## Tus clips

En la pestaña **Galería** están todos, del más nuevo al más viejo:

- Toca uno para verlo.
- **Renombrar**: escribe el nombre y toca **Renombrar** (o Enter).
- **Favorito**: lo marca con una estrella. En el filtro, **Favoritos** muestra solo esos.
- **Editar**: toca **Editar en el editor** (o **Abrir el editor**, arriba) y se abre el editor de clips: recortas, unes varios clips, pones fundidos, cambias la velocidad y exportas el resultado.
- **Borrar**: el clip va a la Papelera de reciclaje de Windows. Si te equivocas, lo recuperas desde ahí.
- **Filtrar**: por tipo (con la tecla, 3K, 4K, ACE, clutch o favoritos) y por mapa.

## Configuración

En **Clips › Configuración**:

| Opción | Qué hace | De fábrica |
|---|---|---|
| Duración del clip | Cuánto se guarda, de 15 segundos a 5 minutos. Al lado ves cuánto pesa cada clip | 30 s |
| Calidad | **Hasta 1080p** es lo más liviano. **720p** ocupa menos lugar. **Monitor completo** si tienes un monitor de más de 1080p | Hasta 1080p |
| Cuadros por segundo | 30, 60 o 120. 120 solo vale la pena si tu monitor es de 120 Hz o más | 60 |
| Monitor | El que tiene el juego, si tienes más de uno | 1 |
| Tecla para guardar | Toca **Cambiar** y aprieta la que quieras: una tecla (F1 a F24, Insert, Home…), una combinación (Alt+F10, Ctrl+Shift+K) o un botón lateral del mouse. Esc cancela. Una letra o un número solos no se pueden, porque los usas jugando | F8 |
| Sonido al guardar | El "bip" | Sí |
| Sacar lo que no es el juego | Si haces Alt+Tab, sigue grabando, y al guardar el clip saca los ratos en que el juego no estaba al frente | Sí |
| Avisar al pasar | Te avisa cuando tus clips ocupan más de esos GB. No borra nada | 10 GB |

Un clip de 30 segundos ocupa unos 45 MB.

## Si haces Alt+Tab

Sigue grabando, sin perder lo anterior. Con la cámara o los filtros del micrófono prendidos, además, al guardar se saca del clip lo que pasó mientras estabas en otra ventana (si lo quieres dejar, apaga **Sacar lo que no es el juego**); sin ellos, el clip lo muestra tal cual y lo puedes recortar en el editor.

## Audio del juego y de otras apps

El audio de ClientMod se graba **siempre**. Con **Juego** cambias su volumen (de 0 a 200 %).

Si quieres que se oiga algo más (tu llamada de Discord, música, el navegador), en **Otras apps** prende las que quieras. **Ojo:** sin la cámara ni los filtros del micrófono, al prender cualquiera se graba todo lo que suena en la PC menos el juego. La lista muestra las que están usando el audio ahora; si falta una, ábrela, haz que suene algo y toca **Actualizar**. Las que elegiste quedan guardadas aunque las cierres, y se graban solas cuando las abres. **Volumen de las apps** cambia el de todas juntas.

## Micrófono

Prende **Grabar el micrófono** y elige cuál (o deja **El predeterminado de Windows**). Después ajusta cómo suena:

| Opción | Qué hace | De fábrica |
|---|---|---|
| Volumen | De 0 a 200 % | 100 % |
| Supresión de ruido | Saca el ventilador, el teclado y el ruido de fondo. **Normal**, **Fuerte** o **Con IA** (la que mejor deja solo la voz) | Normal |
| Cortar graves | Saca los golpes al escritorio y el zumbido eléctrico | Sí |
| Puerta de ruido | Silencia el micrófono mientras no hablas. Con **Umbral** eliges desde qué volumen deja pasar (más bajo, voces más suaves; más alto, corta más ruido) | Sí, -40 dB |
| Compresor | Empareja lo que dices bajo con lo que gritas, para que no sature | Sí |

Para saber cómo queda, toca **Probar micrófono** y habla 5 segundos: después escuchas lo que grabó **sin filtros** y **con filtros**, uno al lado del otro. Si se corta tu voz, baja el **Umbral** de la puerta; si se oye ruido, súbelo o usa **Fuerte** o **Con IA**.

## Cámara

Puedes poner tu cámara en una esquina del clip: una webcam, **DroidCam** (el celular como cámara), la cámara virtual de OBS o cualquiera que Windows reconozca.

1. Conecta la cámara (o abre DroidCam en el celular y en la PC).
2. En **Clips › Configuración › Cámara**, elígela. Si no aparece, toca **Actualizar** (en **Otras apps**).
3. Toca **Probar cámara** para ver una foto.
4. Prende **Cámara en el clip** y elige la **Posición**, el **Tamaño** y si va **Espejada**.

> **Ojo:** con la cámara, la grabación usa un poco más el procesador (alrededor de 10 % a 1080p60). Una cámara la puede usar un programa a la vez: si la tiene Discord u OBS, ciérralos o elige otra.

## Si algo no anda

- **Dice "Arrancando…" mucho rato:** espera unos segundos; si sigue, apaga y prende **Grabar clips**.
- **Dice que no encontró cómo grabar:** tu placa de video (o Windows) no deja codificar video. Prueba con otro **Monitor** o con **720p**.
- **El clip se ve negro:** prueba el juego en ventana sin bordes, o elige el otro **Monitor**.
- **No se oye el juego:** en Windows 10 anteriores a 2020 se graba todo lo que suena en la PC. Revisa el volumen de **Juego**.
- **No se oye una app:** revisa que esté prendida en **Otras apps** y que esté sonando por los parlantes o auriculares de Windows.
- **Dice que no encontró tu cámara:** se grabó sin ella. Conéctala (o abre DroidCam), toca **Actualizar** y vuelve a abrir el juego.

> **Ojo:** si compartes un clip, eres responsable de lo que muestra, incluidas las voces de otras personas que se oigan en el juego o en las apps que grabas (por ejemplo, una llamada de Discord).
