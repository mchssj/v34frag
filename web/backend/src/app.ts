import { Scalar } from '@scalar/hono-api-reference';
import { cors } from 'hono/cors';
import { requestId } from 'hono/request-id';
import { secureHeaders } from 'hono/secure-headers';
import { z } from 'zod';
import { isAllowedOrigin } from './lib/cors';
import { errorBody, onError } from './lib/errors';
import { requestLog, withConfig } from './lib/middleware';
import type { UdpExchange } from './lib/a2s';
import { type Manual, manualVacio } from './lib/manual';
import type { MediaConverter } from './lib/media';
import { MemoryRateLimiter, type RateLimiter } from './lib/ratelimit';
import { createRouter } from './lib/router';
import { account } from './routes/account';
import { adminDemos } from './routes/admin-demos';
import { anticheat } from './routes/anticheat';
import { anticheatEvidence } from './routes/anticheat-evidence';
import { anticheatStaff } from './routes/anticheat-staff';
import { adminPlayers } from './routes/admin-players';
import { adminEmailDomains } from './routes/admin-email-domains';
import { adminBanIps } from './routes/admin-ban-ips';
import { adminVpn } from './routes/admin-vpn';
import { adminConnBlocks } from './routes/admin-conn-blocks';
import { adminMmAccepts } from './routes/admin-mm-accepts';
import { adminServers } from './routes/admin-servers';
import { adminTeams } from './routes/admin-teams';
import { auth } from './routes/auth';
import { claim } from './routes/claim';
import { community } from './routes/community';
import { custom } from './routes/custom';
import { clips } from './routes/clips';
import { bans } from './routes/bans';
import { mm } from './routes/mm';
import { bookings } from './routes/bookings';
import { vip } from './routes/vip';
import { vipExtras } from './routes/vip-extras';
import { shop } from './routes/shop';
import { shopCsgo } from './routes/shop-csgo';
import { games } from './routes/games';
import { codes } from './routes/codes';
import { hud } from './routes/hud';
import { elo } from './routes/elo';
import { events } from './routes/events';
import { eventsDraft } from './routes/events-draft';
import { live } from './routes/live';
import { manual as manualRoutes } from './routes/manual';
import { medals } from './routes/medals';
import { matches } from './routes/matches';
import { me } from './routes/me';
import { mixes } from './routes/mixes';
import { notifications } from './routes/notifications';
import { pcw } from './routes/pcw';
import { pcwPlay } from './routes/pcw-play';
import { pins } from './routes/pins';
import { tierlists } from './routes/tierlists';
import { players } from './routes/players';
import { ranking } from './routes/ranking';
import { roster } from './routes/roster';
import { seasons } from './routes/seasons';
import { servers } from './routes/servers';
import { site } from './routes/site';
import { steam } from './routes/steam';
import { system } from './routes/system';
import { teams } from './routes/teams';

// Mensajes de validación en español para el frontend.
z.config(z.locales.es());

export type AppOptions = {
  // Por defecto, contador en memoria del proceso (en Workers se usa el binding si existe).
  rateLimiter?: RateLimiter;
  // Envío UDP para el estado de los servidores (A2S). Lo pasa node.ts; el Worker no tiene UDP.
  udp?: UdpExchange;
  // La API avisa al socket del matchmaking que una cuenta pidió su estado (presencia en la cola, replanteo 63).
  mmPolled?: (userId: string) => void;
  // Manual de usuario, leído del disco por node.ts (lib/manual-node.ts). El Worker no lo tiene: queda vacío.
  manual?: Manual;
  // Conversión con ffmpeg de lo propio animado (lib/media-node.ts). La pasa node.ts; sin ella, la subida animada no está.
  media?: MediaConverter;
};

