<?php
require __DIR__ . '/includes/bootstrap.php';
require __DIR__ . '/includes/schema.php';
require __DIR__ . '/includes/splash.php';

$err = ''; $mode = ($_GET['mode'] ?? '') === 'register' ? 'register' : 'login';
$info = isset($_GET['expired']) ? 'Your session expired. Please log in again.' : '';
$dbError = '';
try {
    ensure_schema();
    ensure_general();
    if (current_user()) { header('Location: index.php'); exit; }
} catch (Throwable $e) {
    $dbError = cfg('debug') ? $e->getMessage() : 'Database not reachable or not installed. Check config.php and run install.php.';
}

if (!$dbError && $_SERVER['REQUEST_METHOD'] === 'POST') {
    try {
        if (!hash_equals($_SESSION['csrf'] ?? '', (string)($_POST['_csrf'] ?? ''))) throw new RuntimeException('Security token expired. Reload and try again.');
        $act = $_POST['act'] ?? 'login';
        $username = trim((string)($_POST['username'] ?? ''));
        $pass = (string)($_POST['password'] ?? '');
        if (!rate_ok(ip_key(), 'auth', 12, 300)) throw new RuntimeException('Too many attempts. Try again in a few minutes.');
        if ($act === 'register') {
            $mode = 'register';
            if (!feature_enabled('registration', cfg('allow_registration', true))) throw new RuntimeException('Registration is disabled by the site administrator.');
            if (!preg_match('/^[A-Za-z0-9_.-]{3,24}$/', $username)) throw new RuntimeException('Username must be 3–24 characters: letters, numbers, . _ -');
            if (strlen($pass) < 8) throw new RuntimeException('Password must be at least 8 characters.');
            if ($pass !== (string)($_POST['password2'] ?? '')) throw new RuntimeException('Passwords do not match.');
            $email = trim((string)($_POST['email'] ?? ''));
            if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) throw new RuntimeException('Invalid email address.');
            // Compare case-insensitively so `Alice`, `alice`, and `ALICE` cannot become separate accounts.
            // This also protects older installations whose existing users table lacks a UNIQUE username index.
            if ((int)val('SELECT COUNT(*) FROM ' . users_t() . ' WHERE LOWER(TRIM(' . ident('col_username') . ')) = LOWER(TRIM(?))', [$username]) > 0) {
                throw new RuntimeException('That username is already taken. Please choose another.');
            }
            $cols = [ident('col_username'), ident('col_password')]; $vals = [$username, password_hash($pass, PASSWORD_DEFAULT)];
            if (cfg('col_email')) { $cols[] = ident('col_email'); $vals[] = $email === '' ? null : $email; }
            q('INSERT INTO ' . users_t() . ' (' . implode(',', $cols) . ') VALUES (' . implode(',', array_fill(0, count($cols), '?')) . ')', $vals);
            $id = (int)db()->lastInsertId();
        } else {
            $sql = 'SELECT ' . ident('col_id') . ' AS id, ' . ident('col_password') . ' AS pw FROM ' . users_t() . ' WHERE ' . ident('col_username') . ' = ?';
            $p = [$username];
            if (cfg('col_email')) { $sql .= ' OR ' . ident('col_email') . ' = ?'; $p[] = $username; }
            $u = row($sql . ' LIMIT 1', $p);
            if (!$u || !check_password($pass, (string)$u['pw'])) throw new RuntimeException('Wrong username or password.');
            $id = (int)$u['id'];
            if ((int)val('SELECT COALESCE(suspended,0) FROM ' . t('profiles') . ' WHERE user_id=?', [$id])) throw new RuntimeException('This account has been suspended.');
        }
        session_regenerate_id(true);
        $_SESSION['chat_uid'] = $id;
        header('Location: index.php'); exit;
    } catch (PDOException $e) {
        error_log('[discuss] ' . $e->getMessage());
        // Handle a concurrent registration or an existing database UNIQUE constraint gracefully.
        $driverCode = (int)($e->errorInfo[1] ?? 0);
        if ($driverCode === 1062 || $e->getCode() === '23000') {
            $err = 'That username is already taken. Please choose another.';
        } else {
            $err = cfg('debug') ? $e->getMessage() : 'Database error. Check the setup guide.';
        }
    } catch (RuntimeException $e) { $err = $e->getMessage(); }
}
$csrf = csrf_token();
$name = htmlspecialchars(cfg('app_name', 'Discuss'), ENT_QUOTES);
?><!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title><?= $name ?> – <?= $mode === 'register' ? 'Create account' : 'Log in' ?></title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@700;800;900&display=swap">
<link rel="stylesheet" href="assets/style.css"><link rel="stylesheet" href="assets/vx-design.css"></head>
<body class="authpage">
<?php vx_splash(cfg('app_name', 'Vexa')); ?>
<main class="auth">
  <div class="auth-brand"><span class="logo">#</span><h1><?= $name ?></h1></div>
  <p class="auth-sub"><?= $mode === 'register' ? 'Create your account to join the conversation.' : 'Log in to chat and call.' ?></p>
  <?php if ($dbError): ?><div class="notice err"><?= htmlspecialchars($dbError) ?></div><?php endif; ?>
  <?php if ($err): ?><div class="notice err"><?= htmlspecialchars($err) ?></div><?php endif; ?>
  <?php if ($info && !$err): ?><div class="notice"><?= htmlspecialchars($info) ?></div><?php endif; ?>
  <form method="post" autocomplete="on">
    <input type="hidden" name="_csrf" value="<?= $csrf ?>">
    <input type="hidden" name="act" value="<?= $mode ?>">
    <label>Username<?= $mode === 'login' && cfg('col_email') ? ' or email' : '' ?>
      <input name="username" required maxlength="190" autocomplete="username" value="<?= htmlspecialchars((string)($_POST['username'] ?? '')) ?>"></label>
    <?php if ($mode === 'register' && cfg('col_email')): ?><label>Email (optional)<input type="email" name="email" maxlength="190" autocomplete="email"></label><?php endif; ?>
    <label>Password<input type="password" name="password" required autocomplete="<?= $mode === 'register' ? 'new-password' : 'current-password' ?>"></label>
    <?php if ($mode === 'register'): ?><label>Repeat password<input type="password" name="password2" required autocomplete="new-password"></label><?php endif; ?>
    <button class="btn primary" type="submit"><?= $mode === 'register' ? 'Create account' : 'Log in' ?></button>
  </form>
  <?php if (cfg('allow_registration', true)): ?>
    <p class="auth-alt"><?= $mode === 'register' ? 'Already have an account? <a href="login.php">Log in</a>' : 'New here? <a href="login.php?mode=register">Create an account</a>' ?></p>
  <?php endif; ?>
</main></body></html>
