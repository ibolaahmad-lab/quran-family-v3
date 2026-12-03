/* Corner player + radial "halo" menu + reciter sheet (v3_r47)
   - 46px floating player above the dock, equalizer ring while audio plays
   - tap / long-press 0.4s / swipe up -> radial menu (play, reciter, download, close)
   - closing the menu never stops playback
   - reciter sheet: name + download state (down arrow / percent / green check) */
(function () {
  'use strict';

  var CP = window.CornerPlayer = window.CornerPlayer || {
    open: false, sheet: false, lp: null, sx: 0, sy: 0, moved: 0, poll: null
  };

  function T(ku, de, en, ar) {
    var l = 'ku';
    try { l = window.currentAppLanguage || localStorage.getItem('quran_app_language') || 'ku'; } catch (e) {}
    if (l === 'ar') return ar;
    if (l === 'en') return en;
    if (l === 'de') return de;
    return ku;
  }
  function arDigits(n) {
    var l = 'ku';
    try { l = window.currentAppLanguage || localStorage.getItem('quran_app_language') || 'ku'; } catch (e) {}
    var s = String(n == null ? '' : n);
    if (l === 'de' || l === 'en') return s;
    return s.replace(/[0-9]/g, function (d) { return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.charAt(+d); });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function qari() {
    try { return (window.state && window.state.qari) || localStorage.getItem('quran_qari') || 'Alafasy_128kbps'; }
    catch (e) { return 'Alafasy_128kbps'; }
  }
  function curSurah() {
    try { return (window.state && window.state.currentSurah) || 1; } catch (e) { return 1; }
  }
  function meta(sId) {
    var list = window.ALL_114_SURAHS || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === sId) return list[i];
    return null;
  }
  function ayahCount(sId) {
    var m = meta(sId);
    return m ? (m.versesCount || m.ayahCount || 7) : 7;
  }
  function audioEl() { return window.mainQuranAudio || document.querySelector('audio'); }
  function isPlaying() {
    var a = audioEl();
    return !!(a && !a.paused && !a.ended && a.readyState > 2);
  }
  function toast(msg) { if (typeof window.showToast === 'function') { try { window.showToast(msg); } catch (e) {} } }

  var CSS = ''
    + '.cp-fab{display:none!important}' /* removed per user request 2026-12-02 */
    + '.cp-fab{position:fixed;left:calc(100vw - 60px);bottom:92px;width:46px;height:46px;border-radius:50%;border:1px solid rgba(212,175,55,.55);background:linear-gradient(150deg,rgba(24,32,46,.97),rgba(9,13,20,.99));box-shadow:0 10px 24px rgba(0,0,0,.55),inset 0 0 0 1px rgba(255,255,255,.05),0 0 0 0 rgba(212,175,55,.35);display:flex;align-items:center;justify-content:center;gap:2.5px;z-index:8200;cursor:pointer;padding:0;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:transform .18s ease,box-shadow .25s ease}'
    + '.cp-fab:active{transform:scale(.94)}'
    + '.cp-fab .cp-b{width:3px;border-radius:2px;background:#d4af37;height:10px;opacity:.85;transition:height .2s ease,opacity .2s ease}'
    + '.cp-playing .cp-fab{box-shadow:0 10px 24px rgba(0,0,0,.55),0 0 0 3px rgba(212,175,55,.18),0 0 18px rgba(212,175,55,.35)}'
    + '.cp-playing .cp-fab .cp-b{animation:cpEq .9s ease-in-out infinite}'
    + '.cp-playing .cp-fab .cp-b:nth-child(2){animation-delay:.18s}'
    + '.cp-playing .cp-fab .cp-b:nth-child(3){animation-delay:.36s}'
    + '@keyframes cpEq{0%,100%{height:7px;opacity:.7}50%{height:19px;opacity:1}}'
    + '.cp-orbit{position:fixed;inset:0;z-index:8300;pointer-events:none}'
    + '.cp-orbit .cp-sat{position:absolute;left:calc(100vw - 58px);width:44px;height:44px;border-radius:50%;border:1px solid rgba(212,175,55,.4);background:linear-gradient(150deg,rgba(22,30,44,.98),rgba(10,14,22,.99));color:#f0d67a;display:flex;align-items:center;justify-content:center;font-size:.95rem;font-weight:900;opacity:0;transform:translateY(14px) scale(.7);transition:transform .24s cubic-bezier(.2,.9,.3,1.2),opacity .18s ease,box-shadow .2s;pointer-events:none;cursor:pointer;box-shadow:0 8px 18px rgba(0,0,0,.5)}'
    + '.cp-sat.s1{bottom:150px}'
    + '.cp-sat.s2{bottom:204px}'
    + '.cp-sat.s3{bottom:258px}'
    + '.cp-sat.s4{bottom:190px;left:calc(100vw - 114px);border-color:rgba(239,68,68,.45);color:#fca5a5}'
    + '.cp-orbit-open .cp-orbit .cp-sat{opacity:1;transform:translateY(0) scale(1);pointer-events:auto}'
    + '.cp-orbit-open .cp-sat.s2{transition-delay:.04s}'
    + '.cp-orbit-open .cp-sat.s3{transition-delay:.08s}'
    + '.cp-orbit-open .cp-sat.s4{transition-delay:.06s}'
    + '.cp-scrim{background:rgba(3,6,10,.42);backdrop-filter:blur(1px)}'
    + '.cp-scrim{position:fixed;inset:0;z-index:8100;opacity:0;pointer-events:none;transition:opacity .2s ease}'
    + '.cp-orbit-open .cp-scrim,.cp-sheet-open .cp-scrim{opacity:1;pointer-events:auto}'
    + '.cp-sheet{position:fixed;left:10px;width:calc(100vw - 20px);bottom:10px;z-index:9500;background:linear-gradient(170deg,rgba(18,24,36,.99),rgba(8,11,17,.995));border:1px solid rgba(212,175,55,.28);border-radius:20px;padding:12px 12px 14px;max-height:74vh;display:none;flex-direction:column;direction:rtl}'
    + '.cp-sheet-open .cp-sheet{display:flex;animation:cpUp .26s ease}'
    + '@keyframes cpUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}'
    + '.cp-sh-hd{display:flex;align-items:center;gap:10px;margin-bottom:10px;flex-shrink:0}'
    + '.cp-mono{width:36px;height:36px;border-radius:11px;background:linear-gradient(150deg,rgba(212,175,55,.22),rgba(212,175,55,.06));border:1px solid rgba(212,175,55,.45);display:flex;align-items:center;justify-content:center;position:relative;flex:0 0 auto}'
    + '.cp-mono i{font-style:normal;font-family:var(--quran-font,serif);color:#f0d67a;font-size:1.15rem;font-weight:900;position:absolute;line-height:1}'
    + '.cp-mono i.a{transform:translate(4px,-5px);font-size:1.05rem}'
    + '.cp-mono i.j{transform:translate(-4px,6px);font-size:.85rem;opacity:.9}'
    + '.cp-sh-t{flex:1;min-width:0}'
    + '.cp-sh-t b{display:block;font-size:.95rem;color:#f6e7b4}'
    + '.cp-sh-t small{display:block;font-size:.7rem;color:#94a3b8;margin-top:2px}'
    + '.cp-x{width:34px;height:34px;border-radius:10px;border:1px solid rgba(239,68,68,.4);background:rgba(239,68,68,.14);color:#fca5a5;font-weight:900;cursor:pointer;flex:0 0 auto}'
    + '.cp-search{display:flex;align-items:center;gap:8px;margin:8px 12px 6px;padding:8px 11px;border-radius:12px;background:rgba(255,255,255,.08);border:1px solid rgba(165,215,255,.22);font-size:.86rem}'
    + '.cp-search input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:#eaf2fb;font:inherit;font-size:.9rem}'
    + '.cp-list{overflow:auto;-webkit-overflow-scrolling:touch}'
    + '.cp-row{display:flex;align-items:center;gap:8px;padding:10px 8px;border-radius:12px;border:1px solid rgba(255,255,255,.07);background:rgba(255,255,255,.02);margin-bottom:7px;cursor:pointer}'
    + '.cp-row.on{border-color:rgba(212,175,55,.55);background:rgba(212,175,55,.1)}'
    + '.cp-row .cp-n{flex:1;min-width:0;font-size:.85rem;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.cp-row.on .cp-n{color:#fff;font-weight:800}'
    + '.cp-badge{flex:0 0 auto;min-width:38px;text-align:center;font-size:.7rem;font-weight:900;border-radius:9px;padding:4px 8px;border:1px solid rgba(148,163,184,.3);color:#94a3b8;background:rgba(148,163,184,.08)}'
    + '.cp-badge.dl{border-color:rgba(212,175,55,.45);background:rgba(212,175,55,.12);color:#f0d67a}'
    + '.cp-badge.pct{border-color:rgba(56,189,248,.45);background:rgba(56,189,248,.12);color:#7dd3fc}'
    + '.cp-badge.ok{border-color:rgba(34,197,94,.45);background:rgba(34,197,94,.14);color:#4ade80}'
    + '.cp-note{padding:8px 4px;font-size:.72rem;color:#94a3b8;text-align:center}'
    + '#dockQariSelect{display:none!important}'
    + '@media (prefers-reduced-motion: reduce){.cp-playing .cp-fab .cp-b{animation:none}.cp-orbit .cp-sat{transition:opacity .15s linear}}';

  function ensureCss() {
    if (document.getElementById('cpStyles')) return;
    var st = document.createElement('style');
    st.id = 'cpStyles';
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function ensureDom() {
    if (document.getElementById('cpFab')) return;
    var wrap = document.createElement('div');
    wrap.innerHTML = ''
      + '<div class="cp-scrim" id="cpScrim"></div>'
      + '<button type="button" class="cp-fab" id="cpFab" aria-label="' + esc(T('پەخشکەر', 'Player', 'Player', 'المشغّل')) + '">'
      +   '<span class="cp-b"></span><span class="cp-b"></span><span class="cp-b"></span>'
      + '</button>'
      + '<div class="cp-orbit" id="cpOrbit">'
      +   '<button type="button" class="cp-sat s1" id="cpToggle" aria-label="' + esc(T('پەخش/وەستان', 'Play/Pause', 'Play/Pause', 'تشغيل/إيقاف')) + '"><i class="fa-solid fa-play" id="cpToggleIcon"></i></button>'
      +   '<button type="button" class="cp-sat s2" id="cpQari" aria-label="' + esc(T('قاری', 'Rezitator', 'Reciter', 'القارئ')) + '"><i class="fa-solid fa-microphone-lines"></i></button>'
      +   '<button type="button" class="cp-sat s3" id="cpDl" aria-label="' + esc(T('داگرتن', 'Herunterladen', 'Download', 'تنزيل')) + '"><i class="fa-solid fa-download"></i></button>'
      +   '<button type="button" class="cp-sat s4" id="cpClose" aria-label="' + esc(T('داخستن', 'Schließen', 'Close', 'إغلاق')) + '"><i class="fa-solid fa-xmark"></i></button>'
      + '</div>'
      + '<div class="cp-sheet" id="cpSheet" role="dialog" aria-modal="true">'
      +   '<div class="cp-sh-hd">'
      +     '<span class="cp-mono" aria-hidden="true"><i class="a">أ</i><i class="j">ج</i></span>'
      +     '<div class="cp-sh-t"><b id="cpSheetTitle">' + esc(T('قاری', 'Rezitator', 'Reciter', 'القارئ')) + '</b><small id="cpSheetSub"></small></div>'
      +     '<button type="button" class="cp-x" id="cpSheetX" aria-label="' + esc(T('داخستن', 'Schließen', 'Close', 'إغلاق')) + '">✕</button>'
      +   '</div>'
      + '<div class="cp-search"><span>&#128269;</span><input id="cpQ" type="search" placeholder="' + esc(T('گەڕان بە ناوی قاری…', 'Rezitator suchen…', 'Search reciter…', 'البحث عن القارئ…')) + '" enterkeyhint="search"></div>'
      +   '<div class="cp-list" id="cpList"></div>'
      +   '<div class="cp-note" id="cpNote"></div>'
      + '</div>';
    document.body.appendChild(wrap);

    var fab = document.getElementById('cpFab');
    fab.addEventListener('pointerdown', onDown);
    var cpQEl = document.getElementById('cpQ');
    if (cpQEl) cpQEl.addEventListener('input', renderList);
    fab.addEventListener('pointerup', onUp);
    fab.addEventListener('pointercancel', onCancel);
    fab.addEventListener('pointermove', onMove);
    document.getElementById('cpScrim').addEventListener('click', function () { closeAll(); });
    document.getElementById('cpToggle').addEventListener('click', function () { togglePlay(); });
    document.getElementById('cpQari').addEventListener('click', function () { openSheet(); });
    document.getElementById('cpDl').addEventListener('click', function () {
      var s = document.getElementById('cpQari');
      closeOrbit();
      openSheet(true);
    });
    document.getElementById('cpClose').addEventListener('click', closeOrbit);
    document.getElementById('cpSheetX').addEventListener('click', closeSheet);
    document.getElementById('cpList').addEventListener('click', onRowClick);

    fixGeom();
    window.addEventListener('resize', fixGeom);
    window.addEventListener('orientationchange', function () { setTimeout(fixGeom, 200); });

    var a = audioEl();
    if (a) {
      ['play', 'playing', 'pause', 'ended', 'emptied'].forEach(function (ev) {
        a.addEventListener(ev, syncPlaying);
      });
    }
    syncPlaying();
  }


  function nudge(el, prop, target) {
    if (!el) return;
    var tf = el.style.transform;
    el.style.transform = 'none';
    for (var i = 0; i < 3; i++) {
      var cur = parseFloat(el.style[prop] || '0') || 0;
      var r = el.getBoundingClientRect();
      var have = prop === 'left' ? r.left : r.top;
      var dx = target - have;
      if (Math.abs(dx) < 0.5) break;
      el.style[prop === 'left' ? 'right' : 'bottom'] = 'auto';
      el.style[prop] = (Math.round((cur + dx) * 10) / 10) + 'px';
    }
    el.style.transform = tf;
  }

  function fixGeom() {
    var W = window.innerWidth || 360;
    var H = window.innerHeight || 640;
    var fab = document.getElementById('cpFab');
    nudge(fab, 'left', W - 60);
    nudge(fab, 'top', Math.max(80, H - 190));

    var fr = fab ? fab.getBoundingClientRect() : { left: W - 60, top: H - 190, width: 46 };
    var bx = fr.left, by = fr.top;
    nudge(document.getElementById('cpToggle'), 'left', bx + 2);
    nudge(document.getElementById('cpToggle'), 'top', Math.max(30, by - 52));
    nudge(document.getElementById('cpQari'), 'left', bx + 2);
    nudge(document.getElementById('cpQari'), 'top', Math.max(20, by - 104));
    nudge(document.getElementById('cpDl'), 'left', bx + 2);
    nudge(document.getElementById('cpDl'), 'top', Math.max(10, by - 156));
    nudge(document.getElementById('cpClose'), 'left', Math.max(10, bx - 56));
    nudge(document.getElementById('cpClose'), 'top', by);

    var sh = document.getElementById('cpSheet');
    if (sh) {
      sh.style.width = (W - 20) + 'px';
      nudge(sh, 'left', 10);
      var shh = sh.offsetHeight || 0;
      if (shh > 40) nudge(sh, 'top', Math.max(60, H - shh - 66));
    }
  }

  function onDown(e) {
    CP.sx = e.clientX; CP.sy = e.clientY; CP.moved = 0;
    if (CP.lp) clearTimeout(CP.lp);
    CP.lp = setTimeout(function () { CP.lp = null; openOrbit(); }, 400);
  }
  function onMove(e) {
    var dx = e.clientX - CP.sx, dy = e.clientY - CP.sy;
    CP.moved = Math.max(CP.moved, Math.abs(dx) + Math.abs(dy));
    if (dy < -28 && CP.moved > 28) {
      if (CP.lp) { clearTimeout(CP.lp); CP.lp = null; }
      openOrbit();
    }
  }
  function onUp(e) {
    var wasLp = !CP.lp;
    if (CP.lp) { clearTimeout(CP.lp); CP.lp = null; }
    if (wasLp) return;
    if (CP.moved < 12) openOrbit();
  }
  function onCancel() { if (CP.lp) { clearTimeout(CP.lp); CP.lp = null; } }

  function openOrbit() {
    if (CP.sheet) return;
    ensureCss();
    ensureDom();
    CP.open = true;
    document.body.classList.add('cp-orbit-open');
    fixGeom();
    setTimeout(fixGeom, 60);
    setTimeout(fixGeom, 340);
  }
  function closeOrbit() {
    CP.open = false;
    document.body.classList.remove('cp-orbit-open');
  }
  function closeSheet() {
    CP.sheet = false;
    document.body.classList.remove('cp-sheet-open');
    if (CP.poll) { clearInterval(CP.poll); CP.poll = null; }
  }
  function closeAll() { closeOrbit(); closeSheet(); }

  function syncPlaying() {
    var on = isPlaying();
    CP.playing = on;
    document.body.classList.toggle('cp-playing', on);
    var ic = document.getElementById('cpToggleIcon');
    if (ic) ic.className = on ? 'fa-solid fa-pause' : 'fa-solid fa-play';
  }

  function togglePlay() {
    closeOrbit();
    var a = audioEl();
    if (!a) return;
    if (isPlaying()) {
      a.pause();
      if (window.state) window.state.isPlaying = false;
    } else if (typeof window.toggleMushafAudioPlay === 'function') {
      window.toggleMushafAudioPlay();
    } else {
      a.play().catch(function () {});
    }
    setTimeout(syncPlaying, 120);
  }

  function reciters() {
    var sel = document.getElementById('mushafToolbarQariSelect') || document.getElementById('dockQariSelect') || document.getElementById('qariSelect');
    var out = [];
    if (sel) {
      for (var i = 0; i < sel.options.length; i++) {
        out.push({ v: sel.options[i].value, n: sel.options[i].textContent.replace(/^[\u{1F300}-\u{1FAFF}\u2600-\u27BF]\s*/u, '').trim() });
      }
    }
    if (!out.length) out.push({ v: 'Alafasy_128kbps', n: 'مشاري راشد العفاسي (Alafasy)' });
    return out;
  }

  function progressFor(qariId, sId) {
    var total = ayahCount(sId);
    var store = window.offlineAudioMemoryBlobs || {};
    var s = String(sId).padStart(3, '0');
    var got = 0;
    for (var a = 1; a <= total; a++) {
      if (store[qariId + '_' + s + String(a).padStart(3, '0')]) got++;
    }
    return { got: got, total: total, pct: total ? Math.round((got / total) * 100) : 0 };
  }

  function openSheet(scrollToCurrent) {
    closeOrbit();
    ensureDom();
    CP.sheet = true;
    document.body.classList.add('cp-sheet-open');
    var sId = curSurah();
    var m = meta(sId);
    var sub = document.getElementById('cpSheetSub');
    if (sub) {
      sub.textContent = (m ? ('سورة ' + (m.arabic || m.name)) : '') + ' · ' + T('داگرتن بۆ ئەم سورەتە', 'Download für diese Sure', 'Download for this surah', 'تنزيل لهذه السورة');
    }
    renderList();
    fixGeom();
    setTimeout(fixGeom, 60);
    setTimeout(fixGeom, 320);
    if (!CP.poll) CP.poll = setInterval(renderList, 1400);
    var list = document.getElementById('cpList');
    var cur = qari();
    for (var i = 0; i < list.children.length; i++) {
      if (list.children[i].getAttribute('data-q') === cur) {
        if (scrollToCurrent && list.children[i].scrollIntoView) list.children[i].scrollIntoView({ block: 'center' });
        break;
      }
    }
  }

  function renderList() {
    var list = document.getElementById('cpList');
    if (!list) return;
    var sId = curSurah();
    var cur = qari();
    var qq = (document.getElementById('cpQ') && document.getElementById('cpQ').value || '').trim().toLowerCase();
    var rows = reciters().filter(function (r) {
      if (!qq) return true;
      return String(r.n || '').toLowerCase().indexOf(qq) >= 0 || String(r.v || '').toLowerCase().indexOf(qq) >= 0;
    }).map(function (r) {
      var p = progressFor(r.v, sId);
      var cls = 'cp-badge', txt = '↓', title = T('داگرتن', 'Herunterladen', 'Download', 'تنزيل');
      if (p.pct >= 100) { cls += ' ok'; txt = '✓'; title = T('تەواو', 'Fertig', 'Done', 'مكتمل'); }
      else if (p.got > 0) { cls += ' pct'; txt = arDigits(p.pct) + '٪'; title = T('لە داگرتندا', 'Wird geladen', 'Downloading', 'جارٍ التنزيل'); }
      else { cls += ' dl'; }
      return '<div class="cp-row' + (r.v === cur ? ' on' : '') + '" data-q="' + esc(r.v) + '">'
        + '<div class="cp-n">' + esc(r.n) + '</div>'
        + '<span class="' + cls + '" title="' + esc(title) + '">' + txt + '</span>'
        + '</div>';
    }).join('');
    list.innerHTML = rows || ('<div class="cp-note">' + esc(T('هیچ نەدۆزرایەوە', 'Nichts gefunden', 'Nothing found', 'لا شيء')) + '</div>');
    var note = document.getElementById('cpNote');
    if (note) note.textContent = T('لەسەر ناوی قاری بکە بۆ هەڵبژاردن، لەسەر ↓ بۆ داگرتنی سورەت.', 'Tippe auf einen Rezitator zum Auswählen, auf ↓ zum Herunterladen.', 'Tap a reciter to select, tap ↓ to download.', 'اضغط على القارئ للاختيار، وعلى ↓ للتنزيل.');
  }

  function onRowClick(e) {
    var row = e.target.closest ? e.target.closest('.cp-row') : null;
    if (!row) return;
    var q = row.getAttribute('data-q');
    var badge = e.target.closest('.cp-badge');
    if (badge) {
      e.stopPropagation();
      startDownload(q);
      return;
    }
    if (typeof window.onQariChanged === 'function') {
      try { window.onQariChanged(q); } catch (err) {}
    }
    if (window.state) window.state.qari = q;
    try { localStorage.setItem('quran_qari', q); } catch (err) {}
    renderList();
    toast(T('قاری هەڵبژێردرا', 'Rezitator gewählt', 'Reciter selected', 'تم اختيار القارئ'));
    setTimeout(closeSheet, 320);
  }

  function startDownload(qariId) {
    var sel = document.getElementById('settingsOfflineQariSelect');
    var scope = document.getElementById('settingsOfflineScopeSelect');
    if (!sel || !scope || typeof window.startOfflineQariDownload !== 'function') {
      toast(T('داگرتنی ئۆفلاین بەردەست نییە', 'Offline-Download nicht verfügbar', 'Offline download unavailable', 'التنزيل غير متاح'));
      return;
    }
    var sId = curSurah();
    sel.value = qariId;
    scope.value = 'current';
    if (window.state) {
      if (!window.state.currentSurah) window.state.currentSurah = sId;
      window.state.qari = qariId;
    }
    try { window.startOfflineQariDownload(); } catch (e) {}
    var s = String(sId).padStart(3, '0');
    toast(T('داگرتنی سورەت دەستی پێکرد', 'Download gestartet', 'Download started', 'بدأ التنزيل'));
    if (!CP.poll) CP.poll = setInterval(renderList, 1400);
  }

  function init() {
    ensureCss();
    ensureDom();
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeAll();
    });
    window.addEventListener('app-language-changed', function () {
      var t = document.getElementById('cpSheetTitle');
      if (t) t.textContent = T('قاری', 'Rezitator', 'Reciter', 'القارئ');
      if (CP.sheet) renderList();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else setTimeout(init, 900);

  window.CornerPlayer.open = openOrbit;
  window.CornerPlayer.close = closeAll;
  window.CornerPlayer.openReciters = openSheet;
})();
