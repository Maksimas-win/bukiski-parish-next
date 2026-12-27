// Owner's rule (27 December 2026): Lithuanian texts of the parish sites call
// a church „cerkvė“ or „bažnyčia“, never „šventovė“. The imported snapshots in
// content/source-*.json are preserved source records and are not checked.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const content = new URL('../content/', import.meta.url);

async function files(directory) {
  const found = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const url = new URL(entry.name + (entry.isDirectory() ? '/' : ''), directory);
    if (entry.isDirectory()) found.push(...await files(url));
    else if (entry.name.endsWith('.json') && !entry.name.startsWith('source-')) found.push(url);
  }
  return found;
}

test('editorial content does not use „šventovė“', async () => {
  const hits = [];
  for (const url of await files(content)) {
    const text = await readFile(url, 'utf8');
    const match = text.match(/.{0,40}šventov.{0,20}/iu);
    if (match) hits.push(url.pathname.split('/content/')[1] + ': …' + match[0] + '…');
  }
  assert.deepEqual(hits, []);
});
