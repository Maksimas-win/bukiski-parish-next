// Builds the static site into dist/.
//
//   npm run build
//
// Environment (all optional): SITE_ORIGIN, BASE_PATH, PRODUCTION, BUILD_TIME,
// DOCUMENT_DELIVERY, PREVIOUS_PAGE_DATES. See .env.example and docs/DEPLOYMENT.md.

import { readFile, writeFile, mkdir, cp, rm, readdir } from 'node:fs/promises';
import { resolve, dirname, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { documentPath } from '../assets/js/document-data.js';
import { loadSite, ROOT, DIST, CORE_PAGES } from './lib/site.mjs';
import { createCatalog, RETIRED_PATHS } from './lib/catalog.mjs';
import { PAGE_DATES_FILE, contentFingerprint, lastmodOf, loadPageDates, pageDatesFile } from './lib/page-dates.mjs';
import { renderDocument } from './lib/layout.mjs';
import { wedding, weddingPath, weddingPage } from './lib/pages/wedding.mjs';
import { homePage } from './lib/pages/home.mjs';
import { schedulePage } from './lib/pages/schedule.mjs';
import { contactsPage, historyPage, sacramentsPage, galleryPage, supportPage, privacyPage, aboutPage, notFoundPage } from './lib/pages/parish.mjs';
import { lightboxDialog as galleryLightbox } from './lib/pages/article.mjs';
import { notesPage } from './lib/pages/notes.mjs';
import { libraryPage, newsPage } from './lib/pages/library.mjs';
import { articlePage, lightboxDialog } from './lib/pages/article.mjs';
import { publicationPage } from './lib/pages/publication.mjs';
import { gpmPage, gpmMeta } from './lib/pages/gpm.mjs';
import { CALENDAR_BOOK, CALENDAR_BOOK_PATH, calendarBookPage } from './lib/pages/calendar-book.mjs';
import { documentPage, loadDocument } from './lib/pages/document.mjs';
import { appBootstrap } from './lib/app-bootstrap.mjs';
import * as outputs from './lib/outputs.mjs';
import * as agents from './lib/agents.mjs';
import { announcementActive, announcementPage, announcementPath } from './lib/announcement.mjs';

const site = await loadSite();

/** Articles about the church on bukiski-hram.net, offered from the history page. */
const HISTORY_ARTICLES = ['https://bukiski-hram.net/o-nashem-hrame', 'https://bukiski-hram.net/istoriya-o-hrame'];
const catalog = createCatalog(site);
const routes = new Map();
const pageDefinitions = new Map();

function addRoute(page) {
  if (routes.has(page.path)) throw new Error(`Route collision: ${page.path}`);
  pageDefinitions.set(page.path, page);
  routes.set(page.path, { ...renderDocument(site, page), fingerprint: contentFingerprint(page) });
}

/** A second address for an existing page, with the original as canonical. */
function addAlias(path, target, { noindex = true } = {}) {
  const page = pageDefinitions.get(target);
  if (!page) throw new Error(`Missing alias target: ${target}`);
  routes.set(path, renderDocument(site, { ...page, path, noindex, canonicalPath: target }));
}

async function writeOutput(path, content) {
  const output = resolve(DIST, path);
  if (!output.startsWith(DIST + sep)) throw new Error(`Output escapes dist: ${path}`);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, content);
}

// --- Assets ----------------------------------------------------------------

async function copyAssets() {
  // Originals of documents and archive images stay in the repository. Pages use
  // the web-sized copies; documents are published according to documentDelivery.
  const excluded = new Set([resolve(ROOT, 'assets/img/archive')]);
  if (site.documentDelivery === 'envelope') excluded.add(resolve(ROOT, 'assets/documents'));
  await cp(resolve(ROOT, 'assets'), resolve(DIST, 'assets'), { recursive: true, filter: source => !excluded.has(source) });

  // Image paths that other sites may still reference on the existing .org domain.
  for (const asset of site.assets) {
    const source = new URL(asset.source);
    if (source.hostname !== 'bukiski-hram.org' || !asset.local || !source.pathname.startsWith('/assets/')) continue;
    const destination = resolve(DIST, `.${source.pathname}`);
    if (!destination.startsWith(DIST + sep)) throw new Error('Unsafe legacy asset path');
    await mkdir(dirname(destination), { recursive: true });
    await cp(resolve(ROOT, asset.local), destination);
  }
}

