(() => {
'use strict';
const A = window.APP;
/* Extension hooks for assets/vx-*.js feature modules */
const VXH = (window.VXH = window.VXH || {}); ['postRender','onPoll','pollParams'].forEach(k => { if (!Array.isArray(VXH[k])) VXH[k] = []; });
function vxPollParams() { const o = {}; VXH.pollParams.forEach(f => { try { Object.assign(o, f()); } catch (e) {} }); return o; }
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------------- icons (feather-style paths) ---------------- */
const P = {
 hash:'<line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/>',
 phone:'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
 video:'<polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/>',
 videoOff:'<path d="M16 16v1a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m5.66 0H14a2 2 0 0 1 2 2v3.34l1 1L23 7v10"/><line x1="1" y1="1" x2="23" y2="23"/>',
 mic:'<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>',
 micOff:'<line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>',
 vol:'<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/>',
 volOff:'<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>',
 users:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
 userPlus:'<path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><line x1="20" y1="8" x2="20" y2="14"/><line x1="23" y1="11" x2="17" y2="11"/>',
 user:'<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
 send:'<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
 smile:'<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>',
 search:'<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
 sliders:'<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
 plus:'<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
 menu:'<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
 x:'<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
 logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
 head:'<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
 globe:'<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
 shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
 ban:'<circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>',
 edit:'<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
 trash:'<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
 image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
 info:'<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
 dots:'<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',
 lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
 check:'<polyline points="20 6 9 17 4 12"/>',
 palette:'<path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.5-3.3 1.7 1.7 0 0 1 1.3-2.8H18a3 3 0 0 0 3-3c0-5-4-8.9-9-8.9Z"/><circle cx="7.5" cy="10" r=".8"/><circle cx="10" cy="6.8" r=".8"/><circle cx="14.5" cy="7.5" r=".8"/>',
 pie:'<path d="M11 2a10 10 0 1 0 11 11H11Z"/><path d="M13 2.1V9h6.9A10 10 0 0 0 13 2.1Z"/>',
 stop:'<rect x="5" y="5" width="14" height="14" rx="2"/>',
};
const ic = (n, s = 18, extra = '') => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${P[n]}</svg>`;
const icEnd = s => ic('phone', s, 'style="transform:rotate(135deg)"');
const ibtn = (act, icon, tip, cls = '', extra = '') => `<button class="icon-btn ${cls}" data-act="${act}" data-tip="${esc(tip)}" aria-label="${esc(tip)}" ${extra}>${ic(icon, 20)}</button>`;

/* ---------------- state ---------------- */
const S = {
  target: '', lastId: 0, msgs: [], hasMore: false, loading: true, peerRead: 0, readers: [], shownMax: 0,
  convs: [], groups: [], side: {}, members: [], totalUsers: 0, dm: null, grp: null, ginfo: {}, ginfoBusy: false, polled: false,
  sig: A.sig, n: 0, polling: false, again: false, timer: null, offline: 0, sending: false, editing: null, editSince: Math.floor(Date.now()/1000)-60,
  replyTo: null,
  call: null, incoming: null, inVoice: false, voiceMuted: false, deafened: false, unreadTotal: 0, sbHtml: '', vHtml: '',
  reveal: new Set(), dismissed: new Set(), curGid: 0, friendCount: 0, theme: {preset:'purple',accent:'#8b5cf6',chat:''},
};
const store = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

/* ---------------- helpers ---------------- */
async function api(action, body = {}, opts = {}) {
  const fd = body instanceof FormData;
  const headers = { 'X-CSRF-Token': A.csrf }; if (!fd) headers['Content-Type'] = 'application/json';
  let res, j;
  try { res = await fetch('api.php?a=' + action, { method: 'POST', credentials: 'same-origin', keepalive: !!opts.keepalive, headers, body: fd ? body : JSON.stringify(body) }); }
  catch (e) { throw { code: 0, msg: 'Network error. Check your connection.' }; }
  try { j = await res.json(); } catch (e) { throw { code: res.status, msg: 'Server returned an unexpected response (HTTP ' + res.status + '). The host may be rate-limiting or the PHP script timed out.' }; }
  if (!res.ok || j.error) {
    if (res.status === 401) location.href = 'login.php?expired=1';
    throw { code: res.status, msg: j.error || 'Request failed' };
  }
  return j;
}
const PAL = ['#7c3aed','#6d28d9','#4f46e5','#2563eb','#0ea5e9','#9333ea','#a855f7','#6366f1'];
const hashStr = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const colorOf = u => u.color || PAL[hashStr(u.username || u.name || '?') % PAL.length];
const nm = u => (u && (u.name || u.username)) || '?';
const media = f => 'media.php?f=' + encodeURIComponent(f);
const av = (u, sz = 36, dot = false) => `<span class="av" style="width:${sz}px;height:${sz}px;background:${esc(colorOf(u))};font-size:${Math.round(sz * .42)}px">${u.avatar ? `<img src="${media(u.avatar)}" alt="" loading="lazy">` : esc((nm(u)[0] || '?').toUpperCase())}${dot ? `<i class="dot ${u.online ? 'on' : ''}"></i>` : ''}</span>`;
const gav = (g, sz = 36) => `<span class="av sq" style="width:${sz}px;height:${sz}px;background:${esc(colorOf({ username: g.name }))};font-size:${Math.round(sz * .4)}px">${g.icon ? `<img src="${media(g.icon)}" alt="" loading="lazy">` : esc(g.name.trim().slice(0, 2).toUpperCase())}</span>`;
const clock = ts => new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const dayKey = ts => new Date(ts * 1000).toDateString();
function dayLabel(ts) {
  const d = new Date(ts * 1000), t = new Date(), y = new Date(Date.now() - 864e5);
  if (d.toDateString() === t.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: d.getFullYear() === t.getFullYear() ? undefined : 'numeric' });
}
const shortTime = ts => !ts ? '' : (dayKey(ts) === new Date().toDateString() ? clock(ts) : new Date(ts * 1000).toLocaleDateString([], { month: 'short', day: 'numeric' }));
function youtubeVideoId(rawUrl) {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
    if (host === 'youtu.be') {
      const id = u.pathname.split('/').filter(Boolean)[0] || '';
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (!['youtube.com', 'youtube-nocookie.com'].includes(host) && !host.endsWith('.youtube.com')) return null;
    let id = '';
    if (u.pathname === '/watch') id = u.searchParams.get('v') || '';
    else {
      const match = u.pathname.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})(?:\/|$)/);
      if (match) id = match[1];
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  } catch (_) { return null; }
}
function fmt(body) {
  body = String(body == null ? '' : body);
  let out = '', last = 0, first = null, m; const re = /https?:\/\/[^\s<>"']+/g, embedded = new Set();
  while ((m = re.exec(body))) {
    const u = m[0].replace(/[.,;:!?)\]]+$/, '');
    const isGif = /^https:\/\/(static\.klipy\.com|media\.klipy\.com)\//i.test(u);
    const videoId = youtubeVideoId(u);
    let embed = '';
    if (videoId && !embedded.has('yt:'+videoId)) {
      embedded.add('yt:'+videoId);
      embed = `<div class="smart-embed youtube-embed" data-youtube-id="${videoId}"><iframe src="https://www.youtube-nocookie.com/embed/${videoId}" title="YouTube video player" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox" allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe><a class="youtube-open" href="https://www.youtube.com/watch?v=${videoId}" target="_blank" rel="noopener noreferrer">Open on YouTube ↗</a></div>`;
    } else {
      try {
        const parsed = new URL(u), host = parsed.hostname.toLowerCase().replace(/^www\./, '');
        if (host === 'open.spotify.com') {
          const match = parsed.pathname.match(/^\/(track|album|playlist|episode|show)\/([A-Za-z0-9]+)\/?/);
          if (match && !embedded.has('sp:'+match[1]+':'+match[2])) {
            embedded.add('sp:'+match[1]+':'+match[2]);
            embed = `<div class="smart-embed spotify-embed"><iframe title="Spotify ${match[1]} player" src="https://open.spotify.com/embed/${match[1]}/${match[2]}" loading="lazy" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin"></iframe><a class="smart-open" href="${esc(u)}" target="_blank" rel="noopener noreferrer">Open in Spotify ↗</a></div>`;
          }
        } else if ((host === 'soundcloud.com' || host === 'on.soundcloud.com') && !embedded.has('sc:'+u)) {
          embedded.add('sc:'+u);
          embed = `<div class="smart-embed soundcloud-embed"><iframe title="SoundCloud player" src="https://w.soundcloud.com/player/?url=${encodeURIComponent(u)}&amp;color=%238b5cf6&amp;auto_play=false&amp;hide_related=true" loading="lazy" allow="autoplay" referrerpolicy="strict-origin-when-cross-origin"></iframe><a class="smart-open" href="${esc(u)}" target="_blank" rel="noopener noreferrer">Open in SoundCloud ↗</a></div>`;
        } else if ((host === 'twitch.tv' || host === 'm.twitch.tv' || host === 'clips.twitch.tv') && !embedded.has('tw:'+u)) {
          const clip = host === 'clips.twitch.tv' ? parsed.pathname.split('/').filter(Boolean)[0] : '';
          const channel = host !== 'clips.twitch.tv' ? parsed.pathname.split('/').filter(Boolean)[0] : '';
          if (clip || channel) {
            embedded.add('tw:'+u);
            const src = clip ? `https://clips.twitch.tv/embed?clip=${encodeURIComponent(clip)}&parent=${encodeURIComponent(location.hostname)}` : `https://player.twitch.tv/?channel=${encodeURIComponent(channel)}&parent=${encodeURIComponent(location.hostname)}&muted=true`;
            embed = `<div class="smart-embed twitch-embed"><iframe title="Twitch player" src="${src}" loading="lazy" allowfullscreen allow="autoplay; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe><a class="smart-open" href="${esc(u)}" target="_blank" rel="noopener noreferrer">Open on Twitch ↗</a></div>`;
          }
        }
      } catch (_) {}
    }
    out += esc(body.slice(last, m.index)) + (isGif
      ? `<a class="gif-message" href="${esc(u)}" target="_blank" rel="noopener noreferrer"><img src="${esc(u)}" alt="GIF" loading="lazy"></a>`
      : `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer nofollow">${esc(u)}</a>`) + embed;
    last = m.index + u.length; re.lastIndex = last;
    if (!first && !isGif) first = u;
  }
  out += esc(body.slice(last));
  return { html: out.replace(/\n/g, '<br>'), first };
}
function linkCard(u) {
  let host = ''; try { host = new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; }
  return `<a class="linkcard" href="${esc(u)}" target="_blank" rel="noopener noreferrer nofollow">${ic('globe', 20)}<span><div class="h">${esc(host)}</div><div class="u">${esc(u)}</div></span></a>`;
}
function toast(msg, type = '') {
  const el = document.createElement('div'); el.className = 'toast ' + type; el.textContent = msg;
  $('#toasts').appendChild(el); setTimeout(() => el.remove(), type === 'err' ? 7000 : 4000);
}
let ac;
function audioCtx() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} return ac; }
function beep(f = 880, d = .12, v = .04) {
  try { const c = audioCtx(); if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Math.max(v, 0.0002), t + .015); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .03); } catch (e) {}
}
/* Browsers keep audio locked until the first tap/click; unlock it early so ringtones can play. */
document.addEventListener('pointerdown', () => audioCtx(), { once: true });
document.addEventListener('keydown', () => audioCtx(), { once: true });
let ringT, outgoingRingT;
const soundVolume = () => Math.max(0, Math.min(1, Number(store.get('soundVolume') || .55)));
function tone(freq, duration=.16, gain=.055) { if (!soundOn()) return; beep(freq, duration, gain * soundVolume()); }
function ring(on) { clearInterval(ringT); ringT = null; if (on) { const f = () => { tone(784,.2,.075); setTimeout(() => tone(988,.2,.075), 220); setTimeout(() => tone(784,.2,.075), 640); setTimeout(() => tone(988,.3,.075), 860); }; f(); ringT = setInterval(f, 2300); } }
function outgoingRing(on) { clearInterval(outgoingRingT); outgoingRingT = null; if(on) { const f=()=>{tone(440,.32,.035);setTimeout(()=>tone(520,.32,.035),420);}; f(); outgoingRingT=setInterval(f,2100); } }
const soundOn = () => store.get('sound') !== '0';
function messageTone(){ tone(880,.09,.026); setTimeout(()=>tone(1175,.1,.022),95); }
function headerNotice(html, kind='message', key='') { const host=$('#headerAlerts'); if(!host) return; if(key && host.querySelector(`[data-notice-key="${CSS.escape(key)}"]`)) return; const el=document.createElement('div'); el.className='header-notice '+kind; if(key) el.dataset.noticeKey=key; el.innerHTML=html; host.appendChild(el); if(kind!=='incoming') setTimeout(()=>el.remove(),6500); }
function clearHeaderNotices(){const h=$('#headerAlerts');if(h)h.innerHTML='';}

