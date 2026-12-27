// Non-HTML outputs: crawler files, host configuration, calendar and contact files.

import { icsCalendar, SITE_LANGUAGES } from '../../assets/js/domain.js';
import { contentSecurityPolicy } from './layout.mjs';
import { CONTENT_SIGNAL } from './agents.mjs';

const securityHeaders = site => [
  ['Content-Security-Policy', `${contentSecurityPolicy(site)}; frame-ancestors 'none'`],
  // Browsers ignore this header over plain HTTP, and the host already answers
  // every HTTP request with a redirect to HTTPS, so it is safe to send always.
  ['Strict-Transport-Security', 'max-age=31536000'],
  ['X-Content-Type-Options', 'nosniff'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['X-Frame-Options', 'DENY'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()']
];

// CSS and JS are requested with a ?v=<hash> query that changes whenever their
// content does, so they may be cached for a long time. HTML and data must be
// revalidated so that a new schedule is seen at once.
const CACHE_RULES = [
  ['html|json|ics|vcf|xml|txt|md', 'no-cache'],
  ['css|js|woff2', 'public, max-age=31536000, immutable'],
  ['webp|jpg|jpeg|png|gif|svg', 'public, max-age=2592000']
];

const regexEscape = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const withoutRoot = redirects => redirects.filter(redirect => redirect.from !== '/');

/** Routes listed in the sitemap: indexable pages at their canonical address. */
export const inSitemap = ([path, route]) => !route.noindex && path === route.canonicalPath;

export function sitemap(site, routes) {
  const urls = [...routes].filter(inSitemap);
  const escapeXML = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const lastmod = route => (/^\d{4}-\d{2}-\d{2}/.test(route.lastmod || '') ? `<lastmod>${route.lastmod.slice(0, 10)}</lastmod>` : '');
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(([path, route]) => `<url><loc>${escapeXML(site.canonical(path))}</loc>${lastmod(route)}</url>`).join('')}</urlset>`;
}

/**
 * Preview builds block every crawler. Production allows crawling of everything:
 * pages that must stay out of search carry `noindex`, which a crawler can only
 * obey if it is allowed to fetch the page.
 */
export function robots(site) {
  return site.production
    ? `User-agent: *\nContent-Signal: ${CONTENT_SIGNAL}\nAllow: /\nSitemap: ${site.canonical('/sitemap.xml')}\n`
    : 'User-agent: *\nDisallow: /\n';
}

/**
 * RFC 8288 Link header: where agents find llms.txt and the MCP Server Card.
 * Token rel values need no quotes, and there must be none: LiteSpeed on
 * Hostinger sends the backslashes Apache needs to escape them in .htaccess.
 */
export const discoveryLinks = site => `<${site.canonical('/llms.txt')}>; rel=describedby, <${site.canonical('/.well-known/mcp/server-card.json')}>; rel=service-desc`;

/**
 * Apache configuration for the new site. `gone` lists old addresses that never
 * had parish content: they answer 410 so search engines drop them sooner than a 404.
 */
export function htaccess(site, redirects, gone = []) {
  const { base } = site;
  const headers = securityHeaders(site).map(([name, value]) => `Header always set ${name} "${value}"`).join('\n');
  const caching = CACHE_RULES.map(([extensions, value]) => `<FilesMatch "\\.(${extensions})$">\nHeader set Cache-Control "${value}"\n</FilesMatch>`).join('\n');
  const documents = site.documentDelivery === 'direct'
    ? '<FilesMatch "\\.(pdf|doc)$">\nHeader set X-Robots-Tag "noindex, nofollow"\n</FilesMatch>\n'
    : '';
  const rules = [
    ...gone.map(path => `RewriteRule ^${regexEscape(path.slice(1))}/?$ - [G,L]`),
    ...withoutRoot(redirects).map(({ from, to }) => `RewriteRule ^${regexEscape(from.slice(1))}/?$ ${base}${to} [R=301,L,NE]`)
  ].join('\n');
  // One host and one address per page: www. moves to the bare domain and
  // index.html to the directory, so search engines see a single URL.
  const canonicalHost = [
    'RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]',
    'RewriteRule ^ https://%1%{REQUEST_URI} [R=301,L,NE]',
    'RewriteCond %{THE_REQUEST} \\s/+(?:[^\\s?]*/)?index\\.html(?:[\\s?]|$) [NC]',
    `RewriteRule ^(.*/)?index\\.html$ ${base}/$1 [R=301,L,NE]`
  ].join('\n');
  // Agent access (docs/AGENT_ACCESS.md). A public page requested with
  // Accept: text/markdown goes to the PHP responder, which compares q-values
  // and answers with the prebuilt Markdown sibling or the same HTML page.
  const agents = [
    'RewriteRule ^mcp/server-card$ .well-known/mcp/server-card.json [L]',
    'RewriteCond %{HTTP_ACCEPT} text/markdown [NC]',
    `RewriteRule ^(?:(?:${SITE_LANGUAGES.join('|')})/(?:[a-z0-9-]+/)*(?:[a-z0-9-]+\\.html)?)?$ mcp/representation.php [L]`
  ].join('\n');
  const discovery = [
    `Header always set Link "${discoveryLinks(site)}"`,
    '<FilesMatch "\\.(html|md)$">\nHeader always merge Vary "Accept"\n</FilesMatch>',
    // RFC 7763 requires a charset for text/markdown, and llms.txt is not ASCII.
    // LiteSpeed ignores AddCharset, so the whole type is set with mod_headers.
    '<FilesMatch "\\.md$">\nHeader set Content-Type "text/markdown; charset=utf-8"\n</FilesMatch>',
    '<FilesMatch "\\.txt$">\nHeader set Content-Type "text/plain; charset=utf-8"\n</FilesMatch>'
  ].join('\n');
  return `Options -Indexes -MultiViews\nAddType text/markdown .md\n<IfModule mod_setenvif.c>\nSetEnvIfNoCase Host "\\.hostingersite\\.com$" preview_site\n</IfModule>\n<IfModule mod_headers.c>\n${headers}\nHeader always set X-Robots-Tag "noindex, nofollow" env=preview_site\n${caching}\n${documents}${discovery}\n</IfModule>\n\n<IfModule mod_rewrite.c>\nRewriteEngine On\nRewriteRule (^|/)\\.git(?:/|$) - [F,L,NC]\n${canonicalHost}\n${rules}\n${agents}\n</IfModule>\nErrorDocument 404 ${base}/404.html\nErrorDocument 410 ${base}/404.html\n`;
}

/**
 * Redirects to install on bukiski-hram.org once the new site is live on the
 * production address. Paths of the .org site are preserved by the new site, so
 * every request moves to the same path there. Left alone is what this site
 * still takes from .org: the schedule feed (/data/), the assistant
 * (/integrations/), the calendar PDF and shared files (/assets/), /mcp/.
 */
export function orgDomainHtaccess(site) {
  const target = site.productionOrigin;
  if (new URL(target).hostname === 'bukiski-hram.org') throw new Error('The .org redirect file is only for a site whose production address is not bukiski-hram.org');
  return [
    '# Install ONLY on bukiski-hram.org, after the new site is live and checked.',
    `# Generated by scripts/build.mjs from content/settings.json (origin: ${target}).`,
    'RewriteEngine On',
    '# Whole-domain switch: some .org pages have no counterpart yet, see docs/REDIRECTS-TO-NET.md in bukiski-hram-org.',
    '# Keep what the .net site still uses from .org: schedule feed, assistant, calendar PDF (see docs/DEPLOYMENT.md).',
    'RewriteCond %{REQUEST_URI} !^/(?:data|integrations|assets|mcp|\\.well-known)/',
    `RewriteRule ^(.*)$ ${target}/$1 [R=301,L,NE]`,
    ''
  ].join('\n');
}

