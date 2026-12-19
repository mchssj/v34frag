import type { Context } from 'hono';
import { HTTPException } from 'hono/http-exception';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { z } from 'zod';
import type { AppEnv } from './types';

export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'INVALID_CREDENTIALS'
  | 'WRONG_PASSWORD'
  | 'SAME_PASSWORD'
  | 'INVALID_LINK'
  | 'EMAIL_NOT_CONFIRMED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'BUSINESS_RULE'
  | 'RATE_LIMITED'
  | 'INVALID_FILE'
  | 'FILE_TOO_LARGE'
  | 'CONFIG_INVALID'
  | 'NOT_AVAILABLE'
  | 'NOT_A_MEMBER'
  | 'ROSTER_FULL'
  | 'COACH_NOT_ALLOWED'
  | 'REGISTRATION_CLOSED'
  | 'PLAYER_NOT_LINKED'
  | 'PCW_BANNED'
  | 'SERVER_BUSY'
  | 'VIP_REQUIRED'
  | 'UNAVAILABLE'
  // (replanteo 126) Canjear un código: el motivo exacto, para que la web elija el texto.
  | 'CODE_INVALID'
  | 'CODE_EXPIRED'
  | 'CODE_USED_UP'
  | 'CODE_ALREADY_REDEEMED'
  | 'CODE_NOT_FOR_YOU'
  | 'CODE_ALREADY_OWNED'
  | 'CODE_VIP_LIFETIME'
  | 'CODE_NO_PLAYER'
  | 'CODE_BANNED'
  // (replanteo 165) Freno de VPN: la web muestra qué hacer.
  | 'VPN_BLOCKED'
  // (replanteo 190) CS:GO: falta la cuenta de Steam (details: `me` y `others`), o ya es de otro jugador.
  | 'STEAM_NOT_LINKED'
  | 'STEAM_ACCOUNT_TAKEN'
  // (replanteo 193) La oferta terminó mientras se compraba.
  | 'PRICE_CHANGED'
  | 'INTERNAL';

