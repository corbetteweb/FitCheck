import { findBrand, findProduct, findRetailer, findStoreLocation, type ProfileLink, type VerificationState } from '@fitcheck/catalog';
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { Linking, Text, View } from 'react-native';
import { Pressable } from '@/components/Pressable';

import { FeatureCard } from '@/components/FeatureCard';
import { PublishStylistProfile } from '@/components/stylists/PublishStylistProfile';
import { ScreenShell } from '@/components/ScreenShell';
import { ROLE_INFO } from '@/features/account/account';
import { useAccount } from '@/features/account/AccountContext';
import { brandProfileFor, retailerProfileFor, stylistProfileFor } from '@/features/account/profiles';
import { styleTagLabel, type StyleTag } from '@/features/feed/styleTags';
import { closetOf, isOnCommunity, OWN_CLOSET_ID } from '@/features/fitcheck/closets';
import { useFitCheck } from '@/features/fitcheck/FitCheckContext';
import { CURRENT_USER_ID } from '@/features/social/creators';

const PROFILE_ROLES = ['stylist', 'brand', 'retailer'] as const;
type ProfileRole = (typeof PROFILE_ROLES)[number];

const EYEBROWS: Record<ProfileRole, string> = { stylist: 'Stylist profile', brand: 'Brand profile', retailer: 'Store profile' };
const CONTACT_LABELS: Record<string, string> = { in_app: 'Message in the app', email: 'Email', website: 'Through their website' };
const MAX_LIST = 8;

function visibilityNotice(state: VerificationState) {
  switch (state) {
    case 'verified': return '✓ Verified. This profile is public and shows a verified badge.';
    case 'pending': return 'Pending verification. Only you can see this profile until it is verified.';
    case 'rejected': return 'Not verified. Only you can see this profile. Update your setup and apply again.';
    default: return 'Not verified yet. Only you can see this profile.';
  }
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Text accessibilityRole="header" className="text-lg font-semibold text-foreground">{title}</Text>
      {children}
    </View>
  );
}

function Detail({ children }: { children: ReactNode }) {
  return <Text className="text-sm leading-5 text-foreground">{children}</Text>;
}

/** A short list, with a count of the rest so long catalogs stay readable. */
function List({ items, empty }: { items: string[]; empty: string }) {
  if (!items.length) return <Text className="text-sm text-subtle">{empty}</Text>;
  const shown = items.slice(0, MAX_LIST);
  return (
    <Detail>
      {shown.join(' · ')}{items.length > shown.length ? ` · and ${items.length - shown.length} more` : ''}
    </Detail>
  );
}

