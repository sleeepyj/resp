<?php
/* Vexa feature helpers: reactions (any emoji + sticker reactions), polls, advanced search.
 * Self-contained: every table/column it needs is created or widened on demand. */

function vx_prefix_col_info($table, $col) {
    try {
        return row('SELECT CHARACTER_MAXIMUM_LENGTH AS len FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?', [tname($table), $col]);
    } catch (Throwable $e) { return null; }
}

/** Makes message_reactions.emoji VARCHAR(64) utf8mb4_bin (and adds created_at). Safe to call on every request.
 *  ROOT CAUSE of "only one emoji sticks": the column used a *_unicode_ci collation, where many different emoji
 *  compare as EQUAL. The primary key (message_id,user_id,emoji) then treated a 2nd emoji from the same person as a
 *  duplicate and INSERT IGNORE silently dropped it. Binary collation makes every distinct emoji distinct. */
function ensure_reaction_schema() {
    static $done = false; if ($done) return; $done = true;
    try {
        $c = row('SELECT CHARACTER_MAXIMUM_LENGTH AS len, COLLATION_NAME AS coll FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?', [tname('message_reactions'), 'emoji']);
        if ($c && ((int)$c['len'] < 64 || strtolower((string)$c['coll']) !== 'utf8mb4_bin'))
            q('ALTER TABLE ' . t('message_reactions') . ' MODIFY emoji VARCHAR(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL');
    } catch (Throwable $e) { error_log('[vexa] reaction collation fix: ' . $e->getMessage()); }
    try {
        if (!vx_prefix_col_info('message_reactions', 'created_at'))
            q('ALTER TABLE ' . t('message_reactions') . ' ADD COLUMN created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP');
    } catch (Throwable $e) { error_log('[vexa] reaction created_at: ' . $e->getMessage()); }
}

function vx_reaction_valid($e) {
    if (!is_string($e) || $e === '' || strlen($e) > 64) return false;
    if (preg_match('/^stk:[a-f0-9]{32}$/', $e)) return true;               /* sticker reaction */
    if (preg_match('/[\s\x00-\x1F<>&"\'\\\\]/u', $e)) return false;
    if (preg_match('/^[\x00-\x7F]+$/', $e)) return false;                  /* plain ASCII text is not an emoji */
    return (function_exists('mb_strlen') ? mb_strlen($e, 'UTF-8') : strlen($e)) <= 16;
}

