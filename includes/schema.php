<?php
/* Idempotent schema. CREATE TABLE IF NOT EXISTS only – never drops or alters existing data. */
function schema_statements() {
    $e = "ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";
    $s = [];
    $email = cfg('col_email') ? ident('col_email') . ' VARCHAR(190) NULL,' : '';
    $s['users (skipped automatically if the table already exists)'] =
        'CREATE TABLE IF NOT EXISTS ' . users_t() . ' (' . ident('col_id') . ' INT UNSIGNED NOT NULL AUTO_INCREMENT,'
        . ident('col_username') . ' VARCHAR(32) NOT NULL,' . $email . ident('col_password') . ' VARCHAR(255) NOT NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (' . ident('col_id') . '),
          UNIQUE KEY uq_username (' . ident('col_username') . ")) $e";
    $s['channels'] = 'CREATE TABLE IF NOT EXISTS ' . t('channels') . " (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT, slug VARCHAR(64) NOT NULL, name VARCHAR(64) NOT NULL,
        type ENUM('text','voice') NOT NULL DEFAULT 'text', created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id), UNIQUE KEY uq_slug (slug)) $e";
    $s['conversations'] = 'CREATE TABLE IF NOT EXISTS ' . t('conversations') . " (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT, user_a INT UNSIGNED NOT NULL, user_b INT UNSIGNED NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, last_message_at DATETIME NULL,
        PRIMARY KEY (id), UNIQUE KEY uq_pair (user_a,user_b), KEY idx_b (user_b)) $e";
    $s['participants'] = 'CREATE TABLE IF NOT EXISTS ' . t('participants') . " (
        conversation_id INT UNSIGNED NOT NULL, user_id INT UNSIGNED NOT NULL,
        PRIMARY KEY (conversation_id,user_id), KEY idx_user (user_id)) $e";
    $s['messages'] = 'CREATE TABLE IF NOT EXISTS ' . t('messages') . " (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, channel_id INT UNSIGNED NULL, conversation_id INT UNSIGNED NULL, group_id INT UNSIGNED NULL,
        user_id INT UNSIGNED NOT NULL, body TEXT NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, edited_at DATETIME NULL,
        reply_to_id BIGINT UNSIGNED NULL,
        PRIMARY KEY (id), KEY idx_channel (channel_id,id), KEY idx_conv (conversation_id,id), KEY idx_group (group_id,id), KEY idx_channel_edited (channel_id,edited_at), KEY idx_conv_edited (conversation_id,edited_at), KEY idx_group_edited (group_id,edited_at), KEY idx_reply_to (reply_to_id)) $e";
    $s['message_reactions'] = 'CREATE TABLE IF NOT EXISTS ' . t('message_reactions') . " (
        message_id BIGINT UNSIGNED NOT NULL, user_id INT UNSIGNED NOT NULL, emoji VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (message_id,user_id,emoji), KEY idx_reaction_message (message_id)) $e";
    $s['message_bookmarks'] = 'CREATE TABLE IF NOT EXISTS ' . t('message_bookmarks') . " (
        user_id INT UNSIGNED NOT NULL, message_id BIGINT UNSIGNED NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (user_id,message_id), KEY idx_bookmark_message (message_id)) $e";
    $s['message_pins'] = 'CREATE TABLE IF NOT EXISTS ' . t('message_pins') . " (
        target VARCHAR(16) NOT NULL, message_id BIGINT UNSIGNED NOT NULL, pinned_by INT UNSIGNED NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (target,message_id), KEY idx_pin_created (target,created_at)) $e";
    $s['thread_replies'] = 'CREATE TABLE IF NOT EXISTS ' . t('thread_replies') . " (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, parent_message_id BIGINT UNSIGNED NOT NULL, target VARCHAR(16) NOT NULL,
        user_id INT UNSIGNED NOT NULL, body TEXT NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id), KEY idx_thread_parent (parent_message_id,id), KEY idx_thread_target (target,id)) $e";
    $s['polls'] = 'CREATE TABLE IF NOT EXISTS ' . t('polls') . " (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, target VARCHAR(16) NOT NULL, created_by INT UNSIGNED NOT NULL,
        question VARCHAR(240) NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id), KEY idx_poll_target (target,id)) $e";
    $s['poll_options'] = 'CREATE TABLE IF NOT EXISTS ' . t('poll_options') . " (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, poll_id BIGINT UNSIGNED NOT NULL, option_text VARCHAR(160) NOT NULL,
        PRIMARY KEY (id), KEY idx_poll_option (poll_id,id)) $e";
    $s['poll_votes'] = 'CREATE TABLE IF NOT EXISTS ' . t('poll_votes') . " (
        poll_id BIGINT UNSIGNED NOT NULL, option_id BIGINT UNSIGNED NOT NULL, user_id INT UNSIGNED NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (poll_id,user_id), KEY idx_poll_vote_option (option_id)) $e";
    $s['message_edits'] = 'CREATE TABLE IF NOT EXISTS ' . t('message_edits') . " (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, message_id BIGINT UNSIGNED NOT NULL, user_id INT UNSIGNED NOT NULL,
        old_body TEXT NOT NULL, edited_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (id),
        KEY idx_message_edits (message_id,id), KEY idx_editor (user_id,edited_at)) $e";
    $s['reads'] = 'CREATE TABLE IF NOT EXISTS ' . t('reads') . " (
        user_id INT UNSIGNED NOT NULL, target VARCHAR(16) NOT NULL, last_read_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id,target)) $e";
    $s['presence'] = 'CREATE TABLE IF NOT EXISTS ' . t('presence') . " (
        user_id INT UNSIGNED NOT NULL, last_seen DATETIME NOT NULL, PRIMARY KEY (user_id), KEY idx_seen (last_seen)) $e";
    $s['profiles'] = 'CREATE TABLE IF NOT EXISTS ' . t('profiles') . " (
        user_id INT UNSIGNED NOT NULL, color VARCHAR(7) NOT NULL DEFAULT '', PRIMARY KEY (user_id)) $e";
    $s['calls'] = 'CREATE TABLE IF NOT EXISTS ' . t('calls') . " (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT, conversation_id INT UNSIGNED NOT NULL, caller_id INT UNSIGNED NOT NULL,
        callee_id INT UNSIGNED NOT NULL, kind ENUM('voice','video') NOT NULL DEFAULT 'voice',
        status ENUM('ringing','active','ended','declined','missed','cancelled') NOT NULL DEFAULT 'ringing',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, answered_at DATETIME NULL, ended_at DATETIME NULL,
        PRIMARY KEY (id), KEY idx_callee (callee_id,status), KEY idx_caller (caller_id,status), KEY idx_status (status,created_at)) $e";
    $s['signals'] = 'CREATE TABLE IF NOT EXISTS ' . t('signals') . " (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, scope VARCHAR(32) NOT NULL, from_user INT UNSIGNED NOT NULL,
        to_user INT UNSIGNED NOT NULL, type VARCHAR(16) NOT NULL, payload MEDIUMTEXT NOT NULL,
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (id), KEY idx_to (to_user,id), KEY idx_created (created_at)) $e";
    $s['voice'] = 'CREATE TABLE IF NOT EXISTS ' . t('voice') . " (
        user_id INT UNSIGNED NOT NULL, channel_id INT UNSIGNED NOT NULL, muted TINYINT NOT NULL DEFAULT 0,
        joined_at DATETIME NOT NULL, last_ping DATETIME NOT NULL, PRIMARY KEY (user_id), KEY idx_ch (channel_id,last_ping)) $e";
    $s['rate'] = 'CREATE TABLE IF NOT EXISTS ' . t('rate') . " (
        user_id BIGINT UNSIGNED NOT NULL, action VARCHAR(24) NOT NULL, win_start DATETIME NOT NULL, cnt INT NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id,action)) $e";
    $s['blocks'] = 'CREATE TABLE IF NOT EXISTS ' . t('blocks') . " (
        blocker_id INT UNSIGNED NOT NULL, blocked_id INT UNSIGNED NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (blocker_id,blocked_id), KEY idx_blocked (blocked_id)) $e";
    $s['groups'] = 'CREATE TABLE IF NOT EXISTS ' . t('groups') . " (
        id INT UNSIGNED NOT NULL AUTO_INCREMENT, name VARCHAR(40) NOT NULL, icon VARCHAR(48) NULL, created_by INT UNSIGNED NOT NULL,
        invite_policy ENUM('members','admins') NOT NULL DEFAULT 'members', created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        last_message_at DATETIME NULL, PRIMARY KEY (id)) $e";
    $s['group_members'] = 'CREATE TABLE IF NOT EXISTS ' . t('group_members') . " (
        group_id INT UNSIGNED NOT NULL, user_id INT UNSIGNED NOT NULL, role ENUM('owner','admin','member') NOT NULL DEFAULT 'member',
        joined_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (group_id,user_id), KEY idx_user (user_id)) $e";
    $s['settings'] = 'CREATE TABLE IF NOT EXISTS ' . t('settings') . " (k VARCHAR(40) NOT NULL, v TEXT NOT NULL, PRIMARY KEY (k)) $e";
    $s['admins'] = 'CREATE TABLE IF NOT EXISTS ' . t('admins') . " (
        user_id INT UNSIGNED NOT NULL, granted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (user_id)) $e";
    $s['friend_requests'] = 'CREATE TABLE IF NOT EXISTS ' . t('friend_requests') . " (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, sender_id INT UNSIGNED NOT NULL, recipient_id INT UNSIGNED NOT NULL,
        status ENUM('pending','accepted','declined') NOT NULL DEFAULT 'pending', created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id), UNIQUE KEY uq_friend_pair (sender_id,recipient_id), KEY idx_recipient_status (recipient_id,status), KEY idx_sender_status (sender_id,status)) $e";
    $s['user_preferences'] = 'CREATE TABLE IF NOT EXISTS ' . t('user_preferences') . " (user_id INT UNSIGNED NOT NULL, pref_key VARCHAR(40) NOT NULL, pref_value TEXT NOT NULL, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP, PRIMARY KEY (user_id,pref_key)) $e";
    return $s;
}

