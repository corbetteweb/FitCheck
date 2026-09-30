import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

type FeatureCardProps = {
  title: string;
  description: string;
  children?: ReactNode;
};

export function FeatureCard({ title, description, children }: FeatureCardProps) {
  return (
    <View className="gap-3 rounded-card border border-border bg-surface p-5">
      <View className="h-1 w-12 rounded-full bg-accent" />
      <Text className="text-lg font-semibold text-foreground">{title}</Text>
      <Text className="text-sm leading-5 text-subtle">{description}</Text>
      {children}
    </View>
  );
}
