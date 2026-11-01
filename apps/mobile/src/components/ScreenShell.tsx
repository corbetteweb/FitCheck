import { router, useSegments } from 'expo-router';
import Head from 'expo-router/head';
import type { ReactNode, Ref } from 'react';
import { Image, type ImageSourcePropType, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { brand } from '@/config/brand';

import { OfflineBanner } from './OfflineBanner';
import { Pressable } from './Pressable';
import { useMainNavClearance } from './FloatingMainNav';
import { PersistentMainNav } from './PersistentMainNav';

type ScreenShellProps = {
  eyebrow?: string;
  title: string;
  description: string;
  children?: ReactNode;
  /** For screens that scroll to a part of themselves. */
  scrollRef?: Ref<ScrollView>;
  /** False for screens that draw their own title (it still names the browser tab). */
  header?: boolean;
  /** A decorative photo behind the page, e.g. an editorial page's fabric. */
  backdrop?: ImageSourcePropType;
};

export function ScreenShell({ eyebrow, title, description, children, scrollRef, header = true, backdrop }: ScreenShellProps) {
  const navClearance = useMainNavClearance();
  const first = useSegments()[0] as string | undefined;
  // Back lives in the page, not the global header. Main tabs have none, settings has Close, and
  // pages that draw their own header (material, outfit details) place their own Back.
  const showBack = header && first !== '(tabs)' && first !== 'profile-settings' && router.canGoBack();
  return (
    // No bottom edge: content scrolls under the floating nav and the home indicator, and the
    // scroll padding below keeps the last item reachable.
    <SafeAreaView edges={['left', 'right']} className="flex-1 bg-background">
      <Head>
        <title>{`${title} · ${brand.name}`}</title>
      </Head>
      {/*
        Keep the field being typed in above the keyboard (docs/quality-safety-accessibility.md).
        iOS: the scroll view adds the keyboard's height as an inset and scrolls the focused
        field into view. Android draws edge to edge, so the window no longer shrinks for the
        keyboard; the scroll area is shortened by the keyboard's height instead, and Android
        scrolls the focused field into the space left.
      */}
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'android' ? 'padding' : undefined} enabled={Platform.OS === 'android'}>
        {backdrop ? (
          <Image source={backdrop} resizeMode="cover" style={{ position: 'absolute', width: '100%', height: '100%' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
        ) : null}
        <ScrollView
          ref={scrollRef}
          className="flex-1"
          contentContainerClassName="mx-auto w-full max-w-3xl gap-7 px-5 pt-7"
          contentContainerStyle={{ paddingBottom: navClearance }}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'none'}
          showsVerticalScrollIndicator={false}
        >
          <View role="main" className="gap-7">
            {showBack ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Go back" className="-mb-4 min-h-11 justify-center self-start" onPress={() => router.back()}>
                <Text className="text-base font-medium text-foreground">‹ Back</Text>
              </Pressable>
            ) : null}
            {header ? (
              <View className="gap-3 border-b border-border pb-5">
                {eyebrow ? <Text className="text-xs font-bold uppercase tracking-widest text-accent">{eyebrow}</Text> : null}
                <Text accessibilityRole="header" className="text-4xl font-bold tracking-tight text-foreground">{title}</Text>
                <Text className="max-w-2xl text-base leading-6 text-subtle">{description}</Text>
              </View>
            ) : null}
            <OfflineBanner />
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <PersistentMainNav />
    </SafeAreaView>
  );
}
