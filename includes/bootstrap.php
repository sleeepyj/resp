<?php
/* Core: config, session, DB, helpers, auth. Compatible with PHP 7.4+ */
$CFG = require __DIR__ . '/../config.php';
function cfg($k, $d = null) { global $CFG; return array_key_exists($k, $CFG) && $CFG[$k] !== null ? $CFG[$k] : $d; }

error_reporting(E_ALL);
ini_set('display_errors', cfg('debug') ? '1' : '0');
date_default_timezone_set(cfg('timezone', 'UTC'));

/* mbstring fallbacks (some hosts disable the extension) */
if (!function_exists('mb_strlen')) { function mb_strlen($s) { return preg_match_all('/./su', (string)$s); } }
if (!function_exists('mb_substr')) { function mb_substr($s, $st, $len = null) { preg_match_all('/./su', (string)$s, $m); return implode('', array_slice($m[0], $st, $len)); } }

function is_https() {
    return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https')
        || (strpos($_SERVER['HTTP_CF_VISITOR'] ?? '', 'https') !== false)
        || ((int)($_SERVER['SERVER_PORT'] ?? 0) === 443);
}

if (PHP_SAPI !== 'cli') {
    if (cfg('force_https', true) && !is_https()) {
        header('Location: https://' . ($_SERVER['HTTP_HOST'] ?? '') . ($_SERVER['REQUEST_URI'] ?? '/'), true, 301);
        exit;
    }
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: SAMEORIGIN');
    header('Referrer-Policy: same-origin');
    header('Permissions-Policy: camera=(self), microphone=(self)');
    if (session_status() === PHP_SESSION_NONE) {
        if ($n = cfg('session_name')) session_name($n);
        session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => is_https(), 'httponly' => true, 'samesite' => 'Lax']);
        session_start();
    }
}

/* ---------- DB ---------- */
function db() {
    static $pdo = null;
    if ($pdo) return $pdo;
    $dsn = 'mysql:host=' . cfg('db_host') . ';port=' . (int)cfg('db_port', 3306) . ';dbname=' . cfg('db_name') . ';charset=utf8mb4';
    $pdo = new PDO($dsn, cfg('db_user'), cfg('db_pass'), [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
        PDO::ATTR_TIMEOUT => 8,
    ]);
    return $pdo;
}
function q($sql, array $p = []) { $st = db()->prepare($sql); $st->execute($p); return $st; }
function rows($sql, array $p = []) { return q($sql, $p)->fetchAll(); }
function row($sql, array $p = []) { $r = q($sql, $p)->fetch(); return $r === false ? null : $r; }
function val($sql, array $p = []) { $r = q($sql, $p)->fetch(PDO::FETCH_NUM); return $r ? $r[0] : null; }
function t($name) { return '`' . preg_replace('/[^A-Za-z0-9_]/', '', cfg('prefix', 'chat_')) . $name . '`'; }
function ident($key) {
    $v = cfg($key);
    if (!is_string($v) || !preg_match('/^[A-Za-z0-9_]+$/', $v)) throw new RuntimeException("Invalid config value for $key");
    return '`' . $v . '`';
}
function users_t() { return ident('users_table'); }

/* ---------- Output helpers ---------- */
/** MySQL DATETIMEs have no zone and use the DB server's clock (often not UTC / not the PHP zone). Convert them to real UTC ISO-8601 so browsers show the correct local time. */
function vx_db_offset() {
    static $off = null;
    if ($off === null) { try { $off = (int)val('SELECT TIMESTAMPDIFF(SECOND, UTC_TIMESTAMP(), NOW())'); } catch (Throwable $e) { $off = 0; } }
    return $off;
}
function vx_iso_times($d) {
    if (!is_array($d)) return $d;
    foreach ($d as $k => $v) {
        if (is_array($v)) { $d[$k] = vx_iso_times($v); continue; }
        if (is_string($v) && is_string($k) && preg_match('/(_at|_seen|^created|^updated|^time)$/', $k) && preg_match('/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/', $v)) {
            $ts = strtotime($v . ' UTC'); if ($ts !== false) $d[$k] = gmdate('Y-m-d\TH:i:s\Z', $ts - vx_db_offset());
        }
    }
    return $d;
}
function out(array $d, $code = 200) {
    if (!empty($GLOBALS['vx_iso_times'])) $d = vx_iso_times($d);
    http_response_code($code);
    echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}