/* ---------------- notifications: pop-up cards, desktop alerts, title flash, vibration ---------------- */
const NT = { seen: null, titleBase: document.title, flashT: null, flashKind: '', vibT: null, callN: null };
function tabTitle(t) { let custom = ''; try { custom = (localStorage.getItem('vexaTabTitle') || '').trim(); } catch (e) {} return custom || t || 'VEXA'; }
function applyTabIcon(data) {
  const links = [...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')];
  let icon = links.find(l => (l.rel || '').includes('icon') && l.rel !== 'apple-touch-icon');
  if (!icon) { icon = document.createElement('link'); icon.rel = 'icon'; document.head.appendChild(icon); }
  if (data) icon.href = data;
  else icon.href = 'assets/Vexa.svg';
  let apple = document.querySelector('link[rel="apple-touch-icon"]');
  if (apple) apple.href = data || 'assets/Vexa.png';
}
try { applyTabIcon(localStorage.getItem('vexaTabIcon') || ''); } catch (e) {}

function setBaseTitle(t) { NT.titleBase = t; if (!NT.flashT) document.title = tabTitle(t); }
function flashTitle(msg, kind) {
  if (!notificationPrefs().titleFlash) return;
  if (NT.flashT && NT.flashKind === 'call' && kind !== 'call') return;
  stopFlash(); let on = true; NT.flashKind = kind || ''; document.title = msg;
  NT.flashT = setInterval(() => { on = !on; document.title = on ? msg : tabTitle(NT.titleBase); }, 1000);
}
function stopFlash(kind) { if (kind && NT.flashKind && NT.flashKind !== kind) return; if (NT.flashT) { clearInterval(NT.flashT); NT.flashT = null; } NT.flashKind = ''; document.title = tabTitle(NT.titleBase); }
window.addEventListener('focus', () => stopFlash('msg'));
document.addEventListener('visibilitychange', () => { if (!document.hidden) stopFlash('msg'); });
function previewText(s) {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  if (/^\[sticker:[a-f0-9]{32}\|/.test(s)) return 'Sent a sticker';
  if (/^https?:\/\/\S+$/.test(s)) return /klipy/i.test(s) ? 'Sent a GIF' : 'Sent a link';
  return s.length > 110 ? s.slice(0, 107) + '…' : s;
}
function notificationPrefs() {
  const defaults = { inApp: true, desktop: true, titleFlash: true, callVibration: true };
  try { return { ...defaults, ...JSON.parse(store.get('notificationPrefs') || '{}') }; } catch (e) { return defaults; }
}
function saveNotificationPrefs(prefs) { store.set('notificationPrefs', JSON.stringify({ ...notificationPrefs(), ...prefs })); }
function desktopNotify(title, body, tag, onclick, opts) {
  const prefs = notificationPrefs();
  if (!prefs.desktop || !('Notification' in window) || Notification.permission !== 'granted') return null;
  try {
    const n = new Notification(title, Object.assign({ body, tag, renotify: true, silent: true }, opts || {}));
    n.onclick = () => { window.focus(); n.close(); try { onclick && onclick(); } catch (e) {} };
    return n;
  } catch (e) { return null; }
}
function popCard(o) {
  const host = $('#toasts'); if (!host) return;
  host.querySelectorAll('.toast.notif').forEach(el => { if (el.dataset.key === o.key) el.remove(); });
  const cards = host.querySelectorAll('.toast.notif'); if (cards.length >= 3) cards[0].remove();
  const el = document.createElement('div'); el.className = 'toast notif'; el.dataset.key = o.key; el.setAttribute('role', 'button'); el.tabIndex = 0;
  el.innerHTML = `${o.av || ''}<span class="nt-text"><b>${esc(o.title)}</b><span>${esc(o.body)}</span></span><button type="button" class="icon-btn nt-x" aria-label="Dismiss">${ic('x', 14)}</button>`;
  const go = () => { el.remove(); if (/^[dgc]:\d+$/.test(o.key)) openTarget(o.key); };
  el.addEventListener('click', e => { if (e.target.closest('.nt-x')) { el.remove(); return; } go(); });
  el.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  host.appendChild(el); setTimeout(() => el.remove(), 8000);
}
/* Compares per-conversation unread counts between polls and alerts for chats you are not looking at. */
function notifyUnread(sd) {
  const cur = {}; cur['c:' + A.generalId] = sd.general_unread || 0;
  (sd.convs || []).forEach(c => { cur['d:' + c.id] = c.unread || 0; });
  (sd.groups || []).forEach(g => { cur['g:' + g.id] = g.unread || 0; });
  const prev = NT.seen; NT.seen = cur; if (!prev) return;           // first poll only records a baseline
  Object.keys(cur).forEach(k => {
    const inc = cur[k] - (prev[k] || 0); if (inc <= 0 || k === S.target) return;   // the open chat has its own notice
    let title, body, avh;
    if (k[0] === 'd') { const c = (sd.convs || []).find(x => 'd:' + x.id === k); if (!c || c.last_mine) return; title = nm(c.peer); body = previewText(c.last); avh = av(c.peer, 36, true); }
    else if (k[0] === 'g') { const g = (sd.groups || []).find(x => 'g:' + x.id === k); if (!g || g.last_mine) return; title = g.name; body = (g.last_name ? g.last_name + ': ' : '') + previewText(g.last); avh = gav(g, 36); }
    else { title = '#general'; body = inc + ' new message' + (inc > 1 ? 's' : ''); avh = `<span class="av sq" style="width:36px;height:36px">${ic('hash', 18)}</span>`; }
    if (inc > 1 && k[0] !== 'c') body += `  (+${inc - 1} more)`;
    if (soundOn()) messageTone();
    if (!document.hidden) popCard({ key: k, title, body: body || 'New message', av: avh });
    else { desktopNotify(title, body || 'New message', 'msg-' + k, () => openTarget(k)); flashTitle('💬 ' + title, 'msg'); }
  });
}
function startCallAlerts(inc, caller) {
  stopCallAlerts();
  const kind = inc.kind === 'video' ? 'video' : 'voice';
  const box = $('#incoming'); if (box) box.classList.add('ringing');
  flashTitle('📞 ' + caller + ' is calling…', 'call');
  const vib = () => { try { if (notificationPrefs().callVibration) navigator.vibrate && navigator.vibrate([350, 150, 350, 150, 350]); } catch (e) {} };
  vib(); NT.vibT = setInterval(vib, 2200);
  if (document.hidden || !document.hasFocus()) NT.callN = desktopNotify(caller + ' is calling', `Incoming ${kind} call. Open the app to answer.`, 'call', null, { requireInteraction: true, silent: false });
}
function stopCallAlerts() {
  const box = $('#incoming'); if (box) box.classList.remove('ringing');
  stopFlash('call'); clearInterval(NT.vibT); NT.vibT = null; try { navigator.vibrate && navigator.vibrate(0); } catch (e) {}
  if (NT.callN) { try { NT.callN.close(); } catch (e) {} NT.callN = null; }
}
function missedCall(inc) {
  if (!inc || !inc.peer) return;
  const who = nm(inc.peer), kind = inc.kind === 'video' ? 'video' : 'voice';
  if (soundOn()) { tone(520, .16, .05); setTimeout(() => tone(390, .28, .05), 190); }
  const c = S.convs.find(x => x.peer && x.peer.id === inc.peer.id), key = c ? 'd:' + c.id : '';
  if (key) popCard({ key, title: 'Missed ' + kind + ' call', body: 'from ' + who, av: av(inc.peer, 36) }); else toast('Missed ' + kind + ' call from ' + who, 'warn');
  if (document.hidden) desktopNotify('Missed ' + kind + ' call', 'from ' + who, 'missed-' + inc.id, key ? () => openTarget(key) : null);
}
const busy = (btn, on, label) => { if (!btn) return; btn.disabled = on; btn.classList.toggle('loading', on); if (label !== undefined) btn.dataset.label = btn.dataset.label || btn.textContent; if (label !== undefined) btn.textContent = on ? label : btn.dataset.label; };

/* ---------------- image inspection viewer ---------------- */
let viewerScale = 1, viewerSrc = '';
function fitViewerImage() { const img = $('#viewerImage'); if (!img) return; viewerScale = 1; img.style.transform = 'scale(1)'; }
function setViewerScale(next) { viewerScale = Math.max(.25, Math.min(4, next)); const img = $('#viewerImage'); if (img) img.style.transform = `scale(${viewerScale})`; }
function openImageViewer(src, caption='Image preview') {
  if (!src) return;
  viewerSrc = src; viewerScale = 1;
  const v = $('#imageViewer'), img = $('#viewerImage');
  img.src = src; img.alt = caption; img.style.transform = 'scale(1)';
  $('#viewerCaption').textContent = caption || 'Image preview';
  $('#viewerOriginal').href = src; $('#viewerDownload').href = src;
  $('#viewerDownload').download = (src.split('/').pop().split('?')[0] || 'image');
  v.hidden = false; document.body.classList.add('viewer-open'); $('#viewerClose').focus();
}
function closeImageViewer() { const v=$('#imageViewer'); if (!v || v.hidden) return; v.hidden=true; document.body.classList.remove('viewer-open'); $('#viewerImage').src=''; viewerSrc=''; }
$('#viewerClose').addEventListener('click', closeImageViewer);
$('#viewerZoomIn').addEventListener('click', () => setViewerScale(viewerScale + .25));
$('#viewerZoomOut').addEventListener('click', () => setViewerScale(viewerScale - .25));
$('#viewerFit').addEventListener('click', fitViewerImage);
$('#imageViewer').addEventListener('click', e => { if (e.target.closest('[data-viewer-close]')) closeImageViewer(); });
$('#viewerStage').addEventListener('wheel', e => { if (!$('#imageViewer').hidden && (e.ctrlKey || e.metaKey)) { e.preventDefault(); setViewerScale(viewerScale + (e.deltaY < 0 ? .1 : -.1)); } }, { passive:false });

/* ---------------- closed (hidden) direct messages ---------------- */
const HKEY = 'hiddenDms:' + A.me.id;
const HID = { map: {}, t: null };
try { HID.map = JSON.parse(store.get(HKEY) || '{}') || {}; } catch (e) { HID.map = {}; }
function saveHidden() {
  store.set(HKEY, JSON.stringify(HID.map)); clearTimeout(HID.t);
  HID.t = setTimeout(() => { const o = {}; Object.keys(HID.map).slice(-60).forEach(k => { o[k] = HID.map[k]; }); api('hidden_dms_save', { hidden: o }).catch(() => {}); }, 500);
}
async function syncHidden() {
  try { const r = await api('hidden_dms_get'); HID.map = (r && r.hidden && typeof r.hidden === 'object') ? r.hidden : {}; store.set(HKEY, JSON.stringify(HID.map)); renderSidebar(true); } catch (e) {}
}
/* A closed DM comes back by itself when the other person sends something new. */
function isHiddenDm(c) {
  const at = HID.map[c.id]; if (at === undefined) return false;
  if ((c.unread || 0) > 0 || (c.last_ts || 0) > at) { delete HID.map[c.id]; saveHidden(); return false; }
  return true;
}
function unhideDm(id) { if (HID.map[id] !== undefined) { delete HID.map[id]; saveHidden(); } }
function hideDm(id) {
  const c = S.convs.find(x => x.id === id); if (!c) return;
  HID.map[id] = c.last_ts || 0; saveHidden();
  if (S.target === 'd:' + id) openTarget('c:' + A.generalId); else renderSidebar(true);
  toast('Conversation closed. It comes back when ' + nm(c.peer) + ' messages you, or search for them to reopen it.');
}

/* ---------------- sidebar ---------------- */
function chatItems() {
  return [].concat(S.convs.map(c => ({ type: 'd', ts: c.last_ts, id: c.id, c })), S.groups.map(g => ({ type: 'g', ts: g.last_ts, id: g.id, g })))
    .sort((a, b) => (b.ts - a.ts) || (b.id - a.id));
}
function renderSidebar(force) {
  const sd = S.side, g = sd.general_unread || 0, vl = sd.voice || [];
  const online = S.members.filter(m => m.online && m.id !== A.me.id).slice(0, 12);
  let h = `<div class="brand"><span class="logo"><img src="assets/Vexa.svg" alt="Vexa" width="30" height="30"></span><b>${esc(A.name)}</b></div>
  <button class="find" data-act="friends">${ic('users', 16)}<span>Friends</span>${S.friendCount ? `<span class="badge">${S.friendCount}</span>` : ''}</button><div class="nav">
  <div class="sec"><span>Channels</span></div>
  <button class="item ${S.target === 'c:' + A.generalId ? 'active' : ''} ${g ? 'unread' : ''}" data-open="c:${A.generalId}">${ic('hash')}<span class="grow name">general</span>${g ? `<span class="badge">${g > 99 ? '99+' : g}</span>` : ''}</button>
  <div class="sec"><span>Voice channels</span></div>
  <button class="item ${S.target === 'v' ? 'active' : ''}" data-open="v">${ic('head')}<span class="grow name">General Voice</span>${vl.length ? `<span class="badge">${vl.length}</span>` : ''}</button>
  <div class="vmembers">${vl.map(u => `<div class="vm" data-tile="${u.id}">${av(u, 22)}<span class="name">${esc(nm(u))}</span>${u.muted ? `<span class="muted-ic">${ic('micOff', 14)}</span>` : ''}</div>`).join('')}</div>
`;
  /* ---- Groups: its own section above Direct messages ---- */
  const gItems = S.groups.slice().sort((a, b) => ((b.last_ts || 0) - (a.last_ts || 0)) || (b.id - a.id));
  h += `<div class="sec"><span>Groups</span><span class="sec-acts">
    <button class="icon-btn" data-act="newgroup" data-tip="Create group chat" aria-label="Create group chat">${ic('plus', 16)}</button></span></div>`;
  if (!gItems.length) h += `<div class="empty-s">No groups yet. Tap + to create one.</div>`;
  gItems.forEach(gr => {
    h += `<button class="item ${S.target === 'g:' + gr.id ? 'active' : ''} ${gr.unread ? 'unread' : ''}" data-open="g:${gr.id}">${gav(gr, 32)}
      <span class="grow"><span class="t1"><span class="name">${esc(gr.name)}</span><span class="tm">${shortTime(gr.last_ts)}</span></span>
      <span class="prev">${gr.last ? esc(gr.last_mine ? 'You' : gr.last_name) + ': ' + esc(gr.last) : gr.mc + ' members'}</span></span>
      ${gr.unread ? `<span class="badge">${gr.unread > 99 ? '99+' : gr.unread}</span>` : ''}</button>`;
  });
  /* ---- Direct messages (each row has an X to close it) ---- */
  const dms = S.convs.filter(c => !isHiddenDm(c)).sort((a, b) => ((b.last_ts || 0) - (a.last_ts || 0)) || (b.id - a.id));
  h += `<div class="sec"><span>Direct messages</span><span class="sec-acts">
    <button class="icon-btn" data-act="newdm" data-tip="New message" aria-label="New message">${ic('plus', 16)}</button></span></div>`;
  if (!dms.length) h += `<div class="empty-s">No conversations yet. Find someone to message.</div>`;
  dms.forEach(c => {
    h += `<div class="itemrow"><button class="item ${S.target === 'd:' + c.id ? 'active' : ''} ${c.unread ? 'unread' : ''}" data-open="d:${c.id}">${av(c.peer, 32, true)}
      <span class="grow"><span class="t1"><span class="name">${esc(nm(c.peer))}</span><span class="tm">${shortTime(c.last_ts)}</span></span>
      <span class="prev">${c.blocked ? 'Blocked' : c.last ? (c.last_mine ? 'You: ' : '') + esc(c.last) : 'No messages yet'}</span></span>
      ${c.unread ? `<span class="badge">${c.unread > 99 ? '99+' : c.unread}</span>` : ''}</button>
      <button type="button" class="item-x" data-hidedm="${c.id}" data-tip="Close conversation" aria-label="Close conversation with ${esc(nm(c.peer))}">${ic('x', 14)}</button></div>`;
  });
  h += `<div class="sec"><span>Online members</span><span class="badge soft">${sd.online || 0}</span></div>`;
  h += online.length ? online.map(m => `<button class="item" data-profile="${m.id}">${av(m, 26, true)}<span class="grow name">${esc(nm(m))}</span></button>`).join('') : `<div class="empty-s">Nobody else is online right now.</div>`;
  h += `</div>`;
  if (S.inVoice) { const vs = voiceStatus(); h += `<div class="voicebar"><div class="vs ${vs.cls}">${esc(vs.text)}</div><div class="row"><span class="name">${esc(V.label || 'Voice')}</span><span>
    <button class="icon-btn ${S.deafened ? 'on' : ''}" data-act="deafen" data-tip="Deafen / undeafen" aria-label="${S.deafened ? 'Undeafen' : 'Deafen'}">${ic('headphones', 18)}</button>
    <button class="icon-btn ${S.voiceMuted ? 'on' : ''}" data-act="vmute" data-tip="Mute / unmute" aria-label="Mute or unmute">${ic(S.voiceMuted ? 'micOff' : 'mic', 18)}</button>
    <button class="icon-btn" data-act="vleave" data-tip="Leave call" aria-label="Leave call">${icEnd(18)}</button></span></div></div>`; }
  h += `<div class="me"><button class="meinfo" data-profile="${A.me.id}" aria-label="Your profile">${av({ ...A.me, online: 1 }, 34, true)}<span class="grow"><span class="name">${esc(nm(A.me))}</span><span class="st">${esc(({online:"Online",idle:"Idle",dnd:"Do not disturb",invisible:"Appear offline"})[presencePrefs().state||"online"])}${presencePrefs().note?` · ${esc(presencePrefs().note)}`:""}</span></span></button>
    <button class="icon-btn" data-act="settings" data-tip="Settings" aria-label="Settings">${ic('sliders')}</button></div>`;
  if (force || h !== S.sbHtml) {
    const nav = $('#sidebar .nav'), top = nav ? nav.scrollTop : 0;
    $('#sidebar').innerHTML = h; S.sbHtml = h;
    const n2 = $('#sidebar .nav'); if (n2) n2.scrollTop = top;
    applySpeaking();
  }
}

/* ---------------- header + side panel ---------------- */
function currentConv() {
  S.dm = S.target.startsWith('d:') ? S.convs.find(c => 'd:' + c.id === S.target) || S.dm : null;
  S.grp = S.target.startsWith('g:') ? S.groups.find(g => 'g:' + g.id === S.target) || null : null;
}
function renderHeader() {
  // Preserve live notifications across header re-renders; polling refreshes the header frequently.
  const existingNotices = $('#headerAlerts') ? $('#headerAlerts').innerHTML : '';
  currentConv();
  let l = '', r = '';
  if (S.target.startsWith('c:')) { l = `<h2>${ic('hash', 20)}general</h2><div class="sub">${S.side.online || 0} online · ${S.totalUsers || '…'} members</div>`; r = ibtn('search-messages', 'search', 'Search messages') + ibtn('media-gallery', 'image', 'Shared media'); }
  else if (S.target === 'v') l = `<h2>${ic('head', 20)}General Voice</h2><div class="sub">${(S.side.voice || []).length} connected</div>`;
  else if (S.dm) {
    const p = S.dm.peer;
    l = `<h2><button class="namebtn" data-profile="${p.id}">${av(p, 30, true)}</button>${esc(nm(p))}</h2><div class="sub">${S.dm.blocked ? 'Blocked' : p.online ? 'Online' : 'Offline'}</div>`;
    r = ibtn('dm-theme', 'palette', 'Customize this DM', 'dm-theme-btn') + ibtn('search-messages', 'search', 'Search messages') + ibtn('media-gallery', 'image', 'Shared media') + ibtn('call-voice', 'phone', 'Voice call', '', S.dm.blocked ? 'disabled' : '') + ibtn('call-video', 'video', 'Video call', '', S.dm.blocked ? 'disabled' : '') + ibtn('convmenu', 'dots', 'More options');
  } else if (S.grp) {
    const gr = S.grp;
    l = `<h2><button class="namebtn" data-act="ginfo" aria-label="Group details">${gav(gr, 30)}</button>${esc(gr.name)}</h2><div class="sub">${gr.mc} members</div>`;
    r = ibtn('search-messages', 'search', 'Search messages') + ibtn('gcall-voice', 'phone', 'Voice call') + ibtn('gcall-video', 'video', 'Video call') + ibtn('convmenu', 'dots', 'More options');
  }
  if (S.dm && Object.prototype.hasOwnProperty.call(dmThemeCache, S.dm.id)) applyDmTheme(dmThemeCache[S.dm.id]); else if (S.dm && !dmThemeLoading[S.dm.id]) { const cid=S.dm.id; dmThemeLoading[cid]=true; api('dm_theme_get',{conversation_id:cid}).then(r=>{dmThemeCache[cid]=r.theme||null;if(S.dm&&S.dm.id===cid)applyDmTheme(dmThemeCache[cid]);}).catch(()=>{}).finally(()=>{delete dmThemeLoading[cid];}); } else if (!S.target.startsWith('d:')) applyDmTheme(null);
  $('#header').innerHTML = `<button class="icon-btn only-mobile" data-act="menu" aria-label="Open menu">${ic('menu', 20)}</button><div class="grow">${l}</div>${r}
    <div class="hgroup">${ibtn('members', 'users', 'Members')}${ibtn('admin', 'shield', A.me.is_admin ? 'Admin panel' : 'Admin access', 'admin-btn ' + (A.me.is_admin ? 'on' : ''))}</div><div id="headerAlerts" class="header-alerts" aria-live="polite">${existingNotices}</div>`;
}
function renderComposer() {
  const blocked = !!(S.dm && S.dm.blocked), bb = $('#blockbar');
  $('.composer').hidden = blocked || S.target === 'v';
  bb.hidden = !blocked;
  if (blocked) bb.innerHTML = `${ic('ban', 18)}<span>You blocked <b>${esc(nm(S.dm.peer))}</b>. Your message history is kept, but neither of you can send messages or call.</span><button class="btn sm" data-act="unblock" data-uid="${S.dm.peer.id}">Unblock</button>`;
}
/* ---------------- DM sidebar profile card (banner, avatar, names, roles, bio, member since) ---------------- */
const PROF = {};
function peerProfile(id) {
  const c = PROF[id];
  if (c && Date.now() - c.t < 60000) return c.d;
  if (!c || !c.busy) {
    PROF[id] = { t: c ? c.t : 0, d: c ? c.d : null, busy: true };
    api('profile_get', { user_id: id }).then(r => { PROF[id] = { t: Date.now(), d: r }; if (S.dm && S.dm.peer.id === id) renderMembers(); })
      .catch(() => { PROF[id] = { t: Date.now(), d: c ? c.d : null }; });
  }
  return c ? c.d : null;
}
function roleChips(r) {
  const list = ((r && r.roles) || []).filter(x => x.badge !== 0);
  const chips = (r && r.is_admin ? ['<span class="vx-role admin" style="--rc:#a78bfa"><i></i>Admin</span>'] : []).concat(list.map(x => `<span class="vx-role" style="--rc:${esc(x.color)}"><i></i>${esc(x.name)}</span>`));
  return chips.length ? `<div class="vx-roles">${chips.join('')}</div>` : '';
}
function dmProfileCard(p, r) {
  const banner = r && r.banner ? `background-image:url(${media(r.banner)})` : `background:${esc(colorOf(p))}`;
  const since = r && r.since ? new Date(r.since * 1000).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) : '';
  const bio = r ? (r.bio ? `<p class="dp-bio">${esc(r.bio)}</p>` : '<p class="dp-bio muted">No bio yet.</p>') : '<p class="dp-bio muted">Loading…</p>';
  const nmColor = r && r.roles && r.roles[0] ? `style="color:${esc(r.roles[0].color)}"` : '';
  return `<div class="dmprof">
    <div class="dp-banner ${r && r.banner ? '' : 'plain'}" style="${banner}"></div>
    <button class="dp-more" data-act="pmenu" data-uid="${p.id}" title="More" aria-label="More options">⋯</button>
    <div class="dp-av">${av(p, 84, true)}</div>
    <div class="dp-body">
      <h3 class="dp-name" ${nmColor}>${esc(nm(p))}</h3>
      <div class="dp-user">@${esc(p.username)}${r && r.pronouns ? ' · ' + esc(r.pronouns) : ''}</div>
      <div class="dp-status">${p.online ? '<span class="ok">● Online</span>' : '○ Offline'}</div>
      ${roleChips(r)}
      <div class="dp-card">
        <h4>About me</h4>${bio}
        ${since ? `<h4>Member since</h4><p class="dp-since">${esc(since)}</p>` : ''}
      </div>
      <button class="btn primary dp-full" data-profile="${p.id}">${ic('user', 15)} View Full Profile</button>
      <div class="acts"><button class="btn sm" data-act="call-voice" ${S.dm.blocked ? 'disabled' : ''}>${ic('phone', 14)} Voice</button><button class="btn sm" data-act="call-video" ${S.dm.blocked ? 'disabled' : ''}>${ic('video', 14)} Video</button></div>
    </div></div>`;
}
const copyText = async (txt, ok) => { try { await navigator.clipboard.writeText(txt); } catch (e) { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (x) {} t.remove(); } toast(ok, 'ok'); };

function renderMembers() {
  const el = $('#members');
  if (S.dm) {
    const p = S.members.find(m => m.id === S.dm.peer.id) || S.dm.peer;
    el.innerHTML = dmProfileCard(p, peerProfile(p.id));
    return;
  }
  if (S.grp) {
    const gi = S.ginfo[S.grp.id];
    el.innerHTML = `<div class="peercard">${gav(S.grp, 72)}<h3>${esc(S.grp.name)}</h3><p>${S.grp.mc} members</p>
      <div class="acts"><button class="btn sm" data-act="ginfo">${ic('info', 14)} Details</button><button class="btn sm" data-act="gadd">${ic('userPlus', 14)} Add</button></div></div>
      ${gi ? `<div class="msec">Members · ${gi.members.length}</div>${gi.members.map(m => `<button class="mem" data-profile="${m.id}">${av(m, 32, true)}<span class="name">${esc(nm(m))}${m.id === A.me.id ? ' (you)' : ''}</span>${m.role !== 'member' ? `<span class="rolebadge">${m.role}</span>` : ''}</button>`).join('')}` : '<div class="empty-s">Loading members…</div>'}`;
    return;
  }
  if (!S.members.length) { el.innerHTML = `<div class="empty-s">Loading members…</div>`; return; }
  const on = S.members.filter(m => m.online), off = S.members.filter(m => !m.online);
  const rowH = m => `<button class="mem ${m.online ? '' : 'off'}" data-profile="${m.id}">${av(m, 32, true)}<span class="name">${esc(nm(m))}${m.id === A.me.id ? ' (you)' : ''}</span></button>`;
  el.innerHTML = `<div class="msec">Online · ${on.length}</div>${on.map(rowH).join('') || '<div class="empty-s">Nobody online.</div>'}
    ${off.length ? `<div class="msec">Offline · ${off.length}</div>${off.map(rowH).join('')}` : ''}`;
}

/* ---------------- messages ---------------- */
const SKEL = '<div class="skel"><i></i><div><b></b><b></b></div></div>'.repeat(4);
function renderMessages(mode) {
  // Polling can redraw the message list while a voice note is playing. Keep each
  // audio element's playback position/state across the redraw so polling does not
  // restart the recording every few seconds.
  const el = $('#msgs');
  const audioState = el ? [...el.querySelectorAll('audio')].map(a => ({
    mid: a.closest('[data-mid]')?.dataset.mid || '',
    src: a.getAttribute('src') || '', currentTime: Number.isFinite(a.currentTime) ? a.currentTime : 0,
    paused: a.paused, volume: a.volume, muted: a.muted, playbackRate: a.playbackRate
  })) : [];
  renderMessagesCore(mode);
  if (audioState.length && el) {
    audioState.forEach(st => {
      const a = [...el.querySelectorAll('audio')].find(x =>
        (x.closest('[data-mid]')?.dataset.mid || '') === st.mid && (x.getAttribute('src') || '') === st.src);
      if (!a) return;
      a.volume = st.volume; a.muted = st.muted; a.playbackRate = st.playbackRate;
      const restore = () => {
        try { if (st.currentTime > 0 && Number.isFinite(a.duration)) a.currentTime = Math.min(st.currentTime, Math.max(0, a.duration - .05)); } catch (_) {}
        if (!st.paused) a.play().catch(() => {});
      };
      if (a.readyState >= 1) restore(); else a.addEventListener('loadedmetadata', restore, { once: true });
    });
  }
  VXH.postRender.forEach(f => { try { f(mode); } catch (e) { console.error(e); } });
}
function renderMessagesCore(mode) {
  const el = $('#msgs');
  if (S.loading) { el.innerHTML = SKEL; return; }
  if (!S.msgs.length) {
    const t = S.dm ? ['Start the conversation', 'Say hi to ' + nm(S.dm.peer) + '.'] : S.grp ? ['No messages yet', 'Send the first message to ' + S.grp.name + '.'] : ['No messages yet', 'Be the first to say hello in #general.'];
    el.innerHTML = `<div class="state"><div>${ic(S.grp ? 'users' : 'hash', 36)}<h3>${esc(t[0])}</h3><div>${esc(t[1])}</div></div></div>`; return;
  }
  const near = el.__vxStick !== undefined ? el.__vxStick : el.scrollHeight - el.scrollTop - el.clientHeight < 140, prevH = el.scrollHeight, prevT = el.scrollTop;
  // Anchor on the first visible message so the reader's place survives any height change above/below it.
  let anchorId = null, anchorOff = 0;
  { const top = el.getBoundingClientRect().top; for (const n of el.querySelectorAll(':scope > .msg[data-mid]')) { const r = n.getBoundingClientRect(); if (r.bottom > top + 1) { anchorId = n.dataset.mid; anchorOff = r.top - top; break; } } }
  // Capture persistent media DOM islands before rebuilding message chrome. The media
  // manager keeps audio/iframe nodes alive when their owning message body is unchanged.
    const lastMine = [...S.msgs].reverse().find(m => m.user_id === A.me.id);
  const canDel = A.me.is_admin && S.target.startsWith('c:');
  let h = S.hasMore ? `<button class="btn sm more" data-act="older">Load earlier messages</button>` : '', prev = null;
  S.msgs.forEach(m => {
    const newDay = !prev || dayKey(prev.ts) !== dayKey(m.ts);
    if (newDay) h += `<div class="day">${esc(dayLabel(m.ts))}</div>`;
    if (m.blk && !S.reveal.has(m.id)) {
      h += `<div class="msg blkd"><div class="gutter"></div><div class="body"><span class="muted">${ic('ban', 13)} Message from a blocked user</span> <button class="linkbtn" data-reveal="${m.id}">Show</button></div></div>`;
      prev = null; return;
    }
    const first = newDay || !prev || prev.user_id !== m.user_id || m.ts - prev.ts > 300, fileMatch = /^\[file:([a-f0-9]{32}\.[a-z0-9]{1,8})\|([^|]*)\|([^\]]+)\]$/.exec(m.body), stickerMatch = /^\[sticker:([a-f0-9]{32})\|([^\]]*)\]$/.exec(m.body), f = fmt(m.body), isNew = mode === 'auto' && S.shownMax && m.id > S.shownMax;
    const u = { username: m.username, name: m.name, avatar: m.avatar, color: m.color };
    const replyHtml = m.reply_to ? `<button type="button" class="reply-quote ${m.reply_to.deleted ? 'gone' : ''}" data-reply-jump="${m.reply_to.id}" aria-label="Jump to replied message"><span class="reply-quote-line"></span><span class="reply-quote-author">${esc(m.reply_to.name)}</span><span class="reply-quote-body">${esc((m.reply_to.body || '').slice(0, 90))}${(m.reply_to.body || '').length > 90 ? '…' : ''}</span></button>` : '';
    h += `<div class="msg ${first ? 'first' : ''} ${m.user_id === A.me.id ? 'mine' : ''} ${isNew ? 'new' : ''}" data-mid="${m.id}"><div class="gutter">${first ? `<button class="namebtn" data-profile="${m.user_id}" aria-label="View profile">${av(u, 38)}</button>` : `<span class="tm">${clock(m.ts)}</span>`}</div>
      <div class="body">${replyHtml}${first ? `<div class="who"><button class="namebtn" data-profile="${m.user_id}"><b>${esc(m.name)}</b></button><span>${clock(m.ts)}</span></div>` : ''}<div class="txt">${stickerMatch ? `<img class="sticker-message" src="sticker.php?t=${stickerMatch[1]}" alt="${esc(stickerMatch[2] || 'Sticker')}" title="${esc(stickerMatch[2] || 'Sticker')}" loading="lazy">` : fileMatch ? (fileMatch[3].startsWith('image/') ? `<a class="attachment-image" href="media.php?f=${encodeURIComponent(fileMatch[1])}" target="_blank"><img src="media.php?f=${encodeURIComponent(fileMatch[1])}" alt="${esc(fileMatch[2])}" loading="lazy"></a>` : fileMatch[3].startsWith('audio/') ? `<div class="voice-message"><span>🎙 ${esc(fileMatch[2])}</span><audio controls preload="metadata" src="media.php?f=${encodeURIComponent(fileMatch[1])}"></audio></div>` : `<a class="attachment-file" href="media.php?f=${encodeURIComponent(fileMatch[1])}">📎 ${esc(fileMatch[2])} <small>Download</small></a>`) : f.html}</div>${m.edited_ts ? `<span class="edited-label" title="Message edited">(edited)</span>` : ''}${f.first ? linkCard(f.first) : ''}${m.edited_ts ? `<button class="linkbtn history-link" data-history="${m.id}">Edit history</button>` : ''}
      <div class="msg-tools"><span class="reaction-list">${(m.reactions||[]).map(rx=>`<button class="reaction ${rx.mine?'mine':''}" data-react="${m.id}" data-emoji="${esc(rx.emoji)}">${esc(rx.emoji)} ${rx.count}</button>`).join('')}</span>
      <div class="msg-hover-actions"><button class="msg-tool" data-reactmenu="${m.id}" title="Add reaction" aria-label="Add reaction">☺</button><button class="msg-tool ${m.bookmarked?'selected':''}" data-bookmark="${m.id}" title="${m.bookmarked?'Remove bookmark':'Bookmark message'}" aria-label="Bookmark message">${m.bookmarked?'🔖':'♧'}</button><button class="msg-tool ${m.pinned?'selected':''}" data-pin="${m.id}" title="${m.pinned?'Unpin message':'Pin message'}" aria-label="Pin message">${m.pinned?'📌':'⌖'}</button><button class="msg-tool" data-reply="${m.id}" title="Reply" aria-label="Reply">↩</button></div></div></div>
      ${m.user_id === A.me.id && !fileMatch && !stickerMatch ? `<button class="icon-btn msg-edit" data-editmsg="${m.id}" data-tip="Edit message" aria-label="Edit message">${ic('edit', 15)}</button>` : ''}${canDel ? `<button class="icon-btn msg-del" data-delmsg="${m.id}" data-tip="Delete message (admin)" aria-label="Delete message">${ic('trash', 15)}</button>` : ''}</div>`;
    if (lastMine && m.id === lastMine.id) {
      if (S.dm) { const rd = S.peerRead >= m.id; h += `<div class="seen ${rd ? 'read' : ''}">${rd ? 'Seen' : 'Sent'}</div>`; }
      else if (S.grp) { const n = S.readers.filter(x => x.last >= m.id).length; h += `<div class="seen ${n ? 'read' : ''}">${n ? `Seen by ${n} of ${S.readers.length}` : 'Sent'}</div>`; }
    }
    prev = m;
  });
  S.shownMax = S.msgs[S.msgs.length - 1].id;
  if (window.VXMediaDOM) window.VXMediaDOM.apply(el, h, S.msgs); else el.innerHTML = h;
  if (mode === 'bottom' || (mode === 'auto' && near)) { el.scrollTop = el.scrollHeight; el.__vxStick = true; }
  else if (mode === 'older') el.scrollTop = el.scrollHeight - prevH + prevT;
  else {
    const an = anchorId && el.querySelector(`:scope > .msg[data-mid="${anchorId}"]`);
    if (an) { const d = (an.getBoundingClientRect().top - el.getBoundingClientRect().top) - anchorOff; el.scrollTop = el.scrollTop + d; } else el.scrollTop = prevT;
  }
}
function openMediaGallery() {
  const items = S.msgs.map(m => {
    const file = /^\[file:([a-f0-9]{32}\.[a-z0-9]{1,8})\|([^|]*)\|([^\]]+)\]$/.exec(m.body || '');
    if (file) return { id:m.id, name:file[2], mime:file[3], url:'media.php?f='+encodeURIComponent(file[1]), image:file[3].startsWith('image/'), user:m.name, ts:m.ts };
    const urls = (m.body || '').match(/https?:\/\/[^\s<>]+/g) || [];
    const url = urls.find(u => /\.(png|jpe?g|gif|webp|avif)(\?.*)?$/i.test(u));
    return url ? {id:m.id,name:'Linked image',mime:'image/link',url,user:m.name,ts:m.ts,image:true} : null;
  }).filter(Boolean).reverse();
  modal('Shared media & files', `<p class="muted sm">Media from messages currently loaded in this conversation. Load earlier messages to include older items.</p>${items.length ? `<div class="media-gallery-grid">${items.map(x=>`<a class="media-gallery-item" href="${esc(x.url)}" ${x.image?'target="_blank" rel="noopener noreferrer"':''}>${x.image?`<img src="${esc(x.url)}" alt="${esc(x.name)}" loading="lazy">`:`<div class="media-file-icon">📎</div>`}<b>${esc(x.name)}</b><small>${esc(x.user)} · ${esc(new Date(x.ts*1000).toLocaleDateString())}</small></a>`).join('')}</div>`:'<div class="empty-s">No shared media in the loaded messages.</div>'}`, true);
}