export function createApp(options: AppOptions = {}) {
  const app = createRouter();
  const rateLimiter = options.rateLimiter ?? new MemoryRateLimiter();
  const manual = options.manual ?? manualVacio();

  app.use('*', requestId());
  app.use('*', withConfig);
  app.use('*', async (c, next) => {
    c.set('rateLimiter', rateLimiter);
    c.set('udp', options.udp);
    c.set('mmPolled', options.mmPolled);
    c.set('manual', manual);
    c.set('media', options.media);
    await next();
  });
  app.use('*', requestLog);
  app.use('*', secureHeaders());
  app.use(
    '*',
    cors({
      origin: (origin, c) => (isAllowedOrigin(origin, c.var.config.corsOrigins) ? origin : null),
      allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowHeaders: ['Authorization', 'Content-Type', 'If-None-Match'],
      exposeHeaders: ['X-Request-Id', 'ETag', 'Retry-After'],
      maxAge: 600,
    }),
  );

  app.route('/', system);
  app.route('/', site);
  app.route('/', auth);
  app.route('/', me);
  app.route('/', notifications);
  app.route('/', pcw);
  app.route('/', account);
  app.route('/', community); // (replanteo 86 y 87) visitas al perfil y la página del Equipo
  app.route('/', claim); // antes que players: /players/unclaimed no es un {id}
  app.route('/', steam); // (replanteo 190) la cuenta oficial de Steam, para CS:GO
  app.route('/', ranking); // antes que players: /players/compare no es un {id}
  app.route('/', medals); // antes que players: /players/{id}/medals/progress
  app.route('/', pins); // (replanteo 123) antes que players: /players/{id}/showcase
  app.route('/', tierlists); // (replanteo 137) antes que players: /players/{id}/tierlists
  app.route('/', vipExtras); // (replanteos 140 a 142)
  app.route('/', players);
  app.route('/', teams);
  app.route('/', roster);
  app.route('/', adminPlayers);
  app.route('/', adminEmailDomains); // (replanteo 148) correos temporales bloqueados
  app.route('/', adminBanIps); // (replanteo 149) baneo por IP
  app.route('/', adminVpn); // (replanteo 165) freno de VPN
  app.route('/', adminConnBlocks); // (replanteo 162) bloqueos de KACR por reconexión
  app.route('/', adminMmAccepts); // (replanteo 169) cuánto tarda cada uno en aceptar la partida
  app.route('/', adminTeams);
  app.route('/', adminServers);
  app.route('/', adminDemos);
  app.route('/', elo);
  app.route('/', bans);
  app.route('/', vip);
  app.route('/', shop);
  app.route('/', shopCsgo);
  app.route('/', games); // (replanteo 189) juegos habilitables
  app.route('/', codes);
  app.route('/', custom); // (replanteo 113) avatar y fondo propios y denuncias de imágenes del perfil
  app.route('/', mm);
  app.route('/', bookings); // antes que servers: /servers/free no es un {id}
  app.route('/', hud);
  app.route('/', manualRoutes);
  app.route('/', seasons);
  app.route('/', matches);
  app.route('/', clips);
  app.route('/', mixes);
  app.route('/', live);
  app.route('/', events);
  app.route('/', eventsDraft); // (replanteo 173) torneo con draft de capitanes
  app.route('/', pcwPlay);
  app.route('/', servers);
  app.route('/', anticheat); // (replanteos 45 a 47 y 156 a 160) agente, Bridge y panel del anticheat
  app.route('/', anticheatEvidence);
  app.route('/', anticheatStaff);

  app.openAPIRegistry.registerComponent('securitySchemes', 'bearerAuth', {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
    description: 'El `access_token` que devuelve `POST /auth/login`.',
  });
  app.doc31('/api/openapi.json', (c) => ({
    openapi: '3.1.0',
    info: {
      title: 'v34frag API',
      version: c.var.config.GIT_SHA,
      description:
        'API de la web v34frag. Errores: `{ error: { code, message, details?, requestId } }`. ' +
        'Rutas con sesión: header `Authorization: Bearer <access_token>`.',
    },
    servers: [{ url: new URL(c.req.url).origin }],
  }));
  app.get('/api/docs', Scalar({ url: '/api/openapi.json', pageTitle: 'v34frag API' }));
  app.get('/', (c) => c.redirect('/api/docs'));

  app.notFound((c) => c.json(errorBody(c, 'NOT_FOUND', `No existe la ruta ${c.req.method} ${c.req.path}.`), 404));
  app.onError(onError);

  return app;
}

export type App = ReturnType<typeof createApp>;
