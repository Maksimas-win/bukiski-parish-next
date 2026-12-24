import { externalLink } from './components.mjs';

const labels = {
  "ru": "Автобусы к храму · 27.12.2026 – 10.01.2027",
  "lt": "Autobusu į bažnyčią · 27.12.2026 – 10.01.2027",
  "en": "Buses to church · 27.12.2026 – 10.01.2027",
  "pl": "Autobusem do cerkwi · 27.12.2026 – 10.01.2027",
  "uk": "Автобуси до храму · 27.12.2026 – 10.01.2027",
  "de": "Mit dem Bus zur Kirche · 27.12.2026 – 10.01.2027"
};

export function busGuide(lang, t) {
  return externalLink(t, `https://hram.lt/bus/guide/${lang}.html`, labels[lang], 'button button--quiet');
}
