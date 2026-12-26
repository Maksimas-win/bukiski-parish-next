// Shared by the static home page and its same-origin midnight refresh.
// Calendar rubrics and the parish's confirmed timetable are deliberately independent.
import { isCalendarDate, localDate, localParts, TIMEZONE } from '../domain.js?v=b57580f68c';

const compact = value => String(value ?? '').replace(/\s+/gu, ' ').trim();

export function dayModel(data, date) {
  if (!isCalendarDate(date) || !date.startsWith('2027-')) return null;
  const day = data?.[date.slice(5).replace('-', '')];
  if (!Array.isArray(day?.e)) return null;
  const entry = day.e.find(row => Array.isArray(row) && row[0] === 'ttl');
  if (!Array.isArray(entry?.[1])) return null;
  const runs = entry[1].filter(run => Array.isArray(run) && typeof run[0] === 'string');
  const title = compact(runs.filter(run => run[1] === 1).map(run => run[0]).join(''));
  const detail = compact(runs.filter(run => run[1] !== 1).map(run => run[0]).join(''));
  const full = compact(runs.map(run => run[0]).join(''));
  if (!full) return null;
  // The book keeps additional local commemorations in separate lit rows.
  // Leave the main title intact; append only new text to the existing detail.
  const seen = new Set([full, title, detail, ...runs.map(run => compact(run[0]))]);
  const local = [];
  for (const row of day.e) {
    if (row?.[0] !== 'lit' || !Array.isArray(row[1])) continue;
    const value = compact(row[1].filter(run => Array.isArray(run) && typeof run[0] === 'string').map(run => run[0]).join(''));
    if (!value || seen.has(value)) continue;
    seen.add(value);
    local.push(value);
  }
  const readings = day.e.filter(row => row?.[0] === 'rd' && Array.isArray(row[3]));
  const chosen = readings.find(row => String(row[1]).startsWith('Лит.')) || readings[0];
  const parts = chosen?.[3]?.filter(part => Array.isArray(part) && typeof part[0] === 'string') || [];
  const firstLinked = parts.findIndex(part => typeof part[1] === 'string');
  const refs = parts.filter(part => typeof part[1] === 'string').slice(0, 2).map(part => compact(part[0]));
  const group = firstLinked > 0 ? compact(parts.slice(0, firstLinked).map(part => part[0]).join('')) : '';
  return {
    title: title || full,
    detail: [title ? detail : '', ...local].filter(Boolean).join(' '),
    old: compact(day.old),
    fast: ['fast', 'meatless'].includes(day.fast) ? day.fast : '',
    readingContext: compact((chosen?.[1] || '') + (chosen?.[2] || '') + ' ' + group),
    reading: refs.length ? refs.join(' · ') : compact(parts.map(part => part[0]).join(''))
  };
}

/** Only explicitly dated services in the normalised parish feed; never use feastDate or the book rubric. */
export function parishDayServices(schedule, date, locale) {
  if (!isCalendarDate(date) || schedule?.timezone !== TIMEZONE || !Array.isArray(schedule.events)) return [];
  return schedule.events.filter(event => {
    return event?.date === date && ['parish-calendar', 'parish-confirmed'].includes(event.source)
      && !event.allDay && !event.timePending && event.status !== 'cancelled'
      && /^([01]\d|2[0-3]):[0-5]\d$/.test(event.startTime || '')
      && Number.isFinite(Date.parse(event.start)) && localDate(event.start) === date
      && event.startTime === [localParts(event.start).hour, localParts(event.start).minute].join(':')
      && typeof event.title?.[locale] === 'string' && event.title[locale].trim();
  }).map(event => ({ time: event.startTime, title: compact(event.title[locale]) }));
}

export function formattedDay(date, locale) {
  // The chosen date, not the machine's local date: noon UTC is always that date in Vilnius.
  const instant = new Date(date + 'T12:00:00Z');
  const parts = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: TIMEZONE }).formatToParts(instant);
  // Asking for the day gives the grammatical month form (января, sausio, stycznia).
  const month = parts.find(part => part.type === 'month').value + ' · ' + parts.find(part => part.type === 'year').value;
  const weekday = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: TIMEZONE }).format(instant);
  const full = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: TIMEZONE }).format(instant);
  return { number: String(Number(date.slice(-2))), month, weekday, full };
}

export function seasonalArt(date) {
  const part = date.slice(5);
  return part >= '12-20' || part <= '01-13' ? (part >= '12-20' || part < '01-07' ? 'before' : 'during') : 'parish';
}
