import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import type { ErrorPresentation } from '@/features/errors/appError';

type ErrorNoticeProps = ErrorPresentation & {
  onRetry?: () => void;
  isRetrying?: boolean;
};

/**
 * Inline error with a text status label, so meaning never relies on color, and a retry
 * action when retrying can help. Announced to screen readers when it appears.
 */
export function ErrorNotice({ label, title, message, retryLabel, onRetry, isRetrying }: ErrorNoticeProps) {
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="assertive" className="gap-3 rounded-card border border-danger bg-surface p-4">
      <View className="gap-1">
        <Text className="text-xs font-bold uppercase tracking-widest text-danger">{label}</Text>
        <Text className="font-semibold text-foreground">{title}</Text>
        <Text className="text-sm leading-5 text-subtle">{message}</Text>
      </View>
      {retryLabel && onRetry ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: isRetrying }}
          disabled={isRetrying}
          className="min-h-11 items-center justify-center self-start rounded-full border border-border bg-background px-5 py-3"
          onPress={onRetry}
        >
          <Text className="font-semibold text-foreground">{isRetrying ? 'Retrying…' : retryLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
