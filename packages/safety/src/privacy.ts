/** Privacy guard for commercial trend insights (docs/quality-safety-accessibility.md §7). */
export type CommercialInsightRelease = {
  aggregated: boolean;
  deidentified: boolean;
  containsDirectIdentifiers: boolean;
  cohortThresholdSatisfied: boolean;
  deletionSuppressionApplied: boolean;
};

export function canReleaseCommercialInsight(input: CommercialInsightRelease) {
  return input.aggregated && input.deidentified && !input.containsDirectIdentifiers && input.cohortThresholdSatisfied && input.deletionSuppressionApplied;
}
