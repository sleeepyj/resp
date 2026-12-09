/* Vexa reactions: every Unicode emoji + your stickers, searchable picker, frequently used, who-reacted, live sync. */
(() => {
'use strict';
const X = window.VX; if (!X) return;
const { S, $, $$, esc, api, toast, store } = X;
const FREQ_KEY = 'vxRxFreq';
const freq = () => { try { const o = JSON.parse(store.get(FREQ_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
const topFreq = n => Object.entries(freq()).sort((a, b) => b[1] - a[1]).map(x => x[0]).filter(e => !e.startsWith('stk:')).slice(0, n);
const bump = e => { const o = freq(); o[e] = (o[e] || 0) + 1; const keys = Object.keys(o); if (keys.length > 60) keys.sort((a, b) => o[a] - o[b]).slice(0, keys.length - 60).forEach(k => delete o[k]); store.set(FREQ_KEY, JSON.stringify(o)); };
const DEFAULT_QUICK = ['👍', '❤️', '😂'];
const quick = () => { const t = topFreq(3); DEFAULT_QUICK.forEach(d => { if (t.length < 3 && !t.includes(d)) t.push(d); }); return t.slice(0, 3); };
const isStk = e => e.startsWith('stk:');
const face = (e, cls = '') => isStk(e) ? `<img class="vx-rx-img ${cls}" src="sticker.php?t=${esc(e.slice(4))}" alt="Sticker reaction" loading="lazy">` : `<span class="vx-rx-e ${cls}">${esc(e)}</span>`;

/* ---------- reaction chips + quick buttons on every message ---------- */
function chipHtml(m, rx) {
  const names = rx.users || [], more = rx.count - names.length;
  const tip = (names.length ? names.join(', ') + (more > 0 ? ' and ' + more + ' more' : '') : rx.count + ' reaction' + (rx.count === 1 ? '' : 's')) + ' · ' + (isStk(rx.emoji) ? 'sticker' : rx.emoji) + (rx.mine ? ' (click to remove yours)' : ' (click to add yours)');
  return `<button type="button" class="vx-rx ${rx.mine ? 'mine' : ''}" data-vxreact="${m.id}" data-emoji="${esc(rx.emoji)}" title="${esc(tip)}" aria-label="${esc(tip)}" aria-pressed="${rx.mine ? 'true' : 'false'}">${face(rx.emoji)}<span class="vx-rx-n">${rx.count}</span></button>`;
}
function decorate() {
  const q = quick();
  S.msgs.forEach(m => {
    const el = $(`#msgs .msg[data-mid="${m.id}"]`); if (!el) return;
    const list = $('.reaction-list', el);
    if (list) {
      const rs = m.reactions || [];
      list.innerHTML = rs.map(r => chipHtml(m, r)).join('') + (rs.length ? `<button type="button" class="vx-rx vx-rx-add" data-vxpick="${m.id}" title="Add reaction" aria-label="Add reaction">☺<b>+</b></button>` : '');
    }
    const hov = $('.msg-hover-actions', el);
    if (hov && !$('.vx-quick', hov)) hov.insertAdjacentHTML('afterbegin', q.map(e => `<button type="button" class="msg-tool vx-quick" data-vxreact="${m.id}" data-emoji="${esc(e)}" title="React with ${esc(e)}" aria-label="React with ${esc(e)}">${esc(e)}</button>`).join(''));
  });
}
X.registerRender = X.registerRender || null;
window.VXH.postRender.push(decorate);

async function react(id, emoji) {
  try {
    const r = await api('msg_react', { target: S.target, id, emoji });
    const m = S.msgs.find(x => x.id === id); if (m) m.reactions = r.reactions || [];
    if (m && (m.reactions || []).some(x => x.emoji === emoji && x.mine)) bump(emoji);
    X.renderMessages('keep');
  } catch (e) { toast(e.msg || 'Could not save reaction.', 'err'); }
}

/* ---------- live updates from other people ---------- */
window.VXH.pollParams.push(() => (/^[cdg]:/.test(S.target) && S.msgs.length) ? { rx_ids: S.msgs.slice(-120).map(m => m.id) } : {});
window.VXH.onPoll.push(r => {
  if (!r.rx || r.target !== S.target) return;
  const scope = new Set((r.rx_scope || []).map(Number)); let changed = false;
  S.msgs.forEach(m => { if (!scope.has(m.id)) return; const nr = r.rx[m.id] || []; if (JSON.stringify(nr) !== JSON.stringify(m.reactions || [])) { m.reactions = nr; changed = true; } });
  if (changed && !S.editing) X.renderMessages('keep');
});

/* ---------- the picker ---------- */
const PK = { el: null, msgId: 0, q: '', html: null, tone: -1, stickers: null };
function tone() { return Math.max(0, Math.min(5, +(store.get('emojiTone') || 0))); }
function emojiGrid(D) {
  const t = tone(), pick = e => (t && e[4]) ? e[4][t - 1] : e[0];
  if (PK.html && PK.tone === t) return PK.html;
  PK.tone = t;
  PK.html = D.groups.map((g, gi) => `<section data-sec="g${gi}"><div class="vx-sec">${esc(g[1])}</div><div class="vx-grid">${D.list.filter(e => e[3] === gi).map(e => { const c = pick(e); return `<button type="button" class="vx-e" data-pk-emoji="${esc(c)}" data-n="${esc(e[1])}" title="${esc(e[1])}">${c}</button>`; }).join('')}</div></section>`).join('');
  return PK.html;
}
function stickerSection() {
  const ups = (PK.stickers || []);
  return `<section data-sec="stk"><div class="vx-sec">Your stickers</div>${ups.length ? `<div class="vx-grid vx-stk">${ups.map(u => `<button type="button" class="vx-e vx-stkbtn" data-pk-emoji="stk:${esc(u.tok)}" title="${esc(u.name)}"><img src="sticker.php?t=${esc(u.tok)}" alt="${esc(u.name)}" loading="lazy"></button>`).join('')}</div>` : `<div class="vx-empty">${PK.stickers === null ? 'Loading stickers…' : 'No stickers yet. Upload some from the sticker button in the message box, then react with them here.'}</div>`}</section>`;
}
function freqSection() {
  const f = Object.entries(freq()).sort((a, b) => b[1] - a[1]).slice(0, 24).map(x => x[0]);
  if (!f.length) return '';
  return `<section data-sec="freq"><div class="vx-sec">Frequently used</div><div class="vx-grid">${f.map(e => isStk(e) ? `<button type="button" class="vx-e vx-stkbtn" data-pk-emoji="${esc(e)}"><img src="sticker.php?t=${esc(e.slice(4))}" alt="sticker" loading="lazy"></button>` : `<button type="button" class="vx-e" data-pk-emoji="${esc(e)}">${esc(e)}</button>`).join('')}</div></section>`;
}
function renderPicker() {
  const D = window.EMOJI_DATA, body = $('#vxRxBody'); if (!body) return;
  const q = PK.q.trim().toLowerCase();
  if (q) {
    const toks = q.split(/\s+/), t = tone();
    const hits = D.list.map(e => { const label = e[1].toLowerCase(), hay = ' ' + label + ' ' + e[2].toLowerCase(); if (!toks.every(w => hay.includes(w))) return null; return [label === q ? 4 : label.startsWith(q) ? 3 : toks.every(w => hay.includes(' ' + w)) ? 2 : 1, e]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 300);
    const stk = (PK.stickers || []).filter(u => u.name.toLowerCase().includes(q));
    body.innerHTML = (hits.length || stk.length) ? `<div class="vx-sec">${hits.length + stk.length} result${hits.length + stk.length === 1 ? '' : 's'}</div><div class="vx-grid">${stk.map(u => `<button type="button" class="vx-e vx-stkbtn" data-pk-emoji="stk:${esc(u.tok)}" title="${esc(u.name)}"><img src="sticker.php?t=${esc(u.tok)}" alt="${esc(u.name)}"></button>`).join('')}${hits.map(([, e]) => { const c = (t && e[4]) ? e[4][t - 1] : e[0]; return `<button type="button" class="vx-e" data-pk-emoji="${esc(c)}" title="${esc(e[1])}">${c}</button>`; }).join('')}</div>` : `<div class="vx-empty">No emoji match “${esc(PK.q)}”.</div>`;
    return;
  }
  body.innerHTML = freqSection() + stickerSection() + emojiGrid(D);
}
function tabsHtml(D) {
  return `<button type="button" class="vx-tab" data-pk-jump="freq" title="Frequently used">🕘</button><button type="button" class="vx-tab" data-pk-jump="stk" title="Your stickers">🏷️</button>` + D.groups.map((g, i) => `<button type="button" class="vx-tab" data-pk-jump="g${i}" title="${esc(g[1])}">${g[0]}</button>`).join('');
}
function closePicker() { if (PK.el) { PK.el.remove(); PK.el = null; } document.removeEventListener('keydown', pkKey, true); }
function pkKey(e) { if (e.key === 'Escape') { e.stopPropagation(); closePicker(); } }
async function openPicker(msgId, anchor) {
  closePicker(); PK.msgId = msgId; PK.q = '';
  const el = document.createElement('div'); el.id = 'vxRxPop'; el.className = 'vx-pop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Add reaction');
  el.innerHTML = '<div class="vx-pop-head"><input id="vxRxSearch" class="field" placeholder="Search all emoji…" autocomplete="off" aria-label="Search emoji"></div><div class="vx-tabs" id="vxRxTabs"></div><div class="vx-body" id="vxRxBody"><div class="vx-empty">Loading emoji…</div></div><div class="vx-foot">Click to react · Shift+click to keep this open</div>';
  document.body.appendChild(el); PK.el = el;
  const r = anchor.getBoundingClientRect(), W = 352, H = 420, pad = 8, vw = innerWidth, vh = innerHeight;
  if (vw < 560) { el.classList.add('sheet'); }
  else { let left = Math.min(vw - W - pad, Math.max(pad, r.right - W)), top = r.top - H - 6; if (top < pad) top = Math.min(vh - H - pad, r.bottom + 6); el.style.left = left + 'px'; el.style.top = Math.max(pad, top) + 'px'; }
  document.addEventListener('keydown', pkKey, true);
  try { const D = await X.loadEmojiData(); $('#vxRxTabs').innerHTML = tabsHtml(D); renderPicker(); } catch (e) { $('#vxRxBody').innerHTML = '<div class="vx-empty">The emoji list (assets/emoji-data.js) could not be loaded.</div>'; }
  const s = $('#vxRxSearch'); if (matchMedia('(hover:hover)').matches) s.focus();
  if (PK.stickers === null) api('sticker_list').then(d => { PK.stickers = d.uploads || []; if (PK.el && !PK.q) renderPicker(); }).catch(() => { PK.stickers = []; });
}

/* ---------- who reacted ---------- */
async function showReactors(id, startEmoji) {
  try {
    const r = await api('msg_reactors', { target: S.target, id });
    const list = r.reactors || [];
    if (!list.length) { toast('No reactions on this message yet.'); return; }
    X.modal('Reactions', `<div class="vx-who">${list.map(g => `<div class="vx-who-grp ${g.emoji === startEmoji ? 'on' : ''}"><div class="vx-who-h">${face(g.emoji, 'lg')}<b>${g.users.length}</b></div><ul>${g.users.map(u => `<li>${esc(u.name)}</li>`).join('')}</ul></div>`).join('')}</div>`);
  } catch (e) { toast(e.msg || 'Could not load reactions.', 'err'); }
}

/* ---------- events (capture phase so we win over the older handlers) ---------- */
let pressT = null, pressFired = false;
document.addEventListener('click', e => {
  const t = e.target; if (!t || !t.closest) return;
  if (pressFired) { pressFired = false; e.preventDefault(); e.stopImmediatePropagation(); return; }
  const pickBtn = t.closest('[data-vxpick],[data-reactmenu]');
  if (pickBtn) { e.preventDefault(); e.stopImmediatePropagation(); openPicker(+(pickBtn.dataset.vxpick || pickBtn.dataset.reactmenu), pickBtn); return; }
  const rx = t.closest('[data-vxreact]');
  if (rx) { e.preventDefault(); e.stopImmediatePropagation(); react(+rx.dataset.vxreact, rx.dataset.emoji); return; }
  const inPop = t.closest('#vxRxPop');
  if (inPop) {
    e.stopImmediatePropagation();
    const em = t.closest('[data-pk-emoji]');
    if (em) { react(PK.msgId, em.dataset.pkEmoji); if (!e.shiftKey) closePicker(); return; }
    const jump = t.closest('[data-pk-jump]');
    if (jump) { PK.q = ''; const s = $('#vxRxSearch'); if (s) s.value = ''; renderPicker(); const sec = $(`#vxRxBody [data-sec="${jump.dataset.pkJump}"]`); const body = $('#vxRxBody'); if (sec && body) body.scrollTop = sec.offsetTop - body.offsetTop; }
    return;
  }
  if (PK.el) closePicker();
}, true);
document.addEventListener('input', e => { if (e.target && e.target.id === 'vxRxSearch') { PK.q = e.target.value; renderPicker(); } });
document.addEventListener('contextmenu', e => { const rx = e.target.closest && e.target.closest('[data-vxreact].vx-rx'); if (rx) { e.preventDefault(); showReactors(+rx.dataset.vxreact, rx.dataset.emoji); } });
document.addEventListener('touchstart', e => { const rx = e.target.closest && e.target.closest('.vx-rx[data-vxreact]'); if (!rx) return; pressFired = false; clearTimeout(pressT); pressT = setTimeout(() => { pressFired = true; showReactors(+rx.dataset.vxreact, rx.dataset.emoji); }, 550); }, { passive: true });
['touchend', 'touchmove', 'touchcancel'].forEach(ev => document.addEventListener(ev, () => clearTimeout(pressT), { passive: true }));
document.addEventListener('auxclick', e => { const rx = e.target.closest && e.target.closest('.vx-rx[data-vxreact]'); if (rx && e.button === 1) { e.preventDefault(); showReactors(+rx.dataset.vxreact, rx.dataset.emoji); } });
window.addEventListener('resize', closePicker);
})();
