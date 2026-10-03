import type { IncomingMessage } from 'node:http';

import { matchesHash, hashSecret } from './secrets.ts';
import { applicantView, type ApplicationStatus, reviewerView, VerificationError, type VerificationService } from './service.ts';

export const MAX_BODY_BYTES = 16 * 1024;

export type Reply = { status: number; body: unknown; headers?: Record<string, string> };

/** Reviewer tokens come from REVIEWER_TOKENS="name:token,name2:token2"; only hashes are kept. */
export function parseReviewerTokens(value = '') {
  return value.split(',').map((pair) => pair.trim()).filter(Boolean).flatMap((pair) => {
    const index = pair.indexOf(':');
    const name = pair.slice(0, index).trim();
    const token = pair.slice(index + 1).trim();
    return index > 0 && name && token.length >= 16 ? [{ name, hash: hashSecret(token) }] : [];
  });
}

export async function readJson(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY_BYTES) throw new VerificationError(413, 'body_too_large', 'Request body is too large.');
    chunks.push(chunk as Buffer);
  }
  if (!size) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new VerificationError(400, 'invalid_json', 'Request body must be JSON.');
  }
}

function bearer(request: IncomingMessage) {
  const header = request.headers.authorization;
  return header?.startsWith('Bearer ') ? header.slice(7).trim() : undefined;
}

const STATUSES: ApplicationStatus[] = ['awaiting_code', 'pending_review', 'approved', 'rejected'];

/**
 * /verification/* for applicants (authorised by the token returned at creation) and
 * /review/* for the Atinuda review team (authorised by reviewer tokens).
 * Returns undefined when the path is not a verification route.
 */
export async function handleVerificationRoute(
  request: IncomingMessage,
  url: URL,
  service: VerificationService,
  reviewers: { name: string; hash: string }[],
  now: () => Date,
): Promise<Reply | undefined> {
  const { pathname } = url;
  const method = request.method;

  if (pathname === '/verification/applications' && method === 'POST') {
    const body = (await readJson(request)) as Record<string, unknown>;
    const { application, applicantToken } = await service.create({
      role: String(body.role ?? ''),
      organizationId: body.organizationId as string | undefined,
      proposedName: body.proposedName as string | undefined,
      website: body.website as string | undefined,
      workEmail: body.workEmail as string | undefined,
      evidenceLinks: body.evidenceLinks as string[] | undefined,
      note: body.note as string | undefined,
      preferManual: body.preferManual === true,
    });
    return { status: 201, body: { application: applicantView(application), applicantToken } };
  }

  const applicant = pathname.match(/^\/verification\/applications\/([A-Za-z0-9_]+)(\/code|\/resend)?$/);
  if (applicant) {
    const [, id, action] = applicant;
    const token = bearer(request);
    if (!action && method === 'GET') return { status: 200, body: { application: applicantView(service.forApplicant(id, token)) } };
    if (action === '/resend' && method === 'POST') return { status: 200, body: { application: applicantView(await service.resendCode(id, token)) } };
    if (action === '/code' && method === 'POST') {
      const body = (await readJson(request)) as Record<string, unknown>;
      return { status: 200, body: { application: applicantView(service.confirmCode(id, token, body.code)) } };
    }
    throw new VerificationError(405, 'method_not_allowed', 'Method not allowed.');
  }

  if (pathname.startsWith('/review/')) {
    const token = bearer(request);
    const reviewer = token ? reviewers.find((item) => matchesHash(token, item.hash)) : undefined;
    if (!reviewer) throw new VerificationError(401, 'unauthorized', 'Reviewer token required.');

    if (pathname === '/review/applications' && method === 'GET') {
      const status = (url.searchParams.get('status') ?? 'pending_review') as ApplicationStatus;
      if (!STATUSES.includes(status)) throw new VerificationError(400, 'invalid_status', `status must be one of: ${STATUSES.join(', ')}`);
      return { status: 200, body: { applications: service.queue(status).map((item) => reviewerView(item, now())) } };
    }
    const review = pathname.match(/^\/review\/applications\/([A-Za-z0-9_]+)(\/decision)?$/);
    if (review) {
      const [, id, decision] = review;
      if (!decision && method === 'GET') return { status: 200, body: { application: reviewerView(service.get(id), now()) } };
      if (decision && method === 'POST') {
        const body = (await readJson(request)) as Record<string, unknown>;
        return { status: 200, body: { application: reviewerView(service.decide(id, reviewer.name, body.outcome, body.reason), now()) } };
      }
    }
    throw new VerificationError(404, 'not_found', 'Route not found.');
  }

  return undefined;
}
