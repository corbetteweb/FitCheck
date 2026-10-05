import type { IncomingMessage } from 'node:http';

import type { ModerationCaseState } from '@fitcheck/safety';

import { ApiError, readJson, type Reply, type StaffToken, staffOrService } from '../http.ts';
import { moderatorView, type ModerationService } from './service.ts';

const STATES: ModerationCaseState[] = ['received', 'triaged', 'under_review', 'actioned', 'escalated', 'closed'];

/**
 * POST /reports from the app, GET /moderation/enforcement for the app to apply actions, and
 * /moderation/cases/* for the moderation team (moderator tokens, or a staff service token
 * with X-Acting-Moderator).
 * Returns undefined when the path is not a moderation route.
 */
export async function handleModerationRoute(
  request: IncomingMessage,
  url: URL,
  service: ModerationService,
  moderators: StaffToken[],
  now: () => Date,
  services: StaffToken[] = [],
): Promise<Reply | undefined> {
  const { pathname } = url;
  const method = request.method;

  if (pathname === '/reports') {
    if (method !== 'POST') throw new ApiError(405, 'method_not_allowed', 'Method not allowed.');
    const body = (await readJson(request)) as Record<string, unknown>;
    return { status: 202, body: { report: service.submit(body, request.socket.remoteAddress) } };
  }

  if (pathname === '/moderation/enforcement' && method === 'GET') return { status: 200, body: service.enforcement() };

  if (pathname.startsWith('/moderation/cases')) {
    // A moderator's own token, or the atinuda.io staff page acting for a signed-in moderator.
    const moderator = { name: staffOrService(request, moderators, services, 'X-Acting-Moderator', 'Moderator') };

    if (pathname === '/moderation/cases' && method === 'GET') {
      const state = url.searchParams.get('state') ?? undefined;
      if (state && !STATES.includes(state as ModerationCaseState)) throw new ApiError(400, 'invalid_state', `state must be one of: ${STATES.join(', ')}`);
      return { status: 200, body: { cases: service.queue(state as ModerationCaseState | undefined).map((item) => moderatorView(item, now())) } };
    }

    const match = pathname.match(/^\/moderation\/cases\/([A-Za-z0-9_]+)(\/transition|\/action|\/reverse)?$/);
    if (match) {
      const [, caseId, verb] = match;
      if (!verb && method === 'GET') return { status: 200, body: { case: moderatorView(service.get(caseId), now()) } };
      if (verb && method === 'POST') {
        const body = (await readJson(request)) as Record<string, unknown>;
        const item = verb === '/transition' ? service.transition(caseId, moderator.name, body.to, body.note)
          : verb === '/action' ? service.act(caseId, moderator.name, body)
            : service.reverse(caseId, moderator.name, body.reason);
        return { status: 200, body: { case: moderatorView(item, now()) } };
      }
    }
    throw new ApiError(404, 'not_found', 'Route not found.');
  }

  return undefined;
}
