import Head from 'expo-router/head';
import type { ReactNode, Ref } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { brand } from '@/config/brand';

import { OfflineBanner } from './OfflineBanner';

type ScreenShellProps = {
  eyebrow?: string;
  title: string;
  description: string;
  children?: ReactNode;
  /** For screens that scroll to a part of themselves. */
  scrollRef?: Ref<ScrollView>;
};

export function ScreenShell({ eyebrow, title, description, children, scrollRef }: ScreenShellProps) {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <Head>
        <title>{`${title} · ${brand.name}`}</title>
      </Head>
      <View className="border-b border-border bg-background px-5 py-2">
        <View className="mx-auto w-full max-w-3xl items-start">
          <Image
            source={require('../../assets/branding/wearence-app-icon-solid.png')}
            className="h-9 w-9 rounded-lg"
            resizeMode="contain"
            accessibilityRole="image"
            accessibilityLabel={`${brand.name} company icon`}
          />
        </View>
      </View>
      <ScrollView
        ref={scrollRef}
        className="flex-1"
        contentContainerClassName="mx-auto w-full max-w-3xl gap-7 px-5 py-7 pb-14"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View role="main" className="gap-7">
          <View className="gap-3 border-b border-border pb-5">
            {eyebrow ? <Text className="text-xs font-bold uppercase tracking-widest text-accent">{eyebrow}</Text> : null}
            <Text accessibilityRole="header" className="text-4xl font-bold tracking-tight text-foreground">{title}</Text>
            <Text className="max-w-2xl text-base leading-6 text-subtle">{description}</Text>
          </View>
          <OfflineBanner />
          {children}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
