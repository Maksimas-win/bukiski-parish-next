// The static card uses the exact build date, never a hard-coded "today".
// Only a date change causes a read of the site's two existing public JSON files.
import { localDate, isStale } from '../domain.js?v=4b61db9334';
import { dayModel, parishDayServices, formattedDay, seasonalArt } from './home-calendar-model.js?v=4b61db9334';

function setup(card) {
  const find = name => card.querySelector('[data-day-' + name + ']');
  const text = (name, value) => { find(name).textContent = value ?? ''; };
  const show = (name, visible) => { find(name).hidden = !visible; };
  const datedLink = (name, base, date, kind) => {
    const url = new URL(base);
    if (kind === 'interactive') { url.searchParams.set('d', date); url.hash = 'today'; }
    else url.hash = 'd' + date;
    find(name).href = url.href;
  };
  async function json(path) {
    const url = new URL(path, location.href);
    if (url.origin !== location.origin) throw new Error('Calendar data must be same-origin');
    const response = await fetch(url.href, { credentials: 'omit', redirect: 'error', cache: 'no-cache' });
    if (!response.ok) throw new Error('Calendar data unavailable');
    return response.json();
  }
  let date = card.dataset.date;
  let generation = 0;
  let retryDate = '';
  async function refresh() {
    const wanted = localDate(Date.now());
    if (wanted === date && retryDate !== wanted) return;
    if (wanted === retryDate) return; // a failed rollover remains honest; retry on visibility/reload
    retryDate = wanted;
    const token = ++generation;
    const [dayResult, scheduleResult] = await Promise.allSettled([
      wanted.startsWith('2027-') ? json(card.dataset.daysSrc) : Promise.resolve(null),
      json(card.dataset.servicesSrc)
    ]);
    if (token !== generation || localDate(Date.now()) !== wanted) return;
    const day = dayResult.status === 'fulfilled' ? dayModel(dayResult.value, wanted) : null;
    const candidate = scheduleResult.status === 'fulfilled' ? scheduleResult.value : null;
    const schedule = candidate?.schemaVersion === 1 && candidate?.timezone === 'Europe/Vilnius' && Array.isArray(candidate.events) ? candidate : null;
    const display = formattedDay(wanted, card.dataset.lang);
    const rows = parishDayServices(schedule, wanted, card.dataset.lang);
    date = wanted;
    card.dataset.date = date;
    find('date').dateTime = date;
    find('date').setAttribute('aria-label', display.full);
    text('number', display.number);
    text('month', display.month);
    text('weekday', display.weekday);
    text('old', day?.old);
    show('old-wrap', Boolean(day?.old));
    show('memory-label', Boolean(day));
    for (const [name, value] of [['name', day?.title || card.dataset.fallbackTitle], ['detail', day ? day.detail : card.dataset.fallbackDetail]]) {
      text(name, value);
      if (day) find(name).lang = 'ru';
      else find(name).removeAttribute('lang');
    }
    show('detail', !day || Boolean(day.detail));
    text('fast', day?.fast ? card.dataset[day.fast] : '');
    show('fast', Boolean(day?.fast));
    text('reading-context', day?.readingContext);
    text('reading', day?.reading);
    show('reading-wrap', Boolean(day?.reading));
    const list = find('services');
    list.replaceChildren(...rows.map(row => {
      const item = document.createElement('li');
      const time = document.createElement('strong');
      const title = document.createElement('span');
      time.textContent = row.time;
      title.textContent = row.title;
      item.append(time, title);
      return item;
    }));
    show('services', rows.length > 0);
    show('empty', !rows.length);
    show('stale', !schedule || isStale(schedule, Date.now(), 48));
    const type = seasonalArt(date);
    const nativity = type !== 'parish';
    find('art').src = nativity ? card.dataset.nativitySrc : card.dataset.parishSrc;
    find('art').alt = nativity ? card.dataset.nativityAlt : card.dataset.parishArt;
    find('art').classList.toggle('day-window__image--icon', nativity);
    text('art-caption', nativity ? card.dataset[type] : card.dataset.parishArt);
    show('credit', nativity);
    datedLink('open', card.dataset.interactive, date, 'interactive');
    datedLink('original', card.dataset.original, date, 'original');
    show('source', Boolean(day));
    const missing = (wanted.startsWith('2027-') && !day) || !schedule;
    show('unavailable', missing);
    retryDate = missing ? wanted : '';
  }
  refresh();
  setInterval(() => { if (document.visibilityState === 'visible') refresh(); }, 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (retryDate) { date = ''; retryDate = ''; }
    refresh();
  });
}

export function init() {
  for (const card of document.querySelectorAll('[data-home-calendar]')) setup(card);
}
