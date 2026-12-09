<?php
require __DIR__ . '/includes/bootstrap.php';
require __DIR__ . '/includes/schema.php';
require __DIR__ . '/includes/chat.php';
require __DIR__ . '/includes/media.php';
require __DIR__ . '/includes/stickers.php';
require __DIR__ . '/includes/features.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail(405, 'POST required.');
check_csrf($_SERVER['HTTP_X_CSRF_TOKEN'] ?? '');
if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'multipart/form-data') === 0) {
    if (!$_POST && !$_FILES && (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > 0) fail(413, 'The upload is larger than the server allows. Choose a smaller image.');
    $in = $_POST;
} else {
    $in = json_decode(file_get_contents('php://input') ?: '[]', true);
    if (!is_array($in)) $in = [];
}
$action = preg_replace('/[^a-z_]/', '', (string)($_GET['a'] ?? ''));

/** Adds m.reply_to = {id,name,body,deleted} to messages that are replies (only when chat.php did not already). */
function attach_replies($msgs) {
    if (!is_array($msgs) || !$msgs) return $msgs;
    $ids = [];
    foreach ($msgs as $m) if (is_array($m) && !isset($m['reply_to']) && !empty($m['id'])) $ids[] = (int)$m['id'];
    if (!$ids) return $msgs;
    try {
        $ph = implode(',', array_fill(0, count($ids), '?'));
        $link = [];
        foreach (rows('SELECT id,reply_to_id FROM ' . t('messages') . ' WHERE reply_to_id IS NOT NULL AND id IN (' . $ph . ')', $ids) as $r) $link[(int)$r['id']] = (int)$r['reply_to_id'];
        if (!$link) return $msgs;
        $pids = array_values(array_unique(array_values($link)));
        $pp = implode(',', array_fill(0, count($pids), '?'));
        $par = [];
        foreach (rows('SELECT m.id,m.body,COALESCE(NULLIF(pr.display_name,\'\'),u.' . ident('col_username') . ',\'Deleted user\') AS nm FROM ' . t('messages') . ' m
            LEFT JOIN ' . users_t() . ' u ON u.' . ident('col_id') . '=m.user_id
            LEFT JOIN ' . t('profiles') . ' pr ON pr.user_id=m.user_id WHERE m.id IN (' . $pp . ')', $pids) as $r) $par[(int)$r['id']] = $r;
        foreach ($msgs as $i => $m) {
            $id = (int)($m['id'] ?? 0);
            if (!isset($link[$id])) continue;
            $pid = $link[$id];
            $body = isset($par[$pid]) ? (string)$par[$pid]['body'] : '';
            if (preg_match('/^\[file:[a-f0-9]{32}\.[a-z0-9]{1,8}\|([^|]*)\|[^\]]+\]$/', $body, $fm)) $body = '📎 ' . $fm[1];
            $msgs[$i]['reply_to'] = ['id' => $pid, 'name' => isset($par[$pid]) ? (string)$par[$pid]['nm'] : 'Unknown', 'body' => $body, 'deleted' => !isset($par[$pid])];
        }
    } catch (Throwable $e) { error_log('[vexa] attach_replies: ' . $e->getMessage()); }
    return $msgs;
}

function ids_from($v) {
    if (is_string($v)) $v = json_decode($v, true);
    return is_array($v) ? array_values(array_unique(array_filter(array_map('intval', $v)))) : [];
}
/** Verifies each candidate exists, is active, and has no block relation with $actor. Generic message so blocks are never revealed. */
function check_candidates($actor, array $ids) {
    $users = users_by_ids($ids);
    foreach ($ids as $id) {
        if (!isset($users[$id]) || $users[$id]['suspended'] || blocked_pair($actor, $id))
            fail(403, (isset($users[$id]) ? $users[$id]['name'] : 'That user') . " can't be added to this group.");
    }
}
function file_given($k) { return isset($_FILES[$k]) && ($_FILES[$k]['error'] ?? 4) !== UPLOAD_ERR_NO_FILE; }

try {
    $me = current_user();
    if (!$me) fail(401, 'Your session has expired. Please log in again.');
    $uid = $me['id'];
    if ($action !== 'logout') session_write_close();   // release the session lock so parallel polls never queue
    set_time_limit(25);
    $g = ensure_general();
    touch_presence($uid);

    if (strpos($action, 'admin_console') === 0) $GLOBALS['vx_iso_times'] = true;   // admin responses carry real UTC timestamps
    switch ($action) {

    /* ---------------- polling ---------------- */
    case 'poll': {
        $out = ['t' => time()];
        $tg = target_parse($in['target'] ?? '', $uid, false);
        $after = max(0, (int)($in['after'] ?? 0));
        if ($tg) {
            $out['target'] = $tg['key'];
            $out['initial'] = $after === 0;
            $out['messages'] = attach_replies(vx_decorate(fetch_messages($tg, $uid, $after), $uid));
            if (!empty($in['rx_ids']) && is_array($in['rx_ids'])) {
                $rxIds = array_slice(array_values(array_unique(array_map('intval', $in['rx_ids']))), 0, 150);
                if ($rxIds) {
                    $okIds = array_map('intval', array_column(rows('SELECT id FROM ' . t('messages') . ' WHERE ' . $tg['col'] . '=? AND id IN (' . implode(',', array_fill(0, count($rxIds), '?')) . ')', array_merge([$tg['id']], $rxIds)), 'id'));
                    $out['rx'] = (object)vx_reactions_for_ids($okIds, $uid);
                    $out['rx_scope'] = array_values($okIds);
                }
            }
            if (!empty($in['read'])) mark_read($uid, $tg);
            if ($tg['kind'] === 'd') $out['peer_read'] = peer_read($tg);
            if ($tg['kind'] === 'g') $out['readers'] = group_readers($tg, $uid);
        } else {
            $out['target'] = (string)($in['target'] ?? '');
        }
        q('DELETE FROM ' . t('voice') . ' WHERE last_ping < NOW() - INTERVAL 25 SECOND');
        if (!empty($in['voice'])) q('UPDATE ' . t('voice') . ' SET last_ping=NOW(), muted=?, cam=? WHERE user_id=?', [empty($in['muted']) ? 0 : 1, empty($in['cam']) ? 0 : 1, $uid]);
        $out['side'] = [
            'general_unread' => general_unread($uid, $g['text']),
            'convs'  => conversation_list($uid),
            'groups' => group_list($uid),
            'online' => (int)val('SELECT COUNT(*) FROM ' . t('presence') . ' WHERE last_seen > NOW() - INTERVAL 45 SECOND'),
            'voice'  => voice_members($uid),
            'gcalls' => gcalls($uid),
        ];
        if (!empty($in['full'])) { $out['members'] = all_users(); $out['total_users'] = (int)val('SELECT COUNT(*) FROM ' . users_t()); }

        expire_stale_calls();
        $inc = row('SELECT id,kind,caller_id FROM ' . t('calls') . " WHERE callee_id=? AND status='ringing' ORDER BY id DESC LIMIT 1", [$uid]);
        $out['incoming'] = null;
        $out['friend_requests'] = (int)val("SELECT COUNT(*) FROM " . t('friend_requests') . " WHERE recipient_id=? AND status='pending'", [$uid]);
        $out['friend_request_latest'] = array_map(function($fr) { return ['id'=>(int)$fr['id'],'user'=>['id'=>(int)$fr['sender_id'],'username'=>$fr['username'],'name'=>trim((string)$fr['display_name'])!==''?$fr['display_name']:$fr['username'],'avatar'=>(string)$fr['avatar'],'color'=>(string)$fr['color'],'online'=>(int)$fr['online']]]; }, rows("SELECT f.id,f.sender_id,u." . ident('col_username') . " AS username,pr.display_name,pr.avatar,pr.color,IF(p.last_seen>NOW()-INTERVAL 45 SECOND,1,0) AS online FROM " . t('friend_requests') . " f JOIN " . users_t() . " u ON u." . ident('col_id') . "=f.sender_id LEFT JOIN " . t('profiles') . " pr ON pr.user_id=f.sender_id LEFT JOIN " . t('presence') . " p ON p.user_id=f.sender_id WHERE f.recipient_id=? AND f.status='pending' ORDER BY f.id DESC LIMIT 5", [$uid]));
        if ($inc && !blocked_pair($uid, (int)$inc['caller_id'])) {
            $p = get_user($inc['caller_id']);
            if ($p) $out['incoming'] = ['id' => (int)$inc['id'], 'kind' => $inc['kind'], 'peer' => $p];
        }
        if (($cid = (int)($in['call'] ?? 0)) > 0) $out['call'] = call_state($cid, $uid);
        $out['announcement'] = row("SELECT id,title,body,created_at FROM " . t('admin_announcements') . " WHERE status='published' AND (starts_at IS NULL OR starts_at<=NOW()) AND (expires_at IS NULL OR expires_at>NOW()) ORDER BY id DESC LIMIT 1");
        $sig = max(0, (int)($in['sig'] ?? 0));
        $out['signals'] = array_map(function ($s) {
            return ['id' => (int)$s['id'], 'scope' => $s['scope'], 'from' => (int)$s['from_user'], 'type' => $s['type'], 'payload' => $s['payload']];
        }, rows('SELECT id,scope,from_user,type,payload FROM ' . t('signals') . ' WHERE to_user=? AND id>? ORDER BY id ASC LIMIT 200', [$uid, $sig]));
        if (mt_rand(1, 25) === 1) {
            q('DELETE FROM ' . t('signals') . ' WHERE created_at < NOW() - INTERVAL 3 MINUTE');
            q('DELETE FROM ' . t('rate') . ' WHERE win_start < NOW() - INTERVAL 1 HOUR');
        }
        out($out);
    }

    /* ---------------- attachments and GIF provider ---------------- */
    case 'klipy_search': {
        $key = trim((string)cfg('klipy_api_key', ''));
        if ($key === '') fail(503, 'GIF search is not configured yet. Create a KLIPY API key and add klipy_api_key to config.php.');
        $qstr = trim(mb_substr((string)($in['q'] ?? ''), 0, 80));
        // KLIPY's Tenor-compatible v2 API uses /featured for trending results.
        $isTrending = (($in['type'] ?? '') === 'trending');
        $endpoint = $isTrending ? 'featured' : 'search';
        $params = [
            'key' => $key,
            'client_key' => 'vexa_app',
            'limit' => 24,
            'media_filter' => 'tinygif,gif',
            'contentfilter' => 'medium',
        ];
        if (!$isTrending) $params['q'] = ($qstr !== '' ? $qstr : 'hello');
        $url = 'https://api.klipy.com/v2/' . $endpoint . '?' . http_build_query($params, '', '&', PHP_QUERY_RFC3986);
        $ctx = stream_context_create(['http' => [
            'timeout' => 12,
            'ignore_errors' => true,
            'header' => "Accept: application/json\r\nUser-Agent: VexaGIFPicker/1.0\r\n",
        ]]);
        $raw = @file_get_contents($url, false, $ctx);
        $status = 0;
        foreach (($http_response_header ?? []) as $h) if (preg_match('~^HTTP/\S+\s+(\d{3})~', $h, $match)) $status = (int)$match[1];
        if ($raw === false || $raw === '') fail(502, 'KLIPY could not be reached from this host. Check that outbound HTTPS requests are allowed.');
        $data = json_decode($raw, true);
        if (!is_array($data)) fail(502, 'KLIPY returned an unreadable response (HTTP ' . $status . ').');
        if ($status < 200 || $status >= 300) {
            $providerMessage = (string)($data['error']['message'] ?? $data['message'] ?? $data['error'] ?? '');
            fail(502, 'KLIPY API error (HTTP ' . $status . ')' . ($providerMessage !== '' && !is_array($providerMessage) ? ': ' . mb_substr($providerMessage, 0, 180) : '.') . ' Check that your key is a KLIPY GIF API key with access to the v2 endpoint.');
        }
        $items = [];
        foreach (($data['results'] ?? []) as $g) {
            $m = $g['media_formats'] ?? [];
            $full = $m['gif']['url'] ?? ($m['mediumgif']['url'] ?? ($m['tinygif']['url'] ?? ''));
            $prev = $m['tinygif']['url'] ?? ($m['nanogif']['url'] ?? $full);
            if ($full && preg_match('~^https://(static\.klipy\.com|media\.klipy\.com)/~i', $full)) {
                if (!$prev || !preg_match('~^https://(static\.klipy\.com|media\.klipy\.com)/~i', $prev)) $prev = $full;
                $items[] = ['id'=>(string)($g['id'] ?? ''),'url'=>$full,'preview'=>$prev,'title'=>mb_substr((string)($g['title'] ?? $g['content_description'] ?? 'GIF'),0,120)];
            }
        }
        out(['results'=>$items]);
    }
    case 'attachment_upload': {
        $tg = target_parse($in['target'] ?? '', $uid, true);
        if (!file_given('file')) fail(400, 'Choose a file to upload.');
        $f = $_FILES['file'];
        if (($f['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) fail(422, 'The file upload failed.');
        if ((int)$f['size'] < 1 || (int)$f['size'] > 8 * 1024 * 1024) fail(413, 'Files must be 8 MB or smaller.');
        $orig = basename((string)$f['name']); $orig = preg_replace('/[^A-Za-z0-9._ -]/', '_', $orig); $orig = mb_substr($orig, 0, 100);
        $mime = function_exists('finfo_open') ? (new finfo(FILEINFO_MIME_TYPE))->file($f['tmp_name']) : 'application/octet-stream';
        $ext = strtolower(pathinfo($orig, PATHINFO_EXTENSION)); if (!preg_match('/^[a-z0-9]{1,8}$/', $ext)) $ext = 'bin';
        // MediaRecorder MIME sniffing varies by browser/host. If a known audio extension is reported as generic binary, normalize it safely.
        $audioExtMime = ['webm'=>'audio/webm','ogg'=>'audio/ogg','oga'=>'audio/ogg','opus'=>'audio/ogg','m4a'=>'audio/mp4','mp4'=>'audio/mp4','aac'=>'audio/aac','mp3'=>'audio/mpeg','wav'=>'audio/wav','flac'=>'audio/flac','3gp'=>'audio/3gpp','amr'=>'audio/amr'];
        if (($mime === 'application/octet-stream' || $mime === 'application/x-empty' || ($ext === 'webm' && $mime === 'video/webm')) && isset($audioExtMime[$ext])) $mime = $audioExtMime[$ext];
        $allowed = ['image/jpeg','image/png','image/gif','image/webp','audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav','audio/x-wav','audio/aac','audio/flac','audio/3gpp','audio/amr','application/pdf','text/plain','application/zip','application/x-7z-compressed','application/vnd.rar','text/csv','application/json','text/markdown','application/rtf','application/vnd.oasis.opendocument.text','application/vnd.oasis.opendocument.spreadsheet','application/vnd.oasis.opendocument.presentation','video/mp4','video/quicktime','video/webm','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/msword','application/vnd.ms-excel','application/vnd.ms-powerpoint'];
        if (!in_array($mime, $allowed, true)) fail(415, 'That file type is not supported. Supported audio: WebM, OGG, MP4/M4A, AAC, MP3, WAV, and FLAC; plus common images, documents, and archives.');
        $stored = bin2hex(random_bytes(16)) . '.' . $ext; $dir = uploads_dir();
        if (!move_uploaded_file($f['tmp_name'], $dir . '/' . $stored)) fail(500, 'Could not save the uploaded file.');
        @chmod($dir . '/' . $stored, 0644);
        $body = '[file:' . $stored . '|' . $orig . '|' . $mime . ']';
        if ($tg['kind'] === 'd' && (i_blocked($uid, $tg['peer']) || i_blocked($tg['peer'], $uid))) { @unlink($dir.'/'.$stored); fail(403, 'This conversation is unavailable.'); }
        q('INSERT INTO ' . t('messages') . ' (channel_id,conversation_id,group_id,user_id,body) VALUES (?,?,?,?,?)', [$tg['kind']==='c'?$tg['id']:null,$tg['kind']==='d'?$tg['id']:null,$tg['kind']==='g'?$tg['id']:null,$uid,$body]);
        $id=(int)db()->lastInsertId(); if($tg['kind']==='d') q('UPDATE '.t('conversations').' SET last_message_at=NOW() WHERE id=?',[$tg['id']]); if($tg['kind']==='g') q('UPDATE '.t('groups').' SET last_message_at=NOW() WHERE id=?',[$tg['id']]); set_read($uid,$tg['key'],$id);
        out(['id'=>$id,'name'=>$orig]);
    }
    /* ---------------- reactions, bookmarks, pins and search ---------------- */
    case 'msg_react': {
        $tg = target_parse($in['target'] ?? '', $uid, true); $mid = max(0, (int)($in['id'] ?? 0));
        $emoji = (string)($in['emoji'] ?? '');
        if (!vx_reaction_valid($emoji)) fail(422, 'That is not a valid emoji reaction.');
        if (strncmp($emoji, 'stk:', 4) === 0) { ensure_sticker_table(); if (!row('SELECT id FROM ' . t('stickers') . ' WHERE tok=? AND kind=\'upload\'', [substr($emoji, 4)])) fail(404, 'That sticker no longer exists.'); }
        $m = row('SELECT id FROM ' . t('messages') . ' WHERE id=? AND ' . $tg['col'] . '=?', [$mid,$tg['id']]);
        if (!$m) fail(404, 'Message not found in this conversation.');
        ensure_reaction_schema();
        $B = ' COLLATE utf8mb4_bin'; /* compare emoji byte-for-byte, whatever the column collation is */
        $exists = (int)val('SELECT COUNT(*) FROM ' . t('message_reactions') . ' WHERE message_id=? AND user_id=? AND emoji=?' . $B, [$mid,$uid,$emoji]);
        if ($exists) q('DELETE FROM ' . t('message_reactions') . ' WHERE message_id=? AND user_id=? AND emoji=?' . $B, [$mid,$uid,$emoji]);
        else {
            if (!(int)val('SELECT COUNT(*) FROM ' . t('message_reactions') . ' WHERE message_id=? AND emoji=?' . $B, [$mid,$emoji]) && (int)val('SELECT COUNT(DISTINCT emoji' . $B . ') FROM ' . t('message_reactions') . ' WHERE message_id=?', [$mid]) >= 20) fail(422, 'A message can have at most 20 different reactions.');
            q('INSERT IGNORE INTO ' . t('message_reactions') . ' (message_id,user_id,emoji) VALUES (?,?,?)', [$mid,$uid,$emoji]);
            if (!(int)val('SELECT COUNT(*) FROM ' . t('message_reactions') . ' WHERE message_id=? AND user_id=? AND emoji=?' . $B, [$mid,$uid,$emoji]))
                fail(500, 'Reaction could not be saved (database collation issue). Reload the page and try again.');
        }
        $map = vx_reactions_for_ids([$mid], $uid);
        out(['reactions' => $map[$mid] ?? []]);
    }
    case 'msg_reactors': {
        $tg = target_parse($in['target'] ?? '', $uid, true); $mid = max(0, (int)($in['id'] ?? 0));
        if (!row('SELECT id FROM ' . t('messages') . ' WHERE id=? AND ' . $tg['col'] . '=?', [$mid,$tg['id']])) fail(404, 'Message not found in this conversation.');
        ensure_reaction_schema();
        $rs = rows('SELECT r.emoji,r.user_id,COALESCE(NULLIF(pr.display_name,\'\'),u.' . ident('col_username') . ',\'Someone\') AS nm FROM ' . t('message_reactions') . ' r LEFT JOIN ' . users_t() . ' u ON u.' . ident('col_id') . '=r.user_id LEFT JOIN ' . t('profiles') . ' pr ON pr.user_id=r.user_id WHERE r.message_id=? ORDER BY r.created_at, r.user_id', [$mid]);
        $g = [];
        foreach ($rs as $r) $g[$r['emoji']][] = ['id' => (int)$r['user_id'], 'name' => (string)$r['nm']];
        $o = []; foreach ($g as $e => $us) $o[] = ['emoji' => (string)$e, 'users' => $us];
        out(['reactors' => $o]);
    }
    case 'msg_bookmark': {
        $tg = target_parse($in['target'] ?? '', $uid, true); $mid = max(0, (int)($in['id'] ?? 0));
        if (!row('SELECT id FROM ' . t('messages') . ' WHERE id=? AND ' . $tg['col'] . '=?', [$mid,$tg['id']])) fail(404, 'Message not found in this conversation.');
        $has = (int)val('SELECT COUNT(*) FROM ' . t('message_bookmarks') . ' WHERE user_id=? AND message_id=?', [$uid,$mid]);
        if ($has) q('DELETE FROM ' . t('message_bookmarks') . ' WHERE user_id=? AND message_id=?', [$uid,$mid]);
        else q('INSERT IGNORE INTO ' . t('message_bookmarks') . ' (user_id,message_id) VALUES (?,?)', [$uid,$mid]);
        out(['bookmarked'=>!$has]);
    }
    case 'msg_pin': {
        $tg = target_parse($in['target'] ?? '', $uid, true); $mid = max(0, (int)($in['id'] ?? 0));
        if (!row('SELECT id FROM ' . t('messages') . ' WHERE id=? AND ' . $tg['col'] . '=?', [$mid,$tg['id']])) fail(404, 'Message not found in this conversation.');
        $has = (int)val('SELECT COUNT(*) FROM ' . t('message_pins') . ' WHERE target=? AND message_id=?', [$tg['key'],$mid]);
        if ($has) q('DELETE FROM ' . t('message_pins') . ' WHERE target=? AND message_id=?', [$tg['key'],$mid]);
        else q('INSERT IGNORE INTO ' . t('message_pins') . ' (target,message_id,pinned_by) VALUES (?,?,?)', [$tg['key'],$mid,$uid]);
        out(['pinned'=>!$has]);
    }
    case 'msg_search': {
        $tg = target_parse($in['target'] ?? '', $uid, true);
        $like = function ($x) { return '%' . addcslashes($x, '%_\\') . '%'; };
        $where = ['m.' . $tg['col'] . '=?']; $par = [$tg['id']];
        $words = preg_split('/\s+/u', trim(mb_substr((string)($in['q'] ?? ''), 0, 120)), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        foreach (array_slice($words, 0, 6) as $w) { $where[] = 'm.body LIKE ?'; $par[] = $like($w); }
        $user = trim(mb_substr((string)($in['user'] ?? ''), 0, 40)); $user = ltrim($user, '@');
        if ($user !== '') { $where[] = '(u.' . ident('col_username') . ' LIKE ? OR pr.display_name LIKE ?)'; $par[] = $like($user); $par[] = $like($user); }
        $from = (string)($in['from'] ?? ''); $to = (string)($in['to'] ?? '');
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $from)) { $where[] = 'm.created_at >= ?'; $par[] = $from . ' 00:00:00'; }
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $to)) { $where[] = 'm.created_at < DATE_ADD(?, INTERVAL 1 DAY)'; $par[] = $to; }
        $has = is_array($in['has'] ?? null) ? $in['has'] : [];
        $hasSql = [];
        if (in_array('attachment', $has, true)) $hasSql[] = 'm.body LIKE \'[file:%\'';
        if (in_array('image', $has, true)) $hasSql[] = '(m.body LIKE \'[file:%|image/%\' OR m.body LIKE \'%klipy.com/%\' OR m.body REGEXP \'https?://[^ ]+\\\\.(png|jpe?g|gif|webp)\')';
        if (in_array('link', $has, true)) $hasSql[] = 'm.body REGEXP \'https?://\'';
        if (in_array('gif', $has, true)) $hasSql[] = 'm.body LIKE \'%klipy.com/%\'';
        if (in_array('sticker', $has, true)) $hasSql[] = 'm.body LIKE \'[sticker:%\'';
        if (in_array('poll', $has, true)) $hasSql[] = 'm.body LIKE \'[poll:%\'';
        if ($hasSql) $where[] = '(' . implode(' OR ', $hasSql) . ')';
        $before = max(0, (int)($in['before'] ?? 0)); if ($before) { $where[] = 'm.id < ?'; $par[] = $before; }
        if (count($where) === 1 + ($before ? 1 : 0)) out(['results' => [], 'has_more' => false, 'empty_query' => true]);
        $found = rows('SELECT m.id,m.user_id,m.body,UNIX_TIMESTAMP(m.created_at) AS ts,u.' . ident('col_username') . ' AS username,COALESCE(pr.display_name,\'\') AS dn FROM ' . t('messages') . ' m LEFT JOIN ' . users_t() . ' u ON u.' . ident('col_id') . '=m.user_id LEFT JOIN ' . t('profiles') . ' pr ON pr.user_id=m.user_id WHERE ' . implode(' AND ', $where) . ' ORDER BY m.id DESC LIMIT 31', $par);
        $more = count($found) > 30; $found = array_slice($found, 0, 30);
        out(['has_more' => $more, 'results' => array_map(function ($m) { return ['id' => (int)$m['id'], 'user_id' => (int)$m['user_id'], 'name' => trim((string)$m['dn']) !== '' ? $m['dn'] : (string)($m['username'] ?? 'Deleted user'), 'body' => (string)$m['body'], 'ts' => (int)$m['ts']]; }, $found)]);
    }
    case 'msg_around': {
        $tg = target_parse($in['target'] ?? '', $uid, true); $mid = max(0, (int)($in['id'] ?? 0));
        if (!row('SELECT id FROM ' . t('messages') . ' WHERE id=? AND ' . $tg['col'] . '=?', [$mid, $tg['id']])) fail(404, 'That message no longer exists.');
        $msgs = attach_replies(vx_decorate(fetch_messages($tg, $uid, 0, $mid + 21, 50), $uid));
        $latest = (int)val('SELECT COALESCE(MAX(id),0) FROM ' . t('messages') . ' WHERE ' . $tg['col'] . '=?', [$tg['id']]);
        $last = $msgs ? (int)end($msgs)['id'] : 0;
        out(['messages' => $msgs, 'has_more' => count($msgs) >= 50, 'detached' => $last < $latest]);
    }
    case 'thread_get': {
        $tg = target_parse($in['target'] ?? '', $uid, true); $mid = max(0, (int)($in['id'] ?? 0));
        if (!row('SELECT id FROM ' . t('messages') . ' WHERE id=? AND ' . $tg['col'] . '=?', [$mid,$tg['id']])) fail(404, 'Message not found in this conversation.');
        $items = rows('SELECT r.id,r.body,UNIX_TIMESTAMP(r.created_at) AS ts,r.user_id,u.' . ident('col_username') . ' AS username,COALESCE(pr.display_name,\'\') AS dn,COALESCE(pr.avatar,\'\') AS avatar,COALESCE(pr.color,\'\') AS color FROM ' . t('thread_replies') . ' r LEFT JOIN ' . users_t() . ' u ON u.' . ident('col_id') . '=r.user_id LEFT JOIN ' . t('profiles') . ' pr ON pr.user_id=r.user_id WHERE r.parent_message_id=? AND r.target=? ORDER BY r.id ASC LIMIT 200', [$mid,$tg['key']]);
        out(['replies'=>array_map(fn($r)=>['id'=>(int)$r['id'],'body'=>(string)$r['body'],'ts'=>(int)$r['ts'],'user_id'=>(int)$r['user_id'],'name'=>trim((string)$r['dn'])!==''?$r['dn']:(string)($r['username']??'Deleted user'),'avatar'=>(string)$r['avatar'],'color'=>(string)$r['color']],$items)]);
    }
    case 'thread_reply': {
        $tg = target_parse($in['target'] ?? '', $uid, true); $mid = max(0, (int)($in['id'] ?? 0)); $body = clean_body($in['body'] ?? '');
        if (mb_strlen($body) > 4000) fail(422, 'Thread replies must be 4,000 characters or fewer.');
        if (!row('SELECT id FROM ' . t('messages') . ' WHERE id=? AND ' . $tg['col'] . '=?', [$mid,$tg['id']])) fail(404, 'Message not found in this conversation.');
        if ($tg['kind']==='d' && (i_blocked($uid,$tg['peer']) || i_blocked($tg['peer'],$uid))) fail(403, 'This conversation is unavailable.');
        q('INSERT INTO ' . t('thread_replies') . ' (parent_message_id,target,user_id,body) VALUES (?,?,?,?)', [$mid,$tg['key'],$uid,$body]);
        out(['id'=>(int)db()->lastInsertId()]);
    }
    case 'poll_create': {
        $tg = target_parse($in['target'] ?? '', $uid, true); ensure_extras_schema();
        $question = trim(mb_substr((string)($in['question'] ?? ''), 0, 240));
        $opts = []; foreach ((array)($in['options'] ?? []) as $o) { $o = trim(mb_substr((string)$o, 0, 160)); if ($o !== '' && !in_array($o, $opts, true)) $opts[] = $o; }
        if ($question === '') fail(422, 'Enter a poll question.');
        if (count($opts) < 2 || count($opts) > 10) fail(422, 'A poll needs 2–10 different answers.');
        if ($tg['kind'] === 'd') {
            if (i_blocked($uid, $tg['peer'])) fail(403, 'You blocked this user. Unblock them to send messages.');
            if (i_blocked($tg['peer'], $uid)) fail(403, "This message couldn't be delivered.");
        }
        if (!rate_ok($uid, 'poll', 6, 60)) fail(429, 'You are creating polls too quickly. Wait a minute.');
        $hours = max(1, min(336, (int)($in['hours'] ?? 24))); $multi = !empty($in['multi']) ? 1 : 0;
        q('INSERT INTO ' . t('polls') . ' (target,created_by,question,multi,ends_at) VALUES (?,?,?,?,DATE_ADD(NOW(), INTERVAL ' . $hours . ' HOUR))', [$tg['key'], $uid, $question, $multi]);
        $pid = (int)db()->lastInsertId();
        foreach ($opts as $op) q('INSERT INTO ' . t('poll_options') . ' (poll_id,option_text) VALUES (?,?)', [$pid, $op]);
        q('INSERT INTO ' . t('messages') . ' (channel_id,conversation_id,group_id,user_id,body) VALUES (?,?,?,?,?)',
          [$tg['kind'] === 'c' ? $tg['id'] : null, $tg['kind'] === 'd' ? $tg['id'] : null, $tg['kind'] === 'g' ? $tg['id'] : null, $uid, '[poll:' . $pid . ']']);
        $mid = (int)db()->lastInsertId();
        if ($tg['kind'] === 'd') q('UPDATE ' . t('conversations') . ' SET last_message_at=NOW() WHERE id=?', [$tg['id']]);
        if ($tg['kind'] === 'g') q('UPDATE ' . t('groups') . ' SET last_message_at=NOW() WHERE id=?', [$tg['id']]);
        set_read($uid, $tg['key'], $mid);
        out(['poll_id' => $pid, 'id' => $mid]);
    }
    case 'poll_get': {
        $tg = target_parse($in['target'] ?? '', $uid, true); ensure_extras_schema();
        $ids = array_slice(array_values(array_unique(array_map('intval', (array)($in['ids'] ?? [])))), 0, 40); $ok = [];
        if ($ids) { $ph = implode(',', array_fill(0, count($ids), '?')); foreach (rows('SELECT id FROM ' . t('polls') . ' WHERE target=? AND id IN (' . $ph . ')', array_merge([$tg['key']], $ids)) as $r) $ok[] = (int)$r['id']; }
        out(['polls' => (object)vx_poll_payload($ok, $uid)]);
    }
    case 'poll_list': {
        $tg = target_parse($in['target'] ?? '', $uid, true); ensure_extras_schema();
        $ids = array_map(fn($r) => (int)$r['id'], rows('SELECT id FROM ' . t('polls') . ' WHERE target=? ORDER BY id DESC LIMIT 30', [$tg['key']]));
        $m = vx_poll_payload($ids, $uid); $o = []; foreach ($ids as $i) if (isset($m[$i])) $o[] = $m[$i];
        out(['polls' => $o]);
    }
    case 'poll_vote': {
        $tg = target_parse($in['target'] ?? '', $uid, true); ensure_extras_schema(); $pid = max(0, (int)($in['poll_id'] ?? 0)); $oid = max(0, (int)($in['option_id'] ?? 0));
        $po = row('SELECT id,multi,closed,(ends_at IS NOT NULL AND ends_at<=NOW()) AS expired FROM ' . t('polls') . ' WHERE id=? AND target=?', [$pid, $tg['key']]);
        if (!$po) fail(404, 'Poll not found in this conversation.');
        if ((int)$po['closed'] || (int)$po['expired']) fail(409, 'This poll has ended.');
        if (!row('SELECT id FROM ' . t('poll_options') . ' WHERE id=? AND poll_id=?', [$oid, $pid])) fail(422, 'Choose an answer from this poll.');
        $has = (int)val('SELECT COUNT(*) FROM ' . t('poll_votes') . ' WHERE poll_id=? AND user_id=? AND option_id=?', [$pid, $uid, $oid]);
        if ($has) q('DELETE FROM ' . t('poll_votes') . ' WHERE poll_id=? AND user_id=? AND option_id=?', [$pid, $uid, $oid]);
        else {
            if (!(int)$po['multi']) q('DELETE FROM ' . t('poll_votes') . ' WHERE poll_id=? AND user_id=?', [$pid, $uid]);
            q('INSERT IGNORE INTO ' . t('poll_votes') . ' (poll_id,option_id,user_id) VALUES (?,?,?)', [$pid, $oid, $uid]);
        }
        $m = vx_poll_payload([$pid], $uid); out(['poll' => $m[$pid] ?? null]);
    }
    case 'poll_close': {
        $tg = target_parse($in['target'] ?? '', $uid, true); ensure_extras_schema(); $pid = max(0, (int)($in['poll_id'] ?? 0));
        $po = row('SELECT id,created_by FROM ' . t('polls') . ' WHERE id=? AND target=?', [$pid, $tg['key']]);
        if (!$po) fail(404, 'Poll not found in this conversation.');
        if ((int)$po['created_by'] !== $uid && !is_admin($uid)) fail(403, 'Only the poll creator can end it.');
        q('UPDATE ' . t('polls') . ' SET closed=1 WHERE id=?', [$pid]);
        $m = vx_poll_payload([$pid], $uid); out(['poll' => $m[$pid] ?? null]);
    }
    /* ---------------- roles (created and assigned by admins) ---------------- */
    case 'roles_list': {
        require_admin($uid); ensure_extras_schema();
        out(['roles' => array_map(function ($r) { return ['id' => (int)$r['id'], 'name' => $r['name'], 'color' => $r['color'], 'position' => (int)$r['position'], 'show_badge' => (int)$r['show_badge'], 'permissions' => (array)(json_decode((string)($r['permissions'] ?? ''), true) ?: []), 'members' => (int)$r['n']]; },
            rows('SELECT r.*,(SELECT COUNT(*) FROM ' . t('user_roles') . ' ur WHERE ur.role_id=r.id) AS n FROM ' . t('roles') . ' r ORDER BY r.position DESC, r.id ASC'))]);
    }
    case 'role_save': {
        require_admin($uid); ensure_extras_schema();
        $rid = (int)($in['id'] ?? 0); $name = trim(mb_substr((string)($in['name'] ?? ''), 0, 32)); $color = vx_clean_color($in['color'] ?? '');
        $pos = max(-999, min(999, (int)($in['position'] ?? 0))); $badge = !empty($in['show_badge']) ? 1 : 0;
        $allowedPerms = ['manage_users','moderate_messages','manage_roles','manage_announcements','view_private_chats','join_calls'];
        $permissions = array_values(array_intersect($allowedPerms, array_map('strval', (array)($in['permissions'] ?? []))));
        $permissionsJson = json_encode($permissions);
        if ($name === '') fail(422, 'Give the role a name.');
        if ((int)val('SELECT COUNT(*) FROM ' . t('roles') . ' WHERE name=? AND id<>?', [$name, $rid])) fail(422, 'A role with that name already exists.');
        if ($rid) { if (!row('SELECT id FROM ' . t('roles') . ' WHERE id=?', [$rid])) fail(404, 'Role not found.'); q('UPDATE ' . t('roles') . ' SET name=?,color=?,position=?,show_badge=?,permissions=? WHERE id=?', [$name, $color, $pos, $badge, $permissionsJson, $rid]); }
        else { if ((int)val('SELECT COUNT(*) FROM ' . t('roles')) >= 50) fail(422, 'You can have at most 50 roles.'); q('INSERT INTO ' . t('roles') . ' (name,color,position,show_badge,permissions) VALUES (?,?,?,?,?)', [$name, $color, $pos, $badge, $permissionsJson]); $rid = (int)db()->lastInsertId(); }
        try { admin_audit($uid, 'role_saved', 'role', (string)$rid, $name); } catch (Throwable $x) {}
        out(['id' => $rid]);
    }
    case 'role_delete': {
        require_admin($uid); ensure_extras_schema(); $rid = (int)($in['id'] ?? 0);
        q('DELETE FROM ' . t('user_roles') . ' WHERE role_id=?', [$rid]); q('DELETE FROM ' . t('roles') . ' WHERE id=?', [$rid]);
        try { admin_audit($uid, 'role_deleted', 'role', (string)$rid, ''); } catch (Throwable $x) {}
        out(['ok' => true]);
    }
    case 'role_members': {
        require_admin($uid); ensure_extras_schema(); $rid = (int)($in['id'] ?? 0);
        out(['members' => array_map(fn($r) => ['id' => (int)$r['id'], 'username' => (string)$r['username'], 'name' => trim((string)$r['dn']) !== '' ? $r['dn'] : $r['username']],
            rows('SELECT u.' . ident('col_id') . ' AS id,u.' . ident('col_username') . ' AS username,COALESCE(pr.display_name,\'\') AS dn FROM ' . t('user_roles') . ' ur JOIN ' . users_t() . ' u ON u.' . ident('col_id') . '=ur.user_id LEFT JOIN ' . t('profiles') . ' pr ON pr.user_id=u.' . ident('col_id') . ' WHERE ur.role_id=? ORDER BY u.' . ident('col_username') . ' LIMIT 500', [$rid]))]);
    }
    case 'role_assign': {
        require_admin($uid); ensure_extras_schema(); $rid = (int)($in['role_id'] ?? 0); $target = (int)($in['user_id'] ?? 0);
        if (!$target && trim((string)($in['username'] ?? '')) !== '') $target = (int)val('SELECT ' . ident('col_id') . ' FROM ' . users_t() . ' WHERE ' . ident('col_username') . '=? LIMIT 1', [trim((string)$in['username'])]);
        if (!$target || !get_user($target)) fail(404, 'No user with that username.');
        if (!row('SELECT id FROM ' . t('roles') . ' WHERE id=?', [$rid])) fail(404, 'Role not found.');
        if (!empty($in['remove'])) q('DELETE FROM ' . t('user_roles') . ' WHERE user_id=? AND role_id=?', [$target, $rid]);
        else q('INSERT IGNORE INTO ' . t('user_roles') . ' (user_id,role_id) VALUES (?,?)', [$target, $rid]);
        try { admin_audit($uid, !empty($in['remove']) ? 'role_removed' : 'role_assigned', 'user', (string)$target, 'role #' . $rid); } catch (Throwable $x) {}
        out(['ok' => true]);
    }
    case 'send': {
        $tg = target_parse($in['target'] ?? '', $uid, true);
        $body = clean_body($in['body'] ?? '');
        $replyTo = (int)($in['reply_to'] ?? 0);
        if ($replyTo > 0) {
            $parent = row('SELECT id FROM ' . t('messages') . ' WHERE id=? AND ' . $tg['col'] . '=?', [$replyTo, $tg['id']]);
            if (!$parent) $replyTo = 0;
        } else { $replyTo = 0; }
        if ($tg['kind'] === 'd') {
            if (i_blocked($uid, $tg['peer'])) fail(403, 'You blocked this user. Unblock them to send messages.');
            if (i_blocked($tg['peer'], $uid)) fail(403, "This message couldn't be delivered.");
        }
        if (!rate_ok($uid, 'msg', 15, 10)) fail(429, 'You are sending messages too quickly. Wait a moment.');
        $cooldown=max(0,min(10,(int)(get_setting('admin_message_cooldown') ?: 0)));
        if($cooldown>0 && !rate_ok($uid,'admin_msg_cooldown',1,$cooldown)) fail(429,'Please wait '.$cooldown.' seconds between messages.');
        q('INSERT INTO ' . t('messages') . ' (channel_id,conversation_id,group_id,user_id,body,reply_to_id) VALUES (?,?,?,?,?,?)',
          [$tg['kind'] === 'c' ? $tg['id'] : null, $tg['kind'] === 'd' ? $tg['id'] : null, $tg['kind'] === 'g' ? $tg['id'] : null, $uid, $body, $replyTo ?: null]);
        $id = (int)db()->lastInsertId();
        if ($tg['kind'] === 'd') q('UPDATE ' . t('conversations') . ' SET last_message_at=NOW() WHERE id=?', [$tg['id']]);
        if ($tg['kind'] === 'g') q('UPDATE ' . t('groups') . ' SET last_message_at=NOW() WHERE id=?', [$tg['id']]);
        set_read($uid, $tg['key'], $id);
        out(['id' => $id]);
    }
    /* ---------------- stickers: favorite GIFs + uploaded images ---------------- */
    case 'sticker_list': {
        ensure_sticker_table();
        $gifs = rows('SELECT id,url,preview,name FROM ' . t('stickers') . ' WHERE user_id=? AND kind=\'gif\' ORDER BY id DESC', [$uid]);
        $ups  = rows('SELECT id,tok,name FROM ' . t('stickers') . ' WHERE user_id=? AND kind=\'upload\' AND hidden=0 ORDER BY id DESC', [$uid]);
        out([
            'gifs' => array_map(function ($g) { return ['id' => (int)$g['id'], 'url' => $g['url'], 'preview' => $g['preview'] ?: $g['url'], 'title' => $g['name']]; }, $gifs),
            'uploads' => array_map(function ($u) { return ['id' => (int)$u['id'], 'tok' => $u['tok'], 'name' => $u['name']]; }, $ups),
            'max_bytes' => STICKER_MAX_BYTES, 'max_uploads' => STICKER_MAX_UPLOADS,
        ]);
    }
    case 'sticker_fav_gif': {
        ensure_sticker_table();
        $url = (string)($in['url'] ?? '');
        if (!sticker_klipy_url($url)) fail(422, 'That GIF URL is not trusted.');
        $prev = (string)($in['preview'] ?? ''); if (!sticker_klipy_url($prev)) $prev = $url;
        $ex = row('SELECT id FROM ' . t('stickers') . ' WHERE user_id=? AND kind=\'gif\' AND url=?', [$uid, $url]);
        if ($ex) { q('DELETE FROM ' . t('stickers') . ' WHERE id=? AND user_id=?', [(int)$ex['id'], $uid]); out(['favorited' => false]); }
        if ((int)val('SELECT COUNT(*) FROM ' . t('stickers') . ' WHERE user_id=? AND kind=\'gif\'', [$uid]) >= STICKER_MAX_GIFS) fail(422, 'You can favorite up to ' . STICKER_MAX_GIFS . ' GIFs. Remove one first.');
        q('INSERT INTO ' . t('stickers') . ' (user_id,kind,tok,name,url,preview) VALUES (?,?,?,?,?,?)', [$uid, 'gif', bin2hex(random_bytes(16)), sticker_clean_name($in['title'] ?? '', 'GIF'), $url, $prev]);
        out(['favorited' => true]);
    }
    case 'sticker_import_gifs': {
        ensure_sticker_table();
        $items = is_array($in['items'] ?? null) ? array_slice($in['items'], 0, 60) : [];
        $have = array_column(rows('SELECT url FROM ' . t('stickers') . ' WHERE user_id=? AND kind=\'gif\'', [$uid]), 'url');
        $n = count($have); $added = 0;
        foreach ($items as $it) {
            if (!is_array($it) || $n >= STICKER_MAX_GIFS) break;
            $url = (string)($it['url'] ?? ''); if (!sticker_klipy_url($url) || in_array($url, $have, true)) continue;
            $prev = (string)($it['preview'] ?? ''); if (!sticker_klipy_url($prev)) $prev = $url;
            q('INSERT INTO ' . t('stickers') . ' (user_id,kind,tok,name,url,preview) VALUES (?,?,?,?,?,?)', [$uid, 'gif', bin2hex(random_bytes(16)), sticker_clean_name($it['title'] ?? '', 'GIF'), $url, $prev]);
            $have[] = $url; $n++; $added++;
        }
        out(['added' => $added]);
    }
    case 'sticker_upload': {
        ensure_sticker_table();
        if (!file_given('file')) fail(400, 'Choose an image to upload.');
        $f = $_FILES['file'];
        if (($f['error'] ?? 0) === UPLOAD_ERR_INI_SIZE || ($f['error'] ?? 0) === UPLOAD_ERR_FORM_SIZE) fail(413, 'That image is larger than ' . round(STICKER_MAX_BYTES / 1048576, 1) . ' MB.');
        if (($f['error'] ?? 0) !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'])) fail(400, 'The upload did not complete. Try again.');
        if ((int)$f['size'] > STICKER_MAX_BYTES) fail(413, 'Stickers can be at most ' . round(STICKER_MAX_BYTES / 1048576, 1) . ' MB.');
        if ((int)val('SELECT COUNT(*) FROM ' . t('stickers') . ' WHERE user_id=? AND kind=\'upload\' AND hidden=0', [$uid]) >= STICKER_MAX_UPLOADS) fail(422, 'You have reached the limit of ' . STICKER_MAX_UPLOADS . ' stickers. Delete one first.');
        $raw = file_get_contents($f['tmp_name']);
        $info = $raw === false ? false : @getimagesizefromstring($raw);
        $types = [IMAGETYPE_PNG => 'image/png', IMAGETYPE_JPEG => 'image/jpeg', IMAGETYPE_GIF => 'image/gif', IMAGETYPE_WEBP => 'image/webp'];
        if (!$info || !isset($types[$info[2]])) fail(422, 'Stickers must be PNG, JPG, GIF or WebP images.');
        if ($info[0] > STICKER_MAX_DIM || $info[1] > STICKER_MAX_DIM) fail(422, 'That image is too large (max ' . STICKER_MAX_DIM . '×' . STICKER_MAX_DIM . ' pixels).');
        $name = sticker_clean_name(pathinfo((string)($in['name'] ?? $f['name']), PATHINFO_FILENAME));
        $tok = bin2hex(random_bytes(16));
        q('INSERT INTO ' . t('stickers') . ' (user_id,kind,tok,name,mime,data) VALUES (?,?,?,?,?,?)', [$uid, 'upload', $tok, $name, $types[$info[2]], $raw]);
        out(['sticker' => ['id' => (int)db()->lastInsertId(), 'tok' => $tok, 'name' => $name]]);
    }
    case 'sticker_delete': {
        ensure_sticker_table();
        $sid = (int)($in['id'] ?? 0);
        $st = row('SELECT id,kind FROM ' . t('stickers') . ' WHERE id=? AND user_id=?', [$sid, $uid]);
        if (!$st) fail(404, 'Sticker not found.');
        /* Uploaded images are only hidden so older messages that used them still display. */
        if ($st['kind'] === 'upload') q('UPDATE ' . t('stickers') . ' SET hidden=1 WHERE id=? AND user_id=?', [$sid, $uid]);
        else q('DELETE FROM ' . t('stickers') . ' WHERE id=? AND user_id=?', [$sid, $uid]);
        out(['ok' => true]);
    }
    case 'sticker_send': {
        ensure_sticker_table();
        $tg = target_parse($in['target'] ?? '', $uid, true);
        $tok = preg_replace('/[^a-f0-9]/', '', (string)($in['tok'] ?? ''));
        $st = row('SELECT tok,name FROM ' . t('stickers') . ' WHERE tok=? AND user_id=? AND kind=\'upload\' AND hidden=0', [$tok, $uid]);
        if (!$st) fail(404, 'Sticker not found.');
        if ($tg['kind'] === 'd') {
            if (i_blocked($uid, $tg['peer'])) fail(403, 'You blocked this user. Unblock them to send messages.');
            if (i_blocked($tg['peer'], $uid)) fail(403, "This message couldn't be delivered.");
        }
        if (!rate_ok($uid, 'msg', 15, 10)) fail(429, 'You are sending messages too quickly. Wait a moment.');
        $cooldown = max(0, min(10, (int)(get_setting('admin_message_cooldown') ?: 0)));
        if ($cooldown > 0 && !rate_ok($uid, 'admin_msg_cooldown', 1, $cooldown)) fail(429, 'Please wait ' . $cooldown . ' seconds between messages.');
        $body = '[sticker:' . $st['tok'] . '|' . $st['name'] . ']';
        q('INSERT INTO ' . t('messages') . ' (channel_id,conversation_id,group_id,user_id,body) VALUES (?,?,?,?,?)',
          [$tg['kind'] === 'c' ? $tg['id'] : null, $tg['kind'] === 'd' ? $tg['id'] : null, $tg['kind'] === 'g' ? $tg['id'] : null, $uid, $body]);
        $id = (int)db()->lastInsertId();
        if ($tg['kind'] === 'd') q('UPDATE ' . t('conversations') . ' SET last_message_at=NOW() WHERE id=?', [$tg['id']]);
        if ($tg['kind'] === 'g') q('UPDATE ' . t('groups') . ' SET last_message_at=NOW() WHERE id=?', [$tg['id']]);
        set_read($uid, $tg['key'], $id);
        out(['id' => $id]);
    }

    case 'older': {
        $tg = target_parse($in['target'] ?? '', $uid, true);
        out(['messages' => attach_replies(vx_decorate(fetch_messages($tg, $uid, 0, max(1, (int)($in['before'] ?? 0)), 50), $uid))]);
    }

    /* ---------------- friend requests and personal themes ---------------- */
    case 'hidden_dms_get': {   // closed DM rows (conversation id => last_ts when closed); synced across devices
        $v = val('SELECT pref_value FROM ' . t('user_preferences') . " WHERE user_id=? AND pref_key='hidden_dms'", [$uid]);
        $m = $v ? json_decode($v, true) : [];
        out(['hidden' => (object)(is_array($m) ? $m : [])]);
    }
    case 'hidden_dms_save': {
        $src = is_array($in['hidden'] ?? null) ? $in['hidden'] : []; $clean = [];
        foreach ($src as $k => $ts) { $id = (int)$k; if ($id > 0 && count($clean) < 60) $clean[$id] = max(0, (int)$ts); }
        q('INSERT INTO ' . t('user_preferences') . " (user_id,pref_key,pref_value) VALUES (?,'hidden_dms',?) ON DUPLICATE KEY UPDATE pref_value=VALUES(pref_value)", [$uid, json_encode((object)$clean)]);
        out(['ok' => true]);
    }
    case 'dm_theme_get': {
        $tg = target_parse('d:' . (int)($in['conversation_id'] ?? 0), $uid, true);
        $v = val('SELECT pref_value FROM ' . t('user_preferences') . " WHERE user_id=? AND pref_key=?", [$uid, 'dmtheme:' . $tg['id']]);
        $theme = $v ? json_decode($v, true) : null;
        if (!is_array($theme)) $theme = ['accent'=>'#8b5cf6','background'=>'#191622','style'=>'rounded'];
        out(['theme'=>$theme]);
    }
    case 'dm_theme_save': {
        $tg = target_parse('d:' . (int)($in['conversation_id'] ?? 0), $uid, true);
        if (!is_array($in['theme'] ?? null)) {
            q('DELETE FROM ' . t('user_preferences') . " WHERE user_id=? AND pref_key=?", [$uid, 'dmtheme:' . $tg['id']]);
            out(['ok'=>true,'theme'=>null]);
        }
        $theme = $in['theme'];
        $accent = (string)($theme['accent'] ?? '#8b5cf6'); if (!preg_match('/^#[0-9a-fA-F]{6}$/', $accent)) $accent='#8b5cf6';
        $background = (string)($theme['background'] ?? '#191622'); if (!preg_match('/^#[0-9a-fA-F]{6}$/', $background)) $background='#191622';
        $style = in_array(($theme['style'] ?? 'rounded'), ['rounded','soft','minimal'], true) ? $theme['style'] : 'rounded';
        $v = json_encode(['accent'=>strtolower($accent),'background'=>strtolower($background),'style'=>$style]);
        q('INSERT INTO '.t('user_preferences')." (user_id,pref_key,pref_value) VALUES (?,?,?) ON DUPLICATE KEY UPDATE pref_value=VALUES(pref_value)",[$uid,'dmtheme:'.$tg['id'],$v]);
        out(['ok'=>true,'theme'=>json_decode($v,true)]);
    }
    case 'theme_get': {
        $v = val('SELECT pref_value FROM ' . t('user_preferences') . " WHERE user_id=? AND pref_key='theme'", [$uid]);
        if ($v) { out(['theme' => json_decode($v,true) ?: ['preset'=>'purple','accent'=>'#8b5cf6','chat'=>'']]); }
        $defaults=json_decode((string)(get_setting('admin_default_theme') ?: '{}'),true) ?: [];
        $accent=(string)($defaults['accent'] ?? '#8b5cf6'); if(!preg_match('/^#[0-9a-fA-F]{6}$/',$accent))$accent='#8b5cf6';
        $chat=(string)($defaults['chat'] ?? ''); if($chat!==''&&!preg_match('/^#[0-9a-fA-F]{6}$/',$chat))$chat='';
        $wallpaper=(string)($defaults['wallpaper'] ?? ''); if(!preg_match('~^https://w\.wallhaven\.cc/full/[a-z0-9]+/wallhaven-[a-z0-9]+\.(?:png|jpe?g|webp)$~i',$wallpaper))$wallpaper='';
        out(['theme'=>['preset'=>'custom','accent'=>$accent,'chat'=>$chat,'background'=>['image'=>$wallpaper,'dim'=>.28,'blur'=>0,'brightness'=>100,'fit'=>'cover','scope'=>'chat','position'=>'center center']]]);
    }
    case 'theme_save': {
        $theme = is_array($in['theme'] ?? null) ? $in['theme'] : [];
        $preset = preg_replace('/[^a-z]/','', (string)($theme['preset'] ?? 'purple'));
        $allowed = ['purple','blue','red','green','pink','black','custom']; if (!in_array($preset,$allowed,true)) $preset='purple';
        $accent = (string)($theme['accent'] ?? '#8b5cf6'); if (!preg_match('/^#[0-9a-fA-F]{6}$/',$accent)) $accent='#8b5cf6';
        $chat = (string)($theme['chat'] ?? ''); if ($chat !== '' && !preg_match('/^#[0-9a-fA-F]{6}$/',$chat)) $chat='';
        $bg = is_array($theme['background'] ?? null) ? $theme['background'] : [];
        $image = (string)($bg['image'] ?? '');
        // Persist remote built-in wallpapers only. Uploaded data URLs remain local to this browser
        // because the preferences column is intentionally small and images should use safe uploads.
        if ($image !== '' && !preg_match('~^https://w\.wallhaven\.cc/full/[a-z0-9]+/wallhaven-[a-z0-9]+\.(?:png|jpe?g|webp)$~i', $image)) $image = '';
        $dim = max(0,min(.8,(float)($bg['dim'] ?? .28)));
        $blur = max(0,min(12,(int)($bg['blur'] ?? 0)));
        $brightness = max(40,min(130,(int)($bg['brightness'] ?? 100)));
        $fit = in_array(($bg['fit'] ?? 'cover'),['cover','contain','repeat'],true) ? $bg['fit'] : 'cover';
        $scope = ($bg['scope'] ?? 'chat') === 'app' ? 'app' : 'chat';
        $position = in_array(($bg['position'] ?? 'center center'),['center center','center top','center bottom','left center','right center'],true) ? $bg['position'] : 'center center';
        $v=json_encode(['preset'=>$preset,'accent'=>strtolower($accent),'chat'=>strtolower($chat),'background'=>['image'=>$image,'dim'=>$dim,'blur'=>$blur,'brightness'=>$brightness,'fit'=>$fit,'scope'=>$scope,'position'=>$position]]);
        q('INSERT INTO '.t('user_preferences')." (user_id,pref_key,pref_value) VALUES (?,'theme',?) ON DUPLICATE KEY UPDATE pref_value=VALUES(pref_value)",[$uid,$v]); out(['ok'=>true,'theme'=>json_decode($v,true)]);
    }
    case 'friends_list': {
        $rows = rows("SELECT f.id,f.sender_id,f.recipient_id,f.status,f.created_at,IF(f.sender_id=?,f.recipient_id,f.sender_id) AS peer_id FROM ".t('friend_requests')." f WHERE (f.sender_id=? OR f.recipient_id=?) AND f.status IN ('pending','accepted') ORDER BY f.id DESC",[$uid,$uid,$uid]);
        $users=users_by_ids(array_column($rows,'peer_id')); $items=[];
        foreach($rows as $fr){$pid=(int)$fr['peer_id'];$u=$users[$pid]??ghost($pid);$items[]=['id'=>(int)$fr['id'],'status'=>$fr['status'],'incoming'=>(int)$fr['recipient_id']===$uid,'user'=>$u,'created_at'=>$fr['created_at']];}
        out(['items'=>$items,'incoming'=>(int)val("SELECT COUNT(*) FROM ".t('friend_requests')." WHERE recipient_id=? AND status='pending'",[$uid])]);
    }
    case 'friend_request': {
        if (!feature_enabled('friend_requests', true)) fail(403,'Friend requests are temporarily disabled by an administrator.');
        $peer=(int)($in['user_id']??0); if(!$peer||$peer===$uid) fail(400,'You cannot send a friend request to yourself.');
        $pu=get_user($peer); if(!$pu||$pu['suspended']) fail(404,'User not found.'); if(blocked_pair($uid,$peer)) fail(403,'You cannot add this user while a block is active.');
        if(are_friends($uid,$peer)) fail(409,'You are already friends.');
        $reverse=row("SELECT id FROM ".t('friend_requests')." WHERE sender_id=? AND recipient_id=? AND status='pending'",[$peer,$uid]);
        if($reverse){q('UPDATE '.t('friend_requests')." SET status='accepted' WHERE id=? AND status='pending'",[(int)$reverse['id']]); out(['ok'=>true,'accepted'=>true]);}
        $existing=row('SELECT id,status FROM '.t('friend_requests').' WHERE sender_id=? AND recipient_id=?',[$uid,$peer]);
        if($existing && $existing['status']==='pending') fail(409,'A friend request is already pending.');
        if($existing) q('UPDATE '.t('friend_requests')." SET status='pending' WHERE id=?",[(int)$existing['id']]); else q('INSERT INTO '.t('friend_requests')." (sender_id,recipient_id,status) VALUES (?,?,'pending')",[$uid,$peer]);
        out(['ok'=>true]);
    }
    case 'friend_respond': {
        $rid=(int)($in['request_id']??0);$decision=($in['decision']??'')==='accept'?'accepted':'declined';
        $fr=row('SELECT id,sender_id,recipient_id,status FROM '.t('friend_requests').' WHERE id=? AND recipient_id=?',[$rid,$uid]);
        if(!$fr||$fr['status']!=='pending') fail(404,'This friend request is no longer pending.');
        if($decision==='accepted' && blocked_pair($uid,(int)$fr['sender_id'])) fail(403,'Remove the block before accepting this request.');
        q("UPDATE ".t('friend_requests')." SET status=? WHERE id=? AND recipient_id=? AND status='pending'",[$decision,$rid,$uid]);
        out(['ok'=>true,'status'=>$decision]);
    }
    case 'friend_remove': {
        $peer=(int)($in['user_id']??0); if($peer===$uid) fail(400,'Invalid friend.');
        q('UPDATE '.t('friend_requests')." SET status='declined' WHERE status='accepted' AND ((sender_id=? AND recipient_id=?) OR (sender_id=? AND recipient_id=?))",[$uid,$peer,$peer,$uid]); out(['ok'=>true]);
    }

    /* ---------------- people & DMs ---------------- */
    case 'users': {
        $qs = trim(mb_substr((string)($in['q'] ?? ''), 0, 32));
        $base = users_select() . 'WHERE COALESCE(pr.suspended,0)=0 AND u.' . ident('col_id') . ' <> ? ';
        if ($qs === '') $r = rows($base . 'ORDER BY online DESC, u.' . ident('col_username') . ' ASC LIMIT 25', [$uid]);
        else {
            $like = '%' . addcslashes($qs, '%_\\') . '%';
            $r = rows($base . 'AND (u.' . ident('col_username') . ' LIKE ? OR pr.display_name LIKE ?) ORDER BY online DESC, u.' . ident('col_username') . ' ASC LIMIT 25', [$uid, $like, $like]);
        }
        out(['users' => array_map('norm_user', $r)]);
    }
    case 'dm_open': {
        $peer = (int)($in['user_id'] ?? 0);
        if ($peer === $uid) fail(400, 'You cannot message yourself.');
        $pu = get_user($peer);
        if (!$pu || $pu['suspended']) fail(404, 'User not found.');
        $a = min($uid, $peer); $b = max($uid, $peer);
        $cid = (int)val('SELECT id FROM ' . t('conversations') . ' WHERE user_a=? AND user_b=?', [$a, $b]);
        if (!$cid) {   // Anyone can start a DM (blocking is still enforced below).
            if (i_blocked($uid, $peer)) fail(403, 'You blocked this user. Unblock them to start a conversation.');
            if (i_blocked($peer, $uid)) fail(403, "You can't start a conversation with this user.");
            q('INSERT IGNORE INTO ' . t('conversations') . ' (user_a,user_b) VALUES (?,?)', [$a, $b]);   // UNIQUE(user_a,user_b): never duplicated
            $cid = (int)val('SELECT id FROM ' . t('conversations') . ' WHERE user_a=? AND user_b=?', [$a, $b]);
            q('INSERT IGNORE INTO ' . t('participants') . ' (conversation_id,user_id) VALUES (?,?),(?,?)', [$cid, $a, $cid, $b]);
        }
        out(['conversation' => ['id' => $cid, 'peer' => $pu, 'last' => '', 'last_mine' => false, 'last_ts' => 0, 'unread' => 0, 'blocked' => i_blocked($uid, $peer) ? 1 : 0]]);
    }

    /* ---------------- blocking ---------------- */
    case 'block': {
        $t = (int)($in['user_id'] ?? 0);
        if ($t === $uid) fail(400, 'You cannot block yourself.');
        if (!get_user($t)) fail(404, 'User not found.');
        q('INSERT IGNORE INTO ' . t('blocks') . ' (blocker_id,blocked_id) VALUES (?,?)', [$uid, $t]);
        q('UPDATE ' . t('calls') . " SET status='ended', ended_at=NOW() WHERE status IN ('ringing','active') AND ((caller_id=? AND callee_id=?) OR (caller_id=? AND callee_id=?))", [$uid, $t, $t, $uid]);
        out(['ok' => true]);
    }
    case 'unblock': {
        q('DELETE FROM ' . t('blocks') . ' WHERE blocker_id=? AND blocked_id=?', [$uid, (int)($in['user_id'] ?? 0)]);
        out(['ok' => true]);
    }
    case 'blocked_list': {
        $ids = blocked_ids($uid); $us = users_by_ids($ids); $o = [];
        foreach ($ids as $id) $o[] = $us[$id] ?? ghost($id);
        out(['users' => $o]);
    }

    /* ---------------- profiles ---------------- */
    case 'profile_get': {
        $t = (int)($in['user_id'] ?? 0);
        $u = get_user($t);
        if (!$u) fail(404, 'User not found.');
        $p = row('SELECT bio,pronouns,banner FROM ' . t('profiles') . ' WHERE user_id=?', [$t]) ?: [];
        $created = val('SELECT UNIX_TIMESTAMP(created_at) FROM ' . users_t() . ' WHERE ' . ident('col_id') . '=?', [$t]);
        out(['user' => $u, 'bio' => (string)($p['bio'] ?? ''), 'pronouns' => (string)($p['pronouns'] ?? ''), 'banner' => (string)($p['banner'] ?? ''),
             'since' => (int)$created, 'blocked' => i_blocked($uid, $t) ? 1 : 0, 'is_admin' => is_admin($t) ? 1 : 0, 'roles' => (vx_roles_for_users([$t])[$t] ?? [])]);
    }
    case 'profile_save': {
        if (!rate_ok($uid, 'profile', 12, 60)) fail(429, 'Too many changes. Wait a minute.');
        $dn = clean_line($in['display_name'] ?? '', 32);
        $bio = clean_line($in['bio'] ?? '', 160);
        $pron = clean_line($in['pronouns'] ?? '', 24);
        $color = (string)($in['color'] ?? '');
        if ($color !== '' && !preg_match('/^#[0-9a-fA-F]{6}$/', $color)) fail(400, 'Invalid accent color.');
        $cur = row('SELECT avatar,banner FROM ' . t('profiles') . ' WHERE user_id=?', [$uid]) ?: ['avatar' => null, 'banner' => null];
        $av = $cur['avatar']; $bn = $cur['banner']; $old = []; $new = [];
        try {
            if (file_given('avatar')) { $n = save_image($_FILES['avatar'], 'avatar'); $new[] = $n; $old[] = $av; $av = $n; }
            elseif (!empty($in['remove_avatar'])) { $old[] = $av; $av = null; }
            if (file_given('banner')) { $n = save_image($_FILES['banner'], 'banner'); $new[] = $n; $old[] = $bn; $bn = $n; }
            elseif (!empty($in['remove_banner'])) { $old[] = $bn; $bn = null; }
        } catch (RuntimeException $e) { foreach ($new as $n) delete_media($n); fail(422, $e->getMessage()); }
        q('INSERT INTO ' . t('profiles') . ' (user_id,color,display_name,bio,pronouns,avatar,banner) VALUES (?,?,?,?,?,?,?)
           ON DUPLICATE KEY UPDATE color=VALUES(color),display_name=VALUES(display_name),bio=VALUES(bio),pronouns=VALUES(pronouns),avatar=VALUES(avatar),banner=VALUES(banner)',
          [$uid, strtolower($color), $dn === '' ? null : $dn, $bio === '' ? null : $bio, $pron === '' ? null : $pron, $av, $bn]);
        foreach ($old as $o) delete_media($o);
        out(['user' => get_user($uid)]);
    }

    /* ---------------- groups ---------------- */
    case 'group_create': {
        if (!rate_ok($uid, 'gcreate', 6, 600)) fail(429, 'You are creating groups too quickly.');
        $name = clean_line($in['name'] ?? '', 40);
        if (mb_strlen($name) < 2) fail(400, 'Give the group a name (at least 2 characters).');
        $ids = array_values(array_diff(ids_from($in['members'] ?? []), [$uid]));
        if (!$ids) fail(400, 'Choose at least one other person.');
        if (count($ids) > 49) fail(400, 'A group can have at most 50 members.');
        check_candidates($uid, $ids);
        $icon = null;
        if (file_given('icon')) { try { $icon = save_image($_FILES['icon'], 'icon'); } catch (RuntimeException $e) { fail(422, $e->getMessage()); } }
        db()->beginTransaction();
        q('INSERT INTO ' . t('groups') . ' (name,icon,created_by) VALUES (?,?,?)', [$name, $icon, $uid]);
        $gid = (int)db()->lastInsertId();
        q('INSERT INTO ' . t('group_members') . " (group_id,user_id,role) VALUES (?,?,'owner')", [$gid, $uid]);
        foreach ($ids as $i) q('INSERT IGNORE INTO ' . t('group_members') . " (group_id,user_id,role) VALUES (?,?,'member')", [$gid, $i]);
        db()->commit();
        out(['group' => group_detail($gid, $uid)]);
    }
    case 'group_get': {
        $gid = (int)($in['group_id'] ?? 0);
        if (group_role($gid, $uid) === null) fail(403, 'You are not a member of this group.');
        out(['group' => group_detail($gid, $uid)]);
    }
    case 'group_update': {
        $gid = (int)($in['group_id'] ?? 0); $role = group_role($gid, $uid);
        if (role_rank($role) < 2) fail(403, 'Only group admins can change group settings.');
        $grp = row('SELECT name,icon,invite_policy FROM ' . t('groups') . ' WHERE id=?', [$gid]);
        $name = array_key_exists('name', $in) ? clean_line($in['name'], 40) : $grp['name'];
        if (mb_strlen($name) < 2) fail(400, 'Group name must be at least 2 characters.');
        $pol = in_array($in['invite_policy'] ?? $grp['invite_policy'], ['members', 'admins'], true) ? ($in['invite_policy'] ?? $grp['invite_policy']) : $grp['invite_policy'];
        $icon = $grp['icon']; $old = null;
        try {
            if (file_given('icon')) { $n = save_image($_FILES['icon'], 'icon'); $old = $icon; $icon = $n; }
            elseif (!empty($in['remove_icon'])) { $old = $icon; $icon = null; }
        } catch (RuntimeException $e) { fail(422, $e->getMessage()); }
        q('UPDATE ' . t('groups') . ' SET name=?, icon=?, invite_policy=? WHERE id=?', [$name, $icon, $pol, $gid]);
        delete_media($old);
        out(['group' => group_detail($gid, $uid)]);
    }
    case 'group_add': {
        $gid = (int)($in['group_id'] ?? 0); $role = group_role($gid, $uid);
        if ($role === null) fail(403, 'You are not a member of this group.');
        $pol = val('SELECT invite_policy FROM ' . t('groups') . ' WHERE id=?', [$gid]);
        if ($pol === 'admins' && role_rank($role) < 2) fail(403, 'Only group admins can invite people to this group.');
        $ids = array_values(array_diff(ids_from($in['user_ids'] ?? []), [$uid]));
        if (!$ids) fail(400, 'Choose at least one person.');
        check_candidates($uid, $ids);
        db()->beginTransaction();
        $cnt = (int)val('SELECT COUNT(*) FROM ' . t('group_members') . ' WHERE group_id=? FOR UPDATE', [$gid]);
        if ($cnt + count($ids) > 50) { db()->rollBack(); fail(400, 'A group can have at most 50 members.'); }
        foreach ($ids as $i) q('INSERT IGNORE INTO ' . t('group_members') . " (group_id,user_id,role) VALUES (?,?,'member')", [$gid, $i]);
        db()->commit();
        out(['group' => group_detail($gid, $uid)]);
    }
    case 'group_remove': {
        $gid = (int)($in['group_id'] ?? 0); $t = (int)($in['user_id'] ?? 0);
        $mine = group_role($gid, $uid); $theirs = group_role($gid, $t);
        if (role_rank($mine) < 2) fail(403, 'Only group admins can remove members.');
        if ($t === $uid) fail(400, 'Use "Leave group" to leave.');
        if ($theirs === null) fail(404, 'That user is not in the group.');
        if (role_rank($theirs) >= role_rank($mine)) fail(403, "You can't remove someone with the same or higher role.");
        q('DELETE FROM ' . t('group_members') . ' WHERE group_id=? AND user_id=?', [$gid, $t]);
        q('DELETE FROM ' . t('voice') . ' WHERE user_id=? AND room=?', [$t, 'g:' . $gid]);
        out(['group' => group_detail($gid, $uid)]);
    }
    case 'group_role': {
        $gid = (int)($in['group_id'] ?? 0); $t = (int)($in['user_id'] ?? 0); $nr = (string)($in['role'] ?? '');
        if (group_role($gid, $uid) !== 'owner') fail(403, 'Only the group owner can change roles.');
        if (!in_array($nr, ['admin', 'member'], true)) fail(400, 'Invalid role.');
        $theirs = group_role($gid, $t);
        if ($theirs === null || $theirs === 'owner') fail(400, "That member's role can't be changed.");
        q('UPDATE ' . t('group_members') . ' SET role=? WHERE group_id=? AND user_id=?', [$nr, $gid, $t]);
        out(['group' => group_detail($gid, $uid)]);
    }
    case 'group_leave': {
        $gid = (int)($in['group_id'] ?? 0); $role = group_role($gid, $uid);
        if ($role === null) fail(404, 'You are not in this group.');
        db()->beginTransaction();
        q('DELETE FROM ' . t('group_members') . ' WHERE group_id=? AND user_id=?', [$gid, $uid]);
        q('DELETE FROM ' . t('voice') . ' WHERE user_id=? AND room=?', [$uid, 'g:' . $gid]);
        $left = (int)val('SELECT COUNT(*) FROM ' . t('group_members') . ' WHERE group_id=?', [$gid]);
        if ($left === 0) {
            $ic = val('SELECT icon FROM ' . t('groups') . ' WHERE id=?', [$gid]);
            q('DELETE FROM ' . t('messages') . ' WHERE group_id=?', [$gid]); q('DELETE FROM ' . t('groups') . ' WHERE id=?', [$gid]); q('DELETE FROM ' . t('reads') . ' WHERE target=?', ['g:' . $gid]);
            delete_media($ic);
        } elseif ($role === 'owner') {   // hand ownership to the longest-standing admin, else longest-standing member
            $nx = val('SELECT user_id FROM ' . t('group_members') . " WHERE group_id=? ORDER BY FIELD(role,'admin','member'), joined_at LIMIT 1", [$gid]);
            q('UPDATE ' . t('group_members') . " SET role='owner' WHERE group_id=? AND user_id=?", [$gid, $nx]);
        }
        db()->commit();
        out(['ok' => true]);
    }
    case 'group_delete': {
        $gid = (int)($in['group_id'] ?? 0);
        if (group_role($gid, $uid) !== 'owner') fail(403, 'Only the group owner can delete the group.');
        delete_group($gid);
        out(['ok' => true]);
    }

    /* ---------------- 1:1 calls ---------------- */
    case 'call_start': {
        $tg = target_parse('d:' . (int)($in['conversation_id'] ?? 0), $uid, true);
        $kind = ($in['kind'] ?? '') === 'video' ? 'video' : 'voice';
        if (!feature_enabled('voice_calls', true)) fail(403,'Voice calling is temporarily disabled by an administrator.');
        if ($kind === 'video' && !feature_enabled('video_calls', true)) fail(403,'Video calling is temporarily disabled by an administrator.');
        if (blocked_pair($uid, $tg['peer'])) fail(403, "You can't call this user.");
        if (!rate_ok($uid, 'callstart', 8, 60)) fail(429, 'Too many call attempts. Wait a minute.');
        q('UPDATE ' . t('calls') . " SET status='cancelled' WHERE caller_id=? AND status='ringing'", [$uid]);
        expire_stale_calls();
        $busy = (int)val('SELECT COUNT(*) FROM ' . t('calls') . " WHERE status IN ('ringing','active') AND (caller_id IN (?,?) OR callee_id IN (?,?))", [$uid, $tg['peer'], $uid, $tg['peer']]);
        if ($busy) fail(409, 'That user (or you) is already in a call.');
        q('INSERT INTO ' . t('calls') . ' (conversation_id,caller_id,callee_id,kind,status) VALUES (?,?,?,?,\'ringing\')', [$tg['id'], $uid, $tg['peer'], $kind]);
        out(['call_id' => (int)db()->lastInsertId()]);
    }
    case 'call_answer': {
        $st = q('UPDATE ' . t('calls') . " SET status='active', answered_at=NOW() WHERE id=? AND callee_id=? AND status='ringing'", [(int)($in['call_id'] ?? 0), $uid]);
        if ($st->rowCount() < 1) fail(409, 'This call is no longer available.');
        out(['ok' => true]);
    }
    case 'call_decline': {
        q('UPDATE ' . t('calls') . " SET status='declined', ended_at=NOW() WHERE id=? AND callee_id=? AND status='ringing'", [(int)($in['call_id'] ?? 0), $uid]);
        out(['ok' => true]);
    }
    case 'call_end': {
        $c = my_call($in['call_id'] ?? 0, $uid);
        if ($c) {
            $new = $c['status'] === 'ringing' ? ((int)$c['caller_id'] === $uid ? 'cancelled' : 'declined') : ($c['status'] === 'active' ? 'ended' : null);
            if ($new) q('UPDATE ' . t('calls') . ' SET status=?, ended_at=NOW() WHERE id=?', [$new, $c['id']]);
            q('DELETE FROM ' . t('signals') . ' WHERE scope=?', ['call:' . (int)$c['id']]);
        }
        out(['ok' => true]);
    }

    /* ---------------- WebRTC signaling (1:1, General Voice, group calls) ---------------- */
    case 'signal': {
        $scope = (string)($in['scope'] ?? ''); $to = (int)($in['to'] ?? 0); $type = (string)($in['type'] ?? '');
        if (!in_array($type, ['offer', 'answer', 'ice'], true)) fail(400, 'Bad signal type.');
        $payload = json_encode($in['payload'] ?? null);
        if ($payload === false || strlen($payload) > 40000) fail(413, 'Signal too large.');
        if (!rate_ok($uid, 'sig', 200, 10)) fail(429, 'Too many signaling messages.');
        if (preg_match('/^call:(\d+)$/', $scope, $m)) {
            $c = my_call($m[1], $uid);
            if (!$c || !in_array($c['status'], ['ringing', 'active'], true)) fail(403, 'No such active call.');
            $other = (int)$c['caller_id'] === $uid ? (int)$c['callee_id'] : (int)$c['caller_id'];
            if ($to !== $other) fail(403, 'Not a participant of this call.');
            if (blocked_pair($uid, $to)) fail(403, 'Not available.');
        } elseif ($scope === 'voice' || preg_match('/^g:(\d+)$/', $scope, $gm)) {
            if ($to === $uid) fail(400, 'Bad target.');
            $n = (int)val('SELECT COUNT(*) FROM ' . t('voice') . ' WHERE user_id IN (?,?) AND room=? AND last_ping > NOW() - INTERVAL 25 SECOND', [$uid, $to, $scope]);
            if ($n !== 2) fail(403, 'Both users must be in the same call.');
            if (isset($gm) && (group_role((int)$gm[1], $uid) === null || group_role((int)$gm[1], $to) === null)) fail(403, 'Both users must be group members.');
            if (blocked_pair($uid, $to)) fail(403, 'Not available.');
        } else fail(400, 'Bad scope.');
        q('INSERT INTO ' . t('signals') . ' (scope,from_user,to_user,type,payload) VALUES (?,?,?,?,?)', [$scope, $uid, $to, $type, $payload]);
        out(['ok' => true]);
    }
    case 'voice_join': {
        $room = (string)($in['room'] ?? 'voice'); $kind = ($in['kind'] ?? '') === 'video' ? 'video' : 'voice';
        if (!feature_enabled('voice_calls', true)) fail(403,'Voice calling is temporarily disabled by an administrator.');
        if ($kind === 'video' && !feature_enabled('video_calls', true)) fail(403,'Video calling is temporarily disabled by an administrator.');
        if ($room !== 'voice') {
            if (!preg_match('/^g:(\d+)$/', $room, $m) || group_role((int)$m[1], $uid) === null) fail(403, 'You are not a member of this group.');
        }
        q('DELETE FROM ' . t('signals') . " WHERE (to_user=? OR from_user=?) AND (scope='voice' OR scope LIKE 'g:%')", [$uid, $uid]);
        q('INSERT INTO ' . t('voice') . ' (user_id,channel_id,muted,joined_at,last_ping,room,kind,cam) VALUES (?,?,0,NOW(),NOW(),?,?,0)
           ON DUPLICATE KEY UPDATE channel_id=VALUES(channel_id), joined_at=NOW(), last_ping=NOW(), muted=0, room=VALUES(room), kind=VALUES(kind), cam=0', [$uid, $g['voice'], $room, $kind]);
        out(['ok' => true]);
    }
    case 'voice_leave': {
        q('DELETE FROM ' . t('voice') . ' WHERE user_id=?', [$uid]);
        q('DELETE FROM ' . t('signals') . " WHERE (to_user=? OR from_user=?) AND (scope='voice' OR scope LIKE 'g:%')", [$uid, $uid]);
        out(['ok' => true]);
    }

    /* ---------------- expanded administration console ---------------- */
    case 'admin_console_overview': {
        require_admin($uid);
        $days = max(7, min(90, (int)($in['days'] ?? 30)));
        $today = (int)val('SELECT COUNT(*) FROM ' . t('messages') . ' WHERE created_at >= CURDATE()');
        $week = (int)val('SELECT COUNT(*) FROM ' . t('messages') . ' WHERE created_at >= NOW() - INTERVAL 7 DAY');
        $month = (int)val('SELECT COUNT(*) FROM ' . t('messages') . ' WHERE created_at >= NOW() - INTERVAL 30 DAY');
        $regs = rows('SELECT DATE(created_at) AS day, COUNT(*) AS n FROM ' . users_t() . ' WHERE created_at >= CURDATE() - INTERVAL ' . $days . ' DAY GROUP BY DATE(created_at) ORDER BY day');
        $stats = [
            'users'=>(int)val('SELECT COUNT(*) FROM ' . users_t()),
            'online'=>(int)val('SELECT COUNT(*) FROM ' . t('presence') . ' WHERE last_seen > NOW() - INTERVAL 45 SECOND'),
            'recent'=>(int)val('SELECT COUNT(*) FROM ' . t('presence') . ' WHERE last_seen > NOW() - INTERVAL 1 DAY'),
            'messages_today'=>$today,'messages_week'=>$week,'messages_month'=>$month,
            'groups'=>(int)val('SELECT COUNT(*) FROM ' . t('groups')),
            'dms'=>(int)val('SELECT COUNT(*) FROM ' . t('conversations')),
            'active_calls'=>(int)val("SELECT COUNT(*) FROM " . t('calls') . " WHERE status IN ('ringing','active')"),
            'voice_participants'=>(int)val('SELECT COUNT(*) FROM ' . t('voice') . ' WHERE last_ping > NOW() - INTERVAL 25 SECOND'),
            'admins'=>(int)val('SELECT COUNT(*) FROM ' . t('admins')),
            'reports_pending'=>(int)val("SELECT COUNT(*) FROM " . t('admin_reports') . " WHERE status IN ('pending','reviewing')"),
            'feedback_open'=>(int)val("SELECT COUNT(*) FROM " . t('admin_feedback') . " WHERE status NOT IN ('resolved','declined')")
        ];
        out(['stats'=>$stats,'registrations'=>$regs,'recent_audit'=>rows('SELECT a.id,a.action,a.target_type,a.target_id,a.details,a.status,a.created_at,u.' . ident('col_username') . ' AS actor FROM ' . t('admin_audit') . ' a LEFT JOIN ' . users_t() . ' u ON u.' . ident('col_id') . '=a.actor_id ORDER BY a.id DESC LIMIT 8'),'days'=>$days]);
    }
    case 'admin_console_users': {
        require_admin($uid);
        $qstr = trim(mb_substr((string)($in['q'] ?? ''),0,80)); $like = '%' . addcslashes($qstr,'%_\\') . '%';
        $page = max(1,(int)($in['page'] ?? 1)); $limit=30; $offset=($page-1)*$limit;
        $where = '(u.' . ident('col_username') . ' LIKE ? OR pr.display_name LIKE ? OR CAST(u.' . ident('col_id') . ' AS CHAR) LIKE ?)';
        $params=[$like,$like,$like];
        $status=(string)($in['status'] ?? 'all');
        if ($status==='online') $where .= ' AND pe.last_seen > NOW() - INTERVAL 45 SECOND';
        if ($status==='suspended') $where .= ' AND COALESCE(pr.suspended,0)=1';
        if ($status==='admin') $where .= ' AND EXISTS (SELECT 1 FROM ' . t('admins') . ' ax WHERE ax.user_id=u.' . ident('col_id') . ')';
        $total=(int)val('SELECT COUNT(*) FROM ' . users_t() . ' u LEFT JOIN ' . t('profiles') . ' pr ON pr.user_id=u.' . ident('col_id') . ' LEFT JOIN ' . t('presence') . ' pe ON pe.user_id=u.' . ident('col_id') . ' WHERE ' . $where,$params);
        $items=rows('SELECT u.' . ident('col_id') . ' AS id,u.' . ident('col_username') . ' AS username,u.created_at,COALESCE(pr.display_name,\'\') AS display_name,COALESCE(pr.suspended,0) AS suspended,IF(pe.last_seen>NOW()-INTERVAL 45 SECOND,1,0) AS online,EXISTS(SELECT 1 FROM ' . t('admins') . ' ax WHERE ax.user_id=u.' . ident('col_id') . ') AS is_admin,(SELECT note FROM ' . t('admin_notes') . ' n WHERE n.user_id=u.' . ident('col_id') . ') AS staff_note FROM ' . users_t() . ' u LEFT JOIN ' . t('profiles') . ' pr ON pr.user_id=u.' . ident('col_id') . ' LEFT JOIN ' . t('presence') . ' pe ON pe.user_id=u.' . ident('col_id') . ' WHERE ' . $where . ' ORDER BY u.' . ident('col_id') . ' DESC LIMIT ' . $limit . ' OFFSET ' . $offset,$params);
        out(['users'=>$items,'total'=>$total,'page'=>$page,'pages'=>max(1,(int)ceil($total/$limit))]);
    }
    case 'admin_console_user_action': {
        require_admin($uid); $target=(int)($in['user_id'] ?? 0); $op=(string)($in['op'] ?? ''); $reason=trim(mb_substr((string)($in['reason'] ?? ''),0,400));
        if (!$target || !get_user($target)) fail(404,'User not found.');
        if (in_array($op,['suspend','revoke','grant','warn'],true) && $reason==='') fail(400,'Enter a reason for this administrative action.');
        if ($target===$uid && in_array($op,['suspend','revoke'],true)) fail(400,'You cannot suspend or demote your own account.');
        if ($op==='suspend') { if (is_admin($target)) fail(400,'Remove the admin role before suspending this account.'); q('INSERT INTO '.t('profiles').' (user_id,suspended) VALUES (?,1) ON DUPLICATE KEY UPDATE suspended=1',[$target]); q('DELETE FROM '.t('voice').' WHERE user_id=?',[$target]); q('UPDATE '.t('calls')." SET status='ended',ended_at=NOW() WHERE status IN ('ringing','active') AND (caller_id=? OR callee_id=?)",[$target,$target]); }
        elseif ($op==='unsuspend') q('UPDATE '.t('profiles').' SET suspended=0 WHERE user_id=?',[$target]);
        elseif ($op==='grant') { if (!is_admin($uid)) fail(403,'Only an administrator may grant admin access.'); q('INSERT IGNORE INTO '.t('admins').' (user_id) VALUES (?)',[$target]); }
        elseif ($op==='revoke') { if ($target===$uid) fail(400,'You cannot revoke your own administrator access.'); q('DELETE FROM '.t('admins').' WHERE user_id=?',[$target]); }
        elseif ($op==='warn') { /* warning is an immutable audit record; no punishment is applied */ }
        elseif ($op==='note') { $note=trim(mb_substr((string)($in['note'] ?? ''),0,2000)); q('INSERT INTO '.t('admin_notes').' (user_id,note,updated_by) VALUES (?,?,?) ON DUPLICATE KEY UPDATE note=VALUES(note),updated_by=VALUES(updated_by)',[$target,$note,$uid]); }
        else fail(400,'Unknown user action.');
        admin_audit($uid,'user_'.$op,'user',(string)$target,$reason !== '' ? $reason : ($op==='note'?'Staff note updated':'')); out(['ok'=>true]);
    }
    case 'admin_console_settings': {
        require_admin($uid);
        $keys=['registration','friend_requests','group_creation','voice_calls','video_calls','screen_sharing','maintenance_mode'];
        /* Tolerant of older includes/*.php: every helper is optional, and the real error is shown to the (admin) caller. */
        $sget = function ($k, $def = '') { try { if (!function_exists('get_setting')) return $def; $r = get_setting($k); return ($r === null || $r === false || $r === '') ? $def : $r; } catch (Throwable $e) { error_log('[vexa] get_setting ' . $k . ': ' . $e->getMessage()); return $def; } };
        try {
            if (($in['mode'] ?? 'get')==='save') {
                if (!function_exists('set_setting')) fail(500, 'set_setting() is missing. Re-upload includes/bootstrap.php, schema.php and chat.php (newest versions), then open admin-check.php?key=YOUR_KEY.');
                $vals=is_array($in['settings'] ?? null)?$in['settings']:[];
                foreach($keys as $k) if(array_key_exists($k,$vals)) set_setting('admin_'.$k, !empty($vals[$k])?'1':'0');
                if(isset($in['upload_max_mb'])) set_setting('admin_upload_max_mb',(string)max(1,min(20,(int)$in['upload_max_mb'])));
                if(isset($in['message_cooldown'])) set_setting('admin_message_cooldown',(string)max(0,min(10,(int)$in['message_cooldown'])));
                try { if (function_exists('admin_audit')) admin_audit($uid,'settings_updated','settings','global','Updated application feature settings'); }
                catch (Throwable $e) { error_log('[vexa] admin_audit: ' . $e->getMessage()); }
            }
            $v=[];
            foreach($keys as $k) {
                $def = $k==='registration' ? (bool)cfg('allow_registration',true) : ($k==='maintenance_mode' ? false : true);
                if (function_exists('feature_enabled')) { try { $v[$k] = (bool)feature_enabled($k, $def); continue; } catch (Throwable $e) { error_log('[vexa] feature_enabled ' . $k . ': ' . $e->getMessage()); } }
                $raw = $sget('admin_'.$k, null); $v[$k] = $raw === null ? $def : ((string)$raw === '1');
            }
            $v['upload_max_mb']=max(1,min(20,(int)$sget('admin_upload_max_mb', 5)));
            $v['message_cooldown']=max(0,min(10,(int)$sget('admin_message_cooldown', 0)));
            out(['settings'=>$v]);
        } catch (PDOException $e) {
            error_log('[vexa] settings DB: ' . $e->getMessage());
            fail(500, 'Settings database error: ' . $e->getMessage() . ' (try admin-check.php?key=YOUR_KEY and press "Run database migration")');
        }
    }
    case 'admin_console_announcements': {
        require_admin($uid);
        if (($in['mode'] ?? 'list')==='save') {
            $id=(int)($in['id'] ?? 0); $title=trim(mb_substr((string)($in['title'] ?? ''),0,120)); $body=trim(mb_substr((string)($in['body'] ?? ''),0,5000)); $status=in_array(($in['status'] ?? ''),['draft','published','withdrawn'],true)?$in['status']:'draft';
            if($title===''||$body==='') fail(400,'Announcement title and message are required.');
            if($id) q('UPDATE '.t('admin_announcements').' SET title=?,body=?,status=? WHERE id=?',[$title,$body,$status,$id]); else q('INSERT INTO '.t('admin_announcements').' (actor_id,title,body,status) VALUES (?,?,?,?)',[$uid,$title,$body,$status]);
            $id=$id ?: (int)db()->lastInsertId(); admin_audit($uid,'announcement_'.$status,'announcement',(string)$id,$title);
        }
        out(['announcements'=>rows('SELECT id,title,body,status,created_at,updated_at FROM '.t('admin_announcements').' ORDER BY id DESC LIMIT 100')]);
    }
    case 'admin_console_inspect': {
        require_admin($uid);
        $mode = (string)($in['mode'] ?? 'list');
        if ($mode === 'messages') {
            $type = (string)($in['type'] ?? 'dm');
            $id = max(1, (int)($in['id'] ?? 0));
            if ($type === 'group') {
                $items = rows('SELECT m.id,m.body,m.created_at,u.' . ident('col_username') . ' AS username FROM ' . t('messages') . ' m LEFT JOIN ' . users_t() . ' u ON u.' . ident('col_id') . '=m.user_id WHERE m.group_id=? ORDER BY m.id DESC LIMIT 100', [$id]);
            } else {
                $items = rows('SELECT m.id,m.body,m.created_at,u.' . ident('col_username') . ' AS username FROM ' . t('messages') . ' m LEFT JOIN ' . users_t() . ' u ON u.' . ident('col_id') . '=m.user_id WHERE m.conversation_id=? ORDER BY m.id DESC LIMIT 100', [$id]);
            }
            admin_audit($uid, 'private_conversation_inspected', $type, (string)$id, 'Read latest message history');
            out(['messages' => array_reverse($items)]);
        }
        $dms = rows('SELECT c.id,c.user_a,c.user_b,c.last_message_at,ua.' . ident('col_username') . ' AS user_a_name,ub.' . ident('col_username') . ' AS user_b_name,(SELECT COUNT(*) FROM ' . t('messages') . ' m WHERE m.conversation_id=c.id) AS message_count FROM ' . t('conversations') . ' c LEFT JOIN ' . users_t() . ' ua ON ua.' . ident('col_id') . '=c.user_a LEFT JOIN ' . users_t() . ' ub ON ub.' . ident('col_id') . '=c.user_b ORDER BY c.last_message_at DESC,c.id DESC LIMIT 100');
        $groups = rows('SELECT g.id,g.name,(SELECT COUNT(*) FROM ' . t('group_members') . ' gm WHERE gm.group_id=g.id) AS members,(SELECT COUNT(*) FROM ' . t('messages') . ' m WHERE m.group_id=g.id) AS message_count FROM ' . t('groups') . ' g ORDER BY g.id DESC LIMIT 100');
        out(['dms'=>$dms,'groups'=>$groups]);
    }
    case 'admin_console_reports': {
        require_admin($uid);
        if (($in['mode'] ?? 'list')==='update') { $id=(int)($in['id'] ?? 0); $status=(string)($in['status'] ?? ''); if(!in_array($status,['pending','reviewing','resolved','dismissed'],true)) fail(400,'Invalid report status.'); $note=trim(mb_substr((string)($in['note'] ?? ''),0,1000)); q('UPDATE '.t('admin_reports').' SET status=?,moderator_id=?,moderator_note=? WHERE id=?',[$status,$uid,$note,$id]); admin_audit($uid,'report_'.$status,'report',(string)$id,$note); }
        out(['reports'=>rows('SELECT r.id,r.reporter_id,r.target_type,r.target_id,r.reason,r.status,r.moderator_note,r.created_at,r.updated_at,u.'.ident('col_username').' AS reporter FROM '.t('admin_reports').' r LEFT JOIN '.users_t().' u ON u.'.ident('col_id').'=r.reporter_id ORDER BY FIELD(r.status,\'pending\',\'reviewing\',\'resolved\',\'dismissed\'),r.id DESC LIMIT 200')]);
    }
    case 'admin_console_feedback': {
        require_admin($uid);
        if (($in['mode'] ?? 'list')==='update') { $id=(int)($in['id'] ?? 0); $status=(string)($in['status'] ?? ''); $priority=(string)($in['priority'] ?? 'normal'); $note=trim(mb_substr((string)($in['note'] ?? ''),0,1000)); if(!in_array($status,['received','investigating','planned','resolved','declined'],true)||!in_array($priority,['low','normal','high'],true)) fail(400,'Invalid feedback status or priority.'); q('UPDATE '.t('admin_feedback').' SET status=?,priority=?,staff_note=?,assigned_to=? WHERE id=?',[$status,$priority,$note,$uid,(int)($in['id'] ?? 0)]); admin_audit($uid,'feedback_updated','feedback',(string)$id,$status.' / '.$priority); }
        out(['feedback'=>rows('SELECT f.id,f.user_id,f.category,f.title,f.body,f.status,f.priority,f.staff_note,f.created_at,u.'.ident('col_username').' AS username FROM '.t('admin_feedback').' f JOIN '.users_t().' u ON u.'.ident('col_id').'=f.user_id ORDER BY f.id DESC LIMIT 200')]);
    }
    case 'admin_console_audit': {
        require_admin($uid); $qstr=trim(mb_substr((string)($in['q'] ?? ''),0,80)); $like='%'.addcslashes($qstr,'%_\\').'%';
        out(['logs'=>rows('SELECT a.id,a.actor_id,a.action,a.target_type,a.target_id,a.details,a.status,a.created_at,u.'.ident('col_username').' AS actor FROM '.t('admin_audit').' a LEFT JOIN '.users_t().' u ON u.'.ident('col_id').'=a.actor_id WHERE a.action LIKE ? OR a.details LIKE ? OR a.target_id LIKE ? ORDER BY a.id DESC LIMIT 250',[$like,$like,$like])]);
    }
    case 'admin_console_health': {
        require_admin($uid); $base=__DIR__.'/uploads'; $total=0; $files=0; if(is_dir($base)){ $it=new RecursiveIteratorIterator(new RecursiveDirectoryIterator($base,FilesystemIterator::SKIP_DOTS)); foreach($it as $f) if($f->isFile()){ $total += $f->getSize(); $files++; } }
        $dbok=false; try { $dbok=(bool)val('SELECT 1'); } catch(Throwable $e) {}
        out(['database'=>$dbok?'ok':'error','php'=>PHP_VERSION,'storage'=>['bytes'=>$total,'files'=>$files,'writable'=>is_writable($base)],'calls'=>(int)val("SELECT COUNT(*) FROM ".t('calls')." WHERE status IN ('ringing','active')"),'voice'=>(int)val('SELECT COUNT(*) FROM '.t('voice').' WHERE last_ping>NOW()-INTERVAL 25 SECOND'),'recent_errors'=>[],'note'=>'PHP errors are written to the host error log; this dashboard does not expose raw server logs or secrets.']);
    }
    case 'admin_console_theme': {
        require_admin($uid);
        if (($in['mode'] ?? 'get')==='save') { $theme=is_array($in['theme'] ?? null)?$in['theme']:[]; $safe=[]; foreach(['accent','surface','sidebar','chat','text'] as $k){$v=(string)($theme[$k] ?? ''); if($v!==''&&!preg_match('/^#[0-9a-fA-F]{6}$/',$v)) fail(400,'Theme colors must be six-digit hex values.'); $safe[$k]=$v;} $safe['wallpaper']=filter_var((string)($theme['wallpaper'] ?? ''),FILTER_VALIDATE_URL)?(string)$theme['wallpaper']:''; set_setting('admin_default_theme',json_encode($safe)); admin_audit($uid,'theme_defaults_updated','theme','default','Updated default theme values'); }
        $theme=json_decode((string)(get_setting('admin_default_theme') ?: '{}'),true) ?: ['accent'=>'#8b5cf6','surface'=>'#171824','sidebar'=>'#10111a','chat'=>'#0e1019','text'=>'#f4f3ff','wallpaper'=>'']; out(['theme'=>$theme]);
    }
    case 'admin_report_submit': {
        $type=(string)($in['target_type'] ?? 'profile'); $target=trim(mb_substr((string)($in['target_id'] ?? ''),0,80)); $reason=trim(mb_substr((string)($in['reason'] ?? ''),0,500));
        if(!in_array($type,['profile','message','group','file'],true)) fail(400,'Invalid report category.');
        if($target===''||$reason==='') fail(400,'Choose a reason and add a short explanation.');
        if(!rate_ok($uid,'report_submit',5,3600)) fail(429,'You have submitted several reports recently. Try again later.');
        q('INSERT INTO '.t('admin_reports').' (reporter_id,target_type,target_id,reason) VALUES (?,?,?,?)',[$uid,$type,$target,$reason]);
        out(['ok'=>true]);
    }
    case 'admin_console_feedback_submit': {
        $category=in_array(($in['category'] ?? ''),['bug','suggestion','usability','other'],true)?$in['category']:'other'; $title=trim(mb_substr((string)($in['title'] ?? ''),0,120)); $body=trim(mb_substr((string)($in['body'] ?? ''),0,3000)); if($title===''||$body==='') fail(400,'Title and description are required.');
        if(!rate_ok($uid,'feedback',5,3600)) fail(429,'Feedback limit reached. Try again later.'); q('INSERT INTO '.t('admin_feedback').' (user_id,category,title,body) VALUES (?,?,?,?)',[$uid,$category,$title,$body]); out(['ok'=>true]);
    }
    /* ---------------- admin ---------------- */
    case 'admin_verify': {
        $hash = admin_hash();
        if ($hash === '') fail(503, 'Admin access is not set up yet. The site owner must create an access code in install.php.');
        if (rate_peek($uid, 'adminfail', 900) >= 5 || rate_peek(ip_key(), 'adminfail_ip', 900) >= 20) fail(429, 'Too many incorrect attempts. Try again in about 15 minutes.');
        $code = (string)($in['code'] ?? '');
        usleep(300000);
        if ($code === '' || strlen($code) > 200 || !password_verify($code, $hash)) {
            rate_ok($uid, 'adminfail', 5, 900); rate_ok(ip_key(), 'adminfail_ip', 20, 900);
            $left = max(0, 5 - rate_peek($uid, 'adminfail', 900));
            fail(403, $left > 0 ? "Incorrect access code. $left attempt" . ($left === 1 ? '' : 's') . ' left.' : 'Too many incorrect attempts. Locked for about 15 minutes.');
        }
        q('DELETE FROM ' . t('rate') . " WHERE user_id=? AND action='adminfail'", [$uid]);
        q('INSERT IGNORE INTO ' . t('admins') . ' (user_id) VALUES (?)', [$uid]);
        admin_audit($uid,'admin_access_granted','user',(string)$uid,'Verified administrator access code');
        out(['ok' => true]);
    }
    case 'admin_overview': {
        require_admin($uid);
        $gr = rows('SELECT g.id,g.name,g.icon,(SELECT COUNT(*) FROM ' . t('group_members') . ' WHERE group_id=g.id) AS mc FROM ' . t('groups') . ' g ORDER BY g.id DESC LIMIT 100');
        out(['stats' => ['users' => (int)val('SELECT COUNT(*) FROM ' . users_t()), 'online' => (int)val('SELECT COUNT(*) FROM ' . t('presence') . ' WHERE last_seen > NOW() - INTERVAL 45 SECOND'),
                          'messages' => (int)val('SELECT COUNT(*) FROM ' . t('messages')), 'groups' => (int)val('SELECT COUNT(*) FROM ' . t('groups')), 'admins' => (int)val('SELECT COUNT(*) FROM ' . t('admins'))],
             'groups' => $gr]);
    }
    case 'admin_users': {
        require_admin($uid);
        $qs = trim(mb_substr((string)($in['q'] ?? ''), 0, 32)); $like = '%' . addcslashes($qs, '%_\\') . '%';
        $r = rows(users_select() . 'WHERE (u.' . ident('col_username') . ' LIKE ? OR pr.display_name LIKE ?) ORDER BY u.' . ident('col_id') . ' ASC LIMIT 60', [$like, $like]);
        $adm = array_flip(array_map('intval', array_column(rows('SELECT user_id FROM ' . t('admins')), 'user_id')));
        $o = array_map(function ($x) use ($adm) { $u = norm_user($x); $u['is_admin'] = isset($adm[$u['id']]) ? 1 : 0; return $u; }, $r);
        out(['users' => $o]);
    }
    case 'admin_user': {
        require_admin($uid);
        $t = (int)($in['user_id'] ?? 0); $op = (string)($in['op'] ?? '');
        if (!get_user($t)) fail(404, 'User not found.');
        if ($t === $uid && in_array($op, ['suspend', 'revoke'], true)) fail(400, "You can't do that to your own account.");
        if ($op === 'suspend') {
            if (is_admin($t)) fail(400, 'Revoke their admin role first.');
            q('INSERT INTO ' . t('profiles') . ' (user_id,suspended) VALUES (?,1) ON DUPLICATE KEY UPDATE suspended=1', [$t]);
            q('DELETE FROM ' . t('voice') . ' WHERE user_id=?', [$t]);
        } elseif ($op === 'unsuspend') q('UPDATE ' . t('profiles') . ' SET suspended=0 WHERE user_id=?', [$t]);
        elseif ($op === 'grant') q('INSERT IGNORE INTO ' . t('admins') . ' (user_id) VALUES (?)', [$t]);
        elseif ($op === 'revoke') q('DELETE FROM ' . t('admins') . ' WHERE user_id=?', [$t]);
        else fail(400, 'Unknown operation.');
        admin_audit($uid,'user_'.$op,'user',(string)$t,'Action through legacy admin panel');
        out(['ok' => true]);
    }
    case 'admin_group_delete': { require_admin($uid); $gid=(int)($in['group_id'] ?? 0); delete_group($gid); admin_audit($uid,'group_deleted','group',(string)$gid,'Deleted group and associated content'); out(['ok' => true]); }
    case 'admin_set_code': {
        require_admin($uid);
        if (rate_peek($uid, 'adminfail', 900) >= 5) fail(429, 'Too many incorrect attempts. Try again later.');
        $cur = (string)($in['current'] ?? ''); $new = (string)($in['new'] ?? '');
        if (!password_verify($cur, admin_hash())) { rate_ok($uid, 'adminfail', 5, 900); fail(403, 'Current access code is incorrect.'); }
        if (strlen($new) < 10 || strlen($new) > 200) fail(400, 'The new code must be 10–200 characters.');
        set_admin_code($new);
        out(['ok' => true]);
    }
    case 'msg_latest_own': {
        $tg = target_parse($in['target'] ?? '', $uid, true);
        $sql = 'SELECT id,user_id,body,UNIX_TIMESTAMP(created_at) AS ts,UNIX_TIMESTAMP(edited_at) AS edited_ts FROM ' . t('messages') . " WHERE " . $tg['col'] . "=? AND user_id=? AND body NOT LIKE '[file:%' ORDER BY id DESC LIMIT 1";
        $m = row($sql, [$tg['id'], $uid]);
        out(['message' => $m ? ['id'=>(int)$m['id'],'user_id'=>(int)$m['user_id'],'body'=>(string)$m['body'],'ts'=>(int)$m['ts'],'edited_ts'=>(int)($m['edited_ts'] ?? 0)] : null]);
    }
    case 'msg_edit': {
        $id = max(0, (int)($in['id'] ?? 0));
        $body = clean_body($in['body'] ?? '');
        $m = row('SELECT id,user_id,channel_id,conversation_id,group_id,body FROM ' . t('messages') . ' WHERE id=?', [$id]);
        if (!$m) fail(404, 'This message is no longer available.');
        $col = $m['channel_id'] !== null ? 'channel_id' : ($m['conversation_id'] !== null ? 'conversation_id' : 'group_id');
        $valId = (int)$m[$col];
        $tg = target_parse(($col === 'channel_id' ? 'c:' : ($col === 'conversation_id' ? 'd:' : 'g:')) . $valId, $uid, true);
        if ((int)$m['user_id'] !== $uid) fail(403, 'You can only edit your own messages.');
        if ($tg['kind'] === 'd' && blocked_pair($uid, (int)$tg['peer'])) fail(403, 'This conversation is unavailable.');
        if ((string)$m['body'] === $body) out(['ok' => true, 'unchanged' => true]);
        db()->beginTransaction();
        try {
            q('INSERT INTO ' . t('message_edits') . ' (message_id,user_id,old_body) VALUES (?,?,?)', [$id, $uid, (string)$m['body']]);
            q('UPDATE ' . t('messages') . ' SET body=?,edited_at=NOW() WHERE id=? AND user_id=?', [$body, $id, $uid]);
            db()->commit();
        } catch (Throwable $e) { if (db()->inTransaction()) db()->rollBack(); throw $e; }
        out(['ok' => true, 'id' => $id, 'body' => $body]);
    }
    case 'msg_history': {
        $id = max(0, (int)($in['id'] ?? 0));
        $m = row('SELECT id,channel_id,conversation_id,group_id FROM ' . t('messages') . ' WHERE id=?', [$id]);
        if (!$m) fail(404, 'This message is no longer available.');
        $col = $m['channel_id'] !== null ? 'channel_id' : ($m['conversation_id'] !== null ? 'conversation_id' : 'group_id');
        $tg = target_parse(($col === 'channel_id' ? 'c:' : ($col === 'conversation_id' ? 'd:' : 'g:')) . (int)$m[$col], $uid, true);
        $items = rows('SELECT e.old_body,e.edited_at,u.' . ident('col_username') . ' AS username FROM ' . t('message_edits') . ' e LEFT JOIN ' . users_t() . ' u ON u.' . ident('col_id') . '=e.user_id WHERE e.message_id=? ORDER BY e.id DESC LIMIT 20', [$id]);
        out(['items' => array_map(function($x) { return ['body'=>(string)$x['old_body'],'at'=>(string)$x['edited_at'],'username'=>(string)($x['username'] ?: 'Deleted user')]; }, $items)]);
    }

    case 'msg_delete': {   // moderation of the PUBLIC channel only; admins cannot read or delete private DM/group content here
        require_admin($uid);
        $id = (int)($in['id'] ?? 0);
        q('UPDATE ' . t('messages') . ' SET reply_to_id=NULL WHERE reply_to_id=?', [$id]);
        $st = q('DELETE FROM ' . t('messages') . ' WHERE id=? AND channel_id IS NOT NULL', [$id]);
        out(['deleted' => $st->rowCount()]);
    }

    case 'logout': {
        q('DELETE FROM ' . t('voice') . ' WHERE user_id=?', [$uid]);
        q('UPDATE ' . t('presence') . ' SET last_seen = NOW() - INTERVAL 1 HOUR WHERE user_id=?', [$uid]);
        q('UPDATE ' . t('calls') . " SET status='ended', ended_at=NOW() WHERE status IN ('ringing','active') AND (caller_id=? OR callee_id=?)", [$uid, $uid]);
        unset($_SESSION['chat_uid'], $_SESSION['csrf']);
        session_regenerate_id(true);
        out(['ok' => true]);
    }

    default:
        fail(404, 'Unknown action.');
    }
} catch (PDOException $e) {
    if (db()->inTransaction()) db()->rollBack();
    error_log('[vexa] DB: ' . $e->getMessage());
    fail(500, cfg('debug') ? 'Database error: ' . $e->getMessage() : 'Database error. Please try again in a moment.');
} catch (Throwable $e) {
    error_log('[vexa] ' . $e->getMessage());
    fail(500, cfg('debug') ? $e->getMessage() : 'Server error. Please try again.');
}

function delete_group($gid) {
    $ic = val('SELECT icon FROM ' . t('groups') . ' WHERE id=?', [$gid]);
    q('DELETE FROM ' . t('messages') . ' WHERE group_id=?', [$gid]);
    q('DELETE FROM ' . t('group_members') . ' WHERE group_id=?', [$gid]);
    q('DELETE FROM ' . t('groups') . ' WHERE id=?', [$gid]);
    q('DELETE FROM ' . t('reads') . ' WHERE target=?', ['g:' . $gid]);
    q('DELETE FROM ' . t('voice') . ' WHERE room=?', ['g:' . $gid]);
    delete_media($ic);
}