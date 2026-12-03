/* Mawahib al-Rahman fi Tafsir al-Quran — unified book reader (v3_r44)
   Tabs (text / index / search), surah NAMES instead of numbers,
   right-to-left page turning, page slider and a clear back affordance.
   Text verbatim from the DOCX volumes; printed page numbers kept. */
(function () {
  'use strict';

  var DATA_URL = 'mawahib_tafsir_data.js?v=v3_r85';
  var M = window.MawahibReaderState = window.MawahibReaderState || { data: null, loading: null, vol: 0, pi: 0, currentSurah: null, pendingSurah: null, normCache: null, tab: 'text', container: null };

  var CSS = ".mw{--a:#d4af37;--a2:#f0d67a;direction:rtl;text-align:right;color:#e8eef7;background:linear-gradient(165deg,rgba(16,24,36,.98),rgba(7,11,18,.99));border:1px solid rgba(212,175,55,.32);border-radius:20px;box-shadow:0 18px 44px rgba(0,0,0,.5);overflow:hidden;display:flex;flex-direction:column;}\n.mw.ltr{direction:ltr;text-align:left;}\n.mw-hd{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.08);background:linear-gradient(180deg,rgba(212,175,55,.08),transparent);}\n.mw-ttl{flex:1;min-width:0;}\n.mw-ttl b{display:block;font-size:1rem;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}\n.mw-ttl small{display:block;font-size:.72rem;color:#94a3b8;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}\n.mw-x{flex:none;width:38px;height:38px;border-radius:12px;border:1px solid rgba(239,68,68,.35);background:rgba(239,68,68,.14);color:#fca5a5;font-size:1rem;cursor:pointer;display:flex;align-items:center;justify-content:center;font-family:inherit;transition:transform .15s,background .15s;}\n.mw-x:hover{background:rgba(239,68,68,.24);}\n.mw-x:active{transform:scale(.94);}\n.mw-tabs{display:flex;gap:6px;padding:10px 12px 0;}\n.mw-tab{flex:1;min-height:40px;border-radius:12px 12px 0 0;border:1px solid transparent;border-bottom:none;background:rgba(255,255,255,.04);color:#94a3b8;font-family:inherit;font-size:.84rem;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;transition:background .18s,color .18s;}\n.mw-tab.on{background:linear-gradient(180deg,rgba(212,175,55,.2),rgba(212,175,55,.06));border-color:rgba(212,175,55,.45);color:#fde68a;}\n.mw-panes{position:relative;flex:1;min-height:0;border-top:1px solid rgba(212,175,55,.35);}\n.mw-pane{display:none;padding:12px;max-height:56vh;overflow:auto;}\n.mw-pane.on{display:block;animation:mwIn .18s ease;}\n@keyframes mwIn{from{opacity:0;transform:translateY(6px);}to{opacity:1;transform:none;}}\n.mw-volrow{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;}\n.mw-vol{min-height:36px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.04);color:#cbd5e1;font-family:inherit;font-size:.8rem;font-weight:800;cursor:pointer;}\n.mw-vol.on{background:rgba(212,175,55,.22);border-color:rgba(212,175,55,.75);color:#fde68a;}\n.mw-srch{width:100%;box-sizing:border-box;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.16);border-radius:12px;color:#f8fafc;font-family:inherit;font-size:.86rem;padding:10px 12px;outline:none;margin-bottom:10px;}\n.mw-srch:focus{border-color:rgba(212,175,55,.7);}\n.mw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:6px;}\n.mw-s{display:flex;align-items:center;gap:8px;min-height:44px;padding:6px 10px;border-radius:11px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.04);color:#e2e8f0;font-family:inherit;cursor:pointer;transition:background .15s,border-color .15s;text-align:inherit;}\n.mw-s:hover{background:rgba(212,175,55,.12);border-color:rgba(212,175,55,.35);}\n.mw-s b{font-family:\"Amiri\",\"Scheherazade New\",serif;font-size:1.02rem;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}\n.mw-s s{text-decoration:none;margin-inline-start:auto;font-size:.68rem;color:#7f8fa4;white-space:nowrap;}\n.mw-s.on{background:linear-gradient(135deg,rgba(212,175,55,.3),rgba(212,175,55,.12));border-color:rgba(212,175,55,.85);color:#fff;}\n.mw-s.on s{color:#fde68a;}\n.mw-s:disabled{opacity:.4;cursor:not-allowed;}\n.mw-p{font-family:\"Amiri\",\"Scheherazade New\",\"Traditional Arabic\",serif;font-size:1.18rem;line-height:2.15;color:#f8fafc;margin:0 0 14px;text-align:justify;}\n.mw-p.head{color:#fbbf24;font-weight:900;font-size:1.24rem;border-inline-start:3px solid rgba(212,175,55,.7);padding-inline-start:10px;text-align:start;}\n.mw-p.ayah{color:#fef3c7;}\n.mw-results{display:flex;flex-direction:column;gap:6px;}\n.mw-res{text-align:start;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#dbe3ee;border-radius:10px;padding:9px 11px;font-size:.84rem;line-height:1.7;cursor:pointer;font-family:inherit;}\n.mw-res:hover{background:rgba(212,175,55,.12);border-color:rgba(212,175,55,.35);}\n.mw-res b{color:#fde68a;font-weight:800;}\n.mw-res mark{background:rgba(212,175,55,.35);color:#fff;border-radius:3px;padding:0 2px;}\n.mw-notice{border-radius:10px;padding:8px 10px;font-size:.8rem;line-height:1.7;margin:0 0 10px;background:rgba(245,158,11,.12);border:1px solid rgba(245,158,11,.4);color:#fcd34d;}\n.mw-notice.err{background:rgba(239,68,68,.12);border-color:rgba(239,68,68,.4);color:#fca5a5;}\n.mw-page{margin-top:8px;padding-top:8px;border-top:1px dashed rgba(255,255,255,.12);}\n.mw-rangebar{padding:6px 14px 2px;border-top:1px solid rgba(255,255,255,.07);background:rgba(0,0,0,.22);}\n.mw-range{width:100%;accent-color:#d4af37;height:24px;cursor:pointer;}\n.mw-ends{display:flex;justify-content:space-between;font-size:.68rem;color:#7f8fa4;margin-top:-6px;padding-bottom:4px;}\n.mw-jump{display:flex;gap:6px;align-items:center;margin-top:8px;}\n.mw-jump input{flex:1;min-width:0;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.16);border-radius:10px;color:#f8fafc;font-family:inherit;font-size:.9rem;padding:9px;text-align:center;outline:none;}\n.mw-jump button{min-height:44px;padding:0 16px;border-radius:10px;border:none;background:linear-gradient(135deg,#d4af37,#a17c1f);color:#141008;font-family:inherit;font-weight:900;font-size:.86rem;cursor:pointer;}\n.mw-nav{display:flex;align-items:center;gap:8px;padding:10px 12px;border-top:1px solid rgba(255,255,255,.08);background:rgba(0,0,0,.2);}\n.mw-nav.dl{direction:ltr;}\n.mw-arrow{min-height:44px;min-width:44px;flex:0 0 auto;padding:0 12px;border-radius:12px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#e2e8f0;font-family:inherit;font-size:.84rem;font-weight:800;cursor:pointer;display:flex;align-items:center;gap:6px;}\n.mw-arrow:hover{background:rgba(212,175,55,.16);border-color:rgba(212,175,55,.5);color:#fde68a;}\n.mw-arrow:disabled{opacity:.35;cursor:not-allowed;}\n.mw-pos{flex:1;text-align:center;font-size:.84rem;font-weight:900;color:#fde68a;white-space:nowrap;}\n.mw-back{margin:0 12px 12px;min-height:46px;border-radius:14px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.05);color:#e2e8f0;font-family:inherit;font-size:.88rem;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;}\n.mw-back:hover{background:rgba(212,175,55,.14);border-color:rgba(212,175,55,.5);color:#fde68a;}\n.mw-load{text-align:center;padding:44px 18px;color:#fde68a;}\n.mw-load i{font-size:2rem;margin-bottom:10px;display:block;}\n@media(max-width:640px){.mw-grid{grid-template-columns:repeat(2,1fr);}.mw-pane{max-height:none;}.mw-p{font-size:1.08rem;}.mw-hd{padding:10px 11px;}}";

  function uiLang() {
    try { return window.currentAppLanguage || localStorage.getItem('quran_app_language') || 'ku'; }
    catch (e) { return 'ku'; }
  }
  function isRTL() { var l = uiLang(); return l === 'ku' || l === 'ar'; }
  function T(ku, de, en, ar) {
    var l = uiLang();
    if (l === 'ar') return ar;
    if (l === 'en') return en;
    if (l === 'de') return de;
    return ku;
  }
  var AR_D = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';
  function num(n) {
    var s = String(n == null ? '' : n);
    var l = uiLang();
    if (l === 'de' || l === 'en') return s;
    return s.replace(/[0-9]/g, function (d) { return AR_D.charAt(+d); });
  }
  function norm(s) {
    return String(s || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/[\u060C\u061B\u061F\u066A-\u066D]/g, ' ')
      .replace(/[^\u0600-\u06FF\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function surahMeta(id) {
    if (typeof ALL_114_SURAHS === 'undefined') return null;
    return ALL_114_SURAHS.filter(function (s) { return s.id === id; })[0] || null;
  }


  var IDX_CSS = ''
    + '.mw-volrow{display:flex;gap:7px;overflow-x:auto;padding:4px 0 12px;flex-wrap:nowrap;scrollbar-width:none}'
    + '.mw-volrow::-webkit-scrollbar{display:none}'
    + '.mw-vol{width:36px;height:36px;min-width:36px;padding:0;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;font-size:.86rem;font-weight:900;color:#c7d2e0;background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.1);font-family:inherit;cursor:pointer}'
    + '.mw-vol.on{background:linear-gradient(135deg,#f0d67a,#c99b1e);color:#0b1220;border-color:#f0d67a;box-shadow:0 4px 14px rgba(212,175,55,.35)}'
    + '.mw-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}'
    + '.mw-s,.rh-s,.nm-s{display:grid;grid-template-columns:26px 1fr;grid-template-rows:auto auto;gap:0 8px;align-items:center;min-height:54px;padding:8px 10px;border-radius:13px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.028);text-align:right;cursor:pointer;font-family:inherit;color:#e2e8f0}'
    + '.mw-s b,.rh-s b,.nm-s b{grid-column:2;grid-row:1;font-family:var(--quran-font);font-size:1.03rem;font-weight:700;color:#f0d67a;line-height:1.45;direction:rtl}'
    + '.mw-s s,.rh-s s,.nm-s s{grid-column:2;grid-row:2;text-decoration:none;font-size:.62rem;font-weight:700;color:#8fa0b6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.mw-s i,.rh-s i,.nm-s i{grid-column:1;grid-row:1/span 2;font-style:normal;font-size:.72rem;font-weight:800;color:#b9c6d6;text-align:center}'
    + '.mw-s.on,.rh-s.on,.nm-s.on{border-color:#d4af37;background:rgba(212,175,55,.14)}'
    + '.mw-s[disabled]{opacity:.4}';

  window.mwIdxStyle = function () {
    var s = document.getElementById('mwIdx3');
    if (s) s.remove();
    s = document.createElement('style');
    s.id = 'mwIdx3';
    s.textContent = IDX_CSS;
    document.head.appendChild(s);
  };

  function injectStyles() {
    window.mwIdxStyle();
    if (document.getElementById('mwStyles')) return;
    var st = document.createElement('style');
    st.id = 'mwStyles';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function loadData() {
    if (window.MAWAHIB_TAFSIR) { M.data = window.MAWAHIB_TAFSIR; return Promise.resolve(M.data); }
    if (M.loading) return M.loading;
    M.loading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = DATA_URL;
      s.async = true;
      s.onload = function () {
        if (window.MAWAHIB_TAFSIR) { M.data = window.MAWAHIB_TAFSIR; resolve(M.data); }
        else reject(new Error('MAWAHIB data missing after load'));
      };
      s.onerror = function () { reject(new Error('Unable to load MAWAHIB data')); };
      document.head.appendChild(s);
    });
    return M.loading;
  }

  function jumpToSurah(id) {
    if (!M.data) return false;
    var x = M.data.surahIndex[String(id)];
    if (!x) return false;
    M.vol = x[0] - 1; M.pi = x[1]; M.currentSurah = id; M.pendingSurah = id;
    return true;
  }

  function pageNorm(v, pi) {
    M.normCache = M.normCache || {};
    var key = v + ':' + pi;
    if (M.normCache[key]) return M.normCache[key];
    var txt = norm(M.data.volumes[v].pages[pi].paras.join(' '));
    M.normCache[key] = txt;
    return txt;
  }

  function surahPage(id) {
    if (!M.data) return null;
    var x = M.data.surahIndex[String(id)];
    if (!x) return null;
    var pg = M.data.volumes[x[0] - 1] && M.data.volumes[x[0] - 1].pages[x[1]];
    return pg ? pg.p : null;
  }

  function shell(container, info) {
    injectStyles();
    if (typeof window.enterBookMode === 'function') window.enterBookMode(container);
    M.container = container;
    var meta = M.data.meta || {};
    var title = meta.title || (info && info.name) || 'مواهب الرحمن في تفسير القرآن';
    var sub = (meta.author || 'عبد الكريم محمد المدرس') + (meta.publisher ? ' · ' + meta.publisher : '');
    container.innerHTML = ''
      + '<div class="mw" id="mwRoot">'
      +   '<div class="mw-hd">'
      +     '<div class="mw-ttl"><b dir="auto">' + esc(title) + '</b><small dir="auto">' + esc(sub) + '</small></div>'
      +     '<button type="button" class="mw-x" onclick="window.mwClose()" title="' + esc(T('داخستن', 'Schließen', 'Close', 'إغلاق')) + '" aria-label="' + esc(T('داخستن', 'Schließen', 'Close', 'إغلاق')) + '">✕</button>'
      +   '</div>'
      +   '<div class="mw-tabs" role="tablist">'
      +     '<button type="button" class="mw-tab" id="mwTabText" onclick="window.mwTab(\'text\')"><i class="fa-solid fa-align-right"></i> ' + T('دەق', 'Text', 'Text', 'نص') + '</button>'
      + '<button type="button" class="mw-tab" onclick="window.QkHub\u0026\u0026window.QkHub.openPen()" title="' + esc(T('فۆنت و قەبارە', 'Schrift und Größe', 'Font and size', 'الخط والحجم')) + '" aria-label="' + esc(T('فۆنت و قەبارە', 'Schrift und Größe', 'Font and size', 'الخط والحجم')) + '"><i class="fa-solid fa-font"></i> Aa</button>'
      +     '<button type="button" class="mw-tab" id="mwTabIndex" onclick="window.mwTab(\'index\')"><i class="fa-solid fa-list"></i> ' + T('فهرست', 'Index', 'Index', 'فهرس') + '</button>'
      +     '<button type="button" class="mw-tab" id="mwTabSearch" onclick="window.mwTab(\'search\')"><i class="fa-solid fa-magnifying-glass"></i> ' + T('گەڕان', 'Suche', 'Search', 'بحث') + '</button>'
      +   '</div>'
      +   '<div class="mw-panes">'
      + '<div class="mw-volrow" id="mwVolRow"></div>'
      + '<div class="mw-volcap" style="font-size:.66rem;color:#8fa6bd;letter-spacing:.3px;margin:2px 0 6px">' + T('بەرگ', 'Band', 'Volume', 'الجلد') + ' ▾</div>'
      +     '<div class="mw-pane" id="mwPaneText"><div id="mwNotice" class="mw-notice" style="display:none"></div><article id="mwPageText"></article></div>'
      +     '<div class="mw-pane" id="mwPaneIndex">'
      +       '<input class="mw-srch" id="mwSurahFilter" dir="auto" type="search" placeholder="' + esc(T('گەڕان لە ناوی سورەتان...', 'Suren suchen...', 'Search surah names...', 'ابحث في أسماء السور...')) + '" oninput="window.mwFilterSurahs(this.value)">'
      +       '<div class="mw-grid" id="mwSurahGrid"></div>'
      +       '<div class="mw-page">'
      +         '<div class="mw-jump">'
      +           '<input id="mwPageInput" type="number" inputmode="numeric" min="1" onkeydown="if(event.key===\'Enter\')window.mwGoPage()">'
      +           '<button type="button" onclick="window.mwGoPage()">' + T('چوون', 'Los', 'Go', 'انتقال') + '</button>'
      +         '</div>'
      +       '</div>'
      +     '</div>'
      +     '<div class="mw-pane" id="mwPaneSearch">'
      +       '<input class="mw-srch" id="mwSearchInput" type="search" dir="auto" placeholder="' + esc(T('گەڕان لە دەقی کتێب...', 'Im Buchtext suchen...', 'Search the book text...', 'ابحث في نص الكتاب...')) + '" onkeydown="if(event.key===\'Enter\')window.mwSearch()">'
      +       '<div id="mwSearchResults" class="mw-results"></div>'
      +     '</div>'
      +   '</div>'
      +   '<div class="mw-rangebar">'
      +     '<input class="mw-range" id="mwRange" type="range" min="1" max="1" step="1" oninput="window.mwSlider(this.value)">'
      +     '<div class="mw-ends" id="mwEnds"></div>'
      +   '</div>'
      +   '<div class="mw-nav" id="mwNav">'
      +     '<button type="button" class="mw-arrow" id="mwPrev" onclick="window.mwStep(-1)"><i class="fa-solid fa-chevron-right"></i> ' + T('پێشوو', 'Zurück', 'Previous', 'السابق') + '</button>'
      +     '<span class="mw-pos" id="mwPos"></span>'
      +     '<button type="button" class="mw-arrow" id="mwNext" onclick="window.mwStep(1)">' + T('دواتر', 'Weiter', 'Next', 'التالي') + ' <i class="fa-solid fa-chevron-left"></i></button>'
      +   '</div>'
      +   '<button type="button" class="mw-back" onclick="window.mwClose()"><span aria-hidden="true">‹</span> ' + T('پاشڤەگەڕان', 'Zurück', 'Back', 'رجوع') + '</button>'
      + '</div>';
    if (!isRTL()) document.getElementById('mwRoot').classList.add('ltr');
    if (!isRTL()) document.getElementById('mwNav').classList.add('dl');
    fillVolumes();
    fillSurahs('');
    switchTab(M.tab || 'text');
    renderPage();
  }

  function fillVolumes() {
    var row = document.getElementById('mwVolRow');
    if (!row || !M.data) return;
    row.innerHTML = M.data.volumes.map(function (v, i) {
      return '<button type="button" class="mw-vol' + (i === M.vol ? ' on' : '') + '" onclick="window.mwVol(' + i + ')" title="' + T('بەرگ', 'Band', 'Vol.', 'ج') + ' ' + num(i + 1) + '">' + num(i + 1) + '</button>';
    }).join('');
  }

  function fillSurahs(filter) {
    var grid = document.getElementById('mwSurahGrid');
    if (!grid || typeof ALL_114_SURAHS === 'undefined') return;
    var q = norm(filter || '');
    var curVol = M.vol;
    grid.innerHTML = ALL_114_SURAHS.filter(function (s) {
      if (!q) return true;
      return norm(s.arabic || '').indexOf(q) >= 0 || norm(s.name || '').indexOf(q) >= 0 || String(s.id) === q;
    }).map(function (s) {
      var idx = M.data.surahIndex[String(s.id)];
      var pg = idx ? surahPage(s.id) : null;
      var inVol = idx && (idx[0] - 1) === curVol;
      return '<button type="button" class="mw-s' + (s.id === M.currentSurah ? ' on' : '') + '"'
        + (idx ? '' : ' disabled')
        + ' onclick="window.mwSurah(' + s.id + ')" title="' + esc(s.name || '') + '">'
        + '<b dir="rtl">' + esc(s.arabic || s.name || '') + '</b>'
        + '<s>' + esc(s.name || '') + '</s>'
        + '<i>' + (pg == null ? '—' : num(pg)) + '</i>'
        + '</button>';
    }).join('');
  }

  function switchTab(tab) {
    M.tab = tab;
    ['text', 'index', 'search'].forEach(function (k) {
      var p = document.getElementById('mwPane' + k.charAt(0).toUpperCase() + k.slice(1));
      var b = document.getElementById('mwTab' + k.charAt(0).toUpperCase() + k.slice(1));
      if (p) p.classList.toggle('on', k === tab);
      if (b) b.classList.toggle('on', k === tab);
    });
  }

  function renderPage() {
    if (!M.data) return;
    var vol = M.data.volumes[M.vol];
    if (!vol) return;
    if (M.pi < 0) M.pi = 0;
    if (M.pi >= vol.pages.length) M.pi = vol.pages.length - 1;
    var pg = vol.pages[M.pi];
    var total = vol.pages.length;
    var pos = document.getElementById('mwPos');
    if (pos) pos.innerHTML = T('پەڕە', 'Seite', 'Page', 'صفحة') + ' ' + num(pg.p) + ' <span style="color:#7f8fa4;font-weight:700">' + T('ژ', 'von', 'of', 'من') + ' ' + num(total) + '</span>';
    var range = document.getElementById('mwRange');
    if (range) {
      range.min = String(vol.pages[0].p);
      range.max = String(vol.pages[vol.pages.length - 1].p);
      range.value = String(pg.p);
    }
    var ends = document.getElementById('mwEnds');
    if (ends) {
      var first = num(vol.pages[0].p), last = num(vol.pages[vol.pages.length - 1].p);
      ends.innerHTML = '<span>' + first + '</span><span>' + last + '</span>';
    }
    var input = document.getElementById('mwPageInput');
    if (input) input.value = String(pg.p);
    var prev = document.getElementById('mwPrev');
    var next = document.getElementById('mwNext');
    if (prev) prev.disabled = (M.vol === 0 && M.pi === 0);
    if (next) next.disabled = (M.vol === M.data.volumes.length - 1 && M.pi === vol.pages.length - 1);
    var box = document.getElementById('mwPageText');
    if (box) {
      box.innerHTML = '';
      var frag = document.createDocumentFragment();
      pg.paras.forEach(function (text) {
        var t = String(text || '').trim();
        if (!t) return;
        var el = document.createElement('p');
        el.className = 'mw-p';
        if (/^سورة\s/.test(t) && t.length < 140) el.className += ' head';
        else if (t.charAt(0) === '﴿') el.className += ' ayah';
        el.textContent = t;
        frag.appendChild(el);
      });
      box.appendChild(frag);
    }
    var sfilter = document.getElementById('mwSurahFilter');
    if (sfilter) fillSurahs(sfilter.value);
    fillVolumes();
  }

  function showNotice(text, isError) {
    var n = document.getElementById('mwNotice');
    if (!n) return;
    n.textContent = text || '';
    n.dir = 'auto';
    n.className = 'mw-notice' + (isError ? ' err' : '');
    n.style.display = text ? 'block' : 'none';
  }

  function goToPage(p) {
    if (!M.data) return;
    var pages = M.data.volumes[M.vol].pages;
    var idx = -1;
    for (var i = 0; i < pages.length; i++) { if (pages[i].p === p) { idx = i; break; } }
    if (idx < 0) {
      var best = 0, dist = Infinity;
      pages.forEach(function (x, i) {
        var d = Math.abs(x.p - p);
        if (d < dist) { dist = d; best = i; }
      });
      idx = best;
    }
    M.pi = idx;
    renderPage();
  }

  function runSearch() {
    if (!M.data) return;
    var input = document.getElementById('mwSearchInput');
    var box = document.getElementById('mwSearchResults');
    if (!box) return;
    var raw = input ? input.value.trim() : '';
    var q = norm(raw);
    box.innerHTML = '';
    if (q.length < 3) {
      box.innerHTML = '<div class="mw-notice">' + T('لانیکەم ٣ پیت بنووسە بۆ گەڕان.', 'Mindestens 3 Zeichen eingeben.', 'Enter at least 3 characters.', 'أدخل ٣ أحرف على الأقل للبحث.') + '</div>';
      return;
    }
    var results = [];
    for (var vi = 0; vi < M.data.volumes.length && results.length < 30; vi++) {
      var pages = M.data.volumes[vi].pages;
      for (var pi = 0; pi < pages.length && results.length < 30; pi++) {
        if (pageNorm(vi, pi).indexOf(q) < 0) continue;
        var text = pages[pi].paras.join(' ');
        var at = raw ? text.indexOf(raw) : -1;
        var start = at > 90 ? at - 90 : 0;
        var snip = text.slice(start, start + 200);
        var safe;
        if (at >= 0 && raw) {
          var before = text.slice(start, at);
          var mid = text.slice(at, at + raw.length);
          var after = text.slice(at + raw.length, start + 200);
          safe = esc(before) + '<mark>' + esc(mid) + '</mark>' + esc(after);
        } else {
          safe = esc(snip);
        }
        results.push({ v: vi, pi: pi, p: pages[pi].p, html: safe });
      }
    }
    if (!results.length) {
      box.innerHTML = '<div class="mw-notice">' + T('هیچ ئەنجامێک نەدۆزرایەوە.', 'Keine Treffer.', 'No results found.', 'لا توجد نتائج.') + '</div>';
      return;
    }
    box.innerHTML = results.map(function (r, i) {
      return '<button type="button" class="mw-res" data-i="' + i + '"><b>' + T('بەرگ', 'Band', 'Vol.', 'ج') + ' ' + num(r.v + 1) + ' · ' + T('پەڕە', 'Seite', 'Page', 'صفحة') + ' ' + num(r.p) + '</b><br>' + r.html + '</button>';
    }).join('');
    Array.prototype.forEach.call(box.querySelectorAll('.mw-res'), function (el) {
      el.addEventListener('click', function () {
        var r = results[+el.getAttribute('data-i')];
        M.vol = r.v; M.pi = r.pi; M.currentSurah = null;
        renderPage();
        switchTab('text');
      });
    });
  }

  /* ---------- public handlers ---------- */
  window.mwTab = function (t) { switchTab(t); };
  window.mwVol = function (i) { M.vol = i; M.pi = 0; M.currentSurah = null; renderPage(); };
  window.mwSlider = function (v) { goToPage(parseInt(v, 10)); };
  window.mwGoPage = function () {
    var el = document.getElementById('mwPageInput');
    var p = el ? parseInt(el.value, 10) : NaN;
    if (!isNaN(p)) goToPage(p);
  };
  window.mwStep = function (dir) {
    if (!M.data) return;
    var vol = M.data.volumes[M.vol];
    if (dir > 0) {
      if (M.pi < vol.pages.length - 1) M.pi++;
      else if (M.vol < M.data.volumes.length - 1) { M.vol++; M.pi = 0; }
    } else {
      if (M.pi > 0) M.pi--;
      else if (M.vol > 0) { M.vol--; M.pi = M.data.volumes[M.vol].pages.length - 1; }
    }
    M.currentSurah = null;
    renderPage();
    switchTab('text');
  };
  window.mwSurah = function (id) {
    var meta = surahMeta(id);
    if (!jumpToSurah(id)) {
      showNotice(T('دەقی ئەم سورەتە لە فایلەکانی کتێبدا نییە.', 'Der Text dieser Sure fehlt in den Buchdateien.', 'This surah is not present in the book files.', 'نص هذه السورة غير موجود في ملفات الكتاب.'));
      return;
    }
    showNotice('');
    renderPage();
    switchTab('text');
    var root = document.getElementById('mwRoot');
    if (root && root.scrollIntoView) root.scrollIntoView({ block: 'nearest' });
    if (meta && window.state) window.state.tafsirSurah = id;
  };
  window.mwFilterSurahs = function (v) { fillSurahs(v); };
  window.mwSearch = function () { runSearch(); };
  window.mwClose = function () {
    if (typeof window.exitBookMode === 'function') window.exitBookMode();
    if (typeof window.selectTafsirEdition === 'function') window.selectTafsirEdition('none');
  };

  /* legacy aliases kept for the old inline handlers */
  window.mawahibStep = window.mwStep;
  window.mawahibGoPage = window.mwGoPage;
  window.mawahibSearch = window.mwSearch;
  window.mawahibOnSurahChange = function (id) { window.mwSurah(parseInt(id, 10)); };
  window.mawahibOnVolumeChange = function (i) { window.mwVol((parseInt(i, 10) || 1) - 1); };

  /* ---------- entry ---------- */
  function renderLoading(container, info) {
    injectStyles();
    container.innerHTML = '<div class="mw"><div class="mw-load"><i class="fa-solid fa-spinner fa-spin"></i><div style="font-weight:900">' + esc((info && info.name) || '') + '</div><div style="font-size:.8rem;color:#94a3b8;margin-top:6px">' + T('بارکردنی دەقی کتێب...', 'Buchtext wird geladen...', 'Loading the book text...', 'جارٍ تحميل نص الكتاب...') + '</div></div></div>';
  }

  function renderError(container, err) {
    injectStyles();
    container.innerHTML = '<div class="mw"><div class="mw-load">'
      + '<i class="fa-solid fa-triangle-exclamation" style="color:#f87171"></i>'
      + '<div style="font-weight:900;color:#fca5a5;margin-bottom:6px">' + T('بارکردنی کتێب سەرکەوتوو نەبوو', 'Buch konnte nicht geladen werden', 'Could not load the book', 'تعذّر تحميل الكتاب') + '</div>'
      + '<div style="font-size:.78rem;color:#94a3b8;margin-bottom:12px">' + esc(err && err.message ? err.message : '') + '</div>'
      + '<button type="button" class="mw-back" style="margin:0 auto;min-width:180px" onclick="window.mawahibRetry()">' + T('دووبارە هەوڵدان', 'Erneut versuchen', 'Retry', 'إعادة المحاولة') + '</button>'
      + '</div></div>';
  }

  async function renderMawahibReader(container, info) {
    if (!container) return;
    renderLoading(container, info);
    try {
      await loadData();
    } catch (e) {
      renderError(container, e);
      return;
    }
    if (window.state && state.tafsirSurah) {
      var wanted = parseInt(state.tafsirSurah, 10);
      if (wanted && wanted !== M.currentSurah) jumpToSurah(wanted);
    }
    shell(container, info);
    if (window.state && state.tafsirSurah && !M.data.surahIndex[String(state.tafsirSurah)]) {
      showNotice(T('دەقی ئەم سورەتە لە فایلەکانی کتێبدا نییە.', 'Der Text dieser Sure fehlt in den Buchdateien.', 'This surah is not present in the book files.', 'نص هذه السورة غير موجود في ملفات الكتاب.'));
    }
  }

  window.addEventListener('app-language-changed', function () {
    if (window.state && state.tafsirEdition === 'ar_mawahib' && M.data && M.container && document.getElementById('mwRoot')) {
      shell(M.container, null);
    }
  });

  window.mawahibRetry = function () {
    M.loading = null;
    var c = document.getElementById('tafsirCardsContainer');
    if (c) renderMawahibReader(c, null);
  };

  /* ---------- book mode: hide the legacy tafsir toolbar while a book shell is open ---------- */
  var bmHidden = [];
  window.enterBookMode = function (container) {
    if (typeof window.exitBookMode === 'function') window.exitBookMode();
    document.body.classList.add('book-mode');
    var pane = document.getElementById('paneTafsir');
    if (!pane || !container) return;
    bmHidden = [];
    Array.prototype.forEach.call(pane.children, function (ch) {
      if (ch === container || ch.contains(container)) return;
      ch.setAttribute('data-bm', ch.style.display || '');
      ch.style.display = 'none';
      bmHidden.push(ch);
    });
  };
  window.exitBookMode = function () {
    document.body.classList.remove('book-mode');
    bmHidden.forEach(function (ch) {
      ch.style.display = ch.getAttribute('data-bm') || '';
      ch.removeAttribute('data-bm');
    });
    bmHidden = [];
  };

  window.mwInjectStyles = injectStyles;
  window.renderMawahibReader = renderMawahibReader;
})();
