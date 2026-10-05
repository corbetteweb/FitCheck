import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { type Role, ROLE_INFO, ROLES } from '@/features/account/account';

/** Multi-select of roles; enthusiast is always on. Only `allowed` roles can be chosen. */
export function RolePicker({ selected, allowed, onChange }: { selected: Role[]; allowed: Role[]; onChange: (next: Role[]) => void }) {
  return (
    <View role="group" aria-label="How you take part" className="gap-2">
      {ROLES.filter((role) => allowed.includes(role)).map((role) => {
        const fixed = role === 'enthusiast';
        const isSelected = fixed || selected.includes(role);
        const info = ROLE_INFO[role];
        return (
          <Pressable
            key={role}
            role="checkbox"
            aria-checked={isSelected}
            aria-disabled={fixed}
            accessibilityLabel={`${info.label}. ${info.description}${fixed ? ' Always included.' : ''}`}
            disabled={fixed}
            className={`min-h-11 gap-1 rounded-2xl border p-4 ${isSelected ? 'border-primary bg-muted' : 'border-control-border bg-surface'}`}
            onPress={() => onChange(isSelected ? selected.filter((item) => item !== role) : [...selected, role])}
          >
            <Text className="font-semibold text-foreground">{isSelected ? '✓ ' : ''}{info.label}{fixed ? ' (always on)' : ''}</Text>
            <Text className="text-sm leading-5 text-subtle">{info.description}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
