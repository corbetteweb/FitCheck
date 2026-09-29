import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ScreenShellProps = {
  eyebrow?: string;
  title: string;
  description: string;
  children?: ReactNode;
};

export function ScreenShell({ eyebrow, title, description, children }: ScreenShellProps) {
  return (
    <SafeAreaView className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerClassName="mx-auto w-full max-w-3xl gap-6 px-5 py-8 pb-12"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-2">
          {eyebrow ? <Text className="text-sm font-semibold uppercase tracking-widest text-accent">{eyebrow}</Text> : null}
          <Text accessibilityRole="header" className="text-4xl font-bold tracking-tight text-foreground">{title}</Text>
          <Text className="max-w-2xl text-base leading-6 text-subtle">{description}</Text>
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
