import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, test } from 'node:test';

import { cleanStylistProfile, moderationHides, StylistProfileService } from '../src/profiles/service.ts';
import { createApiServer } from '../src/server.ts';
import { parseReviewerTokens } from '../src/verification/routes.ts';
import { MemoryEmailSender } from '../src/verification/email.ts';
import { DEFAULT_POLICY, type Application, VerificationService } from '../src/verification/service.ts';

const clock = () => new Date('2026-10-09T12:00:00Z');
const verification = new VerificationService(new MemoryEmailSender(), DEFAULT_POLICY, clock);
let hidden = new Set<string>();
const profiles = new StylistProfileService((id) => { try { return verification.get(id); } catch { return undefined; } }, clock, (id) => hidden.has(id));
const REVIEWER = 'reviewer-token-0123456789';
const server = createApiServer({ verification: { service: verification, reviewers: parseReviewerTokens(`alex:${REVIEWER}`), now: clock }, profiles });
let base = '';

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(() => new Promise<void>((resolve) => server.close(() => resolve())));

const call = (path: string, method = 'GET', token?: string, body?: unknown) => fetch(`${base}${path}`, {
  method,
  headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  body: body === undefined ? undefined : JSON.stringify(body),
});

async function stylist(approved = true) {
  const { application, applicantToken } = await verification.create({ role: 'stylist', website: 'jane.style', evidenceLinks: ['jane.style/work'] });
  if (approved) verification.decide(application.id, 'alex', 'approved', undefined);
  return { id: application.id, token: applicantToken };
}

const profile = {
  displayName: '  Jane   Rivera ',
  bio: 'Wardrobe edits and capsule closets.',
  specialties: ['Minimalist', 'workwear', 'bad tag!', 'minimalist'],
  serviceAreas: ['Worcester, MA', ''],
  remoteAvailable: true,
  links: [{ url: 'jane.style' }, 'javascript:alert(1)', 'http://insecure.example', 'https://instagram.com/jane'],
  contactPreference: 'website',
  bookingUrl: 'https://jane.style/book',
};

test('profile input is tidied: names trimmed, tags checked, only https links kept', () => {
  const cleaned = cleanStylistProfile(profile);
  assert.equal(cleaned.displayName, 'Jane Rivera');
  assert.deepEqual(cleaned.specialties, ['minimalist', 'workwear']);
  assert.deepEqual(cleaned.serviceAreas, ['Worcester, MA']);
  assert.deepEqual(cleaned.links.map((link) => link.url), ['https://jane.style/', 'https://instagram.com/jane']);
  assert.equal(cleaned.contactPreference, 'website');
  assert.throws(() => cleanStylistProfile({ displayName: '   ' }), /name to show/);
  assert.equal(cleanStylistProfile({ displayName: 'A', contactPreference: 'phone' }).contactPreference, undefined);
});

test('only approved adult stylists can be public', () => {
  const base = { role: 'stylist', status: 'approved' } as Application;
  assert.equal(StylistProfileService.eligibility(base), undefined);
  assert.equal(StylistProfileService.eligibility({ ...base, status: 'pending_review' }), 'not_verified');
  assert.equal(StylistProfileService.eligibility({ ...base, role: 'brand' }), 'not_stylist');
  assert.equal(StylistProfileService.eligibility({ ...base, parental: { email: 'p@example.com', tokenHash: 'x', expiresAt: '', sentAt: [], outcome: 'approved' } }), 'under_18');
});

