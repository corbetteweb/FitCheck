import type { IncomingMessage } from 'node:http';

import { hashSecret, matchesHash } from './verification/secrets.ts';

export const MAX_BODY_BYTES = 16 * 1024;

/** A JSON reply, or an HTML page when `html` is set (used for links opened from email). */
export type Reply = { status: number; body: unknown; headers?: Record<string, string>; html?: string };

/** An error with an HTTP status and a stable code the app can show or act on. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryAfterSeconds?: number;

  constructor(status: number, code: string, message: string, retryAfterSeconds?: number) {
    super(message);
    this.status = status;
    this.code = code;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY_BYTES) throw new ApiError(413, 'body_too_large', 'Request body is too large.');
    chunks.push(chunk as Buffer);
  }
  if (!size) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new ApiError(400, 'invalid_json', 'Request body must be JSON.');
  }
}

/** A small form-encoded body (HTML form posts). */
export async function readForm(request: IncomingMessage): Promise<URLSearchParams> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY_BYTES) throw new ApiError(413, 'body_too_large', 'Request body is too large.');
    chunks.push(chunk as Buffer);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString('utf8'));
}

export function bearer(request: IncomingMessage) {
  const header = request.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7).trim() : undefined;
}

export type StaffToken = { name: string; hash: string };

/** Staff tokens come from env as "name:token,name2:token2"; only hashes are kept. */
export function parseStaffTokens(value = ''): StaffToken[] {
  return value.split(',').map((pair) => pair.trim()).filter(Boolean).flatMap((pair) => {
    const index = pair.indexOf(':');
    const name = pair.slice(0, index).trim();
    const token = pair.slice(index + 1).trim();
    return index > 0 && name && token.length >= 16 ? [{ name, hash: hashSecret(token) }] : [];
  });
}

/** Who a service may act for, e.g. "tcorbette" (recorded as "atinuda.io/tcorbette"). */
const ACTING_STAFF = /^[A-Za-z0-9._@-]{1,64}$/;

/**
 * The staff member behind a request. Staff use their own token; a trusted service such as
 * an atinuda.io staff page uses a service token and names the signed-in person in
 * `actingHeader`, so every decision is still recorded against a person.
 */
export function staffOrService(request: IncomingMessage, staff: StaffToken[], services: StaffToken[], actingHeader: string, label: string) {
  const token = bearer(request);
  const member = token ? staff.find((item) => matchesHash(token, item.hash)) : undefined;
  if (member) return member.name;
  const service = token ? services.find((item) => matchesHash(token, item.hash)) : undefined;
  if (!service) throw new ApiError(401, 'unauthorized', `${label} token required.`);
  const acting = String(request.headers[actingHeader.toLowerCase()] ?? '').trim();
  if (!ACTING_STAFF.test(acting)) throw new ApiError(400, 'acting_staff_required', `${actingHeader} must name the staff member making this request.`);
  return `${service.name}/${acting}`;
}

/** The staff member whose token authorises this request, or a 401. */
export function requireStaff(request: IncomingMessage, staff: StaffToken[], label: string) {
  const token = bearer(request);
  const member = token ? staff.find((item) => matchesHash(token, item.hash)) : undefined;
  if (!member) throw new ApiError(401, 'unauthorized', `${label} token required.`);
  return member;
}
