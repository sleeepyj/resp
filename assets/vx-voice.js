/* Vexa advanced voice settings: devices, input/output volume, noise gate, push-to-talk, processing, quality, per-person volume.
 * Works in Settings (not on a call) and from the ⚙ button during a call. Everything applies live and is saved on this device. */
(() => {
'use strict';
const X = window.VX; if (!X || !navigator.mediaDevices) return;
const { S, $, $$, esc, toast, modal, store } = X;
const KEY = 'vxVoice', UKEY = 'vxVoiceUsers';
const DEF = { inputId: 'default', outputId: 'default', inVol: 100, outVol: 100, echo: true, noise: true, agc: true, mode: 'vad', gate: false, gateDb: -50, pttKey: 'ControlRight', bitrate: 0 };
const load = (k, d) => { try { const o = JSON.parse(store.get(k) || 'null'); return o && typeof o === 'object' ? o : d; } catch (e) { return d; } };
let CFG = Object.assign({}, DEF, load(KEY, {})), USERV = load(UKEY, {});
const save = () => { store.set(KEY, JSON.stringify(CFG)); store.set(UKEY, JSON.stringify(USERV)); };
const GUM = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
const procC = () => ({ echoCancellation: !!CFG.echo, noiseSuppression: !!CFG.noise, autoGainControl: !!CFG.agc });

/* ---------------- audio pipeline: mic -> input volume -> noise gate / push-to-talk -> sent track ---------------- */
const PIPES = new Set(); let loopT = null, pttDown = false, pttUntil = 0, binding = false;
function processStream(raw) {
  const rawTrack = raw.getAudioTracks()[0]; if (!rawTrack) return raw;
  let ctx; try { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return raw; }
  try {
    if (ctx.resume) ctx.resume();
    const src = ctx.createMediaStreamSource(new MediaStream([rawTrack])), gain = ctx.createGain(), gate = ctx.createGain(), an = ctx.createAnalyser(), dest = ctx.createMediaStreamDestination();
    an.fftSize = 1024; gain.gain.value = CFG.inVol / 100;
    src.connect(gain); gain.connect(an); gain.connect(gate); gate.connect(dest);
    const out = new MediaStream(); dest.stream.getAudioTracks().forEach(t => out.addTrack(t)); raw.getVideoTracks().forEach(t => out.addTrack(t));
    const pipe = { ctx, src, gain, gate, an, raw: rawTrack, buf: new Float32Array(an.fftSize), level: -100, open: true, hold: 0, monitor: false, t: Date.now() };
    const track = out.getAudioTracks()[0], nativeStop = track.stop.bind(track);
    track.stop = () => { nativeStop(); try { pipe.raw.stop(); } catch (e) {} PIPES.delete(pipe); try { ctx.close(); } catch (e) {} };
    PIPES.add(pipe); startLoop();
    return out;
  } catch (e) { try { ctx.close(); } catch (x) {} return raw; }
}
navigator.mediaDevices.getUserMedia = async function (c) {
  if (!c || !c.audio) return GUM(c);
  const a = typeof c.audio === 'object' ? Object.assign({}, c.audio) : {};
  Object.assign(a, procC());
  if (CFG.inputId && CFG.inputId !== 'default') a.deviceId = { exact: CFG.inputId };
  let s;
  try { s = await GUM(Object.assign({}, c, { audio: a })); }
  catch (e) { if (e && e.name === 'OverconstrainedError' && a.deviceId) { delete a.deviceId; s = await GUM(Object.assign({}, c, { audio: a })); } else throw e; }
  return processStream(s);
};
function startLoop() { if (!loopT) loopT = setInterval(tick, 30); }
function tick() {
  if (!PIPES.size) { clearInterval(loopT); loopT = null; updatePttBadge(false); return; }
  const now = performance.now(); let talking = true;
  PIPES.forEach(p => {
    p.an.getFloatTimeDomainData(p.buf); let s = 0; for (let i = 0; i < p.buf.length; i++) s += p.buf[i] * p.buf[i];
    const rms = Math.sqrt(s / p.buf.length); p.level = rms > 0 ? 20 * Math.log10(rms) : -100;
    let open = true;
    if (CFG.mode === 'ptt') open = pttDown || now < pttUntil;
    else if (CFG.gate) { if (p.level >= CFG.gateDb) p.hold = now + 280; open = now < p.hold; }
    talking = open;
    if (open !== p.open) { p.open = open; p.gate.gain.setTargetAtTime(open ? 1 : 0, p.ctx.currentTime, 0.015); }
  });
  if (TEST && !document.getElementById('vxvMeter')) stopTest();
  updatePttBadge(talking); paintMeter(); applyOutputs();
}
function applyLive() {
  PIPES.forEach(p => { p.gain.gain.value = CFG.inVol / 100; try { p.raw.applyConstraints(procC()).catch(() => {}); } catch (e) {} });
  applyOutputs(); applyBitrate();
}
async function switchInput() {
  for (const p of [...PIPES]) {
    try {
      const a = Object.assign({}, procC()); if (CFG.inputId !== 'default') a.deviceId = { exact: CFG.inputId };
      const ns = await GUM({ audio: a }), nt = ns.getAudioTracks()[0]; if (!nt) continue;
      try { p.src.disconnect(); } catch (e) {} const old = p.raw; p.raw = nt;
      p.src = p.ctx.createMediaStreamSource(new MediaStream([nt])); p.src.connect(p.gain); try { old.stop(); } catch (e) {}
    } catch (e) { toast('Could not switch to that microphone.', 'err'); }
  }
}

/* ---------------- push-to-talk ---------------- */
const keyName = c => ({ ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Left Alt', AltRight: 'Right Alt', ShiftLeft: 'Left Shift', ShiftRight: 'Right Shift', Backquote: '`', Space: 'Space', CapsLock: 'Caps Lock' }[c] || String(c).replace(/^Key|^Digit/, ''));
const typing = t => t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
const safeKey = c => /^(Control|Alt|Shift|Meta)|^F\d+$|^CapsLock$|^Pause|^ScrollLock/.test(c);
addEventListener('keydown', e => {
  if (binding || CFG.mode !== 'ptt' || e.code !== CFG.pttKey) return;
  if (typing(e.target) && !safeKey(e.code)) return;
  pttDown = true;
}, true);
addEventListener('keyup', e => { if (e.code === CFG.pttKey && pttDown) { pttDown = false; pttUntil = performance.now() + 220; } }, true);
addEventListener('blur', () => { pttDown = false; });
function updatePttBadge(talking) {
  const show = CFG.mode === 'ptt' && PIPES.size && ((S.call && !$('#callui').hidden) || !$('#gcallui').hidden);
  $$('.vxv-ptt').forEach(b => { b.hidden = !show; if (show) { b.textContent = talking ? '🎙 Transmitting' : '🎙 Push-to-talk: hold ' + keyName(CFG.pttKey); b.classList.toggle('on', !!talking); } });
}

/* ---------------- output: speaker device, volume, per-person volume ---------------- */
function applyOutputs() {
  $$('#callRemoteAudio, #audioSink audio').forEach(a => {
    const uid = a.id && a.id.indexOf('aud-') === 0 ? a.id.slice(4) : (S.call && S.call.peer ? String(S.call.peer.id) : '');
    const v = Math.max(0, Math.min(1, CFG.outVol / 100 * ((USERV[uid] == null ? 100 : USERV[uid]) / 100)));
    if (Math.abs(a.volume - v) > 0.001) a.volume = v;
    const want = CFG.outputId === 'default' ? '' : CFG.outputId;
    if (a.setSinkId && a.sinkId !== want) a.setSinkId(want).catch(() => {});
  });
}
setInterval(applyOutputs, 900);
/* ---------------- voice quality (max audio bitrate) ---------------- */
function applyBitrate() {
  if (!CFG.bitrate) return;
  const pcs = []; try { if (S.call && S.call.pc && S.call.pc.pc) pcs.push(S.call.pc.pc); const V = X.V; if (V && V.peers) V.peers.forEach(p => p.pc && pcs.push(p.pc)); } catch (e) {}
  pcs.forEach(pc => pc.getSenders().forEach(s => {
    if (!s.track || s.track.kind !== 'audio') return;
    try { const p = s.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}]; const bps = CFG.bitrate * 1000;
      if (p.encodings[0].maxBitrate !== bps) { p.encodings[0].maxBitrate = bps; s.setParameters(p).catch(() => {}); } } catch (e) {}
  }));
}
setInterval(applyBitrate, 3000);

/* ---------------- settings panel ---------------- */
let TEST = null, devAudio = { inputs: [], outputs: [] };
const dbPct = db => Math.max(0, Math.min(100, (db + 80) * 100 / 80));
function paintMeter() {
  const m = document.getElementById('vxvMeter'); if (!m) return;
  const p = [...PIPES].pop(), db = p ? p.level : -100;
  m.firstElementChild.style.width = dbPct(db) + '%';
  m.lastElementChild.style.left = dbPct(CFG.gateDb) + '%'; m.lastElementChild.style.display = (CFG.mode === 'vad' && CFG.gate) ? '' : 'none';
  m.classList.toggle('closed', !!p && !p.open);
  const t = document.getElementById('vxvDb'); if (t) t.textContent = p ? Math.round(db) + ' dB' : '—';
}
function stopTest() { if (TEST) { TEST.getTracks().forEach(t => t.stop()); TEST = null; } const b = document.getElementById('vxvTest'); if (b) b.textContent = 'Start mic test'; }
async function listDevices() {
  try {
    const all = await navigator.mediaDevices.enumerateDevices();
    devAudio.inputs = all.filter(d => d.kind === 'audioinput'); devAudio.outputs = all.filter(d => d.kind === 'audiooutput');
  } catch (e) { devAudio = { inputs: [], outputs: [] }; }
}
const opts = (list, cur, label) => `<option value="default" ${cur === 'default' ? 'selected' : ''}>System default</option>` + list.filter(d => d.deviceId !== 'default' && d.deviceId !== 'communications').map((d, i) => `<option value="${esc(d.deviceId)}" ${cur === d.deviceId ? 'selected' : ''}>${esc(d.label || label + ' ' + (i + 1))}</option>`).join('');
const inCall = () => !!((S.call && !$('#callui').hidden) || !$('#gcallui').hidden);
function callPeople() {
  const out = [];
  try {
    if (S.call && S.call.peer && !$('#callui').hidden) out.push({ id: String(S.call.peer.id), name: X.nm(S.call.peer) });
    const V = X.V; if (V && V.room && V.peers) V.peers.forEach((p, id) => { const m = (S.members || []).find(u => String(u.id) === String(id)) || (V.roster || []).find(u => String(u.id || u.user_id) === String(id)) || {}; out.push({ id: String(id), name: m.name || m.username || ('User #' + id) }); });
  } catch (e) {}
  return out;
}
const sw = (id, label, on, sub) => `<label class="vxv-sw"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span class="vxv-track"></span><span class="vxv-lbl">${label}${sub ? `<small>${sub}</small>` : ''}</span></label>`;
function panelHtml() {
  const live = inCall(), sink = 'setSinkId' in HTMLMediaElement.prototype, noLabels = devAudio.inputs.length && devAudio.inputs.every(d => !d.label);
  const people = live ? callPeople() : [];
  return `<div class="vxv">
  ${live ? '<div class="vxv-live">● You are on a call — changes apply instantly.</div>' : ''}
  <h4>Input</h4>
  <label class="lbl">Microphone</label><select class="field" id="vxvIn">${opts(devAudio.inputs, CFG.inputId, 'Microphone')}</select>
  ${noLabels ? '<button type="button" class="btn sm" id="vxvPerm" style="margin-top:6px">Allow microphone access to see device names</button>' : ''}
  <label class="lbl">Input volume</label><div class="vxv-row"><input type="range" id="vxvInVol" min="0" max="200" step="1" value="${CFG.inVol}"><b class="vxv-val" id="vxvInVolV">${CFG.inVol}%</b></div>
  <label class="lbl">Input level</label><div class="vxv-row"><div class="vxv-meter" id="vxvMeter"><i></i><u></u></div><b class="vxv-val" id="vxvDb">—</b></div>
  <div class="vxv-row">${live ? '<small class="muted">This is your live microphone level.</small>' : '<button type="button" class="btn sm" id="vxvTest">Start mic test</button>'}<label class="vxv-inline" id="vxvMonWrap"><input type="checkbox" id="vxvMon" ${live ? 'disabled' : ''}> Hear myself <small class="muted">(use headphones)</small></label></div>
  <h4>Input mode</h4>
  <div class="vxv-seg"><label><input type="radio" name="vxvMode" value="vad" ${CFG.mode === 'vad' ? 'checked' : ''}><span>Voice activity</span></label><label><input type="radio" name="vxvMode" value="ptt" ${CFG.mode === 'ptt' ? 'checked' : ''}><span>Push to talk</span></label></div>
  <div id="vxvVad" ${CFG.mode === 'vad' ? '' : 'hidden'}>${sw('vxvGate', 'Noise gate', CFG.gate, 'Only send sound louder than the threshold below')}
    <div class="vxv-row"><input type="range" id="vxvGateDb" min="-80" max="-10" step="1" value="${CFG.gateDb}" ${CFG.gate ? '' : 'disabled'}><b class="vxv-val" id="vxvGateV">${CFG.gateDb} dB</b></div></div>
  <div id="vxvPtt" ${CFG.mode === 'ptt' ? '' : 'hidden'}><div class="vxv-row"><span>Shortcut key</span><button type="button" class="btn sm" id="vxvKey">${esc(keyName(CFG.pttKey))}</button></div><small class="muted">Hold the key to talk. Modifier keys (Ctrl, Alt, Shift) and F-keys work even while typing in chat.</small></div>
  <h4>Audio processing</h4>
  ${sw('vxvNoise', 'Noise suppression', CFG.noise, 'Removes background noise like fans and keyboards')}
  ${sw('vxvEcho', 'Echo cancellation', CFG.echo, 'Stops your speakers feeding back into your mic')}
  ${sw('vxvAgc', 'Automatic gain control', CFG.agc, 'Evens out how loud you sound')}
  <h4>Output</h4>
  <label class="lbl">Speakers / headphones</label>
  ${sink ? `<select class="field" id="vxvOut">${opts(devAudio.outputs, CFG.outputId, 'Speaker')}</select>` : '<div class="muted sm">Your browser can’t pick a speaker here (it uses the system default). Chrome and Edge can.</div>'}
  <label class="lbl">Output volume</label><div class="vxv-row"><input type="range" id="vxvOutVol" min="0" max="100" step="1" value="${CFG.outVol}"><b class="vxv-val" id="vxvOutVolV">${CFG.outVol}%</b></div>
  <div class="vxv-row"><button type="button" class="btn sm" id="vxvSpk">▶ Test speakers</button></div>
  <h4>Voice quality</h4>
  <select class="field" id="vxvBr">${[[0, 'Automatic (recommended)'], [24, 'Low data · 24 kbps'], [32, 'Standard · 32 kbps'], [64, 'High · 64 kbps'], [128, 'Studio · 128 kbps']].map(o => `<option value="${o[0]}" ${CFG.bitrate === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>
  ${people.length ? `<h4>People in this call</h4>${people.map(p => `<div class="vxv-person"><span>${esc(p.name)}</span><input type="range" min="0" max="100" value="${USERV[p.id] == null ? 100 : USERV[p.id]}" data-vxv-user="${esc(p.id)}"><b class="vxv-val">${USERV[p.id] == null ? 100 : USERV[p.id]}%</b></div>`).join('')}` : ''}
  <div class="vxv-foot">${live ? '' : '<button type="button" class="btn" id="vxvBack">← Back to settings</button>'}<button type="button" class="btn danger-o" id="vxvReset">Reset to defaults</button></div></div>`;
}
async function openVoice() {
  stopTest(); await listDevices();
  modal('Voice & audio', panelHtml(), true);
  const $$id = id => document.getElementById(id), on = (id, ev, fn) => { const e = $$id(id); if (e) e.addEventListener(ev, fn); };
  const rerender = async () => { await listDevices(); const b = $('#modalBody'); if (b) { b.innerHTML = panelHtml(); bind(); } };
  const bind = () => {
    on('vxvIn', 'change', e => { CFG.inputId = e.target.value; save(); switchInput(); });
    on('vxvPerm', 'click', async () => { try { const s = await GUM({ audio: true }); s.getTracks().forEach(t => t.stop()); rerender(); } catch (e) { toast('Microphone access was blocked.', 'err'); } });
    on('vxvInVol', 'input', e => { CFG.inVol = +e.target.value; $$id('vxvInVolV').textContent = CFG.inVol + '%'; save(); applyLive(); });
    on('vxvTest', 'click', async () => {
      if (TEST) return stopTest();
      try { TEST = await navigator.mediaDevices.getUserMedia({ audio: true }); $$id('vxvTest').textContent = 'Stop mic test'; listDevices(); } catch (e) { toast('Microphone access was blocked.', 'err'); }
    });
    on('vxvMon', 'change', e => { const p = [...PIPES].pop(); if (!p) { e.target.checked = false; return toast('Start the mic test first.'); } p.monitor = e.target.checked; try { e.target.checked ? p.gate.connect(p.ctx.destination) : p.gate.disconnect(p.ctx.destination); } catch (x) {} });
    $$('input[name="vxvMode"]').forEach(r => r.addEventListener('change', () => { CFG.mode = r.value; save(); $$id('vxvVad').hidden = CFG.mode !== 'vad'; $$id('vxvPtt').hidden = CFG.mode !== 'ptt'; updatePttBadge(false); }));
    on('vxvGate', 'change', e => { CFG.gate = e.target.checked; $$id('vxvGateDb').disabled = !CFG.gate; save(); });
    on('vxvGateDb', 'input', e => { CFG.gateDb = +e.target.value; $$id('vxvGateV').textContent = CFG.gateDb + ' dB'; save(); });
    on('vxvKey', 'click', e => {
      binding = true; const b = e.target; b.textContent = 'Press a key… (Esc cancels)';
      const h = ev => { ev.preventDefault(); ev.stopPropagation(); if (ev.code !== 'Escape') { CFG.pttKey = ev.code; save(); } b.textContent = keyName(CFG.pttKey); removeEventListener('keydown', h, true); setTimeout(() => { binding = false; }, 50); };
      addEventListener('keydown', h, true);
    });
    on('vxvNoise', 'change', e => { CFG.noise = e.target.checked; save(); applyLive(); });
    on('vxvEcho', 'change', e => { CFG.echo = e.target.checked; save(); applyLive(); });
    on('vxvAgc', 'change', e => { CFG.agc = e.target.checked; save(); applyLive(); });
    on('vxvOut', 'change', e => { CFG.outputId = e.target.value; save(); applyOutputs(); });
    on('vxvOutVol', 'input', e => { CFG.outVol = +e.target.value; $$id('vxvOutVolV').textContent = CFG.outVol + '%'; save(); applyOutputs(); });
    on('vxvSpk', 'click', playTone);
    on('vxvBr', 'change', e => { CFG.bitrate = +e.target.value; save(); applyBitrate(); });
    $$('[data-vxv-user]').forEach(r => r.addEventListener('input', () => { USERV[r.dataset.vxvUser] = +r.value; r.nextElementSibling.textContent = r.value + '%'; save(); applyOutputs(); }));
    on('vxvReset', 'click', () => { CFG = Object.assign({}, DEF); USERV = {}; save(); applyLive(); switchInput(); stopTest(); rerender(); toast('Voice settings reset.', 'ok'); });
    on('vxvBack', 'click', () => { stopTest(); const b = document.createElement('button'); b.dataset.act = 'settings'; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); });
  };
  bind(); paintMeter();
}
async function playTone() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)(), osc = ctx.createOscillator(), g = ctx.createGain(), dest = ctx.createMediaStreamDestination();
    osc.type = 'sine'; osc.connect(g); g.connect(dest); g.gain.setValueAtTime(0.0001, ctx.currentTime);
    [[523.25, 0], [659.25, .35], [783.99, .7]].forEach(([f, t]) => { osc.frequency.setValueAtTime(f, ctx.currentTime + t); g.gain.setTargetAtTime(.35, ctx.currentTime + t, .02); g.gain.setTargetAtTime(.0001, ctx.currentTime + t + .28, .03); });
    const a = new Audio(); a.srcObject = dest.stream; a.volume = Math.max(0, Math.min(1, CFG.outVol / 100));
    if (a.setSinkId && CFG.outputId !== 'default') { try { await a.setSinkId(CFG.outputId); } catch (e) {} }
    osc.start(); await a.play(); setTimeout(() => { try { osc.stop(); a.pause(); ctx.close(); } catch (e) {} }, 1200);
  } catch (e) { toast('Could not play the test sound.', 'err'); }
}

/* ---------------- entry points: Settings row + in-call ⚙ buttons ---------------- */
const rowHtml = `<div class="setrow" id="vxVoiceRow"><div>Voice &amp; audio<small>Microphone, speakers, volume, noise gate, push-to-talk, quality</small></div><button class="btn sm" data-vx-voice>Open</button></div>`;
const mb = $('#modalBody');
if (mb) new MutationObserver(() => {
  const t = $('#modalTitle'); if (!t || t.textContent !== 'Settings' || document.getElementById('vxVoiceRow')) return;
  const anchor = mb.querySelector('[data-act="testdevices"]'), row = anchor && anchor.closest('.setrow');
  if (row) row.insertAdjacentHTML('beforebegin', rowHtml); else mb.insertAdjacentHTML('beforeend', rowHtml);
}).observe(mb, { childList: true });
function addCallButtons() {
  [['cEnd', 'cVoice'], ['gEnd', 'gVoice']].forEach(([end, id]) => {
    const e = document.getElementById(end); if (!e || document.getElementById(id)) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cbtn'; b.id = id; b.title = 'Voice settings'; b.setAttribute('aria-label', 'Voice settings'); b.dataset.vxVoice = '1';
    b.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></svg>';
    e.parentNode.insertBefore(b, e);
  });
  $$('.call-info').forEach(ci => { if (!ci.querySelector('.vxv-ptt')) { const d = document.createElement('div'); d.className = 'vxv-ptt'; d.hidden = true; ci.appendChild(d); } });
}
addCallButtons();
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-vx-voice]'); if (b) { e.preventDefault(); e.stopImmediatePropagation(); openVoice(); } }, true);
if (navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', async () => { if (document.getElementById('vxvIn')) { await listDevices(); const i = document.getElementById('vxvIn'); if (i) i.innerHTML = opts(devAudio.inputs, CFG.inputId, 'Microphone'); const o = document.getElementById('vxvOut'); if (o) o.innerHTML = opts(devAudio.outputs, CFG.outputId, 'Speaker'); } });
window.VXVoice = { open: openVoice, get settings() { return CFG; } };
})();
