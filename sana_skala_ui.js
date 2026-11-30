// Sana wa Shikaya — elegant continuous reader with synced audio (Quran Family V3).
// Rebuilt: book-like page, robust player, live seek, per-part sync calibration.
(function () {
  'use strict';
  var PARTS = window.SANA_SKALA_PARTS || [];
  var KU = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  var modal = null, audio = null, currentPart = null, activeIndex = -1;
  var rafId = 0, seeking = false, pendingSeek = 0, wasPlayingBeforeSeek = false, closing = false;
  var cal = { offset: 0, scale: 1 };
  var starts = [];

  function el(id) { return document.getElementById(id); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function fmt(t) { t = Math.max(0, Math.floor(t || 0)); return Math.floor(t / 60) + ':' + pad(t % 60); }
  function kuNum(n) { return String(n).split('').map(function (d) { return KU[+d] || d; }).join(''); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function partDur() { return audio && isFinite(audio.duration) ? audio.duration : (currentPart ? currentPart.duration : 0); }
  function loT() { return currentPart ? (currentPart.introEnd || 0) : 0; }
  function hiT() { return Math.min(currentPart ? (currentPart.speechEnd || partDur()) : partDur(), partDur() || Infinity); }
  function clampT(t) { var lo = loT(), hi = Math.max(lo, hiT()); return Math.min(Math.max(t || 0, lo), Math.max(lo, hi - 0.4)); }

  var CSS = [
    '#sanaSkalaModal{position:fixed;inset:0;z-index:13200;display:none;direction:rtl;background:radial-gradient(120% 90% at 80% -10%,rgba(212,175,55,.14),transparent 60%),radial-gradient(100% 70% at 10% 110%,rgba(16,185,129,.12),transparent 55%),rgba(3,8,7,.88);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);}',
    '#sanaSkalaModal.open{display:block;animation:sanaFade .25s ease;}',
    '@keyframes sanaFade{from{opacity:0}to{opacity:1}}',
    '#sanaSkalaModal .sana-sheet{position:absolute;inset:0;margin:auto;max-width:900px;width:min(100% - 14px,900px);height:calc(100% - 16px);display:flex;flex-direction:column;overflow:hidden;border-radius:24px;background:linear-gradient(170deg,#0a1714 0%,#07110f 55%,#050c0a 100%);border:1px solid rgba(212,175,55,.26);box-shadow:0 30px 90px rgba(0,0,0,.7),inset 0 1px 0 rgba(255,255,255,.05);}',
    '#sanaSkalaModal .sana-head{position:relative;padding:18px 20px 12px;display:flex;align-items:flex-start;gap:14px;}',
    '#sanaSkalaModal .sana-orn{width:42px;height:42px;flex:0 0 auto;border-radius:14px;display:flex;align-items:center;justify-content:center;color:#10231c;font-size:1rem;background:linear-gradient(145deg,#f0d383,#c9a13b 60%,#8c6d1f);box-shadow:0 6px 18px rgba(212,175,55,.28),inset 0 1px 0 rgba(255,255,255,.5);}',
    '#sanaSkalaModal .sana-title{font-size:1.28rem;font-weight:900;color:#f6efdd;letter-spacing:.2px;line-height:1.3;}',
    '#sanaSkalaModal .sana-sub{font-size:.74rem;color:#9db3a8;margin-top:3px;}',
    '#sanaSkalaModal .sana-close{margin-inline-start:auto;width:38px;height:38px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#e8e2d2;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:1rem;transition:.2s;}',
    '#sanaSkalaModal .sana-close:hover{background:rgba(212,175,55,.16);border-color:rgba(212,175,55,.5);}',
    '#sanaSkalaModal .sana-chips{display:flex;flex-wrap:wrap;gap:7px;overflow:visible;padding:2px 16px 12px;}',
    '#sanaSkalaModal .sana-chip{flex:1 1 148px;min-width:0;display:flex;align-items:center;gap:7px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03);color:#b9c9c0;border-radius:999px;padding:6px 11px 6px 6px;font-family:inherit;font-size:.78rem;font-weight:800;cursor:pointer;transition:all .2s;}',
    '#sanaSkalaModal .sana-chip span{flex:1;min-width:0;white-space:normal;overflow:visible;text-overflow:clip;line-height:1.45;font-weight:700;font-size:.75rem;}',
    '#sanaSkalaModal .sana-chip b{width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.06);font-size:.72rem;}',
    '#sanaSkalaModal .sana-chip.active{background:linear-gradient(135deg,rgba(212,175,55,.22),rgba(212,175,55,.08));border-color:rgba(212,175,55,.55);color:#f4e3b6;}',
    '#sanaSkalaModal .sana-chip.active b{background:linear-gradient(145deg,#f0d383,#c9a13b);color:#20180a;}',
    '#sanaSkalaModal .sana-scroll{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:0 14px 12px;scrollbar-width:thin;scrollbar-color:rgba(212,175,55,.35) transparent;}',
    '#sanaSkalaModal .sana-scroll::-webkit-scrollbar{width:6px;}',
    '#sanaSkalaModal .sana-scroll::-webkit-scrollbar-thumb{background:rgba(212,175,55,.3);border-radius:8px;}',
    '#sanaSkalaModal .sana-page{position:relative;border-radius:18px;padding:20px 22px 26px;background:linear-gradient(180deg,rgba(21,34,29,.92),rgba(9,18,15,.94));border:1px solid rgba(212,175,55,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.04),0 16px 40px rgba(0,0,0,.25);}',
    '#sanaSkalaModal .sana-band{position:relative;padding:14px 14px 14px 10px;border-radius:14px;border:1px solid transparent;border-inline-start:3px solid transparent;cursor:pointer;transition:background .25s,border-color .25s,opacity .25s;opacity:.66;}',
    '#sanaSkalaModal .sana-band+.sana-band{margin-top:6px;}',
    '#sanaSkalaModal .sana-band.active{opacity:1;background:linear-gradient(90deg,rgba(212,175,55,.1),rgba(212,175,55,.015) 60%,transparent);border-color:rgba(212,175,55,.18);border-inline-start-color:#d4af37;}',
    '#sanaSkalaModal .sana-band-label{display:inline-flex;align-items:center;gap:6px;font-size:.7rem;font-weight:900;color:#c9a13b;letter-spacing:.3px;margin-bottom:6px;}',
    '#sanaSkalaModal .sana-band.active .sana-band-label{color:#f0d383;}',
    '#sanaSkalaModal .sana-band-label:before{content:"";width:14px;height:1px;background:currentColor;opacity:.6;}',
    '#sanaSkalaModal .sana-band-text{white-space:pre-wrap;text-align:right;color:#e8e3d5;font-size:1.02rem;line-height:2.08;font-weight:500;}',
    '#sanaSkalaModal .sana-band.active .sana-band-text{color:#fbf6e9;}',
    '#sanaSkalaModal .sana-page-link{display:block;position:relative;border-radius:12px;overflow:hidden;background:#fff;border:1px solid rgba(212,175,55,.28);box-shadow:0 6px 22px rgba(0,0,0,.28);}',
    '#sanaSkalaModal .sana-page-img{display:block;width:100%;height:auto;aspect-ratio:849/1255;background:#f8f5ec;}',
    '#sanaSkalaModal .sana-page-cap{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;color:#c9a13b;font-size:.7rem;font-weight:800;}',
    '#sanaSkalaModal .sana-page-cap span:last-child{opacity:.65;font-weight:600;}',
    '#sanaSkalaModal .sana-band-image .sana-band-text{line-height:1.6;}',
    '#sanaSkalaModal .sana-line{display:block;border-radius:6px;padding:0 6px;margin:0 -6px;border-inline-start:2px solid transparent;transition:color .35s,background .35s,border-color .35s;}',
    '#sanaSkalaModal .sana-band.active .sana-line{color:#cfc7b2;}',
    '#sanaSkalaModal .sana-band.active .sana-line.on{color:#fff1c9;border-inline-start-color:rgba(212,175,55,.9);text-shadow:0 0 16px rgba(212,175,55,.22);}',
    '#sanaSkalaModal .sana-player{position:relative;border-top:1px solid rgba(212,175,55,.14);background:linear-gradient(180deg,rgba(8,16,13,.96),rgba(5,10,8,.99));padding:10px 18px calc(12px + env(safe-area-inset-bottom));}',
    '#sanaSkalaModal .sana-now{font-size:.72rem;color:#d4af37;font-weight:800;min-height:15px;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '#sanaSkalaModal .sana-track{position:relative;height:22px;display:flex;align-items:center;}',
    '#sanaSkalaModal .sana-track:before{content:"";position:absolute;inset-inline:0;height:4px;border-radius:4px;background:rgba(255,255,255,.1);}',
    '#sanaSkalaModal #sanaSeek{position:relative;width:100%;margin:0;-webkit-appearance:none;appearance:none;background:transparent;height:22px;cursor:pointer;direction:ltr;}',
    '#sanaSkalaModal #sanaSeek::-webkit-slider-runnable-track{height:4px;border-radius:4px;background:linear-gradient(to right,#d4af37 0 var(--p,0%),rgba(212,175,55,.30) var(--p,0%) var(--buf,0%),rgba(255,255,255,.1) var(--buf,0%));}',
    '#sanaSkalaModal .sana-speed{border:1px solid rgba(212,175,55,.25);background:rgba(212,175,55,.08);color:#e8d69a;font-family:inherit;font-size:.68rem;font-weight:900;border-radius:999px;padding:2px 9px;cursor:pointer;min-width:46px;direction:ltr;line-height:1.4;}',
    '#sanaSkalaModal .sana-speed:active{transform:scale(.96);}',
    '#sanaSkalaModal .sana-speed:hover{background:rgba(212,175,55,.16);}',
    '#sanaSkalaModal #sanaSeek::-moz-range-track{height:4px;border-radius:4px;background:rgba(255,255,255,.1);}',
    '#sanaSkalaModal #sanaSeek::-moz-range-progress{height:4px;border-radius:4px;background:#d4af37;}',
    '#sanaSkalaModal #sanaSeek::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:15px;margin-top:-5.5px;border-radius:50%;background:#f6e7bb;border:2px solid #b98f2f;box-shadow:0 0 0 4px rgba(212,175,55,.16);}',
    '#sanaSkalaModal #sanaSeek::-moz-range-thumb{width:13px;height:13px;border-radius:50%;background:#f6e7bb;border:2px solid #b98f2f;}',
    '#sanaSkalaModal .sana-times{display:flex;justify-content:space-between;direction:ltr;font-size:.7rem;color:#8fa79b;font-variant-numeric:tabular-nums;margin:4px 2px 6px;}',
    '#sanaSkalaModal .sana-controls{display:flex;align-items:center;justify-content:center;gap:12px;}',
    '#sanaSkalaModal .sana-ico{width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#e9e3d3;display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:.95rem;transition:.18s;}',
    '#sanaSkalaModal .sana-ico:hover{background:rgba(212,175,55,.14);border-color:rgba(212,175,55,.45);}',
    '#sanaSkalaModal .sana-ico.small{position:absolute;inset-inline-start:18px;width:34px;height:34px;font-size:.82rem;opacity:.8;}',
    '#sanaSkalaModal .sana-play{width:58px;height:58px;border-radius:50%;border:none;cursor:pointer;color:#1b1506;font-size:1.15rem;background:linear-gradient(145deg,#f2d98e,#d4af37 55%,#a8811f);box-shadow:0 8px 24px rgba(212,175,55,.3),inset 0 1px 0 rgba(255,255,255,.55);display:flex;align-items:center;justify-content:center;transition:transform .15s,box-shadow .2s;}',
    '#sanaSkalaModal .sana-play:active{transform:scale(.95);}',
    '#sanaSkalaModal .sana-status{font-size:.7rem;color:#fda4af;min-height:13px;margin-top:5px;text-align:center;}',
    '#sanaSkalaModal .sana-spin{width:14px;height:14px;border-radius:50%;border:2px solid rgba(212,175,55,.3);border-top-color:#d4af37;display:inline-block;animation:sanaSpin .8s linear infinite;vertical-align:-2px;margin-inline-end:6px;}',
    '@keyframes sanaSpin{to{transform:rotate(360deg)}}',
    '#sanaSkalaModal .sana-cal{position:absolute;inset-inline:10px;bottom:calc(100% - 6px);display:none;border-radius:16px;padding:14px;background:rgba(10,20,17,.98);border:1px solid rgba(212,175,55,.3);box-shadow:0 -18px 50px rgba(0,0,0,.5);z-index:2;}',
    '#sanaSkalaModal .sana-cal.open{display:block;}',
    '#sanaSkalaModal .sana-cal h4{margin:0 0 4px;font-size:.85rem;color:#f0d383;}',
    '#sanaSkalaModal .sana-cal p{margin:0 0 10px;font-size:.7rem;color:#93a89c;line-height:1.7;}',
    '#sanaSkalaModal .sana-cal label{display:flex;align-items:center;gap:10px;font-size:.72rem;color:#cfdacf;margin:8px 0;}',
    '#sanaSkalaModal .sana-cal label span{flex:0 0 44px;}',
    '#sanaSkalaModal .sana-cal input[type=range]{flex:1;accent-color:#d4af37;}',
    '#sanaSkalaModal .sana-cal b{min-width:46px;text-align:left;color:#f0d383;font-variant-numeric:tabular-nums;font-size:.72rem;}',
    '#sanaSkalaModal .sana-cal .row{display:flex;gap:8px;margin-top:10px;}',
    '#sanaSkalaModal .sana-cal button{flex:1;border-radius:10px;padding:8px;font-family:inherit;font-size:.74rem;font-weight:800;cursor:pointer;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#e8e2d2;}',
    '#sanaSkalaModal .sana-cal button.primary{background:linear-gradient(135deg,#f0d383,#c9a13b);color:#1d1607;border:none;}',
    'body.sana-lock{overflow:hidden;}',
    '@media(max-width:520px){#sanaSkalaModal .sana-chip{flex:1 1 100%;}#sanaSkalaModal .sana-sheet{width:100%;height:100%;border-radius:0;border-inline:none;}#sanaSkalaModal .sana-head{padding:14px 14px 8px;}#sanaSkalaModal .sana-page{padding:14px 12px 20px;border-radius:14px;}#sanaSkalaModal .sana-band{padding:12px 8px 12px 6px;}#sanaSkalaModal .sana-band-text{font-size:.98rem;line-height:2;}#sanaSkalaModal .sana-player{padding:8px 12px calc(10px + env(safe-area-inset-bottom));}#sanaSkalaModal .sana-play{width:54px;height:54px;}}'
  ].join('');

  function injectStyles() {
    if (el('sanaSkalaStyles')) return;
    var st = document.createElement('style');
    st.id = 'sanaSkalaStyles';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function build() {
    if (modal) return;
    injectStyles();
    var wrap = document.createElement('div');
    wrap.id = 'sanaSkalaModal';
    wrap.setAttribute('dir', 'rtl');
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-label', 'سەنا و سکاڵا');
    wrap.innerHTML = [
      '<div class="sana-sheet">',
      '  <div class="sana-head">',
      '    <div class="sana-orn"><i class="fa-solid fa-book-open-reader"></i></div>',
      '    <div style="min-width:0;"><div class="sana-title">سەنا و سکاڵا</div><div class="sana-sub">کتێبی سەنا و سکاڵا · دەنگ: مودریک ڕۆستەمی</div></div>',
      '    <button id="sanaCloseBtn" class="sana-close" title="داخستن" aria-label="داخستن"><i class="fa-solid fa-xmark"></i></button>',
      '  </div>',
      '  <div id="sanaPartChips" class="sana-chips"></div>',
      '  <div id="sanaCards" class="sana-scroll"><div id="sanaPage" class="sana-page"></div></div>',
      '  <div class="sana-player">',
      '    <div id="sanaCalPanel" class="sana-cal">',
      '      <h4>ڕێکخستنی هاوکاتی</h4>',
      '      <p>ئەگەر دەق لەگەڵ دەنگ نەگونجا، بەم دوو سلایدەرە ڕێکی بخە. بۆ هەر بەشێک جیا پاشەکەوت دەبێت.</p>',
      '      <label><span>دەستپێک</span><input id="sanaCalOffset" type="range" min="-30" max="30" step="0.5" value="0"><b id="sanaCalOffsetVal">٠ ث</b></label>',
      '      <label><span>خێرایی</span><input id="sanaCalScale" type="range" min="0.75" max="1.3" step="0.01" value="1"><b id="sanaCalScaleVal">١.٠٠</b></label>',
      '      <div class="row"><button id="sanaCalReset">ڕیسێت</button><button id="sanaCalDone" class="primary">باشە</button></div>',
      '    </div>',
      '    <div id="sanaNowLabel" class="sana-now"></div>',
      '    <div class="sana-track"><input id="sanaSeek" type="range" min="0" max="100" value="0" step="0.2" aria-label="شوێنی دەنگ"></div>',
      '    <div class="sana-times"><span id="sanaCurTime">0:00</span><button id="sanaSpeedBtn" class="sana-speed" title="خێرایی لێدان">1×</button><span id="sanaDurTime">0:00</span></div>',
      '    <div class="sana-controls">',
      '      <button id="sanaCalBtn" class="sana-ico small" title="ڕێکخستنی هاوکاتی"><i class="fa-solid fa-sliders"></i></button>',
      '      <button id="sanaPrevBandBtn" class="sana-ico" title="بەندی پێشوو"><i class="fa-solid fa-backward-step"></i></button>',
      '      <button id="sanaBackBtn" class="sana-ico" title="١٠ چرکە دواوە"><i class="fa-solid fa-rotate-left"></i></button>',
      '      <button id="sanaPlayBtn" class="sana-play" title="لێدان/وەستان"><i class="fa-solid fa-play"></i></button>',
      '      <button id="sanaFwdBtn" class="sana-ico" title="١٠ چرکە پێشەوە"><i class="fa-solid fa-rotate-right"></i></button>',
      '      <button id="sanaNextBandBtn" class="sana-ico" title="بەندی دواتر"><i class="fa-solid fa-forward-step"></i></button>',
      '    </div>',
      '    <div id="sanaStatus" class="sana-status"></div>',
      '  </div>',
      '</div>'
    ].join('');
    document.body.appendChild(wrap);
    modal = wrap;

    audio = new Audio();
    audio.preload = 'auto';
    try {
      var sp = parseInt(localStorage.getItem('quran_sana_speed'), 10);
      if (sp >= 0 && sp < SPEEDS.length) speedIdx = sp;
    } catch (e) {}
    applySpeed();
    audio.addEventListener('loadedmetadata', applySpeed);
    audio.addEventListener('progress', updateBuffer);
    audio.addEventListener('seeked', updateBuffer);

    el('sanaCloseBtn').addEventListener('click', close);
    el('sanaPlayBtn').addEventListener('click', toggle);
    el('sanaBackBtn').addEventListener('click', function () { seekTo(audio.currentTime - 10); });
    el('sanaFwdBtn').addEventListener('click', function () { seekTo(audio.currentTime + 10); });
    el('sanaPrevBandBtn').addEventListener('click', function () { seekBand(-1); });
    el('sanaNextBandBtn').addEventListener('click', function () { seekBand(1); });
    el('sanaSpeedBtn').addEventListener('click', function () { cycleSpeed(); });
    el('sanaCalBtn').addEventListener('click', function () { el('sanaCalPanel').classList.toggle('open'); });

    var seek = el('sanaSeek');
    seek.addEventListener('pointerdown', function () { seeking = true; wasPlayingBeforeSeek = audio && !audio.paused; });
    seek.addEventListener('input', function () {
      var t = +seek.value;
      el('sanaCurTime').textContent = fmt(t);
      if (currentPart) syncAt(t);
    });
    seek.addEventListener('change', function () {
      var t = +seek.value;
      seeking = false;
      seekTo(t, true);
    });
    seek.addEventListener('pointerup', function () { if (seeking) { seeking = false; seekTo(+seek.value, true); } });
    seek.addEventListener('pointercancel', function () { seeking = false; });

    audio.addEventListener('loadedmetadata', function () {
      var lo = loT(), hi = Math.max(lo + 1, hiT());
      seek.min = lo.toFixed(1);
      seek.max = hi.toFixed(1);
      el('sanaDurTime').textContent = fmt(hi);
      var target = pendingSeek > 0 ? pendingSeek : lo;
      pendingSeek = 0;
      try { audio.currentTime = clampT(target); } catch (e) {}
      paint(audio.currentTime);
      syncAt(audio.currentTime);
      if (audio.dataset.autoplay === '1') { audio.dataset.autoplay = '0'; play(); }
    });
    audio.addEventListener('play', function () { setPlayingUI(true); startLoop(); });
    audio.addEventListener('pause', function () { setPlayingUI(false); if (!closing) savePos(); stopLoop(); paint(audio.currentTime); syncAt(audio.currentTime); });
    audio.addEventListener('ended', function () { setPlayingUI(false); savePos(); stopLoop(); });
    audio.addEventListener('seeked', function () { paint(audio.currentTime); syncAt(audio.currentTime); });
    audio.addEventListener('waiting', function () { /* silent: no download/loading notice */ });
    audio.addEventListener('playing', function () { setStatus('', false); setPlayingUI(true); startLoop(); });
    audio.addEventListener('canplay', function () { if (el('sanaStatus').textContent.indexOf('بار') !== -1) setStatus('', false); });
    audio.addEventListener('stalled', function () { /* keep silent */ });
    audio.addEventListener('error', function () { setStatus('دەنگی ئەم بەشە نەتوانرا باربکرێت. پەیوەندی هێڵەکە بسەلمێنە.', true); });
    audio.addEventListener('timeupdate', function () { if (checkEnd()) return; if (!seeking) { paint(audio.currentTime); syncAt(audio.currentTime); } });

    el('sanaCalOffset').addEventListener('input', function () { cal.offset = +this.value; el('sanaCalOffsetVal').textContent = kuNum(Math.abs(this.value)) + ' ث'; applyCal(); });
    el('sanaCalScale').addEventListener('input', function () { cal.scale = +this.value; el('sanaCalScaleVal').textContent = (+this.value).toFixed(2); applyCal(); });
    el('sanaCalReset').addEventListener('click', function () { cal = { offset: 0, scale: 1 }; syncCalInputs(); applyCal(); });
    el('sanaCalDone').addEventListener('click', function () { el('sanaCalPanel').classList.remove('open'); });

    document.addEventListener('keydown', function (e) {
      if (!modal || !modal.classList.contains('open')) return;
      if (e.key === 'Escape') { close(); }
      else if (e.key === ' ' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowLeft') { seekTo(audio.currentTime + 5); }
      else if (e.key === 'ArrowRight') { seekTo(audio.currentTime - 5); }
    });
  }

  function setStatus(txt, isErr) {
    var s = el('sanaStatus');
    if (!s) return;
    s.style.color = isErr ? '#fda4af' : '#9db3a8';
    s.innerHTML = txt ? (txt.indexOf('بار') !== -1 ? '<span class="sana-spin"></span>' + esc(txt.replace('⌛ ', '')) : esc(txt)) : '';
  }

  function setPlayingUI(on) {
    var b = el('sanaPlayBtn');
    if (b) b.innerHTML = on ? '<i class="fa-solid fa-pause"></i>' : '<i class="fa-solid fa-play"></i>';
  }

  function calcStarts() {
    if (!currentPart) return;
    var lo = currentPart.introEnd || 0;
    starts = currentPart.cards.map(function (c, i) {
      var base = c.start / 1000;
      return Math.max(0, lo + (base - lo) * cal.scale + cal.offset);
    });
  }

  // r34: versioned key — old calibrations from earlier timings must not shift the new audio.
  function calKey() { return 'quran_sana_cal_v2_' + (currentPart ? currentPart.id : 0); }
  function loadCal() {
    cal = { offset: 0, scale: 1 };
    try { var raw = localStorage.getItem(calKey()); if (raw) { var o = JSON.parse(raw); if (o && isFinite(o.offset)) cal.offset = +o.offset; if (o && isFinite(o.scale)) cal.scale = +o.scale; } } catch (e) {}
    syncCalInputs();
  }
  function syncCalInputs() {
    var off = el('sanaCalOffset'), sc = el('sanaCalScale');
    if (!off) return;
    off.value = cal.offset; sc.value = cal.scale;
    el('sanaCalOffsetVal').textContent = kuNum(Math.abs(cal.offset)) + ' ث';
    el('sanaCalScaleVal').textContent = kuNum((+cal.scale).toFixed(2));
  }
  function saveCal() { try { localStorage.setItem(calKey(), JSON.stringify(cal)); } catch (e) {} }
  function applyCal() {
    if (currentPart) currentPart.cards.forEach(function (c) { c._lt = null; });
    calcStarts(); saveCal();
    if (activeLineEl) { try { activeLineEl.classList.remove('on'); } catch (e) {} activeLineEl = null; }
    if (currentPart) { renderTimesMaybe(); syncAt(audio ? audio.currentTime : 0); }
  }

  function renderTimesMaybe() {}

  function renderChips() {
    var box = el('sanaPartChips');
    box.innerHTML = PARTS.map(function (p) {
      var short = String(p.short || p.title || '').replace(/\s*\([^)]*\)\s*/g, ' ').trim();
      return '<button class="sana-chip" data-part="' + p.id + '" title="' + esc(p.title) + '"><b>' + kuNum(p.id) + '</b><span>' + esc(short || ('بەشی ' + kuNum(p.id))) + '</span></button>';
    }).join('');
    Array.prototype.forEach.call(box.children, function (btn) {
      btn.addEventListener('click', function () { loadPart(+btn.dataset.part, true); });
    });
  }

  function renderBands() {
    var page = el('sanaPage');
    page.innerHTML = currentPart.cards.map(function (c, i) {
      var time = starts[i] || 0;
      return '<section class="sana-band" data-i="' + i + '" data-start="' + Math.round(time * 1000) + '">' +
        '<div class="sana-band-label">' + esc(c.label) + '</div>' +
        (c.image ? '<div class="sana-band-text sana-band-image"><a class="sana-page-link" href="' + esc(c.image) + '" target="_blank" rel="noopener" onclick="event.stopPropagation()"><img class="sana-page-img" src="' + esc(c.image) + '" alt="' + esc(c.label) + '" loading="eager" decoding="async"></a><div class="sana-page-cap"><span>' + esc(c.label) + '</span><span>کرتە بکە بۆ گەورەکردن</span></div></div>' : '<div class="sana-band-text">' + String(c.text).split('\n').map(function (ln) { return '<span class="sana-line">' + esc(ln || ' ') + '</span>'; }).join('') + '</div>') + '</section>';
    }).join('');
    Array.prototype.forEach.call(page.children, function (band) {
      band.addEventListener('click', function () {
        var i = +band.dataset.i;
        setActive(i, false);
        seekTo(starts[i] + 0.05);
        if (audio.paused) play();
      });
    });
  }

  function visibleBands() { return el('sanaPage') ? el('sanaPage').children : []; }

  function setActive(i, scroll) {
    var bands = visibleBands();
    if (i === activeIndex) return;
    if (bands[activeIndex]) bands[activeIndex].classList.remove('active');
    activeIndex = i;
    var cur = bands[i];
    if (cur) {
      cur.classList.add('active');
      if (scroll) scrollToBand(cur);
    }
    var now = el('sanaNowLabel');
    if (now && currentPart && currentPart.cards[i]) now.textContent = currentPart.cards[i].label + ' · ' + currentPart.title;
  }

  function scrollToBand(band) {
    var sc = el('sanaCards');
    if (!sc || !band) return;
    var r = band.getBoundingClientRect(), s = sc.getBoundingClientRect();
    var target = sc.scrollTop + (r.top - s.top) - (s.height / 2) + (r.height / 2);
    try { sc.scrollTo({ top: Math.max(0, target), behavior: 'smooth' }); } catch (e) { sc.scrollTop = target; }
  }

  var activeLineEl = null;
  function lineTimes(idx) {
    if (!currentPart) return null;
    var card = currentPart.cards[idx];
    if (!card) return null;
    if (!card._lt) {
      var t0 = starts[idx], t1 = starts[idx + 1] || hiT();
      var span = Math.max(1, t1 - t0);
      var lines = String(card.text).split('\n');
      var weights = lines.map(function (ln) { return Math.max(6, ln.replace(/\s+/g, '').length); });
      var total = weights.reduce(function (a, b) { return a + b; }, 0) || 1;
      var acc = 0;
      card._lt = lines.map(function (ln, i) {
        var s = t0 + (acc / total) * span; acc += weights[i];
        var e = t0 + (acc / total) * span;
        return { start: s, end: e };
      });
    }
    return card._lt;
  }

  function syncAt(t) {
    if (!currentPart || !starts.length) return;
    var idx = 0;
    for (var i = 0; i < starts.length; i++) { if (t >= starts[i] - 0.08) idx = i; }
    setActive(idx, false);
    var band = visibleBands()[idx];
    if (!band) return;
    var lt = lineTimes(idx);
    if (!lt) return;
    var j = 0;
    for (var k = 0; k < lt.length; k++) { if (t >= lt[k].start - 0.05) j = k; }
    var lineEl = band.querySelectorAll('.sana-line')[j];
    if (lineEl && lineEl !== activeLineEl) {
      if (activeLineEl) activeLineEl.classList.remove('on');
      lineEl.classList.add('on');
      activeLineEl = lineEl;
      if (!seeking) keepLineVisible(lineEl);
    }
  }

  function keepLineVisible(lineEl) {
    var sc = el('sanaCards');
    if (!sc) return;
    var r = lineEl.getBoundingClientRect(), s = sc.getBoundingClientRect();
    if (r.top < s.top + 70 || r.bottom > s.bottom - 60) {
      var target = sc.scrollTop + (r.top - s.top) - (s.height / 2) + (r.height / 2);
      try { sc.scrollTo({ top: Math.max(0, target), behavior: 'smooth' }); } catch (e) { sc.scrollTop = target; }
    }
  }

  function paint(t) {
    if (seeking) return;
    var seek = el('sanaSeek');
    if (!seek) return;
    var lo = loT(), hi = Math.max(lo + 1, hiT());
    if (seek.max !== hi.toFixed(1)) seek.max = hi.toFixed(1);
    if (+seek.min !== +lo.toFixed(1)) seek.min = lo.toFixed(1);
    seek.value = Math.min(Math.max(t, lo), hi);
    var p = hi > lo ? ((t - lo) / (hi - lo)) * 100 : 0;
    seek.style.setProperty('--p', Math.min(100, Math.max(0, p)).toFixed(2) + '%');
    el('sanaCurTime').textContent = fmt(t);
    updateBuffer();
  }

  function updateBuffer() {
    var seek = el('sanaSeek');
    if (!audio || !seek) return;
    var lo = loT(), hi = Math.max(lo + 1, hiT()), end = 0, t = audio.currentTime;
    try {
      for (var i = 0; i < audio.buffered.length; i++) {
        if (audio.buffered.start(i) <= t + 0.3) end = audio.buffered.end(i);
      }
    } catch (e) {}
    var bp = Math.min(100, Math.max(0, ((end - lo) / (hi - lo)) * 100));
    seek.style.setProperty('--buf', bp.toFixed(1) + '%');
  }

  function checkEnd() {
    if (!audio || audio.paused) return false;
    var hi = hiT();
    if (hi && audio.currentTime >= hi - 0.12) {
      audio.pause();
      try { audio.currentTime = hi; } catch (e) {}
      paint(hi); syncAt(hi); savePos();
      return true;
    }
    return false;
  }

  function startLoop() {
    if (rafId) return;
    var lastPaint = 0;
    var step = function (ts) {
      if (!audio || audio.paused) { rafId = 0; return; }
      if (checkEnd()) { rafId = 0; return; }
      if (!lastPaint || ts - lastPaint >= 100) {
        lastPaint = ts;
        paint(audio.currentTime);
        syncAt(audio.currentTime);
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
  }
  function stopLoop() { if (rafId) { cancelAnimationFrame(rafId); rafId = 0; } }

  var SPEEDS = [0.75, 1, 1.25, 1.5];
  var speedIdx = 1;
  function applySpeed() {
    if (audio) audio.playbackRate = SPEEDS[speedIdx];
    var b = el('sanaSpeedBtn');
    if (b) b.textContent = (SPEEDS[speedIdx] === 1 ? '1' : String(SPEEDS[speedIdx])) + '×';
  }
  function cycleSpeed() {
    speedIdx = (speedIdx + 1) % SPEEDS.length;
    applySpeed();
    try { localStorage.setItem('quran_sana_speed', String(speedIdx)); } catch (e) {}
  }

  function seekBand(delta) {
    if (!currentPart || !starts.length) return;
    var t = audio.currentTime, idx = 0;
    for (var i = 0; i < starts.length; i++) { if (t >= starts[i] - 0.15) idx = i; }
    if (delta < 0 && t - starts[idx] > 2.5) {
      // first press restarts the current band; a second press goes back one band
    } else {
      idx = Math.max(0, Math.min(starts.length - 1, idx + delta));
    }
    var wasPaused = audio.paused;
    seekTo(starts[idx] + 0.03);
    if (wasPaused) play();
  }

  function toggle() {
    if (!audio || !currentPart) return;
    if (audio.paused) play(); else audio.pause();
  }

  function play() {
    if (!audio || !currentPart) return;
    if (audio.ended || audio.currentTime >= hiT() - 0.3) { try { audio.currentTime = loT(); } catch (e) {} }
    if (audio.currentTime < loT() - 0.5) { try { audio.currentTime = loT(); } catch (e) {} }
    setStatus('', false);
    var pr = audio.play();
    if (pr && pr.catch) pr.catch(function (err) {
      setStatus('لێدان سەرکەوتوو نەبوو: ' + (err && err.message ? err.message : 'هەڵە'), true);
      setPlayingUI(false);
    });
  }

  function seekTo(t, fromSlider) {
    if (!audio || !currentPart) return;
    var val = clampT(t);
    var playing = !audio.paused;
    try { audio.currentTime = val; } catch (e) {}
    paint(val);
    syncAt(val);
    if (!fromSlider) setStatus('', false);
    if (playing && audio.paused) play();
  }

  function savePos() {
    // V3.1: every part deliberately starts from its beginning on entry.
    // We remember only which part was last open, never a playback position.
    if (!currentPart) return;
    try { localStorage.setItem('quran_sana_part', String(currentPart.id)); } catch (e) {}
    try { localStorage.removeItem('quran_sana_pos_' + currentPart.id); } catch (e) {}
  }

  function loadPart(partId, autoplay) {
    if (!PARTS.length) return;
    var wasPlaying = autoplay || (audio && !audio.paused);
    if (audio) { if (audio.src) savePos(); audio.pause(); }
    currentPart = PARTS.find(function (p) { return p.id === partId; }) || PARTS[0];
    currentPart.cards.forEach(function (c) { c._lt = null; });
    activeLineEl = null;
    loadCal();
    calcStarts();
    activeIndex = -1;
    Array.prototype.forEach.call(el('sanaPartChips').children, function (b) {
      var on = +b.dataset.part === currentPart.id;
      b.classList.toggle('active', on);
      if (on) { try { b.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {} }
    });
    el('sanaNowLabel').textContent = currentPart.title;
    setStatus('', false);
    renderBands();
    pendingSeek = currentPart.introEnd || 0;
    setActive(0, false);
    paint(pendingSeek);
    syncAt(pendingSeek);
    el('sanaCards').scrollTop = 0;
    audio.dataset.autoplay = wasPlaying ? '1' : '0';
    audio.src = currentPart.audio;
    audio.load();
    if (wasPlaying) play();
  }

  function open(partId) {
    build();
    if (!el('sanaPartChips').children.length) renderChips();
    var saved = 1;
    try { saved = +localStorage.getItem('quran_sana_part') || 1; } catch (e) {}
    var id = partId || saved;
    if (!PARTS.some(function (p) { return p.id === id; })) id = PARTS[0] ? PARTS[0].id : 1;
    modal.classList.add('open');
    document.body.classList.add('sana-lock');
    loadPart(id, false);
  }

  function close() {
    if (!modal) return;
    savePos();
    closing = true;
    if (audio) { audio.pause(); audio.removeAttribute('src'); audio.load(); }
    closing = false;
    el('sanaCalPanel').classList.remove('open');
    modal.classList.remove('open');
    document.body.classList.remove('sana-lock');
  }

  document.addEventListener('keydown', function (e) {
    if (!modal || !modal.classList.contains('open')) return;
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.code === 'Space') { e.preventDefault(); toggle(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); seekTo(audio.currentTime + 5); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); seekTo(audio.currentTime - 5); }
    else if (e.key === 'Escape') { close(); }
  });

  window.openSanaSkalaModal = function (partId) { open(partId); };
  window.closeSanaSkalaModal = close;
  window.sanaSkalaSeekBy = function (d) { seekTo((audio ? audio.currentTime : 0) + (+d || 0)); };
  window.SanaSkala = {
    open: open,
    close: close,
    get parts() { return PARTS; },
    get audio() { return audio; },
    get currentPart() { return currentPart; },
    get starts() { return starts; },
    seekTo: seekTo
  };
})();