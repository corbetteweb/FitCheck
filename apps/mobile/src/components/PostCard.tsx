import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { type Post, POST_KIND_LABELS } from '@/features/feed/posts';
import { styleTagLabel } from '@/features/feed/styleTags';
import { usePreferences } from '@/features/preferences/PreferencesContext';
import { useIntelligenceTelemetry } from '@/features/intelligence/events';
import { recommendationFeedbackEvent, type RecommendationFeedback } from '@/features/intelligence/recommendationSignal';
import { useEnforcement } from '@/features/safety/EnforcementContext';
import { findCreator } from '@/features/social/creators';

type PostCardProps = {
  post: Post;
  showAuthor?: boolean;
  /** Why this post is shown, e.g. "Because you like Workwear". */
  reason?: string;
  /** Offer "Show me more/less", "Not interested" and mute actions. */
  showFeedback?: boolean;
};

function OptionButton({ label, accessibilityLabel, onPress }: { label: string; accessibilityLabel?: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} className="min-h-11 justify-center rounded-full border border-control-border bg-background px-4 py-2" onPress={onPress}>
      <Text className="text-sm font-semibold text-foreground">{label}</Text>
    </Pressable>
  );
}

export function PostCard({ post, showAuthor = true, reason, showFeedback = false }: PostCardProps) {
  const creator = findCreator(post.creatorId);
  const kind = POST_KIND_LABELS[post.kind];
  const author = creator ? `${creator.displayName}${creator.isOfficial ? ' · Official' : ''}` : undefined;
  const [optionsOpen, setOptionsOpen] = useState(false);
  const { showMoreLike, showLessLike, markNotInterested, muteTag, mutedTags } = usePreferences();
  const { statusOf } = useEnforcement();
  const intelligence = useIntelligenceTelemetry();
  const enforced = statusOf('post', post.id);
  const act = (action: () => void) => {
    action();
    setOptionsOpen(false);
  };
  const recordRecommendationFeedback = (feedback: RecommendationFeedback) => {
    intelligence.emitBestEffort(recommendationFeedbackEvent({ postId: post.id, feedback, reason }));
  };

  if (post.moderationStatus === 'removed' || enforced) {
    const [label, message] = enforced === 'held'
      ? ['Under review', 'This post is hidden while our team reviews a report about it.']
      : ['Removed', 'This post was removed for breaking the community guidelines.'];
    return (
      <View accessible accessibilityLabel={`${label === 'Removed' ? 'Removed' : 'Hidden'} post. ${message}`} className="gap-1 rounded-card border border-border bg-muted p-5">
        <Text className="text-xs font-bold uppercase tracking-widest text-foreground">{label}</Text>
        <Text className="text-sm leading-5 text-foreground">{message}</Text>
      </View>
    );
  }

  return (
    <View className="gap-3 rounded-card border border-border bg-surface p-5">
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${kind}: ${post.title}${author && showAuthor ? `, by ${author}` : ''}. ${post.summary}${reason ? ` ${reason}.` : ''}`}
        accessibilityHint={creator ? `Opens ${creator.displayName}'s profile` : undefined}
        disabled={!creator}
        className="gap-2"
        onPress={() => creator && router.push({ pathname: '/creator/[id]', params: { id: creator.id } })}
      >
        <Text className="text-xs font-bold uppercase tracking-widest text-accent">{kind}</Text>
        <Text className="text-lg font-semibold text-foreground">{post.title}</Text>
        {showAuthor && author ? <Text className="text-sm font-medium text-foreground">{author}{creator && !creator.isOfficial ? ` · ${creator.location}` : ''}</Text> : null}
        <Text className="text-sm leading-5 text-subtle">{post.summary}</Text>
        <View className="flex-row flex-wrap gap-x-3">
          <Text className="text-xs text-subtle">{post.styleTags.map(styleTagLabel).join(' · ')}</Text>
          {post.reaction ? <Text className="text-xs text-subtle">{post.reaction}</Text> : null}
        </View>
        {reason ? <Text className="text-xs italic text-subtle">{reason}</Text> : null}
      </Pressable>
      {showFeedback ? (
        <View className="gap-3">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${optionsOpen ? 'Hide' : 'Show'} options for ${post.title}`}
            accessibilityState={{ expanded: optionsOpen }}
            className="min-h-11 justify-center self-start px-1"
            onPress={() => setOptionsOpen((open) => !open)}
          >
            <Text className="text-sm font-semibold text-subtle">{optionsOpen ? 'Close options' : '••• More options'}</Text>
          </Pressable>
          {optionsOpen ? (
            <View className="flex-row flex-wrap gap-2">
              <OptionButton label="Show me more like this" accessibilityLabel={`Show me more like ${post.title}`} onPress={() => act(() => { showMoreLike(post); recordRecommendationFeedback('more'); })} />
              <OptionButton label="Show me less like this" accessibilityLabel={`Show me less like ${post.title}`} onPress={() => act(() => { showLessLike(post); recordRecommendationFeedback('less'); })} />
              <OptionButton label="Not interested" accessibilityLabel={`Not interested in ${post.title}`} onPress={() => act(() => { markNotInterested(post); recordRecommendationFeedback('not-interested'); })} />
              {post.styleTags.filter((tag) => !mutedTags.includes(tag)).map((tag) => (
                <OptionButton key={tag} label={`Mute ${styleTagLabel(tag)}`} accessibilityLabel={`Mute the ${styleTagLabel(tag)} style`} onPress={() => act(() => muteTag(tag))} />
              ))}
              <OptionButton label="Report post" accessibilityLabel={`Report ${post.title}`} onPress={() => act(() => router.push({ pathname: '/report', params: { type: 'post', id: post.id } }))} />
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
