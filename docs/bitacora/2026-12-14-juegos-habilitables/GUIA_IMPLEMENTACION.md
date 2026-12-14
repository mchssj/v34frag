# Habilitar y deshabilitar juegos desde Administración: guía de implementación

Hecho el 2026-12-14 en el worktree `v34frag-csgoport` (rama `feat/csgo-port`), probado en el ambiente `v34frag-csgoweb` contra la Supabase local. **No se desplegó nada** (Daniel: "no despliegues nada de csgo aún").

## Qué se hizo

1. **Replanteo `189_juegos_habilitables.sql`** y su inversa. Se aplicó en la base local y se probó la ida y vuelta: aplicar, revertir y comparar el esquema (`pg_dump -s`) dio idéntico. Después quedó aplicado.
2. **API:** `routes/games.ts` (las dos rutas), `app.ts` y `db/types.ts`, con la prueba `test/unit/games-routes.test.ts`.
3. **Web:** `shell/api/games.ts`, `shell/lib/game.ts`, el selector de `Topbar.tsx`, la Tienda, la pestaña `GamesTab.tsx`, los textos de los avisos y la descripción de Novedades, con sus pruebas. `schema.d.ts` regenerado.
4. **Manual, términos** (web y `.html`) y `CHANGELOG_DISCORD.txt`.
5. **Parche** `csgo_port/web/juegos_habilitables.patch`. Se armó contra la foto del ambiente con el parche del inventario aplicado (árbol `d61a9654…`), en un índice de git aparte, y se comprobó con `git apply --check -R`. El README del port tiene el orden.

## Cambios respecto del plan

- **Decisiones de Daniel:** un juego deshabilitado bloquea todo lo suyo (cola y tienda, también por la API) y CS:S v34 siempre queda habilitado.
- **La elección no se borra:** quien tenía CS:GO elegido ve v34 mientras CS:GO está deshabilitado, y vuelve solo a CS:GO cuando se habilita. El plan decía "pasa a v34".
- **Los avisos vienen encendidos aunque Novedades venga apagada.** La tarjeta de preferencias guarda solo la categoría que se toca, así que solo dejan de llegar a quien apagó Novedades a mano. Se actualizó la descripción de Novedades en Preferencias.
- **La pestaña Juegos muestra solo v34 y CS:GO,** los juegos del menú. CSSO está en `games`, pero todavía no tiene web.
- **El admin que hace el cambio también recibe el aviso** (`notify(…, p_keep_actor => true)`). Por defecto `notify` deja afuera a quien hace la acción, y Daniel, al probarlo, no lo recibió.
- **CS:GO arranca deshabilitado y sin aviso** (Daniel, 2026-12-14, al desplegar): el 189 termina con un `update games set enabled = false` directo, sin `admin_set_game_enabled`, porque CS:GO nunca estuvo habilitado y avisar "se deshabilitó" no tendría sentido. Se habilita desde la pestaña Juegos, y eso sí avisa.
- **`setGame` no elige un juego bloqueado:** así un aviso de CS:GO, al abrirlo, no cambia la web a un juego deshabilitado.

## Pruebas

| Qué | Resultado |
|---|---|
| `pruebas/prueba_189.sql` (base local, todo en `begin`/`rollback`) | Todas las comprobaciones en `t`. Errores esperados: sin ser admin; la tienda, poner, ajustar, presets y la cola con CS:GO deshabilitado; v34 no se deshabilita; juego inexistente; `permission denied` de anon. 10 cambios en un día: un aviso de cada tipo. Al otro día vuelve a avisar. El admin que lo cambia también lo recibe, quien apagó Novedades no y se saca de la cola a quien buscaba CS:GO. Salida en `salida_prueba_189.txt` |
| API `pnpm test` y `tsc` | 830 pasaron (63 archivos), con las 6 nuevas; `tsc` limpio |
| Web: `tsc -b`, `eslint .` y `vitest run` | Limpio; 971 pasaron (162 archivos) |
| Recorrido en el navegador (Playwright sin pantalla, prueba temporal ya borrada) | Con `csgo_prueba` como admin por un rato: deshabilitó CS:GO ("Se avisó a todos"). `csgo_sinvip`, con CS:GO elegido, entró en CS:S v34, vio "Se deshabilitó CS:GO por ahora" en Pendientes, CS:GO apagado en el selector y la pestaña CS:GO de la Tienda apagada. Después se habilitó y se deshabilitó dos veces más: "Hoy ya se había avisado". Con CS:GO habilitado, la Tienda volvió. Al terminar se le devolvió el rol `user` a `csgo_prueba` y se borraron los avisos de prueba y `game_status_notices` |

## Para desplegar (cuando Daniel lo pida)

1. **Base:** `189_juegos_habilitables.sql`, después del 188 (y del resto del port), en una transacción, primero con `rollback`. CS:GO queda deshabilitado sin avisar a nadie; v34 y CSSO, habilitados.
2. **Web y API:** `git apply csgo_port/web/juegos_habilitables.patch`, después de `inventario_en_perfil.patch`. Desplegar desde un árbol limpio.
3. **Servidores de juego:** no se tocan.
4. **Changelog:** publicar `CHANGELOG_DISCORD.txt` con su versión.
