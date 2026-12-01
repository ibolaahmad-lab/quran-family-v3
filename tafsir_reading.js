/* Tafsir reading view (mockup #10): ONE ayah at a time, surah pill top-right,
   ayah pill top-left, tafsir under the ayah, corner player bottom-right with stop + reciter. */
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
  function qariName() {
    try {
      var id = (window.state && state.qari) || 'Alafasy_128kbps';
      var sel = document.getElementById('dockQariSelect') || document.getElementById('mushafToolbarQariSelect') || document.getElementById('qariSelect');
      if (sel) { for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === id) return sel.options[i].textContent.replace(/^[^\w\u0600-\u06FF]+\s*/u, '').trim(); }
      return id.replace(/_\d+kbps$/i, '').replace(/_/g, ' ');
    } catch (e) { return ''; }
  }

  var CSS = [
    '#tafsirCardsContainer{padding-bottom:170px}',
    '.trTop{display:flex;align-items:center;gap:7px;margin-bottom:8px}',
    '.trChip{flex:1;min-width:0;display:flex;align-items:center;gap:7px;padding:9px 12px;border-radius:13px;border:1px solid rgba(34,211,238,.35);background:linear-gradient(135deg,rgba(34,211,238,.16),rgba(34,211,238,.05));color:#a5f3fc;font-weight:800;font-size:.8rem;font-family:inherit;cursor:pointer}',
    '.trChip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1;text-align:start}',
    '.trX{width:36px;height:36px;flex:0 0 auto;border-radius:11px;border:1px solid rgba(248,113,113,.35);background:rgba(248,113,113,.14);color:#fca5a5;display:flex;align-items:center;justify-content:center;cursor:pointer}',
    '.trRow2{display:flex;align-items:center;gap:7px;margin-bottom:10px}',
    '.trPill{display:flex;align-items:center;gap:6px;padding:7px 11px;border-radius:11px;border:1px solid rgba(212,175,55,.35);background:rgba(212,175,55,.1);color:#fde68a;font-size:.74rem;font-weight:800;font-family:inherit;cursor:pointer;white-space:nowrap;overflow:hidden}',
    '.trYah{display:flex;align-items:center;gap:1px;padding:2px;border-radius:11px;border:1px solid rgba(255,255,255,.13);background:rgba(0,0,0,.4);margin-inline-start:auto}',
    '.trYah button{width:26px;height:28px;border:0;background:transparent;color:#a5f3fc;font-size:.85rem;cursor:pointer}',
    '.trYah b{font-size:.72rem;color:#fde68a;min-width:30px;text-align:center}',
    '.trVerse{border:1px solid rgba(255,255,255,.1);border-radius:18px;background:linear-gradient(160deg,rgba(16,28,42,.96),rgba(9,15,24,.98));padding:14px 14px 12px;box-shadow:0 12px 30px rgba(0,0,0,.55)}',
    '.trAyaBig{direction:rtl;font-family:var(--quran-font,serif);font-size:1.62rem;line-height:2.05;color:#fef08a;text-align:center;padding:2px 0 12px;border-bottom:1px solid rgba(255,255,255,.07)}',
    '.trSrcLine{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:10px 0 8px}',
    '.trSrcLine b{font-size:.74rem;font-weight:900;color:#e9d48a}',
    '.trSrcLine i{font-style:normal;font-size:.6rem;color:#a7b8c9;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.07);border-radius:7px;padding:2px 7px}',
    '.trSrcLine s{text-decoration:none;font-size:.6rem;color:#8ea1b6}',
    '.trBody{font-size:.9rem;line-height:1.95;color:#e8eef7;position:relative;max-height:16em;overflow:hidden}',
    '.trBody p{margin:0 0 .65em}',
    '.trBody.clip:after{content:"";position:absolute;inset-inline:0;bottom:0;height:2.6em;background:linear-gradient(rgba(9,15,24,0),rgba(9,15,24,.98))}',
    '.trMore{margin-top:8px;width:100%;padding:9px;border-radius:11px;border:1px solid rgba(34,211,238,.3);background:rgba(34,211,238,.1);color:#a5f3fc;font-size:.72rem;font-weight:800;font-family:inherit;cursor:pointer}',
    '.trPdf{margin-top:8px;border:1px solid rgba(52,211,153,.3);background:rgba(52,211,153,.08);border-radius:11px;color:#6ee7b7;font-size:.68rem;font-weight:800;font-family:inherit;cursor:pointer;padding:8px 10px;width:100%}',
    '.trMini{border:1px solid rgba(52,211,153,.3);background:rgba(52,211,153,.08);border-radius:7px;color:#6ee7b7;font-size:.58rem;font-weight:800;font-family:inherit;cursor:pointer;padding:2px 7px}',
    '.trPlay{position:fixed;right:14px;left:auto;bottom:92px;z-index:8400;display:none;align-items:center;gap:7px;padding:6px;border-radius:30px;background:linear-gradient(150deg,rgba(18,24,36,.97),rgba(8,11,17,.99));border:1px solid rgba(212,175,55,.4);box-shadow:0 12px 28px rgba(0,0,0,.6)}',
    'body.tr-on-tafsir .trPlay{display:flex}',
    'body.tr-on-tafsir .cp-fab{display:none!important}',
    '.trPlay .pp{width:40px;height:40px;border-radius:50%;border:1px solid rgba(34,211,238,.5);background:linear-gradient(150deg,rgba(34,211,238,.25),rgba(34,211,238,.07));color:#a5f3fc;display:flex;align-items:center;justify-content:center;font-size:.85rem;cursor:pointer}',
    '.trPlay .st{width:30px;height:30px;border-radius:50%;border:1px solid rgba(248,113,113,.4);background:rgba(248,113,113,.12);color:#fca5a5;display:flex;align-items:center;justify-content:center;font-size:.6rem;cursor:pointer}',
    '.trPop{position:fixed;right:14px;bottom:150px;z-index:8401;display:none;gap:8px}',
    '.trPop.open{display:flex}',
    '.trPop button{width:46px;height:46px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border:1px solid rgba(212,175,55,.4);background:linear-gradient(150deg,rgba(20,28,40,.98),rgba(8,12,18,.99));color:#fde68a;font-size:.7rem;font-family:inherit;cursor:pointer;box-shadow:0 8px 20px rgba(0,0,0,.6)}',
    '.trPop button s{text-decoration:none;font-size:.5rem;font-weight:800;color:#c9d6e3}',
    '.trPop button.red{border-color:rgba(248,113,113,.45);color:#fca5a5}',
    '.trPlay .mn{width:30px;height:30px;border-radius:50%;border:1px solid rgba(212,175,55,.4);background:rgba(212,175,55,.12);color:#fde68a;display:flex;align-items:center;justify-content:center;font-size:.66rem;cursor:pointer}',
    '.trPlay .qn{max-width:118px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:0;background:transparent;color:#e9d48a;font-size:.66rem;font-weight:800;font-family:inherit;cursor:pointer;padding:0 4px;text-align:start}',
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
      + '<button type="button" class="trX" onclick="selectTafsirEdition(\'none\')" title="' + T('داخستن', 'Schließen', 'Close', 'إغلاق') + '"><i class="fa-solid fa-xmark"></i></button>';
    var row2 = document.createElement('div');
    row2.className = 'trRow2';
    row2.innerHTML = '<button type="button" class="trPill" id="tafsirSurahPickerTrigger" onclick="openSurahPickerFor(\'tafsir\')">'
      + '<i class="fa-solid fa-book-open"></i><span id="tafsirSurahTriggerLabel"></span><i class="fa-solid fa-chevron-down" style="font-size:.6rem"></i></button>'
      + '<div class="trYah"><button type="button" onclick="stepTafsirAyah(-1)">‹</button>'
      + '<b id="tafsirAyahStepperLabel"></b>'
      + '<button type="button" onclick="stepTafsirAyah(1)">›</button></div>'
      + '<button type="button" class="trPill" id="trIdxBtn" title="index"><i class="fa-solid fa-table-cells-large"></i></button>';
    bar.appendChild(top);
    bar.appendChild(row2);
  }

  function syncLabels() {
    try {
      var s = (window.state && state.tafsirSurah) || 1;
      var lbl = document.getElementById('tafsirSurahTriggerLabel');
      var meta = surahMeta(s);
      if (lbl && meta) lbl.textContent = surahName(s) + ' · ' + nd(meta.versesCount);
      var step = document.getElementById('tafsirAyahStepperLabel');
      if (step) step.textContent = nd((window.state && state.tafsirAyah) || 1);
      var ed = (window.state && state.tafsirEdition) || 'none';
      var chipLbl = document.getElementById('activeTafsirEditionBtnLabel');
      if (chipLbl) {
        if (ed === 'none') chipLbl.textContent = T('تەفسیر هەڵبژێرە', 'Tafsir wählen', 'Choose tafsir', 'اختر التفسير');
        else chipLbl.textContent = (window.__trInfo && window.__trInfo.name) || ed;
      }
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
      if (t.closest('[data-pdf]') && typeof window.openTafsirNamiPdfModalForSurah === 'function') window.openTafsirNamiPdfModalForSurah(surah);
    });
  }

  function audioEl() { return window.mainQuranAudio || document.querySelector('audio'); }

  function ensurePlayer() {
    var el = document.getElementById('trPlayBar');
    if (el) return el;
    el = document.createElement('div');
    el.className = 'trPlay';
    el.id = 'trPlayBar';
    el.innerHTML = '<button type="button" class="pp" id="trPlayPP"><i class="fa-solid fa-play"></i></button>'
      + '<button type="button" class="qn" id="trPlayQari"></button>'
      + '<button type="button" class="st" id="trPlayStop"><i class="fa-solid fa-stop"></i></button>'
      + '<button type="button" class="mn" id="trPlayMenu"><i class="fa-solid fa-ellipsis-vertical"></i></button>';
    var pop = document.createElement('div');
    pop.className = 'trPop';
    pop.id = 'trPop';
    pop.innerHTML = '<button type="button" data-act="pp"><i class="fa-solid fa-play"></i><s>' + T('پێدان', 'Play', 'Play', 'تشغيل') + '</s></button>'
      + '<button type="button" data-act="qari"><i class="fa-solid fa-user"></i><s>' + T('قاری', 'Qari', 'Reciter', 'القارئ') + '</s></button>'
      + '<button type="button" data-act="dl"><i class="fa-solid fa-download"></i><s>' + T('داگرتن', 'Laden', 'Download', 'تنزيل') + '</s></button>'
      + '<button type="button" data-act="x" class="red"><i class="fa-solid fa-xmark"></i><s>' + T('داخستن', 'Zu', 'Close', 'إغلاق') + '</s></button>';
    document.body.appendChild(pop);
    document.body.appendChild(el);
    el.querySelector('#trPlayPP').addEventListener('click', function () {
      var a = audioEl();
      var st = window.state || {};
      if (a && a.src && !a.paused) { a.pause(); return; }
      if (a && a.src && a.currentTime > 0 && a.paused && window.__trPlayedAyah) { a.play().catch(function(){}); return; }
      if (typeof window.playSingleTafsirAyah === 'function') {
        window.__trPlayedAyah = st.tafsirAyah || 1;
        window.playSingleTafsirAyah(st.tafsirSurah || 1, st.tafsirAyah || 1);
      }
    });
    el.querySelector('#trPlayStop').addEventListener('click', function () {
      var a = audioEl(); if (a) { try { a.pause(); a.currentTime = 0; } catch (e) {} }
      window.__trPlayedAyah = null;
      syncPlayer();
    });
    var idxBtn = document.getElementById('trIdxBtn');
    if (idxBtn) idxBtn.addEventListener('click', function () {
      var ed = (window.state && state.tafsirEdition) || 'nami';
      MODE[ed] = (MODE[ed] === 'index') ? 'text' : 'index';
      window.renderTafsirStudio();
    });
    el.querySelector('#trPlayMenu').addEventListener('click', function () {
      var p = document.getElementById('trPop');
      if (p) p.classList.toggle('open');
    });
    document.getElementById('trPop').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-act]');
      if (!b) return;
      var act = b.getAttribute('data-act');
      var pop2 = document.getElementById('trPop');
      if (act === 'x') { pop2.classList.remove('open'); return; }
      if (act === 'pp') { var pp = document.getElementById('trPlayPP'); if (pp) pp.click(); pop2.classList.remove('open'); return; }
      if (act === 'qari') { pop2.classList.remove('open'); if (window.CornerPlayer && window.CornerPlayer.openReciters) window.CornerPlayer.openReciters(); return; }
      if (act === 'dl') {
        pop2.classList.remove('open');
        var sel = document.getElementById('settingsOfflineQariSelect');
        var scope = document.getElementById('settingsOfflineScopeSelect');
        var st2 = window.state || {};
        if (sel && scope && typeof window.startOfflineQariDownload === 'function') {
          var q = st2.qari || 'Alafasy_128kbps';
          sel.value = q; scope.value = 'current';
          st2.currentSurah = st2.currentSurah || st2.tafsirSurah || 1;
          try { window.startOfflineQariDownload(); } catch (e) {}
          if (typeof window.showToast === 'function') window.showToast(T('داگرتن دەستی پێکرد', 'Download gestartet', 'Download started', 'بدأ التنزيل'));
        } else if (typeof window.showToast === 'function') {
          window.showToast(T('داگرتن بەردەست نییە', 'Download nicht verfügbar', 'Download unavailable', 'التنزيل غير متاح'));
        }
        return;
      }
    });
    el.querySelector('#trPlayQari').addEventListener('click', function () {
      if (window.CornerPlayer && window.CornerPlayer.openReciters) window.CornerPlayer.openReciters();
    });
    setInterval(syncPlayer, 700);
    setInterval(function () {
      var pane = document.getElementById('paneTafsir');
      var on = !!(pane && pane.offsetParent !== null);
      document.body.classList.toggle('tr-on-tafsir', on);
    }, 500);
    syncPlayer();
    return el;
  }

  function syncPlayer() {
    var el = document.getElementById('trPlayBar');
    if (!el) return;
    var a = audioEl();
    var playing = !!(a && !a.paused && !a.ended && a.readyState > 2);
    var ic = el.querySelector('#trPlayPP i');
    if (ic) ic.className = playing ? 'fa-solid fa-pause' : 'fa-solid fa-play';
    var q = el.querySelector('#trPlayQari');
    if (q) q.textContent = T('قاری', 'Rezitator', 'Reciter', 'القارئ') + ': ' + qariName();
  }

  async function renderReading(container, info, edition) {
    ensureCSS();
    installToolbar();
    window.__trInfo = info || {};
    syncLabels();
    ensurePlayer();
    var st = window.state || {};
    var surah = parseInt(st.tafsirSurah, 10) || 1;
    var ayah = parseInt(st.tafsirAyah, 10) || 1;
    var verses = (typeof getVersesForSurah === 'function') ? getVersesForSurah(surah) : [];
    var verse = null;
    for (var i = 0; i < verses.length; i++) if (verses[i].num === ayah) { verse = verses[i]; break; }
    if (!verse) verse = verses[0] || { num: ayah, ar: '' };
    var data = await dataFor(edition, surah, verse.num);
    var page = (data && data.p) ? '<i>ص ' + nd(data.p) + '</i>' : '';
    var vol = (data && data.v) ? '<i>ج ' + nd(data.v) + '</i>' : '';
    var long = (data && data.t ? data.t.length : 0) > 700;
    var body = data && data.t ? paras(data.t) : '<p>' + T('بۆ ئەم ئایەتە دەق نەدۆزرایەوە.', 'Für diesen Vers wurde kein Text gefunden.', 'No text found for this ayah.', 'لم يُعثر على نص لهذه الآية.') + '</p>';
    container.innerHTML = '<article class="trVerse" id="tafsir-card-' + surah + '-' + verse.num + '">'
      + '<div class="trAyaBig" data-play="' + verse.num + '">﴿ ' + esc(verse.ar || '') + ' ﴾</div>'
      + '<div class="trSrcLine"><b>✦ ' + esc(info.name || '') + '</b>' + page + vol
      + '<s>' + esc(info.scholar || '') + '</s>'
      + (edition === 'nami' ? '<button type="button" class="trMini" data-pdf="1">PDF ↗</button>' : '') + '</div>'
      + '<div class="trBody' + (long ? ' clip' : '') + '">' + body + '</div>'
      + (long ? '<button type="button" class="trMore" data-more="1">' + T('ادامە', 'Weiterlesen', 'Continue', 'المزيد') + ' ▾</button>' : '')

      + '</article>';
    container.dataset.trEdition = edition;
    var ib = document.getElementById('trIdxBtn');
    if (ib) ib.onclick = function () { MODE[edition] = 'index'; window.renderTafsirStudio(); };
    container.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-more]')) { openStudy(info, surah, verse, data, edition); return; }
      if (ev.target.closest('[data-pdf]') && typeof window.openTafsirNamiPdfModalForSurah === 'function') { window.openTafsirNamiPdfModalForSurah(surah); return; }

      if (ev.target.closest('[data-play]') && typeof window.playSingleTafsirAyah === 'function') {
        window.__trPlayedAyah = verse.num;
        window.playSingleTafsirAyah(surah, verse.num);
      }
    });
    syncPlayer();
  }

  function wrap(edition, key) {
    var orig = window[key];
    if (typeof orig !== 'function') return;
    window[key] = async function (container, info) {
      ensureCSS();
      if (MODE[edition] === 'index') return orig.call(this, container, info);
      try { await renderReading(container, info || {}, edition); }
      catch (e) { console.warn('[tafsir reading] fallback', e); return orig.call(this, container, info); }
    };
  }

  function boot() {
    ensureCSS();
    installToolbar();
    syncLabels();
    ensurePlayer();
    wrap('nami', 'renderNamiReader');
    wrap('ar_ruh', 'renderRuhReader');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setTimeout(boot, 1200);
})();