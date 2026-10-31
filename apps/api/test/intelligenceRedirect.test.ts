import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import { IntelligenceOutbox, createWearenceEvent } from '../src/intelligence/service.ts';

test('redirected delivery stays queued and never reaches the redirect target', async () => {
  let redirected = 0;
  const server = createServer((req, res) => {
    if (req.url === '/target') { redirected++; res.end('{}'); return; }
    res.writeHead(307, { Location: '/target' }); res.end();
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const outbox = new IntelligenceOutbox(undefined, {
      endpoint: 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/events',
      token: 'synthetic-test-only',
    });
    outbox.enqueue(createWearenceEvent({
      eventId: 'evt:redirect:test', eventName: 'flow.completed',
      occurredAt: new Date().toISOString(), actorId: 'acct_abcdefghijklmnop',
    }));
    const result = await outbox.deliverDue();
    assert.equal(result.delivered, 0);
    assert.equal(result.failed, 1);
    assert.equal(outbox.pending, 1);
    assert.equal(redirected, 0);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
