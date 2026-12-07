/* CornerPlayer — Reciter (Qari) glass sheet & offline surah audio downloader (v3_r100)
   NOTE: The duplicate floating 3-bar circle (#cpFab / #cpOrbit / #cpDial / #cpPlayer)
   has been permanently removed per user requirement & DECISIONS.md.
   All Tafsir player interactions live exclusively in #qkPl (tafsir_hub.js). */
(function () {
  'use strict';

  var CP = window.CornerPlayer = window.CornerPlayer || { open: false, sheet: false };
  var AUDIO_CACHE_NAME = 'quran-v3-qari-audio-v1';
  var dlBusy = {};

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
  function isRTL() {
    var l = uiLang();
    return !(l === 'de' || l === 'en');
  }
  function nd(n) {
    var s = String(n == null ? '' : n);
    var l = uiLang();
    if (l === 'de' || l === 'en') return s;
    return s.replace(/[0-9]/g, function (d) {
      return '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'.charAt(+d);
    });
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function toast(msg) {
    if (typeof window.showToast === 'function') { try { window.showToast(msg); } catch (e) {} }
  }

  function isTafsirActive() {
    var pane = document.getElementById('paneTafsir');
    if (!pane) return false;
    var r = pane.getBoundingClientRect();
    return r.height > 0 && window.getComputedStyle(pane).display !== 'none';
  }
  function isTarteelActive() {
    var pane = document.getElementById('paneMicTest');
    if (!pane) return false;
    var r = pane.getBoundingClientRect();
    return r.height > 0 && window.getComputedStyle(pane).display !== 'none';
  }
  function activeSurah() {
    if (isTarteelActive() && window.tarteelState) return parseInt(window.tarteelState.surah, 10) || 1;
    var st = window.state || {};
    if (isTafsirActive()) return parseInt(st.tafsirSurah, 10) || 1;
    return parseInt(st.currentSurah, 10) || 1;
  }
  function activeAyah() {
    if (isTarteelActive() && window.tarteelState) return parseInt(window.tarteelState.targetAyah, 10) || 1;
    var st = window.state || {};
    if (isTafsirActive()) return parseInt(st.tafsirAyah, 10) || 1;
    return parseInt(st.currentAyah, 10) || 1;
  }
  function curQari() {
    try { return (window.state && window.state.qari) || localStorage.getItem('quran_qari') || 'Alafasy_128kbps'; }
    catch (e) { return 'Alafasy_128kbps'; }
  }
  function surahMeta(sId) {
    var list = window.ALL_114_SURAHS || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === sId) return list[i];
    return null;
  }
  function ayahCount(sId) {
    var m = surahMeta(sId);
    if (m && (m.versesCount || m.ayahCount)) return m.versesCount || m.ayahCount;
    if (typeof window.getVersesForSurah === 'function') {
      var v = window.getVersesForSurah(sId);
      if (v && v.length) return v.length;
    }
    return 7;
  }

  var CSS = ''
    + '#cpFab,.cp-fab,#cpOrbit,.cp-orbit,#cpDial,.cp-dial,#cpPlayer,.cp-player,#cpScrim,.cp-scrim{display:none!important;pointer-events:none!important;visibility:hidden!important}'
    + '.cp-ov{position:fixed;inset:0;z-index:13750;background:rgba(3,7,13,.74);backdrop-filter:blur(8px) saturate(120%);-webkit-backdrop-filter:blur(8px) saturate(120%);display:flex;align-items:flex-end;justify-content:center;padding-top:14px;box-sizing:border-box;direction:rtl}'
    + '.cp-ov.ltr{direction:ltr}'
    + '.cp-card{width:100%;max-width:520px;max-height:86vh;display:flex;flex-direction:column;background:rgba(126,182,235,.13);backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);border:1px solid rgba(165,215,255,.32);border-radius:22px 22px 0 0;box-shadow:0 -14px 50px rgba(0,0,0,.58),inset 0 1px 0 rgba(255,255,255,.3);overflow:hidden;animation:cpSheetUp .24s ease}'
    + '@keyframes cpSheetUp{from{transform:translateY(24px);opacity:.65}to{transform:none;opacity:1}}'
    + '.cp-sh-hd{display:flex;align-items:center;gap:10px;padding:13px 14px 9px;flex-shrink:0}'
    + '.cp-mono{width:34px;height:34px;border-radius:11px;background:linear-gradient(150deg,rgba(255,204,110,.24),rgba(255,204,110,.07));border:1px solid rgba(255,204,110,.45);display:grid;place-items:center;color:#ffd98a;font-size:.95rem;flex:0 0 auto}'
    + '.cp-sh-t{flex:1;min-width:0}'
    + '.cp-sh-t b{display:block;font-size:.92rem;color:#eaf6ff;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.cp-sh-t small{display:block;font-size:.66rem;color:#93b4d4;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.cp-x{width:30px;height:30px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.1);color:#cfe4f7;font-size:.78rem;font-weight:900;cursor:pointer;flex:0 0 auto;font-family:inherit}'
    + '.cp-search{display:flex;align-items:center;gap:8px;margin:4px 12px 8px;padding:9px 12px;border-radius:12px;background:rgba(255,255,255,.1);border:1px solid rgba(165,215,255,.3)}'
    + '.cp-search input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:#eaf2fb;font:inherit;font-size:.82rem}'
    + '.cp-search input::placeholder{color:#8fb4d6}'
    + '.cp-list{flex:1;min-height:0;overflow-y:auto;padding:2px 12px 10px;-webkit-overflow-scrolling:touch}'
    + '.cp-row{display:flex;align-items:center;gap:9px;padding:10px 11px;border-radius:13px;border:1px solid rgba(165,215,255,.2);background:rgba(255,255,255,.075);margin-bottom:7px;cursor:pointer;transition:background .15s,border-color .15s}'
    + '.cp-row:hover{background:rgba(140,205,255,.18)}'
    + '.cp-row.on{border-color:rgba(165,215,255,.66);background:rgba(140,205,255,.28);box-shadow:0 0 15px rgba(110,190,255,.28),inset 0 1px 0 rgba(255,255,255,.28)}'
    + '.cp-row .cp-ic{width:28px;height:28px;border-radius:9px;display:grid;place-items:center;font-size:.75rem;background:rgba(255,204,110,.15);color:#ffd98a;flex:0 0 auto}'
    + '.cp-row.on .cp-ic{background:rgba(52,211,153,.24);color:#6ee7b7}'
    + '.cp-row .cp-n{flex:1;min-width:0;font-size:.82rem;color:#eaf2fb;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}'
    + '.cp-row.on .cp-n{color:#fff;font-weight:900}'
    + '.cp-dl{flex:0 0 auto;min-width:34px;height:30px;padding:0 8px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;font-size:.7rem;font-weight:900;cursor:pointer;font-family:inherit;transition:transform .12s,background .15s}'
    + '.cp-dl.ok{border:1px solid rgba(52,211,153,.52);background:rgba(52,211,153,.2);color:#6ee7b7;cursor:default}'
    + '.cp-dl.get{border:1px solid rgba(255,204,110,.4);background:rgba(255,204,110,.12);color:#ffd98a}'
    + '.cp-dl.get:hover{background:rgba(255,204,110,.24)}'
    + '.cp-dl.busy{border:1px solid rgba(125,211,252,.5);background:rgba(56,189,248,.18);color:#bae6fd;cursor:wait}'
    + '.cp-ft{padding:8px 12px 13px;border-top:1px solid rgba(255,255,255,.08);flex-shrink:0}'
    + '.cp-back{width:100%;min-height:43px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.09);color:#e2e8f0;font:inherit;font-size:.82rem;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px}'
    + '.cp-empty{padding:18px 8px;text-align:center;font-size:.78rem;color:#93b4d4}';

  function ensureCss() {
    var st = document.getElementById('cpStyles');
    if (!st) {
      st = document.createElement('style');
      st.id = 'cpStyles';
      document.head.appendChild(st);
    }
    st.textContent = CSS;
  }

  function purgeLegacyFab() {
    ['cpFab', 'cpOrbit', 'cpDial', 'cpPlayer', 'cpScrim', 'cpSheet'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && el.parentNode) el.parentNode.removeChild(el);
    });
    document.body.classList.remove('cp-orbit-open', 'cp-dial-open', 'cp-sheet-open', 'cp-playing');
  }

  function reciters() {
    var ids = ['mushafToolbarQariSelect', 'dockQariSelect', 'qariSelect', 'mushafPlayerQariSelect'];
    var out = [], seen = {};
    for (var s = 0; s < ids.length; s++) {
      var sel = document.getElementById(ids[s]);
      if (!sel || !sel.options) continue;
      for (var i = 0; i < sel.options.length; i++) {
        var v = sel.options[i].value;
        if (!v || seen[v] || v === 'Tafsir_Nami_Audio') continue;
        seen[v] = 1;
        var label = sel.options[i].textContent
          .replace(/^[\u{1F300}-\u{1FAFF}\u2600-\u27BF]+\s*/u, '')
          .trim();
        out.push({ v: v, n: label || v });
      }
      if (out.length) break;
    }
    if (!out.length) {
      out = [
        { v: 'Alafasy_128kbps', n: 'مشاري راشد العفاسي (Alafasy)' },
        { v: 'Husary_128kbps', n: 'محمود خليل الحصري (Husary)' },
        { v: 'Minshawy_Murattal_128kbps', n: 'محمد صديق المنشاوي (Minshawi)' },
        { v: 'Abdul_Basit_Murattal_192kbps', n: 'عبد الباسط عبد الصمد (Abdul Basit)' },
        { v: 'MaherAlMuaiqly128kbps', n: 'ماهر المعيقلي (Al-Muaiqly)' },
        { v: 'Abdurrahmaan_As-Sudais_192kbps', n: 'عبد الرحمن السديس (As-Sudais)' },
        { v: 'Saood_ash-Shuraym_128kbps', n: 'سعود الشريم (Ash-Shuraym)' },
        { v: 'Ghamadi_40kbps', n: 'سعد الغامدي (Al-Ghamdi)' }
      ];
    }
    return out;
  }

  function dlKey(q, sId) { return 'quran_v3_qari_dl_' + q + '_' + sId; }

  function isSurahOfflineForQari(q, sId) {
    try {
      if (localStorage.getItem(dlKey(q, sId)) === 'ok') return true;
      var blobs = window.offlineAudioMemoryBlobs;
      if (blobs) {
        var sStr = String(sId).padStart(3, '0');
        var total = ayahCount(sId);
        if (blobs[q + '_' + sStr + '001'] && blobs[q + '_' + sStr + String(total).padStart(3, '0')]) return true;
      }
    } catch (e) {}
    return false;
  }

  function hydrateCachedAyahBlob(q, sId, aId) {
    if (!window.caches || !caches.open) return Promise.resolve(null);
    var sStr = String(sId).padStart(3, '0');
    var aStr = String(aId).padStart(3, '0');
    var url = 'https://everyayah.com/data/' + q + '/' + sStr + aStr + '.mp3';
    return caches.open(AUDIO_CACHE_NAME).then(function (c) {
      return c.match(url);
    }).then(function (res) {
      if (!res) return null;
      return res.blob().then(function (b) {
        var objUrl = URL.createObjectURL(b);
        window.offlineAudioMemoryBlobs = window.offlineAudioMemoryBlobs || {};
        window.offlineAudioMemoryBlobs[q + '_' + sStr + aStr] = objUrl;
        return objUrl;
      });
    }).catch(function () { return null; });
  }
  CP.hydrateCachedAyahBlob = hydrateCachedAyahBlob;

  function downloadQariSurah(q, sId, onProgress) {
    var bKey = q + ':' + sId;
    if (dlBusy[bKey]) return dlBusy[bKey];
    var total = ayahCount(sId);
    var sStr = String(sId).padStart(3, '0');
    window.offlineAudioMemoryBlobs = window.offlineAudioMemoryBlobs || {};

    var p = (async function () {
      var cache = (window.caches && caches.open) ? await caches.open(AUDIO_CACHE_NAME).catch(function () { return null; }) : null;
      var okCount = 0;
      for (var a = 1; a <= total; a++) {
        var aStr = String(a).padStart(3, '0');
        var url = 'https://everyayah.com/data/' + q + '/' + sStr + aStr + '.mp3';
        try {
          var res = await fetch(url);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          var blob = await res.blob();
          if (cache) { try { await cache.put(url, new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } })); } catch (ce) {} }
          window.offlineAudioMemoryBlobs[q + '_' + sStr + aStr] = URL.createObjectURL(blob);
          okCount++;
        } catch (err) {
          break;
        }
        if (onProgress) onProgress(Math.round((a / total) * 100));
      }
      delete dlBusy[bKey];
      if (okCount === total && total > 0) {
        try { localStorage.setItem(dlKey(q, sId), 'ok'); } catch (e) {}
        return true;
      }
      return false;
    })();
    dlBusy[bKey] = p;
    return p;
  }

  function applyQariSilently(q) {
    if (!q) return;
    if (window.state) window.state.qari = q;
    try { localStorage.setItem('quran_qari', q); } catch (e) {}
    ['dockQariSelect', 'mushafToolbarQariSelect', 'qariSelect', 'mushafPlayerQariSelect', 'wsPlayerQariSelect', 'tafsirPlayerQariSelect', 'settingsOfflineQariSelect', 'tarteelQariSelect'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.value = q;
    });
    if (typeof window.syncTarteelQariLabel === 'function') {
      try { window.syncTarteelQariLabel(q); } catch (e) {}
    }
  }

  function closeReciters() {
    var ov = document.getElementById('cpQariOv');
    CP.sheet = false;
    if (!ov) return;
    if (window.QkL && ov.__qkInStack) {
      ov.__qkInStack = false;
      window.QkL.close(ov);
    } else {
      ov.remove();
    }
  }

  function openReciters() {
    ensureCss();
    purgeLegacyFab();
    var existing = document.getElementById('cpQariOv');
    if (existing) closeReciters();

    CP.sheet = true;
    var sId = activeSurah();
    var aId = activeAyah();
    var m = surahMeta(sId);
    var sTitle = m ? ('سُورَةُ ' + (m.arabic || m.name)) : ('#' + nd(sId));

    var ov = document.createElement('div');
    ov.id = 'cpQariOv';
    ov.className = 'cp-ov' + (isRTL() ? '' : ' ltr');
    ov.innerHTML = ''
      + '<div class="cp-card" role="dialog" aria-modal="true">'
      +   '<div class="cp-sh-hd">'
      +     '<span class="cp-mono" aria-hidden="true"><i class="fa-solid fa-microphone-lines"></i></span>'
      +     '<div class="cp-sh-t">'
      +       '<b>' + esc(T('هەڵبژاردنی قاری', 'Rezitator wählen', 'Choose Reciter', 'اختيار القارئ')) + '</b>'
      +       '<small>' + esc(sTitle + ' · ' + T('ئایەت', 'Vers', 'Ayah', 'الآية') + ' ' + nd(aId)) + '</small>'
      +     '</div>'
      +     '<button type="button" class="cp-x" id="cpQariX" aria-label="Close">✕</button>'
      +   '</div>'
      +   '<div class="cp-search"><span>🔍</span><input id="cpQariSearch" type="search" placeholder="' + esc(T('گەڕان بە ناوی قاری…', 'Rezitator suchen…', 'Search reciter…', 'البحث عن القارئ…')) + '" enterkeyhint="search"></div>'
      +   '<div class="cp-list" id="cpQariList"></div>'
      +   '<div class="cp-ft"><button type="button" class="cp-back" id="cpQariBack">‹ ' + esc(T('گەڕانەوە', 'Zurück', 'Back', 'رجوع')) + '</button></div>'
      + '</div>';
    document.body.appendChild(ov);

    if (window.QkL) {
      ov.__qkInStack = true;
      window.QkL.push(ov, function () {
        ov.__qkInStack = false;
        CP.sheet = false;
        ov.remove();
      });
    }

    var searchEl = ov.querySelector('#cpQariSearch');
    var listEl = ov.querySelector('#cpQariList');

    function drawList() {
      var qq = (searchEl.value || '').trim().toLowerCase();
      var cur = curQari();
      var items = reciters().filter(function (r) {
        if (!qq) return true;
        return String(r.n || '').toLowerCase().indexOf(qq) >= 0 || String(r.v || '').toLowerCase().indexOf(qq) >= 0;
      });
      if (!items.length) {
        listEl.innerHTML = '<div class="cp-empty">' + esc(T('هیچ قارییەک نەدۆزرایەوە', 'Kein Rezitator gefunden', 'No reciter found', 'لم يتم العثور على قارئ')) + '</div>';
        return;
      }
      listEl.innerHTML = items.map(function (r) {
        var on = (r.v === cur);
        var bKey = r.v + ':' + sId;
        var off = isSurahOfflineForQari(r.v, sId);
        var busy = !!dlBusy[bKey];
        var dlCls = off ? 'ok' : (busy ? 'busy' : 'get');
        var dlTxt = off ? '✓' : (busy ? '…' : '⤓');
        var dlTitle = off
          ? T('ئۆفلاین ئامادەیە', 'Offline verfügbar', 'Available offline', 'متاح دون اتصال')
          : T('داگرتنی ئەم سورەتە', 'Diese Sure herunterladen', 'Download this surah', 'تنزيل هذه السورة');
        return '<div class="cp-row' + (on ? ' on' : '') + '" data-q="' + esc(r.v) + '">'
          + '<span class="cp-ic">' + (on ? '🔊' : '🎙️') + '</span>'
          + '<span class="cp-n">' + esc(r.n) + '</span>'
          + '<button type="button" class="cp-dl ' + dlCls + '" data-dl="' + esc(r.v) + '" title="' + esc(dlTitle) + '">' + dlTxt + '</button>'
          + '</div>';
      }).join('');
    }

    listEl.addEventListener('click', function (ev) {
      var dlBtn = ev.target.closest ? ev.target.closest('.cp-dl') : null;
      if (dlBtn) {
        ev.stopPropagation();
        var dq = dlBtn.getAttribute('data-dl');
        if (!dq || isSurahOfflineForQari(dq, sId) || dlBusy[dq + ':' + sId]) {
          if (dq && isSurahOfflineForQari(dq, sId)) {
            toast('✓ ' + T('ئەم سورەتە پێشتر داگیراوە', 'Diese Sure ist bereits offline', 'Surah already saved offline', 'السورة محفوظة مسبقًا'));
          }
          return;
        }
        dlBtn.className = 'cp-dl busy';
        dlBtn.textContent = nd(0) + '٪';
        downloadQariSurah(dq, sId, function (pct) {
          if (dlBtn.isConnected) dlBtn.textContent = nd(pct) + '٪';
        }).then(function (ok) {
          if (ok) {
            toast('✓ ' + T('دەنگی سورەت پاشەکەوت کرا', 'Sure-Audio offline gespeichert', 'Surah audio saved offline', 'تم حفظ صوت السورة دون اتصال'));
          } else {
            toast(T('داگرتن سەرنەکەوت — ئینتەرنێت بپشکنە', 'Download fehlgeschlagen', 'Download failed', 'تعذر التنزيل'));
          }
          if (ov.isConnected) drawList();
        });
        return;
      }

      var row = ev.target.closest ? ev.target.closest('.cp-row') : null;
      if (!row) return;
      var q = row.getAttribute('data-q');
      if (!q) return;
      applyQariSilently(q);
      drawList();
      toast('🎙️ ' + T('قاری هەڵبژێردرا', 'Rezitator gewählt', 'Reciter selected', 'تم اختيار القارئ'));
      closeReciters();

      if (isTafsirActive()) {
        if (typeof window.playTafsirAyahNow === 'function') {
          window.playTafsirAyahNow(sId, aId, true);
        } else if (typeof window.playSingleTafsirAyah === 'function') {
          if (window.currentTafsirAudio) {
            try { window.currentTafsirAudio.pause(); } catch (e) {}
            window.currentTafsirAudio = null;
          }
          window.playSingleTafsirAyah(sId, aId);
        }
      } else if (typeof window.onQariChanged === 'function') {
        try { window.onQariChanged(q); } catch (e) {}
      }
    });

    searchEl.addEventListener('input', drawList);
    ov.querySelector('#cpQariX').addEventListener('click', closeReciters);
    ov.querySelector('#cpQariBack').addEventListener('click', closeReciters);
    ov.addEventListener('click', function (ev) { if (ev.target === ov) closeReciters(); });

    drawList();
  }

  function init() {
    ensureCss();
    purgeLegacyFab();
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.getElementById('cpQariOv')) closeReciters();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  CP.open = openReciters;
  CP.close = closeReciters;
  CP.openReciters = openReciters;
  CP.openDial = function () { if (window.QkHub && window.QkHub.openDial) window.QkHub.openDial(); };
  CP.openPlayer = function () {};
  CP.syncPlayer = function () {};
})();
