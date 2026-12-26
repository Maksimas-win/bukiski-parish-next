// Progressive enhancement. Every page is complete as server-rendered HTML;
// this entry point wires up controls and loads a feature module only on the
// pages that contain its markup.

import { initCopyButtons } from './ui/copy.js?v=b57580f68c';
import { initLanguageMenu, initMenu } from './ui/menu.js?v=b57580f68c';
import { initPreferences } from './ui/preferences.js?v=b57580f68c';
import { initTilt } from './ui/tilt.js?v=b57580f68c';
import { initAnnouncement } from './ui/announcement.js?v=b57580f68c';
import { initThanks } from './ui/thanks.js?v=b57580f68c';
import { initSpotlight } from './ui/spotlight.js?v=b57580f68c';
import { initAnalytics } from './analytics.js?v=b57580f68c';

document.documentElement.classList.add('js');
initAnalytics();

initMenu();
initLanguageMenu();
initPreferences();
initCopyButtons();
initTilt();
initAnnouncement();
initThanks();
initSpotlight();

const features = [
  ['[data-schedule]', () => import('./features/schedule.js?v=b57580f68c')],
  ['[data-library]', () => import('./features/library.js?v=b57580f68c')],
  ['[data-notes]', () => import('./features/notes.js?v=b57580f68c')],
  ['[data-article]', () => import('./features/article.js?v=b57580f68c')],
  ['[data-story]', () => import('./features/story.js?v=b57580f68c')],
  ['[data-history]', () => import('./features/history.js?v=b57580f68c')],
  ['[data-lightbox]', () => import('./features/lightbox.js?v=b57580f68c')],
  ['[data-gpm]', () => import('./features/gpm.js?v=b57580f68c')],
  ['[data-flipbook]', () => import('./features/calendar-book.js?v=b57580f68c')],
  ['[data-home-calendar]', () => import('./features/home-calendar.js?v=b57580f68c')],
  ['[data-home-gpm]', () => import('./features/home-gpm.js?v=b57580f68c')],
  ['[data-document-download]', () => import('./document-downloads.js?v=b57580f68c')]
];

for (const [selector, load] of features) {
  if (!document.querySelector(selector)) continue;
  // A feature that fails to load leaves the static page fully usable.
  load().then(feature => feature.init()).catch(error => console.error(error));
}
