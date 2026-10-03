import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

/** Six-digit one-time code. */
export function generateCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

/** Opaque bearer token for an applicant to act on their own application. */
export function generateToken() {
  return randomBytes(32).toString('base64url');
}

export function generateSalt() {
  return randomBytes(16).toString('hex');
}

export function hashSecret(secret: string, salt = '') {
  return createHash('sha256').update(`${salt}:${secret}`).digest('hex');
}

/** Constant-time comparison of a secret against its stored hash. */
export function matchesHash(secret: string, hash: string, salt = '') {
  const candidate = Buffer.from(hashSecret(secret, salt), 'hex');
  const stored = Buffer.from(hash, 'hex');
  return candidate.length === stored.length && timingSafeEqual(candidate, stored);
}
