import { Text } from 'react-native';
import { Pressable } from '@/components/Pressable';

import type { CreatorProfile } from '@/features/social/creators';
import { useEnforcement } from '@/features/safety/EnforcementContext';
import { useSocial } from '@/features/social/SocialContext';

type FollowButtonProps = { creator: CreatorProfile; compact?: boolean };

const LABELS = {
  none: { public: 'Follow', private: 'Request to follow' },
  active: 'Following',
  pending: 'Requested',
} as const;

export function FollowButton({ creator, compact = false }: FollowButtonProps) {
  const { statusFor, follow, unfollow, isHydrated, isBlocked } = useSocial();
  const { isUnavailable } = useEnforcement();
  if (isBlocked(creator.id) || isUnavailable(creator.id)) return null;
  const status = statusFor(creator.id);
  const isFollowing = status !== 'none';
  const label = status === 'none' ? LABELS.none[creator.visibility] : LABELS[status];
  const hint = status === 'active'
    ? `Double tap to unfollow ${creator.displayName}`
    : status === 'pending'
      ? `Follow request sent. Double tap to withdraw it.`
      : creator.visibility === 'private'
        ? `${creator.displayName}'s profile is private. They will need to approve your request.`
        : undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}, ${creator.displayName}`}
      accessibilityHint={hint}
      accessibilityState={{ selected: isFollowing, disabled: !isHydrated }}
      disabled={!isHydrated}
      className={`min-h-11 items-center justify-center rounded-full border ${compact ? 'px-4 py-2' : 'px-5 py-3'} ${isFollowing ? 'border-border bg-surface' : 'border-primary bg-primary'}`}
      onPress={() => (isFollowing ? unfollow(creator.id) : follow(creator))}
    >
      <Text className={`font-semibold ${isFollowing ? 'text-foreground' : 'text-primary-foreground'}`}>
        {isFollowing ? `✓ ${label}` : label}
      </Text>
    </Pressable>
  );
}
