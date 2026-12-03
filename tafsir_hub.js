/* QkHub — tafsir section per DECISIONS.md spec (r64).
   Minimal home: chip row + ayah + inline simple tafsir; morph corner player
   (tap=play, up=arc menu, left=ayah dial, paused=★✦↻ minis); pen nib popover;
   surah/word sheet; standalone readers for detailed tafsirs; layer stack with
   Android-back support; download ledger (single source of truth). */
(function () {
  'use strict';

  /* declared first: paint() reads it very early and an undefined value there
     silently aborted every later binding in paint() (★7 “ادامە” mark) */
  var moreOpen = { ayah: false, tf: false, key: '' };
  var paintBusy = false, paintAgain = false;
  /* bind exactly once per element, whatever renders it */
  function once(el, ev, fn) {
    if (!el) return;
    var k = '__w_' + ev;
    if (el[k]) return;
    el[k] = true;
    el.addEventListener(ev, fn);
  }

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
  /* item 🌐 : ayah numbers are ALWAYS Arabic numerals, in every language */
  function nda(v) {
    var map = ['\u0660','\u0661','\u0662','\u0663','\u0664','\u0665','\u0666','\u0667','\u0668','\u0669'];
    return String(v == null ? '' : v).replace(/[0-9]/g, function (d) { return map[+d]; });
  }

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

  /* ---- item 4 : beautiful fonts per language (compact picker) ---- */
  var FONT_LANGS = [
    { id: 'ar', tab: function () { return T('عەرەبی', 'Arabisch', 'Arabic', 'العربية'); }, sample: 'ٱلرَّحْمَٰنِ' },
    { id: 'fa', tab: function () { return T('فارسی', 'Persisch', 'Persian', 'الفارسية'); }, sample: 'رحمان' },
    { id: 'ku', tab: function () { return T('كوردی', 'Kurdisch', 'Kurdish', 'الكردية'); }, sample: 'ڕەحمان' },
    { id: 'de', tab: function () { return T('ئەڵمانی', 'Deutsch', 'German', 'الألمانية'); }, sample: 'Barmherzig' }
  ];
  var FONT_LIB = {
    ar: [
      { n: 'Amiri Quran', f: '"Amiri Quran","Scheherazade New",serif' },
      { n: function () { return T('نسخ عثمان طه', 'Naskh Uthman Taha', 'Naskh Uthman Taha', 'نسخ عثمان طه'); }, f: '"KFGQPC Uthman Taha Naskh","Noto Naskh Arabic","Amiri",serif' },
      { n: 'Noto Naskh', f: '"Noto Naskh Arabic","Amiri",serif' },
      { n: 'Reem Kufi', f: '"Reem Kufi","Noto Kufi Arabic",sans-serif' }
    ],
    fa: [
      { n: 'Vazirmatn', f: '"Vazirmatn","Noto Naskh Arabic",sans-serif' },
      { n: 'Estedad', f: '"Estedad","Vazirmatn",sans-serif' },
      { n: function () { return T('نستعلیق', 'Nastaliq', 'Nastaliq', 'نستعليق'); }, f: '"Noto Nastaliq Urdu","Amiri",serif' },
      { n: 'Noto Naskh', f: '"Noto Naskh Arabic","Amiri",serif' }
    ],
    ku: [
      { n: 'Harmattan', f: '"Harmattan","Noto Naskh Arabic",sans-serif' },
      { n: function () { return T('رابەر', 'Rabar', 'Rabar', 'رابار'); }, f: '"Kurdish Font","Harmattan","Noto Naskh Arabic",sans-serif' },
      { n: function () { return T('دڵوی', 'Dilowe', 'Dilowe', 'دلوي'); }, f: '"Noto Kufi Arabic","Harmattan",sans-serif' },
      { n: 'Noto Naskh', f: '"Noto Naskh Arabic","Amiri",serif' }
    ],
    de: [
      { n: 'Inter', f: '"Inter","Segoe UI",sans-serif' },
      { n: 'Playfair Display', f: '"Playfair Display",Georgia,serif' },
      { n: 'Cormorant', f: '"Cormorant",Georgia,serif' },
      { n: 'Merriweather', f: '"Merriweather",Georgia,serif' }
    ]
  };
  function faceOf(p) {
    var l = p.fl || 'ar';
    var list = FONT_LIB[l] || FONT_LIB.ar;
    var idx = parseInt(p.fi, 10); if (isNaN(idx)) idx = 0;
    return (list[idx] || list[0]).f;
  }
  var DEF_FONT = { size: 15, lh: 185, w: 400, fl: 'ar', fi: 0 };
  function applyFont(p) {
    p = p || fontPref();
    for (var k in DEF_FONT) if (p[k] == null) p[k] = DEF_FONT[k];
    var face = faceOf(p);
    document.querySelectorAll('.qkHub,.qkReaderBody,.qkRbody').forEach(function (el) {
      el.style.setProperty('--qkf-size', p.size + 'px');
      el.style.setProperty('--qkf-face', face);
      el.style.setProperty('--qkf-lh', String(p.lh / 100));
      el.style.setProperty('--qkf-w', String(p.w || 400));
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
  /* ---------- ⭐ حافظه (memory) : saved ayah + tafsir, TAGGED so other sections never mix ---------- */
  var MEM_KEY = 'quran_v3_memory_v1';
  function memList() { try { return JSON.parse(localStorage.getItem(MEM_KEY) || '[]'); } catch (e) { return []; } }
  function memSave(L) { try { localStorage.setItem(MEM_KEY, JSON.stringify(L)); } catch (e) { } refreshMemory(); }
  function memTag() { return { tafsir: T('📗 تفاسیر', '📗 Tafsire', '📗 Tafsirs', '📗 التفاسير'), qari: T('🔊 قاری', '🔊 Rezitator', '🔊 Reciter', '🔊 القارئ'), ayah: T('📖 ئایەت', '📖 Ayah', '📖 Ayah', '📖 الآية') }; }
  function addMemory(s, a, src) {
    var L = memList(), key = s + ':' + a + ':' + (src || 'none');
    for (var i = 0; i < L.length; i++) if (L[i].k === key) { L.splice(i, 1); memSave(L); toast(T('★ لابرا', '★ entfernt', '★ removed', '★ أُزيل')); return; }
    L.push({ k: key, s: s, a: a, src: src || 'none', tag: 'tafsir', t: Date.now() });
    memSave(L);
    toast(T('★ ئایەت و تەفسیر پاشەکەوت کرا', '★ Ayah &amp; Tafsir gespeichert', '★ Ayah &amp; tafsir saved', '★ تم حفظ الآية والتفسير'));
  }
  function refreshMemory() {
    var n = memList().length;
    document.querySelectorAll('.qkTb.mem .bd').forEach(function (b) { b.textContent = nd(n); });
    var box = document.getElementById('qkMemBox');
    if (box && window.__qkMemRender) window.__qkMemRender(box);
  }
  function openMemory() {
    var old = document.getElementById('qkMemOv'); if (old) old.remove();
    var ov = document.createElement('div');
    ov.className = 'qkScrim'; ov.id = 'qkMemOv';
    ov.innerHTML = '<div class="qkCard"><div class="qkHd"><b>⭐ ' + T('پاشەکەوتەکان', 'Gespeichert', 'Saved', 'المحفوظات') + '</b><button type="button" class="qkX" id="qkMemX">✕</button></div>'
      + '<div class="qkSearch"><span>🔍</span><input id="qkMemQ" placeholder="' + T('گەڕان لە پاشەکەوتەکاندا…', 'In Gespeichertem suchen…', 'Search saved…', 'البحث في المحفوظات…') + '"></div>'
      + '<div class="qkList" id="qkMemBox" style="max-height:56vh"></div></div>';
    document.body.appendChild(ov);
    QkL.push(ov, function () { ov.remove(); });
    function render(box) {
      var q = (document.getElementById('qkMemQ') || {}).value || '';
      q = q.trim();
      var tags = memTag(), L = memList();
      var groups = {};
      L.forEach(function (it) {
        var nm = surahName(it.s) || '', txt = (nm + ' ' + nda(it.a));
        if (q && txt.indexOf(q) < 0 && nm.indexOf(q) < 0) return;
        (groups[it.tag || 'tafsir'] = groups[it.tag || 'tafsir'] || []).push(it);
      });
      var html = '';
      Object.keys(tags).forEach(function (k) {
        html += '<div class="qkMemTag">' + tags[k] + ' · ' + (groups[k] ? groups[k].length : 0) + '</div>';
        (groups[k] || []).forEach(function (it) {
          html += '<div class="qkMemRow"><div class="a">' + nda(it.s) + '</div>'
            + '<div class="t">' + esc(surahName(it.s)) + ' · ' + T('ئایەت', 'Vers', 'Ayah', 'الآية') + ' ' + nda(it.a)
            + '<span>' + T('سیو بۆ', 'gespeichert für', 'saved for', 'محفوظ لـ') + ' ' + esc(srcName(it.src)) + '</span></div>'
            + '<div class="x" data-k="' + esc(it.k) + '">✕</div></div>';
        });
      });
      if (!L.length) html = '<div class="qkShint">' + T('ھیچ پاشەکەوتێک نییە', 'Nichts gespeichert', 'Nothing saved', 'لا شيء محفوظ') + '</div>';
      box.innerHTML = html;
      box.querySelectorAll('.x').forEach(function (x) {
        x.addEventListener('click', function () {
          memSave(memList().filter(function (it) { return it.k !== x.getAttribute('data-k'); }));
          render(box);
        });
      });
    }
    window.__qkMemRender = render;
    render(ov.querySelector('#qkMemBox'));
    ov.querySelector('#qkMemQ').addEventListener('input', function () { render(ov.querySelector('#qkMemBox')); });
    ov.querySelector('#qkMemX').addEventListener('click', function () { QkL.close(ov); });
    ov.addEventListener('click', function (ev) { if (ev.target === ov) QkL.close(ov); });
    refreshMemory();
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
    /* ===== r72 : glassmorphism design ===== */
    '.qkHub{direction:inherit;padding:30px 4px 236px;position:relative}',
    '.qkHub:before{content:"";position:absolute;left:50%;top:-70px;width:min(620px,130%);height:380px;transform:translateX(-50%);background:radial-gradient(58% 58% at 50% 42%,rgba(212,175,55,.15),rgba(212,175,55,0) 72%);pointer-events:none}',

    /* ---- ayah : NO frame, plain, small, 1-2 lines (★7) ---- */
    '.qkAyah{direction:rtl;text-align:center;font-family:var(--qkf-face,"KFGQPC Uthman Taha Naskh","Amiri","Scheherazade New",serif);font-size:calc(var(--qkf-size,15px) * 1.36);line-height:var(--qkf-lh,1.85);font-weight:var(--qkf-w,600);color:#f7e7bd;text-shadow:0 0 22px rgba(255,204,110,.14),0 2px 8px rgba(0,0,0,.5);margin:0 6px;transition:font-size .22s ease,font-family .22s ease,line-height .22s ease}',
    '.qkBasm{direction:rtl;text-align:center;font-family:"Amiri Quran","Scheherazade New",serif;font-size:calc(var(--qkf-size,15px) * 1.02);color:#ffe0a2;opacity:.9;margin:0 0 5px;text-shadow:0 0 16px rgba(255,204,110,.16)}',
    '/* real clamp : exactly 2 lines — never overflows (★7.2) */',
    '.qkClamp{overflow:hidden;max-height:calc(2 * var(--qkf-lh,1.85) * 1em)}',
    '.qkClamp[data-open="1"]{max-height:none;overflow:visible}',
    '/* small continuation mark (★7.3 / ★7.6) */',
    '.qkMore{display:inline-flex;align-items:center;justify-content:center;gap:3px;padding:1px 9px;border-radius:9px;cursor:pointer;font-size:.52rem;font-weight:800;letter-spacing:.3px;color:#ffd98a;background:rgba(255,204,110,.1);border:1px solid rgba(255,204,110,.26);font-family:inherit;white-space:nowrap;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:background .16s,color .16s}',
    '.qkMore:hover{background:rgba(255,204,110,.18)}',
    '.qkMore[data-open="1"]{color:#fff1d2;background:rgba(255,204,110,.17)}',
    '.qkMoreC{text-align:center;min-height:0}',

    /* ---- divider (kept — user approved) ---- */
    '.qkDiv{display:flex;align-items:center;justify-content:center;gap:11px;margin:14px 8px 12px;pointer-events:none}',
    '.qkDiv i{height:1px;flex:1;max-width:112px;background:linear-gradient(90deg,transparent,rgba(212,175,55,.6))}',
    '.qkDiv b{color:#d9b45e;font-size:.78rem;opacity:.8}',

    /* ---- tafsir ---- */
    '.qkTf{direction:inherit;font-weight:var(--qkf-w,400);font-family:var(--qkf-face,"KFGQPC Uthman Taha Naskh","Amiri","Scheherazade New",serif);font-size:var(--qkf-size,15px);line-height:var(--qkf-lh,1.85);text-align:justify;color:#c6d3e2;white-space:pre-line;margin:0 6px;transition:font-family .22s ease,font-size .22s ease,line-height .22s ease}',
    '.qkTf p{margin:0 0 .8em}',
    '.qkNote{margin-top:11px;font-size:.76rem;color:#9fb2c6;background:rgba(148,163,184,.06);border:1px dashed rgba(212,175,55,.26);border-radius:13px;padding:11px 13px;line-height:1.95}',

    /* ---- top bar : settings / search / memory (compact) ---- */
    '.qkTop{display:flex;align-items:center;gap:6px;margin:0 6px 12px;position:relative;z-index:2}',
    '.qkTb{display:flex;align-items:center;justify-content:center;gap:5px;padding:7px 11px;border-radius:11px;font-size:.72rem;font-weight:800;line-height:19px;color:#dfefff;background:rgba(255,255,255,.1);border:1px solid rgba(165,215,255,.28);cursor:pointer;font-family:inherit;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:background .15s}',
    '.qkTb.mem{background:rgba(255,204,110,.17);border-color:rgba(255,204,110,.44);color:#ffd98a;box-shadow:0 0 16px rgba(255,190,70,.2)}',
    '.qkTb .bd{background:rgba(255,204,110,.3);color:#ffe6b0;border-radius:20px;padding:0 6px;font-size:.6rem;line-height:16px}',
    '.qkGapT{flex:1}',

    /* ---- generic glass sheets / rows ---- */
    '.qkScrim{position:fixed;inset:0;z-index:13700;background:rgba(3,7,13,.72);backdrop-filter:blur(7px) saturate(115%);-webkit-backdrop-filter:blur(7px) saturate(115%);display:flex;align-items:flex-end;justify-content:center;padding-top:12px;box-sizing:border-box}',
    '.qkCard{width:100%;max-width:520px;background:rgba(126,182,235,.13);backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);border:1px solid rgba(165,215,255,.32);border-radius:22px 22px 0 0;box-shadow:0 -14px 50px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.3);max-height:calc(100vh - 20px);display:flex;flex-direction:column;overflow:hidden}',
    '.qkHd{display:flex;align-items:center;gap:8px;padding:12px 13px 8px}',
    '.qkHd b{flex:1;min-width:0;font-size:.92rem;color:#eaf6ff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:900}',
    '.qkX{width:29px;height:29px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.12);color:#cfe4f7;cursor:pointer;font-size:.72rem;font-family:inherit}',
    '.qkBack{margin:10px 12px 13px;min-height:45px;border-radius:13px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#e2e8f0;font-family:inherit;font-size:.84rem;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px}',
    '.qkSearch{display:flex;align-items:center;gap:8px;margin:9px 12px 7px;background:rgba(255,255,255,.1);border:1px solid rgba(165,215,255,.3);border-radius:12px;padding:9px 12px}',
    '.qkSearch input{flex:1;min-width:0;background:transparent;border:0;outline:none;color:#e8f2fb;font-family:inherit;font-size:.78rem}',
    '.qkSearch input::placeholder{color:#8fb4d6}',
    '.qkTabs{display:flex;gap:5px;padding:9px 11px 3px}',
    '.qkTab{flex:1;text-align:center;font-size:.72rem;font-weight:800;padding:7px 3px;border-radius:11px;color:#cbe4f8;background:rgba(255,255,255,.09);border:1px solid rgba(165,215,255,.22);cursor:pointer;font-family:inherit;touch-action:manipulation}',
    '.qkTab.on{background:rgba(140,205,255,.32);border-color:rgba(165,215,255,.62);color:#fff;box-shadow:0 0 13px rgba(110,190,255,.3)}',
    '.qkList{padding:8px 11px 14px;overflow:auto;-webkit-overflow-scrolling:touch}',
    '.qkSrow{width:100%;display:flex;align-items:center;gap:10px;padding:9px 11px;margin-bottom:6px;border-radius:13px;background:rgba(255,255,255,.08);border:1px solid rgba(165,215,255,.2);text-align:start;font-family:inherit;color:#e6eef7;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:background .14s,border-color .14s}',
    '.qkSrow:hover{background:rgba(140,205,255,.2)}',
    '.qkSrow.on{background:rgba(140,205,255,.3);border-color:rgba(165,215,255,.66);box-shadow:0 0 15px rgba(110,190,255,.32),inset 0 1px 0 rgba(255,255,255,.32)}',
    '.qkAya{display:block;font-family:"Amiri",serif;font-size:.86rem;line-height:1.9;color:#e2d3ae;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.qkSnum{width:31px;height:31px;flex:0 0 auto;border-radius:10px;display:grid;place-items:center;font-size:.72rem;font-weight:900;background:rgba(255,204,110,.16);color:#ffd98a}',
    '.qkSmain{flex:1;min-width:0}',
    '.qkSmain b{display:block;font-family:"Amiri","Scheherazade New","KFGQPC Uthman Taha Naskh",serif;font-size:1.02rem;line-height:1.75;color:#f2dcb0;font-weight:700}',
    '.qkSmain span{display:block;font-family:inherit;font-size:.61rem;color:#8fb4d6;line-height:1.7}',
    '.qkSdl{width:27px;height:27px;flex:0 0 auto;border-radius:9px;display:grid;place-items:center;font-size:.72rem}',
    '.qkSdl.ok{background:rgba(52,211,153,.22);border:1px solid rgba(52,211,153,.5);color:#7ef0b8}',
    '.qkSdl.dl{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);color:#a8c2d8}',
    '.qkShint{padding:2px 3px 8px;font-size:.63rem;color:#8fb4d6;display:flex;gap:6px;flex-wrap:wrap}',
    '.qkShint b{color:#ffd98a;background:rgba(255,204,110,.13);border:1px solid rgba(255,204,110,.32);padding:3px 10px;border-radius:13px;font-size:.66rem}',

    /* ---- pen : compact, sliders + fonts by language ---- */
    '.qkPenCard{width:100%;max-width:520px;background:rgba(126,182,235,.13);backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);border:1px solid rgba(165,215,255,.32);border-radius:22px 22px 0 0;box-shadow:0 -14px 50px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.3);max-height:calc(100vh - 20px);overflow:auto;padding-bottom:2px;overscroll-behavior:contain}',
    '.qkPreview{margin:8px 11px 3px;padding:9px 10px;border-radius:13px;text-align:center;background:rgba(255,255,255,.08);border:1px solid rgba(165,215,255,.24)}',
    '.qkPreview .l1{color:#f3dfae;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;line-height:1.9;font-size:calc(var(--qkf-size,15px) * 1.15)}',
    '.qkPreview .cap{font-size:.62rem;color:#8fa6bd;letter-spacing:.3px}',
    '/* the action row must stay reachable whatever the screen height */',
    '.qkActs{position:sticky;bottom:0;display:flex;gap:8px;padding:11px 12px 6px;background:linear-gradient(180deg,rgba(9,18,28,0),rgba(9,18,28,.94) 26%)}',
    '.qkPreview .cap{font-size:.57rem;color:#8fb4d6;margin-top:7px;display:block}',
    '.qkSlrow{margin:0 12px 9px}',
    '.qkSltop{display:flex;justify-content:space-between;font-size:.63rem;color:#a8c7e2;margin-bottom:2px}',
    '.qkSltop b{color:#cfe4f7;font-size:.63rem}',
    '.qkSl{position:relative;height:26px;display:flex;align-items:center}',
    '.qkSl input{-webkit-appearance:none;appearance:none;width:100%;height:6px;border-radius:20px;background:linear-gradient(90deg,#7fd3ff var(--fill,50%),rgba(255,255,255,.16) var(--fill,50%));outline:none}',
    '.qkSl input::-webkit-slider-thumb{-webkit-appearance:none;width:21px;height:21px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#fff,#bfe4ff 55%,#7cc3f5);cursor:pointer;border:2px solid rgba(255,255,255,.85);box-shadow:0 4px 13px rgba(0,0,0,.45),0 0 15px rgba(126,200,255,.5)}',
    '.qkSl input::-moz-range-thumb{width:21px;height:21px;border-radius:50%;background:#dcefff;border:2px solid #fff;cursor:pointer}',
    '.qkFrow{display:flex;align-items:center;gap:8px;padding:6px 10px;margin:0 0 5px;border-radius:11px;background:rgba(255,255,255,.08);border:1px solid rgba(165,215,255,.2);cursor:pointer;touch-action:manipulation}',
    '.qkFrow.on{background:rgba(140,205,255,.3);border-color:rgba(165,215,255,.66);box-shadow:0 0 15px rgba(110,190,255,.32),inset 0 1px 0 rgba(255,255,255,.32)}',
    '.qkFrow .sm{flex:1;min-width:0;font-size:.96rem;color:#f2ddb0;line-height:1.75;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
    '.qkFrow .nm{flex:0 0 auto;font-size:.61rem;color:#a9c7e2}',
    '.qkFrow .rd{width:15px;height:15px;border-radius:50%;border:1.8px solid rgba(165,215,255,.5);flex:0 0 auto}',
    '.qkFrow.on .rd{background:radial-gradient(circle,#fff,#7fd3ff);border-color:#fff;box-shadow:0 0 11px rgba(126,200,255,.7)}',
    '.qkLab{font-size:.72rem;font-weight:900;color:#cfe4f7;margin:11px 12px 7px;display:flex;align-items:center;gap:6px}',
    '.qkLab i{width:18px;height:18px;border-radius:6px;background:rgba(140,205,255,.28);display:grid;place-items:center;font-style:normal;font-size:.56rem}',
    '.qkActs{display:flex;gap:8px;padding:11px 13px 4px}',
    '.qkBtn{flex:1;text-align:center;font-size:.82rem;font-weight:900;padding:11px 0;border-radius:12px;cursor:pointer;font-family:inherit;border:0}',
    '.qkBtn.pri{background:linear-gradient(150deg,#8fd8ff,#4a9fe0);color:#04222f;box-shadow:0 7px 20px rgba(80,170,240,.32)}',
    '.qkBtn.sec{flex:0 0 42%;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);color:#dcecf8}',

    /* ---- memory / saved ---- */
    '.qkMemTag{display:inline-flex;align-items:center;gap:5px;font-size:.62rem;padding:3px 9px;border-radius:13px;background:rgba(255,204,110,.14);border:1px solid rgba(255,204,110,.34);color:#ffd98a;margin:2px 2px 7px}',
    '.qkMemRow{display:flex;align-items:center;gap:9px;padding:8px 10px;margin-bottom:6px;border-radius:11px;background:rgba(255,255,255,.06);border:1px solid rgba(165,215,255,.18)}',
    '.qkMemRow .a{width:22px;height:22px;border-radius:8px;display:grid;place-items:center;font-size:.58rem;background:rgba(255,204,110,.16);color:#ffd98a;border:1px solid rgba(255,204,110,.3);flex:0 0 auto}',
    '.qkMemRow .t{flex:1;min-width:0;font-family:"Amiri","Scheherazade New",serif;font-size:.82rem;color:#e2d3ae;line-height:1.9}',
    '.qkMemRow .t span{display:block;font-family:inherit;font-size:.56rem;color:#8fb4d6}',
    '.qkMemRow .x{width:22px;height:22px;border-radius:8px;display:grid;place-items:center;font-size:.58rem;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);color:#c7d8e8;cursor:pointer}',

    /* =================== PLAYER =================== */
    '.qkPl{position:fixed;right:14px;bottom:14px;width:58px;height:58px;z-index:8300;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;transition:transform .32s cubic-bezier(.22,1,.36,1),width .28s ease,height .28s ease}',
    '.qkPl *{touch-action:none;user-select:none;-webkit-user-select:none}',
    'body.qkPlUp .qkPl{bottom:22px}',
    '.qkArcw{position:absolute;left:50%;top:50%;width:0;height:0}',

    /* dark halo so the arc reads over the dimmed page */
    'body.qkPlUp .qkArcw:before,body.qkPlDial .qkArcw:before{content:"";position:absolute;left:0;top:0;width:560px;height:560px;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(3,9,17,.84),rgba(3,9,17,.5) 42%,rgba(3,9,17,0) 70%);pointer-events:none;z-index:-1}',
    'body.qkPlUp #qkHub,body.qkPlDial #qkHub{filter:brightness(.2) saturate(.42) blur(1.2px);transition:filter .3s ease}',

    /* the ball */
    '.qkCore{position:absolute;inset:0;border:0;padding:0;background:transparent;cursor:pointer;display:grid;place-items:center;outline:none}',
    '.qkBall{position:absolute;left:50%;top:50%;width:100%;height:100%;transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(circle at 34% 28%,#4be6d6,#0e8d86 58%,#074f4e);border:1.8px solid rgba(255,214,130,.62);box-shadow:0 16px 44px rgba(0,0,0,.55),inset 0 2px 0 rgba(255,235,180,.4),0 0 50px rgba(240,190,90,.26);transition:width .28s ease,height .28s ease}',
    '.qkCore svg.arc{position:absolute;left:50%;top:50%;width:112%;height:112%;transform:translate(-50%,-50%) rotate(-90deg);z-index:2;pointer-events:none}',
    '.qkCore svg.arc .bg{fill:none;stroke:rgba(140,220,220,.16);stroke-width:4}',
    '.qkCore svg.arc .pg{fill:none;stroke:#5ff0e2;stroke-width:4;stroke-linecap:round;stroke-dasharray:157;stroke-dashoffset:157;transition:stroke-dashoffset .45s linear}',
    '.qkCore .ico{position:relative;z-index:3;color:#fff;font-size:1.02rem;transform:translateX(1px)}',

    /* decorative ring around the ball (no equalizer) */
    '.qkDeco{position:absolute;left:50%;top:50%;width:130%;height:130%;transform:translate(-50%,-50%);border-radius:50%;background:conic-gradient(from 0deg,rgba(255,204,110,.3),rgba(255,204,110,0) 22%,rgba(255,204,110,.32) 50%,rgba(255,204,110,0) 74%,rgba(255,204,110,.3));-webkit-mask:radial-gradient(circle,transparent 62%,#000 63%,#000 71%,transparent 72%);mask:radial-gradient(circle,transparent 62%,#000 63%,#000 71%,transparent 72%);pointer-events:none;z-index:1;animation:qkSpin 24s linear infinite}',
    '.qkDeco2{position:absolute;left:50%;top:50%;width:152%;height:152%;transform:translate(-50%,-50%);border-radius:50%;border:1px solid rgba(165,215,255,.18);pointer-events:none;z-index:0}',
    'body.qkPlUp .qkDeco,body.qkPlUp .qkDeco2,body.qkPlDial .qkDeco,body.qkPlDial .qkDeco2{display:none}',
    '@keyframes qkSpin{to{transform:translate(-50%,-50%) rotate(360deg)}}',

    /* sparks */
    '.qkSp{position:absolute;left:50%;top:50%;width:4px;height:4px;border-radius:50%;background:#ffd15c;box-shadow:0 0 11px #ffb64a;pointer-events:none;opacity:0;z-index:3}',
    'body.qkPlaying .qkSp{animation:qkFly 2.6s ease-in-out infinite}',
    '@keyframes qkFly{0%{transform:translate(0,0) rotate(var(--r)) translateY(-26px) scale(.4);opacity:0}22%{opacity:.95}100%{transform:translate(0,0) rotate(var(--r)) translateY(-46px) scale(1.15);opacity:0}}',

    /* minis : star + repeat = icons only */
    '.qkMini{position:absolute;width:37px;height:37px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:inherit;font-size:.84rem;color:#dfefff;background:rgba(126,182,235,.15);backdrop-filter:blur(11px);-webkit-backdrop-filter:blur(11px);border:1.5px solid rgba(165,215,255,.4);cursor:pointer;opacity:0;transform:scale(.3);pointer-events:none;transition:opacity .25s ease,transform .25s ease,filter .15s;z-index:4;padding:0;touch-action:manipulation;-webkit-tap-highlight-color:transparent;box-shadow:0 8px 20px rgba(0,0,0,.45),0 0 16px rgba(110,190,255,.16)}',
    '.qkMini.on,.qkMini:hover{filter:brightness(1.22)}',
    '.qkMini.star{color:#ffd15c;border-color:rgba(255,209,92,.55);box-shadow:0 8px 20px rgba(0,0,0,.45),0 0 20px rgba(255,190,70,.3)}',
    '.qkMini.mm4{color:#ffd98a;border-color:rgba(255,204,110,.5)}',
    '.qkMini small{font-size:.58rem;font-weight:900;color:inherit}',
    'body.qkPlaying .qkMini,body.qkPlPaused .qkMini{opacity:1;transform:scale(1);pointer-events:auto}',
    'body.qkPlUp .qkMini,body.qkPlDial .qkMini{opacity:0!important;transform:scale(.3)!important;pointer-events:none!important}',

    /* two arrows at TOP of the circle (Quran starts from right) */
    '.qkArrows{position:absolute;left:50%;top:-132%;transform:translateX(-50%);display:none;gap:78px;align-items:center}',
    'body.qkPlaying .qkArrows{display:flex}',
    'body.qkPlUp .qkArrows,body.qkPlDial .qkArrows{display:none!important}',
    '.qkAr{width:35px;height:35px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:.86rem;color:#dfefff;background:rgba(126,182,235,.15);backdrop-filter:blur(11px);-webkit-backdrop-filter:blur(11px);border:1.5px solid rgba(165,215,255,.42);cursor:pointer;padding:0;font-family:inherit;touch-action:manipulation;-webkit-tap-highlight-color:transparent;box-shadow:0 8px 20px rgba(0,0,0,.45),0 0 16px rgba(110,190,255,.18);z-index:5}',
    '.qkAr.r{color:#ffd98a;border-color:rgba(255,204,110,.44)}',

    /* ---- menu bubbles : ARC ON THE LEFT ---- */
    '.qkBub{position:absolute;width:62px;height:62px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;background:rgba(126,182,235,.15);backdrop-filter:blur(13px) saturate(150%);-webkit-backdrop-filter:blur(13px) saturate(150%);border:1.7px solid rgba(165,215,255,.42);cursor:pointer;left:0;top:0;opacity:0;transform:translate(-50%,-50%) scale(.4);pointer-events:none;transition:opacity .3s ease,transform .34s cubic-bezier(.22,1.2,.36,1),filter .15s;padding:0;z-index:4;box-shadow:0 9px 26px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.3),0 0 22px rgba(110,190,255,.18)}',
    '.qkBub:hover{filter:brightness(1.2)}',
    'body.qkPlUp .qkBub{opacity:1;transform:translate(-50%,-50%) scale(1);pointer-events:auto}',
    '.qkBub s{font-style:normal;font-family:inherit;font-size:.55rem;font-weight:800;color:#e8d6a6;letter-spacing:.1px;white-space:nowrap}',
    '.qkBub .o{display:flex;align-items:center;justify-content:center}',
    '.qkB1{--bx:-108px;--by:-26px;transition-delay:.02s}',
    '.qkB2{--bx:-166px;--by:-92px;transition-delay:.07s}',
    '.qkB3{--bx:-202px;--by:-166px;transition-delay:.12s}',
    '.qkB4{--bx:-216px;--by:-246px;transition-delay:.17s}',
    '/* the arc is placed with left/top by layoutArc() - no transform stacking */',
    '.qkBubL{position:absolute;transform:translate(-50%,-50%);pointer-events:none;opacity:0;transition:opacity .3s ease .04s;z-index:3}',
    'body.qkPlUp .qkBubL{opacity:1}',

    /* ---- AYAH NUMBERS on a curve (swipe-left) ---- */
    '.qkDial{position:absolute;left:0;top:0;width:0;height:0}',
    '.qkDn{position:absolute;font-family:var(--qkf-face,"Noto Naskh Arabic","Amiri",serif);font-size:.92rem;font-weight:700;color:#dfefff;transform:translate(-50%,-50%);transition:color .16s,background .16s,box-shadow .16s;white-space:nowrap;border-radius:50%;width:38px;height:38px;display:grid;place-items:center;background:rgba(126,182,235,.15);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1.6px solid rgba(165,215,255,.4);box-shadow:0 8px 22px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.28),0 0 16px rgba(110,190,255,.16);cursor:pointer;user-select:none}',
    '.qkDn.far{opacity:.38}',
    '.qkDn.on{color:#3a2405;background:radial-gradient(circle at 34% 28%,#ffe9a8,#e0a63a 62%,#b47c1c);border:2.2px solid rgba(255,236,190,.92);width:50px;height:50px;font-size:1.08rem;font-weight:700;box-shadow:0 14px 38px rgba(0,0,0,.55),0 0 42px rgba(255,196,80,.62),inset 0 2px 0 rgba(255,248,224,.75)}',
    '.qkDialHint{position:absolute;left:0;top:calc(1.34 * 132px);transform:translateX(-50%);white-space:nowrap;font-size:.62rem;color:#cfe0f2;background:rgba(126,182,235,.16);backdrop-filter:blur(11px);-webkit-backdrop-filter:blur(11px);border:1px solid rgba(165,215,255,.3);border-radius:14px;padding:3px 12px;opacity:0;transition:opacity .25s ease}',
    'body.qkPlDial .qkDialHint{opacity:1}',

    /* ---- pen floating icon (kept, tiny) ---- */
    '.qkPenFloat{position:absolute;inset-block-start:0;inset-inline-end:2px;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,204,110,.34);background:rgba(255,204,110,.1);color:#f2d489;display:flex;align-items:center;justify-content:center;cursor:pointer;opacity:.9;z-index:3;box-shadow:0 4px 14px rgba(0,0,0,.32),0 0 14px rgba(255,204,110,.16)}',

    /* ---- readers ---- */
    '.qkReader{position:fixed;inset:0;z-index:13300;background:#05090e;display:flex;flex-direction:column}',
    '.qkReaderHd{display:flex;align-items:center;gap:7px;padding:11px 11px 9px;background:rgba(126,182,235,.13);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-bottom:1px solid rgba(165,215,255,.28);flex-wrap:wrap}',
    '.qkReaderBody{flex:1;min-height:0;overflow:auto;padding:12px 13px;font-weight:var(--qkf-w,400);font-family:var(--qkf-face,"Amiri","Scheherazade New",serif);font-size:calc(var(--qkf-size,18px) + 1px);line-height:var(--qkf-lh,2.05);color:#e6eef7;background:radial-gradient(120% 85% at 50% 0%,#0e2233,#060c13 72%)}',
    '.qkReaderBody p{margin:0 0 .82em}',
    '.qkReaderBody .qkHead{color:#ffe0a2;font-weight:900;text-align:center;font-size:1.12em;margin-bottom:.7em}',
    '.qkRchip{display:inline-flex;align-items:center;gap:5px;padding:7px 11px;border-radius:11px;font-size:.72rem;font-weight:800;color:#dfefff;background:rgba(255,255,255,.1);border:1px solid rgba(165,215,255,.26);cursor:pointer;font-family:inherit}',
    '.qkRchip.on{background:rgba(140,205,255,.32);border-color:rgba(165,215,255,.62);color:#fff}',
    '.qkRnav{display:flex;align-items:center;gap:8px;padding:10px 12px;background:rgba(126,182,235,.13);border-top:1px solid rgba(165,215,255,.26);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px)}',

    /* ---- pdf reader ---- */
    '.qkPdf{position:fixed;inset:0;z-index:13500;background:#05090e;display:flex;flex-direction:column}',
    '.qkPdfHd{display:flex;align-items:center;gap:7px;padding:11px 11px 9px;background:rgba(126,182,235,.13);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-bottom:1px solid rgba(165,215,255,.28)}',
    '.qkPdfStage{flex:1;min-height:0;overflow:auto;display:flex;align-items:center;justify-content:center;padding:12px;background:radial-gradient(120% 85% at 50% 0%,#0e2233,#060c13 72%)}',
    '.qkPaper{background:#faf4e4;border:1px solid rgba(212,175,55,.5);box-shadow:0 18px 52px rgba(0,0,0,.6),0 0 40px rgba(255,204,110,.14);padding:14px;border-radius:4px;position:relative}',
    '.qkPdfFt{display:flex;align-items:center;gap:8px;padding:10px 12px 4px}',
    '.qkPdfHint{padding:0 12px 10px;font-size:.6rem;color:#8fa3b8;text-align:center}',
    '.qkChip.gold{border-color:rgba(255,204,110,.45);background:rgba(255,204,110,.12);color:#ffe0a2}',

    /* misc */
    '.qkHub button,.qkHub .qkSrow,.qkTab,.qkFrow,.tsh-row{touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
    '.qkExp{display:inline-flex;align-items:center;gap:6px;margin:10px 4px 0;font-size:.72rem;font-weight:800;color:#dcb964;background:transparent;border:0;padding:4px 2px;cursor:pointer;font-family:inherit;letter-spacing:.2px}',
    '.qkExp:before{content:"";width:6px;height:6px;transform:rotate(45deg);background:rgba(212,175,55,.6);border-radius:1px}'
  ].join('');

  /* icons (vector) */
  var IC = {
    surah: '<svg viewBox="0 0 40 40" style="width:30px;height:30px"><path d="M8 30l24 6M32 30L8 36" stroke="#8b5a2b" stroke-width="3" stroke-linecap="round"/><path d="M20 12c-3.6-2.6-8.4-3.1-12-2.4v15c3.6-.7 8.4-.2 12 2.4 3.6-2.6 8.4-3.1 12-2.4v-15c-3.6-.7-8.4-.2-12 2.4z" fill="#166534"/><path d="M20 10.6C16.4 8 11.6 7.5 8 8.2v15c3.6-.7 8.4-.2 12 2.4 3.6-2.6 8.4-3.1 12-2.4v-15c-3.6-.7-8.4-.2-12 2.4z" fill="#f5f0dc"/><path d="M20 10.6v15" stroke="#166534" stroke-width="1.4"/><path d="M10.5 11.5c2.6-.4 5.6-.1 7.8 1.2M21.7 12.7c2.2-1.3 5.2-1.6 7.8-1.2" stroke="#1c7a45" stroke-width="1" fill="none"/><path d="M10.5 15.5c2.6-.4 5.6-.1 7.8 1.2M21.7 16.7c2.2-1.3 5.2-1.6 7.8-1.2" stroke="#c9b45e" stroke-width=".8" fill="none" opacity=".8"/><circle cx="20" cy="5.6" r="1.7" fill="#fde68a"/><path d="M20 2.6a3 3 0 1 0 2.2 5 3.6 3.6 0 1 1-2.2-5z" fill="#fde68a"/></svg>',
    tafsir: '<svg viewBox="0 0 40 40" style="width:26px;height:26px"><path d="M20 11c-3.4-2.4-8-2.9-11.4-2.2v14.6c3.4-.7 8-.2 11.4 2.2 3.4-2.4 8-2.9 11.4-2.2V8.8C28 8.1 23.4 8.6 20 11z" fill="#e9d8a6"/><path d="M20 11v14.6" stroke="#7c5c1e" stroke-width="1.2"/><path d="m20 4 1.2 2.6L24 7.4l-2 1.9.5 2.7-2.5-1.3-2.5 1.3.5-2.7-2-1.9 2.8-.8z" fill="#fde68a"/></svg>',
    qari: '<svg viewBox="0 0 24 24" style="width:22px;height:22px"><path fill="#fde68a" d="M12 14a3.5 3.5 0 0 0 3.5-3.5v-5a3.5 3.5 0 1 0-7 0v5A3.5 3.5 0 0 0 12 14zm6-3.5a6 6 0 0 1-12 0H4a8 8 0 0 0 7 7.95V21h2v-2.55A8 8 0 0 0 20 10.5z"/></svg>',
    pen: '<svg viewBox="0 0 24 24" style="width:19px;height:19px"><path fill="#fde68a" d="M3 21l1.2-4.2L15.5 5.9a2 2 0 0 1 2.8 0l.8.8a2 2 0 0 1 0 2.8L7.8 20 3 21zm11-13.2L5.4 16.4l-.7 2.4 2.4-.7L17.8 8.5l-1.4-1.4-1.4.7zM18.3 6.7l.8-.8-1.8-1.8-.8.8 1.8 1.8z"/></svg>'
  };

  /* ---------- repeat ---------- */
  /* ---------- repeat : ١ → ٢ → ٣ → ٤ → ٥ → ∞ (cycles ON the button, nothing opens) ---------- */
  var REP = [1, 2, 3, 4, 5, 'inf'];
  function repMode() { var v = st().qkRep; return (v == null ? 1 : v); }
  function repLabel() {
    var m = repMode();
    return '<small>' + (m === 'inf' ? '∞' : nda(m) + '×') + '</small>';
  }
  function repNext() {
    var i = REP.indexOf(repMode());
    var m = REP[(i + 1) % REP.length];
    st().qkRep = m;
    var b = document.getElementById('qkRep');
    if (b) b.innerHTML = repLabel();
    toast(T('دووبارە: ' + (m === 'inf' ? '∞' : m) + '×', 'Wiederholung: ' + (m === 'inf' ? '∞' : m) + '×', 'Repeat: ' + (m === 'inf' ? '∞' : m) + '×', 'التكرار: ' + (m === 'inf' ? '∞' : m) + '×'));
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
    /* single-flight : two overlapping runs used to bind the same handlers twice,
       and one tap then toggled “more” twice, cancelling itself out */
    if (paintBusy) { paintAgain = true; return; }
    paintBusy = true;
    try { await paintInner(); }
    finally {
      paintBusy = false;
      if (paintAgain) { paintAgain = false; paint(); }
    }
  }
  async function paintInner() {
    var box = document.getElementById('qkHub');
    if (!box) return;
    var s = surah(), a = ayah(), ed = edition();
    /* changing surah / ayah / source resets the fold state BEFORE it is restored */
    if (moreOpen.key !== (ed + '|' + s + '|' + a)) { moreOpen.ayah = false; moreOpen.tf = false; moreOpen.key = ed + '|' + s + '|' + a; }
    var v = verseAt(s, a);
    /* ---- item 7 : ayah has NO frame, sits at the top, 1–2 lines, small “more” mark ----
       basmala : shown when a surah is opened (first ayah under it) — NOT on a word-search jump */
    var showBasmala = (a === 1 && s !== 1 && st().qkBasmala !== false);
    box.innerHTML = ''
      + '<div class="qkTop">'
      +   '<button type="button" class="qkTb mem" id="qkMemBtn">⭐ ' + T('پاشەکەوت', 'Gespeichert', 'Saved', 'المحفوظات') + ' <span class="bd">' + nd(memList().length) + '</span></button>'
      +   '<span class="qkGapT"></span>'
      +   '<button type="button" class="qkTb" id="qkPenBtn2" title="' + T('قەڵەم و نووسین', 'Schrift &amp; Darstellung', 'Pen &amp; writing', 'القلم والكتابة') + '">' + IC.pen + '</button>'
      + '</div>'
      + (showBasmala ? '<div class="qkBasm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : '')
      + '<div class="qkAyah qkClamp" id="qkAyah">﴿ ' + esc(noBasm(v.ar || '')) + ' ﴾</div>'
      + '<div class="qkMoreC"><button type="button" class="qkMore" id="qkExpAyah"></button></div>'
      + '<div class="qkDiv"><i></i><b>❖</b><i></i></div>'
      + '<div id="qkTfWrap"></div>';
    var tfWrap = box.querySelector('#qkTfWrap');

    if (ed === 'none') {
      tfWrap.innerHTML = '<div class="qkNote">' + T('تەفسیرێک هەڵبژێرە — لە مێنۆی پەخشکەر (بۆ ژۆر بیکێشە).', 'Wähle einen Tafsir im Menü des Players (nach oben ziehen).', 'Choose a tafsir from the player menu (drag up).', 'اختر تفسيرًا من قائمة المشغّل.') + '</div>';
    } else if (DETAIL[ed]) {
      if (status(ed) !== 'ok') {
        tfWrap.innerHTML = '<div class="qkNote">' + esc(srcName(ed)) + ' — ' + T('بەم زووانە.', 'Bald verfügbar.', 'Coming soon.', 'قريبًا.') + '</div>';
      } else {
        var pv = await detailPreview(ed, s, a);
        tfWrap.innerHTML = '<div class="qkTf qkClamp">' + (pv ? paras(pv.slice(0, 900)) : '<p>' + T('دەق ئامادە دەکرێت…', 'Text wird geladen…', 'Loading…', 'جارٍ التحميل…') + '</p>') + '</div>'
          + '<div class="qkMoreC"><button type="button" class="qkMore" id="qkExpTf"></button></div>'
          + '<div class="qkMoreC"><button type="button" class="qkExp gold" id="qkOpenReader">' + T('خوێندنەوە لە پەڕەی جیاواز', 'In eigener Seite lesen', 'Read in standalone page', 'اقرأ في صفحة مستقلة') + '</button></div>';
        var ob = box.querySelector('#qkOpenReader');
        once(ob, 'click', function () { openReader(ed); });
        var tf1 = box.querySelector('.qkTf'), mg1 = box.querySelector('#qkExpTf');
        if (mg1) once(mg1, 'click', function () { toggleMore(tf1, mg1, 'tf'); });
        fitMark(tf1, mg1);
        if (moreOpen.tf) toggleMore(tf1, mg1, 'tf');
      }
    } else if (status(ed) === 'ok') {
      var t = await simpleText(ed, s, a);
      tfWrap.innerHTML = '<div class="qkTf qkClamp">' + (t ? paras(t) : '<p>' + T('بۆ ئەم ئایەتە دەق نییە.', 'Kein Text für diesen Vers.', 'No text for this ayah.', 'لا نص لهذه الآية.') + '</p>') + '</div>'
        + '<div class="qkMoreC"><button type="button" class="qkMore" id="qkExpTf"></button></div>';
      var tf2 = tfWrap.querySelector('.qkTf'), mg2 = tfWrap.querySelector('#qkExpTf');
      if (mg2) once(mg2, 'click', function () { toggleMore(tf2, mg2, 'tf'); });
      fitMark(tf2, mg2);
      if (moreOpen.tf) toggleMore(tf2, mg2, 'tf');
    } else {
      tfWrap.innerHTML = '<div class="qkNote">' + srcName(ed) + ' — ' + T('بەم زووانە دەخرێتە روو.', 'Bald verfügbar.', 'Coming soon.', 'قريبًا.') + '</div>';
    }

    var ay = box.querySelector('#qkAyah'), mgA = box.querySelector('#qkExpAyah');
    if (ay && mgA) {
      window.__qkBind = (window.__qkBind || 0) + 1;
      once(mgA, 'click', function () {
        try { toggleMore(ay, mgA, 'ayah'); } catch (e) { }
      });
      fitMark(ay, mgA);
      if (moreOpen.ayah) toggleMore(ay, mgA, 'ayah');
    }
    once(box.querySelector('#qkMemBtn'), 'click', openMemory);
    once(box.querySelector('#qkPenBtn2'), 'click', openPen);

    wire(box);
    lastKey = ed + '|' + s + '|' + a;
    syncChips();
  }

  /* ---- the small “▸ ادامه” mark : really shows / folds the full text (★7.3/4/6) ---- */
  function toggleMore(el, btn, which) {
    if (!el) return;
    var open = el.getAttribute('data-open') === '1';
    el.setAttribute('data-open', open ? '0' : '1');
    if (which) moreOpen[which] = !open;
    if (btn) {
      btn.setAttribute('data-open', open ? '0' : '1');
      btn.textContent = open
        ? ('▸ ' + T('ادامە', 'mehr', 'more', 'المزيد'))
        : ('▾ ' + T('کۆتایی', 'weniger', 'less', 'أقل'));
    }
  }
  /* the mark only appears when the text really is longer than 2 lines */
  function fitMark(el, btn) {
    if (!el || !btn) return;
    el.setAttribute('data-open', '0');
    btn.setAttribute('data-open', '0');
    btn.textContent = '▸ ' + T('ادامە', 'mehr', 'more', 'المزيد');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        /* count real lines : scrollHeight carries a few px of line-box overhang,
           so a line-count test is the only reliable “is it longer than 2 lines?” check */
        var lh = parseFloat(window.getComputedStyle(el).lineHeight) || 20;
        var lines = Math.round(el.scrollHeight / lh);
        btn.style.display = (lines > 2) ? '' : 'none';
      });
    });
  }

  function paras(txt) {
    return esc(txt).split(/\n{2,}/).map(function (p) { return '<p>' + p.replace(/\n/g, '<br>') + '</p>'; }).join('');
  }

  function wire(box) {
    /* ★7: only the small mark expands — tapping the text does nothing */
  }

  function syncChips() { /* item 5: the page is ayah + tafsir only — no chips; state syncs through the player */ }

  /* ---------- text helpers ---------- */
  function normAr(s) {
    return String(s || '')
      .replace(/[ً-ْٰـٓ-ٕۖ-ࣰۭ-ࣿ]/g, '')
      .replace(/[آأإاٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه');
  }
  /* the Quran data prefixes the basmala onto ayah 1 of every surah:
     the ayah body must show the AYAH - the basmala lives on its own line. */
  var BASM_NORM = normAr('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ');
  function noBasm(t) {
    t = String(t || '').replace(/s+/g, ' ').trim();
    if (!t) return t;
    if (normAr(t).indexOf(BASM_NORM) !== 0) return t;
    var len = BASM_NORM.length, acc = 0, i = 0;
    while (i < t.length && acc < len) { acc += normAr(t.charAt(i)).length; i++; }
    /* swallow the diacritics that trail the basmala's last letter */
    while (i < t.length && normAr(t.charAt(i)).length === 0) i++;
    var rest = t.slice(i).trim();
    return rest || t;                       /* surah 1 ayah 1 IS the basmala */
  }
  /* per-surah offline availability of the selected edition */
  function surahHasText(ed, s) {
    try {
      if (ed === 'asan_pukhta' || ed === 'rebar') { var K = window.KURDISH_TAFSIR_DATA || {}; return !!(K[String(s)] && Object.keys(K[String(s)]).length); }
      if (ed === 'nami') { var N = window.NAMI_TAFSIR_TEXT || {}; return !!(N[String(s)] && Object.keys(N[String(s)]).length); }
      if (ed === 'ar_ruh') return true;
      if (ed === 'ar_mawahib') { var M = window.MAWAHIB_TAFSIR || {}; var Ts = M.tafsir || M; return !!(Ts[String(s)]); }
      if (ed === 'ar_muyassar' || ed === 'bubenheim' || ed === 'zaidan' || ed === 'aburida') { var D = window.AUTHENTIC_TAFSIR_DB || {}; return !!D[s + ':1']; }
    } catch (e) {}
    return false;
  }
  function hlAr(raw, nq) {
    if (!nq) return esc(raw || '');
    return esc(raw || '').split(nq).join('<u style="text-decoration-color:#ffd98a;text-underline-offset:3px">' + esc(nq) + '</u>');
  }
  /* ---------- surah / word sheet : TWO searches (★ح) ---------- */
  function openSurahSheet(mode) {
    ensureCSS();
    var old = document.getElementById('qkSurahOv'); if (old) old.remove();
    var ov = document.createElement('div');
    ov.className = 'qkScrim'; ov.id = 'qkSurahOv';
    ov.innerHTML = '<div class="qkCard"><div class="qkHd"><b>' + IC.surah + ' ' + T('سورەت', 'Sure', 'Surah', 'السورة') + '</b><button type="button" class="qkX" id="qkSx">✕</button></div>'
      /* ★ح : exactly 2 searches — surah name / word inside the ayah */
      + '<div class="qkSearch"><span>🔍</span><input id="qkQName" type="search" placeholder="' + T('ناوی سورەت…', 'Surename…', 'Surah name…', 'اسم السورة…') + '" enterkeyhint="search"></div>'
      + '<div class="qkSearch"><span>🔍</span><input id="qkQWord" type="search" placeholder="' + T('وشە لە ئایەتەکەدا…', 'Wort im Vers…', 'Word in the ayah…', 'كلمة في الآية…') + '" enterkeyhint="search"></div>'
      + '<div class="qkList" id="qkSBody" style="max-height:52vh"></div>'
      + '<button type="button" class="qkBack" id="qkSBack">‹ ' + T('گەڕانەوە', 'Zurück', 'Back', 'رجوع') + '</button></div>';
    document.body.appendChild(ov);
    QkL.push(ov, function () { ov.remove(); });

    var qN = ov.querySelector('#qkQName'), qW = ov.querySelector('#qkQWord'), body = ov.querySelector('#qkSBody');

    function stGl(id) {
      var has = status(edition()) === 'ok' ? surahHasText(edition(), id) : false;
      return has ? '<span class="qkSdl ok">✓</span>' : '<span class="qkSdl dl">⤓</span>';
    }
    function surahRow(m) {
      var nmAr = 'سُورَةُ ' + String(m.arabic || m.name || '');
      var cnt = m.versesCount || m.ayahs || (verses(m.id) || []).length || '';
      var meta = nd(cnt) + ' ' + T('ئایەت', 'Verse', 'ayahs', 'آيات');
      if (m.startPage) meta += ' · ' + T('ص‌', 'S.', 'p.', 'ص') + nd(m.startPage);
      return '<button type="button" class="qkSrow" data-s="' + m.id + '">'
        + '<span class="qkSnum">' + nda(m.id) + '</span>'
        + '<span class="qkSmain"><b>' + esc(nmAr) + '</b><span>' + esc(meta) + '</span></span>'
        + stGl(m.id) + '</button>';
    }
    function wordRow(sId, aNum, raw, nq) {
      return '<button type="button" class="qkSrow" data-s="' + sId + '" data-a="' + aNum + '">'
        + '<span class="qkSnum">' + nda(aNum) + '</span>'
        + '<span class="qkSmain"><b>' + esc(surahName(sId)) + ' · ' + T('ئایەت', 'Vers', 'Ayah', 'الآية') + ' ' + nda(aNum) + '</b>'
        + '<span class="qkAya">…' + hlAr(raw, nq) + '…</span></span>'
        + stGl(sId) + '</button>';
    }

    function draw() {
      var nv = normAr(qN.value.trim()), nw = normAr(qW.value.trim());
      var L = surahList(), html = '';

      if (!nv && !nw) {
        html = '<div class="qkShint"><b>' + T('📄 هەموو سورەتەکان', '📄 Alle Suren', '📄 All surahs', '📄 كل السور') + '</b> · ' + nd(L.length) + '</div>';
        for (var i = 0; i < L.length; i++) html += surahRow(L[i]);
        body.innerHTML = html; wireRows(); return;
      }

      /* ---- 1. surah-name matches come FIRST ---- */
      if (nv) {
        var low = qN.value.trim().toLowerCase(), nameHit = [];
        for (var j = 0; j < L.length; j++) {
          var m = L[j];
          var hay = normAr(String(m.arabic || '') + ' ' + String(m.name || '') + ' ' + String(m.kurdish || '') + ' ' + String(m.germanMeaning || ''));
          if (hay.indexOf(nv) >= 0 || String(m.name || '').toLowerCase().indexOf(low) >= 0 || String(m.kurdish || '').indexOf(qN.value.trim()) >= 0) nameHit.push(m);
        }
        if (nameHit.length) {
          html += '<div class="qkShint"><b>' + T('📄 سورەتەکان', '📄 Suren', '📄 Surahs', '📄 السور') + '</b></div>';
          for (var k = 0; k < nameHit.length; k++) html += surahRow(nameHit[k]);
        }
      }

      /* ---- 2. then every ayah of the whole Quran holding the word ---- */
      var key = nw || nv;            /* smart fallback : name box with no hit still finds the word */
      if (key) {
        var res = [], cnt = 0;
        outer: for (var si = 0; si < L.length; si++) {
          var vv = verses(L[si].id);
          for (var vi = 0; vi < vv.length; vi++) {
            if (normAr(vv[vi].ar || '').indexOf(key) >= 0) {
              res.push(wordRow(L[si].id, vv[vi].num, vv[vi].ar || '', key));
              if (++cnt >= 40) break outer;
            }
          }
        }
        if (res.length) {
          html += '<div class="qkShint"><b>' + T('📖 ئایەتەکان', '📖 Verse', '📖 Ayahs', '📖 الآيات') + '</b> · ' + nd(res.length) + '</div>' + res.join('');
        }
      }

      if (!html) html = '<div class="qkNote">' + T('هیچ نەدۆزرایەوە', 'Nichts gefunden', 'Nothing found', 'لا شيء') + '</div>';
      body.innerHTML = html; wireRows();
    }

    function wireRows() {
      body.querySelectorAll('.qkSrow').forEach(function (r) {
        r.addEventListener('click', function () {
          var sId = parseInt(r.getAttribute('data-s'), 10);
          var aId = parseInt(r.getAttribute('data-a') || '1', 10);
          var fromWord = !!r.getAttribute('data-a');
          st().tafsirSurah = sId; st().tafsirAyah = aId || 1;
          /* ★ : surah pick = first ayah under the basmala · word pick = that ayah alone */
          st().qkBasmala = !fromWord;
          try { var sel = document.getElementById('tafsirSurahSelect'); if (sel) sel.value = String(sId); } catch (e) { }
          var jump = ov.__onSel;
          QkL.close(ov);
          if (jump) { try { jump(sId); } catch (e) { } return; }
          paint(); sync();
        });
      });
    }

    qN.addEventListener('input', draw);
    qW.addEventListener('input', draw);
    function close() { QkL.close(ov); }
    ov.querySelector('#qkSx').addEventListener('click', close);
    ov.querySelector('#qkSBack').addEventListener('click', close);
    ov.addEventListener('click', function (ev) { if (ev.target === ov) close(); });
    if (window.__qkSurahHook) { ov.__onSel = window.__qkSurahHook; window.__qkSurahHook = null; }
    draw();
    setTimeout(function () { try { qN.focus(); } catch (e) { } }, 120);
  }

  /* ---------- pen popover ---------- */
  /* ---- item 4 : pen & writing — compact glass, sliders, fonts by language ---- */
  function openPen() {
    var old = document.getElementById('qkPenOv'); if (old) old.remove();
    var p = fontPref(); for (var k in DEF_FONT) if (p[k] == null) p[k] = DEF_FONT[k];
    var ov = document.createElement('div');
    ov.className = 'qkScrim'; ov.id = 'qkPenOv';
    ov.innerHTML = '<div class="qkPenCard">'
      + '<div class="qkHd"><b>' + IC.pen + ' ' + T('قەڵەم و نووسین', 'Schrift &amp; Darstellung', 'Pen &amp; writing', 'القلم والكتابة') + '</b>'
      + '<button type="button" class="qkX" id="qkPenX">✕</button></div>'
      + '<div class="qkPreview"><span class="l1" id="qkPV">﴿ ' + esc(noBasm(verseAt(surah(), ayah()).ar || '')) + ' ﴾</span>'
      + '<span class="cap">' + T('پێشبینینی ڕاستەقینە', 'Live-Vorschau', 'Live preview', 'معاينة مباشرة') + '</span></div>'

      + '<div class="qkLab"><i>س</i>' + T('قەبارەی دەق', 'Textgröße', 'Text size', 'حجم النص') + '</div>'
      + '<div class="qkSlrow"><div class="qkSltop"><b id="qkSzV">' + nd(p.size) + '</b><span>' + T('بچووک ← گەورە', 'klein ← groß', 'small ← large', 'صغير ← كبير') + '</span></div>'
      + '<div class="qkSl"><input id="qkSz" type="range" min="11" max="32" value="' + p.size + '"></div></div>'

      + '<div class="qkLab"><i>ر</i>' + T('بۆشایی نێوان دێڕ', 'Zeilenabstand', 'Line spacing', 'تباعد الأسطر') + '</div>'
      + '<div class="qkSlrow"><div class="qkSltop"><b id="qkLhV">' + (p.lh / 100).toFixed(1) + '</b><span>' + T('کۆم ← کوشاد', 'dicht ← weit', 'tight ← wide', 'ضيق ← واسع') + '</span></div>'
      + '<div class="qkSl"><input id="qkLh" type="range" min="140" max="300" value="' + p.lh + '"></div></div>'

      + '<div class="qkLab"><i>ض</i>' + T('قطری نووسین', 'Schriftstärke', 'Weight', 'سماكة الخط') + '</div>'
      + '<div class="qkSlrow"><div class="qkSltop"><b id="qkWV">' + nd(p.w) + '</b><span>' + T('نازک ← تەنگ', 'dünn ← kräftig', 'thin ← bold', 'رفيع ← غامق') + '</span></div>'
      + '<div class="qkSl"><input id="qkW" type="range" min="300" max="800" step="50" value="' + p.w + '"></div></div>'

      + '<div class="qkLab"><i>ف</i>' + T('فۆنت بەپێی زمان', 'Schrift nach Sprache', 'Font by language', 'الخط حسب اللغة') + '</div>'
      + '<div class="qkTabs" id="qkFLangs"></div>'
      + '<div id="qkFFonts" style="padding:2px 12px 4px"></div>'

      + '<div class="qkActs">'
      +   '<button type="button" class="qkBtn pri" id="qkPenOK">✓ ' + T('جێبەجێکردن و گەڕانەوە', 'Übernehmen &amp; zurück', 'Apply &amp; back', 'تطبيق ورجوع') + '</button>'
      +   '<button type="button" class="qkBtn sec" id="qkPenDef">↻ ' + T('بنەڕەت', 'Standard', 'Default', 'افتراضي') + '</button>'
      + '</div></div>';
    document.body.appendChild(ov);
    QkL.push(ov, function () { ov.remove(); });

    var cur = {}; for (var kk in p) cur[kk] = p[kk];

    function paintPreview() {
      var pv = ov.querySelector('#qkPV');
      if (pv) {
        pv.style.fontSize = (cur.size + 10) + 'px';
        pv.style.fontFamily = faceOf(cur);
        pv.style.lineHeight = (cur.lh / 100) + 0.3;
        pv.style.fontWeight = cur.w;
      }
      ov.querySelector('#qkSzV').textContent = nd(cur.size);
      ov.querySelector('#qkLhV').textContent = (cur.lh / 100).toFixed(1);
      ov.querySelector('#qkWV').textContent = nd(cur.w);
      [['qkSz', cur.size], ['qkLh', cur.lh], ['qkW', cur.w]].forEach(function (pair) {
        var e = ov.querySelector('#' + pair[0]); if (!e) return;
        e.style.setProperty('--fill', ((e.value - e.min) / (e.max - e.min) * 100) + '%');
      });
    }
    function apply() { saveFont(cur); }

    /* sliders — applied immediately */
    [['qkSz', 'size'], ['qkLh', 'lh'], ['qkW', 'w']].forEach(function (pair) {
      var e = ov.querySelector('#' + pair[0]);
      if (e) e.addEventListener('input', function () {
        cur[pair[1]] = parseInt(e.value, 10);
        apply(); paintPreview();
      });
    });

    /* font tabs + compact rows */
    function paintFonts() {
      var tb = ov.querySelector('#qkFLangs'), list = ov.querySelector('#qkFFonts');
      tb.innerHTML = FONT_LANGS.map(function (L, i) {
        return '<button type="button" class="qkTab' + (cur.fl === L.id ? ' on' : '') + '" data-l="' + L.id + '">' + L.tab() + '</button>';
      }).join('');
      tb.querySelectorAll('.qkTab').forEach(function (b) {
        b.addEventListener('click', function () {
          cur.fl = b.getAttribute('data-l'); cur.fi = 0;
          apply(); paintFonts(); paintPreview();
        });
      });
      var lib = FONT_LIB[cur.fl] || FONT_LIB.ar;
      var smp = (FONT_LANGS.filter(function (L) { return L.id === cur.fl; })[0] || FONT_LANGS[0]).sample;
      list.innerHTML = lib.map(function (f, i) {
        return '<div class="qkFrow' + (cur.fi === i ? ' on' : '') + '" data-i="' + i + '">'
          + '<div class="sm" style="font-family:' + f.f + '">' + smp + '</div>'
          + '<div class="nm">' + (typeof f.n === 'function' ? f.n() : f.n) + '</div><div class="rd"></div></div>';
      }).join('');
      list.querySelectorAll('.qkFrow').forEach(function (row) {
        row.addEventListener('click', function () {
          cur.fi = parseInt(row.getAttribute('data-i'), 10);
          apply(); paintFonts(); paintPreview();
        });
      });
    }

    paintFonts(); paintPreview();

    ov.querySelector('#qkPenX').addEventListener('click', function () { QkL.close(ov); });
    ov.querySelector('#qkPenOK').addEventListener('click', function () { apply(); QkL.close(ov); });
    ov.querySelector('#qkPenDef').addEventListener('click', function () {
      cur = {}; for (var k2 in DEF_FONT) cur[k2] = DEF_FONT[k2];
      apply(); paintFonts(); paintPreview();
    });
    ov.addEventListener('click', function (ev) { if (ev.target === ov) { apply(); QkL.close(ov); } });
  }
  async function openReader(ed) {
    var old = document.getElementById('qkReaderOv'); if (old) old.remove();
    var ov = document.createElement('div');
    ov.className = 'qkReader'; ov.id = 'qkReaderOv';
    ov.innerHTML = '<div class="qkReaderHd">'
      + '<button type="button" class="qkChip gold" id="qkRName"><i class="fa-solid fa-wand-magic-sparkles"></i><span>' + esc(srcName(ed)) + ' ▾</span></button>'
      + '<button type="button" class="qkChip" id="qkRSearch"><i class="fa-solid fa-magnifying-glass"></i></button>'
      + '<button type="button" class="qkChip" id="qkRSurah"><i class="fa-solid fa-book-quran" style="color:#6ee7b7"></i><span>' + T('سورەت', 'Sure', 'Surah', 'السورة') + '</span></button>'
      + '<button type="button" class="qkChip" id="qkRAyah"><span>' + T('ئایەت', 'Vers', 'Ayah', 'آية') + ' ' + nd(ayah()) + '</span></button>'
      + '<button type="button" class="qkChip" id="qkRVol"><i class="fa-solid fa-book" style="color:#f0c46a"></i><span id="qkRVolT"></span></button>'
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
    once(ov.querySelector('#qkRVol'), 'click', openVolPicker);
    ov.querySelector('#qkRSearch').addEventListener('click', function () { openSurahSheet('word'); });
    ov.querySelector('#qkRPrev').addEventListener('click', function () { step(1); paintReader(); });
    ov.querySelector('#qkRNext').addEventListener('click', function () { step(-1); paintReader(); });

    /* volumes of a multi-volume tafsir : from the book index, with safe fallbacks */
    function volList() {
      try {
        var BI = (typeof TAFSIR_BOOK_INDEX !== 'undefined') ? TAFSIR_BOOK_INDEX : window.TAFSIR_BOOK_INDEX;
        var map = BI && (BI[ed] || (ed === 'ar_ruh' ? BI.ruh : ed === 'nami' ? BI.nami : null));
        var first = {}, max = 0;
        if (map) {
          Object.keys(map).forEach(function (k) {
            var v = map[k] && map[k][0];
            if (v == null) return;
            if (!first[v]) first[v] = parseInt(k, 10);
            if (v > max) max = v;
          });
        }
        if (!max) max = (ed === 'ar_mawahib') ? 7 : 3;
        var out = [];
        for (var v2 = 1; v2 <= max; v2++) out.push({ v: v2, s: first[v2] || null });
        return out;
      } catch (e) { return [{ v: 1, s: 1 }]; }
    }
    function curVol() {
      try {
        var BI = (typeof TAFSIR_BOOK_INDEX !== 'undefined') ? TAFSIR_BOOK_INDEX : window.TAFSIR_BOOK_INDEX;
        var map = BI && BI[ed];
        var rec = map && map[String(surah())];
        return (rec && rec[0]) || 1;
      } catch (e) { return 1; }
    }
    function paintVol() {
      var t = ov.querySelector('#qkRVolT');
      if (t) t.textContent = T('بەرگ', 'Band', 'Vol', 'جلد') + ' ' + nd(curVol());
    }
    function openVolPicker() {
      var old = document.getElementById('qkVolOv'); if (old) { old.remove(); return; }
      var o = document.createElement('div');
      o.id = 'qkVolOv'; o.className = 'qkScrim';
      var list = volList().map(function (it) {
        return '<button type="button" class="qkSrow" data-v="' + it.v + '">'
          + '<span class="qkSnum">' + nda(it.v) + '</span>'
          + '<span class="qkSmain"><b>' + T('بەرگ', 'Band', 'Volume', 'الجلد') + ' ' + nd(it.v) + '</b>'
          + '<span>' + (it.s ? T('سُورَةُ', 'Sure', 'Surah', 'سورة') + ' ' + nda(it.s) : '') + '</span></span></button>';
      }).join('');
      o.innerHTML = '<div class="qkCard"><div class="qkHd"><b>' + T('هەڵبژاردنی بەرگ', 'Band wählen', 'Choose volume', 'اختيار المجلد') + '</b>'
        + '<button type="button" class="qkX" id="qkVolX">✕</button></div>'
        + '<div class="qkList" id="qkVolList" style="max-height:56vh">' + list + '</div>'
        + '<button type="button" class="qkBack" id="qkVolBack">‹ ' + T('گەڕانەوە', 'Zurück', 'Back', 'رجوع') + '</button></div>';
      document.body.appendChild(o);
      QkL.push(o, function () { o.remove(); });
      function close() { QkL.close(o); }
      o.querySelector('#qkVolX').addEventListener('click', close);
      o.querySelector('#qkVolBack').addEventListener('click', close);
      o.addEventListener('click', function (ev) { if (ev.target === o) close(); });
      o.querySelectorAll('.qkSrow').forEach(function (r) {
        r.addEventListener('click', function () {
          var it = volList()[parseInt(r.getAttribute('data-v'), 10) - 1];
          if (it && it.s) { st().tafsirSurah = it.s; st().tafsirAyah = 1; }
          close(); paintReader(); paint();
        });
      });
    }
    async function paintReader() {
      var s = surah(), a = ayah();
      ov.querySelector('#qkRAyah span').textContent = T('ئایەت', 'Vers', 'Ayah', 'آية') + ' ' + nd(a);
      paintVol();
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
  /* ===== r72 : player markup ===== */
  var P_TITLE = {
    surah: function () { return T('سورەت', 'Sure', 'Surah', 'السورة'); },
    qari: function () { return T('قاری', 'Rezitator', 'Reciter', 'القارئ'); },
    tafsir: function () { return T('تەفسیر', 'Tafsir', 'Tafsir', 'التفسير'); },
    pen: function () { return T('قەڵەم', 'Schrift', 'Pen', 'القلم'); }
  };

  function mountPlayer() {
    if (plMounted || !document.getElementById('paneTafsir')) return;
    plMounted = true;
    ensureCSS();
    var el = document.createElement('div');
    el.className = 'qkPl'; el.id = 'qkPl';
    var bubbles = ''
      + '<div class="qkBub qkB1" data-act="surah"><span class="o">' + IC.surah + '</span><s>' + P_TITLE.surah() + '</s></div>'
      + '<div class="qkBub qkB2" data-act="qari"><span class="o">' + IC.qari + '</span><s>' + P_TITLE.qari() + '</s></div>'
      + '<div class="qkBub qkB3" data-act="tafsir"><span class="o">' + IC.tafsir + '</span><s>' + P_TITLE.tafsir() + '</s></div>'
      + '<div class="qkBub qkB4" data-act="pen"><span class="o">' + IC.pen + '</span><s>' + P_TITLE.pen() + '</s></div>';
    el.innerHTML = ''
      + '<div class="qkArcw">'
      + bubbles
      + '<div class="qkDial" id="qkDial"></div>'
      + '<div class="qkDialHint">' + T('بکێشە بۆ گۆڕین · لێدان بۆ هەڵبژاردن', 'Ziehen zum Blättern · Tippen zum Wählen', 'Drag to scroll · Tap to pick', 'اسحب للتصفح · اضغط للاختيار') + '</div>'
      + '<div class="qkArrows">'
      +   '<button type="button" class="qkAr r" id="qkArR" title="' + T('پێشوو', 'Zurück', 'Previous', 'السابق') + '">◂</button>'
      +   '<button type="button" class="qkAr" id="qkArL" title="' + T('دواتر', 'Weiter', 'Next', 'التالي') + '">▸</button>'
      + '</div>'
      + '<button type="button" class="qkMini star mm1" id="qkStar" title="' + T('پاشەکەوتکردنی ئایەت و تەفسیر', 'Ayah &amp; Tafsir speichern', 'Save ayah &amp; tafsir', 'حفظ الآية والتفسير') + '">★</button>'
      + '<button type="button" class="qkMini mm3" id="qkRep" title="' + T('دووبارەکردنەوە', 'Wiederholen', 'Repeat', 'التكرار') + '">' + repLabel() + '</button>'
      + '</div>'
      + '<button type="button" class="qkCore" id="qkCore">'
      + '<span class="qkDeco2"></span><span class="qkDeco"></span>'
      + '<svg class="arc" viewBox="0 0 56 56"><circle class="bg" cx="28" cy="28" r="25"></circle><circle class="pg" id="qkRing" cx="28" cy="28" r="25"></circle></svg>'
      + '<span class="qkBall"></span>'
      + '<i class="fa-solid fa-play ico" id="qkIco"></i>'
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
    var sx = 0, sy = 0, lx = 0, ly = 0, mode = null, pid = null, moved = false;

    /* ---- what a bubble does (auto-close + player returns) ---- */
    function doBub(bub) {
      var act = bub.getAttribute('data-act');
      closeGestures();
      if (act === 'surah') openSurahSheet('name');
      else if (act === 'tafsir' && typeof window.openTafsirSourcePickerModal === 'function') window.openTafsirSourcePickerModal();
      else if (act === 'qari' && window.CornerPlayer && window.CornerPlayer.openReciters) window.CornerPlayer.openReciters();
      else if (act === 'pen') openPen();
    }

    function pd(e) {
      if (mode) return;
      pid = e.pointerId;
      try { core.setPointerCapture(pid); } catch (x) { }
      sx = e.clientX; sy = e.clientY; lx = sx; ly = sy; moved = false;
      var up = document.body.classList.contains('qkPlUp');
      var dl = document.body.classList.contains('qkPlDial');
      if (up || dl) { mode = up ? 'up' : 'dial'; return; }   /* already open → drag-to-close / scroll */
      mode = 'hover';
    }
    function pm(e) {
      if (!mode) return;
      if (e.cancelable) e.preventDefault();
      var dx = e.clientX - sx, dy = e.clientY - sy;
      var vdx = e.clientX - lx, vdy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;

      /* ---- already in dial mode : scrolling ONLY rotates the numbers (item 5) ---- */
      if (mode === 'dial') {
        var d = vdy - vdx; /* diagonal drag rotates */
        if (Math.abs(d) > 4) dialScroll(Math.abs(d) > 26 ? 2 : 1, d > 0 ? -1 : 1);
        return;
      }
      /* ---- menu open : drag DOWN by hand = back to place ---- */
      if (mode === 'up') {
        if (dy > 26) { closeGestures(); mode = 'closing'; }
        return;
      }
      /* ---- choose gesture ---- */
      if (mode === 'hover') {
        if (dy < -22 && Math.abs(dy) > Math.abs(dx) * 0.85) { mode = 'up'; plToUp(true); openMenu(); }
        else if (dx < -22 && Math.abs(dx) > Math.abs(dy) * 0.85) { mode = 'dial'; openDial(); }
      }
    }
    function pu(e) {
      if (pid != null) { try { core.releasePointerCapture(pid); } catch (x) { } pid = null; }
      if (mode === 'hover' && !moved) {
        if (document.body.classList.contains('qkPlUp')) { closeGestures(); }
        else if (document.body.classList.contains('qkPlDial')) { closeGestures(); }
        else togglePlay();
      }
      if (mode !== 'closing') mode = null;
      else mode = null;
    }
    core.addEventListener('pointerdown', pd);
    core.addEventListener('pointermove', pm);
    core.addEventListener('pointerup', pu);
    core.addEventListener('pointercancel', pu);

    /* bubbles */
    el.querySelectorAll('.qkBub').forEach(function (b) {
      b.addEventListener('click', function (ev) { ev.stopPropagation(); doBub(b); });
    });

    /* star : saves BOTH ayah + tafsir (tagged) */
    var starBtn = el.querySelector('#qkStar');
    if (starBtn) starBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      addMemory(surah(), ayah(), edition());
    });

    /* repeat : cycles ON the button — nothing opens */
    var repBtn = el.querySelector('#qkRep');
    if (repBtn) repBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      repNext();
      repBtn.innerHTML = repLabel();
      repBtn.classList.add('on');
      setTimeout(function () { repBtn.classList.remove('on'); }, 320);
    });

    /* prev / next : ayah + tafsir + audio all change */
    var arR = el.querySelector('#qkArR'), arL = el.querySelector('#qkArL');
    function step(d) {
      var V = verses(surah()), total = V.length || 1;
      var na = Math.max(1, Math.min(total, ayah() + d));
      if (na === ayah()) return;
      st().tafsirAyah = na; playedAyah = null;
      paint(); syncChips();
      if (document.body.classList.contains('qkPlaying') || document.body.classList.contains('qkPlPaused')) { togglePlay(); }
      toast(T('ئایەت ' + nd(na), 'Vers ' + na, 'Ayah ' + na, 'الآية ' + na));
    }
    if (arR) arR.addEventListener('click', function (ev) { ev.stopPropagation(); step(-1); });
    if (arL) arL.addEventListener('click', function (ev) { ev.stopPropagation(); step(1); });

    /* tap outside closes */
    document.addEventListener('click', function (ev) {
      if (document.body.__qkSup) { document.body.__qkSup = false; return; }
      if (!el.contains(ev.target)) closeGestures();
    });
    document.addEventListener('pointerdown', function (ev) {
      if (!el.contains(ev.target)) { closeGestures(); }
    }, true);

    setInterval(function () {
      if (dialState && !document.body.classList.contains('qkPlDial')) clearDial();
      sync();
    }, 600);
    sync();
  }

  /* ---- r72 : the menu is STICKY; only tap-on-player / tap-outside / drag-down / Back folds it ---- */
  function clearDial() {
    var host = document.getElementById('qkDial');
    if (host) host.innerHTML = '';
    dialState = null;
  }
  function closeGestures() {
    var was = document.body.classList.contains('qkPlUp') || document.body.classList.contains('qkPlDial');
    document.body.classList.remove('qkPlUp', 'qkPlDial');
    var pl = document.getElementById('qkPl'); if (pl) pl.style.transform = '';
    clearDial();
    if (document.body.__qkMenuL) { var s = document.body.__qkMenuL; document.body.__qkMenuL = null; QkL.close(s); }
    return was;
  }
  /* move the player UP (item 1: it really moves out of its corner) */
  function plToUp(on) {
    var pl = document.getElementById('qkPl'); if (!pl) return;
    if (on) {
      pl.style.transform = '';          /* measure from the true resting place */
      var r = pl.getBoundingClientRect();
      var dy = (window.innerHeight * 0.42) - (r.top + r.height / 2);
      pl.style.transform = 'translate(0,' + dy.toFixed(0) + 'px) scale(1.34)';
    } else pl.style.transform = '';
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
    /* repeat 1..5 : play the same ayah that many times ; inf : forever */
    if (m === 'inf' || (typeof m === 'number' && m > 1)) {
      s.__qkRepN = (s.__qkRepN || 0) + 1;
      if (m === 'inf' || s.__qkRepN < m) {
        setTimeout(function () {
          if (typeof window.playSingleTafsirAyah === 'function') { window.playSingleTafsirAyah(s.tafsirSurah || 1, s.tafsirAyah || 1); hookAudio(); }
          else togglePlay();
        }, 420);
        return;
      }
      s.__qkRepN = 0;
    }
    s.__qkRepN = 0;
  }

  /* ===== r72 : ayah numbers on a CURVE (item 5) =====
     - swipe LEFT → player glides to the middle of the page
     - numbers are on a curve, Arabic numerals
     - SCROLLING ONLY ROTATES THE NUMBERS — it never selects
     - TAP a number → that ayah shows at the top + player returns automatically  */
  var dialState = null;
    /* ★ the curve is fitted to the screen: 9 chips, 19° apart so they never
     overlap, radius chosen so nothing leaves a 360px phone */
  /* ★ the curve is fitted to the phone screen.
     NOTE: the whole player is scaled 1.34, so every distance here is a LOCAL
     distance and gets multiplied by 1.34 before it reaches the screen. */
  var PL_SCALE = 1.34;
  var DIAL_STEP = 23, DIAL_N = 9;
  function dialGeom() {
    var W = window.innerWidth || 390;
    var chipLocal = 38, half = (DIAL_N - 1) / 2;
    var spread = Math.sin(half * DIAL_STEP * Math.PI / 180);        /* ≈ 1 */
    var room = (W / 2) - (chipLocal * PL_SCALE) / 2 - 12;            /* screen px */
    var R = room / (PL_SCALE * spread);
    return Math.max(86, Math.min(124, R));
  }
  function buildDial() {
    var host = document.getElementById('qkDial'); if (!host) return;
    var V = verses(surah()), total = V.length || 1;
    var base = dialState ? dialState.base : ayah();
    var html = '';
    var DIAL_R = dialGeom();
    var half = (DIAL_N - 1) / 2;
    for (var i = -half; i <= half; i++) {
      var n = base + i;
      if (n < 1 || n > total) continue;
      var rad = (i * DIAL_STEP) * Math.PI / 180;
      var x = Math.sin(rad) * DIAL_R, y = -Math.cos(rad) * DIAL_R;
      var cls = 'qkDn' + (i === 0 ? ' on' : (Math.abs(i) > 3 ? ' far' : ''));
      html += '<span class="' + cls + '" data-a="' + n + '" style="left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px">' + nda(n) + '</span>';
    }
    host.innerHTML = html;
  }

  /* delta>0 = forward through the numbers */
  function dialScroll(amount, dir) {
    if (!dialState) return;
    var V = verses(surah()), total = V.length || 1;
    var nb = Math.max(1, Math.min(total, dialState.base + (amount || 1) * (dir || 1)));
    if (nb === dialState.base) return;
    dialState.base = nb;
    buildDial();
  }

  function openDial() {
    document.body.classList.add('qkPlDial');
    plToCenter(true);
    dialState = { base: ayah() };
    buildDial();
    var host = document.getElementById('qkDial');
    if (!host) return;
    host.onclick = function (ev) {
      var d = ev.target.closest ? ev.target.closest('.qkDn') : null;
      if (!d) return;
      ev.stopPropagation();
      var n = parseInt(d.getAttribute('data-a'), 10);
      st().tafsirAyah = n; playedAyah = null;
      syncChips(); paint();
      closeGesturesSoft();
      setTimeout(function () { togglePlay(); }, 60);
      toast(T('ئایەت ' + nda(n), 'Vers ' + n, 'Ayah ' + n, 'الآية ' + n));
    };
  }

  function plToCenter(on) {
    var pl = document.getElementById('qkPl'); if (!pl) return;
    if (on) {
      /* measure the player's TRUE resting place: any leftover transform would
         corrupt the delta and the player would land in the wrong spot */
      pl.style.transform = '';
      var r = pl.getBoundingClientRect();
      var dx = (window.innerWidth / 2) - (r.left + r.width / 2);
      var dy = (window.innerHeight * 0.46) - (r.top + r.height / 2);
      pl.style.transform = 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px) scale(1.34)';
    } else pl.style.transform = '';
  }

  function closeGesturesSoft() {
    document.body.classList.remove('qkPlUp', 'qkPlDial');
    var pl = document.getElementById('qkPl'); if (pl) pl.style.transform = '';
    clearDial();
    if (document.body.__qkMenuL) { var s = document.body.__qkMenuL; document.body.__qkMenuL = null; QkL.close(s); }
  }

  /* the sticky menu is a back layer (Back pops the topmost only) */
  /* ★ MENU PLACEMENT : on a real phone (390px) the old fixed offsets pushed the
     two left bubbles off the screen. The arc is now scaled to the room that is
     actually in front of the player, so every menu is always on screen. */
  var ARC_IDEAL = [{ x: -228, y: -35 }, { x: -306, y: -123 }, { x: -354, y: -222 }, { x: -373, y: -330 }];
  function layoutArc(centerX, centerY) {
    var pl = document.getElementById('qkPl'); if (!pl) return;
    if (centerX == null) {
      var save = pl.style.transform; pl.style.transform = '';
      var r = pl.getBoundingClientRect(); pl.style.transform = save;
      centerX = r.left + r.width / 2;
    }
    if (centerY == null) centerY = window.innerHeight * 0.42;
    var W = window.innerWidth, H = window.innerHeight;
    var HALF = 44, M = 10;                 /* bubble radius once scaled 1.34 + margin */
    var needL = 373, needU = 330;
    var roomL = Math.max(0, centerX - (HALF + M));
    var roomU = Math.max(0, centerY - (HALF + M));
    var roomD = Math.max(0, H - centerY - (HALF + M));
    var kx = Math.min(1.35, roomL / needL);
    var ky = Math.min(1.35, roomU / needU, roomD > 0 ? 1 : 0);
    var list = document.querySelectorAll('.qkBub');
    Array.prototype.forEach.call(list, function (b, i) {
      var o = ARC_IDEAL[Math.min(i, ARC_IDEAL.length - 1)];
      var x = centerX + o.x * kx, y = centerY + o.y * ky;
      x = Math.max(HALF + M, Math.min(W - HALF - M, x));
      y = Math.max(HALF + M, Math.min(H - HALF - M, y));
      b.style.left = ((x - centerX) / 1.34).toFixed(1) + 'px';
      b.style.top  = ((y - centerY) / 1.34).toFixed(1) + 'px';
    });
  }
  function openMenu() {
    document.body.classList.add('qkPlUp');
    document.body.classList.remove('qkPlDial');
    layoutArc();
    if (!document.body.__qkMenuL) {
      var s = { sticky: 1 };
      document.body.__qkMenuL = s;
      QkL.push(s, function () { closeGesturesSoft(); });
    }
    sync();
  }
  function hideDial() { closeGesturesSoft(); }
  function toggleDial() {
    if (document.body.classList.contains('qkPlDial')) { closeGesturesSoft(); return; }
    openDial();
  }
  function renderDialOnly() { if (dialState) buildDial(); }
  function dialMove(ev) { /* compatibility only : scrolling is handled in pm() */ }
  function plCenter() {
    var pl = document.getElementById('qkPl');
    if (pl && document.body.classList.contains('qkPlDial')) return { x: window.innerWidth / 2, y: window.innerHeight * 0.46 };
    var r = pl ? pl.getBoundingClientRect() : { left: innerWidth - 72, top: innerHeight - 72, width: 58, height: 58 };
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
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
