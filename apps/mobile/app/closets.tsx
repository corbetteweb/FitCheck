import { router } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { FieldError } from '@/components/forms/FormControls';
import { ScreenShell } from '@/components/ScreenShell';
import { useAccount } from '@/features/account/AccountContext';
import { canKeepChildClosets, childClosetProblem, type Closet, closetNameProblem, MAX_CLOSET_NAME, outfitsIn } from '@/features/fitcheck/closets';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';

function Button({ label, accessibilityLabel, onPress, kind = 'secondary' }: { label: string; accessibilityLabel?: string; onPress: () => void; kind?: 'primary' | 'secondary' | 'danger' }) {
  const styles = { primary: 'border-primary bg-primary', secondary: 'border-control-border bg-background', danger: 'border-danger bg-background' }[kind];
  const text = { primary: 'text-primary-foreground', secondary: 'text-foreground', danger: 'text-danger' }[kind];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} className={`min-h-11 items-center justify-center rounded-full border px-5 py-3 ${styles}`} onPress={onPress}>
      <Text className={`font-semibold ${text}`}>{label}</Text>
    </Pressable>
  );
}

export default function ClosetsScreen() {
  const { isHydrated, closets, activeCloset, setActiveCloset, addChildCloset } = useFitCheck();
  const { ageBand } = useAccount();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [guardian, setGuardian] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [announcement, setAnnouncement] = useState('');

  if (!isHydrated) return <ScreenShell eyebrow="Portfolio" title="Closets" description="Loading your closets." />;

  const add = () => {
    const issue = childClosetProblem({ name, guardianConfirmed: guardian, ageBand, closets });
    setProblem(issue);
    if (issue) return;
    addChildCloset(name);
    setAnnouncement(`${name.trim()} added. Show it to save outfits there.`);
    setAdding(false);
    setName('');
    setGuardian(false);
  };

  return (
    <ScreenShell eyebrow="Portfolio" title="Closets" description="Your own closet, and closets you keep for your children. Choose which one new outfits are saved to.">
      <View className="gap-4">
        {announcement ? <Text accessibilityLiveRegion="polite" role="status" className="text-sm text-subtle">{announcement}</Text> : null}
        {closets.map((closet) => (
          <ClosetCard key={closet.id} closet={closet} active={closet.id === activeCloset.id} onUse={() => { setActiveCloset(closet.id); setAnnouncement(`Now showing ${closet.name}.`); }} onChanged={setAnnouncement} />
        ))}

        {canKeepChildClosets(ageBand) ? (
          adding ? (
            <View className="gap-4 rounded-card border border-border bg-surface p-5">
              <Text accessibilityRole="header" className="text-lg font-semibold text-foreground">Add a child's closet</Text>
              <Text className="text-sm leading-5 text-subtle">You manage it from your account: your child does not sign in. Outfits in it stay on this device, private to you, and are never shared with the community.</Text>
              <View className="gap-2">
                <Text className="font-semibold text-foreground">Name <Text className="font-normal text-subtle">(a first name or nickname)</Text></Text>
                <TextInput accessibilityLabel="Closet name" aria-invalid={Boolean(problem)} maxLength={MAX_CLOSET_NAME} className="min-h-11 rounded-2xl border border-control-border bg-surface px-4 py-4 text-foreground" value={name} onChangeText={setName} autoCapitalize="words" />
              </View>
              <Pressable role="checkbox" aria-checked={guardian} accessibilityLabel="I am this child's parent or legal guardian" className="min-h-11 flex-row items-center gap-3" onPress={() => setGuardian((value) => !value)}>
                <View className={`h-6 w-6 items-center justify-center rounded border-2 ${guardian ? 'border-primary bg-primary' : 'border-control-border bg-surface'}`}>
                  {guardian ? <Text className="text-xs font-bold text-primary-foreground">✓</Text> : null}
                </View>
                <Text className="flex-1 text-sm leading-5 text-foreground">I am this child's parent or legal guardian.</Text>
              </Pressable>
              <FieldError message={problem} />
              <View className="flex-row flex-wrap gap-3">
                <Button label="Add closet" kind="primary" onPress={add} />
                <Button label="Cancel" onPress={() => { setAdding(false); setProblem(undefined); }} />
              </View>
            </View>
          ) : (
            <Button label="Add a child's closet" onPress={() => setAdding(true)} />
          )
        ) : (
          <Text className="text-sm leading-5 text-subtle">Closets for children can be added by adults only.</Text>
        )}

        <View className="gap-1 rounded-card border border-border bg-muted p-4">
          <Text className="font-semibold text-foreground">Your data</Text>
          <Text className="text-sm leading-5 text-foreground">Closets and their outfits are kept on this device. Deleting a child's closet deletes its outfits and their photos from this device. A copy to download (export) is not available yet; when it is, it will include each closet you manage.</Text>
        </View>
        <Button label="Back to Portfolio" onPress={() => router.replace('/portfolio')} />
      </View>
    </ScreenShell>
  );
}

