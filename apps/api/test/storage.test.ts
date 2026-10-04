import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { test } from 'node:test';

import { DEFAULT_MODERATION_POLICY, ModerationService } from '../src/moderation/service.ts';
import { createApiServer } from '../src/server.ts';
import { Collection, type DocumentBackend, StorageError } from '../src/storage/collection.ts';
import { FirestoreBackend, fromFirestoreFields, toFirestoreFields } from '../src/storage/firestore.ts';
import { MemoryEmailSender } from '../src/verification/email.ts';
import { parseReviewerTokens } from '../src/verification/routes.ts';
import { type Application, APPLICATIONS_COLLECTION, DEFAULT_POLICY, VerificationService } from '../src/verification/service.ts';

const clock = () => new Date('2026-10-05T12:00:00Z');

/** A stand-in for Firestore's REST API, two documents per page so paging is exercised. */
function fakeFirestore() {
  const documents = new Map<string, Record<string, unknown>>();
  const calls: { method: string; url: string; authorization?: string }[] = [];
  const prefix = 'https://firestore.googleapis.com/v1/projects/proj-1/databases/(default)/documents/';
  const reply = (status: number, body: unknown = {}) => ({ ok: status < 400, status, json: async () => body, text: async () => JSON.stringify(body) });
  const fetcher = async (url: string, init: { method?: string; headers: Record<string, string>; body?: string }) => {
    const method = init.method ?? 'GET';
    calls.push({ method, url, authorization: init.headers.Authorization });
    assert.ok(url.startsWith(prefix), url);
    const [path, query = ''] = url.slice(prefix.length).split('?');
    const [collection, id] = path.split('/').map(decodeURIComponent);
    const key = `${collection}/${id}`;
    if (method === 'PATCH') {
      documents.set(key, JSON.parse(init.body!).fields);
      return reply(200);
    }
    if (method === 'DELETE') return reply(documents.delete(key) ? 200 : 404);
    const all = [...documents].filter(([name]) => name.startsWith(`${collection}/`));
    const start = Number(new URLSearchParams(query).get('pageToken') ?? 0);
    const page = all.slice(start, start + 2).map(([name, fields]) => ({ name: `projects/proj-1/databases/(default)/documents/${name}`, fields }));
    return reply(200, { ...(page.length ? { documents: page } : {}), ...(start + 2 < all.length ? { nextPageToken: String(start + 2) } : {}) });
  };
  return { documents, calls, backend: new FirestoreBackend(fetcher, { projectId: 'proj-1', accessToken: async () => 'token-1' }) };
}

test('records keep their shape through Firestore fields', () => {
  const record = { id: 'app_1', count: 3, ratio: 0.5, ok: true, none: null, skipped: undefined, empty: [], tags: ['a', 'b'], audit: [{ at: '2026-10-05', detail: { nested: [1, 2] } }] };
  const fields = toFirestoreFields(record);
  assert.deepEqual(fields.count, { integerValue: '3' });
  assert.deepEqual(fields.ratio, { doubleValue: 0.5 });
  assert.ok(!('skipped' in fields), 'undefined fields are left out, as in JSON');
  assert.deepEqual(fromFirestoreFields(fields), JSON.parse(JSON.stringify(record)));
});

test('Firestore backend saves, pages through and deletes documents with the service-account token', async () => {
  const { backend, calls } = fakeFirestore();
  for (const id of ['a', 'b', 'c']) await backend.save('things', id, { id, n: 1 });
  const loaded = await backend.loadAll('things');
  assert.deepEqual(loaded.map((item) => item.id).sort(), ['a', 'b', 'c']);
  assert.equal(calls.filter((call) => call.method === 'GET').length, 2, 'followed nextPageToken');
  assert.ok(calls.every((call) => call.authorization === 'Bearer token-1'));
  await backend.remove('things', 'a');
  await backend.remove('things', 'a');
  assert.equal((await backend.loadAll('things')).length, 2, 'deleting twice is not an error');
});