/** Cloudflare Pages / Netlify style headers. */
export function headersFile(site) {
  const security = securityHeaders(site).map(([name, value]) => `  ${name}: ${value}`).join('\n');
  return `/*\n${security}\n  Link: ${discoveryLinks(site)}\n\n${site.base}/*.html\n  Cache-Control: no-cache\n\n${site.base}/assets/data/*\n  Cache-Control: no-cache\n`;
}

export function redirectsFile(site, redirects) {
  const { base } = site;
  return `${withoutRoot(redirects).map(({ from, to }) => `${base}${from} ${base}${to} 301\n${base}${from}/ ${base}${to} 301`).join('\n')}\n`;
}

export function scheduleCalendar(site, lang) {
  const t = site.locales[lang];
  return icsCalendar({
    events: site.schedule.events.map(event => ({ id: event.id, start: event.start, title: event.title[lang], subtitle: event.subtitle[lang] || '' })),
    lang,
    name: t.name,
    location: site.settings.address,
    note: t.calendarNote,
    stamp: site.schedule.sourceUpdatedAt,
    uidDomain: new URL(site.productionOrigin).hostname
  });
}

export function contactCard(site) {
  const { legalName, phone, addressParts } = site.settings;
  const escape = value => String(value).replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;');
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${escape(legalName)}`,
    `ORG:${escape(legalName)}`,
    `TEL;TYPE=WORK,VOICE:${phone}`,
    `ADR;TYPE=WORK:;;${escape(addressParts.street)};${escape(addressParts.locality)};;${escape(addressParts.postalCode)};${escape(addressParts.country)}`,
    `URL:${site.canonical('/')}`,
    'END:VCARD',
    ''
  ].join('\r\n');
}

/** Full article text for the optional in-browser search. Loaded only on request. */
export function searchIndex(catalog) {
  return catalog.articlesFor('ru').map(entry => ({
    u: entry.target,
    l: entry.language,
    x: entry.page.text.replace(/\s+/g, ' ').trim()
  }));
}

export function migrationCSV(inventory) {
  const cell = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const fields = Object.keys(inventory[0]);
  return `\uFEFF${fields.join(',')}\n${inventory.map(row => fields.map(field => cell(row[field])).join(',')).join('\n')}`;
}
