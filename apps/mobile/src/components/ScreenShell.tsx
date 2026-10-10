import Head from 'expo-router/head';
import type { ReactNode, Ref } from 'react';
import { Image, type ImageSourcePropType, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { brand } from '@/config/brand';

import { OfflineBanner } from './OfflineBanner';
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
  return (
    // No bottom edge: content scrolls under the floating nav and the home indicator, and the
    // scroll padding below keeps the last item reachable.
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
      <Head>
        <title>{`${title} · ${brand.name}`}</title>
      </Head>
      <View className="border-b border-border bg-background px-5 py-2">
        <View className="mx-auto w-full max-w-3xl items-start">
          <Image
            source={require('../../assets/branding/wearence-app-icon.png')}
            // A size in `style`, not only classes: on web a bundled image otherwise takes its
            // file's own size (1024px) as an inline style, which overrides the classes.
            style={{ width: 36, height: 36 }}
            className="rounded-lg"
            resizeMode="contain"
            accessibilityRole="image"
            accessibilityLabel={`${brand.name} company icon`}
          />
        </View>
      </View>
      {/*
        Keep the field being typed in above the keyboard (docs/quality-safety-accessibility.md).
        iOS: the scroll view adds the keyboard's height as an inset and scrolls the focused
        field into view. Android draws edge to edge, so the window no longer shrinks for the
        keyboard; the scroll area is shortened by the keyboard's height instead, and Android
        scrolls the focused field into the space left.
      */}
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'android' ? 'padding' : undefined} enabled={Platform.OS === 'android'}>
        {backdrop ? (
          <Image source={backdrop} resizeMode="cover" blurRadius={6} style={{ position: 'absolute', width: '100%', height: '100%' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />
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
