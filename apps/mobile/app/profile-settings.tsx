import { AccountSecurity } from '@/components/account/AccountSecurity';
import { StartOver } from '@/components/device/StartOver';
import { FeatureCard } from '@/components/FeatureCard';
import { ScreenShell } from '@/components/ScreenShell';
import { CreatorRow } from '@/components/social/CreatorRow';
import { needsSetup, ROLE_INFO, ROLE_STATUS_LABELS } from '@/features/account/account';
import { VERIFICATION_STATUS_LABELS } from '@/features/account/verification';
import { fetchApplication, resendParentRequest } from '@/features/account/verificationService';
import { CodeEntry } from '@/components/account/CodeEntry';
import { useEffect, useState } from 'react';
import { useAccount } from '@/features/account/AccountContext';
import { styleTagLabel } from '@/features/feed/styleTags';
import { usePreferences } from '@/features/preferences/PreferencesContext';
import { creators } from '@/features/social/creators';
import { useSocial } from '@/features/social/SocialContext';
import { router } from 'expo-router';
import { Image, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Pressable } from '@/components/Pressable';
import { deletePhoto, resolvePhoto } from '@/features/photos/photoStore';
import { ProfilePortraitEditor } from '@/components/ProfilePortraitEditor';
import { pickOutfitPhoto } from '@/features/photos/pickOutfitPhoto';

