import {
  canTransitionModerationCase, type EnforcementAction, type ModerationCaseState, PRIORITY_ORDER,
  priorityFor, REPORT_REASONS, type ReportPriority, type ReportReason,
} from '@fitcheck/safety';

import { ApiError } from '../http.ts';
import { Collection } from '../storage/collection.ts';
import type { EmailSender } from '../verification/email.ts';

export const REPORT_TARGET_TYPES = ['user', 'post', 'comment', 'message'] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

/** Actions a moderator applies; 'none' is expressed by closing the case instead. */
export type ModeratorAction = Exclude<EnforcementAction, 'none'>;
const MODERATOR_ACTIONS: ModeratorAction[] = ['content_removal', 'warning', 'feature_restriction', 'temporary_suspension', 'permanent_ban', 'child_safety_escalation'];
const ACCOUNT_ACTIONS: ModeratorAction[] = ['warning', 'feature_restriction', 'temporary_suspension', 'permanent_ban'];

export type AuditEntry = { at: string; actor: string; action: string; detail?: string };

export type ReportRecord = {
  id: string;
  /** The id the app gave the report, so a retried upload is not filed twice. */
  clientId: string;
  reporterUserId: string;
  reason: ReportReason;
  priority: ReportPriority;
  details?: string;
  /** What the reporter saw, in case the content is edited or deleted. */
  evidence: { title?: string; text?: string };
  reportedAt: string;
  receivedAt: string;
};

export type CaseAction = {
  action: ModeratorAction;
  by: string;
  at: string;
  reason: string;
  /** Temporary suspensions only. */
  until?: string;
  /** Set when an appeal or correction reverses the action. */
  reversed?: { by: string; at: string; reason: string };
};

/** One case per reported item: every report about it while the case is open joins it. */
export type ModerationCase = {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  targetOwnerUserId: string;
  state: ModerationCaseState;
  priority: ReportPriority;
  reports: ReportRecord[];
  actions: CaseAction[];
  audit: AuditEntry[];
  createdAt: string;
  updatedAt: string;
  /** When a moderator should have looked at it, by priority. */
  dueAt: string;
  closedAt?: string;
  /**
   * Interim hold placed automatically on content reported for child safety: hidden from
   * everyone until a moderator acts or closes the case.
   */
  hold?: { at: string; reason: string };
  /** When the urgent-report alert was sent. */
  alertedAt?: string;
};

/** Where urgent reports are sent the moment they arrive, so they are handled out of hours too. */
export type UrgentAlerts = { email: EmailSender; to: string };

export type ModerationPolicy = {
  /** Hours to first review by priority. Proposed in docs/safety.md until the owner decides. */
  reviewTargetHours: Record<ReportPriority, number>;
  /** Closed cases and their evidence are deleted after this many days, except child-safety cases. */
  retentionDays: number;
  maxReportsPerHour: number;
  maxSuspensionDays: number;
};

export const DEFAULT_MODERATION_POLICY: ModerationPolicy = {
  reviewTargetHours: { urgent: 1, high: 24, normal: 72 },
  retentionDays: 365,
  maxReportsPerHour: 20,
  maxSuspensionDays: 90,
};

/** Firestore collection for moderation cases, with their reports. */
export const CASES_COLLECTION = 'moderation_cases';

export class ModerationError extends ApiError {}

const MAX_ID = 100;
const MAX_DETAILS = 1000;
const MAX_EVIDENCE = 2000;
const MIN_REASON = 10;

function text(value: unknown, max: number) {
  return typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : undefined;
}

function id(value: unknown, field: string) {
  const clean = text(value, MAX_ID);
  if (!clean || !/^[A-Za-z0-9_:.-]+$/.test(clean)) throw new ModerationError(400, `invalid_${field}`, `${field} must be an id.`);
  return clean;
}

function staffReason(value: unknown, what: string) {
  const why = text(value, MAX_DETAILS);
  if (!why || why.length < MIN_REASON) throw new ModerationError(400, 'reason_required', `Record why ${what} (at least ${MIN_REASON} characters).`);
  return why;
}

const isChildSafety = (item: ModerationCase) =>
  item.reports.some((report) => report.reason === 'child_safety') || item.actions.some((action) => action.action === 'child_safety_escalation');

/** What moderators see, with whether the case is past its review target. */
export function moderatorView(item: ModerationCase, now: Date) {
  return { ...item, reportCount: item.reports.length, overdue: item.state !== 'closed' && item.state !== 'actioned' && new Date(item.dueAt) < now };
}

/**
 * Reports and moderation cases (docs/safety.md). Reports arrive from the app, are grouped
 * into one case per reported item, and are worked urgent first by the moderation team.
 * Every change is recorded in the case's audit trail.
 */
