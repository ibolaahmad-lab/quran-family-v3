/* Tafsir reading view (design #11/#12): ayah + tafsir card, meta row, continue/study mode.
   Loaded last so it can wrap the book readers while keeping them as the «فهرست» tab. */
(function () {
  'use strict';

  function uiLang() { return window.currentAppLanguage || localStorage.getItem('quran_app_language') || 'ku'; }
  function isRTL() { var l = uiLang(); return !(l === 'de' || l === 'en'); }
  function T(ku, de, en, ar) {
    var l = uiLang();
    if (l === 'ar') return ar;
    if (l === 'de') return de;
    if (l === 'en') return en;
    return ku;
  }
  function nd(v) {
    var out = String(v == null ? '' : v);
    var l = uiLang();
    if (l === 'de' || l === 'en') return out;
    var map = ['\u0660','\u0661','\u0662','\u0663','\u0664','\u0665','\u0666','\u0667','\u0668','\u0669'];
    return out.replace(/[0-9]/g, function (d) { return map[+d]; });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function paras(s) {
    return esc(s).split(/\n{2,}|\r\n{2,}/).map(function (p) { return '<p>' + p.replace(/\n/g, '<br>') + '</p>'; }).join('');
  }
  function surahMeta(id) {
    var list = (typeof ALL_114_SURAHS !== 'undefined') ? ALL_114_SURAHS : [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function surahName(id) {
    var s = surahMeta(id); if (!s) return '';
    var l = uiLang();
    if (l === 'ar') return 'سورة ' + (s.arabic || s.name);
    if (l === 'ku') return 'سورەتی ' + (s.kurdish || s.name);
    return s.name || '';
  }

  var CSS = [
    '.trTop{display:flex;align-items:center;gap:7px;margin-bottom:8px}',
    '.trChip{flex:1;min-width:0;display:flex;align-items:center;gap:7px;padding:9px 12px;border-radius:13px;border:1px solid rgba(34,211,238,.35);background:linear-gradient(135deg,rgba(34,211,238,.16),rgba(34,211,238,.05));color:#a5f3fc;font-weight:800;font-size:.8rem;font-family:inherit;cursor:pointer}',
    '.trChip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;text-align:start}',
    '.trSeg{display:flex;gap:2px;padding:2px;border-radius:11px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.1)}',
    '.trSeg button{border:0;background:transparent;color:#94a3b8;font-size:.68rem;font-weight:800;padding:6px 9px;border-radius:9px;font-family:inherit;cursor:pointer}',
    '.trSeg button.active{background:rgba(34,211,238,.22);color:#a5f3fc}',
    '.trX{width:36px;height:36px;flex:0 0 auto;border-radius:11px;border:1px solid rgba(248,113,113,.35);background:rgba(248,113,113,.14);color:#fca5a5;display:flex;align-items:center;justify-content:center;cursor:pointer}',
    '.trSub{display:flex;align-items:center;gap:6px;margin-bottom:12px}',
    '.trSubBtn{flex:1;min-width:0;display:flex;align-items:center;gap:7px;padding:7px 10px;border-radius:11px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#e2e8f0;font-size:.76rem;font-weight:700;font-family:inherit;cursor:pointer;overflow:hidden}',
    '.trSubBtn span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.trStep{display:flex;align-items:center;gap:2px;padding:2px 3px;border-radius:11px;border:1px solid rgba(255,255,255,.1);background:rgba(0,0,0,.35)}',
    '.trStep button{width:24px;height:26px;border:0;background:transparent;color:#fde68a;font-size:.8rem;cursor:pointer}',
    '.trStep i{font-style:normal;font-size:.72rem;font-weight:800;color:#fde68a;padding:0 3px;min-width:22px;text-align:center}',
    '#tafsirCardsContainer{padding-bottom:96px}',
    '.trCard{border:1px solid rgba(255,255,255,.1);border-radius:18px;background:linear-gradient(160deg,rgba(16,28,42,.96),rgba(9,15,24,.98));padding:13px 13px 11px;margin-bottom:12px;box-shadow:0 12px 30px rgba(0,0,0,.55)}',
    '.trCard.flash{box-shadow:0 0 0 2px rgba(34,211,238,.55),0 12px 30px rgba(0,0,0,.55)}',
    '.trHead{display:flex;align-items:center;gap:8px;margin-bottom:9px}',
    '.trNum{width:26px;height:26px;flex:0 0 auto;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:.72rem;font-weight:900;color:#0b1119;background:linear-gradient(135deg,#fde68a,#d4af37)}',
    '.trT{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}',
    '.trT b{font-size:.78rem;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.trT s{text-decoration:none;font-size:.62rem;color:#93a3b8}',
    '.trRing{position:relative;width:46px;height:46px;flex:0 0 auto;display:grid;place-items:center;border:0;background:transparent;padding:0;cursor:pointer}',
    '.trRing svg{position:absolute;inset:0;transform:rotate(-90deg);width:46px;height:46px}',
    '.trRing .tk{fill:none;stroke:rgba(255,255,255,.13);stroke-width:3}',
    '.trRing .pg{fill:none;stroke:#22d3ee;stroke-width:3;stroke-linecap:round;stroke-dasharray:138;stroke-dashoffset:138;transition:stroke-dashoffset .25s linear}',
    '.trRing .knob{position:relative;z-index:2;width:34px;height:34px;border-radius:50%;background:linear-gradient(150deg,rgba(34,211,238,.28),rgba(34,211,238,.08));border:1px solid rgba(34,211,238,.45);display:grid;place-items:center;color:#a5f3fc;font-size:.8rem}',
    '.trRing.playing .pg{stroke:#fbbf24}',
    '.trRing.playing .knob{background:linear-gradient(150deg,rgba(251,191,36,.3),rgba(251,191,36,.08));border-color:rgba(251,191,36,.5);color:#fde68a}',
    '.trSpd{border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#c7d5e3;font-size:.6rem;font-weight:800;border-radius:7px;padding:2px 7px;font-family:inherit;cursor:pointer}',
    '.trIco{width:30px;height:30px;flex:0 0 auto;border-radius:9px;border:1px solid rgba(245,158,11,.35);background:rgba(245,158,11,.14);color:#fde68a;font-size:.72rem;display:flex;align-items:center;justify-content:center;cursor:pointer}',
    '.trAya{direction:rtl;font-family:var(--quran-font,serif);font-size:1.5rem;line-height:2;color:#fef08a;text-align:center;padding:6px 2px 10px;border-bottom:1px solid rgba(255,255,255,.07);cursor:pointer}',
    '.trBar{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:9px 0 8px;flex-wrap:wrap}',
    '.trMeta{display:flex;gap:5px;flex-wrap:wrap}',
    '.trMeta i{font-style:normal;font-size:.6rem;font-weight:800;color:#a7b8c9;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.07);border-radius:7px;padding:2px 7px}',
    '.trOff{font-size:.6rem;font-weight:800;color:#6ee7b7;background:rgba(52,211,153,.14);border-radius:7px;padding:2px 7px}',
    '.trSrc{display:flex;align-items:center;gap:6px;margin-bottom:7px;flex-wrap:wrap}',
    '.trSrc b{font-size:.72rem;font-weight:900;color:#e9d48a}',
    '.trSrc s{text-decoration:none;font-size:.6rem;color:#8ea1b6}',
    '.trTxt{font-size:.88rem;line-height:1.9;color:#e8eef7;position:relative;max-height:15.2em;overflow:hidden}',
    '.trTxt p{margin:0 0 .6em}',
    '.trTxt.clip:after{content:"";position:absolute;inset-inline:0;bottom:0;height:2.6em;background:linear-gradient(rgba(9,15,24,0),rgba(9,15,24,.98))}',
    '.trPdf{margin-top:6px;border:0;background:transparent;color:#6ee7b7;font-size:.66rem;font-weight:800;font-family:inherit;cursor:pointer;padding:2px 0;text-decoration:underline}',
    '.trMore{margin-top:6px;width:100%;padding:8px;border-radius:11px;border:1px solid rgba(34,211,238,.3);background:rgba(34,211,238,.1);color:#a5f3fc;font-size:.72rem;font-weight:800;font-family:inherit;cursor:pointer}',
    '.trNote{margin-top:6px;font-size:.62rem;color:#8ea1b6;line-height:1.7}',
    '.trStudy{position:fixed;inset:0;z-index:99999;background:rgba(4,8,13,.86);backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center}',
    '.trPanel{width:100%;max-width:720px;max-height:92vh;display:flex;flex-direction:column;background:linear-gradient(170deg,#0e1a27,#070d14);border:1px solid rgba(255,255,255,.12);border-bottom:0;border-radius:20px 20px 0 0;overflow:hidden}',
    '.trPH{display:flex;align-items:center;gap:8px;padding:11px 13px;border-bottom:1px solid rgba(255,255,255,.08)}',
    '.trPH b{font-size:.8rem;color:#e9d48a;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.trPH i{font-style:normal;font-size:.6rem;color:#a7b8c9;background:rgba(255,255,255,.06);border-radius:7px;padding:2px 7px}',
    '.trPH button{width:32px;height:32px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#e2e8f0;cursor:pointer}',
    '.trPB{overflow:auto;padding:14px 15px 18px;font-size:.95rem;line-height:2;color:#eef4fb}',
    '.trPB p{margin:0 0 .8em}',
    '.trPF{display:flex;gap:7px;padding:10px 12px;border-top:1px solid rgba(255,255,255,.08)}',
    '.trPF button{flex:1;padding:10px;border-radius:12px;font-family:inherit;font-size:.75rem;font-weight:800;cursor:pointer}',
    '.trPF .back{border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#e2e8f0}',
    '.trPF .pdf{border:1px solid rgba(52,211,153,.4);background:rgba(52,211,153,.14);color:#6ee7b7}'
  ].join('');

  function ensureCSS() {
    if (document.getElementById('trCss')) return;
    var st = document.createElement('style');
    st.id = 'trCss';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function installToolbar() {
    var bar = document.querySelector('#paneTafsir .neo3d-unified-toolbar');
    if (!bar || bar.dataset.trNew === '1') return;
    bar.dataset.trNew = '1';
    bar.innerHTML = '';
    bar.style.cssText = 'background:transparent;border:0;box-shadow:none;padding:0;margin-bottom:0';
    var top = document.createElement('div');
    top.className = 'trTop';
    top.innerHTML = '<button type="button" class="trChip" onclick="openTafsirSourcePickerModal()">'
      + '<i class="fa-solid fa-wand-magic-sparkles" style="color:#22d3ee"></i>'
      + '<span id="activeTafsirEditionBtnLabel">' + T('تەفسیر هەڵبژێرە', 'Tafsir wählen', 'Choose tafsir', 'اختر التفسير') + '</span>'
      + '<i class="fa-solid fa-chevron-down" style="font-size:.66rem;color:#67e8f9"></i></button>'
      + '<div class="trSeg"><button type="button" id="tafsirScopeSingleBtn" onclick="setTafsirScope(\'single\')">' + T('ئایەت', 'Vers', 'Ayah', 'آية') + '</button>'
      + '<button type="button" id="tafsirScopeSurahBtn" onclick="setTafsirScope(\'surah\')">' + T('سورەت', 'Sure', 'Surah', 'سورة') + '</button></div>'
      + '<button type="button" class="trX" onclick="selectTafsirEdition(\'none\')" title="' + T('داخستن', 'Schließen', 'Close', 'إغلاق') + '"><i class="fa-solid fa-xmark"></i></button>';
    var sub = document.createElement('div');
    sub.className = 'trSub';
    sub.innerHTML = '<button type="button" class="trSubBtn" id="tafsirSurahPickerTrigger" onclick="openSurahPickerFor(\'tafsir\')">'
      + '<i class="fa-solid fa-book-open" style="color:#fbbf24"></i><span id="tafsirSurahTriggerLabel"></span></button>'
      + '<div class="trStep"><button type="button" onclick="stepTafsirAyah(-1)">‹</button>'
      + '<i id="tafsirAyahStepperLabel"></i>'
      + '<button type="button" onclick="stepTafsirAyah(1)">›</button></div>'
      + '<button type="button" class="trIco" id="tafsirStarBtn" onclick="toggleCurrentSectionStar(\'Tafsīr\')"><i class="fa-regular fa-star"></i></button>';
    bar.appendChild(top);
    bar.appendChild(sub);
    try {
      if (typeof setTafsirScope === 'function' && window.state) {
        var b1 = document.getElementById('tafsirScopeSingleBtn'), b2 = document.getElementById('tafsirScopeSurahBtn');
        if (b1) b1.classList.toggle('active', state.tafsirScope === 'single');
        if (b2) b2.classList.toggle('active', state.tafsirScope !== 'single');
      }
    } catch (e) {}
  }

  function syncLabels() {
    try {
      var s = (window.state && state.tafsirSurah) || 1;
      var lbl = document.getElementById('tafsirSurahTriggerLabel');
      var meta = surahMeta(s);
      if (lbl && meta) lbl.textContent = surahName(s) + ' · ' + (uiLang() === 'ar' ? nd(meta.versesCount) + ' آية' : nd(meta.versesCount) + ' ' + T('ئایەت', 'Verse', 'verses', 'آية'));
      var ed = (window.state && state.tafsirEdition) || 'none';
      var chipLbl = document.getElementById('activeTafsirEditionBtnLabel');
      if (chipLbl) {
        if (ed === 'none') chipLbl.textContent = T('تەفسیر هەڵبژێرە', 'Tafsir wählen', 'Choose tafsir', 'اختر التفسير');
        else {
          var inf = window.__trInfo || {};
          chipLbl.textContent = inf.name || ed;
        }
      }
      var step = document.getElementById('tafsirAyahStepperLabel');
      if (step) step.textContent = nd((window.state && state.tafsirAyah) || 1);
      var b1 = document.getElementById('tafsirScopeSingleBtn'), b2 = document.getElementById('tafsirScopeSurahBtn');
      if (b1 && window.state) b1.classList.toggle('active', state.tafsirScope === 'single');
      if (b2 && window.state) b2.classList.toggle('active', state.tafsirScope !== 'single');
    } catch (e) {}
  }

  var MODE = { nami: 'text', ar_ruh: 'text' };

  async function dataFor(edition, surah, ayah) {
    if (edition === 'nami') {
      var d = (window.NAMI_TAFSIR_TEXT || {})[String(surah)] || {};
      var e = d[String(ayah)];
      if (!e) return null;
      return { t: e.t || '', p: e.p || null, v: e.v || null };
    }
    if (edition === 'ar_ruh') {
      if (!window.RUH_CACHE[String(surah)] && typeof window.loadRuhSurah === 'function') await window.loadRuhSurah(surah);
      var r = window.RUH_CACHE[String(surah)] || {};
      var en = r[String(ayah)];
      var txt = (typeof ruhResolveText === 'function') ? ruhResolveText(surah, ayah) : (en && en.t) || '';
      if (!txt && !en) return null;
      return { t: txt, p: en && en.p, v: en && en.v };
    }
    return null;
  }

  function audioEl() { return window.mainQuranAudio || document.querySelector('audio'); }
  function startRingPoll() {
    if (window.__trPoll) return;
    window.__trPoll = setInterval(function () {
      var au = audioEl();
      var cards = document.querySelectorAll('.trRing');
      if (!cards.length) return;
      var playing = window.__trPlaying || 0;
      var dur = (au && isFinite(au.duration) && au.duration > 0) ? au.duration : 0;
      var cur = (au && isFinite(au.currentTime)) ? au.currentTime : 0;
      var pct = (dur && playing) ? Math.min(1, cur / dur) : 0;
      var isP = !!(au && !au.paused && !au.ended && au.readyState > 2);
      for (var i = 0; i < cards.length; i++) {
        var el = cards[i];
        var n = +el.getAttribute('data-ring');
        var arc = el.querySelector('[data-pg]');
        var knob = el.querySelector('.knob i');
        var on = (n === playing);
        el.classList.toggle('playing', on && isP);
        if (arc) arc.style.strokeDashoffset = String(138 - 138 * (on ? pct : 0));
        if (knob) knob.className = (on && isP) ? 'fa-solid fa-pause' : 'fa-solid fa-play';
      }
    }, 350);
  }

  function cardHtml(edition, info, surah, verse, data) {
    var page = data && data.p ? '<i>' + T('ص', 'S.', 'p.', 'ص') + ' ' + nd(data.p) + '</i>' : '';
    var vol = data && data.v ? '<i>' + T('ج', 'Bd.', 'vol.', 'ج') + ' ' + nd(data.v) + '</i>' : '';
    var body = data && data.t ? paras(data.t) : '';
    var long = (data && data.t ? data.t.length : 0) > 620;
    return '<article class="trCard" id="tafsir-card-' + surah + '-' + verse.num + '" data-ayah="' + verse.num + '">'
      + '<div class="trHead"><span class="trNum">' + nd(verse.num) + '</span>'
      + '<div class="trT"><b>' + esc(surahName(surah)) + '</b><s>' + T('ئایەت', 'Vers', 'Ayah', 'آية') + ' ' + nd(verse.num) + '</s></div>'
      + '<button type="button" class="trRing" data-ring="' + verse.num + '" title="' + T('گوێگرتن', 'Anhören', 'Listen', 'سماع') + '">'
      + '<svg viewBox="0 0 46 46"><circle class="tk" cx="23" cy="23" r="21"></circle>'
      + '<circle class="pg" cx="23" cy="23" r="21" data-pg="' + verse.num + '"></circle></svg>'
      + '<span class="knob"><i class="fa-solid fa-play"></i></span></button>'
      + '<button type="button" class="trIco" data-star="' + verse.num + '" title="' + T('نیشانکردن', 'Merken', 'Save', 'حفظ') + '"><i class="fa-regular fa-star"></i></button></div>'
      + '<div class="trAya" data-play="' + verse.num + '">﴿ ' + esc(verse.ar || '') + ' ﴾</div>'
      + '<div class="trBar"><span class="trMeta"><i>' + T('ئایەت', 'Vers', 'Ayah', 'آية') + ' ' + nd(verse.num) + '</i>' + page + vol + '</span>'
      + '<span style="display:flex;align-items:center;gap:5px"><span class="trOff">✓ ' + T('ئۆفلاین', 'Offline', 'Offline', 'دون اتصال') + '</span>'
      + '<button type="button" class="trSpd" data-spd="1">١×</button></span></div>'
      + '<div class="trSrc"><b>✦ ' + esc(info.name || '') + '</b><s>' + esc(info.scholar || '') + '</s></div>'
      + (body ? '<div class="trTxt' + (long ? ' clip' : '') + '">' + body + '</div>' : '<div class="trTxt"><p>' + T('بۆ ئەم ئایەتە دەق نەدۆزرایەوە.', 'Für diesen Vers wurde kein Text gefunden.', 'No text found for this ayah.', 'لم يُعثر على نص لهذه الآية.') + '</p></div>')
      + (long ? '<button type="button" class="trMore" data-more="' + verse.num + '">' + T('ادامە', 'Weiterlesen', 'Continue', 'المزيد') + ' ▾</button>' : '')
      + (edition === 'nami' ? '<button type="button" class="trPdf" data-pdf="' + verse.num + '">' + T('لاپەڕەی PDF ↗', 'PDF-Seite ↗', 'PDF page ↗', 'صفحة PDF ↗') + '</button>' : '')
      + '</article>';
  }

  function openStudy(info, surah, verse, data, edition) {
    var old = document.getElementById('trStudyOverlay');
    if (old) old.remove();
    var ov = document.createElement('div');
    ov.className = 'trStudy';
    ov.id = 'trStudyOverlay';
    var chips = '<i>' + T('ئایەت', 'Vers', 'Ayah', 'آية') + ' ' + nd(verse.num) + '</i>';
    if (data && data.p) chips += '<i>ص ' + nd(data.p) + '</i>';
    if (data && data.v) chips += '<i>ج ' + nd(data.v) + '</i>';
    ov.innerHTML = '<div class="trPanel">'
      + '<div class="trPH"><b>✦ ' + esc(info.name || '') + ' · ' + esc(info.scholar || '') + '</b>' + chips
      + '<button type="button" data-close="1"><i class="fa-solid fa-xmark"></i></button></div>'
      + '<div class="trPB">' + (data && data.t ? paras(data.t) : '<p>' + T('دەق نەدۆزرایەوە', 'Kein Text', 'No text', 'لا نص') + '</p>') + '</div>'
      + '<div class="trPF"><button type="button" class="back" data-close="1">\u2039 ' + T('پاشڤەگەڕان', 'Zurück', 'Back', 'رجوع') + '</button>'
      + (edition === 'nami' ? '<button type="button" class="pdf" data-pdf="1">' + T('لاپەڕەی PDF', 'PDF-Seite', 'PDF page', 'صفحة PDF') + '</button>' : '')
      + '</div></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (ev) {
      var t = ev.target;
      if (t.closest('[data-close]') || t === ov) { ov.remove(); return; }
      if (t.closest('[data-pdf]')) {
        if (typeof window.openTafsirNamiPdfModalForSurah === 'function') window.openTafsirNamiPdfModalForSurah(surah);
      }
    });
  }

  async function renderReading(container, info, edition) {
    ensureCSS();
    installToolbar();
    window.__trInfo = info || {};
    syncLabels();
    var st = window.state || {};
    var surah = parseInt(st.tafsirSurah, 10) || 1;
    var scope = st.tafsirScope === 'single' ? 'single' : 'surah';
    var verses = (typeof getVersesForSurah === 'function') ? getVersesForSurah(surah) : [];
    if (!verses || !verses.length) { container.innerHTML = '<div style="padding:30px;text-align:center;color:#93a3b8">' + T('داتا نەدۆزرایەوە', 'Keine Daten', 'No data', 'لا بيانات') + '</div>'; return; }
    if (scope === 'single') {
      var one = null;
      for (var i = 0; i < verses.length; i++) if (verses[i].num === st.tafsirAyah) { one = verses[i]; break; }
      verses = one ? [one] : [verses[0]];
    }
    var parts = [];
    for (var k = 0; k < verses.length; k++) {
      var v = verses[k];
      var d = await dataFor(edition, surah, v.num);
      parts.push(cardHtml(edition, info, surah, v, d));
    }
    container.innerHTML = parts.join('');
    container.dataset.trEdition = edition;
    startRingPoll();
    var dataCache = {};
    container.addEventListener('click', async function (ev) {
      var more = ev.target.closest('[data-more]');
      var play = ev.target.closest('[data-play]');
      var star = ev.target.closest('[data-star]');
      var pdf = ev.target.closest('[data-pdf]');
      var ring = ev.target.closest('[data-ring]');
      var spd = ev.target.closest('[data-spd]');
      if (spd) {
        var rates = [1, 1.25, 1.5, 0.75];
        var cur = parseFloat(spd.getAttribute('data-spd')) || 1;
        var next = rates[(rates.indexOf(cur) + 1) % rates.length];
        spd.setAttribute('data-spd', String(next));
        spd.textContent = nd(String(next).replace('.', ',')) + '×';
        var au = audioEl(); if (au) { au.playbackRate = next; }
        return;
      }
      if (ring) {
        var rn = +ring.getAttribute('data-ring');
        if (window.__trPlaying === rn) {
          var au2 = audioEl();
          if (au2) { if (au2.paused) au2.play().catch(function(){}); else au2.pause(); }
        } else {
          window.__trPlaying = rn;
          if (typeof window.playSingleTafsirAyah === 'function') window.playSingleTafsirAyah(surah, rn);
          setTimeout(startRingPoll, 300);
        }
        return;
      }
      if (more) {
        var n = +more.getAttribute('data-more');
        if (!dataCache[n]) dataCache[n] = await dataFor(edition, surah, n);
        var vv = null;
        for (var j = 0; j < verses.length; j++) if (verses[j].num === n) vv = verses[j];
        openStudy(info, surah, vv || { num: n, ar: '' }, dataCache[n], edition);
      } else if (pdf) {
        if (typeof window.openTafsirNamiPdfModalForSurah === 'function') window.openTafsirNamiPdfModalForSurah(surah);
      } else if (play) {
        var pn = +play.getAttribute('data-play');
        if (typeof window.playSingleTafsirAyah === 'function') window.playSingleTafsirAyah(surah, pn);
      } else if (star) {
        var sn = +star.getAttribute('data-star');
        var card = star.closest('.trCard');
        var aya = card ? card.querySelector('.trAya') : null;
        if (typeof toggleVerseBookmark === 'function') toggleVerseBookmark(surah, sn, aya ? aya.textContent.replace(/﴿|﴾/g, '').trim() : '', 'Tafsīr');
        var ic = star.querySelector('i');
        if (ic) ic.className = (ic.className.indexOf('fa-solid') >= 0) ? 'fa-regular fa-star' : 'fa-solid fa-star';
      }
    });
  }

  function wrap(edition, key) {
    var orig = window[key];
    if (typeof orig !== 'function') return;
    window[key] = async function (container, info) {
      ensureCSS();
      if (MODE[edition] === 'index') return orig.call(this, container, info);
      try {
        await renderReading(container, info || {}, edition);
      } catch (e) {
        console.warn('[tafsir reading] fallback', e);
        return orig.call(this, container, info);
      }
      var tabs = document.createElement('div');
      tabs.className = 'trSub';
      tabs.style.marginTop = '14px';
      tabs.innerHTML = '<button type="button" class="trSubBtn" style="justify-content:center" data-tr-index="1"><i class="fa-solid fa-table-cells-large" style="color:#a5f3fc"></i> ' + T('فهرست و بەرگەکان', 'Index & Bände', 'Index & volumes', 'الفهرس والمجلدات') + '</button>';
      container.appendChild(tabs);
      tabs.addEventListener('click', function () { MODE[edition] = 'index'; window.renderTafsirStudio(); });
    };
  }

  window.__trSetMode = function (edition, mode) { MODE[edition] = mode; window.renderTafsirStudio(); };

  function boot() {
    ensureCSS();
    installToolbar();
    syncLabels();
    wrap('nami', 'renderNamiReader');
    wrap('ar_ruh', 'renderRuhReader');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setTimeout(boot, 1200);
})();