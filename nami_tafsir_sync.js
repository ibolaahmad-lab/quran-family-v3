/**
 * NAMI TAFSIR SYNC ENGINE  (v3_r42)
 * ------------------------------------------------------------
 * 1) Feeds the real per-ayah Kurdish text (tafsir_nami_text_data.js)
 *    into the app's tafsir engine (MULTILINGUAL_TAFSIR[...].nami).
 * 2) Click on any ayah in the Mushaf -> the ayah is recited AND a
 *    floating card shows that ayah's Tafsir Nami text + page link.
 * 3) Replaces the placeholder "Nami" reader with the real book text,
 *    ayah by ayah, every ayah clickable (recitation + tafsir).
 */
(function () {
  'use strict';

  var T = (window.NAMI_TAFSIR_TEXT && typeof window.NAMI_TAFSIR_TEXT === 'object') ? window.NAMI_TAFSIR_TEXT : {};
  var STORE_KEY = 'nami_autopanel';

  function ent(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function nl2br(s) { return ent(s).split('\n').join('<br>'); }
  function arNum(n) { return String(n).replace(/[0-9]/g, function (d) { return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'[+d]; }); }
  function data(s, a) { return (T[s] && T[s][a]) ? T[s][a] : null; }
  function nearestData(s, a) {
    var m = T[s];
    if (!m) return null;
    var best = null, bd = 1e9;
    Object.keys(m).forEach(function (k) {
      var dist = Math.abs(parseInt(k, 10) - a);
      if (dist < bd) { bd = dist; best = m[k]; }
    });
    return best;
  }
  function surahMeta(s) {
    if (typeof ALL_114_SURAHS !== 'undefined' && ALL_114_SURAHS) {
      var m = ALL_114_SURAHS.find(function (x) { return x.id === s; });
      if (m) return m;
    }
    return { id: s, name: '', arabic: '' };
  }
  function versesOf(s) {
    try { return (typeof getVersesForSurah === 'function') ? (getVersesForSurah(s) || []) : []; }
    catch (e) { return []; }
  }
  function cleanBasmala(s, a, txt) {
    if (a === 1 && s !== 1) {
      return String(txt || '').replace(/^بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*/, '').replace(/^بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ\s*/, '').trim();
    }
    return txt;
  }

  /* ----------------------------------------------------------------
   * 1. Feed the legacy tafsir engine so the "Nami" edition shows text
   * ---------------------------------------------------------------- */
  try {
    var MT = (typeof window.MULTILINGUAL_TAFSIR === 'object' && window.MULTILINGUAL_TAFSIR) ? window.MULTILINGUAL_TAFSIR : (window.MULTILINGUAL_TAFSIR = {});
    {
      Object.keys(T).forEach(function (s) {
        Object.keys(T[s]).forEach(function (a) {
          var k = s + ':' + a;
          var entry = MT[k];
          if (!entry) { entry = MT[k] = {}; }
          if (!entry.nami || String(entry.nami).length < 20) {
            entry.nami = nl2br(T[s][a].t);
          }
        });
      });
    }
    console.log('[NAMI] merged ayahs:', Object.keys(MT).length);
  } catch (e) { console.warn('[NAMI] legacy merge failed', e); }

  /* ----------------------------------------------------------------
   * 2. Audio helpers (single ayah recitation)
   * ---------------------------------------------------------------- */
  function stopOtherAudio() {
    try {
      if (window.state && window.state.playbackSource === 'tafsirNami' && typeof pauseTafsirNamiAudio === 'function') {
        pauseTafsirNamiAudio();
      }
    } catch (e) {}
  }

  function pad3(n) { n = String(n); while (n.length < 3) n = '0' + n; return n; }

  function playAyah(s, a) {
    stopOtherAudio();
    var st = window.state || {};
    var key = pad3(s) + pad3(a);
    var q = st.qari;
    if (!q || q === 'Tafsir_Nami_Audio' || q === 'Mansour_Al_Salimi') q = 'Alafasy_128kbps';

    var au = window.mainQuranAudio;
    if (au) {
      au.playbackRate = st.speed || 1;
      st.isPlaying = true;
      au.src = 'https://everyayah.com/data/' + q + '/' + key + '.mp3';
      au.play().catch(function (e) { console.log('[NAMI] play notice', e && e.message); });
      try { if (typeof updateDockDisplay === 'function') updateDockDisplay(); } catch (e) {}
      try { if (typeof highlightActiveAyah === 'function') highlightActiveAyah(); } catch (e) {}
      return;
    }
    if (typeof window.playSingleTafsirAyah === 'function') {
      window.playSingleTafsirAyah(s, a);
    } else {
      new Audio('https://everyayah.com/data/Alafasy_128kbps/' + key + '.mp3').play().catch(function () {});
    }
  }

  /* ----------------------------------------------------------------
   * 3. Floating tafsir card
   * ---------------------------------------------------------------- */
  var panel = null, panelBody = null, panelKey = null;

  var CSS = ''
    + '#namiAyahPanel{position:fixed;left:50%;transform:translateX(-50%) translateY(24px);bottom:88px;width:min(720px,94vw);max-height:60vh;'
    + 'background:linear-gradient(160deg,rgba(17,24,39,.98),rgba(8,12,20,.99));border:1.5px solid rgba(168,85,247,.55);border-radius:18px;'
    + 'box-shadow:0 22px 60px rgba(0,0,0,.75),0 0 0 1px rgba(255,255,255,.04) inset;z-index:9997;display:none;flex-direction:column;'
    + 'opacity:0;transition:opacity .18s ease,transform .18s ease;direction:rtl;overflow:hidden;}'
    + '#namiAyahPanel.open{display:flex;opacity:1;transform:translateX(-50%) translateY(0);}'
    + '#namiAyahPanel .nap-head{display:flex;align-items:center;gap:8px;padding:9px 12px;background:rgba(168,85,247,.16);border-bottom:1px solid rgba(168,85,247,.28);}'
    + '#namiAyahPanel .nap-title{font-weight:900;color:#f3e8ff;font-size:.86rem;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}'
    + '#namiAyahPanel .nap-x{background:rgba(239,68,68,.2);border:1px solid rgba(239,68,68,.45);color:#fecaca;border-radius:9px;padding:3px 9px;cursor:pointer;font-size:.8rem;font-family:inherit;}'
    + '#namiAyahPanel .nap-ar{padding:10px 14px 6px;font-family:var(--quran-font,serif);font-size:1.35rem;line-height:1.9;color:#fef08a;text-align:right;border-bottom:1px dashed rgba(255,255,255,.09);}'
    + '#namiAyahPanel .nap-body{padding:10px 14px;overflow-y:auto;color:#e8eef7;font-family:var(--kurdish-font,inherit);font-size:1rem;line-height:2;flex:1;}'
    + '#namiAyahPanel .nap-meta{font-size:.7rem;color:#a5b4fc;margin-top:8px;}'
    + '#namiAyahPanel .nap-foot{display:flex;gap:6px;padding:8px 10px;border-top:1px solid rgba(255,255,255,.08);background:rgba(2,6,23,.75);flex-wrap:wrap;}'
    + '#namiAyahPanel .nap-btn{flex:1;min-width:110px;border-radius:10px;border:1px solid rgba(168,85,247,.4);background:rgba(168,85,247,.18);color:#e9d5ff;'
    + 'font-family:inherit;font-size:.76rem;font-weight:800;padding:6px 8px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:5px;}'
    + '#namiAyahPanel .nap-btn.green{border-color:rgba(16,185,129,.45);background:rgba(16,185,129,.18);color:#a7f3d0;}'
    + '#namiAyahPanel .nap-btn.amber{border-color:rgba(245,158,11,.45);background:rgba(245,158,11,.18);color:#fde68a;}'
    + '.nami-ayah-block{background:rgba(15,23,42,.72);border:1.2px solid rgba(168,85,247,.25);border-radius:14px;padding:12px 14px;margin-bottom:12px;cursor:pointer;transition:all .18s;}'
    + '.nami-ayah-block:hover{border-color:rgba(168,85,247,.6);background:rgba(30,27,60,.8);}'
    + '.nami-ayah-block.playing{border-color:#fbbf24;box-shadow:0 0 0 2px rgba(251,191,36,.25);}'
    + '.nami-ayah-block .nab-ar{font-family:var(--quran-font,serif);font-size:1.5rem;line-height:2.1;color:#fef08a;text-align:right;margin-bottom:8px;}'
    + '.nami-ayah-block .nab-ros{font-size:1.2rem;color:var(--gold-primary,#e5b84c);margin:0 6px;}'
    + '.nami-ayah-block .nab-t{font-family:var(--kurdish-font,inherit);font-size:1.02rem;line-height:2;color:#e8eef7;}'
    + '.nami-ayah-block .nab-m{font-size:.68rem;color:#93a5c4;margin-top:8px;display:flex;justify-content:space-between;gap:8px;}';

  function ensurePanel() {
    if (panel) return;
    var st = document.createElement('style');
    st.id = 'namiPanelStyles';
    st.textContent = CSS;
    document.head.appendChild(st);

    panel = document.createElement('div');
    panel.id = 'namiAyahPanel';
    panel.innerHTML = ''
      + '<div class="nap-head">'
      + '  <span style="width:26px;height:26px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;background:linear-gradient(135deg,#a855f7,#7c3aed);color:#fff;font-size:.8rem;"><i class="fa-solid fa-feather-pointed"></i></span>'
      + '  <span class="nap-title" id="napTitle"></span>'
      + '  <button class="nap-x" id="napClose" title="داخستن">✕</button>'
      + '</div>'
      + '<div class="nap-ar" id="napAr"></div>'
      + '<div class="nap-body" id="napBody"></div>'
      + '<div class="nap-foot" id="napFoot"></div>';
    document.body.appendChild(panel);

    panel.querySelector('#napClose').addEventListener('click', function () { hidePanel(); });
    panelBody = panel.querySelector('#napBody');
    panel.addEventListener('click', function (e) { e.stopPropagation(); });
  }

  function hidePanel() {
    if (!panel) return;
    panel.classList.remove('open');
    panelKey = null;
    document.querySelectorAll('.nami-ayah-block.playing').forEach(function (b) { b.classList.remove('playing'); });
  }

  function showPanel(s, a, autoPlay) {
    ensurePanel();
    var d = data(s, a);
    var meta = surahMeta(s);
    var vs = versesOf(s);
    var v = null;
    for (var i = 0; i < vs.length; i++) { if (vs[i].num === a) { v = vs[i]; break; } }
    var arText = v ? cleanBasmala(s, a, v.ar) : '';
    panelKey = s + ':' + a;

    panel.querySelector('#napTitle').textContent = 'تەفسیری نامی · ' + (meta.arabic || meta.name || ('سورەت ' + s)) + ' · ئایەتی ' + arNum(a);
    panel.querySelector('#napAr').innerHTML = arText ? (ent(arText) + ' <span style="font-size:1.1rem;color:var(--gold-primary,#e5b84c);">\uFD3F' + arNum(a) + '\uFD3E</span>') : '';
    var near = d ? null : nearestData(s, a);
    panelBody.innerHTML = d
      ? ('<div>' + nl2br(d.t) + '</div><div class="nap-meta">📖 بەرگی ' + arNum(d.v) + ' · لاپەڕە ' + arNum(d.p) + ' لە کتێبی «خولاصەی تەفسیری نامی»</div>')
      : ('<div style="color:#fca5a5;">دەقی ئەم ئایەتە بە تەواوی نەخوێندرایەوە.</div>'
        + (near ? '<div class="nap-meta">نزیکترین بەشی تەفسیر لە بەرگی ' + arNum(near.v) + ' · لاپەڕە ' + arNum(near.p) + ' دەست پێدەکات — بۆ دڵنیاییەوە کتێبەکە بکەرەوە.</div>' : ''));

    var foot = panel.querySelector('#napFoot');
    foot.innerHTML = ''
      + '<button class="nap-btn green" id="napPlay"><i class="fa-solid fa-volume-high"></i> خوێندنەوەی ئایەت</button>'
      + '<button class="nap-btn" id="napVoice"><i class="fa-solid fa-headphones"></i> دەنگی تەفسیر (سورەت)</button>'
      + ((d || near) ? '<button class="nap-btn amber" id="napBook"><i class="fa-solid fa-book-open"></i> کتێب · لاپەڕە ' + arNum((d || near).p) + '</button>' : '');

    foot.querySelector('#napPlay').addEventListener('click', function () { playAyah(s, a); });
    foot.querySelector('#napVoice').addEventListener('click', function () {
      try { if (typeof playTafsirNamiSurahAudio === 'function') playTafsirNamiSurahAudio(s); } catch (e) {}
    });
    var bk = foot.querySelector('#napBook');
    if (bk) bk.addEventListener('click', function () { var src = d || near; openBook(src.v, src.p); });

    panel.classList.add('open');
    document.querySelectorAll('.nami-ayah-block').forEach(function (b) {
      b.classList.toggle('playing', b.getAttribute('data-key') === panelKey);
    });
    if (autoPlay) playAyah(s, a);
  }

  function openBook(vol, page) {
    try {
      if (typeof openTafsirNamiPdfModal === 'function') { openTafsirNamiPdfModal(vol, page); return; }
      if (typeof openTafsirNamiPdfModalForSurah === 'function') { openTafsirNamiPdfModalForSurah((window.state && window.state.tafsirSurah) || 1); }
    } catch (e) { console.warn('[NAMI] book open failed', e); }
  }

  /* ----------------------------------------------------------------
   * 4. Click on a mushaf ayah -> recite + show its tafsir
   * ---------------------------------------------------------------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var span = t.closest('.mushaf-ayah-span');
    if (span && span.id && span.id.indexOf('mushaf-span-') === 0) {
      var idx = parseInt(span.id.replace('mushaf-span-', ''), 10);
      var vd = (window.state && window.state.currentVersesData) ? window.state.currentVersesData[idx] : null;
      if (vd && vd.surahNum) {
        if (localStorage.getItem(STORE_KEY) !== '0') showPanel(vd.surahNum, vd.num, false);
        else hidePanel();
      }
      return;
    }

    var blk = t.closest('.nami-ayah-block');
    if (blk) {
      var s = parseInt(blk.getAttribute('data-s'), 10);
      var a = parseInt(blk.getAttribute('data-a'), 10);
      var dd = data(s, a);
      if (dd) {
        try {
          if (window.currentNamiVol !== undefined) window.currentNamiVol = dd.v;
          if (window.currentNamiPage !== undefined) window.currentNamiPage = dd.p;
          var badge = document.getElementById('namiTextAyahBadge');
          if (badge) badge.textContent = 'لاپەڕە ' + arNum(dd.p) + ' لە کتێبی تەفسیری نامی';
        } catch (err) {}
      }
      showPanel(s, a, true);
      return;
    }
  }, true);

  /* ----------------------------------------------------------------
   * 5. Real "Nami" text reader (replaces the placeholder)
   * ---------------------------------------------------------------- */
  function renderNamiReader() {
    var contentEl = document.getElementById('namiTextContent');
    if (!contentEl) return;
    var sNum = (window.state && window.state.tafsirSurah) || 1;
    var meta = surahMeta(sNum);
    var titleEl = document.getElementById('namiTextTitle');
    var badgeEl = document.getElementById('namiTextAyahBadge');
    if (titleEl) titleEl.textContent = 'سوورەتی ' + (meta.arabic || '') + (meta.name ? (' (' + meta.name + ')') : '') + ' · تەفسیری نامی';
    if (badgeEl) badgeEl.textContent = '٤٧١١ ئایەت لە کتێبەوە خوێندراوەتەوە';

    var vs = versesOf(sNum);
    var html = '';
    var count = 0;
    vs.forEach(function (v) {
      var d = data(sNum, v.num);
      var ar = cleanBasmala(sNum, v.num, v.ar);
      if (!d) return;
      count++;
      html += '<div class="nami-ayah-block" data-s="' + sNum + '" data-a="' + v.num + '" data-key="' + sNum + ':' + v.num + '" title="کلیک بکە بۆ خوێندنەوەی ئایەت و بینینی تەفسیر">'
        + '<div class="nab-ar">' + ent(ar)
        + ' <span class="nab-ros">\uFD3F' + arNum(v.num) + '\uFD3E</span></div>'
        + '<div class="nab-t">' + nl2br(d.t) + '</div>'
        + '<div class="nab-m"><span>📖 بەرگی ' + arNum(d.v) + ' · لاپەڕە ' + arNum(d.p) + '</span>'
        + '<span><i class="fa-solid fa-volume-high"></i> خوێندنەوە</span></div>'
        + '</div>';
    });

    if (!count) {
      html = '<div style="text-align:center;color:#fca5a5;padding:40px 10px;">بۆ ئەم سورەتە دەقی تەفسیری نامی بەردەست نییە.</div>';
    }
    contentEl.innerHTML = html;
  }
  window.renderNamiKurdishText = renderNamiReader;

  /* close the floating card when the user moves to another tab */
  try {
    var origSwitchMainTab = window.switchMainTab;
    if (typeof origSwitchMainTab === 'function' && !origSwitchMainTab.__namiWrapped) {
      var wrapped = function (name) {
        if (name !== 'tafsirPdf') hidePanel();
        return origSwitchMainTab.apply(this, arguments);
      };
      wrapped.__namiWrapped = true;
      window.switchMainTab = wrapped;
    }
  } catch (e) {}

  /* default tafsir edition: Nami (only when the user never picked one) */
  try {
    if (window.state && !localStorage.getItem('quran_selected_tafsir')) {
      window.state.tafsirEdition = 'nami';
      localStorage.setItem('quran_selected_tafsir', 'nami');
    }
  } catch (e) {}

  window.NAMI_TAFSIR = {
    get: function (s, a) { return data(s, a); },
    show: showPanel,
    hide: hidePanel,
    play: playAyah,
    setAutoPanel: function (on) { localStorage.setItem(STORE_KEY, on ? '1' : '0'); },
    getAutoPanel: function () { return localStorage.getItem(STORE_KEY) !== '0'; }
  };
})();
