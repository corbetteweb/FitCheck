export type RecommendationFeedback = 'more' | 'less' | 'not-interested';

export function recommendationReasonCategory(reason?: string) {
  if (!reason) return 'unknown';
  if (reason.startsWith('Because you follow')) return 'following';
  if (reason.startsWith('Because you like')) return 'declared-interest';
  if (reason.startsWith('Because you asked for more')) return 'explicit-feedback';
  if (reason.startsWith('Something different')) return 'discovery';
  if (reason.startsWith('Recently posted')) return 'recency';
  return 'unknown';
}

export function recommendationFeedbackEvent({
  postId,
  feedback,
  reason,
  at = new Date(),
  nonce = Math.random().toString(36).slice(2, 8),
}: {
  postId: string;
  feedback: RecommendationFeedback;
  reason?: string;
  at?: Date;
  nonce?: string;
}) {
  const safePost = postId.replace(/[^A-Za-z0-9._:-]/g, '-').slice(0, 100);
  const accepted = feedback === 'more';
  return {
    eventId: `evt:wearence:recommendation:${safePost}:${at.getTime()}:${nonce}`,
    eventName: accepted ? 'recommendation.accepted' as const : 'recommendation.rejected' as const,
    occurredAt: at.toISOString(),
    entityRef: `post:${safePost}`,
    properties: {
      feedback,
      reason: recommendationReasonCategory(reason),
    },
  };
}
