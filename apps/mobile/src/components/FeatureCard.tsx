import { Text, View } from 'react-native';

type FeatureCardProps = {
  title: string;
  description: string;
};

export function FeatureCard({ title, description }: FeatureCardProps) {
  return (
    <View className="gap-2 rounded-card border border-border bg-surface p-5">
      <Text className="text-lg font-semibold text-foreground">{title}</Text>
      <Text className="text-sm leading-5 text-subtle">{description}</Text>
    </View>
  );
}