async function openMessageSearch() {
  if (window.VX_openSearch) return window.VX_openSearch();
  modal('Search messages', `<form id="msgSearchForm"><label class="lbl">Search this conversation</label><div class="row"><input class="field grow" id="msgSearchQuery" maxlength="100" placeholder="Words or phrase…" required><button class="btn primary" type="submit">Search</button></div></form><div id="msgSearchResults" class="results"><div class="empty-s">Search messages in the current conversation.</div></div>`, true);
  $('#msgSearchForm').addEventListener('submit', async e => { e.preventDefault(); const q=$('#msgSearchQuery').value.trim(); if(!q)return; const box=$('#msgSearchResults'); box.innerHTML='<div class="empty-s">Searching…</div>'; try { const r=await api('msg_search',{target:S.target,q}); box.innerHTML=(r.results||[]).map(m=>`<div class="search-hit"><div class="muted sm">${esc(m.name)} · ${esc(new Date(m.ts*1000).toLocaleString())} · #${m.id}</div><div>${esc(m.body).replace(/\n/g,'<br>')}</div></div>`).join('')||'<div class="empty-s">No matching messages.</div>'; } catch(er) { box.innerHTML=`<div class="notice err">${esc(er.msg||'Search failed.')}</div>`; } });
}
function showReactionMenu(id) {
  const emojis=[...'😀 😃 😄 😁 😆 😅 😂 🙂 🙃 😉 😊 😍 🥰 😘 😎 🤓 🥳 😭 😢 😡 🤔 🤯 😴 🙄 😬 🫡 🫠 🥹 🤝 👏 🙌 🫶 👍 👎 👌 ✌️ 🤞 💪 🙏 👀 ❤️ 🧡 💛 💚 💙 💜 🖤 🤍 💔 💯 💢 💥 💫 💦 🔥 ⭐ 🌟 ✨ 🎉 🎊 🎁 🏆 🥇 ⚡ ☀️ 🌈 ☕ 🍕 🍿 🐱 🐶 🦊 🐸 🐼 🦄 🚀 🎮 🎯 🧠 💀 👻 🤖 💎 🪄 🛠️ 📌'.split(' ')];
  modal('React to message', `<p class="muted sm">Choose an emoji or paste any emoji below. You can use the GIF/sticker picker in the composer to send custom animated reactions as messages.</p><input class="field" id="reactionFilter" placeholder="Search emoji or paste any emoji…" maxlength="32" autocomplete="off"><div class="reaction-picker" id="reactionChoices">${emojis.map(e=>`<button class="reaction-pick" data-react="${id}" data-emoji="${e}" title="React with ${e}">${e}</button>`).join('')}</div><div class="row end"><button class="btn primary" id="customReactionGo" type="button">Use emoji</button></div>`);
  const input=$('#reactionFilter'), choices=$('#reactionChoices');
  input?.addEventListener('input',()=>{const q=input.value.trim();$$('.reaction-pick',choices).forEach(b=>b.hidden=!!q&&!b.dataset.emoji.includes(q));});
  $('#customReactionGo')?.addEventListener('click',()=>{const emoji=input.value.trim();if(!emoji){toast('Enter or paste an emoji first.','err');return;}if(emoji.length>16){toast('That reaction is too long.','err');return;}closeModal();toggleReaction(id,emoji);});
}
async function toggleReaction(id, emoji) {
  try { const r=await api('msg_react',{target:S.target,id,emoji}); const m=S.msgs.find(x=>x.id===id); if(m)m.reactions=r.reactions||[]; renderMessages('keep'); }
  catch(er){toast(er.msg||'Could not save reaction.','err');}
}
async function loadOlder() {
  if (!S.msgs.length) return;
  try { const r = await api('older', { target: S.target, before: S.msgs[0].id }); S.msgs = r.messages.concat(S.msgs); S.hasMore = r.messages.length >= 50; renderMessages('older'); }
  catch (e) { toast(e.msg, 'err'); }
}
function ensureEditBar() {
  let bar = $('#editBar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'editBar'; bar.className = 'edit-bar'; bar.hidden = true; bar.innerHTML = '<span>Editing message</span><div><button type="button" class="btn sm" data-edit-cancel>Cancel</button><button type="button" class="btn sm primary" data-edit-save>Save</button></div>'; $('.composer').before(bar); }
  return bar;
}
function startEditMessage(m) {
  if (!m || m.user_id !== A.me.id || !S.target.match(/^[cdg]:/)) return;
  if (S.replyTo) cancelReply();
  S.editing = { id: m.id, originalBody: m.body, draft: $('#input').value, target: S.target };
  ensureEditBar().hidden = false;
  $('#input').value = m.body; $('#input').placeholder = 'Edit your message… (Enter to save, Escape to cancel)';
  $('#sendBtn').innerHTML = ic('check', 18); $('#sendBtn').setAttribute('aria-label', 'Save edit');
  autosize(); $('#input').focus(); $('#input').setSelectionRange($('#input').value.length, $('#input').value.length);
}
function cancelEditMessage() {
  if (!S.editing) return;
  const draft = S.editing.draft; S.editing = null;
  const bar = $('#editBar'); if (bar) bar.hidden = true;
  $('#input').value = draft; $('#input').placeholder = 'Write a message…  (Enter to send, Shift+Enter for a new line)';
  $('#sendBtn').innerHTML = ic('send', 18); $('#sendBtn').setAttribute('aria-label', 'Send message'); autosize(); $('#input').focus();
}

/* ---------------- reply (Discord-style inline reply) ---------------- */
function ensureReplyBar() {
  let bar = $('#replyBar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'replyBar';
    bar.className = 'reply-bar';
    bar.hidden = true;
    bar.innerHTML = '<div class="reply-bar-inner"><span class="reply-bar-line"></span><div class="reply-bar-text"><b id="replyBarName"></b><span id="replyBarBody"></span></div><button type="button" class="icon-btn" data-reply-cancel aria-label="Cancel reply"></button></div>';
    $('.composer').before(bar);
  }
  return bar;
}
function startReply(m) {
  if (!m || !/^[cdg]:/.test(S.target)) return;
  if (S.editing) cancelEditMessage();
  S.replyTo = { id: m.id, name: m.name, body: m.body };
  const bar = ensureReplyBar();
  bar.hidden = false;
  $('#replyBarName').textContent = m.name;
  $('#replyBarBody').textContent = (m.body || '').replace(/\s+/g, ' ').slice(0, 110);
  $('#input').focus();
}
function cancelReply() {
  if (!S.replyTo) return;
  S.replyTo = null;
  const bar = $('#replyBar'); if (bar) bar.hidden = true;
}

async function send() {
  const ta = $('#input'), body = ta.value.trim();
  if (!body || S.sending || !/^[cdg]:/.test(S.target)) return;
  S.sending = true; $('#sendBtn').disabled = true;
  try {
    if (S.editing) {
      const ed = S.editing;
      if (ed.target !== S.target) throw {msg:'Conversation changed. Cancel this edit and try again.'};
      const r = await api('msg_edit', { id: ed.id, body });
      const m = S.msgs.find(x => x.id === ed.id); if (m) { m.body = r.body || body; m.edited_ts = Math.floor(Date.now()/1000); }
      S.editing = null; const bar = $('#editBar'); if (bar) bar.hidden = true;
      ta.value = ed.draft; ta.placeholder = 'Write a message…  (Enter to send, Shift+Enter for a new line)';
      $('#sendBtn').innerHTML = ic('send', 18); $('#sendBtn').setAttribute('aria-label', 'Send message'); renderMessages('keep'); S.again = true; schedule(true);
      toast('Message edited.', 'ok');
    } else {
      await api('send', { target: S.target, body, reply_to: S.replyTo ? S.replyTo.id : 0 });
      ta.value = ''; autosize(); cancelReply(); S.again = true; schedule();
    }
  } catch (e) { toast(e.msg || 'Could not save the message.', 'err'); }
  finally { S.sending = false; $('#sendBtn').disabled = false; autosize(); ta.focus(); }
}

let dmThemeCache = {}, dmThemeLoading = {}, voiceRecorder = null, voiceChunks = [], voiceStream = null, voiceStarted = 0, voiceTimer = null;
function applyDmTheme(theme) {
  const chat = $('#msgs'); if (!chat) return;
  if (!S.target.startsWith('d:') || !theme) { chat.style.removeProperty('--dm-accent'); chat.style.removeProperty('--dm-background'); chat.dataset.dmStyle=''; return; }
  chat.style.setProperty('--dm-accent', theme.accent || '#8b5cf6');
  chat.style.setProperty('--dm-background', theme.background || '#191622');
  chat.dataset.dmStyle = theme.style || 'rounded';
}
async function openDmTheme() {
  if (!S.dm) return;
  const cid = S.dm.id;
  try { const r=await api('dm_theme_get',{conversation_id:cid}); const th=r.theme||{}; dmThemeCache[cid]=th; applyDmTheme(th);
    modal('Customize this DM', `<p class="muted sm">These settings are saved only to your account. They won't change the other person's appearance.</p><div class="dm-theme-grid"><label>Accent color<input class="field color-field" id="dmThemeAccent" type="color" value="${esc(th.accent||'#8b5cf6')}"></label><label>Chat background<input class="field color-field" id="dmThemeBg" type="color" value="${esc(th.background||'#191622')}"></label><label class="full">Message style<select class="field" id="dmThemeStyle"><option value="rounded" ${(th.style||'rounded')==='rounded'?'selected':''}>Rounded</option><option value="soft" ${th.style==='soft'?'selected':''}>Soft cards</option><option value="minimal" ${th.style==='minimal'?'selected':''}>Minimal</option></select></label></div><div class="row end"><button class="btn danger" id="dmThemeRemove">Remove theme</button><button class="btn" id="dmThemeReset">Reset</button><button class="btn primary" id="dmThemeSave">Save theme</button></div>`);
    const preview=()=>applyDmTheme({accent:$('#dmThemeAccent').value,background:$('#dmThemeBg').value,style:$('#dmThemeStyle').value});
    $('#dmThemeAccent').addEventListener('input',preview); $('#dmThemeBg').addEventListener('input',preview); $('#dmThemeStyle').addEventListener('change',preview);
    $('#dmThemeRemove').addEventListener('click',async()=>{try{await api('dm_theme_save',{conversation_id:cid,theme:null});dmThemeCache[cid]=null;applyDmTheme(null);closeModal();toast('DM theme removed. Default app styling restored.','ok');}catch(e){toast(e.msg||'Could not remove DM theme.','err');}});
    $('#dmThemeReset').addEventListener('click',async()=>{const def={accent:'#8b5cf6',background:'#191622',style:'rounded'};try{await api('dm_theme_save',{conversation_id:cid,theme:def});dmThemeCache[cid]=def;applyDmTheme(def);closeModal();toast('DM theme reset.','ok');}catch(e){toast(e.msg,'err');}});
    $('#dmThemeSave').addEventListener('click',async()=>{const theme={accent:$('#dmThemeAccent').value,background:$('#dmThemeBg').value,style:$('#dmThemeStyle').value};try{await api('dm_theme_save',{conversation_id:cid,theme});dmThemeCache[cid]=theme;applyDmTheme(theme);closeModal();toast('DM theme saved.','ok');}catch(e){toast(e.msg,'err');}});
  } catch(e) { toast(e.msg||'Could not load DM theme.','err'); }
}
async function startVoiceMessage() {
  if (!S.target.startsWith('d:') && !S.target.startsWith('g:')) { toast('Voice messages are available in DMs and group chats.','warn'); return; }
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) { toast('Voice recording requires a supported browser and HTTPS.','err'); return; }
  if (voiceRecorder && voiceRecorder.state==='recording') { voiceRecorder.stop(); return; }
  try {
    voiceStream=await navigator.mediaDevices.getUserMedia({audio:true}); voiceChunks=[];
    const mime=['audio/webm;codecs=opus','audio/webm','audio/ogg;codecs=opus'].find(x=>MediaRecorder.isTypeSupported(x));
    voiceRecorder=new MediaRecorder(voiceStream,mime?{mimeType:mime}:undefined); voiceStarted=Date.now();
    voiceRecorder.ondataavailable=e=>{if(e.data.size)voiceChunks.push(e.data);};
    voiceRecorder.onstop=()=>{clearInterval(voiceTimer);voiceStream?.getTracks().forEach(t=>t.stop());voiceStream=null;const blob=new Blob(voiceChunks,{type:voiceRecorder.mimeType||'audio/webm'});showVoicePreview(blob);};
    voiceRecorder.start(); $('#voiceMsgBtn').classList.add('recording'); $('#voiceMsgBtn').innerHTML=ic('stop',20); $('#voiceMsgBtn').title='Stop recording';
    let old=$('#voiceRecordStatus'); if(!old){old=document.createElement('span');old.id='voiceRecordStatus';old.className='voice-record-status';$('.composer').insertBefore(old,$('#input'));} old.hidden=false; old.textContent='Recording 0:00 · click stop to finish';
    voiceTimer=setInterval(()=>{if(old)old.textContent='Recording '+Math.floor((Date.now()-voiceStarted)/60000)+':'+String(Math.floor((Date.now()-voiceStarted)/1000)%60).padStart(2,'0')+' · click stop to finish';},500);
  } catch(e) { toast('Microphone access was denied or unavailable.','err'); }
}
function showVoicePreview(blob) {
  $('#voiceMsgBtn').classList.remove('recording'); $('#voiceMsgBtn').innerHTML=ic('mic',20); $('#voiceMsgBtn').title='Record voice message'; $('#voiceRecordStatus')?.remove();
  if(!blob.size){toast('No audio was recorded.','warn');return;}
  const url=URL.createObjectURL(blob), ext=blob.type.includes('ogg')?'ogg':blob.type.includes('mp4')?'m4a':'webm';
  modal('Voice message preview',`<p class="muted sm">Listen before sending, or discard this recording.</p><audio controls autoplay class="voice-preview" src="${url}"></audio><div class="row end"><button class="btn" id="voiceCancel">Cancel</button><button class="btn primary" id="voiceSend">Send voice message</button></div>`);
  $('#voiceCancel').addEventListener('click',()=>{URL.revokeObjectURL(url);closeModal();});
  $('#voiceSend').addEventListener('click',async()=>{const btn=$('#voiceSend');btn.disabled=true;btn.textContent='Sending…';try{const file=new File([blob],'voice-message.'+ext,{type:blob.type||'audio/webm'});const fd=new FormData();fd.append('target',S.target);fd.append('file',file);await api('attachment_upload',fd);URL.revokeObjectURL(url);closeModal();S.again=true;schedule(true);toast('Voice message sent.','ok');}catch(e){btn.disabled=false;btn.textContent='Send voice message';toast(e.msg||'Could not send voice message.','err');}});
}
$('#voiceMsgBtn')?.addEventListener('click',startVoiceMessage);

function autosize() { const t = $('#input'); t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 150) + 'px'; }
const EMOJI = '😀 😄 😁 😂 🤣 😊 😍 😘 😎 🤔 😅 😭 😡 🥳 😴 🙄 👍 👎 👏 🙏 💪 👋 🙌 🤝 ❤️ 💜 🔥 ✨ 🎉 💯 ✅ ❌ 👀 🚀 ⭐ 🎵 ☕ 🍕 🎮 💡 📌 😮 😢 🤯 😇 🤗 😬 🫡'.split(' ');   // fallback if assets/emoji-data.js is missing
/* Full emoji picker: every Unicode 15.1 emoji, search by name/keyword, categories, skin tones, recents. Data loads on first open. */
const EP = { cat: 'recent', q: '', tone: Math.max(0, Math.min(5, +(store.get('emojiTone') || 0))), loading: null, byChar: null };
const TONE_SW = ['#facc15', '#f5d5bd', '#dfb08a', '#c08a5c', '#8d5a3b', '#4b2f20'];
function emojiRecent() { try { const a = JSON.parse(store.get('emojiRecent') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function emojiRemember(ch) { store.set('emojiRecent', JSON.stringify([ch].concat(emojiRecent().filter(x => x !== ch)).slice(0, 32))); }
function loadEmojiData() {
  if (window.EMOJI_DATA) return Promise.resolve(window.EMOJI_DATA);
  if (EP.loading) return EP.loading;
  EP.loading = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'assets/emoji-data.js?v=1'; s.onload = () => res(window.EMOJI_DATA); s.onerror = () => { EP.loading = null; rej(new Error('emoji data missing')); }; document.head.appendChild(s); });
  return EP.loading;
}
const emojiBtnHtml = (ch, label) => `<button type="button" class="ep-e" data-emoji="${ch}" data-name="${esc(label)}" title="${esc(label)}" aria-label="${esc(label)}">${ch}</button>`;
function insertEmoji(ch) {
  const ta = $('#input'); ta.setRangeText(ch, ta.selectionStart, ta.selectionEnd, 'end'); emojiRemember(ch); autosize();
  if (window.matchMedia && matchMedia('(hover:hover)').matches) ta.focus({ preventScroll: true });
}
function renderEmoji() {
  const D = window.EMOJI_DATA, body = $('#epBody'); if (!D || !body) return;
  if (!EP.byChar) { EP.byChar = new Map(); D.list.forEach(e => { EP.byChar.set(e[0], e[1]); if (e[4]) e[4].forEach(s => EP.byChar.set(s, e[1])); }); }
  $('#epTabs').innerHTML = [['recent', '🕘', 'Recently used']].concat(D.groups.map((g, i) => [String(i), g[0], g[1]]))
    .map(t => `<button type="button" class="ep-tab ${!EP.q && EP.cat === t[0] ? 'on' : ''}" data-epcat="${t[0]}" title="${esc(t[2])}" aria-label="${esc(t[2])}">${t[1]}</button>`).join('');
  $('#epTones').innerHTML = TONE_SW.map((c, i) => `<button type="button" class="ep-tone ${EP.tone === i ? 'on' : ''}" data-eptone="${i}" style="background:${c}" title="${i ? 'Skin tone ' + i : 'Default skin tone'}" aria-label="${i ? 'Skin tone ' + i : 'Default skin tone'}"></button>`).join('');
  const tone = e => (EP.tone && e[4]) ? e[4][EP.tone - 1] : e[0];
  const q = EP.q.trim().toLowerCase(); let items = [], title = '', empty = '';
  if (q) {
    const toks = q.split(/\s+/);
    items = D.list.map(e => {
      const label = e[1].toLowerCase(), hay = ' ' + label + ' ' + e[2].toLowerCase();
      if (!toks.every(t => hay.includes(t))) return null;
      return [label === q ? 4 : label.startsWith(q) ? 3 : toks.every(t => hay.includes(' ' + t)) ? 2 : 1, [tone(e), e[1]]];
    }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 400).map(x => x[1]);
    title = items.length + ' result' + (items.length === 1 ? '' : 's'); empty = `No emoji match “${esc(EP.q)}”. Try another word.`;
  } else if (EP.cat === 'recent') {
    items = emojiRecent().map(ch => [ch, EP.byChar.get(ch) || 'emoji']); title = 'Recently used'; empty = 'Emoji you use will show up here.';
  } else { items = D.list.filter(e => e[3] === +EP.cat).map(e => [tone(e), e[1]]); title = D.groups[+EP.cat][1]; }
  body.innerHTML = `<div class="ep-h">${esc(title)}</div>` + (items.length ? `<div class="ep-grid">${items.map(x => emojiBtnHtml(x[0], x[1])).join('')}</div>` : `<div class="empty-s">${empty}</div>`);
  body.scrollTop = 0;
}
async function openEmojiPicker() {
  const body = $('#epBody');
  try {
    await loadEmojiData();
    if (EP.cat === 'recent' && !emojiRecent().length) EP.cat = '0';
    renderEmoji();
  } catch (e) {
    body.innerHTML = `<div class="empty-s">The full emoji list wasn’t found. Upload <code>assets/emoji-data.js</code> next to app.js. Showing the basics.</div><div class="ep-grid">${EMOJI.map(x => emojiBtnHtml(x, 'emoji')).join('')}</div>`;
  }
  if (window.matchMedia && matchMedia('(hover:hover)').matches) { const s = $('#epSearch'); if (s) s.focus(); }
}
function initEmoji() {
  const pop = $('#emojiPop'); pop.classList.add('emoji-full');
  pop.innerHTML = `<div class="ep-search"><input id="epSearch" type="search" placeholder="Search all emoji…" autocomplete="off" spellcheck="false" aria-label="Search emoji"><div class="ep-tones" id="epTones"></div></div><div class="ep-tabs" id="epTabs"></div><div class="ep-body" id="epBody"><div class="empty-s">Loading emoji…</div></div><div class="ep-foot" id="epFoot">Search or pick an emoji</div>`;
  pop.addEventListener('click', e => {
    e.stopPropagation(); const t = e.target;
    const b = t.closest('[data-emoji]'); if (b) { insertEmoji(b.dataset.emoji); return; }
    const tab = t.closest('[data-epcat]'); if (tab) { EP.cat = tab.dataset.epcat; EP.q = ''; $('#epSearch').value = ''; renderEmoji(); return; }
    const tn = t.closest('[data-eptone]'); if (tn) { EP.tone = +tn.dataset.eptone; store.set('emojiTone', String(EP.tone)); renderEmoji(); }
  });
  pop.addEventListener('input', e => { if (e.target.id === 'epSearch') { EP.q = e.target.value; if (window.EMOJI_DATA) renderEmoji(); } });
  pop.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'epSearch') { e.preventDefault(); const f = $('#epBody .ep-e'); if (f) insertEmoji(f.dataset.emoji); } });
  pop.addEventListener('mouseover', e => { const b = e.target.closest('.ep-e'); $('#epFoot').textContent = b ? b.dataset.emoji + '  ' + b.dataset.name : 'Search or pick an emoji'; });
}