export class ModerationService {
  private readonly cases: Collection<ModerationCase>;
  private readonly submissions = new Map<string, string[]>();
  private sequence = 0;

  private readonly policy: ModerationPolicy;
  private readonly clock: () => Date;
  private readonly alerts?: UrgentAlerts;

  constructor(policy: ModerationPolicy = DEFAULT_MODERATION_POLICY, clock: () => Date = () => new Date(), alerts?: UrgentAlerts, cases = new Collection<ModerationCase>(CASES_COLLECTION)) {
    this.cases = cases;
    this.policy = policy;
    this.clock = clock;
    this.alerts = alerts;
  }

  /** Lift an interim hold, recording why. */
  private release(item: ModerationCase, actor: string, why: string) {
    if (!item.hold) return;
    delete item.hold;
    this.log(item, actor, 'hold_released', why);
  }

  /**
   * Email the urgent-report address. Only ids and categories are sent; evidence and the
   * reporter's details stay in the moderation queue. A failed email never loses the report.
   */
  private async alert(item: ModerationCase, reason: ReportReason) {
    if (!this.alerts || item.alertedAt) return;
    item.alertedAt = this.now().toISOString();
    const label = REPORT_REASONS.find((entry) => entry.reason === reason)?.label ?? reason;
    const steps = [item.state === 'escalated' ? 'escalated' : '', item.hold ? 'content hidden until a moderator decides' : ''].filter(Boolean).join('; ');
    try {
      await this.alerts.email.send({
        to: this.alerts.to,
        subject: `[Urgent report] ${label}: case ${item.id}`,
        text: [
          `An urgent report arrived at ${item.reports.at(-1)?.receivedAt}.`,
          `Case: ${item.id}`,
          `Reason: ${label}`,
          `Reported: ${item.targetType} ${item.targetId} (owner ${item.targetOwnerUserId})`,
          `Reports on this case: ${item.reports.length}`,
          `Automatic steps: ${steps || 'none'}`,
          `Review by: ${item.dueAt}`,
          '',
          'Open the moderation queue (GET /moderation/cases) to review it. If someone may be in immediate danger, contact the local emergency services.',
        ].join('\n'),
      });
      this.log(item, 'system', 'alert_sent', this.alerts.to);
    } catch (error) {
      delete item.alertedAt;
      this.log(item, 'system', 'alert_failed', error instanceof Error ? error.message.slice(0, 200) : 'unknown error');
      console.error(`Urgent-report alert for ${item.id} to ${this.alerts.to} failed:`, error instanceof Error ? error.message : error);
    }
  }

  private now() {
    return this.clock();
  }

  private nextId(prefix: string) {
    this.sequence += 1;
    return `${prefix}_${this.now().getTime().toString(36)}${this.sequence.toString(36).padStart(3, '0')}`;
  }

  private log(item: ModerationCase, actor: string, action: string, detail?: string) {
    const at = this.now().toISOString();
    item.audit.push({ at, actor, action, ...(detail ? { detail } : {}) });
    item.updatedAt = at;
    // Every change is logged, so logging marks the case for saving.
    this.cases.touch(item.id);
  }

  private dueFor(priority: ReportPriority) {
    return new Date(this.now().getTime() + this.policy.reviewTargetHours[priority] * 3_600_000).toISOString();
  }

  private move(item: ModerationCase, to: ModerationCaseState, actor: string, detail?: string) {
    if (!canTransitionModerationCase(item.state, to)) throw new ModerationError(409, 'invalid_transition', `A ${item.state} case cannot move to ${to}.`);
    const from = item.state;
    item.state = to;
    if (to === 'closed') item.closedAt = this.now().toISOString();
    else delete item.closedAt;
    this.log(item, actor, `${from}->${to}`, detail);
    if (to === 'closed') this.release(item, actor, 'case closed');
  }

  private throttle(source: string) {
    const now = this.now().getTime();
    const recent = (this.submissions.get(source) ?? []).filter((at) => now - Date.parse(at) < 3_600_000);
    if (recent.length >= this.policy.maxReportsPerHour) throw new ModerationError(429, 'too_many_reports', 'Too many reports were sent. Try again later.', 3600);
    this.submissions.set(source, [...recent, this.now().toISOString()]);
  }

