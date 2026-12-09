<?php
/* Chat domain helpers: authorization, blocking, messages, conversations, groups, calls. */

function blocked_ids($uid) {
    static $c = []; if (!isset($c[$uid])) $c[$uid] = array_map('intval', array_column(rows('SELECT blocked_id FROM ' . t('blocks') . ' WHERE blocker_id=?', [$uid]), 'blocked_id'));
    return $c[$uid];
}
function are_friends($a, $b) { return (int)val("SELECT COUNT(*) FROM " . t('friend_requests') . " WHERE status='accepted' AND ((sender_id=? AND recipient_id=?) OR (sender_id=? AND recipient_id=?))", [$a,$b,$b,$a]) > 0; }
function i_blocked($me, $other) { return (int)val('SELECT COUNT(*) FROM ' . t('blocks') . ' WHERE blocker_id=? AND blocked_id=?', [$me, $other]) > 0; }
function blocked_pair($a, $b) { return (int)val('SELECT COUNT(*) FROM ' . t('blocks') . ' WHERE (blocker_id=? AND blocked_id=?) OR (blocker_id=? AND blocked_id=?)', [$a, $b, $b, $a]) > 0; }
function blocked_either_ids($uid) {
    return array_map('intval', array_column(rows('SELECT blocked_id AS x FROM ' . t('blocks') . ' WHERE blocker_id=? UNION SELECT blocker_id FROM ' . t('blocks') . ' WHERE blocked_id=?', [$uid, $uid]), 'x'));
}
const UNREAD_NOT_BLOCKED = ' AND user_id NOT IN (SELECT blocked_id FROM `%sblocks` WHERE blocker_id=%d)';
function nb_sql($uid) { return sprintf(UNREAD_NOT_BLOCKED, preg_replace('/[^A-Za-z0-9_]/', '', cfg('prefix', 'chat_')), (int)$uid); }

function group_role($gid, $uid) { $r = val('SELECT role FROM ' . t('group_members') . ' WHERE group_id=? AND user_id=?', [$gid, $uid]); return $r === null ? null : (string)$r; }
function role_rank($r) { return ['owner' => 3, 'admin' => 2, 'member' => 1][$r] ?? 0; }

function target_parse($t, $uid, $strict) {
    $t = (string)$t;
    if (preg_match('/^c:(\d+)$/', $t, $m)) {
        $c = row('SELECT id FROM ' . t('channels') . " WHERE id=? AND type='text'", [(int)$m[1]]);
        if ($c) return ['kind' => 'c', 'id' => (int)$c['id'], 'key' => 'c:' . $c['id'], 'col' => 'channel_id', 'peer' => 0];
    } elseif (preg_match('/^d:(\d+)$/', $t, $m)) {
        $c = row('SELECT c.id,c.user_a,c.user_b FROM ' . t('conversations') . ' c JOIN ' . t('participants') . ' p ON p.conversation_id=c.id AND p.user_id=? WHERE c.id=?', [$uid, (int)$m[1]]);
        if ($c) return ['kind' => 'd', 'id' => (int)$c['id'], 'key' => 'd:' . $c['id'], 'col' => 'conversation_id', 'peer' => (int)($c['user_a'] == $uid ? $c['user_b'] : $c['user_a'])];
    } elseif (preg_match('/^g:(\d+)$/', $t, $m)) {
        $role = group_role((int)$m[1], $uid);
        if ($role !== null) return ['kind' => 'g', 'id' => (int)$m[1], 'key' => 'g:' . $m[1], 'col' => 'group_id', 'peer' => 0, 'role' => $role];
    }
    if ($strict) fail(403, 'You do not have access to this conversation.');
    return null;
}

/**
 * Converts sticker keys (stk:...) into image tags, leaves standard emojis as text.
 */
function render_reaction_html($reaction_code) {
    $clean_code = htmlspecialchars($reaction_code, ENT_QUOTES, 'UTF-8');
    if (strpos($reaction_code, 'stk:') === 0) {
        return '<img src="assets/stickers/' . $clean_code . '.png" class="reaction-sticker-img" alt="sticker" style="width:20px;height:20px;vertical-align:middle;" onerror="this.style.display=\'none\';this.nextElementSibling.style.display=\'inline\';"><span style="display:none;">' . $clean_code . '</span>';
    }
    return $clean_code;
}

