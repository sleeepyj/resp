<?php
/* Logo splash animation shown every time the site is opened or refreshed. Self-contained (inline CSS + JS) so it appears instantly. */
function vx_splash($appName = 'Vexa') {
    $n = htmlspecialchars((string)$appName, ENT_QUOTES, 'UTF-8');
    $logo = 'assets/Vexa.png' . (is_file(__DIR__ . '/../assets/Vexa.png') ? '?v=' . filemtime(__DIR__ . '/../assets/Vexa.png') : '');
    $letters = '';
    foreach (preg_split('//u', (string)$appName, -1, PREG_SPLIT_NO_EMPTY) as $i => $ch)
        $letters .= '<span style="--i:' . $i . '">' . htmlspecialchars($ch, ENT_QUOTES, 'UTF-8') . '</span>';
    echo <<<HTML
<style>
#vxSplash{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#0a090f;color:#f7f4ff;font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;opacity:1;transition:opacity .65s cubic-bezier(.76,0,.24,1),visibility .65s;cursor:pointer;isolation:isolate}
#vxSplash::before{content:"";position:absolute;width:min(80vw,850px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,rgba(125,89,255,.14),rgba(125,89,255,.045) 35%,transparent 68%);left:50%;top:50%;transform:translate(-50%,-50%);animation:vsBreath 2.8s ease-in-out infinite;z-index:-1}
#vxSplash::after{content:"VEXA / YOUR SPACE TO CONNECT";position:absolute;bottom:clamp(24px,5vh,48px);left:clamp(22px,5vw,64px);font-size:10px;letter-spacing:.18em;font-weight:650;color:rgba(245,243,250,.42)}
#vxSplash.out{opacity:0;visibility:hidden;pointer-events:none}
#vxSplash .vs-content{width:min(980px,88vw);display:grid;grid-template-columns:auto 1fr;align-items:center;gap:clamp(22px,5vw,64px)}
#vxSplash .vs-wrap{position:relative;width:clamp(64px,11vw,130px);aspect-ratio:1;display:grid;place-items:center;flex:none}
#vxSplash .vs-wrap::before{content:"";position:absolute;inset:-12%;border:1px solid rgba(190,171,255,.25);border-radius:34%;transform:rotate(-18deg);animation:vsFrame 1.1s cubic-bezier(.2,.8,.2,1) both}
#vxSplash .vs-wrap::after{content:"";position:absolute;inset:-24%;border:1px solid rgba(190,171,255,.1);border-radius:38%;transform:rotate(24deg);animation:vsFrame 1.1s .12s cubic-bezier(.2,.8,.2,1) both}
#vxSplash img{position:relative;width:78%;height:78%;object-fit:contain;opacity:0;transform:scale(.7) rotate(-10deg);filter:drop-shadow(0 12px 32px rgba(130,94,255,.28));animation:vsLogo .8s .12s cubic-bezier(.16,1,.3,1) forwards}
#vxSplash .vs-copy{min-width:0}
#vxSplash .vs-kicker{font-size:10px;letter-spacing:.24em;text-transform:uppercase;color:#b8a6ff;font-weight:700;margin-bottom:13px;opacity:0;animation:vsReveal .6s .24s forwards}
#vxSplash .vs-name{display:flex;align-items:baseline;font-size:clamp(42px,9vw,112px);font-weight:760;line-height:.9;letter-spacing:-.085em}
#vxSplash .vs-name span{display:inline-block;opacity:0;transform:translateY(45px) rotate(5deg);animation:vsLetter .68s cubic-bezier(.16,1,.3,1) forwards;animation-delay:calc(.26s + var(--i)*.045s)}
#vxSplash .vs-caption{font-size:clamp(12px,1.5vw,15px);color:rgba(245,243,250,.55);letter-spacing:.015em;margin-top:20px;opacity:0;animation:vsReveal .6s .72s forwards}
#vxSplash .vs-progress{position:absolute;bottom:0;left:0;width:100%;height:2px;background:rgba(255,255,255,.055);overflow:hidden}
#vxSplash .vs-progress i{display:block;width:30%;height:100%;background:linear-gradient(90deg,#7955f5,#c6b5ff,#7955f5);transform:translateX(-110%);animation:vsProgress 1.5s cubic-bezier(.65,0,.35,1) .1s infinite}
@keyframes vsLogo{to{opacity:1;transform:scale(1) rotate(0)}}
@keyframes vsFrame{from{opacity:0;scale:.7}to{opacity:1;scale:1}}
@keyframes vsLetter{to{opacity:1;transform:translateY(0) rotate(0)}}
@keyframes vsReveal{to{opacity:1;transform:none}}
@keyframes vsProgress{to{transform:translateX(450%)}}
@keyframes vsBreath{0%,100%{opacity:.55;scale:.9}50%{opacity:1;scale:1.08}}
@media(max-width:560px){#vxSplash .vs-content{grid-template-columns:1fr;justify-items:center;text-align:center;gap:28px}#vxSplash .vs-wrap{width:76px}#vxSplash .vs-name{justify-content:center;font-size:clamp(46px,15vw,76px)}#vxSplash .vs-caption{margin-top:14px}#vxSplash::after{left:0;right:0;text-align:center;font-size:8px}}
@media(prefers-reduced-motion:reduce){#vxSplash *,#vxSplash::before,#vxSplash::after{animation:none!important;transition:none!important}#vxSplash img,#vxSplash .vs-name span,#vxSplash .vs-kicker,#vxSplash .vs-caption{opacity:1;transform:none}}
</style>
<div id="vxSplash" role="status" aria-label="Loading $n">
  <div class="vs-content">
    <div class="vs-wrap"><img src="$logo" alt="" fetchpriority="high" decoding="async"></div>
    <div class="vs-copy"><div class="vs-kicker">A little more connected</div><div class="vs-name" aria-hidden="true">$letters</div><div class="vs-caption">Your conversations. Your people. Your space.</div></div>
  </div>
  <div class="vs-progress" aria-hidden="true"><i></i></div>
</div>
<script>
(function(){var s=document.getElementById('vxSplash');if(!s)return;var done=false;
function hide(){if(done)return;done=true;s.classList.add('out');setTimeout(function(){if(s.parentNode)s.parentNode.removeChild(s)},700)}
function go(){setTimeout(hide,Math.max(0,1450-(window.performance&&performance.now?performance.now():0)))}
if(document.readyState==='complete')go();else window.addEventListener('load',go);
setTimeout(hide,6500);s.addEventListener('click',hide);})();
</script>
HTML;
}
