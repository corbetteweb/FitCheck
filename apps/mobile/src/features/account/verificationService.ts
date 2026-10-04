import { apiCall, apiEnabled } from '@/features/api/client';
import type { AppError } from '@/features/errors/appError';

import type { RoleSetup } from './roleSetup';
import { verificationInputFor } from './roleSetup';

export const verificationApiEnabled = apiEnabled;

export type ServerApplication = {
  id: string;
  role: string;
  method: 'email_domain' | 'manual';
  status: 'awaiting_parent' | 'awaiting_code' | 'pending_review' | 'approved' | 'rejected';
  parentEmail?: string;
  reason: string;
  workEmail?: string;
  codeExpiresAt?: string;
};

const call = (path: string, init: Parameters<typeof apiCall>[1] = {}) => apiCall(path, { unavailable: 'Verification is not available yet.', ...init });

/** Send an application. Under-18s include a parent or guardian's email for approval. */
export async function submitApplication(setup: RoleSetup, { teen = false }: { teen?: boolean } = {}): Promise<{ application: ServerApplication; applicantToken: string }> {
  const input = verificationInputFor(setup);
  const organization = setup.role === 'brand' || setup.role === 'retailer' ? { organizationId: setup.organizationId, proposedName: setup.proposedName }
    : setup.role === 'maker' && setup.shopName?.trim() ? { shopName: setup.shopName.trim() } : {};
  const parental = teen && (setup.role === 'stylist' || setup.role === 'maker') ? { applicantAgeBand: 'teen', parentEmail: setup.parentEmail } : {};
  const body = await call('/verification/applications', { method: 'POST', body: { role: setup.role, ...organization, ...input, ...parental } });
  return { application: body.application as ServerApplication, applicantToken: String(body.applicantToken) };
}

export async function confirmCode(id: string, token: string, code: string): Promise<ServerApplication> {
  return (await call(`/verification/applications/${id}/code`, { method: 'POST', token, body: { code } })).application as ServerApplication;
}

export async function resendCode(id: string, token: string): Promise<ServerApplication> {
  return (await call(`/verification/applications/${id}/resend`, { method: 'POST', token, body: {} })).application as ServerApplication;
}

/** Email the parent or guardian a new approval link (the old one stops working). */
export async function resendParentRequest(id: string, token: string): Promise<ServerApplication> {
  return (await call(`/verification/applications/${id}/parent-resend`, { method: 'POST', token, body: {} })).application as ServerApplication;
}

export async function fetchApplication(id: string, token: string): Promise<ServerApplication> {
  return (await call(`/verification/applications/${id}`, { token })).application as ServerApplication;
}

export type { AppError };
