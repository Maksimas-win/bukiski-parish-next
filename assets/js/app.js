// Progressive enhancement. Every page is complete as server-rendered HTML;
// this entry point wires up controls and loads a feature module only on the
// pages that contain its markup.

import { initCopyButtons } from './ui/copy.js?v=57db6e369a';
import { initLanguageMenu, initMenu } from './ui/menu.js?v=57db6e369a';
import { initPreferences } from './ui/preferences.js?v=57db6e369a';
import { initTilt } from './ui/tilt.js?v=57db6e369a';
import { initAnnouncement } from './ui/announcement.js?v=57db6e369a';
import { initThanks } from './ui/thanks.js?v=57db6e369a';
import { initSpotlight } from './ui/spotlight.js?v=57db6e369a';
import { initAnalytics } from './analytics.js?v=57db6e369a';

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
  ['[data-schedule]', () => import('./features/schedule.js?v=57db6e369a')],
  ['[data-library]', () => import('./features/library.js?v=57db6e369a')],
  ['[data-notes]', () => import('./features/notes.js?v=57db6e369a')],
  ['[data-article]', () => import('./features/article.js?v=57db6e369a')],
  ['[data-story]', () => import('./features/story.js?v=57db6e369a')],
  ['[data-history]', () => import('./features/history.js?v=57db6e369a')],
  ['[data-lightbox]', () => import('./features/lightbox.js?v=57db6e369a')],
  ['[data-gpm]', () => import('./features/gpm.js?v=57db6e369a')],
  ['[data-flipbook]', () => import('./features/calendar-book.js?v=57db6e369a')],
  ['[data-home-gpm]', () => import('./features/home-gpm.js?v=57db6e369a')],
  ['[data-document-download]', () => import('./document-downloads.js?v=57db6e369a')]
];

for (const [selector, load] of features) {
  if (!document.querySelector(selector)) continue;
  // A feature that fails to load leaves the static page fully usable.
  load().then(feature => feature.init()).catch(error => console.error(error));
}
