/* VEXA motion layer: tiny, passive, and non-invasive. Adds (1) header elevation on scroll,
 * (2) a real "jump to latest" control with smooth scroll, (3) a pane-enter animation when the
 * conversation changes. It never sets scrollTop itself, so reading position is never hijacked. */
(function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function init() {
    const msgs = document.getElementById('msgs'), main = document.getElementById('main'), view = document.getElementById('chatView');
    if (!msgs || !main || !view) return;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'vx-jump'; btn.setAttribute('aria-label', 'Jump to latest messages');
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12l7 7 7-7"/></svg><span>Latest</span>';
    view.appendChild(btn);
    btn.addEventListener('click', () => msgs.scrollTo({ top: msgs.scrollHeight, behavior: reduce ? 'auto' : 'smooth' }));
    let raf = 0;
    const update = () => {
      raf = 0;
      const away = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight;
      btn.classList.toggle('show', away > 240);
      main.classList.toggle('vx-scrolled', msgs.scrollTop > 6);
    };
    msgs.__vxStick = true;
    // "Stuck to bottom" is decided by where the reader actually is, not by transient layout during a re-render.
    msgs.addEventListener('scroll', () => { msgs.__vxStick = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 140; if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    // Late-loading images/GIFs only push you down if you were already at the bottom.
    msgs.addEventListener('load', e => { if (msgs.__vxStick && e.target && /^(IMG|IFRAME)$/.test(e.target.tagName)) msgs.scrollTop = msgs.scrollHeight; }, true);
    let last = null;
    const hook = () => {
      const t = window.VX && window.VX.S ? window.VX.S.target : null;
      if (t && t !== last) {
        if (last !== null && !reduce) { msgs.classList.remove('vx-enter'); void msgs.offsetWidth; msgs.classList.add('vx-enter'); }
        last = t;
      }
      if (!raf) raf = requestAnimationFrame(update);
    };
    if (window.VXH && Array.isArray(window.VXH.postRender)) window.VXH.postRender.push(hook);
    msgs.addEventListener('animationend', e => { if (e.target === msgs) msgs.classList.remove('vx-enter'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

/* VEXA UI sounds: synthesized (no audio files) hover ticks + clicky press/release for buttons.
 * Toggle: Settings -> "Button sounds" (localStorage 'uisound', default on). Mouse/pen hover only. */
(function () {
  'use strict';
  const KEY = 'uisound', VKEY = 'uisoundvol', HKEY = 'uisoundhover';
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const on = () => get(KEY) !== '0';
  const vol = () => { const v = parseFloat(get(VKEY)); return isFinite(v) ? Math.min(1, Math.max(0, v)) : .5; };
  let ctx = null, noise = null, master = null, lpAll = null, verb = null, wet = null, hoverStep = 0, lastHover = 0, lastEl = null;
  const TARGET = 'button,a[href],[role="button"],.btn,.icon-btn,.cbtn,.item,.menu-item,.tab,.reaction,.msg-tool,.swatch,.theme-choice,.wallpaper-card,.mrow [data-act],summary,select,input[type=checkbox],input[type=range]';
  function ensure() {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain(); lpAll = ctx.createBiquadFilter(); lpAll.type = 'lowpass'; lpAll.Q.value = .5; master.connect(lpAll); lpAll.connect(ctx.destination);
        const len = ctx.sampleRate * .05, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
        noise = b;
        // generated "air" reverb: decaying stereo noise impulse
        const rl = Math.floor(ctx.sampleRate * 1.5), ib = ctx.createBuffer(2, rl, ctx.sampleRate);
        for (let c = 0; c < 2; c++) { const d2 = ib.getChannelData(c); for (let i = 0; i < rl; i++) d2[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / rl, 3.2); }
        verb = ctx.createConvolver(); verb.buffer = ib; wet = ctx.createGain(); wet.gain.value = .6;
        const vlp = ctx.createBiquadFilter(); vlp.type = 'lowpass'; vlp.frequency.value = 900; verb.connect(vlp); vlp.connect(wet); wet.connect(master);
      }
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { return null; }
    return ctx;
  }
  // short filtered noise burst = the "click" transient
  function click(freq, q, dur, gain, t) {
    const s = ctx.createBufferSource(); s.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, 0, dur + .01);
  }
  // tiny pitched body = the satisfying "thock"
  function thock(f0, f1, dur, gain, t, type) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .02);
  }
  function kind(el) {
    if (!el) return 'std';
    if (el.closest('.btn.danger,.btn.danger-o,.cbtn.danger,[data-act="logout"],.msg-del')) return 'danger';
    if (el.closest('.btn.primary,.send,.cbtn.ok')) return 'primary';
    if (el.closest('.icon-btn,.msg-tool,.reaction,.swatch,.tab')) return 'soft';
    return 'std';
  }
  function playClicky(type, el, t, k, j) { // slight variance, never robotic
    if (type === 'hover') { click(5200 * j, 1.2, .016, .05, t); thock(1900 * j, 1500, .02, .018, t); return; }
    if (type === 'down') {
      if (k === 'primary') { click(2600 * j, 1.4, .02, .5, t); thock(210 * j, 90, .09, .5, t); thock(520, 380, .05, .1, t, 'triangle'); }
      else if (k === 'danger') { click(1500 * j, 1.1, .024, .5, t); thock(130 * j, 60, .12, .6, t); }
      else if (k === 'soft') { click(3600 * j, 1.5, .014, .38, t); thock(300 * j, 150, .05, .28, t); }
      else { click(3000 * j, 1.3, .018, .45, t); thock(240 * j, 110, .07, .4, t); }
    } else { // release: lighter, higher "key-up"
      click(4200 * j, 1.6, .012, k === 'primary' ? .3 : .2, t); thock(k === 'danger' ? 180 : 420 * j, 300, .03, .1, t);
    }
  }
  // ---- "Aether" style, modelled on the aether1.ai recording: everything < ~1 kHz, deep sub swells (56-73 Hz),
  // a dark D-minor-7 pad (D F A C), and a tiny ~830 Hz blip. No sparkle, long soft attacks, dark reverb. ----
  const DM7 = [146.83, 174.61, 220, 261.63, 293.66];
  function tone(f, t, gain, dur, att) {
    const g = ctx.createGain(); att = att || .03;
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    [[1, 1, 0], [1, .6, 4], [.5, .5, 0]].forEach(([m, a, det]) => { // soft pad: detuned pair + octave below
      const o = ctx.createOscillator(), pg = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * m; o.detune.value = det; pg.gain.value = a;
      o.connect(pg); pg.connect(g); o.start(t); o.stop(t + dur + .05);
    });
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; g.connect(lp); lp.connect(master);
    const send = ctx.createGain(); send.gain.value = .9; lp.connect(send); send.connect(verb);
  }
  function swell(f0, f1, dur, gain, t) { // deep "whoomph": sub sine sliding down, with a 2nd harmonic so small speakers still hear it
    [[1, 1], [2, .35]].forEach(([m, a]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
      o.frequency.setValueAtTime(f0 * m, t); o.frequency.exponentialRampToValueAtTime(f1 * m, t + dur);
      g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(gain * a, t + .045); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .03);
      const send = ctx.createGain(); send.gain.value = .5; g.connect(send); send.connect(verb);
    });
  }
  function blip(t, gain) { // the little mid "UI blip" near 830 Hz
    const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300;
    o.type = 'sine'; o.frequency.setValueAtTime(830, t); o.frequency.exponentialRampToValueAtTime(790, t + .2);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .24);
    o.connect(lp); lp.connect(g); g.connect(master); o.start(t); o.stop(t + .3);
    const send = ctx.createGain(); send.gain.value = .7; g.connect(send); send.connect(verb);
  }
  function playAether(type, el, t, k) {
    if (type === 'hover') { tone(DM7[hoverStep++ % DM7.length], t, .028, .42, .025); return; }
    if (type === 'down') {
      if (k === 'primary') { swell(73.4, 55, .42, .3, t); tone(146.83, t + .02, .05, 1.1); tone(174.61, t + .06, .04, 1.1); tone(220, t + .1, .036, 1.2); blip(t + .05, .02); }
      else if (k === 'danger') { swell(58, 43, .5, .36, t); tone(110, t, .055, .9); tone(130.81, t + .04, .035, .9); }
      else if (k === 'soft') { swell(100, 74, .16, .2, t); tone(293.66, t + .01, .028, .4); }
      else { swell(82, 58, .3, .28, t); tone(220, t + .015, .045, .75); tone(174.61, t + .05, .03, .7); }
    } else { tone(k === 'danger' ? 110 : 293.66, t, .011, .26, .02); }
  }
  const STYLE = 'uisoundstyle', style = () => get(STYLE) === 'clicky' ? 'clicky' : 'aether';
  function play(type, el) {
    if (!on() || !ensure() || ctx.state !== 'running') return;
    const v = vol(); if (!v) return; if (type === 'hover' && get(HKEY) === '0') return;
    master.gain.value = Math.pow(v, 1.7) * .9; lpAll.frequency.value = style() === 'aether' ? 1500 : 20000;
    const t = ctx.currentTime + .001, k = kind(el), j = 1 + (Math.random() - .5) * .06;
    if (style() === 'aether') playAether(type, el, t, k); else playClicky(type, el, t, k, j);
  }
  const hit = e => { const t = e.target && e.target.closest ? e.target.closest(TARGET) : null; return t && !t.disabled && t.getAttribute('aria-disabled') !== 'true' ? t : null; };
  document.addEventListener('pointerover', e => {
    if (e.pointerType === 'touch') return;
    const t = hit(e); if (!t || t === lastEl) return; lastEl = t;
    const now = performance.now(); if (now - lastHover < 55) return; lastHover = now; play('hover', t);
  }, true);
  document.addEventListener('pointerout', e => { if (lastEl && !lastEl.contains(e.relatedTarget)) lastEl = null; }, true);
  document.addEventListener('pointerdown', e => { if (e.button) return; const t = hit(e); if (t) play('down', t); else ensure(); }, true);
  document.addEventListener('pointerup', e => { if (e.button) return; const t = hit(e); if (t) play('up', t); }, true);
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('button,[role="button"]')) { const t = hit(e); if (t) play('down', t); } }, true);
  document.addEventListener('input', e => { if (e.target && e.target.id === 'uiSoundVolume') { window.VXUISound.setVolume(e.target.value); const o = document.getElementById('uiSoundVolOut'); if (o) o.textContent = Math.round(e.target.value * 100) + '%'; } });
  document.addEventListener('change', e => { if (e.target && e.target.id === 'uiSoundVolume') window.VXUISound.preview(); });
  window.VXUISound = {
    isOn: on, volume: vol, style,
    hoverOn: () => get(HKEY) !== '0',
    setHover(v) { try { localStorage.setItem(HKEY, v ? '1' : '0'); } catch (e) {} },
    cycleStyle() { try { localStorage.setItem(STYLE, style() === 'aether' ? 'clicky' : 'aether'); } catch (e) {} return style(); },
    set(v) { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {} },
    setVolume(v) { try { localStorage.setItem(VKEY, String(v)); } catch (e) {} },
    preview() { if (!ensure()) return; setTimeout(() => { play('hover'); setTimeout(() => { play('down', document.createElement('button')); setTimeout(() => play('up'), 70); }, 120); }, 30); }
  };
})();

