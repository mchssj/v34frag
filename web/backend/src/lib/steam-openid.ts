import { AppError } from './errors';

// Inicio de sesión de Steam (OpenID 2.0) para vincular la cuenta de CS:GO (docs/bitacora/2026-12-18-steam-oficial-csgo).
// No usa clave de API. La cuenta solo se da por buena si Steam confirma la respuesta (`check_authentication`): lo que
// trae el navegador no prueba nada por sí solo.

export const STEAM_OPENID = 'https://steamcommunity.com/openid/login';
const NS = 'http://specs.openid.net/auth/2.0';
const SELECT = 'http://specs.openid.net/auth/2.0/identifier_select';
const CLAIMED = /^https:\/\/steamcommunity\.com\/openid\/id\/(7656119[0-9]{10}|765612[0-9]{11})$/;
/** Lo que Steam tiene que haber firmado: sin esto, alguien podría cambiar la cuenta o la dirección de vuelta. */
const MUST_SIGN = ['op_endpoint', 'claimed_id', 'identity', 'return_to', 'response_nonce', 'assoc_handle'];
const TIMEOUT_MS = 10_000;

export const returnUrl = (frontendUrl: string, state: string) => `${frontendUrl.replace(/\/+$/, '')}/steam-return?state=${state}`;

export function loginUrl(frontendUrl: string, state: string): string {
  const u = new URL(STEAM_OPENID);
  u.search = new URLSearchParams({
    'openid.ns': NS,
    'openid.mode': 'checkid_setup',
    'openid.return_to': returnUrl(frontendUrl, state),
    'openid.realm': new URL(frontendUrl).origin,
    'openid.identity': SELECT,
    'openid.claimed_id': SELECT,
  }).toString();
  return u.toString();
}

const invalid = () => new AppError(400, 'BUSINESS_RULE', 'Steam no confirmó la cuenta. Intenta vincularla de nuevo.');
const down = () =>
  new AppError(503, 'UNAVAILABLE', 'Steam no responde en este momento. Intenta de nuevo en unos minutos.', undefined, { 'Retry-After': '60' });

/** Verifica la respuesta de Steam y devuelve el SteamID64 de la cuenta. `expectedReturn`: la dirección que se le pidió. */
export async function verifySteamLogin(params: Record<string, string>, expectedReturn: string): Promise<string> {
  const get = (k: string) => params[`openid.${k}`] ?? '';
  const steamId = CLAIMED.exec(get('claimed_id'))?.[1];
  const signed = get('signed').split(',');
  if (
    get('ns') !== NS ||
    get('mode') !== 'id_res' ||
    get('op_endpoint') !== STEAM_OPENID ||
    get('return_to') !== expectedReturn ||
    !steamId ||
    get('identity') !== get('claimed_id') ||
    !MUST_SIGN.every((f) => signed.includes(f))
  )
    throw invalid();

  const body = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (k.startsWith('openid.')) body.set(k, v);
  body.set('openid.mode', 'check_authentication');
  let text: string;
  try {
    const res = await fetch(STEAM_OPENID, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'text/plain' },
      body: body.toString(),
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (res.status !== 200) throw new Error(`Steam respondió ${res.status}`);
    text = await res.text();
  } catch {
    throw down();
  }
  // Formato clave:valor, una por línea. Steam da por válida cada respuesta una sola vez.
  if (!text.split('\n').some((l) => l.trim() === 'is_valid:true')) throw invalid();
  return steamId;
}
