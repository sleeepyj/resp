/* Vexa advanced chat search: keywords, user, date range, attachment/link/image/GIF/sticker/poll filters, jump to the original message. */
(() => {
'use strict';
const X = window.VX; if (!X) return;
const { S, $, $$, esc, api, toast } = X;
const ST = { last: 0, more: false, params: null, running: false };
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function plain(body) {
  body = String(body || '');
  let m = /^\[file:[a-f0-9]{32}\.[a-z0-9]{1,8}\|([^|]*)\|([^\]]+)\]$/.exec(body);
  if (m) return (m[2].startsWith('image/') ? '🖼️ ' : '📎 ') + m[1];
  m = /^\[sticker:[a-f0-9]{32}\|([^\]]*)\]$/.exec(body); if (m) return '🏷️ Sticker · ' + (m[1] || 'sticker');
  if (/^\[poll:\d+\]$/.test(body)) return '📊 Poll';
  if (/^https:\/\/(static|media)\.klipy\.com\//i.test(body.trim())) return '🎞️ GIF';
  return body.replace(/\s+/g, ' ');
}
function snippet(body, words) {
  let t = plain(body); if (t.length > 220) t = t.slice(0, 217) + '…';
  let h = esc(t);
  words.filter(Boolean).forEach(w => { h = h.replace(new RegExp('(' + reEsc(esc(w)) + ')', 'ig'), '<mark>$1</mark>'); });
  return h;
}
function resultHtml(r, words) {
  return `<button type="button" class="vx-hit" data-vx-jump="${r.id}"><span class="vx-hit-top"><b>${esc(r.name)}</b><span>${esc(new Date(r.ts * 1000).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }))}</span></span><span class="vx-hit-body">${snippet(r.body, words)}</span><span class="vx-hit-go">Jump ↗</span></button>`;
}
function readForm() {
  const f = $('#vxSearchForm'), has = [];
  $$('input[name="has"]:checked', f).forEach(c => has.push(c.value));
  return { q: f.q.value.trim(), user: f.user.value.trim(), from: f.from.value, to: f.to.value, has };
}
async function run(append) {
  if (ST.running) return;
  const box = $('#vxResults'); if (!box) return;
  if (!append) { ST.params = readForm(); ST.last = 0; }
  const p = ST.params;
  if (!p.q && !p.user && !p.from && !p.to && !p.has.length) { box.innerHTML = '<div class="empty-s">Enter a keyword, a username, a date range, or choose a filter.</div>'; return; }
  ST.running = true;
  if (!append) box.innerHTML = '<div class="empty-s">Searching…</div>';
  try {
    const r = await api('msg_search', { target: S.target, ...p, before: append ? ST.last : 0 });
    const words = p.q.split(/\s+/).filter(Boolean), list = r.results || [];
    const html = list.map(x => resultHtml(x, words)).join('');
    if (append) { const more = $('#vxMore'); if (more) more.remove(); box.insertAdjacentHTML('beforeend', html); }
    else box.innerHTML = list.length ? `<div class="vx-count">Newest first</div>` + html : '<div class="empty-s">No messages match those filters.</div>';
    if (list.length) ST.last = list[list.length - 1].id;
    ST.more = !!r.has_more;
    if (ST.more) box.insertAdjacentHTML('beforeend', '<button type="button" class="btn sm" id="vxMore" data-vx-more>Load more results</button>');
  } catch (e) { box.innerHTML = `<div class="notice err">${esc(e.msg || 'Search failed.')}</div>`; }
  finally { ST.running = false; }
}

function open() {
  const where = S.dm ? 'this conversation' : S.grp ? S.grp.name : '#general';
  X.modal('Search messages', `<form id="vxSearchForm" class="vx-sform" autocomplete="off">
    <label class="lbl">Keywords <span class="muted sm">(all words must match, in ${esc(where)})</span></label>
    <div class="row"><input class="field grow" name="q" maxlength="120" placeholder="Words, a phrase, or a file name…"><button class="btn primary" type="submit">Search</button></div>
    <div class="vx-grid2"><div><label class="lbl">From user</label><input class="field" name="user" maxlength="40" placeholder="username or display name"></div>
    <div><label class="lbl">After</label><input class="field" type="date" name="from"></div><div><label class="lbl">Before</label><input class="field" type="date" name="to"></div></div>
    <div class="vx-has"><span class="lbl">Only messages with</span>
      <label><input type="checkbox" name="has" value="attachment"> Files</label><label><input type="checkbox" name="has" value="image"> Images</label><label><input type="checkbox" name="has" value="link"> Links</label><label><input type="checkbox" name="has" value="gif"> GIFs</label><label><input type="checkbox" name="has" value="sticker"> Stickers</label><label><input type="checkbox" name="has" value="poll"> Polls</label>
      <button type="button" class="linkbtn" data-vx-clear>Clear</button></div>
  </form><div id="vxResults" class="vx-results"><div class="empty-s">Search by keyword, user, date or type. Click a result to jump to it.</div></div>`, true);
  const f = $('#vxSearchForm'); setTimeout(() => f.q.focus(), 30);
}
window.VX_openSearch = open;

/* ---------- jump to a message (loads older history around it when needed) ---------- */
function flash(node) { node.scrollIntoView({ behavior: 'smooth', block: 'center' }); node.classList.remove('flash'); void node.offsetWidth; node.classList.add('flash'); setTimeout(() => node.classList.remove('flash'), 2200); }
function presentBar(show) {
  let b = $('#vxJumpPresent');
  if (!show) { if (b) b.remove(); return; }
  if (b) return;
  b = document.createElement('button'); b.id = 'vxJumpPresent'; b.type = 'button'; b.className = 'vx-present'; b.textContent = '↓ You are viewing older messages · Jump to present';
  b.onclick = () => { presentBar(false); X.openTarget(S.target); };
  $('#chatView').appendChild(b);
}
async function jump(id) {
  X.closeModal();
  let node = $(`#msgs .msg[data-mid="${id}"]`);
  if (node) return flash(node);
  try {
    const r = await api('msg_around', { target: S.target, id });
    if (!r.messages || !r.messages.length) throw { msg: 'That message could not be loaded.' };
    S.msgs = r.messages; S.hasMore = !!r.has_more; S.lastId = r.messages[r.messages.length - 1].id;
    X.renderMessages('keep');
    node = $(`#msgs .msg[data-mid="${id}"]`);
    if (node) { node.scrollIntoView({ block: 'center' }); setTimeout(() => flash(node), 60); }
    ST.jumpTarget = S.target; presentBar(!!r.detached);
  } catch (e) { toast(e.msg || 'Could not jump to that message.', 'err'); }
}
window.VX_jumpToMessage = jump;

document.addEventListener('submit', e => { if (e.target && e.target.id === 'vxSearchForm') { e.preventDefault(); run(false); } });
document.addEventListener('click', e => {
  const t = e.target; if (!t || !t.closest) return;
  const j = t.closest('[data-vx-jump]'); if (j) { jump(+j.dataset.vxJump); return; }
  if (t.closest('[data-vx-more]')) { run(true); return; }
  if (t.closest('[data-vx-clear]')) { const f = $('#vxSearchForm'); if (f) { f.reset(); $('#vxResults').innerHTML = '<div class="empty-s">Filters cleared.</div>'; } }
});
/* leaving the conversation drops the "older messages" banner */
window.VXH.postRender.push(() => { if (ST.jumpTarget && ST.jumpTarget !== S.target) { ST.jumpTarget = ''; presentBar(false); } });
})();
