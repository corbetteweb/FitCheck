import type { IncomingMessage } from 'node:http';

import { ApiError, bearer, readJson, type Reply, type StaffToken, staffOrService } from '../http.ts';
import type { VerificationService } from '../verification/service.ts';
import { PROFILE_LIMITS, type StylistProfileService } from './service.ts';

const MAX_FILTER = 60;

/**
 * Stylist profiles. Public: GET /stylists (with ?specialty=, ?area=, ?remote=1, ?limit=)
 * and GET /stylists/:id. The stylist, with their applicant token:
 * GET, PUT and DELETE /verification/applications/:id/stylist-profile. Reviewers:
 * POST and DELETE /admin/sample-stylists add or clear labelled sample stylists.
 * Returns undefined when the path is not a profile route.
 */
export async function handleProfileRoute(request: IncomingMessage, url: URL, profiles: StylistProfileService, verification: VerificationService, staff: { reviewers: StaffToken[]; services: StaffToken[] } = { reviewers: [], services: [] }): Promise<Reply | undefined> {
  const { pathname, searchParams } = url;
  const method = request.method;

  // Sample stylists for testing (docs/testing.md): reviewers only, as staff add or clear them.
  if (pathname === '/admin/sample-stylists') {
    staffOrService(request, staff.reviewers, staff.services, 'X-Acting-Reviewer', 'Reviewer');
    if (method === 'POST') return { status: 200, body: { added: profiles.addSamples() } };
    if (method === 'DELETE') return { status: 200, body: { removed: profiles.removeSamples() } };
    throw new ApiError(405, 'method_not_allowed', 'Method not allowed.');
  }

  const own = pathname.match(/^\/verification\/applications\/([A-Za-z0-9_]+)\/stylist-profile$/);
  if (own) {
    const application = verification.forApplicant(own[1], bearer(request));
    if (method === 'GET') return { status: 200, body: { profile: profiles.own(application) ?? null } };
    if (method === 'PUT') {
      const body = (await readJson(request)) as Record<string, unknown>;
      return { status: 200, body: { profile: profiles.publish(application, body) } };
    }
    if (method === 'DELETE') return { status: 200, body: { removed: profiles.unpublish(application) } };
    throw new ApiError(405, 'method_not_allowed', 'Method not allowed.');
  }

  if (pathname === '/stylists' && method === 'GET') {
    const rawLimit = searchParams.get('limit');
    const limit = rawLimit === null ? 20 : Number(rawLimit);
    if (!Number.isInteger(limit) || limit < 1 || limit > PROFILE_LIMITS.list) throw new ApiError(400, 'invalid_limit', `limit must be an integer from 1 to ${PROFILE_LIMITS.list}`);
    const stylists = profiles.list({
      specialty: searchParams.get('specialty')?.trim().slice(0, MAX_FILTER) || undefined,
      area: searchParams.get('area')?.trim().slice(0, MAX_FILTER) || undefined,
      remote: searchParams.get('remote') === '1',
      limit,
    });
    return { status: 200, body: { stylists } };
  }

  const one = pathname.match(/^\/stylists\/(stylist-[a-f0-9]{16})$/);
  if (one && method === 'GET') {
    const profile = profiles.get(one[1]);
    if (!profile) throw new ApiError(404, 'not_found', 'This stylist profile is not available.');
    return { status: 200, body: { stylist: profile } };
  }

  return undefined;
}
