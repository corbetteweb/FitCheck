import type { IncomingMessage } from 'node:http';

import { bearer, readJson, type Reply, requireStaff, parseStaffTokens, type StaffToken } from '../http.ts';
import { applicantView, type ApplicationStatus, reviewerView, VerificationError, type VerificationService } from './service.ts';

/** Reviewer tokens come from REVIEWER_TOKENS="name:token,name2:token2"; only hashes are kept. */
export const parseReviewerTokens = parseStaffTokens;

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
  reviewers: StaffToken[],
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
    const reviewer = requireStaff(request, reviewers, 'Reviewer');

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