function fetch_messages($tg, $uid, $after, $before = 0, $limit = 50) {
    $sel = 'SELECT m.id,m.user_id,m.body,m.reply_to_id,UNIX_TIMESTAMP(m.created_at) AS ts,UNIX_TIMESTAMP(m.edited_at) AS edited_ts,u.' . ident('col_username') . " AS username, COALESCE(pr.color,'') AS color,
            COALESCE(pr.display_name,'') AS dn, COALESCE(pr.avatar,'') AS avatar
            FROM " . t('messages') . ' m LEFT JOIN ' . users_t() . ' u ON u.' . ident('col_id') . '=m.user_id
            LEFT JOIN ' . t('profiles') . ' pr ON pr.user_id=m.user_id WHERE m.' . $tg['col'] . '=? ';
    $limit = max(1, min(100, (int)$limit));
    if ($after > 0)      $r = rows($sel . 'AND m.id>? ORDER BY m.id ASC LIMIT 100', [$tg['id'], $after]);
    elseif ($before > 0) $r = array_reverse(rows($sel . "AND m.id<? ORDER BY m.id DESC LIMIT $limit", [$tg['id'], $before]));
    else                 $r = array_reverse(rows($sel . "ORDER BY m.id DESC LIMIT $limit", [$tg['id']]));
    $bl = $tg['kind'] === 'd' ? [] : array_flip(blocked_ids($uid));
    $ids = array_map('intval', array_column($r, 'id')); $reactionMap = []; $bookmarkMap = []; $pinMap = [];
    if ($ids) {
        $ph = implode(',', array_fill(0, count($ids), '?'));
        $reactionMap = function_exists('vx_reactions_for_ids') ? vx_reactions_for_ids($ids, $uid) : [];
        foreach ($reactionMap as $k => $lst) foreach ($lst as $i => $rx) $reactionMap[$k][$i]['html'] = render_reaction_html($rx['emoji']);
        foreach (rows('SELECT message_id FROM ' . t('message_bookmarks') . " WHERE user_id=? AND message_id IN ($ph)", array_merge([$uid],$ids)) as$bk) $bookmarkMap[(int)$bk['message_id']] = true;
        foreach (rows('SELECT message_id FROM ' . t('message_pins') . " WHERE target=? AND message_id IN ($ph)", array_merge([$tg['key']],$ids)) as$pn) $pinMap[(int)$pn['message_id']] = true;
    }
    
    $parentMap = [];
    $replyIds = array_values(array_filter(array_map(fn($m) => (int)($m['reply_to_id'] ?? 0),$r)));
    if ($replyIds) {
        $ph2 = implode(',', array_fill(0, count($replyIds), '?'));
        foreach (rows('SELECT m.id,m.user_id,m.body,u.' . ident('col_username') . " AS username, COALESCE(pr.display_name,'') AS dn
                    FROM " . t('messages') . ' m LEFT JOIN ' . users_t() . ' u ON u.' . ident('col_id') . '=m.user_id
                    LEFT JOIN ' . t('profiles') . ' pr ON pr.user_id=m.user_id WHERE m.id IN (' . $ph2 . ')', $replyIds) as$pm) {
            $un =$pm['username'] === null ? 'Deleted user' : (string)$pm['username'];$parentMap[(int)$pm['id']] = ['id'=>(int)$pm['id'],'user_id'=>(int)$pm['user_id'],'username'=>$un,
                                         'name'=>trim($pm['dn'])!==''?$pm['dn']:$un,'body'=>mb_substr((string)$pm['body'], 0, 120),'deleted'=>false];
        }
    }
    return array_map(function ($m) use ($bl,$reactionMap,$bookmarkMap,$pinMap,$parentMap) {
        $un =$m['username'] === null ? 'Deleted user' : (string)$m['username'];$rid = (int)($m['reply_to_id'] ?? 0);$reply = null;
        if ($rid) {
            $reply =$parentMap[$rid] ?? ['id'=>$rid,'user_id'=>0,'username'=>'Deleted user','name'=>'Deleted user','body'=>'Original message was deleted.','deleted'=>true];
        }
        return ['id' => (int)$m['id'], 'user_id' => (int)$m['user_id'], 'username' => $un, 'name' => trim($m['dn']) !== '' ? $m['dn'] :$un,
                'avatar' => (string)$m['avatar'], 'color' => (string)$m['color'], 'body' => (string)$m['body'], 'ts' => (int)$m['ts'], 'edited_ts' => (int)($m['edited_ts'] ?? 0),
                'reply_to' =>$reply,
                'blk' => isset($bl[(int)$m['user_id']]) ? 1 : 0, 'reactions'=>$reactionMap[(int)$m['id']] ?? [], 'bookmarked'=>isset($bookmarkMap[(int)$m['id']]), 'pinned'=>isset($pinMap[(int)$m['id']])];
    }, $r);
}

function mark_read($uid, $tg) {$max = (int)val('SELECT COALESCE(MAX(id),0) FROM ' . t('messages') . ' WHERE ' . $tg['col'] . '=?', [$tg['id']]);
    set_read($uid, $tg['key'],$max);
}
function set_read($uid, $key,$id) {
    q('INSERT INTO ' . t('reads') . ' (user_id,target,last_read_id) VALUES (?,?,?) ON DUPLICATE KEY UPDATE last_read_id = GREATEST(last_read_id, VALUES(last_read_id))', [$uid, $key,$id]);
}
function peer_read($tg) { return (int)val('SELECT COALESCE(MAX(last_read_id),0) FROM ' . t('reads') . ' WHERE user_id=? AND target=?', [$tg['peer'],$tg['key']]); }
function group_readers($tg,$uid) {
    return array_map(function ($r) { return ['user_id' => (int)$r['user_id'], 'last' => (int)$r['last_read_id']]; },
        rows('SELECT r.user_id,r.last_read_id FROM ' . t('reads') . ' r JOIN ' . t('group_members') . ' gm ON gm.user_id=r.user_id AND gm.group_id=? WHERE r.target=? AND r.user_id<>?', [$tg['id'], $tg['key'],$uid]));
}

function users_by_ids(array $ids) {
    $ids = array_values(array_unique(array_map('intval',$ids)));
    if (!$ids) return [];$ph = implode(',', array_fill(0, count($ids), '?'));$o = [];
    foreach (rows(users_select() . 'WHERE u.' . ident('col_id') . " IN ($ph)", $ids) as $r) {$u = norm_user($r);$o[$u['id']] =$u; }
    return $o;
}
function ghost($id) { return ['id' => (int)$id, 'username' => 'Deleted user', 'name' => 'Deleted user', 'avatar' => '', 'color' => '', 'online' => 0, 'suspended' => 0]; }

function conversation_list($uid) {
    $m = t('messages');$bl = array_flip(blocked_ids($uid));$r = rows("SELECT c.id, IF(c.user_a=?, c.user_b, c.user_a) AS peer_id,
        (SELECT body FROM $m WHERE conversation_id=c.id ORDER BY id DESC LIMIT 1) AS last_body,
        (SELECT user_id FROM $m WHERE conversation_id=c.id ORDER BY id DESC LIMIT 1) AS last_from,
        (SELECT UNIX_TIMESTAMP(created_at) FROM $m WHERE conversation_id=c.id ORDER BY id DESC LIMIT 1) AS last_ts,
        (SELECT COUNT(*) FROM $m WHERE conversation_id=c.id AND user_id<>? AND id > COALESCE((SELECT last_read_id FROM " . t('reads') . " WHERE user_id=? AND target=CONCAT('d:',c.id)),0)) AS unread
        FROM " . t('conversations') . ' c JOIN ' . t('participants') . ' p ON p.conversation_id=c.id AND p.user_id=?
        ORDER BY COALESCE(c.last_message_at,c.created_at) DESC, c.id DESC LIMIT 200', [$uid, $uid,$uid, $uid]);$users = users_by_ids(array_column($r, 'peer_id'));$o = [];
    foreach ($r as $c) {$pid = (int)$c['peer_id'];$o[] = ['id' => (int)$c['id'], 'peer' =>$users[$pid] ?? ghost($pid), 'last' => $c['last_body'] === null ? '' : mb_substr((string)$c['last_body'], 0, 80),
                'last_mine' => (int)$c['last_from'] ===$uid, 'last_ts' => (int)$c['last_ts'], 'unread' => (int)$c['unread'], 'blocked' => isset($bl[$pid]) ? 1 : 0];
    }
    return $o;
}

function group_list($uid) {
    $m = t('messages');$nb = nb_sql($uid);$r = rows("SELECT g.id,g.name,g.icon,g.invite_policy,gm.role,
        (SELECT COUNT(*) FROM " . t('group_members') . " WHERE group_id=g.id) AS mc,
        (SELECT body FROM $m WHERE group_id=g.id ORDER BY id DESC LIMIT 1) AS last_body,
        (SELECT user_id FROM $m WHERE group_id=g.id ORDER BY id DESC LIMIT 1) AS last_from,
        (SELECT UNIX_TIMESTAMP(created_at) FROM $m WHERE group_id=g.id ORDER BY id DESC LIMIT 1) AS last_ts,
        (SELECT COUNT(*) FROM $m WHERE group_id=g.id AND user_id<>?$nb AND id > COALESCE((SELECT last_read_id FROM " . t('reads') . " WHERE user_id=? AND target=CONCAT('g:',g.id)),0)) AS unread
        FROM " . t('groups') . ' g JOIN ' . t('group_members') . ' gm ON gm.group_id=g.id AND gm.user_id=?
        ORDER BY COALESCE(g.last_message_at,g.created_at) DESC, g.id DESC LIMIT 100', [$uid,$uid, $uid]);$users = users_by_ids(array_column($r, 'last_from'));$o = [];
    foreach ($r as $g) {$lf = (int)$g['last_from'];$o[] = ['id' => (int)$g['id'], 'name' => (string)$g['name'], 'icon' => (string)$g['icon'], 'invite_policy' =>$g['invite_policy'], 'my_role' => $g['role'], 'mc' => (int)$g['mc'],
                'last' => $g['last_body'] === null ? '' : mb_substr((string)$g['last_body'], 0, 80), 'last_name' =>$lf ? ($users[$lf]['name'] ?? 'Deleted user') : '',
                'last_mine' => $lf ===$uid, 'last_ts' => (int)$g['last_ts'], 'unread' => (int)$g['unread']];
    }
    return $o;
}

function group_detail($gid, $uid) {$g = row('SELECT id,name,icon,invite_policy,created_by FROM ' . t('groups') . ' WHERE id=?', [$gid]);
    if (!$g) return null;
    $mem = rows('SELECT user_id,role FROM ' . t('group_members') . " WHERE group_id=? ORDER BY FIELD(role,'owner','admin','member'), joined_at", [$gid]);$users = users_by_ids(array_column($mem, 'user_id'));$bl = array_flip(blocked_ids($uid));$members = [];
    foreach ($mem as $x) {$u = $users[(int)$x['user_id']] ?? ghost($x['user_id']);$u['role'] = $x['role'];$u['blocked'] = isset($bl[$u['id']]) ? 1 : 0; $members[] =$u; }
    return ['id' => (int)$g['id'], 'name' => $g['name'], 'icon' => (string)$g['icon'], 'invite_policy' => $g['invite_policy'], 'my_role' => group_role($gid, $uid), 'members' =>$members];
}

function general_unread($uid,$gid) {
    return (int)val('SELECT COUNT(*) FROM ' . t('messages') . ' WHERE channel_id=? AND user_id<>?' . nb_sql($uid) . ' AND id > COALESCE((SELECT last_read_id FROM ' . t('reads') . ' WHERE user_id=? AND target=?),0)', [$gid,$uid, $uid, 'c:' .$gid]);
}

function room_members_sql() {
    return 'SELECT user_id,muted,cam,kind,UNIX_TIMESTAMP(joined_at) AS since FROM ' . t('voice') . ' WHERE room=? AND last_ping > NOW() - INTERVAL 25 SECOND ORDER BY joined_at';
}
function decorate_members(array $r, $uid) {$hide = array_flip(blocked_either_ids($uid));$r = array_values(array_filter($r, function ($x) use ($hide) { return !isset($hide[(int)$x['user_id']]); }));$users = users_by_ids(array_column($r, 'user_id'));$o = [];
    foreach ($r as $v) if (isset($users[(int)$v['user_id']])) {$u = $users[(int)$v['user_id']]; $u['muted'] = (int)$v['muted']; $u['cam'] = (int)$v['cam']; $o[] =$u; }
    return $o;
}
function voice_members($uid) { return decorate_members(rows(room_members_sql(), ['voice']),$uid); }
function gcalls($uid) {$rooms = rows('SELECT DISTINCT v.room FROM ' . t('voice') . ' v JOIN ' . t('group_members') . " gm ON gm.group_id = CAST(SUBSTRING(v.room,3) AS UNSIGNED) AND gm.user_id=?
                    WHERE v.room LIKE 'g:%' AND v.last_ping > NOW() - INTERVAL 25 SECOND", [$uid]);$o = [];
    foreach ($rooms as $rm) {$raw = rows(room_members_sql(), [$rm['room']]);$mem = decorate_members($raw,$uid);
        if (!$raw) continue;
        $o[] = ['room' => $rm['room'], 'group_id' => (int)substr($rm['room'], 2), 'kind' => $raw[0]['kind'], 'since' => (int)$raw[0]['since'], 'members' => $mem, 'started_by' => (int)$raw[0]['user_id']];
    }
    return $o;
}

function all_users($limit = 500) {
    $limit = (int)$limit;
    return array_map('norm_user', rows(users_select() . 'WHERE COALESCE(pr.suspended,0)=0 ORDER BY online DESC, u.' . ident('col_username') . " ASC LIMIT $limit"));
}
function clean_body($b) {
    $b = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', (string)$b);
    if ($b === null) fail(400, 'Message contains invalid characters.');
    $b = trim($b); $len = mb_strlen($b);
    if ($len < 1) fail(400, 'Message is empty.');
    if ($len > 2000) fail(400, 'Message is too long (max 2000 characters).');
    return $b;
}
function clean_line($s,$max) {
    $s = preg_replace('/[\x00-\x1F\x7F]/u', ' ', (string)$s);
    return trim(mb_substr(preg_replace('/\s+/u', ' ', $s === null ? '' : $s), 0,$max));
}

function expire_stale_calls() {
    q('UPDATE ' . t('calls') . " SET status='missed' WHERE status='ringing' AND created_at < NOW() - INTERVAL 45 SECOND");
    q('UPDATE ' . t('calls') . ' c JOIN ' . t('presence') . ' a ON a.user_id=c.caller_id JOIN ' . t('presence') . " b ON b.user_id=c.callee_id
       SET c.status='ended', c.ended_at=NOW() WHERE c.status='active' AND (a.last_seen < NOW() - INTERVAL 60 SECOND OR b.last_seen < NOW() - INTERVAL 60 SECOND)");
}
function call_state($cid, $uid) {$c = row('SELECT id,status,kind FROM ' . t('calls') . ' WHERE id=? AND (caller_id=? OR callee_id=?)', [$cid, $uid,$uid]);
    return $c ? ['id' => (int)$c['id'], 'status' =>$c['status'], 'kind' => $c['kind']] : ['id' =>$cid, 'status' => 'gone', 'kind' => ''];
}
function my_call($cid,$uid) { return row('SELECT * FROM ' . t('calls') . ' WHERE id=? AND (caller_id=? OR callee_id=?)', [(int)$cid, $uid,$uid]); }

function is_admin($uid) { return (int)val('SELECT COUNT(*) FROM ' . t('admins') . ' WHERE user_id=?', [$uid]) > 0; }
function require_admin($uid) { if (!is_admin($uid)) fail(403, 'Administrator access required.'); }