/* ---------------- personal background, attachments, KLIPY GIF picker ---------------- */
const WALLPAPERS = [
  ['Wallhaven 1','https://w.wallhaven.cc/full/d8/wallhaven-d8vvlo.png'],
  ['Wallhaven 2','https://w.wallhaven.cc/full/vp/wallhaven-vpyekp.jpg'],
  ['Wallhaven 3','https://w.wallhaven.cc/full/5y/wallhaven-5ypy88.jpg'],
  ['Wallhaven 4','https://w.wallhaven.cc/full/zp/wallhaven-zpvqmv.png'],
  ['Wallhaven 5','https://w.wallhaven.cc/full/d8/wallhaven-d8v8jo.png'],
  ['Wallhaven 6','https://w.wallhaven.cc/full/e8/wallhaven-e8v38r.jpg'],
  ['Wallhaven 7','https://w.wallhaven.cc/full/qr/wallhaven-qrp8y7.png'],
  ['Wallhaven 8','https://w.wallhaven.cc/full/yq/wallhaven-yqkrrx.png'],
  ['Wallhaven 9','https://th.wallhaven.cc/small/6l/6le1yl.jpg'],
  ['Wallhaven 10','https://w.wallhaven.cc/full/rq/wallhaven-rqexj1.png'],
  ['Wallhaven 11','https://th.wallhaven.cc/small/8g/8g8w5o.jpg'],
  ['Wallhaven 12','https://th.wallhaven.cc/small/w5/w53vkq.jpg'],
  ['Wallhaven 13','https://th.wallhaven.cc/small/ly/lygzqq.jpg'],
  ['Wallhaven 14','https://th.wallhaven.cc/small/zp/zpvdzv.jpg'],
  ['Wallhaven 15','https://th.wallhaven.cc/small/je/jelyoq.jpg']
];
let _sampledWallpaper = '';
function wallpaperAccent(image){
  if(!image || image.startsWith('linear-gradient')) return Promise.resolve(null);
  return new Promise(resolve=>{
    const img=new Image();
    // Cross-origin sampling requires the image host to allow CORS. If it does not,
    // leave the current theme intact rather than breaking the wallpaper itself.
    if(/^https?:\/\//i.test(image)) img.crossOrigin='anonymous';
  if (S.editing) { S.editing = null; const eb = $('#editBar'); if (eb) eb.hidden = true; $('#input').value = ''; $('#input').placeholder = 'Write a message…  (Enter to send, Shift+Enter for a new line)'; $('#sendBtn').innerHTML = ic('send', 18); $('#sendBtn').setAttribute('aria-label', 'Send message'); }
    img.onload=()=>{try{
      const c=document.createElement('canvas'),w=48,h=48;c.width=w;c.height=h;
      const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0,w,h);
      const px=ctx.getImageData(0,0,w,h).data;let best=null,bestScore=-1;
      for(let i=0;i<px.length;i+=16){const r=px[i],g=px[i+1],b=px[i+2],max=Math.max(r,g,b),min=Math.min(r,g,b),sat=max?((max-min)/max):0,light=(r+g+b)/3;
        if(light<35||light>238||sat<.18)continue;
        const score=sat*1.2+(1-Math.abs(light-145)/145)*.45;
        if(score>bestScore){bestScore=score;best=[r,g,b];}
      }
      if(!best){let r=0,g=0,b=0,n=0;for(let i=0;i<px.length;i+=16){r+=px[i];g+=px[i+1];b+=px[i+2];n++;}best=[r/n,g/n,b/n];}
      resolve('#'+best.map(v=>Math.round(v).toString(16).padStart(2,'0')).join(''));
    }catch(_){resolve(null);}};
    img.onerror=()=>resolve(null);img.src=image;
  });
}
async function adaptThemeToWallpaper(image){
  const b=bgState();if(!b.adaptTheme||!image||_sampledWallpaper===image)return;
  _sampledWallpaper=image;const color=await wallpaperAccent(image);
  if(!color){toast('Wallpaper applied, but its host blocks automatic color sampling. Try an uploaded image for full color matching.','err');return;}
  S.theme={...S.theme,preset:'custom',accent:color,wallpaperAccent:true};
  applyTheme(S.theme);
}
const BG_PRESETS = [['Default',''],['Midnight gradient','linear-gradient(135deg,#0b0d16,#20143b 65%,#111827)'],['Deep purple','linear-gradient(135deg,#100b1e,#24123b)'],['Slate','linear-gradient(135deg,#10151d,#202938)']];
function bgState(){try{return {...(S.theme.background||{}),dim:S.theme.background?.dim??0.28,blur:S.theme.background?.blur??0,brightness:S.theme.background?.brightness??100,position:S.theme.background?.position||'center center',fit:S.theme.background?.fit||'cover',scope:'app',adaptTheme:S.theme.background?.adaptTheme!==false};}catch(_){return {dim:.28,blur:0,brightness:100,position:'center center',fit:'cover',scope:'app'};}}
function applyBackground(b){
  b=b||{}; const image=b.image||store.get('personalBg')||''; const dim=Math.max(0,Math.min(.8,Number(b.dim??.28))); const blur=Math.max(0,Math.min(12,Number(b.blur??0))); const brightness=Math.max(40,Math.min(130,Number(b.brightness??100))); const fit=['cover','contain','repeat'].includes(b.fit)?b.fit:'cover';
  const root=document.documentElement;root.style.setProperty('--wallpaper-image',image?`url("${image.replace(/["\\]/g,'')}")`:'none');root.style.setProperty('--wallpaper-dim',String(dim));root.style.setProperty('--wallpaper-blur',blur+'px');root.style.setProperty('--wallpaper-brightness',String(brightness/100));root.style.setProperty('--wallpaper-fit',fit==='repeat'?'auto':fit);root.style.setProperty('--wallpaper-repeat',fit==='repeat'?'repeat':'no-repeat');root.style.setProperty('--wallpaper-position',b.position||'center center');document.body.dataset.wallpaperScope=image?'app':'chat';document.body.dataset.chatTransparent=b.chatTransparent?'true':'false';
  S.theme.background={image,dim,blur,brightness,position:b.position||'center center',fit,scope:image?'app':'chat',adaptTheme:b.adaptTheme!==false,chatTransparent:!!b.chatTransparent}; if(image.startsWith('data:'))store.set('personalBg',image);else store.set('personalBg',image);
}
async function openBackgroundPicker(){
  try{const r=await api('theme_get');if(r.theme)S.theme={...S.theme,...r.theme};}catch(_){}
  const b=bgState();
  modal('Appearance & Backgrounds',`<p class="muted sm">Preview changes immediately and save them to your account. Wallpapers load from their original URLs.</p>
  <h3 class="appearance-subtitle">Built-in wallpapers</h3><div class="wallpaper-grid">${WALLPAPERS.map((w,i)=>`<button class="wallpaper-card ${b.image===w[1]?'selected':''}" data-wallpaper="${i}" type="button"><img src="${w[1]}" alt="${w[0]}" loading="lazy"><span>${w[0]}</span><i class="wallpaper-load">Loading…</i></button>`).join('')}</div>
  <div class="wallpaper-custom"><label class="lbl">Upload your own image (PNG, JPG, WebP · up to 5 MB)</label><input class="field" id="bgFile" type="file" accept="image/png,image/jpeg,image/webp"><div class="row"><button type="button" class="btn sm" data-act="bg-solid">Use solid background</button><button type="button" class="btn sm" data-act="bgreset">Reset background</button></div></div>
  <h3 class="appearance-subtitle">Background settings</h3><label class="checkrow wallpaper-only-toggle"><input id="bgChatTransparent" type="checkbox" ${b.chatTransparent?'checked':''}> Show only my wallpaper (turn off solid chat backgrounds)</label><label class="checkrow"><input id="bgAutoTheme" type="checkbox" ${b.adaptTheme!==false?'checked':''}> Automatically match the theme accent to the wallpaper</label><label class="lbl">Apply to</label><select class="field" id="bgScope"><option value="chat" ${b.scope==='chat'?'selected':''}>Main chat only</option><option value="app" ${b.scope==='app'?'selected':''}>Entire application</option></select>
  <label class="lbl">Overlay darkness <span id="bgDimVal">${Math.round(b.dim*100)}%</span></label><input class="range" id="bgDim" type="range" min="0" max="0.8" step="0.05" value="${b.dim}">
  <label class="lbl">Blur <span id="bgBlurVal">${b.blur}px</span></label><input class="range" id="bgBlur" type="range" min="0" max="12" step="1" value="${b.blur}">
  <label class="lbl">Brightness <span id="bgBrightVal">${b.brightness}%</span></label><input class="range" id="bgBright" type="range" min="40" max="130" step="5" value="${b.brightness}">
  <label class="lbl">Image fit</label><select class="field" id="bgFit"><option value="cover" ${b.fit==='cover'?'selected':''}>Cover</option><option value="contain" ${b.fit==='contain'?'selected':''}>Contain</option><option value="repeat" ${b.fit==='repeat'?'selected':''}>Repeat</option></select>
  <label class="lbl">Image position</label><select class="field" id="bgPosition"><option ${b.position==='center center'?'selected':''}>center center</option><option ${b.position==='center top'?'selected':''}>center top</option><option ${b.position==='center bottom'?'selected':''}>center bottom</option><option ${b.position==='left center'?'selected':''}>left center</option><option ${b.position==='right center'?'selected':''}>right center</option></select>
  <div class="row end"><button class="btn" data-act="theme-reset">Reset theme</button><button class="btn primary" data-act="bg-save">Apply & Save</button></div>`);
  const update=()=>{const n={...bgState(),dim:+$('#bgDim').value,blur:+$('#bgBlur').value,brightness:+$('#bgBright').value,fit:$('#bgFit').value,scope:$('#bgScope').value,position:$('#bgPosition').value,adaptTheme:$('#bgAutoTheme').checked,chatTransparent:$('#bgChatTransparent').checked};$('#bgDimVal').textContent=Math.round(n.dim*100)+'%';$('#bgBlurVal').textContent=n.blur+'px';$('#bgBrightVal').textContent=n.brightness+'%';applyBackground(n);};
  ['bgDim','bgBlur','bgBright','bgFit','bgScope','bgPosition','bgAutoTheme','bgChatTransparent'].forEach(id=>$('#'+id).addEventListener('input',update));$('#bgAutoTheme').addEventListener('change',()=>{if($('#bgAutoTheme').checked&&bgState().image)adaptThemeToWallpaper(bgState().image);});
  $$('.wallpaper-card').forEach((card,i)=>{const img=card.querySelector('img'),state=card.querySelector('.wallpaper-load');img.addEventListener('load',()=>{state.textContent='';state.classList.add('loaded');});img.addEventListener('error',()=>{state.textContent='Preview unavailable';state.classList.add('failed');});card.addEventListener('click',async()=>{const image=WALLPAPERS[i][1];applyBackground({...bgState(),image,adaptTheme:$('#bgAutoTheme').checked});$$('.wallpaper-card').forEach(c=>c.classList.toggle('selected',c===card));if($('#bgAutoTheme').checked)await adaptThemeToWallpaper(image);});if(img.complete&&img.naturalWidth){state.textContent='';state.classList.add('loaded');}});
  $('#bgFile').addEventListener('change',e=>{const f=e.target.files[0];if(!f)return;if(f.size>5*1024*1024){toast('Background images must be 5 MB or smaller.','err');return;}if(!/^image\/(png|jpeg|webp)$/.test(f.type)){toast('Choose a PNG, JPG, or WebP image.','err');return;}const reader=new FileReader();reader.onload=async()=>{const image=reader.result;_sampledWallpaper='';applyBackground({...bgState(),image,adaptTheme:$('#bgAutoTheme').checked});if($('#bgAutoTheme').checked)await adaptThemeToWallpaper(image);toast('Image preview updated. Save to keep the settings.','ok');};reader.onerror=()=>toast('Could not read that image.','err');reader.readAsDataURL(f);});
}
function applyPersonalBg(value,dim){applyBackground({...bgState(),image:value||'',dim:dim==null?bgState().dim:+dim});}
async function openGifPicker(query='') {
 const pop=$('#gifPop'); pop.hidden=false; $('#emojiPop').hidden=true; const sp=$('#stickerPop'); if(sp)sp.hidden=true;
 pop.innerHTML=`<div class="gif-head"><b>GIFs</b><button type="button" id="gifClose" class="icon-btn" aria-label="Close GIF picker">×</button></div><input id="gifSearch" class="field" placeholder="Search KLIPY…" value="${esc(query)}"><div class="gif-cats"><button data-gifq="trending">Trending</button><button data-gifq="hello">Hello</button><button data-gifq="lol">LOL</button><button data-gifq="happy birthday">Birthday</button><button data-gifq="happy">Happy</button><button data-gifq="__favorites">★ Favorites</button></div><div id="gifResults" class="gif-results"><span class="muted">Loading GIFs…</span></div><div class="gif-foot">Powered by KLIPY</div>`;
 const search=async(q='',type='search')=>{ $('#gifResults').innerHTML='<span class="muted">Loading GIFs…</span>'; try{let results=[];if(q==='__favorites'){const sr=await stickerList();results=(sr.gifs||[]).map(g=>({url:g.url,preview:g.preview,title:g.title}));}else{const r=await api('klipy_search',{q,type});results=r.results||[]}$('#gifResults').innerHTML=results.length?results.map(g=>`<div class="gif-card-wrap"><button class="gif-card" data-gifurl="${esc(g.url)}" title="${esc(g.title||'GIF')}"><img src="${esc(g.preview||g.url)}" alt="${esc(g.title||'GIF')}" loading="lazy"></button><button class="gif-fav" data-giffav="${esc(g.url)}" data-preview="${esc(g.preview||g.url)}" data-title="${esc(g.title||'GIF')}" title="Save favorite">★</button></div>`).join(''):'<span class="muted">No GIFs found.</span>';}catch(e){$('#gifResults').innerHTML=`<div class="notice err">${esc(e.msg||'GIF search failed.')}</div>`;}};
 $('#gifSearch').addEventListener('keydown',e=>{if(e.key==='Enter')search($('#gifSearch').value)}); $('#gifSearch').addEventListener('input',()=>{clearTimeout(window._gifTimer);window._gifTimer=setTimeout(()=>search($('#gifSearch').value),450)});
 pop.onclick=async e=>{if(e.target.closest('#gifClose')){pop.hidden=true;return;}const cat=e.target.closest('[data-gifq]');if(cat){const q=cat.dataset.gifq;$('#gifSearch').value=q==='trending'?'':q;search(q==='trending'?'':q,q==='trending'?'trending':'search');return;}const fav=e.target.closest('[data-giffav]');if(fav){try{const r=await api('sticker_fav_gif',{url:fav.dataset.giffav,preview:fav.dataset.preview,title:fav.dataset.title});toast(r.favorited?'Added to your stickers.':'Removed from your stickers.','ok');}catch(err){toast(err.msg||'Could not update favorites.','err');}return;}const item=e.target.closest('[data-gifurl]');if(item){const url=item.dataset.gifurl;if(!/https:\/\/(static\.klipy\.com|media\.klipy\.com)\//i.test(url)){toast('That GIF URL is not trusted.','err');return;}try{await api('send',{target:S.target,body:url});pop.hidden=true;S.again=true;schedule(true);}catch(err){toast(err.msg,'err');}}};
 search(query,query?'search':'trending');
}
/* ---------------- stickers: favorited GIFs + uploaded images ---------------- */
async function migrateGifFavs() {
  if (store.get('gifFavMigrated') === '1') return;
  let list = []; try { list = JSON.parse(store.get('gifFavorites') || '[]'); } catch (_) {}
  if (Array.isArray(list) && list.length) { try { await api('sticker_import_gifs', { items: list }); } catch (_) { return; } }
  store.set('gifFavMigrated', '1');
}
async function stickerList() { await migrateGifFavs(); return api('sticker_list'); }
const STK = { tab: 'mine', data: null };
function stickerGridHtml() {
  const d = STK.data || { gifs: [], uploads: [] };
  if (STK.tab === 'mine') {
    return d.uploads.length ? d.uploads.map(u => `<div class="sticker-cell"><button type="button" class="sticker-item" data-stickersend="${esc(u.tok)}" title="${esc(u.name)}"><img src="sticker.php?t=${esc(u.tok)}" alt="${esc(u.name)}" loading="lazy"></button><button type="button" class="sticker-del" data-stickerdel="${u.id}" title="Delete sticker" aria-label="Delete sticker">×</button></div>`).join('')
      : '<div class="muted sticker-empty">No stickers yet. Use <b>Upload</b> to add PNG, JPG, GIF or WebP images.</div>';
  }
  return d.gifs.length ? d.gifs.map(g => `<div class="sticker-cell"><button type="button" class="sticker-item" data-stickergif="${esc(g.url)}" title="${esc(g.title || 'GIF')}"><img src="${esc(g.preview || g.url)}" alt="${esc(g.title || 'GIF')}" loading="lazy"></button><button type="button" class="sticker-del" data-stickerunfav="${g.id}" title="Remove from favorites" aria-label="Remove from favorites">×</button></div>`).join('')
    : '<div class="muted sticker-empty">No favorite GIFs yet. Open the <b>GIF</b> picker and tap ★ on a GIF to save it here.</div>';
}
function renderStickerGrid() {
  const g = $('#stickerGrid'); if (!g) return;
  g.innerHTML = stickerGridHtml();
  $$('#stickerPop [data-stickertab]').forEach(b => b.classList.toggle('active', b.dataset.stickertab === STK.tab));
  const up = $('#stickerUpload'); if (up) up.hidden = STK.tab !== 'mine';
}
async function refreshStickers() {
  try { STK.data = await stickerList(); renderStickerGrid(); }
  catch (e) { const g = $('#stickerGrid'); if (g) g.innerHTML = `<div class="notice err">${esc(e.msg || 'Could not load stickers.')}</div>`; }
}
function openStickerPicker() {
  const pop = $('#stickerPop'); if (!pop) return;
  $('#emojiPop').hidden = true; $('#gifPop').hidden = true; pop.hidden = false;
  pop.innerHTML = `<div class="gif-head"><b>Stickers</b><button type="button" class="icon-btn" data-stickerclose aria-label="Close stickers">×</button></div>
    <div class="gif-cats sticker-tabs"><button type="button" data-stickertab="mine">My stickers</button><button type="button" data-stickertab="gifs">★ Favorite GIFs</button></div>
    <div id="stickerGrid" class="sticker-grid"><span class="muted">Loading…</span></div>
    <div id="stickerUpload" class="sticker-foot"><button type="button" class="btn sm primary" data-stickerupload>＋ Upload sticker</button><span class="muted sm">PNG · JPG · GIF · WebP, up to 1.5 MB</span><input type="file" id="stickerFile" accept="image/png,image/jpeg,image/gif,image/webp" multiple hidden></div>`;
  renderStickerGrid(); refreshStickers();
}
async function uploadStickerFiles(files) {
  const max = (STK.data && STK.data.max_bytes) || 1572864; let ok = 0;
  for (const f of [...files]) {
    if (!/^image\/(png|jpeg|gif|webp)$/.test(f.type)) { toast(f.name + ': use a PNG, JPG, GIF or WebP image.', 'err'); continue; }
    if (f.size > max) { toast(f.name + ' is over ' + (max / 1048576).toFixed(1) + ' MB.', 'err'); continue; }
    const fd = new FormData(); fd.append('file', f); fd.append('name', f.name);
    try { await api('sticker_upload', fd); ok++; } catch (e) { toast(f.name + ': ' + (e.msg || 'upload failed'), 'err'); }
  }
  if (ok) { toast(ok === 1 ? 'Sticker added.' : ok + ' stickers added.', 'ok'); STK.tab = 'mine'; await refreshStickers(); }
}
document.addEventListener('change', e => {
  if (!e.target || e.target.id !== 'vexaTabIconFile') return;
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  if (!/^image\/(png|jpeg|webp|x-icon)$/.test(file.type) && !/\.ico$/i.test(file.name)) { toast('Choose a PNG, JPG, WEBP, or ICO image.', 'err'); e.target.value = ''; return; }
  if (file.size > 2 * 1024 * 1024) { toast('Tab icons must be 2 MB or smaller.', 'err'); e.target.value = ''; return; }
  const reader = new FileReader();
  reader.onload = () => { try { const data = String(reader.result || ''); store.set('vexaTabIcon', data); applyTabIcon(data); toast('Browser tab icon updated.', 'ok'); } catch (err) { toast('Could not save this icon on this device.', 'err'); } };
  reader.onerror = () => toast('Could not read that image.', 'err');
  reader.readAsDataURL(file);
});
document.addEventListener('click', async e => {
  const pop = $('#stickerPop'); if (!pop || pop.hidden || !pop.contains(e.target)) return;
  const t = e.target;
  if (t.closest('[data-stickerclose]')) { pop.hidden = true; return; }
  const tab = t.closest('[data-stickertab]'); if (tab) { STK.tab = tab.dataset.stickertab; renderStickerGrid(); return; }
  if (t.closest('[data-stickerupload]')) { $('#stickerFile').click(); return; }
  const del = t.closest('[data-stickerdel]');
  if (del) { if (!confirm('Delete this sticker? Messages that already used it will keep showing it.')) return; try { await api('sticker_delete', { id: +del.dataset.stickerdel }); await refreshStickers(); } catch (er) { toast(er.msg || 'Could not delete.', 'err'); } return; }
  const unfav = t.closest('[data-stickerunfav]');
  if (unfav) { try { await api('sticker_delete', { id: +unfav.dataset.stickerunfav }); await refreshStickers(); } catch (er) { toast(er.msg || 'Could not remove.', 'err'); } return; }
  const send1 = t.closest('[data-stickersend]'), sendGif = t.closest('[data-stickergif]');
  if (send1 || sendGif) {
    if (!/^[cdg]:/.test(S.target)) { toast('Open a chat to send stickers.', 'err'); return; }
    try {
      if (send1) await api('sticker_send', { target: S.target, tok: send1.dataset.stickersend });
      else { const url = sendGif.dataset.stickergif; if (!/^https:\/\/(static\.klipy\.com|media\.klipy\.com)\//i.test(url)) { toast('That GIF URL is not trusted.', 'err'); return; } await api('send', { target: S.target, body: url }); }
      pop.hidden = true; S.again = true; schedule(true);
    } catch (er) { toast(er.msg || 'Could not send the sticker.', 'err'); }
  }
});
document.addEventListener('change', e => { if (e.target && e.target.id === 'stickerFile') { uploadStickerFiles(e.target.files); e.target.value = ''; } });
async function uploadSelectedFiles(files) { for(const file of [...files]) { if(file.size>8*1024*1024){toast(file.name+' is over the 8 MB limit.','err');continue;} const fd=new FormData();fd.append('target',S.target);fd.append('file',file);try{await api('attachment_upload',fd);toast('Uploaded '+file.name,'ok');}catch(e){toast(file.name+': '+e.msg,'err');}} S.again=true;schedule(true); }
function initPersonalBg(){const bg=store.get('personalBg');if(bg)applyPersonalBg(bg,store.get('bgDim')||'0.12');}

/* ---------------- views ---------------- */
function openTarget(t) {
  if (t.startsWith('d:')) unhideDm(+t.slice(2));
  S.target = t; S.lastId = 0; S.msgs = []; S.hasMore = false; S.peerRead = 0; S.readers = []; S.shownMax = 0; S.loading = t !== 'v';
  S.replyTo = null; const rb = $('#replyBar'); if (rb) rb.hidden = true;
  currentConv(); closeDrawers();
  $('#chatView').hidden = t === 'v'; $('#voiceView').hidden = t !== 'v';
  if (S.grp) loadGroupInfo(S.grp.id);
  renderHeader(); renderMembers(); renderComposer(); renderSidebar(true);
  if (t === 'v') renderVoiceView(true);
  else {
    renderMessages('bottom');
    $('#input').placeholder = S.dm ? `Message ${nm(S.dm.peer)}…  (Enter to send)` : S.grp ? `Message ${S.grp.name}…  (Enter to send)` : 'Message #general…  (Enter to send, Shift+Enter for a new line)';
    $('#input').focus({ preventScroll: true });
  }
  S.again = true; schedule();
}
function closeDrawers() { $('#sidebar').classList.remove('open'); $('#members').classList.remove('open'); $('#backdrop').hidden = true; }
async function loadGroupInfo(gid) {
  if (S.ginfoBusy) return; S.ginfoBusy = true;
  try { const r = await api('group_get', { group_id: gid }); S.ginfo[gid] = r.group; if (S.grp && S.grp.id === gid) renderMembers(); if (S.curGid === gid && !$('#modal').hidden && $('#ginfoBox')) renderGroupInfo(); }
  catch (e) { /* removed from group: poll handles navigation */ }
  finally { S.ginfoBusy = false; }
}

/* ---------------- polls ---------------- */
async function openPolls() {
  modal('Polls', '<div id="pollList"><div class="empty-s">Loading polls…</div></div><div class="divider"></div><form id="pollCreateForm"><label class="lbl">Question</label><input class="field" id="pollQuestion" maxlength="240" required placeholder="What should we do next?"><label class="lbl">Options (one per line, 2–8)</label><textarea class="field" id="pollOptions" rows="4" required placeholder="Option one\nOption two"></textarea><button class="btn primary" type="submit">Create poll</button></form>', true);
  const load=async()=>{const r=await api('poll_list',{target:S.target});$('#pollList').innerHTML=(r.polls||[]).map(po=>`<div class="poll-card"><b>${esc(po.question)}</b><div class="muted sm">${po.total} vote${po.total===1?'':'s'}</div>${po.options.map(op=>`<button class="poll-option ${op.mine?'selected':''}" data-poll-vote="${po.id}" data-option="${op.id}"><span>${esc(op.option_text)}</span><span>${op.votes}</span></button>`).join('')}</div>`).join('')||'<div class="empty-s">No polls in this conversation yet.</div>';};
  try{await load();}catch(e){$('#pollList').innerHTML=`<div class="notice err">${esc(e.msg||'Could not load polls.')}</div>`;}
  $('#pollCreateForm').addEventListener('submit',async e=>{e.preventDefault();const options=$('#pollOptions').value.split('\n').map(x=>x.trim()).filter(Boolean);try{await api('poll_create',{target:S.target,question:$('#pollQuestion').value,options});$('#pollQuestion').value='';$('#pollOptions').value='';toast('Poll created.','ok');await load();}catch(er){toast(er.msg||'Could not create poll.','err');}});
}

/* ---------------- modal + menu ---------------- */
function modal(title, html, wide) {
  $('#modalTitle').textContent = title; $('#modalBody').innerHTML = html;
  $('.modal-card').className = 'modal-card' + (wide ? ' wide' : ''); $('#modal').hidden = false;
}
function closeModal() { $('#modal').hidden = true; $('#modalBody').innerHTML = ''; S.curGid = 0; }
function showMenu(anchor, items) {
  closeMenu();
  const m = document.createElement('div'); m.id = 'menu'; m.className = 'menu';
  m.innerHTML = items.map(i => `<button class="menu-item ${i.danger ? 'danger' : ''}" data-act="${i.act}" ${i.uid ? `data-uid="${i.uid}"` : ''}>${ic(i.icon, 16)}<span>${esc(i.label)}</span></button>`).join('');
  document.body.appendChild(m);
  const r = anchor.getBoundingClientRect();
  m.style.top = (r.bottom + 6) + 'px'; m.style.right = Math.max(8, innerWidth - r.right) + 'px';
}
function closeMenu() { const m = $('#menu'); if (m) m.remove(); }
const findUser = id => S.members.find(m => m.id === id) || (S.convs.find(c => c.peer.id === id) || {}).peer || null;

/* ---------------- people picker (used by new DM, create group, add people) ---------------- */
function picker(box, opts) {
  const sel = new Map(), cache = new Map(); let tm; const exclude = new Set(opts.exclude || []);
  box.innerHTML = `<div class="chips"></div><input class="field" placeholder="Search people…" autocomplete="off" aria-label="Search people"><div class="results"></div>`;
  const chipsEl = $('.chips', box), q = $('input', box), res = $('.results', box);
  const chips = () => { chipsEl.innerHTML = [...sel.values()].map(u => `<span class="chip">${esc(nm(u))}<button type="button" data-unpick="${u.id}" aria-label="Remove ${esc(nm(u))}">×</button></span>`).join(''); opts.onChange && opts.onChange([...sel.keys()]); };
  const run = async () => {
    res.innerHTML = '<div class="empty-s">Searching…</div>';
    try {
      const r = await api('users', { q: q.value });
      r.users.forEach(u => cache.set(u.id, u));
      const list = r.users.filter(u => !exclude.has(u.id));
      res.innerHTML = list.length ? list.map(u => `<label class="pickrow">${av(u, 32, true)}<span class="name">${esc(nm(u))}<small>@${esc(u.username)}</small></span><input type="checkbox" data-pick="${u.id}" ${sel.has(u.id) ? 'checked' : ''}></label>`).join('') : '<div class="empty-s">No users found. Try a different name.</div>';
    } catch (e) { res.innerHTML = `<div class="empty-s">${esc(e.msg)}</div>`; }
  };
  box.addEventListener('change', e => { const cb = e.target.closest('[data-pick]'); if (!cb) return; const id = +cb.dataset.pick; cb.checked ? sel.set(id, cache.get(id)) : sel.delete(id); chips(); });
  box.addEventListener('click', e => { const x = e.target.closest('[data-unpick]'); if (x) { sel.delete(+x.dataset.unpick); chips(); const cb = $(`[data-pick="${x.dataset.unpick}"]`, box); if (cb) cb.checked = false; } });
  q.addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(run, 250); });
  run();
  return { ids: () => [...sel.keys()], focus: () => q.focus() };
}
function imageChoice(input, boxEl, maxMb, kind) {   // client-side preview + early validation (server re-validates everything)
  input.addEventListener('change', () => {
    const f = input.files[0]; if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) { toast('Use a JPEG, PNG or WebP image.', 'err'); input.value = ''; return; }
    if (f.size > maxMb * 1048576) { toast(`That image is larger than ${maxMb} MB.`, 'err'); input.value = ''; return; }
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => {
      const min = kind === 'banner' ? [300, 100] : [64, 64];
      if (img.width < min[0] || img.height < min[1]) { toast(`Image must be at least ${min[0]}×${min[1]} pixels.`, 'err'); input.value = ''; URL.revokeObjectURL(url); return; }
      boxEl.style.backgroundImage = `url(${url})`; boxEl.classList.add('has-img');
    };
    img.src = url;
  });
}

/* ---------------- new DM ---------------- */
function openNewDM() {
  modal('New message', '<div id="dmPick"></div>');
  const p = picker($('#dmPick'), {}); p.focus();
  $('#dmPick').addEventListener('change', e => { const cb = e.target.closest('[data-pick]'); if (cb && cb.checked) startDM(+cb.dataset.pick); });
}
async function startDM(id) {
  try {
    const r = await api('dm_open', { user_id: +id });
    if (!S.convs.find(c => c.id === r.conversation.id)) S.convs.unshift(r.conversation); else { const c = S.convs.find(x => x.id === r.conversation.id); c.blocked = r.conversation.blocked; }
    closeModal(); openTarget('d:' + r.conversation.id);
  } catch (e) { toast(e.msg, 'err'); }
}

/* ---------------- create group / group details ---------------- */
function openCreateGroup() {
  modal('Create group chat', `<form id="gForm" novalidate><div class="gicon-row"><label class="uploadbox round sq" id="gIconBox" data-tip="Choose a group icon (optional)">${ic('image', 24)}<input type="file" id="gIcon" accept="image/jpeg,image/png,image/webp" hidden></label>
    <div class="grow"><input class="field" id="gName" maxlength="40" placeholder="Group name" autocomplete="off" aria-label="Group name"><div class="muted sm">Optional icon: JPEG, PNG or WebP, up to 2 MB.</div></div></div>
    <div class="sec-title">Add people</div><div id="gPick"></div><div id="gErr" class="notice err" hidden></div>
    <button class="btn primary wide" id="gGo" type="submit" disabled>Create group</button></form>`);
  const go = $('#gGo'), name = $('#gName'); let ids = [];
  const check = () => { go.disabled = name.value.trim().length < 2 || !ids.length; };
  const p = picker($('#gPick'), { onChange: v => { ids = v; check(); } });
  name.addEventListener('input', check); imageChoice($('#gIcon'), $('#gIconBox'), 2, 'icon'); name.focus();
  $('#gForm').addEventListener('submit', async e => {
    e.preventDefault(); if (go.disabled) return;
    const fd = new FormData(); fd.append('name', name.value.trim()); fd.append('members', JSON.stringify(p.ids()));
    if ($('#gIcon').files[0]) fd.append('icon', $('#gIcon').files[0]);
    busy(go, true, 'Creating…'); $('#gErr').hidden = true;
    try { const r = await api('group_create', fd); S.ginfo[r.group.id] = r.group; S.groups.unshift({ id: r.group.id, name: r.group.name, icon: r.group.icon, mc: r.group.members.length, my_role: 'owner', last: '', last_name: '', last_mine: false, last_ts: 0, unread: 0, invite_policy: r.group.invite_policy }); closeModal(); openTarget('g:' + r.group.id); toast('Group created.', 'ok'); }
    catch (er) { $('#gErr').textContent = er.msg; $('#gErr').hidden = false; busy(go, false, ''); }
  });
}
const rankOf = r => ({ owner: 3, admin: 2, member: 1 }[r] || 0);
function openGroupInfo(gid) {
  S.curGid = gid; modal('Group details', '<div id="ginfoBox"><div class="empty-s">Loading…</div></div>', true);
  if (S.ginfo[gid]) renderGroupInfo(); loadGroupInfo(gid);
}
function renderGroupInfo() {
  const g = S.ginfo[S.curGid], box = $('#ginfoBox'); if (!g || !box) return;
  const mine = g.my_role, adminOk = rankOf(mine) >= 2;
  box.innerHTML = `<div class="ginfo-head">${gav(g, 64)}<div class="grow"><h3>${esc(g.name)}</h3><div class="muted">${g.members.length} members · you are ${esc(mine)}</div></div></div>
  ${adminOk ? `<div class="gsettings">
     <label class="lbl">Group name</label><div class="inline"><input class="field" id="gsName" maxlength="40" value="${esc(g.name)}"><button class="btn sm" data-act="gsave">Save</button></div>
     <label class="lbl">Group icon</label><div class="inline"><input type="file" id="gsIcon" accept="image/jpeg,image/png,image/webp" hidden><button class="btn sm" data-act="gicon">${ic('image', 14)} Upload icon</button>${g.icon ? '<button class="btn sm" data-act="gicon-remove">Remove icon</button>' : ''}</div>
     <label class="lbl">Who can invite people</label><select class="field" id="gsPolicy" data-act-change="gpolicy"><option value="members" ${g.invite_policy === 'members' ? 'selected' : ''}>All members</option><option value="admins" ${g.invite_policy === 'admins' ? 'selected' : ''}>Only admins</option></select></div>` : ''}
  <div class="sec-title">Members</div>
  <div class="mlist">${g.members.map(m => {
    const me = m.id === A.me.id, can = !me && adminOk && rankOf(m.role) < rankOf(mine);
    return `<div class="mrow"><button class="mem" data-profile="${m.id}">${av(m, 34, true)}<span class="name">${esc(nm(m))}${me ? ' (you)' : ''}<small>@${esc(m.username)}</small></span></button>
      <span class="rolebadge ${m.role}">${m.role}</span>
      ${mine === 'owner' && !me && m.role !== 'owner' ? `<button class="btn sm" data-act="grole" data-uid="${m.id}" data-role="${m.role === 'admin' ? 'member' : 'admin'}">${m.role === 'admin' ? 'Remove admin' : 'Make admin'}</button>` : ''}
      ${can ? `<button class="btn sm danger-o" data-act="gkick" data-uid="${m.id}">Remove</button>` : ''}</div>`;
  }).join('')}</div>
  <div class="btnrow">${g.invite_policy === 'members' || adminOk ? `<button class="btn" data-act="gadd">${ic('userPlus', 16)} Add people</button>` : ''}
    <button class="btn danger-o" data-act="gleave">Leave group</button>${mine === 'owner' ? '<button class="btn danger-o" data-act="gdelete">Delete group</button>' : ''}</div>`;
}
async function groupOp(action, body, okMsg) {
  try { const r = await api(action, body); if (r.group) { S.ginfo[r.group.id] = r.group; const gl = S.groups.find(x => x.id === r.group.id); if (gl) { gl.name = r.group.name; gl.icon = r.group.icon; gl.mc = r.group.members.length; gl.invite_policy = r.group.invite_policy; } renderGroupInfo(); renderSidebar(true); renderHeader(); renderMembers(); } if (okMsg) toast(okMsg, 'ok'); return r; }
  catch (e) { toast(e.msg, 'err'); }
}
function openAddPeople() {
  const gid = S.curGid || (S.grp && S.grp.id); if (!gid) return; S.curGid = gid;
  const g = S.ginfo[gid]; if (!g) return;
  modal('Add people', '<div id="apPick"></div><button class="btn primary wide" id="apGo" disabled>Add to group</button>');
  const p = picker($('#apPick'), { exclude: g.members.map(m => m.id), onChange: v => { $('#apGo').disabled = !v.length; } });
  $('#apGo').addEventListener('click', async () => { busy($('#apGo'), true, 'Adding…'); const r = await groupOp('group_add', { group_id: gid, user_ids: p.ids() }, 'People added.'); if (r) openGroupInfo(gid); else busy($('#apGo'), false, ''); });
}

/* ---------------- block / unblock ---------------- */
async function doBlock(uid) {
  const u = findUser(uid) || { name: 'this user' };
  if (!confirm(`Block ${nm(u)}?\n\n• They can't message or call you, or add you to groups.\n• Your existing chat history is kept.\n• In groups you share, their messages stay but are collapsed for you.\n• They are not notified.`)) return;
  try { await api('block', { user_id: uid }); toast(nm(u) + ' was blocked.', 'ok'); closeModal(); S.again = true; schedule(true); const c = S.convs.find(x => x.peer.id === uid); if (c) { c.blocked = 1; renderHeader(); renderComposer(); renderMembers(); renderSidebar(true); } }
  catch (e) { toast(e.msg, 'err'); }
}
async function doUnblock(uid, refreshList) {
  try { await api('unblock', { user_id: uid }); toast('User unblocked.', 'ok'); const c = S.convs.find(x => x.peer.id === uid); if (c) { c.blocked = 0; renderHeader(); renderComposer(); renderMembers(); renderSidebar(true); } S.again = true; schedule(true); if (refreshList) openBlocked(); }
  catch (e) { toast(e.msg, 'err'); }
}
async function openBlocked() {
  modal('Blocked users', '<div class="results" id="blList"><div class="empty-s">Loading…</div></div><p class="muted sm">Blocked people can’t message or call you or add you to groups. They are not told.</p>');
  try {
    const r = await api('blocked_list');
    $('#blList').innerHTML = r.users.length ? r.users.map(u => `<div class="mrow">${av(u, 34)}<span class="name grow">${esc(nm(u))}<small>@${esc(u.username)}</small></span><button class="btn sm" data-act="unblock-list" data-uid="${u.id}">Unblock</button></div>`).join('') : `<div class="state" style="padding:24px">${ic('check', 28)}<h3>No blocked users</h3><div>You haven’t blocked anyone.</div></div>`;
  } catch (e) { $('#blList').innerHTML = `<div class="empty-s">${esc(e.msg)}</div>`; }
}

/* ---------------- profiles ---------------- */
async function openProfile(id) {
  modal('', '<div class="empty-s" style="padding:40px">Loading profile…</div>', false); $('.modal-card').classList.add('profile');
  try {
    const r = await api('profile_get', { user_id: id }), u = r.user, mine = id === A.me.id;
    const banner = r.banner ? `background-image:url(${media(r.banner)})` : `background:${esc(colorOf(u))}`;
    $('#modalBody').innerHTML = `<div class="pcard"><div class="pbanner ${r.banner ? '' : 'plain'}" style="${banner}"></div>
      <div class="phead">${av(u, 88, true)}<div class="pnames"><h3>${esc(nm(u))}${r.is_admin ? '<span class="rolebadge admin">admin</span>' : ''}</h3><div class="muted">@${esc(u.username)}${r.pronouns ? ' · ' + esc(r.pronouns) : ''}</div></div></div>
      ${(r.roles && r.roles.length) ? `<div class="phead-roles">${roleChips(r)}</div>` : ''}
      ${r.bio ? `<div class="pbio">${esc(r.bio)}</div>` : mine ? '<div class="pbio muted">You haven’t written a bio yet.</div>' : ''}
      <div class="pmeta">${u.online ? '<span class="ok">● Online</span>' : '○ Offline'}${r.since ? ' · Member since ' + new Date(r.since * 1000).toLocaleDateString([], { month: 'long', year: 'numeric' }) : ''}</div>
      <div class="pacts">${mine ? `<button class="btn primary" data-act="editprofile">${ic('edit', 16)} Edit profile</button>`
        : `<button class="btn primary" data-dm="${id}" ${r.blocked ? 'disabled' : ''}>${ic('send', 16)} Message</button>
           <button class="btn ${r.blocked ? '' : 'danger-o'}" data-act="${r.blocked ? 'unblock-profile' : 'block'}" data-uid="${id}">${ic('ban', 16)} ${r.blocked ? 'Unblock user' : 'Block user'}</button><button class="btn" data-report-user="${id}">Report profile</button>`}</div></div>`;
    S.members = S.members.map(m => m.id === id ? { ...m, ...u } : m);
  } catch (e) { $('#modalBody').innerHTML = `<div class="notice err">${esc(e.msg)}</div>`; }
}
async function openEditProfile() {
  modal('Edit profile', '<div class="empty-s" style="padding:30px">Loading…</div>', true);
  let r; try { r = await api('profile_get', { user_id: A.me.id }); } catch (e) { $('#modalBody').innerHTML = `<div class="notice err">${esc(e.msg)}</div>`; return; }
  const u = r.user, sw = ['#7c3aed', '#8b5cf6', '#6366f1', '#2563eb', '#0ea5e9', '#c026d3', '#db2777', '#64748b'];
  let color = u.color || '';
  $('#modalBody').innerHTML = `<form id="pForm" novalidate>
    <div class="uploadbox banner ${r.banner ? 'has-img' : ''}" id="pBannerBox" style="${r.banner ? `background-image:url(${media(r.banner)})` : ''}"><label class="ub-btn">${ic('image', 16)} Change banner<input type="file" id="pBanner" accept="image/jpeg,image/png,image/webp" hidden></label>
      ${r.banner ? '<button type="button" class="ub-btn rm" data-act="rm-banner">Remove</button>' : ''}</div>
    <div class="avrow"><label class="uploadbox round ${u.avatar ? 'has-img' : ''}" id="pAvBox" style="${u.avatar ? `background-image:url(${media(u.avatar)})` : `background-color:${esc(colorOf(u))}`}">${u.avatar ? '' : esc(nm(u)[0].toUpperCase())}<span class="ub-cam">${ic('image', 14)}</span><input type="file" id="pAvatar" accept="image/jpeg,image/png,image/webp" hidden></label>
      <div class="muted sm">Avatar: JPEG, PNG or WebP, up to 2 MB, at least 64×64.<br>Banner: up to 4 MB, at least 300×100.${u.avatar ? ' <button type="button" class="linkbtn" data-act="rm-avatar">Remove avatar</button>' : ''}</div></div>
    <label class="lbl">Display name <span class="muted">(your unique username <b>@${esc(u.username)}</b> doesn’t change)</span></label><input class="field" id="pName" maxlength="32" value="${esc(u.name === u.username ? '' : u.name)}" placeholder="${esc(u.username)}">
    <label class="lbl">Status / bio <span class="muted" id="pBioN"></span></label><textarea class="field" id="pBio" maxlength="160" rows="3" placeholder="Say something about yourself">${esc(r.bio)}</textarea>
    <label class="lbl">Pronouns <span class="muted">(optional)</span></label><input class="field" id="pPron" maxlength="24" value="${esc(r.pronouns)}" placeholder="e.g. she/her, they/them">
    <label class="lbl">Accent color</label><div class="swatches" id="pSw">${sw.map(c => `<button type="button" class="swatch ${c === color ? 'sel' : ''}" style="background:${c}" data-pcolor="${c}" aria-label="Color ${c}"></button>`).join('')}<button type="button" class="swatch none ${color === '' ? 'sel' : ''}" data-pcolor="" aria-label="Automatic color">A</button></div>
    <div id="pErr" class="notice err" hidden></div>
    <div class="btnrow"><button class="btn primary" id="pGo" type="submit">Save changes</button><button class="btn" type="button" data-act="closemodal">Cancel</button></div></form>`;
  let rmA = false, rmB = false;
  imageChoice($('#pAvatar'), Object.assign($('#pAvBox'), {}), 2, 'avatar'); imageChoice($('#pBanner'), $('#pBannerBox'), 4, 'banner');
  const bioN = () => { $('#pBioN').textContent = $('#pBio').value.length + '/160'; }; bioN(); $('#pBio').addEventListener('input', bioN);
  $('#pSw').addEventListener('click', e => { const b = e.target.closest('[data-pcolor]'); if (!b) return; color = b.dataset.pcolor; $$('.swatch', $('#pSw')).forEach(s => s.classList.toggle('sel', s === b)); });
  $('#modalBody').addEventListener('click', e => { const a = e.target.closest('[data-act]'); if (!a) return; if (a.dataset.act === 'rm-banner') { rmB = true; $('#pBannerBox').style.backgroundImage = ''; $('#pBannerBox').classList.remove('has-img'); $('#pBanner').value = ''; a.remove(); } if (a.dataset.act === 'rm-avatar') { rmA = true; $('#pAvBox').style.backgroundImage = ''; $('#pAvBox').style.backgroundColor = colorOf(u); $('#pAvatar').value = ''; a.remove(); } });
  $('#pForm').addEventListener('submit', async e => {
    e.preventDefault(); const go = $('#pGo'); busy(go, true, 'Saving…'); $('#pErr').hidden = true;
    const fd = new FormData(); fd.append('display_name', $('#pName').value); fd.append('bio', $('#pBio').value); fd.append('pronouns', $('#pPron').value); fd.append('color', color);
    if ($('#pAvatar').files[0]) fd.append('avatar', $('#pAvatar').files[0]); else if (rmA) fd.append('remove_avatar', '1');
    if ($('#pBanner').files[0]) fd.append('banner', $('#pBanner').files[0]); else if (rmB) fd.append('remove_banner', '1');
    try { const res = await api('profile_save', fd); Object.assign(A.me, res.user, { is_admin: A.me.is_admin }); toast('Profile saved.', 'ok'); renderHeader(); renderSidebar(true); S.again = true; schedule(true); openProfile(A.me.id); }
    catch (er) { $('#pErr').textContent = er.msg; $('#pErr').hidden = false; busy(go, false, ''); }
  });
}

/* ---------------- presence controls (saved per browser) ---------------- */
function presencePrefs(){try{return JSON.parse(store.get('presencePrefs')||'{}')}catch(_){return {}}}
function savePresencePrefs(v){store.set('presencePrefs',JSON.stringify({...presencePrefs(),...v}));}
function openPresenceSettings(){
 const p=presencePrefs(), state=p.state||'online';
 modal('Online status & presence', `<p class="muted">Choose how you want to appear on Vexa on this device. These preferences are currently local to this browser and do not change the server-wide online indicator.</p><label class="lbl">Status</label><div class="presence-options">${[['online','🟢','Online'],['idle','🌙','Idle'],['dnd','⛔','Do not disturb'],['invisible','⚫','Appear offline']].map(([v,i,l])=>`<label class="presence-option"><input type="radio" name="presenceState" value="${v}" ${state===v?'checked':''}><span>${i}</span><b>${l}</b></label>`).join('')}</div><label class="lbl" for="presenceNote">Custom status</label><input id="presenceNote" class="field" maxlength="80" placeholder="What are you up to?" value="${esc(p.note||'')}"><div class="row end" style="margin-top:14px"><button class="btn" data-act="presence-clear">Clear status</button><button class="btn primary" id="presenceSave">Save status</button></div>`);
 $('#presenceSave')?.addEventListener('click',()=>{const selected=$('input[name="presenceState"]:checked')?.value||'online';savePresencePrefs({state:selected,note:$('#presenceNote').value.trim()});closeModal();renderSidebar(true);toast('Presence preferences saved on this device.','ok');});
}

/* ---------------- settings ---------------- */
function openSettings() {
  modal('Settings', `<div class="settings-redesign"><div class="settings-hero"><span class="settings-eyebrow">YOUR SPACE · YOUR RULES</span><h2>Make VEXA yours.</h2><p>Personalize how everything looks, sounds, and feels.</p></div><div class="srow-top">${av(A.me, 52, true)}<div class="grow"><b>${esc(nm(A.me))}</b><div class="muted">@${esc(A.me.username)}</div></div><button class="btn sm" data-act="editprofile">${ic('edit', 14)} Edit profile</button></div>
    <div class="setrow"><div>Online status &amp; presence<small>Choose a local status and custom note</small></div><button class="btn sm" data-act="presence">Customize</button></div><div class="setrow"><div>Appearance<small>Application-wide colors and accent theme</small></div><button class="btn sm" data-act="themes">Customize</button></div><div class="setrow"><div>Backgrounds<small>Wallpapers, custom images, blur and dimming</small></div><button class="btn sm" data-act="background">Customize</button></div><div class="setrow"><div>Blocked users<small>Review and unblock people</small></div><button class="btn sm" data-act="blocked">Manage</button></div>
    <div class="setrow"><div>Browser tab icon<small>Upload an image for the small icon beside your browser tab name</small></div><div class="row"><input type="file" id="vexaTabIconFile" accept="image/png,image/jpeg,image/webp,image/x-icon" hidden><button class="btn sm" data-act="tabicon-pick">Change icon</button><button class="btn sm" data-act="tabicon-reset">Reset</button></div></div>
    <div class="setrow"><div>Browser tab name<small>Customize the title shown on this browser tab (saved on this device)</small></div><div class="row"><input class="field" id="vexaTabName" maxlength="48" placeholder="VEXA" value="${esc(store.get('vexaTabTitle') || '')}" style="width:150px"><button class="btn sm" data-act="tabname-save">Save</button><button class="btn sm" data-act="tabname-reset">Reset</button></div></div>
    <div class="setrow"><div>Notification sound<small>Beep for new messages</small></div><button class="btn sm" data-act="togglesound">${soundOn() ? 'On' : 'Off'}</button></div>
    <div class="setrow"><div>Button sounds<small>Satisfying hover ticks and clicks on buttons</small></div><button class="btn sm" data-act="toggleuisound">${window.VXUISound && VXUISound.isOn() ? 'On' : 'Off'}</button></div>
    <div class="setrow"><div>Button sound style<small>Aether: deep, soft sub-bass and pad tones. Clicky: mechanical clicks.</small></div><button class="btn sm" data-act="uisoundstyle">${window.VXUISound && VXUISound.style() === 'clicky' ? 'Clicky' : 'Aether'}</button></div>
    <div class="setrow sound-volume-row"><div>Button sound volume<small>Independent of notification volume <b id="uiSoundVolOut">${Math.round((window.VXUISound ? VXUISound.volume() : .5) * 100)}%</b></small></div><input id="uiSoundVolume" type="range" min="0" max="1" step="0.01" value="${window.VXUISound ? VXUISound.volume() : .5}" aria-label="Button sound volume"><button class="btn sm" data-act="previewuisound">Preview</button></div>
    <div class="setrow"><div>Hover sounds<small>Play a soft tone when hovering buttons (clicks stay on)</small></div><button class="btn sm" data-act="toggleuihover">${window.VXUISound && VXUISound.hoverOn() ? 'On' : 'Off'}</button></div>
    <div class="setrow sound-volume-row"><div>Notification volume<small>Adjust ringtone and message sound level</small></div><input id="soundVolume" type="range" min="0" max="1" step="0.05" value="${soundVolume()}" aria-label="Notification volume"><button class="btn sm" data-act="previewsound">Preview</button></div>
    <div class="setrow"><div>Test alerts<small>Plays the message sound and shows a sample pop-up</small></div><button class="btn sm" data-act="testnotif">Test</button></div>
    <div class="setrow"><div>Desktop notifications permission<small>Allow browser notifications when Vexa is in the background</small></div><button class="btn sm" data-act="notifperm">${('Notification' in window) ? (Notification.permission === 'granted' ? 'Enabled' : 'Enable') : 'Unsupported'}</button></div>
    <div class="notification-prefs"><h4>Notification preferences</h4><label class="checkrow"><input type="checkbox" data-notif-pref="inApp" ${notificationPrefs().inApp?'checked':''}> In-app message popups</label><label class="checkrow"><input type="checkbox" data-notif-pref="desktop" ${notificationPrefs().desktop?'checked':''}> Desktop message and call alerts</label><label class="checkrow"><input type="checkbox" data-notif-pref="titleFlash" ${notificationPrefs().titleFlash?'checked':''}> Flash the browser tab title for new messages and calls</label><label class="checkrow"><input type="checkbox" data-notif-pref="callVibration" ${notificationPrefs().callVibration?'checked':''}> Vibrate for incoming calls on supported devices</label><small>Preferences are saved in this browser on this device.</small></div>
    <div class="setrow"><div>Test microphone &amp; camera<small>Checks permissions before a call</small></div><button class="btn sm" data-act="testdevices">Run test</button></div>
    <div class="setrow"><div>Polls<small>Create a poll or vote in this conversation</small></div><button class="btn sm" data-act="polls">Open polls</button></div>
    <div class="setrow"><div>Feedback &amp; bug reports<small>Send a suggestion or report a problem to the Vexa team</small></div><button class="btn sm" data-act="feedback">Send feedback</button></div>
    <div class="setrow"><div>Connection<small>Updates by polling every ${A.pollMs / 1000}s (1.2s during calls). No WebSockets on free hosting.</small></div></div>
    <div class="setrow"><div>Account</div><button class="btn sm danger" data-act="logout">${ic('logout', 14)} Log out</button></div></div>`);
  $$('.notification-prefs [data-notif-pref]').forEach(input => input.addEventListener('change', () => {
    saveNotificationPrefs({ [input.dataset.notifPref]: input.checked });
    toast('Notification preference saved on this device.', 'ok');
  }));
}

/* ---------------- friends and personal themes ---------------- */
async function openFriends(tab='online') {
  modal('Friends', `<div class="friend-tabs">${[['online','Online'],['all','All Friends'],['pending','Pending'],['add','Add Friend']].map(([k,v])=>`<button class="tab ${tab===k?'active':''}" data-ftab="${k}">${v}${k==='pending'&&S.friendCount?` <span class="badge">${S.friendCount}</span>`:''}</button>`).join('')}</div><div id="friendsBody"><div class="empty-s">Loading…</div></div>`, true);
  const body=$('#friendsBody');
  try {
    const r=await api('friends_list'); S.friendCount=r.incoming||0;
    const render=t=>{
      $$('.friend-tabs .tab').forEach(b=>b.classList.toggle('active',b.dataset.ftab===t));
      if(t==='add'){body.innerHTML=`<form id="friendFindForm"><label class="lbl">Find a username</label><div class="row"><input class="field grow" id="friendQuery" maxlength="32" placeholder="Enter exact or partial username" autocomplete="off"><button class="btn primary" type="submit">Search</button></div></form><div id="friendSearchResults" class="results"><div class="empty-s">Search for someone to send a request.</div></div>`; $('#friendFindForm').addEventListener('submit',async e=>{e.preventDefault();const q=$('#friendQuery').value.trim();const list=$('#friendSearchResults');if(!q){list.innerHTML='<div class="empty-s">Enter a username.</div>';return;}list.innerHTML='<div class="empty-s">Searching…</div>';try{const sr=await api('users',{q});list.innerHTML=sr.users.map(u=>`<div class="mrow">${av(u,36,true)}<span class="grow name">${esc(nm(u))}<small>@${esc(u.username)}</small></span><button class="btn sm primary" data-frequest="${u.id}">Send request</button></div>`).join('')||'<div class="empty-s">No matching users found.</div>'; }catch(er){list.innerHTML=`<div class="notice err">${esc(er.msg)}</div>`;}});return;}
      const list=r.items||[];let chosen=list.filter(x=>x.status==='accepted');if(t==='online')chosen=chosen.filter(x=>x.user.online);if(t==='pending')chosen=list.filter(x=>x.status==='pending');
      if(t==='pending'){body.innerHTML=chosen.map(x=>`<div class="mrow">${av(x.user,38,true)}<span class="grow name">${esc(nm(x.user))}<small>@${esc(x.user.username)} · ${x.incoming?'Incoming request':'Request sent'}</small></span>${x.incoming?`<button class="btn sm primary" data-frespond="${x.id}" data-decision="accept">Accept</button><button class="btn sm danger-o" data-frespond="${x.id}" data-decision="decline">Decline</button>`:'<span class="muted sm">Pending</span>'}</div>`).join('')||'<div class="empty-s">No pending friend requests.</div>';return;}
      body.innerHTML=chosen.map(x=>`<div class="mrow">${av(x.user,38,true)}<span class="grow name">${esc(nm(x.user))}<small>@${esc(x.user.username)} · ${x.user.online?'Online':'Offline'}</small></span><button class="btn sm" data-fdm="${x.user.id}">Message</button><button class="btn sm danger-o" data-fremove="${x.user.id}">Remove</button></div>`).join('')||`<div class="empty-s">${t==='online'?'No friends are online right now.':'You have no friends yet. Use Add Friend to find people.'}</div>`;
    }; render(tab);
    $$('.friend-tabs .tab').forEach(b=>b.addEventListener('click',()=>openFriends(b.dataset.ftab)));
  }catch(e){body.innerHTML=`<div class="notice err">${esc(e.msg)}</div>`;}
}
function applyTheme(theme){
  const t=theme||{};const presets={purple:['#8b5cf6','#a78bfa','#08080d','#0e1019'],blue:['#3b82f6','#93c5fd','#080b12','#101827'],red:['#ef4444','#fca5a5','#100909','#1b1115'],green:['#22c55e','#86efac','#07100b','#101a14'],pink:['#ec4899','#f9a8d4','#10080e','#1c1019'],black:['#a1a1aa','#d4d4d8','#050505','#0b0b0d']};const v=presets[t.preset]||presets.purple;const accent=t.preset==='custom'?(t.accent||v[0]):(t.accent||v[0]);const root=document.documentElement;
  root.style.setProperty('--accent',accent);root.style.setProperty('--accent2',t.preset==='custom'?accent:(v[1]||accent));root.style.setProperty('--soft',accent+'24');root.style.setProperty('--bg0',v[2]);root.style.setProperty('--bg1',v[3]);root.style.setProperty('--bg2',mixColor(v[3],accent,.10));root.style.setProperty('--bg3',mixColor(v[3],accent,.19));root.style.setProperty('--line',mixColor(v[3],accent,.28));root.style.setProperty('--glow',`0 0 0 1px ${accent}55,0 0 18px ${accent}22`);root.style.setProperty('--chat-bg',t.chat||v[2]);S.theme={...t,preset:t.preset||'purple',accent,chat:t.chat||''};applyBackground(t.background||bgState());const currentBg=bgState();if(currentBg.adaptTheme&&currentBg.image&&_sampledWallpaper!==currentBg.image)adaptThemeToWallpaper(currentBg.image);
}
function mixColor(a,b,p){const c=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));try{const A=c(a),B=c(b);return '#'+A.map((v,i)=>Math.round(v*(1-p)+B[i]*p).toString(16).padStart(2,'0')).join('')}catch(_){return a}}
async function openThemes(){try{const r=await api('theme_get');S.theme=r.theme||S.theme;}catch(e){}const t=S.theme;modal('Appearance',`<p class="muted">These colors apply only to your account.</p><div class="theme-grid">${[['purple','Default purple','#8b5cf6'],['blue','Blue','#3b82f6'],['red','Red','#ef4444'],['green','Green','#22c55e'],['pink','Pink','#ec4899'],['black','Midnight black','#a1a1aa']].map(([k,n,c])=>`<button class="theme-choice ${t.preset===k?'selected':''}" data-theme="${k}" data-accent="${c}"><i style="background:${c}"></i><span>${n}</span></button>`).join('')}</div><label class="lbl">Custom accent</label><div class="row"><input type="color" id="themeAccent" value="${esc(t.accent||'#8b5cf6')}"><span class="muted">Buttons, selected items, focus rings</span></div><label class="lbl">Chat panel background (optional)</label><div class="row"><input type="color" id="themeChat" value="${esc(t.chat||'#08080d')}"><button class="btn sm" data-act="theme-chat-clear">Use theme default</button></div><div class="theme-preview"><button class="btn primary">Preview button</button><span class="item active">Selected conversation</span></div><div class="row end"><button class="btn" data-act="theme-reset">Reset default</button><button class="btn primary" data-act="theme-save">Save theme</button></div>`);
  $$('.theme-choice').forEach(b=>b.addEventListener('click',()=>{S.theme.preset=b.dataset.theme;S.theme.accent=b.dataset.accent;applyTheme(S.theme);$$('.theme-choice').forEach(x=>x.classList.toggle('selected',x===b));}));$('#themeAccent').addEventListener('input',e=>{S.theme.preset='custom';S.theme.accent=e.target.value;applyTheme(S.theme);});$('#themeChat').addEventListener('input',e=>{S.theme.chat=e.target.value;applyTheme(S.theme);});
}
async function saveTheme(){try{const localBg=S.theme.background||bgState();const r=await api('theme_save',{theme:S.theme});const saved=r.theme||S.theme;if(!saved.background?.image&&localBg.image?.startsWith('data:'))saved.background={...saved.background,...localBg};applyTheme(saved);applyBackground(saved.background||localBg);toast('Appearance saved. Built-in wallpaper settings sync to your account; uploaded images stay on this browser.','ok');closeModal();}catch(e){toast(e.msg,'err');}}