test('a verified stylist publishes, updates and removes their profile; members find it', async () => {
  const { id, token } = await stylist();
  assert.equal((await call(`/verification/applications/${id}/stylist-profile`, 'PUT', 'wrong-token', profile)).status, 404, 'needs the applicant token');
  assert.deepEqual(await (await call(`/verification/applications/${id}/stylist-profile`, 'GET', token)).json(), { profile: null });

  const published = await call(`/verification/applications/${id}/stylist-profile`, 'PUT', token, profile);
  assert.equal(published.status, 200);
  const { profile: saved } = await published.json() as { profile: { id: string; displayName: string; applicationId?: string } };
  assert.match(saved.id, /^stylist-[a-f0-9]{16}$/);
  assert.equal(saved.applicationId, undefined, 'the application id is never public');

  const list = await (await call('/stylists')).json() as { stylists: { id: string }[] };
  assert.ok(list.stylists.some((item) => item.id === saved.id));
  assert.equal((await (await call('/stylists?specialty=workwear')).json() as { stylists: unknown[] }).stylists.length >= 1, true);
  assert.equal((await (await call('/stylists?specialty=bridal')).json() as { stylists: { id: string }[] }).stylists.some((item) => item.id === saved.id), false);
  assert.ok((await (await call('/stylists?area=worcester&remote=1')).json() as { stylists: { id: string }[] }).stylists.some((item) => item.id === saved.id));
  assert.equal((await call('/stylists?limit=500')).status, 400);
  const one = await (await call(`/stylists/${saved.id}`)).json() as { stylist: { displayName: string } };
  assert.equal(one.stylist.displayName, 'Jane Rivera');

  const updated = await (await call(`/verification/applications/${id}/stylist-profile`, 'PUT', token, { ...profile, displayName: 'Jane R.' })).json() as { profile: { id: string; displayName: string } };
  assert.equal(updated.profile.id, saved.id, 'updating keeps the same profile');
  assert.equal(updated.profile.displayName, 'Jane R.');

  assert.deepEqual(await (await call(`/verification/applications/${id}/stylist-profile`, 'DELETE', token)).json(), { removed: true });
  assert.equal((await call(`/stylists/${saved.id}`)).status, 404);
});

test('unverified stylists cannot publish', async () => {
  const { id, token } = await stylist(false);
  const response = await call(`/verification/applications/${id}/stylist-profile`, 'PUT', token, profile);
  assert.equal(response.status, 403);
  assert.equal((await response.json() as { error: { code: string } }).error.code, 'not_verified');
});

test('moderation hides a profile without deleting it', async () => {
  const { id, token } = await stylist();
  const { profile: saved } = await (await call(`/verification/applications/${id}/stylist-profile`, 'PUT', token, profile)).json() as { profile: { id: string } };
  hidden = new Set([saved.id]);
  assert.equal((await call(`/stylists/${saved.id}`)).status, 404);
  assert.equal((await (await call('/stylists')).json() as { stylists: { id: string }[] }).stylists.some((item) => item.id === saved.id), false);
  const own = await (await call(`/verification/applications/${id}/stylist-profile`, 'GET', token)).json() as { profile: { hidden: boolean } };
  assert.equal(own.profile.hidden, true, 'the stylist can see that it is hidden');
  hidden = new Set();
  assert.equal((await call(`/stylists/${saved.id}`)).status, 200);

  assert.equal(moderationHides({ content: [{ targetId: saved.id }], accounts: [] }, saved.id), true);
  assert.equal(moderationHides({ content: [], accounts: [{ userId: saved.id }] }, saved.id), true);
  assert.equal(moderationHides({ content: [], accounts: [] }, saved.id), false);
});

test('reviewers add and clear labelled sample stylists', async () => {
  assert.equal((await call('/admin/sample-stylists', 'POST')).status, 401, 'reviewers only');
  assert.deepEqual(await (await call('/admin/sample-stylists', 'POST', REVIEWER)).json(), { added: 6 });
  assert.deepEqual(await (await call('/admin/sample-stylists', 'POST', REVIEWER)).json(), { added: 6 }, 'adding again replaces them');
  const { stylists } = await (await call('/stylists?limit=50')).json() as { stylists: { displayName: string; sample?: boolean; links: unknown[] }[] };
  const samples = stylists.filter((item) => item.sample);
  assert.equal(samples.length, 6, 'no duplicates');
  assert.ok(samples.every((item) => item.displayName.endsWith('(sample)') && item.links.length === 0));
  assert.ok((await (await call('/stylists?remote=1&specialty=minimalist')).json() as { stylists: { sample?: boolean }[] }).stylists.some((item) => item.sample));
  assert.deepEqual(await (await call('/admin/sample-stylists', 'DELETE', REVIEWER)).json(), { removed: 6 });
  assert.equal((await (await call('/stylists?limit=50')).json() as { stylists: { sample?: boolean }[] }).stylists.filter((item) => item.sample).length, 0);
});
