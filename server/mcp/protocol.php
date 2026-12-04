<?php
// Read-only MCP adapter for the public parish pages. Stateless Streamable HTTP
// with JSON responses: no sessions, network fetches, writes or private data.
// Resources are only the generated Markdown files listed in catalog.json.
// Keep the protocol list in step with MCP_PROTOCOLS in scripts/lib/agents.mjs.
declare(strict_types=1);

const PARISH_MCP_NAME = 'net.bukiski-hram/parish';
const PARISH_MCP_VERSION = '1.0.0';
const PARISH_MCP_PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26'];
const PARISH_ORIGIN = 'https://bukiski-hram.net';
const PARISH_LANGUAGES = ['ru', 'lt', 'en', 'pl', 'de', 'uk'];

/** Quality value the Accept header gives a media type (most specific range wins). */
function parish_accept_quality(string $accept, string $mime): float {
    $best = -1; $quality = 0.0;
    foreach (explode(',', strtolower($accept !== '' ? $accept : '*/*')) as $part) {
        $parts = array_map('trim', explode(';', $part));
        $range = array_shift($parts);
        $specificity = $range === $mime ? 2 : ($range === explode('/', $mime)[0] . '/*' ? 1 : ($range === '*/*' ? 0 : -1));
        if ($specificity < 0) continue;
        $q = 1.0;
        foreach ($parts as $parameter) {
            if (preg_match('/^q\s*=\s*(.*)$/', $parameter, $match)) {
                $q = preg_match('/^(?:0(?:\.[0-9]{0,3})?|1(?:\.0{0,3})?)$/D', $match[1]) ? (float)$match[1] : 0.0;
            }
        }
        if ($specificity > $best) { $best = $specificity; $quality = $q; }
        elseif ($specificity === $best) $quality = max($quality, $q);
    }
    return $quality;
}

function parish_mcp_error($id, int $code, string $message): array {
    return ['jsonrpc' => '2.0', 'id' => $id, 'error' => ['code' => $code, 'message' => $message]];
}

function parish_catalog(string $path): array {
    $data = json_decode((string)file_get_contents($path), true, 64, JSON_THROW_ON_ERROR);
    if (!isset($data['resources']) || !is_array($data['resources']) || count($data['resources']) > 500) {
        throw new RuntimeException('Invalid public catalog');
    }
    return $data['resources'];
}

/** A published file below the site root whose relative path matches $pattern. */
function parish_public_file(string $relative, string $root, string $pattern): string {
    if (!preg_match($pattern, $relative)) throw new RuntimeException('Invalid public resource');
    $base = realpath($root);
    $file = realpath($root . '/' . $relative);
    if (!$base || !$file || strncmp($file, $base . DIRECTORY_SEPARATOR, strlen($base) + 1) !== 0
        || !is_file($file) || filesize($file) > 1048576) throw new RuntimeException('Public resource unavailable');
    $text = file_get_contents($file);
    if ($text === false) throw new RuntimeException('Public resource unavailable');
    return $text;
}

function parish_public_text(array $resource, string $root): string {
    return parish_public_file((string)($resource['path'] ?? ''), $root,
        '~^(?:ru|lt|en|pl|de|uk)/(?:[a-z0-9-]+/)*[a-z0-9-]+\.md$~D');
}

function parish_find(array $catalog, string $uri): ?array {
    foreach ($catalog as $item) if (($item['uri'] ?? null) === $uri) return $item;
    return null;
}

function parish_mcp_tools(): array {
    $schema = ['type' => 'object', 'properties' => ['language' => [
        'type' => 'string', 'enum' => PARISH_LANGUAGES, 'default' => 'ru',
        'description' => 'Language of the published parish page.',
    ]], 'additionalProperties' => false];
    $annotations = ['readOnlyHint' => true, 'destructiveHint' => false, 'idempotentHint' => true, 'openWorldHint' => false];
    return [
        ['name' => 'get_parish_info', 'title' => 'Parish contacts and directions',
            'description' => 'Read the public contact details, address, directions and visiting information of the Orthodox parish of the Nativity of Christ in Bukiškis, Lithuania.',
            'inputSchema' => $schema, 'annotations' => $annotations],
        ['name' => 'get_service_schedule', 'title' => 'Parish service schedule',
            'description' => 'Read the published parish service schedule and its update time. All times are in Europe/Vilnius.',
            'inputSchema' => $schema, 'annotations' => $annotations],
    ];
}

