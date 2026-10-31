import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';

import { type CatalogSearchKind, findCatalogEntity, MAX_SEARCH_LIMIT, searchCatalogEntities } from '@fitcheck/catalog';

import { handlePortraitRoute, type PortraitService } from './content/portraits.ts';
import { handleLabelRoute, type LabelScanService } from './content/labels.ts';
import { handleAccountRoute } from './accounts/routes.ts';
import type { AccountService } from './accounts/service.ts';
import { handleCareRoute } from './care/routes.ts';
import { handleScreeningRoute, type PhotoScreeningService } from './content/screening.ts';
import type { CareProviderService } from './care/service.ts';
import { ApiError, type Reply, type StaffToken } from './http.ts';
import { handleIntelligenceRoute } from './intelligence/routes.ts';
import type { IntelligenceOutbox } from './intelligence/service.ts';
import { handleModerationRoute } from './moderation/routes.ts';
import { handleProfileRoute } from './profiles/routes.ts';
import type { StylistProfileService } from './profiles/service.ts';
import type { ModerationService } from './moderation/service.ts';
import { handleVerificationRoute } from './verification/routes.ts';
import type { VerificationService } from './verification/service.ts';

const SEARCH_KINDS: CatalogSearchKind[] = ['brand', 'retailer', 'location', 'product'];
const MAX_QUERY_LENGTH = 100;

export type ApiOptions = {
  /** Origins allowed to call the API from a browser; '*' allows any. */
  corsOrigins?: string[];
  /** Role verification; omitted, the /verification and /review routes are not served. */
  /** `reviewerServices` may act for a named staff member (X-Acting-Reviewer), e.g. the atinuda.io review page. */
  verification?: { service: VerificationService; reviewers: StaffToken[]; reviewerServices?: StaffToken[]; now?: () => Date };
  /** Photo screening before sharing (Google Cloud Vision); omitted, /content/screen is not served. */
  screening?: PhotoScreeningService;
  labelScanning?: LabelScanService;
  portraits?: PortraitService;
  /** Local care providers from OpenStreetMap; omitted, /care is not served. */
  care?: CareProviderService;
  /** Reports and moderation; omitted, /reports and /moderation are not served. */
  moderation?: { service: ModerationService; moderators: StaffToken[]; services?: StaffToken[]; now?: () => Date };
  /** Public stylist profiles; served only together with verification, which authorises stylists. */
  profiles?: StylistProfileService;
  /** Member accounts and device sessions (docs/accounts.md); omitted, /accounts and /sessions are not served. */
  accounts?: { service: AccountService; now?: () => Date };
  /** Privacy-safe cross-product event outbox; requires signed-in accounts and durable storage in production. */
  intelligence?: IntelligenceOutbox;
};

function isSearchKind(value: string | null): value is CatalogSearchKind {
  return SEARCH_KINDS.includes(value as CatalogSearchKind);
}

function optionalParam(params: URLSearchParams, name: string) {
  const value = params.get(name)?.trim();
  return value ? value.slice(0, MAX_QUERY_LENGTH) : undefined;
}

function sendJson(response: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}, cacheable = true) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': status === 200 && cacheable ? 'public, max-age=60' : 'no-store', ...headers });
  response.end(JSON.stringify(body));
}

function sendError(response: ServerResponse, status: number, code: string, message: string) {
  sendJson(response, status, { error: { code, message } });
}

function applyCors(request: IncomingMessage, response: ServerResponse, corsOrigins: string[]) {
  const origin = request.headers.origin;
  if (!origin) return;
  if (corsOrigins.includes('*')) response.setHeader('Access-Control-Allow-Origin', '*');
  else if (corsOrigins.includes(origin)) {
    response.setHeader('Access-Control-Allow-Origin', origin);
    response.setHeader('Vary', 'Origin');
  }
}

function handleSearch(params: URLSearchParams, response: ServerResponse) {
  const kind = params.get('kind');
  if (!isSearchKind(kind)) return sendError(response, 400, 'invalid_kind', `kind must be one of: ${SEARCH_KINDS.join(', ')}`);

  const rawLimit = params.get('limit');
  const limit = rawLimit === null ? 5 : Number(rawLimit);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_SEARCH_LIMIT) {
    return sendError(response, 400, 'invalid_limit', `limit must be an integer from 1 to ${MAX_SEARCH_LIMIT}`);
  }

  const results = searchCatalogEntities({
    kind,
    query: (params.get('q') || '').slice(0, MAX_QUERY_LENGTH),
    retailerId: optionalParam(params, 'retailerId'),
    brandId: optionalParam(params, 'brandId'),
    category: optionalParam(params, 'category'),
    limit,
  });
  return sendJson(response, 200, { kind, results });
}

