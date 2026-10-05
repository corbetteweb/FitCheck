import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { RolePicker } from '@/components/onboarding/RolePicker';
import { ScreenShell } from '@/components/ScreenShell';
import { allowedRoles, type Role } from '@/features/account/account';
import { useAccount } from '@/features/account/AccountContext';

export default function RolesScreen() {
  const account = useAccount();
  const [roles, setRoles] = useState<Role[]>(() => account.roles.map((membership) => membership.role));
  const allowed = allowedRoles(account.ageBand ?? 'teen');

  return (
    <ScreenShell eyebrow="Profile" title="Your roles" description="Add the ways you take part. Professional and business roles stay pending until verified, and removing a role ends any verification for it.">
      <View className="gap-5">
        {allowed.length > 1 ? (
          <>
            <RolePicker selected={roles} allowed={allowed} onChange={setRoles} />
            {account.ageBand === 'teen' ? <Text className="text-sm leading-5 text-subtle">Stylist and maker roles need a parent or guardian's approval. Brand and store roles are for members aged 18 and over.</Text> : null}
          </>
        ) : (
          <Text className="text-sm leading-5 text-subtle">Professional and business roles are not available on your account yet.</Text>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Save roles"
          className="min-h-11 items-center justify-center rounded-full bg-primary px-5 py-4"
          onPress={() => {
            account.chooseRoles(roles);
            if (router.canGoBack()) router.back();
            else router.replace('/profile');
          }}
        >
          <Text className="font-semibold text-primary-foreground">Save</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}
