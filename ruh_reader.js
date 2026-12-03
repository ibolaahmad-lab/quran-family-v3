/* Ruh al-Ma'ani (Al-Alusi) — unified book reader (v3_r46)
   Same shell as Mawahib: tabs (text / index / search), surah NAMES,
   right-to-left page turning, printed volume+page citation, back bar. */
(function () {
  'use strict';

  var AR_D = '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669';
  var R = window.RuhReaderState = window.RuhReaderState || { surah: 1, entries: [], pages: [], pi: 0, tab: 'text', container: null };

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
  function num(n) {
    var s = String(n == null ? '' : n);
    var l = uiLang();
    if (l === 'de' || l === 'en') return s;
    return s.replace(/[0-9]/g, function (d) { return AR_D.charAt(+d); });
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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

  var EXTRA_CSS = ''
    + '.rh-card{background:linear-gradient(165deg,rgba(26,21,36,.97),rgba(12,10,18,.99));border:1.2px solid rgba(168,85,247,.28);border-radius:16px;padding:14px 16px;margin:0 0 12px;direction:rtl;text-align:right;scroll-margin-top:16px;transition:border-color .2s,box-shadow .2s}'
    + '.rh-card.on{border-color:#c084fc;box-shadow:0 0 0 2px rgba(192,132,252,.22)}'
    + '.rh-chead{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:9px}'
    + '.rh-ayah{background:rgba(168,85,247,.2);border:1px solid rgba(168,85,247,.42);color:#e9d5ff;font-weight:900;font-size:.78rem;padding:3px 10px;border-radius:9px}'
    + '.rh-cite{background:rgba(212,175,55,.12);border:1px solid rgba(212,175,55,.32);color:#f0d67a;font-weight:800;font-size:.72rem;padding:3px 9px;border-radius:9px}'
    + '.rh-note{color:#fbbf24;font-size:.7rem;font-weight:800}'
    + '.rh-txt{font-size:1.02rem;line-height:2.05;color:#eef2f8;text-align:justify;font-family:var(--quran-font)}'
    + '.rh-hit{background:rgba(212,175,55,.32);border-radius:4px;color:#fff}'
    + '.rh-s{display:flex;flex-direction:column;gap:2px;align-items:center;justify-content:center;min-height:56px;padding:6px 4px;border-radius:12px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03);color:#e2e8f0;cursor:pointer;font-family:inherit}'
    + '.rh-s b{font-family:var(--quran-font);font-size:1.05rem;color:#f0d67a;font-weight:700;line-height:1.5}'
    + '.rh-s s{text-decoration:none;font-size:.62rem;color:#94a3b8;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}'
    + '.rh-s.on{border-color:var(--gold-primary);background:rgba(212,175,55,.16)}'
    + '.rh-s.on b{color:#fff}';

  function ensureCss() {
    if (typeof window.mwInjectStyles === 'function') { try { window.mwInjectStyles(); } catch (e) {} }
    if (document.getElementById('rhStyles')) return;
    var st = document.createElement('style');
    st.id = 'rhStyles';
    st.textContent = EXTRA_CSS;
    document.head.appendChild(st);
  }

  function surahMeta(id) {
    if (typeof ALL_114_SURAHS === 'undefined') return null;
    return ALL_114_SURAHS.filter(function (s) { return s.id === id; })[0] || null;
  }
  function mapNow() {
    return (window.RUH_CACHE && window.RUH_CACHE[String(R.surah)]) || null;
  }
  function resolve(map, n) {
    var e = map[String(n)];
    var guard = 0, linked = 0;
    while (e && !e.t && e.j && guard++ < 6) { linked = e.j; e = map[String(e.j)]; }
    return { entry: e || null, linked: linked };
  }

  function build() {
    var map = mapNow() || {};
    var meta = surahMeta(R.surah);
    var count = (meta && (meta.ayahCount || meta.versesCount)) || Object.keys(map).length || 7;
    R.entries = [];
    R.pages = [];
    for (var n = 1; n <= count; n++) {
      var r = resolve(map, n);
      var e = r.entry;
      R.entries.push({ n: n, t: (e && e.t) || '', v: e ? e.v : null, p: e ? e.p : null, linked: r.linked });
      if (e && e.p != null && (!R.pages.length || R.pages[R.pages.length - 1].p !== e.p)) {
        R.pages.push({ p: e.p, v: e.v, n: n });
      }
    }
    R.pi = 0;
  }

  function shell(container, info) {
    ensureCss();
    if (typeof window.enterBookMode === 'function') window.enterBookMode(container);
    var meta = surahMeta(R.surah);
    var title = 'تفسير روح المعاني';
    var sub = (info && info.scholar) || 'روح المعاني في تفسير القرآن العظيم والسبع المثاني · الإمام الألوسي';
    var sName = meta ? ('سورة ' + (meta.arabic || meta.name || '')) : '';
    container.innerHTML = ''
      + '<div class="mw" id="rhRoot">'
      +   '<div class="mw-hd">'
      +     '<div class="mw-ttl"><b dir="auto">' + esc(title) + '</b><small dir="auto">' + esc(sub) + '</small></div>'
      +     '<button type="button" class="mw-x" onclick="window.rhClose()" title="' + esc(T('داخستن', 'Schließen', 'Close', 'إغلاق')) + '" aria-label="' + esc(T('داخستن', 'Schließen', 'Close', 'إغلاق')) + '">✕</button>'
      +   '</div>'
      +   '<div class="mw-tabs" role="tablist">'
      +     '<button type="button" class="mw-tab on" id="rhTabText" onclick="window.rhTab(\'text\')"><i class="fa-solid fa-align-right"></i> ' + T('دەق', 'Text', 'Text', 'نص') + '</button>'
      +     '<button type="button" class="mw-tab" id="rhTabIndex" onclick="window.rhTab(\'index\')"><i class="fa-solid fa-list"></i> ' + T('فهرست', 'Index', 'Index', 'فهرس') + '</button>'
      +     '<button type="button" class="mw-tab" id="rhTabSearch" onclick="window.rhTab(\'search\')"><i class="fa-solid fa-magnifying-glass"></i> ' + T('گەڕان', 'Suche', 'Search', 'بحث') + '</button>'
      + '<button type="button" class="mw-tab" onclick="window.QkHub\u0026\u0026window.QkHub.openPen()" title="' + esc(T('فۆنت و قەبارە', 'Schrift und Größe', 'Font and size', 'الخط والحجم')) + '" aria-label="' + esc(T('فۆنت و قەبارە', 'Schrift und Größe', 'Font and size', 'الخط والحجم')) + '"><i class="fa-solid fa-font"></i> Aa</button>'
      +   '</div>'
      +   '<div class="mw-panes">'
      +     '<div class="mw-pane on" id="rhPaneText">'
      +       '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;flex-wrap:wrap">'
      +         '<b style="font-size:1.35rem;color:#f0d67a;letter-spacing:.2px">' + esc(sName) + '</b>'
      +         '<a href="#" onclick="event.preventDefault();window.rhOpenSurahPicker()" style="font-size:.74rem;font-weight:800;color:#c4b5fd;text-decoration:none;border:1px solid rgba(168,85,247,.4);border-radius:9px;padding:5px 10px"><i class="fa-solid fa-list-ul"></i> ' + T('سورەت', 'Sure', 'Surah', 'سورة') + '</a>'
      +       '</div>'
      + '<div class="mw-volrow" id="rhVolRow"></div>'
      + '<div class="mw-volcap" style="font-size:.66rem;color:#8fa6bd;letter-spacing:.3px;margin:2px 0 6px">' + T('بەرگ', 'Band', 'Volume', 'الجلد') + ' ▾</div>'
      +       '<article id="rhText"></article>'
      +     '</div>'
      +     '<div class="mw-pane" id="rhPaneIndex">'
      +       '<input class="mw-srch" id="rhSurahFilter" dir="auto" type="search" placeholder="' + esc(T('گەڕان لە ناوی سورەتان...', 'Suren suchen...', 'Search surah names...', 'ابحث في أسماء السور...')) + '" oninput="window.rhFilterSurahs(this.value)">'
      +       '<div class="mw-grid" id="rhSurahGrid"></div>'
      +     '</div>'
      +     '<div class="mw-pane" id="rhPaneSearch">'
      +       '<input class="mw-srch" id="rhSearchInput" type="search" dir="auto" placeholder="' + esc(T('گەڕان لە دەقی ئەم سورەتە...', 'In dieser Sure suchen...', 'Search this surah...', 'ابحث في نص هذه السورة...')) + '" onkeydown="if(event.key===\'Enter\')window.rhSearch()">'
      +       '<button type="button" class="mw-back" style="min-width:140px;margin:0 0 10px" onclick="window.rhSearch()">' + T('گەڕان', 'Suchen', 'Search', 'بحث') + '</button>'
      +       '<div id="rhSearchResults" class="mw-results"></div>'
      +     '</div>'
      +   '</div>'
      +   '<div class="mw-rangebar">'
      +     '<input class="mw-range" id="rhRange" type="range" min="1" max="1" step="1" oninput="window.rhSlider(this.value)">'
      +     '<div class="mw-ends" id="rhEnds"></div>'
      +   '</div>'
      +   '<div class="mw-nav" id="rhNav">'
      +     '<button type="button" class="mw-arrow" id="rhPrev" onclick="window.rhStep(-1)"><i class="fa-solid fa-chevron-right"></i> ' + T('پێشوو', 'Zurück', 'Previous', 'السابق') + '</button>'
      +     '<span class="mw-pos" id="rhPos"></span>'
      +     '<button type="button" class="mw-arrow" id="rhNext" onclick="window.rhStep(1)">' + T('دواتر', 'Weiter', 'Next', 'التالي') + ' <i class="fa-solid fa-chevron-left"></i></button>'
      +   '</div>'
      +   '<button type="button" class="mw-back" onclick="window.rhClose()"><span aria-hidden="true">‹</span> ' + T('پاشڤەگەڕان', 'Zurück', 'Back', 'رجوع') + '</button>'
      + '</div>';
    if (!isRTL()) document.getElementById('rhRoot').classList.add('ltr');
    if (!isRTL() && document.getElementById('rhNav')) document.getElementById('rhNav').classList.add('dl');
    fillSurahs('');
    fillVols('rh');
    switchTab(R.tab || 'text');
    renderText();
    syncPager();
  }

  function fillSurahs(filter) {
    var grid = document.getElementById('rhSurahGrid');
    if (!grid || typeof ALL_114_SURAHS === 'undefined') return;
    var q = norm(filter || '');
    grid.innerHTML = ALL_114_SURAHS.filter(function (s) {
      if (!q) return true;
      return norm(s.arabic || '').indexOf(q) >= 0 || norm(s.name || '').indexOf(q) >= 0 || String(s.id) === q;
    }).map(function (s) {
      return '<button type="button" class="rh-s' + (s.id === R.surah ? ' on' : '') + '"'
        + ' onclick="window.rhJumpSurah(' + s.id + ')" title="' + esc(s.name || '') + '">'
        + '<b dir="rtl">' + esc(s.arabic || s.name || '') + '</b>'
        + '<s dir="auto">' + esc(s.name || '') + '</s>'
        + '<i>' + num((window.TAFSIR_BOOK_INDEX && window.TAFSIR_BOOK_INDEX.ruh && window.TAFSIR_BOOK_INDEX.ruh[s.id]) ? window.TAFSIR_BOOK_INDEX.ruh[s.id][1] : s.id) + '</i>'
        + '</button>';
    }).join('');
  }

  function fillVols(prefix) {
    var row = document.getElementById(prefix + 'VolRow');
    if (!row) return;
    var seen = {}, list = [];
    R.entries.forEach(function (e) { if (e.v != null && !seen[e.v]) { seen[e.v] = 1; list.push(e.v); } });
    list.sort(function (a, b) { return a - b; });
    row.innerHTML = list.map(function (v) {
      var on = R.entries[R.pi] && R.entries[R.pi].v === v;
      return '<button type="button" class="mw-vol' + (on ? ' on' : '') + '" onclick="window.' + prefix + 'VolJump(' + v + ')" title="' + T('بەرگ', 'Band', 'Vol.', 'ج') + ' ' + num(v) + '">' + num(v) + '</button>';
    }).join('');
  }
  window.rhVolJump = function (v) {
    for (var i = 0; i < R.entries.length; i++) {
      if (R.entries[i].v === v) { R.pi = nearestPage(R.entries[i].p || 0); switchTab('text'); syncPager(); highlightCurrent(); fillVols('rh'); return; }
    }
  };

  function switchTab(tab) {
    R.tab = tab;
    [['text', 'Text'], ['index', 'Index'], ['search', 'Search']].forEach(function (pair) {
      var p = document.getElementById('rhPane' + pair[1]);
      var b = document.getElementById('rhTab' + pair[1]);
      if (p) p.classList.toggle('on', pair[0] === tab);
      if (b) b.classList.toggle('on', pair[0] === tab);
    });
  }

  function renderText() {
    var host = document.getElementById('rhText');
    if (!host) return;
    var has = 0;
    host.innerHTML = R.entries.map(function (e) {
      if (!e.t) return '';
      has = 1;
      var cite = (e.p != null && e.v != null)
        ? '<span class="rh-cite">' + T('بەرگ', 'Band', 'Vol.', 'ج') + ' ' + num(e.v) + ' · ' + T('پەڕە', 'Seite', 'Page', 'صفحة') + ' ' + num(e.p) + '</span>'
        : '';
      var note = e.linked
        ? '<span class="rh-note">' + T('لەگەڵ ئایەتی', 'mit Ayah', 'with ayah', 'مبسوطة مع الآية') + ' ' + num(e.linked) + '</span>'
        : '';
      return '<article class="rh-card" id="rhA' + e.n + '">'
        + '<div class="rh-chead">'
        +   '<span class="rh-ayah">' + T('ئایەت', 'Ayah', 'Ayah', 'الآية') + ' ' + num(e.n) + '</span>'
        +   cite + note
        + '</div>'
        + '<div class="rh-txt">' + esc(e.t) + '</div>'
        + '</article>';
    }).join('');
    if (!has) {
      var meta = surahMeta(R.surah);
      host.innerHTML = '<div class="mw-notice">'
        + T('دەقی تەفسیر بۆ ئەم سورەتە نەدۆزرایەوە.', 'Für diese Sure liegt kein Tafsir-Text vor.', 'No tafsir text found for this surah.', 'لم يتم العثور على نص التفسير لهذه السورة.')
        + (meta ? ' (' + num(meta.id) + ')' : '') + '</div>';
    }
  }

  function syncPager() {
    var range = document.getElementById('rhRange');
    var ends = document.getElementById('rhEnds');
    var pos = document.getElementById('rhPos');
    if (!R.pages.length) {
      if (range) range.style.display = 'none';
      if (ends) ends.innerHTML = '';
      if (pos) pos.textContent = '';
      return;
    }
    var first = R.pages[0].p;
    var last = R.pages[R.pages.length - 1].p;
    if (last < first) { var t = first; first = last; last = t; }
    var cur = R.pages[Math.min(R.pi, R.pages.length - 1)];
    if (range) {
      range.style.display = '';
      range.min = String(first);
      range.max = String(last);
      range.value = String(cur.p);
      range.disabled = (first === last);
    }
    if (ends) ends.innerHTML = '<span>' + num(first) + '</span><span>' + num(last) + '</span>';
    if (pos) pos.innerHTML = T('پەڕە', 'Seite', 'Page', 'صفحة') + ' ' + num(cur.p)
      + ' <span style="color:#7f8fa4;font-weight:700">' + T('ژ', 'von', 'of', 'من') + ' ' + num(R.pages.length) + '</span>';
  }

  function highlightCurrent() {
    Array.prototype.forEach.call(document.querySelectorAll('.rh-card.on'), function (el) { el.classList.remove('on'); });
    if (!R.pages.length) return;
    var cur = R.pages[Math.min(R.pi, R.pages.length - 1)];
    var el = document.getElementById('rhA' + cur.n);
    if (el) el.classList.add('on');
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function nearestPage(p) {
    var best = 0;
    for (var i = 0; i < R.pages.length; i++) if (R.pages[i].p <= p) best = i;
    return best;
  }

  function runSearch() {
    var box = document.getElementById('rhSearchResults');
    var inp = document.getElementById('rhSearchInput');
    if (!box) return;
    var q = norm(inp ? inp.value : '');
    if (q.length < 2) {
      box.innerHTML = '<div class="mw-notice">' + T('لانیکەم ٢ پیت بنووسە.', 'Mindestens 2 Zeichen.', 'Type at least 2 letters.', 'اكتب حرفين على الأقل.') + '</div>';
      return;
    }
    var results = [];
    R.entries.forEach(function (e) {
      if (!e.t) return;
      var src = norm(e.t);
      var at = src.indexOf(q);
      if (at < 0) return;
      results.push({ n: e.n, at: at, text: e.t });
    });
    if (!results.length) {
      box.innerHTML = '<div class="mw-notice">' + T('هیچ ئەنجامێک نەدۆزرایەوە.', 'Keine Treffer.', 'No results found.', 'لا توجد نتائج.') + '</div>';
      return;
    }
    box.innerHTML = results.slice(0, 40).map(function (r) {
      var raw = r.text;
      var startRaw = Math.max(0, Math.min(raw.length - 1, Math.round((r.at / Math.max(1, r.text.length)) * raw.length) - 60));
      var piece = esc(raw.slice(startRaw, startRaw + 150));
      return '<button type="button" class="mw-res" onclick="window.rhGoAyah(' + r.n + ')">'
        + '<b>' + T('ئایەت', 'Ayah', 'Ayah', 'الآية') + ' ' + num(r.n) + '</b>'
        + '<div style="font-family:var(--quran-font);color:#cbd5e1;font-size:.82rem;line-height:1.8;margin-top:4px">' + piece + '…</div>'
        + '</button>';
    }).join('');
  }

  /* ---------- public handlers ---------- */
  window.rhTab = function (t) { switchTab(t); };
  window.rhSlider = function (v) { R.pi = nearestPage(parseInt(v, 10)); syncPager(); highlightCurrent(); };
  window.rhStep = function (dir) {
    if (!R.pages.length) return;
    R.pi = Math.max(0, Math.min(R.pages.length - 1, R.pi + dir));
    syncPager();
    highlightCurrent();
  };
  window.rhFilterSurahs = function (v) { fillSurahs(v); };
  window.rhSearch = function () { runSearch(); };
  window.rhGoAyah = function (n) {
    switchTab('text');
    var el = document.getElementById('rhA' + n);
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  window.rhJumpSurah = function (id) {
    id = parseInt(id, 10);
    if (!id || id === R.surah) { switchTab('text'); return; }
    if (window.state) {
      window.state.tafsirSurah = id;
      window.state.tafsirAyah = 1;
    }
    if (typeof window.onTafsirSurahChange === 'function') { window.onTafsirSurahChange(id); return; }
    R.surah = id;
    if (typeof window.renderTafsirStudio === 'function') window.renderTafsirStudio();
  };
  window.rhOpenSurahPicker = function () {
    if (typeof window.openSurahPickerFor === 'function') window.openSurahPickerFor('tafsir');
  };
  window.rhClose = function () {
    if (typeof window.exitBookMode === 'function') window.exitBookMode();
    if (typeof window.selectTafsirEdition === 'function') window.selectTafsirEdition('none');
  };
  window.rhRetry = function () {
    var c = document.getElementById('tafsirCardsContainer');
    if (c) renderRuhReader(c, null);
  };

  /* ---------- entry ---------- */
  async function renderRuhReader(container, info) {
    if (!container) return;
    ensureCss();
    R.container = container;
    var wanted = (window.state && parseInt(state.tafsirSurah, 10)) || R.surah || 1;
    R.surah = wanted;
    R.tab = 'text';
    container.innerHTML = '<div class="mw"><div class="mw-load"><i class="fa-solid fa-spinner fa-spin"></i>'
      + '<div style="font-weight:900">' + esc((info && info.name) || 'تفسير روح المعاني') + '</div>'
      + '<div style="font-size:.78rem;color:#94a3b8;margin-top:6px">' + esc((info && info.scholar) || '') + '</div></div></div>';
    try {
      if (typeof window.loadRuhSurah === 'function') {
        await window.loadRuhSurah(R.surah);
      } else {
        var res = await fetch('tafsir_ruh/s' + String(R.surah).padStart(3, '0') + '.json');
        if (!res.ok) throw new Error('HTTP ' + res.status);
        window.RUH_CACHE = window.RUH_CACHE || {};
        window.RUH_CACHE[String(R.surah)] = await res.json();
      }
    } catch (e) {
      container.innerHTML = '<div class="mw"><div class="mw-load">'
        + '<i class="fa-solid fa-triangle-exclamation" style="color:#f87171"></i>'
        + '<div style="font-weight:900;color:#fca5a5;margin-bottom:6px">' + T('بارکردنی کتێب سەرکەوتوو نەبوو', 'Buch konnte nicht geladen werden', 'Could not load the book', 'تعذّر تحميل الكتاب') + '</div>'
        + '<div style="font-size:.78rem;color:#94a3b8;margin-bottom:12px">' + esc(e && e.message ? e.message : '') + '</div>'
        + '<button type="button" class="mw-back" style="margin:0 auto;min-width:180px" onclick="window.rhRetry()">' + T('دووبارە هەوڵدان', 'Erneut versuchen', 'Retry', 'إعادة المحاولة') + '</button>'
        + '</div></div>';
      return;
    }
    build();
    shell(container, info);
    try {
      container.scrollTop = 0;
      var sc = container.parentElement;
      while (sc && sc !== document.body) { if (sc.scrollHeight > sc.clientHeight + 4) { sc.scrollTop = 0; break; } sc = sc.parentElement; }
    } catch (e) {}
  }

  window.addEventListener('app-language-changed', function () {
    if (window.state && state.tafsirEdition === 'ar_ruh' && R.container && document.getElementById('rhRoot')) {
      shell(R.container, null);
    }
  });

  window.renderRuhReader = renderRuhReader;
})();
