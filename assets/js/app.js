// Progressive enhancement. Every page is complete as server-rendered HTML;
// this entry point wires up controls and loads a feature module only on the
// pages that contain its markup.

import { initCopyButtons } from './ui/copy.js?v=a3c360fcef';
import { initLanguageMenu, initMenu } from './ui/menu.js?v=a3c360fcef';
import { initPreferences } from './ui/preferences.js?v=a3c360fcef';
import { initTilt } from './ui/tilt.js?v=a3c360fcef';
import { initAnnouncement } from './ui/announcement.js?v=a3c360fcef';
import { initThanks } from './ui/thanks.js?v=a3c360fcef';
import { initSpotlight } from './ui/spotlight.js?v=a3c360fcef';
import { initAnalytics } from './analytics.js?v=a3c360fcef';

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
  ['[data-schedule]', () => import('./features/schedule.js?v=a3c360fcef')],
  ['[data-library]', () => import('./features/library.js?v=a3c360fcef')],
  ['[data-notes]', () => import('./features/notes.js?v=a3c360fcef')],
  ['[data-article]', () => import('./features/article.js?v=a3c360fcef')],
  ['[data-story]', () => import('./features/story.js?v=a3c360fcef')],
  ['[data-history]', () => import('./features/history.js?v=a3c360fcef')],
  ['[data-lightbox]', () => import('./features/lightbox.js?v=a3c360fcef')],
  ['[data-gpm]', () => import('./features/gpm.js?v=a3c360fcef')],
  ['[data-flipbook]', () => import('./features/calendar-book.js?v=a3c360fcef')],
  ['[data-home-gpm]', () => import('./features/home-gpm.js?v=a3c360fcef')],
  ['[data-document-download]', () => import('./document-downloads.js?v=a3c360fcef')]
];

for (const [selector, load] of features) {
  if (!document.querySelector(selector)) continue;
  // A feature that fails to load leaves the static page fully usable.
  load().then(feature => feature.init()).catch(error => console.error(error));
}
