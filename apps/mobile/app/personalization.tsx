import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { ChangeNotice } from '@/components/ChangeNotice';
import { ScreenShell } from '@/components/ScreenShell';
import { styleTagLabel, type StyleTag } from '@/features/feed/styleTags';
import { hasPersonalization } from '@/features/preferences/personalization';
import { usePreferences } from '@/features/preferences/PreferencesContext';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-3 rounded-card border border-border bg-surface p-5">
      <Text accessibilityRole="header" className="text-lg font-semibold text-foreground">{title}</Text>
      {children}
    </View>
  );
}

function SmallButton({ label, accessibilityLabel, onPress, tone = 'default' }: { label: string; accessibilityLabel?: string; onPress: () => void; tone?: 'default' | 'danger' }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} className={`min-h-11 justify-center self-start rounded-full border px-4 py-2 ${tone === 'danger' ? 'border-danger' : 'border-control-border'} bg-background`} onPress={onPress}>
      <Text className={`text-sm font-semibold ${tone === 'danger' ? 'text-danger' : 'text-foreground'}`}>{label}</Text>
    </Pressable>
  );
}

export default function PersonalizationScreen() {
  const preferences = usePreferences();
  const { styleInterests, mutedTags, hiddenPostIds, tagFeedback, unmuteTag, clearTagFeedback, restoreHiddenPosts, resetPersonalization } = preferences;
  const [confirmingReset, setConfirmingReset] = useState(false);
  const feedbackTags = (Object.entries(tagFeedback) as [StyleTag, number][]).sort((a, b) => b[1] - a[1]);

  return (
    <ScreenShell eyebrow="Your feed" title="Personalization" description="Everything here comes from choices you made. Change or clear any of it. Muting a style hides posts; it does not block anyone.">
      <View className="gap-4">
        <ChangeNotice />
        <Section title="Style interests">
          <Text className="text-sm leading-5 text-subtle">{styleInterests.length ? styleInterests.map(styleTagLabel).join(' · ') : 'None chosen.'}</Text>
          <SmallButton label="Edit style interests" onPress={() => router.push('/interests')} />
        </Section>

        <Section title="More and less">
          {feedbackTags.length ? feedbackTags.map(([tag, value]) => (
            <View key={tag} className="flex-row flex-wrap items-center justify-between gap-2">
              <Text className="text-sm text-foreground">{styleTagLabel(tag)}: {value > 0 ? `more (+${value})` : `less (${value})`}</Text>
              <SmallButton label="Clear" accessibilityLabel={`Clear feedback for ${styleTagLabel(tag)}`} onPress={() => clearTagFeedback(tag)} />
            </View>
          )) : <Text className="text-sm text-subtle">No feedback yet. Use "More options" on a post to see more or less like it.</Text>}
        </Section>

        <Section title="Muted styles">
          {mutedTags.length ? mutedTags.map((tag) => (
            <View key={tag} className="flex-row flex-wrap items-center justify-between gap-2">
              <Text className="text-sm text-foreground">{styleTagLabel(tag)}</Text>
              <SmallButton label="Unmute" accessibilityLabel={`Unmute ${styleTagLabel(tag)}`} onPress={() => unmuteTag(tag)} />
            </View>
          )) : <Text className="text-sm text-subtle">No muted styles.</Text>}
          <Text className="text-xs leading-5 text-subtle">Posts from people you follow still appear, at the end of your feed.</Text>
        </Section>

        <Section title="Hidden posts">
          <Text className="text-sm text-subtle">{hiddenPostIds.length ? `${hiddenPostIds.length} ${hiddenPostIds.length === 1 ? 'post' : 'posts'} marked Not interested.` : 'No hidden posts.'}</Text>
          {hiddenPostIds.length ? <SmallButton label="Show hidden posts again" onPress={restoreHiddenPosts} /> : null}
        </Section>

        <Section title="Start over">
          <Text className="text-sm leading-5 text-subtle">Clear interests, feedback, muted styles and hidden posts. Who you follow does not change.</Text>
          {!confirmingReset ? (
            <SmallButton label="Reset personalization" tone="danger" onPress={() => setConfirmingReset(true)} />
          ) : (
            <View className="gap-2">
              <Text accessibilityRole="alert" className="text-sm font-semibold text-foreground">Reset everything above? You can undo right after.</Text>
              <View className="flex-row flex-wrap gap-2">
                <SmallButton label="Yes, reset" accessibilityLabel="Confirm reset personalization" tone="danger" onPress={() => { resetPersonalization(); setConfirmingReset(false); }} />
                <SmallButton label="Cancel" accessibilityLabel="Cancel reset" onPress={() => setConfirmingReset(false)} />
              </View>
            </View>
          )}
          {!hasPersonalization(preferences) ? <Text className="text-xs text-subtle">Nothing to reset yet.</Text> : null}
        </Section>
      </View>
    </ScreenShell>
  );
}
