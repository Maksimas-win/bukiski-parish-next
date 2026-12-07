// New parish publications live separately from the preserved source-site archive.

import { existsSync } from 'node:fs';
import { safeExternalURL } from '../../assets/js/domain.js';
import { documentPath } from '../../assets/js/document-data.js';

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TAGS = new Set(['p', 'h2', 'h3', 'li', 'blockquote', 'figure', 'table', 'steps', 'journey']);
const APPEARANCES = new Set(['scripture']);
// Illustrations of editorial articles live next to the other publication images.
export const PUBLICATION_IMAGE_DIR = 'assets/img/publications';
const IMAGE_FILE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:webp|jpg)$/;
const hasText = value => typeof value === 'string' && value.trim().length > 0;
const positive = value => Number.isInteger(value) && value > 0;

export const publicationPath = publication => `/${publication.language}/library/${publication.slug}.html`;

/** A figure block: its text is the caption; the image carries size, description and provenance. */
function validFigure(image) {
  if (!image || typeof image !== 'object') return false;
  const files = [image.file, image.small];
  if (!files.every(file => IMAGE_FILE.test(file || ''))) return false;
  if (!files.every(file => existsSync(new URL(`../../${PUBLICATION_IMAGE_DIR}/${file}`, import.meta.url)))) return false;
  if (![image.width, image.height, image.smallWidth, image.smallHeight].every(positive) || image.smallWidth >= image.width) return false;
  if (image.share !== undefined && !(IMAGE_FILE.test(image.share?.file || '') && positive(image.share.width) && positive(image.share.height)
    && existsSync(new URL(`../../${PUBLICATION_IMAGE_DIR}/${image.share.file}`, import.meta.url)))) return false;
  return ['alt', 'credit', 'sourceLabel'].every(key => hasText(image[key])) && Boolean(safeExternalURL(image.sourceUrl));
}

/** The first illustration of a publication serves as its library card and sharing image. */
export function publicationCover(publication) {
  const image = publication.blocks.find(block => block.tag === 'figure')?.image;
  if (!image) return null;
  const share = image.share && existsSync(new URL(`../../${PUBLICATION_IMAGE_DIR}/${image.share.file}`, import.meta.url)) ? image.share : null;
  return {
    thumb: `${PUBLICATION_IMAGE_DIR}/${image.small}`,
    thumbWidth: image.smallWidth,
    thumbHeight: image.smallHeight,
    web: `${PUBLICATION_IMAGE_DIR}/${share ? share.file : image.file}`,
    width: share ? share.width : image.width,
    height: share ? share.height : image.height
  };
}

/** Refuse incomplete publications, broken document references and unsafe links. */
export function validatePublications(publications, languages, documents) {
  if (!Array.isArray(publications)) throw new Error('publications.json must contain an array');
  const paths = new Set();
  for (const publication of publications) {
    const fail = message => { throw new Error(`publications.json: ${publication.slug || '(missing slug)'}: ${message}`); };
    if (!SLUG.test(publication.slug || '') || !languages.includes(publication.language)) fail('invalid slug or language');
    const path = publicationPath(publication);
    if (paths.has(path)) fail('duplicate path');
    paths.add(path);
    for (const key of ['title', 'description', 'lead', 'author']) if (!hasText(publication[key])) fail(`missing ${key}`);
    if (publication.rubric !== undefined && !hasText(publication.rubric)) fail('empty rubric');
    if (publication.layout !== undefined && publication.layout !== 'essay') fail('invalid layout');
    if (publication.appearance !== undefined && !APPEARANCES.has(publication.appearance)) fail('invalid appearance');
    const date = publication.publishedAt;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) fail('invalid publication date');
    if (!Array.isArray(publication.sources) || !Array.isArray(publication.documents)) fail('sources and documents must be arrays');
    const references = new Set();
    for (const source of publication.sources) {
      if (!SLUG.test(source.id || '') || references.has(source.id) || !hasText(source.label) || !safeExternalURL(source.url)) fail('invalid or duplicate source');
      references.add(source.id);
    }
    const documentPaths = new Set();
    for (const item of publication.documents) {
      if (!SLUG.test(item.id || '') || references.has(item.id) || !hasText(item.label)) fail('invalid or duplicate document');
      references.add(item.id);
      const document = documents.find(candidate => candidate.local === item.local);
      if (!document || documentPaths.has(document.local)) fail(`missing or duplicate document ${item.local}`);
      documentPaths.add(document.local);
      documentPath(document, publication.language);
    }
    if (!Array.isArray(publication.blocks) || !publication.blocks.length) fail('missing article text');
    for (const block of publication.blocks) {
      if (!TAGS.has(block.tag) || !hasText(block.text)) fail('invalid text block');
      if (block.runs !== undefined && (!Array.isArray(block.runs) || !block.runs.length
        || !block.runs.every(run => typeof run === 'string' || (hasText(run?.text)
          && (run.strong === true ? run.lang === undefined : /^[a-z]{2,3}(?:-[A-Za-z]{2,8})?$/.test(run.lang || ''))))
        || block.runs.map(run => typeof run === 'string' ? run : run.text).join('') !== block.text.replace(/\*\*/g, ''))) fail('invalid inline text');
      if (block.source !== undefined && !hasText(block.source)) fail('empty quote source');
      if (block.tag === 'table' && (!Array.isArray(block.headers) || block.headers.length < 2
        || !block.headers.every(hasText) || !Array.isArray(block.rows) || !block.rows.length
        || !block.rows.every(row => Array.isArray(row) && row.length === block.headers.length && row.every(hasText)))) fail('invalid table');
      if (block.tag === 'steps' && (!Array.isArray(block.items) || block.items.length < 2 || !block.items.every(hasText))) fail('invalid steps');
      if (block.tag === 'journey' && (!hasText(block.note) || !Array.isArray(block.lanes) || !block.lanes.length
        || !block.lanes.every(lane => hasText(lane.title) && hasText(lane.reference)
          && Array.isArray(lane.stages) && lane.stages.length >= 2 && lane.stages.length <= 3
          && lane.stages.every(stage => hasText(stage.title) && hasText(stage.detail))))) fail('invalid journey');
      if (block.refs !== undefined && (!Array.isArray(block.refs) || block.refs.some(id => !references.has(id)))) fail('unknown source reference');
      if (block.tag === 'figure' ? !validFigure(block.image) : block.image !== undefined) fail('invalid figure');
    }
  }
}

/** A catalog record with the same card/search fields as the archived articles. */
export function publicationEntry(site, publication) {
  const target = publicationPath(publication);
  const text = [publication.title, publication.lead, ...publication.blocks.flatMap(block => [
    block.text.replace(/\*\*/g, ''), ...(block.headers || []), ...(block.rows || []).flat(), ...(block.items || []),
    ...(block.lanes || []).flatMap(lane => [lane.title, lane.reference, ...lane.stages.flatMap(stage => [stage.title, stage.detail])]), block.note || ''
  ])].join('\n\n');
  return {
    kind: 'publication',
    publication,
    page: { text },
    url: site.productionOrigin + target,
    language: publication.language,
    title: publication.title,
    description: publication.description,
    publishedAt: publication.publishedAt,
    target,
    ownsTarget: true,
    cover: publicationCover(publication),
    gallery: [],
    minutes: Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 170))
  };
}
