import assert from 'node:assert/strict';
import test from 'node:test';
import { CONNECT_ATTEMPT_TIMEOUT_MS, describeNetworkError, describeResponse, isAccessFailure, mergeRechecks } from '../scripts/monitor/access.mjs';

test('each IPv4 connection attempt outlasts a resent SYN, and two attempts fit in undici\'s 10-second connect timeout', () => {
  // Node's default is 250 ms: a slower handshake with the CDN failed although the site was up.
  assert.ok(CONNECT_ATTEMPT_TIMEOUT_MS >= 1500, 'room for one SYN retransmission (1 s on Linux)');
  assert.ok(CONNECT_ATTEMPT_TIMEOUT_MS * 2 < 10000, 'both CDN IPv4 addresses are tried before undici gives up');
});

test('a refused or unanswered request is an access failure, a broken page is not', () => {
  for (const [response, access] of [
    [{ status: 0 }, true], [{ status: 403 }, true], [{ status: 307 }, true], [{ status: 429 }, true],
    [{ status: 404 }, false], [{ status: 500 }, false], [{ status: 503 }, false], [{ status: 200 }, false], [{ status: 301 }, false],
  ]) assert.equal(isAccessFailure(response), access, `HTTP ${response.status}`);
});

test('"fetch failed" keeps the low-level reason from undici', () => {
  const reset = new TypeError('fetch failed', { cause: Object.assign(new Error('read ECONNRESET'), { code: 'ECONNRESET' }) });
  assert.equal(describeNetworkError(reset), 'fetch failed (ECONNRESET: read ECONNRESET)');
  const dns = new TypeError('fetch failed', { cause: Object.assign(new Error('getaddrinfo EAI_AGAIN bukiski-hram.net'), { code: 'EAI_AGAIN' }) });
  assert.equal(describeNetworkError(dns), 'fetch failed (EAI_AGAIN: getaddrinfo EAI_AGAIN bukiski-hram.net)');
  const both = new TypeError('fetch failed', { cause: new AggregateError([
    Object.assign(new Error('connect ECONNREFUSED 92.113.23.67:443'), { code: 'ECONNREFUSED' }),
    Object.assign(new Error('connect ENETUNREACH 2a02:4780::1:443'), { code: 'ENETUNREACH' }),
  ]) });
  assert.equal(describeNetworkError(both), 'fetch failed (ECONNREFUSED: connect ECONNREFUSED 92.113.23.67:443; ENETUNREACH: connect ENETUNREACH 2a02:4780::1:443)');
  assert.equal(describeNetworkError(new TypeError('fetch failed')), 'fetch failed');
  const timeout = new DOMException('The operation was aborted due to timeout', 'TimeoutError');
  assert.equal(describeNetworkError(timeout), 'timeout');
});

test('refusals name the server that refused', () => {
  assert.equal(describeResponse({ status: 403, headers: new Headers({ server: 'hcdn' }) }), '403, server hcdn');
  assert.equal(describeResponse({ status: 404, headers: new Headers({ server: 'hcdn' }) }), '404');
  assert.equal(describeResponse({ status: 0, headers: new Headers(), error: 'fetch failed (ECONNRESET)' }), 'fetch failed (ECONNRESET)');
});

const refused = {
  mode: 'health', checkedAt: '2026-12-20T08:14:58.552Z', notes: [],
  failures: [
    { id: 'net:build-info', detail: 'HTTP fetch failed (ECONNRESET: read ECONNRESET)', access: true },
    { id: 'org:version', detail: 'HTTP fetch failed (ECONNRESET: read ECONNRESET)', access: true },
  ],
};
const clean = { mode: 'health', checkedAt: '2026-12-20T08:16:30.000Z', failures: [], notes: ['net: build x', 'org: release y'] };
const stillRefused = { ...refused, checkedAt: '2026-12-20T08:16:40.000Z' };

test('one clean fresh runner means the first runner was refused, not an outage', () => {
  const merged = mergeRechecks(refused, [stillRefused, clean, stillRefused]);
  assert.deepEqual(merged.failures, []);
  assert.equal(merged.refusedRunner, true);
  assert.equal(merged.checkedAt, '2026-12-20T08:16:40.000Z');
  assert.ok(merged.notes.includes('net: build x'));
  assert.match(merged.notes.at(-1), /first runner was refused \(net:build-info .*ECONNRESET.*\); fresh runners: 1 of 3 passed/);
});

test('a refusal seen by every fresh runner is reported', () => {
  const merged = mergeRechecks(refused, [stillRefused, stillRefused, stillRefused]);
  assert.deepEqual(merged.failures.map(item => item.id), ['net:build-info', 'org:version']);
  assert.equal(merged.refusedRunner, undefined);
  assert.match(merged.notes.at(-1), /^confirmed on 3 fresh runners: /);
});

test('when the fresh runners see something else, that is what gets reported', () => {
  const down = { mode: 'health', checkedAt: '2026-12-20T08:16:50.000Z', notes: [], failures: [{ id: 'net:build-info', detail: 'HTTP 503', access: false }] };
  const merged = mergeRechecks(refused, [down, stillRefused, down]);
  assert.deepEqual(merged.failures.map(item => item.detail), ['HTTP 503', 'HTTP fetch failed (ECONNRESET: read ECONNRESET)']);
  assert.deepEqual(merged.failures.map(item => item.id), ['net:build-info', 'org:version']);
  assert.match(merged.notes.join('\n'), /^first runner: net:build-info HTTP fetch failed/m);
});

test('without any re-check result the first result stands', () => {
  const merged = mergeRechecks(refused, []);
  assert.deepEqual(merged.failures, refused.failures);
  assert.match(merged.notes.at(-1), /re-checks produced no result/);
});
