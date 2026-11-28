---
titulo: Frenar las VPN y los proxies
resumen: Las dos etapas (marcar y frenar), los relevos, las excepciones y cómo leer los números antes de empezar a frenar.
orden: 10
---

Un jugador baneado puede volver con otra cuenta, y si además le baneaste la IP, le alcanza con una VPN. Por eso la web compara la IP de cada cuenta con listas públicas de **VPN**, **datacenters** (servidores en la nube, que es donde corren los proxies) y **relevos de privacidad**. Todo se hace en Administración › [Usuarios](/admin/users?tab=vpn), pestaña **VPN**.

Las listas se actualizan solas una vez por día. La IP no se manda a ningún servicio de afuera: se compara dentro de nuestro servidor.

## Las dos etapas

| Etapa | Qué pasa |
|---|---|
| **Solo marca** | Es como empieza. Cuando alguien inicia sesión o entra a la cola desde una IP de las listas, su cuenta queda marcada. No se frena a nadie |
| **Frenando** | Desde una VPN, un proxy o un datacenter no se puede **crear una cuenta**, **entrar a la cola**, **unirse a un grupo** ni **aceptar una partida**. La persona ve "Desactiva la VPN o el proxy para buscar partida" |

Para pasar de una a otra, toca **Empezar a frenar** (pide confirmar) o **Volver a solo marcar**.

> **Ojo:** las listas se equivocan. Antes de frenar, deja al menos dos semanas en **Solo marca** y revisa las cuentas marcadas.

## Cómo leer los números

Arriba de todo ves, para los últimos 7 y 14 días, cuántas cuentas usaron la web, cuántas de ellas quedaron marcadas en cada lista y cuántos intentos se frenaron.

- Abre **Cuentas marcadas** y mira quiénes son. Si hay muchos jugadores conocidos, que juegan desde su casa, la lista está agarrando conexiones normales: no conviene frenar todavía.
- Si los marcados son pocos, y sobre todo cuentas nuevas o de baneados, el freno va a hacer lo que tiene que hacer.
- Debajo de los números ves cada lista, con cuántos rangos tiene y cuándo se revisó. Si una dice **sin cambios**, la descarga de ese día falló y quedó la del día anterior: no hace falta hacer nada.

## Los relevos

**Cloudflare WARP** (la app 1.1.1.1) e **iCloud Private Relay** (de los iPhone y las Mac) esconden la IP, pero los usa mucha gente que no busca esconderse. Por eso se marcan como **Relevo (WARP o iCloud)** y **no se frenan**, aunque estés en **Frenando**. Si ves que los baneados vuelven por ahí, prende **Frenar también los relevos**.

## Excepciones

Alguien que necesita usar una VPN (por ejemplo, desde la red del trabajo) puede tener una excepción:

1. En **Cuentas marcadas**, busca la cuenta.
2. Toca **Dar excepción** y confirma. Si la cuenta tiene ficha, la excepción es para la ficha.

En **Excepciones** ves todas y con **Quitar** sacas una. Al crear una cuenta no hay excepción posible, porque todavía no hay cuenta: esa persona tiene que registrarse sin la VPN.

## Intentos frenados

En **Intentos frenados** quedan los de los últimos 90 días: quién, desde qué IP y qué intentó (crear cuenta, entrar a la cola, grupo o aceptar). Sirve para atender a quien escribe por Discord diciendo que no puede jugar.

## La marca en las IPs

En el detalle de un baneo, en **IPs y rangos**, cada IP que cae en una lista tiene su marca: **VPN**, **Datacenter** o **Relevo (WARP o iCloud)**. Sirve para encontrar cuentas repetidas aunque el freno esté en **Solo marca**.

## Lo que no cubre

- **Los servidores no se enteran.** Quien entra a un servidor sin pasar por la cola (un mix libre) no pasa por este freno.
- **Cambiar de conexión.** Alguien puede crear la cuenta y buscar partida desde los datos del celular, y después jugar desde donde quiera.
- **VPN que no están en las listas.** Las nuevas, o las que usan conexiones de casas, no aparecen hasta que las listas las suman, y algunas nunca.
- **Los reemplazos.** Tomar un lugar desde un link de reemplazo no pasa por el freno.
