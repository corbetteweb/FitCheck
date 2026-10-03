/**
 * Report reasons, priorities and the moderation case lifecycle, shared by the app (which
 * files reports) and the API (which will review them). docs/safety.md, §6 of
 * docs/quality-safety-accessibility.md.
 */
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

export function priorityFor(reason: ReportReason): ReportPriority {
  return REPORT_REASONS.find((item) => item.reason === reason)?.priority ?? 'normal';
}

export const PRIORITY_ORDER: Record<ReportPriority, number> = { urgent: 0, high: 1, normal: 2 };

export type ModerationCaseState = 'received' | 'triaged' | 'under_review' | 'actioned' | 'escalated' | 'closed';

export type EnforcementAction =
  | 'none' | 'content_removal' | 'warning' | 'feature_restriction'
  | 'temporary_suspension' | 'permanent_ban' | 'child_safety_escalation';

const TRANSITIONS: Record<ModerationCaseState, readonly ModerationCaseState[]> = {
  received: ['triaged', 'escalated'],
  triaged: ['under_review', 'escalated', 'closed'],
  under_review: ['actioned', 'escalated', 'closed'],
  actioned: ['closed', 'under_review'],
  escalated: ['actioned', 'closed'],
  // Appeals and corrections reopen a closed case.
  closed: ['under_review'],
};

export function canTransitionModerationCase(from: ModerationCaseState, to: ModerationCaseState) {
  return TRANSITIONS[from].includes(to);
}
