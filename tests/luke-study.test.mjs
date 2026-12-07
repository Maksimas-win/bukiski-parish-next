import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSite } from '../scripts/lib/site.mjs';
import { publicationEntry, publicationPath, validatePublications } from '../scripts/lib/publications.mjs';
import { publicationPage } from '../scripts/lib/pages/publication.mjs';
import { homePage } from '../scripts/lib/pages/home.mjs';
import { escapeHTML } from '../assets/js/domain.js';

const site = await loadSite();
const publication = site.publications.find(item => item.slug === 'osobennosti-evangeliya-ot-luki');

test('The complete Luke study keeps its chapters, tables, diagram, Greek terms and sources', () => {
  assert.ok(publication);
  const entry = publicationEntry(site, publication);
  const page = String(publicationPage(site, entry, site.locales.ru));
  const visible = page.replace(/<[^>]+>/g, '');
  assert.equal(publication.blocks.filter(block => block.tag === 'h2' && /^\d+\./.test(block.text)).length, 16);
  assert.equal((page.match(/<table>/g) || []).length, 8);
  assert.equal((page.match(/class="publication__journey-lane"/g) || []).length, 2);
  assert.ok(page.includes('<span lang="grc">'), 'Ancient Greek language annotations are preserved');
  for (const block of publication.blocks) {
    const text = block.text.replace(/\*\*/g, '');
    assert.ok(visible.includes(escapeHTML(text)), text.slice(0, 80));
    for (const cell of [...(block.headers || []), ...(block.rows || []).flat(), ...(block.items || [])]) {
      assert.ok(visible.includes(escapeHTML(cell)));
      assert.ok(entry.page.text.includes(cell), 'study aids are included in full-text search');
    }
    for (const lane of block.lanes || []) {
      for (const text of [lane.title, lane.reference, ...lane.stages.flatMap(stage => [stage.title, stage.detail])]) {
        assert.ok(visible.includes(escapeHTML(text)));
        assert.ok(entry.page.text.includes(text));
      }
    }
  }
  for (const source of publication.sources) assert.ok(page.includes('href="' + escapeHTML(source.url) + '"'));
  assert.equal((page.match(/scope="col"/g) || []).length, publication.blocks.filter(block => block.tag === 'table').reduce((n, block) => n + block.headers.length, 0));
});

test('Every home language has a permanent link to the Russian study without a popup or invented translation', () => {
  const target = site.url(publicationPath(publication));
  for (const lang of site.languages) {
    const page = String(homePage(site, lang, site.locales[lang]));
    assert.ok(page.includes('href="' + target + '"'), lang);
    assert.ok(page.includes('class="shell home-reading"'));
    assert.match(page, /lang="ru"><a href="[^"]*osobennosti-evangeliya-ot-luki\.html"/);
    assert.doesNotMatch(page, /data-spotlight|class="spotlight/);
    if (lang !== 'ru') assert.ok(!page.includes('/' + lang + '/library/' + publication.slug));
  }
});

test('Study blocks reject broken table rows, inline markup and incomplete diagram stages', () => {
  for (const mutate of [
    copy => { copy.blocks.find(block => block.tag === 'table').rows[0].pop(); },
    copy => { copy.blocks.find(block => block.tag === 'journey').lanes[0].stages[0].detail = ''; },
    copy => { copy.blocks.find(block => block.runs?.some(run => run.lang)).runs.find(run => run.lang).lang = 'el" onclick="bad'; },
    copy => { copy.blocks.find(block => block.runs).runs.push('changed text'); }
  ]) {
    const copy = structuredClone(publication);
    mutate(copy);
    assert.throws(() => validatePublications([copy], site.languages, site.documents));
  }
  const copy = structuredClone(publication);
  const block = copy.blocks.find(item => item.tag === 'table');
  block.rows[0][1] = '<script>unsafe</script>';
  const page = String(publicationPage(site, publicationEntry(site, copy), site.locales.ru));
  assert.ok(page.includes('&lt;script&gt;unsafe&lt;/script&gt;'));
  assert.ok(!page.includes('<script>unsafe</script>'));
});
