import type { IncomingMessage } from 'node:http';

import { ApiError, bearer, readForm, readJson, type Reply, parseStaffTokens, type StaffToken } from '../http.ts';
import { parentalRequestPage, parentalResultPage } from './parentalPage.ts';
import { matchesHash } from './secrets.ts';
import { applicantView, type ApplicationStatus, reviewerView, VerificationError, type VerificationService } from './service.ts';

/** Reviewer tokens come from REVIEWER_TOKENS="name:token,name2:token2"; only hashes are kept. */
export const parseReviewerTokens = parseStaffTokens;

/** Who may act as a reviewer of record, e.g. "atinuda.io/tcorbette". */
const ACTING_REVIEWER = /^[A-Za-z0-9._@-]{1,64}$/;

/**
 * The reviewer behind a /review request. Reviewers use their own token; a trusted service
 * such as the atinuda.io review page uses a service token and names the signed-in staff
 * member in X-Acting-Reviewer, so each decision is still recorded against a person.
 */
function reviewerFor(request: IncomingMessage, reviewers: StaffToken[], services: StaffToken[]) {
  const token = bearer(request);
  const reviewer = token ? reviewers.find((item) => matchesHash(token, item.hash)) : undefined;
  if (reviewer) return reviewer.name;
  const service = token ? services.find((item) => matchesHash(token, item.hash)) : undefined;
  if (!service) throw new ApiError(401, 'unauthorized', 'Reviewer token required.');
  const acting = String(request.headers['x-acting-reviewer'] ?? '').trim();
  if (!ACTING_REVIEWER.test(acting)) throw new ApiError(400, 'acting_reviewer_required', 'X-Acting-Reviewer must name the staff member making this request.');
  return `${service.name}/${acting}`;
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
  reviewers: StaffToken[],
  now: () => Date,
  services: StaffToken[] = [],
): Promise<Reply | undefined> {
  const { pathname } = url;
  const method = request.method;

  if (pathname === '/verification/applications' && method === 'POST') {
    const body = (await readJson(request)) as Record<string, unknown>;
    const { application, applicantToken } = await service.create({
      role: String(body.role ?? ''),
      organizationId: body.organizationId as string | undefined,
      proposedName: body.proposedName as string | undefined,
      shopName: body.shopName as string | undefined,
      website: body.website as string | undefined,
      workEmail: body.workEmail as string | undefined,
      evidenceLinks: body.evidenceLinks as string[] | undefined,
      note: body.note as string | undefined,
      preferManual: body.preferManual === true,
      applicantAgeBand: body.applicantAgeBand as string | undefined,
      parentEmail: body.parentEmail as string | undefined,
    });
    return { status: 201, body: { application: applicantView(application), applicantToken } };
  }

  // Parents and guardians approve a teen's application from the link in their email.
  const parental = pathname.match(/^\/parental-approvals\/([A-Za-z0-9_-]{20,100})$/);
  if (parental) {
    const [, token] = parental;
    const found = service.forParent(token);
    if (method === 'GET') {
      if (!found) return { status: 404, body: null, html: parentalResultPage('invalid') };
      if (found.state !== 'open') return { status: 410, body: null, html: parentalResultPage(found.state) };
      return { status: 200, body: null, html: parentalRequestPage(found.application.role, pathname) };
    }
    if (method === 'POST') {
      const form = await readForm(request);
      try {
        const application = service.parentDecides(token, form.get('decision'));
        return { status: 200, body: null, html: parentalResultPage(application.status === 'rejected' ? 'declined' : 'approved') };
      } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        const kind = error.code === 'link_expired' ? 'expired' : error.code === 'link_decided' ? 'decided' : 'invalid';
        return { status: error.status, body: null, html: parentalResultPage(kind) };
      }
    }
    throw new ApiError(405, 'method_not_allowed', 'Method not allowed.');
  }

  const applicant = pathname.match(/^\/verification\/applications\/([A-Za-z0-9_]+)(\/code|\/resend|\/parent-resend)?$/);
  if (applicant) {
    const [, id, action] = applicant;
    const token = bearer(request);
    if (!action && method === 'GET') return { status: 200, body: { application: applicantView(service.forApplicant(id, token)) } };
    if (action === '/parent-resend' && method === 'POST') return { status: 200, body: { application: applicantView(await service.resendParentRequest(id, token)) } };
    if (action === '/resend' && method === 'POST') return { status: 200, body: { application: applicantView(await service.resendCode(id, token)) } };
    if (action === '/code' && method === 'POST') {
      const body = (await readJson(request)) as Record<string, unknown>;
      return { status: 200, body: { application: applicantView(service.confirmCode(id, token, body.code)) } };
    }
    throw new VerificationError(405, 'method_not_allowed', 'Method not allowed.');
  }

  if (pathname.startsWith('/review/')) {
    const reviewer = { name: reviewerFor(request, reviewers, services) };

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
