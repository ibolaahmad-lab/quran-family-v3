/* Tafsir source sheet — glassmorphic picker per DECISIONS.md (v3_r101):
   Dynamic language tabs with counts, classic/modern/favourite groups, REAL text sizes, real offline
   status from the download ledger (✓ = the whole book is on the device · ⤓ = not downloaded, tap to download
   all of it with a live percent · «بەم زووانە» = no real text exists for it), Nami Text + PDF pills,
   Back-stack support. */
(function () {
  'use strict';

  function uiLang() {
    try { return window.currentAppLanguage || localStorage.getItem('quran_app_language') || 'ku'; }
    catch (e) { return 'ku'; }
  }
  function T(ku, de, en, ar) {
    var l = uiLang();
    if (l === 'ar') return ar;
    if (l === 'de') return de;
    if (l === 'en') return en;
    return ku;
  }
  function isRTL() { return !(uiLang() === 'de' || uiLang() === 'en'); }
  function nd(v) {
    var out = String(v == null ? '' : v);
    if (uiLang() === 'de' || uiLang() === 'en') return out;
    var map = ['\u0660','\u0661','\u0662','\u0663','\u0664','\u0665','\u0666','\u0667','\u0668','\u0669'];
    return out.replace(/[0-9]/g, function (d) { return map[+d]; });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function toast(msg) { if (typeof window.showToast === 'function') { try { window.showToast(msg); } catch (e) {} } }

  function getLangs() {
    return [
      { id: 'ku', label: T('کوردی', 'Kurdisch', 'Kurdish', 'كردي') },
      { id: 'ar', label: T('عەرەبی', 'Arabisch', 'Arabic', 'عربي') },
      { id: 'fa', label: T('فارسی', 'Persisch', 'Persian', 'فارسي') },
      { id: 'de', label: T('ئەڵمانی', 'Deutsch', 'German', 'ألماني') }
    ];
  }

  /* The tafsir editions. Offline status and size are NOT written here — they come live from the
     download ledger (QkHub.status / QkHub.progress) and from the real text on the device (QkHub.sizeOf). */
  var SRC = [
    /* Kurdish */
    { id: 'nami', l: 'ku', era: 'modern', b: 'ن', n: 'تەفسیری نامی', s: 'مەلا عەبدولکەریمی مودەڕڕیس · ٣ بەرگ' },
    { id: 'asan_pukhta', l: 'ku', era: 'modern', b: 'ئ', n: 'تەفسیری ئاسان و پوختە', s: 'بورهان محەمەد ئەمین · تەفسیری کوردی' },
    { id: 'rebar', l: 'ku', era: 'modern', b: 'ڕ', n: 'تەفسیری ڕێبەر', s: 'Rebar Kurdish Tafsir' },

    /* Arabic */
    { id: 'ar_muyassar', l: 'ar', era: 'modern', b: 'ي', n: 'التفسير الميسر', s: 'مجمع الملك فهد لطباعة المصحف' },
    { id: 'ar_mawahib', l: 'ar', era: 'modern', b: 'و', n: 'مواهب الرحمن في تفسير القرآن', s: 'الشيخ عبد الكريم المدرس · ٧ مجلدات' },
    { id: 'ar_ruh', l: 'ar', era: 'classic', b: 'ر', n: 'روح المعاني', s: 'الإمام شهاب الدين الآلوسي · ٣٠ جزءًا' },
    { id: 'ar_ibnkathir', l: 'ar', era: 'classic', b: 'ك', n: 'تفسير ابن كثير', s: 'الحافظ عماد الدين ابن كثير' },
    { id: 'ar_jalalayn', l: 'ar', era: 'classic', b: 'ج', n: 'تفسير الجلالين', s: 'الإمامان المحلي والسيوطي' },
    { id: 'ar_qurtubi', l: 'ar', era: 'classic', b: 'ق', n: 'تفسير القرطبي', s: 'الجامع لأحكام القرآن — الإمام القرطبي' },

    /* Persian */
    { id: 'fa_khorramdel', l: 'fa', era: 'modern', b: 'ن', n: 'تفسیر نور (خرمدل)', s: 'دکتر مصطفی خرمدل — اهل سنت' },
    /* The real Persian Jalalayn: bundled in the app, translated by Masoud Ghader Marzi. Every ayah number
       was verified against the Qur'an text during extraction; the previous release wrongly filled it with
       another translator's text from the internet. */
    { id: 'fa_jalalayn', l: 'fa', era: 'classic', b: 'ج', n: 'تفسیر جلالین (فارسی)', s: 'محلی و سیوطی — ترجمهٔ فارسی استاد مسعود قادر مرزی' },

    /* German */
    { id: 'bubenheim', l: 'de', era: 'modern', b: 'B', n: 'Bubenheim & Elyas', s: 'Frank Bubenheim · Dr. Nadeem Elyas' },
    { id: 'zaidan', l: 'de', era: 'modern', b: 'Z', n: 'Amir Zaidan (At-Tafsīr)', s: 'Amir Zaidan · Koranübersetzung' },
    { id: 'aburida', l: 'de', era: 'modern', b: 'A', n: 'Abu Rida Rassoul', s: 'Abu Rida Muhammad ibn Ahmad ibn Rassoul' }
  ];

  var CSS = ''
    + '.tsh-ov{position:fixed;inset:0;z-index:13600;display:flex;align-items:flex-end;justify-content:center;background:rgba(3,7,13,.74);backdrop-filter:blur(8px) saturate(118%);-webkit-backdrop-filter:blur(8px) saturate(118%);direction:rtl;padding-top:12px;box-sizing:border-box}'
    + '.tsh-ov.ltr{direction:ltr}'
    + '.tsh{width:100%;max-width:520px;max-height:88vh;display:flex;flex-direction:column;background:rgba(126,182,235,.13);backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);border:1px solid rgba(165,215,255,.32);border-radius:22px 22px 0 0;box-shadow:0 -14px 50px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.3);animation:tshUp .24s ease;overflow:hidden}'
    + '@keyframes tshUp{from{transform:translateY(26px);opacity:.6}to{transform:none;opacity:1}}'
    + '.tsh-hd{display:flex;align-items:center;gap:9px;padding:13px 14px 10px;flex-shrink:0}'
    + '.tsh-hd b{font-size:.92rem;color:#eaf6ff;font-weight:900;flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.tsh-x{width:30px;height:30px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#cfe4f7;font-size:.8rem;cursor:pointer;font-family:inherit}'
    + '.tsh-tabs{display:flex;gap:6px;padding:0 14px 10px;overflow-x:auto;scrollbar-width:none;flex-shrink:0}'
    + '.tsh-tabs::-webkit-scrollbar{display:none}'
    + '.tsh-tab{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;padding:6px 12px;border-radius:999px;border:1px solid rgba(165,215,255,.22);background:rgba(255,255,255,.07);color:#cbe4f8;font-size:.73rem;font-weight:800;font-family:inherit;cursor:pointer;transition:background .15s,border-color .15s}'
    + '.tsh-tab i{font-style:normal;font-size:.64rem;opacity:.82}'
    + '.tsh-tab.on{background:rgba(140,205,255,.32);border-color:rgba(165,215,255,.64);color:#fff;box-shadow:0 0 13px rgba(110,190,255,.3)}'
    + '.tsh-body{flex:1;min-height:0;overflow-y:auto;padding:0 12px 8px;-webkit-overflow-scrolling:touch}'
    + '.tsh-grp{font-size:.68rem;font-weight:800;color:#7dd3fc;padding:9px 4px 6px;letter-spacing:.02em}'
    + '.tsh-row{width:100%;display:grid;grid-template-columns:34px 1fr auto;gap:9px;align-items:center;padding:10px 11px;margin-bottom:7px;border-radius:14px;border:1px solid rgba(165,215,255,.18);background:rgba(255,255,255,.06);text-align:right;font-family:inherit;cursor:pointer;transition:border-color .15s,background .15s}'
    + '.tsh-row:hover{background:rgba(140,205,255,.16)}'
    + '.tsh-ov.ltr .tsh-row{text-align:left}'
    + '.tsh-bdg{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;font-weight:900;font-size:.86rem;background:rgba(255,204,110,.15);border:1px solid rgba(255,204,110,.36);color:#ffd98a}'
    + '.tsh-row.on .tsh-bdg{background:rgba(34,211,238,.22);border-color:rgba(34,211,238,.6);color:#a5f3fc}'
    + '.tsh-fav{border:0;background:transparent;color:#8fa3b8;font-size:.92rem;cursor:pointer;padding:2px 4px;font-family:inherit}'
    + '.tsh-fav.on{color:#fbbf24}'
    + '.tsh-mode{font-size:.6rem;font-weight:800;border:1px solid rgba(255,255,255,.2);color:#dbeafe;border-radius:8px;padding:3px 9px;cursor:pointer;background:rgba(255,255,255,.07);transition:background .15s}'
    + '.tsh-mode:hover{background:rgba(255,255,255,.15)}'
    + '.tsh-mode.on{border-color:rgba(250,204,21,.65);color:#fde68a;background:rgba(250,204,21,.14)}'
    + '.tsh-tt{min-width:0}'
    + '.tsh-tt b{display:block;font-size:.82rem;color:#eef6ff;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.tsh-tt s{display:block;text-decoration:none;font-size:.64rem;color:#9bb6d0;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.tsh-st{display:flex;align-items:center;gap:6px;font-size:.62rem;color:#93a6bb}'
    + '.tsh-st em{font-style:normal;font-weight:800;color:#cfe3f5;white-space:nowrap}'
    + '.tsh-dlbtn{min-width:28px;height:26px;padding:0 6px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;font-size:.68rem;font-weight:900;border:1px solid transparent;cursor:pointer;font-family:inherit;white-space:nowrap}'
    + '.tsh-dlbtn.ok{background:rgba(52,211,153,.2);border-color:rgba(52,211,153,.5);color:#6ee7b7;cursor:default}'
    + '.tsh-dlbtn.dl{background:rgba(251,191,36,.14);border-color:rgba(251,191,36,.45);color:#fcd34d}'
    + '.tsh-dlbtn.dl.part{background:rgba(56,189,248,.16);border-color:rgba(56,189,248,.5);color:#bae6fd}'
    + '.tsh-dlbtn.busy{min-width:52px;background:rgba(56,189,248,.18);border-color:rgba(56,189,248,.5);color:#bae6fd;cursor:wait}'
    + '.tsh-dlbtn.soon{padding:0 9px;background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.12);color:#7f93a8;cursor:default;font-size:.6rem}'
    + '.tsh-row.soon{opacity:.66;cursor:default}'
    + '.tsh-row.on{border-color:#22d3ee;background:rgba(34,211,238,.16);box-shadow:inset 0 0 0 1px rgba(34,211,238,.35)}'
    + '.tsh-ft{display:flex;align-items:center;gap:8px;padding:10px 14px 14px;border-top:1px solid rgba(255,255,255,.08);flex-shrink:0}'
    + '.tsh-ft .sum{flex:1;font-size:.66rem;color:#9bb6d0}'
    + '.tsh-no{padding:9px 16px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.08);color:#e2edf8;font-weight:800;font-size:.78rem;font-family:inherit;cursor:pointer}';

  function inject() {
    var s = document.getElementById('tshStyles');
    if (!s) { s = document.createElement('style'); s.id = 'tshStyles'; document.head.appendChild(s); }
    s.textContent = CSS;
  }

  function favs() {
    try { return JSON.parse(localStorage.getItem('qk_tafsir_favs') || '[]'); }
    catch (e) { return []; }
  }
  function toggleFav(id) {
    var f = favs(), i = f.indexOf(id);
    if (i >= 0) f.splice(i, 1); else f.push(id);
    try { localStorage.setItem('qk_tafsir_favs', JSON.stringify(f)); } catch (e) {}
  }

  /* Live truth from the hub: 'ok' (whole text on the device) · 'dl' (on the internet) · 'soon' (no real text). */
  function statusOf(id) {
    if (window.QkHub && typeof window.QkHub.status === 'function') return window.QkHub.status(id);
    return 'dl';
  }
  function progressOf(id) {
    return (window.QkHub && typeof window.QkHub.progress === 'function') ? window.QkHub.progress(id) : 0;
  }
  /* Honest size: bytes of the text that is really on this device, or «online» when it is not downloaded yet. */
  function sizeText(id) {
    var bytes = (window.QkHub && typeof window.QkHub.sizeOf === 'function') ? window.QkHub.sizeOf(id) : 0;
    if (!bytes) return T('ئۆنلاین', 'online', 'online', 'أونلاين');
    var mb = (bytes / 1048576).toFixed(1);
    return nd(mb).replace('.', T('٫', ',', '.', '٫')) + ' ' + T('مێگا', 'MB', 'MB', 'م.ب');
  }
  function favCount(list, f) { return list.filter(function (x) { return f.indexOf(x.id) >= 0; }).length; }

  var sheetState = { lang: null, pick: null, dlBusy: {} };

  function current() {
    return (window.state && window.state.tafsirEdition && window.state.tafsirEdition !== 'none')
      ? window.state.tafsirEdition
      : (localStorage.getItem('quran_selected_tafsir') || 'nami');
  }

  function render() {
    var ov = document.getElementById('tshOverlay');
    if (!ov) return;
    var LANGS = getLangs();
    var curEd = SRC.filter(function (x) { return x.id === current(); })[0];
    var lang = sheetState.lang || (curEd ? curEd.l : (uiLang() === 'de' ? 'de' : uiLang() === 'ar' ? 'ar' : 'ku'));
    sheetState.lang = lang;
    var f = favs();
    var counts = {};
    LANGS.forEach(function (g) { counts[g.id] = SRC.filter(function (x) { return x.l === g.id; }).length; });

    var list = SRC.filter(function (x) { return x.l === lang; }).sort(function (a, b) {
      var fa = f.indexOf(a.id) >= 0 ? 0 : 1, fb = f.indexOf(b.id) >= 0 ? 0 : 1;
      if (fa !== fb) return fa - fb;
      return 0;
    });

    var groups = [
      { key: 'classic', label: T('کلاسیک', 'Klassisch', 'Classic', 'كلاسيك') },
      { key: 'modern', label: T('هاوچەرخ', 'Zeitgenössisch', 'Modern', 'معاصر') }
    ];
    if (favCount(list, f) > 0) groups.unshift({ key: 'fav', label: T('دڵخوازەکان', 'Favoriten', 'Favourites', 'المفضلة') });

    var dlAll = T('داگرتنی تەواوی ئەم تەفسیرە بۆ خوێندنەوەی ئۆفلاین', 'Diesen Tafsir komplett für offline herunterladen', 'Download this whole tafsir for offline reading', 'تنزيل هذا التفسير كاملًا للقراءة دون اتصال');
    var body = groups.map(function (g) {
      var rows = list.filter(function (x) {
        var isFav = f.indexOf(x.id) >= 0;
        if (g.key === 'fav') return isFav;
        if (isFav) return false;
        return x.era === g.key;
      });
      if (!rows.length) return '';
      return '<div class="tsh-grp">' + esc(g.label) + '</div>' + rows.map(function (x) {
        var stt = statusOf(x.id), prog = progressOf(x.id), busy = !!sheetState.dlBusy[x.id], soon = stt === 'soon';
        var fav = f.indexOf(x.id) >= 0;
        var isNami = x.id === 'nami';
        var stBtn;
        if (soon) stBtn = '<span class="tsh-dlbtn soon">' + esc(T('بەم زووانە', 'Demnächst', 'Coming soon', 'قريبًا')) + '</span>';
        else if (stt === 'ok') stBtn = '<span class="tsh-dlbtn ok" title="' + esc(T('تەواوی لەم ئامێرەدایە — بێ ئینتەرنێت خوێندنەوە دەکەیت', 'Komplett auf diesem Gerät – ohne Internet lesbar', 'Fully on this device – readable offline', 'موجود بالكامل على هذا الجهاز – يُقرأ دون اتصال')) + '">✓</span>';
        else if (busy) stBtn = '<span class="tsh-dlbtn busy" data-pct="' + x.id + '">' + nd(Math.max(prog, 1)) + '٪</span>';
        else stBtn = '<button type="button" class="tsh-dlbtn dl' + (prog ? ' part' : '') + '" onclick="event.stopPropagation();window.__tshDl(\'' + x.id + '\')" title="' + esc(dlAll) + '">' + (prog ? '⤓ ' + nd(prog) + '٪' : '⤓') + '</button>';
        var sub = soon
          ? T('دەقی ئەم تەفسیرە لە سەرچاوە بەردەستەکاندا نییە', 'Für diesen Tafsir ist kein echter Text vorhanden', 'No real text is available for this tafsir', 'لا يتوفر نص حقيقي لهذا التفسير')
          : x.s;
        return '<div class="tsh-row' + (x.id === sheetState.pick ? ' on' : '') + (soon ? ' soon' : '') + '" data-ed="' + x.id + '" role="button" tabindex="0" onclick="window.__tshPick(\'' + x.id + '\')">'
          + '<span class="tsh-bdg">' + esc(x.b) + '</span>'
          + '<span class="tsh-tt"><b>' + esc(x.n) + '</b><s>' + esc(sub) + '</s>'
          + (isNami
            ? '<span style="display:inline-flex;gap:5px;margin-top:5px">'
              + '<span class="tsh-mode on" onclick="event.stopPropagation();window.__tshPick(\'nami\')">' + esc(T('دەق', 'Text', 'Text', 'نص')) + '</span>'
              + '<span class="tsh-mode" onclick="event.stopPropagation();window.__tshPdf&&window.__tshPdf()">PDF</span>'
              + '</span>'
            : '')
          + '</span>'
          + '<span class="tsh-st"><em>' + esc(sizeText(x.id)) + '</em>'
          + stBtn
          + '<button type="button" class="tsh-fav' + (fav ? ' on' : '') + '" onclick="event.stopPropagation();window.__tshFav(\'' + x.id + '\')" aria-label="★">' + (fav ? '★' : '☆') + '</button>'
          + '</span></div>';
      }).join('');
    }).join('');

    /* The footer counts ONLY what is really on this device, with its real size. */
    var okList = SRC.filter(function (x) { return statusOf(x.id) === 'ok'; });
    var okMb = okList.reduce(function (a, x) { return a + ((window.QkHub && window.QkHub.sizeOf) ? window.QkHub.sizeOf(x.id) : 0); }, 0) / 1048576;
    ov.className = 'tsh-ov' + (isRTL() ? '' : ' ltr');
    ov.innerHTML = '<div class="tsh" role="dialog" aria-modal="true">'
      + '<div class="tsh-hd"><i class="fa-solid fa-book-open-reader" style="color:#22d3ee"></i>'
      + '<b>' + esc(T('سەرچاوەکانی تەفسیر', 'Tafsir-Quellen', 'Tafsir Sources', 'مصادر التفسير')) + ' · ' + nd(SRC.length) + '</b>'
      + '<button type="button" class="tsh-x" onclick="window.closeTafsirSourcePickerModal()" aria-label="Close">✕</button></div>'
      + '<div class="tsh-tabs">' + LANGS.map(function (g) {
          return '<button type="button" class="tsh-tab' + (g.id === lang ? ' on' : '') + '" data-lang="' + g.id + '" onclick="window.__tshLang(\'' + g.id + '\')">' + esc(g.label) + ' <i>' + nd(counts[g.id]) + '</i></button>';
        }).join('') + '</div>'
      + '<div class="tsh-body">' + body + '</div>'
      + '<div class="tsh-ft"><span class="sum">' + nd(okList.length) + ' ' + esc(T('تەواو لەم ئامێرەدایە', 'komplett auf dem Gerät', 'fully on this device', 'كامل على هذا الجهاز')) + (okMb >= 0.1 ? ' · ' + nd(okMb.toFixed(1)).replace('.', T('٫', ',', '.', '٫')) + ' ' + esc(T('مێگا', 'MB', 'MB', 'م.ب')) : '') + '</span>'
      + '<button type="button" class="tsh-no" onclick="window.closeTafsirSourcePickerModal()">\u2039 ' + esc(T('گەڕانەوە', 'Zurück', 'Back', 'رجوع')) + '</button></div>'
      + '</div>';
  }

  window.__tshLang = function (l) { sheetState.lang = l; render(); };
  window.__tshFav = function (id) { toggleFav(id); render(); };

  /* ⤓ = download the WHOLE book (resumable: a stopped download continues where it ended). */
  window.__tshDl = function (id) {
    if (sheetState.dlBusy[id]) return;
    var other = Object.keys(sheetState.dlBusy).some(function (k) { return sheetState.dlBusy[k]; });
    if (other) {
      toast(T('داگرتنێکی تر بەردەوامە — تکایە چاوەڕێ بکە', 'Ein anderer Download läuft – bitte warten', 'Another download is running – please wait', 'يجري تنزيل آخر – يرجى الانتظار'));
      return;
    }
    if (!(window.QkHub && typeof window.QkHub.downloadBook === 'function')) return;
    sheetState.dlBusy[id] = true;
    render();
    var last = -1;
    window.QkHub.downloadBook(id, function (pct) {
      if (pct === last) return;
      last = pct;
      var el = document.querySelector('#tshOverlay .tsh-dlbtn[data-pct="' + id + '"]');
      if (el) el.textContent = nd(pct) + '٪';
    }).then(function (ok) {
      delete sheetState.dlBusy[id];
      toast(ok
        ? ('✓ ' + T('تەفسیرەکە بە تەواوی داگیرا — ئێستا ئۆفلاین خوێندنەوە دەکەیت', 'Tafsir komplett gespeichert – jetzt offline lesbar', 'Tafsir fully saved – now readable offline', 'تم حفظ التفسير كاملًا – يُقرأ الآن دون اتصال'))
        : T('داگرتن نەتەواو بوو — ئینتەرنێت بپشکنە و دووبارە هەوڵ بدە؛ بەشە داگیراوەکان دەمێننەوە', 'Download unvollständig – Internet prüfen und erneut versuchen (fertige Teile bleiben gespeichert)', 'Download incomplete – check the internet and try again (finished parts are kept)', 'لم يكتمل التنزيل – تحقق من الإنترنت وأعد المحاولة (الأجزاء المكتملة تبقى محفوظة)'));
      var ov = document.getElementById('tshOverlay');
      if (ov && ov.style.display !== 'none') render();
    });
  };
  window.__tshPdf = function () {
    closeSheetNow();
    if (window.state) window.state.tafsirEdition = 'nami';
    try { localStorage.setItem('quran_selected_tafsir', 'nami'); } catch (e) {}
    if (window.QkHub && typeof window.QkHub.openPdfReader === 'function') {
      window.QkHub.openPdfReader({ surah: (window.state && window.state.tafsirSurah) || 1 });
      return;
    }
    if (typeof window.openTafsirNamiPdfModalForSurah === 'function') {
      try { window.openTafsirNamiPdfModalForSurah((window.state && window.state.tafsirSurah) || 1); } catch (e) {}
    }
  };
  window.__tshPick = function (id) {
    if (statusOf(id) === 'soon') {
      if (typeof window.showToast === 'function') {
        window.showToast(T('دەقی ئەم تەفسیرە هێشتا لە بەردەستدا نییە', 'Für diesen Tafsir ist noch kein echter Text verfügbar', 'No real text is available for this tafsir yet', 'لا يتوفر نص حقيقي لهذا التفسير بعد'));
      }
      return;
    }
    sheetState.pick = id;
    closeSheetNow();
    if (typeof window.selectTafsirEdition === 'function') {
      window.selectTafsirEdition(id);
    }
    /* When user explicitly picks a detailed multi-volume tafsir from the sheet,
       open its clean standalone reader per DECISIONS.md ★3.5 */
    if (window.QkHub && typeof window.QkHub.isDetail === 'function' && window.QkHub.isDetail(id)) {
      setTimeout(function () {
        if (window.QkHub && typeof window.QkHub.openReader === 'function') window.QkHub.openReader(id);
      }, 120);
    }
  };

  window.openTafsirSourcePickerModal = function () {
    inject();
    sheetState.pick = current();
    sheetState.lang = null;
    var ov = document.getElementById('tshOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'tshOverlay';
      ov.addEventListener('click', function (ev) {
        if (ev.target === ov) window.closeTafsirSourcePickerModal();
      });
      document.body.appendChild(ov);
    }
    render();
    ov.style.display = 'flex';
    if (window.QkL && !ov.__qkOpen) {
      ov.__qkOpen = true;
      window.QkL.push(ov, function () {
        ov.__qkOpen = false;
        ov.style.display = 'none';
      });
    }
    /* The service worker may already hold a whole bundled book: adopt it, then refresh the ✓ marks. */
    if (window.QkHub && typeof window.QkHub.reconcile === 'function') {
      window.QkHub.reconcile().then(function (changed) {
        if (changed && ov.style.display !== 'none') render();
      });
    }
  };

  window.closeTafsirSourcePickerModal = function () {
    closeSheetNow();
  };
  function closeSheetNow() {
    var ov = document.getElementById('tshOverlay');
    if (ov) {
      ov.style.display = 'none';
      if (window.QkL && ov.__qkOpen) {
        ov.__qkOpen = false;
        window.QkL.close(ov);
      }
    }
    var old = document.getElementById('tafsirSourcePickerModal');
    if (old) old.style.display = 'none';
  }

  window.addEventListener('app-language-changed', function () {
    var ov = document.getElementById('tshOverlay');
    if (ov && ov.style.display === 'flex') render();
  });
})();
