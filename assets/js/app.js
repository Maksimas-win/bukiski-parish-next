// Progressive enhancement. Every page is complete as server-rendered HTML;
// this entry point wires up controls and loads a feature module only on the
// pages that contain its markup.

import { initCopyButtons } from './ui/copy.js';
import { initLanguageMenu, initMenu } from './ui/menu.js';
import { initPreferences } from './ui/preferences.js';
import { initTilt } from './ui/tilt.js';
import { initAnnouncement } from './ui/announcement.js';
import { initThanks } from './ui/thanks.js';
import { initSpotlight } from './ui/spotlight.js';
import { initAnalytics } from './analytics.js';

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
  ['[data-schedule]', () => import('./features/schedule.js')],
  ['[data-library]', () => import('./features/library.js')],
  ['[data-notes]', () => import('./features/notes.js')],
  ['[data-article]', () => import('./features/article.js')],
  ['[data-story]', () => import('./features/story.js')],
  ['[data-history]', () => import('./features/history.js')],
  ['[data-lightbox]', () => import('./features/lightbox.js')],
  ['[data-gpm]', () => import('./features/gpm.js')],
  ['[data-flipbook]', () => import('./features/calendar-book.js')],
  ['[data-home-calendar]', () => import('./features/home-calendar.js')],
  ['[data-home-gpm]', () => import('./features/home-gpm.js')],
  ['[data-document-download]', () => import('./document-downloads.js')]
];

for (const [selector, load] of features) {
  if (!document.querySelector(selector)) continue;
  // A feature that fails to load leaves the static page fully usable.
  load().then(feature => feature.init()).catch(error => console.error(error));
}
