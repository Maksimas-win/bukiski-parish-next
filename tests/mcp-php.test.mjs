// Exercises the PHP MCP endpoint and Markdown negotiation over real HTTP with
// PHP's built-in server. Skipped where PHP is not installed (it is on the CI
// runner). Run `npm run build` first. See docs/AGENT_ACCESS.md.

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const php = spawnSync('php', ['-v'], { encoding: 'utf8' });
const available = php.status === 0;
const settings = JSON.parse(await readFile(resolve(root, 'content/settings.json'), 'utf8'));
const info = JSON.parse(await readFile(resolve(root, 'dist/build-info.json'), 'utf8'));

test('PHP MCP endpoint and Markdown negotiation', { skip: available ? false : 'PHP is not installed', timeout: 60000 }, async t => {
  if (info.basePath) return t.skip('the endpoint is only published without a base path');
  const port = 40000 + Math.floor(Math.random() * 10000);
  const server = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', resolve(root, 'dist'), resolve(root, 'tests/fixtures/php-router.php')], { stdio: 'ignore' });
  t.after(() => server.kill());
  const url = path => `http://127.0.0.1:${port}${path}`;
  for (let attempt = 0; ; attempt += 1) {
    try { await fetch(url('/robots.txt')); break; } catch (error) {
      if (attempt > 50) throw error;
      await delay(100);
    }
  }

  const rpc = (body, headers = {}) => fetch(url('/mcp/'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body)
  });

  await t.test('initialize, list and call tools, read resources', async () => {
    const init = await rpc({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } } });
    assert.equal(init.status, 200);
    assert.match(init.headers.get('content-type'), /application\/json/);
    const { result } = await init.json();
    assert.equal(result.protocolVersion, '2025-06-18');
    assert.equal(result.serverInfo.name, 'net.bukiski-hram/parish');
    assert.deepEqual(Object.keys(result.capabilities).sort(), ['resources', 'tools']);

    const notification = await rpc({ jsonrpc: '2.0', method: 'notifications/initialized' });
    assert.equal(notification.status, 202);
    assert.equal(await notification.text(), '');

    const tools = (await (await rpc({ jsonrpc: '2.0', id: 2, method: 'tools/list' }, { 'MCP-Protocol-Version': '2025-06-18' })).json()).result.tools;
    assert.deepEqual(tools.map(tool => tool.name), ['get_parish_info', 'get_service_schedule']);
    assert.ok(tools.every(tool => tool.annotations.readOnlyHint === true));

    const info = (await (await rpc({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_parish_info', arguments: { language: 'lt' } } })).json()).result;
    assert.ok(info.content[0].text.includes(settings.addressParts.street));
    assert.match(info.content[0].text, /^# Kontaktai/);
    const schedule = (await (await rpc({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'get_service_schedule', arguments: {} } })).json()).result;
    assert.match(schedule.content[0].text, /^# Расписание богослужений/);

    const resources = (await (await rpc({ jsonrpc: '2.0', id: 5, method: 'resources/list' })).json()).result.resources;
    assert.ok(resources.length > 100);
    const about = resources.find(resource => resource.uri.endsWith('/en/about.md'));
    const read = (await (await rpc({ jsonrpc: '2.0', id: 6, method: 'resources/read', params: { uri: about.uri } })).json()).result;
    assert.match(read.contents[0].text, /^# About the parish/);
  });

  await t.test('rejects what the endpoint does not offer', async () => {
    const unknown = await (await rpc({ jsonrpc: '2.0', id: 7, method: 'resources/read', params: { uri: 'file:///etc/passwd' } })).json();
    assert.equal(unknown.error.code, -32002);
    const traversal = await (await rpc({ jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'get_parish_info', arguments: { language: '../../' } } })).json();
    assert.equal(traversal.error.code, -32602);
    const extra = await (await rpc({ jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'get_parish_info', arguments: { url: 'https://example.org' } } })).json();
    assert.equal(extra.error.code, -32602);
    assert.equal((await (await rpc({ jsonrpc: '2.0', id: 10, method: 'prompts/list' })).json()).error.code, -32601);
    assert.equal((await rpc('{')).status, 400);
    assert.equal((await rpc({ jsonrpc: '2.0', id: 11, method: 'ping' }, { Origin: 'https://evil.example' })).status, 403);
    assert.equal((await rpc({ jsonrpc: '2.0', id: 12, method: 'ping' }, { Origin: 'https://bukiski-hram.net' })).status, 200);
    assert.equal((await rpc({ jsonrpc: '2.0', id: 13, method: 'ping' }, { 'MCP-Protocol-Version': '1999-01-01' })).status, 400);
    assert.equal((await rpc({ jsonrpc: '2.0', id: 14, method: 'ping' }, { 'Content-Type': 'text/plain' })).status, 415);
    assert.equal((await rpc({ jsonrpc: '2.0', id: 15, method: 'ping' }, { Accept: 'text/html' })).status, 406);
    assert.equal((await fetch(url('/mcp/'))).status, 405);
  });

  await t.test('negotiates Markdown with q-values and keeps HTML for browsers', async () => {
    const get = (path, accept) => fetch(url(path), { headers: { Accept: accept }, redirect: 'manual' });
    const home = await get('/', 'text/markdown');
    assert.equal(home.status, 200);
    assert.match(home.headers.get('content-type'), /^text\/markdown/);
    assert.match(home.headers.get('vary'), /Accept/);
    assert.match(home.headers.get('cache-control'), /private/);
    assert.equal(home.headers.get('content-location'), 'https://bukiski-hram.net/ru/index.md');
    assert.match(await home.text(), /^# Храм Рождества Христова/);

    const schedule = await get('/en/schedule.html', 'text/markdown, text/html;q=0.9');
    assert.match(schedule.headers.get('content-type'), /^text\/markdown/);
    assert.match(await schedule.text(), /^# Service schedule/);

    for (const accept of ['text/markdown;q=0, text/html', 'text/html, text/markdown;q=0.5']) {
      const page = await get('/en/schedule.html', accept);
      assert.equal(page.status, 200, accept);
      assert.match(page.headers.get('content-type'), /^text\/html/, accept);
      assert.match(await page.text(), /^<!doctype html>/, accept);
    }
    const missing = await get('/ru/does-not-exist.html', 'text/markdown');
    assert.equal(missing.status, 404);
    assert.equal((await get('/ru/', 'application/json;q=1, text/markdown;q=0')).status, 406);
  });
});
