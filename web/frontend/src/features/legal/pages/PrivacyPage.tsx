import type { ReactNode } from "react"
import { Link } from "@tanstack/react-router"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { LegalLayout, Wip, type LegalSection } from "../components/LegalLayout"
import { LEGAL_UPDATED } from "../lib/meta"

function LegalTable({
  head,
  rows,
}: {
  head: [string, string]
  rows: [string, ReactNode][]
}) {
  return (
    <div className="overflow-hidden rounded-tile border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{head[0]}</TableHead>
            <TableHead>{head[1]}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(([a, b]) => (
            <TableRow key={a}>
              <TableCell className="align-top font-medium whitespace-normal text-foreground">
                {a}
              </TableCell>
              <TableCell className="align-top whitespace-normal">{b}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}

const PROVIDERS: [string, ReactNode][] = [
  [
    "Cloudflare",
    <>
      Demos y clips, parte de la web y la protección de toda la web contra
      ataques <Wip />
    </>,
  ],
  [
    "Halver (servidor VPS)",
    "La base de datos, las cuentas y los archivos (avatares, capturas, evidencia del anticheat), la API de la web, el matchmaking y el HUD de las transmisiones",
  ],
  ["Resend", "Envío de los correos de la cuenta"],
  ["Google Drive", "Los videos de los clips"],
  [
    "Steam (Valve)",
    "Confirmar que la cuenta de Steam que vinculas para CS:GO es tuya: inicias sesión en su página y Steam nos dice solo el número de la cuenta. No le mandamos tus datos de CMLeague",
  ],
  [
    "Discord",
    "Avisos de !calladmin al staff, el aviso de la cola del matchmaking en #avisos (con el tag de quien avisa) y publicación de clips en el canal de la liga",
  ],
  ["Hosting de la web", "Servir las páginas de la web"],
]

const RETENTION: [string, string][] = [
  ["Cuenta y perfil", "Mientras tengas la cuenta"],
  ["Estadísticas, resultados y ELO", "Sin plazo: son el historial de la liga"],
  ["Demos", "Hasta 90 días (antes, las más viejas, si se llena el espacio)"],
  ["Clips", "Mientras exista la jugada en la liga"],
  ["Cada conexión a un servidor (IP, fecha y nick)", "90 días"],
  ["Intentos de conexión por IP", "90 días"],
  [
    "Bloqueos del anticheat por reconectar rápido (IP, nick, servidor y quién lo levantó); el soporte ve la IP a medias",
    "30 días",
  ],
  [
    "Ajustes internos del reparto de equipos del matchmaking",
    "Hasta que vencen (30 días por defecto, 180 como máximo); su historial, un año",
  ],
  [
    "Lista de IP usadas por cada SteamID",
    "Mientras sea necesaria para detectar evasión de baneos",
  ],
  [
    "Tu cuenta de Steam de CS:GO",
    "Mientras tengas la cuenta o hasta que un admin la quite",
  ],
  [
    "Cambios de tu cuenta de Steam (la anterior, la nueva, quién los hizo, el motivo y cuándo)",
    "Mientras exista tu ficha, para detectar evasión de baneos",
  ],
  ["Baneos y sanciones", "Sin plazo: se levantan, no se borran"],
  [
    "Registro de lo que hace el soporte (quién, qué, a quién, el motivo y cuándo)",
    "Sin plazo, como los baneos",
  ],
  ["Historial de VIP", "Mientras tengas la cuenta"],
  [
    "Avatares y fondos de miniperfil que subiste",
    "Hasta que los borres o se saquen por una denuncia, o hasta que borres la cuenta; el registro del pago, mientras tengas la cuenta",
  ],
  ["Códigos de sorteos que canjeaste", "Mientras tengas la cuenta"],
  [
    "Intentos de canjear un código que no existe: fecha, IP y los primeros 4 caracteres",
    "30 días",
  ],
  [
    "La IP con la que usas la web, con la marca de VPN, proxy o datacenter si la tiene",
    "90 días",
  ],
  [
    "Intentos frenados por VPN o proxy (cuenta, IP, qué intentaste y la lista)",
    "90 días",
  ],
  ["Amigos y solicitudes de amistad", "Mientras tengas la cuenta"],
  ["Visitas a perfiles", "30 días"],
  [
    "Historial de bloqueos del matchmaking (a quién bloqueaste y desbloqueaste)",
    "90 días",
  ],
  ["Bloqueos que no se respetaron en una partida", "Lo que exista la partida"],
  [
    "Comentarios en perfiles (también los borrados) y votos",
    "Mientras tengas la cuenta",
  ],
  [
    "Denuncias de comentarios (motivo, nota y quién la mandó)",
    "Mientras existan el comentario y tu cuenta",
  ],
  [
    "Tierlists, sus comentarios (también los borrados) y me gusta",
    "Hasta que borres la tierlist o tu cuenta",
  ],
  [
    "Denuncias de tierlists y de sus comentarios (motivo, nota, quién la mandó y el texto denunciado)",
    "Mientras exista tu cuenta",
  ],
  [
    "Partidas y clips favoritos, y búsquedas guardadas",
    "Hasta que las borres o borres tu cuenta",
  ],
  ["Chat del grupo en Jugar", "Hasta que el grupo se deshace"],
  [
    "Mensaje denunciado desde el chat del grupo",
    "Sin plazo, con la denuncia: es parte de la sanción",
  ],
  ["Ofertas de PCW que no se eligieron", "Hasta la limpieza siguiente de PCW"],
  [
    "Evidencia del anticheat",
    "30 días desde que se cierra la sesión, salvo que forme parte de una sanción en curso",
  ],
]

// Mismo texto que terms/privacidad.html (`terms/` de la raíz del repo): si cambia uno, cambia el otro. La sección de
// Google Drive es la que revisa Google para «CMLeague clips»: no cambiarla sin avisar a Daniel.
const SECTIONS: LegalSection[] = [
  {
    id: "responsable",
    title: "Quién es responsable",
    body: (
      <p>
        El responsable de tus datos es CMLeague, un proyecto independiente de
        desarrollo de software con domicilio en la provincia de Buenos Aires,
        República Argentina. Esta política se rige por la Ley 25.326 de
        Protección de los Datos Personales y su reglamentación. Para cualquier
        tema de privacidad, escríbenos a{" "}
        <a href="mailto:cmleaguev34@gmail.com">cmleaguev34@gmail.com</a> o por
        el canal de soporte del Discord (
        <a href="https://discord.gg/bn5Yxsh9tc">discord.gg/bn5Yxsh9tc</a>).
      </p>
    ),
  },
  {
    id: "datos",
    title: "Qué datos usamos",
    body: (
      <>
        <h3>Si creas una cuenta en la web</h3>
        <ul>
          <li>
            Tu correo y tu contraseña. La contraseña se guarda cifrada: nadie
            del staff puede ver la que elegiste. Si un admin te cambia la
            contraseña por una aleatoria para ayudarte a entrar, la ve una sola
            vez para pasártela y queda registrado quién lo hizo. Te recomendamos
            cambiarla apenas entres.
          </li>
          <li>
            Tu <em>tag</em> y lo que agregues a tu perfil: nombre real, país,
            rol en el juego, links de Steam, FACEIT y Discord, avatar, portada,
            biografía, preferencias y nivel de privacidad del perfil.
          </li>
          <li>
            Si vinculas tu cuenta de Steam para jugar CS:GO: su número
            (SteamID64), cuándo y cómo la vinculaste y, si un admin la cambia o
            la quita, quién, cuándo y por qué. Nunca vemos tu contraseña de
            Steam ni pedimos tu lista de juegos o de amigos.
          </li>
          <li>La fecha de tu última visita y tus notificaciones.</li>
          <li>
            Tus partidas favoritas, tus clips favoritos y tus búsquedas
            guardadas
          </li>
          <li>
            Tus equipos y cuál marcaste como principal, tus pedidos (de equipo,
            de vinculación de ficha) y tus inscripciones a torneos y PCW.
          </li>
          <li>
            Tus amigos y las solicitudes de amistad que envías y recibes (si las
            aceptaron, rechazaron o cancelaron).
          </li>
          <li>
            Las visitas a perfiles: qué perfiles públicos abres con tu sesión, y
            quién abre el tuyo.
          </li>
          <li>
            Los comentarios que dejas en perfiles y los que te dejan, y tus me
            gusta y no me gusta. Si denuncias un comentario, el motivo y la nota
            que escribes; el autor del comentario no ve quién lo denunció. Si
            tienes la insignia de cuenta verificada, su color, el motivo, qué
            admin la puso y cuándo.
          </li>
          <li>
            Tus tierlists: su nombre, sus tiers, qué jugadores y equipos pusiste
            en cada uno (y los nombres de afuera que escribiste), cuál destacas
            y en cuál se basa una copia. También los comentarios y las
            respuestas que dejas en tierlists, los me gusta que das y las
            denuncias que mandas.
          </li>
          <li>
            Las partidas y los clips tuyos que marcas como favoritos, y las
            búsquedas que guardas, con su nombre y sus filtros (VIP).
          </li>
          <li>
            Tus preferencias del matchmaking, como el autoaceptar partida y el
            mapa que eliges prevetar (VIP). La sala muestra cuántos votos tuvo
            cada mapa prevetado, no quién votó.
          </li>
          <li>
            Cuánto tardas en aceptar cada partida del matchmaking (desde que se
            arma la sala hasta que tocas Aceptar) y cuántas veces la aceptaste
            antes de tiempo. Se guarda con la sala, solo lo ven los
            administradores y se usa para detectar extensiones o programas que
            aceptan solos. No se publica.
          </li>
          <li>
            Si la liga te aplica un ajuste interno para repartir los equipos del
            matchmaking: los puntos, el motivo, quién lo puso y hasta cuándo
            vale. No se publica.
          </li>
        </ul>

        <h3>Si juegas en un servidor de la liga</h3>
        <p>Aunque no tengas cuenta, el servidor registra:</p>
        <ul>
          <li>Tu SteamID y los nicks que usas.</li>
          <li>
            Tus estadísticas de cada partida: bajas, muertes, asistencias, daño,
            headshots, rating, ELO, jugadas destacadas y resultados.
          </li>
          <li>
            El juego de cada partida (CS:S v34 o CS:GO). Tu ELO de cada juego se
            calcula aparte.
          </li>
          <li>
            La grabación de la partida (demo de SourceTV), que muestra todo lo
            que pasa en el juego, incluidos el chat escrito y el de voz.
          </li>
          <li>
            <strong>Tu dirección IP</strong>, con la fecha, el servidor y el
            nick con que te conectaste, y la cantidad de intentos de conexión de
            cada IP. Se usa para la seguridad de los servidores (por ejemplo,
            frenar ataques), para detectar evasión de baneos y cuentas
            duplicadas, para aplicar los baneos (al conectarte, el servidor
            consulta con la web si tu SteamID o tu IP están baneados) y para
            decidir si tu cuenta tiene que usar CMLeague Anticheat (si comparte
            IP con una cuenta baneada).
          </li>
          <li>
            <strong>La IP con la que usas la web</strong>, al iniciar sesión, al
            renovar la sesión y al entrar a la cola del matchmaking, con la
            primera y la última vez. Solo la ven los administradores, se usa
            para detectar cuentas duplicadas, aplicar baneos por IP y decidir si
            tu cuenta tiene que usar CMLeague Anticheat, y se borra a los 90
            días. También la comparamos con listas públicas de VPN, proxies y
            datacenters, dentro de nuestro servidor y sin mandarla a nadie: si
            coincide, tu cuenta queda marcada (solo lo ven los administradores)
            y la marca se borra con la IP.
          </li>
          <li>
            Si la web te frena por usar una VPN o un proxy, el intento: tu
            cuenta (si ya la tienes), la IP, qué intentaste y en qué lista
            estaba. Solo lo ven los administradores y se borra a los 90 días.
          </li>
          <li>
            Los avisos que haces con <code>!calladmin</code> y los baneos o
            sanciones que recibas.
          </li>
        </ul>

        <h3>Lo que subes o escribes</h3>
        <ul>
          <li>Los mensajes del chat de las partidas en la web.</li>
          <li>
            Los mensajes del chat de tu grupo en Jugar. Los ven solo los del
            grupo. Si denuncias un mensaje, guardamos una copia con la denuncia.
          </li>
          <li>
            Las PCW que publicas y las ofertas que mandas: tu equipo o tu mix,
            el roster y la hora.
          </li>
          <li>
            La configuración de tu widget para stream, si la guardas: el diseño,
            el período, las stats, los colores y tu frase. Es pública, porque es
            lo que se ve en tu stream.
          </li>
          <li>
            Las capturas y notas de los reportes de resultados <Wip />
          </li>
          <li>
            Tus configs del juego <Wip />. Al publicarlas quitamos las líneas
            con contraseñas que encontramos.
          </li>
        </ul>

        <h3>VIP, puntos y tienda</h3>
        <ul>
          <li>
            Los períodos de VIP de tu cuenta (desde y hasta cuándo), quién los
            dio y una nota interna.
          </li>
          <li>
            El pago del VIP se hace hoy por fuera de la web:{" "}
            <strong>no guardamos datos de tarjetas ni cuentas bancarias</strong>
            . Cuando la web cobre sola, los pagos los va a procesar una
            plataforma de pagos y no vamos a ver los datos de tu tarjeta.
          </li>
          <li>
            Tus compras y regalos de la tienda, lo que tienes puesto y los
            puntos o monedas VIP que te sume o reste un administrador, con el
            motivo. Los puntos que ganas jugando no se guardan aparte: se
            calculan de tus partidas.
          </li>
          <li>
            En CS:GO, los cuchillos, los guantes, las skins y los stickers que
            tienes puestos, con su desgaste, su semilla, el nombre que les
            pongas y el contador de StatTrak, que suma tus bajas con esa arma.
            Los ven en el juego todos los que juegan contigo. Los guantes, las
            skins y los stickers VIP solo se ven mientras eres VIP.
          </li>
          <li>
            En CS:GO, la pistola (USP-S o P2000) y la M4 (M4A1-S o M4A4) que
            elegiste con los comandos del chat, con tu SteamID. Se guardan en el
            servidor de juego.
          </li>
          <li>
            En CS:GO, tu inventario (lo que tienes puesto y todo lo que
            compraste: cuchillos, guantes, skins y stickers, con su nombre, su
            StatTrak y sus stickers) se ve en tu perfil, para cualquiera,
            también sin sesión, y quien es VIP puede copiar lo que tienes puesto
            como preset. Lo puedes ocultar en tu perfil, en la pestaña
            Inventario con CS:GO elegido arriba: oculto, solo lo ves tú y nadie
            lo copia.
          </li>
          <li>
            Los presets de CS:GO que guardas siendo VIP: su nombre, lo que
            guardan (cuchillo, guantes, skins, desgaste, semilla, stickers y
            nombre) y de qué jugador los copiaste. Solo los ves tú; quien te
            copió no ve tus presets ni sabe que lo copiaste, y tú tampoco lo
            sabes de otros.
          </li>
          <li>
            Los avatares y los fondos de miniperfil que subes: el archivo,
            cuándo lo subiste y cuánto pagaste. Quedan guardados en tu cuenta,
            aunque no los tengas puestos, hasta que los borres. Solo el que
            tienes puesto se ve en público: el avatar, en lugar de tu foto en
            toda la web; el fondo de miniperfil, en el lobby de Jugar. Los demás
            los ven solo tú y los administradores. Si los borras o se sacan por
            una denuncia, se borra el archivo; el registro del pago queda.
          </li>
          <li>
            Las denuncias de imágenes que haces o te hacen: quién la mandó, qué
            imagen, el motivo y la nota. Las ven solo los moderadores y los
            administradores; a quien denuncias no le decimos quién fuiste.
          </li>
          <li>
            Los reportes de jugadores que haces o te hacen: quién reporta, a
            quién, la partida o la sala, el motivo, la nota y cómo se resolvió.
            Los ven solo los moderadores y los administradores; a quien reportas
            no le decimos quién fuiste.
          </li>
          <li>
            Los códigos de sorteos que canjeas: qué código, cuándo y qué premio
            recibiste, mientras tengas la cuenta. Si escribes un código que no
            existe, guardamos la fecha, tu IP y los primeros 4 caracteres de lo
            que escribiste durante 30 días, para frenar a quien intenta
            adivinarlos.
          </li>
          <li>
            Tus misiones y si quieres aparecer en los créditos <Wip />
          </li>
        </ul>

        <h3>CMLeague Anticheat</h3>
        <p>
          Solo si instalas la aplicación y solo durante las sesiones de juego.
          Lo detallamos en la <a href="#anticheat">sección 7</a>.
        </p>

        <h3>Lo que no usamos</h3>
        <p>
          No usamos herramientas de analítica, píxeles de publicidad ni cookies
          de seguimiento. No vendemos tus datos ni los usamos para publicidad.
        </p>
      </>
    ),
  },
  {
    id: "para-que",
    title: "Para qué los usamos",
    body: (
      <>
        <ul>
          <li>Darte la cuenta, el perfil y las funciones de la web.</li>
          <li>
            Registrar las partidas, calcular el ELO, los niveles, el ranking,
            las temporadas, las medallas y los puntos.
          </li>
          <li>Organizar mixes, matchmaking, torneos y PCW.</li>
          <li>
            Moderar: revisar denuncias, aplicar baneos, detectar trampas,
            cuentas duplicadas y ataques a los servidores.
          </li>
          <li>
            Publicar demos, clips, transmisiones y el widget para streamers.
          </li>
          <li>
            Mandarte los correos de la cuenta (confirmación y cambio de
            contraseña) y las notificaciones de la web. No te mandamos
            publicidad.
          </li>
          <li>Administrar el VIP y sus ventajas.</li>
        </ul>
        <p>
          Lo hacemos porque es necesario para darte el servicio que pediste al
          registrarte o jugar, por el interés de la liga en mantener el juego
          limpio y los servidores seguros y, en el caso del anticheat, porque
          das tu consentimiento al instalarlo.
        </p>
      </>
    ),
  },
  {
    id: "publico",
    title: "Qué es público",
    body: (
      <>
        <LegalTable
          head={["Público para cualquiera", "Solo tú y el staff"]}
          rows={[
            [
              "Tu tag, tus nicks del juego, tu SteamID, tus estadísticas, tu ELO y nivel, tus partidas, demos y clips, tus equipos (el principal primero), los mensajes del chat de partidas, los baneos, si eres VIP y los cosméticos que tienes puestos. Tu portada también, salvo que tu perfil sea privado. Si eres admin, moderador o de soporte, tu rol en la página Quiénes somos; si eres VIP, tu nick y desde cuándo lo eres en su lista de agradecimiento, salvo que te ocultes desde Mi perfil › Privacidad.",
              "Tu correo, tus IP, las fechas y notas de tu VIP, tus puntos, monedas VIP y compras, tus pedidos pendientes, tus amigos y solicitudes de amistad, a quién bloqueaste en el matchmaking, y la evidencia del anticheat.",
            ],
          ]}
        />
        <p>
          El resto de tu perfil (nombre real, país, redes, biografía) se muestra
          según el nivel de privacidad que elijas: público, solo miembros o
          privado.
        </p>
        <p>
          La cuenta de Steam que vinculas para CS:GO es información pública. Tu
          perfil no la muestra, pero, igual que el SteamID de CS:S v34, el
          número queda en los datos públicos de cada partida que juegas (las
          estadísticas, el ELO y la demo), y en el servidor lo ven los demás
          jugadores. Con ese número se llega a tu perfil de Steam.
        </p>
        <p>
          En los servidores de la liga, si tu SteamID está vinculado a tu perfil
          y tu perfil no es privado, apareces con tu tag de la web; con VIP, con
          el nombre que quieras.
        </p>
        <p>
          Al terminar cada temporada publicamos el recap de cada jugador que
          jugó al menos un mix, uno por cada juego en el que jugó (sus cifras de
          la temporada comparadas con el promedio de todos, su curva de ELO, sus
          mapas, su mejor partida, sus compañeros más frecuentes y sus mejores
          clips) y las estadísticas de la web y del matchmaking de la temporada
          de cada juego, sin datos de cada jugador. Salen de partidas que ya son
          públicas. Mientras la temporada sigue en curso, solo los admins ven
          esos datos. La imagen y el PDF del recap se arman en tu navegador y no
          se suben a ningún lado.
        </p>
        <p>
          Las visitas a tu perfil las ves solo tú: cuántos jugadores lo
          visitaron y, si eres VIP, quiénes. Si visitas el perfil de alguien con
          VIP, esa persona ve que lo visitaste, salvo que seas VIP y uses
          «navegar sin dejar rastro» (hasta 15 perfiles por semana).
        </p>
        <p>
          Los comentarios de un perfil los ve cualquiera, también sin sesión,
          con el nick, la foto, el nivel y la insignia de quien comentó. Los me
          gusta y no me gusta se ven solo como números: nadie más que tú sabe
          cómo votaste. Un comentario borrado deja de verse, pero lo guardamos
          con quién lo borró y cuándo, por si hace falta revisar un caso de
          acoso. La insignia de verificado se ve en tu perfil y en tus
          comentarios.
        </p>
        <p>
          Las tierlists las ve cualquiera, con su contenido, tu nick y el total
          de me gusta (no quién los dio). Tu ficha puede aparecer en las
          tierlists que arman otros jugadores, con tu nick y tu foto al día,
          como en el ranking. Si alguien copia una tierlist, la copia muestra tu
          nick como autor de la original. Al borrar una tierlist o tu cuenta, se
          borran tus tierlists con sus comentarios y me gusta.
        </p>
        <p>
          Tus partidas y clips favoritos, tus búsquedas guardadas y el desglose
          de tu ELO los ves solo tú. Con los filtros del ranking sales con lo
          que ya es público: tu nick, tu foto, tu equipo, tus estadísticas, si
          eres VIP, tu mapa más jugado y tu última partida; tu país, solo si tu
          perfil no es privado. La tarjeta de stats se arma en tu navegador: no
          la guardamos.
        </p>
        <p>
          En un torneo histórico (el registro de un torneo jugado antes o fuera
          de la plataforma) publicamos el nombre, la sigla y el logo de los
          equipos, sus resultados y, si quien lo sube los carga, los jugadores
          de cada equipo. Si el jugador tiene perfil en CMLeague, el torneo
          aparece en su perfil; si no, publicamos solo el nombre que se cargó,
          en ese torneo. Si apareces en uno y quieres que corrijamos o quitemos
          tu nombre, escríbenos.
        </p>
        <p>
          En un torneo con draft de capitanes publicamos la lista de anotados y,
          cuando el draft está por empezar, quiénes son capitanes, el puesto y
          el puntaje de cada anotado para el draft (que sale de su ELO y de su
          rating), su ELO, su rating, cuántos mixes jugó, en qué bombo quedó y a
          quién eligió cada capitán. Las categorías internas y los cambios que
          hace el organizador entre bombos los ven solo el organizador, los
          moderadores y los admins (en público, un capitán puesto a mano lleva
          la marca "A mano"; los demás cambios no se ven). Si reportas el nombre
          de un equipo, el equipo no ve quién lo reportó; el staff sí.
        </p>
        <p>
          En los mix y en el matchmaking, el servidor te pone el nick de tu
          ficha (el nombre de tu cuenta), si tu SteamID está vinculado: lo ven
          los demás jugadores, el SourceTV y las demos de la partida. Para eso,
          al conectarte el servidor consulta tu nick y si eres VIP.
        </p>
      </>
    ),
  },
  {
    id: "terceros",
    title: "Con quién los compartimos",
    body: (
      <>
        <p>
          Solo con los servicios que usamos para que CMLeague funcione, que
          guardan los datos por nosotros:
        </p>
        <LegalTable head={["Servicio", "Para qué"]} rows={PROVIDERS} />
        <ul>
          <li>
            Algunos servidores de la liga son de otras comunidades que usan
            nuestros plugins. Sus dueños y admins pueden ver en su servidor lo
            mismo que cualquier servidor de Counter-Strike: tu nick, tu SteamID
            y tu IP.
          </li>
          <li>
            Varios de estos servicios guardan los datos fuera de la Argentina:
            la base de datos, las cuentas y los archivos están en nuestro
            servidor VPS (Halver), en São Paulo, Brasil. Hasta el 2026-11-26
            estaban en un servidor VPS de OVH en Beauharnois, Canadá, que guarda
            una copia de esa fecha hasta darlo de baja. Hasta el 2026-11-03
            estaban en Supabase, en el oeste de Estados Unidos (Oregón), que
            guarda una copia de esa fecha hasta borrarla, como mucho el
            2026-12-03. Cloudflare, Google, Discord y Resend pueden guardarlos
            en otros países. Al usar CMLeague prestas tu consentimiento para esa
            transferencia internacional, en los términos del artículo 12 de la
            Ley 25.326. Elegimos proveedores con medidas de seguridad
            reconocidas.
          </li>
          <li>Podemos entregar datos si una autoridad lo exige por ley.</li>
        </ul>
      </>
    ),
  },
  {
    id: "plazos",
    title: "Cuánto tiempo los guardamos",
    body: <LegalTable head={["Dato", "Plazo"]} rows={RETENTION} />,
  },
  {
    id: "anticheat",
    title: "CMLeague Anticheat",
    body: (
      <>
        <ul>
          <li>
            Antes de empezar, la aplicación te pide que aceptes los términos y
            esta política. Si no aceptas, no recopila nada, pero no vas a poder
            jugar las partidas que la exigen.
          </li>
          <li>
            Mientras está abierta, cada 10 a 30 segundos envía un aviso de que
            sigue abierta, con su versión y su huella, qué juego está abierto
            (ClientMod, CS:GO o CS Source Offensive), si se abrió con el
            anticheat de ClientMod (EAC), los puertos de red del juego y unos
            identificadores del hardware de tu PC. Esos identificadores se
            guardan solo como una huella cifrada que no permite recuperarlos, y
            sirven para que una PC baneada no pueda volver con otra cuenta. Si
            detecta abierto un programa de trampa ya conocido por la liga, esa
            huella y la IP de la conexión se usan para banear automáticamente la
            PC y la IP.
          </li>
          <li>
            <strong>La evidencia la junta solo con una sesión abierta</strong>,
            mientras juegas en un servidor de la liga que la exige:
            <ul>
              <li>
                La lista de procesos abiertos y sus cambios: nombre, ruta,
                huella (SHA-256), firma y editor de cada programa. Tu carpeta de
                usuario se reemplaza por <code>%USERPROFILE%</code>, así que no
                se ve tu nombre de usuario de Windows.
              </li>
              <li>
                Datos técnicos del juego y de tu PC: los archivos que carga el
                juego, los programas y ventanas que interactúan con él, los
                drivers cargados y las huellas de los archivos de ClientMod.
              </li>
              <li>
                <strong>Capturas de toda la pantalla</strong> donde está el
                juego, cada 30 a 35 segundos y cuando el staff pide una, sin
                aviso, con el juego al frente. Si algo tuyo está en esa pantalla
                (una notificación, un chat), puede salir en la captura. Si el
                juego está detrás de otra ventana, se captura solo la ventana
                del juego, sin el resto de la pantalla. Minimizado, no se
                captura nada.
              </li>
            </ul>
          </li>
          <li>
            No se inyecta en el juego ni lo modifica, no abre tus archivos
            personales, no usa tu micrófono ni tu cámara y, fuera de las
            sesiones, no junta evidencia.
          </li>
          <li>
            Los datos de vinculación se guardan cifrados en tu PC, en{" "}
            <code>%LOCALAPPDATA%\CMLeagueAC</code>.
          </li>
          <li>
            La evidencia la ve solo el staff, en un almacenamiento privado. Las
            capturas se borran a los 7 días y el resto a los 30. El sistema no
            decide ni sanciona solo: lo revisa una persona.
          </li>
          <li>
            Puedes desinstalar la aplicación cuando quieras y pedir que se borre
            tu evidencia, salvo la que forme parte de una sanción en curso.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "clips",
    title: "«CMLeague clips» y Google Drive",
    body: (
      <>
        <p>
          «CMLeague clips» es una herramienta interna de la liga. Corre en una
          computadora del administrador y usa la API de Google Drive con el
          permiso <code>drive.file</code>, que solo da acceso a los archivos que
          la propia aplicación crea.
        </p>
        <ul>
          <li>
            Sube a la cuenta de Google Drive del administrador de la liga los
            videos de las jugadas destacadas (aces, multikills y clutches),
            grabados a partir de las demos de las partidas.
          </li>
          <li>
            Comparte esos videos con «cualquiera con el enlace», para que se
            puedan ver en la web de la liga.
          </li>
          <li>Borra los videos que ya no corresponden a ninguna jugada.</li>
        </ul>
        <p>
          La aplicación{" "}
          <strong>no lee, no modifica y no borra ningún otro archivo</strong> de
          Google Drive, y no accede a otros datos de la cuenta de Google
          (correo, contactos, calendario ni ningún otro servicio). Ningún
          jugador ni visitante inicia sesión con Google en esta aplicación: la
          usa solo el administrador. La aplicación no comparte con terceros
          ningún dato obtenido de Google y no lo usa para publicidad.
        </p>
        <p>
          Los videos son grabaciones del juego, en primera persona del jugador
          que hizo la jugada. Muestran lo mismo que la demo de la partida: el
          mapa, los nombres que los jugadores usaban dentro del juego y el
          registro de eliminaciones. También se escucha lo que los jugadores
          dijeron por el chat de voz durante la jugada, igual que en la partida.
          No incluyen cámara ni ningún dato personal fuera del juego. Las
          mejores jugadas también se publican en el canal de clips del Discord
          de la liga.
        </p>
      </>
    ),
  },
  {
    id: "navegador",
    title: "Lo que guarda tu navegador",
    body: (
      <>
        <p>
          La web guarda en el almacenamiento local de tu navegador la sesión
          iniciada, tu tema y algunas preferencias de la pantalla. Sirven solo
          para que la web funcione: no te siguen por otros sitios. Si los
          borras, se cierra la sesión.
        </p>
        <p>
          <strong>Launcher de escritorio</strong>. Es la misma web en una
          ventana propia para Windows, con la misma cuenta: no junta datos
          nuevos. En tu PC guarda tu sesión, su configuración (por ejemplo, si
          abre con Windows o si muestra tu estado en Discord) y la carpeta de
          ClientMod. Para conectarte a una sala, agrega por un momento la
          dirección y la contraseña de la sala a <code>clientmod.ini</code> y la
          saca cuando se abre el juego. Las demos que bajas desde el launcher
          las guarda en la carpeta <code>cstrike</code> de ClientMod. Si lo
          activas en su configuración, muestra en tu Discord lo que estás
          haciendo («Buscando partida», «Jugando 5v5 · de_dust2»); Discord lo ve
          igual que el resto de tu actividad. Para saber si hay una versión
          nueva, consulta nuestro almacenamiento de Cloudflare (
          <code>descargas.cmleague.lat</code>). No lee tus otros programas ni
          archivos (salvo los del juego que usan los clips, abajo), y no toca el
          juego mientras juegas.
        </p>
        <p>
          <strong>Clips del launcher</strong> <Wip />. Si prendes{" "}
          <strong>Grabar clips</strong>, mientras ClientMod está abierto el
          launcher graba en tu PC los últimos segundos de tu monitor y el audio
          del juego. Solo si los eliges, también el audio de otras apps (por
          ejemplo Discord o tu navegador), tu micrófono y tu cámara. Los guarda
          en <code>{"Videos\\CMLeague Clips"}</code> cuando aprietas la tecla.
          Para los clips automáticos lee la consola que escribe el juego (
          <code>console.log</code>, con <code>-condebug</code>, que agrega a{" "}
          <code>clientmod.ini</code> mientras estén prendidos) y tu nombre de{" "}
          <code>config.cfg</code>. Todo queda en tu PC: no se sube nada a
          CMLeague. La primera vez baja ffmpeg (el programa que graba) de{" "}
          <code>descargas.cmleague.lat</code>.
        </p>
      </>
    ),
  },
  {
    id: "seguridad",
    title: "Seguridad",
    body: (
      <p>
        Las contraseñas se guardan cifradas, las IP y la evidencia del anticheat
        solo las leen los administradores, y el acceso a los datos está limitado
        por reglas en la base de datos. Ningún sistema es perfecto: si
        detectamos un problema de seguridad que afecte tus datos, te lo
        avisamos.
      </p>
    ),
  },
  {
    id: "menores",
    title: "Menores de edad",
    body: (
      <p>
        Para crear una cuenta necesitas tener al menos 13 años. Si eres menor de
        edad en tu país, necesitas el permiso de tu madre, padre o tutor, sobre
        todo para instalar el anticheat o pagar el VIP. Si nos enteramos de que
        una cuenta es de alguien menor de esa edad, la cerramos.
      </p>
    ),
  },
  {
    id: "derechos",
    title: "Tus derechos",
    body: (
      <>
        <p>Puedes pedirnos:</p>
        <ul>
          <li>
            <strong>Ver</strong> qué datos tuyos tenemos.
          </li>
          <li>
            <strong>Corregirlos</strong>: casi todo lo puedes cambiar tú mismo
            desde tu perfil.
          </li>
          <li>
            <strong>Borrarlos</strong>: borramos tu cuenta y tus datos
            personales (correo, nombre real, redes, avatar, configs) y los
            videos que pidas. Tus estadísticas y resultados quedan sin tu
            cuenta, porque son parte del historial de la liga y de los otros
            jugadores. Los baneos y lo necesario para que se cumplan también
            quedan.
          </li>
          <li>
            <strong>Oponerte</strong> a un uso o{" "}
            <strong>retirar tu consentimiento</strong> del anticheat.
          </li>
        </ul>
        <p>
          Escríbenos a{" "}
          <a href="mailto:cmleaguev34@gmail.com">cmleaguev34@gmail.com</a> desde
          el correo de tu cuenta, o por el canal de soporte del Discord. Podemos
          pedirte algo que confirme que la cuenta es tuya. Respondemos los
          pedidos de acceso dentro de los 10 días corridos y los de corrección o
          borrado dentro de los 5 días hábiles, como fija la Ley 25.326.
        </p>
        <p className="text-[13px]">
          El titular de los datos personales tiene la facultad de ejercer el
          derecho de acceso a los mismos en forma gratuita a intervalos no
          inferiores a seis meses, salvo que se acredite un interés legítimo al
          efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley
          N° 25.326. La AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su
          carácter de Órgano de Control de la Ley N° 25.326, tiene la atribución
          de atender las denuncias y reclamos que interpongan quienes resulten
          afectados en sus derechos por incumplimiento de las normas vigentes en
          materia de protección de datos personales.
        </p>
      </>
    ),
  },
  {
    id: "cambios",
    title: "Cambios y contacto",
    body: (
      <p>
        Si cambiamos esta política, actualizamos la fecha de arriba y, si el
        cambio es importante, lo avisamos en la web o en el Discord. Para
        cualquier duda, escríbenos a{" "}
        <a href="mailto:cmleaguev34@gmail.com">cmleaguev34@gmail.com</a> o por
        el canal de soporte del Discord.
      </p>
    ),
  },
]

export function PrivacyPage() {
  return (
    <LegalLayout
      eyebrow="Legales"
      title="Política de privacidad"
      updated={LEGAL_UPDATED}
      sections={SECTIONS}
      intro={
        <>
          <p>
            CMLeague es una liga comunitaria de Counter-Strike: Source v34. Esta
            política explica qué datos tuyos usamos, para qué, quién los ve,
            cuánto tiempo los guardamos y cómo pedir que los corrijamos o los
            borremos. Vale para la web cmleague.lat, los servidores de la liga y
            sus plugins, el Discord, la aplicación CMLeague Anticheat y la
            aplicación «CMLeague clips». Junto con los{" "}
            <Link to="/terminos">términos y condiciones</Link>, es lo que
            aceptas al usar CMLeague.
          </p>
          <p>
            Algunas funciones que se describen acá{" "}
            <strong>todavía no están disponibles o están en prueba</strong>.
            Están incluidas para que sepas desde ahora qué van a usar cuando
            salgan.
          </p>
        </>
      }
    />
  )
}
