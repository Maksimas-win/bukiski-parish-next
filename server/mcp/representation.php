<?php
// Content negotiation for public pages. .htaccess routes a page request here
// only when its Accept header mentions text/markdown; this script compares
// q-values and answers with the prebuilt Markdown sibling or the HTML page.
declare(strict_types=1);
require __DIR__ . '/protocol.php';

header('Vary: Accept');
// The same URL answers differently by Accept: keep shared caches (the CDN) out.
header('Cache-Control: private, no-cache, max-age=0');
if (!in_array($_SERVER['REQUEST_METHOD'] ?? '', ['GET', 'HEAD'], true)) {
    header('Allow: GET, HEAD'); http_response_code(405); exit;
}
const PARISH_HTML_FILE = '~^(?:index\.html|(?:ru|lt|en|pl|de|uk)/(?:[a-z0-9-]+/)*(?:[a-z0-9-]+\.html|index\.html))$~D';
try {
    $root = dirname(__DIR__);
    $path = (string)parse_url($_SERVER['REQUEST_URI'] ?? '', PHP_URL_PATH);
    $resource = null;
    foreach (parish_catalog(__DIR__ . '/catalog.json') as $item) {
        if ($path === parse_url($item['url'], PHP_URL_PATH) || in_array($path, $item['aliases'] ?? [], true)) {
            $resource = $item; break;
        }
    }
    $htmlFile = ltrim(substr($path, -1) === '/' ? $path . 'index.html' : $path, '/');
    $hasHtml = preg_match(PARISH_HTML_FILE, $htmlFile) === 1 && is_file($root . '/' . $htmlFile);
    if (!$resource && !$hasHtml) {
        // A missing page is missing in every format.
        http_response_code(404);
        header('Content-Type: text/html; charset=utf-8');
        $text = (string)@file_get_contents($root . '/404.html');
    } else {
        $accept = $_SERVER['HTTP_ACCEPT'] ?? '';
        $markdown = $resource ? parish_accept_quality($accept, 'text/markdown') : 0.0;
        $html = $hasHtml ? parish_accept_quality($accept, 'text/html') : 0.0;
        if ($markdown <= 0 && $html <= 0) {
            http_response_code(406);
            header('Content-Type: text/plain; charset=utf-8');
            $text = 'Available representations: ' . implode(', ', array_merge($hasHtml ? ['text/html'] : [], $resource ? ['text/markdown'] : [])) . ".\n";
        } elseif ($markdown > 0 && $markdown >= $html) {
            $text = parish_public_text($resource, $root);
            header('Content-Type: text/markdown; charset=utf-8');
            header('Content-Location: ' . $resource['uri']);
        } else {
            // Pages without a Markdown sibling, or a client that prefers HTML.
            $text = parish_public_file($htmlFile, $root, PARISH_HTML_FILE);
            header('Content-Type: text/html; charset=utf-8');
        }
    }
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'HEAD') echo $text;
} catch (Throwable $error) {
    http_response_code(503);
    header('Content-Type: text/plain; charset=utf-8');
    echo "Public information temporarily unavailable.\n";
}
