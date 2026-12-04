# Доступ для ИИ-агентов

Сайт отдаёт поисковым системам и ИИ-агентам те же публичные сведения, что видит посетитель: контакты, расписание, страницы прихода. Агент получает их в удобном для него виде. Ничего нового не публикуется: Markdown, `llms.txt`, каталог MCP и ответы инструментов собираются из уже построенных страниц при каждой сборке.

Всё доступно только для чтения. Записей, форм, учётных записей и персональных данных здесь нет. Записки, Google Analytics и помощник сайта к этому механизму не относятся.

## Что публикуется

| Адрес | Что это | Где собирается |
|---|---|---|
| `/robots.txt` | `Content-Signal: search=yes, ai-train=no`: разрешены поиск и ответы со ссылкой, обучение моделей не разрешено | `scripts/lib/outputs.mjs` (`robots`) |
| `/llms.txt` | Краткое описание прихода и список страниц на шести языках со ссылками на HTML и Markdown | `scripts/lib/agents.mjs` (`llmsTxt`) |
| `/{язык}/…/*.md`, `/{язык}/index.md` | Markdown-копия каждой страницы из sitemap: заголовок, описание, адрес источника, основной текст, ссылки подвала | `agents.mjs` (`pageMarkdown`) |
| `<link rel="alternate" type="text/markdown">` | Ссылка на Markdown-копию в `<head>` каждой индексируемой страницы | `scripts/lib/layout.mjs` |
| HTTP `Link` | `rel=describedby` → `/llms.txt`, `rel=service-desc` → карточка MCP-сервера (RFC 8288). Значения без кавычек: LiteSpeed на Hostinger отдаёт экранированные кавычки вместе с обратными слэшами | `.htaccess` и `_headers` |
| `Accept: text/markdown` | Тот же адрес страницы отдаёт Markdown, если клиент предпочитает его HTML (сравниваются q-значения) | `server/mcp/representation.php` |
| `/.well-known/mcp/server-card.json` | Карточка MCP-сервера: имя, версия, адрес, версии протокола, возможности | `agents.mjs` (`serverCard`) |
| `/mcp/` | MCP-сервер (Streamable HTTP без сессий, ответы JSON): инструменты `get_parish_info`, `get_service_schedule`, ресурсы — Markdown-страницы | `server/mcp/` → `dist/mcp/` |
| WebMCP | Те же два инструмента регистрируются в браузере через `navigator.modelContext.registerTool()` (и `document.modelContext`, если он есть) | `assets/js/agent-tools.js` |
| JSON-LD | `Organization` (юридическое лицо прихода) ↔ `Church` (здание), `WebSite`, `WebPage`/`AboutPage`/`ContactPage`/`CollectionPage`, `ImageObject`, `BreadcrumbList`, `Service`, `Article` | `scripts/lib/structured-data.mjs` |
| `/{язык}/about.html` | Страница «О приходе» со ссылкой из подвала каждой страницы | `scripts/lib/pages/parish.mjs` (`aboutPage`), тексты в `content/locales.json` |

`Content-Signal` выражает пожелание прихода и ничего технически не блокирует. Поисковые и ИИ-боты, как и прежде, допускаются `Allow: /`. На тестовой копии (GitHub Pages, `*.hostingersite.com`) индексация по-прежнему закрыта.

## Как это устроено

**Сборка.** `npm run build` строит HTML, затем `writeAgentResources()` в `scripts/build.mjs`:

1. для каждой страницы из sitemap пишет Markdown-файл рядом с HTML (`index.html` → `index.md`, `schedule.html` → `schedule.md`; главная `/` — копия `/ru/index.md`);
2. пишет `llms.txt`;
3. копирует `server/mcp/` в `dist/mcp/` и кладёт рядом `catalog.json` — список ресурсов (адрес, язык, файл, не больше 500);
4. пишет карточку сервера в `.well-known/mcp/server-card.json`.

Markdown получается из готового HTML собственным разборщиком в `agents.mjs`, без npm-пакетов. Навигация, формы, кнопки, скрипты, изображения и скрытые элементы пропускаются, ссылки становятся абсолютными.

**Согласование формата.** Правило в `.htaccess` направляет запрос страницы в `mcp/representation.php`, только если в `Accept` упомянут `text/markdown`. Браузеры его не присылают, поэтому получают статический HTML как раньше. Скрипт отдаёт Markdown, если его q-значение не ниже, чем у `text/html`, иначе отдаёт HTML-файл. Если не подходит ни один формат, ответ — `406`, если адреса нет — `404`. Ответы помечены `Vary: Accept` и `Cache-Control: private`, чтобы CDN не отдал Markdown браузеру.

