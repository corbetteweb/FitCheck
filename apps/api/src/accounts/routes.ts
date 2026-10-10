import type { IncomingMessage } from 'node:http';

import { ApiError, bearer, readJson, type Reply } from '../http.ts';
import { type AccountService, accountView } from './service.ts';

const SESSION_ID = /^sess_[A-Za-z0-9_-]{16}$/;

async function body(request: IncomingMessage) {
  const value = await readJson(request);
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

/**
 * Accounts and sessions (docs/accounts.md, phase 1).
 * Public: POST /accounts (sign up), POST /accounts/confirm (emailed code → session),
 * POST /accounts/resend-code, POST /sessions (sign in: email and password), POST /sessions/refresh.
 * Signed in (Bearer access token): GET and PATCH /accounts/me, POST /accounts/me/delete,
 * DELETE /sessions/current, DELETE /sessions (everywhere), DELETE /sessions/:id.
 * Returns undefined when the path is not an account route.
 */
export async function handleAccountRoute(request: IncomingMessage, url: URL, accounts: AccountService, now: () => Date = () => new Date()): Promise<Reply | undefined> {
  const { pathname } = url;
  const method = request.method;

  if (method === 'POST') {
    if (pathname === '/accounts') return { status: 202, body: await accounts.create(await body(request)) };
    if (pathname === '/accounts/resend-code') return { status: 202, body: await accounts.resendCode(await body(request)) };
    if (pathname === '/accounts/confirm') return { status: 200, body: accounts.confirm(await body(request)) };
    if (pathname === '/sessions') return { status: 202, body: await accounts.signIn(await body(request)) };
    if (pathname === '/sessions/refresh') return { status: 200, body: accounts.refresh(await body(request)) };
  }

  const signedIn = pathname === '/accounts/me' || pathname === '/accounts/me/delete' || pathname === '/sessions' || pathname.startsWith('/sessions/');
  if (!signedIn) return undefined;
  const { account, session } = accounts.authenticate(bearer(request));

  if (pathname === '/accounts/me') {
    if (method === 'GET') return { status: 200, body: { account: accountView(account, session.id, now()) } };
    if (method === 'PATCH') return { status: 200, body: { account: accountView(accounts.update(account, await body(request)), session.id, now()) } };
  }
  if (pathname === '/accounts/me/delete' && method === 'POST') {
    await accounts.requestDeletion(account, (await body(request)).password);
    return { status: 202, body: { status: 'deletion_scheduled' } };
  }
  if (method === 'DELETE') {
    if (pathname === '/sessions') {
      accounts.signOutEverywhere(account);
      return { status: 200, body: { signedOut: 'everywhere' } };
    }
    const target = pathname === '/sessions/current' ? session.id : pathname.slice('/sessions/'.length);
    if (!SESSION_ID.test(target) || !account.sessions.some((item) => item.id === target)) throw new ApiError(404, 'not_found', 'That device is not signed in.');
    accounts.signOut(account, target);
    return { status: 200, body: { signedOut: target } };
  }
  throw new ApiError(405, 'method_not_allowed', 'Method not allowed.');
}
