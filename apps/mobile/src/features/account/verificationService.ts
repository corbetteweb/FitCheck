import { type AppError, appErrorFromResponse, toAppError } from '@/features/errors/appError';

import type { RoleSetup } from './roleSetup';
import { verificationInputFor } from './roleSetup';

/** The verification API (apps/api). Falls back to the catalog API URL for single-server setups. */
const API_URL = (process.env.EXPO_PUBLIC_API_URL || process.env.EXPO_PUBLIC_CATALOG_API_URL)?.replace(/\/$/, '');
const TIMEOUT_MS = 8000;

export const verificationApiEnabled = Boolean(API_URL);

export type ServerApplication = {
  id: string;
  role: string;
  method: 'email_domain' | 'manual';
  status: 'awaiting_code' | 'pending_review' | 'approved' | 'rejected';
  reason: string;
  workEmail?: string;
  codeExpiresAt?: string;
};

async function call(path: string, init: { method?: string; token?: string; body?: unknown } = {}): Promise<Record<string, unknown>> {
  if (!API_URL) throw toAppError(new Error('Verification is not available yet.'), { fallback: 'server' });
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: init.method ?? 'GET',
      headers: { 'Content-Type': 'application/json', ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}) },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      signal: controller.signal,
    });
    const body = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok) throw appErrorFromResponse(response.status, body);
    return body;
  } catch (error) {
    throw toAppError(error);
  } finally {
    clearTimeout(timeout);
  }
}

export async function submitApplication(setup: RoleSetup): Promise<{ application: ServerApplication; applicantToken: string }> {
  const input = verificationInputFor(setup);
  const organization = setup.role === 'brand' || setup.role === 'retailer' ? { organizationId: setup.organizationId, proposedName: setup.proposedName } : {};
  const body = await call('/verification/applications', { method: 'POST', body: { role: setup.role, ...organization, ...input } });
  return { application: body.application as ServerApplication, applicantToken: String(body.applicantToken) };
}

export async function confirmCode(id: string, token: string, code: string): Promise<ServerApplication> {
  return (await call(`/verification/applications/${id}/code`, { method: 'POST', token, body: { code } })).application as ServerApplication;
}

export async function resendCode(id: string, token: string): Promise<ServerApplication> {
  return (await call(`/verification/applications/${id}/resend`, { method: 'POST', token, body: {} })).application as ServerApplication;
}

export async function fetchApplication(id: string, token: string): Promise<ServerApplication> {
  return (await call(`/verification/applications/${id}`, { token })).application as ServerApplication;
}

export type { AppError };