**Кодировка.** Статические `.md` и `.txt` отдаются с `charset=utf-8` (для `text/markdown` его требует RFC 7763). LiteSpeed не выполняет `AddCharset`, поэтому тип целиком задаётся через `Header set Content-Type` в `.htaccess`.

**MCP-сервер** (`server/mcp/protocol.php`, `index.php`) читает только файлы из `catalog.json`. Перед чтением он проверяет путь через `realpath` внутри каталога сайта и ограничивает размер файла 1 МБ. Принимаются только `POST` с `Content-Type: application/json`, `Accept` с `application/json` и известной версией `MCP-Protocol-Version`. Запросы с чужим заголовком `Origin` отклоняются. Сервер не хранит состояние, не пишет файлы и не обращается к сети.

**WebMCP** (`agent-tools.js`) читает Markdown-страницы своего сайта: без cookies, без переадресаций, с тайм-аутом 10 секунд. Если браузер не поддерживает `modelContext`, скрипт ничего не делает. Полифиллов и сторонних запросов нет.

## Проверки

- `tests/agent-access.test.mjs`: разборщик Markdown; у каждого адреса из sitemap есть `.md`, запись в каталоге и `<link rel="alternate">`; ссылки `llms.txt` существуют; правила `.htaccess` стоят в нужном порядке; типы JSON-LD; страница «О приходе» и ссылка на неё на всех языках; карточка сервера совпадает с константами PHP; регистрация WebMCP.
- `tests/mcp-php.test.mjs`: настоящий HTTP через встроенный сервер PHP (`php -S` с `tests/fixtures/php-router.php`, который повторяет правила `.htaccess`). Проверяет инициализацию, инструменты, ресурсы, отказы и согласование формата по q-значениям. Если PHP не установлен, тест пропускается. На CI (Ubuntu) PHP есть.
- `tests/client.test.mjs`: `agent-tools.js` в списке модулей с сетевыми запросами; запросы без cookies, без переадресаций, без адресов других сайтов.

## После публикации

Проверка рабочего сайта (PowerShell: `curl.exe`):

```sh
curl -sI https://bukiski-hram.net/ru/ | grep -i '^link'
curl -s https://bukiski-hram.net/robots.txt
curl -s https://bukiski-hram.net/llms.txt | head
curl -s -H 'Accept: text/markdown' https://bukiski-hram.net/ru/schedule.html | head
curl -sI -H 'Accept: text/markdown' https://bukiski-hram.net/ru/schedule.html | grep -iE '^(content-type|vary|cache-control)'
curl -sI https://bukiski-hram.net/ru/schedule.html | grep -i '^content-type'   # должен остаться text/html
curl -s https://bukiski-hram.net/.well-known/mcp/server-card.json
curl -s -X POST https://bukiski-hram.net/mcp/ -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_service_schedule","arguments":{"language":"en"}}}'
```

Если CDN Hostinger продолжает отдавать старые `robots.txt`, `.htaccess`-заголовки или страницы, очистите кэш CDN в hPanel. Если браузер когда-нибудь получит Markdown вместо HTML, сначала очистите кэш CDN, затем откатите изменение.

## Откат

Всё добавлено одним изменением в `main`. Откат — `git revert` этого коммита в `main`, после чего `production.yml` опубликует сайт без этих файлов. Ручных действий на хостинге не требуется. Отключить только согласование формата можно, удалив два правила `RewriteCond %{HTTP_ACCEPT} text/markdown` / `RewriteRule … mcp/representation.php` в `htaccess()` (`scripts/lib/outputs.mjs`). Markdown-файлы, `llms.txt` и MCP-сервер продолжат работать.

## Источники

- Content Signals: <https://contentsignals.org/>
- llms.txt: <https://llmstxt.org/>
- RFC 8288, Web Linking: <https://www.rfc-editor.org/rfc/rfc8288>
- Model Context Protocol, транспорт Streamable HTTP: <https://modelcontextprotocol.io/specification/2025-11-25/basic/transports>
- MCP Server Card (SEP-1649): <https://github.com/modelcontextprotocol/modelcontextprotocol/issues/1649>
- WebMCP: <https://github.com/webmachinelearning/webmcp>
- Schema.org: <https://schema.org/Organization>, <https://schema.org/Church>, <https://schema.org/AboutPage>
