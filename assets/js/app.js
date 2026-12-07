// Progressive enhancement. Every page is complete as server-rendered HTML;
// this entry point wires up controls and loads a feature module only on the
// pages that contain its markup.

import { initCopyButtons } from './ui/copy.js?v=d949ea4cf5';
import { initLanguageMenu, initMenu } from './ui/menu.js?v=d949ea4cf5';
import { initPreferences } from './ui/preferences.js?v=d949ea4cf5';
import { initTilt } from './ui/tilt.js?v=d949ea4cf5';
import { initAnnouncement } from './ui/announcement.js?v=d949ea4cf5';
import { initThanks } from './ui/thanks.js?v=d949ea4cf5';
import { initSpotlight } from './ui/spotlight.js?v=d949ea4cf5';
import { initAnalytics } from './analytics.js?v=d949ea4cf5';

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
  ['[data-schedule]', () => import('./features/schedule.js?v=d949ea4cf5')],
  ['[data-library]', () => import('./features/library.js?v=d949ea4cf5')],
  ['[data-notes]', () => import('./features/notes.js?v=d949ea4cf5')],
  ['[data-article]', () => import('./features/article.js?v=d949ea4cf5')],
  ['[data-story]', () => import('./features/story.js?v=d949ea4cf5')],
  ['[data-history]', () => import('./features/history.js?v=d949ea4cf5')],
  ['[data-lightbox]', () => import('./features/lightbox.js?v=d949ea4cf5')],
  ['[data-gpm]', () => import('./features/gpm.js?v=d949ea4cf5')],
  ['[data-flipbook]', () => import('./features/calendar-book.js?v=d949ea4cf5')],
  ['[data-home-gpm]', () => import('./features/home-gpm.js?v=d949ea4cf5')],
  ['[data-document-download]', () => import('./document-downloads.js?v=d949ea4cf5')]
];

for (const [selector, load] of features) {
  if (!document.querySelector(selector)) continue;
  // A feature that fails to load leaves the static page fully usable.
  load().then(feature => feature.init()).catch(error => console.error(error));
}
