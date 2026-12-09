<?php
/* Vexa stickers: favorited GIFs + uploaded images, stored per user. Self-contained (creates its own table). */
const STICKER_MAX_BYTES = 1572864;   /* 1.5 MB per uploaded sticker */
const STICKER_MAX_UPLOADS = 100;
const STICKER_MAX_GIFS = 150;
const STICKER_MAX_DIM = 4096;

function ensure_sticker_table() {
    static $done = false; if ($done) return; $done = true;
    q('CREATE TABLE IF NOT EXISTS ' . t('stickers') . ' (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
        user_id BIGINT UNSIGNED NOT NULL,
        kind VARCHAR(8) NOT NULL,
        tok CHAR(32) NOT NULL,
        name VARCHAR(60) NOT NULL DEFAULT \'\',
        url VARCHAR(600) NULL,
        preview VARCHAR(600) NULL,
        mime VARCHAR(40) NULL,
        data MEDIUMBLOB NULL,
        hidden TINYINT(1) NOT NULL DEFAULT 0,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY tok (tok),
        KEY user_kind (user_id, kind, hidden, id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
}

function sticker_clean_name($s, $fallback = 'sticker') {
    $s = preg_replace('/[\x00-\x1F\x7F\[\]|]+/u', ' ', (string)$s);
    $s = trim((string)$s);
    $s = function_exists('mb_substr') ? mb_substr($s, 0, 40) : substr($s, 0, 40);
    return $s !== '' ? $s : $fallback;
}

function sticker_klipy_url($u) {
    return is_string($u) && strlen($u) <= 600 && preg_match('~^https://(static\.klipy\.com|media\.klipy\.com)/~i', $u);
}
