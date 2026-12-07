/* =============================================================
   QURAN KARIM V3 — runtime language corrector (v3_l10n_runtime.js)
   The app's chrome (search, mushaf page bar, recitation tabs, tafsir
   pickers, settings) was written in German while the UI runs Kurdish.
   This layer rewrites those visible German labels into the active UI
   language (ku / ar / en) without touching the German build.

   It never runs for German (lang === 'de'), so the German UI is intact.
   ============================================================= */
(function () {
  'use strict';

  var DICT = {
    // --- recitation / hifz ---
    'Smarte Rezitation': { ku: 'خوێندنەوەی زیرەک', ar: 'التلاوة الذكية', en: 'Smart recitation' },
    'Hifz-Quiz & Prüfung': { ku: 'تاقیکردنەوەی لەبەرکردن', ar: 'اختبار الحفظ', en: 'Hifz quiz & test' },
    'Hifz-Quiz &amp; Prüfung': { ku: 'تاقیکردنەوەی لەبەرکردن', ar: 'اختبار الحفظ', en: 'Hifz quiz & test' },
    'Stufen-Hifz': { ku: 'لەبەرکردنی پلەپلە', ar: 'الحفظ المتدرج', en: 'Graded hifz' },
    'Wort-für-Wort': { ku: 'وشە بە وشە', ar: 'كلمة بكلمة', en: 'Word by word' },
    'Wort-für-Wort Zuordnung:': { ku: 'بەستنەوەی وشە بە وشە:', ar: 'مطابقة كلمة بكلمة:', en: 'Word-by-word mapping:' },
    'Ganze Verse': { ku: 'هەموو ئایەت', ar: 'الآية كاملة', en: 'Whole verse' },
    'Hören': { ku: 'گوێگرتن', ar: 'سماع', en: 'Listen' },
    'Anhören': { ku: 'گوێگرتن', ar: 'استماع', en: 'Listen' },
    'Fehler': { ku: 'هەڵە', ar: 'أخطاء', en: 'Mistakes' },
    'Einzelvers': { ku: 'تاک ئایەت', ar: 'آية واحدة', en: 'Single verse' },
    'Fortlaufend': { ku: 'بەردەوام', ar: 'مستمر', en: 'Continuous' },
    'Rezitation': { ku: 'خوێندنەوە', ar: 'التلاوة', en: 'Recitation' },
    'Quiz': { ku: 'تاقیکردنەوە', ar: 'اختبار', en: 'Quiz' },
    'Bereit (Mikrofon)': { ku: 'ئامادەیە (مایکرۆفۆن)', ar: 'جاهز (ميكروفون)', en: 'Ready (Microphone)' },
    'Höre (Mikrofon)': { ku: 'گوێگرتن (مایکرۆفۆن)', ar: 'جاري الاستماع (ميكروفون)', en: 'Listening (Mic)' },
    'Native': { ku: 'ناوخۆیی', ar: 'محلي', en: 'Native' },
    // --- search ---
    'SUREN (114):': { ku: 'سورەتەکان (114):', ar: 'السور (114):', en: 'SURAHS (114):' },
    'Suren (114):': { ku: 'سورەتەکان (114):', ar: 'السور (114):', en: 'Surahs (114):' },
    'Suche nach Suren, Versnummern und Begriffen': { ku: 'گەڕان بەپێی سورەت، ژمارەی ئایەت و وشە', ar: 'ابحث في السور وأرقام الآيات والكلمات', en: 'Search surahs, verse numbers and words' },
    'Suche nach Suren, Versnummern und Begriffen…': { ku: 'گەڕان بەپێی سورەت، ژمارەی ئایەت و وشە…', ar: 'ابحث في السور وأرقام الآيات والكلمات…', en: 'Search surahs, verse numbers and words…' },
    'Settings': { ku: 'ڕێکخستن', ar: 'الإعدادات', en: 'Settings' },
    'Khatm': { ku: 'خەتم', ar: 'ختم', en: 'Khatm' },
    // --- page bar ---
    'Seite': { ku: 'پەڕە', ar: 'صفحة', en: 'Page' },
    'Vorherige Seite': { ku: 'پەڕەی پێشوو', ar: 'الصفحة السابقة', en: 'Previous page' },
    'Nächste Seite': { ku: 'پەڕەی دواتر', ar: 'الصفحة التالية', en: 'Next page' },
    '► Vorherige Seite': { ku: '► پەڕەی پێشوو', ar: '► الصفحة السابقة', en: '► Previous page' },
    'Nächste Seite ◄': { ku: 'پەڕەی دواتر ◄', ar: 'الصفحة التالية ◄', en: 'Next page ◄' },
    '1. Sure & Seite': { ku: '١. سورەت و پەڕە', ar: '١. السورة والصفحة', en: '1. Surah & page' },
    'Direkte Seitenzahl (1–604):': { ku: 'ژمارەی پەڕە بە ڕاستەوخۆ (١–٦٠٤):', ar: 'رقم الصفحة مباشرة (١–٦٠٤):', en: 'Jump to page (1–604):' },
    '604 Seiten total': { ku: '٦٠٤ پەڕە بە گشتی', ar: '٦٠٤ صفحة إجمالاً', en: '604 pages total' },
    // --- generic buttons ---
    'Schließen': { ku: 'داخستن', ar: 'إغلاق', en: 'Close' },
    'Abbrechen': { ku: 'پاشگەزبوونەوە', ar: 'إلغاء', en: 'Cancel' },
    'Speichern': { ku: 'پاشەکەوتکردن', ar: 'حفظ', en: 'Save' },
    'Löschen': { ku: 'سڕینەوە', ar: 'حذف', en: 'Delete' },
    'Zurück': { ku: 'گەڕانەوە', ar: 'رجوع', en: 'Back' },
    'Weiter': { ku: 'بەردەوامبوون', ar: 'متابعة', en: 'Continue' },
    'Suchen': { ku: 'گەڕان', ar: 'بحث', en: 'Search' },
    'Alle': { ku: 'هەموو', ar: 'الكل', en: 'All' },
    'Teilen': { ku: 'هاوبەشکردن', ar: 'مشاركة', en: 'Share' },
    'Kopieren': { ku: 'کۆپیکردن', ar: 'نسخ', en: 'Copy' },
    'Einstellungen': { ku: 'ڕێکخستن', ar: 'الإعدادات', en: 'Settings' },
    'Laden': { ku: 'بارکردن', ar: 'تحميل', en: 'Load' },
    'Herunterladen': { ku: 'داگرتن', ar: 'تنزيل', en: 'Download' },
    'Verfügbar': { ku: 'بەردەست', ar: 'متاح', en: 'Available' },
    'Offline': { ku: 'ئۆفلاین', ar: 'دون اتصال', en: 'Offline' },
    'Keine Fehler erkannt. Hervorragend!': { ku: 'هیچ هەڵەیەک نەدۆزرایەوە. زۆر باشە!', ar: 'لا أخطاء. ممتاز!', en: 'No mistakes found. Excellent!' },
    // --- AI mistake-control bottom sheet ---
    'KI-Fehlererkennung & Kontrolle': { ku: 'دۆزینەوە و کۆنترۆڵی هەڵە بە AI', ar: 'كشف الأخطاء والتحكم', en: 'AI mistake detection & control' },
    'Aktive Einstellungen & Fehlerprotokoll': { ku: 'ڕێکخستنە چالاکەکان و تۆماری هەڵە', ar: 'الإعدادات النشطة وسجل الأخطاء', en: 'Active settings & mistake log' },
    '🔔 Akustisches Signal bei Vers-Erkennung': { ku: '🔔 دەنگی ئاگاداری کاتێک ئایەت دەناسرێت', ar: '🔔 تنبيه صوتي عند كشف الآية', en: '🔔 Sound when a verse is detected' },
    '🎧 Scheich-Korrektur bei Fehler automatisch': { ku: '🎧 ڕاستکردنەوەی شێخ بە خۆکاری لە کاتی هەڵە', ar: '🎧 تصحيح الشيخ تلقائياً عند الخطأ', en: '🎧 Automatic sheikh correction on mistakes' },
    '✕ Schließen / Zurück': { ku: '✕ داخستن / گەڕانەوە', ar: '✕ إغلاق / رجوع', en: '✕ Close / Back' },
    'Erkannte Fehler:': { ku: 'هەڵە دۆزراوەکان:', ar: 'الأخطاء المكتشفة:', en: 'Detected mistakes:' },
    '🧪 Fehler testen': { ku: '🧪 تاقیکردنەوەی هەڵە', ar: '🧪 اختبار خطأ', en: '🧪 Test mistake' },
    'Zurücksetzen': { ku: 'ڕێکخستنەوە', ar: 'إعادة تعيين', en: 'Reset' },
    '🎙️ Jetzt mit KI-Fehlererkennung rezitieren': { ku: '🎙️ ئێستا بە دۆزینەوەی هەڵەی AI بخوێنەرەوە', ar: '🎙️ اقرأ الآن مع كشف الأخطاء بالذكاء الاصطناعي', en: '🎙️ Recite now with AI mistake detection' },
    // --- Tafsir Nami PDF reader ---
    'Authentische 3 Bände · Originaldruck Faksimile (PDF)': { ku: '٣ بەرگ · چاپی ئەسڵی (PDF)', ar: '٣ مجلدات · النسخة الأصلية (PDF)', en: '3 volumes · original print (PDF)' },
    'Seiten': { ku: 'پەڕەکان', ar: 'الصفحات', en: 'Pages' }
  };

  var RULES = [
    [/^Klicken zum Aufdecken \/ Abspielen \(Sure (\d+):(\d+)\)$/, function (m, l) {
      if (l === 'ar') return 'انقر للكشف / التشغيل (سورة ' + m[1] + ':' + m[2] + ')';
      if (l === 'en') return 'Click to reveal / play (Surah ' + m[1] + ':' + m[2] + ')';
      return 'کلیک بکە بۆ دەرخستن / لێدان (سورەتی ' + m[1] + ':' + m[2] + ')';
    }],
    [/^1\. Einzelvers$/, function (m, l) { return l === 'ar' ? '١. آية واحدة' : (l === 'en' ? '1. Single verse' : '١. تاک ئایەت'); }],
    [/^2\. Fortlaufend$/, function (m, l) { return l === 'ar' ? '٢. مستمر' : (l === 'en' ? '2. Continuous' : '٢. بەردەوام'); }],
    [/^Part (\d+) - (.*)$/, function (m, l) { return l === 'en' ? m[0] : ('بەشی ' + m[1] + ' - ' + m[2]); }],
    [/^(\d+)\. Sure & Seite$/, function (m, l) { return l === 'ar' ? '١. السورة والصفحة' : (l === 'en' ? '1. Surah & page' : '١. سورەت و پەڕە'); }],
    [/^Seite (\d+) · (\d+) Verse( · .*)?$/, function (m, l) {
      var rest = m[3] || '';
      if (l === 'ar') return 'صفحة ' + m[1] + ' · ' + m[2] + ' آية' + rest;
      if (l === 'en') return 'Page ' + m[1] + ' · ' + m[2] + ' verses' + rest;
      return 'پەڕەی ' + m[1] + ' · ' + m[2] + ' ئایەت' + rest;
    }],
    [/^Seite (\d+)$/, function (m, l) { return l === 'ar' ? 'صفحة ' + m[1] : (l === 'en' ? 'Page ' + m[1] : 'پەڕەی ' + m[1]); }],
    [/^Sure (\d+) · Vers (\d+)$/, function (m, l) {
      if (l === 'ar') return 'سورة ' + m[1] + ' · آية ' + m[2];
      if (l === 'en') return 'Surah ' + m[1] + ' · Verse ' + m[2];
      return 'سورەتی ' + m[1] + ' · ئایەتی ' + m[2];
    }],
    [/^Vers (\d+)$/, function (m, l) { return l === 'ar' ? 'آية ' + m[1] : (l === 'en' ? 'Verse ' + m[1] : 'ئایەتی ' + m[1]); }],
    [/^(\d+) Verse offline gespeichert$/, function (m, l) {
      if (l === 'ar') return 'تم حفظ ' + m[1] + ' آية دون اتصال';
      if (l === 'en') return m[1] + ' verses saved offline';
      return m[1] + ' ئایەت بە ئۆفلاین پاشەکەوت کرا';
    }],
    [/^(\d+) Verse gelernt \((\d+\.?\d*)% des Korans\)$/, function (m, l) {
      if (l === 'ar') return 'حفظت ' + m[1] + ' آية (' + m[2] + '% من القرآن)';
      if (l === 'en') return m[1] + ' verses learned (' + m[2] + '% of the Quran)';
      return m[1] + ' ئایەت فێربووە (' + m[2] + '%ی قورئان)';
    }],
    [/^(\d+) Verse$/, function (m, l) { return l === 'ar' ? m[1] + ' آية' : (l === 'en' ? m[1] + ' verses' : m[1] + ' ئایەت'); }]
  ];

  function currentLang() {
    try {
      return window.quran_app_language || localStorage.getItem('quran_app_language') || 'ku';
    } catch (e) { return 'ku'; }
  }

  function translate(text, lang) {
    var s = String(text);
    var trimmed = s.trim();
    if (!trimmed || trimmed.length > 140) return null;
    if (!/[A-Za-zÄÖÜäöüß]{3,}/.test(trimmed)) return null;
    var norm = trimmed.replace(/\s+/g, ' ');
    if (DICT[trimmed] || DICT[norm]) {
      var entry = DICT[trimmed] || DICT[norm];
      var hit = entry[lang] || entry.en;
      return hit ? s.replace(trimmed, hit) : null;
    }
    for (var i = 0; i < RULES.length; i++) {
      var m = trimmed.match(RULES[i][0]);
      if (m) return s.replace(trimmed, RULES[i][1](m, lang));
    }
    return null;
  }

  var ATTRS = ['placeholder', 'title', 'aria-label'];

  function fixNode(node, lang) {
    if (!node) return;
    if (node.nodeType === 3) {
      var parent = node.parentElement;
      if (!parent) return;
      if (/^(SCRIPT|STYLE|TEXTAREA|CODE|PRE)$/.test(parent.tagName)) return;
      var out = translate(node.nodeValue, lang);
      if (out !== null) {
        // Remember the German source so switching back to German can restore it
        // instead of leaving the UI stuck in the previous language.
        if (node.__v3orig === undefined) node.__v3orig = node.nodeValue;
        node.__v3trans = out;
        node.nodeValue = out;
      }
      return;
    }
    if (node.nodeType !== 1) return;
    if (/^(SCRIPT|STYLE)$/.test(node.tagName)) return;
    for (var a = 0; a < ATTRS.length; a++) {
      var v = node.getAttribute && node.getAttribute(ATTRS[a]);
      if (!v) continue;
      var t = translate(v, lang);
      if (t !== null) {
        if (node['__v3orig_' + a] === undefined) node['__v3orig_' + a] = v;
        node['__v3trans_' + a] = t;
        node.setAttribute(ATTRS[a], t);
      }
    }
  }

  function restoreNode(node) {
    if (!node) return;
    if (node.nodeType === 3) {
      if (node.__v3orig !== undefined && node.nodeValue === node.__v3trans) node.nodeValue = node.__v3orig;
      return;
    }
    if (node.nodeType !== 1) return;
    for (var a = 0; a < ATTRS.length; a++) {
      var key = '__v3orig_' + a;
      if (node[key] === undefined) continue;
      if (node.getAttribute(ATTRS[a]) === node['__v3trans_' + a]) node.setAttribute(ATTRS[a], node[key]);
    }
  }

  function walkRestore(root) {
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    var n = walker.currentNode;
    while (n) {
      restoreNode(n);
      n = walker.nextNode();
    }
  }

  function walk(root, lang) {
    if (!root) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    var n = walker.currentNode;
    while (n) {
      fixNode(n, lang);
      n = walker.nextNode();
    }
  }

  function cleanEmptyParens() {
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = walker.nextNode())) {
      if (/\(\s*\)/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/\s*\(\s*\)\s*/g, '');
    }
  }

  function syncSurahMeanings(lang) {
    if (typeof ALL_114_SURAHS === 'undefined' || !ALL_114_SURAHS.length) return;
    for (var i = 0; i < ALL_114_SURAHS.length; i++) {
      var s = ALL_114_SURAHS[i];
      if (lang === 'de') {
        if (s.__v3de) s.germanMeaning = s.__v3de;
      } else if (s.germanMeaning) {
        s.__v3de = s.germanMeaning;
        s.germanMeaning = '';
      }
    }
  }

  function syncTafsirEdition(lang) {
    if (window.QkHub) return; /* r64: source is chosen manually in the hub sheet — never auto-switch */
    if (typeof state === 'undefined' || !state || typeof SUNNI_TAFSIR_INFO === 'undefined') return;
    var cur = state.tafsirEdition;
    var info = SUNNI_TAFSIR_INFO[cur];
    if (!info || !info.lang || info.lang === lang) return;
    if (cur === 'none' || cur === 'all' || cur === 'ar_mawahib' || cur === 'ar_ruh') return;
    var want = lang === 'ku' ? 'nami' : (lang === 'ar' ? 'ar_ibnkathir' : (lang === 'de' ? 'bubenheim' : 'ar_ibnkathir'));
    if (!SUNNI_TAFSIR_INFO[want]) return;
    state.tafsirEdition = want;
    try { localStorage.setItem('quran_selected_tafsir', want); } catch (e) {}
    if (typeof renderTafsirStudio === 'function') { try { renderTafsirStudio(); } catch (e) {} }
    var lbl = document.getElementById('activeTafsirEditionBtnLabel');
    if (lbl && SUNNI_TAFSIR_INFO[want]) lbl.textContent = SUNNI_TAFSIR_INFO[want].name;
  }

  var pending = null;
  var queue = [];

  function scheduleRefresh() {
    if (pending) return;
    pending = setTimeout(function () {
      pending = null;
      var lang = currentLang();
      var batch = queue.slice(0, 300);
      queue.length = 0;
      if (lang === 'de') {
        for (var j = 0; j < batch.length; j++) walkRestore(batch[j]);
        return;
      }
      for (var i = 0; i < batch.length; i++) walk(batch[i], lang);
      cleanEmptyParens();
    }, 120);
  }

  function applyAll() {
    var lang = currentLang();
    if (lang === 'de') {
      // Restore the German source text captured before any translation.
      syncSurahMeanings('de');
      walkRestore(document.body);
      return;
    }
    syncSurahMeanings(lang);
    syncTafsirEdition(lang);
    walk(document.body, lang);
    cleanEmptyParens();
  }

  function startObserver() {
    if (typeof MutationObserver !== 'function') return;
    var obs = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var added = list[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          if (added[j].nodeType === 1 || added[j].nodeType === 3) queue.push(added[j]);
        }
        if (list[i].type === 'characterData') queue.push(list[i].target);
      }
      if (queue.length > 600) queue.splice(0, queue.length - 600);
      scheduleRefresh();
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function onReady() {
    applyAll();
    startObserver();
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      applyAll();
      if (tries >= 25) clearInterval(iv);
    }, 1000);
  }

  // Language switches keep the DOM in the new language without a reload.
  var originalSetLanguage = window.setAppLanguage;
  if (typeof originalSetLanguage === 'function') {
    window.setAppLanguage = function (lang) {
      var r = originalSetLanguage.apply(this, arguments);
      try { window.V3_GLOSS_LANG = lang || currentLang(); } catch (e) {}
      setTimeout(function () {
        var l = currentLang();
        if (l === 'de') {
          syncSurahMeanings('de');
          walkRestore(document.body);
          return;
        }
        syncSurahMeanings(l);
        syncTafsirEdition(l);
        applyAll();
      }, 120);
      return r;
    };
  }

  // Tab switches re-render whole panes; fix them right after the swap.
  if (typeof window.switchMainTab === 'function') {
    var originalSwitchTab = window.switchMainTab;
    window.switchMainTab = function () {
      var res = originalSwitchTab.apply(this, arguments);
      setTimeout(applyAll, 180);
      return res;
    };
  }

  window.v3L10n = { apply: applyAll, translate: translate, dict: DICT };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', onReady);
  } else {
    onReady();
  }
})();
