import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dayModel, parishDayServices, seasonalArt, formattedDay } from '../assets/js/features/home-calendar-model.js';
import { dailyCalendar } from '../scripts/lib/pages/home-calendar.mjs';
import { loadSite } from '../scripts/lib/site.mjs';
import { localDate } from '../assets/js/domain.js';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');
const book = JSON.parse(await read('assets/calendar-2027/days.json'));
const labels = JSON.parse(await read('content/home-calendar-locales.json'));
const info = JSON.parse(await read('dist/build-info.json'));
const locales = ['ru', 'lt', 'en', 'pl', 'de', 'uk'];
const site = await loadSite({ BUILD_TIME: '2027-01-07T06:00:00Z' });

test('all 365 calendar days have a readable title and a selected reading, outside 2027 no invented data', () => {
  for (const key of Object.keys(book)) {
    const date = '2027-' + key.slice(0, 2) + '-' + key.slice(2);
    const day = dayModel(book, date);
    assert.ok(day?.title && day?.reading && day.old, date);
  }
  assert.equal(Object.keys(book).length, 365);
  for (const bad of ['2026-12-26','2028-01-01','2027-02-29','2027-99-99','2027-12-00','bogus']) assert.equal(dayModel(book,bad),null,bad);
  assert.equal(dayModel({},'2027-01-07'),null);
});

test('parish schedule and calendar are not conflated: Christmas, Sunday after Nativity, leave-taking and meatless', () => {
  const jan7 = dayModel(book, '2027-01-07');
  assert.match(jan7.title,/Рождество Христово/);
  assert.match(jan7.reading,/Гал\., 209 зач\., IV, 4–7/);
  assert.match(jan7.reading,/Мф\., 3 зач\., II, 1–12/);
  assert.doesNotMatch(JSON.stringify(jan7),/Литургия свт/);
  const local = date => parishDayServices(site.schedule,date,'ru');
  assert.deepEqual(local('2027-01-06').map(event=>event.time),['17:00','23:30']);
  assert.deepEqual(local('2027-01-07').map(event=>[event.time,event.title]),[['09:00','Обедница']]);
  assert.match(dayModel(book,'2027-01-08').detail,/Виленская Остробрамская икона/);
  const jan10 = dayModel(book,'2027-01-10');
  assert.match(jan10.title,/Неделя по Рождестве Христовом/);
  assert.match(jan10.detail,/Иосифа Обручника, Давида царя и Иакова/);
  assert.match(jan10.reading,/Гал\., 200 зач\., I, 11–19/);
  assert.match(jan10.reading,/Мф\., 4 зач\., II, 13–23/);
  assert.deepEqual(local('2027-01-10').map(event=>event.time),['08:00']);
  assert.match(dayModel(book,'2027-01-13').title,/Отдание Рождества Христова/);
  assert.deepEqual(local('2027-01-13'),[]);
  assert.equal(dayModel(book,'2027-03-10').fast,'meatless');
  assert.match(dayModel(book,'2027-03-10').readingContext,/На 6-м часе/);
});

test('Vilnius midnight, stale or absent data, artwork explicitly seasonal', () => {
  assert.equal(localDate('2027-01-06T21:59:59Z'),'2027-01-06');
  assert.equal(localDate('2027-01-06T22:00:00Z'),'2027-01-07');
  assert.equal(seasonalArt('2026-12-26'),'before');
  assert.equal(seasonalArt('2027-01-07'),'during');
  assert.equal(seasonalArt('2027-01-14'),'parish');
  assert.match(formattedDay('2027-01-07','ru').month,/января/);
  assert.match(formattedDay('2027-01-07','lt').month,/sausio/);
  assert.match(formattedDay('2027-01-07','pl').month,/stycznia/);
  assert.match(formattedDay('2027-01-07','uk').month,/січня/);
  const html = String(dailyCalendar({...site,buildTime:Date.parse('2026-12-26T06:00:00Z')},'ru'));
  assert.match(html,/datetime="2026-12-26"/);
  assert.match(html,/Чтения рабочего издания на 2027 год доступны с 1 января/);
  assert.match(html,/К предстоящему празднику/);
  assert.doesNotMatch(html,/>Сегодня</);
  const current = String(dailyCalendar(site,'lt'));
  assert.match(current,/data-day-name lang="ru">Рождество Христово/);
  assert.match(current,/Rusų|rusų/);
  assert.match(current,/href="https:\/\/sluzba\.lt\/\?d=2027-01-07#today"/);
  assert.match(current,/data-day-services[^>]*><li><strong>09:00<\/strong><span>[^<]+/);
});