function parish_mcp_dispatch($message, array $catalog, string $root): ?array {
    if (!is_object($message) || ($message->jsonrpc ?? null) !== '2.0' || !is_string($message->method ?? null)
        || (property_exists($message, 'params') && !is_object($message->params))
        || (property_exists($message, 'id') && !is_string($message->id) && !is_int($message->id))) {
        return parish_mcp_error(null, -32600, 'Invalid Request');
    }
    if (!property_exists($message, 'id')) return null;
    $id = $message->id;
    $params = $message->params ?? new stdClass();
    switch ($message->method) {
        case 'initialize':
            if (!is_string($params->protocolVersion ?? null) || !is_object($params->capabilities ?? null)
                || !is_object($params->clientInfo ?? null)) return parish_mcp_error($id, -32602, 'Invalid initialization parameters');
            $result = ['protocolVersion' => in_array($params->protocolVersion, PARISH_MCP_PROTOCOLS, true)
                    ? $params->protocolVersion : PARISH_MCP_PROTOCOLS[0],
                'capabilities' => ['tools' => new stdClass(), 'resources' => new stdClass()],
                'serverInfo' => ['name' => PARISH_MCP_NAME, 'version' => PARISH_MCP_VERSION,
                    'title' => 'Bukiškis parish public information'],
                'instructions' => 'Public, read-only information of the Orthodox parish of the Nativity of Christ in Bukiškis, Lithuania. Service times use Europe/Vilnius.'];
            break;
        case 'ping': $result = new stdClass(); break;
        case 'tools/list': $result = ['tools' => parish_mcp_tools()]; break;
        case 'resources/list':
            $result = ['resources' => array_map(static function (array $resource): array {
                return array_intersect_key($resource, array_flip(['uri', 'name', 'title', 'mimeType']));
            }, $catalog)];
            break;
        case 'resources/read':
            if (!is_string($params->uri ?? null)) return parish_mcp_error($id, -32602, 'Expected a public resource URI');
            $resource = parish_find($catalog, $params->uri);
            if (!$resource) return parish_mcp_error($id, -32002, 'Public resource not found');
            $result = ['contents' => [['uri' => $resource['uri'], 'mimeType' => 'text/markdown',
                'text' => parish_public_text($resource, $root)]]];
            break;
        case 'tools/call':
            if (!is_string($params->name ?? null)) return parish_mcp_error($id, -32602, 'Expected a listed tool name');
            $page = ['get_parish_info' => 'contacts', 'get_service_schedule' => 'schedule'][$params->name] ?? null;
            $arguments = $params->arguments ?? new stdClass();
            if (!$page || !is_object($arguments) || array_diff(array_keys((array)$arguments), ['language'])
                || (property_exists($arguments, 'language') && !in_array($arguments->language, PARISH_LANGUAGES, true))) {
                return parish_mcp_error($id, -32602, 'Expected a listed tool and a language: ' . implode(', ', PARISH_LANGUAGES));
            }
            $resource = parish_find($catalog, PARISH_ORIGIN . '/' . ($arguments->language ?? 'ru') . '/' . $page . '.md');
            if (!$resource) throw new RuntimeException('Public resource unavailable');
            $result = ['content' => [['type' => 'text', 'text' => parish_public_text($resource, $root)]], 'isError' => false];
            break;
        default: return parish_mcp_error($id, -32601, 'Method not found');
    }
    return ['jsonrpc' => '2.0', 'id' => $id, 'result' => $result];
}

/** Stateless Streamable HTTP, JSON responses; returns [status, body or null]. */
function parish_mcp_http(string $method, array $headers, string $body, array $catalog, string $root): array {
    $headers = array_change_key_case($headers, CASE_LOWER);
    if (isset($headers['origin']) && $headers['origin'] !== PARISH_ORIGIN) return [403, parish_mcp_error(null, -32000, 'Origin not allowed')];
    if ($method !== 'POST') return [405, parish_mcp_error(null, -32000, 'Use POST for this stateless MCP endpoint')];
    if (strlen($body) > 65536) return [413, parish_mcp_error(null, -32600, 'Request too large')];
    if (strtolower(trim(explode(';', $headers['content-type'] ?? '')[0])) !== 'application/json')
        return [415, parish_mcp_error(null, -32600, 'Expected application/json')];
    if (parish_accept_quality($headers['accept'] ?? '', 'application/json') <= 0)
        return [406, parish_mcp_error(null, -32600, 'Accept must allow application/json')];
    if (isset($headers['mcp-protocol-version']) && !in_array($headers['mcp-protocol-version'], PARISH_MCP_PROTOCOLS, true))
        return [400, parish_mcp_error(null, -32600, 'Unsupported protocol version')];
    try { $message = json_decode($body, false, 64, JSON_THROW_ON_ERROR); }
    catch (JsonException $error) { return [400, parish_mcp_error(null, -32700, 'Parse error')]; }
    try {
        $response = parish_mcp_dispatch($message, $catalog, $root);
        return [$response === null ? 202 : 200, $response];
    } catch (Throwable $error) {
        // Never expose filesystem paths, PHP diagnostics or page data in errors.
        return [500, parish_mcp_error(is_object($message) ? ($message->id ?? null) : null, -32603, 'Public information temporarily unavailable')];
    }
}
