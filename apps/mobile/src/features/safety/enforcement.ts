/**
 * Moderation actions in force (GET /moderation/enforcement), applied on the device:
 * removed content shows as removed, and suspended or banned accounts are unavailable.
 */
export type EnforcementTargetType = 'user' | 'post' | 'comment' | 'message';

export type AccountRestriction = { userId: string; action: 'temporary_suspension' | 'permanent_ban'; until?: string };

/** 'held' content is hidden while an urgent report is reviewed; 'removed' is a decision. */
export type ContentStatus = 'removed' | 'held';

export type Enforcement = {
  content: { targetType: EnforcementTargetType; targetId: string; status: ContentStatus }[];
  accounts: AccountRestriction[];
  /** When the list was fetched; it is cached so it still applies offline. */
  fetchedAt: string;
};

export const EMPTY_ENFORCEMENT: Enforcement = { content: [], accounts: [], fetchedAt: '' };

const TARGET_TYPES: EnforcementTargetType[] = ['user', 'post', 'comment', 'message'];
const isString = (value: unknown): value is string => typeof value === 'string' && value.length > 0;

/** Validate the API's response, dropping anything malformed rather than failing. */
export function parseEnforcement(body: unknown, fetchedAt: Date): Enforcement {
  const input = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const content = (Array.isArray(input.content) ? input.content : []).flatMap((item) => {
    const entry = (item ?? {}) as Record<string, unknown>;
    return TARGET_TYPES.includes(entry.targetType as EnforcementTargetType) && isString(entry.targetId)
      ? [{ targetType: entry.targetType as EnforcementTargetType, targetId: entry.targetId, status: entry.status === 'held' ? 'held' as const : 'removed' as const }] : [];
  });
  const accounts = (Array.isArray(input.accounts) ? input.accounts : []).flatMap((item): AccountRestriction[] => {
    const entry = (item ?? {}) as Record<string, unknown>;
    if (!isString(entry.userId)) return [];
    if (entry.action === 'permanent_ban') return [{ userId: entry.userId, action: 'permanent_ban' as const }];
    if (entry.action === 'temporary_suspension' && isString(entry.until) && !Number.isNaN(Date.parse(entry.until))) {
      return [{ userId: entry.userId, action: 'temporary_suspension' as const, until: entry.until }];
    }
    return [];
  });
  return { content, accounts, fetchedAt: fetchedAt.toISOString() };
}

/** Whether content is hidden, and why; a removal outranks a hold. */
export function contentStatus(enforcement: Enforcement, targetType: EnforcementTargetType, targetId: string): ContentStatus | undefined {
  const matches = enforcement.content.filter((item) => item.targetType === targetType && item.targetId === targetId);
  return matches.some((item) => item.status === 'removed') ? 'removed' : matches.length ? 'held' : undefined;
}

export function isContentRemoved(enforcement: Enforcement, targetType: EnforcementTargetType, targetId: string) {
  return contentStatus(enforcement, targetType, targetId) !== undefined;
}

/** The restriction on an account right now; a suspension ends at its `until` time. */
export function accountRestriction(enforcement: Enforcement, userId: string, now = new Date()) {
  return enforcement.accounts.find((item) => item.userId === userId && (item.action === 'permanent_ban' || (item.until && Date.parse(item.until) > now.getTime())));
}

export function removedPostIds(enforcement: Enforcement) {
  return enforcement.content.filter((item) => item.targetType === 'post').map((item) => item.targetId);
}
