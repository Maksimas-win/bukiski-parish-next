// Public, read-only access for AI agents: Markdown siblings of the published
// pages, llms.txt, the catalog read by the MCP endpoint and its Server Card.
// Everything is derived from the HTML this build has just written, so the
// representations cannot drift from the pages. See docs/AGENT_ACCESS.md.

/** Usage preference declared in robots.txt (https://contentsignals.org/). */
export const CONTENT_SIGNAL = 'search=yes, ai-train=no';

export const MCP_NAME = 'net.bukiski-hram/parish';
export const MCP_VERSION = '1.0.0';
/** Must match PARISH_MCP_PROTOCOLS in server/mcp/protocol.php. */
export const MCP_PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26'];

/** Site-relative page route -> its Markdown sibling. */
export function markdownPath(routePath) {
  if (routePath.endsWith('/')) return `${routePath}index.md`;
  if (routePath.endsWith('.html')) return routePath.replace(/\.html$/, '.md');
  throw new Error(`No Markdown representation for ${routePath}`);
}

// --- HTML -> Markdown --------------------------------------------------------

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
/** Interactive or decorative subtrees that carry no readable content. */
const SKIP = new Set(['script', 'style', 'noscript', 'template', 'svg', 'form', 'button', 'dialog', 'nav', 'select', 'textarea', 'iframe', 'object', 'canvas', 'video', 'audio', 'picture', 'img']);
const BLOCK = new Set(['p', 'div', 'section', 'article', 'header', 'footer', 'main', 'aside', 'figure', 'figcaption', 'address', 'details', 'summary', 'table', 'ul', 'ol', 'dl', 'fieldset', 'legend']);
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', middot: '·', mdash: '—', ndash: '–', hellip: '…', laquo: '«', raquo: '»', thinsp: ' ', shy: '' };

const decode = text => text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, name) => {
  if (name[0] === '#') return String.fromCodePoint(name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1)));
  return ENTITIES[name.toLowerCase()] ?? match;
});

