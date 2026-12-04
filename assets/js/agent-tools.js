// WebMCP: offers in-browser AI agents two read-only tools that return the
// published parish contacts and service schedule as Markdown. Tools are
// registered on page load only when the browser provides a native model
// context (navigator.modelContext, or document.modelContext in newer drafts);
// otherwise nothing happens. No polyfill pretends to offer the capability.
// The tools read fixed same-origin files, send no cookies and change nothing.
// See docs/AGENT_ACCESS.md.

export const LANGUAGES = ['ru', 'lt', 'en', 'pl', 'de', 'uk'];

export const TOOLS = [
  {
    name: 'get_parish_info',
    page: 'contacts',
    description: 'Read the public contact details, address, directions and visiting information of the Orthodox parish of the Nativity of Christ in Bukiškis, Lithuania.'
  },
  {
    name: 'get_service_schedule',
    page: 'schedule',
    description: 'Read the published service schedule of the Orthodox parish of the Nativity of Christ in Bukiškis, with its update time. All times are in Europe/Vilnius.'
  }
];

const INPUT_SCHEMA = {
  type: 'object',
  properties: {
    language: { type: 'string', enum: LANGUAGES, description: 'Language of the published parish page. Defaults to the language of the current page.' }
  },
  additionalProperties: false
};

/**
 * Tool definitions for registerTool(). `root` is the site prefix ending in "/"
 * (data-root on <body>); `request` performs the same-origin fetch.
 */
export function createTools({ root, pageLanguage, request }) {
  const fallback = LANGUAGES.includes(pageLanguage) ? pageLanguage : 'ru';
  return TOOLS.map(spec => ({
    name: spec.name,
    description: spec.description,
    inputSchema: INPUT_SCHEMA,
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    async execute(input = {}) {
      if (!input || typeof input !== 'object' || Array.isArray(input)
        || Object.keys(input).some(key => key !== 'language')
        || (input.language !== undefined && !LANGUAGES.includes(input.language))) {
        throw new Error(`Invalid input; "language" must be one of: ${LANGUAGES.join(', ')}.`);
      }
      const response = await request(`${root}${input.language || fallback}/${spec.page}.md`);
      if (!response.ok || !(response.headers.get('content-type') || '').includes('text/markdown')) {
        throw new Error('The published parish information is temporarily unavailable.');
      }
      return { content: [{ type: 'text', text: await response.text() }] };
    }
  }));
}

/** Registers every tool with each distinct native model context; returns the number registered. */
export function registerTools(contexts, tools) {
  let registered = 0;
  for (const context of new Set(contexts.filter(candidate => candidate && typeof candidate.registerTool === 'function'))) {
    for (const tool of tools) {
      try {
        const result = context.registerTool(tool);
        if (result && typeof result.catch === 'function') result.catch(() => {});
        registered += 1;
      } catch {
        // Optional browser feature: ordinary navigation stays available.
      }
    }
  }
  return registered;
}

if (typeof document !== 'undefined' && typeof navigator !== 'undefined') {
  const root = document.body?.dataset.root || '/';
  if (root.startsWith('/') && !root.startsWith('//')) {
    registerTools([navigator.modelContext, document.modelContext], createTools({
      root,
      pageLanguage: document.documentElement.lang,
      request: path => fetch(path, { headers: { Accept: 'text/markdown' }, credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(10000) })
    }));
  }
}
