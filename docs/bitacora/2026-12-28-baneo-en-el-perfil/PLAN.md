# El baneo en el perfil y banear desde ahí: plan

Pedido por Daniel el 2026-12-28, para ser más transparentes.

1. **Aviso en el perfil:** cualquiera ve que el jugador está baneado, hasta cuándo (o que es permanente) y el motivo. Nunca las notas internas, la IP ni quién lo baneó (Daniel). Es el del juego elegido arriba o el de todos.
2. **Botón Banear** para soporte, moderadores y admins: abre la misma ventana de Baneos (`BanDialog`), con el jugador elegido y las reglas de cada rol.

La API ya da lo necesario (`GET /players/{id}/bans` es pública y `POST /admin/bans` valida el rol en la base): solo cambia la web. De la descripción solo se muestra la que hace de motivo ("Otros" y los baneos viejos sin motivo de la lista).
