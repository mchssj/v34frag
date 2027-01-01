# La primera carga de la web y el estado de los servidores: guía de implementación

## Estado

**En producción desde el 2027-01-01** (`2abdb725`): la API a las 19:00 UTC y la web después.

## Medición

Primera visita a la portada, compilando la web antes y después:

| | Antes | Después |
|---|---|---|
| JavaScript de la carga inicial | 123 archivos, 412 KB | 42 archivos, 205 KB |
| Todo lo descargado hasta ver el título | 156 archivos, 491 KB | 96 archivos, 313 KB |
| Título visible, celular simulado | 4,66 s | 3,47 s |

Los tamaños son comprimidos. La simulación: procesador 4 veces más lento, 1,6 Mbps y 150 ms de latencia, HTTP/2, sin la API, la mitad de 3 visitas. Sirve para comparar, no dice cuánto tarda en la vida real.

`/servers/status` en producción, antes: 1,83 y 2,12 s desde la PC de Daniel, por esperar 1,5 s al #4. Después: 1,22 y 1,13 s, con 4 de 4 en línea. En la portada de producción, de 127 a 43 archivos y de 517 a 261 KB (JavaScript y estilos). Al reiniciar la API hubo un solo 502, y las 5 personas en cola siguieron en cola.

## Pruebas

- Unitarias de la API: 889, bien. Nuevas: el servidor que no responde pero consulta la base, y el caso en que ese dato no se puede leer.
- Unitarias de la web: 1028, bien.
- Tipos de las dos partes y lint de lo tocado en la web: bien.
- La prueba de las rutas marca la versión anterior de `admin.teams`.
- En un navegador, las seis páginas se descargan por separado sin errores.
- Después del despliegue, en local y como admin: las seis páginas abren con su pestaña o filtro de la URL y sin errores.

## El #4 y Garrys

Medido el 2027-01-01, con capturas de red en el VPS:

- A la PC de Daniel, `45.235.98.247:27090` le responde en 0,2 s.
- Al VPS, no: los pedidos salen y no llega ninguna respuesta, ni antes de nuestro firewall. Tampoco en el `27091`, ni saliendo desde los puertos `27005` y `27015`.
- Su plugin sí llega a la base, cada 5 segundos.

Para preguntarle a Garrys: por qué el UDP desde la IP del VPS hacia el `27090` no recibe respuesta (¿protección contra ataques?).

**Aparte:** el #4 tiene `mm_enabled = false` en la base, aunque `CLAUDE.md` dice que toma salas. Confirmar con Daniel si es a propósito.

## Despliegue (hecho)

API y después web, con `deploy/vps/desplegar.sh` desde un árbol limpio. El orden no es crítico. El reinicio de la API corta unos segundos el socket: mejor sin salas abiertas. No toca la base ni los servidores de juego.

## Cómo revertir

Volver a la versión anterior de la API y la web.
