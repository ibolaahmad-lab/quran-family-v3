/* smart_voice_fx.js — r109 FX for the redesigned Smart Recitation (ring + bottom bar). */
(function () {
  'use strict';

  var CSS = ''
    + 'body.tarteel-fx-on #tarteelEmeraldFab{box-shadow:0 0 0 4px rgba(16,185,129,.3),0 0 36px rgba(16,185,129,.6)!important;animation:nwFabBreath 1.8s ease-in-out infinite!important}'
    + '@keyframes nwFabBreath{50%{filter:brightness(1.22)}}'
    + 'body.tarteel-fx-on #paneMicTest .nw-deco-wave i{animation:nwWaveJiggle .9s ease-in-out infinite}'
    + 'body.tarteel-fx-on #paneMicTest .nw-deco-wave i:nth-child(2){animation-delay:.15s!important}'
    + 'body.tarteel-fx-on #paneMicTest .nw-deco-wave i:nth-child(3){animation-delay:.3s!important}'
    + 'body.tarteel-fx-on #paneMicTest .nw-deco-wave i:nth-child(4){animation-delay:.45s!important}'
    + '@keyframes nwWaveJiggle{0%,100%{height:6px}50%{height:14px}}'
    + '#paneMicTest .nw-status.err{border-color:rgba(239,68,68,.55)!important;color:#fca5a5!important}'
    + '#paneMicTest .nw-status.err .nw-dot{background:#ef4444!important;animation:none!important}';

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

  var ring = null, ringLen = 666, errTimer = null;

  function ensureRing() {
    if (ring && document.getElementById('tarteelRingProgress') === ring) return ring;
    ring = document.getElementById('tarteelRingProgress');
    if (ring) {
      var r = parseFloat(ring.getAttribute('r')) || 106;
      ringLen = 2 * Math.PI * r;
      ring.style.strokeDasharray = String(ringLen);
    }
    return ring;
  }

  function setRing(pct) {
    var el = ensureRing();
    if (!el) return;
    el.style.strokeDashoffset = String(ringLen * (1 - Math.max(0, Math.min(100, pct)) / 100));
  }

  function tintErr(on) {
    var bar = document.querySelector('#paneMicTest .nw-bottom');
    if (bar) bar.style.borderColor = on ? 'rgba(239,68,68,.55)' : '';
    var pill = document.querySelector('#paneMicTest .nw-status');
    if (pill) pill.classList.toggle('err', !!on);
  }

  window.SmartVoiceFX = {
    start: function () {
      document.body.classList.add('tarteel-fx-on');
      tintErr(false);
      setRing(0);
    },
    stop: function () {
      document.body.classList.remove('tarteel-fx-on');
      tintErr(false);
      setRing(0);
    },
    progress: function (pct) { setRing(pct); },
    error: function (code) {
      var key = MSG[code] ? code : (String(code).indexOf('not-allowed') >= 0 ? 'notAllowed'
        : String(code).indexOf('network') >= 0 ? 'network'
        : String(code).indexOf('model') >= 0 || String(code).indexOf('install') >= 0 ? 'model'
        : String(code).indexOf('no-speech') >= 0 ? 'noSpeech' : 'generic');
      tintErr(true);
      var pill = document.querySelector('#paneMicTest .nw-status');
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
    var L = window.currentAppLanguage || 'ku';
    var m = MSG[key] || MSG.generic;
    return m[L] || m.de || m.en;
  }
})();