function Links({ links }: { links: ProfileLink[] }) {
  if (!links.length) return <Text className="text-sm text-subtle">No links added.</Text>;
  return (
    <View>
      {links.map((link) => (
        <Pressable key={link.url} accessibilityRole="link" accessibilityLabel={`${link.label} (opens in browser)`} className="min-h-11 justify-center self-start" onPress={() => void Linking.openURL(link.url)}>
          <Text className="text-sm text-foreground underline">{link.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function websiteLinks(website?: string): ProfileLink[] {
  if (!website) return [];
  return [{ label: website.replace(/^https?:\/\//, '').replace(/\/$/, ''), url: /^https?:\/\//.test(website) ? website : `https://${website}` }];
}

function Team() {
  return (
    <Section title="Team">
      <Detail>You · Owner</Detail>
      <Text className="text-xs leading-5 text-subtle">Inviting team members comes after verification.</Text>
    </Section>
  );
}

/**
 * The member's own professional profile, as others will see it once the role is
 * verified. Until then only the member can see it (docs/persona-onboarding.md).
 */
export default function ProfessionalProfileScreen() {
  const { role: param } = useLocalSearchParams<{ role?: string }>();
  const account = useAccount();
  const { published, closets } = useFitCheck();
  // A stylist's portfolio is what they share: their own closet's community outfits.
  const shared = published.filter((fit) => fit.closetId === OWN_CLOSET_ID && isOnCommunity(fit, closetOf(closets, fit)));
  const role = PROFILE_ROLES.find((item) => item === param);
  const membership = role ? account.roles.find((item) => item.role === role) : undefined;

  const stylist = role === 'stylist' && membership ? stylistProfileFor(CURRENT_USER_ID, membership, shared.map((fit) => fit.id)) : undefined;
  const brand = role === 'brand' && membership ? brandProfileFor(CURRENT_USER_ID, membership) : undefined;
  const retailer = role === 'retailer' && membership ? retailerProfileFor(CURRENT_USER_ID, membership) : undefined;
  const profile = stylist ?? brand ?? retailer;

  if (!role || !membership || !profile) {
    return (
      <ScreenShell eyebrow="Profile" title="No profile yet" description="Finish setting up this role to create its profile.">
        <Pressable accessibilityRole="button" className="items-center rounded-full bg-primary px-5 py-4" onPress={() => (role && membership ? router.replace({ pathname: '/role-setup/[role]', params: { role } }) : router.replace('/profile'))}>
          <Text className="font-semibold text-primary-foreground">{role && membership ? 'Set up this role' : 'Back to Profile'}</Text>
        </Pressable>
      </ScreenShell>
    );
  }

  const verification = profile.verification;
  const name = stylist ? account.displayName || 'Your stylist profile' : (brand ?? retailer)!.displayName;
  const proposed = (brand ?? retailer)?.organizationId.startsWith('proposed:');
  const editLabel = verification === 'verified' ? undefined : 'Edit setup';

  return (
    <ScreenShell eyebrow={EYEBROWS[role]} title={`${name}${verification === 'verified' ? ' ✓' : ''}`} description={stylist ? 'Your styling work and services.' : `The ${role === 'brand' ? 'brand' : 'store'} you manage on Wearence.`}>
      <View className="gap-6">
        <View role="status" className={`gap-2 rounded-card border p-4 ${verification === 'verified' ? 'border-border bg-surface' : 'border-control-border bg-muted'}`}>
          <Text className="text-sm font-semibold leading-5 text-foreground">{visibilityNotice(verification)}</Text>
          {membership.verification && verification !== 'verified' ? <Text className="text-xs leading-5 text-foreground">{membership.verification.reason}</Text> : null}
          {editLabel ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`${editLabel} for ${ROLE_INFO[role].label}`} className="min-h-11 justify-center self-start rounded-full border border-control-border bg-background px-4 py-2" onPress={() => router.push({ pathname: '/role-setup/[role]', params: { role } })}>
              <Text className="text-sm font-semibold text-foreground">{editLabel}</Text>
            </Pressable>
          ) : null}
        </View>

        {account.ageBand === 'teen' ? (
          <Text className="text-sm leading-5 text-subtle">Because you are under 18, your profile stays private to people you approve, and only people you follow back can contact you, even after verification.</Text>
        ) : null}

        {stylist ? (
          <>
            <Section title="Specialties">
              <List items={stylist.specialties.map((tag) => styleTagLabel(tag as StyleTag))} empty="No specialties chosen." />
            </Section>
            <Section title="Where you work">
              <Detail>{[...stylist.serviceAreas, stylist.remoteAvailable ? 'Remote sessions' : ''].filter(Boolean).join(' · ') || 'Not set'}</Detail>
            </Section>
            <Section title="How clients contact you">
              <Detail>{CONTACT_LABELS[stylist.contactPreference ?? ''] ?? 'Not set'}</Detail>
            </Section>
            <Section title="Links">
              <Links links={stylist.links} />
            </Section>
            <Section title="Public profile">
              <PublishStylistProfile
                profile={stylist}
                applicationId={membership.verification?.applicationId}
                applicantToken={membership.verification?.applicantToken}
                defaultName={account.displayName}
                teen={account.ageBand === 'teen'}
              />
            </Section>
            <Section title="Portfolio">
              {shared.length ? (
                <>
                  <Detail>{shared.length} shared {shared.length === 1 ? 'outfit' : 'outfits'}</Detail>
                  <Pressable accessibilityRole="link" accessibilityLabel="See your portfolio" className="min-h-11 justify-center self-start" onPress={() => router.push('/portfolio')}>
                    <Text className="text-sm font-semibold text-foreground underline">See your portfolio</Text>
                  </Pressable>
                </>
              ) : <FeatureCard title="No outfits yet" description="Outfits you share with the community make up your portfolio." />}
            </Section>
          </>
        ) : null}

        {brand || retailer ? (
          <>
            {proposed ? (
              <FeatureCard title="Not in the catalog yet" description={`${name} joins the catalog once your application is reviewed.`} />
            ) : null}
            <Section title="Website">
              <Links links={websiteLinks((brand ?? retailer)!.website)} />
            </Section>
          </>
        ) : null}

        {brand && !proposed ? (
          <>
            <Section title="Products">
              <List items={brand.productIds.map((id) => findProduct(id)?.name ?? id)} empty="No products in the catalog yet." />
            </Section>
            <Section title="Stocked by">
              <List items={brand.retailerIds.map((id) => findRetailer(id)?.name ?? id)} empty="No retailers in the catalog carry this brand yet." />
            </Section>
          </>
        ) : null}

        {retailer && !proposed ? (
          <>
            <Section title="Locations">
              <List
                items={retailer.storeLocationIds.map((id) => {
                  const location = findStoreLocation(id);
                  if (!location) return id;
                  return location.type === 'online' ? `${location.name} (online)` : [location.name, location.city].filter(Boolean).join(', ');
                })}
                empty="No locations in the catalog yet."
              />
            </Section>
            <Section title="Brands carried">
              <List items={retailer.brandsCarriedIds.map((id) => findBrand(id)?.name ?? id)} empty="No brands listed yet." />
            </Section>
          </>
        ) : null}

        {brand || retailer ? (
          <>
            <Team />
            <Section title="Promoted content">
              <Text className="text-sm leading-5 text-subtle">Posts you pay to promote are always labelled Promoted, and are never shown to members under 18.</Text>
            </Section>
          </>
        ) : null}
      </View>
    </ScreenShell>
  );
}
