import { readFile } from 'node:fs/promises';
import { localDate, isStale } from '../../../assets/js/domain.js';
import { dayModel, parishDayServices, formattedDay, seasonalArt } from '../../../assets/js/features/home-calendar-model.js';
import { html, attrs } from '../html.mjs';
import { icon } from '../icons.mjs';

// The same audited 365-day text as the existing 79-page book; no external runtime dependency.
const days = JSON.parse(await readFile(new URL('../../../assets/calendar-2027/days.json', import.meta.url), 'utf8'));
const labels = JSON.parse(await readFile(new URL('../../../content/home-calendar-locales.json', import.meta.url), 'utf8'));
const interactive = 'https://sluzba.lt/';
const original = 'https://bukiski-hram.org/ru/calendar-2027.html';
const iconSource = 'https://commons.wikimedia.org/wiki/File:Nativity_(15th_c.,_Annunciation_Cathedral_in_Moscow).jpg';

export function dailyCalendar(site, lang) {
  const t = labels[lang];
  const date = localDate(site.buildTime);
  const day = dayModel(days, date);
  const display = formattedDay(date, lang);
  const rows = parishDayServices(site.schedule, date, lang);
  const art = seasonalArt(date);
  const nativity = art !== 'parish';
  const stale = isStale(site.schedule, site.buildTime, 48);
  const asset = path => site.url('/' + path);
  const nativitySrc = asset('assets/img/calendar/nativity.webp');
  const parishSrc = asset('assets/img/church-640.webp');
  return html`<section class="day-window" aria-labelledby="day-window-title"${attrs({
    'data-home-calendar': true, 'data-date': date, 'data-lang': lang,
    'data-days-src': asset('assets/calendar-2027/days.json'),
    'data-services-src': asset('data/assistant-services.json'),
    'data-interactive': interactive, 'data-original': original,
    'data-icon-source': iconSource, 'data-nativity-src': nativitySrc, 'data-parish-src': parishSrc,
    'data-nativity-alt': t.nativityAlt, 'data-before': t.before, 'data-during': t.during,
    'data-parish-art': t.parishArt, 'data-fallback-title': t.noDay, 'data-fallback-detail': t.noDayDetail,
    'data-unavailable': t.unavailable, 'data-fast': t.fast, 'data-meatless': t.meatless
  })}>
    <header class="day-window__header">
      <h2 id="day-window-title" class="day-window__eyebrow">${t.heading}</h2>
      <time class="day-window__date" datetime="${date}" aria-label="${display.full}" data-day-date>
        <span class="day-window__number" data-day-number>${display.number}</span>
        <span class="day-window__date-copy"><span data-day-month>${display.month}</span><span class="day-window__weekday" data-day-weekday>${display.weekday}</span></span>
      </time>
      <p class="day-window__old"${attrs({ hidden: !day?.old })} data-day-old-wrap>${t.old}: <span lang="ru" data-day-old>${day?.old}</span></p>
    </header>
    <div class="day-window__feature">
      <div class="day-window__memory">
        <p class="day-window__label" data-day-memory-label${attrs({ hidden: !day })}>${t.memory}</p>
        <h3 class="day-window__title" data-day-name${attrs({ lang: day ? 'ru' : null })}>${day?.title || t.noDay}</h3>
        <p class="day-window__commemorations" data-day-detail${attrs({ lang: day ? 'ru' : null, hidden: day && !day.detail })}>${day ? day.detail : t.noDayDetail}</p>
        <p class="day-window__fast" data-day-fast${attrs({ hidden: !day?.fast })}>${day?.fast ? t[day.fast] : ''}</p>
      </div>
      <figure class="day-window__art">
        <img${attrs({ src: nativity ? nativitySrc : parishSrc, class: nativity ? 'day-window__image day-window__image--icon' : 'day-window__image', width: 320, height: 380, alt: nativity ? t.nativityAlt : t.parishArt, loading: 'lazy', decoding: 'async', 'data-day-art': true })}>
        <figcaption class="day-window__caption"><span data-day-art-caption>${nativity ? t[art] : t.parishArt}</span> <a class="day-window__credit" href="${iconSource}" data-day-credit${attrs({ hidden: !nativity })}>${t.credit}</a></figcaption>
      </figure>
    </div>
    <div class="day-window__bands">
      <div class="day-window__readings" data-day-reading-wrap${attrs({ hidden: !day?.reading })}>
        <p class="day-window__label">${t.readings}</p>
        <p lang="ru" class="day-window__reading-context" data-day-reading-context>${day?.readingContext}</p>
        <p lang="ru" class="day-window__reading-text" data-day-reading>${day?.reading}</p>
      </div>
      <div class="day-window__services">
        <p class="day-window__label">${t.services}</p>
        <ul class="day-window__services-list" data-day-services${attrs({ hidden: !rows.length })}>${rows.map(row => html`<li><strong>${row.time}</strong><span>${row.title}</span></li>`)}</ul>
        <p class="day-window__service-note" data-day-empty${attrs({ hidden: rows.length > 0 })}>${t.noService}</p>
        <p class="day-window__service-note" data-day-stale${attrs({ hidden: !stale })}>${t.stale}</p>
        <p class="day-window__service-note"><a class="day-window__credit" href="${site.url(site.route(lang, 'schedule'))}">${site.locales[lang].schedule} ${icon('arrow-right')}</a></p>
      </div>
    </div>
    <div class="day-window__footer">
      <a class="day-window__open button" href="${interactive}?d=${date}#today" data-day-open hreflang="ru">${t.interactive}${icon('arrow-right')}</a>
      ${lang === 'ru' ? '' : html`<p class="day-window__language">${t.language}</p>`}
      <p class="day-window__source" data-day-source${attrs({ hidden: !day })}>${t.edition} <a href="${original}#d${date}" data-day-original hreflang="ru">${t.source}</a></p>
      <p class="day-window__unavailable" data-day-unavailable hidden role="status">${t.unavailable}</p>
    </div>
  </section>`;
}
