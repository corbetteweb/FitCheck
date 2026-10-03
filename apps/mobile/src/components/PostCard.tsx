import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { type Post, POST_KIND_LABELS } from '@/features/feed/posts';
import { styleTagLabel } from '@/features/feed/styleTags';
import { findCreator } from '@/features/social/creators';

type PostCardProps = { post: Post; showAuthor?: boolean; /** Why this post is shown, e.g. "Because you like Workwear". */ reason?: string };

export function PostCard({ post, showAuthor = true, reason }: PostCardProps) {
  const creator = findCreator(post.creatorId);
  const kind = POST_KIND_LABELS[post.kind];
  const author = creator ? `${creator.displayName}${creator.isOfficial ? ' · Official' : ''}` : undefined;

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${kind}: ${post.title}${author && showAuthor ? `, by ${author}` : ''}. ${post.summary}${reason ? ` ${reason}.` : ''}`}
      accessibilityHint={creator ? `Opens ${creator.displayName}'s profile` : undefined}
      disabled={!creator}
      className="gap-2 rounded-card border border-border bg-surface p-5"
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
  );
}