test('applications survive a restart: applicant token, parent link and review still work', async () => {
  const { backend } = fakeFirestore();
  const email = new MemoryEmailSender();
  const before = new VerificationService(email, DEFAULT_POLICY, clock, undefined, 'https://api.test', new Collection<Application>(APPLICATIONS_COLLECTION, backend));
  const { application, applicantToken } = await before.create({ role: 'stylist', evidenceLinks: ['https://portfolio.example'] });
  const teen = await before.create({ role: 'stylist', evidenceLinks: ['https://teen.example'], applicantAgeBand: 'teen', parentEmail: 'parent@example.com' });
  await before.flush();

  const after = new VerificationService(email, DEFAULT_POLICY, clock, undefined, 'https://api.test', new Collection<Application>(APPLICATIONS_COLLECTION, backend));
  assert.equal(await after.load(), 2);
  assert.equal(after.forApplicant(application.id, applicantToken).status, 'pending_review');
  assert.deepEqual(after.queue().map((item) => item.id), [application.id]);
  after.decide(application.id, 'atinuda.io/tim', 'approved', undefined);
  await after.flush();

  const parentToken = email.sent.find((sent) => sent.to === 'parent@example.com')!.text.match(/parental-approvals\/(\S+)/)![1];
  assert.equal(after.forParent(parentToken)?.application.id, teen.application.id);

  const third = new VerificationService(email, DEFAULT_POLICY, clock, undefined, 'https://api.test', new Collection<Application>(APPLICATIONS_COLLECTION, backend));
  await third.load();
  assert.equal(third.get(application.id).status, 'approved', 'the decision was saved');
  assert.equal(third.get(application.id).audit.at(-1)?.actor, 'reviewer:atinuda.io/tim');
});

test('a failed save keeps the change and retries it with the next flush', async () => {
  const saved = new Map<string, unknown>();
  let failNext = true;
  const backend: DocumentBackend = {
    loadAll: async () => [],
    save: async (_collection, id, data) => {
      if (failNext) {
        failNext = false;
        throw new Error('unavailable');
      }
      saved.set(id, structuredClone(data));
    },
    remove: async (_collection, id) => void saved.delete(id),
  };
  const collection = new Collection<{ id: string; value: number }>('things', backend);
  collection.set({ id: 'x', value: 1 });
  await assert.rejects(collection.flush(), StorageError);
  assert.equal(collection.pending, 1, 'still pending');
  collection.get('x')!.value = 2;
  collection.touch('x');
  await collection.flush();
  assert.deepEqual(saved.get('x'), { id: 'x', value: 2 });
  assert.equal(collection.pending, 0);
  collection.delete('x');
  await collection.flush();
  assert.equal(saved.size, 0);
});

test('an urgent alert is sent and recorded before the report is saved', async () => {
  const { backend } = fakeFirestore();
  const email = new MemoryEmailSender();
  const service = new ModerationService(DEFAULT_MODERATION_POLICY, clock, { email, to: 'reports@atinuda.io' }, new Collection('moderation_cases', backend));
  service.submit({ clientId: 'r1', reporterUserId: 'user-ada', targetType: 'post', targetId: 'post-1', targetOwnerUserId: 'user-bo', reason: 'threats' });
  await service.flush();
  const reloaded = new ModerationService(DEFAULT_MODERATION_POLICY, clock, undefined, new Collection('moderation_cases', backend));
  await reloaded.load();
  const [item] = reloaded.queue();
  assert.ok(item.alertedAt, 'alert time saved');
  assert.ok(item.audit.some((entry) => entry.action === 'alert_sent'));
  assert.equal(email.sent.length, 1);
});

test('the API saves changes before answering, including failed attempts, and says when it cannot', async () => {
  const saves: string[] = [];
  let down = false;
  const backend: DocumentBackend = {
    loadAll: async () => [],
    save: async (_collection, _id, data) => {
      if (down) throw new Error('Firestore unavailable');
      saves.push(JSON.stringify(data));
    },
    remove: async () => undefined,
  };
  const email = new MemoryEmailSender();
  const service = new VerificationService(email, DEFAULT_POLICY, clock, undefined, 'https://api.test', new Collection<Application>(APPLICATIONS_COLLECTION, backend));
  const server = createApiServer({ verification: { service, reviewers: parseReviewerTokens('') } });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const post = (path: string, body: unknown, token?: string) => fetch(`${base}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
  try {
    const created = await post('/verification/applications', { role: 'brand', organizationId: 'brand-koio', website: 'https://koio.com', workEmail: 'jane@koio.com' });
    assert.equal(created.status, 201);
    const { application, applicantToken } = await created.json() as { application: { id: string }; applicantToken: string };
    assert.equal(saves.length, 1, 'saved before the 201');

    const code = email.sent.at(-1)!.text.match(/\b(\d{6})\b/)![1];
    const wrong = await post(`/verification/applications/${application.id}/code`, { code: code === '000000' ? '111111' : '000000' }, applicantToken);
    assert.equal(wrong.status, 400);
    assert.match(saves.at(-1)!, /"attempts":1/, 'a wrong code counts even though the request failed');

    down = true;
    const unsaved = await post(`/verification/applications/${application.id}/code`, { code }, applicantToken);
    assert.equal(unsaved.status, 503);
    assert.equal((await unsaved.json() as { error: { code: string } }).error.code, 'storage_unavailable');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