async function openFeedbackForm(){modal('Send feedback',`<form id="feedbackForm"><label class="lbl">Category</label><select class="field" id="feedbackCategory"><option value="bug">Bug report</option><option value="suggestion">Suggestion</option><option value="usability">Usability problem</option><option value="other">Other</option></select><label class="lbl">Title</label><input class="field" id="feedbackTitle" maxlength="120" required placeholder="Short summary"><label class="lbl">Details</label><textarea class="field" id="feedbackBody" maxlength="3000" required rows="5" placeholder="What happened, or what would you like to see?"></textarea><p class="muted sm">Your username is attached so staff can follow up. Do not include passwords or private information.</p><div class="row end"><button class="btn primary" type="submit">Submit feedback</button></div></form>`);$('#feedbackForm').addEventListener('submit',async e=>{e.preventDefault();const b=e.currentTarget.querySelector('button[type=submit]');busy(b,true,'Sending…');try{await api('admin_console_feedback_submit',{category:$('#feedbackCategory').value,title:$('#feedbackTitle').value,body:$('#feedbackBody').value});toast('Feedback submitted. Thank you!','ok');closeModal();}catch(er){toast(er.msg||'Could not submit feedback.','err');}finally{busy(b,false,'');}});}

/* ---------------- admin access ---------------- */
function openAdmin() { if (A.me.is_admin) openAdminPanel(); else openAdminCode(); }
function openAdminCode() {
  modal('Admin access', `<form id="adForm" novalidate><p class="muted">Enter the administrator access code. It is verified on the server and never stored in the browser.</p>
    <div class="pwrow">${ic('lock', 18)}<input class="field" id="adCode" type="password" autocomplete="off" placeholder="Access code" aria-label="Administrator access code" maxlength="200"></div>
    <div id="adErr" class="notice err" hidden></div><button class="btn primary wide" id="adGo" type="submit">Verify</button></form>`);
  $('#adCode').focus();
  $('#adForm').addEventListener('submit', async e => {
    e.preventDefault(); const code = $('#adCode').value; if (!code) { $('#adErr').textContent = 'Enter the access code.'; $('#adErr').hidden = false; return; }
    const go = $('#adGo'); busy(go, true, 'Verifying…'); $('#adErr').hidden = true;
    try { await api('admin_verify', { code }); $('#adCode').value = ''; A.me.is_admin = true; toast('Administrator access granted.', 'ok'); renderHeader(); openAdminPanel(); if (S.target.startsWith('c:')) renderMessages('auto'); }
    catch (er) { $('#adErr').textContent = er.msg; $('#adErr').hidden = false; busy(go, false, ''); $('#adCode').value = ''; $('#adCode').focus(); }
  });
}
async function openAdminPanel(tab = 'users') {
  modal('Admin panel', '<p><a class="btn primary" href="admin.php">Open full Admin Dashboard ↗</a></p><div class="tabs"><button class="tab" data-adtab="users">Users</button><button class="tab" data-adtab="groups">Groups</button><button class="tab" data-adtab="code">Access code</button></div><div id="adBody"><div class="empty-s">Loading…</div></div>', true);
  $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.adtab === tab));
  const body = $('#adBody');
  try {
    const ov = await api('admin_overview');
    const st = ov.stats, stats = `<div class="stats">${[['Users', st.users], ['Online', st.online], ['Messages', st.messages], ['Groups', st.groups], ['Admins', st.admins]].map(x => `<div><b>${x[1]}</b><span>${x[0]}</span></div>`).join('')}</div>`;
    if (tab === 'users') {
      body.innerHTML = stats + `<input class="field" id="adQ" placeholder="Search users…" aria-label="Search users"><div class="results" id="adList"></div>`;
      const run = async () => { const r = await api('admin_users', { q: $('#adQ').value }); $('#adList').innerHTML = r.users.map(u => `<div class="mrow">${av(u, 32, true)}<span class="name grow">${esc(nm(u))}<small>@${esc(u.username)}${u.suspended ? ' · suspended' : ''}</small></span>${u.is_admin ? '<span class="rolebadge admin">admin</span>' : ''}
        ${u.id === A.me.id ? '' : `<button class="btn sm" data-adop="${u.is_admin ? 'revoke' : 'grant'}" data-uid="${u.id}">${u.is_admin ? 'Revoke admin' : 'Make admin'}</button>${u.is_admin ? '' : `<button class="btn sm danger-o" data-adop="${u.suspended ? 'unsuspend' : 'suspend'}" data-uid="${u.id}">${u.suspended ? 'Restore' : 'Suspend'}</button>`}`}</div>`).join('') || '<div class="empty-s">No users found.</div>'; };
      let tm; $('#adQ').addEventListener('input', () => { clearTimeout(tm); tm = setTimeout(run, 250); }); run();
    } else if (tab === 'groups') {
      body.innerHTML = stats + `<div class="results">${ov.groups.map(g => `<div class="mrow">${gav({ name: g.name, icon: g.icon }, 32)}<span class="name grow">${esc(g.name)}<small>${g.mc} members</small></span><button class="btn sm danger-o" data-adgroup="${g.id}">Delete</button></div>`).join('') || '<div class="empty-s">No groups yet.</div>'}</div><p class="muted sm">Admins can remove groups but cannot read private conversations through this panel.</p>`;
    } else {
      body.innerHTML = stats + `<form id="acForm" novalidate><label class="lbl">Current access code</label><input class="field" id="acCur" type="password" autocomplete="off"><label class="lbl">New access code (10+ characters)</label><input class="field" id="acNew" type="password" autocomplete="off"><div id="acMsg" class="notice" hidden></div><button class="btn primary" id="acGo" type="submit">Change code</button></form><p class="muted sm">Existing administrators keep their role. If you ever forget the code, reset it from install.php.</p>`;
      $('#acForm').addEventListener('submit', async e => { e.preventDefault(); const go = $('#acGo'), m = $('#acMsg'); busy(go, true, 'Saving…'); try { await api('admin_set_code', { current: $('#acCur').value, new: $('#acNew').value }); m.className = 'notice ok'; m.textContent = 'Access code changed.'; m.hidden = false; $('#acCur').value = $('#acNew').value = ''; } catch (er) { m.className = 'notice err'; m.textContent = er.msg; m.hidden = false; } busy(go, false, ''); });
    }
  } catch (e) { body.innerHTML = `<div class="notice err">${esc(e.msg)}</div>`; if (e.code === 403) { A.me.is_admin = false; renderHeader(); } }
}

