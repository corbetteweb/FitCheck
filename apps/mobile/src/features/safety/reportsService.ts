import { apiCall, apiEnabled } from '@/features/api/client';

import { type Report, reportUpload } from './reports';

export const reportsApiEnabled = apiEnabled;

/** Send one report to the moderation API; returns its receipt. Safe to retry. */
export async function uploadReport(report: Report): Promise<{ id: string; receivedAt: string }> {
  const body = await apiCall('/reports', { method: 'POST', body: reportUpload(report), unavailable: 'Reports cannot be sent yet.' });
  const receipt = body.report as { id: string; receivedAt: string };
  return { id: String(receipt.id), receivedAt: String(receipt.receivedAt) };
}