/** Reactions for many messages: [messageId => [ {emoji,count,mine,users:[names, max 10]} ]] */
function vx_reactions_for_ids(array $ids, $uid) {
    $ids = array_values(array_unique(array_filter(array_map('intval', $ids))));
    if (!$ids) return [];
    ensure_reaction_schema();
    $ph = implode(',', array_fill(0, count($ids), '?'));
    $rs = rows('SELECT r.message_id,r.emoji,r.user_id,COALESCE(NULLIF(pr.display_name,\'\'),u.' . ident('col_username') . ',\'Someone\') AS nm
        FROM ' . t('message_reactions') . ' r
        LEFT JOIN ' . users_t() . ' u ON u.' . ident('col_id') . '=r.user_id
        LEFT JOIN ' . t('profiles') . ' pr ON pr.user_id=r.user_id
        WHERE r.message_id IN (' . $ph . ') ORDER BY r.message_id, r.created_at, r.user_id', $ids);
    $out = [];
    foreach ($rs as $r) {
        $mid = (int)$r['message_id']; $e = (string)$r['emoji'];
        if (!isset($out[$mid][$e])) $out[$mid][$e] = ['emoji' => $e, 'count' => 0, 'mine' => false, 'users' => []];
        $out[$mid][$e]['count']++;
        if ((int)$r['user_id'] === (int)$uid) $out[$mid][$e]['mine'] = true;
        if (count($out[$mid][$e]['users']) < 10) $out[$mid][$e]['users'][] = (string)$r['nm'];
    }
    foreach ($out as $mid => $list) $out[$mid] = array_values($list);
    return $out;
}

/** Replaces each message's `reactions` with the richer version (users + any emoji). */
function vx_decorate($msgs, $uid) {
    if (!is_array($msgs) || !$msgs) return $msgs;
    try {
        $ids = []; foreach ($msgs as $m) if (is_array($m) && !empty($m['id'])) $ids[] = (int)$m['id'];
        $map = vx_reactions_for_ids($ids, $uid);
        foreach ($msgs as $i => $m) if (is_array($m)) $msgs[$i]['reactions'] = $map[(int)($m['id'] ?? 0)] ?? [];
    } catch (Throwable $e) { error_log('[vexa] vx_decorate: ' . $e->getMessage()); }
    try { /* top role colour/name for each author */
        $uids = []; foreach ($msgs as $m) if (is_array($m) && !empty($m['user_id'])) $uids[] = (int)$m['user_id'];
        $rm = vx_roles_for_users($uids);
        foreach ($msgs as $i => $m) if (is_array($m)) { $top = $rm[(int)($m['user_id'] ?? 0)][0] ?? null; if ($top) { $msgs[$i]['role_color'] = $top['color']; $msgs[$i]['role_name'] = $top['name']; } }
    } catch (Throwable $e) { error_log('[vexa] vx_decorate roles: ' . $e->getMessage()); }
    return $msgs;
}


/* ===================== roles + richer polls ===================== */
function vx_has_pk_col($table, $col) {
    return (int)val("SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND INDEX_NAME='PRIMARY' AND COLUMN_NAME=?", [tname($table), $col]) > 0;
}
/** Creates the roles tables and upgrades polls (multi-choice, end time, closed flag). Idempotent, runs once per request. */
function ensure_extras_schema() {
    static $done = false; if ($done) return; $done = true;
    $e = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    try {
        q('CREATE TABLE IF NOT EXISTS ' . t('roles') . " (id INT UNSIGNED NOT NULL AUTO_INCREMENT, name VARCHAR(32) NOT NULL, color VARCHAR(7) NOT NULL DEFAULT '#8b5cf6',
            position INT NOT NULL DEFAULT 0, show_badge TINYINT NOT NULL DEFAULT 1, permissions TEXT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (id)) $e");
        q('CREATE TABLE IF NOT EXISTS ' . t('user_roles') . " (user_id INT UNSIGNED NOT NULL, role_id INT UNSIGNED NOT NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY (user_id,role_id), KEY idx_role (role_id)) $e");
        if (!col_exists('roles', 'permissions')) q('ALTER TABLE ' . t('roles') . ' ADD COLUMN permissions TEXT NULL');
    } catch (Throwable $x) { error_log('[vexa] roles schema: ' . $x->getMessage()); }
    try {
        if (!col_exists('polls', 'multi'))    q('ALTER TABLE ' . t('polls') . ' ADD COLUMN multi TINYINT NOT NULL DEFAULT 0');
        if (!col_exists('polls', 'ends_at'))  q('ALTER TABLE ' . t('polls') . ' ADD COLUMN ends_at DATETIME NULL');
        if (!col_exists('polls', 'closed'))   q('ALTER TABLE ' . t('polls') . ' ADD COLUMN closed TINYINT NOT NULL DEFAULT 0');
        if (!vx_has_pk_col('poll_votes', 'option_id')) q('ALTER TABLE ' . t('poll_votes') . ' DROP PRIMARY KEY, ADD PRIMARY KEY (poll_id,user_id,option_id)');
    } catch (Throwable $x) { error_log('[vexa] polls schema: ' . $x->getMessage()); }
}
function vx_clean_color($c, $def = '#8b5cf6') { $c = trim((string)$c); return preg_match('/^#[0-9a-fA-F]{6}$/', $c) ? strtolower($c) : $def; }

/** [userId => [ {id,name,color,badge}, ... highest position first ]] */
function vx_roles_for_users(array $uids) {
    $uids = array_values(array_unique(array_filter(array_map('intval', $uids)))); if (!$uids) return [];
    ensure_extras_schema();
    $ph = implode(',', array_fill(0, count($uids), '?')); $out = [];
    foreach (rows('SELECT ur.user_id,r.id,r.name,r.color,r.show_badge FROM ' . t('user_roles') . ' ur JOIN ' . t('roles') . ' r ON r.id=ur.role_id WHERE ur.user_id IN (' . $ph . ') ORDER BY r.position DESC, r.id ASC', $uids) as $r)
        $out[(int)$r['user_id']][] = ['id' => (int)$r['id'], 'name' => (string)$r['name'], 'color' => (string)$r['color'], 'badge' => (int)$r['show_badge']];
    return $out;
}

/** Full poll objects for the given ids (already checked to belong to the right conversation). */
function vx_poll_payload(array $pids, $uid) {
    $pids = array_values(array_unique(array_filter(array_map('intval', $pids)))); if (!$pids) return [];
    ensure_extras_schema(); $isAdm = is_admin($uid);
    $ph = implode(',', array_fill(0, count($pids), '?')); $out = [];
    foreach (rows('SELECT p.id,p.question,p.created_by,p.multi,p.closed,UNIX_TIMESTAMP(p.created_at) AS ts,UNIX_TIMESTAMP(p.ends_at) AS ends,(p.ends_at IS NOT NULL AND p.ends_at<=NOW()) AS expired FROM ' . t('polls') . ' p WHERE p.id IN (' . $ph . ')', $pids) as $p) {
        $out[(int)$p['id']] = ['id' => (int)$p['id'], 'question' => (string)$p['question'], 'multi' => (int)$p['multi'] === 1, 'ts' => (int)$p['ts'], 'ends' => (int)($p['ends'] ?? 0),
            'closed' => (int)$p['closed'] === 1 || (int)$p['expired'] === 1, 'can_close' => ((int)$p['created_by'] === (int)$uid) || $isAdm, 'options' => [], 'voters' => 0, 'total' => 0];
    }
    foreach (rows('SELECT o.id,o.poll_id,o.option_text,COUNT(v.user_id) AS votes,MAX(v.user_id=?) AS mine FROM ' . t('poll_options') . ' o LEFT JOIN ' . t('poll_votes') . ' v ON v.option_id=o.id WHERE o.poll_id IN (' . $ph . ') GROUP BY o.id,o.poll_id,o.option_text ORDER BY o.id', array_merge([(int)$uid], $pids)) as $o) {
        $pid = (int)$o['poll_id']; if (!isset($out[$pid])) continue;
        $out[$pid]['options'][] = ['id' => (int)$o['id'], 'text' => (string)$o['option_text'], 'votes' => (int)$o['votes'], 'mine' => (int)$o['mine'] === 1];
        $out[$pid]['total'] += (int)$o['votes'];
    }
    foreach (rows('SELECT poll_id,COUNT(DISTINCT user_id) AS n FROM ' . t('poll_votes') . ' WHERE poll_id IN (' . $ph . ') GROUP BY poll_id', $pids) as $v)
        if (isset($out[(int)$v['poll_id']])) $out[(int)$v['poll_id']]['voters'] = (int)$v['n'];
    return $out;
}
