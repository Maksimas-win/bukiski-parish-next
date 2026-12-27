import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { FEED_LANGUAGES, SITE_LANGUAGES, normalizeSchedule, upcomingEvents } from '../assets/js/domain.js';
import { createTranslator, localizeSchedule } from '../scripts/lib/liturgical.mjs';
import { mergeAdditions } from '../scripts/lib/additions.mjs';
import { loadSite } from '../scripts/lib/site.mjs';
import { schedulePage } from '../scripts/lib/pages/schedule.mjs';

const title = {
  ru: 'Архиерейская Божественная литургия — митрополит Виленский и Литовский Иннокентий',
  lt: 'Dieviškoji liturgija, vadovaujama Vilniaus ir Lietuvos metropolito Inokentijaus',
  en: 'Hierarchical Divine Liturgy — Metropolitan Innokenty of Vilnius and Lithuania',
  pl: 'Biskupia Boska Liturgia — metropolita wileński i litewski Innocenty'
};
const expected = {
  ...title,
  de: 'Hierarchische Göttliche Liturgie — Metropolit Innokentij von Vilnius und Litauen',
  uk: 'Архієрейська Божественна літургія — митрополит Віленський і Литовський Інокентій'
};

test('The bishop title dictionary covers every language checked by the production build independently of the current feed', async () => {
  const terms = JSON.parse(await readFile(new URL('../content/liturgical-terms.json', import.meta.url), 'utf8'));
  const { translate, missing } = createTranslator(terms);
  for (const lang of ['pl', 'de', 'uk']) {
    assert.equal(translate(title.en, lang), expected[lang], lang);
  }
  assert.deepEqual([...missing], []);
});

test('The confirmed bishop service keeps time and kind and reaches all six schedule pages without fallback or duplication', async () => {
  // Synthetic input only. Actual dates and titles are supplied by the parish calendar.
  const source = {
    schemaVersion: 1, timezone: 'Europe/Vilnius', generatedAt: '2027-01-10T05:30:00Z',
    events: [{
      id: 'test-bishop', date: '2027-01-10', startTime: '08:00', start: '2027-01-10T06:00:00.000Z',
      kind: 'liturgy', source: 'parish-calendar', allDay: false, timePending: false,
      title: { ...title },
      liturgical: {
        ru: 'Неделя 32-я по Пятидесятнице', lt: '32-asis sekmadienis po Sekminių',
        en: '32nd Sunday after Pentecost', pl: '32. niedziela po Pięćdziesiątnicy'
      }
    }]
  };
  const readJSON = async name => JSON.parse(await readFile(new URL('../content/' + name, import.meta.url), 'utf8'));
  const schedule = normalizeSchedule(source);
  const missing = localizeSchedule(schedule, await readJSON('liturgical-terms.json'),
    SITE_LANGUAGES.filter(lang => !FEED_LANGUAGES.includes(lang)), source.events);
  assert.deepEqual(missing, []);
  mergeAdditions(schedule, { events: [{ id: 'same-slot', date: '2027-01-10', startTime: '08:00', title: expected }] });
  // This is the same JSON wire shape as data/assistant-services.json.
  const wire = JSON.parse(JSON.stringify(schedule));
  assert.equal(wire.events.length, 1);
  const [service] = wire.events;
  assert.equal(service.id, 'test-bishop');
  assert.equal(service.date, '2027-01-10');
  assert.equal(service.startTime, '08:00');
  assert.equal(service.start, '2027-01-10T06:00:00.000Z');
  assert.equal(service.kind, 'liturgy');
  assert.deepEqual(service.title, expected);
  assert.deepEqual(source.events[0].title, title);
  const before = Date.parse('2027-01-10T05:59:59Z');
  assert.equal(upcomingEvents(wire, before).length, 1);
  assert.equal(upcomingEvents(wire, Date.parse('2027-01-10T06:00:00.000Z')).length, 0);
  const site = await loadSite({ PRODUCTION: 'false' });
  for (const lang of SITE_LANGUAGES) {
    const rendered = String(schedulePage({ ...site, buildTime: before, schedule: wire }, lang, site.locales[lang]));
    assert.ok(rendered.includes(expected[lang]), lang);
    assert.equal(rendered.split('data-id="test-bishop"').length - 1, 1, lang);
  }
});
