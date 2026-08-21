import type { ReactNode } from 'react';
import { SafeAreaView, Text, View } from 'react-native';

type ScreenShellProps = {
  eyebrow?: string;
  title: string;
  description: string;
  children?: ReactNode;
};

export function ScreenShell({ eyebrow, title, description, children }: ScreenShellProps) {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <View className="mx-auto w-full max-w-3xl flex-1 gap-6 px-5 py-8">
        <View className="gap-2">
          {eyebrow ? (
            <Text className="text-sm font-semibold uppercase tracking-widest text-accent">{eyebrow}</Text>
          ) : null}
          <Text accessibilityRole="header" className="text-4xl font-bold tracking-tight text-foreground">
            {title}
          </Text>
          <Text className="max-w-2xl text-base leading-6 text-subtle">{description}</Text>
        </View>
        {children}
      </View>
    </SafeAreaView>
  );
}
