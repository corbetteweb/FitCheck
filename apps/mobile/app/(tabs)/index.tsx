import { FeatureCard } from '@/components/FeatureCard';
import { ScreenShell } from '@/components/ScreenShell';
import { brand } from '@/config/brand';
import { Text, View } from 'react-native';

const demoLooks = [
  {
    person: 'Maya · Boston',
    title: 'Vintage layers for a cool evening',
    description: 'Thrifted wool blazer · repaired denim · leather loafers',
    reaction: 'Great reuse · 24',
  },
  {
    person: 'Andre · Providence',
    title: 'Workwear that gets better with age',
    description: 'Canvas chore coat · heavyweight tee · selvedge denim',
    reaction: 'Great fit · 18',
  },
];

export default function HomeScreen() {
  return (
    <ScreenShell
      eyebrow={brand.home.eyebrow}
      title={brand.home.title}
      description={brand.home.description}
    >
      <View className="gap-5">
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Following</Text>
          {demoLooks.map((look) => (
            <FeatureCard
              key={look.person}
              title={look.title}
              description={`${look.person}\n${look.description}\n${look.reaction}`}
            />
          ))}
        </View>
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Trending now</Text>
          <FeatureCard title="Repair, then rewear" description="See how the community is extending the life of denim, knitwear, shoes, and bags." />
          <FeatureCard title="Natural texture" description="Linen, wool, cotton, leather, and the stories materials tell as they age." />
        </View>
      </View>
    </ScreenShell>
  );
}