/* ---------------- polling ---------------- */
async function tick() {
  if (S.polling) return;
  S.polling = true;
  try {
    const r = await api('poll', { target: S.target, after: S.lastId, edits_since: S.editSince, sig: S.sig, call: S.call ? S.call.id : 0, voice: S.inVoice ? 1 : 0, muted: S.voiceMuted ? 1 : 0, cam: S.inVoice && V.local && V.local.getVideoTracks().some(t => t.enabled) ? 1 : 0, read: document.hidden ? 0 : 1, full: (S.n++ % 3 === 0) ? 1 : 0, ...vxPollParams() });
    S.offline = 0; $('#banner').hidden = true;
    handlePoll(r);
  } catch (e) {
    S.offline++;
    if (S.offline >= 2) { const b = $('#banner'); b.className = 'banner'; b.textContent = 'Connection problem: ' + (e.msg || 'retrying…') + ' Retrying automatically.'; b.hidden = false; }
  } finally { S.polling = false; schedule(); }
}
function schedule(now) {
  clearTimeout(S.timer);
  const live = S.call || S.inVoice || S.incoming;
  let ms = live ? 1200 : (document.hidden ? 10000 : A.pollMs);
  if (S.again) { ms = 60; S.again = false; }
  if (S.offline) ms = Math.min(15000, 2000 * S.offline);
  S.timer = setTimeout(tick, now ? 0 : ms);
}
let sigQ = Promise.resolve();
function handlePoll(r) {
  VXH.onPoll.forEach(f => { try { f(r); } catch (e) { console.error(e); } });
  if (r.target === S.target && Array.isArray(r.edit_updates)) {
    let changed = false;
    r.edit_updates.forEach(u => { const m = S.msgs.find(x => x.id === u.id); if (m && u.edited_ts >= (m.edited_ts || 0)) { if (m.body !== u.body || m.edited_ts !== u.edited_ts) changed = true; m.body = u.body; m.edited_ts = u.edited_ts; } });
    if (typeof r.edit_time === 'number') S.editSince = Math.max(0, r.edit_time - 1);
    if (changed && !S.editing) renderMessages('keep');
  }
  if (r.target === S.target && r.messages) {
    const fresh = r.messages.filter(m => m.id > S.lastId);
    const pr = r.peer_read || 0, prChanged = pr !== S.peerRead; S.peerRead = pr;
    const rd = r.readers ? JSON.stringify(r.readers) : ''; const rdChanged = rd !== JSON.stringify(S.readers); if (r.readers) S.readers = r.readers;
    if (r.initial && S.loading) { S.msgs = fresh; S.loading = false; S.hasMore = fresh.length >= 50; }
    else {
      // A periodic full snapshot is for reconciliation, not a reason to replace
      // the live DOM. Replacing it destroys audio/iframe elements and resets
      // voice-message playback and embedded media. Only append genuinely new IDs.
      if (fresh.length) S.msgs = S.msgs.concat(fresh);
    }
    if (fresh.length) {
      S.lastId = fresh[fresh.length - 1].id;
      const incomingMsgs = fresh.filter(m => Number(m.user_id || m.sender_id || 0) !== A.me.id);
      if (incomingMsgs.length && !document.hidden && S.target === r.target) { /* active conversation: intentionally silent */ }
      else if (incomingMsgs.length) {
        const m = incomingMsgs[incomingMsgs.length - 1];
        const conv = S.target.startsWith('d:') ? S.dm : null;
        if (soundOn()) messageTone();
        const sender = m.username || m.display_name || (conv && conv.peer ? nm(conv.peer) : 'New message');
        headerNotice(`<span class="notice-title">${esc(sender)}</span><span class="notice-sub">${esc(String(m.body || m.content || 'Sent you a message').slice(0,90))}</span><span class="notice-actions"><button class="btn sm primary" data-notice-action="open">Open</button><button class="icon-btn" data-notice-action="dismiss" aria-label="Dismiss notification">×</button></span>`, 'message', 'msg-'+m.id);
        if (document.hidden) { desktopNotify(sender, previewText(m.body || m.content || 'Sent you a message'), 'msg-' + S.target, null); flashTitle('💬 ' + sender, 'msg'); }
      }
    }
    if (fresh.length || prChanged || rdChanged || (r.initial && !S.msgs.length && !$('#msgs .state'))) renderMessages(S.shownMax === 0 ? 'bottom' : 'auto');
  }
  if (r.announcement && $('#announcementBar')) { const an=r.announcement, bar=$('#announcementBar'); if (!bar.dataset.id || bar.dataset.id !== String(an.id)) { bar.dataset.id=String(an.id); const dismissed=sessionStorage.getItem('vexa-announcement-dismissed-'+an.id)==='1'; bar.hidden=dismissed; bar.innerHTML=`<div class="announcement-inner"><span class="announcement-tag">ANNOUNCEMENT</span><div><b>${esc(an.title)}</b><p>${esc(an.body)}</p></div><button class="icon-btn" id="dismissAnnouncement" aria-label="Dismiss announcement">×</button></div>`; $('#dismissAnnouncement')?.addEventListener('click',()=>{sessionStorage.setItem('vexa-announcement-dismissed-'+an.id,'1');bar.hidden=true;}); } } else if ($('#announcementBar')) $('#announcementBar').hidden=true;
  if (typeof r.friend_requests==='number') { const old=S.friendCount; S.friendCount=r.friend_requests; if(r.friend_requests>old) { toast('You received a friend request.','ok'); if(document.hidden && 'Notification' in window && Notification.permission==='granted') try{new Notification(A.name,{body:'You received a friend request.'});}catch(e){} } }
  if (r.side) {
    S.side = r.side; S.polled = true;
    S.convs = r.side.convs; S.groups = r.side.groups || [];
    const tot = (r.side.general_unread || 0) + S.convs.reduce((a, c) => a + c.unread, 0) + S.groups.reduce((a, g) => a + g.unread, 0);
    notifyUnread(r.side);
    S.unreadTotal = tot; setBaseTitle((tot ? `(${tot}) ` : '') + A.name);
    currentConv();
    if (S.target.startsWith('g:') && !S.grp) { toast('You are no longer a member of that group.', 'warn'); openTarget('c:' + A.generalId); return; }
    if (S.grp) { const gi = S.ginfo[S.grp.id]; if (!gi || gi.members.length !== S.grp.mc || gi.name !== S.grp.name || gi.icon !== S.grp.icon) loadGroupInfo(S.grp.id); }
    renderHeader(); renderSidebar(); renderComposer();
    if (S.target === 'v') renderVoiceView(); else if (S.dm) renderMembers();
  }
  if (r.members) { S.members = r.members; S.totalUsers = r.total_users; if (!S.grp) renderMembers(); }
  /* incoming 1:1 call */
  if (r.incoming && !S.call) { if (!S.incoming || S.incoming.type === 'g' || S.incoming.id !== r.incoming.id) showIncoming({ ...r.incoming, type: 'd' }); }
  else if (S.incoming && S.incoming.type !== 'g' && !r.incoming) { const mi = S.incoming; hideIncoming(); missedCall(mi); }
  /* incoming group call */
  const gcs = (r.side && r.side.gcalls) || [];
  if (!r.incoming && !S.call && !S.inVoice) {
    const gc = gcs.find(x => x.members.length && !S.dismissed.has(x.room + '|' + x.since));
    if (gc && !S.incoming) { const grp = S.groups.find(x => x.id === gc.group_id); if (grp) showIncoming({ type: 'g', id: 'g' + gc.room + gc.since, room: gc.room, since: gc.since, kind: gc.kind, group: grp, by: S.members.find(m => m.id === gc.started_by) }); }
  }
  if (S.incoming && S.incoming.type === 'g' && (S.inVoice || !gcs.some(x => x.room === S.incoming.room && x.since === S.incoming.since && x.members.length))) hideIncoming();
  /* group-call banner inside the group */
  renderCallBanner(gcs);
  if (r.call && S.call && r.call.id === S.call.id) handleCallState(r.call);
  if (S.inVoice) syncVoicePeers(V.room === 'voice' ? (r.side.voice || []) : ((gcs.find(x => x.room === V.room) || { members: [] }).members));
  (r.signals || []).forEach(s => { S.sig = Math.max(S.sig, s.id); sigQ = sigQ.then(() => processSignal(s)).catch(e => console.warn('signal', e)); });
}
function renderCallBanner(gcs) {
  const b = $('#banner'); if (!b.hidden && b.className === 'banner') return;   // connection errors take priority
  const gc = S.grp && gcs.find(x => x.room === 'g:' + S.grp.id && x.members.length);
  if (gc && !(S.inVoice && V.room === gc.room)) { b.className = 'banner call'; b.innerHTML = `${ic(gc.kind === 'video' ? 'video' : 'phone', 16)} <span>${gc.members.length} in a ${gc.kind} call</span> <button class="btn sm primary" data-act="gjoin" data-room="${gc.room}" data-kind="${gc.kind}">Join</button>`; b.hidden = false; }
  else if (b.className === 'banner call') b.hidden = true;
}

/* ---------------- speaking indicators ---------------- */
const SPK = { nodes: new Map(), timer: null, on: new Set() };
function setSpeaking(id, on) { on ? SPK.on.add(id) : SPK.on.delete(id); $$(`[data-tile="${id}"]`).forEach(el => el.classList.toggle('speaking', on)); }
function applySpeaking() { SPK.on.forEach(id => $$(`[data-tile="${id}"]`).forEach(el => el.classList.add('speaking'))); }
function watchSpeak(id, stream) {
  if (!stream || !stream.getAudioTracks().length) return; stopWatch(id);
  try { const c = audioCtx(); const src = c.createMediaStreamSource(stream), an = c.createAnalyser(); an.fftSize = 512; src.connect(an); SPK.nodes.set(id, { src, an, buf: new Uint8Array(an.fftSize) }); if (!SPK.timer) SPK.timer = setInterval(speakTick, 200); } catch (e) {}
}
function speakTick() {
  for (const [id, n] of SPK.nodes) {
    n.an.getByteTimeDomainData(n.buf); let s = 0; for (const v of n.buf) { const x = (v - 128) / 128; s += x * x; }
    setSpeaking(id, Math.sqrt(s / n.buf.length) > 0.04 && !(id === A.me.id && S.voiceMuted));
  }
}
function stopWatch(id) { const n = SPK.nodes.get(id); if (n) { try { n.src.disconnect(); } catch (e) {} SPK.nodes.delete(id); } setSpeaking(id, false); if (!SPK.nodes.size && SPK.timer) { clearInterval(SPK.timer); SPK.timer = null; } }

/* ---------------- WebRTC core ---------------- */
let sendQ = Promise.resolve(); const iceBuf = {};
function sendSig(scope, to, type, payload) { sendQ = sendQ.then(() => api('signal', { scope, to, type, payload })).catch(e => console.warn('signal send', e.msg)); }
function sendIce(scope, to, c) {
  const k = scope + '|' + to; (iceBuf[k] = iceBuf[k] || []).push(c);
  if (iceBuf[k].length === 1) setTimeout(() => { const a = iceBuf[k]; delete iceBuf[k]; sendSig(scope, to, 'ice', a); }, 300);
}
/** wantVideo: always negotiate a video m-line (recvonly if we have no camera) so mixed audio/video participants interoperate. */
function makePeer(scope, to, stream, hooks, wantVideo) {
  const pc = new RTCPeerConnection({ iceServers: A.ice, bundlePolicy: 'max-bundle' });
  const p = { pc, scope, to, queue: [], state: 'new', cameraSender: null, screenVideoSender: null, screenAudioSender: null };
  stream.getTracks().forEach(t => { const sender = pc.addTrack(t, stream); if (t.kind === 'video' && !p.cameraSender) p.cameraSender = sender; });
  if (wantVideo && !stream.getVideoTracks().length) pc.addTransceiver('video', { direction: 'recvonly' });
  pc.onicecandidate = e => { if (e.candidate) sendIce(scope, to, e.candidate.toJSON()); };
  pc.ontrack = e => hooks.track && hooks.track(e);
  pc.onconnectionstatechange = () => { p.state = pc.connectionState; hooks.state && hooks.state(pc.connectionState); };
  return p;
}
async function peerOffer(p) { const o = await p.pc.createOffer(); await p.pc.setLocalDescription(o); sendSig(p.scope, p.to, 'offer', p.pc.localDescription.toJSON()); }
async function flushIce(p) { for (const c of p.queue.splice(0)) { try { await p.pc.addIceCandidate(c); } catch (e) {} } }
async function peerSignal(p, type, data) {
  if (type === 'offer') { await p.pc.setRemoteDescription(data); await flushIce(p); const a = await p.pc.createAnswer(); await p.pc.setLocalDescription(a); sendSig(p.scope, p.to, 'answer', p.pc.localDescription.toJSON()); }
  else if (type === 'answer') { await p.pc.setRemoteDescription(data); await flushIce(p); }
  else if (type === 'ice') { for (const c of (Array.isArray(data) ? data : [data])) { if (p.pc.remoteDescription) { try { await p.pc.addIceCandidate(c); } catch (e) {} } else p.queue.push(c); } }
}
async function getMedia(kind) {
  if (!navigator.mediaDevices || !window.RTCPeerConnection) throw { name: 'Unsupported' };
  const audio = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
  if (kind === 'video') {
    try { return await navigator.mediaDevices.getUserMedia({ audio, video: { width: { ideal: 1280 }, height: { ideal: 720 } } }); }
    catch (e) { if (e.name === 'NotAllowedError') throw e; const s = await navigator.mediaDevices.getUserMedia({ audio }); toast('No camera available. Continuing with audio only.', 'warn'); return s; }
  }
  return navigator.mediaDevices.getUserMedia({ audio });
}
function mediaErr(e) {
  if (!A.secure || !window.isSecureContext) return 'Calls need HTTPS. Open the site with https://.';
  if (e && e.name === 'Unsupported') return 'This browser does not support WebRTC calling.';
  if (e && e.name === 'NotAllowedError') return 'Microphone/camera permission was denied. Allow it in your browser’s site settings and try again.';
  if (e && e.name === 'NotFoundError') return 'No microphone or camera was found on this device.';
  if (e && e.name === 'NotReadableError') return 'Your microphone/camera is in use by another application.';
  return 'Could not access microphone/camera' + (e && e.message ? ': ' + e.message : '.');
}
const stopStream = s => s && s.getTracks().forEach(t => t.stop());

async function processSignal(s) {
  let data; try { data = JSON.parse(s.payload); } catch (e) { return; }
  if (s.scope === 'voice' || /^g:\d+$/.test(s.scope)) {
    if (!S.inVoice || s.scope !== V.room) return;
    if (s.type === 'offer') {
      let p = V.peers.get(s.from);
      if (!p) { p = createVoicePeer(s.from, false); }
      await peerSignal(p, 'offer', data);
    }
    else { const p = V.peers.get(s.from); if (p) await peerSignal(p, s.type, data); }
    return;
  }
  const m = /^call:(\d+)$/.exec(s.scope);
  if (m && S.call && S.call.id === +m[1] && S.call.pc) await peerSignal(S.call.pc, s.type, data);
}

/* ---------------- 1:1 calls ---------------- */
function callHooks() {
  return {
    track: e => {
      const c = S.call; if (!c) return;
      if (!c.remote) c.remote = new MediaStream();
      if (!c.remote.getTracks().some(t => t.id === e.track.id)) c.remote.addTrack(e.track);
      const rv = $('#remoteVideo'), videos = c.remote.getVideoTracks().filter(t => t.readyState !== 'ended');
      // Keep audio on a dedicated element. When camera and share are both active,
      // show the newest video as the main stage and keep the other as a PiP tile.
      rv.srcObject = new MediaStream(videos.length ? [videos[videos.length - 1]] : []);
      const pip = $('#remoteShareVideo');
      if (pip) { pip.srcObject = new MediaStream(videos.length > 1 ? [videos[0]] : []); pip.style.display = videos.length > 1 ? '' : 'none'; if (videos.length > 1) pip.play().catch(() => {}); }
      const ra = $('#callRemoteAudio'); if (ra) { ra.srcObject = new MediaStream(c.remote.getAudioTracks()); ra.muted = !!S.deafened || !(S.call && S.call.spk); ra.play().catch(() => {}); }
      rv.play && rv.play().catch(() => {}); updateCallUI(); ShareFullscreen.attach();
    },
    state: st => {
      if (!S.call) return;
      if (st === 'connected' && !S.call.t0) { S.call.t0 = Date.now(); S.call.timer = setInterval(updateCallUI, 1000); }
      if (st === 'failed') { toast('Call connection failed. Your network probably needs a TURN server (see README).', 'err'); setTimeout(() => S.call && S.call.conn === 'failed' && endCall(), 1500); }
      S.call.conn = st; updateCallUI();
    }
  };
}
async function startCall(kind) {
  if (S.call) return toast('You are already in a call.', 'warn');
  if (!S.dm || S.dm.blocked) return;
  if (S.inVoice && !confirm('Starting a call will disconnect you from your current voice call. Continue?')) return;
  let stream;
  try { stream = await getMedia(kind); } catch (e) { return toast(mediaErr(e), 'err'); }
  if (S.inVoice) await leaveRoom(true);
  let r;
  try { r = await api('call_start', { conversation_id: S.dm.id, kind }); } catch (e) { stopStream(stream); return toast(e.msg, 'err'); }
  S.call = { id: r.call_id, kind: stream.getVideoTracks().length ? kind : 'voice', peer: S.dm.peer, role: 'caller', status: 'ringing', local: stream, pc: null, conn: 'new', t0: 0, spk: true, remote: new MediaStream(), screenStream: null, screenAudioSender: null, screenVideoSender: null, cameraSender: null };
  showCallUI(); outgoingRing(true); schedule(true);
}
function showIncoming(inc) {
  S.incoming = inc;
  if (inc.type === 'g') { $('#incAv').innerHTML = gav(inc.group, 44); $('#incName').textContent = inc.group.name; $('#incKind').textContent = `${inc.by ? nm(inc.by) + ' started a' : 'Incoming'} group ${inc.kind === 'video' ? 'video' : 'voice'} call`; }
  else { $('#incAv').innerHTML = av(inc.peer, 44); $('#incName').textContent = nm(inc.peer); $('#incKind').textContent = 'Incoming ' + (inc.kind === 'video' ? 'video' : 'voice') + ' call'; }
  $('#incoming').hidden = false; ring(true);
  const caller = inc.type === 'g' ? inc.group.name : nm(inc.peer);
  headerNotice(`<span class="notice-title">${esc(caller)}</span><span class="notice-sub">Incoming ${inc.kind === 'video' ? 'video' : 'voice'} call</span><span class="notice-actions"><button class="btn sm primary" data-notice-action="answer">Answer</button><button class="btn sm danger" data-notice-action="decline">Decline</button></span>`, 'incoming', 'call-'+inc.id); schedule(true);
  startCallAlerts(inc, caller);
}
function hideIncoming() { S.incoming = null; $('#incoming').hidden = true; ring(false); stopCallAlerts(); const h=$('#headerAlerts'); if(h) h.querySelectorAll('.header-notice.incoming').forEach(n=>n.remove()); }
async function acceptCall() {
  const inc = S.incoming; if (!inc || S.call) return;
  if (inc.type === 'g') { hideIncoming(); return joinRoom(inc.room, inc.kind); }
  let stream;
  try { stream = await getMedia(inc.kind); } catch (e) { toast(mediaErr(e), 'err'); return declineCall(); }
  if (S.inVoice) await leaveRoom(true);
  hideIncoming();
  S.call = { id: inc.id, kind: stream.getVideoTracks().length ? inc.kind : 'voice', peer: inc.peer, role: 'callee', status: 'connecting', local: stream, pc: null, conn: 'new', t0: 0, spk: true, remote: new MediaStream(), screenStream: null, screenAudioSender: null, screenVideoSender: null, cameraSender: null };
  S.call.pc = makePeer('call:' + inc.id, inc.peer.id, stream, callHooks(), inc.kind === 'video');
  S.call.cameraSender = S.call.pc.cameraSender || null;
  showCallUI();
  try { await api('call_answer', { call_id: inc.id }); } catch (e) { toast(e.msg, 'err'); cleanupCall(); }
}
async function declineCall() {
  const inc = S.incoming; hideIncoming(); if (!inc) return;
  if (inc.type === 'g') { S.dismissed.add(inc.room + '|' + inc.since); return; }
  try { await api('call_decline', { call_id: inc.id }); } catch (e) {}
}
function handleCallState(c) {
  if (!S.call) return;
  if (['ended', 'declined', 'cancelled', 'missed', 'gone'].includes(c.status)) {
    if (soundOn()) { tone(520, .12, .05); setTimeout(() => tone(390, .22, .05), 140); }
    toast({ declined: 'Call declined.', missed: 'No answer.', cancelled: 'Call cancelled.', ended: 'Call ended.', gone: 'Call ended.' }[c.status]); cleanupCall(); return;
  }
  if (c.status === 'active' && S.call.role === 'caller' && !S.call.pc) {
    outgoingRing(false); S.call.status = 'connecting';
    S.call.pc = makePeer('call:' + S.call.id, S.call.peer.id, S.call.local, callHooks(), S.call.kind === 'video');
    S.call.cameraSender = S.call.pc.cameraSender || null;
    peerOffer(S.call.pc).catch(e => toast('Could not start the call: ' + e.message, 'err'));
  }
  updateCallUI();
}
function showCallUI() { $('#callui').hidden = false; $('#callTitle').textContent = nm(S.call.peer); $('#localVideo').srcObject = S.call.local; updateCallUI(); }
function updateCallUI() {
  const c = S.call; if (!c) return;
  let st;
  if (!c.pc && c.role === 'caller') st = 'Calling…';
  else if (c.conn === 'connected') { const s = Math.floor((Date.now() - c.t0) / 1000); st = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
  else if (c.conn === 'disconnected') st = 'Reconnecting…';
  else if (c.conn === 'failed') st = 'Connection failed';
  else st = 'Connecting…';
  $('#callStatus').textContent = st;
  const rs = $('#remoteVideo').srcObject, hasRemoteVideo = !!(rs && rs.getVideoTracks().some(t => t.readyState !== 'ended'));
  $('#remoteVideo').style.objectFit = hasRemoteVideo && c.screenStream ? 'contain' : 'contain';
  $('#remoteVideo').style.display = hasRemoteVideo ? '' : 'none';
  $('#callAvatar').style.display = hasRemoteVideo ? 'none' : ''; $('#callAvatar').innerHTML = av(c.peer, 120);
  const camTrack = c.local.getVideoTracks().find(t => t.readyState === 'live'), hasCam = !!camTrack, camOn = hasCam && camTrack.enabled;
  if (camOn && $('#localVideo').srcObject !== c.local) $('#localVideo').srcObject = new MediaStream([camTrack]);
  $('#localVideo').style.display = camOn ? '' : 'none';
  const mic = c.local.getAudioTracks()[0], micOn = mic && mic.enabled;
  $('#cMic').innerHTML = ic(micOn ? 'mic' : 'micOff', 22); $('#cMic').classList.toggle('off', !micOn);
  $('#cCam').hidden = false; $('#cCam').innerHTML = ic(camOn ? 'video' : 'videoOff', 22); $('#cCam').classList.toggle('off', hasCam && !camOn);
  $('#cSpk').innerHTML = ic(c.spk ? 'vol' : 'volOff', 22); $('#cSpk').classList.toggle('off', !c.spk);
  $('#cEnd').innerHTML = icEnd(22);
  const shareBtn=$('#cShare'); if(shareBtn){shareBtn.textContent=c.screenStream?'Stop share':'Share screen';shareBtn.classList.toggle('on',!!c.screenStream);shareBtn.setAttribute('aria-label',c.screenStream?'Stop screen sharing':'Share your screen');}
}
async function renegotiateCall() {
  const c = S.call; if (!c || !c.pc) return;
  const pc = c.pc.pc;
  // Serialize renegotiations and let the peer's existing signaling path handle
  // the updated transceiver map. Avoid creating a second peer connection.
  if (pc.signalingState !== 'stable') return;
  const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
  sendSig('call:' + c.id, c.peer.id, 'offer', pc.localDescription.toJSON());
}
function getCallTransceiver(c, kind, slot) {
  const pc = c.pc.pc;
  if (slot === 'screenVideo' && c.screenVideoSender) return c.screenVideoSender;
  if (slot === 'camera' && c.cameraSender) return c.cameraSender;
  if (slot === 'screenAudio' && c.screenAudioSender) return c.screenAudioSender;
  const t = pc.addTransceiver(kind, { direction: 'sendrecv' });
  if (slot === 'screenVideo') c.screenVideoSender = t.sender;
  if (slot === 'camera') c.cameraSender = t.sender;
  if (slot === 'screenAudio') c.screenAudioSender = t.sender;
  return t.sender;
}
async function toggleScreenShare() {
  const c = S.call; if (!c || !c.pc) return toast('Screen sharing is available after the call connects.', 'warn');
  if (c.screenStream) {
    const old = c.screenStream; c.screenStream = null;
    try {
      if (c.screenVideoSender) await c.screenVideoSender.replaceTrack(null);
      if (c.screenAudioSender) await c.screenAudioSender.replaceTrack(null);
      old.getTracks().forEach(t => { t.onended = null; t.stop(); });
      await renegotiateCall().catch(e => console.warn('Screen-share stop negotiation:', e));
    } catch (e) { console.warn('Screen-share cleanup:', e); }
    updateCallUI(); toast('Screen sharing stopped. Your microphone and camera remain active.'); return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) return toast('Screen sharing is not supported by this browser. Try a recent desktop version of Chrome or Edge.', 'err');
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 15, max: 30 } }, audio: true });
    const track = stream.getVideoTracks()[0]; if (!track) { stream.getTracks().forEach(t => t.stop()); throw new Error('No screen track was selected.'); }
    c.screenStream = stream;
    const vs = getCallTransceiver(c, 'video', 'screenVideo'); await vs.replaceTrack(track);
    const audioTrack = stream.getAudioTracks()[0];
    if (audioTrack) { const as = getCallTransceiver(c, 'audio', 'screenAudio'); await as.replaceTrack(audioTrack); }
    track.onended = () => { if (S.call === c && c.screenStream) toggleScreenShare(); };
    await renegotiateCall(); updateCallUI();
    toast(audioTrack ? 'Screen sharing started. If tab audio is missing, choose the browser tab and enable Share tab audio.' : 'Screen sharing started, but this source did not provide audio. Choose a browser tab and enable tab audio if available.', audioTrack ? 'ok' : 'warn');
  } catch (e) { if (e.name !== 'NotAllowedError') toast('Could not start screen sharing: ' + (e.message || 'browser error'), 'err'); }
}
async function toggleTrack(kind) {
  const c = S.call; if (!c) return;
  if (kind === 'mic') { c.local.getAudioTracks().forEach(t => t.enabled = !t.enabled); updateCallUI(); return; }
  if (kind !== 'cam' && kind !== 'video') return;
  let camera = c.local.getVideoTracks().find(t => t.readyState === 'live');
  if (camera && camera.enabled) {
    camera.enabled = false;
    if (c.cameraSender) await c.cameraSender.replaceTrack(null).catch(()=>{});
    camera.stop(); updateCallUI(); return;
  }
  if (!navigator.mediaDevices?.getUserMedia) return toast('Camera access is not supported by this browser.', 'err');
  const button = $('#cCam'); if (button) { button.disabled = true; button.title = 'Requesting camera permission…'; }
  try {
    const camStream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    camera = camStream.getVideoTracks()[0]; if (!camera) throw new Error('No camera track was returned.');
    // Keep microphone stream intact; camera is managed as its own track.
    c.local.addTrack(camera);
    const sender = getCallTransceiver(c, 'video', 'camera'); await sender.replaceTrack(camera);
    await renegotiateCall(); $('#localVideo').srcObject = new MediaStream([camera]); updateCallUI();
  } catch (e) {
    toast(e.name === 'NotAllowedError' ? 'Camera permission was denied. Allow camera access in your browser settings.' : e.name === 'NotFoundError' ? 'No camera was found.' : 'Could not turn on the camera: ' + (e.message || 'device error'), 'err');
  } finally { if (button) { button.disabled = false; button.title = 'Camera on / off'; } }
}
function cleanupCall() {
  outgoingRing(false); ring(false); const c = S.call; if (!c) return;
  clearInterval(c.timer); try { c.pc && c.pc.pc.close(); } catch (e) {} if (c.screenStream) c.screenStream.getTracks().forEach(t => t.stop()); stopStream(c.local);
  const rv = $('#remoteVideo'); rv.srcObject = null; rv.muted = true; const ra=$('#callRemoteAudio'); if(ra) { ra.srcObject=null; ra.muted=false; } $('#localVideo').srcObject = null;
  $('#callui').hidden = true; S.call = null; schedule(true);
}
function endCall() { const c = S.call; if (!c) return; api('call_end', { call_id: c.id }).catch(() => {}); cleanupCall(); }
function toggleSpeaker() { if (!S.call) return; S.call.spk = !S.call.spk; $('#remoteVideo').muted = true; const a=$('#callRemoteAudio'); if(a) a.muted=!S.call.spk; updateCallUI(); }

