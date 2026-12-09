/* Vexa extras: Discord-style polls (inline in chat, multi-choice, timers, live results) + role colours on names. */
(() => {
'use strict';
const X = window.VX; if (!X) return;
const { S, $, $$, esc, api, toast, modal, closeModal } = X;

/* ---------------- polls ---------------- */
const P = { cache: {}, pending: new Set(), tick: null };
const POLL_RE = /^\[poll:(\d+)\]$/;
const pollId = m => { const x = POLL_RE.exec((m && m.body || '').trim()); return x ? +x[1] : 0; };

function timeLeft(po) {
  if (po.closed) return 'Poll closed';
  if (!po.ends) return 'No end time';
  const s = po.ends - Math.floor(Date.now() / 1000);
  if (s <= 0) return 'Poll closed';
  if (s < 90) return 'Less than a minute left';
  if (s < 3600) return Math.ceil(s / 60) + ' minutes left';
  if (s < 86400) { const h = Math.round(s / 3600); return h + ' hour' + (h === 1 ? '' : 's') + ' left'; }
  const d = Math.round(s / 86400); return d + ' day' + (d === 1 ? '' : 's') + ' left';
}
function pollHtml(po) {
  const total = po.total || 0, top = Math.max(0, ...po.options.map(o => o.votes));
  const opts = po.options.map(o => {
    const pct = total ? Math.round(o.votes * 100 / total) : 0;
    const lead = po.closed && top > 0 && o.votes === top;
    return `<button type="button" class="vxp-opt ${o.mine ? 'on' : ''} ${lead ? 'lead' : ''}" data-vxp-opt="${o.id}" data-vxp="${po.id}" ${po.closed ? 'disabled' : ''} aria-pressed="${o.mine}">
      <span class="vxp-fill" style="width:${pct}%"></span>
      <span class="vxp-mark ${po.multi ? 'sq' : ''}">${o.mine ? '✓' : ''}</span>
      <span class="vxp-txt">${esc(o.text)}</span>
      <span class="vxp-res"><b>${pct}%</b><small>${o.votes} vote${o.votes === 1 ? '' : 's'}</small></span></button>`;
  }).join('');
  return `<div class="vxp ${po.closed ? 'closed' : ''}" data-vxp-card="${po.id}">
    <div class="vxp-head"><span class="vxp-ico">📊</span><span class="vxp-label">Poll</span></div>
    <div class="vxp-q">${esc(po.question)}</div>
    <div class="vxp-sub">${po.closed ? 'Final results' : po.multi ? 'Select one or more answers' : 'Select one answer'}</div>
    <div class="vxp-opts">${opts}</div>
    <div class="vxp-foot"><span>${po.voters} vote${po.voters === 1 ? '' : 's'}</span><span class="dot">·</span><span>${esc(timeLeft(po))}</span>${(!po.closed && po.can_close) ? `<button type="button" class="vxp-end" data-vxp-end="${po.id}">End poll</button>` : ''}</div></div>`;
}
function paintPolls() {
  S.msgs.forEach(m => {
    const id = pollId(m); if (!id) return;
    const el = $(`#msgs .msg[data-mid="${m.id}"] .txt`); if (!el) return;
    const po = P.cache[id];
    const html = po ? pollHtml(po) : '<div class="vxp loading">📊 Loading poll…</div>';
    if (el.dataset.vxpHtml !== html) { el.innerHTML = html; el.dataset.vxpHtml = html; }
  });
}
async function fetchPolls(force) {
  const ids = [...new Set((S.msgs || []).map(pollId).filter(Boolean))];
  const need = force ? ids : ids.filter(i => !P.cache[i]);
  if (!need.length || !/^[cdg]:/.test(S.target)) return;
  const key = S.target + need.join(',');
  if (P.pending.has(key)) return; P.pending.add(key);
  try { const r = await api('poll_get', { target: S.target, ids: need }); Object.values(r.polls || {}).forEach(p => { P.cache[p.id] = p; }); paintPolls(); }
  catch (e) { /* keep placeholder */ } finally { P.pending.delete(key); }
}
window.VXH.postRender.push(() => { paintPolls(); fetchPolls(false); });
/* live results: refresh visible polls every 4s (and refresh the countdown text) */
setInterval(() => { if (document.hidden || !$('#msgs')) return; if ($('#msgs .vxp[data-vxp-card]')) fetchPolls(true); }, 4000);

async function vote(pid, oid) {
  const po = P.cache[pid]; if (!po || po.closed) return;
  const before = JSON.stringify(po);
  /* optimistic update so it feels instant */
  const opt = po.options.find(o => o.id === oid);
  if (opt) {
    if (opt.mine) { opt.mine = false; opt.votes--; po.total--; }
    else { if (!po.multi) po.options.forEach(o => { if (o.mine) { o.mine = false; o.votes--; po.total--; } }); opt.mine = true; opt.votes++; po.total++; }
    po.voters = Math.max(po.voters, 0); paintPolls();
  }
  try { const r = await api('poll_vote', { target: S.target, poll_id: pid, option_id: oid }); if (r.poll) P.cache[pid] = r.poll; }
  catch (e) { P.cache[pid] = JSON.parse(before); toast(e.msg || 'Could not vote.', 'err'); }
  paintPolls();
}
async function endPoll(pid) {
  if (!confirm('End this poll now? Nobody will be able to vote after this.')) return;
  try { const r = await api('poll_close', { target: S.target, poll_id: pid }); if (r.poll) P.cache[pid] = r.poll; paintPolls(); toast('Poll ended.', 'ok'); }
  catch (e) { toast(e.msg || 'Could not end the poll.', 'err'); }
}

/* ---------------- create-poll modal ---------------- */
const DURS = [[1, '1 hour'], [4, '4 hours'], [8, '8 hours'], [24, '24 hours'], [72, '3 days'], [168, '1 week'], [336, '2 weeks']];
function openCreatePoll() {
  if (!/^[cdg]:/.test(S.target)) return toast('Open a chat first.', 'err');
  modal('Create Poll', `<form id="vxpForm" class="vxp-form" novalidate>
    <label class="lbl">Question</label>
    <input class="field" id="vxpQ" maxlength="240" placeholder="What question do you want to ask?" autocomplete="off">
    <label class="lbl">Answers</label>
    <div id="vxpAnswers"></div>
    <button type="button" class="btn sm" id="vxpAdd">＋ Add another answer</button>
    <div class="vxp-row"><div><label class="lbl">Duration</label><select class="field" id="vxpDur">${DURS.map(d => `<option value="${d[0]}" ${d[0] === 24 ? 'selected' : ''}>${d[1]}</option>`).join('')}</select></div>
      <label class="vxp-check"><input type="checkbox" id="vxpMulti"><span>Allow multiple answers</span></label></div>
    <div class="row end"><button type="button" class="btn" data-act="closemodal">Cancel</button><button class="btn primary" type="submit" id="vxpGo">Post poll</button></div></form>`, true);
  const box = $('#vxpAnswers');
  const add = (v = '') => { if (box.children.length >= 10) return toast('Polls can have up to 10 answers.'); const i = document.createElement('div'); i.className = 'vxp-ans'; i.innerHTML = `<input class="field" maxlength="160" placeholder="Type your answer" value="${esc(v)}" autocomplete="off"><button type="button" class="vxp-x" title="Remove" aria-label="Remove answer">✕</button>`; box.appendChild(i); };
  add(); add();
  $('#vxpAdd').onclick = () => { add(); box.lastChild.querySelector('input').focus(); };
  box.addEventListener('click', e => { const x = e.target.closest('.vxp-x'); if (x) { if (box.children.length > 2) x.parentNode.remove(); else toast('A poll needs at least 2 answers.'); } });
  $('#vxpForm').addEventListener('submit', async e => {
    e.preventDefault();
    const options = $$('#vxpAnswers input').map(i => i.value.trim()).filter(Boolean), question = $('#vxpQ').value.trim();
    if (!question) return toast('Enter a question.', 'err');
    if (options.length < 2) return toast('Add at least 2 answers.', 'err');
    const b = $('#vxpGo'); b.disabled = true;
    try { await api('poll_create', { target: S.target, question, options, hours: +$('#vxpDur').value, multi: $('#vxpMulti').checked ? 1 : 0 }); closeModal(); X.schedule(true); toast('Poll posted.', 'ok'); }
    catch (er) { toast(er.msg || 'Could not create the poll.', 'err'); b.disabled = false; }
  });
  setTimeout(() => $('#vxpQ') && $('#vxpQ').focus(), 50);
}

/* composer button */
function addComposerBtn() {
  if ($('#pollBtn')) return; const g = $('#gifBtn'); if (!g) return;
  const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn'; b.id = 'pollBtn'; b.title = 'Create a poll'; b.setAttribute('aria-label', 'Create a poll'); b.textContent = '📊';
  g.parentNode.insertBefore(b, g);
}
addComposerBtn();

document.addEventListener('click', e => {
  const t = e.target; if (!t || !t.closest) return;
  const opt = t.closest('[data-vxp-opt]'); if (opt) { e.preventDefault(); e.stopImmediatePropagation(); vote(+opt.dataset.vxp, +opt.dataset.vxpOpt); return; }
  const end = t.closest('[data-vxp-end]'); if (end) { e.preventDefault(); e.stopImmediatePropagation(); endPoll(+end.dataset.vxpEnd); return; }
  if (t.closest('#pollBtn') || t.closest('[data-act="polls"]')) { e.preventDefault(); e.stopImmediatePropagation(); if (t.closest('[data-act="polls"]')) closeModal(); openCreatePoll(); }
}, true);


/* ---------------- call window: full screen / minimize to a floating mini window / hide to a pill ---------------- */
function initCallWin(id, label, statusSel) {
  const el = $('#' + id); if (!el) return;
  const bar = $('.call-windowbar', el), acts = $('.call-window-actions', el); if (!bar || !acts) return;
  acts.innerHTML = '<button type="button" class="call-window-btn" data-cw="fs" title="Full screen" aria-label="Full screen">⛶ <span>Full screen</span></button>'
    + '<button type="button" class="call-window-btn" data-cw="min" title="Minimize and keep using the site" aria-label="Minimize call">▁ <span>Minimize</span></button>'
    + '<button type="button" class="call-window-btn" data-cw="max" title="Expand call" aria-label="Expand call">⤢</button>'
    + '<button type="button" class="call-window-btn" data-cw="hide" title="Hide (call keeps running)" aria-label="Hide call window">✕</button>';
  const pill = document.createElement('button'); pill.type = 'button'; pill.className = 'call-pill'; pill.hidden = true;
  pill.innerHTML = '📞 <span class="cp-l">' + esc(label) + '</span> <b class="cp-t"></b> <span class="cp-r">· Return to call</span>';
  document.body.appendChild(pill);
  const setState = st => {
    if (st !== 'full' && document.fullscreenElement === el) document.exitFullscreen().catch(() => {});
    el.classList.toggle('mini', st === 'mini'); el.classList.toggle('cw-hidden', st === 'hidden'); pill.hidden = st !== 'hidden';
    if (st !== 'mini') { el.style.left = el.style.top = el.style.right = el.style.bottom = ''; }
  };
  const tick = () => { const t = $(statusSel); const b = $('.cp-t', pill); if (t && b) b.textContent = t.textContent; };
  setInterval(() => { if (!pill.hidden) tick(); }, 1000);
  pill.addEventListener('click', () => setState('full'));
  acts.addEventListener('click', e => {
    const b = e.target.closest('[data-cw]'); if (!b) return; e.preventDefault(); e.stopPropagation();
    const a = b.dataset.cw;
    if (a === 'min') { setState('mini'); tick(); }
    else if (a === 'max') setState('full');
    else if (a === 'hide') { setState('hidden'); tick(); }
    else if (a === 'fs') { if (document.fullscreenElement === el) document.exitFullscreen().catch(() => {}); else if (el.requestFullscreen) el.requestFullscreen().catch(() => toast('Your browser blocked full screen.', 'err')); }
  });
  /* drag the mini window by its title bar */
  let drag = null;
  bar.addEventListener('pointerdown', e => {
    if (!el.classList.contains('mini') || e.target.closest('button')) return;
    const r = el.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height };
    try { bar.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault();
  });
  bar.addEventListener('pointermove', e => {
    if (!drag) return;
    const x = Math.max(4, Math.min(innerWidth - drag.w - 4, e.clientX - drag.dx)), y = Math.max(4, Math.min(innerHeight - drag.h - 4, e.clientY - drag.dy));
    el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.right = 'auto'; el.style.bottom = 'auto';
  });
  ['pointerup', 'pointercancel'].forEach(ev => bar.addEventListener(ev, () => { drag = null; }));
  bar.addEventListener('dblclick', e => { if (!e.target.closest('button')) setState(el.classList.contains('mini') ? 'full' : 'mini'); });
  /* every new call starts full size; the pill goes away when the call ends */
  new MutationObserver(() => { setState('full'); }).observe(el, { attributes: true, attributeFilter: ['hidden'] });
}
initCallWin('callui', 'Active call', '#callStatus');
initCallWin('gcallui', 'Group call', '#gStatus');

/* ---------------- role colours on names ---------------- */
function paintRoles() {
  S.msgs.forEach(m => {
    if (!m.role_color) return;
    const b = $(`#msgs .msg[data-mid="${m.id}"] .who .namebtn b`); if (!b) return;
    b.style.color = m.role_color; b.title = m.role_name || '';
  });
}
window.VXH.postRender.push(paintRoles);
})();
