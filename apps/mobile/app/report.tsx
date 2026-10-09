import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { ErrorNotice } from '@/components/ErrorNotice';
import { ScreenShell } from '@/components/ScreenShell';
import { describeAppError, toAppError } from '@/features/errors/appError';
import { findPost } from '@/features/feed/posts';
import { useReports } from '@/features/safety/ReportsContext';
import { MAX_REPORT_DETAILS, REPORT_REASONS, type ReportReason, type ReportTarget } from '@/features/safety/reports';
import { findCreator } from '@/features/social/creators';
import { useSocial } from '@/features/social/SocialContext';

function resolveTarget(type?: string, id?: string, name?: string): { target: ReportTarget; noun: string; title: string } | undefined {
  if (type === 'post') {
    const post = findPost(id);
    return post ? { target: { type: 'post', id: post.id, ownerUserId: post.creatorId }, noun: 'post', title: post.title } : undefined;
  }
  // A stylist's public profile: reported as the account behind it (docs/stylist-profiles.md).
  if (type === 'stylist' && id && /^stylist-[a-f0-9]{16}$/.test(id)) {
    return { target: { type: 'user', id, ownerUserId: id }, noun: 'profile', title: name || 'Stylist profile' };
  }
  if (type === 'user') {
    const creator = findCreator(id);
    return creator ? { target: { type: 'user', id: creator.id, ownerUserId: creator.id }, noun: 'account', title: creator.displayName } : undefined;
  }
  return undefined;
}

export default function ReportScreen() {
  const { type, id, name } = useLocalSearchParams<{ type?: string; id?: string; name?: string }>();
  const resolved = resolveTarget(type, id, name);
  const { submitReport } = useReports();
  const { isBlocked, blockCreator } = useSocial();
  const [reason, setReason] = useState<ReportReason>();
  const [details, setDetails] = useState('');
  const [state, setState] = useState<'editing' | 'sending' | 'sent'>('editing');
  const [error, setError] = useState<ReturnType<typeof toAppError>>();
  const [urgent, setUrgent] = useState(false);

  if (!resolved) {
    return (
      <ScreenShell eyebrow="Report" title="Nothing to report" description="This content is no longer available.">
        <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-4" onPress={() => router.back()}>
          <Text className="font-semibold text-primary-foreground">Go back</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  const owner = findCreator(resolved.target.ownerUserId);
  const submit = async () => {
    if (!reason || state === 'sending') return;
    setState('sending');
    setError(undefined);
    try {
      const report = await submitReport({ target: resolved.target, reason, details, evidence: { title: resolved.title, text: resolved.target.type === 'post' ? findPost(resolved.target.id)?.summary : owner?.bio } });
      setUrgent(report.priority === 'urgent');
      setState('sent');
    } catch (caught) {
      setError(toAppError(caught, { fallback: 'storage' }));
      setState('editing');
    }
  };

  if (state === 'sent') {
    return (
      <ScreenShell eyebrow="Report" title="Thanks for reporting" description={`We received your report about this ${resolved.noun}. Our team reviews reports against the community guidelines.`}>
        <View className="gap-4">
          <Text role="status" accessibilityLiveRegion="polite" className="text-base leading-6 text-foreground">
            {`${owner?.displayName ?? 'The account'} will not be told who reported them.`}{resolved.target.type === 'post' ? ' This post is now hidden from your feeds.' : ''}
          </Text>
          {urgent ? (
            <View className="gap-1 rounded-card border border-danger bg-surface p-4">
              <Text className="text-xs font-bold uppercase tracking-widest text-danger">Urgent</Text>
              <Text className="text-sm leading-5 text-foreground">Reports like this are reviewed first. If someone is in immediate danger, contact your local emergency services now.</Text>
            </View>
          ) : null}
          {owner && !owner.isOfficial && !isBlocked(owner.id) ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Block ${owner.displayName}`} className="min-h-11 items-center justify-center rounded-full border border-danger bg-surface px-5 py-3" onPress={() => blockCreator(owner.id)}>
              <Text className="font-semibold text-danger">Also block {owner.displayName}</Text>
            </Pressable>
          ) : owner && isBlocked(owner.id) ? <Text className="text-sm text-subtle">{owner.displayName} is blocked.</Text> : null}
          <Pressable accessibilityRole="button" className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-3" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
            <Text className="font-semibold text-primary-foreground">Done</Text>
          </Pressable>
        </View>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell eyebrow="Report" title={`Report this ${resolved.noun}`} description={`"${resolved.title}". Choose what is wrong. ${owner?.displayName ?? 'The account'} will not see who reported them.`}>
      <View className="gap-5">
        <View role="radiogroup" aria-label="Reason for reporting" className="gap-2">
          {REPORT_REASONS.map((item) => {
            const selected = reason === item.reason;
            return (
              <Pressable
                key={item.reason}
                role="radio"
                aria-checked={selected}
                accessibilityLabel={`${item.label}. ${item.description}`}
                className={`min-h-11 gap-1 rounded-2xl border p-4 ${selected ? 'border-primary bg-muted' : 'border-control-border bg-surface'}`}
                onPress={() => setReason(item.reason)}
              >
                <Text className="font-semibold text-foreground">{selected ? '◉ ' : '○ '}{item.label}</Text>
                <Text className="text-sm leading-5 text-subtle">{item.description}</Text>
              </Pressable>
            );
          })}
        </View>
        <View className="gap-2">
          <Text className="font-semibold text-foreground">Anything else we should know? (optional)</Text>
          <TextInput
            accessibilityLabel="Additional details"
            multiline
            maxLength={MAX_REPORT_DETAILS}
            className="min-h-28 rounded-2xl border border-control-border bg-surface p-4 text-foreground"
            placeholder="Add context that helps the review"
            placeholderTextColor="#71717a"
            value={details}
            onChangeText={setDetails}
            textAlignVertical="top"
          />
          <Text className="text-xs text-subtle">{details.length}/{MAX_REPORT_DETAILS}</Text>
        </View>
        {error ? <ErrorNotice {...describeAppError(error, { action: 'send your report', reassurance: 'Your choices are still here.' })} onRetry={() => void submit()} /> : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={state === 'sending' ? 'Sending report' : 'Submit report'}
          accessibilityState={{ disabled: !reason || state === 'sending', busy: state === 'sending' }}
          disabled={!reason || state === 'sending'}
          className={`min-h-11 items-center justify-center rounded-full px-5 py-4 ${reason ? 'bg-primary' : 'bg-muted'}`}
          onPress={() => void submit()}
        >
          <Text className={`font-semibold ${reason ? 'text-primary-foreground' : 'text-subtle'}`}>{reason ? 'Submit report' : 'Choose a reason to continue'}</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}