export class AppError extends Error {
  constructor(
    public readonly status: ContentfulStatusCode,
    public readonly code: ErrorCode,
    message: string,
    public readonly details?: unknown,
    public readonly headers?: Record<string, string>,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const validationError = (error: z.ZodError) =>
  new AppError(
    400,
    'VALIDATION_ERROR',
    'Los datos enviados no son válidos.',
    error.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
  );

// Error que devuelven PostgREST / supabase-js.
export interface PostgrestLikeError {
  code?: string;
  message: string;
  details?: string | null;
  hint?: string | null;
}

export function fromPostgrest(err: PostgrestLikeError): AppError {
  const code = err.code ?? '';
  switch (code) {
    case 'PGRST301': // JWT inválido
    case 'PGRST303': // JWT vencido
      return new AppError(401, 'UNAUTHORIZED', 'La sesión no es válida o venció.');
    case '42501': // RLS o permiso denegado; si viene de un raise de una función, su mensaje es para el usuario
      return new AppError(403, 'FORBIDDEN', ownMessage(err.message) ?? 'No tienes permiso para hacer esto.');
    case 'PGRST116': // .single() sin filas
      return new AppError(404, 'NOT_FOUND', 'No se encontró lo que buscas.');
    case '23505':
      return new AppError(409, 'CONFLICT', ownMessage(err.message) ?? 'Ya existe un registro igual.');
    case '23503':
      return new AppError(400, 'VALIDATION_ERROR', 'Hace referencia a algo que no existe.');
    case '23514':
      // (replanteo 84) el premio: monto y divisa van juntos, y "Otra" lleva su nombre
      if (/events_prize_/.test(err.message))
        return new AppError(400, 'VALIDATION_ERROR', 'El premio necesita el monto y la divisa juntos (y el nombre de la divisa si eliges "Otra").');
      return new AppError(400, 'VALIDATION_ERROR', 'Algún dato no cumple las reglas de la base.');
    case 'P0001': // raise exception de una función SQL: el mensaje es para el usuario
      return new AppError(400, 'BUSINESS_RULE', err.message);
    case 'P0002': // no_data_found de un raise (replanteo 39): no existe lo que se pidió
      return new AppError(404, 'NOT_FOUND', err.message);
    // Códigos propios de las funciones SQL (replanteo 33): el mensaje también es para el usuario.
    case 'V3401':
      return new AppError(404, 'NOT_A_MEMBER', err.message);
    case 'V3402':
      return new AppError(409, 'ROSTER_FULL', err.message);
    case 'V3403':
      return new AppError(400, 'COACH_NOT_ALLOWED', err.message);
    case 'V3404':
      return new AppError(409, 'REGISTRATION_CLOSED', err.message);
    case 'V3405':
      return new AppError(400, 'PLAYER_NOT_LINKED', err.message, { aliases: jsonList(err.details) });
    // (replanteo 39) Choque con el estado actual; el detail, si viene, es un objeto JSON (por ejemplo `next_change_at`).
    case 'V3901':
      return new AppError(409, 'CONFLICT', err.message, jsonObject(err.details));
    // (replanteo 56) Sanción por abandonar una PCW, y un servidor que dejó de estar libre al iniciar.
    case 'V5601':
      return new AppError(403, 'PCW_BANNED', err.message);
    case 'V5602':
      return new AppError(409, 'SERVER_BUSY', err.message);
    // (replanteo 57) Aviso de la cola en Discord antes de los 15 minutos; el detail trae next_at.
    case 'V5701':
      return new AppError(409, 'CONFLICT', err.message, jsonObject(err.details));
    // (replanteo 92) Publicar una PCW es para VIP.
    case 'V8901':
      return new AppError(403, 'VIP_REQUIRED', err.message);
    // (replanteo 165) Conexión por VPN, proxy o datacenter con el freno activo.
    case 'V6501':
      return new AppError(403, 'VPN_BLOCKED', err.message);
    // (replanteo 190) La cuenta oficial de Steam, para CS:GO.
    case 'V9001':
      return new AppError(403, 'STEAM_NOT_LINKED', err.message, jsonObject(err.details));
    case 'V9002':
      return new AppError(409, 'STEAM_ACCOUNT_TAKEN', err.message);
    // (replanteo 193) La oferta terminó mientras miraba: no se cobra el precio nuevo sin avisar.
    case 'V9301':
      return new AppError(409, 'PRICE_CHANGED', err.message);
    // (replanteo 104) Límite de cambios de bloqueo en 7 días; el detail trae next_change_at.
    case 'V8904':
      return new AppError(409, 'CONFLICT', err.message, jsonObject(err.details));
    // (bitácora 2026-11-13-pool-de-conexiones) La base no da abasto: PostgREST sin conexiones libres o una consulta
    // cortada por statement_timeout. Es pasajero: 503 para que la web ofrezca reintentar.
    case 'PGRST003':
    case '57014':
      return new AppError(503, 'UNAVAILABLE', 'El servidor está ocupado. Intenta de nuevo en un momento.', undefined, { 'Retry-After': '5' });
  }
  if (code.startsWith('22')) return new AppError(400, 'VALIDATION_ERROR', 'Algún dato tiene un formato inválido.');
  return new AppError(500, 'INTERNAL', 'Error interno.', undefined);
}

/** Lista de textos que una función SQL manda en el detail del error (JSON). */
function jsonList(details: string | null | undefined): string[] {
  try {
    const v: unknown = JSON.parse(details ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Objeto JSON que una función SQL manda en el detail del error, o undefined. */
function jsonObject(details: string | null | undefined): Record<string, unknown> | undefined {
  try {
    const v: unknown = JSON.parse(details ?? '');
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

// Mensajes que genera Postgres por su cuenta (en inglés); los demás vienen de un raise y son para el usuario.
const PG_MESSAGE = /^(permission denied|new row violates|duplicate key value|insufficient privilege)/i;
const ownMessage = (m: string) => (m && !PG_MESSAGE.test(m) ? m : null);

// Error de Supabase Auth (AuthApiError y compañía): `code` es el error_code de GoTrue.
export interface AuthLikeError {
  name?: string | undefined;
  code?: string | undefined;
  status?: number | undefined;
  message: string;
}

export function fromAuthError(err: AuthLikeError): AppError {
  switch (err.code) {
    case 'invalid_credentials':
      return new AppError(401, 'INVALID_CREDENTIALS', 'Email o contraseña incorrectos.');
    case 'email_not_confirmed':
      return new AppError(403, 'EMAIL_NOT_CONFIRMED', 'Confirma tu email antes de iniciar sesión (revisa tu correo).');
    case 'user_already_exists':
    case 'email_exists':
      return new AppError(409, 'CONFLICT', 'Ya hay una cuenta con ese email.');
    case 'weak_password':
      return new AppError(400, 'VALIDATION_ERROR', 'La contraseña es demasiado débil.');
    case 'email_address_invalid':
      return new AppError(400, 'VALIDATION_ERROR', 'El email no es válido.');
    case 'validation_failed':
      return new AppError(400, 'VALIDATION_ERROR', 'Los datos enviados no son válidos.');
    case 'over_email_send_rate_limit':
    case 'over_request_rate_limit':
      return new AppError(429, 'RATE_LIMITED', 'Demasiados intentos. Espera un momento y vuelve a probar.');
    case 'signup_disabled':
      return new AppError(403, 'FORBIDDEN', 'El registro está deshabilitado.');
    case 'refresh_token_not_found':
    case 'refresh_token_already_used':
    case 'session_not_found':
    case 'session_expired':
    case 'bad_jwt':
      return new AppError(401, 'UNAUTHORIZED', 'La sesión no es válida o venció. Inicia sesión de nuevo.');
  }
  if (err.status === 401 || err.status === 403) return new AppError(401, 'UNAUTHORIZED', 'La sesión no es válida o venció.');
  // Sesión cerrada (otro dispositivo cambió la contraseña o cerró sesión): Auth responde 403 session_not_found, pero
  // supabase-js lo convierte en AuthSessionMissingError con status 400 y sin code.
  if (err.name === 'AuthSessionMissingError') {
    return new AppError(401, 'UNAUTHORIZED', 'La sesión no es válida o venció. Inicia sesión de nuevo.');
  }
  return new AppError(500, 'INTERNAL', 'Error interno.');
}

const CODE_BY_STATUS: Record<number, ErrorCode> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'FILE_TOO_LARGE',
  429: 'RATE_LIMITED',
};

export function errorBody(c: Context<AppEnv>, code: ErrorCode, message: string, details?: unknown) {
  return {
    error: { code, message, ...(details === undefined ? {} : { details }), requestId: c.get('requestId') ?? null },
  };
}

export function onError(err: Error, c: Context<AppEnv>): Response {
  if (err instanceof AppError) {
    if (err.status >= 500) logError(c, err);
    return c.json(errorBody(c, err.code, err.message, err.details), err.status, err.headers);
  }
  if (err instanceof HTTPException) {
    const code = CODE_BY_STATUS[err.status] ?? 'INTERNAL';
    if (err.status >= 500) logError(c, err);
    return c.json(errorBody(c, code, err.message || 'Error.'), err.status as ContentfulStatusCode);
  }
  logError(c, err);
  return c.json(errorBody(c, 'INTERNAL', 'Error interno. Si se repite, avisa con el requestId.'), 500);
}

// Una línea JSON por error, para leerla con `wrangler tail`. Nunca incluye el cuerpo ni los headers.
export function logError(c: Context<AppEnv>, err: unknown) {
  const e = err instanceof Error ? err : new Error(String(err));
  console.error(
    JSON.stringify({
      level: 'error',
      requestId: c.get('requestId'),
      method: c.req.method,
      path: c.req.path,
      name: e.name,
      message: e.message,
      cause: e.cause instanceof Error ? e.cause.message : e.cause,
      stack: e.stack?.split('\n').slice(0, 6).join('\n'),
    }),
  );
}
