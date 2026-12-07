// The home spotlight of one publication (content/spotlight.json).

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spotlightCard, spotlightPublication, validateSpotlight } from '../scripts/lib/spotlight.mjs';
import { publicationPath } from '../scripts/lib/publications.mjs';
import { loadSite } from '../scripts/lib/site.mjs';
import { escapeHTML } from '../assets/js/domain.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const readJSON = async path => JSON.parse(await readFile(resolve(root, path), 'utf8'));
const spotlight = await readJSON('content/spotlight.json');
const publications = await readJSON('content/publications.json');
const settings = await readJSON('content/settings.json');
const info = await readJSON('dist/build-info.json');
const page = path => readFile(resolve(root, 'dist', `.${path}`), 'utf8');
const site = await loadSite();

// The spotlight can be switched off (enabled: false, 2026-12-07: the Cain announcement was no
// longer current). Its texts stay in content/spotlight.json; the checks below run on an enabled copy,
// so the card is ready to come back by setting enabled to true.
const active = { ...spotlight, enabled: true };
const activeSite = { ...site, spotlight: active };

test('The spotlight names an existing publication, a short delay and complete texts', () => {
  assert.doesNotThrow(() => validateSpotlight(active, publications, settings.locales));
  assert.ok(active.delayMilliseconds >= 1000 && active.delayMilliseconds <= 1500, 'appears about a second after the page');
  const unknown = { ...active, publication: 'no-such-article' };
  assert.throws(() => validateSpotlight(unknown, publications, settings.locales), /does not exist/);
  const untranslated = structuredClone(active);
  delete untranslated.texts.ru.read;
  assert.throws(() => validateSpotlight(untranslated, publications, settings.locales), /ru\.read/);
  assert.doesNotThrow(() => validateSpotlight({ ...spotlight, enabled: false }, [], settings.locales));
  assert.equal(spotlightPublication({ ...site, spotlight: { ...spotlight, enabled: false } }), null);
});

test('The card is rendered hidden on the home page of its language only, outside <main>, and links to the article', async () => {
  const enabled = spotlight.enabled !== false;
  if (!enabled) {
    assert.equal(spotlightPublication(site), null);
    for (const lang of settings.locales) assert.ok(!(await page(`/${lang}/index.html`)).includes('data-spotlight='), `${lang}: no card while switched off`);
  }
  const publication = spotlightPublication(activeSite);
  assert.ok(publication);
  const target = `${info.basePath}${publicationPath(publication)}`;
  for (const lang of settings.locales) {
    const expected = Boolean(active.texts[lang]);
    const card = String(spotlightCard(activeSite, lang, 'home'));
    assert.equal(card.includes(`data-spotlight="${publication.slug}"`), expected, `${lang}: card`);
    if (!expected) continue;
    const t = active.texts[lang];
    assert.match(card, /\bhidden>/, 'starts hidden until the browser shows it');
    assert.ok(card.includes(`aria-label="${escapeHTML(t.label)}"`));
    assert.ok(card.includes(`data-delay="${active.delayMilliseconds}"`));
    assert.ok(card.includes(`>${escapeHTML(t.title)}</h2>`));
    assert.ok(card.includes(`href="${target}" data-spotlight-read>`));
    assert.ok(card.includes(`data-spotlight-close aria-label="${escapeHTML(t.close)}"`));
    if (enabled) {
      const home = await page(`/${lang}/index.html`);
      assert.ok(home.includes(`data-spotlight="${publication.slug}"`), `${lang}: home card`);
      assert.ok(home.indexOf('<aside class="spotlight"') > home.indexOf('</main>'), 'sits after the main content');
    }
    for (const id of ['schedule', 'library', 'news']) assert.ok(!(await page(`/${lang}/${id}.html`)).includes('data-spotlight='), `${lang}/${id}: no card`);
  }
  const article = await page(publicationPath(publication));
  assert.ok(!article.includes('data-spotlight='), 'the article does not announce itself');
  assert.ok(article.includes(`<p class="eyebrow publication__rubric">${escapeHTML(publication.rubric)}</p>`), 'rubric above the title');
  assert.equal(String(spotlightCard(activeSite, 'ru', 'library')), '', 'no card outside the home page');
});

test('The browser shows the card once per session, below dialogs, and leaves focus and scrolling alone', async () => {
  const js = await readFile(resolve(root, 'assets/js/ui/spotlight.js'), 'utf8');
  assert.match(js, /sessionStorage\.getItem/);
  assert.match(js, /seen === undefined \|\| seen\) return/);
  assert.match(js, /dialog\[open\]/);
  assert.doesNotMatch(js, /\.focus\(|scrollTo|showModal|preventDefault/);
  const css = await readFile(resolve(root, 'styles/32-spotlight.css'), 'utf8');
  assert.match(css, /\.spotlight\[hidden\]\s*\{\s*display:\s*none;/);
  assert.match(css, /@keyframes spotlight-rise/);
  assert.match(css, /translateY\(18px\)/);
  assert.match(css, /env\(safe-area-inset-bottom/);
  const accessibility = await readFile(resolve(root, 'styles/80-accessibility.css'), 'utf8');
  assert.match(accessibility, /prefers-reduced-motion: reduce\)[\s\S]*animation: none !important/);
});