export default function ProfileScreen() {
  const { followingIds, myFollowingCount, statusFor, storageError } = useSocial();
  const followed = creators.filter((creator) => followingIds.includes(creator.id));
  const requested = creators.filter((creator) => statusFor(creator.id) === 'pending');
  const { styleInterests } = usePreferences();
  const account = useAccount();
  const [checking, setChecking] = useState<string>();
  const [checkMessage, setCheckMessage] = useState<string>();
  const [photoMessage, setPhotoMessage] = useState<string>();
  const [editingPortrait, setEditingPortrait] = useState(false);
  /** A newly chosen photo, kept until the member confirms it in the portrait editor. */
  const [pendingPhoto, setPendingPhoto] = useState<string>();
  const [pendingSidePhoto, setPendingSidePhoto] = useState<string>();
  const [choosingSidePhoto, setChoosingSidePhoto] = useState(false);
  const [choosingPhoto, setChoosingPhoto] = useState(false);
  const { height: viewportHeight } = useWindowDimensions();
  const [displayName, setDisplayName] = useState(account.displayName ?? '');
  const [nameMessage, setNameMessage] = useState<string>();
  useEffect(() => setDisplayName(account.displayName ?? ''), [account.displayName]);
  const saveDisplayName = () => {
    const name = displayName.trim();
    if (!name) {
      setNameMessage('Enter the name you want shown on your profile.');
      return;
    }
    account.setDisplayName(name);
    setDisplayName(name);
    setNameMessage('Name saved.');
  };
  const chooseProfilePhoto = async () => {
    if (choosingPhoto) return;
    setChoosingPhoto(true);
    setPhotoMessage(undefined);
    try {
      const uri = await pickOutfitPhoto('library');
      if (!uri) return;
      setPendingPhoto(uri);
      setEditingPortrait(true);
    } catch (error) {
      setPhotoMessage(error instanceof Error ? error.message : 'Could not choose that photo.');
    } finally { setChoosingPhoto(false); }
  };
  /** Make the pending photo the profile photo, replacing the previous photo and portrait. */
  const confirmPendingPhoto = () => {
    if (!pendingPhoto) return;
    const previous = account.profilePhotoUri;
    const previousPortrait = account.profilePortrait?.uri;
    account.setProfilePhoto(pendingPhoto);
    setPendingPhoto(undefined);
    if (previousPortrait && previousPortrait !== previous) void deletePhoto(previousPortrait).catch(() => undefined);
    if (previous && previous !== pendingPhoto) void deletePhoto(previous).catch(() => undefined);
  };
  const closePortraitEditor = () => {
    // Cancel keeps the previous photo; the unconfirmed one is discarded.
    if (pendingPhoto) void deletePhoto(pendingPhoto).catch(() => undefined);
    setPendingPhoto(undefined);
    setEditingPortrait(false);
  };
  const editorPhoto = pendingPhoto ?? account.profilePhotoUri;
  const removeProfilePhoto = () => {
    const previous = account.profilePhotoUri;
    const portrait = account.profilePortrait?.uri;
    account.setProfilePhoto(undefined);
    setEditingPortrait(false);
    if (portrait && portrait !== previous) void deletePhoto(portrait).catch(() => undefined);
    if (previous) void deletePhoto(previous).catch(() => undefined);
  };
  const chooseSidePhoto = async () => {
    if (choosingSidePhoto) return;
    setChoosingSidePhoto(true);
    setPhotoMessage(undefined);
    try {
      const uri = await pickOutfitPhoto('library');
      if (uri) setPendingSidePhoto(uri);
    } catch (error) {
      setPhotoMessage(error instanceof Error ? error.message : 'Could not choose that portrait.');
    } finally { setChoosingSidePhoto(false); }
  };
  const checkStatus = async (role: (typeof account.roles)[number]) => {
    const verification = role.verification;
    if (!verification?.applicationId || !verification.applicantToken) return;
    setChecking(role.role);
    setCheckMessage(undefined);
    try {
      const view = await fetchApplication(verification.applicationId, verification.applicantToken);
      account.syncApplication(role.role, view);
      setCheckMessage(`${ROLE_INFO[role.role].label}: ${VERIFICATION_STATUS_LABELS[view.status]}.`);
    } catch {
      setCheckMessage('Could not check right now. Try again in a moment.');
    } finally {
      setChecking(undefined);
    }
  };
  /** Send the parent or guardian a fresh approval link. */
  const resendToParent = async (role: (typeof account.roles)[number]) => {
    const verification = role.verification;
    if (!verification?.applicationId || !verification.applicantToken) return;
    setChecking(role.role);
    setCheckMessage(undefined);
    try {
      const view = await resendParentRequest(verification.applicationId, verification.applicantToken);
      account.syncApplication(role.role, view);
      setCheckMessage(`${ROLE_INFO[role.role].label}: we sent your parent or guardian a new link.`);
    } catch (error) {
      setCheckMessage(error instanceof Error && error.message ? error.message : 'Could not send it right now. Try again in a moment.');
    } finally {
      setChecking(undefined);
    }
  };

  return (
    <ScreenShell title="Your style" description="A living record of what you wear, keep, care for, repair, and make your own.">
      <View className="gap-5">
        <View className="flex-row items-center gap-4">
          {account.profilePhotoUri ? (
            <Image source={{ uri: resolvePhoto(account.profilePhotoUri) }} style={{ width: 72, height: 72, borderRadius: 36 }} accessibilityRole="image" accessibilityLabel="Your profile photo" />
          ) : (
            <View className="items-center justify-center rounded-full border border-control-border bg-muted" style={{ width: 72, height: 72 }} accessibilityRole="image" accessibilityLabel="No profile photo yet">
              <Text className="text-2xl text-subtle">○</Text>
            </View>
          )}
          <View className="flex-1 gap-1">
            <Text className="text-2xl font-bold text-foreground">{account.displayName || 'Add your name'}</Text>
            <Text className="text-sm text-subtle">Worcester, Massachusetts · Style enthusiast</Text>
          </View>
        </View>
        <View className="gap-2">
          <Text className="font-semibold text-foreground">Profile name</Text>
          <TextInput
            accessibilityLabel="Profile name"
            autoCapitalize="words"
            autoComplete="name"
            enterKeyHint="done"
            maxLength={60}
            value={displayName}
            placeholder="Enter your name"
            placeholderTextColor="#71717a"
            className="min-h-11 rounded-2xl border border-control-border bg-surface px-4 py-4 text-foreground"
            onChangeText={(value) => {
              setDisplayName(value);
              setNameMessage(undefined);
            }}
            onSubmitEditing={saveDisplayName}
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Save profile name" className="min-h-11 items-center justify-center self-start rounded-full bg-primary px-5 py-3" onPress={saveDisplayName}>
            <Text className="font-semibold text-primary-foreground">Save name</Text>
          </Pressable>
          {nameMessage ? <Text accessibilityLiveRegion="polite" role="status" className="text-sm font-semibold text-foreground">{nameMessage}</Text> : null}
        </View>
        <View className="flex-row flex-wrap gap-3">
          <Pressable accessibilityRole="button" className="min-h-11 justify-center rounded-full border border-control-border bg-surface px-5 py-3" disabled={choosingPhoto || !account.isHydrated} accessibilityState={{ busy: choosingPhoto }} onPress={() => void chooseProfilePhoto()}>
            <Text className="font-semibold text-foreground">{choosingPhoto ? 'Choosing photo…' : account.profilePhotoUri ? 'Change profile photo' : 'Choose profile photo'}</Text>
          </Pressable>
          {account.profilePhotoUri ? (
            <Pressable accessibilityRole="button" className="min-h-11 justify-center rounded-full border border-control-border bg-surface px-5 py-3" onPress={removeProfilePhoto}>
              <Text className="font-semibold text-foreground">Remove photo</Text>
            </Pressable>
          ) : null}
        </View>
        {account.profilePhotoUri ? <View className="flex-row flex-wrap gap-3">
          <Pressable accessibilityRole="button" className="min-h-11 justify-center rounded-full border border-control-border bg-surface px-5 py-3" onPress={() => setEditingPortrait(true)}><Text className="font-semibold text-foreground">Edit profile portrait</Text></Pressable>
          {account.profilePortrait ? <Pressable accessibilityRole="button" className="min-h-11 justify-center px-5 py-3" onPress={() => { const uri = account.profilePortrait?.uri; account.setProfilePortrait(undefined); if (uri && uri !== account.profilePhotoUri) void deletePhoto(uri).catch(() => undefined); }}><Text className="font-semibold text-foreground underline">Restore original photo</Text></Pressable> : null}
        </View> : null}
        {editingPortrait && editorPhoto ? <ProfilePortraitEditor originalUri={editorPhoto} initial={pendingPhoto ? undefined : account.profilePortrait} isNewPhoto={Boolean(pendingPhoto)} height={Math.min(360, Math.max(260, viewportHeight * 0.4))} onClose={closePortraitEditor} onUsePhoto={() => { confirmPendingPhoto(); setEditingPortrait(false); }} onSave={(portrait) => {
          const previous = account.profilePortrait?.uri;
          confirmPendingPhoto();
          account.setProfilePortrait(portrait);
          setEditingPortrait(false);
          if (previous && previous !== portrait.uri && previous !== account.profilePhotoUri) void deletePhoto(previous).catch(() => undefined);
        }} /> : null}
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Side-profile portrait</Text>
          <Text className="text-sm leading-5 text-subtle">Used beside your name on large tablets and desktops. Choose a sharp side view with your whole head and shoulders in frame. Your front portrait stays on smaller screens.</Text>
          {pendingSidePhoto || account.sideProfilePhotoUri ? <Image source={{ uri: resolvePhoto(pendingSidePhoto ?? account.sideProfilePhotoUri) }} resizeMode="contain" style={{ width: '100%', maxWidth: 360, height: 300, alignSelf: 'center' }} accessibilityLabel="Side-profile portrait preview" accessibilityRole="image" /> : null}
          {pendingSidePhoto ? <View className="flex-row flex-wrap gap-3">
            <Pressable accessibilityRole="button" className="min-h-11 justify-center rounded-full bg-primary px-5 py-3" onPress={() => { account.setSideProfilePhoto(pendingSidePhoto); setPendingSidePhoto(undefined); }}>
              <Text className="font-semibold text-primary-foreground">Save side portrait</Text>
            </Pressable>
            <Pressable accessibilityRole="button" className="min-h-11 justify-center px-5 py-3" onPress={() => { void deletePhoto(pendingSidePhoto).catch(() => undefined); setPendingSidePhoto(undefined); }}><Text className="text-foreground">Cancel</Text></Pressable>
          </View> : <View className="flex-row flex-wrap gap-3">
            <Pressable accessibilityRole="button" disabled={choosingSidePhoto || !account.isHydrated} accessibilityState={{ busy: choosingSidePhoto }} className="min-h-11 justify-center rounded-full border border-control-border px-5 py-3" onPress={() => void chooseSidePhoto()}><Text className="font-semibold text-foreground">{choosingSidePhoto ? 'Choosing…' : account.sideProfilePhotoUri ? 'Replace side portrait' : 'Choose side portrait'}</Text></Pressable>
            {account.sideProfilePhotoUri ? <Pressable accessibilityRole="button" className="min-h-11 justify-center px-5 py-3" onPress={() => account.setSideProfilePhoto(undefined)}><Text className="text-foreground">Remove side portrait</Text></Pressable> : null}
          </View>}
        </View>
        {account.storageError ? <Text accessibilityRole="alert" className="text-sm font-semibold text-danger">{account.storageError}</Text> : null}
        {photoMessage ? <Text accessibilityRole="alert" className="text-sm font-semibold text-danger">{photoMessage}</Text> : null}
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Roles</Text>
          {account.roles.map((membership) => {
            const label = ROLE_INFO[membership.role].label;
            const status = membership.status === 'pending_verification' && membership.verification ? VERIFICATION_STATUS_LABELS[membership.verification.status] : ROLE_STATUS_LABELS[membership.status];
            const action = needsSetup(membership) ? 'Finish setup' : ROLE_INFO[membership.role].requiresVerification && membership.status !== 'verified' ? 'Edit setup' : undefined;
            return (
              <View key={membership.role} className="gap-2 rounded-card border border-border bg-surface p-4">
                <View accessible accessibilityLabel={`${label}: ${status}`} className="flex-row flex-wrap items-center justify-between gap-2">
                  <Text className="font-semibold text-foreground">{label}</Text>
                  <Text className="text-sm font-semibold text-foreground">{membership.status === 'verified' ? '✓ ' : ''}{status}</Text>
                </View>
                {membership.setup?.role === 'maker' && membership.setup.shopName?.trim() ? <Text className="text-sm text-foreground">{membership.setup.shopName.trim()}</Text> : null}
                {membership.verification && membership.status !== 'verified' ? <Text className="text-xs leading-5 text-subtle">{membership.verification.reason}</Text> : null}
                {membership.status === 'pending_verification' && membership.verification?.status === 'awaiting_code' && membership.verification.applicationId && membership.verification.applicantToken ? (
                  <CodeEntry role={membership.role} applicationId={membership.verification.applicationId} applicantToken={membership.verification.applicantToken} workEmail={membership.verification.workEmail} />
                ) : null}
                {membership.status === 'pending_verification' && membership.verification?.status === 'awaiting_parent' && membership.verification.applicationId ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Email my parent or guardian again about ${label}`} accessibilityState={{ busy: checking === membership.role }} className="min-h-11 justify-center self-start rounded-full border border-control-border bg-background px-4 py-2" onPress={() => void resendToParent(membership)}>
                    <Text className="text-sm font-semibold text-foreground">{checking === membership.role ? 'Sending…' : 'Email my parent again'}</Text>
                  </Pressable>
                ) : null}
                {membership.status === 'pending_verification' && (membership.verification?.status === 'pending_review' || membership.verification?.status === 'awaiting_parent') && membership.verification.applicationId ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Check for updates on ${label}`} accessibilityState={{ busy: checking === membership.role }} className="min-h-11 justify-center self-start rounded-full border border-control-border bg-background px-4 py-2" onPress={() => void checkStatus(membership)}>
                    <Text className="text-sm font-semibold text-foreground">{checking === membership.role ? 'Checking…' : 'Check for updates'}</Text>
                  </Pressable>
                ) : null}
                {membership.setup && (membership.role === 'stylist' || membership.role === 'brand' || membership.role === 'retailer') ? (
                  <Pressable accessibilityRole="link" accessibilityLabel={`View your ${label.toLowerCase()} profile`} className="min-h-11 justify-center self-start rounded-full border border-control-border bg-background px-4 py-2" onPress={() => router.push({ pathname: '/pro-profile/[role]', params: { role: membership.role } })}>
                    <Text className="text-sm font-semibold text-foreground">View profile</Text>
                  </Pressable>
                ) : null}
                {action ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`${action} for ${label}`} className="min-h-11 justify-center self-start rounded-full border border-control-border bg-background px-4 py-2" onPress={() => router.push({ pathname: '/role-setup/[role]', params: { role: membership.role } })}>
                    <Text className="text-sm font-semibold text-foreground">{action}</Text>
                  </Pressable>
                ) : null}
              </View>
            );
          })}
          {checkMessage ? <Text role="status" accessibilityLiveRegion="polite" className="text-sm text-foreground">{checkMessage}</Text> : null}
          {account.roles.some((membership) => membership.status === 'pending_verification') ? (
            <Text className="text-xs leading-5 text-subtle">Roles waiting for verification have no badge or professional tools yet.</Text>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel="Add or change roles" className="min-h-11 items-center justify-center self-start rounded-full border border-control-border bg-surface px-5 py-3" onPress={() => router.push('/roles')}>
            <Text className="font-semibold text-foreground">Add or change roles</Text>
          </Pressable>
          {account.safety.profileVisibility === 'private' ? (
            <Text className="text-xs leading-5 text-subtle">Your profile is private: only people you approve can see your outfits.</Text>
          ) : null}
        </View>
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">Style interests</Text>
          <Text className="text-sm leading-5 text-subtle">
            {styleInterests.length ? styleInterests.map(styleTagLabel).join(' · ') : 'None chosen yet. Your feed is ordered by who you follow and what is new.'}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Edit style interests" className="min-h-11 items-center justify-center self-start rounded-full border border-control-border bg-surface px-5 py-3" onPress={() => router.push('/interests')}>
            <Text className="font-semibold text-foreground">Edit style interests</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Blocked accounts" className="min-h-11 items-center justify-center self-start rounded-full border border-control-border bg-surface px-5 py-3" onPress={() => router.push('/blocked')}>
            <Text className="font-semibold text-foreground">Blocked accounts</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Personalization settings" className="min-h-11 items-center justify-center self-start rounded-full border border-control-border bg-surface px-5 py-3" onPress={() => router.push('/personalization')}>
            <Text className="font-semibold text-foreground">Personalization settings</Text>
          </Pressable>
        </View>
        <View className="gap-3">
          <Text accessibilityRole="header" className="text-xl font-semibold text-foreground">
            Following · {myFollowingCount}
          </Text>
          {storageError ? <Text accessibilityRole="alert" className="text-sm text-danger">{storageError}</Text> : null}
          {followed.length ? followed.map((creator) => <CreatorRow key={creator.id} creator={creator} />) : (
            <Text className="text-sm text-subtle">You are not following anyone yet. Find creators on Home.</Text>
          )}
          {requested.length ? (
            <>
              <Text className="mt-2 font-semibold text-foreground">Requests sent · {requested.length}</Text>
              {requested.map((creator) => <CreatorRow key={creator.id} creator={creator} />)}
            </>
          ) : null}
        </View>
        <View className="gap-3">
          <FeatureCard title="Styleprint" description="Workwear · classic layers · earth tones · durable materials · repeat wear" />
          <FeatureCard title="Wardrobe story" description="12 outfits · 21 garments · 4 pieces reworn this month · 2 repairs recorded" />
          <FeatureCard title="Care matters" description="Your saved care interests: leather care, tailoring, denim repair, and knitwear." />
        </View>
        <Text className="text-xs leading-5 text-subtle">Demo data is illustrative. Your real profile will grow from the garments, outfits, care history, and preferences you choose to share.</Text>
        <AccountSecurity />
        <StartOver />
      </View>
    </ScreenShell>
  );
}
