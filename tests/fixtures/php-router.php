<?php
// Router for `php -S` in tests/mcp-php.test.mjs. It emulates the rules that
// scripts/lib/outputs.mjs writes into .htaccess for the agent endpoints.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$root = $_SERVER['DOCUMENT_ROOT'];
if ($path === '/mcp/' || $path === '/mcp/index.php') {
    require $root . '/mcp/index.php';
    return true;
}
if (preg_match('~^/(?:(?:ru|lt|en|pl|de|uk)/(?:[a-z0-9-]+/)*(?:[a-z0-9-]+\.html)?)?$~', $path)
    && stripos($_SERVER['HTTP_ACCEPT'] ?? '', 'text/markdown') !== false) {
    require $root . '/mcp/representation.php';
    return true;
}
return false;
