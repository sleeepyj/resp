<?php
/* Read-only diagnostic: finds out WHY the admin panel is not showing the new version.
 * Open:  /admin-check.php?key=YOUR_INSTALL_KEY     (same key as install.php; delete this file when done) */
header('Content-Type: text/html; charset=utf-8'); header('Cache-Control: no-store');
$need = ['includes/bootstrap.php', 'includes/schema.php', 'includes/chat.php'];
$missingCore = array_filter($need, function ($f) { return !is_file(__DIR__ . '/' . $f); });
if ($missingCore) { http_response_code(500); echo '<h2>Core files missing</h2><p>Upload these to htdocs: <b>' . htmlspecialchars(implode(', ', $missingCore)) . '</b></p>'; exit; }
require __DIR__ . '/includes/bootstrap.php';
require __DIR__ . '/includes/schema.php';
require __DIR__ . '/includes/chat.php';

$key = (string)($_GET['key'] ?? $_POST['key'] ?? '');
$authed = cfg('install_key') && cfg('install_key') !== 'change-this-secret' && hash_equals((string)cfg('install_key'), $key);
$rows = []; $fix = []; $log = []; $err = '';
$add = function ($ok, $label, $detail = '') use (&$rows) { $rows[] = [$ok, $label, $detail]; };

if ($authed) {
    /* 1. migration button */
    if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && isset($_POST['migrate'])) {
        try { $log = run_install(); } catch (Throwable $e) { $err = $e->getMessage(); }
    }
    /* 2. files: present, size, last-modified, and whether they contain the new-version markers */
    $files = [
        'index.php' => [null, ''],
        'admin.php' => ['assets/admin.js', 'the dashboard page loads assets/admin.js'],
        'api.php' => ['admin_console_overview', 'the dashboard API'],
        'assets/app.js' => [null, ''],
        'assets/admin.js' => ['admin_console_overview', 'the dashboard script'],
        'assets/admin.css' => [null, ''],
        'includes/schema.php' => ['admin_audit', 'the migration that creates the dashboard tables'],
    ];
    foreach ($files as $f => $m) {
        $p = __DIR__ . '/' . $f;
        if (!is_file($p)) { $add(false, "$f is MISSING", 'Upload it to the same folder as on your computer.'); $fix[$f] = "Upload $f"; continue; }
        $info = number_format(filesize($p)) . ' bytes, modified ' . date('Y-m-d H:i', filemtime($p)) . ' UTC';
        if ($m[0] !== null && strpos((string)file_get_contents($p), $m[0]) === false) { $add(false, "$f is the OLD version", "It does not contain \"{$m[0]}\" ({$m[1]}). $info"); $fix[$f] = "Re-upload the newest $f (overwrite the old one)"; }
        else $add(true, $f, $info);
    }
    $app = is_file(__DIR__ . '/assets/app.js') ? (string)file_get_contents(__DIR__ . '/assets/app.js') : '';
    $add(true, 'In-app admin button', strpos($app, 'admin.php') !== false ? 'app.js already links to the dashboard.' : 'app.js still opens the small legacy panel. The shield button in index.php now sends admins to admin.php anyway (Shift+click = legacy panel).');

    /* 3. PHP helpers the dashboard API needs */
    foreach (['admin_audit', 'feature_enabled', 'ensure_schema', 'is_admin', 'require_admin', 'admin_hash'] as $fn)
        if (!function_exists($fn)) { $add(false, "Function $fn() is missing", 'includes/*.php is out of date. Re-upload includes/bootstrap.php, schema.php and chat.php.'); $fix['fns'] = 'Re-upload includes/bootstrap.php, includes/schema.php and includes/chat.php (the newest versions)'; }
    /* 4. database */
    try {
        db();
        $want = defined('SCHEMA_VERSION') ? SCHEMA_VERSION : '?';
        $have = function_exists('get_setting') ? get_setting('schema') : null;
        $add($have === $want, "Database schema version: stored " . var_export($have, true) . ", code expects " . var_export($want, true),
             $have === $want ? '' : 'Press "Run database migration" below.');
        if ($have !== $want) $fix['migrate'] = 'Press "Run database migration"';
        $pre = preg_replace('/[^A-Za-z0-9_]/', '', cfg('prefix', 'chat_'));
        foreach (['admins', 'admin_audit', 'admin_reports', 'admin_announcements', 'admin_feedback', 'admin_notes'] as $tb) {
            $exists = (int)val('SELECT COUNT(*) FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=?', [$pre . $tb]) > 0;
            $add($exists, "Table {$pre}{$tb}", $exists ? 'exists' : 'missing. Press the migration button; if it stays missing, includes/schema.php is the old version.');
            if (!$exists) $fix['tables'] = 'Press "Run database migration". If tables are still missing afterwards, re-upload the newest includes/schema.php';
        }
        $add(function_exists('admin_hash') && admin_hash() !== '', 'Admin access code is set', 'If not, set it on install.php?key=…');
        $add(true, 'Administrators in database', (string)(int)val('SELECT COUNT(*) FROM ' . t('admins')));
    } catch (Throwable $e) { $add(false, 'Database check failed', $e->getMessage()); }
}
$bad = array_filter($rows, function ($r) { return !$r[0]; });
?><!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Admin panel check</title>
<link rel="stylesheet" href="assets/style.css"><link rel="stylesheet" href="assets/vx-design.css"><style>.auth{width:720px;max-width:100%}.chk li{padding:6px 0;border-bottom:1px solid var(--line)}.chk small{display:block;color:var(--muted)}.bad{color:#fca5a5}.good{color:#86efac}</style></head>
<body class="authpage"><main class="auth">
<div class="auth-brand"><span class="logo">#</span><h1>Admin panel check</h1></div>
<?php if (!$authed): ?>
  <div class="notice err">Open this page as <code>admin-check.php?key=YOUR_INSTALL_KEY</code> (the <code>install_key</code> from config.php).</div>
<?php else: ?>
  <?php if ($err): ?><div class="notice err">Migration error: <?= htmlspecialchars($err) ?></div><?php endif; ?>
  <?php if ($log): ?><div class="notice ok">Migration ran:<br><?= htmlspecialchars(implode(' · ', $log)) ?></div><?php endif; ?>
  <?php if ($bad): ?>
    <div class="notice err"><b>Found <?= count($bad) ?> problem<?= count($bad) === 1 ? '' : 's' ?>. What to do:</b><ol><?php foreach ($fix as $f) echo '<li>' . htmlspecialchars($f) . '</li>'; ?></ol>
    Then reload the admin page with <b>Ctrl+F5</b>.</div>
  <?php else: ?>
    <div class="notice ok"><b>Everything is up to date.</b> Open <a href="admin.php">admin.php</a> (or click the shield button in the chat). If you still see an old screen, press Ctrl+F5 once.</div>
  <?php endif; ?>
  <ul class="chk log" style="list-style:none;padding:0"><?php foreach ($rows as $r) echo '<li class="' . ($r[0] ? 'good' : 'bad') . '">' . ($r[0] ? '✔ ' : '✖ ') . htmlspecialchars($r[1]) . ($r[2] !== '' ? '<small>' . htmlspecialchars($r[2]) . '</small>' : '') . '</li>'; ?></ul>
  <form method="post"><input type="hidden" name="key" value="<?= htmlspecialchars($key) ?>"><button class="btn primary" name="migrate" value="1" type="submit">Run database migration</button></form>
  <div class="notice" style="margin-top:14px">This page only reads your files and database (the button runs the same safe, non-destructive migration as install.php). Delete <code>admin-check.php</code> when you are done.</div>
<?php endif; ?>
</main></body></html>