function get_setting($k) { $v = val('SELECT v FROM ' . t('settings') . ' WHERE k=?', [$k]); return $v === null ? null : (string)$v; }
function set_setting($k, $v) { q('INSERT INTO ' . t('settings') . ' (k,v) VALUES (?,?) ON DUPLICATE KEY UPDATE v=VALUES(v)', [$k, $v]); }
/** Admin feature switches (Settings page). Missing/unreadable setting => the default, so a hiccup never blocks calls, friend requests or sign-ups. */
if (!function_exists('feature_enabled')) {
    function feature_enabled($key, $default = true) {
        try { $raw = get_setting('admin_' . preg_replace('/[^a-z_]/', '', (string)$key)); }
        catch (Throwable $e) { return (bool)$default; }
        return ($raw === null || $raw === '') ? (bool)$default : ((string)$raw === '1');
    }
}
/** Writes one row to the admin audit log (creates the table on first use). Never throws. */
if (!function_exists('admin_audit')) {
    function admin_audit($actor, $action, $type = '', $id = '', $details = '', $status = 'success') {
        try {
            q('CREATE TABLE IF NOT EXISTS ' . t('admin_audit') . " (id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT, actor_id INT UNSIGNED NULL, action VARCHAR(64) NOT NULL,
                target_type VARCHAR(32) NOT NULL DEFAULT '', target_id VARCHAR(80) NOT NULL DEFAULT '', details VARCHAR(500) NOT NULL DEFAULT '', status VARCHAR(16) NOT NULL DEFAULT 'success',
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (id), KEY idx_audit_time (created_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
            q('INSERT INTO ' . t('admin_audit') . ' (actor_id,action,target_type,target_id,details,status) VALUES (?,?,?,?,?,?)',
              [(int)$actor, mb_substr((string)$action, 0, 64), mb_substr((string)$type, 0, 32), mb_substr((string)$id, 0, 80), mb_substr((string)$details, 0, 500), mb_substr((string)$status, 0, 16)]);
        } catch (Throwable $e) { error_log('[vexa] admin_audit: ' . $e->getMessage()); }
    }
}
function tname($n) { return preg_replace('/[^A-Za-z0-9_]/', '', cfg('prefix', 'chat_')) . $n; }
function col_exists($tbl, $col) {
    return (int)val('SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?', [tname($tbl), $col]) > 0;
}
function idx_exists($tbl, $idx) {
    return (int)val('SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND INDEX_NAME=?', [tname($tbl), $idx]) > 0;
}
const SCHEMA_VERSION = '7';

/** Adds new columns to tables created by v1. Checks information_schema first, so it works on MySQL and MariaDB and never touches data. */
function migrate() {
    $log = [];
    $adds = [
        ['messages', 'group_id', 'INT UNSIGNED NULL'], ['messages', 'edited_at', 'DATETIME NULL'],
        ['messages', 'reply_to_id', 'BIGINT UNSIGNED NULL'],
        ['profiles', 'display_name', 'VARCHAR(40) NULL'], ['profiles', 'bio', 'VARCHAR(190) NULL'], ['profiles', 'pronouns', 'VARCHAR(24) NULL'],
        ['profiles', 'avatar', 'VARCHAR(48) NULL'], ['profiles', 'banner', 'VARCHAR(48) NULL'], ['profiles', 'suspended', 'TINYINT NOT NULL DEFAULT 0'],
        ['voice', 'room', "VARCHAR(24) NOT NULL DEFAULT 'voice'"], ['voice', 'kind', "VARCHAR(5) NOT NULL DEFAULT 'voice'"], ['voice', 'cam', 'TINYINT NOT NULL DEFAULT 0'],
    ];
    foreach ($adds as $a) {
        if (!col_exists($a[0], $a[1])) { db()->exec('ALTER TABLE ' . t($a[0]) . ' ADD COLUMN `' . $a[1] . '` ' . $a[2]); $log[] = "Added column {$a[0]}.{$a[1]}"; }
    }
    if (!idx_exists('messages', 'idx_group')) { db()->exec('ALTER TABLE ' . t('messages') . ' ADD KEY idx_group (group_id,id)'); $log[] = 'Added index messages.idx_group'; }
    if (!idx_exists('messages', 'idx_reply_to')) { db()->exec('ALTER TABLE ' . t('messages') . ' ADD KEY idx_reply_to (reply_to_id)'); $log[] = 'Added index messages.idx_reply_to'; }
    foreach ([['idx_channel_edited','channel_id'],['idx_conv_edited','conversation_id'],['idx_group_edited','group_id']] as $ix) { if (!idx_exists('messages', $ix[0])) { db()->exec('ALTER TABLE ' . t('messages') . ' ADD KEY `' . $ix[0] . '` (`' . $ix[1] . '`,edited_at)'); $log[] = 'Added index messages.' . $ix[0]; } }
    if (!idx_exists('voice', 'idx_room')) { db()->exec('ALTER TABLE ' . t('voice') . ' ADD KEY idx_room (room,last_ping)'); }
    set_setting('schema', SCHEMA_VERSION);
    return $log;
}

/** Called on page load: upgrades an older installation automatically (idempotent). */
function ensure_schema() {
    try { if (get_setting('schema') === SCHEMA_VERSION) return; } catch (PDOException $e) { /* settings table missing: old install */ }
    run_install();
}

function admin_hash() { $h = cfg('admin_code_hash'); try { $d = get_setting('admin_code_hash'); } catch (Throwable $e) { $d = null; } return $d ?: ($h ?: ''); }
function set_admin_code($code) { set_setting('admin_code_hash', password_hash($code, PASSWORD_DEFAULT)); }

/** Creates #general (text) and General Voice exactly once (unique slug + INSERT IGNORE = race-safe). */
function ensure_general() {
    static $r = null;
    if ($r) return $r;
    $get = function () {
        $o = [];
        foreach (rows('SELECT id,slug FROM ' . t('channels') . " WHERE slug IN ('general','general-voice')") as $c) $o[$c['slug']] = (int)$c['id'];
        return $o;
    };
    $o = $get();
    if (count($o) < 2) {
        q('INSERT IGNORE INTO ' . t('channels') . " (slug,name,type) VALUES ('general','general','text'),('general-voice','General Voice','voice')");
        $o = $get();
    }
    return $r = ['text' => $o['general'], 'voice' => $o['general-voice']];
}

function run_install() {
    $log = [];
    foreach (schema_statements() as $name => $sql) { db()->exec($sql); $log[] = "Table ready: $name"; }
    foreach (migrate() as $m) $log[] = $m;
    $g = ensure_general();
    $log[] = "#general ready (channel id {$g['text']}) and General Voice ready (channel id {$g['voice']})";
    return $log;
}