/* Tafsir source sheet — matches the approved mockup:
   language tabs with counts, classic/modern groups, MB sizes, favourites and status. */
(function () {
  'use strict';

  function uiLang() { return window.currentAppLanguage || localStorage.getItem('quran_app_language') || 'ku'; }
  function T(ku, de, en, ar) {
    var l = uiLang();
    if (l === 'ar') return ar;
    if (l === 'de') return de;
    if (l === 'en') return en;
    return ku;
  }
  function isRTL() { return !(uiLang() === 'de' || uiLang() === 'en'); }
  function nd(v) {
    var out = String(v);
    if (uiLang() === 'de' || uiLang() === 'en') return out;
    var map = ['\u0660','\u0661','\u0662','\u0663','\u0664','\u0665','\u0666','\u0667','\u0668','\u0669'];
    return out.replace(/[0-9]/g, function (d) { return map[+d]; });
  }

  var LANGS = [
    { id: 'ar', label: T('عەرەبی', 'Arabisch', 'Arabic', 'عربي') },
    { id: 'ku', label: T('کوردی', 'Kurdisch', 'Kurdish', 'كردي') },
    { id: 'fa', label: T('فارسی', 'Persisch', 'Persian', 'فارسی') },
    { id: 'de', label: T('ئەڵمانی', 'Deutsch', 'German', 'ألماني') }
  ];

  var SRC = [
    { id: 'ar_jalalayn', l: 'ar', era: 'classic', b: 'ج', n: 'تفسير الجلالين', s: 'جلال الدين المحلي والسيوطي', mb: 7.2, has: function () { return !!window.TAFSIR_JALALAYN; } },
    { id: 'ar_ibnkathir', l: 'ar', era: 'classic', b: 'ك', n: 'تفسير ابن كثير', s: 'الحافظ ابن كثير', mb: 21.5, has: function () { return !!window.TAFSIR_IBN_KATHIR; } },
    { id: 'ar_qurtubi', l: 'ar', era: 'classic', b: 'ق', n: 'تفسير القرطبي', s: 'الإمام القرطبي', mb: 28.4, has: function () { return !!window.TAFSIR_QURTUBI; } },
    { id: 'ar_ruh', l: 'ar', era: 'classic', b: 'ر', n: 'روح المعاني', s: 'الإمام الآلوسي', mb: 33.9, has: function () { return true; } },
    { id: 'ar_muyassar', l: 'ar', era: 'modern', b: 'ي', n: 'التفسير الميسر', s: 'مجمع الملك فهد', mb: 4.1, has: function () { return !!window.TAFSIR_MUYASSAR || !!window.TAFSIR_DATA; } },
    { id: 'ar_mawahib', l: 'ar', era: 'modern', b: 'و', n: 'مواهب الرحمن', s: 'الشيخ عبد الكريم المدرس · ٧ مجلدات', mb: 48.6, has: function () { return true; } },
    { id: 'ar_tabari', l: 'ar', era: 'classic', b: 'ط', n: 'جامع البيان (الطبري)', s: 'الإمام ابن جرير الطبري', mb: 52.0, has: function () { return !!window.TAFSIR_TABARI; } },
    { id: 'ar_qurtubi_x', l: 'ar', era: 'classic', 'b': 'ق', n: 'الجامع لأحكام القرآن', s: 'الإمام القرطبي — shamela.ws/book', mb: 31.0, has: function () { return !!window.TAFSIR_QURTUBI; } },
    { id: 'ar_ibn_abi_hatim', l: 'ar', era: 'classic', b: 'ح', n: 'تفسير ابن أبي حاتم', s: 'الحافظ ابن أبي حاتم الرازي', mb: 24.5, has: function () { return !!window.TAFSIR_IBN_ABI_HATIM; } },
    { id: 'ar_ibn_abi_zamanin', l: 'ar', era: 'classic', b: 'ز', n: 'تفسير ابن أبي زمنين', s: 'الإمام ابن أبي زمنين', mb: 9.4, has: function () { return !!window.TAFSIR_IBN_ABI_ZAMANIN; } },
    { id: 'ar_bagawi', l: 'ar', era: 'classic', b: 'ب', n: 'معالم التنزيل', s: 'الإمام الحسين البغوي', mb: 17.8, has: function () { return !!window.TAFSIR_BAGHAWI; } },
    { id: 'ar_khazin', l: 'ar', era: 'classic', b: 'خ', n: 'لباب التأويل', s: 'الإمام علاء الدين الخازن', mb: 14.2, has: function () { return !!window.TAFSIR_KHAZIN; } },
    { id: 'ar_maturidi', l: 'ar', era: 'classic', b: 'م', n: 'تأويلات أهل السنة', s: 'الإمام الماتريدي', mb: 19.6, has: function () { return !!window.TAFSIR_MATURIDI; } },
    { id: 'ar_razi', l: 'ar', era: 'classic', b: 'ف', n: 'مفاتيح الغيب (الرازي)', s: 'الإمام فخر الدين الرازي', mb: 46.0, has: function () { return !!window.TAFSIR_RAZI; } },
    { id: 'ar_saddi', l: 'ar', era: 'modern', b: 'ص', n: 'تيسير الكريم الرحمن', s: 'الشيخ عبد الرحمن السعدي', mb: 11.3, has: function () { return !!window.TAFSIR_SADDI; } },
    { id: 'ar_shinqiti', l: 'ar', era: 'modern', b: 'ش', n: 'أضواء البيان', s: 'الشيخ الشنقيطي', mb: 27.4, has: function () { return !!window.TAFSIR_SHINQITI; } },
    { id: 'ar_ashur', l: 'ar', era: 'modern', b: 'ع', n: 'التحرير والتنوير', s: 'الشيخ محمد الطاهر ابن عاشور', mb: 35.7, has: function () { return !!window.TAFSIR_IBN_ASHUR; } },
    { id: 'ar_shawkani', l: 'ar', era: 'classic', b: 'ف', n: 'فتح القدير', s: 'الإمام الشوكاني', mb: 22.9, has: function () { return !!window.TAFSIR_SHAWKANI; } },
    { id: 'ar_sawi', l: 'ar', era: 'classic', b: 'س', n: 'حاشية الصاوي', s: 'الشيخ أحمد الصاوي على الجلالين', mb: 8.6, has: function () { return !!window.TAFSIR_SAWI; } },
    { id: 'ar_ibn_ajiba', l: 'ar', era: 'classic', b: 'ع', n: 'البحر المديد', s: 'الإمام ابن عجيبة', mb: 15.1, has: function () { return !!window.TAFSIR_IBN_AJIBA; } },
    { id: 'nami', l: 'ku', era: 'modern', b: 'ن', n: 'تەفسیری نامی', s: 'مەلا عەبدولکەریم مودەڕیس · ٣ بەرگ', mb: 12.8, has: function () { return true; } },
    { id: 'asan_pukhta', l: 'ku', era: 'modern', b: 'ئ', n: 'تەفسیری ئاسان و پوختە', s: 'تەفسیری کوردی', mb: 2.3, has: function () { return !!window.KURDISH_TAFSIR; } },
    { id: 'rebar', l: 'ku', era: 'modern', b: 'ڕ', n: 'تەفسیری ڕێبەر', s: 'پوختەی مانا و تەفسیری قورئان', mb: 1.9, has: function () { return !!window.KURDISH_TAFSIR; } },
    { id: 'fa_ibnkathir', l: 'fa', era: 'classic', b: 'ك', n: 'تفسير ابن كثير (فارسی)', s: 'ترجمهٔ فارسی — اهل سنت', mb: 18.6, has: function () { return false; } },
    { id: 'fa_jalalayn', l: 'fa', era: 'classic', b: 'ج', n: 'تفسیر جلالین (فارسی)', s: 'محلی وسيوطی — ترجمهٔ فارسی', mb: 6.4, has: function () { return !!window.TAFSIR_MULTILINGUAL; } },
    { id: 'bubenheim', l: 'de', era: 'modern', b: 'B', n: 'Bubenheim & Elyas', s: 'Frank Bubenheim · Nadeem Elyas', mb: 3.2, has: function () { return !!window.TAFSIR_MULTILINGUAL; } },
    { id: 'zaidan', l: 'de', era: 'modern', b: 'Z', n: 'Amir Zaidan', s: 'At-Tafsīr', mb: 2.9, has: function () { return !!window.TAFSIR_MULTILINGUAL; } },
    { id: 'aburida', l: 'de', era: 'modern', b: 'A', n: 'Abu Rida', s: 'Muhammad Ahmad Rassoul', mb: 3.6, has: function () { return !!window.TAFSIR_MULTILINGUAL; } }
  ];

  var CSS = ''
    + '.tsh-ov{position:fixed;inset:0;z-index:13600;display:flex;align-items:flex-end;justify-content:center;background:rgba(3,7,13,.72);backdrop-filter:blur(7px) saturate(115%);-webkit-backdrop-filter:blur(7px) saturate(115%);direction:rtl}'
    + '.tsh-ov.ltr{direction:ltr}'
    + '.tsh{width:100%;max-width:520px;max-height:88vh;display:flex;flex-direction:column;background:rgba(126,182,235,.13);backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);border:1px solid rgba(165,215,255,.32);border-radius:22px 22px 0 0;box-shadow:0 -14px 50px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.3);animation:tshUp .26s ease}'
    + '@keyframes tshUp{from{transform:translateY(26px);opacity:.6}to{transform:none;opacity:1}}'
    + '.tsh-hd{display:flex;align-items:center;gap:9px;padding:13px 14px 10px}'
    + '.tsh-hd b{font-size:.92rem;color:#eaf6ff;font-weight:900;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.tsh-x{width:30px;height:30px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#9fb2c6;font-size:.8rem;cursor:pointer}'
    + '.tsh-tabs{display:flex;gap:6px;padding:0 14px 10px;overflow-x:auto;scrollbar-width:none}'
    + '.tsh-tabs::-webkit-scrollbar{display:none}'
    + '.tsh-tab{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;padding:6px 11px;border-radius:999px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.04);color:#a9bacd;font-size:.72rem;font-weight:800;font-family:inherit;cursor:pointer}'
    + '.tsh-tab i{font-style:normal;font-size:.62rem;opacity:.75}'
    + '.tsh-tab.on{background:rgba(140,205,255,.32);border-color:rgba(165,215,255,.62);color:#fff;box-shadow:0 0 13px rgba(110,190,255,.3)}'
    + '.tsh-body{flex:1;overflow-y:auto;padding:0 12px 6px}'
    + '.tsh-grp{font-size:.68rem;font-weight:800;color:#7dd3fc;padding:10px 4px 6px;letter-spacing:.02em}'
    + '.tsh-row{width:100%;display:grid;grid-template-columns:1fr auto;gap:9px;align-items:center;padding:9px 10px;margin-bottom:7px;border-radius:14px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.032);text-align:right;font-family:inherit;cursor:pointer;transition:border-color .15s,background .15s}'
    + '.tsh-fav{border:0;background:transparent;color:#8fa3b8;font-size:.9rem;cursor:pointer;padding:2px 4px;font-family:inherit}'
    + '.tsh-fav.on{color:#fbbf24}'
    + '.tsh-mode{font-size:.56rem;font-weight:800;border:1px solid rgba(255,255,255,.16);color:#cbd8e6;border-radius:7px;padding:2px 8px;cursor:pointer;background:rgba(255,255,255,.04)}'
    + '.tsh-mode.on{border-color:rgba(250,204,21,.6);color:#fde68a;background:rgba(250,204,21,.08)}'
    + '.soon{font-size:.56rem;color:#64748b;border:1px dashed rgba(100,116,139,.45);border-radius:7px;padding:2px 7px}'
    + '.tsh-ov.ltr .tsh-row{text-align:left}'
    + '.tsh-tt{min-width:0}'
    + '.tsh-tt b{display:block;font-size:.8rem;color:#eef6ff;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.tsh-tt s{display:block;text-decoration:none;font-size:.63rem;color:#8fa3b8;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.tsh-st{display:flex;flex-direction:column;align-items:flex-end;gap:3px;font-size:.62rem;color:#93a6bb}'
    + '.tsh-st em{font-style:normal;font-weight:800;color:#cfe3f5}'
    + '.tsh-st .ok{color:#34d399}.tsh-st .dl{color:#fbbf24}'
    + '.tsh-row.on{border-color:#22d3ee;background:rgba(34,211,238,.12);box-shadow:inset 0 0 0 1px rgba(34,211,238,.35)}'
    + '.tsh-ft{display:flex;align-items:center;gap:8px;padding:10px 14px 14px;border-top:1px solid rgba(255,255,255,.07)}'
    + '.tsh-ft .sum{flex:1;font-size:.64rem;color:#8fa3b8}'
    + '.tsh-go{padding:9px 20px;border-radius:12px;border:none;background:linear-gradient(135deg,#22d3ee,#0891b2);color:#04141b;font-weight:900;font-size:.8rem;font-family:inherit;cursor:pointer}'
    + '.tsh-no{padding:9px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#c7d5e3;font-weight:800;font-size:.76rem;font-family:inherit;cursor:pointer}';

  function inject() {
    var s = document.getElementById('tshStyles');
    if (!s) { s = document.createElement('style'); s.id = 'tshStyles'; document.head.appendChild(s); }
    s.textContent = CSS;
  }

  function favs() { try { return JSON.parse(localStorage.getItem('qk_tafsir_favs') || '[]'); } catch (e) { return []; } }
  function toggleFav(id) {
    var f = favs(), i = f.indexOf(id);
    if (i >= 0) f.splice(i, 1); else f.push(id);
    localStorage.setItem('qk_tafsir_favs', JSON.stringify(f));
  }

  function statusOf(id) {
    if (window.QkHub && typeof window.QkHub.status === 'function') return window.QkHub.status(id);
    var x = SRC.filter(function (s) { return s.id === id; })[0];
    try { return (x && x.has()) ? 'ok' : 'soon'; } catch (e) { return 'soon'; }
  }

  function favCount(list, f) { return list.filter(function (x) { return f.indexOf(x.id) >= 0; }).length; }

  var state = { lang: null, pick: null };

  function current() {
    return (window.state && window.state.tafsirEdition) || localStorage.getItem('quran_tafsir_edition') || 'nami';
  }

  function render() {
    var ov = document.getElementById('tshOverlay');
    if (!ov) return;
    var lang = state.lang || (SRC.filter(function (x) { return x.id === current(); })[0] || SRC[0]).l;
    state.lang = lang;
    var f = favs();
    var counts = {};
    LANGS.forEach(function (g) { counts[g.id] = SRC.filter(function (x) { return x.l === g.id; }).length; });

    var list = SRC.filter(function (x) { return x.l === lang; }).sort(function (a, b) {
      var fa = f.indexOf(a.id) >= 0 ? 0 : 1, fb = f.indexOf(b.id) >= 0 ? 0 : 1;
      if (fa !== fb) return fa - fb;
      return a.n.localeCompare(b.n);
    });

    var groups = [
      { key: 'classic', label: T('کلاسیک', 'Klassisch', 'Classic', 'كلاسيك') },
      { key: 'modern', label: T('هاوچەرخ', 'Zeitgenössisch', 'Modern', 'معاصر') }
    ];
    if (favCount(list, f) > 0) groups.unshift({ key: 'fav', label: T('دڵخوازەکان', 'Favoriten', 'Favourites', 'المفضلة') });

    var body = groups.map(function (g) {
      var rows = list.filter(function (x) {
        var isFav = f.indexOf(x.id) >= 0;
        if (g.key === 'fav') return isFav;
        if (isFav) return false;
        return x.era === g.key;
      });
      if (!rows.length) return '';
      return '<div class="tsh-grp">' + g.label + '</div>' + rows.map(function (x) {
        var stt = statusOf(x.id);
        var fav = f.indexOf(x.id) >= 0;
        var isNami = x.id === 'nami';
        return '<div class="tsh-row' + (x.id === state.pick ? ' on' : '') + '" role="button" tabindex="0" onclick="window.__tshPick(\'' + x.id + '\')">'
          + '<span class="tsh-tt"><b>' + x.n + '</b><s>' + x.s + '</s>'
          + (isNami ? '<span style="display:inline-flex;gap:4px;margin-top:5px"><span class="tsh-mode on" onclick="event.stopPropagation();window.__tshPick(\'nami\')">تەقس</span><span class="tsh-mode" onclick="event.stopPropagation();window.__tshPdf&&window.__tshPdf()">PDF</span></span>' : '')
          + '</span>'
          + '<span class="tsh-st"><em>' + nd(x.mb.toFixed(1)).replace('.', T('٫', ',', '.', '٫')) + ' ' + T('مێگا', 'MB', 'MB', 'م.ب') + '</em>'
          + (stt === 'ok' ? '<span class="ok" title="' + T('ئۆفلاین ئامادەیە', 'Offline verfügbar', 'Available offline', 'متاح دون اتصال') + '"><i class="fa-solid fa-check"></i></span>'
            : stt === 'dl' ? '<span class="dl"><i class="fa-solid fa-download"></i></span>'
            : '<span class="soon">' + T('بەم زووانە', 'Bald', 'Soon', 'قريبًا') + '</span>')
          + '<button type="button" class="tsh-fav' + (fav ? ' on' : '') + '" onclick="event.stopPropagation();window.__tshFav(\'' + x.id + '\')" aria-label="★">' + (fav ? '★' : '☆') + '</button>'
          + '</span></div>';
      }).join('');
    }).join('');

    var okCount = SRC.filter(function (x) { return statusOf(x.id) === 'ok'; }).length;
    var okMb = SRC.filter(function (x) { return statusOf(x.id) === 'ok'; }).reduce(function (a, x) { return a + x.mb; }, 0);
    var total = SRC.reduce(function (a, x) { return a + x.mb; }, 0);
    ov.className = 'tsh-ov' + (isRTL() ? '' : ' ltr');
    ov.innerHTML = '<div class="tsh" role="dialog" aria-modal="true">'
      + '<div class="tsh-hd"><i class="fa-solid fa-wand-magic-sparkles" style="color:#22d3ee"></i>'
      + '<b>' + T('تەفسیر', 'Tafsir', 'Tafsir', 'تفسير') + ' · ' + nd(SRC.length) + ' ' + T('سەرچاوە', 'Quellen', 'sources', 'مصدر') + '</b>'
      + '<button type="button" class="tsh-x" onclick="window.closeTafsirSourcePickerModal()"><i class="fa-solid fa-xmark"></i></button></div>'
      + '<div class="tsh-tabs">' + LANGS.map(function (g) {
          return '<button type="button" class="tsh-tab' + (g.id === lang ? ' on' : '') + '" onclick="window.__tshLang(\'' + g.id + '\')">' + g.label + ' <i>' + nd(counts[g.id]) + '</i></button>';
        }).join('') + '</div>'
      + '<div class="tsh-body">' + body + '</div>'
      + '<div class="tsh-ft"><span class="sum">' + nd(okCount) + ' ' + T('ئۆفلاین', 'offline', 'offline', 'دون اتصال') + ' · ' + nd(okMb.toFixed(0)) + ' ' + T('مێگا', 'MB', 'MB', 'م.ب') + '</span>'
      + '<button type="button" class="tsh-no" onclick="window.closeTafsirSourcePickerModal()">\u2039 ' + T('پاشڤەگەڕان', 'Zurück', 'Back', 'رجوع') + '</button></div>'
      + '</div>';
  }

  window.__tshLang = function (l) { state.lang = l; render(); };
  window.__tshFav = function (id) { toggleFav(id); render(); };
  window.__tshPdf = function () {
    closeSheetNow();
    if (window.QkHub && typeof window.QkHub.openPdfReader === 'function') { window.QkHub.openPdfReader({ surah: (window.state && state.tafsirSurah) || 1 }); return; }
    if (typeof window.selectTafsirEdition === 'function') window.selectTafsirEdition('nami');
    if (typeof window.openTafsirNamiPdfModalForSurah === 'function') { try { window.openTafsirNamiPdfModalForSurah((window.state && state.tafsirSurah) || 1); } catch (e) {} }
  };
  window.__tshPick = function (id) {
    state.pick = id;
    if (statusOf(id) !== 'ok') { render(); if (typeof window.showToast === 'function') window.showToast(T('ئەم تەفسیرە هێشتا داتای ناو ئەپی نییە', 'Dieser Tafsir hat noch keine lokalen Daten', 'This tafsir has no local data yet', 'هذا التفسير لا يحتوي بعد على بيانات محلية')); return; }
    window.closeTafsirSourcePickerModal();
    if (typeof window.selectTafsirEdition === 'function') window.selectTafsirEdition(id);
  };

  window.openTafsirSourcePickerModal = function () {
    inject();
    state.pick = current();
    var ov = document.getElementById('tshOverlay');
    if (!ov) { ov = document.createElement('div'); ov.id = 'tshOverlay'; document.body.appendChild(ov); }
    render();
    ov.style.display = 'flex';
    if (window.QkL && !ov.__qkPushed) { ov.__qkPushed = 1; window.QkL.push(ov, function () { window.closeTafsirSourcePickerModal(); }); }
    else if (window.QkL) { window.QkL.push(ov, function () { window.closeTafsirSourcePickerModal(); }); }
  };

  window.closeTafsirSourcePickerModal = function () {
    closeSheetNow();
  };
  function closeSheetNow() {
    var ov = document.getElementById('tshOverlay');
    if (ov) ov.style.display = 'none';
    var old = document.getElementById('tafsirSourcePickerModal');
    if (old) old.style.display = 'none';
    if (window.QkL && ov) window.QkL.close(ov); /* consume our history entry so back() never double-pops */
  }
})();
