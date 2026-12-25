import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('The original Russian liturgy guide is discoverable in all six locales', async () => {
  const markers = {
  "ru": "Открыть путеводитель (на русском)",
  "lt": "Atverti vadovą (rusų kalba)",
  "en": "Open the guide (in Russian)",
  "pl": "Otwórz przewodnik (po rosyjsku)",
  "de": "Leitfaden öffnen (auf Russisch)",
  "uk": "Відкрити путівник (російською)"
};
  for (const [lang, label] of Object.entries(markers)) {
    for (const page of ['library', 'sacraments']) {
      const html = await readFile(new URL(`../dist/${lang}/${page}.html`, import.meta.url), 'utf8');
      assert.ok(html.includes('href="https://hram.lt/liturgiya/"'), `${lang}/${page}: missing guide`);
      assert.ok(html.includes(label), `${lang}/${page}: original language not identified`);
      assert.match(html, /href="https:\/\/hram\.lt\/liturgiya\/" rel="noopener noreferrer"/);
    }
  }
});
