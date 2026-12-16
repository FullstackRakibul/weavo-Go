/**
 * Reads a JWT for display. It never verifies a signature: only mail-api
 * can, and the console must show tokens exactly as typed, even broken ones.
 */
import { JsonObject, isJsonObject } from '../data/mail-console.models';

export interface JwtParts {
  header: string;
  payload: string;
  signature: string;
  /** Decoded header and payload; null when a part is not base64url JSON. */
  headerJson: JsonObject | null;
  claims: JsonObject | null;
}

export function splitJwt(token: string): JwtParts {
  const [header = '', payload = '', ...rest] = token.trim().split('.');
  const signature = rest.join('.');
  return { header, payload, signature, headerJson: decodePart(header), claims: decodePart(payload) };
}

export function decodePart(part: string): JsonObject | null {
  if (!part) return null;
  try {
    const parsed: unknown = JSON.parse(base64UrlDecode(part));
    return isJsonObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function base64UrlEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function base64UrlDecode(part: string): string {
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** `exp` of a JWT in milliseconds, or null. */
export function jwtExpiry(token: string): number | null {
  const exp = splitJwt(token).claims?.['exp'];
  return typeof exp === 'number' ? exp * 1000 : null;
}
