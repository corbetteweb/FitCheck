import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

/** Password rules and hashing (docs/accounts.md). Passwords are stored only as scrypt hashes. */
export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

const SCRYPT = { N: 16_384, r: 8, p: 1, keylen: 64 } as const;

/** A short list of passwords people commonly try; longer lists can come from a breach API later. */
const COMMON = new Set([
  'password1234', 'password12345', '123456789012', '1234567890123', 'qwertyuiop12', 'iloveyou1234', 'letmein12345',
  'welcome12345', 'wearence1234', 'fitcheck1234', 'passwordpassword', 'aaaaaaaaaaaa', 'abc123abc123', 'qwerty123456',
]);

/** A plain-language problem with a new password, or undefined. */
export function passwordProblem(password: unknown, email?: string) {
  if (typeof password !== 'string' || password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  const lower = password.toLowerCase();
  if (COMMON.has(lower) || /^(.)\1+$/.test(password)) return 'That password is too easy to guess. Try a few unrelated words.';
  if (email && lower.includes(email.toLowerCase().split('@')[0]) && email.split('@')[0].length >= 4) return 'Do not use your email address in your password.';
  return undefined;
}

function derive(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password.normalize('NFKC'), salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: 64 * 1024 * 1024 }, (error, key) => (error ? reject(error) : resolve(key)));
  });
}

/** "scrypt$N$r$p$salt$hash", so the parameters can be raised later without breaking old hashes. */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt);
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${key.toString('base64')}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [scheme, , , , salt, hash] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64');
  const actual = await derive(password, Buffer.from(salt, 'base64'));
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** Dummy work for unknown accounts, so response time does not reveal which emails exist. */
let dummy: string | undefined;
export async function burnPasswordCheck(password: string) {
  dummy ??= await hashPassword('dummy-password-for-timing');
  await verifyPassword(password, dummy);
}
