/* smart_voice_fx.js — r105 visual FX for the Smart Recitation section (additive only).
   Provides window.SmartVoiceFX = { start, stop, error, progress, syncEngineDot }.
   Consumed by the FAB recitation pipeline (app_ultimate_extensions.js) via tiny guarded hooks. */
(function () {
  'use strict';

  /* ---------- CSS (injected once) ---------- */
  var CSS = ''
    + '#tarteelVoiceStatusCapsule{display:flex;align-items:center;gap:7px;background:linear-gradient(145deg,rgba(22,33,46,.92),rgba(11,18,26,.96));border:1.2px solid rgba(16,185,129,.35);border-radius:11px;padding:6px 10px;margin:0 2px 6px;box-shadow:0 4px 16px rgba(0,0,0,.45);font-size:.7rem;font-weight:800;color:#a7f3d0;overflow:hidden;position:relative}'
    + '#tarteelVoiceStatusCapsule.err{border-color:rgba(239,68,68,.5);color:#fca5a5}'
    + '#tarteelVoiceStatusCapsule.ok{border-color:rgba(52,211,153,.6);color:#6ee7b7}'
    + '.tvc-dot{width:8px;height:8px;border-radius:50%;background:#64748b;flex-shrink:0;transition:background .2s}'
    + 'body.tarteel-fx-on #tarteelVoiceStatusCapsule .tvc-dot{background:#f0c86a;animation:tvcPulse 1.1s ease-in-out infinite}'
    + '#tarteelVoiceStatusCapsule.err .tvc-dot{background:#ef4444;animation:none}'
    + '#tarteelVoiceStatusCapsule.ok .tvc-dot{background:#34d399;animation:none}'
    + '@keyframes tvcPulse{0%,100%{transform:scale(.8);opacity:.6}50%{transform:scale(1.25);opacity:1}}'
    + '.tvc-text{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.tvc-wave{display:none;align-items:flex-end;gap:2px;height:14px;flex-shrink:0}'
    + 'body.tarteel-fx-on .tvc-wave{display:flex}'
    + '.tvc-wave i{width:3px;height:4px;border-radius:2px;background:linear-gradient(180deg,#f0c86a,#b98ae0);transition:height .12s ease}'
    + '.tvc-progress{display:none;position:absolute;left:0;right:0;bottom:0;height:2.5px;background:rgba(255,255,255,.08)}'
    + '#tarteelVoiceStatusCapsule{position:relative}'
    + 'body.tarteel-fx-on .tvc-progress{display:block}'
    + '.tvc-progress-fill{display:block;height:100%;width:0;background:linear-gradient(90deg,#f0c86a,#b98ae0);transition:width .25s ease;box-shadow:0 0 8px rgba(255,204,102,.5)}'
    + 'body.tarteel-fx-on #tarteelEmeraldFab{box-shadow:0 0 0 3px rgba(16,185,129,.35),0 0 26px rgba(16,185,129,.55)!important;animation:tvcFabBreath 1.8s ease-in-out infinite}'
    + 'body.tarteel-fx-on #tarteelEmeraldFab:before{content:"";position:absolute;inset:-14px;border-radius:50%;background:conic-gradient(from 0deg,rgba(255,246,212,0),rgba(255,214,110,.5) 30%,rgba(178,132,255,.45) 62%,rgba(255,246,212,0));-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 calc(100% - 2.2px));mask:radial-gradient(farthest-side,transparent calc(100% - 3px),#000 calc(100% - 2.2px));animation:tvcSpin 4.5s linear infinite;pointer-events:none;z-index:-1}'
    + '@keyframes tvcFabBreath{0%,100%{filter:brightness(1)}50%{filter:brightness(1.22)}}'
    + '@keyframes tvcSpin{to{transform:rotate(360deg)}}'
    + '.voice-engine-switch-pill .tvc-eng-dot{display:inline-block;width:7px;height:7px;border-radius:50%;margin-inline-end:4px;background:#38bdf8;box-shadow:0 0 7px rgba(56,189,248,.7);vertical-align:middle}'
    + '@media (prefers-reduced-motion:reduce){body.tarteel-fx-on #tarteelEmeraldFab,body.tarteel-fx-on #tarteelEmeraldFab:before,#tarteelVoiceStatusCapsule.on .tvc-dot{animation:none!important}}';

  var MSG = {
    ready:   { ku: 'ئامادە — میکروفون بکە', ar: 'جاهز — شغّل الميكروفون', de: 'Bereit — Mikrofon starten', en: 'Ready — start the microphone' },
    listen:  { ku: 'گوێ دەگرم… بخوێنە', ar: 'أستمع… اقرأ', de: 'Ich höre… lies vor', en: 'Listening… recite' },
    notAllowed: { ku: 'ڕێگەی میکروفون ڕەتکرایەوە — لە ڕێکخستنەکانی وێبگەڕ چالاک بکە', ar: 'تم رفض الميكروفون — فعّله من إعدادات المتصفح', de: 'Mikrofon abgelehnt – in den Browsereinstellungen erlauben', en: 'Microphone denied – allow it in browser settings' },
    network: { ku: 'ئەم موتورە ئینتەرنێتی پێویستە — موتوری ناوخۆیی هەڵبژێرە', ar: 'هذا المحرك يحتاج إنترنت — اختر محركاً محلياً', de: 'Diese Engine braucht Internet – lokale Engine wählen', en: 'This engine needs internet – pick a local engine' },
    model:   { ku: 'مۆدێل دانەمەزراوە — لە مودالی موتۆرەکان دایبگرە', ar: 'النموذج غير مثبّت — ثبّته من نافذة المحركات', de: 'Modell nicht installiert – im Engine-Dialog laden', en: 'Model not installed – load it in the engine dialog' },
    noSpeech:{ ku: 'دەنگ نەهاتە سەر — دووبارە هەوڵ بدە', ar: 'لم يُسمع صوت — حاول مجدداً', de: 'Keine Sprache erkannt – erneut versuchen', en: 'No speech detected – try again' },
    generic: { ku: 'کێشە لە دەنگدا هەیە', ar: 'مشكلة في الصوت', de: 'Audio-Problem', en: 'Audio problem' }
  };

  /* ---------- element helpers ---------- */
  function ensureCapsule() {
    var banner = document.getElementById('tarteelVerificationBanner');
    var cap = document.getElementById('tarteelVoiceStatusCapsule');
    if (cap || !banner || !banner.parentNode) return cap;
    cap = document.createElement('div');
    cap.id = 'tarteelVoiceStatusCapsule';
    cap.innerHTML = '<span class="tvc-dot"></span><span class="tvc-text"></span>'
      + '<span class="tvc-wave"><i></i><i></i><i></i><i></i><i></i></span>'
      + '<span class="tvc-progress"><span class="tvc-progress-fill"></span></span>';
    banner.parentNode.insertBefore(cap, banner.nextSibling);
    return cap;
  }

  function msg(key) {
    var L = (window.currentAppLanguage || 'ku');
    var m = MSG[key] || MSG.generic;
    return m[L] || m.de || m.en;
  }

  function setMode(cls, text) {
    var cap = ensureCapsule();
    if (!cap) return;
    cap.classList.remove('err', 'ok');
    if (cls) cap.classList.add(cls);
    cap.classList.toggle('on', cls !== 'err');
    var t = cap.querySelector('.tvc-text');
    if (t) t.textContent = text;
  }

  /* ---------- wave (own analyser stream, visual only) ---------- */
  var audioCtx = null, analyser = null, srcNode = null, stream = null, rafId = null, bars = null, pollId = null;

  function startWave() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
        stream = s;
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        srcNode = audioCtx.createMediaStreamSource(s);
        srcNode.connect(analyser);
        var data = new Uint8Array(analyser.frequencyBinCount);
        var lo = 2, hi = 40;
        function tick() {
          if (!analyser || !bars) return;
          analyser.getByteFrequencyData(data);
          for (var i = 0; i < bars.length; i++) {
            var v = 0;
            for (var k = 0; k < 6; k++) v += data[lo + i * 5 + k] || 0;
            var h = 4 + Math.min(12, (v / 6 / 255) * 16);
            bars[i].style.height = h.toFixed(1) + 'px';
          }
          rafId = requestAnimationFrame(tick);
        }
        var capEl = ensureCapsule();
        bars = capEl ? capEl.querySelectorAll('.tvc-wave i') : [];
        tick();
      }).catch(function () { /* visual only — silence is fine */ });
    } catch (e) {}
  }

  function stopWave() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (bars) { for (var i = 0; i < bars.length; i++) bars[i].style.height = '4px'; }
    try { if (srcNode) srcNode.disconnect(); } catch (e) {}
    try { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
    try { if (audioCtx && audioCtx.state !== 'closed') audioCtx.close(); } catch (e) {}
    srcNode = stream = analyser = audioCtx = null;
  }

  /* ---------- target-ayah progress (reads the aligner cursor) ---------- */
  function pollProgress() {
    try {
      if (window.tarteelAligner && typeof window.tarteelAligner.getState === 'function') {
        var st = window.tarteelAligner.getState();
        var total = st.total || 0;
        var cur = st.cursor || 0;
        var pct = total ? Math.max(0, Math.min(100, Math.round((cur / total) * 100))) : 0;
        progress(pct);
      }
    } catch (e) {}
  }

  function progress(pct) {
    var cap = ensureCapsule();
    if (!cap) return;
    var f = cap.querySelector('.tvc-progress-fill');
    if (f) f.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }

  /* ---------- engine pill dot ---------- */
  function syncEngineDot() {
    var pill = document.querySelector('.voice-engine-switch-pill');
    if (!pill) return;
    var dot = pill.querySelector('.tvc-eng-dot');
    if (!dot) {
      dot = document.createElement('span');
      dot.className = 'tvc-eng-dot';
      pill.insertBefore(dot, pill.firstChild);
    }
    var color = '#38bdf8';
    try {
      var st = (window.QuranASR5 && window.QuranASR5.state) || null;
      if (st) {
        if ((st.google && st.google.ready) || !st.engine || st.engine === 'google') color = '#38bdf8';
        if (st.engine && st.engine !== 'google') color = st.small && st.small.ready ? '#34d399' : '#f59e0b';
        if (st.engine && st.engine !== 'google' && st.small && st.small.ready) color = '#34d399';
        if (st.engine && st.engine !== 'google' && !(st.small && st.small.ready)) color = '#f59e0b';
      }
    } catch (e) {}
    dot.style.background = color;
    dot.style.boxShadow = '0 0 7px ' + color;
  }

  /* ---------- public API ---------- */
  window.SmartVoiceFX = {
    start: function () {
      ensureCapsule();
      document.body.classList.add('tarteel-fx-on');
      setMode('on', msg('listen'));
      startWave();
      if (pollId) clearInterval(pollId);
      pollId = setInterval(pollProgress, 250);
      syncEngineDot();
    },
    stop: function () {
      document.body.classList.remove('tarteel-fx-on');
      stopWave();
      if (pollId) { clearInterval(pollId); pollId = null; }
      progress(0);
      setMode('', msg('ready'));
      syncEngineDot();
    },
    error: function (code) {
      var key = MSG[code] ? code : (String(code).indexOf('not-allowed') >= 0 ? 'notAllowed'
        : String(code).indexOf('network') >= 0 ? 'network'
        : String(code).indexOf('model') >= 0 ? 'model'
        : String(code).indexOf('no-speech') >= 0 ? 'noSpeech' : 'generic');
      setMode('err', msg(key));
      document.body.classList.remove('tarteel-fx-on');
      stopWave();
      if (pollId) { clearInterval(pollId); pollId = null; }
    },
    progress: progress,
    ok: function (text) { setMode('ok', text || msg('ready')); },
    syncEngineDot: syncEngineDot
  };

  /* refresh the engine dot while the section is visible */
  setInterval(function () {
    var pane = document.getElementById('paneMicTest');
    if (pane && pane.style.display !== 'none') syncEngineDot();
  }, 3000);

  function inject() {
    var st = document.getElementById('tarteelFxStyles');
    if (!st) {
      st = document.createElement('style');
      st.id = 'tarteelFxStyles';
      document.head.appendChild(st);
    }
    st.textContent = CSS;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { inject(); if (window.SmartVoiceFX) window.SmartVoiceFX.stop(); });
  else { inject(); if (window.SmartVoiceFX) window.SmartVoiceFX.stop(); }
})();