function ClosetCard({ closet, active, onUse, onChanged }: { closet: Closet; active: boolean; onUse: () => void; onChanged: (message: string) => void }) {
  const { published, closets, renameCloset, deleteCloset } = useFitCheck();
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(closet.name);
  const [problem, setProblem] = useState<string>();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const count = outfitsIn(published, closet.id).length;
  const outfits = `${count} ${count === 1 ? 'outfit' : 'outfits'}`;

  return (
    <View className={`gap-3 rounded-card bg-surface p-5 ${active ? 'border-2 border-primary' : 'border border-border'}`}>
      <View className="gap-1">
        <Text accessibilityRole="header" className="text-lg font-semibold text-foreground">{closet.name}</Text>
        <Text className="text-sm text-subtle">{closet.kind === 'own' ? 'Your closet' : "A child's closet you manage · always private"} · {outfits}{active ? ' · Selected' : ''}</Text>
      </View>
      {renaming ? (
        <View className="gap-2">
          <TextInput accessibilityLabel={`New name for ${closet.name}`} aria-invalid={Boolean(problem)} maxLength={MAX_CLOSET_NAME} className="min-h-11 rounded-2xl border border-control-border bg-surface px-4 py-4 text-foreground" value={name} onChangeText={setName} />
          <FieldError message={problem} />
          <View className="flex-row flex-wrap gap-3">
            <Button label="Save name" kind="primary" onPress={() => {
              const issue = closetNameProblem(name, closets, closet.id);
              setProblem(issue);
              if (issue) return;
              renameCloset(closet.id, name);
              setRenaming(false);
              onChanged(`Renamed to ${name.trim()}.`);
            }} />
            <Button label="Cancel" onPress={() => { setRenaming(false); setName(closet.name); setProblem(undefined); }} />
          </View>
        </View>
      ) : (
        <View className="flex-row flex-wrap gap-3">
          {!active ? <Button label="Show this closet" accessibilityLabel={`Show ${closet.name}`} onPress={onUse} /> : null}
          <Button label="Rename" accessibilityLabel={`Rename ${closet.name}`} onPress={() => setRenaming(true)} />
          {closet.kind === 'child' && !confirmingDelete ? <Button label="Delete" accessibilityLabel={`Delete ${closet.name}`} kind="danger" onPress={() => setConfirmingDelete(true)} /> : null}
        </View>
      )}
      {confirmingDelete ? (
        <View accessibilityRole="alert" className="gap-3 rounded-card border border-danger bg-background p-4">
          <Text className="font-semibold text-foreground">Delete {closet.name}?</Text>
          <Text className="text-sm leading-5 text-foreground">{count ? `Its ${outfits} and their photos are deleted from this device.` : 'It has no outfits.'} This cannot be undone.</Text>
          <View className="flex-row flex-wrap gap-3">
            <Button label="Delete closet" accessibilityLabel={`Delete ${closet.name} permanently`} kind="danger" onPress={() => { deleteCloset(closet.id); onChanged(`${closet.name} deleted.`); }} />
            <Button label="Keep closet" onPress={() => setConfirmingDelete(false)} />
          </View>
        </View>
      ) : null}
    </View>
  );
}
