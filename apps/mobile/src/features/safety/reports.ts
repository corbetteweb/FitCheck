/**
 * Reports, matching the Report record in docs/data-model.md, with severity so child-safety
 * and imminent-harm reports are reviewed first.
 */
export type ReportTargetType = 'user' | 'post' | 'comment' | 'message';

export type ReportReason =
  | 'child_safety' | 'threats' | 'sexual_content' | 'harassment' | 'hate'
  | 'impersonation' | 'privacy' | 'spam_scam' | 'other';

export type ReportPriority = 'urgent' | 'high' | 'normal';

export const REPORT_REASONS: { reason: ReportReason; label: string; description: string; priority: ReportPriority }[] = [
  { reason: 'child_safety', label: 'Child safety', description: 'Content that sexualises, endangers or exploits a minor.', priority: 'urgent' },
  { reason: 'threats', label: 'Threats or someone in danger', description: 'Threats of violence, self-harm, or someone at immediate risk.', priority: 'urgent' },
  { reason: 'sexual_content', label: 'Nudity or sexual content', description: 'Sexual or explicit images or text.', priority: 'high' },
  { reason: 'harassment', label: 'Harassment or bullying', description: 'Targeting, insulting or intimidating someone.', priority: 'high' },
  { reason: 'hate', label: 'Hate', description: 'Attacks on people for who they are.', priority: 'high' },
  { reason: 'impersonation', label: 'Impersonation', description: 'Pretending to be someone else or a brand.', priority: 'normal' },
  { reason: 'privacy', label: 'Privacy violation', description: "Sharing someone's private information or images without consent.", priority: 'high' },
  { reason: 'spam_scam', label: 'Spam or scam', description: 'Fake offers, misleading links or repetitive content.', priority: 'normal' },
  { reason: 'other', label: 'Something else', description: 'Anything else that breaks the community guidelines.', priority: 'normal' },
];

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
  /** 'queued' until the moderation API exists and accepts it. */
  status: 'queued' | 'submitted';
  createdAt: string;
  /**
   * What the reporter saw, kept as moderation evidence in case the content is later edited
   * or deleted. Retained only as long as the moderation policy allows.
   */
  evidence: { title?: string; text?: string };
};

export function priorityFor(reason: ReportReason): ReportPriority {
  return REPORT_REASONS.find((item) => item.reason === reason)?.priority ?? 'normal';
}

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

const PRIORITY_ORDER: Record<ReportPriority, number> = { urgent: 0, high: 1, normal: 2 };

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