test('the calendar group sits before the library on all six locale home pages; both entry points survive without JS', async () => {
  assert.deepEqual(Object.keys(labels),locales);
  const keys = Object.keys(labels.ru);
  for (const lang of locales) {
    assert.deepEqual(Object.keys(labels[lang]),keys,lang);
    const html = await read('dist/' + lang + '/index.html');
    const group = html.indexOf('class="shell home-calendar-group"');
    const day = html.indexOf('class="day-window"');
    const book = html.indexOf('class="shell calendar-window"');
    const library = html.indexOf('class="shell home-reading"');
    assert.ok(html.indexOf('class="services-band"') < group && group < day && day < book && book < library,lang);
    assert.ok(html.includes('href="' + info.basePath + '/ru/calendar-2027.html"'),lang);
    assert.match(html,/data-day-open hreflang="ru"/);
    assert.match(html,/class="day-window__image(?: day-window__image--icon)?"/);
    assert.match(html,/data-home-calendar(?: |>)*/);
    assert.equal(html.includes('class="day-window__language"'), lang !== 'ru');
    assert.match(html,/data-day-original hreflang="ru"/);
  }
});

// The book separates local commemorations from the title; the compact card must not omit them.
test('all 30 additional local-commemoration dates preserve titles, first readings and Russian detail', () => {
  const clean = value => String(value ?? '').replace(/\s+/gu, ' ').trim();
  const dates = Object.entries(book).filter(([, day]) => day.e.some(row => row[0] === 'lit')).sort(([a], [b]) => a.localeCompare(b));
  assert.equal(dates.length, 30);
  assert.equal(dates[0][0], '0205');
  for (const [key, source] of dates) {
    const date = '2027-' + key.slice(0, 2) + '-' + key.slice(2);
    const original = source.e.find(row => row[0] === 'ttl')[1];
    const oldTitle = clean(original.filter(run => run[1] === 1).map(run => run[0]).join(''));
    const oldDetail = clean(original.filter(run => run[1] !== 1).map(run => run[0]).join(''));
    const extra = source.e.filter(row => row[0] === 'lit').map(row => clean(row[1].map(run => run[0]).join('')));
    const previousModel = dayModel({ [key]: { ...source, e: source.e.filter(row => row[0] !== 'lit') } }, date);
    const expectedDetail = [oldTitle ? oldDetail : '', ...extra].filter(Boolean).join(' ');
    const model = dayModel(book, date);
    assert.deepEqual(model, { ...previousModel, detail: expectedDetail }, date);
    for (const locale of locales) {
      const rendered = String(dailyCalendar({ ...site, buildTime: Date.parse(date + 'T12:00:00Z') }, locale));
      assert.ok(rendered.includes('data-day-detail lang="ru">' + expectedDetail + '</p>'), locale + ' ' + date);
      assert.match(rendered, /data-day-name lang="ru">/);
      assert.match(rendered, /lang="ru" class="day-window__reading-text"/);
      assert.ok(rendered.includes('href="https://sluzba.lt/?d=' + date + '#today"'), locale + ' ' + date);
      assert.ok(rendered.includes('href="https://bukiski-hram.org/ru/calendar-2027.html#d' + date + '"'), locale + ' ' + date);
    }
  }
});

test('duplicate local text already in the title or detail, malformed or blank entries are not repeated', () => {
  const source = { '0205': { e: [
    ['ttl', [['Первая память.', 1], [' Вторая память.', 0]]],
    ['lit', [['Первая память.', 0]]],
    ['lit', [['Вторая память.', 0]]],
    ['lit', [['Третья память.', 0]]],
    ['lit', [['Третья\u00a0память.', 0]]],
    ['lit', null], ['lit', [['   ', 0]]], ['lit', [[0, 0]]]
  ] } };
  const day = dayModel(source, '2027-02-05');
  assert.equal(day.title, 'Первая память.');
  assert.equal(day.detail, 'Вторая память. Третья память.');
});