export async function handleRequest(request: IncomingMessage, response: ServerResponse, { corsOrigins = [], verification, moderation, care, screening, labelScanning, portraits, profiles, accounts, intelligence }: ApiOptions = {}) {
  applyCors(request, response, corsOrigins);

  if (request.method === 'OPTIONS') {
    response.writeHead(204, { 'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Age-Band', 'Access-Control-Max-Age': '600' });
    return response.end();
  }

  const url = new URL(request.url || '/', 'http://localhost');

  let reply: Reply | undefined;
  let failure: unknown;
  try {
    if (verification) reply = await handleVerificationRoute(request, url, verification.service, verification.reviewers, verification.now ?? (() => new Date()), verification.reviewerServices);
    if (!reply && portraits) reply = await handlePortraitRoute(request, url, portraits, accounts?.service);
    if (!reply && labelScanning) reply = await handleLabelRoute(request, url, labelScanning);
    if (!reply && screening) reply = await handleScreeningRoute(request, url, screening);
    if (!reply && profiles && verification) reply = await handleProfileRoute(request, url, profiles, verification.service, { reviewers: verification.reviewers, services: verification.reviewerServices ?? [] });
    if (!reply && accounts && intelligence) reply = await handleIntelligenceRoute(request, url, accounts.service, intelligence, accounts.now ?? (() => new Date()));
    if (!reply && accounts) reply = await handleAccountRoute(request, url, accounts.service, accounts.now ?? (() => new Date()));
    if (!reply && moderation) reply = await handleModerationRoute(request, url, moderation.service, moderation.moderators, moderation.now ?? (() => new Date()), moderation.services);
  } catch (error) {
    failure = error;
  }

  // Save what this request changed (failed requests too: a wrong code still counts as an
  // attempt) before answering, so nothing is lost when Cloud Run stops the server.
  try {
    await Promise.all([verification?.service.flush(), moderation?.service.flush(), profiles?.flush(), accounts?.service.flush(), intelligence?.flush()]);
  } catch (error) {
    console.error(error);
    return sendError(response, 503, 'storage_unavailable', 'Your change could not be saved. Try again in a moment.');
  }

  if (failure instanceof ApiError) {
    return sendJson(response, failure.status, { error: { code: failure.code, message: failure.message } }, failure.retryAfterSeconds ? { 'Retry-After': String(failure.retryAfterSeconds) } : {}, false);
  }
  if (failure) throw failure;

  // Pages opened from email links (parental approval) are HTML, private and locked down.
  if (reply?.html !== undefined) {
    response.writeHead(reply.status, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    });
    return response.end(reply.html);
  }
  // Verification and moderation responses are private and never cached.
  if (reply) return sendJson(response, reply.status, reply.body, reply.headers, false);

  try {
    // Provider listings are public and change slowly.
    const careReply = care ? await handleCareRoute(request, url, care) : undefined;
    if (careReply) return sendJson(response, careReply.status, careReply.body, { 'Cache-Control': 'public, max-age=3600' }, false);
  } catch (error) {
    if (error instanceof ApiError) {
      return sendJson(response, error.status, { error: { code: error.code, message: error.message } }, error.retryAfterSeconds ? { 'Retry-After': String(error.retryAfterSeconds) } : {}, false);
    }
    throw error;
  }

  if (request.method !== 'GET') return sendError(response, 405, 'method_not_allowed', 'Only GET is supported.');

  if (url.pathname === '/health') return sendJson(response, 200, { status: 'ok' });
  if (url.pathname === '/catalog/search') return handleSearch(url.searchParams, response);

  // /catalog/:kind/:id resolves a stored catalog id (e.g. from a saved garment) to its record.
  const lookup = url.pathname.match(/^\/catalog\/([a-z]+)\/([a-z0-9-]+)$/);
  if (lookup) {
    const [, kind, id] = lookup;
    if (!isSearchKind(kind)) return sendError(response, 404, 'not_found', 'Unknown catalog kind.');
    const entity = findCatalogEntity(kind, id);
    return entity ? sendJson(response, 200, { kind, result: entity }) : sendError(response, 404, 'not_found', 'Catalog entry not found.');
  }

  return sendError(response, 404, 'not_found', 'Route not found.');
}

export function createApiServer(options: ApiOptions = {}): Server {
  return createServer((request, response) => {
    handleRequest(request, response, options).catch((error: unknown) => {
      console.error(error);
      if (!response.headersSent) sendError(response, 500, 'internal_error', 'Something went wrong.');
      else response.end();
    });
  });
}
