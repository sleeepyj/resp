<?php
require __DIR__ . '/includes/bootstrap.php';
require __DIR__ . '/includes/schema.php';
header('Content-Type: text/html; charset=utf-8');
$key = (string)($_GET['key'] ?? $_POST['key'] ?? '');
$ok = cfg('install_key') && cfg('install_key') !== 'change-this-secret' && hash_equals((string)cfg('install_key'), $key);
$log = []; $err = ''; $adminMsg = ''; $adminErr = '';
if ($ok) {
    try {
        $log = run_install();   // creates missing tables, adds missing columns, never deletes data
        if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['admin_code'])) {
            $c = (string)$_POST['admin_code'];
            if (strlen($c) < 10) $adminErr = 'The admin code must be at least 10 characters.';
            elseif ($c !== (string)($_POST['admin_code2'] ?? '')) $adminErr = 'The two codes do not match.';
            else { set_admin_code($c); $adminMsg = 'Admin access code saved (stored only as a one-way hash in the database).'; }
        }
    } catch (Throwable $e) { $err = $e->getMessage(); }
}
$hasCode = false;
if ($ok && !$err) { try { $hasCode = admin_hash() !== ''; } catch (Throwable $e) {} }
$checks = [
    'PHP version ≥ 7.4 (found ' . PHP_VERSION . ')' => version_compare(PHP_VERSION, '7.4.0', '>='),
    'pdo_mysql extension' => extension_loaded('pdo_mysql'),
    'GD image extension (avatar/banner resizing; uploads still work without it)' => extension_loaded('gd'),
    'HTTPS (needed for microphone/camera)' => is_https(),
    'uploads/ folder writable' => (function () { try { uploads_dir(); return true; } catch (Throwable $e) { return false; } })(),
];
function uploads_dir() { $d = __DIR__ . '/uploads'; if (!is_dir($d)) @mkdir($d, 0755, true); if (!is_file($d . '/.htaccess')) @file_put_contents($d . '/.htaccess', "Options -Indexes\n<IfModule mod_authz_core.c>\nRequire all denied\n</IfModule>\n<IfModule !mod_authz_core.c>\nOrder allow,deny\nDeny from all\n</IfModule>\n"); if (!is_writable($d)) throw new RuntimeException('x'); return $d; }
?><!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Install - Vexa</title><link rel="icon" type="image/png" href="assets/vexa-logo.png"><link rel="stylesheet" href="assets/style.css"><link rel="stylesheet" href="assets/vx-design.css"></head>
<body class="authpage"><main class="auth" style="width:560px;max-width:100%">
<div class="auth-brand"><span class="auth-logo"><img src="assets/vexa-logo.png" alt="Vexa" width="48" height="48"></span><h1>Vexa Installer</h1></div>
<?php if (!$ok): ?>
  <div class="notice err">Open this page as <code>install.php?key=YOUR_INSTALL_KEY</code>, where the key is <code>install_key</code> in config.php (it must not be the default value).</div>
<?php elseif ($err): ?>
  <div class="notice err"><b>Database error:</b> <?= htmlspecialchars($err) ?><br><br>Check db_host, db_name, db_user and db_pass in config.php. The host on InfinityFree is like <code>sql123.infinityfree.com</code>, never <code>localhost</code>.</div>
<?php else: ?>
  <div class="notice ok"><b>Database is up to date.</b> Safe to run again; existing users, messages and settings are never deleted.</div>
  <ul class="log"><?php foreach ($log as $l) echo '<li>✔ ' . htmlspecialchars($l) . '</li>'; ?></ul>
  <h3>Administrator access code</h3>
  <?php if ($adminMsg): ?><div class="notice ok"><?= htmlspecialchars($adminMsg) ?></div><?php endif; ?>
  <?php if ($adminErr): ?><div class="notice err"><?= htmlspecialchars($adminErr) ?></div><?php endif; ?>
  <p style="color:var(--muted)"><?= $hasCode ? 'A code is already set. Submit a new one below to replace it (e.g. if you forgot it).' : 'No code is set yet, so nobody can become an administrator. Create one now.' ?> Users enter it with the shield button next to the member icon in the chat header. It is never stored in plain text or sent to the browser.</p>
  <form method="post" autocomplete="off">
    <input type="hidden" name="key" value="<?= htmlspecialchars($key) ?>">
    <label>New admin code (10+ characters)<input type="password" name="admin_code" minlength="10" required></label>
    <label>Repeat code<input type="password" name="admin_code2" minlength="10" required></label>
    <button class="btn primary" type="submit"><?= $hasCode ? 'Replace admin code' : 'Save admin code' ?></button>
  </form>
  <p><a class="btn" href="login.php?mode=register">Create an account</a></p>
  <div class="notice">For security, delete <code>install.php</code> from the server when you are done.</div>
<?php endif; ?>
<h3>Environment</h3>
<ul class="log"><?php foreach ($checks as $k => $v) echo '<li>' . ($v ? '✔' : '✖') . ' ' . htmlspecialchars($k) . '</li>'; ?></ul>
</main></body></html>