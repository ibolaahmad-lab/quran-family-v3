/* smart_voice_fx.js — r111 Active Ring Fill, Equalizer Choreography & Sonic FX */
(function () {
  'use strict';

  var CSS = ''
    + 'body.tarteel-fx-on #tarteelEmeraldFab{box-shadow:0 0 0 5px rgba(16,185,129,.28),0 0 32px rgba(16,185,129,.78)!important;animation:nwFabBreath 1.6s ease-in-out infinite!important}'
    + 'body.tarteel-fx-on #paneMicTest .nw-fab-halo{box-shadow:0 0 42px rgba(16,185,129,.48)!important;border-color:rgba(52,211,153,.52)!important}'
    + '@keyframes nwFabBreath{50%{filter:brightness(1.18);transform:scale(1.04)}}'
    + 'body.tarteel-fx-on #paneMicTest .nw-wave-bars{opacity:1!important;filter:drop-shadow(0 0 8px rgba(52,211,153,.72))!important}'
    + 'body.tarteel-fx-on #paneMicTest .nw-wave-bars i{background:linear-gradient(180deg,#5eead4,#10b981 55%,#34d399)!important}'
    + 'body.tarteel-fx-on #paneMicTest .nw-wave-bars i:nth-child(3n+1){animation:nwEqLiveA .52s ease-in-out infinite!important}'
    + 'body.tarteel-fx-on #paneMicTest .nw-wave-bars i:nth-child(3n+2){animation:nwEqLiveB .66s ease-in-out .12s infinite!important}'
    + 'body.tarteel-fx-on #paneMicTest .nw-wave-bars i:nth-child(3n){animation:nwEqLiveC .46s ease-in-out .24s infinite!important}'
    + 'body.tarteel-fx-on #paneMicTest .nw-wave-bars i:nth-child(2n){animation-delay:.19s!important}'
    + '@keyframes nwEqLiveA{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1.38)}}'
    + '@keyframes nwEqLiveB{0%,100%{transform:scaleY(.48)}45%{transform:scaleY(1.52)}80%{transform:scaleY(.7)}}'
    + '@keyframes nwEqLiveC{0%,100%{transform:scaleY(.3)}55%{transform:scaleY(1.28)}}'
    + '#paneMicTest .nw-bottom-bar.nw-voice-burst .nw-wave-bars{filter:drop-shadow(0 0 13px rgba(110,231,183,.95)) brightness(1.22)!important}'
    + '#paneMicTest #tarteelRingWrap.nw-voice-burst{box-shadow:0 0 42px rgba(52,211,153,.42),0 10px 30px rgba(0,0,0,.5),inset 0 0 22px rgba(16,185,129,.24)!important}'
    + '#paneMicTest .nw-status-pill.err{border-color:rgba(239,68,68,.6)!important}'
    + '#paneMicTest .nw-status-pill.err .nw-status-top{color:#fca5a5!important}'
    + '#paneMicTest .nw-status-pill.err .nw-dot{background:#ef4444!important;box-shadow:0 0 8px rgba(239,68,68,.8)!important;animation:none!important}';

  function inject() {
    var st = document.getElementById('smartVoiceFxStyles');
    if (!st) {
      st = document.createElement('style');
      st.id = 'smartVoiceFxStyles';
      document.head.appendChild(st);
    }
    st.textContent = CSS;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', inject);
  else inject();

  var MSG = {
    notAllowed: { ku: 'ڕێگەی میکروفون ڕەتکرایەوە — لە ڕێکخستنەکانی وێبگەڕ چالاک بکە', ar: 'تم رفض الميكروفون — فعّله من إعدادات المتصفح', de: 'Mikrofon-Zugriff wurde abgelehnt – in den Browser-Einstellungen erlauben', en: 'Microphone access denied – allow it in browser settings' },
    network:    { ku: 'ئەم موتورە ئینتەرنێتی پێویستە — موتوری ناوخۆیی هەڵبژێرە', ar: 'هذا المحرك يحتاج إنترنت — اختر محركاً محلياً', de: 'Diese Engine braucht Internet – lokale Engine wählen', en: 'This engine needs internet – pick a local engine' },
    model:      { ku: 'مۆدێل دانەمەزراوە — لە مودالی موتۆرەکان دابگرە', ar: 'النموذج غير مثبّت — ثبّته من نافذة المحركات', de: 'Modell nicht installiert – im Engine-Dialog laden', en: 'Model not installed – install it in the engine dialog' },
    noSpeech:   { ku: 'دەنگ نەهاتە سەر — دووبارە هەوڵ بدە', ar: 'لم يُسمع صوت — حاول مجدداً', de: 'Keine Sprache erkannt – erneut versuchen', en: 'No speech detected – try again' },
    generic:    { ku: 'کێشە لە دەنگدا هەیە', ar: 'مشكلة في الصوت', de: 'Audio-Problem', en: 'Audio problem' }
  };

  var ring = null, ringLen = 615.75, errTimer = null, burstTimer = null, flashTimer = null;
  var isActive = false;
  var ACTIVE_MIN_PCT = 8;

  function ensureRing() {
    var el = document.getElementById('tarteelRingProgress');
    if (el && el !== ring) {
      ring = el;
      var r = parseFloat(ring.getAttribute('r')) || 98;
      ringLen = 2 * Math.PI * r;
      ring.style.strokeDasharray = String(ringLen.toFixed(2));
    }
    return ring;
  }

  function setRingRaw(pct) {
    var el = ensureRing();
    if (!el) return;
    var p = Math.max(0, Math.min(100, Number(pct) || 0));
    el.style.strokeDashoffset = String((ringLen * (1 - p / 100)).toFixed(2));
  }

  function setRingProgress(pct) {
    var p = Math.max(0, Math.min(100, Number(pct) || 0));
    if (!isActive && p <= 0) {
      setRingRaw(0);
      return;
    }
    var mapped = isActive ? (ACTIVE_MIN_PCT + (p / 100) * (100 - ACTIVE_MIN_PCT)) : p;
    setRingRaw(mapped);
  }

  function tintErr(on) {
    var pill = document.querySelector('#paneMicTest .nw-status-pill');
    if (pill) pill.classList.toggle('err', !!on);
  }

  function pulseBurst() {
    var bar = document.querySelector('#paneMicTest .nw-bottom-bar');
    var wrap = document.getElementById('tarteelRingWrap');
    if (bar) bar.classList.add('nw-voice-burst');
    if (wrap) wrap.classList.add('nw-voice-burst');
    if (burstTimer) clearTimeout(burstTimer);
    burstTimer = setTimeout(function () {
      if (bar) bar.classList.remove('nw-voice-burst');
      if (wrap) wrap.classList.remove('nw-voice-burst');
    }, 420);
  }

  window.SmartVoiceFX = {
    start: function () {
      isActive = true;
      document.body.classList.add('tarteel-fx-on');
      tintErr(false);
      setRingProgress(0);
    },
    stop: function () {
      isActive = false;
      document.body.classList.remove('tarteel-fx-on');
      tintErr(false);
      setRingRaw(0);
    },
    progress: function (pct) {
      setRingProgress(pct);
    },
    voiceBurst: function () {
      pulseBurst();
    },
    completeAyah: function () {
      setRingRaw(100);
      pulseBurst();
      var wrap = document.getElementById('tarteelRingWrap');
      if (wrap) wrap.classList.add('ayah-flash');
      if (flashTimer) clearTimeout(flashTimer);
      flashTimer = setTimeout(function () {
        if (wrap) wrap.classList.remove('ayah-flash');
        setRingProgress(0);
      }, 520);
    },
    error: function (code) {
      var key = MSG[code] ? code : (String(code).indexOf('not-allowed') >= 0 ? 'notAllowed'
        : String(code).indexOf('network') >= 0 ? 'network'
        : String(code).indexOf('model') >= 0 || String(code).indexOf('install') >= 0 ? 'model'
        : String(code).indexOf('no-speech') >= 0 ? 'noSpeech' : 'generic');
      tintErr(true);
      var pill = document.querySelector('#paneMicTest .nw-status-pill');
      if (pill) {
        var t = pill.querySelector('#tarteelTargetStatusText');
        if (t) t.textContent = msg(key);
      }
      if (errTimer) clearTimeout(errTimer);
      errTimer = setTimeout(function () { tintErr(false); }, 6000);
    },
    syncEngineDot: function () {}
  };

  function msg(key) {
    var L = window.currentAppLanguage || 'de';
    var m = MSG[key] || MSG.generic;
    return m[L] || m.de || m.en;
  }
})();