function fail($code, $msg) { out(['error' => $msg], $code); }

/* ---------- CSRF ---------- */
function csrf_token() {
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    return $_SESSION['csrf'];
}
function check_csrf($tok) {
    if (!is_string($tok) || $tok === '' || !hash_equals($_SESSION['csrf'] ?? '', $tok)) fail(403, 'Security token expired. Reload the page.');
}

/* ---------- Users / auth ---------- */
function users_select() {
    return 'SELECT u.' . ident('col_id') . ' AS id, u.' . ident('col_username') . " AS username, COALESCE(pr.color,'') AS color,
            COALESCE(pr.display_name,'') AS display_name, COALESCE(pr.avatar,'') AS avatar, COALESCE(pr.suspended,0) AS suspended,
            IF(pe.last_seen > NOW() - INTERVAL 45 SECOND,1,0) AS online
            FROM " . users_t() . ' u
            LEFT JOIN ' . t('profiles') . ' pr ON pr.user_id = u.' . ident('col_id') . '
            LEFT JOIN ' . t('presence') . ' pe ON pe.user_id = u.' . ident('col_id') . ' ';
}
function norm_user($r) {
    $dn = trim((string)$r['display_name']);
    return ['id' => (int)$r['id'], 'username' => (string)$r['username'], 'name' => $dn !== '' ? $dn : (string)$r['username'],
            'avatar' => (string)$r['avatar'], 'color' => (string)$r['color'], 'online' => (int)$r['online'], 'suspended' => (int)$r['suspended']];
}
function get_user($id) { $r = row(users_select() . 'WHERE u.' . ident('col_id') . ' = ? LIMIT 1', [(int)$id]); return $r ? norm_user($r) : null; }
function current_user() {
    static $u = null, $done = false;
    if ($done) return $u;
    $done = true;
    $id = (int)($_SESSION['chat_uid'] ?? 0);
    if (!$id && ($k = cfg('external_session_key')) && !empty($_SESSION[$k])) $id = (int)$_SESSION[$k];
    if ($id) { $u = get_user($id); if ($u && $u['suspended']) $u = null; }
    return $u;
}
function touch_presence($uid) {
    q('INSERT INTO ' . t('presence') . ' (user_id,last_seen) VALUES (?,NOW()) ON DUPLICATE KEY UPDATE last_seen = NOW()', [$uid]);
}
function check_password($plain, $hash) {
    if (password_verify($plain, $hash)) return true;
    $l = cfg('legacy_hash');
    if ($l === 'md5')  return hash_equals(strtolower($hash), md5($plain));
    if ($l === 'sha1') return hash_equals(strtolower($hash), sha1($plain));
    return false;
}
/** true = allowed, false = over the limit. $key is a user id or an IP-derived number. */
function rate_ok($key, $action, $max, $win) {
    $win = (int)$win;
    q('INSERT INTO ' . t('rate') . " (user_id,action,win_start,cnt) VALUES (?,?,NOW(),1)
       ON DUPLICATE KEY UPDATE cnt = IF(win_start < NOW() - INTERVAL $win SECOND, 1, cnt + 1),
                               win_start = IF(win_start < NOW() - INTERVAL $win SECOND, NOW(), win_start)", [(int)$key, $action]);
    return (int)val('SELECT cnt FROM ' . t('rate') . ' WHERE user_id=? AND action=?', [(int)$key, $action]) <= $max;
}
function ip_key() { return (int)sprintf('%u', crc32($_SERVER['REMOTE_ADDR'] ?? '0')); }

/** Read-only counter (does not increment). Used for lockouts that only count failures. */
function rate_peek($key, $action, $win) {
    return (int)val('SELECT cnt FROM ' . t('rate') . ' WHERE user_id=? AND action=? AND win_start > NOW() - INTERVAL ' . (int)$win . ' SECOND', [(int)$key, $action]);
}
