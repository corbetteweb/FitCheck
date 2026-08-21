import { FeatureCard } from '@/components/FeatureCard';
import { ScreenShell } from '@/components/ScreenShell';
import { View } from 'react-native';

export default function ProfileScreen() {
  return (
    <ScreenShell title="Profile" description="Your identity, style interests, social graph, privacy controls, and settings.">
      <View className="gap-3">
        <FeatureCard title="Profile setup" description="Avatar, username, bio, style interests, and follower counts will live here." />
      </View>
    </ScreenShell>
  );
}
