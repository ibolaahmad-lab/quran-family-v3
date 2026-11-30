/* Mawahib al-Rahman fi Tafsir al-Quran — exact DOCX text reader
   Source: 7 volumes supplied by the user (DOCX). Text is shown verbatim,
   with the printed page numbers preserved. No per-ayah rewriting. */
(function () {
  'use strict';

  var DATA_URL = 'mawahib_tafsir_data.js?v=v3_r41';
  var M = window.MawahibReaderState = window.MawahibReaderState || {
    data: null,
    loading: null,
    vol: 0,
    pi: 0,
    currentSurah: null,
    pendingSurah: null,
    normCache: null
  };

  function uiLang() {
    try {
      return window.currentAppLanguage || localStorage.getItem('quran_app_language') || 'ku';
    } catch (e) { return 'ku'; }
  }

  function T(ku, de, en, ar) {
    var l = uiLang();
    if (l === 'ar') return ar;
    if (l === 'en') return en;
    if (l === 'de') return de;
    return ku;
  }

  function norm(s) {
    return String(s || '')
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[\u060C\u061B\u061F\u066A-\u066D]/g, ' ')
      .replace(/[^\u0600-\u06FF\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function injectStyles() {
    if (document.getElementById('mawahibReaderStyles')) return;
    var st = document.createElement('style');
    st.id = 'mawahibReaderStyles';
    st.textContent = [
      '.mawahib-reader{direction:rtl;text-align:right;background:linear-gradient(165deg,rgba(16,28,42,.98),rgba(7,13,20,.99));border:1.4px solid rgba(212,175,55,.38);border-radius:20px;padding:14px;box-shadow:0 18px 44px rgba(0,0,0,.55);color:#e5e7eb;}',
      '.mawahib-head{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;border-bottom:1px solid rgba(255,255,255,.09);padding-bottom:10px;margin-bottom:10px;flex-wrap:wrap;}',
      '.mawahib-head-main{display:flex;align-items:center;gap:10px;min-width:0;}',
      '.mawahib-orb{width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#d4af37,#8a6d1d);color:#111827;font-size:1.05rem;flex:0 0 auto;box-shadow:0 6px 16px rgba(212,175,55,.25);}',
      '.mawahib-title{font-weight:900;font-size:1rem;color:#fff;line-height:1.5;}',
      '.mawahib-sub{font-size:.7rem;color:#9ca3af;margin-top:2px;line-height:1.6;}',
      '.mawahib-close{border:1px solid rgba(239,68,68,.35);background:rgba(239,68,68,.12);color:#fca5a5;border-radius:10px;padding:6px 10px;font-size:.72rem;font-weight:800;cursor:pointer;white-space:nowrap;}',
      '.mawahib-close:hover{background:rgba(239,68,68,.22);}',
      '.mawahib-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end;margin-bottom:8px;}',
      '.mawahib-field{display:flex;flex-direction:column;gap:3px;font-size:.66rem;color:#94a3b8;font-weight:700;min-width:0;max-width:100%;flex:1 1 140px;}',
      '.mawahib-field select,.mawahib-field input{background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.14);border-radius:9px;color:#f8fafc;padding:6px 8px;font-size:.76rem;outline:none;max-width:100%;box-sizing:border-box;}',
      '.mawahib-field select:focus,.mawahib-field input:focus{border-color:rgba(212,175,55,.65);}',
      '.mawahib-pager{display:flex;align-items:center;gap:5px;flex-wrap:wrap;}',
      '.mawahib-btn{border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#e5e7eb;border-radius:9px;padding:6px 9px;font-size:.72rem;font-weight:800;cursor:pointer;white-space:nowrap;}',
      '.mawahib-btn:hover{background:rgba(212,175,55,.16);border-color:rgba(212,175,55,.45);color:#fde68a;}',
      '.mawahib-btn:disabled{opacity:.4;cursor:not-allowed;}',
      '.mawahib-pageinput{width:62px;text-align:center;}',
      '.mawahib-searchrow{display:flex;gap:6px;margin:6px 0 4px;}',
      '.mawahib-searchrow input{flex:1;min-width:0;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.14);border-radius:10px;color:#f8fafc;padding:7px 10px;font-size:.78rem;outline:none;}',
      '.mawahib-searchrow input:focus{border-color:rgba(212,175,55,.65);}',
      '.mawahib-searchrow button{border:0;border-radius:10px;padding:7px 12px;background:linear-gradient(135deg,#d4af37,#a17c1f);color:#111827;font-weight:900;font-size:.76rem;cursor:pointer;white-space:nowrap;}',
      '.mawahib-notice{border-radius:10px;padding:7px 9px;font-size:.72rem;line-height:1.7;margin:5px 0;background:rgba(245,158,11,.12);border:1px solid rgba(245,158,11,.4);color:#fcd34d;}',
      '.mawahib-notice.err{background:rgba(239,68,68,.12);border-color:rgba(239,68,68,.4);color:#fca5a5;}',
      '.mawahib-results{display:flex;flex-direction:column;gap:4px;margin:6px 0;max-height:220px;overflow:auto;}',
      '.mawahib-result{text-align:right;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#d1d5db;border-radius:8px;padding:6px 8px;font-size:.72rem;line-height:1.6;cursor:pointer;}',
      '.mawahib-result:hover{background:rgba(212,175,55,.12);border-color:rgba(212,175,55,.35);}',
      '.mawahib-pagebar{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0 6px;padding-top:8px;border-top:1px solid rgba(255,255,255,.08);}',
      '.mawahib-pagelabel{font-size:.73rem;font-weight:900;color:#fde68a;}',
      '.mawahib-volmeta{font-size:.68rem;color:#94a3b8;}',
      '.mawahib-body{max-height:62vh;overflow:auto;padding:4px 2px 10px;scroll-behavior:smooth;}',
      '.mawahib-p{font-family:"Amiri","Scheherazade New","Traditional Arabic",serif;font-size:1.16rem;line-height:2.15;color:#f8fafc;margin:0 0 14px;text-align:justify;}',
      '.mawahib-heading{color:#fbbf24;font-weight:900;font-size:1.22rem;border-right:3px solid rgba(212,175,55,.7);padding-right:9px;text-align:right;}',
      '.mawahib-ayah{color:#fef3c7;}',
      '.mawahib-foot{margin-top:8px;border-top:1px solid rgba(255,255,255,.08);padding-top:8px;font-size:.66rem;color:#94a3b8;line-height:1.8;}',
      '.mawahib-loading{text-align:center;padding:42px 16px;color:#fde68a;}',
      '.mawahib-loading i{font-size:2rem;margin-bottom:10px;}',
      '@media(max-width:640px){.mawahib-reader{padding:11px;border-radius:16px;}.mawahib-body{max-height:none;}.mawahib-p{font-size:1.08rem;}.mawahib-title{font-size:.92rem;}}'
    ].join('');
    document.head.appendChild(st);
  }

  function loadData() {
    if (window.MAWAHIB_TAFSIR) {
      M.data = window.MAWAHIB_TAFSIR;
      return Promise.resolve(M.data);
    }
    if (M.loading) return M.loading;
    M.loading = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = DATA_URL;
      s.async = true;
      s.onload = function () {
        if (window.MAWAHIB_TAFSIR) {
          M.data = window.MAWAHIB_TAFSIR;
          resolve(M.data);
        } else {
          reject(new Error('MAWAHIB data missing after load'));
        }
      };
      s.onerror = function () {
        reject(new Error('Unable to load MAWAHIB data'));
      };
      document.head.appendChild(s);
    });
    return M.loading;
  }

  function surahMeta(id) {
    if (typeof ALL_114_SURAHS === 'undefined') return null;
    return ALL_114_SURAHS.find(function (s) { return s.id === id; }) || null;
  }

  function jumpToSurah(id) {
    var data = M.data;
    if (!data) return false;
    var x = data.surahIndex[String(id)];
    if (!x) return false;
    M.vol = x[0] - 1;
    M.pi = x[1];
    M.currentSurah = id;
    M.pendingSurah = id;
    return true;
  }

  function fillSelects() {
    var surahSel = document.getElementById('mawahibSurahSelect');
    if (surahSel && typeof ALL_114_SURAHS !== 'undefined') {
      surahSel.innerHTML = '';
      ALL_114_SURAHS.forEach(function (s) {
        var o = document.createElement('option');
        o.value = String(s.id);
        o.textContent = s.id + '. ' + s.name + ' — ' + s.arabic;
        surahSel.appendChild(o);
      });
      if (M.currentSurah) surahSel.value = String(M.currentSurah);
    }
    var volSel = document.getElementById('mawahibVolumeSelect');
    if (volSel && M.data) {
      volSel.innerHTML = '';
      M.data.volumes.forEach(function (v, i) {
        var o = document.createElement('option');
        o.value = String(i);
        o.textContent = v.label + ' (' + v.pages.length + ')';
        volSel.appendChild(o);
      });
      volSel.value = String(M.vol);
    }
  }

  function showNotice(text, isError) {
    var n = document.getElementById('mawahibNotice');
    if (!n) return;
    n.textContent = text || '';
    n.dir = 'auto';
    n.className = 'mawahib-notice' + (isError ? ' err' : '');
    n.style.display = text ? 'block' : 'none';
  }

  function pageNorm(v, pi) {
    if (!M.normCache) M.normCache = {};
    var key = v + ':' + pi;
    if (M.normCache[key]) return M.normCache[key];
    var pg = M.data.volumes[v].pages[pi];
    var txt = norm(pg.paras.join(' '));
    M.normCache[key] = txt;
    return txt;
  }

  function renderPage() {
    if (!M.data) return;
    var vol = M.data.volumes[M.vol];
    if (!vol) return;
    if (M.pi < 0) M.pi = 0;
    if (M.pi >= vol.pages.length) M.pi = vol.pages.length - 1;
    var pg = vol.pages[M.pi];

    var pl = document.getElementById('mawahibPageLabel');
    if (pl) pl.textContent = T('پەڕە', 'Seite', 'Page', 'الصفحة') + ' ' + pg.p;
    var vm = document.getElementById('mawahibVolMeta');
    if (vm) vm.textContent = vol.label + (vol.edition ? ' · ' + vol.edition : '') + (vol.year ? ' · ' + vol.year : '');
    var input = document.getElementById('mawahibPageInput');
    if (input) input.value = String(pg.p);
    var prev = document.getElementById('mawahibPrevBtn');
    var next = document.getElementById('mawahibNextBtn');
    if (prev) prev.disabled = (M.vol === 0 && M.pi === 0);
    if (next) next.disabled = (M.vol === M.data.volumes.length - 1 && M.pi === vol.pages.length - 1);

    var body = document.getElementById('mawahibPageText');
    if (!body) return;
    body.innerHTML = '';
    var frag = document.createDocumentFragment();
    pg.paras.forEach(function (text) {
      var p = document.createElement('p');
      var t = String(text || '').trim();
      if (!t) return;
      p.className = 'mawahib-p';
      if (/^سورة\s/.test(t) && t.length < 140) p.className += ' mawahib-heading';
      else if (t.charAt(0) === '﴿') p.className += ' mawahib-ayah';
      p.textContent = t;
      frag.appendChild(p);
    });
    body.appendChild(frag);

    if (M.pendingSurah && M.pendingSurah === M.currentSurah) {
      var heads = body.querySelectorAll('.mawahib-heading');
      if (heads.length) {
        try { heads[0].scrollIntoView({ block: 'center' }); } catch (e) {}
      }
      M.pendingSurah = null;
    }
  }

  function renderShell(container, info) {
    injectStyles();
    var meta = M.data.meta || {};
    container.innerHTML = [
      '<div class="mawahib-reader" id="mawahibReader" dir="rtl">',
        '<div class="mawahib-head">',
          '<div class="mawahib-head-main">',
            '<div class="mawahib-orb"><i class="fa-solid fa-book-quran"></i></div>',
            '<div>',
              '<div class="mawahib-title">' + esc(meta.title || 'مواهب الرحمن في تفسير القرآن') + '</div>',
              '<div class="mawahib-sub" dir="auto">' + esc(meta.author || 'عبد الكريم محمد المدرس') + ' · ' + esc(meta.publisher || '') + '</div>',
              '<div class="mawahib-sub" dir="auto">' + T('٧ مجلدات · دەقی تەواوی کتێب', '7 Bände · vollständiger Buchtext', '7 volumes · complete book text', '٧ مجلدات · النص الكامل للكتاب') + '</div>',
            '</div>',
          '</div>',
          '<button type="button" class="mawahib-close" dir="auto" onclick="selectTafsirEdition(\'none\')"><i class="fa-solid fa-xmark"></i> ' + T('داخستن', 'Schließen', 'Close', 'إغلاق') + '</button>',
        '</div>',
        '<div class="mawahib-tools">',
          '<label class="mawahib-field"><span dir="auto">' + T('سورت', 'Sure', 'Surah', 'السورة') + '</span><select id="mawahibSurahSelect" onchange="window.mawahibOnSurahChange(this.value)"></select></label>',
          '<label class="mawahib-field"><span dir="auto">' + T('مجلد', 'Band', 'Volume', 'المجلد') + '</span><select id="mawahibVolumeSelect" onchange="window.mawahibOnVolumeChange(this.value)"></select></label>',
          '<div class="mawahib-field"><span dir="auto">' + T('پەڕە', 'Seite', 'Page', 'الصفحة') + '</span><div class="mawahib-pager">',
            '<button type="button" class="mawahib-btn" dir="auto" id="mawahibPrevBtn" onclick="window.mawahibStep(-1)">' + T('پێشوو', 'Zurück', 'Previous', 'السابق') + '</button>',
            '<input class="mawahib-pageinput" id="mawahibPageInput" dir="ltr" type="number" inputmode="numeric" onkeydown="if(event.key===\'Enter\')window.mawahibGoPage()">',
            '<button type="button" class="mawahib-btn" dir="auto" id="mawahibNextBtn" onclick="window.mawahibStep(1)">' + T('دواتر', 'Weiter', 'Next', 'التالي') + '</button>',
          '</div></div>',
        '</div>',
        '<div class="mawahib-searchrow">',
          '<input id="mawahibSearchInput" type="search" dir="auto" placeholder="' + T('گەڕان لە دەقی کتێب...', 'Im Buchtext suchen...', 'Search the book text...', 'ابحث في نص الكتاب...') + '" onkeydown="if(event.key===\'Enter\')window.mawahibSearch()">',
          '<button type="button" dir="auto" onclick="window.mawahibSearch()"><i class="fa-solid fa-magnifying-glass"></i> ' + T('گەڕان', 'Suchen', 'Search', 'بحث') + '</button>',
        '</div>',
        '<div id="mawahibNotice" class="mawahib-notice" style="display:none"></div>',
        '<div id="mawahibSearchResults" class="mawahib-results"></div>',
        '<div class="mawahib-pagebar"><span class="mawahib-pagelabel" dir="auto" id="mawahibPageLabel"></span><span class="mawahib-volmeta" dir="auto" id="mawahibVolMeta"></span></div>',
        '<article class="mawahib-body" id="mawahibPageText"></article>',
        '<div class="mawahib-foot" dir="auto">' + T(
          'دەق وەک خۆی لە فایلەکانی DOCX ھاتووە، بەبێ کورتکردنەوە. ژمارەکانی پەڕە ژمارەی چاپی کتێبن. سورەی ونبوو: الحج (لە فایلەکاندا نییە).',
          'Der Text steht unverändert aus den DOCX-Dateien, ohne Kürzung. Seitenzahlen sind die Druckseiten. Fehlende Sure: Al-Hajj (in den Dateien nicht enthalten).',
          'Text is verbatim from the DOCX files, without abridgement. Page numbers are the printed pages. Missing surah: Al-Hajj (not present in these files).',
          'النص كما ورد في ملفات DOCX دون اختصار. أرقام الصفحات هي أرقام صفحات الطبعة. السورة غير الموجودة في الملفات: الحج.'
        ) + '</div>',
      '</div>'
    ].join('');
    fillSelects();
    renderPage();
  }

  function renderError(container, err) {
    injectStyles();
    container.innerHTML = [
      '<div class="mawahib-reader" dir="rtl">',
        '<div class="mawahib-loading">',
          '<i class="fa-solid fa-triangle-exclamation" style="color:#f87171"></i>',
          '<div dir="auto" style="font-weight:900;color:#fca5a5;margin-bottom:6px">' + T('بارکردنی کتێب سەرکەوتوو نەبوو', 'Buch konnte nicht geladen werden', 'Could not load the book', 'تعذّر تحميل الكتاب') + '</div>',
          '<div dir="auto" style="font-size:.74rem;color:#94a3b8;margin-bottom:10px">' + esc(err && err.message ? err.message : '') + '</div>',
          '<button type="button" class="mawahib-btn" onclick="window.mawahibRetry()">' + T('دووبارە هەوڵبدەرەوە', 'Erneut versuchen', 'Try again', 'إعادة المحاولة') + '</button>',
        '</div>',
      '</div>'
    ].join('');
  }

  async function renderMawahibReader(container, info) {
    if (!container) return;
    injectStyles();
    container.innerHTML = '<div class="mawahib-reader" dir="rtl"><div class="mawahib-loading"><i class="fa-solid fa-spinner fa-spin"></i><div style="font-weight:800">' + T('دەقی کتێب بار دەکرێت...', 'Buchtext wird geladen...', 'Loading the book text...', 'جارٍ تحميل نص الكتاب...') + '</div><div style="font-size:.72rem;color:#94a3b8;margin-top:5px">' + esc(info && info.name ? info.name : '') + '</div></div></div>';
    try {
      await loadData();
    } catch (e) {
      renderError(container, e);
      return;
    }
    var sid = (window.state && state.tafsirSurah) ? state.tafsirSurah : 1;
    if (M.currentSurah !== sid || M.vol == null) {
      var ok = jumpToSurah(sid);
      if (!ok) {
        M.vol = Math.min(4, M.data.volumes.length - 1);
        M.pi = 0;
        M.currentSurah = sid;
      }
    }
    if (M.vol == null) { M.vol = 0; M.pi = 0; }
    renderShell(container, info);
    if (M.data.meta && M.data.meta.missingSurahs && M.data.meta.missingSurahs.indexOf(sid) >= 0) {
      showNotice(T(
        'سورەی الحج لە فایلەکانی ئەم کتێبەدا نییە. دەقی پەڕەکانی تر بەردەستە.',
        'Sure Al-Hajj fehlt in diesen Buchdateien. Der übrige Text ist verfügbar.',
        'Surah Al-Hajj is not present in these book files. The rest of the text is available.',
        'سورة الحج غير موجودة في ملفات هذا الكتاب. بقية النص متاحة.'
      ), true);
    }
  }

  window.mawahibOnSurahChange = function (val) {
    var id = parseInt(val, 10);
    if (!id || !M.data) return;
    if (!jumpToSurah(id)) {
      var ss0 = document.getElementById('mawahibSurahSelect');
      if (ss0) ss0.value = M.currentSurah ? String(M.currentSurah) : '';
      showNotice(T(
        'سورەی الحج لە فایلەکانی ئەم کتێبەدا نییە.',
        'Sure Al-Hajj fehlt in diesen Buchdateien.',
        'Surah Al-Hajj is not present in these book files.',
        'سورة الحج غير موجودة في ملفات هذا الكتاب.'
      ), true);
      return;
    }
    M.normCache = M.normCache || {};
    renderShell(document.getElementById('tafsirCardsContainer'), null);
    showNotice('', false);
  };

  window.mawahibOnVolumeChange = function (val) {
    var i = parseInt(val, 10);
    if (!M.data || isNaN(i)) return;
    M.vol = Math.max(0, Math.min(M.data.volumes.length - 1, i));
    M.pi = 0;
    M.currentSurah = null;
    if (typeof ALL_114_SURAHS !== 'undefined') {
      var first = ALL_114_SURAHS.find(function (s) {
        var x = M.data.surahIndex[String(s.id)];
        return x && x[0] === M.vol + 1;
      });
      if (first) M.pi = M.data.surahIndex[String(first.id)][1];
    }
    var ss = document.getElementById('mawahibSurahSelect');
    if (ss) ss.value = '';
    renderPage();
    showNotice('', false);
    var body = document.getElementById('mawahibPageText');
    if (body) body.scrollTop = 0;
  };

  window.mawahibStep = function (dir) {
    if (!M.data) return;
    var vol = M.data.volumes[M.vol];
    M.pi += dir;
    if (M.pi < 0) {
      if (M.vol > 0) { M.vol--; M.pi = M.data.volumes[M.vol].pages.length - 1; }
      else M.pi = 0;
    } else if (M.pi >= vol.pages.length) {
      if (M.vol < M.data.volumes.length - 1) { M.vol++; M.pi = 0; }
      else M.pi = vol.pages.length - 1;
    }
    var vs = document.getElementById('mawahibVolumeSelect');
    if (vs) vs.value = String(M.vol);
    renderPage();
  };

  window.mawahibGoPage = function () {
    if (!M.data) return;
    var input = document.getElementById('mawahibPageInput');
    var p = parseInt(input ? input.value : '', 10);
    if (isNaN(p)) return;
    var pages = M.data.volumes[M.vol].pages;
    var idx = pages.findIndex(function (x) { return x.p === p; });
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
  };

  window.mawahibSearch = function () {
    if (!M.data) return;
    var input = document.getElementById('mawahibSearchInput');
    var q = norm(input ? input.value : '');
    var box = document.getElementById('mawahibSearchResults');
    if (!box) return;
    box.innerHTML = '';
    if (q.length < 3) {
      showNotice(T('لانیکەم ٣ پیت بنووسە بۆ گەڕان.', 'Mindestens 3 Zeichen eingeben.', 'Enter at least 3 characters.', 'أدخل ٣ أحرف على الأقل للبحث.'), false);
      return;
    }
    showNotice('', false);
    var results = [];
    for (var vi = 0; vi < M.data.volumes.length && results.length < 30; vi++) {
      var pages = M.data.volumes[vi].pages;
      for (var pi = 0; pi < pages.length && results.length < 30; pi++) {
        var n = pageNorm(vi, pi);
        if (n.indexOf(q) >= 0) {
          var raw = pages[pi].paras.join(' ');
          var pos = raw.indexOf(q);
          var start = Math.max(0, Math.min(raw.length - 1, pos >= 0 ? pos - 50 : 0));
          results.push({ v: vi, pi: pi, p: pages[pi].p, snippet: raw.slice(start, start + 190) });
        }
      }
    }
    if (!results.length) {
      showNotice(T('هیچ ئەنجامێک نەدۆزرایەوە.', 'Keine Treffer.', 'No results found.', 'لا توجد نتائج.'), false);
      return;
    }
    results.forEach(function (r) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mawahib-result';
      b.dir = 'auto';
      b.textContent = M.data.volumes[r.v].label + ' · ' + T('پەڕە', 'Seite', 'Page', 'الصفحة') + ' ' + r.p + ' — ' + r.snippet;
      b.addEventListener('click', function () {
        M.vol = r.v; M.pi = r.pi; M.currentSurah = null;
        var vs = document.getElementById('mawahibVolumeSelect');
        if (vs) vs.value = String(M.vol);
        var ss = document.getElementById('mawahibSurahSelect');
        if (ss) ss.value = '';
        var rb = document.getElementById('mawahibSearchResults');
        if (rb) rb.innerHTML = '';
        renderPage();
        var body = document.getElementById('mawahibPageText');
        if (body) body.scrollTop = 0;
      });
      box.appendChild(b);
    });
  };

  window.addEventListener('app-language-changed', function () {
    if (window.state && state.tafsirEdition === 'ar_mawahib' && M.data) {
      var c = document.getElementById('tafsirCardsContainer');
      if (c && document.getElementById('mawahibReader')) renderShell(c, null);
    }
  });

  window.mawahibRetry = function () {
    M.loading = null;
    var c = document.getElementById('tafsirCardsContainer');
    if (c) renderMawahibReader(c, null);
  };

  window.renderMawahibReader = renderMawahibReader;
})();
