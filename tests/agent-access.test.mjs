// Public access for AI agents: Markdown siblings, llms.txt, discovery headers,
// structured data, WebMCP registration and the MCP catalog and Server Card.
// Run `npm run build` first (`npm run check` does both). See docs/AGENT_ACCESS.md.

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { htmlToMarkdown, markdownPath, CONTENT_SIGNAL, MCP_NAME, MCP_PROTOCOLS } from '../scripts/lib/agents.mjs';
import { createTools, registerTools, LANGUAGES, TOOLS } from '../assets/js/agent-tools.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = path => readFile(resolve(root, path), 'utf8');
const readJSON = async path => JSON.parse(await read(path));
const exists = async path => (await stat(resolve(root, path))).isFile();

const info = await readJSON('dist/build-info.json');
const settings = await readJSON('content/settings.json');
const locales = await readJSON('content/locales.json');
const base = info.basePath;
const origin = new URL((await read('dist/sitemap.xml')).match(/<loc>([^<]+)<\/loc>/)[1]).origin;
const jsonld = html => JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];

test('Markdown conversion keeps readable structure and drops controls and hidden text', () => {
  const markdown = htmlToMarkdown(`
    <header><h2>Раздел</h2><p>Текст с <a href="/ru/schedule.html">расписанием</a> и *звёздочкой*.</p></header>
    <button>Нажать</button><svg><text>icon</text></svg><p hidden>скрыто</p>
    <a href="https://example.org/x">Внешняя<span class="visually-hidden"> (внешний сайт)</span></a>
    <ol><li><h3>08:00 Литургия</h3><p>Неделя</p><ul><li>Чтение</li></ul></li><li>Вторая</li></ol>
    <dl><div><dt>Телефон</dt><dd><a href="tel:+37063693506">+370 636 93506</a></dd></div></dl>`, 'https://bukiski-hram.net/ru/');
  assert.match(markdown, /^## Раздел$/m);
  assert.match(markdown, /\[расписанием\]\(https:\/\/bukiski-hram\.net\/ru\/schedule\.html\)/);
  assert.match(markdown, /\\\*звёздочкой\\\*/);
  assert.match(markdown, /\[Внешняя\]\(https:\/\/example\.org\/x\)/);
  assert.match(markdown, /^1\. \*\*08:00 Литургия\*\*\n {3}Неделя\n {3}- Чтение\n2\. Вторая$/m);
  assert.match(markdown, /\*\*Телефон\*\*\n\[\+370 636 93506\]\(tel:\+37063693506\)/);
  assert.doesNotMatch(markdown, /Нажать|icon|скрыто|внешний сайт/);
  assert.equal(markdownPath('/ru/'), '/ru/index.md');
  assert.equal(markdownPath('/ru/library/a-b.html'), '/ru/library/a-b.md');
  assert.throws(() => markdownPath('/podat-zapisku'));
});

test('Every page in the sitemap has a Markdown sibling, linked from its HTML and listed for MCP', async () => {
  const urls = [...(await read('dist/sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname.slice(base.length));
  const { resources } = await readJSON('dist/mcp/catalog.json');
  assert.equal(resources.length, urls.length);
  assert.equal(info.markdownPages, urls.length);
  const byPath = new Map(resources.map(resource => [resource.path, resource]));
  for (const path of urls) {
    const file = markdownPath(path).slice(1);
    const resource = byPath.get(file);
    assert.ok(resource, `${path}: catalog entry`);
    assert.equal(resource.uri, `${origin}${base}/${file}`);
    assert.equal(resource.mimeType, 'text/markdown');
    assert.match(resource.path, /^(?:ru|lt|en|pl|de|uk)\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.md$/, 'the PHP adapter accepts only these paths');
    const markdown = await read(`dist/${file}`);
    assert.match(markdown, new RegExp(`^# .+\\n\\n(?:> .+\\n\\n)?Source: ${origin}${base}${path.replaceAll('.', '\\.')}\\nLanguage: [a-z]{2}\\n`), path);
    assert.doesNotMatch(markdown, /<[a-z][^>]*>|&(?:amp|lt|gt|quot);|undefined|\[object Object\]/, `${path}: clean text`);
    const html = await read(`dist${path.endsWith('/') ? `${path}index.html` : path}`);
    assert.ok(html.includes(`<link rel="alternate" type="text/markdown" href="${base}/${file}">`), `${path}: alternate link`);
  }
  // The root serves the Russian home page; so does its Markdown.
  assert.equal(await read('dist/index.md'), await read('dist/ru/index.md'));
  assert.deepEqual(resources.find(resource => resource.path === 'ru/index.md').aliases, [`${base}/`]);
  // Schedule Markdown carries the same services as the page.
  const schedule = await read('dist/ru/schedule.md');
  assert.match(schedule, /\*\*\d{2}:\d{2} [^*]+\*\*/);
});

test('llms.txt summarises the parish and links pages and representations that exist', async () => {
  const llms = await read('dist/llms.txt');
  assert.match(llms, /^# .+\n\n> .+/);
  assert.ok(llms.includes(settings.address) && llms.includes(settings.phoneDisplay));
  assert.ok(llms.includes(`Content signals: ${CONTENT_SIGNAL}`));
  for (const lang of LANGUAGES) assert.ok(llms.includes(`${origin}${base}/${lang}/about.md`), lang);
  for (const link of llms.matchAll(new RegExp(`${origin.replaceAll('.', '\\.')}${base}(/[^)\\s;]*)`, 'g'))) {
    const path = link[1].replace(/[.,]$/, '');
    if (path === '/mcp/') continue; // POST endpoint, checked by the PHP tests
    const file = path.endsWith('/') ? `${path}index.html` : path;
    assert.ok(await exists(`dist${file}`), `llms.txt links a missing file: ${path}`);
  }
});

test('The host advertises discovery links and negotiates Markdown for public pages only', async () => {
  const file = await read('dist/.htaccess');
  assert.match(file, /^Options -Indexes -MultiViews$/m);
  assert.match(file, /^AddType text\/markdown \.md$/m);
  // LiteSpeed sends escaped quotes literally, so the Link value has none.
  const link = file.match(/^Header always set Link "(.*)"$/m)[1];
  assert.equal(link, `<${origin}${base}/llms.txt>; rel=describedby, <${origin}${base}/.well-known/mcp/server-card.json>; rel=service-desc`);
  assert.doesNotMatch(link, /["\\]/);
  assert.match(file, /<FilesMatch "\\\.\(html\|md\)\$">\nHeader always merge Vary "Accept"/);
  // LiteSpeed ignores AddCharset; the full type carries the charset.
  assert.doesNotMatch(file, /AddCharset/);
  assert.match(file, /<FilesMatch "\\\.md\$">\nHeader set Content-Type "text\/markdown; charset=utf-8"\n<\/FilesMatch>/);
  assert.match(file, /<FilesMatch "\\\.txt\$">\nHeader set Content-Type "text\/plain; charset=utf-8"\n<\/FilesMatch>/);
  const lines = file.split('\n');
  const rule = lines.findIndex(line => line.endsWith(' mcp/representation.php [L]'));
  assert.ok(rule > 0 && lines[rule - 1] === 'RewriteCond %{HTTP_ACCEPT} text/markdown [NC]');
  const pattern = new RegExp(lines[rule].match(/^RewriteRule (\S+) /)[1]);
  for (const path of ['', 'ru/', 'lt/schedule.html', 'ru/library/istoriya-o-hrame.html']) assert.ok(pattern.test(path), path);
  for (const path of ['mcp/representation.php', 'assets/css/site.css', 'archive/0557cae17a398e6b.html', 'llms.txt', 'ru/x.php']) assert.ok(!pattern.test(path), path);
  // Redirects and 410 answers run first, so old addresses still move permanently.
  assert.ok(lines.findIndex(line => / \[R=301,L,NE\]$/.test(line) && !line.includes('index\\.html')) < rule);
});

test('Structured data names the parish organisation, its church, the site and each page', async () => {
  const home = jsonld(await read('dist/index.html'));
  const types = home.map(node => node['@type']);
  assert.deepEqual(types, ['Organization', 'Church', 'WebSite', 'WebPage', 'ImageObject']);
  const organization = home[0];
  assert.equal(organization.legalName, settings.legalName);
  assert.equal(organization.telephone, settings.phone);
  assert.equal(organization.address.postalCode, settings.addressParts.postalCode);
  assert.equal(organization.identifier.value, settings.organizationCode);
  assert.deepEqual(organization.sameAs, settings.social.map(item => item.url));
  assert.equal(organization.location['@id'], home[1]['@id']);
  assert.match(organization.logo.url, /^https:\/\/.+\/assets\/img\/logo-256\.webp$/);
  assert.equal(home[2].publisher['@id'], organization['@id']);
  assert.equal(home[3].isPartOf['@id'], home[2]['@id']);
  const about = jsonld(await read('dist/en/about.html'));
  assert.deepEqual(about.map(node => node['@type']), ['Organization', 'Church', 'AboutPage', 'BreadcrumbList']);
  assert.deepEqual(jsonld(await read('dist/ru/contacts.html')).map(node => node['@type']), ['Organization', 'Church', 'ContactPage', 'BreadcrumbList']);
  assert.ok(jsonld(await read('dist/ru/sacraments.html')).some(node => node['@type'] === 'Service' && node.provider['@id'] === organization['@id']));
  const article = jsonld(await read('dist/ru/library/istoriya-o-hrame.html')).find(node => node['@type'] === 'Article');
  assert.equal(article.publisher['@id'], organization['@id'], 'articles are published by the parish organisation');
});

test('The About page exists in every language and every page links it from the footer', async () => {
  for (const lang of Object.keys(locales)) {
    const t = locales[lang];
    const about = await read(`dist/${lang}/about.html`);
    assert.ok(about.includes(`<h1>${t.about}</h1>`), lang);
    assert.ok(about.includes(settings.legalName) && about.includes(settings.organizationCode), lang);
    for (const page of ['', 'schedule.html', 'contacts.html']) {
      const html = await read(`dist/${lang}/${page || 'index.html'}`);
      assert.ok(html.includes(`<li><a class="link" href="${base}/${lang}/about.html">${t.about}</a>`), `${lang}/${page}: footer link`);
    }
  }
});

test('The MCP Server Card describes the real endpoint and its read-only capabilities', async () => {
  const card = await readJSON('dist/.well-known/mcp/server-card.json');
  assert.equal(card.name, MCP_NAME);
  assert.equal(card.remotes[0].type, 'streamable-http');
  assert.equal(card.remotes[0].url, `${origin}${base}/mcp/`);
  assert.equal(card.endpoint, card.remotes[0].url);
  assert.deepEqual(card.remotes[0].supportedProtocolVersions, MCP_PROTOCOLS);
  assert.deepEqual(Object.keys(card.capabilities).sort(), ['resources', 'tools']);
  for (const file of ['index.php', 'protocol.php', 'representation.php', '.htaccess', 'catalog.json']) assert.ok(await exists(`dist/mcp/${file}`), file);
  const protocol = await read('server/mcp/protocol.php');
  assert.ok(protocol.includes(`const PARISH_MCP_NAME = '${MCP_NAME}';`));
  assert.ok(protocol.includes(`const PARISH_MCP_PROTOCOLS = [${MCP_PROTOCOLS.map(version => `'${version}'`).join(', ')}];`));
  assert.ok(protocol.includes(`const PARISH_LANGUAGES = [${LANGUAGES.map(lang => `'${lang}'`).join(', ')}];`));
  assert.ok(protocol.includes(`const PARISH_ORIGIN = '${settings.origin}';`));
  // Only reads: no outgoing requests, file writes, mail or shell access.
  for (const name of ['index.php', 'protocol.php', 'representation.php']) {
    assert.doesNotMatch(await read(`server/mcp/${name}`), /curl_|fsockopen|file_put_contents|fopen\(|mail\(|exec\(|shell_exec|system\(|passthru|eval\(|\$_GET|\$_COOKIE|\$_SESSION/, name);
  }
});

test('WebMCP registers both read-only tools once per native context and validates input', async () => {
  const registered = [];
  const context = { registerTool: tool => { registered.push(tool); } };
  const requests = [];
  const tools = createTools({
    root: '/preview/',
    pageLanguage: 'lt',
    request: async path => {
      requests.push(path);
      return { ok: true, headers: { get: () => 'text/markdown; charset=utf-8' }, text: async () => `# ${path}` };
    }
  });
  // The same object exposed under two names is used once; objects without the API are ignored.
  assert.equal(registerTools([context, context, undefined, {}], tools), TOOLS.length);
  assert.deepEqual(registered.map(tool => tool.name), ['get_parish_info', 'get_service_schedule']);
  for (const tool of registered) {
    assert.equal(tool.annotations.readOnlyHint, true);
    assert.deepEqual(tool.inputSchema.properties.language.enum, LANGUAGES);
    assert.equal(typeof tool.execute, 'function');
  }
  assert.deepEqual(await registered[0].execute({}), { content: [{ type: 'text', text: '# /preview/lt/contacts.md' }] });
  await registered[1].execute({ language: 'uk' });
  assert.deepEqual(requests, ['/preview/lt/contacts.md', '/preview/uk/schedule.md']);
  await assert.rejects(registered[0].execute({ language: 'fr' }), /language/);
  await assert.rejects(registered[0].execute({ url: 'https://example.org' }), /language/);
  // A failing registration never breaks the page.
  assert.equal(registerTools([{ registerTool: () => { throw new Error('duplicate'); } }], tools), 0);
  const html = createTools({ root: '/', pageLanguage: 'ru', request: async () => ({ ok: true, headers: { get: () => 'text/html' }, text: async () => '' }) });
  await assert.rejects(html[0].execute({}), /unavailable/);
});