function parseAttributes(source) {
  const attributes = {};
  for (const match of source.matchAll(/([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    attributes[match[1].toLowerCase()] = decode(match[2] ?? match[3] ?? match[4] ?? '');
  }
  return attributes;
}

/** A forgiving tree builder for the well-formed HTML produced by this build. */
function parse(markup) {
  const root = { tag: '#root', attributes: {}, children: [] };
  const stack = [root];
  const pattern = /<!--[\s\S]*?-->|<\/([a-zA-Z][\w-]*)\s*>|<([a-zA-Z][\w-]*)((?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*(\/?)>|([^<]+)|</g;
  for (const match of markup.matchAll(pattern)) {
    const [token, closing, opening, attributeSource, selfClosing, text] = match;
    const parent = stack.at(-1);
    if (text !== undefined || token === '<') {
      parent.children.push({ text: decode(text ?? token) });
    } else if (opening) {
      const node = { tag: opening.toLowerCase(), attributes: parseAttributes(attributeSource || ''), children: [] };
      parent.children.push(node);
      if (!VOID.has(node.tag) && !selfClosing) stack.push(node);
    } else if (closing) {
      const tag = closing.toLowerCase();
      const index = stack.findLastIndex(node => node.tag === tag);
      if (index > 0) stack.length = index;
    }
  }
  return root;
}

const isHidden = node => 'hidden' in node.attributes
  || node.attributes['aria-hidden'] === 'true'
  || /(?:^|\s)(?:visually-hidden|skip-link)(?:\s|$)/.test(node.attributes.class || '');

const escapeText = text => text.replace(/([\\`*_[\]<>])/g, '\\$1');
/** Private-use placeholder for list indentation (see `li` below). */
const INDENT = '';

function absoluteLink(href, base) {
  if (!href || href.startsWith('#')) return null;
  try {
    const url = new URL(href, base);
    return ['https:', 'http:', 'tel:', 'mailto:'].includes(url.protocol) ? url.href.replace(/[()]/g, char => (char === '(' ? '%28' : '%29')) : null;
  } catch {
    return null;
  }
}

function render(node, context) {
  if ('text' in node) return escapeText(node.text.replace(/\s+/g, ' '));
  if (SKIP.has(node.tag) || isHidden(node)) return '';
  const { tag } = node;
  const inner = (childContext = context) => node.children.map(child => render(child, childContext)).join('');
  // Headings inside list items (service rows, cards) become bold lines.
  if (/^h[1-6]$/.test(tag)) return context.inItem ? `\n**${inner().trim()}**\n` : `\n\n${'#'.repeat(Number(tag[1]))} ${inner().trim()}\n\n`;
  if (tag === 'a') {
    const text = inner().trim();
    const href = absoluteLink(node.attributes.href, context.base);
    return href && text ? `[${text}](${href})` : text;
  }
  if (tag === 'br') return '\n';
  if (tag === 'hr') return '\n\n---\n\n';
  if (tag === 'ul' || tag === 'ol') return `\n\n${inner({ ...context, list: tag, index: 0 }).trim()}\n\n`;
  if (tag === 'li') {
    const marker = context.list === 'ol' ? `${++context.index}.` : '-';
    // Continuation lines are indented under the marker, so nested lists stay
    // nested. INDENT survives the whitespace clean-up and becomes spaces at the end.
    const lines = inner({ ...context, list: null, inItem: true }).split('\n').map(line => line.trim()).filter(Boolean);
    return `\n${marker} ${lines.join(`\n${INDENT.repeat(marker.length + 1)}`)}`;
  }
  if (tag === 'dt') return `\n\n**${inner().trim()}**`;
  if (tag === 'dd') return `\n${inner().trim()}`;
  if (tag === 'strong' || tag === 'b') {
    const text = inner().trim();
    return text ? `**${text}**` : '';
  }
  if (tag === 'em' || tag === 'i') {
    const text = inner().trim();
    return text ? `*${text}*` : '';
  }
  if (tag === 'blockquote') return `\n\n${inner().trim().split('\n').map(line => `> ${line}`).join('\n')}\n\n`;
  if (tag === 'tr') return `\n| ${node.children.filter(child => child.tag === 'td' || child.tag === 'th').map(cell => render(cell, context).trim().replace(/\|/g, '\\|')).join(' | ')} |`;
  if (tag === 'td' || tag === 'th') return inner();
  if (BLOCK.has(tag) || tag === 'tbody' || tag === 'thead') return `\n\n${inner().trim()}\n\n`;
  return inner();
}

/** Readable Markdown for an HTML fragment; links become absolute against `base`. */
export function htmlToMarkdown(markup, base) {
  return render(parse(markup), { base })
    // Inline elements that the layout separates with CSS keep a space in text.
    .replace(/([\p{L}\p{N}.,:;)])\[(?=[^\]\n]*\]\()/gu, '$1 [')
    .replace(/(\S) {2,}/g, '$1 ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .replaceAll(INDENT, ' ');
}

/**
 * The Markdown representation of one published page: its <main> content,
 * headed by the page title, canonical address and language.
 */
export function pageMarkdown(site, { html: document, canonicalPath, lang }, footerLinks) {
  const main = document.match(/<main\b[^>]*>([\s\S]*)<\/main>/);
  if (!main) throw new Error(`Missing <main> in ${canonicalPath}`);
  const url = site.canonical(canonicalPath);
  const titleMatch = main[1].match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/);
  const title = titleMatch ? htmlToMarkdown(titleMatch[1], url).replace(/\s+/g, ' ') : decode(document.match(/<title>([^<]*)<\/title>/)[1]);
  const body = htmlToMarkdown(titleMatch ? main[1].replace(titleMatch[0], '') : main[1], url);
  const description = document.match(/<meta name="description" content="([^"]*)"/)?.[1];
  const markdown = [
    `# ${title}`,
    description ? `> ${escapeText(decode(description))}` : null,
    `Source: ${url}\nLanguage: ${lang}`,
    body,
    `---\n\n${footerLinks.map(link => `[${link.label}](${site.canonical(link.path)})`).join(' · ')}\n`
  ].filter(Boolean).join('\n\n');
  return { title: title.replace(/\\(.)/g, '$1'), markdown };
}

/** Links appended to every Markdown page, in the page's interface language. */
export function footerLinks(site, uiLocale) {
  const t = site.locales[uiLocale] || site.locales.en;
  const lang = site.locales[uiLocale] ? uiLocale : 'en';
  return ['about', 'schedule', 'contacts', 'privacy'].map(id => ({ label: t[id === 'schedule' ? 'allServices' : id], path: site.route(lang, id) }));
}

// --- Discovery files ---------------------------------------------------------

/** llms.txt: what the site is, where its key pages are and how agents may use them. */
export function llmsTxt(site, resources) {
  const { settings } = site;
  const md = path => site.canonical(markdownPath(path));
  const t = site.locales.en;
  const sections = site.languages.map(lang => {
    const local = site.locales[lang];
    const pages = [['home', local.home], ['about', local.about], ['schedule', local.allServices], ['contacts', local.contacts], ['sacraments', local.sacraments], ['history', local.history], ['library', local.library], ['privacy', local.privacy]];
    return `## ${local.name} (${lang.toUpperCase()})\n\n${pages.map(([id, label]) => `- [${label}](${site.canonical(site.route(lang, id))}): Markdown ${md(site.route(lang, id))}`).join('\n')}`;
  });
  const articles = resources.filter(resource => /\/library\/[^/]+\.md$/.test(resource.path)).length;
  return `# ${t.name}, Bukiškis — Orthodox parish website

> Official website of the Orthodox parish of the Nativity of Christ (${settings.legalName}) in Bukiškis, Vilnius district, Lithuania. Pages are published in Russian, Lithuanian, English, Polish, German and Ukrainian.

- Address: ${settings.address}
- Telephone: ${settings.phoneDisplay}
- Service times use the Europe/Vilnius time zone. Read the current schedule and its update time; do not infer feast-day services from the regular Sunday Liturgy.
- The library holds ${articles} published articles; most are in Russian, as originally written.

${sections.join('\n\n')}

## Machine-readable access

- Every public page has a Markdown sibling: replace .html with .md, or request the page with \`Accept: text/markdown\`. The home page is ${md('/ru/')}.
- [Service schedule (JSON)](${site.canonical('/data/assistant-services.json')})
- [Service schedule (iCalendar, Russian)](${site.canonical('/assets/schedule-ru.ics')})
- [Public parish data for apps (JSON)](${site.canonical('/api/v1/bootstrap.json')})
- [MCP Server Card](${site.canonical('/.well-known/mcp/server-card.json')}); MCP Streamable HTTP endpoint: ${site.canonical('/mcp/')}
- [Sitemap](${site.canonical('/sitemap.xml')})

The MCP endpoint and the in-page WebMCP tools only read published information. They do not submit prayer notes, send messages, accept donations or change any data.

Content signals: ${CONTENT_SIGNAL} (see robots.txt). This states a usage preference; it is not an access-control mechanism.
`;
}

/** The catalog of public Markdown resources that server/mcp/protocol.php may read. */
export function mcpCatalog(resources) {
  if (resources.length > 500) throw new Error('The MCP catalog is limited to 500 resources');
  return `${JSON.stringify({ resources })}\n`;
}

/** MCP Server Card (SEP-1649 / ext-server-card) describing the real endpoint. */
export function serverCard(site) {
  const endpoint = site.canonical('/mcp/');
  return `${JSON.stringify({
    $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    name: MCP_NAME,
    version: MCP_VERSION,
    title: 'Bukiškis parish public information',
    description: 'Read the published contacts, service schedule and public pages of the Orthodox parish of the Nativity of Christ in Bukiškis, Lithuania, as Markdown.',
    websiteUrl: site.canonical('/ru/'),
    remotes: [{ type: 'streamable-http', url: endpoint, supportedProtocolVersions: MCP_PROTOCOLS }],
    serverInfo: { name: MCP_NAME, version: MCP_VERSION },
    protocolVersion: MCP_PROTOCOLS[0],
    endpoint,
    capabilities: { tools: {}, resources: {} },
    _meta: { 'net.bukiski-hram/access': { public: true, readOnly: true, authenticationRequired: false } }
  }, null, 2)}\n`;
}
