import { html } from './html.mjs';
import { externalLink } from './components.mjs';

// The complete, maintained edition has a single canonical address.
// All site locales explicitly identify its original language.
const GUIDE_URL = 'https://hram.lt/liturgiya/';
const copy = {
  "ru": [
    "Божественная литургия святителя Иоанна Златоуста",
    "Интерактивный приходской путеводитель: 31 раздел, история и круги богослужения. Издание на русском языке.",
    "Открыть путеводитель (на русском)"
  ],
  "lt": [
    "Šv. Jono Auksaburnio Dieviškoji liturgija",
    "Interaktyvus parapijos vadovas: 31 skyrius, istorija ir liturginiai ciklai. Leidinys rusų kalba.",
    "Atverti vadovą (rusų kalba)"
  ],
  "en": [
    "The Divine Liturgy of Saint John Chrysostom",
    "An interactive parish guide: 31 sections, the history and cycles of worship. Available in Russian.",
    "Open the guide (in Russian)"
  ],
  "pl": [
    "Boska Liturgia św. Jana Chryzostoma",
    "Interaktywny przewodnik parafialny: 31 rozdziałów, historia i cykle nabożeństw. Wydanie w języku rosyjskim.",
    "Otwórz przewodnik (po rosyjsku)"
  ],
  "de": [
    "Die Göttliche Liturgie des hl. Johannes Chrysostomos",
    "Ein interaktiver Gemeindeleitfaden: 31 Abschnitte, Geschichte und Gottesdienstzyklen. Ausgabe auf Russisch.",
    "Leitfaden öffnen (auf Russisch)"
  ],
  "uk": [
    "Божественна літургія святителя Іоана Золотоустого",
    "Інтерактивний парафіяльний путівник: 31 розділ, історія та кола богослужіння. Видання російською мовою.",
    "Відкрити путівник (російською)"
  ]
};

export function liturgyGuide(lang, t) {
  const [title, description, label] = copy[lang];
  return html`<aside class="notice notice--archive" aria-labelledby="liturgy-guide-title">
    <h2 id="liturgy-guide-title">${title}</h2>
    <p>${description}</p>
    <p class="actions">${externalLink(t, GUIDE_URL, label, 'button button--quiet')}</p>
  </aside>`;
}

export function liturgyGuideLink(lang, t) {
  return externalLink(t, GUIDE_URL, `${copy[lang][0]} — ${copy[lang][2]}`);
}