/** Concatenates styles/*.css in file-name order into one stylesheet. */
async function buildStylesheet() {
  const directory = resolve(ROOT, 'styles');
  const files = (await readdir(directory)).filter(name => name.endsWith('.css')).sort();
  const parts = await Promise.all(files.map(async name => `/* ${name} */\n${await readFile(resolve(directory, name), 'utf8')}`));
  return parts.join('\n');
}

/**
 * Adds ?v=<hash> to every relative module import so that browsers and CDNs
 * never mix scripts from two different releases.
 */
async function versionScripts(version) {
  const directory = resolve(DIST, 'assets/js');
  const files = (await readdir(directory, { recursive: true })).filter(name => name.endsWith('.js'));
  for (const name of files) {
    const path = resolve(directory, name);
    const source = await readFile(path, 'utf8');
    const versioned = source.replace(/(\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)(['"])(\.{1,2}\/[^'"]+\.js)\2/g, `$1$2$3?v=${version}$2`);
    if (/(?:\bfrom\s+|\bimport\s*\(\s*)['"]\.{1,2}\/[^'"?]+['"]/.test(versioned)) throw new Error(`Unversioned import left in ${name}`);
    await writeFile(path, versioned);
  }
}

async function assetVersion(stylesheet) {
  const directory = resolve(ROOT, 'assets/js');
  const files = (await readdir(directory, { recursive: true })).filter(name => name.endsWith('.js')).sort();
  const digest = createHash('sha256').update(stylesheet);
  digest.update(await readFile(resolve(ROOT, 'assets/img/cross.svg')));
  for (const name of files) digest.update(name).update(await readFile(resolve(directory, name)));
  return digest.digest('hex').slice(0, 10);
}

// --- Pages -----------------------------------------------------------------

function addCorePages() {
  const archiveOf = url => catalog.byUrl.get(url)?.archive;
  for (const lang of site.languages) {
    const t = site.locales[lang];
    const bodies = {
      home: () => homePage(site, lang, t),
      schedule: () => schedulePage(site, lang, t),
      history: () => historyPage(site, lang, t, archiveOf(`https://bukiski-hram.org/${lang}/history.html`), HISTORY_ARTICLES.map(url => catalog.byUrl.get(url)).filter(Boolean)),
      sacraments: () => sacramentsPage(site, lang, t),
      gallery: () => galleryPage(site, lang, t),
      news: () => newsPage(site, catalog, lang, t, archiveOf(`https://bukiski-hram.org/${lang}/news.html`)),
      contacts: () => contactsPage(site, lang, t),
      library: () => libraryPage(site, catalog, lang, t),
      notes: () => notesPage(site, lang, t),
      support: () => supportPage(site, lang, t),
      gpm: () => gpmPage(site, lang, t),
      privacy: () => privacyPage(site, lang, t),
      about: () => aboutPage(site, lang, t)
    };
    addRoute({
      lang, pageId: 'wedding', title: wedding[lang][0], description: wedding[lang][1],
      body: weddingPage(site, lang, t), path: weddingPath(lang),
      trail: [{ name: t.sacraments, path: site.route(lang, 'sacraments') },
        { name: wedding[lang][0], path: weddingPath(lang) }],
      alternates: site.languages.map(code => ({ lang: code, path: weddingPath(code) }))
    });
    const gpm = gpmMeta(site, lang);
    for (const pageId of CORE_PAGES) {
      addRoute({
        lang,
        pageId,
        title: pageId === 'home' ? t.name : (pageId === 'history' ? site.histories[lang].title : pageId === 'gpm' ? gpm.title : (t[`${pageId}PageTitle`] || t[pageId])),
        description: pageId === 'home' ? t.heroIntro : (pageId === 'history' ? site.histories[lang].intro : pageId === 'gpm' ? gpm.description : (t[`${pageId}Intro`] || t[`${pageId}Teaser`] || t[pageId])),
        body: bodies[pageId](),
        path: site.route(lang, pageId),
        faq: pageId === 'gpm' ? gpm.faq : undefined,
        trail: pageId === 'home' ? undefined : [{ name: t[pageId], path: site.route(lang, pageId) }],
        alternates: site.languages.map(code => ({ lang: code, path: site.route(code, pageId) })),
        extraDialogs: ['gallery', 'history', 'contacts'].includes(pageId) ? galleryLightbox(t, lang) : ''
      });
    }
  }
  // The root serves the Russian home page as real HTML, without a script redirect.
  addAlias('/', '/ru/', { noindex: false });
}

async function addDocumentPages() {
  const files = [];
  for (const document of site.documents.filter(candidate => candidate.local)) {
    const file = await loadDocument(document);
    files.push(file);
    for (const lang of site.languages) {
      const t = site.locales[lang];
      addRoute({
        lang,
        pageId: 'document',
        title: `${t.documentDownload} · ${file.title}`,
        description: t.documentIntro,
        body: documentPage(site, lang, t, file),
        path: documentPath(document, lang),
        noindex: true,
        noFollow: true,
        alternates: site.languages.map(code => ({ lang: code, path: documentPath(document, code) }))
      });
    }
  }
  return files;
}

/** Up to three other articles in the same language, following this one in library order. */
function relatedArticles(entry, uiLocale) {
  const sameLanguage = catalog.articlesFor(uiLocale).filter(other => other.language === entry.language);
  const position = sameLanguage.indexOf(entry);
  if (position < 0 || sameLanguage.length < 2) return [];
  const rotated = [...sameLanguage.slice(position + 1), ...sameLanguage.slice(0, position)];
  return rotated.slice(0, 3);
}

function addArticlePages() {
  const orgTranslations = entry => catalog.entries
    .filter(other => entry.host === 'bukiski-hram.org' && other.host === entry.host && other.ownsTarget
      && other.sourcePath.split('/').at(-1) === entry.sourcePath.split('/').at(-1))
    .map(other => ({ lang: other.language, path: other.target }));

  for (const entry of catalog.entries) {
    const uiLocale = site.locales[entry.language] ? entry.language : 'en';
    const t = site.locales[uiLocale];
    const common = {
      lang: entry.language,
      uiLocale,
      title: entry.title,
      description: entry.description,
      article: true,
      publishedAt: entry.publishedAt || undefined,
      // An article's own photograph makes a better preview than the church when it has one.
      ogImage: entry.cover ? { url: site.canonical(`/${entry.cover.web}`), width: entry.cover.width, height: entry.cover.height, alt: entry.title } : undefined,
      trail: [{ name: t.library, path: site.route(uiLocale, 'library') }, { name: entry.title, path: entry.target }],
      extraDialogs: lightboxDialog(t, uiLocale)
    };
    if (entry.ownsTarget) {
      addRoute({
        ...common,
        body: articlePage(site, catalog, entry, t, uiLocale, { related: relatedArticles(entry, uiLocale) }),
        path: entry.target,
        alternates: orgTranslations(entry)
      });
    }
    if (!entry.ownsTarget || entry.archive !== entry.target) {
      // Preserve original headings as well as body text when editorial metadata changes.
      const archiveEntry = site.stories.get(entry.url)?.preserveOriginal
        ? { ...entry, title: entry.page.blocks.find(block => block.tag === 'h1')?.text || entry.page.title.split(' | ')[0].trim() }
        : entry;
      addRoute({
        ...common,
        title: archiveEntry.title,
        body: articlePage(site, catalog, archiveEntry, t, uiLocale, { archiveOnly: true }),
        path: entry.archive,
        noindex: true
      });
    }
  }

  // Static hosts cannot send HTTP redirects, so old .net paths are also served as
  // copies with the correct canonical. On Apache, .htaccess answers them with 301.
  for (const redirect of catalog.redirects) {
    if (redirect.from === '/' || routes.has(redirect.from)) continue;
    addAlias(redirect.from, redirect.to);
  }
}

/** Parish editorial articles remain available after temporary notices expire. */
function addPublicationPages() {
  for (const entry of catalog.publications) {
    const t = site.locales[entry.language];
    addRoute({
      lang: entry.language,
      pageId: 'article',
      title: entry.title,
      description: entry.description,
      article: true,
      publishedAt: entry.publishedAt,
      path: entry.target,
      ogImage: entry.cover ? { url: site.canonical(`/${entry.cover.web}`), width: entry.cover.width, height: entry.cover.height, alt: entry.title } : undefined,
      body: publicationPage(site, entry, t),
      trail: [{ name: t.news, path: site.route(entry.language, 'news') }, { name: entry.title, path: entry.target }]
    });
  }
}

/** The Orthodox calendar 2027 as a book (Russian only), offered from the schedule page. */
function addCalendarBookPage() {
  const t = site.locales.ru;
  addRoute({
    lang: 'ru',
    pageId: 'calendar-book',
    title: CALENDAR_BOOK.title,
    description: CALENDAR_BOOK.description,
    body: calendarBookPage(site, t),
    path: CALENDAR_BOOK_PATH,
    ogImage: { url: site.canonical('/assets/calendar-2027/pages/p01.webp'), width: 1600, height: 2263, alt: `Обложка: ${CALENDAR_BOOK.title}` },
    trail: [{ name: t.schedule, path: site.route('ru', 'schedule') }, { name: CALENDAR_BOOK.title, path: CALENDAR_BOOK_PATH }]
  });
}

/** The page behind the announcement strip, in every site language, while it is shown. */
function addAnnouncementPages() {
  const { announcement } = site;
  if (!announcementActive(announcement, site.buildTime)) return;
  for (const lang of site.languages) {
    const page = announcement.texts[lang].page;
    addRoute({
      lang,
      pageId: 'announcement',
      title: page.title,
      description: page.description,
      body: announcementPage(site, lang, site.locales[lang]),
      path: announcementPath(announcement, lang),
      trail: [{ name: page.title, path: announcementPath(announcement, lang) }],
      alternates: site.languages.map(code => ({ lang: code, path: announcementPath(announcement, code) }))
    });
  }
}

function addNotFoundPage() {
  const t = site.locales.ru;
  addRoute({
    lang: 'ru',
    pageId: 'not-found',
    title: `404 · ${t.notFound}`,
    description: t.notFoundText,
    body: notFoundPage(site, t),
    path: '/404.html',
    noindex: true
  });
}

function outputPathOf(routePath) {
  if (routePath.endsWith('/')) return `.${routePath}index.html`;
  return routePath.endsWith('.html') ? `.${routePath}` : `.${routePath}/index.html`;
}

// --- Build -----------------------------------------------------------------

await rm(DIST, { recursive: true, force: true });
await mkdir(DIST, { recursive: true });
await copyAssets();

const stylesheet = await buildStylesheet();
site.assetVersion = await assetVersion(stylesheet);
await writeOutput('assets/css/site.css', stylesheet);
await versionScripts(site.assetVersion);

addCorePages();
const documentFiles = await addDocumentPages();
addArticlePages();
addPublicationPages();
addCalendarBookPage();
addAnnouncementPages();
addNotFoundPage();
for (const [path, route] of routes) await writeOutput(outputPathOf(path), route.html);

for (const path of RETIRED_PATHS) {
  if (routes.has(path) || catalog.redirects.some(redirect => redirect.from === path)) throw new Error(`Retired path is still in use: ${path}`);
}

// <lastmod>: unchanged pages keep the date of the previous publication.
const pageHistory = await loadPageDates(site.pageDatesFrom);
const buildDay = new Date(site.buildTime).toISOString().slice(0, 10);
const datedPages = [...routes].filter(outputs.inSitemap).map(([path, route]) => {
  route.lastmod = lastmodOf({ path, fingerprint: route.fingerprint, publishedAt: route.publishedAt }, pageHistory, buildDay);
  return { path, fingerprint: route.fingerprint, lastmod: route.lastmod };
});

await writeOutput('data/services.json', JSON.stringify(site.rawSchedule));
// Use the same confirmed services as the page, including rector-confirmed additions.
await writeOutput('data/assistant-services.json', JSON.stringify(site.schedule));
// Stable public contract shared by the website and the future parish app.
await writeOutput('api/v1/bootstrap.json', `${JSON.stringify(appBootstrap(site), null, 2)}\n`);
await writeOutput('assets/data/search-index.json', JSON.stringify(outputs.searchIndex(catalog)));
await writeOutput('sitemap.xml', outputs.sitemap(site, routes));
await writeOutput(PAGE_DATES_FILE, pageDatesFile(datedPages));
await writeOutput('robots.txt', outputs.robots(site));
await writeOutput('.nojekyll', '');
await writeOutput('_headers', outputs.headersFile(site));
await writeOutput('_redirects', outputs.redirectsFile(site, catalog.redirects));
await writeOutput('.htaccess', outputs.htaccess(site, catalog.redirects, RETIRED_PATHS));
await writeOutput('assets/parish.vcf', outputs.contactCard(site));
for (const lang of site.languages) await writeOutput(`assets/schedule-${lang}.ics`, outputs.scheduleCalendar(site, lang));

// --- Agent access: Markdown siblings, llms.txt, MCP (docs/AGENT_ACCESS.md) ---

async function writeAgentResources() {
  const resources = [];
  for (const [path, route] of routes) {
    if (!outputs.inSitemap([path, route])) continue;
    const page = pageDefinitions.get(path);
    const { title, markdown } = agents.pageMarkdown(site, route, agents.footerLinks(site, page.uiLocale ?? route.lang));
    const file = agents.markdownPath(path);
    await writeOutput(`.${file}`, markdown);
    // Other indexable addresses of the same page (the root serves the Russian home).
    const aliases = [...routes].filter(([other, alias]) => other !== path && alias.canonicalPath === path && !alias.noindex).map(([other]) => other);
    resources.push({
      uri: site.canonical(file),
      url: site.canonical(path),
      name: file.slice(1, -3),
      title,
      language: route.lang,
      path: file.slice(1),
      mimeType: 'text/markdown',
      ...(aliases.length ? { aliases: aliases.map(alias => site.base + alias) } : {})
    });
    for (const alias of aliases) await writeOutput(`.${agents.markdownPath(alias)}`, markdown);
  }
  resources.sort((a, b) => a.uri.localeCompare(b.uri));
  await writeOutput('llms.txt', agents.llmsTxt(site, resources));
  await cp(resolve(ROOT, 'server/mcp'), resolve(DIST, 'mcp'), { recursive: true });
  await writeOutput('mcp/catalog.json', agents.mcpCatalog(resources));
  await writeOutput('.well-known/mcp/server-card.json', agents.serverCard(site));
  return resources;
}
const agentResources = await writeAgentResources();

// Files kept in the repository for review. They depend only on committed
// content, never on the environment of a particular build.
await writeFile(resolve(ROOT, 'deploy/bukiski-hram-org.htaccess'), outputs.orgDomainHtaccess(site));
await writeFile(resolve(ROOT, 'content/migration.csv'), outputs.migrationCSV(catalog.inventory));
await writeFile(resolve(ROOT, 'content/migration.json'), `${JSON.stringify(catalog.inventory, null, 2)}\n`);

await writeOutput('build-info.json', JSON.stringify({
  generatedAt: new Date(site.buildTime).toISOString(),
  production: site.production,
  basePath: site.base,
  documentDelivery: site.documentDelivery,
  assetVersion: site.assetVersion,
  sourcePages: site.pages.length,
  generatedPages: routes.size,
  documents: documentFiles.length,
  markdownPages: agentResources.length,
  pageDates: pageHistory ? 'previous publication' : 'publication dates only',
  confirmedServices: site.schedule.events.length,
  sourceUpdatedAt: site.schedule.sourceUpdatedAt
}, null, 2));

console.log(`Built ${routes.size} pages from ${site.pages.length} source records, ${site.schedule.events.length} calendar services. Production indexing: ${site.production}. Documents: ${site.documentDelivery}.`);