  /**
   * File a report from the app. Returns only a receipt: reporters never see the case,
   * other reports or moderator notes. Re-sending the same report returns the same receipt.
   */
  submit(input: Record<string, unknown>, source = 'unknown') {
    const clientId = id(input.clientId, 'clientId');
    const reporterUserId = id(input.reporterUserId, 'reporterUserId');
    for (const item of this.cases.values()) {
      const existing = item.reports.find((report) => report.clientId === clientId && report.reporterUserId === reporterUserId);
      if (existing) return { id: existing.id, status: 'received' as const, receivedAt: existing.receivedAt };
    }

    const targetType = input.targetType as ReportTargetType;
    if (!REPORT_TARGET_TYPES.includes(targetType)) throw new ModerationError(400, 'invalid_targetType', `targetType must be one of: ${REPORT_TARGET_TYPES.join(', ')}`);
    const targetId = id(input.targetId, 'targetId');
    const targetOwnerUserId = id(input.targetOwnerUserId, 'targetOwnerUserId');
    const reason = input.reason as ReportReason;
    if (!REPORT_REASONS.some((item) => item.reason === reason)) throw new ModerationError(400, 'invalid_reason', `reason must be one of: ${REPORT_REASONS.map((item) => item.reason).join(', ')}`);
    const evidenceIn = (input.evidence && typeof input.evidence === 'object' ? input.evidence : {}) as Record<string, unknown>;
    const reportedAt = typeof input.createdAt === 'string' && !Number.isNaN(Date.parse(input.createdAt)) ? new Date(input.createdAt).toISOString() : this.now().toISOString();
    this.throttle(source);

    const receivedAt = this.now().toISOString();
    const priority = priorityFor(reason);
    const details = text(input.details, MAX_DETAILS);
    const title = text(evidenceIn.title, MAX_EVIDENCE);
    const body = text(evidenceIn.text, MAX_EVIDENCE);
    const report: ReportRecord = {
      id: this.nextId('rpt'),
      clientId,
      reporterUserId,
      reason,
      priority,
      ...(details ? { details } : {}),
      evidence: { ...(title ? { title } : {}), ...(body ? { text: body } : {}) },
      reportedAt,
      receivedAt,
    };

    let item = [...this.cases.values()].find((open) => open.state !== 'closed' && open.targetType === targetType && open.targetId === targetId);
    if (!item) {
      item = { id: this.nextId('case'), targetType, targetId, targetOwnerUserId, state: 'received', priority, reports: [], actions: [], audit: [], createdAt: receivedAt, updatedAt: receivedAt, dueAt: this.dueFor(priority) };
      this.cases.set(item);
      this.log(item, 'system', 'opened', `${priority} ${targetType}`);
    }
    item.reports.push(report);
    this.log(item, 'system', 'report_received', reason);
    if (PRIORITY_ORDER[priority] < PRIORITY_ORDER[item.priority]) {
      item.priority = priority;
      const due = this.dueFor(priority);
      if (due < item.dueAt) item.dueAt = due;
      this.log(item, 'system', 'priority_raised', priority);
    }
    // Urgent reports skip triage and go straight to the escalation path.
    if (priority === 'urgent' && (item.state === 'received' || item.state === 'triaged' || item.state === 'under_review')) {
      this.move(item, 'escalated', 'system', `${reason} report`);
    }
    // Content reported for child safety is hidden at once until a moderator decides. Accounts
    // are never suspended automatically, and threats are escalated but not hidden, so a
    // single false report cannot take an account or post down.
    if (reason === 'child_safety' && item.targetType !== 'user' && !item.hold && item.state !== 'closed') {
      item.hold = { at: receivedAt, reason: 'child_safety' };
      this.log(item, 'system', 'interim_hold', 'child safety report');
    }
    if (priority === 'urgent') this.cases.track(this.alert(item, reason));
    return { id: report.id, status: 'received' as const, receivedAt };
  }

  /** Load saved cases (Firestore). Call once, before serving. */
  load() {
    return this.cases.load();
  }

  /** Save changed cases, after background alerts finish. The API calls this before answering. */
  flush() {
    return this.cases.flush();
  }

  /** Re-send alerts that failed, for urgent cases still open. Returns how many were tried. */
  async retryAlerts() {
    const pending = [...this.cases.values()].filter((item) => item.priority === 'urgent' && item.state !== 'closed' && !item.alertedAt);
    await Promise.all(pending.map((item) => this.alert(item, item.reports.find((report) => report.priority === 'urgent')?.reason ?? 'other')));
    return pending.length;
  }

