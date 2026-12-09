<?php
require __DIR__ . '/includes/bootstrap.php';
require __DIR__ . '/includes/schema.php';
require __DIR__ . '/includes/chat.php';
require __DIR__ . '/includes/splash.php';

$name = htmlspecialchars(cfg('app_name', 'Vexa'), ENT_QUOTES);
/** URL of a static asset with its file-modified time as the version, so edited JS/CSS is never served stale from a browser/host cache. */
function v4_asset($path) { $f = __DIR__ . '/' . $path; return htmlspecialchars($path, ENT_QUOTES) . '?v=' . (is_file($f) ? filemtime($f) : 0); }
try {
    ensure_schema();
    $me = current_user();
    if (!$me) { header('Location: login.php'); exit; }
    $g = ensure_general();
    touch_presence($me['id']);
    $me['is_admin'] = is_admin($me['id']);
    $sig = (int)val('SELECT COALESCE(MAX(id),0) FROM ' . t('signals'));
} catch (Throwable $e) {
    error_log('[vexa] ' . $e->getMessage());
    http_response_code(500);
    echo '<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="assets/style.css"><body class="authpage"><main class="auth"><h1>Setup needed</h1><div class="notice err">'
       . htmlspecialchars(cfg('debug') ? $e->getMessage() : 'The database is not reachable or the tables are missing. Check config.php, then open install.php?key=YOUR_KEY.')
       . '</div></main></body>';
    exit;
}
$boot = [
    'name' => cfg('app_name', 'Vexa'), 'csrf' => csrf_token(), 'me' => $me,
    'generalId' => $g['text'], 'voiceId' => $g['voice'], 'sig' => $sig,
    'ice' => cfg('ice_servers', []), 'pollMs' => max(1500, (int)cfg('poll_ms', 3000)),
    'secure' => is_https(), 'isAdmin' => is_admin($me['id']),
];
header('Cache-Control: no-store');
?><!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0e1019">
<title><?= $name ?></title>
<link rel="icon" type="image/svg+xml" href="assets/Vexa.svg">
<link rel="apple-touch-icon" href="assets/Vexa.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@700;800;900&display=swap">
<link rel="stylesheet" href="<?= v4_asset('assets/style.css') ?>">
<link rel="stylesheet" href="<?= v4_asset('assets/vx-design.css') ?>">
</head>
<body>
<?php vx_splash(cfg('app_name', 'Vexa')); ?>
<div id="app">
  <aside id="sidebar" aria-label="Navigation"></aside>

  <main id="main">
    <header id="header"></header>
    <div id="announcementBar" class="announcement-bar" hidden></div>
    <div id="banner" class="banner" hidden></div>

    <section id="chatView" class="view">
      <div id="msgs" class="msgs" aria-live="polite"></div>
      <div id="blockbar" class="blockbar" hidden></div>
      <div class="composer">
        <div id="emojiPop" class="emoji-pop" hidden></div><div id="gifPop" class="gif-pop" hidden></div><div id="stickerPop" class="gif-pop sticker-pop" hidden></div>
        <button class="icon-btn" id="emojiBtn" title="Insert emoji" aria-label="Insert emoji"></button>
        <button class="icon-btn" id="attachBtn" title="Attach files" aria-label="Attach files">＋</button><input type="file" id="attachInput" multiple hidden accept="image/*,audio/*,.pdf,.txt,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.7z,.rar,.csv,.json,.md,.rtf,.odt,.ods,.odp,.mp4,.mov,.webm,.mp3,.m4a,.ogg,.wav,.aac,.flac">
        <button class="icon-btn composer-tool" id="pollBtn" data-act="polls" title="Polls" aria-label="Polls"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 2a10 10 0 1 0 11 11H11Z"/><path d="M13 2.1V9h6.9A10 10 0 0 0 13 2.1Z"/></svg></button><button class="icon-btn composer-tool" id="voiceMsgBtn" title="Record voice message" aria-label="Record voice message"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg></button><input type="file" id="voicePreviewFile" hidden accept="audio/*"><button class="icon-btn" id="stickerBtn" title="Stickers" aria-label="Stickers"></button>
        <button class="icon-btn" id="gifBtn" title="Search GIFs" aria-label="Search GIFs">GIF</button>
        <textarea id="input" rows="1" maxlength="2000" placeholder="Write a message…  (Enter to send, Shift+Enter for a new line)"></textarea>
        <button class="btn primary send" id="sendBtn" aria-label="Send message"></button>
      </div>
    </section>

    <section id="voiceView" class="view" hidden></section>
  </main>

  <aside id="members" aria-label="Members"></aside>
  <div id="backdrop" class="backdrop" hidden></div>
</div>

<div id="imageViewer" class="image-viewer" hidden aria-modal="true" role="dialog" aria-label="Image viewer">
  <div class="image-viewer-backdrop" data-viewer-close></div>
  <div class="image-viewer-panel">
    <div class="image-viewer-toolbar">
      <span id="viewerCaption">Image preview</span><div class="image-viewer-actions">
        <button class="icon-btn" id="viewerZoomOut" aria-label="Zoom out" title="Zoom out">−</button>
        <button class="icon-btn" id="viewerFit" aria-label="Fit image" title="Fit to screen">Fit</button>
        <button class="icon-btn" id="viewerZoomIn" aria-label="Zoom in" title="Zoom in">＋</button>
        <a class="icon-btn" id="viewerDownload" download title="Download image" aria-label="Download image">↓</a>
        <a class="icon-btn" id="viewerOriginal" target="_blank" rel="noopener noreferrer" title="Open original image" aria-label="Open original image">↗</a>
        <button class="icon-btn" id="viewerClose" aria-label="Close image viewer" title="Close">×</button>
      </div>
    </div>
    <div class="image-viewer-stage" id="viewerStage"><img id="viewerImage" alt="Full-size image"></div>
  </div>
</div>
<div id="audioSink" hidden></div>

<div id="incoming" class="incoming" hidden>
  <div id="incAv"></div>
  <div class="inc-text"><b id="incName"></b><span id="incKind"></span></div>
  <button class="cbtn ok" id="incAccept" title="Accept" aria-label="Accept call"></button>
  <button class="cbtn danger" id="incDecline" title="Decline" aria-label="Decline call"></button>
</div>

<div id="callui" class="callui" hidden>
  <div class="call-windowbar" data-call-drag="callui" aria-label="Call window controls">
    <span class="call-window-label">Active call</span>
    <div class="call-window-actions">
      <button type="button" class="call-window-btn call-minimize" data-call-minimize="callui" title="Minimize call" aria-label="Minimize call">×</button>
      <button type="button" class="call-window-btn call-expand" data-call-expand="callui" title="Expand call" aria-label="Expand call">□</button>
      <button type="button" class="call-window-btn call-hide" data-call-hide="callui" title="Hide floating window" aria-label="Hide floating call window">×</button>
    </div>
  </div>
  <div class="call-stage">
    <video id="remoteVideo" autoplay playsinline muted></video>
    <video id="remoteShareVideo" autoplay playsinline muted style="display:none"></video>
    <audio id="callRemoteAudio" autoplay playsinline></audio>
    <div id="callAvatar" class="call-avatar"></div>
    <video id="localVideo" autoplay playsinline muted></video>
  </div>
  <div class="call-info"><div id="callTitle"></div><div id="callStatus"></div></div>
  <div class="call-controls">
    <button class="cbtn" id="cMic" title="Mute / unmute microphone"></button>
    <button class="cbtn" id="cCam" title="Camera on / off"></button>
    <button class="cbtn" id="cSpk" title="Mute / unmute speaker"></button>
    <button class="cbtn" data-act="deafen" title="Deafen / undeafen (mute mic and incoming audio)" aria-label="Deafen"><i data-lucide="headphones"></i></button>
    <button class="cbtn" id="cShare" title="Share screen" aria-label="Share your screen"></button>
    <button class="cbtn danger" id="cEnd" title="End call"></button>
  </div>
</div>

<div id="gcallui" class="callui" hidden>
  <div class="call-windowbar" data-call-drag="gcallui" aria-label="Group call window controls">
    <span class="call-window-label">Group call</span>
    <div class="call-window-actions">
      <button type="button" class="call-window-btn call-minimize" data-call-minimize="gcallui" title="Minimize call" aria-label="Minimize group call">−</button>
      <button type="button" class="call-window-btn call-expand" data-call-expand="gcallui" title="Expand call" aria-label="Expand group call">□</button>
      <button type="button" class="call-window-btn call-hide" data-call-hide="gcallui" title="Hide floating window" aria-label="Hide floating group call window">×</button>
    </div>
  </div>
  <div class="call-info"><div id="gTitle"></div><div id="gStatus"></div></div>
  <div id="gGrid" class="ggrid"></div>
  <div class="call-controls">
    <button class="cbtn" id="gMic" title="Mute / unmute microphone" aria-label="Mute or unmute microphone"></button>
    <button class="cbtn" data-act="deafen" title="Deafen / undeafen (mute mic and incoming audio)" aria-label="Deafen"><i data-lucide="headphones"></i></button>
    <button class="cbtn" id="gCam" title="Camera on / off" aria-label="Camera on or off"></button>
    <button class="cbtn" id="gShare" title="Share screen" aria-label="Share your screen">Share screen</button>
    <button class="cbtn danger" id="gEnd" title="Leave call" aria-label="Leave call"></button>
  </div>
</div>

<button id="activeCallIndicator" class="active-call-indicator" type="button" hidden aria-label="Reopen active call">
  <span class="active-call-dot" aria-hidden="true"></span>
  <span class="active-call-copy"><strong id="activeCallTitle">Call in progress</strong><small id="activeCallStatus">Click to return</small></span>
  <span class="active-call-state" id="activeCallState">LIVE</span>
</button>

<div id="modal" class="modal" hidden><div class="modal-card" role="dialog" aria-modal="true"><div class="modal-head"><h2 id="modalTitle"></h2><button class="icon-btn" id="modalClose" aria-label="Close"></button></div><div id="modalBody"></div></div></div>
<div id="toasts" class="toasts" aria-live="assertive"></div>

<script>window.APP = <?= json_encode($boot, JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_UNESCAPED_UNICODE) ?>;</script>
<script>
/* Admin shield -> full Admin Dashboard (admin.php). Works regardless of which app.js is cached/installed.
   Shift+click opens the quick legacy panel. Non-admins still get the access-code prompt from app.js;
   after a successful code check they are sent to the dashboard. */