/* ---------------- General Voice + group calls (mesh, same signaling room mechanism) ---------------- */
const V = { peers: new Map(), local: null, joining: false, room: '', kind: 'voice', label: '', roster: [], streams: new Map(), t0: 0, timer: null, screenStream: null };
function toggleDeafen() {
  S.deafened = !S.deafened;
  // Discord-style deafen: mute incoming audio AND the local microphone.
  // Keep the mic muted while deafened, and restore it when undeafening.
  if (S.deafened) {
    S._micWasMutedBeforeDeafen = !!S.voiceMuted;
    S.voiceMuted = true;
    if (V.local) V.local.getAudioTracks().forEach(t => t.enabled = false);
    if (S.call && S.call.local) S.call.local.getAudioTracks().forEach(t => t.enabled = false);
  } else {
    S.voiceMuted = false;
    if (V.local) V.local.getAudioTracks().forEach(t => t.enabled = true);
    if (S.call && S.call.local) S.call.local.getAudioTracks().forEach(t => t.enabled = true);
  }
  for (const stream of V.streams.values()) for (const track of stream.getAudioTracks()) track.enabled = !S.deafened;
  if (S.call && S.call.remote) for (const track of S.call.remote.getAudioTracks()) track.enabled = !S.deafened;
  const ra = $('#callRemoteAudio'); if (ra) ra.muted = S.deafened || !(S.call && S.call.spk);
  $$('[id^="aud-"]').forEach(el => { el.muted = S.deafened; });
  $$('[data-act="deafen"]').forEach(b => {
    b.innerHTML = ic('headphones', 20);
    b.title = S.deafened ? 'Undeafen / restore audio and microphone' : 'Deafen / mute audio and microphone';
    b.setAttribute('aria-label', S.deafened ? 'Undeafen' : 'Deafen');
    b.classList.toggle('on', S.deafened);
    b.classList.toggle('off', S.deafened);
  });
  const cm = $('#cMic'); if (cm) { cm.innerHTML = ic(S.deafened || !S.call?.local?.getAudioTracks().some(t=>t.enabled) ? 'micOff' : 'mic', 22); cm.classList.toggle('off', S.deafened || !!S.voiceMuted); }
  const gm = $('#gMic'); if (gm) { gm.innerHTML = ic(S.deafened || S.voiceMuted ? 'micOff' : 'mic', 22); gm.classList.toggle('off', S.deafened || !!S.voiceMuted); }
  if (S.inVoice) { renderVoiceView(true); renderSidebar(true); updateGcallControls(); }
  toast(S.deafened ? 'Deafened — microphone and incoming audio muted.' : 'Undeafened — microphone and incoming audio restored.', 'ok');
}
function attachAudio(id, stream) {
  let a = document.getElementById('aud-' + id);
  if (!a) { a = document.createElement('audio'); a.id = 'aud-' + id; a.autoplay = true; a.setAttribute('playsinline', ''); $('#audioSink').appendChild(a); }
  a.srcObject = stream; a.muted = !!S.deafened; for (const track of stream.getAudioTracks()) track.enabled = !S.deafened; a.play && a.play().catch(() => {});
}
function onRemoteTrack(id, e) {
  const stream = e.streams[0] || new MediaStream([e.track]);
  // Tracks may arrive in separate ontrack events; merge them instead of replacing
  // an already-received audio/video track with a partial stream.
  let combined = V.streams.get(id);
  if (!combined) { combined = new MediaStream(); V.streams.set(id, combined); }
  for (const track of stream.getTracks()) if (!combined.getTracks().some(t => t.id === track.id)) combined.addTrack(track);
  if (V.room === 'voice') { attachAudio(id, combined); if (combined.getVideoTracks().length) renderVoiceView(true); }
  else {
    const v = $(`#gt-${id} video`);
    if (v) { v.srcObject = combined; v.play && v.play().catch(() => {}); }
    const tile = $(`#gt-${id}`);
    if (tile && combined.getVideoTracks().some(t => t.readyState === 'live')) tile.classList.add('vid');
  }
  if (e.track.kind === 'video') {
    e.track.onunmute = () => { const tile = $(`#gt-${id}`); if (tile) tile.classList.add('vid'); const v = $(`#gt-${id} video`); if (v) { v.srcObject = V.streams.get(id) || combined; v.play && v.play().catch(() => {}); } };
    if (V.room !== 'voice') { const tile = $(`#gt-${id}`); if (tile) tile.classList.add('vid'); }
  }
  if (e.track.kind === 'audio') watchSpeak(id, combined);
}
function createVoicePeer(id, offer) {
  const p = makePeer(V.room, id, V.local, { track: e => onRemoteTrack(id, e), state: st => { renderSidebar(); if (S.target === 'v') renderVoiceView(); updateGcallStatus(); if (st === 'failed') closeVoicePeer(id); } }, true);
  V.peers.set(id, p);
  if (offer) peerOffer(p).catch(e => console.warn(e));
  return p;
}
function closeVoicePeer(id) {
  const p = V.peers.get(id); if (!p) return;
  try { p.pc.close(); } catch (e) {} V.peers.delete(id); V.streams.delete(id); stopWatch(id);
  const a = document.getElementById('aud-' + id); if (a) a.remove();
}
function syncVoicePeers(list) {
  if (V.joining) return;
  V.roster = list;
  const ids = new Set(list.map(u => u.id));
  if (!ids.has(A.me.id)) { api('voice_join', { room: V.room, kind: V.kind }).catch(e => { toast(e.msg || 'You were disconnected from the call.', 'err'); leaveRoom(true); }); return; }
  // Deterministic roles avoid offer collisions: the participant with the HIGHER id sends the offer.
  list.forEach(u => { if (u.id !== A.me.id && !V.peers.has(u.id) && A.me.id > u.id) createVoicePeer(u.id, true); });
  for (const [id, p] of V.peers) { if (!ids.has(id)) { p.missing = (p.missing || 0) + 1; if (p.missing >= 2) closeVoicePeer(id); } else p.missing = 0; }
  if (V.room !== 'voice') renderGcall(list);
}
function voiceStatus() {
  if (!S.inVoice) return { cls: '', text: '' };
  const others = (V.roster || []).filter(u => u.id !== A.me.id);
  if (!others.length) return { cls: '', text: 'Connected · waiting for others' };
  const st = [...V.peers.values()].map(p => p.state);
  if (st.includes('failed')) return { cls: 'bad', text: 'Connection problem (TURN may be required)' };
  if (st.length && st.every(s => s === 'connected')) return { cls: '', text: 'Voice connected' };
  return { cls: 'warn', text: 'Connecting…' };
}
async function joinRoom(room, kind) {
  if (V.joining) return;
  if (S.inVoice) { if (V.room === room) { if (room !== 'voice') showGcallUI(); return; } return toast('Leave your current call first.', 'warn'); }
  if (S.call) return toast('End your call before joining another.', 'warn');
  V.joining = true;
  try {
    V.local = await getMedia(room === 'voice' ? 'voice' : kind); V.room = room; V.kind = V.local.getVideoTracks().length ? 'video' : 'voice';
    V.label = room === 'voice' ? 'General Voice' : ((S.groups.find(g => 'g:' + g.id === room) || {}).name || 'Group call'); V.roster = []; V.streams.clear();
    await api('voice_join', { room, kind: V.kind }); S.inVoice = true; S.voiceMuted = false;
    toast(room === 'voice' ? 'Joined General Voice.' : 'Joined the call.', 'ok'); watchSpeak(A.me.id, V.local);
  } catch (e) { stopStream(V.local); V.local = null; V.room = ''; toast(e.msg || mediaErr(e), 'err'); }
  finally { V.joining = false; }
  if (S.inVoice && room !== 'voice') showGcallUI();
  renderSidebar(true); renderVoiceView(true); S.again = true; schedule();
}
async function leaveRoom(quiet) {
  if (!S.inVoice) return;
  S.inVoice = false;
  for (const id of [...V.peers.keys()]) closeVoicePeer(id);
  stopWatch(A.me.id); await stopGroupScreenShare(true); stopStream(V.local); V.local = null; V.room = ''; V.roster = []; V.streams.clear(); clearInterval(V.timer);
  $('#gcallui').hidden = true; $('#gGrid').innerHTML = '';
  try { await api('voice_leave', {}); } catch (e) {}
  if (!quiet) toast('Left the call.');
  renderSidebar(true); renderVoiceView(true); schedule(true);
}
function toggleVoiceMute() {
  if (!S.inVoice || !V.local) return;
  if (S.deafened) { toast('Undeafen before changing your microphone.', 'warn'); return; } S.voiceMuted = !S.voiceMuted; V.local.getAudioTracks().forEach(t => t.enabled = !S.voiceMuted);
  renderSidebar(true); renderVoiceView(true); updateGcallControls(); S.again = true; schedule();
}
async function toggleVoiceCam() {
  if (!S.inVoice || !V.local) return toast('Join a call before turning on your camera.', 'warn');
  let camera = V.local.getVideoTracks().find(t => t.readyState === 'live');
  if (camera && camera.enabled) {
    camera.enabled = false;
    for (const p of V.peers.values()) { if(p.cameraSender) await p.cameraSender.replaceTrack(null).catch(()=>{}); }
    camera.stop(); updateGcallControls(); renderGcall(V.roster); if (V.room==='voice') renderVoiceView(true); return;
  }
  if (!navigator.mediaDevices?.getUserMedia) return toast('Camera access is not supported by this browser.', 'err');
  const button=$('#gCam'); if(button){button.disabled=true;button.title='Requesting camera permission…';}
  try {
    const s=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720}},audio:false});
    camera=s.getVideoTracks()[0]; if(!camera) throw new Error('No camera track was returned.'); V.local.addTrack(camera);
    for (const p of V.peers.values()) {
      let sender=p.cameraSender;
      if(!sender){ const trans=p.pc.addTransceiver('video',{direction:'sendrecv'}); sender=trans.sender; p.cameraSender=sender; }
      await sender.replaceTrack(camera); if(p.pc.signalingState==='stable') await renegotiateVoicePeer(p);
    }
    updateGcallControls(); renderGcall(V.roster); if(V.room==='voice') renderVoiceView(true); toast('Camera turned on.','ok');
  } catch(e) { toast(e.name==='NotAllowedError'?'Camera permission was denied. Allow camera access in browser settings.':e.name==='NotFoundError'?'No camera was found.':'Could not turn on the camera: '+(e.message||'device error'),'err'); }
  finally { if(button){button.disabled=false;button.title='Camera on / off';} }
}
function renderVoiceView(force) {
  if (S.target !== 'v') return;
  const vl = S.side.voice || [], vs = voiceStatus(), inGen = S.inVoice && V.room === 'voice';
  const h = `<div class="voice"><div class="voice-head"><span class="logo" style="width:56px;height:56px;border-radius:16px"><img src="assets/Vexa.svg" alt="Vexa" width="56" height="56"></span><h3>General Voice</h3>
    <p>Open to everyone. Join to talk, or share your screen with everyone connected.</p></div>
    ${inGen ? `<div class="vstatus ${vs.cls === 'bad' ? 'bad' : vs.cls === 'warn' ? 'warn' : 'ok'}">${esc(vs.text)}</div>` : ''}
    ${inGen && V.screenStream ? `<div class="voice-share"><div class="share-label">You are sharing your screen</div><video id="voiceLocalShare" autoplay playsinline muted></video></div>` : ''}
    ${inGen && [...V.streams.values()].some(st => st.getVideoTracks().some(t => t.readyState === 'live')) ? `<div class="voice-share"><div class="share-label">Active screen share</div>${[...V.streams.entries()].filter(([id,st])=>id!==A.me.id&&st.getVideoTracks().some(t=>t.readyState==='live')).map(([id,st])=>`<video class="voiceRemoteShare" data-share-user="${id}" autoplay playsinline></video>`).join('')}</div>` : ''}
    <div class="tiles">${vl.length ? vl.map(u => `<div class="tile ${u.id === A.me.id ? 'me' : ''}" data-tile="${u.id}"><video class="voiceCam" data-cam-user="${u.id}" autoplay playsinline ${u.id === A.me.id ? 'muted' : ''}></video>${av(u, 56)}<span class="name">${esc(nm(u))}${u.id === A.me.id ? ' (you)' : ''}</span>${u.muted ? '<span class="mut">Muted</span>' : ''}</div>`).join('') : `<div class="state" style="grid-column:1/-1">Nobody is in the channel yet.<br>Join to start talking.</div>`}</div>
    <div class="voice-controls">${inGen
      ? `<button class="btn ${S.deafened ? 'primary' : ''}" data-act="deafen">${ic(S.deafened ? 'volOff' : 'vol',18)} ${S.deafened ? 'Undeafen' : 'Deafen'}</button><button class="btn ${S.voiceMuted ? 'primary' : ''}" data-act="vmute">${ic(S.voiceMuted ? 'micOff' : 'mic', 18)} ${S.voiceMuted ? 'Unmute' : 'Mute'}</button><button class="btn ${V.local && V.local.getVideoTracks().some(t=>t.readyState==='live'&&t.enabled) ? 'primary' : ''}" data-act="vcam">${ic('video',18)} ${V.local && V.local.getVideoTracks().some(t=>t.readyState==='live'&&t.enabled) ? 'Turn camera off' : 'Turn camera on'}</button><button class="btn ${V.screenStream ? 'primary' : ''}" data-act="vshare">${ic('video',18)} ${V.screenStream ? 'Stop share' : 'Share screen'}</button><button class="btn danger" data-act="vleave">${icEnd(18)} Leave channel</button>`
      : `<button class="btn primary" data-act="vjoin" ${S.inVoice ? 'disabled' : ''}>${ic('head', 18)} Join voice</button>`}</div>
    <p class="hint">Screen audio depends on your browser and selected source. For YouTube, share the browser tab and enable tab audio.</p></div>`;
  if (force || h !== S.vHtml) { $('#voiceView').innerHTML = h; S.vHtml = h; applySpeaking(); }
  const localShare = $('#voiceLocalShare'); if (localShare && V.screenStream) localShare.srcObject = V.screenStream;
  $$('.voiceRemoteShare').forEach(v => { const st = V.streams.get(+v.dataset.shareUser); if (st) { v.srcObject = st; v.play().catch(()=>{}); } }); ShareFullscreen.attach();
  $$('.voiceCam').forEach(v => { const id=+v.dataset.camUser, st=id===A.me.id?V.local:V.streams.get(id); if(st){const tracks=st.getVideoTracks().filter(t=>t.readyState==='live'&&t.enabled); v.srcObject=new MediaStream(tracks); const tile=v.closest('.tile'); if(tile) tile.classList.toggle('vid',tracks.length>0); if(tracks.length) v.play().catch(()=>{}); } });
}

/* ---- group-call overlay ---- */
function showGcallUI() {
  $('#gcallui').hidden = false; $('#gTitle').textContent = V.label; V.t0 = Date.now(); clearInterval(V.timer); V.timer = setInterval(updateGcallStatus, 1000);
  updateGcallControls(); renderGcall(V.roster.length ? V.roster : [{ ...A.me, muted: 0, cam: 0 }]);
}
function updateGcallStatus() {
  if (!S.inVoice || V.room === 'voice') return; const vs = voiceStatus(), s = Math.floor((Date.now() - V.t0) / 1000);
  $('#gStatus').textContent = `${vs.text} · ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
function updateGcallControls() {
  const hasCam = !!(V.local && V.local.getVideoTracks().length), camOn = hasCam && V.local.getVideoTracks()[0].enabled;
  $('#gMic').innerHTML = ic(S.voiceMuted ? 'micOff' : 'mic', 22); $('#gMic').classList.toggle('off', S.voiceMuted);
  $('#gCam').hidden = !hasCam; $('#gCam').innerHTML = ic(camOn ? 'video' : 'videoOff', 22); $('#gCam').classList.toggle('off', hasCam && !camOn);
  $('#gEnd').innerHTML = icEnd(22);
  const gs = $('#gShare'); if (gs) { gs.textContent = V.screenStream ? 'Stop share' : 'Share screen'; gs.classList.toggle('on', !!V.screenStream); gs.setAttribute('aria-label', V.screenStream ? 'Stop screen sharing' : 'Share your screen'); }
}

async function renegotiateVoicePeer(p) {
  try {
    const offer = await p.pc.createOffer();
    await p.pc.setLocalDescription(offer);
    sendSig(p.scope, p.to, 'offer', p.pc.localDescription.toJSON());
  } catch (e) { console.warn('Screen-share negotiation failed', e); }
}
async function toggleGroupScreenShare() {
  if (!S.inVoice) return toast('Join General Voice or a group call before sharing your screen.', 'warn');
  if (V.screenStream) return stopGroupScreenShare(false);
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) return toast('Screen sharing is not supported here. Try desktop Chrome or Edge over HTTPS.', 'err');
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: { ideal: 15, max: 30 } }, audio: true });
    const track = stream.getVideoTracks()[0]; if (!track) { stream.getTracks().forEach(t => t.stop()); throw new Error('No screen was selected.'); }
    V.screenStream = stream; let audioSenders=0;
    for (const p of V.peers.values()) {
      let vt=p.screenVideoSender;
      if(!vt){ const trans=p.pc.addTransceiver('video',{direction:'sendrecv'}); vt=trans.sender; p.screenVideoSender=vt; }
      await vt.replaceTrack(track);
      const aTrack=stream.getAudioTracks()[0];
      if(aTrack){ let at=p.screenAudioSender; if(!at){const trans=p.pc.addTransceiver('audio',{direction:'sendrecv'});at=trans.sender;p.screenAudioSender=at;} await at.replaceTrack(aTrack); audioSenders++; }
      await renegotiateVoicePeer(p);
    }
    track.onended=()=>{if(V.screenStream) stopGroupScreenShare(false);};
    updateGcallControls(); if(V.room==='voice') renderVoiceView(true); else renderGcall(V.roster.length?V.roster:[{...A.me,muted:0,cam:0}]);
    toast(stream.getAudioTracks().length && audioSenders ? 'Screen sharing started with audio. Choose a browser tab and enable tab audio for sites like YouTube.' : 'Screen sharing started, but this source did not provide shareable audio. Try a browser tab and enable tab audio.', stream.getAudioTracks().length && audioSenders ? 'ok' : 'warn');
  } catch(e) { if(e.name!=='NotAllowedError') toast('Could not start screen sharing: '+(e.message||'browser error'),'err'); }
}
async function stopGroupScreenShare(silent) {
  const stream=V.screenStream; if(!stream) return; V.screenStream=null;
  for(const p of V.peers.values()){
    try { if(p.screenVideoSender) await p.screenVideoSender.replaceTrack(null); } catch(e){}
    try { if(p.screenAudioSender) await p.screenAudioSender.replaceTrack(null); } catch(e){}
    await renegotiateVoicePeer(p);
  }
  stream.getTracks().forEach(t=>{t.onended=null;t.stop();});
  updateGcallControls(); if(V.room==='voice') renderVoiceView(true); else renderGcall(V.roster.length?V.roster:[{...A.me,muted:0,cam:0}]);
  if(!silent) toast('Screen sharing stopped. Your microphone and camera remain active.');
}

function renderGcall(list) {
  const grid = $('#gGrid'); if (!S.inVoice || V.room === 'voice' || $('#gcallui').hidden) return;
  const ids = new Set(list.map(u => u.id));
  $$('.gtile', grid).forEach(el => { if (!ids.has(+el.dataset.tile)) el.remove(); });
  list.forEach(u => {
    let el = $(`#gt-${u.id}`, grid), me = u.id === A.me.id;
    if (!el) {
      el = document.createElement('div'); el.className = 'gtile'; el.id = 'gt-' + u.id; el.dataset.tile = u.id;
      el.innerHTML = `<video autoplay playsinline ${me ? 'muted' : ''}></video><div class="gt-av"></div><div class="gt-name"></div>`; grid.appendChild(el);
      const v = $('video', el); const st = me ? V.local : V.streams.get(u.id); if (st) v.srcObject = st;
    }
    const hasReceivedVideo = !me && !!(V.streams.get(u.id) && V.streams.get(u.id).getVideoTracks().some(t => t.readyState !== 'ended'));
    const camOn = me ? !!(V.local && V.local.getVideoTracks().some(t => t.enabled)) : (!!u.cam || hasReceivedVideo);
    el.classList.toggle('vid', camOn); if (me) $('video', el).style.transform = 'scaleX(-1)';
    if (!me) $('video', el).style.objectFit = hasReceivedVideo ? 'contain' : 'cover';
    $('.gt-av', el).innerHTML = av(u, 84);
    $('.gt-name', el).innerHTML = `${esc(nm(u))}${me ? ' (you)' : ''}${(me ? S.voiceMuted : u.muted) ? ` <span class="muted-ic">${ic('micOff', 13)}</span>` : ''}`;
  });
  grid.dataset.n = list.length; applySpeaking(); updateGcallStatus();
}

/* ---------------- remote screen-share fullscreen ---------------- */
const ShareFullscreen = (() => {
  let overlay = null, activeVideo = null, original = null, escHandler = null;
  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement('div'); overlay.className = 'share-fullscreen-overlay'; overlay.hidden = true;
    overlay.innerHTML = '<div class="share-fullscreen-toolbar"><span class="share-fullscreen-title">Screen share</span><div><button type="button" class="btn sm share-fit" aria-label="Fit screen share">Fit to screen</button><button type="button" class="btn sm primary share-exit" aria-label="Exit fullscreen">Exit fullscreen</button></div></div><div class="share-fullscreen-stage"></div><div class="share-fullscreen-hint" aria-live="polite">Press Esc to return to the call</div>';
    document.body.appendChild(overlay);
    overlay.querySelector('.share-exit').addEventListener('click', close);
    overlay.querySelector('.share-fit').addEventListener('click', () => { if (activeVideo) activeVideo.classList.toggle('share-natural-size'); });
    overlay.addEventListener('click', e => { if (e.target === overlay) close(); });
    return overlay;
  }
  function canShow(video) { return video && video.isConnected && video.srcObject && video.srcObject.getVideoTracks().some(t => t.readyState !== 'ended'); }
  function enter(video) {
    if (!canShow(video)) { toast('This screen share is no longer available.', 'warn'); return; }
    if (activeVideo === video) return;
    if (activeVideo) close();
    const root = ensureOverlay(), stage = root.querySelector('.share-fullscreen-stage');
    original = { parent: video.parentNode, next: video.nextSibling, style: video.getAttribute('style'), className: video.className };
    activeVideo = video; video.classList.add('share-fullscreen-video'); video.style.display = 'block'; video.style.objectFit = 'contain';
    stage.appendChild(video); root.hidden = false; document.body.classList.add('share-fullscreen-open');
    root.querySelector('.share-fullscreen-title').textContent = video.dataset.shareLabel || 'Screen share';
    if (video.readyState < 2) video.addEventListener('loadeddata', () => { if (activeVideo === video) root.classList.add('share-ready'); }, { once: true });
    else root.classList.add('share-ready');
    if (root.requestFullscreen) root.requestFullscreen().catch(() => root.classList.add('share-css-fullscreen'));
    else root.classList.add('share-css-fullscreen');
    escHandler = e => { if (e.key === 'Escape' && !document.fullscreenElement) close(); };
    document.addEventListener('keydown', escHandler);
  }
  function close() {
    if (!activeVideo) return;
    const video = activeVideo, root = overlay, stage = root && root.querySelector('.share-fullscreen-stage');
    if (document.fullscreenElement && root && document.fullscreenElement === root) document.exitFullscreen().catch(() => {});
    if (original && original.parent && original.parent.isConnected) {
      if (original.next && original.next.parentNode === original.parent) original.parent.insertBefore(video, original.next);
      else original.parent.appendChild(video);
    }
    if (original) {
      if (original.style === null) video.removeAttribute('style'); else video.setAttribute('style', original.style);
      video.className = original.className;
    }
    activeVideo = null; original = null;
    if (root) { root.hidden = true; root.classList.remove('share-css-fullscreen', 'share-ready'); }
    document.body.classList.remove('share-fullscreen-open');
    if (escHandler) document.removeEventListener('keydown', escHandler); escHandler = null;
  }
  document.addEventListener('fullscreenchange', () => {
    if (activeVideo && overlay && !document.fullscreenElement && !overlay.hidden) close();
  });
  document.addEventListener('click', e => {
    const button = e.target.closest('[data-share-fullscreen]');
    if (button) { e.preventDefault(); const video = document.getElementById(button.dataset.shareFullscreen) || button.closest('.share-viewer')?.querySelector('video') || button.previousElementSibling; enter(video); return; }
    const video = e.target.closest('video.voiceRemoteShare, #remoteShareVideo');
    if (video && video.srcObject) { /* Controls remain explicit; video click does not unexpectedly change layout. */ }
  });
  function attach() {
    const videos = [$('#remoteVideo'), $('#remoteShareVideo'), ...$$('.voiceRemoteShare')].filter(Boolean);
    videos.forEach((video, index) => {
      if (video.dataset.fullscreenReady) {
        const live = !!(video.srcObject && video.srcObject.getVideoTracks().some(t => t.readyState === 'live'));
        const existingButton = video.parentElement && video.parentElement.querySelector(':scope > .share-fullscreen-btn');
        if (existingButton) existingButton.hidden = !live;
        return;
      }
      video.dataset.fullscreenReady = '1';
      let wrap = video.parentElement;
      if (!wrap || !wrap.classList.contains('share-viewer')) {
        wrap = document.createElement('div'); wrap.className = 'share-viewer';
        video.parentNode.insertBefore(wrap, video); wrap.appendChild(video);
      }
      const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'share-fullscreen-btn'; btn.textContent = '⛶'; btn.title = 'Fullscreen screen share'; btn.setAttribute('aria-label', 'Fullscreen screen share');
      btn.dataset.shareFullscreen = 'share-video-' + index; video.id = video.id || ('share-video-' + index); btn.dataset.shareFullscreen = video.id;
      video.dataset.shareLabel = video.classList.contains('voiceRemoteShare') ? 'Incoming screen share' : 'Remote video / screen share';
      btn.hidden = !(video.srcObject && video.srcObject.getVideoTracks().some(t => t.readyState === 'live'));
      wrap.appendChild(btn);
      if (video.srcObject) video.srcObject.getVideoTracks().forEach(track => track.addEventListener('ended', () => { if (activeVideo === video) close(); btn.hidden = true; }, { once: true }));
    });
  }
  return { attach, close };
})();

