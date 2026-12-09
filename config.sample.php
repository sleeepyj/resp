<?php
/**
 * ==========================================================
 *  DISCUSS – CONFIGURATION TEMPLATE
 *  Copy this file to config.php (fresh install) and edit it.
 *  UPGRADING? Keep your existing config.php – do NOT overwrite it.
 * ==========================================================
 * Find the DB values in InfinityFree: Client Area -> your account ->
 * "MySQL Databases". The hostname looks like sql123.infinityfree.com
 * (NOT "localhost"). The DB user is your account name (if0_XXXXXXXX).
 */
return [
    // ---- MySQL (InfinityFree control panel values) ----
    'db_host' => 'sqlNNN.infinityfree.com',
    'db_port' => 3306,
    'db_name' => 'if0_XXXXXXXX_dbname',
    'db_user' => 'if0_XXXXXXXX',
    'db_pass' => 'YOUR_DB_PASSWORD',
    'prefix'  => 'chat_',            // prefix for all chat tables

    // ---- Account system ----
    // Built-in login/register (login.php) uses this table. If your site already
    // has a users table, point these names at it (see README, "Integration").
    'users_table'  => 'users',
    'col_id'       => 'id',
    'col_username' => 'username',
    'col_password' => 'password_hash',
    'col_email'    => 'email',       // set to null if your table has no email column
    // If your existing site keeps the logged-in user's numeric id in $_SESSION['xyz'],
    // put 'xyz' here (and set 'session_name' to the same cookie name your site uses).
    'external_session_key' => null,
    'session_name'         => null,  // null = PHP default (PHPSESSID)
    // Legacy password hashes of an existing site: null | 'md5' | 'sha1'. (password_hash() always works.)
    'legacy_hash'          => null,
    'allow_registration'   => true,

    // ---- Admin access (optional) ----
    // Normally you set the admin code in install.php (stored as a one-way hash in the database).
    // Alternative: put a hash made with password_hash('your code', PASSWORD_DEFAULT) here. NEVER put the plain code in any file.
    'admin_code_hash' => '',

    // ---- App ----
    'app_name'    => 'Vexa',
    'klipy_api_key' => '', // Optional: KLIPY API key for live GIF search; keep server-side only
    'install_key' => 'CHANGE_ME_TO_A_LONG_RANDOM_STRING',   // required to run install.php?key=...
    'timezone'    => 'UTC',
    'force_https' => true,           // WebRTC (mic/camera) only works on HTTPS
    'debug'       => false,          // true = show DB error details to users (setup only!)

    // ---- Polling (InfinityFree has no WebSockets) ----
    'poll_ms'     => 3000,           // chat refresh interval; calls use ~1.2s automatically

    // ---- WebRTC ICE servers ----
    // STUN alone works for most home/mobile networks. Strict corporate/carrier NATs need TURN.
    // Add your own TURN server here (credentials are visible to logged-in users).
    'ice_servers' => [
        ['urls' => 'stun:stun.l.google.com:19302'],
        ['urls' => 'stun:stun1.l.google.com:19302'],
        // ['urls' => 'turn:turn.example.com:3478', 'username' => 'user', 'credential' => 'pass'],
    ],
];
