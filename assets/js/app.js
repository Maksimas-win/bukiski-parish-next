// Progressive enhancement. Every page is complete as server-rendered HTML;
// this entry point wires up controls and loads a feature module only on the
// pages that contain its markup.

import { initCopyButtons } from './ui/copy.js?v=4a3d2407d0';
import { initLanguageMenu, initMenu } from './ui/menu.js?v=4a3d2407d0';
import { initPreferences } from './ui/preferences.js?v=4a3d2407d0';
import { initTilt } from './ui/tilt.js?v=4a3d2407d0';
import { initAnnouncement } from './ui/announcement.js?v=4a3d2407d0';
import { initThanks } from './ui/thanks.js?v=4a3d2407d0';
import { initSpotlight } from './ui/spotlight.js?v=4a3d2407d0';
import { initAnalytics } from './analytics.js?v=4a3d2407d0';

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
  ['[data-schedule]', () => import('./features/schedule.js?v=4a3d2407d0')],
  ['[data-library]', () => import('./features/library.js?v=4a3d2407d0')],
  ['[data-notes]', () => import('./features/notes.js?v=4a3d2407d0')],
  ['[data-article]', () => import('./features/article.js?v=4a3d2407d0')],
  ['[data-story]', () => import('./features/story.js?v=4a3d2407d0')],
  ['[data-history]', () => import('./features/history.js?v=4a3d2407d0')],
  ['[data-lightbox]', () => import('./features/lightbox.js?v=4a3d2407d0')],
  ['[data-gpm]', () => import('./features/gpm.js?v=4a3d2407d0')],
  ['[data-flipbook]', () => import('./features/calendar-book.js?v=4a3d2407d0')],
  ['[data-home-gpm]', () => import('./features/home-gpm.js?v=4a3d2407d0')],
  ['[data-document-download]', () => import('./document-downloads.js?v=4a3d2407d0')]
];

for (const [selector, load] of features) {
  if (!document.querySelector(selector)) continue;
  // A feature that fails to load leaves the static page fully usable.
  load().then(feature => feature.init()).catch(error => console.error(error));
}
