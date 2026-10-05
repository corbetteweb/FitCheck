import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  addChildCloset, canKeepChildClosets, canShareFrom, childClosetProblem, type Closet, closetNameProblem, type ClosetState, effectiveVisibility,
  isOnCommunity, MAX_CHILD_CLOSETS, needsScreeningFor, outfitsIn, OWN_CLOSET_ID, ownCloset, setVisibility, upgradeClosets, visibilityNote, withoutCloset,
} from '../src/features/fitcheck/closets.ts';
import type { PublishedFitCheck } from '../src/features/fitcheck/outfits.ts';

const own = ownCloset('2026-10-01T00:00:00Z');
const child: Closet = { id: 'closet-kid', name: 'Maya', kind: 'child', createdAt: '2026-10-02T00:00:00Z', guardianConfirmedAt: '2026-10-02T00:00:00Z' };
const fit = (id: string, closetId: string, visibility: 'private' | 'community', uri = `file:///kept/${id}.jpg`, screening?: PublishedFitCheck['screening']): PublishedFitCheck =>
  ({ id, closetId, visibility, images: [{ id: `img-${id}`, uri }], garments: [], publishedAt: '2026-10-05T00:00:00Z', ...(screening ? { screening } : {}) });
const base = (published: PublishedFitCheck[]): ClosetState => ({ draft: { images: [], garments: [] }, published, closets: [own, child], activeClosetId: OWN_CLOSET_ID });

test('outfits are private unless shared, and never shared from a child closet', () => {
  const shared = fit('a', OWN_CLOSET_ID, 'community', undefined, { status: 'allowed' });
  assert.equal(effectiveVisibility(shared, own), 'community');
  assert.equal(isOnCommunity(shared, own), true);
  assert.equal(isOnCommunity({ ...shared, screening: { status: 'pending' } }, own), false, 'photos are checked first');
  assert.equal(isOnCommunity({ ...shared, visibility: 'private' }, own), false);
  const kids = fit('b', child.id, 'community', undefined, { status: 'allowed' });
  assert.equal(canShareFrom(child), false);
  assert.equal(effectiveVisibility(kids, child), 'private', 'even if marked community by mistake');
  assert.equal(isOnCommunity(kids, child), false);
  assert.match(visibilityNote(kids, child) ?? '', /stay private/);
  assert.equal(visibilityNote(fit('c', OWN_CLOSET_ID, 'private'), own), 'Private. Only you can see this outfit.');
});

test('photos are sent for screening only for outfits being shared', () => {
  assert.equal(needsScreeningFor(fit('a', OWN_CLOSET_ID, 'private'), own), false);
  assert.equal(needsScreeningFor(fit('b', OWN_CLOSET_ID, 'community'), own), true);
  assert.equal(needsScreeningFor(fit('c', OWN_CLOSET_ID, 'community', undefined, { status: 'pending' }), own), true);
  assert.equal(needsScreeningFor(fit('d', OWN_CLOSET_ID, 'community', undefined, { status: 'allowed' }), own), false);
  assert.equal(needsScreeningFor(fit('e', child.id, 'community'), child), false, "a child's photos are never sent");
});

test('switching visibility keeps the outfit', () => {
  const state = base([fit('a', OWN_CLOSET_ID, 'community', undefined, { status: 'allowed' })]);
  const privateNow = setVisibility(state, 'a', 'private');
  assert.equal(privateNow.published.length, 1);
  assert.equal(privateNow.published[0].visibility, 'private');
  assert.deepEqual(privateNow.published[0].screening, { status: 'allowed' });
  assert.equal(setVisibility(privateNow, 'a', 'community').published[0].visibility, 'community');
});

test('only adults who confirm they are the guardian can add a child closet', () => {
  const closets = [own];
  assert.equal(canKeepChildClosets('adult'), true);
  assert.equal(canKeepChildClosets('teen'), false);
  assert.equal(canKeepChildClosets(undefined), false);
  assert.match(childClosetProblem({ name: 'Maya', guardianConfirmed: true, ageBand: 'teen', closets }) ?? '', /Only adults/);
  assert.match(childClosetProblem({ name: 'Maya', guardianConfirmed: false, ageBand: 'adult', closets }) ?? '', /parent or legal guardian/);
  assert.match(childClosetProblem({ name: '  ', guardianConfirmed: true, ageBand: 'adult', closets }) ?? '', /Enter a name/);
  assert.equal(childClosetProblem({ name: 'Maya', guardianConfirmed: true, ageBand: 'adult', closets }), undefined);
  const many = [own, ...Array.from({ length: MAX_CHILD_CLOSETS }, (_, index) => ({ ...child, id: `k${index}`, name: `Kid ${index}` }))];
  assert.match(childClosetProblem({ name: 'Another', guardianConfirmed: true, ageBand: 'adult', closets: many }) ?? '', /up to/);
  assert.match(closetNameProblem('maya', [own, child]) ?? '', /already/);
  assert.equal(closetNameProblem('Maya', [own, child], child.id), undefined, 'keeping its own name is fine');

  const added = addChildCloset(base([]), ' Leo ', new Date('2026-10-05T12:00:00Z'), 'closet-leo');
  assert.deepEqual(added.closets.at(-1), { id: 'closet-leo', name: 'Leo', kind: 'child', createdAt: '2026-10-05T12:00:00.000Z', guardianConfirmedAt: '2026-10-05T12:00:00.000Z' });
});

test("deleting a child's closet deletes its outfits and the photos nothing else uses", () => {
  const state: ClosetState = {
    ...base([fit('a', child.id, 'private', 'file:///kept/1.jpg'), fit('b', child.id, 'private', 'file:///kept/2.jpg'), fit('c', OWN_CLOSET_ID, 'private', 'file:///kept/2.jpg')]),
    activeClosetId: child.id,
  };
  const result = withoutCloset(state, child.id);
  assert.deepEqual(result.state.closets.map((closet) => closet.id), [OWN_CLOSET_ID]);
  assert.deepEqual(result.state.published.map((item) => item.id), ['c']);
  assert.deepEqual(result.unusedPhotos, ['file:///kept/1.jpg'], 'photo 2 is still in your own closet');
  assert.equal(result.state.activeClosetId, OWN_CLOSET_ID, 'your own closet is shown next');
  assert.equal(withoutCloset(state, OWN_CLOSET_ID).state, state, 'your own closet cannot be deleted');
  assert.deepEqual(outfitsIn(state.published, child.id).map((item) => item.id), ['a', 'b']);
});

test('saved data from before closets goes into your own closet and stays shared', () => {
  const legacy = { draft: { images: [], garments: [] }, published: [{ id: 'a', images: [], garments: [], publishedAt: '2026-10-01T00:00:00Z' }] };
  const upgraded = upgradeClosets({}, legacy);
  assert.deepEqual(upgraded.closets.map((closet) => closet.id), [OWN_CLOSET_ID]);
  assert.equal(upgraded.activeClosetId, OWN_CLOSET_ID);
  assert.equal(upgraded.published[0].closetId, OWN_CLOSET_ID);
  assert.equal(upgraded.published[0].visibility, 'community');

  const current = upgradeClosets({ closets: [own, child], activeClosetId: child.id }, { draft: legacy.draft, published: [fit('k', child.id, 'private'), { ...fit('lost', 'closet-gone', 'community') }] });
  assert.equal(current.activeClosetId, child.id);
  assert.equal(current.published[0].closetId, child.id);
  assert.deepEqual([current.published[1].closetId, current.published[1].visibility], [OWN_CLOSET_ID, 'private'], 'an outfit whose closet is missing is kept, privately');
});
