/* QkHub — tafsir section per DECISIONS.md spec (r64).
   Minimal home: chip row + ayah + inline simple tafsir; morph corner player
   (tap=play, up=arc menu, left=ayah dial, paused=★✦↻ minis); pen nib popover;
   surah/word sheet; standalone readers for detailed tafsirs; layer stack with
   Android-back support; download ledger (single source of truth). */
(function () {
  'use strict';

  /* ---------- i18n ---------- */
  function uiLang() { return window.currentAppLanguage || localStorage.getItem('quran_app_language') || 'ku'; }
  function T(ku, de, en, ar) {
    var l = uiLang();
    if (l === 'ar') return ar;
    if (l === 'de') return de;
    if (l === 'en') return en;
    return ku;
  }
  function isRTL() { var l = uiLang(); return !(l === 'de' || l === 'en'); }
  function nd(v) {
    var out = String(v == null ? '' : v);
    if (uiLang() === 'de' || uiLang() === 'en') return out;
    var map = ['\u0660','\u0661','\u0662','\u0663','\u0664','\u0665','\u0666','\u0667','\u0668','\u0669'];
    return out.replace(/[0-9]/g, function (d) { return map[+d]; });
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

  /* ---------- model ---------- */
  var DETAIL = { nami: 1, ar_ruh: 1, ar_mawahib: 1, ar_ibnkathir: 1, ar_qurtubi: 1 };
  var SRC_META = {
    ar_jalalayn: { n: 'تفسير الجلالين', l: 'ar' }, ar_ibnkathir: { n: 'تفسير ابن كثير', l: 'ar' },
    ar_qurtubi: { n: 'تفسير القرطبي', l: 'ar' }, ar_ruh: { n: 'روح المعانی', l: 'ar' },
    ar_muyassar: { n: 'التفسير الميسر', l: 'ar' }, ar_mawahib: { n: 'مواهب الرحمن', l: 'ar' },
    nami: { n: 'تەفسیری نامی', l: 'ku' }, asan_pukhta: { n: 'تەفسیری ئاسان و پوختە', l: 'ku' },
    rebar: { n: 'تەفسیری ڕێبەر', l: 'ku' }, fa_ibnkathir: { n: 'تفسیر ابن‌كثير (فارسی)', l: 'fa' },
    fa_jalalayn: { n: 'تفسیر جلالین (فارسی)', l: 'fa' }, bubenheim: { n: 'Bubenheim & Elyas', l: 'de' },
    zaidan: { n: 'Amir Zaidan', l: 'de' }, aburida: { n: 'Abu Rida', l: 'de' }
  };
  function avail(id) {
    switch (id) {
      case 'nami': return !!(window.NAMI_TAFSIR_TEXT);
      case 'ar_ruh': return true;
      case 'ar_mawahib': return !!(window.MAWAHIB_TAFSIR);
      case 'asan_pukhta': return !!(window.KURDISH_TAFSIR_DATA);
      case 'rebar': return false; /* no standalone rebar data yet → "بەم زووانە" */
      case 'bubenheim': case 'zaidan': case 'aburida': return !!(window.AUTHENTIC_GERMAN_TAFSIR_DATA || window.AUTHENTIC_TAFSIR_DB);
      case 'ar_muyassar': return !!(window.AUTHENTIC_TAFSIR_DB);
      case 'ar_ibnkathir': return !!(window.TAFSIR_IBN_KATHIR);
      default: return false;
    }
  }
  /* ledger — single source of truth */
  var LEDGER_KEY = 'quran_v3_tafsir_ledger';
  function ledger() { try { return JSON.parse(localStorage.getItem(LEDGER_KEY) || '{}'); } catch (e) { return {}; } }
  function status(id) { var L = ledger(); if (L[id] && L[id].st === 'ok') return 'ok'; return avail(id) ? 'ok' : 'soon'; }
  window.QkLedger = { get: status, all: function () { var o = {}; Object.keys(SRC_META).forEach(function (id) { o[id] = status(id); }); return o; } };

  function st() { return window.state || {}; }
  function surah() { return parseInt(st().tafsirSurah, 10) || 1; }
  function ayah() { return parseInt(st().tafsirAyah, 10) || 1; }
  function edition() { return st().tafsirEdition || 'none'; }
  function srcName(id) { return (SRC_META[id] && SRC_META[id].n) || T('تەفسیر', 'Tafsir', 'Tafsir', 'تفسير'); }

  function surahList() { return (typeof ALL_114_SURAHS !== 'undefined') ? ALL_114_SURAHS : (window.ALL_114_SURAHS || []); }
  function surahName(s) {
    var m = null, L = surahList();
    for (var i = 0; i < L.length; i++) if (L[i].id === s) { m = L[i]; break; }
    if (!m) return '';
    return 'سُورَةُ ' + (m.arabic || m.name); /* surah names stay in Arabic (user r68) */
  }
  function verses(s) { return (typeof getVersesForSurah === 'function') ? (getVersesForSurah(s) || []) : []; }
  function verseAt(s, a) { var v = verses(s); for (var i = 0; i < v.length; i++) if (v[i].num === a) return v[i]; return v[0] || { num: a, ar: '' }; }

  /* simple-source text */
  async function simpleText(id, s, a) {
    try {
      if (id === 'asan_pukhta' || id === 'rebar') {
        var K = window.KURDISH_TAFSIR_DATA || {};
        return (K[String(s)] && K[String(s)][String(a)]) || null;
      }
      if (id === 'ar_muyassar') {
        var D = window.AUTHENTIC_TAFSIR_DB || {};
        var e = D[s + ':' + a];
        return e ? (e.m || e.z || null) : null;
      }
      if (id === 'bubenheim' || id === 'zaidan' || id === 'aburida') {
        var G = window.AUTHENTIC_GERMAN_TAFSIR_DATA || {};
        var list = G[String(s)] || [];
        for (var i = 0; i < list.length; i++) {
          var it = list[i], num = it.num != null ? it.num : (it.a != null ? it.a : i + 1);
          if (num === a) return it.de || it.t || it.text || (typeof it === 'string' ? it : null);
        }
        var D2 = window.AUTHENTIC_TAFSIR_DB || {};
        var e2 = D2[s + ':' + a];
        return e2 ? e2.z : null;
      }
    } catch (e) {}
    return null;
  }
  /* detailed preview text (first part) */
  async function detailPreview(id, s, a) {
    if (id === 'nami') {
      var d = (window.NAMI_TAFSIR_TEXT || {})[String(s)] || {};
      var e = d[String(a)];
      return e ? (e.t || '') : '';
    }
    if (id === 'ar_ruh') {
      if (!window.RUH_CACHE || !window.RUH_CACHE[String(s)]) { if (typeof window.loadRuhSurah === 'function') { try { await window.loadRuhSurah(s); } catch (e) {} } }
      if (typeof window.ruhResolveText === 'function') { try { return window.ruhResolveText(s, a) || ''; } catch (e) {} }
      var r = (window.RUH_CACHE || {})[String(s)] || {};
      var en = r[String(a)];
      return (en && en.t) || '';
    }
    return '';
  }

  /* ---------- font prefs ---------- */
  var FONT_KEY = 'quran_v3_font_prefs';
  function fontPref() { try { return JSON.parse(localStorage.getItem(FONT_KEY) || '{}'); } catch (e) { return {}; } }
  function saveFont(p) { localStorage.setItem(FONT_KEY, JSON.stringify(p)); applyFont(p); }
  var FACES = {
    naskh: '"KFGQPC Uthman Taha Naskh","Amiri","Scheherazade New",serif',
    qellami: '"Amiri","Scheherazade New",serif',
    kurdish: '"Kurdish Font","Kurdish Harmattan","Noto Kufi Arabic",sans-serif'
  };
  var LHS = { low: 1.7, mid: 2.05, high: 2.4 };
  function applyFont(p) {
    p = p || fontPref();
    var size = p.size || 18, face = FACES[p.face || 'naskh'], lh = LHS[p.lh || 'mid'];
    document.querySelectorAll('.qkHub,.qkReaderBody,.qkRbody').forEach(function (el) {
      el.style.setProperty('--qkf-size', size + 'px');
      el.style.setProperty('--qkf-face', face);
      el.style.setProperty('--qkf-lh', String(lh));
    });
  }

  /* ---------- bookmarks ---------- */
  var BM_KEY = 'quran_v3_tafsir_bookmarks';
  function bms() { try { return JSON.parse(localStorage.getItem(BM_KEY) || '[]'); } catch (e) { return []; } }
  function addBm(s, a, src) {
    var L = bms(), k = s + ':' + a;
    for (var i = 0; i < L.length; i++) if (L[i].k === k && L[i].src === src) { L.splice(i, 1); localStorage.setItem(BM_KEY, JSON.stringify(L)); toast(T('نیشانە لابرا', 'Marker entfernt', 'Mark removed', 'حُذف الوصف')); return; }
    L.push({ k: k, s: s, a: a, src: src, t: Date.now() });
    localStorage.setItem(BM_KEY, JSON.stringify(L));
    toast(T('★ ئەم ئایەتە نیشانکرا', '★ Vers markiert', '★ Ayah marked', '★ تم حفظ الآية'));
  }
  function toast(msg) { if (typeof window.showToast === 'function') { window.showToast(msg); return; } }

  /* ---------- layer stack (back navigation) ---------- */
  var stack = [];
  var skipPop = 0; /* manual close() already consumed its own history entry */
  var QkL = window.QkL = {
    push: function (node, closeFn) {
      node.__qkClose = closeFn || function () { node.remove(); };
      stack.push(node);
      var doPush = function () { try { history.pushState({ qkLayer: stack.length }, ''); } catch (e) {} };
      if (skipPop > 0) { setTimeout(doPush, 120); /* let a pending back() traversal settle first */ }
      else doPush();
    },
    closeTop: function (popHistory) {
      var n = stack.pop();
      if (!n) return false;
      try { n.__qkClose(); } catch (e) { n.remove(); }
      if (popHistory) { skipPop++; try { history.back(); } catch (e) {} }
      return true;
    },
    close: function (node) {
      var i = stack.indexOf(node);
      if (i < 0) return; /* already closed (re-entrant call) */
      stack.splice(i, 1);
      try { node.__qkClose(); } catch (e) { node.remove(); }
      skipPop++; /* the popstate caused by this back() must NOT close another layer */
      try { history.back(); } catch (e) {}
    },
    depth: function () { return stack.length; }
  };
  window.addEventListener('popstate', function () {
    if (skipPop > 0) { skipPop--; return; }
    QkL.closeTop(false);
  });

  /* ---------- CSS ---------- */
  var CSS = [
    '.qkHub{direction:inherit;padding:32px 4px 236px;position:relative}',
    '.qkHub:before{content:"";position:absolute;left:50%;top:-70px;width:min(620px,130%);height:380px;transform:translateX(-50%);background:radial-gradient(58% 58% at 50% 42%,rgba(212,175,55,.17),rgba(212,175,55,0) 72%);pointer-events:none}',
    '.qkDiv{display:flex;align-items:center;justify-content:center;gap:11px;margin:18px 10px 15px;pointer-events:none}',
    '.qkDiv i{height:1px;flex:1;max-width:118px;background:linear-gradient(90deg,transparent,rgba(212,175,55,.6))}',
    '.qkDiv i:last-child{background:linear-gradient(270deg,transparent,rgba(212,175,55,.6))}',
    '.qkDiv span{color:#d9b45c;font-size:.95rem;letter-spacing:3px;text-shadow:0 0 14px rgba(212,175,55,.5)}',
    '.qkPenFloat{position:absolute;inset-block-start:0;inset-inline-end:2px;width:36px;height:36px;border-radius:50%;border:1px solid rgba(212,175,55,.32);background:rgba(212,175,55,.08);color:#f2d489;display:flex;align-items:center;justify-content:center;cursor:pointer;opacity:.9;z-index:3;box-shadow:0 4px 14px rgba(0,0,0,.32),0 0 14px rgba(212,175,55,.16)}',
    '.qkHubWrap{position:relative}',
    '.qkChips{display:flex;align-items:center;gap:6px;margin:0 0 10px;flex-wrap:nowrap}',
    '.qkChip{display:inline-flex;align-items:center;gap:6px;padding:8px 11px;border-radius:12px;border:1px solid rgba(34,211,238,.35);background:linear-gradient(135deg,rgba(34,211,238,.14),rgba(34,211,238,.04));color:#a5f3fc;font-weight:800;font-size:.78rem;font-family:inherit;cursor:pointer;min-width:0}',
    '.qkChip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.qkChip.gold{border-color:rgba(212,175,55,.45);background:rgba(212,175,55,.1);color:#fde68a}',
    '.qkChip.exit{border-color:rgba(248,113,113,.32);background:rgba(248,113,113,.08);color:#fca5a5;width:34px;justify-content:center;padding:8px 0}',
    '.qkPen{width:38px;height:38px;flex:0 0 auto;border-radius:12px;border:1px solid rgba(212,175,55,.5);background:linear-gradient(150deg,rgba(212,175,55,.18),rgba(212,175,55,.04));display:flex;align-items:center;justify-content:center;cursor:pointer;margin-inline-start:auto;box-shadow:0 0 12px rgba(212,175,55,.18)}',
    '.qkAyah{font-family:var(--qkf-face,"KFGQPC Uthman Taha Naskh","Amiri","Scheherazade New",serif);font-size:calc(var(--qkf-size,18px) + 15px);line-height:2.35;color:#f8e7b0;text-align:center;direction:rtl;overflow:hidden;position:relative;cursor:pointer;padding:10px 6px 4px;text-shadow:0 2px 0 rgba(0,0,0,.32),0 0 34px rgba(250,204,21,.34)}',
    '.qkAyah.clamp{max-height:5.1em}',
    '.qkExp{display:inline-flex;align-items:center;gap:6px;margin:10px 4px 0;font-size:.8rem;font-weight:800;color:#dcb964;background:transparent;border:0;padding:4px 2px;cursor:pointer;font-family:inherit;letter-spacing:.2px;transition:color .15s}',
    '.qkExp:hover{color:#fde68a}',
    '.qkHub button,.qkHub .qkRes,.qkSrow,.qkTab,.qkPill,.tsh-row{touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
    '.qkExp:before{content:"";width:7px;height:7px;transform:rotate(45deg);background:rgba(212,175,55,.6);border-radius:1px}',
    '.qkExp.gold{color:#f0d283}',
    '.qkTf,.qkHub{font-variant-numeric:tabular-nums}.qkTf{font-family:var(--qkf-face,"Amiri",serif);font-size:var(--qkf-size,18px);line-height:var(--qkf-lh,2.2);color:#c9d5e4;text-align:start;margin-top:2px;overflow:hidden;position:relative;padding:0 4px}',
    '.qkTf.clamp{max-height:10.4em}',
    '.qkTf p{margin:0 0 .85em;text-align:justify;text-justify:inter-word}',
    '.qkTf p:first-child{color:#dde7f2}',
    '.qkNote{margin-top:12px;font-size:.82rem;color:#9fb2c6;background:rgba(148,163,184,.06);border:1px dashed rgba(212,175,55,.28);border-radius:14px;padding:13px 15px;line-height:1.9}',
    '.qkScrim{position:fixed;inset:0;z-index:13700;background:rgba(4,8,14,.6);backdrop-filter:blur(5px);display:flex;align-items:flex-end;justify-content:center}',
    '.qkCard{width:100%;max-width:520px;background:linear-gradient(170deg,#0e1a26,#070d14);border:1px solid rgba(120,200,230,.2);border-radius:22px 22px 0 0;box-shadow:0 -18px 50px rgba(0,0,0,.7);max-height:88vh;display:flex;flex-direction:column}',
    '.qkHd{display:flex;align-items:center;gap:8px;padding:12px 14px 8px}',
    '.qkHd b{flex:1;min-width:0;font-size:.9rem;color:#eaf6ff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.qkX{width:32px;height:32px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#9fb2c6;cursor:pointer;font-size:.85rem}',
    '.qkBack{margin:0 12px 12px;min-height:46px;border-radius:14px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.05);color:#e2e8f0;font-family:inherit;font-size:.86rem;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px}',
    '.qkTabs{display:flex;gap:6px;padding:0 12px 8px}',
    '.qkTab{font-size:.72rem;font-weight:800;padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#a9bacd;cursor:pointer;font-family:inherit}',
    '.qkTab.on{background:linear-gradient(135deg,#22d3ee,#0891b2);color:#04141b;border-color:#67e8f9}',
    '.qkSrch{margin:0 12px 8px;display:flex;align-items:center;gap:7px;border:1px solid rgba(255,255,255,.15);border-radius:12px;padding:9px 11px;background:rgba(0,0,0,.35)}',
    '.qkSrch input{flex:1;min-width:0;background:transparent;border:0;outline:0;color:#eaf6ff;font-family:inherit;font-size:.86rem}',
    '.qkBody{flex:1;overflow:auto;padding:0 4px 8px}',
    '.qkSrow{width:100%;display:flex;align-items:center;gap:10px;padding:9px 13px;border-bottom:1px solid rgba(255,255,255,.05);background:transparent;color:#e2e8f0;font-family:inherit;cursor:pointer;text-align:inherit;border-inline:0;border-top:0}',
    '.qkMed{width:32px;height:32px;flex:0 0 auto;display:grid;place-items:center;font-size:.62rem;font-weight:900;color:#fde68a;background:radial-gradient(circle at 35% 30%,rgba(212,175,55,.28),rgba(212,175,55,.05));border:1px solid rgba(212,175,55,.5);transform:rotate(45deg);border-radius:8px}',
    '.qkMed span{transform:rotate(-45deg)}',
    '.qkSrow b{font-family:"Amiri",serif;font-size:1.02rem;color:#f1e7c8}',
    '.qkSrow s{text-decoration:none;margin-inline-start:auto;font-size:.64rem;color:#7f92a8;white-space:nowrap}',
    '.qkRes{display:block;width:100%;text-align:inherit;padding:9px 13px;border-bottom:1px solid rgba(255,255,255,.05);background:transparent;border-inline:0;border-top:0;cursor:pointer;font-family:inherit}',
    '.qkRes b{display:block;font-size:.72rem;color:#a5f3fc;margin-bottom:3px}',
    '.qkRes p{margin:0;font-family:"Amiri",serif;font-size:.92rem;line-height:1.9;color:#cbd8e6}',
    '.qkRes mark{background:rgba(212,175,55,.3);color:#fff;border-radius:3px;padding:0 2px}',
    /* pen popover */
    '.qkPenCard{width:min(320px,92vw);margin:auto auto 12%;background:linear-gradient(170deg,rgba(16,26,38,.99),rgba(8,13,20,.99));border:1px solid rgba(212,175,55,.45);border-radius:18px;box-shadow:0 18px 44px rgba(0,0,0,.75);padding:13px 14px}',
    '.qkPenCard h4{margin:0 0 10px;font-size:.82rem;color:#fde68a;display:flex;align-items:center;gap:7px}',
    '.qkPenT{font-size:.66rem;color:#7f92a8;margin:9px 0 5px}',
    '.qkPills{display:flex;gap:6px}',
    '.qkPill{flex:1;text-align:center;font-size:.78rem;font-weight:800;color:#cbd8e6;border:1px solid rgba(255,255,255,.12);border-radius:10px;padding:8px 2px;background:rgba(255,255,255,.04);cursor:pointer;font-family:inherit}',
    '.qkPill.on{border-color:rgba(212,175,55,.7);color:#fde68a;background:rgba(212,175,55,.1)}',
    /* morph player */
    '.qkPl{position:fixed;right:14px;bottom:14px;width:58px;height:58px;z-index:8300;transition:transform .3s cubic-bezier(.2,.9,.3,1.15);touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}',
    '.qkPl *{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}',
    '.qkPl button{-webkit-tap-highlight-color:transparent}',
    'body:not(.qkPlIdle) .qkCore{transition:transform .2s cubic-bezier(.2,.9,.3,1.2)}',
    'body.qkPlUp .qkCore{transform:scale(1.35)}',
    '.qkArcw{position:absolute;left:50%;top:50%;width:0;height:0}',
    'body.qkPlDial .qkArcw:before{content:"";position:absolute;left:0;top:0;width:560px;height:560px;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(3,8,15,.82),rgba(3,8,15,.5) 42%,rgba(3,8,15,0) 70%);pointer-events:none;z-index:-1}',
    'body.qkPlDial #qkHub{filter:brightness(.5) saturate(.72);transition:filter .28s ease}',
    'body.qkPlUp #qkHub{filter:brightness(.62) saturate(.85);transition:filter .28s ease}',
    '.qkBub{position:absolute;left:0;top:0;width:68px;display:flex;flex-direction:column;align-items:center;gap:3px;opacity:0;transition:opacity .18s ease;pointer-events:none;transform:translate(-50%,-50%) translate(var(--ox),var(--oy))}',
    'body.qkPlUp .qkBub{opacity:1;pointer-events:auto}',
    '.qkBub .o{width:62px;height:62px;border-radius:50%;display:grid;place-items:center;position:relative;background:radial-gradient(circle at 32% 26%,rgba(255,255,255,.32),rgba(255,255,255,.06) 42%,rgba(6,12,20,.94) 76%);border:1px solid rgba(255,255,255,.26);box-shadow:0 0 0 4px rgba(255,255,255,.05),0 10px 22px rgba(0,0,0,.62),0 0 22px var(--g),inset 0 -5px 12px rgba(0,0,0,.4);cursor:pointer;transform:scale(.4);transition:transform .22s cubic-bezier(.2,.9,.3,1.25)}',
    'body.qkPlUp .qkBub .o{transform:scale(1)}',
    '.qkCore{position:absolute;inset:0;border-radius:50%;border:0;padding:0;background:radial-gradient(circle at 34% 27%,#7ef2e2,#14879f 58%,#0a4f66 100%);color:#04121a;display:grid;place-items:center;cursor:pointer;box-shadow:0 12px 28px rgba(0,0,0,.55),0 0 0 1.5px rgba(150,235,225,.35),0 0 34px rgba(34,211,238,.45),inset 0 -7px 16px rgba(2,30,42,.5),inset 0 7px 14px rgba(255,255,255,.32);font-size:1.22rem}',
    '.qkCore:after{content:"";position:absolute;inset:-8px;border-radius:50%;border:1.5px dashed rgba(212,175,55,.42);pointer-events:none;animation:qkSpin 22s linear infinite}',
    '@keyframes qkSpin{to{transform:rotate(360deg)}}',
    '.qkCore svg.arc{position:absolute;inset:-7px;width:calc(100% + 14px);height:calc(100% + 14px);transform:rotate(-90deg)}',
    '.qkCore .bg{fill:none;stroke:rgba(255,255,255,.12);stroke-width:3}',
    '.qkCore .pg{fill:none;stroke:#ffd75e;stroke-width:3.2;stroke-linecap:round;stroke-dasharray:157;stroke-dashoffset:157;transition:stroke-dashoffset .3s linear}',
    'body.qkPlaying .qkCore{animation:qkBreathe 2.2s ease-in-out infinite}',
    '@keyframes qkBreathe{0%,100%{box-shadow:0 12px 28px rgba(0,0,0,.55),0 0 0 1.5px rgba(150,235,225,.35),0 0 30px rgba(34,211,238,.42),inset 0 -7px 16px rgba(2,30,42,.5),inset 0 7px 14px rgba(255,255,255,.32),0 0 0 0 rgba(126,242,226,.35)}50%{box-shadow:0 12px 28px rgba(0,0,0,.55),0 0 0 1.5px rgba(150,235,225,.5),0 0 48px rgba(34,211,238,.72),inset 0 -7px 16px rgba(2,30,42,.5),inset 0 7px 14px rgba(255,255,255,.32),0 0 0 18px rgba(126,242,226,0)}}',
    'body.qkAyahDone .qkCore .pg{stroke:#facc15;stroke-dashoffset:0}',
    'body.qkAyahDone .qkCore{animation:qkBurst .95s ease-out 1}',
    '@keyframes qkBurst{0%{box-shadow:0 12px 28px rgba(0,0,0,.55),0 0 0 1.5px rgba(150,235,225,.35),0 0 0 0 rgba(250,204,21,.8),inset 0 -7px 16px rgba(2,30,42,.5),inset 0 7px 14px rgba(255,255,255,.32)}60%{box-shadow:0 12px 28px rgba(0,0,0,.55),0 0 0 1.5px rgba(150,235,225,.35),0 0 46px 22px rgba(250,204,21,.13),inset 0 -7px 16px rgba(2,30,42,.5),inset 0 7px 14px rgba(255,255,255,.32)}100%{box-shadow:0 12px 28px rgba(0,0,0,.55),0 0 0 1.5px rgba(150,235,225,.35),0 0 30px rgba(34,211,238,.42),inset 0 -7px 16px rgba(2,30,42,.5),inset 0 7px 14px rgba(255,255,255,.32)}}',
    '.qkSp{position:absolute;left:50%;top:50%;width:4px;height:4px;border-radius:50%;background:#fde68a;box-shadow:0 0 8px #facc15;opacity:0}',
    'body.qkPlaying .qkSp{animation:qkRise 2.2s ease-in infinite}',
    '@keyframes qkRise{0%{transform:translate(-50%,-50%) rotate(var(--r)) translateY(-24px) scale(.4);opacity:0}15%{opacity:1}100%{transform:translate(-50%,-50%) rotate(var(--r)) translateY(-58px) scale(.9);opacity:0}}',
    'body.qkAyahDone .qkSp{animation:qkSpark .85s ease-out 1}',
    '@keyframes qkSpark{0%{transform:translate(-50%,-50%) rotate(var(--r)) translateY(-20px) scale(1.3);opacity:1}100%{transform:translate(-50%,-50%) rotate(var(--r)) translateY(-72px) scale(.5);opacity:0}}',
    '.qkBub .o:before{content:"";position:absolute;inset:4px;border-radius:50%;border:1px solid var(--c)}',
    '.qkBub s{text-decoration:none;font-size:.64rem;font-weight:800;color:#e2ecf7;background:rgba(6,12,20,.85);border:1px solid rgba(255,255,255,.14);border-radius:9px;padding:3px 9px}',
    '.qkB1{--c:#6ee7b7;--g:rgba(52,211,153,.35)}',
    '.qkB2{--c:#c4b5fd;--g:rgba(167,139,250,.4)}',
    '.qkB3{--c:#fde68a;--g:rgba(250,204,21,.35)}',
    '.qkPl .bb1{--ox:0px;--oy:-122px}',
    '.qkPl .bb2{--ox:-86px;--oy:-86px}',
    '.qkPl .bb3{--ox:-122px;--oy:0px}',
    '.qkMini{position:absolute;left:0;top:0;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-size:.8rem;font-weight:900;background:radial-gradient(circle at 35% 28%,rgba(255,255,255,.2),rgba(10,18,28,.97) 62%);border:1.5px solid var(--c);color:var(--c);box-shadow:0 0 14px var(--g),0 8px 18px rgba(0,0,0,.55);cursor:pointer;opacity:0;transform:translate(-50%,-50%) translate(var(--ox),var(--oy)) scale(.3);transition:opacity .18s,transform .18s;pointer-events:none}',
    'body.qkPlPaused .qkMini,body.qkPlaying .qkMini{opacity:1;transform:translate(-50%,-50%) translate(var(--ox),var(--oy)) scale(1);pointer-events:auto}',
    '.qkPl .mm1{--c:#fde68a;--g:rgba(250,204,21,.3);--ox:8px;--oy:-56px}',
    '.qkPl .mm2{--c:#c4b5fd;--g:rgba(167,139,250,.35);--ox:-40px;--oy:-40px}',
    '.qkPl .mm3{--c:#a5f3fc;--g:rgba(34,211,238,.3);--ox:-56px;--oy:8px}',
    /* ayah dial */
    '.qkDial{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}',
    '.qkDn{position:absolute;font-size:1.06rem;font-weight:900;color:#a9bdd2;transform:translate(-50%,-50%);transition:color .15s;white-space:nowrap;text-shadow:0 2px 8px rgba(0,0,0,.9)}',
    '.qkDn.on{color:#04121a;background:radial-gradient(circle at 35% 30%,#ffe9a8,#c8862a 82%);border-radius:50%;width:56px;height:56px;display:grid;place-items:center;font-size:1.12rem;box-shadow:0 0 26px rgba(250,204,21,.66),0 6px 16px rgba(0,0,0,.5)}',
    'body.qkPlDial .qkDial{pointer-events:auto}',
    'body.qkPlDial .qkMini,body.qkPlDial .qkBub{opacity:0!important;pointer-events:none!important}',
    /* reader overlay */
    '.qkReader{position:fixed;inset:0;z-index:13300;background:linear-gradient(170deg,#0b1420,#050a12);display:flex;flex-direction:column}',
    '.qkReaderHd{display:flex;align-items:center;gap:6px;padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.08);flex-wrap:nowrap}',
    '.qkReaderBody{flex:1;min-height:0;overflow:auto;padding:10px 12px;font-family:var(--qkf-face,"Amiri",serif);font-size:var(--qkf-size,18px);line-height:var(--qkf-lh,2.05);color:#e6eef7}',
    '.qkReaderBody p{margin:0 0 .8em}',
    '.qkReaderBody .qkHead{color:#fde68a;font-weight:900;text-align:center;font-size:1.15em;margin-bottom:.7em}',
    '.qkReaderFt{display:flex;align-items:center;gap:8px;padding:10px 12px;border-top:1px solid rgba(255,255,255,.08)}',
    '.qkNav{border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#e2e8f0;border-radius:11px;padding:9px 15px;font-weight:800;font-size:.78rem;cursor:pointer;font-family:inherit}',
    '.qkPos{flex:1;text-align:center;font-size:.78rem;font-weight:900;color:#fde68a}',
    /* nami PDF book reader (item 18) */
    '.qkPdf{position:fixed;inset:0;z-index:13500;background:linear-gradient(170deg,#0b1420,#050a12);display:flex;flex-direction:column;direction:rtl}',
    '.qkPdfHd{display:flex;align-items:center;gap:5px;padding:10px 12px 6px}',
    '.qkPaper{margin:0 14px;flex:1;min-height:0;position:relative;border-radius:10px;overflow:hidden;background:linear-gradient(170deg,#f4ecd8,#e7d9b4);box-shadow:0 10px 30px rgba(0,0,0,.6),inset 0 0 0 1px rgba(120,90,20,.25);display:flex;align-items:center;justify-content:center;touch-action:none}',
    '.qkPaper:before{content:"";position:absolute;inset:8px;border:1.5px solid rgba(120,80,10,.4);border-radius:6px;pointer-events:none;z-index:2}',
    '.qkPaper:after{content:"";position:absolute;inset:13px;border:.5px solid rgba(120,80,10,.3);pointer-events:none;z-index:2}',
    '.qkPaper canvas{max-width:100%;max-height:100%;object-fit:contain;cursor:zoom-in}',
    '.qkPaper.zoomed{align-items:flex-start;justify-content:flex-start;overflow:auto;cursor:zoom-out}',
    '.qkPaper.zoomed canvas{max-width:none;max-height:none;width:200%;cursor:grab}',
    '.qkPdfMsg{position:absolute;inset:auto 24px 24px;text-align:center;z-index:3;font-size:.7rem;font-weight:800;color:#7a4d0d;background:rgba(244,236,216,.92);border:1px solid rgba(120,80,10,.35);border-radius:10px;padding:8px 10px}',
    '.qkPdfFt{display:flex;align-items:center;gap:8px;padding:10px 12px 4px}',
    '.qkPdfHint{padding:0 12px 10px;font-size:.62rem;color:#8fa3b8;text-align:center}',
    '.qkChip.gold{border-color:rgba(212,175,55,.45);background:rgba(212,175,55,.1);color:#fde68a}'
  ].join('');

  /* icons (vector) */
  var IC = {
    surah: '<svg viewBox="0 0 40 40" style="width:30px;height:30px"><path d="M8 30l24 6M32 30L8 36" stroke="#8b5a2b" stroke-width="3" stroke-linecap="round"/><path d="M20 12c-3.6-2.6-8.4-3.1-12-2.4v15c3.6-.7 8.4-.2 12 2.4 3.6-2.6 8.4-3.1 12-2.4v-15c-3.6-.7-8.4-.2-12 2.4z" fill="#166534"/><path d="M20 10.6C16.4 8 11.6 7.5 8 8.2v15c3.6-.7 8.4-.2 12 2.4 3.6-2.6 8.4-3.1 12-2.4v-15c-3.6-.7-8.4-.2-12 2.4z" fill="#f5f0dc"/><path d="M20 10.6v15" stroke="#166534" stroke-width="1.4"/><path d="M10.5 11.5c2.6-.4 5.6-.1 7.8 1.2M21.7 12.7c2.2-1.3 5.2-1.6 7.8-1.2" stroke="#1c7a45" stroke-width="1" fill="none"/><path d="M10.5 15.5c2.6-.4 5.6-.1 7.8 1.2M21.7 16.7c2.2-1.3 5.2-1.6 7.8-1.2" stroke="#c9b45e" stroke-width=".8" fill="none" opacity=".8"/><circle cx="20" cy="5.6" r="1.7" fill="#fde68a"/><path d="M20 2.6a3 3 0 1 0 2.2 5 3.6 3.6 0 1 1-2.2-5z" fill="#fde68a"/></svg>',
    tafsir: '<svg viewBox="0 0 40 40" style="width:26px;height:26px"><path d="M20 11c-3.4-2.4-8-2.9-11.4-2.2v14.6c3.4-.7 8-.2 11.4 2.2 3.4-2.4 8-2.9 11.4-2.2V8.8C28 8.1 23.4 8.6 20 11z" fill="#e9d8a6"/><path d="M20 11v14.6" stroke="#7c5c1e" stroke-width="1.2"/><path d="m20 4 1.2 2.6L24 7.4l-2 1.9.5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-1.9 2.8-.8z" fill="#fde68a"/></svg>',
    qari: '<svg viewBox="0 0 24 24" style="width:22px;height:22px"><path fill="#fde68a" d="M12 14a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 1 0-7 0v5A3.5 3.5 0 0 0 12 14zm6-3.5a6 6 0 0 1-12 0H4a8 8 0 0 0 7 7.95V21h2v-2.55A8 8 0 0 0 20 10.5z"/></svg>',
    pen: '<svg viewBox="0 0 24 24" style="width:19px;height:19px"><path fill="#fde68a" d="M3 21l1.2-4.2L15.5 5.9a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L7.8 20 3 21zm11-13.2L5.4 16.4l-.7 2.4 2.4-.7L17.8 8.5l-1.4-1.4-1.4.7zM18.3 6.7l.8-.8-1.8-1.8-.8.8 1.8 1.8z"/></svg>'
  };

  /* ---------- repeat ---------- */
  var REP = ['once', 'x3', 'seq', 'surah'];
  var REP_LABEL = { once: '١×', x3: '٣×', seq: '⇶', surah: '📖' };
  function repMode() { return st().qkRep || 'once'; }
  function repNext() {
    var m = REP[(REP.indexOf(repMode()) + 1) % REP.length];
    st().qkRep = m;
    var b = document.querySelector('.qkMini.mm3');
    if (b) b.innerHTML = REP_LABEL[m];
    toast(T('دووبارە: ' + m, 'Wiederholung: ' + m, 'Repeat: ' + m, 'التكرار: ' + m));
  }

  /* ---------- hub render ---------- */
  var lastKey = '';
  async function renderHub() {
    var pane = document.getElementById('paneTafsir');
    if (!pane) return;
    ensureCSS();
    var box = pane.querySelector('#qkHub');
    if (!box) {
      box = document.createElement('div');
      box.id = 'qkHub';
      box.className = 'qkHub';
      var old = document.getElementById('tafsirCardsContainer');
      if (old) old.style.display = 'none';
      var tb = pane.querySelector('.neo3d-unified-toolbar');
      if (tb) tb.style.display = 'none';
      pane.appendChild(box);
    }
    applyFont();
    mountPlayer();
    document.body.classList.add('qkHubOn');
    await paint();
  }

  async function paint() {
    var box = document.getElementById('qkHub');
    if (!box) return;
    var s = surah(), a = ayah(), ed = edition();
    var v = verseAt(s, a);
    var srcLbl = ed === 'none' ? T('هەڵبژاردنی تەفسیر', 'Tafsir wählen', 'Choose tafsir', 'اختر التفسير') : srcName(ed);
    box.innerHTML = ''
      + '<div class="qkHubWrap">'
      + '<button type="button" class="qkPenFloat" id="qkPenBtn" title="' + T('قەڵەم', 'Schrift', 'Font', 'القلم') + '">' + IC.pen + '</button>'
      + '</div>'
      + '<div class="qkAyah clamp" id="qkAyah">﴿ ' + esc(v.ar || '') + ' ﴾</div>'
      + '<button type="button" class="qkExp" id="qkExpAyah">▾ ' + T('نمایش کامل ئایەت', 'Vers vollständig', 'Full ayah', 'عرض الآية كاملة') + '</button>'
      + '<div class="qkDiv"><i></i><span>❖</span><i></i></div>'
      + '<div id="qkTfWrap"></div>';
    var tfWrap = box.querySelector('#qkTfWrap');

    if (ed === 'none') {
      tfWrap.innerHTML = '<div class="qkNote">' + T('تەفسیرێک هەڵبژێرە — لە چیپى سەرەوە یان لە مێنۆى پەخشکەر (بۆ ژۆر بیکێشە).', 'Wähle einen Tafsir über den Chip oder das Menü des Players.', 'Choose a tafsir from the chip or the player menu (drag up).', 'اختر تفسيرًا من الشريط أو قائمة المشغّل.') + '</div>';
    } else if (DETAIL[ed]) {
      if (status(ed) !== 'ok') {
        tfWrap.innerHTML = '<div class="qkNote">' + esc(srcName(ed)) + ' — ' + T('بەم زووانە (داتای تەواوی ئەرەبی بحاجة به جمع‌اوری از شامله).', 'Bald verfügbar (arabischer Volltext muss erst aus Shamela eingesammelt werden).', 'Coming soon (full Arabic text still being collected from Shamela).', 'قريبًا (النص العربي الكامل يُجمع الآن من حركة شاملة).') + '</div>';
      } else {
      var pv = await detailPreview(ed, s, a);
      tfWrap.innerHTML = '<div class="qkTf clamp">' + (pv ? paras(pv.slice(0, 900)) : '<p>' + T('دەق ئامادە دەکرێت…', 'Text wird geladen…', 'Loading…', 'جارٍ التحميل…') + '</p>') + '</div>'
        + '<button type="button" class="qkExp gold" id="qkOpenReader">▾ ' + T('خوێندنەوە لە پەڕەی جیاواز', 'In eigener Seite lesen', 'Read in standalone page', 'اقرأ في صفحة مستقلة') + '</button>';
      var ob = box.querySelector('#qkOpenReader');
      if (ob) ob.addEventListener('click', function () { openReader(ed); });
      }
    } else if (status(ed) === 'ok') {
      var t = await simpleText(ed, s, a);
      tfWrap.innerHTML = '<div class="qkTf clamp">' + (t ? paras(t) : '<p>' + T('بۆ ئەم ئایەتە دەق نییە.', 'Kein Text für diesen Vers.', 'No text for this ayah.', 'لا نص لهذه الآية.') + '</p>') + '</div>'
        + '<button type="button" class="qkExp" id="qkExpTf">▾ ' + T('نمایش کامل تەفسیر', 'Tafsir vollständig', 'Full tafsir', 'عرض التفسير كاملاً') + '</button>';
    } else {
      tfWrap.innerHTML = '<div class="qkNote">' + srcName(ed) + ' — ' + T('بەم زووانە دەخرێتە روو (داتای ناو ئەپ نییە؛ دوگمەی داگرتنی ساختەکی نییە).', 'Bald verfügbar (kein lokaler Text; kein vorgetäuschter Download).', 'Coming soon (no local text; no fake download button).', 'قريبًا (لا يوجد نص محلي؛ لا زر تنزيل وهمي).') + '</div>';
    }

    wire(box);
    lastKey = ed + '|' + s + '|' + a;
    syncChips();
  }

  function paras(txt) {
    return esc(txt).split(/\n{2,}/).map(function (p) { return '<p>' + p.replace(/\n/g, '<br>') + '</p>'; }).join('');
  }

  function wire(box) {
    box.querySelector('#qkPenBtn').addEventListener('click', openPen);
    var ay = box.querySelector('#qkAyah'), ea = box.querySelector('#qkExpAyah');
    function toggleAyah() {
      var on = ay.classList.toggle('clamp');
      ea.innerHTML = (on ? '▾ ' : '▴ ') + (on ? T('نمایش کامل ئایەت', 'Vers vollständig', 'Full ayah', 'عرض الآية كاملة') : T('بستنەوە', 'Einklappen', 'Collapse', 'طيّ'));
    }
    ay.addEventListener('click', toggleAyah); ea.addEventListener('click', toggleAyah);
    var et = box.querySelector('#qkExpTf');
    if (et) et.addEventListener('click', function () {
      var tf = box.querySelector('#qkTfWrap .qkTf');
      var on = tf.classList.toggle('clamp');
      et.innerHTML = (on ? '▾ ' : '▴ ') + (on ? T('نمایش کامل تەفسیر', 'Tafsir vollständig', 'Full tafsir', 'عرض التفسير كاملاً') : T('بستنەوە', 'Einklappen', 'Collapse', 'طيّ'));
    });
  }

  function syncChips() { /* item 5: the page is ayah + tafsir only — no chips; state syncs through the player */ }

  /* ---------- surah / word sheet ---------- */
  function normAr(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640\u0653-\u0655\u06D6-\u06ED\u08F0-\u08FF]/g, '') /* tashkeel, superscript alef, tatweel, tajweed marks */
      .replace(/[\u0622\u0623\u0625\u0627\u0671]/g, '\u0627') /* all alef forms */
      .replace(/\u0649/g, '\u064A') /* alef maksura -> ya */
      .replace(/\u0629/g, '\u0647'); /* ta marbuta -> ha */
  }
  /* per-surah offline availability of the selected edition */
  function surahHasText(ed, s) {
    try {
      if (ed === 'asan_pukhta' || ed === 'rebar') { var K = window.KURDISH_TAFSIR_DATA || {}; return !!(K[String(s)] && Object.keys(K[String(s)]).length); }
      if (ed === 'nami') { var N = window.NAMI_TAFSIR_TEXT || {}; return !!(N[String(s)] && Object.keys(N[String(s)]).length); }
      if (ed === 'ar_ruh') return true;
      if (ed === 'ar_mawahib') { var M = window.MAWAHIB_TAFSIR || {}; var T = M.tafsir || M; return !!(T[String(s)]); }
      if (ed === 'ar_muyassar' || ed === 'bubenheim' || ed === 'zaidan' || ed === 'aburida') { var D = window.AUTHENTIC_TAFSIR_DB || {}; return !!D[s + ':1']; }
    } catch (e) {}
    return false;
  }

  function hlAr(raw, nq) {
    var norm = '', map = [];
    for (var i = 0; i < raw.length; i++) {
      var nn = normAr(raw[i]);
      if (nn) { norm += nn; for (var z = 0; z < nn.length; z++) map.push(i); }
    }
    var idx = norm.indexOf(nq);
    if (idx < 0 || !nq) return esc(raw);
    var start = map[idx], end = map[idx + nq.length - 1] + 1;
    return esc(raw.slice(0, start)) + '<mark>' + esc(raw.slice(start, end)) + '</mark>' + esc(raw.slice(end));
  }
  function openSurahSheet(mode) {
    ensureCSS();
    var old = document.getElementById('qkSurahOv'); if (old) old.remove();
    var ov = document.createElement('div');
    ov.className = 'qkScrim'; ov.id = 'qkSurahOv';
    ov.innerHTML = '<div class="qkCard"><div class="qkHd"><b>' + T('سورەت و گەڕان', 'Suren & Suche', 'Surahs & search', 'السور والبحث') + '</b><button type="button" class="qkX" id="qkSx">✕</button></div>'
      + '<div class="qkTabs"><button type="button" class="qkTab on" id="qkTabName">' + T('ناوی سورەت', 'Surenname', 'Surah name', 'اسم السورة') + '</button><button type="button" class="qkTab" id="qkTabWord">' + T('گەڕانی وشە', 'Wortsuche', 'Word search', 'بحث كلمة') + '</button></div>'
      + '<div class="qkSrch"><i class="fa-solid fa-magnifying-glass" style="color:#67e8f9"></i><input id="qkQ" type="search" placeholder="' + T('بگەڕێ: «بەقەرە» یان «ڕەحمەت»', 'Suchen: «Bakara» oder «Rahma»', 'Search: «Baqara» or «rahma»', 'ابحث: «البقرة» أو «رحمة»') + '"></div>'
      + '<div class="qkBody" id="qkSBody"></div>'
      + '<button type="button" class="qkBack" id="qkSBack">\u2039 ' + T('پاشڤەگەڕان', 'Zurück', 'Back', 'رجوع') + '</button></div>';
    document.body.appendChild(ov);
    QkL.push(ov, function () { ov.remove(); });
    var cur = mode || 'name';
    var q = ov.querySelector('#qkQ'), body = ov.querySelector('#qkSBody');
    function setTab(t) {
      cur = t;
      ov.querySelector('#qkTabName').classList.toggle('on', t === 'name');
      ov.querySelector('#qkTabWord').classList.toggle('on', t === 'word');
      draw();
    }
    function draw() {
      var val = q.value.trim();
      if (cur === 'name' || (cur === 'word' && !val)) {
        var L = surahList(), out = [];
        for (var i = 0; i < L.length; i++) {
          var m = L[i];
          var name = surahName(m.id);
          var nv = normAr(val || '');
          if (val && normAr(m.arabic || m.name || '').indexOf(nv) < 0 && String(m.name || '').toLowerCase().indexOf(val.toLowerCase()) < 0 && String(m.kurdish || '').indexOf(val) < 0 && normAr(String(m.arabic || '')).indexOf(nv) < 0) continue;
          var revKey = String(m.revelationKu || '');
          var isMakki = revKey.indexOf('مەککی') >= 0 || String(m.revelation || '').toLowerCase().indexOf('mekk') >= 0;
          var rev = uiLang() === 'ku' ? (m.revelationKu || '') : uiLang() === 'ar' ? (isMakki ? 'مكية' : 'مدنية') : uiLang() === 'de' ? (m.revelation || '') : (isMakki ? 'Meccan' : 'Medinan');
          var meta = nd(m.versesCount || m.ayahs || (verses(m.id) || []).length || '') + ' ' + T('ئایەت', 'Verse', 'ayahs', 'آيات');
          if (rev) meta += ' · ' + rev;
          if (m.startPage) meta += ' · ' + T('ص‌', 'S.', 'p.', 'ص') + nd(m.startPage);
          var nmAr = 'سُورَةُ ' + String(m.arabic || m.name || '');
          var has = status(edition()) === 'ok' ? surahHasText(edition(), m.id) : false;
          var stGl = has ? '<span style="color:#34d399;font-weight:900">✓</span>' : '<span style="color:#67e8f9;font-weight:900">⤓</span>';
          out.push('<button type="button" class="qkSrow" data-s="' + m.id + '"><span class="qkMed"><span>' + nd(m.id) + '</span></span><b>' + esc(nmAr) + '</b><s>' + stGl + ' ' + esc(meta) + '</s></button>');
        }
        body.innerHTML = out.join('') || '<div class="qkNote">' + T('هیچ', 'Nichts', 'Nothing', 'لا شيء') + '</div>';
      } else {
        var res = [], nq = normAr(val);
        var L2 = surahList();
        outer: for (var si = 0; si < L2.length; si++) {
          var vv = verses(L2[si].id);
          for (var vi = 0; vi < vv.length; vi++) {
            var ar = normAr(vv[vi].ar);
            if (ar.indexOf(nq) >= 0) {
              var raw = vv[vi].ar || '';
              var hl = hlAr(raw, nq);
              res.push('<button type="button" class="qkRes" data-s="' + L2[si].id + '" data-a="' + vv[vi].num + '"><b>' + esc(surahName(L2[si].id)) + ' · ' + nd(vv[vi].num) + '</b><p>' + hl + '</p></button>');
              if (res.length >= 40) break outer;
            }
          }
        }
        body.innerHTML = res.join('') || '<div class="qkNote">' + T('هیچ ئایەتێک نەدۆزرایەوە', 'Kein Vers gefunden', 'No ayah found', 'لم تُعثر على آية') + '</div>';
      }
    }
    ov.querySelector('#qkTabName').addEventListener('click', function () { setTab('name'); });
    ov.querySelector('#qkTabWord').addEventListener('click', function () { setTab('word'); });
    q.addEventListener('input', function () {
      var val = q.value.trim();
      var isName = surahList().some(function (m) { return normAr(surahName(m.id)).indexOf(normAr(val)) >= 0 || normAr(String(m.arabic || '')).indexOf(normAr(val)) >= 0 || String(m.name || '').toLowerCase().indexOf(val.toLowerCase()) >= 0; });
      if (val && !isName && cur === 'name') { setTab('word'); return; }
      draw();
    });
    body.addEventListener('click', function (ev) {
      var r = ev.target.closest('[data-s]');
      if (!r) return;
      var sId = parseInt(r.getAttribute('data-s'), 10);
      var aId = parseInt(r.getAttribute('data-a') || '1', 10);
      st().tafsirSurah = sId; st().tafsirAyah = aId || 1;
      try { var sel = document.getElementById('tafsirSurahSelect'); if (sel) sel.value = String(sId); } catch (e) {}
      var jump = ov.__onSel;
      QkL.close(ov);
      if (jump) { try { jump(sId); } catch (e) {} return; }
      paint();
    });
    function close() { QkL.close(ov); }
    ov.querySelector('#qkSx').addEventListener('click', close);
    ov.querySelector('#qkSBack').addEventListener('click', close);
    ov.addEventListener('click', function (ev) { if (ev.target === ov) close(); });
    if (window.__qkSurahHook) { ov.__onSel = window.__qkSurahHook; window.__qkSurahHook = null; }
    draw();
    setTimeout(function () { try { q.focus(); } catch (e) {} }, 120);
  }

  /* ---------- pen popover ---------- */
  function openPen() {
    var old = document.getElementById('qkPenOv'); if (old) old.remove();
    var p = fontPref();
    var ov = document.createElement('div');
    ov.className = 'qkScrim'; ov.id = 'qkPenOv';
    ov.style.alignItems = 'center';
    ov.innerHTML = '<div class="qkPenCard"><h4>' + IC.pen + ' ' + T('قەڵەم و نەرم', 'Schrift & Darstellung', 'Font & display', 'القلم والعرض') + '<button type="button" id="qkPenX" style="margin-inline-start:auto;width:26px;height:26px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);color:#9fb2c6;cursor:pointer;font-size:.72rem">✕</button></h4>'
      + '<div class="qkPenT">' + T('قەبارە', 'Größe', 'Size', 'الحجم') + '</div><div class="qkPills" id="qkSize">'
      + [14, 18, 22].map(function (n) { return '<button type="button" class="qkPill' + ((p.size || 18) === n ? ' on' : '') + '" data-v="' + n + '">' + nd(n) + '</button>'; }).join('') + '</div>'
      + '<div class="qkPenT">' + T('جۆری فۆنت', 'Schriftart', 'Typeface', 'نوع الخط') + '</div><div class="qkPills" id="qkFace">'
      + [['naskh', T('نسخ', 'Naskh', 'Naskh', 'نسخ')], ['qellami', T('قەڵەمی', 'Kalligrafie', 'Calligraphic', 'قلمي')], ['kurdish', T('کوردی', 'Kurdisch', 'Kurdish', 'كردي')]].map(function (f) { return '<button type="button" class="qkPill' + ((p.face || 'naskh') === f[0] ? ' on' : '') + '" data-v="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>'
      + '<div class="qkPenT">' + T('ڕیزی نێوان دێڕ', 'Zeilenabstand', 'Line spacing', 'تباعد الأسطر') + '</div><div class="qkPills" id="qkLh">'
      + [['low', T('کەم', 'Gering', 'Low', 'قليل')], ['mid', T('ناوەند', 'Mittel', 'Medium', 'متوسط')], ['high', T('زۆر', 'Groß', 'High', 'كبير')]].map(function (f) { return '<button type="button" class="qkPill' + ((p.lh || 'mid') === f[0] ? ' on' : '') + '" data-v="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div></div>';
    document.body.appendChild(ov);
    QkL.push(ov, function () { ov.remove(); });
    function bind(id, key) {
      ov.querySelector(id).addEventListener('click', function (ev) {
        var b = ev.target.closest('.qkPill'); if (!b) return;
        var p2 = fontPref(); p2[key] = b.getAttribute('data-v');
        if (key === 'size') p2[key] = parseInt(b.getAttribute('data-v'), 10);
        saveFont(p2);
        ov.querySelectorAll(id + ' .qkPill').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    }
    bind('#qkSize', 'size'); bind('#qkFace', 'face'); bind('#qkLh', 'lh');
    ov.querySelector('#qkPenX').addEventListener('click', function () { QkL.close(ov); });
    ov.addEventListener('click', function (ev) { if (ev.target === ov) QkL.close(ov); });
  }

  /* ---------- standalone reader (detailed) ---------- */
  async function openReader(ed) {
    var old = document.getElementById('qkReaderOv'); if (old) old.remove();
    var ov = document.createElement('div');
    ov.className = 'qkReader'; ov.id = 'qkReaderOv';
    ov.innerHTML = '<div class="qkReaderHd">'
      + '<button type="button" class="qkChip gold" id="qkRName"><i class="fa-solid fa-wand-magic-sparkles"></i><span>' + esc(srcName(ed)) + ' ▾</span></button>'
      + '<button type="button" class="qkChip" id="qkRSearch"><i class="fa-solid fa-magnifying-glass"></i></button>'
      + '<button type="button" class="qkChip" id="qkRSurah"><i class="fa-solid fa-book-quran" style="color:#6ee7b7"></i><span>' + T('سورەت', 'Sure', 'Surah', 'السورة') + '</span></button>'
      + '<button type="button" class="qkChip" id="qkRAyah"><span>' + T('ئایەت', 'Vers', 'Ayah', 'آية') + ' ' + nd(ayah()) + '</span></button>'
      + '<button type="button" class="qkPen" id="qkRPen">' + IC.pen + '</button>'
      + '<button type="button" class="qkX" id="qkRX" style="margin-inline-start:auto">✕</button>'
      + '</div>'
      + '<div class="qkReaderBody" id="qkRBody"></div>'
      + '<div class="qkReaderFt"><button type="button" class="qkNav" id="qkRPrev">‹ ' + T('پێشوو', 'Zurück', 'Prev', 'السابق') + '</button><span class="qkPos" id="qkRPos"></span><button type="button" class="qkNav" id="qkRNext">' + T('دواتر', 'Weiter', 'Next', 'التالي') + ' ›</button></div>';
    document.body.appendChild(ov);
    QkL.push(ov, function () { ov.remove(); });
    applyFont();
    var body = ov.querySelector('#qkRBody');
    ov.querySelector('#qkRX').addEventListener('click', function () { QkL.close(ov); });
    ov.querySelector('#qkRName').addEventListener('click', function () { if (typeof window.openTafsirSourcePickerModal === 'function') window.openTafsirSourcePickerModal(); });
    ov.querySelector('#qkRSurah').addEventListener('click', function () { openSurahSheet('name'); });
    ov.querySelector('#qkRAyah').addEventListener('click', function () { toggleDial(); });
    ov.querySelector('#qkRPen').addEventListener('click', openPen);
    ov.querySelector('#qkRSearch').addEventListener('click', function () { openSurahSheet('word'); });
    ov.querySelector('#qkRPrev').addEventListener('click', function () { step(1); paintReader(); });
    ov.querySelector('#qkRNext').addEventListener('click', function () { step(-1); paintReader(); });

    async function paintReader() {
      var s = surah(), a = ayah();
      ov.querySelector('#qkRAyah span').textContent = T('ئایەت', 'Vers', 'Ayah', 'آية') + ' ' + nd(a);
      var idx = null;
      try {
        var BI = (typeof TAFSIR_BOOK_INDEX !== 'undefined') ? TAFSIR_BOOK_INDEX : window.TAFSIR_BOOK_INDEX;
        if (BI) idx = (ed === 'ar_ruh' ? BI.ruh : BI.nami) ? BI[ed === 'ar_ruh' ? 'ruh' : 'nami'][String(s)] : null;
      } catch (e) {}
      ov.querySelector('#qkRPos').textContent = (idx ? T('ج', 'J', 'Vol', 'ج') + ' ' + nd(idx[0]) + ' · ' + T('ص', 'S', 'P', 'ص') + ' ' + nd(idx[1]) : T('ئایەت', 'Vers', 'Ayah', 'آية') + ' ' + nd(a));
      var txt = await detailPreview(ed, s, a);
      if (ed === 'ar_mawahib' || !txt) {
        body.innerHTML = '<div class="qkHead">' + esc(surahName(s)) + '</div>';
        var host = document.createElement('div');
        body.appendChild(host);
        try {
          if (ed === 'ar_mawahib' && typeof window.renderMawahibReader === 'function') { await window.renderMawahibReader(host, { name: srcName(ed) }); }
          else if (ed === 'ar_ruh' && typeof window.renderRuhReader === 'function') { await window.renderRuhReader(host, { name: srcName(ed) }); }
          else if (ed === 'nami' && typeof window.renderNamiReader === 'function') { await window.renderNamiReader(host, { name: srcName(ed) }); }
          else body.innerHTML += paras(txt || '');
        } catch (e) { body.innerHTML += paras(txt || ''); }
      } else {
        body.innerHTML = '<div class="qkHead">' + esc(surahName(s)) + ' · ' + T('ئایەت', 'Vers', 'Ayah', 'آية') + ' ' + nd(a) + '</div>' + paras(txt);
      }
      applyFont();
    }
    function step(dir) {
      var s = surah(), a = ayah() + dir, V = verses(s);
      if (a < 1) a = 1;
      if (V.length && a > V.length) a = V.length;
      st().tafsirAyah = a;
    }
    await paintReader();
  }

  /* ---------- morph player ---------- */
  var plMounted = false, playedAyah = null;
  var hookedAudio = null;
  function audioEl() {
    if (window.currentTafsirAudio) return window.currentTafsirAudio;
    if (hookedAudio && !hookedAudio.ended) return hookedAudio;
    return window.mainQuranAudio || hookedAudio || document.querySelector('audio');
  }
  /* the app plays single ayahs on a fresh Audio(); re-hook listeners on every new instance */
  function hookAudio() {
    var a = audioEl();
    if (!a) return null;
    if (hookedAudio === a) return a;
    if (hookedAudio) {
      try { hookedAudio.removeEventListener('timeupdate', onTime); hookedAudio.removeEventListener('ended', onAyahEnd); } catch (e) {}
    }
    hookedAudio = a;
    try {
      a.addEventListener('timeupdate', onTime);
      a.addEventListener('ended', onAyahEnd);
      if (!a.hasAttribute('data-qk')) a.setAttribute('data-qk', '1');
    } catch (e) {}
    return a;
  }
  function mountPlayer() {
    if (plMounted || !document.getElementById('paneTafsir')) return;
    plMounted = true;
    ensureCSS();
    var el = document.createElement('div');
    el.className = 'qkPl'; el.id = 'qkPl';
    el.innerHTML = ''
      + '<div class="qkArcw">'
      + '<button type="button" class="qkMini mm1" title="' + T('نیشانکردنی ئایەت', 'Vers merken', 'Mark ayah', 'حفظ الآية') + '">★</button>'
      + '<button type="button" class="qkMini mm2" title="' + T('گۆڕینی تەفسیر', 'Tafsir wechseln', 'Switch tafsir', 'تغيير التفسير') + '">✦</button>'
      + '<button type="button" class="qkMini mm3" title="' + T('دووبارە', 'Wiederholen', 'Repeat', 'التكرار') + '">' + REP_LABEL[repMode()] + '</button>'
      + '<div class="qkBub bb1 qkB1" data-act="surah"><span class="o">' + IC.surah + '</span><s>' + T('سورەت', 'Sure', 'Surah', 'السورة') + '</s></div>'
      + '<div class="qkBub bb2 qkB2" data-act="tafsir"><span class="o">' + IC.tafsir + '</span><s>' + T('تەفسیر', 'Tafsir', 'Tafsir', 'التفسير') + '</s></div>'
      + '<div class="qkBub bb3 qkB3" data-act="qari"><span class="o">' + IC.qari + '</span><s>' + T('قاری', 'Rezitator', 'Reciter', 'القارئ') + '</s></div>'
      + '<div class="qkDial" id="qkDial"></div>'
      + '</div>'
      + '<button type="button" class="qkCore" id="qkCore">'
      + '<svg class="arc" viewBox="0 0 56 56"><circle class="bg" cx="28" cy="28" r="25"></circle><circle class="pg" id="qkRing" cx="28" cy="28" r="25"></circle></svg>'
      + '<i class="fa-solid fa-play" id="qkIco" style="position:relative;z-index:2"></i>'
      + '</button>';
    for (var i = 0; i < 7; i++) {
      var sp = document.createElement('span');
      sp.className = 'qkSp';
      sp.style.setProperty('--r', (i * 51 + 15) + 'deg');
      sp.style.animationDelay = (i * 0.28) + 's';
      el.querySelector('.qkCore').appendChild(sp);
    }
    document.body.appendChild(el);

    var core = el.querySelector('#qkCore');
    var holdT = null, sx = 0, sy = 0, lx = 0, ly = 0, mode = null, suppress = false, holdOpen = false, pid = null;
    function doBub(bub) {
      var act = bub.getAttribute('data-act');
      closeGestures();
      if (act === 'surah') openSurahSheet('name');
      if (act === 'tafsir' && typeof window.openTafsirSourcePickerModal === 'function') window.openTafsirSourcePickerModal();
      if (act === 'qari' && window.CornerPlayer && window.CornerPlayer.openReciters) window.CornerPlayer.openReciters();
    }
    function openMenu() {
      document.body.classList.add('qkPlUp'); document.body.classList.remove('qkPlDial');
      if (!document.body.__qkMenuL) { /* sticky menu = a back layer (item: back pops topmost) */
        var s = { sticky: 1 };
        document.body.__qkMenuL = s;
        QkL.push(s, function () { document.body.classList.remove('qkPlUp', 'qkPlDial'); document.body.__qkMenuL = null; });
      }
    }
    function closeGestures() {
      document.body.classList.remove('qkPlUp', 'qkPlDial');
      var pl0 = document.getElementById('qkPl'); if (pl0) pl0.style.transform = '';
      if (document.body.__qkMenuL) { var s = document.body.__qkMenuL; document.body.__qkMenuL = null; QkL.close(s); }
    }
    core.addEventListener('pointerdown', function (ev) {
      sx = ev.clientX; sy = ev.clientY; lx = ev.clientX; ly = ev.clientY; mode = null; suppress = false; holdOpen = false;
      pid = ev.pointerId;
      try { core.setPointerCapture(ev.pointerId); } catch (e) {} /* keep events on real touch even while the finger runs away */
      holdT = setTimeout(function () { suppress = true; holdOpen = true; openMenu(); }, 400);
    });
    core.addEventListener('pointermove', function (ev) {
      try { ev.preventDefault(); } catch (e) {} /* stop page scroll during the gesture */
      var dx = ev.clientX - sx, dy = ev.clientY - sy;
      var speed = Math.abs(ev.clientX - lx) + Math.abs(ev.clientY - ly); /* movementX is 0 on touch */
      lx = ev.clientX; ly = ev.clientY;
      if (dialState) { dialMove(ev, speed); return; }
      if (!mode) {
        if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
        clearTimeout(holdT);
        if (Math.abs(dy) >= Math.abs(dx) && dy < -24) { suppress = true; mode = 'menu'; openMenu(); }
        else if (Math.abs(dx) > Math.abs(dy) && (isRTL() ? dx < -24 : dx > 24)) {
          suppress = true; mode = 'dial';
          openDial(ev.clientX, ev.clientY, 0, 0);
        }
        else if (Math.abs(dx) > 24 || Math.abs(dy) > 24) { suppress = true; } /* wrong-way drag: no action */
      }
    });
    core.addEventListener('pointerup', function (ev) {
      clearTimeout(holdT);
      if (mode === 'menu') {
        var t = document.elementFromPoint(ev.clientX, ev.clientY);
        var bub = t && t.closest ? t.closest('.qkBub') : null;
        mode = null;
        if (bub) { doBub(bub); suppress = true; }
        else { suppress = true; } /* release keeps the menu STICKY open (user r67) — outside tap / back closes it */
        return;
      }
      if (mode === 'dial') {
        mode = null; playedAyah = null;
        if (ev.clientX - sx > 60) { hideDial(); } /* drag back right = return to corner */
        else { togglePlay(); } /* release = play chosen ayah, dial stays open for tapping/rotating */
        suppress = true; return;
      }
    });
    core.addEventListener('pointercancel', function () {
      clearTimeout(holdT);
      try { if (pid != null) core.releasePointerCapture(pid); } catch (e) {}
    });
    core.addEventListener('click', function () {
      var up = document.body.classList.contains('qkPlUp');
      var dl = document.body.classList.contains('qkPlDial');
      if (suppress) { suppress = false; if (dl) { hideDial(); return; } if (up) closeGestures(); return; } /* first tap after release folds the sticky menu */
      if (dl) { hideDial(); return; } /* tap player = go back to corner */
      if (up) { closeGestures(); return; }
      togglePlay();
    });
    el.addEventListener('click', function (ev) {
      var bub = ev.target.closest('.qkBub');
      if (bub) { doBub(bub); return; }
      var m = ev.target.closest('.qkMini');
      if (m) {
        if (m.classList.contains('mm1')) addBm(surah(), ayah(), edition());
        if (m.classList.contains('mm2') && typeof window.openTafsirSourcePickerModal === 'function') window.openTafsirSourcePickerModal();
        if (m.classList.contains('mm3')) repNext();
        return;
      }
      if (!el.contains(ev.target)) closeGestures();
    });
    document.addEventListener('pointerdown', function (ev) {
      if (!el.contains(ev.target)) { closeGestures(); hideDial(); }
    }, true);
    setInterval(sync, 600);
    var a0 = audioEl();
    if (a0 && !a0.__qkEnd) {
      a0.__qkEnd = 1;
      a0.addEventListener('ended', onAyahEnd);
    }
    sync();
  }

  function togglePlay() {
    var a = hookAudio(), s = st();
    if (a && a.src && !a.paused) { a.pause(); sync(); return; }
    if (a && a.src && a.currentTime > 0 && a.paused && playedAyah === (s.tafsirAyah || 1)) { a.play().catch(function () {}); hookAudio(); return; }
    if (typeof window.playSingleTafsirAyah === 'function') {
      playedAyah = s.tafsirAyah || 1;
      window.playSingleTafsirAyah(s.tafsirSurah || 1, s.tafsirAyah || 1);
      hookAudio();
    } else if (a && typeof a.play === 'function') { a.play().catch(function () {}); }
  }

  function onTime() { try { sync(); } catch (e) {} }

  function onAyahEnd() {
    hookAudio();
    document.body.classList.add('qkAyahDone');
    setTimeout(function () { document.body.classList.remove('qkAyahDone'); }, 1800);
    var m = repMode(), s = st();
    if (m === 'x3') {
      s.__qkX3 = (s.__qkX3 || 0) + 1;
      if (s.__qkX3 < 3) { setTimeout(function () { s.__qkPlaying = 1; if (typeof window.playSingleTafsirAyah === 'function') { window.playSingleTafsirAyah(s.tafsirSurah || 1, s.tafsirAyah || 1); hookAudio(); } }, 500); return; }
      s.__qkX3 = 0;
    }
    if (m === 'seq' || m === 'surah') {
      var V = verses(s.tafsirSurah || 1);
      var na = (s.tafsirAyah || 1) + 1;
      if (na <= V.length) { s.tafsirAyah = na; paint(); syncChips(); setTimeout(function () { togglePlay(); hookAudio(); }, 500); }
      else if (m === 'surah') {
        var ns = (s.tafsirSurah || 1) + 1;
        if (ns <= 114) {
          s.tafsirSurah = ns; s.tafsirAyah = 1;
          try { var sel = document.getElementById('tafsirSurahSelect'); if (sel) sel.value = String(ns); } catch (e) {}
          paint(); syncChips(); setTimeout(togglePlay, 500);
        }
      }
    }
  }

  var dialState = null;
  function buildDial(fixedStart, activeA) {
    var host = document.getElementById('qkDial'); if (!host) return;
    var V = verses(surah()), total = V.length || 1;
    var html = '';
    for (var i = 0; i < 8; i++) {
      var n = fixedStart - 4 + i;
      if (n < 1 || n > total) continue;
      var ang = 180 + i * 15; /* 8 numbers, 15° apart, roomy arc */
      var rad = ang * Math.PI / 180;
      var x = Math.cos(rad) * 150, y = Math.sin(rad) * 150;
      html += '<span class="qkDn' + (n === activeA ? ' on' : '') + '" data-a="' + n + '" style="transform:translate(-50%,-50%) translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px)">' + nd(n) + '</span>';
    }
    host.innerHTML = html;
  }
  function plToCenter(on) {
    var pl = document.getElementById('qkPl'); if (!pl) return;
    if (on) {
      var r = pl.getBoundingClientRect();
      var dx = (window.innerWidth / 2) - (r.left + r.width / 2);
      var dy = (window.innerHeight * 0.46) - (r.top + r.height / 2);
      pl.style.transform = 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px) scale(1.35)';
    } else pl.style.transform = '';
  }
  function plCenter() { /* the player's on-screen centre (it glides here in dial mode) */
    var pl = document.getElementById('qkPl');
    if (pl && document.body.classList.contains('qkPlDial')) return { x: window.innerWidth / 2, y: window.innerHeight * 0.46 };
    var r = pl ? pl.getBoundingClientRect() : { left: innerWidth - 72, top: innerHeight - 72, width: 58, height: 58 };
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }
  function openDial(px, py) {
    document.body.classList.add('qkPlDial');
    plToCenter(true);
    var host = document.getElementById('qkDial');
    if (!host) return;
    var a0 = ayah();
    var c = plCenter();
    dialState = { fixed: a0, a0: a0, cx: c.x, cy: c.y, start: Math.atan2((py || c.y) - c.y, (px || c.x - 150) - c.x) };
    buildDial(a0, a0);
    host.onclick = function (ev) {
      var d = ev.target.closest ? ev.target.closest('.qkDn') : null;
      if (!d) return;
      st().tafsirAyah = parseInt(d.getAttribute('data-a'), 10);
      syncChips(); playedAyah = null;
      closeGesturesSoft(); hideDial();
      togglePlay();
    };
  }
  function dialMove(ev, speed) {
    if (!dialState) return;
    var c = plCenter();
    if (!dialState._c) { dialState.cx = c.x; dialState.cy = c.y; dialState._c = 1; }
    var a1 = Math.atan2(ev.clientY - dialState.cy, ev.clientX - dialState.cx);
    var d = (a1 - dialState.start) * 180 / Math.PI;
    while (d > 180) d -= 360; while (d < -180) d += 360;
    var steps = Math.round(d / 15);
    var jump = (speed || 0) > 16 ? 10 : 1; /* fast flick = jump 10 ayahs */
    var V = verses(surah());
    var na = dialState.a0 + steps * jump;
    na = Math.max(1, Math.min(V.length || 1, na));
    if (na !== ayah()) { st().tafsirAyah = na; buildDial(dialState.fixed, na); syncChips(); }
  }
  function closeGesturesSoft() { document.body.classList.remove('qkPlUp', 'qkPlDial'); plToCenter(false); if (document.body.__qkMenuL) { var s = document.body.__qkMenuL; document.body.__qkMenuL = null; QkL.close(s); } }
  function renderDialOnly() { buildDial(dialState ? dialState.fixed : ayah(), ayah()); }
  function hideDial() { document.body.classList.remove('qkPlDial'); plToCenter(false); dialState = null; }
  function toggleDial() {
    if (document.body.classList.contains('qkPlDial')) { hideDial(); return; }
    document.body.classList.add('qkPlUp');
    openDial(0, 0);
  }

  function fmt(t) {
    t = Math.max(0, Math.floor(t || 0));
    var m = Math.floor(t / 60), sec = t % 60;
    return nd(m + ':' + (sec < 10 ? '0' : '') + sec);
  }
  var everPlayed = false;
  function sync() {
    var a = audioEl();
    var playing = !!(a && !a.paused && !a.ended);
    if (playing) everPlayed = true;
    document.body.classList.toggle('qkPlaying', playing);
    document.body.classList.toggle('qkPlIdle', !playing && !everPlayed);
    document.body.classList.toggle('qkPlPaused', !playing && !!everPlayed);
    var ic = document.getElementById('qkIco');
    if (ic) ic.className = playing ? 'fa-solid fa-pause' : 'fa-solid fa-play';
    var ring = document.getElementById('qkRing');
    if (ring) {
      var dur = (a && isFinite(a.duration) && a.duration > 0) ? a.duration : 0;
      var cur = (a && isFinite(a.currentTime)) ? a.currentTime : 0;
      var pct = dur ? Math.min(1, cur / dur) : 0;
      ring.style.strokeDashoffset = String(157 - 157 * pct);
    }
    var pane = document.getElementById('paneTafsir');
    var on = false;
    if (pane) { var prc = pane.getBoundingClientRect(); on = prc.height > 0 && getComputedStyle(pane).display !== 'none'; }
    var pl = document.getElementById('qkPl');
    if (pl) {
      pl.style.display = on ? '' : 'none';
      var nav = document.querySelector('.android-bottom-nav');
      var nh = 0;
      if (nav) { var nrc = nav.getBoundingClientRect(); if (nrc.height > 0 && getComputedStyle(nav).display !== 'none') nh = Math.round(nrc.height); }
      var b = nh ? nh + 16 : 14;
      if (pl.__bot !== b) { pl.__bot = b; pl.style.bottom = b + 'px'; }
    }
  }

  /* ---------- css + boot ---------- */
  function ensureCSS() {
    if (document.getElementById('qkHubCss')) { return; }
    var st2 = document.createElement('style');
    st2.id = 'qkHubCss';
    st2.textContent = CSS;
    document.head.appendChild(st2);
  }

  /* ---------- nami PDF book reader (item 18) ---------- */
  var PDF_VOLS = {
    1: { file: 'TafsirNami_PDFs/tafsir_nami_vol1.pdf', max: 576 },
    2: { file: 'TafsirNami_PDFs/tafsir_nami_vol2.pdf', max: 496 },
    3: { file: 'TafsirNami_PDFs/tafsir_nami_vol3.pdf', max: 646 }
  };
  function bookIndex() {
    try { var BI = (typeof TAFSIR_BOOK_INDEX !== 'undefined') ? TAFSIR_BOOK_INDEX : window.TAFSIR_BOOK_INDEX; return (BI && BI.nami) || {}; } catch (e) { return {}; }
  }
  function pdfCacheName(v) { return 'quran_v3_nami_pdf_v' + v; }
  function volStatus(v) { try { return localStorage.getItem('quran_v3_nami_pdf_dl_' + v) === 'ok' ? 'ok' : 'server'; } catch (e) { return 'server'; } }
  function volDownload(v, onPct) {
    var cfg = PDF_VOLS[v]; if (!cfg) return Promise.resolve(false);
    localStorage.setItem('quran_v3_nami_pdf_dl_' + v, 'dl');
    return fetch(cfg.file).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var total = +res.headers.get('content-length') || 0;
      if (res.body && res.body.getReader) {
        var rd = res.body.getReader(), got = 0, parts = [];
        function pump() {
          return rd.read().then(function (r) {
            if (r.done) { return new Blob(parts, { type: 'application/pdf' }); }
            parts.push(r.value); got += r.value.byteLength;
            if (onPct && total) onPct(Math.min(99, Math.round(got / total * 100)));
            return pump();
          });
        }
        return pump();
      }
      return res.blob().then(function (b) { if (onPct) onPct(99); return b; });
    }).then(function (blob) {
      return caches.open(pdfCacheName(v)).then(function (c) { return c.put(new Request(cfg.file), new Response(blob)); });
    }).then(function () {
      localStorage.setItem('quran_v3_nami_pdf_dl_' + v, 'ok');
      if (onPct) onPct(100);
      return true;
    }).catch(function (e) { localStorage.setItem('quran_v3_nami_pdf_dl_' + v, 'fail'); return false; });
  }
  function pdfSrc(v) {
    var cfg = PDF_VOLS[v];
    if (!caches || !caches.open) return Promise.resolve(cfg.file);
    return caches.open(pdfCacheName(v)).then(function (c) {
      return c.match(new Request(cfg.file));
    }).then(function (hit) {
      if (!hit) return cfg.file;
      return hit.blob().then(function (b) { return b.arrayBuffer(); }).then(function (ab) { return new Uint8Array(ab); });
    }).catch(function () { return cfg.file; });
  }
  var pdfDocs = {};
  var pdfState = null;
  function openPdfReader(opts) {
    opts = opts || {};
    var old = document.getElementById('qkPdfOv'); if (old) { QkL.close(old); }
    var s = parseInt(opts.surah || surah(), 10) || 1;
    var bi = bookIndex()[String(s)];
    pdfState = { vol: bi ? bi[0] : (s <= 9 ? 1 : s <= 28 ? 2 : 3), page: bi ? bi[1] : 1, zoom: 1 };
    var ov = document.createElement('div');
    ov.className = 'qkPdf'; ov.id = 'qkPdfOv';
    ov.innerHTML = '<div class="qkPdfHd">'
      + '<button type="button" class="qkChip gold" style="pointer-events:none"><i style="color:#fde68a">✦</i><span>' + T('نامی · PDF', 'Namī · PDF', 'Namī · PDF', 'نامي · PDF') + '</span></button>'
      + '<button type="button" class="qkChip" id="qkPSurah" style="margin-inline-start:auto"><i class="fa-solid fa-book-quran" style="color:#6ee7b7"></i><span id="qkPSurahLbl">' + esc(surahName(s)) + ' ▾</span></button>'
      + '<button type="button" class="qkChip" id="qkPQari"><i class="fa-solid fa-microphone" style="color:#fde68a"></i><span>' + T('قاری', 'Rezitator', 'Reciter', 'القارئ') + '</span></button>'
      + '<button type="button" class="qkChip gold" id="qkPVdl"><span>⤓ بەرگ</span></button>'
      + '<button type="button" class="qkX" id="qkPx">✕</button>'
      + '</div>'
      + '<div class="qkPaper" id="qkPaper"><canvas id="qkPdfCv"></canvas></div>'
      + '<div class="qkPdfFt"><button type="button" class="qkNav" id="qkPPrev">‹ ' + T('پێشوو', 'Zurück', 'Prev', 'السابق') + '</button><span class="qkPos" id="qkPPos"></span><button type="button" class="qkNav" id="qkPNext">' + T('دواتر', 'Weiter', 'Next', 'التالي') + ' ›</button></div>'
      + '<div class="qkPdfHint">' + T('ڕاکێشانی ئاسۆیی = وەرگێڕانی پەڕە · دوو لەمە = زووم', 'Wischen = Blättern · Doppeltipp = Zoom', 'Swipe = turn page · Double-tap = zoom', 'اسحب للجانبين = تقليب · نقرة مزدوجة = تكبير') + '</div>';
    document.body.appendChild(ov);
    QkL.push(ov, function () { ov.remove(); pdfState = null; window.__qkSurahHook = null; });
    var paper = ov.querySelector('#qkPaper'), cv = ov.querySelector('#qkPdfCv');
    function setHdr() {
      ov.querySelector('#qkPSurahLbl').textContent = surahName(pdfState.pageSurah || s) + ' ▾';
      var cfg = PDF_VOLS[pdfState.vol];
      ov.querySelector('#qkPPos').textContent = nd(pdfState.page) + ' ⁄ ' + nd(cfg ? cfg.max : 0);
    }
    function msg(t) {
      var m = paper.querySelector('.qkPdfMsg');
      if (t == null) { if (m) m.remove(); return; }
      if (!m) { m = document.createElement('div'); m.className = 'qkPdfMsg'; paper.appendChild(m); }
      m.innerHTML = t;
    }
    function render() {
      if (typeof pdfjsLib === 'undefined') { msg('pdf.js — ' + T('ئامادە نییە', 'nicht verfügbar', 'unavailable', 'غير متوفر')); return; }
      var cfg = PDF_VOLS[pdfState.vol]; if (!cfg) return;
      setHdr();
      if (pdfState.zoom === 1) paper.classList.remove('zoomed'); else paper.classList.add('zoomed');
      msg(T('چاوەڕوان بە…', 'Laden…', 'Loading…', '…جارٍ التحميل'));
      var pre = pdfDocs[cfg.file] ? Promise.resolve(pdfDocs[cfg.file]) : pdfSrc(pdfState.vol).then(function (src) { return pdfjsLib.getDocument(typeof src === 'string' ? { url: src } : { data: src }).promise; });
      return pre.then(function (doc) {
        pdfDocs[cfg.file] = doc;
        return doc.getPage(Math.max(1, Math.min(pdfState.page, cfg.max)));
      }).then(function (page) {
        var cssW = Math.max(200, paper.clientWidth - 46);
        var cssH = Math.max(220, paper.clientHeight - 46);
        var vp1 = page.getViewport({ scale: 1 });
        var fit = Math.min(cssW / vp1.width, cssH / vp1.height);
        var vp = page.getViewport({ scale: fit * (pdfState.zoom === 1 ? 1 : 2) * Math.min(2, window.devicePixelRatio || 1) });
        cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
        if (pdfState.zoom === 1) { cv.style.width = ''; cv.style.height = ''; }
        else { cv.style.width = (fit * 2 * vp1.width * Math.min(2, window.devicePixelRatio || 1) * 0.95) + 'px'; }
        msg(null);
        return page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      }).catch(function (e) {
        msg(T('ھەڵە لە خوێندنەوەی PDF', 'Fehler beim Laden', 'Failed to load PDF', 'تعذر تحميل الملف'));
      });
    }
    ov.querySelector('#qkPPrev').addEventListener('click', function () { go(-1); });
    ov.querySelector('#qkPNext').addEventListener('click', function () { go(1); });
    function go(dir) {
      var cfg = PDF_VOLS[pdfState.vol]; if (!cfg) return;
      var p = pdfState.page + dir;
      if (p < 1 || p > cfg.max) return;
      pdfState.page = p;
      render();
    }
    ov.querySelector('#qkPx').addEventListener('click', function () { QkL.close(ov); });
    var vdl = ov.querySelector('#qkPVdl');
    function vdlLabel() { var s0 = volStatus(pdfState ? pdfState.vol : 1); vdl.querySelector('span').textContent = s0 === 'ok' ? '✓ ' + T('ئۆفلاین', 'offline', 'offline', 'دون اتصال') : '⤓ ' + T('بەرگ', 'Band', 'Volume', 'المجلد'); }
    vdlLabel();
    vdl.addEventListener('click', function () {
      if (!pdfState) return;
      var v = pdfState.vol;
      if (volStatus(v) === 'ok') { toast(T('ئەم بەرگە ئۆفلاینە', 'Dieser Band ist offline', 'This volume is offline', 'هذا المجلد محفوظ')); return; }
      var sp = vdl.querySelector('span');
      volDownload(v, function (pct) { sp.textContent = '⤓ ' + pct + '٪'; }).then(function (ok) {
        sp.textContent = ok ? '✓ ' + T('ئۆفلاین', 'offline', 'offline', 'دون اتصال') : '⤓ ' + T('دووبارە هەوڵ بدە', 'Erneut versuchen', 'Retry', 'أعد المحاولة');
        if (ok) { toast(T('بەرگ داگیرا — ئێستا ئۆفلاینە', 'Band gespeichert', 'Volume saved — offline now', 'تم الحفظ')); delete pdfDocs[PDF_VOLS[v].file]; render(); }
      });
    });
    ov.querySelector('#qkPQari').addEventListener('click', function () { if (window.CornerPlayer && window.CornerPlayer.openReciters) window.CornerPlayer.openReciters(); });
    ov.querySelector('#qkPSurah').addEventListener('click', function () {
      window.__qkSurahHook = function (sid) {
        var b = bookIndex()[String(sid)];
        pdfState.vol = b ? b[0] : (sid <= 9 ? 1 : sid <= 28 ? 2 : 3);
        pdfState.page = b ? b[1] : 1;
        pdfState.pageSurah = sid; pdfState.zoom = 1;
        setHdr(); render();
      };
      openSurahSheet('name');
    });
    /* swipe + double-tap */
    var px0 = 0, py0 = 0, pt0 = 0, moved = false;
    paper.addEventListener('pointerdown', function (ev) { px0 = ev.clientX; py0 = ev.clientY; pt0 = Date.now(); moved = false; });
    paper.addEventListener('pointermove', function (ev) { if (Math.abs(ev.clientX - px0) > 8 && pdfState && pdfState.zoom !== 1) moved = true; });
    paper.addEventListener('pointerup', function (ev) {
      if (!pdfState) return;
      if (pdfState.zoom !== 1) return; /* zoomed: panning, not flipping */
      var dx = ev.clientX - px0, dy = ev.clientY - py0;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { go(dx > 0 ? 1 : -1); return; }
      var now = Date.now();
      if (now - pt0 < 600 && Math.abs(dx) < 10 && Math.abs(dy) < 10) return; /* single tap */
    });
    var lastTap = 0;
    ov.querySelector('#qkPdfCv').addEventListener('click', function () {
      if (!pdfState) return;
      var now = Date.now();
      if (now - lastTap < 380) { pdfState.zoom = pdfState.zoom === 1 ? 2 : 1; render(); }
      lastTap = now;
    });
    setHdr();
    render();
    return ov;
  }

  var Hub = window.QkHub = {
    enabled: true,
    render: renderHub,
    openSurahSheet: openSurahSheet,
    openPen: openPen,
    openReader: openReader,
    openPdfReader: openPdfReader,
    volStatus: volStatus,
    volDownload: volDownload,
    status: status,
    srcMeta: SRC_META,
    isDetail: function (id) { return !!DETAIL[id]; },
    __demo: function (what) {
      if (what === 'menu') { document.body.classList.add('qkPlUp'); }
      if (what === 'paused') { document.body.classList.remove('qkPlaying', 'qkPlUp', 'qkPlIdle'); document.body.classList.add('qkPlPaused'); everPlayed = true; }
      if (what === 'playing') { document.body.classList.add('qkPlaying'); }
      if (what === 'dial') { document.body.classList.add('qkPlUp'); toggleDial(); }
      if (what === 'pen') { openPen(); }
      if (what === 'surah') { openSurahSheet('name'); }
      if (what === 'word') { openSurahSheet('word'); }
      if (what === 'sheet' && typeof window.openTafsirSourcePickerModal === 'function') { window.openTafsirSourcePickerModal(); }
      if (what === 'reader') { openReader('ar_ruh'); }
      if (what === 'pdf') { openPdfReader({ surah: 2 }); }
    }
  };

  function boot() {
    ensureCSS();
    /* OWN the system back while any hub layer is open — the app's global popstate
       handler would otherwise jump to Home and the sheet would seem to "do nothing". */
    var _hab = window.handleAppBackNavigation;
    if (!_hab || !_hab.__qkHub) {
      window.handleAppBackNavigation = function () {
        if (stack.length > 0 || skipPop > 0) return true; /* hub owns this back press */
        return _hab ? _hab.apply(this, arguments) : false;
      };
      window.handleAppBackNavigation.__qkHub = 1;
      window.handleBottomBackClick = window.handleAppBackNavigation;
    }
    if (typeof window.renderTafsirStudio === 'function' && !window.renderTafsirStudio.__qk) {
      var old = window.renderTafsirStudio;
      window.renderTafsirStudio = function () {
        if (Hub.enabled) { try { return renderHub(); } catch (e) { console.warn('[qkhub]', e); } }
        return old.apply(this, arguments);
      };
      window.renderTafsirStudio.__qk = 1;
    }
    if (typeof window.selectTafsirEdition === 'function' && !window.selectTafsirEdition.__qk) {
      var se = window.selectTafsirEdition;
      window.selectTafsirEdition = function (id) {
        var r = se.apply(this, arguments);
        try { if (DETAIL[id]) setTimeout(function () { openReader(id); }, 350); } catch (e) {}
        return r;
      };
      window.selectTafsirEdition.__qk = 1;
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setTimeout(boot, 1500);
})();