(function () {
  window.__discussOpenAdmin = function () { window.location.href = 'admin.php'; };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-act="admin"]') : null;
    if (!b || e.shiftKey || !window.APP || !APP.me || !APP.me.is_admin) return;
    e.preventDefault(); e.stopImmediatePropagation(); window.__discussOpenAdmin();
  }, true);
  var nativeFetch = window.fetch;
  if (nativeFetch) window.fetch = function (u) {
    var p = nativeFetch.apply(this, arguments);
    try { if (String(u).indexOf('api.php?a=admin_verify') > -1) p.then(function (r) { if (r && r.ok) setTimeout(function () { window.__discussOpenAdmin(); }, 350); }).catch(function () {}); } catch (err) {}
    return p;
  };
})();
</script>
<script src="<?= v4_asset('assets/vx-media-dom.js') ?>"></script>
<script src="<?= v4_asset('assets/app.js') ?>"></script>
<script src="<?= v4_asset('assets/vx-reactions.js') ?>"></script>
<script src="<?= v4_asset('assets/vx-search.js') ?>"></script>
<script src="<?= v4_asset('assets/vx-extras.js') ?>"></script>
<script src="<?= v4_asset('assets/vx-voice.js') ?>"></script>
<script src="<?= v4_asset('assets/vx-motion.js') ?>"></script>
</body></html>