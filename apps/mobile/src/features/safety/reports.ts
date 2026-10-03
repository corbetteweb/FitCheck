/**
 * Reports, matching the Report record in docs/data-model.md, with severity so child-safety
 * and imminent-harm reports are reviewed first.
 */
import { PRIORITY_ORDER, priorityFor, type ReportPriority, type ReportReason } from '@fitcheck/safety';

// Reasons and priorities are shared with the API through @fitcheck/safety.
export { priorityFor, REPORT_REASONS, type ReportPriority, type ReportReason } from '@fitcheck/safety';

export type ReportTargetType = 'user' | 'post' | 'comment' | 'message';

export const MAX_REPORT_DETAILS = 1000;

export type ReportTarget = {
  type: ReportTargetType;
  id: string;
  /** The account responsible for the content (the user itself for a user report). */
  ownerUserId: string;
};

export type Report = {
  id: string;
  reporterUserId: string;
  targetType: ReportTargetType;
  targetId: string;
  targetOwnerUserId: string;
  reason: ReportReason;
  details?: string;
  priority: ReportPriority;
  /** 'queued' on the device until the moderation API has accepted it. */
  status: 'queued' | 'submitted';
  createdAt: string;
  /** The API's receipt, once submitted. */
  serverId?: string;
  submittedAt?: string;
  /**
   * What the reporter saw, kept as moderation evidence in case the content is later edited
   * or deleted. Retained only as long as the moderation policy allows.
   */
  evidence: { title?: string; text?: string };
};

export function createReport(input: { reporterUserId: string; target: ReportTarget; reason: ReportReason; details?: string; evidence?: Report['evidence']; now?: Date; id?: string }): Report {
  const details = input.details?.trim().slice(0, MAX_REPORT_DETAILS) || undefined;
  const now = input.now ?? new Date();
  return {
    id: input.id ?? `report-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
    reporterUserId: input.reporterUserId,
    targetType: input.target.type,
    targetId: input.target.id,
    targetOwnerUserId: input.target.ownerUserId,
    reason: input.reason,
    details,
    priority: priorityFor(input.reason),
    status: 'queued',
    createdAt: now.toISOString(),
    evidence: input.evidence ?? {},
  };
}

/** Review order for moderators: urgent first, then high, then oldest first within each. */
export function reviewQueue(reports: Report[]) {
  return [...reports].sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.createdAt.localeCompare(b.createdAt));
}

/** What the reported account may see about a report: nothing that identifies the reporter. */
export function publicReportView(report: Report) {
  return { targetType: report.targetType, targetId: report.targetId, reason: report.reason };
}

/** Whether this member already reported the target, so the UI can show a "reported" state. */
export function hasReported(reports: Report[], reporterUserId: string, targetType: ReportTargetType, targetId: string) {
  return reports.some((report) => report.reporterUserId === reporterUserId && report.targetType === targetType && report.targetId === targetId);
}

/** The body the moderation API expects (POST /reports). The report id makes retries safe. */
export function reportUpload(report: Report) {
  return {
    clientId: report.id,
    reporterUserId: report.reporterUserId,
    targetType: report.targetType,
    targetId: report.targetId,
    targetOwnerUserId: report.targetOwnerUserId,
    reason: report.reason,
    details: report.details,
    evidence: report.evidence,
    createdAt: report.createdAt,
  };
}

/** Mark reports as accepted by the API, keeping everything else as stored. */
export function markSubmitted(reports: Report[], receipts: Record<string, { id: string; receivedAt: string }>) {
  return reports.map((report) => {
    const receipt = receipts[report.id];
    return receipt && report.status === 'queued' ? { ...report, status: 'submitted' as const, serverId: receipt.id, submittedAt: receipt.receivedAt } : report;
  });
}
