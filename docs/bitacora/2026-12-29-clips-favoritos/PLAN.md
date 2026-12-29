# Clips favoritos: plan

Pedido por Daniel el 2026-12-29: marcar tus propios clips como favoritos en Mi perfil › Clips, con una estrella como la de Partidas.

En esa pantalla la estrella ya existía, pero elegía los clips **destacados** (los que se ven en la ficha pública). Decidido con Daniel:

- Los favoritos van **aparte y son privados**: los ve solo su dueño. La estrella se guarda al tocarla y hay un filtro **Favoritos**.
- **Destacar** sigue igual, pero con un ícono de pin para no confundirlos.
- Marcar es **VIP**, igual que en Partidas. Con el VIP vencido se ven y se sacan, pero no se suman.

1. **Base, replanteo `200`:** `clip_favorites` (cada cuenta ve las suyas) y `clip_favorite_set(clip, sí o no)`, que exige VIP y que el clip sea propio y tenga video.
2. **API:** `PUT` y `DELETE /me/clips/{id}/favorite`, y `favorites` en `GET /me/clips`. Un favorito viejo aparece aunque pase el tope de 200 clips de la lista.
3. **Web:** la estrella sobre la imagen del clip y el filtro.
4. Manual, términos y privacidad.
