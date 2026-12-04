<?php
// MCP endpoint: https://bukiski-hram.net/mcp/ (see docs/AGENT_ACCESS.md).
declare(strict_types=1);
require __DIR__ . '/protocol.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('Allow: POST');
$headers = [];
foreach (['CONTENT_TYPE' => 'content-type', 'HTTP_ACCEPT' => 'accept', 'HTTP_ORIGIN' => 'origin',
    'HTTP_MCP_PROTOCOL_VERSION' => 'mcp-protocol-version'] as $key => $name) {
    if (isset($_SERVER[$key])) $headers[$name] = $_SERVER[$key];
}
try {
    $catalog = parish_catalog(__DIR__ . '/catalog.json');
    $body = file_get_contents('php://input', false, null, 0, 65537);
    [$status, $response] = parish_mcp_http($_SERVER['REQUEST_METHOD'] ?? 'GET', $headers,
        $body === false ? '' : $body, $catalog, dirname(__DIR__));
} catch (Throwable $error) {
    $status = 503;
    $response = parish_mcp_error(null, -32603, 'Public information temporarily unavailable');
}
http_response_code($status);
if ($response !== null && ($_SERVER['REQUEST_METHOD'] ?? '') !== 'HEAD') {
    echo json_encode($response, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}
