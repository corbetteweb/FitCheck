/**
 * Automated photo screening (Google Cloud Vision SafeSearch, decided 2026-10-04), mapped
 * onto the sexual-content policy (docs/quality-safety-accessibility.md §4–5).
 *
 * - blocked: likely sexual content. The photo is not published.
 * - limited: borderline (possible nudity, or very racy). Only its owner can see it.
 * - allowed: ordinary fashion, including swimwear and athletic wear.
 *
 * Members under 18 get the stricter thresholds. This is a first line of defence; reports
 * and moderators still apply, and known child-abuse imagery needs hash matching (PhotoDNA).
 */
export type Likelihood = 'UNKNOWN' | 'VERY_UNLIKELY' | 'UNLIKELY' | 'POSSIBLE' | 'LIKELY' | 'VERY_LIKELY';
export type SafeSearch = { adult?: Likelihood; racy?: Likelihood; violence?: Likelihood; medical?: Likelihood; spoof?: Likelihood };
export type ScreeningOutcome = 'allowed' | 'limited' | 'blocked';
export type ScreeningDecision = { outcome: ScreeningOutcome; reason: string };

const RANK: Record<Likelihood, number> = { UNKNOWN: -1, VERY_UNLIKELY: 0, UNLIKELY: 1, POSSIBLE: 2, LIKELY: 3, VERY_LIKELY: 4 };
const at = (value: Likelihood | undefined, level: Likelihood) => RANK[value ?? 'UNKNOWN'] >= RANK[level];

export const SCREENING_MESSAGES: Record<ScreeningOutcome, string> = {
  allowed: 'This photo is fine to share.',
  limited: 'Only you can see this photo. It may show more than FitCheck shares publicly.',
  blocked: 'This photo cannot be shared on FitCheck because it appears to contain sexual content. Try a different photo.',
};

export function screeningDecision(safeSearch: SafeSearch, { minor = false }: { minor?: boolean } = {}): ScreeningDecision {
  const { adult, racy } = safeSearch;
  if (at(adult, 'LIKELY')) return { outcome: 'blocked', reason: 'adult:likely' };
  if (minor && (at(adult, 'POSSIBLE') || at(racy, 'LIKELY'))) return { outcome: 'blocked', reason: 'minor:racy' };
  if (at(adult, 'POSSIBLE')) return { outcome: 'limited', reason: 'adult:possible' };
  if (at(racy, 'VERY_LIKELY')) return { outcome: 'limited', reason: 'racy:very_likely' };
  // No answer from SafeSearch is treated as borderline rather than as fine.
  if (adult === undefined || adult === 'UNKNOWN') return { outcome: 'limited', reason: 'adult:unknown' };
  return { outcome: 'allowed', reason: 'clear' };
}
