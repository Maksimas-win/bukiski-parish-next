// Merges the first runner's result with the fresh-runner re-checks into the
// monitor-result.json that scripts/monitor/report.mjs turns into an issue.
//
//   node scripts/monitor/merge-rechecks.mjs <directory with downloaded artifacts>
//
// The directory holds monitor-result-<run>/monitor-result.json (first runner)
// and monitor-recheck-<run>-<n>/monitor-result.json (re-checks). A missing
// re-check (its job crashed) simply does not count.

import { appendFile, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { mergeRechecks } from './access.mjs';

const directory = process.argv[2];
if (!directory) throw new Error('usage: node scripts/monitor/merge-rechecks.mjs <artifacts directory>');

const read = async name => JSON.parse(await readFile(join(directory, name, 'monitor-result.json'), 'utf8'));
const names = (await readdir(directory)).sort();
const firstName = names.find(name => name.startsWith('monitor-result-'));
if (!firstName) throw new Error(`no monitor-result-* artifact in ${directory}`);
const first = await read(firstName);
const rechecks = [];
for (const name of names.filter(item => item.startsWith('monitor-recheck-'))) {
  try { rechecks.push(await read(name)); } catch (error) { console.warn(`skipped ${name}: ${error.message}`); }
}

const merged = mergeRechecks(first, rechecks);
await writeFile('monitor-result.json', JSON.stringify(merged, null, 2));
const summary = [...merged.notes, ...merged.failures.map(item => `FAIL ${item.id}: ${item.detail}`)].join('\n');
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) {
  const verdict = merged.refusedRunner ? 'Not an incident: only the first runner was refused.' : 'Confirmed from fresh runners.';
  await appendFile(process.env.GITHUB_STEP_SUMMARY, `### ${verdict}\n\n\`\`\`\n${summary}\n\`\`\`\n`);
}
