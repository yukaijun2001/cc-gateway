import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const STEP_SECONDS = 30;
const DIGITS = 6;

export function randomTotpSecret(bytes = 20): string {
  const input = randomBytes(bytes);
  let bits = 0;
  let value = 0;
  let output = '';
  for (const byte of input) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      output += ALPHABET[(value >>> bits) & 31];
    }
  }
  if (bits > 0) output += ALPHABET[(value << (5 - bits)) & 31];
  return output;
}

function decodeBase32(value: string): Buffer {
  const normalized = value.replace(/[\s=-]/g, '').toUpperCase();
  if (!normalized || /[^A-Z2-7]/.test(normalized)) throw new Error('Invalid TOTP secret');
  let bits = 0;
  let current = 0;
  const bytes: number[] = [];
  for (const character of normalized) {
    current = (current << 5) | ALPHABET.indexOf(character);
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((current >>> bits) & 0xff);
    }
  }
  return Buffer.from(bytes);
}

function hotp(secret: string, counter: number): string {
  if (!Number.isSafeInteger(counter) || counter < 0) throw new Error('Invalid TOTP counter');
  const key = decodeBase32(secret);
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(counter));
  const digest = createHmac('sha1', key).update(message).digest();
  const offset = digest[digest.length - 1]! & 0x0f;
  const binary = ((digest[offset]! & 0x7f) << 24)
    | ((digest[offset + 1]! & 0xff) << 16)
    | ((digest[offset + 2]! & 0xff) << 8)
    | (digest[offset + 3]! & 0xff);
  return String(binary % 10 ** DIGITS).padStart(DIGITS, '0');
}

export function totpCode(secret: string, timestamp = Date.now()): string {
  return hotp(secret, Math.floor(timestamp / 1000 / STEP_SECONDS));
}

export function matchingTotpStep(secret: string, supplied: unknown, timestamp = Date.now(), window = 1): number | null {
  if (typeof supplied !== 'string' || !/^\d{6}$/.test(supplied) || !Number.isFinite(timestamp) || timestamp < 0) return null;
  if (!Number.isSafeInteger(window) || window < 0 || window > 1) return null;
  const counter = Math.floor(timestamp / 1000 / STEP_SECONDS);
  for (let offset = window; offset >= -window; offset -= 1) {
    if (counter + offset < 0) continue;
    let expected: string;
    try { expected = hotp(secret, counter + offset); } catch { return null; }
    const left = Buffer.from(expected);
    const right = Buffer.from(supplied);
    if (left.length === right.length && timingSafeEqual(left, right)) return counter + offset;
  }
  return null;
}

export function verifyTotp(secret: string, supplied: unknown, timestamp = Date.now(), window = 1): boolean {
  return matchingTotpStep(secret, supplied, timestamp, window) !== null;
}

export function totpUri(secret: string, account: string, issuer = 'Claude Gateway'): string {
  const label = `${issuer}:${account}`;
  const params = new URLSearchParams({ secret, issuer, algorithm: 'SHA1', digits: String(DIGITS), period: String(STEP_SECONDS) });
  return `otpauth://totp/${encodeURIComponent(label)}?${params.toString()}`;
}