/* VEXA immersive layer v2 (Aether HUD x Lando type energy): drifting dust field that reacts to the cursor and
 * draws constellation lines, click bursts, a target-lock reticle that snaps onto whatever you hover, cursor dot,
 * aura, per-surface spotlight, magnetic controls, 3D tilt on cards, text-decode on button hover, auth parallax.
 * One rAF loop; fine pointers only; off for touch and reduced-motion. */
(function () {
  'use strict';
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const SPOT = '.item,.menu-item,.setrow,.mrow,.msg,.linkcard,.attachment-file,.theme-choice,.wallpaper-card,.poll-card,.mem,.btn,.icon-btn';
  const MAG = '.btn,.icon-btn,.cbtn,.composer .send';
  const TILT = '.pcard,.dp-card,.theme-choice,.wallpaper-card,.linkcard,.attachment-file,.incoming,.auth';
  const LOCK = 'button,a[href],[role="button"],.btn,.icon-btn,.cbtn,.item,.menu-item,.tab,.reaction,.swatch,.theme-choice,.wallpaper-card,summary,select';
  const HOT = LOCK + ',.msg-tool,input[type=checkbox],input[type=range]';
  const TEXT = 'input:not([type=checkbox]):not([type=range]):not([type=radio]),textarea,[contenteditable="true"]';
  const mk = (tag, c) => { const d = document.createElement(tag); d.className = c; d.setAttribute('aria-hidden', 'true'); document.body.appendChild(d); return d; };
  let aura, dot, lock, cv, cx, W = 0, H = 0, dpr = 1;
  let x = -999, y = -999, dx = -999, dy = -999, ax = -999, ay = -999, ev = null, moved = false, lastLock = null, lockTimer = 0;
  let mag = null, tilt = null, tiltTimer = 0, parts = [], bursts = [], running = false, last = 0;
  const reduceData = navigator.connection && navigator.connection.saveData;

  function size() { dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = reduceData ? 0 : Math.min(70, Math.round(W * H / 26000)); parts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .18, vy: (Math.random() - .5) * .18, r: .6 + Math.random() * 1.3, a: .15 + Math.random() * .4 })); }
  function accent() { return (getComputedStyle(document.documentElement).getPropertyValue('--accent2') || '#a78bfa').trim() || '#a78bfa'; }
  let col = '#a78bfa', colT = 0;

  function draw(ts) {
    const dt = Math.min(48, ts - (last || ts)); last = ts;
    if (ts - colT > 1500) { col = accent(); colT = ts; }
    // followers
    if (dx < -900) { dx = x; dy = y; ax = x; ay = y; }
    dx += (x - dx) * .35; dy += (y - dy) * .35; ax += (x - ax) * .08; ay += (y - ay) * .08;
    dot.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0)'; aura.style.transform = 'translate3d(' + ax + 'px,' + ay + 'px,0)';
    cx.clearRect(0, 0, W, H);
    cx.fillStyle = col; cx.strokeStyle = col;
    const k = dt / 16.7;
    for (const p of parts) {
      const ddx = p.x - x, ddy = p.y - y, d2 = ddx * ddx + ddy * ddy;
      if (d2 < 22000 && d2 > 1) { const d = Math.sqrt(d2), f = (1 - d / 148) * .55; p.vx += ddx / d * f * .06 * k; p.vy += ddy / d * f * .06 * k; } // gentle repel
      p.vx *= .985; p.vy *= .985; p.vx += (Math.random() - .5) * .006; p.vy += (Math.random() - .5) * .006;
      p.x += p.vx * k; p.y += p.vy * k; if (p.x < -5) p.x = W + 5; else if (p.x > W + 5) p.x = -5; if (p.y < -5) p.y = H + 5; else if (p.y > H + 5) p.y = -5;
      cx.globalAlpha = p.a * (d2 < 40000 ? 1.6 : 1); cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.2832); cx.fill();
    }
    // constellation lines: particles near the cursor link to it and to each other (Aether-style network)
    cx.lineWidth = .6;
    const near = parts.filter(p => (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y) < 32000);
    for (let i = 0; i < near.length; i++) {
      const p = near[i], d = Math.hypot(p.x - x, p.y - y); cx.globalAlpha = (1 - d / 180) * .45; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(p.x, p.y); cx.stroke();
      for (let j = i + 1; j < near.length; j++) { const q = near[j], e = Math.hypot(p.x - q.x, p.y - q.y); if (e < 90) { cx.globalAlpha = (1 - e / 90) * .22; cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(q.x, q.y); cx.stroke(); } }
    }
    // click bursts
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]; b.life -= dt / 650; if (b.life <= 0) { bursts.splice(i, 1); continue; }
      b.x += b.vx * k; b.y += b.vy * k; b.vx *= .96; b.vy *= .96; cx.globalAlpha = b.life; cx.beginPath(); cx.arc(b.x, b.y, 1.2 + b.life * 1.6, 0, 6.2832); cx.fill();
    }
    cx.globalAlpha = 1;
    if (document.hidden) { running = false; return; }
    requestAnimationFrame(draw);
  }
  function start() { if (!running) { running = true; last = 0; requestAnimationFrame(draw); } }

  function setLock(el) {
    if (!el) { lock.classList.remove('on'); lastLock = null; return; }
    const r = el.getBoundingClientRect(); if (r.width < 8 || r.height < 8 || r.width > innerWidth * .6 && r.height > 200) { lock.classList.remove('on'); lastLock = null; return; }
    const pad = 5; lock.style.width = (r.width + pad * 2) + 'px'; lock.style.height = (r.height + pad * 2) + 'px';
    lock.style.transform = 'translate3d(' + (r.left - pad) + 'px,' + (r.top - pad) + 'px,0)';
    if (lastLock !== el) { lock.classList.remove('pulse'); void lock.offsetWidth; lock.classList.add('pulse'); }
    lock.classList.add('on'); lastLock = el;
  }
  // text decode on button hover (only plain-text buttons; restored exactly)
  const GL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/<>+';
  function decode(el) {
    if (el.__dec || el.children.length || el.childNodes.length !== 1 || el.firstChild.nodeType !== 3) return;
    const txt = el.firstChild.nodeValue; if (!txt.trim() || txt.length > 26) return;
    const node = el.firstChild; let n = 0; const total = 9; el.__dec = 1; el.style.minWidth = el.offsetWidth + 'px';
    const id = setInterval(() => { n++; const done = Math.floor(txt.length * n / total);
      node.nodeValue = txt.split('').map((c, i) => i < done || c === ' ' ? c : GL[(Math.random() * GL.length) | 0]).join('');
      if (n >= total) { clearInterval(id); node.nodeValue = txt; el.__dec = 0; el.style.minWidth = ''; } }, 28);
  }
  function release() {
    if (mag) { const m = mag; m.style.transition = 'translate .5s cubic-bezier(.16,1,.3,1)'; m.style.translate = ''; setTimeout(() => { if (m.style.translate === '') m.style.transition = ''; }, 520); mag = null; }
    if (tilt) endTilt();
  }
  function endTilt() { const t = tilt; tilt = null; t.classList.add('vx-tilt-out'); t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); clearTimeout(tiltTimer); tiltTimer = setTimeout(() => t.classList.remove('vx-tilt', 'vx-tilt-out'), 720); }

  let pend = 0;
  function onMove() { // heavier per-element work, rAF-throttled separately from the draw loop
    pend = 0; const t = ev && ev.target; if (!t || !t.closest) return;
    const hot = !!t.closest(HOT), txt = !!t.closest(TEXT);
    dot.classList.toggle('hot', hot); dot.classList.toggle('text', txt); aura.classList.toggle('hot', hot);
    let lk = txt ? null : t.closest(LOCK);
    if (lk && (lk.matches('.namebtn,[data-profile],.av') || (lk.children.length === 1 && lk.firstElementChild.matches('.av,img')))) lk = null;   // never box avatars if (lk !== lastLock) { setLock(lk); if (lk && lk.matches('.btn')) decode(lk); }
    const sp = t.closest(SPOT); if (sp) { const r = sp.getBoundingClientRect(); sp.style.setProperty('--mx', (x - r.left) + 'px'); sp.style.setProperty('--my', (y - r.top) + 'px'); }
    const m = t.closest(MAG);
    if (m !== mag) { if (mag) { const o = mag; o.style.transition = 'translate .5s cubic-bezier(.16,1,.3,1)'; o.style.translate = ''; setTimeout(() => { if (o.style.translate === '') o.style.transition = ''; }, 520); } mag = m; if (m) m.style.transition = ''; }
    if (m && !m.disabled) { const r = m.getBoundingClientRect(), ddx = (x - (r.left + r.width / 2)) * .24, ddy = (y - (r.top + r.height / 2)) * .3; m.style.translate = Math.max(-10, Math.min(10, ddx)) + 'px ' + Math.max(-7, Math.min(7, ddy)) + 'px'; }
    const tl = t.closest(TILT);
    if (tl !== tilt) { if (tilt) endTilt(); if (tl) { clearTimeout(tiltTimer); tl.classList.remove('vx-tilt-out'); tl.classList.add('vx-tilt'); } tilt = tl; }
    if (tl) { const r = tl.getBoundingClientRect(), px = (x - r.left) / r.width - .5, py = (y - r.top) / r.height - .5, kk = tl.matches('.auth') ? 3.2 : 8;
      tl.style.setProperty('--ry', (px * kk).toFixed(2) + 'deg'); tl.style.setProperty('--rx', (-py * kk).toFixed(2) + 'deg'); }
    const ap = document.querySelector('.authpage'); if (ap) { ap.style.setProperty('--px', ((x / innerWidth - .5) * 2).toFixed(3)); ap.style.setProperty('--py', ((y / innerHeight - .5) * 2).toFixed(3)); }
  }
  function init() {
    aura = mk('div', 'vx-aura'); cv = mk('canvas', 'vx-dust'); lock = mk('div', 'vx-lock'); dot = mk('div', 'vx-dot'); cx = cv.getContext('2d');
    size(); addEventListener('resize', () => { clearTimeout(init.rt); init.rt = setTimeout(size, 200); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    document.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; ev = e; x = e.clientX; y = e.clientY; aura.classList.add('on'); dot.classList.add('on'); start(); if (!pend) pend = requestAnimationFrame(onMove); }, { passive: true });
    document.addEventListener('pointerdown', e => {
      if (e.button || e.pointerType === 'touch') return; dot.classList.add('down'); lock.classList.add('press');
      for (let i = 0; i < 12; i++) { const a = Math.random() * 6.2832, sp = 1.2 + Math.random() * 3; bursts.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 }); }
      if (e.target.closest && e.target.closest(HOT)) { const sh = mk('div', 'vx-shock'); sh.style.left = e.clientX + 'px'; sh.style.top = e.clientY + 'px'; sh.addEventListener('animationend', () => sh.remove()); }
    }, true);
    document.addEventListener('pointerup', () => { dot.classList.remove('down'); lock.classList.remove('press'); }, true);
    addEventListener('scroll', () => { if (lastLock) { lock.classList.remove('on'); lastLock = null; } }, { capture: true, passive: true });
    document.documentElement.addEventListener('pointerleave', () => { aura.classList.remove('on', 'hot'); dot.classList.remove('on'); lock.classList.remove('on'); lastLock = null; release(); });
    start();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
