/** Sexual-content policy (docs/quality-safety-accessibility.md §4–5). */
export type ContentContext =
  | 'ordinary_fashion' | 'swimwear' | 'athletic_wear' | 'lingerie' | 'artistic_fashion'
  | 'sexualized_nudity' | 'sexually_explicit' | 'sexual_solicitation' | 'fetish'
  | 'minor_sexualization' | 'child_exploitation';

export type ContentPolicyDecision = { allowed: boolean; requiresReview: boolean; childSafetyEscalation: boolean; reason: string };

const PROHIBITED = new Set<ContentContext>(['sexualized_nudity', 'sexually_explicit', 'sexual_solicitation', 'fetish', 'minor_sexualization', 'child_exploitation']);
const PROHIBITED_FOR_MINORS = new Set<ContentContext>(['lingerie', ...PROHIBITED]);

export function contentPolicyDecision(context: ContentContext, subjectIsMinor = false): ContentPolicyDecision {
  if (subjectIsMinor && PROHIBITED_FOR_MINORS.has(context)) {
    return { allowed: false, requiresReview: true, childSafetyEscalation: true, reason: 'Sexualized or exploitative content involving minors is prohibited.' };
  }
  if (PROHIBITED.has(context)) {
    return { allowed: false, requiresReview: true, childSafetyEscalation: context === 'minor_sexualization' || context === 'child_exploitation', reason: 'Sexual content is outside Wearence fashion-community policy.' };
  }
  return { allowed: true, requiresReview: context === 'lingerie' || context === 'artistic_fashion', childSafetyEscalation: false, reason: 'Non-sexual fashion context is permitted subject to community guidelines.' };
}