  /** Open cases (or one state), urgent first, then oldest first. */
  queue(state?: ModerationCaseState) {
    return [...this.cases.values()]
      .filter((item) => (state ? item.state === state : item.state !== 'closed'))
      .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.createdAt.localeCompare(b.createdAt));
  }

  get(caseId: string) {
    const item = this.cases.get(caseId);
    if (!item) throw new ModerationError(404, 'not_found', 'Case not found.');
    return item;
  }

  /** Move a case through its lifecycle. Closing without action, and reopening, need a reason. */
  transition(caseId: string, moderator: string, to: unknown, note: unknown) {
    const item = this.get(caseId);
    const states: ModerationCaseState[] = ['received', 'triaged', 'under_review', 'actioned', 'escalated', 'closed'];
    if (!states.includes(to as ModerationCaseState)) throw new ModerationError(400, 'invalid_state', `to must be one of: ${states.join(', ')}`);
    const target = to as ModerationCaseState;
    if (target === 'actioned') throw new ModerationError(400, 'use_action', 'Apply an action to mark a case actioned.');
    const needsReason = (target === 'closed' && item.state !== 'actioned') || item.state === 'closed';
    const why = needsReason ? staffReason(note, target === 'closed' ? 'no action is needed' : 'the case is reopened') : text(note, MAX_DETAILS);
    this.move(item, target, `moderator:${moderator}`, why);
    return item;
  }

  /** Apply an enforcement action; the case becomes actioned. */
  act(caseId: string, moderator: string, input: Record<string, unknown>) {
    const item = this.get(caseId);
    const action = input.action as ModeratorAction;
    if (!MODERATOR_ACTIONS.includes(action)) throw new ModerationError(400, 'invalid_action', `action must be one of: ${MODERATOR_ACTIONS.join(', ')}`);
    if (item.state !== 'under_review' && item.state !== 'escalated') throw new ModerationError(409, 'not_in_review', 'Start reviewing the case before acting on it.');
    if (action === 'content_removal' && item.targetType === 'user') throw new ModerationError(400, 'invalid_action', 'Accounts are restricted or suspended, not removed.');
    if (action === 'child_safety_escalation' && item.state !== 'escalated') throw new ModerationError(409, 'not_escalated', 'Escalate the case before recording a child-safety referral.');
    const reason = staffReason(input.reason, 'this action was taken');

    const record: CaseAction = { action, by: moderator, at: this.now().toISOString(), reason };
    if (action === 'temporary_suspension') {
      const days = Number(input.days);
      if (!Number.isInteger(days) || days < 1 || days > this.policy.maxSuspensionDays) throw new ModerationError(400, 'invalid_days', `days must be a whole number from 1 to ${this.policy.maxSuspensionDays}.`);
      record.until = new Date(this.now().getTime() + days * 86_400_000).toISOString();
    }
    item.actions.push(record);
    // The moderator's decision replaces any interim hold.
    this.release(item, `moderator:${moderator}`, `decided: ${action}`);
    this.move(item, 'actioned', `moderator:${moderator}`, `${action}${ACCOUNT_ACTIONS.includes(action) ? ` on ${item.targetOwnerUserId}` : ''}`);
    return item;
  }

  /** Reverse earlier actions after an appeal or correction; the case must be reopened first. */
  reverse(caseId: string, moderator: string, note: unknown) {
    const item = this.get(caseId);
    if (item.state !== 'under_review') throw new ModerationError(409, 'not_in_review', 'Reopen the case before reversing its actions.');
    const active = item.actions.filter((action) => !action.reversed);
    if (!active.length) throw new ModerationError(409, 'nothing_to_reverse', 'This case has no actions in force.');
    const reason = staffReason(note, 'the actions are reversed');
    const at = this.now().toISOString();
    for (const action of active) action.reversed = { by: moderator, at, reason };
    this.log(item, `moderator:${moderator}`, 'actions_reversed', reason);
    return item;
  }

  /**
   * Actions in force that the app must apply: removed or held content, and suspended or
   * banned accounts. Contains no reasons, reporters or moderator names.
   */
  enforcement() {
    const now = this.now().toISOString();
    const content: { targetType: ReportTargetType; targetId: string; status: 'removed' | 'held' }[] = [];
    const accounts: { userId: string; action: 'temporary_suspension' | 'permanent_ban'; until?: string }[] = [];
    for (const item of this.cases.values()) {
      if (item.hold) content.push({ targetType: item.targetType, targetId: item.targetId, status: 'held' });
      for (const action of item.actions) {
        if (action.reversed) continue;
        if (action.action === 'content_removal') content.push({ targetType: item.targetType, targetId: item.targetId, status: 'removed' });
        if (action.action === 'permanent_ban') accounts.push({ userId: item.targetOwnerUserId, action: 'permanent_ban' });
        if (action.action === 'temporary_suspension' && action.until && action.until > now) accounts.push({ userId: item.targetOwnerUserId, action: 'temporary_suspension', until: action.until });
      }
    }
    return { content, accounts };
  }

  /**
   * Delete closed cases older than the retention period. Child-safety cases are kept, since
   * they may have to be preserved for authorities. Returns how many were deleted.
   */
  purgeExpired() {
    const cutoff = this.now().getTime() - this.policy.retentionDays * 86_400_000;
    let removed = 0;
    for (const [caseId, item] of this.cases.entries()) {
      if (item.state === 'closed' && item.closedAt && Date.parse(item.closedAt) < cutoff && !isChildSafety(item)) {
        this.cases.delete(caseId);
        removed += 1;
      }
    }
    return removed;
  }
}
