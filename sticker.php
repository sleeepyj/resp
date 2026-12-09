<?php
/* Serves an uploaded sticker image to signed-in users:  sticker.php?t=<32-hex token> */
require __DIR__ . '/includes/bootstrap.php';
require __DIR__ . '/includes/schema.php';
require __DIR__ . '/includes/chat.php';
require __DIR__ . '/includes/stickers.php';
try {
    $me = current_user();
    if (!$me) { http_response_code(401); exit; }
    if (function_exists('session_status') && session_status() === PHP_SESSION_ACTIVE) session_write_close();
    $tok = (string)($_GET['t'] ?? '');
    if (!preg_match('/^[a-f0-9]{32}$/', $tok)) { http_response_code(404); exit; }
    ensure_sticker_table();
    $r = row('SELECT mime,data FROM ' . t('stickers') . ' WHERE tok=? AND kind=\'upload\'', [$tok]);
    if (!$r || $r['data'] === null) { http_response_code(404); exit; }
    $mime = in_array($r['mime'], ['image/png', 'image/jpeg', 'image/gif', 'image/webp'], true) ? $r['mime'] : 'application/octet-stream';
    header('Content-Type: ' . $mime);
    header('Content-Length: ' . strlen($r['data']));
    header('X-Content-Type-Options: nosniff');
    header('Content-Security-Policy: default-src \'none\'; style-src \'unsafe-inline\'');
    header('Cache-Control: private, max-age=31536000, immutable');
    echo $r['data'];
} catch (Throwable $e) {
    error_log('[vexa] sticker.php: ' . $e->getMessage());
    http_response_code(500);
}