/* ---------------- events ---------------- */
function convMenu(btn) {
  if (S.dm) showMenu(btn, [{ label: 'View profile', icon: 'user', act: 'viewprofile' }, S.dm.blocked ? { label: 'Unblock user', icon: 'ban', act: 'unblock', uid: S.dm.peer.id } : { label: 'Block user', icon: 'ban', act: 'block', uid: S.dm.peer.id, danger: true }]);
  else if (S.grp) showMenu(btn, [{ label: 'Group details', icon: 'info', act: 'ginfo' }, { label: 'Add people', icon: 'userPlus', act: 'gadd' }, { label: 'Leave group', icon: 'logout', act: 'gleave', danger: true }]);
}
async function leaveGroup() {
  const gid = S.curGid || (S.grp && S.grp.id); if (!gid) return;
  if (!confirm('Leave this group? You will stop receiving its messages and calls.')) return;
  try { await api('group_leave', { group_id: gid }); toast('You left the group.'); S.groups = S.groups.filter(g => g.id !== gid); closeModal(); openTarget('c:' + A.generalId); }
  catch (e) { toast(e.msg, 'err'); }
}
async function deleteGroup() {
  const gid = S.curGid; if (!gid || !confirm('Delete this group for everyone? All of its messages will be permanently removed.')) return;
  try { await api('group_delete', { group_id: gid }); toast('Group deleted.'); S.groups = S.groups.filter(g => g.id !== gid); closeModal(); openTarget('c:' + A.generalId); }
  catch (e) { toast(e.msg, 'err'); }
}
function groupCall(kind) {
  if (!S.grp) return;
  const room = 'g:' + S.grp.id, ex = ((S.side.gcalls || []).find(x => x.room === room && x.members.length));
  joinRoom(room, ex ? ex.kind : kind);
}
document.addEventListener('input', e => { if(e.target && e.target.id==='soundVolume') store.set('soundVolume', String(e.target.value)); });
document.addEventListener('click', e => {
  const reportUser=e.target.closest('[data-report-user]'); if(reportUser){const target=reportUser.dataset.reportUser;const reason=prompt('Why are you reporting this profile? Include a short explanation:');if(reason&&reason.trim())api('admin_report_submit',{target_type:'profile',target_id:target,reason}).then(()=>toast('Report submitted for moderator review.','ok')).catch(er=>toast(er.msg,'err'));return;}
  const act=e.target.closest('[data-notice-action]'); if(!act) return;
  const action=act.dataset.noticeAction;
  if(action==='answer') acceptCall();
  else if(action==='decline') declineCall();
  else if(action==='dismiss') act.closest('.header-notice')?.remove();
  else if(action==='open') { const notice=act.closest('.header-notice'); if(notice) notice.remove(); if(S.incoming && S.incoming.type==='d') openTarget('d:'+S.incoming.id); }
});
document.addEventListener('click', async e => {
  const t = e.target;
  if (t.closest('[data-act="dm-theme"]')) { if(S.dm) openDmTheme(); return; }
  const imageLink = t.closest('.attachment-image, .gif-message');
  if (imageLink) { e.preventDefault(); const img=imageLink.querySelector('img'); openImageViewer(img?.currentSrc || img?.src || imageLink.href, img?.alt || 'Image preview'); return; }
  if (!t.closest('#menu') && !t.closest('[data-act="convmenu"]')) closeMenu();
  const emo = t.closest('[data-emoji]');
  if (emo) { const ta = $('#input'); ta.setRangeText(emo.dataset.emoji, ta.selectionStart, ta.selectionEnd, 'end'); ta.focus(); autosize(); return; }
  if (!t.closest('#emojiPop') && !t.closest('#emojiBtn')) $('#emojiPop').hidden = true;
  const hx = t.closest('[data-hidedm]'); if (hx) { e.preventDefault(); return hideDm(+hx.dataset.hidedm); }
  const open = t.closest('[data-open]'); if (open) return openTarget(open.dataset.open);
  const dm = t.closest('[data-dm]'); if (dm) return startDM(dm.dataset.dm);
  const pf = t.closest('[data-profile]'); if (pf) { closeDrawers(); return openProfile(+pf.dataset.profile); }
  const rv = t.closest('[data-reveal]'); if (rv) { S.reveal.add(+rv.dataset.reveal); return renderMessages('keep'); }
  const reactBtn=t.closest('[data-react]'); if(reactBtn){const id=+reactBtn.dataset.react; if(reactBtn.dataset.emoji){closeModal();await toggleReaction(id,reactBtn.dataset.emoji);} return;}
  const reactMenu=t.closest('[data-reactmenu]'); if(reactMenu){showReactionMenu(+reactMenu.dataset.reactmenu);return;}
  const bookmarkBtn=t.closest('[data-bookmark]'); if(bookmarkBtn){const id=+bookmarkBtn.dataset.bookmark;try{const r=await api('msg_bookmark',{target:S.target,id});const m=S.msgs.find(x=>x.id===id);if(m)m.bookmarked=r.bookmarked;renderMessages('keep');toast(r.bookmarked?'Message bookmarked.':'Bookmark removed.','ok');}catch(er){toast(er.msg,'err');}return;}
  const pinBtn=t.closest('[data-pin]'); if(pinBtn){const id=+pinBtn.dataset.pin;try{const r=await api('msg_pin',{target:S.target,id});const m=S.msgs.find(x=>x.id===id);if(m)m.pinned=r.pinned;renderMessages('keep');toast(r.pinned?'Message pinned in this conversation.':'Message unpinned.','ok');}catch(er){toast(er.msg,'err');}return;}
  const replyBtn = t.closest('[data-reply]');
  if (replyBtn) { const m = S.msgs.find(x => x.id === +replyBtn.dataset.reply); if (m) startReply(m); return; }
  const jump = t.closest('[data-reply-jump]');
  if (jump) {
    const id = +jump.dataset.replyJump;
    const node = document.querySelector(`#msgs .msg[data-mid="${id}"]`);
    if (node) { node.scrollIntoView({ behavior: 'smooth', block: 'center' }); node.classList.add('flash'); setTimeout(() => node.classList.remove('flash'), 1200); }
    else toast('The original message is not loaded. Load earlier messages to see it.', 'warn');
    return;
  }
  if (t.closest('[data-reply-cancel]')) { cancelReply(); return; }
  const pollVote=t.closest('[data-poll-vote]'); if(pollVote){try{await api('poll_vote',{target:S.target,poll_id:+pollVote.dataset.pollVote,option_id:+pollVote.dataset.option});openPolls();}catch(er){toast(er.msg||'Could not vote.','err');}return;}
  const editBtn = t.closest('[data-editmsg]');
  if (editBtn) { const m = S.msgs.find(x => x.id === +editBtn.dataset.editmsg); if (m) startEditMessage(m); return; }
  const histBtn = t.closest('[data-history]');
  if (histBtn) { try { const r = await api('msg_history', {id:+histBtn.dataset.history}); const items = r.items || []; modal('Message edit history', items.length ? items.map(x => `<div class="edit-history-item"><div class="muted sm">${esc(x.username)} · ${esc(x.at)}</div><div>${esc(x.body)}</div></div>`).join('') : '<div class="empty-s">No earlier versions were saved.</div>'); } catch(er) { toast(er.msg || 'Could not load edit history.','err'); } return; }
  if (t.closest('[data-edit-cancel]')) { cancelEditMessage(); return; }
  if (t.closest('[data-edit-save]')) { send(); return; }
  const dl = t.closest('[data-delmsg]');
  if (dl) { if (confirm('Delete this message for everyone?')) api('msg_delete', { id: +dl.dataset.delmsg }).then(() => { S.msgs = S.msgs.filter(m => m.id !== +dl.dataset.delmsg); renderMessages('keep'); toast('Message deleted.', 'ok'); }).catch(er => toast(er.msg, 'err')); return; }
  const adop = t.closest('[data-adop]');
  if (adop) { api('admin_user', { user_id: +adop.dataset.uid, op: adop.dataset.adop }).then(() => { toast('Done.', 'ok'); openAdminPanel('users'); }).catch(er => toast(er.msg, 'err')); return; }
  const adg = t.closest('[data-adgroup]');
  if (adg) { if (confirm('Delete this group and all its messages for everyone?')) api('admin_group_delete', { group_id: +adg.dataset.adgroup }).then(() => { toast('Group deleted.', 'ok'); openAdminPanel('groups'); }).catch(er => toast(er.msg, 'err')); return; }
  const adt = t.closest('[data-adtab]'); if (adt) return openAdminPanel(adt.dataset.adtab);
  const a = t.closest('[data-act]'); if (!a) return;
  const uid = +a.dataset.uid;
  switch (a.dataset.act) {
    case 'search-messages': openMessageSearch(); break;
    case 'media-gallery': openMediaGallery(); break;
    case 'polls': openPolls(); break;
    case 'pmenu': { const u = findUser(uid) || {}; const blocked = !!(S.dm && S.dm.blocked); showMenu(a, [
      { act: 'share-profile', icon: 'send', label: 'Share Profile', uid },
      { act: 'copy-uname', icon: 'info', label: 'Copy Username', uid },
      { act: 'copy-uid', icon: 'info', label: 'Copy User ID', uid },
      { act: blocked ? 'unblock' : 'block', icon: 'ban', label: blocked ? 'Unblock' : 'Block', danger: !blocked, uid },
      { act: 'report-profile', icon: 'ban', label: 'Report User Profile', danger: true, uid }]); break; }
    case 'share-profile': closeMenu(); copyText(location.origin + location.pathname.replace(/[^/]*$/, '') + 'index.php?u=' + uid, 'Profile link copied.'); break;
    case 'copy-uname': { closeMenu(); const u = findUser(uid); copyText(u ? u.username : '', 'Username copied.'); break; }
    case 'copy-uid': closeMenu(); copyText(String(uid), 'User ID copied.'); break;
    case 'report-profile': { closeMenu(); const reason = prompt('Why are you reporting this profile? Include a short explanation:'); if (reason && reason.trim()) api('admin_report_submit', { target_type: 'profile', target_id: String(uid), reason }).then(() => toast('Report submitted for moderator review.', 'ok')).catch(er => toast(er.msg, 'err')); break; }
    case 'newdm': openFriends('add'); break;
    case 'friends': openFriends(); break;
    case 'themes': openThemes(); break;
    case 'theme-save': saveTheme(); break;
    case 'theme-reset': S.theme={preset:'purple',accent:'#8b5cf6',chat:''}; applyTheme(S.theme); saveTheme(); break;
    case 'theme-chat-clear': S.theme.chat=''; applyTheme(S.theme); break;
    case 'newgroup': openCreateGroup(); break;
    case 'settings': openSettings(); break;
    case 'presence': openPresenceSettings(); break;
    case 'presence-clear': savePresencePrefs({state:'online',note:''}); closeModal(); renderSidebar(true); toast('Custom status cleared.','ok'); break;
    case 'feedback': openFeedbackForm(); break;
    case 'editprofile': openEditProfile(); break;
    case 'viewprofile': if (S.dm) openProfile(S.dm.peer.id); break;
    case 'closemodal': closeModal(); break;
    case 'menu': $('#sidebar').classList.add('open'); $('#backdrop').hidden = false; break;
    case 'members':
      if (innerWidth <= 1100) { $('#members').classList.toggle('open'); $('#backdrop').hidden = !$('#members').classList.contains('open'); }
      else { $('#members').classList.toggle('closed'); $('#app').classList.toggle('nomem'); }
      break;
    case 'admin': openAdmin(); break;
    case 'background': openBackgroundPicker(); break;
    case 'bgreset': applyBackground({image:'',dim:.28,blur:0,brightness:100,fit:'cover',position:'center center',scope:'app'}); $$('.wallpaper-card').forEach(c=>c.classList.remove('selected')); break;
    case 'bg-solid': applyBackground({...bgState(),image:''}); $$('.wallpaper-card').forEach(c=>c.classList.remove('selected')); break;
    case 'bg-save': saveTheme(); break;
    case 'bgapply': closeModal(); toast('Your personal background is saved.','ok'); break;
    case 'older': loadOlder(); break;
    case 'convmenu': convMenu(a); break;
    case 'block': closeMenu(); doBlock(uid); break;
    case 'unblock': closeMenu(); doUnblock(uid); break;
    case 'unblock-list': doUnblock(uid, true); break;
    case 'unblock-profile': doUnblock(uid).then(() => openProfile(uid)); break;
    case 'blocked': openBlocked(); break;
    case 'ginfo': closeMenu(); openGroupInfo(S.grp.id); break;
    case 'gadd': closeMenu(); openAddPeople(); break;
    case 'gleave': closeMenu(); leaveGroup(); break;
    case 'gdelete': deleteGroup(); break;
    case 'gsave': groupOp('group_update', { group_id: S.curGid, name: $('#gsName').value }, 'Group updated.'); break;
    case 'gicon': $('#gsIcon').click(); break;
    case 'gicon-remove': groupOp('group_update', { group_id: S.curGid, remove_icon: 1 }, 'Icon removed.'); break;
    case 'gkick': if (confirm('Remove this member from the group?')) groupOp('group_remove', { group_id: S.curGid, user_id: uid }, 'Member removed.'); break;
    case 'grole': groupOp('group_role', { group_id: S.curGid, user_id: uid, role: a.dataset.role }, 'Role updated.'); break;
    case 'call-voice': startCall('voice'); break;
    case 'call-video': startCall('video'); break;
    case 'gcall-voice': groupCall('voice'); break;
    case 'gcall-video': groupCall('video'); break;
    case 'gjoin': joinRoom(a.dataset.room, a.dataset.kind); break;
    case 'vjoin': joinRoom('voice', 'voice'); break;
    case 'vleave': leaveRoom(); break;
    case 'vshare': toggleGroupScreenShare(); break;
    case 'vcam': toggleVoiceCam(); break;
    case 'vmute': toggleVoiceMute(); break;
    case 'deafen': toggleDeafen(); break;
    case 'tabicon-pick': { const f = $('#vexaTabIconFile'); if (f) f.click(); break; }
    case 'tabicon-reset': { store.set('vexaTabIcon', ''); applyTabIcon(''); toast('Browser tab icon reset.', 'ok'); break; }
    case 'tabname-save': { const input = $('#vexaTabName'); const value = input ? input.value.trim().slice(0,48) : ''; if (!value) { toast('Enter a tab name first.', 'warn'); break; } store.set('vexaTabTitle', value); document.title = value; toast('Browser tab name saved.', 'ok'); break; }
    case 'tabname-reset': store.set('vexaTabTitle', ''); document.title = tabTitle(NT.titleBase); if ($('#vexaTabName')) $('#vexaTabName').value = ''; toast('Browser tab name reset.', 'ok'); break;
    case 'toggleuisound': if (window.VXUISound) { VXUISound.set(!VXUISound.isOn()); a.textContent = VXUISound.isOn() ? 'On' : 'Off'; if (VXUISound.isOn()) VXUISound.preview(); } break;
    case 'uisoundstyle': if (window.VXUISound) { a.textContent = VXUISound.cycleStyle() === 'clicky' ? 'Clicky' : 'Aether'; VXUISound.preview(); } break;
    case 'toggleuihover': if (window.VXUISound) { VXUISound.setHover(!VXUISound.hoverOn()); a.textContent = VXUISound.hoverOn() ? 'On' : 'Off'; } break;
    case 'previewuisound': if (window.VXUISound) VXUISound.preview(); break;
    case 'togglesound': store.set('sound', soundOn() ? '0' : '1'); a.textContent = soundOn() ? 'On' : 'Off'; if (soundOn()) beep(); break;
    case 'testnotif': popCard({ key: 'test', title: 'Test notification', body: 'This is how new messages will look.', av: av(A.me, 36) }); if (soundOn()) messageTone(); desktopNotify('Test notification', 'Desktop alerts are working.', 'test'); break;
    case 'notifperm': if ('Notification' in window) Notification.requestPermission().then(p => { a.textContent = p === 'granted' ? 'Enabled' : 'Blocked'; }); break;
    case 'testdevices':
      a.disabled = true; a.textContent = 'Testing…';
      getMedia('video').then(s => { const v = s.getVideoTracks().length; stopStream(s); toast(v ? 'Microphone and camera work.' : 'Microphone works. No camera found.', 'ok'); })
        .catch(er => toast(mediaErr(er), 'err')).finally(() => { a.disabled = false; a.textContent = 'Run test'; });
      break;
    case 'logout':
      if (!confirm('Log out of ' + A.name + '?')) break;
      (async () => { if (S.call) endCall(); if (S.inVoice) await leaveRoom(true); try { await api('logout'); } catch (er) {} location.href = 'login.php'; })();
      break;
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'gsIcon' && t.files[0]) { const fd = new FormData(); fd.append('group_id', S.curGid); fd.append('icon', t.files[0]); groupOp('group_update', fd, 'Icon updated.'); }
  if (t.id === 'gsPolicy') groupOp('group_update', { group_id: S.curGid, invite_policy: t.value }, 'Invite setting updated.');
});
$('#backdrop').addEventListener('click', closeDrawers);
document.addEventListener('click', async e=>{
 const fr=e.target.closest('[data-frequest],[data-frespond],[data-fremove],[data-fdm]');if(!fr)return;
 try{if(fr.dataset.frequest){await api('friend_request',{user_id:+fr.dataset.frequest});toast('Friend request sent.','ok');fr.disabled=true;fr.textContent='Request sent';}
 else if(fr.dataset.frespond){await api('friend_respond',{request_id:+fr.dataset.frespond,decision:fr.dataset.decision});toast(fr.dataset.decision==='accept'?'Friend request accepted.':'Friend request declined.','ok');S.again=true;schedule(true);openFriends('pending');}
 else if(fr.dataset.fremove){if(!confirm('Remove this friend?'))return;await api('friend_remove',{user_id:+fr.dataset.fremove});toast('Friend removed.','ok');openFriends('all');}
 else if(fr.dataset.fdm){const u=+fr.dataset.fdm;const r=await api('dm_open',{user_id:u});if(!S.convs.find(c=>c.id===r.conversation.id))S.convs.unshift(r.conversation);closeModal();openTarget('d:'+r.conversation.id);}
 }catch(er){toast(er.msg,'err');}
});
$('#modalClose').innerHTML = ic('x'); $('#modalClose').addEventListener('click', closeModal);
$('#modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.editing) { e.preventDefault(); cancelEditMessage(); return; }
  if (e.key === 'Escape' && S.replyTo) { e.preventDefault(); cancelReply(); return; }
  if (e.key === 'Escape') { closeImageViewer(); closeModal(); closeMenu(); $('#emojiPop').hidden = true; $('#gifPop').hidden = true; { const sp = $('#stickerPop'); if (sp) sp.hidden = true; } closeDrawers(); }
});
$('#emojiBtn').innerHTML = ic('smile', 22); $('#emojiBtn').addEventListener('click', () => { const pop = $('#emojiPop'); pop.hidden = !pop.hidden; $('#gifPop').hidden = true; { const sp = $('#stickerPop'); if (sp) sp.hidden = true; } if (!pop.hidden) openEmojiPicker(); });
$('#attachBtn').innerHTML = ic('plus',22); $('#attachBtn').addEventListener('click',()=>$('#attachInput').click()); $('#attachInput').addEventListener('change',e=>{if(S.target.startsWith('d:')||S.target.startsWith('g:')||S.target.startsWith('c:')) uploadSelectedFiles(e.target.files);e.target.value='';}); $('#gifBtn').addEventListener('click',()=>openGifPicker());
{ const sb = $('#stickerBtn'); if (sb) { sb.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h8l7-7V6a3 3 0 0 0-3-3h-3z"/><path d="M14 21v-4a3 3 0 0 1 3-3h4"/><circle cx="9" cy="10" r="1"/><circle cx="14" cy="10" r="1"/><path d="M9 14.2c1 .8 2.2.8 3.2 0"/></svg>'; sb.addEventListener('click', () => { const sp = $('#stickerPop'); if (sp.hidden) openStickerPicker(); else sp.hidden = true; }); } }
$('#sendBtn').innerHTML = ic('send', 18); $('#sendBtn').addEventListener('click', send);
$('#input').addEventListener('keydown', async e => {
  if (e.key === 'ArrowUp' && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey && !$('#input').value && !S.editing && !e.isComposing) {
    const active = document.activeElement;
    if (active === $('#input') && !$('#emojiPop').matches(':not([hidden])') && !$('#gifPop').matches(':not([hidden])')) {
      e.preventDefault();
      const targetAtKey = S.target;
      let latest = [...S.msgs].reverse().find(m => m.user_id === A.me.id && !/^\[(file|sticker):/.test(m.body));
      if (!latest) {
        try { const r = await api('msg_latest_own', {target:targetAtKey}); latest = r.message; }
        catch (er) { toast(er.msg || 'Could not load your last message.','err'); return; }
      }
      if (latest && targetAtKey === S.target && latest.user_id === A.me.id) startEditMessage(latest);
    }
    return;
  }
  if (e.key === 'Escape' && S.editing) { e.preventDefault(); cancelEditMessage(); return; }
  if (e.key === 'Escape' && S.replyTo) { e.preventDefault(); cancelReply(); return; }
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
});
$('#input').addEventListener('input', autosize);
$('#incAccept').innerHTML = ic('phone', 22); $('#incDecline').innerHTML = icEnd(22);
$('#incAccept').addEventListener('click', acceptCall); $('#incDecline').addEventListener('click', declineCall);
$('#cMic').addEventListener('click', () => toggleTrack('mic')); $('#cCam').addEventListener('click', () => toggleTrack('cam'));
$('#cSpk').addEventListener('click', toggleSpeaker); $('#cEnd').addEventListener('click', endCall);
$('#cShare').addEventListener('click', toggleScreenShare);
$('#gMic').addEventListener('click', toggleVoiceMute); $('#gCam').addEventListener('click', toggleVoiceCam); $('#gEnd').addEventListener('click', () => leaveRoom());
  const gShare = $('#gShare'); if (gShare) gShare.addEventListener('click', toggleGroupScreenShare);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { S.again = true; schedule(); } });
window.addEventListener('pagehide', () => {
  if (S.call) api('call_end', { call_id: S.call.id }, { keepalive: true }).catch(() => {});
  if (S.inVoice) api('voice_leave', {}, { keepalive: true }).catch(() => {});
});
window.addEventListener('online', () => { S.offline = 0; schedule(true); window.setTimeout(() => { if (navigator.onLine) hideConnectionBanner(); }, 1200); });
window.addEventListener('offline', () => showConnectionBanner('You’re offline. Messages may not send until you reconnect.', true));

/* ---------------- Phase 5: connection recovery ---------------- */
let connectionBannerTimer = 0;
function ensureConnectionBanner() {
  let el = document.getElementById('connectionRecoveryBanner');
  if (el) return el;
  el = document.createElement('div');
  el.id = 'connectionRecoveryBanner';
  el.className = 'connection-recovery';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = '<span class="connection-recovery-text"></span><button type="button" class="connection-recovery-retry">Retry</button><button type="button" class="connection-recovery-dismiss" aria-label="Dismiss connection notice">×</button>';
  document.body.appendChild(el);
  el.querySelector('.connection-recovery-retry').addEventListener('click', async () => {
    const btn = el.querySelector('.connection-recovery-retry');
    if (!navigator.onLine) { showConnectionBanner('Still offline. Check your internet connection.', true); return; }
    btn.disabled = true; btn.textContent = 'Checking…';
    try {
      await api('poll', {});
      S.offline = 0; S.again = true; schedule(true);
      showConnectionBanner('Connection restored. Refreshing your conversations…', false);
      connectionBannerTimer = window.setTimeout(hideConnectionBanner, 2200);
    } catch (err) {
      showConnectionBanner(navigator.onLine ? 'Could not reach Vexa. Try again in a moment.' : 'You’re offline. Messages may not send until you reconnect.', true);
    } finally { btn.disabled = false; btn.textContent = 'Retry'; }
  });
  el.querySelector('.connection-recovery-dismiss').addEventListener('click', hideConnectionBanner);
  return el;
}
function showConnectionBanner(message, retry) {
  const el = ensureConnectionBanner();
  el.querySelector('.connection-recovery-text').textContent = message;
  el.querySelector('.connection-recovery-retry').hidden = !retry;
  el.classList.add('visible');
  if (connectionBannerTimer) { clearTimeout(connectionBannerTimer); connectionBannerTimer = 0; }
}
function hideConnectionBanner() {
  const el = document.getElementById('connectionRecoveryBanner');
  if (el) el.classList.remove('visible');
  if (connectionBannerTimer) { clearTimeout(connectionBannerTimer); connectionBannerTimer = 0; }
}
if (!navigator.onLine) showConnectionBanner('You’re offline. Messages may not send until you reconnect.', true);

/* Viewport-safe shared tooltips: render outside clipped sidebar containers. */
let activeTip=null;function showTip(el){const text=el.getAttribute('data-tip');if(!text)return;hideTip();const tip=document.createElement('div');tip.className='viewport-tip';tip.textContent=text;document.body.appendChild(tip);const r=el.getBoundingClientRect();const w=tip.offsetWidth,h=tip.offsetHeight;let x=r.right+8,y=r.top+(r.height-h)/2;if(x+w>innerWidth-8)x=r.left-w-8;if(x<8)x=Math.max(8,Math.min(innerWidth-w-8,r.left+(r.width-w)/2));y=Math.max(8,Math.min(innerHeight-h-8,y));tip.style.left=x+'px';tip.style.top=y+'px';activeTip=tip;}function hideTip(){if(activeTip)activeTip.remove();activeTip=null;}document.addEventListener('pointerover',e=>{const el=e.target.closest('[data-tip]');if(el)showTip(el)});document.addEventListener('pointerout',e=>{if(e.target.closest('[data-tip]'))hideTip()});document.addEventListener('focusin',e=>{const el=e.target.closest('[data-tip]');if(el)showTip(el)});document.addEventListener('focusout',e=>{if(e.target.closest('[data-tip]'))hideTip()});window.addEventListener('resize',hideTip);window.addEventListener('scroll',hideTip,true);

/* ---------------- expose internals to feature modules ---------------- */
window.VX = { A, S, $, $$, esc, api, toast, ic, av, nm, clock, dayLabel, fmt, modal, closeModal, store, loadEmojiData, emojiRecent, emojiRemember, schedule, autosize, openGifPicker, renderMessages: m => renderMessages(m), openTarget: t => openTarget(t), get V() { return V; }, getSpeaking: () => SPK };

/* ---------------- boot ---------------- */
ShareFullscreen.attach();
try { const up = +new URLSearchParams(location.search).get('u'); if (up) setTimeout(() => openProfile(up), 1200); } catch (e) {}
new MutationObserver(() => ShareFullscreen.attach()).observe(document.body, { childList: true, subtree: true });
initEmoji(); syncHidden(); api('theme_get').then(r=>applyTheme(r.theme)).catch(()=>{initPersonalBg();}); renderSidebar(true); renderHeader(); renderMembers();
openTarget('c:' + A.generalId);
tick();
})();