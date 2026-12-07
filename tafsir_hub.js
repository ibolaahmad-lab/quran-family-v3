/* QkHub — Tafsir section & morphing corner player per DECISIONS.md (v3_r101).
   - Minimal home: compact top bar + basmala/ayah (2-line clamp + زیاتر) + inline tafsir
   - Single jewel corner player (#qkPl):
       * Tap = Play / Pause active tafsir ayah
       * Drag UP = moves straight up + opens 4 glass medallions on left semicircle
       * Drag DOWN (when open) / Tap outside / Back = folds menu & returns to corner
       * Drag LEFT = glides to screen center + opens curved Arabic-numeral ayah dial
       * Drag on dial = rotates numbers only; Tap number = selects ayah & returns; Drag RIGHT = cancels & returns
       * Playing / Paused satellites: ★ (save ayah+tafsir), ↻ (١×..٥×, ∞), ◂ Prev / Next ▸
   - Unified standalone glass reader for detailed tafsirs (Nami, Ruh al-Ma'ani, Mawahib, Ibn Kathir, Qurtubi)
   - Dedicated PDF.js book reader for Tafsir Nami (3 volumes)
   - Full Android / Browser Back-stack integration (QkL). */
(function () {
  'use strict';

  var moreOpen = { ayah: false, tf: false, key: '' };
  var paintBusy = false, paintAgain = false;

  function once(el, ev, fn) {
    if (!el) return;
    var k = '__w_' + ev;
    if (el[k]) return;
    el[k] = true;
    el.addEventListener(ev, fn);
  }

  /* ---------- i18n (strictly ku / ar / de / en — zero Persian UI strings) ---------- */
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
  function isRTL() { var l = uiLang(); return !(l === 'de' || l === 'en'); }
  function nd(v) {
    var out = String(v == null ? '' : v);
    if (uiLang() === 'de' || uiLang() === 'en') return out;
    var map = ['\u0660','\u0661','\u0662','\u0663','\u0664','\u0665','\u0666','\u0667','\u0668','\u0669'];
    return out.replace(/[0-9]/g, function (d) { return map[+d]; });
  }
  function nda(v) {
    var map = ['\u0660','\u0661','\u0662','\u0663','\u0664','\u0665','\u0666','\u0667','\u0668','\u0669'];
    return String(v == null ? '' : v).replace(/[0-9]/g, function (d) { return map[+d]; });
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function stripHtml(html) {
    return String(html || '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&quot;/g, '"')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .trim();
  }

  /* ---------- Tafsir editions & data model ---------- */
  var DETAIL = { nami: 1, ar_ruh: 1, ar_mawahib: 1, fa_jalalayn: 1, ar_ibnkathir: 1, ar_qurtubi: 1 };
  /* No real text exists for these in any source → honest grey «بەم زووانە», never a substitute text. */
  var SOON_EDS = {};
  /* Internet books. The download ledger below is the single truth for ✓ / ⤓ in every menu. */
  var ALC_EDS = { ar_jalalayn: 'ar.jalalayn', ar_qurtubi: 'ar.qurtubi', fa_khorramdel: 'fa.khorramdel', aburida: 'de.aburida' }; /* alquran.cloud: one request per surah */
  var QC_EDS = { ar_ibnkathir: 14, rebar: 804 }; /* quran.com: one request per ayah */
  var FILE_EDS = { ar_ruh: 1, ar_mawahib: 1, fa_jalalayn: 1 };   /* bundled files, loaded on demand */
  function isBook(id) { return !!(ALC_EDS[id] || QC_EDS[id] || FILE_EDS[id]); }

  var SRC_META = {
    nami: { n: 'تەفسیری نامی', l: 'ku' },
    asan_pukhta: { n: 'تەفسیری ئاسان و پوختە', l: 'ku' },
    rebar: { n: 'تەفسیری ڕێبەر', l: 'ku' },
    ar_muyassar: { n: 'التفسير الميسر', l: 'ar' },
    ar_mawahib: { n: 'مواهب الرحمن', l: 'ar' },
    ar_ruh: { n: 'روح المعاني', l: 'ar' },
    ar_ibnkathir: { n: 'تفسير ابن كثير', l: 'ar' },
    ar_jalalayn: { n: 'تفسير الجلالين', l: 'ar' },
    ar_qurtubi: { n: 'تفسير القرطبي', l: 'ar' },
    fa_khorramdel: { n: 'تفسیر نور (خرمدل)', l: 'fa' },
    fa_jalalayn: { n: 'تفسیر جلالین (فارسی)', l: 'fa' },
    bubenheim: { n: 'Bubenheim & Elyas', l: 'de' },
    zaidan: { n: 'Amir Zaidan', l: 'de' },
    aburida: { n: 'Abu Rida Rassoul', l: 'de' }
  };

  /* ---------- Download ledger + book store (Cache Storage: survives reloads, no localStorage quota) ---------- */
  var LEDGER_KEY = 'quran_v3_tafsir_ledger';
  var BOOK_CACHE = 'quran_v3_tafsir_books_v1';
  var MW_FILE = 'mawahib_tafsir_data.js';
  var JL_FILE = 'tafsir_fa_jalalayn.js';   /* Persian Jalalayn: 6236 ayahs, extracted from the published PDF translation */
  var sizeCache = {};
  function ledger() {
    try { var L = JSON.parse(localStorage.getItem(LEDGER_KEY) || '{}'); return (L && typeof L === 'object' && !Array.isArray(L)) ? L : {}; }
    catch (e) { return {}; }
  }
  function setLedger(id, rec) {
    var L = ledger(); L[id] = rec;
    try { localStorage.setItem(LEDGER_KEY, JSON.stringify(L)); } catch (e) {}
    sizeCache[id] = null;
  }
  function relUrl(p) { return new URL(p, location.href).href; }
  function bookUrl(ed, s) {
    return ed === 'ar_ruh' ? relUrl('tafsir_ruh/' + String(s).padStart(3, '0') + '.json') : relUrl('qk-tfs/' + ed + '/' + s);
  }
  function hasCacheStorage() { return !!(window.caches && caches.open); }
  function cachePut(url, body) {
    if (!hasCacheStorage()) return Promise.resolve(false);
    return caches.open(BOOK_CACHE).then(function (c) {
      return c.put(new Request(url), new Response(body, { headers: { 'Content-Type': 'application/json; charset=utf-8' } }));
    }).then(function () { return true; }).catch(function () { return false; });
  }
  function cacheJson(url) {
    if (!hasCacheStorage()) return Promise.resolve(null);
    return caches.open(BOOK_CACHE).then(function (c) { return c.match(url); })
      .then(function (r) { return r ? r.json() : null; })
      .catch(function () { return null; });
  }
  /* Looks in EVERY cache (the service-worker runtime cache included), ignoring ?v= queries. */
  function cacheAny(url) {
    if (!hasCacheStorage()) return Promise.resolve(null);
    return caches.match(url, { ignoreSearch: true }).catch(function () { return null; });
  }
  /* Per-surah text maps: memory first, then the per-surah keys written by older versions. */
  function mapSync(ed, s) {
    var k = ed + '_' + s;
    if (window.tafsirApiCache && window.tafsirApiCache[k]) return window.tafsirApiCache[k];
    try {
      var raw = localStorage.getItem('qk_tf_cache_' + k);
      if (raw) { var p = JSON.parse(raw); window.tafsirApiCache = window.tafsirApiCache || {}; window.tafsirApiCache[k] = p; return p; }
    } catch (e) {}
    return null;
  }
  function rememberMap(ed, s, m) { window.tafsirApiCache = window.tafsirApiCache || {}; window.tafsirApiCache[ed + '_' + s] = m; return m; }
  function sleep(ms) { return new Promise(function (res) { setTimeout(res, ms); }); }
  /* UTF-8 size of a string (Arabic letters = 2 bytes, Latin = 1) — used for honest MB numbers. */
  function utf8Len(str) { str = String(str || ''); var n = 0; for (var i = 0; i < str.length; i++) n += str.charCodeAt(i) < 0x80 ? 1 : 2; return n; }

  async function alcSurah(ed, s) {
    var r = await fetch('https://api.alquran.cloud/v1/surah/' + s + '/' + ALC_EDS[ed]);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    var j = await r.json();
    if (!j || !j.data || !j.data.ayahs || !j.data.ayahs.length) throw new Error('empty');
    var map = {};
    j.data.ayahs.forEach(function (ay) { map[ay.numberInSurah] = ay.text; });
    return map;
  }
  /* Makes surah `s` of a per-surah book available: memory → Cache Storage → internet. Throws when offline and uncached. */
  async function ensureMap(ed, s) {
    var m = mapSync(ed, s);
    if (m && Object.keys(m).length) return m;
    m = await cacheJson(bookUrl(ed, s));
    if (ALC_EDS[ed] && (!m || !Object.keys(m).length)) {
      m = await alcSurah(ed, s);
      await cachePut(bookUrl(ed, s), JSON.stringify(m));
    }
    return rememberMap(ed, s, m || {});
  }
  /* One ayah of a per-ayah book (quran.com). The text joins the surah map, so it also works offline afterwards. */
  async function qcAyah(ed, s, a) {
    var m = mapSync(ed, s);
    if (!m) m = rememberMap(ed, s, (await cacheJson(bookUrl(ed, s))) || {});
    if (m[a] != null) return m[a];
    var r, tries;
    for (tries = 0; ; tries++) {
      r = await fetch('https://api.quran.com/api/v4/tafsirs/' + QC_EDS[ed] + '/by_ayah/' + s + ':' + a);
      if (r.ok) break;
      if (tries < 3 && (r.status === 429 || r.status >= 500)) { await sleep(2500 * (tries + 1)); continue; }
      throw new Error('HTTP ' + r.status);
    }
    var j = await r.json();
    var t = (j && j.tafsir && j.tafsir.text) || '';
    m[a] = t;
    cachePut(bookUrl(ed, s), JSON.stringify(m));
    return t;
  }
  /* Whole surah of a per-ayah book (3 ayahs in flight; stops at the first network error). */
  async function qcSurah(ed, s, onUnit) {
    var m = mapSync(ed, s);
    if (!m) m = rememberMap(ed, s, (await cacheJson(bookUrl(ed, s))) || {});
    var total = ayahTotal(s), next = 1, stop = false;
    async function worker() {
      while (!stop && next <= total) {
        var a = next++;
        if (m[a] != null) continue;
        await qcAyah(ed, s, a);
        if (onUnit) onUnit();
      }
    }
    try { await Promise.all([worker(), worker(), worker()]); }
    catch (e) { stop = true; throw e; }
  }
  /* Smallest unit that makes the current surah readable (used by the inline «داگرتن» button). */
  async function fetchThis(ed, s) {
    if (ed === 'fa_jalalayn') return !!(await ensureJalalaynData());
    if (ALC_EDS[ed]) { await ensureMap(ed, s); return true; }
    if (QC_EDS[ed]) { await qcSurah(ed, s); return true; }
    if (ed === 'ar_ruh') { if (!(window.loadRuhSurah && await window.loadRuhSurah(s))) throw new Error('offline'); return true; }
    if (ed === 'ar_mawahib') return !!(await ensureMawahibData());
    return false;
  }
  async function downloadEditionSurah(ed, s) { try { return await fetchThis(ed, s); } catch (e) { return false; } }

  /* Downloads a WHOLE book so ✓ becomes true. Progress is written after every surah, so an interrupted
     download simply resumes where it stopped. one book at a time is enforced by the source sheet. */
  async function downloadBook(id, onPct) {
    if (!isBook(id)) return false;
    var rec = ledger()[id] || {};
    if (rec.st === 'ok') { if (onPct) onPct(100); return true; }
    if (!hasCacheStorage()) return false;
    var done = rec.done || 0, bytes = rec.bytes || 0, failed = false, total = 114, units = 0;
    function mark(st) { setLedger(id, { st: st, done: done, total: total, bytes: bytes, at: Date.now() }); }
    function pct() { if (onPct) onPct(Math.min(99, Math.round(units / total * 100))); }
    try {
      if (id === 'ar_mawahib' || id === 'fa_jalalayn') {
        total = 1;
        var furl = relUrl(id === 'ar_mawahib' ? MW_FILE : JL_FILE), fhit = await cacheAny(furl), fcode;
        if (fhit) { fcode = await fhit.text(); if (!(await cacheJson(furl))) await cachePut(furl, fcode); }
        else {
          var fres = await fetch(furl);
          if (!fres.ok) throw new Error('HTTP ' + fres.status);
          fcode = await fres.text();
          await cachePut(furl, fcode);
        }
        if (id === 'ar_mawahib' ? !/MAWAHIB_TAFSIR/.test(fcode) : !/JALALAYN_FA_TAFSIR/.test(fcode)) throw new Error('bad file');
        bytes = utf8Len(fcode);
        done = 114; units = 1;
      } else if (ALC_EDS[id] || id === 'ar_ruh') {
        for (var s = done + 1; s <= 114; s++) {
          if (ALC_EDS[id]) {
            var m = await cacheJson(bookUrl(id, s));
            if (!m || !Object.keys(m).length) { m = await alcSurah(id, s); await cachePut(bookUrl(id, s), JSON.stringify(m)); }
            bytes += utf8Len(JSON.stringify(m));
          } else {
            var url = bookUrl(id, s), hit = await cacheAny(url);
            if (!hit) {
              var res = await fetch(url);
              if (!res.ok) throw new Error('HTTP ' + res.status);
              var txt = await res.text();
              JSON.parse(txt); /* an error page must never be stored as a surah */
              await cachePut(url, txt);
              bytes += utf8Len(txt);
            }
          }
          done = s; units = s; mark('part'); pct();
        }
      } else {
        total = 6236;
        for (var t = 1; t <= done; t++) units += ayahTotal(t);
        for (var s2 = done + 1; s2 <= 114; s2++) {
          await qcSurah(id, s2, function () { units++; pct(); });
          done = s2; mark('part');
          bytes += utf8Len(JSON.stringify(mapSync(id, s2) || {}));
        }
      }
    } catch (e) { failed = true; }
    if (!failed && done >= 114) {
      setLedger(id, { st: 'ok', done: 114, total: total, bytes: bytes, at: Date.now() });
      if (onPct) onPct(100);
      return true;
    }
    mark('part');
    return false;
  }

  /* If the service worker already has the whole of a bundled file-book cached, adopt it (copy into our own
     store, because the service worker purges its cache on every app update). Returns true when a ledger entry changed. */
  async function reconcile() {
    if (!hasCacheStorage()) return false;
    var L = ledger(), changed = false;
    try {
      if (!(L.ar_mawahib && L.ar_mawahib.st === 'ok')) {
        var murl = relUrl(MW_FILE), mhit = await cacheAny(murl);
        if (mhit) {
          var mcode = await mhit.text();
          if (/MAWAHIB_TAFSIR/.test(mcode)) {
            if (!(await cacheJson(murl))) await cachePut(murl, mcode);
            setLedger('ar_mawahib', { st: 'ok', done: 114, total: 1, bytes: utf8Len(mcode), at: Date.now() });
            changed = true;
          }
        }
      }
      L = ledger();
      if (!(L.fa_jalalayn && L.fa_jalalayn.st === 'ok')) {
        var jurl = relUrl(JL_FILE), jhit = await cacheAny(jurl);
        if (jhit) {
          var jcode = await jhit.text();
          if (/JALALAYN_FA_TAFSIR/.test(jcode)) {
            if (!(await cacheJson(jurl))) await cachePut(jurl, jcode);
            setLedger('fa_jalalayn', { st: 'ok', done: 114, total: 1, bytes: utf8Len(jcode), at: Date.now() });
            changed = true;
          }
        }
      }
      L = ledger();
      if (!(L.ar_ruh && L.ar_ruh.st === 'ok')) {
        var all = true, k, u, h;
        for (k = 1; k <= 114 && all; k++) if (!(await cacheAny(bookUrl('ar_ruh', k)))) all = false;
        if (all) {
          var rb = 0;
          for (k = 1; k <= 114; k++) {
            u = bookUrl('ar_ruh', k); h = await cacheAny(u);
            var body = await h.text();
            rb += utf8Len(body);
            if (!(await cacheJson(u))) await cachePut(u, body);
          }
          setLedger('ar_ruh', { st: 'ok', done: 114, total: 114, bytes: rb, at: Date.now() });
          changed = true;
        }
      }
    } catch (e) {}
    return changed;
  }

  function authDb() {
    return (typeof AUTHENTIC_TAFSIR_DB !== 'undefined' && AUTHENTIC_TAFSIR_DB) ? AUTHENTIC_TAFSIR_DB : (window.AUTHENTIC_TAFSIR_DB || null);
  }
  function extDeDb() {
    return (typeof EXTENDED_GERMAN_TAFSIR_DB !== 'undefined' && EXTENDED_GERMAN_TAFSIR_DB) ? EXTENDED_GERMAN_TAFSIR_DB : (window.EXTENDED_GERMAN_TAFSIR_DB || null);
  }
  function ibnKathirDb() {
    return (typeof TAFSIR_IBN_KATHIR !== 'undefined' && TAFSIR_IBN_KATHIR) ? TAFSIR_IBN_KATHIR : (window.TAFSIR_IBN_KATHIR || null);
  }
  function kurdishDb() {
    return (typeof KURDISH_TAFSIR_DATA !== 'undefined' && KURDISH_TAFSIR_DATA) ? KURDISH_TAFSIR_DATA : (window.KURDISH_TAFSIR_DATA || null);
  }

  /* Bundled sources only (their text ships inside the app and is precached by the service worker). */
  function avail(id) {
    switch (id) {
      case 'nami': return !!(window.NAMI_TAFSIR_TEXT || window.MULTILINGUAL_TAFSIR || kurdishDb());
      case 'asan_pukhta': return !!kurdishDb();
      case 'ar_muyassar':
      case 'bubenheim':
      case 'zaidan': return !!authDb();
      default: return false;
    }
  }

  /* ✓ = really on the device (bundled, or the whole book downloaded) · ⤓ = on the internet, not downloaded · soon = no real text exists. */
  /* Bundled books whose data file ships AND is precached by the service worker: ✓ from the start.
     (ar_mawahib's 8 MB data file is deliberately NOT precached — it stays ⤓ until the user downloads it.) */
  var BUNDLED_OK = { fa_jalalayn: 1 };
  function status(id) {
    if (SOON_EDS[id]) return 'soon';
    var rec = ledger()[id];
    if (rec && rec.st === 'ok') return 'ok';
    if (BUNDLED_OK[id]) return 'ok';
    if (isBook(id)) return 'dl';
    return avail(id) ? 'ok' : 'soon';
  }
  function progress(id) {
    var r = ledger()[id];
    return (r && r.total && r.st !== 'ok') ? Math.min(100, Math.round((r.done || 0) / r.total * 100)) : 0;
  }
  window.QkLedger = {
    get: status,
    all: function () {
      var o = {};
      Object.keys(SRC_META).forEach(function (id) { o[id] = status(id); });
      return o;
    }
  };
  /* Real size of the text on this device, in bytes (0 = not downloaded / unknown). No hard-coded numbers. */
  function sizeOf(id) {
    if (sizeCache[id] != null) return sizeCache[id];
    var n = 0;
    try {
      if (id === 'nami') n = utf8Len(JSON.stringify(window.NAMI_TAFSIR_TEXT || {}));
      else if (id === 'asan_pukhta') n = utf8Len(JSON.stringify(kurdishDb() || {}));
      else if (id === 'ar_muyassar') { var D = authDb() || {}; Object.keys(D).forEach(function (k) { n += utf8Len(D[k].m || ''); }); }
      else if (id === 'bubenheim' || id === 'zaidan') {
        var Dz = authDb() || {};
        for (var s = 1; s <= 114; s++) (verses(s) || []).forEach(function (v) {
          n += utf8Len(id === 'bubenheim' ? (v.de || '') : ((Dz[s + ':' + v.num] || {}).z || ''));
        });
      }
      else if (id === 'ar_mawahib') n = window.MAWAHIB_TAFSIR ? utf8Len(JSON.stringify(window.MAWAHIB_TAFSIR)) : 8308246; /* the 8 MB file as shipped */
      else if (id === 'fa_jalalayn') n = window.JALALAYN_FA_TAFSIR ? utf8Len(JSON.stringify(window.JALALAYN_FA_TAFSIR)) : 2774490; /* the 2.8 MB file as shipped */
      else { var r = ledger()[id]; n = (r && r.bytes) || 0; }
    } catch (e) { n = 0; }
    if (n) sizeCache[id] = n;
    return n;
  }

  function st() { window.state = window.state || {}; return window.state; }
  function surah() { return parseInt(st().tafsirSurah, 10) || 1; }
  function ayah() { return parseInt(st().tafsirAyah, 10) || 1; }
  function edition() {
    var e = st().tafsirEdition;
    if (!e) {
      try { e = localStorage.getItem('quran_selected_tafsir'); } catch (err) {}
    }
    if (!e) e = 'nami';
    return e;
  }
  function srcName(id) { return (SRC_META[id] && SRC_META[id].n) || T('تەفسیر', 'Tafsir', 'Tafsir', 'تفسير'); }

  function surahList() { return (typeof ALL_114_SURAHS !== 'undefined') ? ALL_114_SURAHS : (window.ALL_114_SURAHS || []); }
  function surahName(s) {
    var m = null, L = surahList();
    for (var i = 0; i < L.length; i++) if (L[i].id === s) { m = L[i]; break; }
    if (!m) return 'سُورَةُ ' + nda(s);
    return 'سُورَةُ ' + (m.arabic || m.name);
  }
  function verses(s) { return (typeof getVersesForSurah === 'function') ? (getVersesForSurah(s) || []) : []; }
  function verseAt(s, a) {
    var v = verses(s);
    for (var i = 0; i < v.length; i++) if (v[i].num === a) return v[i];
    return v[0] || { num: a, ar: '' };
  }

  /* ---------- Mawahib lazy loader (bundled mawahib_tafsir_data.js, 8 MB) ---------- */
  var mawahibPromise = null;
  function mwEval(code) { try { (0, eval)(String(code)); } catch (e) {} return window.MAWAHIB_TAFSIR || null; }
  function ensureMawahibData() {
    if (window.MAWAHIB_TAFSIR) return Promise.resolve(window.MAWAHIB_TAFSIR);
    if (window.MawahibReaderState && window.MawahibReaderState.data) {
      window.MAWAHIB_TAFSIR = window.MawahibReaderState.data;
      return Promise.resolve(window.MAWAHIB_TAFSIR);
    }
    if (mawahibPromise) return mawahibPromise;
    mawahibPromise = new Promise(function (resolve) {
      var sc = document.createElement('script');
      sc.src = MW_FILE + '?v=v3_r101';
      sc.async = true;
      sc.onload = function () { if (!window.MAWAHIB_TAFSIR) mawahibPromise = null; resolve(window.MAWAHIB_TAFSIR || null); };
      sc.onerror = function () {
        /* Offline: the downloaded copy of the file lives in Cache Storage. */
        cacheAny(relUrl(MW_FILE)).then(function (hit) {
          if (!hit) { mawahibPromise = null; resolve(null); return; }
          return hit.text().then(mwEval).then(function (M) { if (!M) mawahibPromise = null; resolve(M); });
        }).catch(function () { mawahibPromise = null; resolve(null); });
      };
      document.head.appendChild(sc);
    });
    return mawahibPromise;
  }

  /* ---------- Persian Jalalayn lazy loader (bundled tafsir_fa_jalalayn.js, 2.8 MB) ---------- */
  var jalalaynPromise = null;
  function jlEval(code) { try { (0, eval)(String(code)); } catch (e) {} return window.JALALAYN_FA_TAFSIR || null; }
  function ensureJalalaynData() {
    var J = window.JALALAYN_FA_TAFSIR;
    if (J && J.t) return Promise.resolve(J);
    if (jalalaynPromise) return jalalaynPromise;
    jalalaynPromise = new Promise(function (resolve) {
      var sc = document.createElement('script');
      sc.src = JL_FILE + '?v=v3_r101';
      sc.async = true;
      sc.onload = function () { if (!(window.JALALAYN_FA_TAFSIR && window.JALALAYN_FA_TAFSIR.t)) jalalaynPromise = null; resolve(window.JALALAYN_FA_TAFSIR || null); };
      sc.onerror = function () {
        /* Offline: the downloaded copy of the file lives in Cache Storage. */
        cacheAny(relUrl(JL_FILE)).then(function (hit) {
          if (!hit) { jalalaynPromise = null; resolve(null); return; }
          return hit.text().then(jlEval).then(function (R) { if (!R) jalalaynPromise = null; resolve(R); });
        }).catch(function () { jalalaynPromise = null; resolve(null); });
      };
      document.head.appendChild(sc);
    });
    return jalalaynPromise;
  }

  /* Mawahib prints NO ayah numbers in its text (checked across the whole range of Baqarah), so the page of an
     ayah is found by matching the normalised opening words of the ayah inside the quoted ﴿…﴾ text, scanning the
     surah from its first page — across volume boundaries (Baqarah runs from volume 1 into volume 2). */
  var mwNormSurah = 0, mwNormPages = [], mwLast = null;
  function mwPageNorm(vi, pi) {
    var vol = window.MAWAHIB_TAFSIR.volumes[vi], pg = vol && vol.pages[pi];
    if (!pg || !pg.paras) return '';
    if (!mwNormPages[vi]) mwNormPages[vi] = [];
    var c = mwNormPages[vi];
    if (c[pi] == null) c[pi] = normIndex(pg.paras.join(' ')).n;
    return c[pi];
  }
  /* [[volumeIndex, firstPage, lastPage], …] covering surah `s` up to the next indexed surah. */
  function mwRange(s) {
    var M = window.MAWAHIB_TAFSIR, loc = M && M.surahIndex ? M.surahIndex[String(s)] : null;
    if (!loc || !M.volumes) return [];
    var next = null, t;
    for (t = s + 1; t <= 114 && !next; t++) next = M.surahIndex[String(t)] || null;
    var out = [], vi = loc[0] - 1, pi = loc[1];
    while (vi < M.volumes.length && M.volumes[vi] && M.volumes[vi].pages) {
      var last = M.volumes[vi].pages.length - 1;
      if (next && next[0] - 1 === vi) last = next[1];
      out.push([vi, pi, Math.max(pi, Math.min(last, M.volumes[vi].pages.length - 1))]);
      if (next && next[0] - 1 === vi) break;
      vi++; pi = 0;
    }
    return out;
  }
  function mwFind(s, a) {
    var M = window.MAWAHIB_TAFSIR, range = mwRange(s);
    if (!range.length) return null;
    if (mwNormSurah !== s) { mwNormSurah = s; mwNormPages = []; }
    var words = normIndex(noBasm(verseAt(s, a).ar || '')).n.split(' ').filter(Boolean);
    var from = (mwLast && mwLast.s === s && mwLast.a === a - 1) ? mwLast : null, maxN = Math.min(6, words.length);
    var pass, n, r, vi, pi, key;
    /* pass 0 continues from the previous ayah's page; pass 1 searches the whole surah. */
    for (pass = 0; pass < 2; pass++) {
      for (n = maxN; n >= 2; n--) {
        key = words.slice(0, n).join(' ');
        if (key.replace(/ /g, '').length < 6) continue;
        for (r = 0; r < range.length; r++) {
          vi = range[r][0];
          if (pass === 0 && from && vi < from.vol) continue;
          for (pi = range[r][1]; pi <= range[r][2] && pi < M.volumes[vi].pages.length; pi++) {
            if (pass === 0 && from && vi === from.vol && pi < from.idx) continue;
            if (mwPageNorm(vi, pi).indexOf(key) >= 0) return { volIdx: vi, pageIdx: pi };
          }
        }
      }
    }
    return null;
  }
  function resolveMawahibForSurahAyah(s, a) {
    var M = window.MAWAHIB_TAFSIR;
    if (!M || !M.volumes || !M.surahIndex || !M.surahIndex[String(s)]) return null;
    var loc = M.surahIndex[String(s)];
    var found = (a > 1) ? mwFind(s, a) : { volIdx: loc[0] - 1, pageIdx: loc[1] };
    if (!found) found = (mwLast && mwLast.s === s) ? mwLast : { volIdx: loc[0] - 1, pageIdx: loc[1] };
    mwLast = { s: s, a: a, vol: found.volIdx, idx: found.pageIdx };
    var pageObj = M.volumes[found.volIdx] && M.volumes[found.volIdx].pages[found.pageIdx];
    if (!pageObj) return null;
    return {
      vol: found.volIdx + 1,
      volIdx: found.volIdx,
      pageIdx: found.pageIdx,
      page: pageObj.p,
      paras: pageObj.paras || [],
      text: (pageObj.paras || []).join('\n\n')
    };
  }

  /* ---------- Nami & Ruh linked-ayah resolver ---------- */
  function resolveNamiEntry(s, a) {
    var d = (window.NAMI_TAFSIR_TEXT || {})[String(s)] || {};
    var e = d[String(a)];
    var linked = null, guard = 0;
    while (e && !e.t && e.j && guard++ < 8) {
      linked = e.j;
      e = d[String(e.j)];
    }
    var txt = (e && e.t) ? e.t : '';
    if (!txt && window.MULTILINGUAL_TAFSIR && window.MULTILINGUAL_TAFSIR[s + ':' + a]) {
      txt = window.MULTILINGUAL_TAFSIR[s + ':' + a].nami || '';
    }
    if (!txt && kurdishDb() && kurdishDb()[String(s)]) {
      txt = kurdishDb()[String(s)][String(a)] || '';
    }
    return {
      text: txt,
      vol: e && e.v ? e.v : (s <= 9 ? 1 : s <= 28 ? 2 : 3),
      page: e && e.p ? e.p : null,
      linked: linked
    };
  }

  async function resolveRuhEntry(s, a) {
    if (!window.RUH_CACHE || !window.RUH_CACHE[String(s)]) {
      var loaded = false;
      if (typeof window.loadRuhSurah === 'function') {
        try { loaded = !!(await window.loadRuhSurah(s)); } catch (e) {}
      }
      if (!loaded) {
        /* Offline without service-worker control: use the downloaded copy of this surah. */
        var hit = await cacheJson(bookUrl('ar_ruh', s));
        if (hit && typeof hit === 'object') {
          window.RUH_CACHE = window.RUH_CACHE || {};
          window.RUH_CACHE[String(s)] = hit;
        }
      }
    }
    var hasSurah = !!(window.RUH_CACHE || {})[String(s)];
    var r = (window.RUH_CACHE || {})[String(s)] || {};
    var orig = r[String(a)];
    var e = orig, linked = null, guard = 0;
    while (e && !e.t && e.j && guard++ < 8) {
      linked = e.j;
      e = r[String(e.j)];
    }
    var txt = (e && e.t) ? e.t : '';
    if (!txt && typeof window.ruhResolveText === 'function') {
      try { txt = window.ruhResolveText(s, a) || ''; } catch (err) {}
    }
    return {
      text: txt,
      vol: (orig && orig.v) || (e && e.v) || null,
      page: (orig && orig.p) || (e && e.p) || null,
      linked: linked,
      /* no surah file at all = needs the internet; a loaded surah without this ayah = simply no text */
      offline: !hasSurah
    };
  }

  /* ---------- Simple & Detailed Tafsir Fetchers ---------- */
  /* ---------- Shared messages & small helpers ---------- */
  var MSG = {
    missing: function () { return T('ئەم تەفسیرە بۆ ئەم سورەتە لە سەرچاوەکەیدا نییە.', 'Diese Sure ist in der Quelle dieses Tafsirs nicht enthalten.', 'This surah is not included in the source of this tafsir.', 'هذه السورة غير موجودة في مصدر هذا التفسير.'); },
    offline: function () { return T('دەقی ئەم سورەتە پێویستی بە ئینتەرنێتە — یەکجار دابیگرە بۆ خوێندنەوەی ئۆفلاین.', 'Für diese Sure ist einmal Internet nötig – einmal laden, dann offline lesbar.', 'This surah needs the internet once – download it to read offline.', 'يلزم الإنترنت مرة واحدة لهذه السورة – نزّلها لتقرأها دون اتصال.'); },
    noText: function () { return T('دەق بۆ ئەم ئایەتە نییە.', 'Kein Text für diesen Vers.', 'No text for this ayah.', 'لا يوجد نص لهذه الآية.'); },
    net: function () { return T('پەیوەندی ئینتەرنێت پێویستە', 'Internetverbindung nötig', 'Internet connection needed', 'يلزم الاتصال بالإنترنت'); }
  };
  function openSheet() { if (typeof window.openTafsirSourcePickerModal === 'function') window.openTafsirSourcePickerModal(); }
  /* A preview cut inside a [[footnote]] would show a raw «[[» — close it again. */
  function clipFoot(t) { var o = (t.match(/\[\[/g) || []).length, c = (t.match(/\]\]/g) || []).length; return o > c ? t + ']]' : t; }
  function germanItem(s, a) {
    var list = (window.AUTHENTIC_GERMAN_TAFSIR_DATA || {})[String(s)] || [];
    for (var i = 0; i < list.length; i++) {
      var it = list[i], num = it.num != null ? it.num : (it.a != null ? it.a : i + 1);
      if (num === a) return it;
    }
    return null;
  }

  /* ---------- Simple & Detailed Tafsir Fetchers ----------
     Every edition serves its OWN text. There is no fallback to another author's wording: when the real text
     is not on the device, the page says so (see MSG.offline). */
  async function simpleText(id, s, a) {
    try {
      if (id === 'asan_pukhta') { var K = kurdishDb() || {}; return (K[String(s)] && K[String(s)][String(a)]) || null; }
      if (id === 'ar_muyassar') { var D = authDb() || {}; var e = D[s + ':' + a]; return e ? (e.m || null) : null; }
      if (id === 'bubenheim' || id === 'zaidan') {
        var vObj = verseAt(s, a), D2 = authDb() || {}, e2 = D2[s + ':' + a] || {}, g = germanItem(s, a);
        /* The verse field `de` is the Bubenheim & Elyas translation itself (checked against api.alquran.cloud de.bubenheim). */
        if (id === 'bubenheim') return vObj.bubenheim || (g && g.bubenheim) || vObj.de || null;
        return e2.z || vObj.zaidan || (g && g.zaidan) || null;
      }
      if (id === 'aburida') {
        try { var am = await ensureMap('aburida', s); if (am && am[a]) return stripHtml(am[a]); } catch (err) {}
        var vA = verseAt(s, a), gA = germanItem(s, a);
        return vA.aburida || (gA && gA.aburida) || null; /* the bundled excerpts only */
      }
      if (ALC_EDS[id]) { var m = await ensureMap(id, s); return (m && m[a] != null) ? stripHtml(m[a]) : null; }
      if (QC_EDS[id]) {
        var t = stripHtml(await qcAyah(id, s, a));
        if (id === 'rebar') t = t.replace(/\u00AC/g, ''); /* «¬» is an OCR artefact of the source */
        return t || null;
      }
    } catch (e2) {}
    return null;
  }

  async function detailEntry(id, s, a) {
    if (id === 'nami') {
      return resolveNamiEntry(s, a);
    }
    if (id === 'ar_ruh') {
      return await resolveRuhEntry(s, a);
    }
    if (id === 'ar_mawahib') {
      var M = await ensureMawahibData();
      if (!M) return { text: '', vol: null, page: null, offline: true };
      var mw = resolveMawahibForSurahAyah(s, a);
      if (!mw) return { text: '', vol: null, page: null, missing: true };
      return { text: mw.text, vol: mw.vol, page: mw.page, paras: mw.paras, mw: mw };
    }
    if (id === 'fa_jalalayn') {
      var JL = await ensureJalalaynData();
      if (!JL || !JL.t) return { text: '', vol: null, page: null, offline: true };
      var jt = JL.t[s + ':' + a];
      return jt != null ? { text: jt, vol: null, page: null } : { text: '', vol: null, page: null, missing: true };
    }
    if (QC_EDS[id] || ALC_EDS[id]) {
      var txt = '';
      try {
        if (QC_EDS[id]) { var raw = await qcAyah(id, s, a); txt = raw ? stripHtml(raw) : ''; }
        else { var qMap = await ensureMap(id, s); txt = (qMap && qMap[a]) ? stripHtml(qMap[a]) : ''; }
      } catch (e) { return { text: '', vol: null, page: null, offline: true }; }
      return { text: txt, vol: null, page: null };
    }
    return { text: '', vol: null, page: null };
  }

  async function detailPreview(id, s, a) {
    var ent = await detailEntry(id, s, a);
    return ent ? (ent.text || '') : '';
  }

  /* ---------- Font preferences ---------- */
  var FONT_KEY = 'quran_v3_font_prefs';
  function fontPref() { try { return JSON.parse(localStorage.getItem(FONT_KEY) || '{}'); } catch (e) { return {}; } }
  function saveFont(p) { try { localStorage.setItem(FONT_KEY, JSON.stringify(p)); } catch (e) {} applyFont(p); }

  var FONT_LANGS = [
    { id: 'ar', tab: function () { return T('عەرەبی', 'Arabisch', 'Arabic', 'العربية'); }, sample: 'ٱلرَّحْمَٰنِ' },
    { id: 'ku', tab: function () { return T('کوردی', 'Kurdisch', 'Kurdish', 'الكردية'); }, sample: 'ڕەحمان' },
    { id: 'fa', tab: function () { return T('فارسی', 'Persisch', 'Persian', 'الفارسية'); }, sample: 'رحمان' },
    { id: 'de', tab: function () { return T('ئەڵمانی', 'Deutsch', 'German', 'الألمانية'); }, sample: 'Barmherzig' }
  ];
  var FONT_LIB = {
    ar: [
      { n: 'Amiri Quran', f: '"Amiri Quran","Scheherazade New",serif' },
      { n: function () { return T('نەسخی عوسمان تەها', 'Naskh Uthman Taha', 'Naskh Uthman Taha', 'نسخ عثمان طه'); }, f: '"KFGQPC Uthman Taha Naskh","Noto Naskh Arabic","Amiri",serif' },
      { n: 'Noto Naskh', f: '"Noto Naskh Arabic","Amiri",serif' },
      { n: 'Reem Kufi', f: '"Reem Kufi","Noto Kufi Arabic",sans-serif' }
    ],
    ku: [
      { n: 'Harmattan', f: '"Harmattan","Noto Naskh Arabic",sans-serif' },
      { n: function () { return T('ڕابەر', 'Rabar', 'Rabar', 'رابار'); }, f: '"Kurdish Font","Harmattan","Noto Naskh Arabic",sans-serif' },
      { n: function () { return T('کوفی کوردی', 'Kurdisch Kufi', 'Kurdish Kufi', 'كوفي كردي'); }, f: '"Noto Kufi Arabic","Harmattan",sans-serif' },
      { n: 'Noto Naskh', f: '"Noto Naskh Arabic","Amiri",serif' }
    ],
    fa: [
      { n: 'Vazirmatn', f: '"Vazirmatn","Noto Naskh Arabic",sans-serif' },
      { n: 'Estedad', f: '"Estedad","Vazirmatn",sans-serif' },
      { n: function () { return T('نەستەعلیق', 'Nastaliq', 'Nastaliq', 'نستعليق'); }, f: '"Noto Nastaliq Urdu","Amiri",serif' },
      { n: 'Noto Naskh', f: '"Noto Naskh Arabic","Amiri",serif' }
    ],
    de: [
      { n: 'Inter', f: '"Inter","Segoe UI",sans-serif' },
      { n: 'Playfair Display', f: '"Playfair Display",Georgia,serif' },
      { n: 'Cormorant', f: '"Cormorant",Georgia,serif' },
      { n: 'Merriweather', f: '"Merriweather",Georgia,serif' }
    ]
  };
  function faceOf(p) {
    var l = p.fl || 'ar';
    var list = FONT_LIB[l] || FONT_LIB.ar;
    var idx = parseInt(p.fi, 10); if (isNaN(idx)) idx = 0;
    return (list[idx] || list[0]).f;
  }
  var DEF_FONT = { size: 16, lh: 190, w: 400, fl: 'ar', fi: 0 };
  function applyFont(p) {
    p = p || fontPref();
    for (var k in DEF_FONT) if (p[k] == null) p[k] = DEF_FONT[k];
    var face = faceOf(p);
    document.querySelectorAll('.qkHub,.qkReaderBody,.qkRbody').forEach(function (el) {
      el.style.setProperty('--qkf-size', p.size + 'px');
      el.style.setProperty('--qkf-face', face);
      el.style.setProperty('--qkf-lh', String(p.lh / 100));
      el.style.setProperty('--qkf-w', String(p.w || 400));
    });
  }

  /* ---------- ⭐ Saved Memory (Ayah + Tafsir, tagged 'tafsir') ---------- */
  var MEM_KEY = 'quran_v3_memory_v1';
  function memList() { try { return JSON.parse(localStorage.getItem(MEM_KEY) || '[]'); } catch (e) { return []; } }
  function isSavedNow(s, a, src) {
    var key = s + ':' + a + ':' + (src || 'none');
    var L = memList();
    for (var i = 0; i < L.length; i++) if (L[i].k === key) return true;
    return false;
  }
  function memSave(L) { try { localStorage.setItem(MEM_KEY, JSON.stringify(L)); } catch (e) {} refreshMemory(); syncStarState(); }
  function memTag() {
    return {
      tarteel: T('🎙️ خوێندنەوەی زیرەک', '🎙️ Rezitation', '🎙️ Recitation', '🎙️ التلاوة الذكية'),
      tafsir: T('📗 تەفسیرەکان', '📗 Tafsire', '📗 Tafsirs', '📗 التفاسير'),
      qari: T('🔊 قاری', '🔊 Rezitator', '🔊 Reciter', '🔊 القارئ'),
      ayah: T('📖 ئایەت', '📖 Vers', '📖 Ayah', '📖 الآية')
    };
  }
  function addMemory(s, a, src, customTag, pageNum) {
    var tag = customTag || (src === 'tarteel' ? 'tarteel' : 'tafsir');
    var L = memList(), key = s + ':' + a + ':' + (src || 'none');
    for (var i = 0; i < L.length; i++) {
      if (L[i].k === key) {
        L.splice(i, 1);
        memSave(L);
        toast(T('★ لە پاشەکەوت لابرا', '★ Aus Gespeichertem entfernt', '★ Removed from saved', '★ أُزيل من المحفوظات'));
        return false;
      }
    }
    var item = { k: key, s: s, a: a, src: src || 'none', tag: tag, t: Date.now() };
    if (pageNum) item.p = pageNum;
    L.unshift(item);
    memSave(L);
    if (tag === 'tarteel') {
      toast(T('★ شوێنی خوێندنەوە پاشەکەوت کرا', '★ Rezitationsstelle gespeichert', '★ Recitation spot saved', '★ تم حفظ موضع التلاوة'));
    } else {
      toast(T('★ ئایەت و تەفسیر پاشەکەوت کرا', '★ Vers & Tafsir gespeichert', '★ Ayah & tafsir saved', '★ تم حفظ الآية والتفسير'));
    }
    return true;
  }
  function syncStarState() {
    var starBtn = document.getElementById('qkStar');
    if (starBtn) {
      var saved = isSavedNow(surah(), ayah(), edition());
      starBtn.classList.toggle('saved', saved);
      starBtn.textContent = saved ? '★' : '☆';
    }
    var tStar = document.getElementById('tarteelStarBtn');
    if (tStar && window.tarteelState) {
      var ts = window.tarteelState.surah || 1;
      var ta = window.tarteelState.targetAyah || 1;
      var tSaved = isSavedNow(ts, ta, 'tarteel');
      tStar.classList.toggle('starred', tSaved);
      var ico = tStar.querySelector('i');
      if (ico) {
        ico.className = tSaved ? 'fa-solid fa-star' : 'fa-regular fa-star';
        ico.style.color = tSaved ? '#facc15' : '';
      }
    }
  }
  function refreshMemory() {
    var n = memList().length;
    document.querySelectorAll('.qkTb.mem .bd').forEach(function (b) { b.textContent = nd(n); });
    var box = document.getElementById('qkMemBox');
    if (box && window.__qkMemRender) window.__qkMemRender(box);
  }
  function isTarteelPaneVisible() {
    var p = document.getElementById('paneMicTest');
    if (!p) return false;
    var r = p.getBoundingClientRect();
    return r.height > 0 && window.getComputedStyle(p).display !== 'none';
  }
  function openMemory(modeCtx) {
    var fromTarteel = (modeCtx === 'tarteel') || isTarteelPaneVisible();
    var old = document.getElementById('qkMemOv'); if (old) QkL.close(old);
    var ov = document.createElement('div');
    ov.className = 'qkScrim' + (isRTL() ? '' : ' ltr'); ov.id = 'qkMemOv';
    var quickBarHtml = fromTarteel ? '<div id="qkMemCurWrap" style="margin:2px 0 8px"></div>' : '';
    ov.innerHTML = '<div class="qkCard"><div class="qkHd"><b>⭐ ' + esc(T('پاشەکەوتەکان', 'Gespeichert', 'Saved', 'المحفوظات')) + '</b><button type="button" class="qkX" id="qkMemX">✕</button></div>'
      + quickBarHtml
      + '<div class="qkSearch"><span>🔍</span><input id="qkMemQ" type="search" placeholder="' + esc(T('گەڕان لە پاشەکەوتەکاندا…', 'In Gespeichertem suchen…', 'Search saved…', 'البحث في المحفوظات…')) + '"></div>'
      + '<div class="qkList" id="qkMemBox" style="max-height:52vh"></div>'
      + '<button type="button" class="qkBack" id="qkMemBack">‹ ' + esc(T('گەڕانەوە', 'Zurück', 'Back', 'رجوع')) + '</button></div>';
    document.body.appendChild(ov);
    QkL.push(ov, function () { ov.remove(); });
    function renderCurBar() {
      var wrap = ov.querySelector('#qkMemCurWrap');
      if (!wrap || !window.tarteelState) return;
      var ts = window.tarteelState.surah || 1;
      var ta = window.tarteelState.targetAyah || 1;
      var tp = window.tarteelState.page || 1;
      var saved = isSavedNow(ts, ta, 'tarteel');
      var locLbl = surahName(ts) + ' · ' + T('ئایەت', 'Vers', 'Ayah', 'الآية') + ' ' + nda(ta) + ' (' + T('ل ', 'S. ', 'p. ', 'ص ') + nd(tp) + ')';
      var actTxt = saved
        ? ('★ ' + T('پاشەکەوت کراوە — لێبدە بۆ لابردن', 'Gespeichert — Tippen zum Entfernen', 'Saved — Tap to remove', 'محفوظ — اضغط للإزالة'))
        : ('☆ ' + T('پاشەکەوتکردنی ئەم شوێنە', 'aktuelle Stelle speichern', 'Save current spot', 'حفظ هذا الموضع'));
      wrap.innerHTML = '<button type="button" id="qkMemToggleCurBtn" style="width:100%;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 13px;border-radius:13px;cursor:pointer;font-family:inherit;text-align:start;border:1px solid ' + (saved ? 'rgba(250,204,21,.55)' : 'rgba(52,211,153,.45)') + ';background:' + (saved ? 'linear-gradient(135deg,rgba(250,204,21,.2),rgba(16,64,48,.5))' : 'linear-gradient(135deg,rgba(16,185,129,.22),rgba(8,42,32,.65))') + ';color:#f8fafc;">'
        + '<span style="display:flex;flex-direction:column;gap:2px;min-width:0;">'
        +   '<b style="font-size:.8rem;color:' + (saved ? '#fde047' : '#6ee7b7') + ';">' + esc(actTxt) + '</b>'
        +   '<small style="font-size:.72rem;color:#cbd5e1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc(locLbl) + '</small>'
        + '</span>'
        + '<span style="font-size:1.1rem;color:' + (saved ? '#facc15' : '#6ee7b7') + ';flex-shrink:0;">' + (saved ? '★' : '＋') + '</span>'
        + '</button>';
      var btn = wrap.querySelector('#qkMemToggleCurBtn');
      if (btn) btn.addEventListener('click', function () {
        addMemory(ts, ta, 'tarteel', 'tarteel', tp);
        renderCurBar();
        render(ov.querySelector('#qkMemBox'));
      });
    }
    function itemMetaLabel(it) {
      if (it.tag === 'tarteel' || it.src === 'tarteel') {
        return T('خوێندنەوەی زیرەک', 'Rezitation', 'Recitation', 'التلاوة الذكية') + (it.p ? (' · ' + T('ل ', 'S. ', 'p. ', 'ص ') + nd(it.p)) : '');
      }
      return srcName(it.src);
    }
    function render(box) {
      renderCurBar();
      var q = ((document.getElementById('qkMemQ') || {}).value || '').trim();
      var tags = memTag(), L = memList();
      var groups = {};
      L.forEach(function (it) {
        var nm = surahName(it.s) || '', txt = (nm + ' ' + nda(it.a) + ' ' + itemMetaLabel(it));
        if (q && txt.indexOf(q) < 0 && normAr(txt).indexOf(normAr(q)) < 0) return;
        (groups[it.tag || 'tafsir'] = groups[it.tag || 'tafsir'] || []).push(it);
      });
      var html = '';
      Object.keys(tags).forEach(function (k) {
        if (!groups[k] || !groups[k].length) return;
        html += '<div class="qkMemTag">' + esc(tags[k]) + ' · ' + nd(groups[k].length) + '</div>';
        groups[k].forEach(function (it) {
          html += '<div class="qkMemRow" data-s="' + it.s + '" data-a="' + it.a + '" data-src="' + esc(it.src || 'nami') + '" data-tag="' + esc(it.tag || 'tafsir') + '">'
            + '<div class="a">' + nda(it.s) + '</div>'
            + '<div class="t">' + esc(surahName(it.s)) + ' · ' + esc(T('ئایەت', 'Vers', 'Ayah', 'الآية')) + ' ' + nda(it.a)
            + '<span>' + esc(T('پاشەکەوت لە', 'Gespeichert mit', 'Saved with', 'محفوظ في')) + ': ' + esc(itemMetaLabel(it)) + '</span></div>'
            + '<button type="button" class="x" data-k="' + esc(it.k) + '" aria-label="Delete">✕</button></div>';
        });
      });
      if (!html) html = '<div class="qkShint">' + esc(T('هیچ پاشەکەوتێک نییە', 'Nichts gespeichert', 'Nothing saved', 'لا شيء محفوظ')) + '</div>';
      box.innerHTML = html;
      box.querySelectorAll('.qkMemRow').forEach(function (row) {
        row.addEventListener('click', function (ev) {
          if (ev.target.closest && ev.target.closest('.x')) return;
          var ns = parseInt(row.getAttribute('data-s'), 10) || 1;
          var na = parseInt(row.getAttribute('data-a'), 10) || 1;
          var nsrc = row.getAttribute('data-src') || 'nami';
          var ntag = row.getAttribute('data-tag') || 'tafsir';
          if (fromTarteel || ntag === 'tarteel' || nsrc === 'tarteel') {
            QkL.close(ov);
            if (!isTarteelPaneVisible() && typeof window.switchMainTab === 'function') {
              window.switchMainTab('micTest');
            }
            if (typeof window.jumpTarteelToSurahAyah === 'function') {
              window.jumpTarteelToSurahAyah(ns, na);
            }
            return;
          }
          st().tafsirSurah = ns;
          st().tafsirAyah = na;
          st().qkBasmala = (na === 1);
          if (nsrc && nsrc !== 'none') {
            st().tafsirEdition = nsrc;
            try { localStorage.setItem('quran_selected_tafsir', nsrc); } catch (e) {}
          }
          QkL.close(ov);
          paint(); sync();
        });
      });
      box.querySelectorAll('.x').forEach(function (x) {
        x.addEventListener('click', function (ev) {
          ev.stopPropagation();
          memSave(memList().filter(function (it) { return it.k !== x.getAttribute('data-k'); }));
          render(box);
        });
      });
    }
    window.__qkMemRender = render;
    render(ov.querySelector('#qkMemBox'));
    ov.querySelector('#qkMemQ').addEventListener('input', function () { render(ov.querySelector('#qkMemBox')); });
    ov.querySelector('#qkMemX').addEventListener('click', function () { QkL.close(ov); });
    ov.querySelector('#qkMemBack').addEventListener('click', function () { QkL.close(ov); });
    ov.addEventListener('click', function (ev) { if (ev.target === ov) QkL.close(ov); });
    refreshMemory();
  }

  function toast(msg) { if (typeof window.showToast === 'function') { try { window.showToast(msg); } catch (e) {} } }

  /* ---------- Layer Stack (Back navigation) ---------- */
  var stack = [];
  var skipPop = 0;
  var reuseHistorySlot = false;
  var popHandledTick = false;
  var QkL = window.QkL = {
    push: function (node, closeFn) {
      var idx = stack.indexOf(node);
      if (idx >= 0) stack.splice(idx, 1);
      node.__qkClose = closeFn || function () { if (node && node.remove) node.remove(); };
      stack.push(node);
      if (reuseHistorySlot) {
        reuseHistorySlot = false;
        return;
      }
      var doPush = function () { try { history.pushState({ qkLayer: stack.length }, ''); } catch (e) {} };
      if (skipPop > 0) setTimeout(doPush, 80);
      else doPush();
    },
    closeTop: function (popHistory) {
      var n = stack.pop();
      if (!n) return false;
      try { n.__qkClose(); } catch (e) { if (n && n.remove) n.remove(); }
      if (popHistory) { skipPop++; try { history.back(); } catch (e) {} }
      return true;
    },
    close: function (node) {
      var i = stack.indexOf(node);
      if (i < 0) return;
      stack.splice(i, 1);
      try { node.__qkClose(); } catch (e) { if (node && node.remove) node.remove(); }
      skipPop++;
      try { history.back(); } catch (e) {}
    },
    replaceStickyBeforeOpen: function (node) {
      var i = stack.indexOf(node);
      if (i >= 0) {
        stack.splice(i, 1);
        reuseHistorySlot = true;
      }
    },
    depth: function () { return stack.length; }
  };
  /* System Back (Android / browser): when this runs the history has ALREADY moved back one entry, so a layer
     is only removed from the stack — never history.back() again (that second back used to throw the user out
     of the whole app). The app's own popstate listener is registered earlier and calls handleAppBackNavigation
     first; both paths cooperate through popHandledTick. */
  window.addEventListener('popstate', function (ev) {
    if (skipPop > 0) {
      skipPop--;
      popHandledTick = true;
      setTimeout(function () { popHandledTick = false; }, 0);
      if (ev && ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      return;
    }
    if (popHandledTick) { /* already closed by handleAppBackNavigation during this same event */
      if (ev && ev.stopImmediatePropagation) ev.stopImmediatePropagation();
      return;
    }
    if (stack.length > 0) {
      QkL.closeTop(false);
      popHandledTick = true;
      setTimeout(function () { popHandledTick = false; }, 0);
      if (ev && ev.stopImmediatePropagation) ev.stopImmediatePropagation();
    }
  }, true);

  /* ---------- CSS ---------- */
  var CSS = [
    '.qkHub{direction:inherit;padding:18px 6px 240px;position:relative}',
    '.qkHub.ltr{direction:ltr}',
    '.qkHub:before{content:"";position:absolute;left:50%;top:-60px;width:min(620px,130%);height:360px;transform:translateX(-50%);background:radial-gradient(58% 58% at 50% 42%,rgba(212,175,55,.14),rgba(212,175,55,0) 72%);pointer-events:none}',

    /* ---- Top bar ---- */
    '.qkTop{display:flex;align-items:center;gap:5px;margin:0 2px 14px;position:relative;z-index:2;flex-wrap:nowrap}',
    '.qkTb{display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:6px 9px;border-radius:11px;font-size:.7rem;font-weight:800;line-height:18px;color:#dfefff;background:rgba(255,255,255,.09);border:1px solid rgba(165,215,255,.26);cursor:pointer;font-family:inherit;flex-shrink:0;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:background .15s,border-color .15s}',
    '.qkTb:hover{background:rgba(140,205,255,.18)}',
    '.qkTb.back{padding:6px 10px;color:#f8e7b8;border-color:rgba(255,204,110,.32);background:rgba(255,204,110,.1)}',
    '.qkTb.ctx{flex:0 1 auto;min-width:0;justify-content:flex-start;font-size:.7rem;color:#eaf6ff;background:rgba(126,182,235,.13);border-color:rgba(165,215,255,.32);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.qkTb.ctx span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.qkTb.ctx i{font-style:normal;color:#ffd98a}',
    '.qkTb.mem{background:rgba(255,204,110,.16);border-color:rgba(255,204,110,.42);color:#ffd98a;box-shadow:0 0 16px rgba(255,190,70,.16)}',
    '.qkTb .bd{background:rgba(255,204,110,.3);color:#ffe6b0;border-radius:20px;padding:0 5px;font-size:.58rem;line-height:16px}',
    '.qkGapT{flex:1 1 2px;min-width:2px}',

    /* ---- Ayah & Basmala (unframed, clean, 2-line clamp + زیاتر) ---- */
    '.qkAyah{direction:rtl;text-align:center;font-family:var(--qkf-face,"KFGQPC Uthman Taha Naskh","Amiri","Scheherazade New",serif);font-size:calc(var(--qkf-size,16px) * 1.36);line-height:var(--qkf-lh,1.9);font-weight:var(--qkf-w,600);color:#f7e7bd;text-shadow:0 0 22px rgba(255,204,110,.14),0 2px 8px rgba(0,0,0,.5);margin:0 6px;transition:font-size .2s ease,font-family .2s ease,line-height .2s ease}',
    '.qkBasm{direction:rtl;text-align:center;font-family:"Amiri Quran","Scheherazade New",serif;font-size:calc(var(--qkf-size,16px) * 1.04);color:#ffe0a2;opacity:.92;margin:0 0 6px;text-shadow:0 0 16px rgba(255,204,110,.16)}',
    '.qkClamp{overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}',
    '.qkClamp:not([data-open="1"]) p{margin:0 0 .15em}',
    '.qkClamp[data-open="1"]{display:block;-webkit-line-clamp:unset;max-height:none;overflow:visible}',
    '.qkMore{display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:2px 11px;margin-top:4px;border-radius:999px;cursor:pointer;font-size:.6rem;font-weight:800;color:#ffd98a;background:rgba(255,204,110,.12);border:1px solid rgba(255,204,110,.3);font-family:inherit;white-space:nowrap;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:background .16s,color .16s}',
    '.qkMore:hover{background:rgba(255,204,110,.22)}',
    '.qkMore[data-open="1"]{color:#fff1d2;background:rgba(255,204,110,.2)}',
    '.qkMoreC{text-align:center;min-height:0}',

    /* ---- Divider ---- */
    '.qkDiv{display:flex;align-items:center;justify-content:center;gap:11px;margin:14px 8px 12px;pointer-events:none}',
    '.qkDiv i{height:1px;flex:1;max-width:112px;background:linear-gradient(90deg,transparent,rgba(212,175,55,.6))}',
    '.qkDiv b{color:#d9b45e;font-size:.78rem;opacity:.85}',

    /* ---- Tafsir Body ---- */
    '.qkTfHead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 8px 8px;flex-wrap:wrap}',
    '.qkTfBadge{display:inline-flex;align-items:center;gap:6px;font-size:.7rem;font-weight:800;color:#bae6fd;background:rgba(56,189,248,.12);border:1px solid rgba(125,211,252,.28);border-radius:999px;padding:3px 10px;cursor:pointer;font-family:inherit}',
    '.qkTfCite{font-size:.65rem;color:#fcd34d;background:rgba(251,191,36,.12);border:1px solid rgba(251,191,36,.28);border-radius:999px;padding:2px 9px}',
    '.qkTf{direction:rtl;font-weight:var(--qkf-w,400);font-family:var(--qkf-face,"KFGQPC Uthman Taha Naskh","Amiri","Scheherazade New",serif);font-size:var(--qkf-size,16px);line-height:var(--qkf-lh,1.9);text-align:justify;color:#d5e1ee;white-space:pre-line;margin:0 8px;transition:font-family .2s ease,font-size .2s ease,line-height .2s ease}',
    '.qkTf.ltr{direction:ltr;text-align:left}',
    '.qkTf p{margin:0 0 .82em}',
    '.qkNote{margin:11px 8px 0;font-size:.78rem;color:#b2c5d8;background:rgba(148,163,184,.08);border:1px dashed rgba(212,175,55,.32);border-radius:14px;padding:12px 14px;line-height:1.95;text-align:center}',
    '.qkExp{display:inline-flex;align-items:center;gap:6px;margin:10px 4px 0;font-size:.74rem;font-weight:800;color:#ffe09a;background:rgba(255,204,110,.12);border:1px solid rgba(255,204,110,.34);padding:6px 14px;border-radius:999px;cursor:pointer;font-family:inherit;transition:background .15s}',
    '.qkExp:hover{background:rgba(255,204,110,.22)}',

    /* ---- Glass Sheets & Modals ---- */
    '.qkScrim{position:fixed;inset:0;z-index:13800;background:rgba(3,7,13,.74);backdrop-filter:blur(8px) saturate(118%);-webkit-backdrop-filter:blur(8px) saturate(118%);display:flex;align-items:flex-end;justify-content:center;padding-top:12px;box-sizing:border-box;direction:rtl}',
    '.qkScrim.ltr{direction:ltr}',
    '.qkCard{width:100%;max-width:520px;background:rgba(126,182,235,.13);backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);border:1px solid rgba(165,215,255,.32);border-radius:22px 22px 0 0;box-shadow:0 -14px 50px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.3);max-height:calc(100vh - 20px);display:flex;flex-direction:column;overflow:hidden}',
    '.qkHd{display:flex;align-items:center;gap:8px;padding:12px 13px 8px}',
    '.qkHd b{flex:1;min-width:0;font-size:.92rem;color:#eaf6ff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:900;display:flex;align-items:center;gap:7px}',
    '.qkHd svg{width:24px;height:24px;flex:none}',
    '.qkTb svg{width:19px;height:19px;flex:none}',
    '.qkX{width:30px;height:30px;border-radius:10px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.12);color:#cfe4f7;cursor:pointer;font-size:.76rem;font-family:inherit;flex:0 0 auto}',
    '.qkBack{margin:8px 12px 13px;min-height:44px;border-radius:13px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.08);color:#e2e8f0;font-family:inherit;font-size:.82rem;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px}',
    '.qkSearch{display:flex;align-items:center;gap:8px;margin:6px 12px;background:rgba(255,255,255,.1);border:1px solid rgba(165,215,255,.3);border-radius:12px;padding:9px 12px}',
    '.qkSearch input{flex:1;min-width:0;background:transparent;border:0;outline:none;color:#e8f2fb;font-family:inherit;font-size:.8rem}',
    '.qkSearch input::placeholder{color:#8fb4d6}',
    '.qkTabs{display:flex;gap:5px;padding:8px 12px 4px}',
    '.qkTab{flex:1;text-align:center;font-size:.72rem;font-weight:800;padding:7px 4px;border-radius:11px;color:#cbe4f8;background:rgba(255,255,255,.09);border:1px solid rgba(165,215,255,.22);cursor:pointer;font-family:inherit;touch-action:manipulation}',
    '.qkTab.on{background:rgba(140,205,255,.32);border-color:rgba(165,215,255,.62);color:#fff;box-shadow:0 0 13px rgba(110,190,255,.3)}',
    '.qkList{padding:8px 12px 12px;overflow:auto;-webkit-overflow-scrolling:touch}',
    '.qkSrow{width:100%;display:flex;align-items:center;gap:10px;padding:9px 11px;margin-bottom:6px;border-radius:13px;background:rgba(255,255,255,.08);border:1px solid rgba(165,215,255,.2);text-align:start;font-family:inherit;color:#e6eef7;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent;transition:background .14s,border-color .14s}',
    '.qkSrow:hover{background:rgba(140,205,255,.2)}',
    '.qkSrow.on{background:rgba(140,205,255,.3);border-color:rgba(165,215,255,.66)}',
    '.qkAya{display:block;font-family:"Amiri",serif;font-size:.86rem;line-height:1.9;color:#e2d3ae;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.qkSnum{width:31px;height:31px;flex:0 0 auto;border-radius:10px;display:grid;place-items:center;font-size:.72rem;font-weight:900;background:rgba(255,204,110,.16);color:#ffd98a}',
    '.qkSmain{flex:1;min-width:0}',
    '.qkSmain b{display:block;font-family:"Amiri","Scheherazade New","KFGQPC Uthman Taha Naskh",serif;font-size:1.02rem;line-height:1.72;color:#f2dcb0;font-weight:700}',
    '.qkSmain span{display:block;font-family:inherit;font-size:.62rem;color:#8fb4d6;line-height:1.65}',
    '.qkSdl{width:27px;height:27px;flex:0 0 auto;border-radius:9px;display:grid;place-items:center;font-size:.72rem}',
    '.qkSdl.ok{background:rgba(52,211,153,.22);border:1px solid rgba(52,211,153,.5);color:#7ef0b8}',
    '.qkSdl.dl{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);color:#a8c2d8}',
    '.qkShint{padding:4px 3px 8px;font-size:.66rem;color:#8fb4d6;display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '.qkShint b{color:#ffd98a;background:rgba(255,204,110,.13);border:1px solid rgba(255,204,110,.32);padding:3px 10px;border-radius:13px;font-size:.66rem}',

    /* ---- Pen & Typography Sheet ---- */
    '.qkPenCard{width:100%;max-width:520px;background:rgba(126,182,235,.13);backdrop-filter:blur(18px) saturate(150%);-webkit-backdrop-filter:blur(18px) saturate(150%);border:1px solid rgba(165,215,255,.32);border-radius:22px 22px 0 0;box-shadow:0 -14px 50px rgba(0,0,0,.55),inset 0 1px 0 rgba(255,255,255,.3);max-height:calc(100vh - 20px);overflow:auto;padding-bottom:6px;overscroll-behavior:contain}',
    '.qkPreview{margin:8px 12px 4px;padding:10px 12px;border-radius:13px;text-align:center;background:rgba(255,255,255,.08);border:1px solid rgba(165,215,255,.24)}',
    '.qkPreview .l1{color:#f3dfae;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;line-height:1.9;font-size:calc(var(--qkf-size,16px) * 1.15)}',
    '.qkPreview .cap{font-size:.58rem;color:#8fb4d6;margin-top:6px;display:block}',
    '.qkSlrow{margin:0 12px 9px}',
    '.qkSltop{display:flex;justify-content:space-between;font-size:.64rem;color:#a8c7e2;margin-bottom:2px}',
    '.qkSltop b{color:#cfe4f7;font-size:.65rem}',
    '.qkSl{position:relative;height:26px;display:flex;align-items:center}',
    '.qkSl input{-webkit-appearance:none;appearance:none;width:100%;height:6px;border-radius:20px;background:linear-gradient(90deg,#7fd3ff var(--fill,50%),rgba(255,255,255,.16) var(--fill,50%));outline:none}',
    '.qkSl input::-webkit-slider-thumb{-webkit-appearance:none;width:21px;height:21px;border-radius:50%;background:radial-gradient(circle at 34% 30%,#fff,#bfe4ff 55%,#7cc3f5);cursor:pointer;border:2px solid rgba(255,255,255,.85);box-shadow:0 4px 13px rgba(0,0,0,.45),0 0 15px rgba(126,200,255,.5)}',
    '.qkSl input::-moz-range-thumb{width:21px;height:21px;border-radius:50%;background:#dcefff;border:2px solid #fff;cursor:pointer}',
    '.qkFrow{display:flex;align-items:center;gap:8px;padding:7px 10px;margin:0 0 5px;border-radius:11px;background:rgba(255,255,255,.08);border:1px solid rgba(165,215,255,.2);cursor:pointer;touch-action:manipulation}',
    '.qkFrow.on{background:rgba(140,205,255,.3);border-color:rgba(165,215,255,.66);box-shadow:0 0 15px rgba(110,190,255,.32)}',
    '.qkFrow .sm{flex:1;min-width:0;font-size:.96rem;color:#f2ddb0;line-height:1.75;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}',
    '.qkFrow .nm{flex:0 0 auto;font-size:.62rem;color:#a9c7e2}',
    '.qkFrow .rd{width:15px;height:15px;border-radius:50%;border:1.8px solid rgba(165,215,255,.5);flex:0 0 auto}',
    '.qkFrow.on .rd{background:radial-gradient(circle,#fff,#7fd3ff);border-color:#fff;box-shadow:0 0 11px rgba(126,200,255,.7)}',
    '.qkLab{font-size:.72rem;font-weight:900;color:#cfe4f7;margin:10px 12px 6px;display:flex;align-items:center;gap:6px}',
    '.qkLab i{width:18px;height:18px;border-radius:6px;background:rgba(140,205,255,.28);display:grid;place-items:center;font-style:normal;font-size:.58rem}',
    '.qkActs{position:sticky;bottom:0;display:flex;gap:8px;padding:11px 12px 8px;background:linear-gradient(180deg,rgba(9,18,28,0),rgba(9,18,28,.94) 26%)}',
    '.qkBtn{flex:1;text-align:center;font-size:.82rem;font-weight:900;padding:11px 0;border-radius:12px;cursor:pointer;font-family:inherit;border:0}',
    '.qkBtn.pri{background:linear-gradient(150deg,#8fd8ff,#4a9fe0);color:#04222f;box-shadow:0 7px 20px rgba(80,170,240,.32)}',
    '.qkBtn.sec{flex:0 0 38%;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);color:#dcecf8}',

    /* ---- Memory / Saved ---- */
    '.qkMemTag{display:inline-flex;align-items:center;gap:5px;font-size:.63rem;padding:3px 10px;border-radius:13px;background:rgba(255,204,110,.14);border:1px solid rgba(255,204,110,.34);color:#ffd98a;margin:2px 2px 7px}',
    '.qkMemRow{display:flex;align-items:center;gap:9px;padding:9px 10px;margin-bottom:6px;border-radius:12px;background:rgba(255,255,255,.07);border:1px solid rgba(165,215,255,.2);cursor:pointer;transition:background .15s}',
    '.qkMemRow:hover{background:rgba(140,205,255,.18)}',
    '.qkMemRow .a{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font-size:.66rem;font-weight:900;background:rgba(255,204,110,.16);color:#ffd98a;border:1px solid rgba(255,204,110,.3);flex:0 0 auto}',
    '.qkMemRow .t{flex:1;min-width:0;font-family:"Amiri","Scheherazade New",serif;font-size:.86rem;color:#e8d9b5;line-height:1.8}',
    '.qkMemRow .t span{display:block;font-family:inherit;font-size:.6rem;color:#8fb4d6}',
    '.qkMemRow .x{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font-size:.66rem;background:rgba(239,68,68,.14);border:1px solid rgba(239,68,68,.35);color:#fca5a5;cursor:pointer;flex:0 0 auto}',

    /* =================== MORPHING CORNER PLAYER (#qkPl) =================== */
    '.qkPl{position:fixed;right:18px;bottom:16px;width:62px;height:62px;z-index:8300;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;transition:transform .44s cubic-bezier(.22,1.18,.32,1),width .28s ease,height .28s ease,filter .28s ease}',
    '.qkPl.dragging{transition:none!important}',
    '.qkPl *{touch-action:none;user-select:none;-webkit-user-select:none}',
    '.qkArcw{position:absolute;left:50%;top:50%;width:0;height:0;direction:ltr}',

    /* Scrim + orbital guide rail around open player */
    'body.qkPlUp .qkArcw:before,body.qkPlDial .qkArcw:before{content:"";position:absolute;left:0;top:0;width:720px;height:720px;transform:translate(-50%,-50%);background:radial-gradient(circle,rgba(10,8,18,.88) 0%,rgba(10,8,18,.7) 28%,rgba(10,8,18,.3) 52%,rgba(10,8,18,0) 70%);pointer-events:none;z-index:-1}',
    'body.qkPlUp .qkArcw:after{content:"";position:absolute;left:0;top:0;width:var(--qkOrbit,220px);height:var(--qkOrbit,220px);transform:translate(-50%,-50%);border-radius:50%;background:conic-gradient(from 180deg,rgba(255,239,186,.66),rgba(191,151,247,.28) 16%,rgba(255,255,255,.05) 27%,rgba(255,231,165,.2) 40%,rgba(34,25,48,.04) 54%,rgba(255,225,150,.52) 72%,rgba(159,122,219,.25) 85%,rgba(255,239,186,.66));-webkit-mask:radial-gradient(circle,transparent 63%,#000 63.6%,#000 68.2%,transparent 68.8%);mask:radial-gradient(circle,transparent 63%,#000 63.6%,#000 68.2%,transparent 68.8%);clip-path:inset(0 50% 0 0);pointer-events:none;opacity:1;transition:opacity .35s ease;z-index:0;filter:drop-shadow(0 0 15px rgba(177,132,231,.34))}',
    'body.qkPlUp #qkHub,body.qkPlDial #qkHub{filter:brightness(.22) saturate(.45) blur(1.5px);transition:filter .32s ease}',

    /* Jewel orb */
    '.qkCore{position:absolute;inset:0;border:0;padding:0;background:transparent;cursor:pointer;display:grid;place-items:center;outline:none;border-radius:50%}',
    '.qkBall{position:absolute;left:50%;top:50%;width:100%;height:100%;transform:translate(-50%,-50%);border-radius:50%;overflow:hidden;background:radial-gradient(circle at 33% 24%,rgba(255,255,255,.5),rgba(255,255,255,.1) 22%,transparent 40%),radial-gradient(circle at 50% 46%,rgba(190,146,239,.34),rgba(89,58,125,.18) 38%,transparent 62%),radial-gradient(circle at 76% 82%,rgba(157,116,219,.24),transparent 46%),conic-gradient(from 218deg,#76559c,#39294f 25%,#191426 52%,#30223f 75%,#76559c);border:1.5px solid rgba(252,229,167,.78);box-shadow:0 20px 44px rgba(0,0,0,.62),0 0 0 5px rgba(20,14,31,.42),0 0 0 6px rgba(244,214,135,.14),inset 0 1px 1px rgba(255,255,255,.34),inset 0 -14px 26px rgba(0,0,0,.4),0 0 46px rgba(171,124,231,.28);transition:box-shadow .32s ease,filter .32s ease,transform .32s ease}',
    '.qkBall:before{content:"";position:absolute;inset:5%;border-radius:50%;background:linear-gradient(145deg,rgba(255,255,255,.24),rgba(255,255,255,0) 35%,rgba(0,0,0,.3) 76%),radial-gradient(circle at 70% 76%,rgba(200,160,255,.16),transparent 42%);border:1px solid rgba(255,255,255,.13);pointer-events:none}',
    '.qkBall:after{content:"";position:absolute;inset:-30%;border-radius:50%;background:conic-gradient(from 90deg,transparent 0 26%,rgba(255,246,214,.18) 31%,transparent 36% 100%);mix-blend-mode:screen;opacity:.8;animation:qkSheen 7s linear infinite;pointer-events:none}',
    '@keyframes qkSheen{to{transform:rotate(360deg)}}',
    'body.qkPlIdle .qkBall{box-shadow:0 14px 34px rgba(0,0,0,.55),0 0 0 5px rgba(20,14,31,.36),inset 0 1px 1px rgba(255,255,255,.25),0 0 26px rgba(171,124,231,.16)}',
    'body.qkPlPaused .qkBall{border-color:rgba(252,229,167,.56)}',
    '.qkCore svg.arc{position:absolute;left:50%;top:50%;width:118%;height:118%;transform:translate(-50%,-50%) rotate(-90deg);z-index:3;pointer-events:none;filter:drop-shadow(0 0 6px rgba(255,218,130,.35))}',
    '.qkCore svg.arc .bg{fill:none;stroke:rgba(240,224,180,.14);stroke-width:2.6}',
    '.qkCore svg.arc .pg{fill:none;stroke:url(#qkRingGrad);stroke-width:2.6;stroke-linecap:round;stroke-dasharray:157;stroke-dashoffset:157;transition:stroke-dashoffset .35s linear}',
    '.qkCore .ico{position:relative;z-index:5;color:#fff9e6;font-size:1.06rem;transform:translateX(1px);text-shadow:0 2px 12px rgba(255,212,120,.45),0 0 22px rgba(185,145,244,.38);transition:transform .25s ease}',
    'body.qkPlaying .qkCore .ico{transform:translateX(0) scale(.92)}',

    /* Orbital decorative ring at rest */
    '.qkDeco{position:absolute;left:50%;top:50%;width:132%;height:132%;transform:translate(-50%,-50%);border-radius:50%;background:conic-gradient(from 0deg,rgba(255,226,154,.52),rgba(191,151,247,.12) 18%,rgba(255,226,154,0) 31%,rgba(255,226,154,.4) 48%,rgba(191,151,247,.1) 66%,rgba(255,226,154,.5) 86%,rgba(255,226,154,0));-webkit-mask:radial-gradient(circle,transparent 68%,#000 68.7%,#000 71.3%,transparent 72%);mask:radial-gradient(circle,transparent 68%,#000 68.7%,#000 71.3%,transparent 72%);pointer-events:none;z-index:1;animation:qkSpin 26s linear infinite}',
    '.qkDeco2{position:absolute;left:50%;top:50%;width:154%;height:154%;transform:translate(-50%,-50%);border-radius:50%;border:1px solid rgba(246,223,158,.12);pointer-events:none;z-index:0;box-shadow:0 0 26px rgba(169,130,224,.1)}',
    'body.qkPlUp .qkDeco,body.qkPlUp .qkDeco2,body.qkPlDial .qkDeco,body.qkPlDial .qkDeco2{display:none}',
    '@keyframes qkSpin{to{transform:translate(-50%,-50%) rotate(360deg)}}',

    /* Sparks while playing */
    '.qkSp{position:absolute;left:50%;top:50%;width:3.5px;height:3.5px;border-radius:50%;background:#ffe29b;box-shadow:0 0 12px #ffc95e;pointer-events:none;opacity:0;z-index:4}',
    'body.qkPlaying .qkSp{animation:qkFly 2.8s ease-in-out infinite}',
    '@keyframes qkFly{0%{transform:translate(0,0) rotate(var(--r)) translateY(-28px) scale(.4);opacity:0}22%{opacity:.95}100%{transform:translate(0,0) rotate(var(--r)) translateY(-50px) scale(1.1);opacity:0}}',

    /* Satellites (★ Star & ↻ Repeat) positioned cleanly to the left of the corner orb */
    '.qkMini{position:absolute;width:38px;height:38px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:inherit;font-size:.84rem;color:#f3e4b4;background:linear-gradient(155deg,rgba(42,31,59,.88),rgba(17,14,25,.96));backdrop-filter:blur(13px) saturate(150%);-webkit-backdrop-filter:blur(13px) saturate(150%);border:1px solid rgba(248,226,164,.44);cursor:pointer;opacity:0;transform:translate(-50%,-50%) scale(.3);pointer-events:none;transition:opacity .25s ease,transform .25s ease,filter .15s;z-index:5;padding:0;touch-action:manipulation;-webkit-tap-highlight-color:transparent;box-shadow:0 9px 22px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,255,255,.24)}',
    '.qkMini.mm1{left:-54px;top:-22px}',
    '.qkMini.mm3{left:-58px;top:22px}',
    '.qkMini.on,.qkMini:hover{filter:brightness(1.22)}',
    '.qkMini.star.saved{color:#1f1300;background:radial-gradient(circle at 32% 24%,#fff6d5,#f5c85d 60%,#c89128);border-color:#fff2c2;box-shadow:0 0 22px rgba(255,204,90,.65)}',
    '.qkMini small{font-size:.6rem;font-weight:900;color:inherit}',
    'body.qkPlaying .qkMini{opacity:1;transform:translate(-50%,-50%) scale(1);pointer-events:auto}',
    'body.qkPlUp .qkMini,body.qkPlDial .qkMini{opacity:0!important;transform:translate(-50%,-50%) scale(.3)!important;pointer-events:none!important}',

    /* Prev / Next arrows above the orb (explicit LTR layout: Left = Next ▸, Right = Prev ◂ per Quran RTL order) */
    '.qkArrows{position:absolute;left:0;top:-58px;transform:translate(-50%,-50%);display:none;flex-direction:row;direction:ltr;gap:22px;align-items:center;z-index:6}',
    'body.qkPlaying .qkArrows{display:flex}',
    'body.qkPlUp .qkArrows,body.qkPlDial .qkArrows{display:none!important}',
    '.qkAr{width:35px;height:35px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:.84rem;color:#f4e5b5;background:linear-gradient(155deg,rgba(42,31,59,.86),rgba(17,14,25,.95));backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(248,226,164,.42);cursor:pointer;padding:0;font-family:inherit;touch-action:manipulation;-webkit-tap-highlight-color:transparent;box-shadow:0 9px 22px rgba(0,0,0,.46),inset 0 1px 0 rgba(255,255,255,.22)}',
    '.qkAr:active{transform:scale(.92)}',
    '.qkAr.r{color:#ffe19a;border-color:rgba(255,218,132,.5)}',

    /* ---- Left-arc glass medallions (4 items when dragged straight UP) ---- */
    '.qkBub{position:absolute;width:52px;height:52px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;background:radial-gradient(circle at 32% 24%,rgba(255,255,255,.42),rgba(255,255,255,.06) 34%,transparent 52%),linear-gradient(155deg,rgba(42,31,59,.9),rgba(17,14,25,.96));backdrop-filter:blur(16px) saturate(160%);-webkit-backdrop-filter:blur(16px) saturate(160%);border:1px solid rgba(249,228,166,.6);cursor:pointer;left:0;top:0;opacity:0;transform:translate(-50%,-50%) scale(.35);pointer-events:none;transition:opacity .26s ease,transform .44s cubic-bezier(.2,1.4,.36,1),filter .15s,box-shadow .2s;padding:0;z-index:4;box-shadow:0 14px 32px rgba(0,0,0,.56),inset 0 1px 0 rgba(255,255,255,.3),0 0 22px rgba(177,132,231,.15)}',
    '.qkBub:before{content:"";position:absolute;inset:4px;border-radius:50%;border:1px solid rgba(255,228,160,.14);pointer-events:none}',
    'body.qkPlUp .qkBub{opacity:1;transform:translate(-50%,-50%) scale(1);pointer-events:auto}',
    'body.qkPlUp .qkBub:hover{transform:translate(-50%,-50%) scale(1.08);filter:brightness(1.14)}',
    '.qkBub .o{display:flex;align-items:center;justify-content:center;width:28px;height:28px;color:#f6dfa1;filter:drop-shadow(0 2px 7px rgba(0,0,0,.36))}',
    '.qkBub .o svg{width:26px!important;height:26px!important}',
    '.qkBub s{position:absolute;left:auto;right:calc(100% + 8px);top:50%;transform:translate(4px,-50%);text-decoration:none;font-style:normal;font-family:inherit;font-size:.56rem;font-weight:900;line-height:1.1;color:#f5e6ba;white-space:nowrap;background:rgba(20,17,30,.86);border:1px solid rgba(246,222,157,.32);border-radius:999px;padding:4px 9px;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);opacity:0;transition:opacity .28s ease .06s,transform .32s cubic-bezier(.2,1.3,.3,1) .05s;box-shadow:0 8px 18px rgba(0,0,0,.4);pointer-events:none}',
    'body.qkPlUp .qkBub s{opacity:1;transform:translate(0,-50%)}',
    '.qkBub[data-act="surah"] .o{color:#ffe6a2}',
    '.qkBub[data-act="qari"] .o{color:#d3b9ff}',
    '.qkBub[data-act="tafsir"] .o{color:#ffd88a}',
    '.qkBub[data-act="pen"] .o{color:#cfc0ff}',
    '.qkB1{transition-delay:.02s}.qkB2{transition-delay:.06s}.qkB3{transition-delay:.1s}.qkB4{transition-delay:.14s}',

    /* ---- Curved Ayah Dial (swipe LEFT to center) ---- */
    '.qkDial{position:absolute;left:0;top:0;width:0;height:0;z-index:5}',
    '.qkDn{position:absolute;font-family:var(--qkf-face,"Noto Naskh Arabic","Amiri",serif);font-size:.9rem;font-weight:800;color:#f4e7c1;transform:translate(-50%,-50%);transition:color .15s,background .15s,box-shadow .15s,width .15s,height .15s;white-space:nowrap;border-radius:50%;width:38px;height:38px;display:grid;place-items:center;background:radial-gradient(circle at 32% 24%,rgba(255,255,255,.3),transparent 52%),linear-gradient(155deg,rgba(42,31,59,.88),rgba(17,14,25,.96));backdrop-filter:blur(13px);-webkit-backdrop-filter:blur(13px);border:1px solid rgba(249,228,166,.4);box-shadow:0 9px 22px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.24);cursor:pointer;user-select:none}',
    '.qkDn.far{opacity:.42}',
    '.qkDn.on{color:#2d1b04;background:radial-gradient(circle at 32% 24%,#fff6d5,#f0c86a 48%,#b98527 100%);border:2px solid rgba(255,246,214,.94);width:48px;height:48px;font-size:1.04rem;font-weight:900;box-shadow:0 16px 40px rgba(0,0,0,.56),0 0 36px rgba(255,204,102,.58),inset 0 2px 0 rgba(255,250,232,.8)}',
    '.qkDialHint{position:absolute;left:0;top:148px;transform:translateX(-50%);white-space:nowrap;font-size:.58rem;color:#eadfbf;background:rgba(20,17,30,.84);backdrop-filter:blur(11px);-webkit-backdrop-filter:blur(11px);border:1px solid rgba(246,222,157,.28);border-radius:999px;padding:4px 12px;opacity:0;pointer-events:none;transition:opacity .25s ease;box-shadow:0 8px 18px rgba(0,0,0,.35)}',
    'body.qkPlDial .qkDialHint{opacity:1}',

    /* ---- Standalone Full-Screen Reader & PDF Reader ---- */
    '.qkReader{position:fixed;inset:0;z-index:13300;background:#05090e;display:flex;flex-direction:column;direction:rtl}',
    '.qkReader.ltr{direction:ltr}',
    '.qkReaderHd{display:flex;align-items:center;gap:6px;padding:10px 11px;background:rgba(126,182,235,.13);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-bottom:1px solid rgba(165,215,255,.28);flex-wrap:wrap;flex-shrink:0}',
    '.qkChip{display:inline-flex;align-items:center;gap:5px;padding:7px 11px;border-radius:11px;font-size:.73rem;font-weight:800;color:#dfefff;background:rgba(255,255,255,.1);border:1px solid rgba(165,215,255,.28);cursor:pointer;font-family:inherit;transition:background .15s}',
    '.qkChip:hover{background:rgba(140,205,255,.22)}',
    '.qkChip.gold{border-color:rgba(255,204,110,.48);background:rgba(255,204,110,.14);color:#ffe0a2}',
    '.qkPen{width:34px;height:34px;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;background:rgba(255,204,110,.13);border:1px solid rgba(255,204,110,.36);color:#ffd98a;cursor:pointer;padding:0}',
    '.qkPen svg{width:20px;height:20px}',
    '.qkReaderBody{flex:1;direction:rtl;min-height:0;overflow-y:auto;padding:16px 15px 28px;font-weight:var(--qkf-w,400);font-family:var(--qkf-face,"Amiri","Scheherazade New",serif);font-size:calc(var(--qkf-size,16px) + 2px);line-height:var(--qkf-lh,2.0);color:#e6eef7;background:radial-gradient(120% 85% at 50% 0%,#0e2233,#060c13 72%);-webkit-overflow-scrolling:touch}',
    '.qkReaderBody p{margin:0 0 .9em;text-align:justify}',
    '.qkReaderBody .qkHead{color:#ffe0a2;font-weight:900;text-align:center;font-size:1.12em;margin-bottom:.5em}',
    '.qkReaderBody .qkRAyahBox{text-align:center;color:#f7e7bd;background:rgba(255,204,110,.07);border:1px solid rgba(255,204,110,.22);border-radius:14px;padding:10px 14px;margin:0 0 14px;line-height:1.95;font-size:1.08em;direction:rtl}',
    '.qkReaderBody .qkRCite{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-bottom:14px;font-size:.72rem;font-family:sans-serif}',
    '.qkReaderBody .qkRCite span{background:rgba(168,85,247,.16);border:1px solid rgba(192,132,252,.35);color:#e9d5ff;border-radius:999px;padding:3px 11px;font-weight:800}',
    '.qkReaderFt,.qkPdfFt{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 13px;background:rgba(126,182,235,.13);border-top:1px solid rgba(165,215,255,.26);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);flex-shrink:0}',
    '.qkNav{min-height:40px;padding:0 16px;border-radius:12px;border:1px solid rgba(165,215,255,.3);background:rgba(255,255,255,.1);color:#eaf6ff;font-family:inherit;font-size:.8rem;font-weight:800;cursor:pointer;transition:background .15s}',
    '.qkNav:hover{background:rgba(140,205,255,.24)}',
    '.qkPos{flex:1;text-align:center;font-size:.78rem;font-weight:900;color:#ffe0a2}',
    '.qkAyahGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(52px,1fr));gap:7px;padding:10px 12px 14px;max-height:56vh;overflow-y:auto}',
    '.qkAgBtn{height:42px;border-radius:11px;border:1px solid rgba(165,215,255,.24);background:rgba(255,255,255,.08);color:#eaf6ff;font-family:inherit;font-size:.86rem;font-weight:800;cursor:pointer}',
    '.qkAgBtn.on{background:rgba(255,204,110,.26);border-color:rgba(255,204,110,.7);color:#fff}',

    /* ---- PDF Reader ---- */
    '.qkPdf{position:fixed;inset:0;z-index:13500;background:#05090e;display:flex;flex-direction:column;direction:rtl}',
    '.qkPdf.ltr{direction:ltr}',
    '.qkPdfHd{display:flex;align-items:center;gap:6px;padding:10px 11px;background:rgba(126,182,235,.13);backdrop-filter:blur(16px);-webkit-backdrop-filter:blur(16px);border-bottom:1px solid rgba(165,215,255,.28);flex-wrap:wrap;flex-shrink:0}',
    '.qkPdfStage{flex:1;min-height:0;overflow:auto;display:flex;align-items:center;justify-content:center;padding:10px;background:radial-gradient(120% 85% at 50% 0%,#0e2233,#060c13 72%)}',
    '.qkPaper{background:#faf4e4;border:1px solid rgba(212,175,55,.5);box-shadow:0 18px 52px rgba(0,0,0,.6),0 0 40px rgba(255,204,110,.14);padding:8px;border-radius:6px;position:relative;min-width:220px;min-height:260px;display:flex;align-items:center;justify-content:center}',
    '.qkPdfMsg{position:absolute;inset:0;display:grid;place-items:center;background:rgba(10,16,24,.78);color:#ffe0a2;font-weight:800;font-size:.84rem;padding:16px;text-align:center;border-radius:6px}',
    '.qkPdfHint{padding:4px 12px 9px;font-size:.62rem;color:#93b4d4;text-align:center;background:rgba(126,182,235,.08)}',
    '.qkHub button,.qkHub .qkSrow,.qkTab,.qkFrow,.tsh-row{touch-action:manipulation;-webkit-tap-highlight-color:transparent}',
    '.qkFn{font-size:.84em;opacity:.78}',
    '.qkAya u{color:#ffd98a;text-decoration-color:#ffd98a;font-weight:900;text-underline-offset:3px}',
    '.qkSword .qkAya{white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}',
    '.qkSdl.no{background:rgba(255,255,255,.06);color:#7189a0}',
    '.qkChip:disabled,.qkExp:disabled{opacity:.45;cursor:default}',

    /* ---- r103 special effects (additive only — layout & behaviour untouched) ---- */
    'body.qkPlaying .qkCore:before{content:"";position:absolute;inset:-16px;border-radius:50%;background:radial-gradient(circle,rgba(255,204,102,.22),rgba(147,102,201,.15) 55%,transparent 72%);animation:qkBreath 2.6s ease-in-out infinite;pointer-events:none;z-index:-1}',
    'body.qkPlaying .qkCore:after{content:"";position:absolute;inset:-4px;border-radius:50%;background:conic-gradient(from 0deg,rgba(255,246,212,0),rgba(255,214,110,.55) 30%,rgba(178,132,255,.5) 62%,rgba(255,246,212,0));-webkit-mask:radial-gradient(farthest-side,transparent calc(100% - 3.2px),#000 calc(100% - 2.4px));mask:radial-gradient(farthest-side,transparent calc(100% - 3.2px),#000 calc(100% - 2.4px));animation:qkSpin 5.5s linear infinite;pointer-events:none;z-index:-1}',
    'body.qkPlUp .qkCore:after,body.qkPlDial .qkCore:after{animation-duration:16s}',
    '@keyframes qkSpin{to{transform:rotate(360deg)}}',
    '@keyframes qkBreath{0%,100%{transform:scale(.9);opacity:.65}50%{transform:scale(1.12);opacity:1}}',
    '.qkCore .arc .pg{filter:drop-shadow(0 0 5px rgba(255,204,102,.5))}',
    'body.qkPlaying .qkCore .arc .pg{filter:drop-shadow(0 0 10px rgba(255,204,102,.9))}',
    '.qkRip{position:absolute;left:50%;top:50%;width:130%;height:130%;margin:-65% 0 0 -65%;border-radius:50%;background:radial-gradient(circle,rgba(255,240,200,.55),rgba(255,204,102,.28) 55%,transparent 72%);animation:qkRip .55s ease-out forwards;pointer-events:none}',
    '@keyframes qkRip{from{transform:scale(.5);opacity:.9}to{transform:scale(1.7);opacity:0}}',
    'body.qkPlDial .qkDn.in{animation:qkPopD .5s cubic-bezier(.2,1.4,.36,1) backwards}',
    '@keyframes qkPopD{from{opacity:0}to{opacity:1}}',
    '.qkDn.on:after{content:"";position:absolute;inset:-8px;border-radius:50%;border:2px solid rgba(255,224,140,.55);animation:qkHaloR 2.2s ease-in-out infinite;pointer-events:none}',
    '@keyframes qkHaloR{0%,100%{opacity:.35;transform:scale(.94)}50%{opacity:1;transform:scale(1.12)}}',
    '.qkDialArc{position:absolute;pointer-events:none;opacity:.85}',
    '.qkBub:after{content:"";position:absolute;inset:0;border-radius:50%;background:linear-gradient(115deg,transparent 34%,rgba(255,240,200,.34) 50%,transparent 66%);background-size:240% 100%;background-position:120% 0;animation:qkSheen 3.6s linear infinite;pointer-events:none;opacity:.75}',
    '@keyframes qkSheen{from{background-position:130% 0}to{background-position:-130% 0}}',
    '.qkB1:after{animation-delay:2.1s}.qkB2:after{animation-delay:.7s}.qkB3:after{animation-delay:1.4s}.qkB4:after{animation-delay:0s}',

    /* ---- r103 ayah picker sheet (top-bar button) ---- */
    '.qkAyPick .qkAyGrid2{display:grid;grid-template-columns:repeat(7,1fr);gap:6px;padding:6px 12px 10px;max-height:52vh;overflow-y:auto;-webkit-overflow-scrolling:touch}',
    '.qkAyPick .qkAb{height:38px;border-radius:10px;border:1px solid rgba(165,215,255,.22);background:rgba(255,255,255,.08);color:#eaf6ff;font-family:inherit;font-size:.84rem;font-weight:800;cursor:pointer;transition:transform .12s,background .15s,border-color .15s;position:relative;padding:0}',
    '.qkAyPick .qkAb:active{transform:scale(.88)}',
    '.qkAyPick .qkAb.on{background:radial-gradient(circle at 32% 24%,#fff6d5,#f0c86a 52%,#b98527 100%);border-color:rgba(255,246,214,.9);color:#2d1b04;font-weight:900;box-shadow:0 6px 18px rgba(255,204,102,.4),0 0 14px rgba(255,204,102,.35)}',
    '.qkAyPick .qkAb.on:after{content:"";position:absolute;inset:-4px;border-radius:12px;border:1.6px solid rgba(255,222,140,.55);animation:qkHaloR 2.2s ease-in-out infinite;pointer-events:none}',
    '.qkAyPick .qkAyNow{display:flex;align-items:center;gap:7px;margin:2px 12px 6px;font-size:.72rem;color:#ffe0a2;background:rgba(255,204,110,.1);border:1px solid rgba(255,204,110,.28);border-radius:999px;padding:6px 12px;font-weight:800}',
    '.qkAyPick .qkAyNow b{color:#fff;font-size:.8rem}',
    '@media (prefers-reduced-motion:reduce){body.qkPlaying .qkCore:before,body.qkPlaying .qkCore:after,.qkRip,.qkBub:after,.qkDn.on:after,.qkAb.on:after{animation:none!important}}',

    /* ---- r104 rich effects (additive only — layout & behaviour untouched) ---- */
    'body.qkPlaying .qkBall{animation:qkBeat 1.9s ease-in-out infinite}',
    '@keyframes qkBeat{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.06)}}',
    'body.qkPlaying .qkSp:nth-child(odd){background:#e6c8ff;box-shadow:0 0 12px #b98ae0}',
    'body.qkPlaying .qkSp{animation-duration:2.2s!important}',
    '.qkBub[data-act="surah"] .o{filter:drop-shadow(0 0 7px rgba(255,230,162,.5))}',
    '.qkBub[data-act="qari"] .o{filter:drop-shadow(0 0 7px rgba(211,185,255,.5))}',
    '.qkBub[data-act="tafsir"] .o{filter:drop-shadow(0 0 7px rgba(255,216,138,.5))}',
    '.qkBub[data-act="pen"] .o{filter:drop-shadow(0 0 7px rgba(207,192,255,.5))}',
    '.qkBub:active{filter:brightness(1.28)}',
    '.qkMenuArc{position:absolute;pointer-events:none;opacity:.9}',
    '.qkScrim{animation:qkScrimIn .22s ease}',
    '@keyframes qkScrimIn{from{background:rgba(3,7,13,0)}to{background:rgba(3,7,13,.74)}}',
    '.qkCard{animation:qkCardIn .32s cubic-bezier(.2,1.1,.32,1)}',
    '@keyframes qkCardIn{from{transform:translateY(30px);opacity:.4}to{transform:none;opacity:1}}',
    '.qkDiv b{animation:qkDivGlow 3s ease-in-out infinite;text-shadow:0 0 8px rgba(217,180,94,.4)}',
    '@keyframes qkDivGlow{0%,100%{opacity:.75}50%{opacity:1;text-shadow:0 0 14px rgba(255,214,110,.75)}}',
    '.qkDiv i{background:linear-gradient(90deg,transparent,rgba(212,175,55,.75),transparent);background-size:200% 100%;animation:qkLineShine 3.2s ease-in-out infinite}',
    '.qkDiv i:first-child{transform:scaleX(-1)}',
    '@keyframes qkLineShine{0%,100%{background-position:0% 0}50%{background-position:100% 0}}',
    'body.qkPlaying .qkAyah{text-shadow:0 0 22px rgba(255,204,102,.16)}',
    '.qkBasm{animation:qkBasmShine 4.5s ease-in-out infinite}',
    '@keyframes qkBasmShine{0%,100%{text-shadow:0 0 10px rgba(255,224,162,.2)}50%{text-shadow:0 0 22px rgba(255,224,162,.55)}}',
    '.qkDn{box-shadow:0 9px 22px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.24),0 0 0 1px rgba(249,228,166,.14)}',
    '.qkDn.on:after{content:"";position:absolute;inset:-8px;border-radius:50%;border:2px dashed rgba(255,224,140,.65);animation:qkSpin 9s linear infinite;pointer-events:none}',
    '.qkDialDot{position:absolute;width:3px;height:3px;border-radius:50%;background:rgba(246,222,157,.5);transform:translate(-50%,-50%);pointer-events:none;box-shadow:0 0 6px rgba(255,214,110,.55)}',
    '@media (prefers-reduced-motion:reduce){body.qkPlaying .qkBall,body.qkPlaying .qkSp,.qkDiv b,.qkDiv i,.qkBasm,.qkScrim,.qkCard,.qkDn.on:after{animation:none!important}}'
  ].join('');

  var IC = {
    surah: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 14c-5.2-4-11.7-4.5-18-2.5v22c6.5-2.1 12.7-.9 18 3 5.3-3.9 11.5-5.1 18-3v-22c-6.3-2-12.8-1.5-18 2.5Z" fill="rgba(193,158,235,.16)" stroke="#f1d49a" stroke-width="2" stroke-linejoin="round"/><path d="M24 14v22M11 17c4-.9 7.8.1 10 1.6M11 22c4-.9 7.8.1 10 1.6M37 17c-4-.9-7.8.1-10 1.6M37 22c-4-.9-7.8.1-10 1.6" fill="none" stroke="#d8c19a" stroke-width="1.4" stroke-linecap="round"/><path d="m8 38 16-3 16 3-4 4H12z" fill="#76559c" stroke="#e5cd9b" stroke-width="1.5" stroke-linejoin="round"/><path d="m24 4 1.2 2.5 2.8.4-2 2 .5 2.8-2.5-1.3-2.5 1.3.5-2.8-2-2 2.8-.4z" fill="#f0d49b"/></svg>',
    qari: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="19" y="7" width="10" height="22" rx="5" fill="rgba(193,158,235,.22)" stroke="#f0d49b" stroke-width="2.2"/><path d="M14 22a10 10 0 0 0 20 0M24 32v7m-7 0h14M10 14a17 17 0 0 0 0 16m28-16a17 17 0 0 1 0 16" fill="none" stroke="#c9a9ed" stroke-width="2" stroke-linecap="round"/><circle cx="24" cy="39" r="1.5" fill="#f0d49b"/></svg>',
    tafsir: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 14c5-2 10-.8 14 2v20c-4-2.8-9-4-14-2.5zM24 16c4-2.8 9-4 16-2v19.5c-7-1.5-12-.3-16 2.5z" fill="rgba(193,158,235,.16)" stroke="#e7d2ad" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 19c3-.6 5.8-.2 8 1m-8 4c3-.6 5.8-.2 8 1m8-5c3-1 5.4-1.2 8-.7" fill="none" stroke="#c9a9ed" stroke-width="1.4" stroke-linecap="round"/><circle cx="34" cy="13" r="6" fill="#241b31" stroke="#f0d49b" stroke-width="2"/><path d="m38.5 17.5 4 4" stroke="#f0d49b" stroke-width="2.5" stroke-linecap="round"/><path d="m34 9 .9 2 2.1.3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.4 2.1-.3z" fill="#c9a9ed"/></svg>',
    pen: '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 37C16 22 25 10 37 5c2 14-8 27-25 34z" fill="rgba(193,158,235,.28)" stroke="#f0d49b" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 37 35 8M22 25l-1-8m6 1-5-6m-5 24-6-4m15-2 7-1" fill="none" stroke="#f5dfb6" stroke-width="1.5" stroke-linecap="round"/><path d="M6 41h14l-2-5h-10z" fill="#76559c" stroke="#f0d49b" stroke-width="1.5" stroke-linejoin="round"/><path d="M10 34h7" stroke="#c9a9ed" stroke-width="1.5" stroke-linecap="round"/></svg>'
  };

  /* ---------- Repeat cycle (١× → ٢× → ٣× → ٤× → ٥× → ∞) ---------- */
  var REP = [1, 2, 3, 4, 5, 'inf'];
  function repMode() { var v = st().qkRep; return (v == null ? 1 : v); }
  function repLabel() {
    var m = repMode();
    return '<small>' + (m === 'inf' ? '∞' : nda(m) + '×') + '</small>';
  }
  function repNext() {
    var i = REP.indexOf(repMode());
    var m = REP[(i + 1) % REP.length];
    st().qkRep = m;
    st().__qkRepN = 0;
    var b = document.getElementById('qkRep');
    if (b) b.innerHTML = repLabel();
    toast(T('دووبارەکردنەوە: ', 'Wiederholung: ', 'Repeat: ', 'التكرار: ') + (m === 'inf' ? '∞' : nd(m) + '×'));
  }

  /* ---------- Hub Render ---------- */
  async function renderHub() {
    var pane = document.getElementById('paneTafsir');
    if (!pane) return;
    ensureCSS();
    var box = pane.querySelector('#qkHub');
    if (!box) {
      box = document.createElement('div');
      box.id = 'qkHub';
      box.className = 'qkHub';
      pane.appendChild(box);
    }
    var old = document.getElementById('tafsirCardsContainer');
    if (old) old.style.display = 'none';
    var tb = pane.querySelector('.neo3d-unified-toolbar');
    if (tb) tb.style.display = 'none';

    box.classList.toggle('ltr', !isRTL());
    applyFont();
    mountPlayer();
    document.body.classList.add('qkHubOn');
    await paint();
    sync();
  }

  async function paint() {
    if (paintBusy) { paintAgain = true; return; }
    paintBusy = true;
    try { await paintInner(); }
    finally {
      paintBusy = false;
      if (paintAgain) { paintAgain = false; paint(); }
    }
  }

  async function paintInner() {
    var box = document.getElementById('qkHub');
    if (!box) return;
    var s = surah(), a = ayah(), ed = edition();
    if (moreOpen.key !== (ed + '|' + s + '|' + a)) {
      moreOpen.ayah = false;
      moreOpen.tf = false;
      moreOpen.key = ed + '|' + s + '|' + a;
    }
    var v = verseAt(s, a);
    var showBasmala = (a === 1 && s !== 1 && s !== 9 && st().qkBasmala !== false);
    var isDe = (ed === 'bubenheim' || ed === 'zaidan' || ed === 'aburida');

    box.innerHTML = ''
      + '<div class="qkTop">'
      +   '<button type="button" class="qkTb back" id="qkHomeBack" title="' + esc(T('گەڕانەوە', 'Zurück', 'Back', 'رجوع')) + '">‹</button>'
      +   '<button type="button" class="qkTb ctx" id="qkCtxSurah"><span>' + esc(surahName(s)) + ' · <i>﴿' + nda(a) + '﴾</i></span></button>'
      +   '<span class="qkGapT"></span>'
      +   '<button type="button" class="qkTb mem" id="qkMemBtn">⭐ ' + esc(T('پاشەکەوت', 'Gespeichert', 'Saved', 'المحفوظات')) + ' <span class="bd">' + nd(memList().length) + '</span></button>'
      +   '<button type="button" class="qkTb" id="qkAyahBtn2" title="' + esc(T('هەڵبژاردنی ئایەت', 'Vers wählen', 'Choose ayah', 'اختيار الآية')) + '"><svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="10" width="32" height="28" rx="8" fill="rgba(193,158,235,.14)" stroke="#f0d49b" stroke-width="2.2"/><circle cx="16" cy="19" r="4.4" fill="none" stroke="#e5cd9b" stroke-width="2"/><path d="M26 17h8M26 21h6M12 30h24M12 34h16" stroke="#d8c19a" stroke-width="2" stroke-linecap="round"/></svg></button>'
      + '</div>'
      + (showBasmala ? '<div class="qkBasm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : '')
      + '<div class="qkAyah qkClamp" id="qkAyah">﴿ ' + esc(noBasm(v.ar || '')) + ' ﴾</div>'
      + '<div class="qkMoreC"><button type="button" class="qkMore" id="qkExpAyah" style="display:none"></button></div>'
      + '<div class="qkDiv"><i></i><b>❖</b><i></i></div>'
      + '<div id="qkTfWrap"></div>';

    var tfWrap = box.querySelector('#qkTfWrap');

    var retryKind = null;
    var retryHtml = '<div style="margin-top:8px"><button type="button" class="qkExp" id="qkRetryDl">⤓ ' + esc(T('داگرتن', 'Laden', 'Download', 'تنزيل')) + '</button></div>';
    if (ed === 'none') {
      tfWrap.innerHTML = '<div class="qkNote">' + esc(T('تەفسیرێک هەڵبژێرە — پەخشکەرەکە بەرەو سەرەوە بکێشە.', 'Wähle einen Tafsir über das Player-Menü (nach oben ziehen).', 'Choose a tafsir from the player menu (drag up).', 'اختر تفسيرًا من قائمة المشغّل (اسحب لأعلى).')) + '</div>';
    } else if (SOON_EDS[ed]) {
      /* No real text exists for this edition anywhere → say so instead of showing somebody else's words. */
      tfWrap.innerHTML = '<div class="qkTfHead"><button type="button" class="qkTfBadge" id="qkSwitchSrcBtn">✦ ' + esc(srcName(ed)) + ' ▾</button></div>'
        + '<div class="qkNote">' + esc(T('دەقی ئەم تەفسیرە لە هیچ سەرچاوەیەکی بەردەستدا نییە — سەرچاوەیەکی تر هەڵبژێرە.', 'Für diesen Tafsir liegt kein echter Text vor – bitte eine andere Quelle wählen.', 'No real text is available for this tafsir – please choose another source.', 'لا يتوفر نص حقيقي لهذا التفسير – اختر مصدرًا آخر.')) + '</div>';
      once(box.querySelector('#qkSwitchSrcBtn'), 'click', openSheet);
    } else if (DETAIL[ed]) {
      var ent = await detailEntry(ed, s, a);
      var pv = ent ? (ent.text || '') : '';
      var citeBadge = (ent && ent.vol)
        ? '<span class="qkTfCite">' + esc(T('بەرگ', 'Band', 'Vol', 'ج')) + ' ' + nd(ent.vol) + (ent.page ? ' · ' + esc(T('ل', 'S.', 'p.', 'ص')) + ' ' + nd(ent.page) : '') + '</span>'
        : '';
      var headBar = '<div class="qkTfHead">'
        + '<button type="button" class="qkTfBadge" id="qkSwitchSrcBtn">✦ ' + esc(srcName(ed)) + ' ▾</button>'
        + citeBadge
        + '</div>';
      var bodyHtml;
      if (ent && ent.missing) {
        bodyHtml = '<div class="qkNote">' + esc(MSG.missing()) + '</div>';
      } else if (!pv && ent && ent.offline) {
        bodyHtml = '<div class="qkNote">' + esc(MSG.offline()) + retryHtml + '</div>';
        retryKind = ed;
      } else if (!pv) {
        bodyHtml = '<div class="qkNote">' + esc(MSG.noText()) + '</div>';
      } else {
        bodyHtml = '<div class="qkTf qkClamp">' + paras(clipFoot(pv.slice(0, 1400))) + '</div>'
          + '<div class="qkMoreC"><button type="button" class="qkMore" id="qkExpTf" style="display:none"></button></div>';
      }
      tfWrap.innerHTML = headBar + bodyHtml
        + (pv
          ? '<div class="qkMoreC" style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap">'
            +   '<button type="button" class="qkExp" id="qkOpenReader">📖 ' + esc(T('خوێندنەوە لە پەڕەی سەربەخۆ', 'In eigener Seite lesen', 'Read in full page', 'قراءة في صفحة مستقلة')) + '</button>'
            +   (ed === 'nami' ? '<button type="button" class="qkExp" id="qkOpenNamiPdf">📕 PDF</button>' : '')
            + '</div>'
          : '');
      once(box.querySelector('#qkSwitchSrcBtn'), 'click', openSheet);
      if (pv) {
        once(box.querySelector('#qkOpenReader'), 'click', function () { openReader(ed); });
        if (ed === 'nami') once(box.querySelector('#qkOpenNamiPdf'), 'click', function () { openPdfReader({ surah: s }); });
        var tf1 = box.querySelector('.qkTf'), mg1 = box.querySelector('#qkExpTf');
        if (mg1) once(mg1, 'click', function () { toggleMore(tf1, mg1, 'tf'); });
        fitMark(tf1, mg1);
        if (moreOpen.tf) toggleMore(tf1, mg1, 'tf');
      }
    } else {
      var t = await simpleText(ed, s, a);
      var headSimple = '<div class="qkTfHead">'
        + '<button type="button" class="qkTfBadge" id="qkSwitchSrcBtn">✦ ' + esc(srcName(ed)) + ' ▾</button>'
        + '</div>';
      if (t) {
        tfWrap.innerHTML = headSimple
          + '<div class="qkTf qkClamp' + (isDe ? ' ltr' : '') + '">' + paras(t) + '</div>'
          + '<div class="qkMoreC"><button type="button" class="qkMore" id="qkExpTf" style="display:none"></button></div>';
        var tf2 = tfWrap.querySelector('.qkTf'), mg2 = tfWrap.querySelector('#qkExpTf');
        if (mg2) once(mg2, 'click', function () { toggleMore(tf2, mg2, 'tf'); });
        fitMark(tf2, mg2);
        if (moreOpen.tf) toggleMore(tf2, mg2, 'tf');
      } else {
        tfWrap.innerHTML = headSimple
          + '<div class="qkNote">' + esc(MSG.offline()) + retryHtml + '</div>';
        retryKind = ed;
      }
      once(box.querySelector('#qkSwitchSrcBtn'), 'click', openSheet);
    }
    if (retryKind) {
      once(box.querySelector('#qkRetryDl'), 'click', function () {
        var btn = this;
        if (btn.disabled) return;
        btn.disabled = true;
        btn.textContent = '… ' + esc(T('چاوەڕوان بە', 'Bitte warten', 'Please wait', 'يرجى الانتظار'));
        downloadEditionSurah(retryKind, s).then(function (ok) {
          if (!ok) toast(MSG.net());
          paint();
        });
      });
    }

    var ay = box.querySelector('#qkAyah'), mgA = box.querySelector('#qkExpAyah');
    if (ay && mgA) {
      once(mgA, 'click', function () { toggleMore(ay, mgA, 'ayah'); });
      fitMark(ay, mgA);
      if (moreOpen.ayah) toggleMore(ay, mgA, 'ayah');
    }
    once(box.querySelector('#qkHomeBack'), 'click', function () {
      if (stack.length > 0) { QkL.closeTop(true); return; }
      if (typeof window.switchMainTab === 'function') window.switchMainTab('home');
    });
    once(box.querySelector('#qkCtxSurah'), 'click', function () { openSurahSheet('name'); });
    once(box.querySelector('#qkMemBtn'), 'click', openMemory);
    once(box.querySelector('#qkAyahBtn2'), 'click', openAyahPickerSheet);

    syncStarState();
  }

  function moreClosedLabel() { return '▸ ' + T('زیاتر', 'mehr', 'more', 'المزيد'); }
  function moreOpenLabel() { return '▾ ' + T('کەمتر', 'weniger', 'less', 'أقل'); }

  function toggleMore(el, btn, which) {
    if (!el) return;
    var open = el.getAttribute('data-open') === '1';
    el.setAttribute('data-open', open ? '0' : '1');
    if (which) moreOpen[which] = !open;
    if (btn) {
      btn.setAttribute('data-open', open ? '0' : '1');
      btn.textContent = open ? moreClosedLabel() : moreOpenLabel();
    }
  }
  function fitMark(el, btn) {
    if (!el || !btn) return;
    el.setAttribute('data-open', '0');
    btn.setAttribute('data-open', '0');
    btn.textContent = moreClosedLabel();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        var overflowed = (el.scrollHeight - el.clientHeight) > 6;
        btn.style.display = overflowed ? '' : 'none';
      });
    });
  }

  function paras(txt) {
    return esc(txt).split(/\n{2,}/).map(function (p) { return '<p>' + p.replace(/\n/g, '<br>').replace(/\[\[([\s\S]+?)\]\]/g, '<span class="qkFn">$1</span>') + '</p>'; }).join('');
  }

  /* ---------- Arabic Text Helpers ---------- */
  function normAr(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640\u0653-\u0655\u06D6-\u06ED\u08F0-\u08FF]/g, '')
      .replace(/[آأإاٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه');
  }
  var BASM_NORM = normAr('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ');
  function noBasm(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    if (!t) return t;
    if (normAr(t).indexOf(BASM_NORM) !== 0) return t;
    var len = BASM_NORM.length, acc = 0, i = 0;
    while (i < t.length && acc < len) { acc += normAr(t.charAt(i)).length; i++; }
    while (i < t.length && normAr(t.charAt(i)).length === 0) i++;
    var rest = t.slice(i).trim();
    return rest || t;
  }

  /* ✓ / ⤓ per surah, following the same ledger as the source sheet. 'none' = the source has no such surah. */
  function surahHasText(ed, s) {
    try {
      if (ed === 'asan_pukhta') { var K = kurdishDb() || {}; return !!(K[String(s)] && Object.keys(K[String(s)]).length); }
      if (ed === 'nami') { var N = window.NAMI_TAFSIR_TEXT || {}; return !!(N[String(s)] && Object.keys(N[String(s)]).length); }
      if (ed === 'ar_muyassar' || ed === 'bubenheim' || ed === 'zaidan') return !!authDb();
      if (ed === 'ar_mawahib') {
        var M = window.MAWAHIB_TAFSIR;
        if (!M || !M.surahIndex) return status('ar_mawahib') === 'ok';
        return M.surahIndex[String(s)] ? true : 'none';
      }
      if (ed === 'ar_ruh') return status('ar_ruh') === 'ok' || !!(window.RUH_CACHE && window.RUH_CACHE[String(s)]);
      if (ed === 'fa_jalalayn') { var J = window.JALALAYN_FA_TAFSIR; return J && J.t ? !!J.t[s + ':1'] : status('fa_jalalayn') === 'ok'; }
      if (QC_EDS[ed]) { var qm = (window.tafsirApiCache || {})[ed + '_' + s]; return status(ed) === 'ok' || !!(qm && Object.keys(qm).length); }
      if (ALC_EDS[ed]) return status(ed) === 'ok' || !!mapSync(ed, s) || (ed === 'aburida' && !!germanItem(s, 1));
      if (SOON_EDS[ed]) return 'none';
    } catch (e) {}
    return false;
  }

  /* ---------- Normalised text matching (keeps an index map back to the real vocalised text) ----------
     Drops harakat / Quranic marks / tatweel, unifies alef·yeh·kaf·ta-marbuta forms, folds lam-alef ligatures
     and collapses spaces — char by char, so every normalised character still knows its real position. */
  function normChar(c) {
    if (c === 0x20 || c === 0x09 || c === 0x0A || c === 0x0D || c === 0xA0 || c === 0x2009 || c === 0x202F) return ' ';
    if ((c >= 0x064B && c <= 0x0655) || c === 0x0670 || c === 0x0640 || (c >= 0x06D6 && c <= 0x06ED) || (c >= 0x08D3 && c <= 0x08FF)) return '';
    if (c === 0x061C || c === 0x200E || c === 0x200F || (c >= 0x2066 && c <= 0x2069)) return '';
    if (c === 0x0622 || c === 0x0623 || c === 0x0625 || c === 0x0627 || c === 0x0671) return 'ا';
    if (c === 0x064A || c === 0x0649 || c === 0x06CC) return 'ي';
    if (c === 0x0643 || c === 0x06A9) return 'ك';
    if (c === 0x0629 || (c >= 0x06C0 && c <= 0x06C3) || c === 0x06D5) return 'ه';
    if (c === 0xFEFB || c === 0xFEFC) return 'لا';
    if (c === 0xFDF2) return 'الله';
    return String.fromCharCode(c);
  }
  function normIndex(raw) {
    raw = String(raw || '');
    var n = '', map = [], i, cs, k;
    for (i = 0; i < raw.length; i++) {
      cs = normChar(raw.charCodeAt(i));
      for (k = 0; k < cs.length; k++) {
        if (cs === ' ' && n.charAt(n.length - 1) === ' ') continue;
        n += cs.charAt(k); map.push(i);
      }
    }
    while (n.charAt(0) === ' ') { n = n.slice(1); map.shift(); }
    return { n: n, map: map };
  }
  function normText(raw) { return normIndex(raw).n; }
  var quranNorm = {};
  function surahNorm(s) {
    if (!quranNorm[s]) quranNorm[s] = (verses(s) || []).map(function (v) { return normIndex(v.ar || ''); });
    return quranNorm[s];
  }
  /* Golden highlight on the REAL (vocalised) text: the query is matched in normalised form and mapped back. */
  function hlAr(raw, key) {
    raw = String(raw || '');
    key = normText(key);
    if (!key) return esc(raw);
    var nm = normIndex(raw), hay = nm.n, out = '', pos = 0, from = 0, at, s0, s1;
    while ((at = hay.indexOf(key, from)) >= 0) {
      s0 = nm.map[at]; s1 = nm.map[at + key.length - 1] + 1;
      out += esc(raw.slice(pos, s0)) + '<u>' + esc(raw.slice(s0, s1)) + '</u>';
      pos = s1; from = at + key.length;
    }
    return out ? out + esc(raw.slice(pos)) : esc(raw);
  }

  /* ---------- Surah & Quran Word Search Sheet ---------- */
  function openSurahSheet(initialFocus) {
    ensureCSS();
    var hookFn = window.__qkSurahHook || null;
    var customActiveS = window.__qkSurahActiveId || null;
    var onlyHook = !!window.__qkSurahOnlyHook;
    window.__qkSurahHook = null;
    window.__qkSurahActiveId = null;
    window.__qkSurahOnlyHook = false;
    var old = document.getElementById('qkSurahOv'); if (old) QkL.close(old);
    var ov = document.createElement('div');
    ov.className = 'qkScrim' + (isRTL() ? '' : ' ltr'); ov.id = 'qkSurahOv';
    ov.innerHTML = '<div class="qkCard"><div class="qkHd"><b>' + IC.surah + ' ' + esc(T('هەڵبژاردنی سورەت و گەڕان', 'Sure & Verssuche', 'Surah & Word Search', 'السور والبحث في الآيات')) + '</b><button type="button" class="qkX" id="qkSx">✕</button></div>'
      + '<div class="qkSearch"><span>🔍</span><input id="qkQName" type="search" placeholder="' + esc(T('ناوی سورەت…', 'Surenname…', 'Surah name…', 'اسم السورة…')) + '" enterkeyhint="search"></div>'
      + '<div class="qkSearch"><span>🔍</span><input id="qkQWord" type="search" placeholder="' + esc(T('وشە لە ئایەتەکەدا…', 'Wort im Vers…', 'Word in ayah…', 'كلمة في الآية…')) + '" enterkeyhint="search"></div>'
      + '<div class="qkList" id="qkSBody" style="max-height:52vh"></div>'
      + '<button type="button" class="qkBack" id="qkSBack">‹ ' + esc(T('گەڕانەوە', 'Zurück', 'Back', 'رجوع')) + '</button></div>';
    document.body.appendChild(ov);
    QkL.push(ov, function () { ov.remove(); });
    ov.__onSel = hookFn;

    var qN = ov.querySelector('#qkQName'), qW = ov.querySelector('#qkQWord'), body = ov.querySelector('#qkSBody');

    function stGl(id) {
      var has = surahHasText(edition(), id);
      if (has === 'none') return '<span class="qkSdl no">—</span>';
      return has ? '<span class="qkSdl ok">✓</span>' : '<span class="qkSdl dl">⤓</span>';
    }
    function surahRow(m) {
      var nmAr = 'سُورَةُ ' + String(m.arabic || m.name || '');
      var cnt = m.versesCount || m.ayahs || (verses(m.id) || []).length || '';
      var meta = nd(cnt) + ' ' + T('ئایەت', 'Verse', 'ayahs', 'آيات');
      if (m.startPage) meta += ' · ' + T('ل ', 'S. ', 'p. ', 'ص ') + nd(m.startPage);
      var activeId = customActiveS || surah();
      return '<button type="button" class="qkSrow' + (m.id === activeId ? ' on' : '') + '" data-s="' + m.id + '">'
        + '<span class="qkSnum">' + nda(m.id) + '</span>'
        + '<span class="qkSmain"><b>' + esc(nmAr) + '</b><span>' + esc(meta) + '</span></span>'
        + (onlyHook ? '' : stGl(m.id)) + '</button>';
    }
    /* A word-search row shows a window of the ayah around the match (the full ayah is kept for the hub). */
    function wordRow(sId, aNum, raw, ni, key) {
      var at = ni.n.indexOf(key), lo = 0, hi = raw.length;
      if (at >= 0) {
        lo = Math.max(0, ni.map[at] - 24);
        hi = Math.min(raw.length, ni.map[at + key.length - 1] + 1 + 120);
      }
      return '<button type="button" class="qkSrow qkSword" data-s="' + sId + '" data-a="' + aNum + '">'
        + '<span class="qkSnum">' + nda(aNum) + '</span>'
        + '<span class="qkSmain"><b>' + esc(surahName(sId)) + ' · ' + esc(T('ئایەت', 'Vers', 'Ayah', 'الآية')) + ' ' + nda(aNum) + '</b>'
        + '<span class="qkAya">' + (lo > 0 ? '…' : '') + hlAr(raw.slice(lo, hi), key) + (hi < raw.length ? '…' : '') + '</span></span>'
        + stGl(sId) + '</button>';
    }

    function draw() {
      var nv = normText(qN.value.trim()), nw = normText(qW.value.trim());
      var L = surahList(), html = '';

      if (!nv && !nw) {
        html = '<div class="qkShint"><b>' + esc(T('📄 هەموو سورەتەکان', '📄 Alle Suren', '📄 All surahs', '📄 كل السور')) + '</b> · ' + nd(L.length) + '</div>';
        for (var i = 0; i < L.length; i++) html += surahRow(L[i]);
        body.innerHTML = html; wireRows(); return;
      }

      if (nv) {
        var low = qN.value.trim().toLowerCase(), nameHit = [];
        for (var j = 0; j < L.length; j++) {
          var m = L[j];
          var hay = normText(String(m.arabic || '') + ' ' + String(m.name || '') + ' ' + String(m.kurdish || '') + ' ' + String(m.germanMeaning || ''));
          if (hay.indexOf(nv) >= 0 || String(m.name || '').toLowerCase().indexOf(low) >= 0 || String(m.kurdish || '').indexOf(qN.value.trim()) >= 0 || String(m.id) === qN.value.trim()) {
            nameHit.push(m);
          }
        }
        if (nameHit.length) {
          html += '<div class="qkShint"><b>' + esc(T('📄 سورەتەکان', '📄 Suren', '📄 Surahs', '📄 السور')) + '</b></div>';
          for (var k = 0; k < nameHit.length; k++) html += surahRow(nameHit[k]);
        }
      }

      var key = nw || nv;
      if (key) {
        var res = [], cnt = 0;
        outer: for (var si = 0; si < L.length; si++) {
          var vv = verses(L[si].id), SN = surahNorm(L[si].id);
          for (var vi = 0; vi < vv.length; vi++) {
            if (SN[vi].n.indexOf(key) >= 0) {
              res.push(wordRow(L[si].id, vv[vi].num, vv[vi].ar || '', SN[vi], key));
              if (++cnt >= 45) break outer;
            }
          }
        }
        if (res.length) {
          html += '<div class="qkShint"><b>' + esc(T('📖 ئایەتەکان', '📖 Verse', '📖 Ayahs', '📖 الآيات')) + '</b> · ' + nd(res.length) + '</div>' + res.join('');
        }
      }

      if (!html) html = '<div class="qkNote">' + esc(T('هیچ نەدۆزرایەوە', 'Nichts gefunden', 'Nothing found', 'لم يتم العثور على نتائج')) + '</div>';
      body.innerHTML = html; wireRows();
    }

    function wireRows() {
      body.querySelectorAll('.qkSrow').forEach(function (r) {
        r.addEventListener('click', function () {
          var sId = parseInt(r.getAttribute('data-s'), 10);
          var aId = parseInt(r.getAttribute('data-a') || '1', 10);
          var fromWord = !!r.getAttribute('data-a');
          var jump = ov.__onSel;
          if (onlyHook && jump) {
            QkL.close(ov);
            try { jump(sId, aId || 1, fromWord); } catch (e) {}
            return;
          }
          st().tafsirSurah = sId;
          st().tafsirAyah = aId || 1;
          st().qkBasmala = !fromWord;
          st().__qkRepN = 0;
          try { var sel = document.getElementById('tafsirSurahSelect'); if (sel) sel.value = String(sId); } catch (e) {}
          QkL.close(ov);
          if (jump) { try { jump(sId, aId || 1); } catch (e) {} }
          paint(); sync();
        });
      });
    }

    qN.addEventListener('input', draw);
    qW.addEventListener('input', draw);
    function close() { QkL.close(ov); }
    ov.querySelector('#qkSx').addEventListener('click', close);
    ov.querySelector('#qkSBack').addEventListener('click', close);
    ov.addEventListener('click', function (ev) { if (ev.target === ov) close(); });
    draw();
    setTimeout(function () {
      try { (initialFocus === 'word' ? qW : qN).focus(); } catch (e) {}
    }, 100);
  }

  /* ---------- Pen & Typography Sheet ---------- */
  function openPen() {
    var old = document.getElementById('qkPenOv'); if (old) QkL.close(old);
    var p = fontPref(); for (var k in DEF_FONT) if (p[k] == null) p[k] = DEF_FONT[k];
    var ov = document.createElement('div');
    ov.className = 'qkScrim' + (isRTL() ? '' : ' ltr'); ov.id = 'qkPenOv';
    ov.innerHTML = '<div class="qkPenCard">'
      + '<div class="qkHd"><b>' + IC.pen + ' ' + esc(T('قەڵەم و نووسین', 'Schrift & Darstellung', 'Pen & writing', 'القلم والكتابة')) + '</b>'
      + '<button type="button" class="qkX" id="qkPenX">✕</button></div>'
      + '<div class="qkPreview"><span class="l1" id="qkPV">﴿ ' + esc(noBasm(verseAt(surah(), ayah()).ar || '')) + ' ﴾</span>'
      + '<span class="cap">' + esc(T('پێشبینینی ڕاستەقینە', 'Live-Vorschau', 'Live preview', 'معاينة مباشرة')) + '</span></div>'

      + '<div class="qkLab"><i>س</i>' + esc(T('قەبارەی دەق', 'Textgröße', 'Text size', 'حجم النص')) + '</div>'
      + '<div class="qkSlrow"><div class="qkSltop"><b id="qkSzV">' + nd(p.size) + '</b><span>' + esc(T('بچووک ← گەورە', 'klein ← groß', 'small ← large', 'صغير ← كبير')) + '</span></div>'
      + '<div class="qkSl"><input id="qkSz" type="range" min="12" max="32" value="' + p.size + '"></div></div>'

      + '<div class="qkLab"><i>ر</i>' + esc(T('بۆشایی نێوان دێڕ', 'Zeilenabstand', 'Line spacing', 'تباعد الأسطر')) + '</div>'
      + '<div class="qkSlrow"><div class="qkSltop"><b id="qkLhV">' + (p.lh / 100).toFixed(1) + '</b><span>' + esc(T('نێزیک ← فراوان', 'dicht ← weit', 'tight ← wide', 'ضيق ← واسع')) + '</span></div>'
      + '<div class="qkSl"><input id="qkLh" type="range" min="140" max="300" value="' + p.lh + '"></div></div>'

      + '<div class="qkLab"><i>ض</i>' + esc(T('ئەستووری نووسین', 'Schriftstärke', 'Font weight', 'سماكة الخط')) + '</div>'
      + '<div class="qkSlrow"><div class="qkSltop"><b id="qkWV">' + nd(p.w) + '</b><span>' + esc(T('ناسک ← تۆخ', 'dünn ← kräftig', 'thin ← bold', 'رفيع ← غامق')) + '</span></div>'
      + '<div class="qkSl"><input id="qkW" type="range" min="300" max="800" step="50" value="' + p.w + '"></div></div>'

      + '<div class="qkLab"><i>ف</i>' + esc(T('فۆنت بەپێی زمان', 'Schrift nach Sprache', 'Font by language', 'الخط حسب اللغة')) + '</div>'
      + '<div class="qkTabs" id="qkFLangs"></div>'
      + '<div id="qkFFonts" style="padding:2px 12px 4px"></div>'

      + '<div class="qkActs">'
      +   '<button type="button" class="qkBtn pri" id="qkPenOK">✓ ' + esc(T('جێبەجێکردن و گەڕانەوە', 'Übernehmen & zurück', 'Apply & back', 'تطبيق ورجوع')) + '</button>'
      +   '<button type="button" class="qkBtn sec" id="qkPenDef">↻ ' + esc(T('بنەڕەت', 'Standard', 'Default', 'افتراضي')) + '</button>'
      + '</div></div>';
    document.body.appendChild(ov);
    QkL.push(ov, function () { ov.remove(); });

    var cur = {}; for (var kk in p) cur[kk] = p[kk];

    function paintPreview() {
      var pv = ov.querySelector('#qkPV');
      if (pv) {
        pv.style.fontSize = (cur.size + 8) + 'px';
        pv.style.fontFamily = faceOf(cur);
        pv.style.lineHeight = String((cur.lh / 100) + 0.2);
        pv.style.fontWeight = cur.w;
      }
      ov.querySelector('#qkSzV').textContent = nd(cur.size);
      ov.querySelector('#qkLhV').textContent = (cur.lh / 100).toFixed(1);
      ov.querySelector('#qkWV').textContent = nd(cur.w);
      [['qkSz', cur.size], ['qkLh', cur.lh], ['qkW', cur.w]].forEach(function (pair) {
        var e = ov.querySelector('#' + pair[0]); if (!e) return;
        e.style.setProperty('--fill', ((e.value - e.min) / (e.max - e.min) * 100) + '%');
      });
    }
    function apply() { saveFont(cur); }

    [['qkSz', 'size'], ['qkLh', 'lh'], ['qkW', 'w']].forEach(function (pair) {
      var e = ov.querySelector('#' + pair[0]);
      if (e) e.addEventListener('input', function () {
        cur[pair[1]] = parseInt(e.value, 10);
        apply(); paintPreview();
      });
    });

    function paintFonts() {
      var tb = ov.querySelector('#qkFLangs'), list = ov.querySelector('#qkFFonts');
      tb.innerHTML = FONT_LANGS.map(function (L) {
        return '<button type="button" class="qkTab' + (cur.fl === L.id ? ' on' : '') + '" data-l="' + L.id + '">' + esc(L.tab()) + '</button>';
      }).join('');
      tb.querySelectorAll('.qkTab').forEach(function (b) {
        b.addEventListener('click', function () {
          cur.fl = b.getAttribute('data-l'); cur.fi = 0;
          apply(); paintFonts(); paintPreview();
        });
      });
      var lib = FONT_LIB[cur.fl] || FONT_LIB.ar;
      var smp = (FONT_LANGS.filter(function (L) { return L.id === cur.fl; })[0] || FONT_LANGS[0]).sample;
      list.innerHTML = lib.map(function (f, i) {
        return '<div class="qkFrow' + (cur.fi === i ? ' on' : '') + '" data-i="' + i + '">'
          + '<div class="sm" style="font-family:' + f.f + '">' + esc(smp) + '</div>'
          + '<div class="nm">' + esc(typeof f.n === 'function' ? f.n() : f.n) + '</div><div class="rd"></div></div>';
      }).join('');
      list.querySelectorAll('.qkFrow').forEach(function (row) {
        row.addEventListener('click', function () {
          cur.fi = parseInt(row.getAttribute('data-i'), 10);
          apply(); paintFonts(); paintPreview();
        });
      });
    }

    paintFonts(); paintPreview();

    ov.querySelector('#qkPenX').addEventListener('click', function () { QkL.close(ov); });
    ov.querySelector('#qkPenOK').addEventListener('click', function () { apply(); QkL.close(ov); });
    ov.querySelector('#qkPenDef').addEventListener('click', function () {
      cur = {}; for (var k2 in DEF_FONT) cur[k2] = DEF_FONT[k2];
      apply(); paintFonts(); paintPreview();
    });
    ov.addEventListener('click', function (ev) { if (ev.target === ov) { apply(); QkL.close(ov); } });
  }

  /* ---------- Unified Standalone Full-Screen Reader ---------- */
  /* ---------- Beautiful ayah picker sheet (top-bar button; the pen stays in the player menu) ---------- */
  function openAyahPickerSheet() {
    ensureCSS();
    var old = document.getElementById('qkAyahOv');
    if (old) { QkL.close(old); return; }
    var ov = document.createElement('div');
    ov.className = 'qkScrim' + (isRTL() ? '' : ' ltr');
    ov.id = 'qkAyahOv';
    document.body.appendChild(ov);
    QkL.push(ov, function () { ov.remove(); });

    function selectAyahFromPicker(n) {
      var V = verses(surah()), total = V.length || 1;
      n = Math.max(1, Math.min(total, n));
      var wasPlaying = document.body.classList.contains('qkPlaying');
      st().tafsirAyah = n;
      st().qkBasmala = (n === 1);
      st().__qkRepN = 0;
      playedKey = null;
      QkL.closeTop(true);
      paint();
      if (wasPlaying) playTafsirAyahNow(surah(), n, true);
      else if (window.currentTafsirAudio) {
        try { window.currentTafsirAudio.pause(); window.currentTafsirAudio.currentTime = 0; } catch (e) {}
        sync();
      }
      toast(T('ئایەتی ', 'Vers ', 'Ayah ', 'الآية ') + nda(n));
    }

    function draw() {
      var s = surah(), V = verses(s), total = V.length || 1, cur = ayah();
      var btns = '';
      for (var i = 1; i <= total; i++) {
        btns += '<button type="button" class="qkAb' + (i === cur ? ' on' : '') + '" data-a="' + i + '">' + nda(i) + '</button>';
      }
      ov.innerHTML = '<div class="qkCard qkAyPick">'
        + '<div class="qkHd">' + IC.surah + '<b>' + esc(surahName(s)) + ' · ' + esc(T('ئایەت', 'Vers', 'Ayah', 'الآية')) + ' ' + nda(cur) + ' / ' + nda(total) + '</b><button type="button" class="qkX" id="qkAyahX">✕</button></div>'
        + '<div class="qkAyNow">' + esc(T('ئایەتی ئێستا', 'Aktueller Vers', 'Current ayah', 'الآية الحالية')) + ': <b>﴿' + nda(cur) + '﴾</b></div>'
        + '<div class="qkAyGrid2">' + btns + '</div>'
        + '<button type="button" class="qkBack" id="qkAyahBack">‹ ' + esc(T('گەڕانەوە', 'Zurück', 'Back', 'رجوع')) + '</button>'
        + '</div>';
      var grid = ov.querySelector('.qkAyGrid2');
      var curBtn = grid.querySelector('.qkAb.on');
      if (curBtn) setTimeout(function () { try { curBtn.scrollIntoView({ block: 'center' }); } catch (e) {} }, 60);
      ov.querySelector('#qkAyahX').addEventListener('click', function () { QkL.closeTop(true); });
      ov.querySelector('#qkAyahBack').addEventListener('click', function () { QkL.closeTop(true); });
      grid.addEventListener('click', function (ev) {
        var b = ev.target.closest ? ev.target.closest('.qkAb') : null;
        if (!b) return;
        selectAyahFromPicker(parseInt(b.getAttribute('data-a'), 10) || 1);
      });
    }

    draw();
  }

  async function openReader(ed) {
    ensureCSS();
    ed = ed || edition();
    var old = document.getElementById('qkReaderOv'); if (old) QkL.close(old);
    var ov = document.createElement('div');
    ov.className = 'qkReader' + (isRTL() ? '' : ' ltr');
    ov.id = 'qkReaderOv';
    ov.innerHTML = '<div class="qkReaderHd">'
      + '<button type="button" class="qkChip gold" id="qkRName"><i class="fa-solid fa-book-open-reader"></i><span id="qkRNameT">' + esc(srcName(ed)) + ' ▾</span></button>'
      + '<button type="button" class="qkChip" id="qkRSearch" title="' + esc(T('گەڕان', 'Suche', 'Search', 'بحث')) + '"><i class="fa-solid fa-magnifying-glass"></i></button>'
      + '<button type="button" class="qkChip" id="qkRSurah"><i class="fa-solid fa-book-quran" style="color:#6ee7b7"></i><span id="qkRSurahT">' + esc(surahName(surah())) + '</span></button>'
      + '<button type="button" class="qkChip" id="qkRAyah"><span>' + esc(T('ئایەت', 'Vers', 'Ayah', 'آية')) + ' ' + nd(ayah()) + '</span></button>'
      + '<button type="button" class="qkChip" id="qkRVol"><i class="fa-solid fa-layer-group" style="color:#f0c46a"></i><span id="qkRVolT"></span></button>'
      + '<button type="button" class="qkPen" id="qkRPen" title="' + esc(T('قەڵەم', 'Schrift', 'Pen', 'القلم')) + '">' + IC.pen + '</button>'
      + '<button type="button" class="qkX" id="qkRX" style="margin-inline-start:auto">✕</button>'
      + '</div>'
      + '<div class="qkReaderBody" id="qkRBody"></div>'
      + '<div class="qkReaderFt">'
      +   '<button type="button" class="qkNav" id="qkRPrev">‹ ' + esc(T('پێشوو', 'Zurück', 'Prev', 'السابق')) + '</button>'
      +   '<span class="qkPos" id="qkRPos"></span>'
      +   '<button type="button" class="qkNav" id="qkRNext">' + esc(T('دواتر', 'Weiter', 'Next', 'التالي')) + ' ›</button>'
      + '</div>';
    document.body.appendChild(ov);
    QkL.push(ov, function () { ov.remove(); });
    applyFont();

    var body = ov.querySelector('#qkRBody');
    var mwCursor = { volIdx: 0, pageIdx: 0, syncedSurah: null };

    function syncMawahibCursorToSurah(s, a) {
      var mw = resolveMawahibForSurahAyah(s, a);
      if (mw) {
        mwCursor.volIdx = mw.volIdx;
        mwCursor.pageIdx = mw.pageIdx;
        mwCursor.syncedSurah = s + ':' + a;
      }
    }

    function volList() {
      if (ed === 'ar_mawahib' && window.MAWAHIB_TAFSIR && window.MAWAHIB_TAFSIR.volumes) {
        return window.MAWAHIB_TAFSIR.volumes.map(function (vObj, idx) {
          var sFirst = null;
          var sIdx = window.MAWAHIB_TAFSIR.surahIndex || {};
          Object.keys(sIdx).forEach(function (k) {
            if (sIdx[k][0] === (idx + 1) && (!sFirst || parseInt(k, 10) < sFirst)) sFirst = parseInt(k, 10);
          });
          return { v: idx + 1, s: sFirst || 1 };
        });
      }
      try {
        var BI = (typeof TAFSIR_BOOK_INDEX !== 'undefined') ? TAFSIR_BOOK_INDEX : window.TAFSIR_BOOK_INDEX;
        var map = BI && (BI[ed] || (ed === 'ar_ruh' ? BI.ruh : ed === 'nami' ? BI.nami : null));
        var first = {}, max = 0;
        if (map) {
          Object.keys(map).forEach(function (k) {
            var v = map[k] && map[k][0];
            if (v == null) return;
            if (!first[v]) first[v] = parseInt(k, 10);
            if (v > max) max = v;
          });
        }
        if (!max) max = (ed === 'ar_mawahib') ? 7 : (ed === 'nami' ? 3 : 1);
        var out = [];
        for (var v2 = 1; v2 <= max; v2++) out.push({ v: v2, s: first[v2] || 1 });
        return out;
      } catch (e) { return [{ v: 1, s: 1 }]; }
    }

    function curVol(ent) {
      if (ed === 'ar_mawahib') return (mwCursor.volIdx || 0) + 1;
      if (ent && ent.vol) return ent.vol;
      try {
        var BI = (typeof TAFSIR_BOOK_INDEX !== 'undefined') ? TAFSIR_BOOK_INDEX : window.TAFSIR_BOOK_INDEX;
        var map = BI && (BI[ed] || (ed === 'ar_ruh' ? BI.ruh : ed === 'nami' ? BI.nami : null));
        var rec = map && map[String(surah())];
        return (rec && rec[0]) || 1;
      } catch (e) { return 1; }
    }

    function openVolPicker() {
      var oldV = document.getElementById('qkVolOv'); if (oldV) { QkL.close(oldV); return; }
      var o = document.createElement('div');
      o.id = 'qkVolOv'; o.className = 'qkScrim' + (isRTL() ? '' : ' ltr');
      var vols = volList();
      var list = vols.map(function (it) {
        return '<button type="button" class="qkSrow" data-v="' + it.v + '" data-s="' + (it.s || 1) + '">'
          + '<span class="qkSnum">' + nda(it.v) + '</span>'
          + '<span class="qkSmain"><b>' + esc(T('بەرگ', 'Band', 'Volume', 'المجلد')) + ' ' + nd(it.v) + '</b>'
          + '<span>' + (it.s ? esc(surahName(it.s)) : '') + '</span></span></button>';
      }).join('');
      o.innerHTML = '<div class="qkCard"><div class="qkHd"><b>' + esc(T('هەڵبژاردنی بەرگ', 'Band wählen', 'Choose volume', 'اختيار المجلد')) + '</b>'
        + '<button type="button" class="qkX" id="qkVolX">✕</button></div>'
        + '<div class="qkList" style="max-height:56vh">' + list + '</div>'
        + '<button type="button" class="qkBack" id="qkVolBack">‹ ' + esc(T('گەڕانەوە', 'Zurück', 'Back', 'رجوع')) + '</button></div>';
      document.body.appendChild(o);
      QkL.push(o, function () { o.remove(); });
      function close() { QkL.close(o); }
      o.querySelector('#qkVolX').addEventListener('click', close);
      o.querySelector('#qkVolBack').addEventListener('click', close);
      o.addEventListener('click', function (ev) { if (ev.target === o) close(); });
      o.querySelectorAll('.qkSrow').forEach(function (r) {
        r.addEventListener('click', function () {
          var vNum = parseInt(r.getAttribute('data-v'), 10) || 1;
          var sId = parseInt(r.getAttribute('data-s'), 10) || 1;
          st().tafsirSurah = sId; st().tafsirAyah = 1;
          if (ed === 'ar_mawahib') {
            mwCursor.volIdx = vNum - 1;
            mwCursor.pageIdx = 0;
            mwCursor.syncedSurah = sId + ':1';
          }
          close(); paintReader(); paint();
        });
      });
    }

    function openReaderAyahPicker() {
      var oldA = document.getElementById('qkRAyahOv'); if (oldA) { QkL.close(oldA); return; }
      var o = document.createElement('div');
      o.id = 'qkRAyahOv'; o.className = 'qkScrim' + (isRTL() ? '' : ' ltr');
      var V = verses(surah()), total = V.length || 7, curA = ayah();
      var btns = '';
      for (var i = 1; i <= total; i++) {
        btns += '<button type="button" class="qkAgBtn' + (i === curA ? ' on' : '') + '" data-a="' + i + '">' + nda(i) + '</button>';
      }
      o.innerHTML = '<div class="qkCard"><div class="qkHd"><b>' + esc(surahName(surah()) + ' · ' + T('هەڵبژاردنی ئایەت', 'Vers wählen', 'Choose Ayah', 'اختيار الآية')) + '</b>'
        + '<button type="button" class="qkX" id="qkAgX">✕</button></div>'
        + '<div class="qkAyahGrid">' + btns + '</div>'
        + '<button type="button" class="qkBack" id="qkAgBack">‹ ' + esc(T('گەڕانەوە', 'Zurück', 'Back', 'رجوع')) + '</button></div>';
      document.body.appendChild(o);
      QkL.push(o, function () { o.remove(); });
      function close() { QkL.close(o); }
      o.querySelector('#qkAgX').addEventListener('click', close);
      o.querySelector('#qkAgBack').addEventListener('click', close);
      o.addEventListener('click', function (ev) { if (ev.target === o) close(); });
      o.querySelectorAll('.qkAgBtn').forEach(function (b) {
        b.addEventListener('click', function () {
          var na = parseInt(b.getAttribute('data-a'), 10) || 1;
          st().tafsirAyah = na;
          if (ed === 'ar_mawahib') syncMawahibCursorToSurah(surah(), na);
          close(); paintReader(); paint();
        });
      });
    }

    async function paintReader() {
      ed = edition();
      var s = surah(), a = ayah();
      ov.querySelector('#qkRNameT').textContent = srcName(ed) + ' ▾';
      ov.querySelector('#qkRSurahT').textContent = surahName(s);
      ov.querySelector('#qkRAyah span').textContent = T('ئایەت', 'Vers', 'Ayah', 'آية') + ' ' + nd(a);

      var volBtn = ov.querySelector('#qkRVol');
      function wireRetry() {
        once(body.querySelector('#qkRRetry'), 'click', function () {
          var btn = this;
          if (btn.disabled) return;
          btn.disabled = true;
          btn.textContent = '…';
          downloadEditionSurah(ed, s).then(function (ok) { if (!ok) toast(MSG.net()); paintReader(); });
        });
      }
      var retryHtml = '<div style="margin-top:8px"><button type="button" class="qkExp" id="qkRRetry">⤓ ' + esc(T('داگرتن', 'Laden', 'Download', 'تنزيل')) + '</button></div>';
      if (ed === 'ar_mawahib') {
        body.innerHTML = '<div class="qkNote">' + esc(T('چاوەڕوان بە…', 'Wird geladen…', 'Loading…', 'جارٍ التحميل…')) + '</div>';
        var M = await ensureMawahibData();
        if (mwCursor.syncedSurah !== (s + ':' + a)) syncMawahibCursorToSurah(s, a);
        var vol = M && M.volumes && M.volumes[mwCursor.volIdx];
        var pg = vol && vol.pages && vol.pages[mwCursor.pageIdx];
        var vNum = mwCursor.volIdx + 1;
        var vAyah = verseAt(s, a);
        volBtn.style.display = '';
        volBtn.disabled = !vol;
        ov.querySelector('#qkRVolT').textContent = T('بەرگ', 'Band', 'Vol', 'ج') + ' ' + nd(vNum);
        var mwHead = '<div class="qkHead">' + esc(surahName(s)) + '</div>'
          + '<div class="qkRAyahBox">﴿ ' + esc(noBasm(vAyah.ar || '')) + ' ﴾</div>';
        if (M && M.surahIndex && !M.surahIndex[String(s)]) {
          /* Surah al-Hajj is not in the printed source: volume 5 ends with Al-Anbiya, volume 6 starts with Al-Mu'minun. */
          volBtn.disabled = true;
          ov.querySelector('#qkRPos').textContent = '—';
          body.innerHTML = mwHead + '<div class="qkNote">' + esc(MSG.missing()) + '</div>';
        } else if (!vol || !pg) {
          volBtn.disabled = true;
          ov.querySelector('#qkRPos').textContent = '—';
          body.innerHTML = mwHead + '<div class="qkNote">' + esc(MSG.offline()) + retryHtml + '</div>';
          wireRetry();
        } else {
          ov.querySelector('#qkRPos').textContent = T('بەرگ', 'Band', 'Vol', 'ج') + ' ' + nd(vNum) + ' · ' + T('ل', 'S.', 'p.', 'ص') + ' ' + nd(pg.p);
          body.innerHTML = mwHead
            + '<div class="qkRCite"><span>مواهب الرحمن · ' + esc(T('بەرگ', 'Band', 'Vol', 'المجلد')) + ' ' + nd(vNum) + ' · ' + esc(T('لاپەڕە', 'Seite', 'Page', 'صفحة')) + ' ' + nd(pg.p) + '</span></div>'
            + (pg.paras ? pg.paras.map(function (pr) { return '<p>' + esc(pr) + '</p>'; }).join('') : '<div class="qkNote">—</div>');
        }
        body.scrollTop = 0;
        applyFont();
        return;
      }

      var ent = DETAIL[ed]
        ? await detailEntry(ed, s, a)
        : { text: await simpleText(ed, s, a), vol: null, page: null };

      var vNow = curVol(ent);
      volBtn.disabled = false;
      if (ed === 'nami' || ed === 'ar_ruh') {
        volBtn.style.display = '';
        ov.querySelector('#qkRVolT').textContent = T('بەرگ', 'Band', 'Vol', 'ج') + ' ' + nd(vNow);
      } else {
        volBtn.style.display = 'none';
      }

      ov.querySelector('#qkRPos').textContent = (ent && ent.vol && ent.page)
        ? (T('بەرگ', 'Band', 'Vol', 'ج') + ' ' + nd(ent.vol) + ' · ' + T('ل', 'S.', 'p.', 'ص') + ' ' + nd(ent.page))
        : (T('ئایەت', 'Vers', 'Ayah', 'آية') + ' ' + nd(a) + ' / ' + nd((verses(s) || []).length || 1));

      var vObj = verseAt(s, a);
      var citeHtml = '';
      if (ent && (ent.vol || ent.linked)) {
        citeHtml = '<div class="qkRCite">'
          + (ent.vol ? '<span>' + esc(srcName(ed)) + ' · ' + esc(T('بەرگ', 'Band', 'Vol', 'ج')) + ' ' + nd(ent.vol) + (ent.page ? ' · ' + esc(T('ل', 'S.', 'p.', 'ص')) + ' ' + nd(ent.page) : '') + '</span>' : '')
          + (ent.linked ? '<span>' + esc(T('پەیوەست بە ئایەتی ', 'Verbunden mit Vers ', 'Linked with ayah ', 'مرتبط بالآية ')) + nda(ent.linked) + '</span>' : '')
          + '</div>';
      }
      var note = ent && ent.missing ? MSG.missing() : (ent && ent.offline ? MSG.offline() : MSG.noText());
      body.innerHTML = '<div class="qkHead">' + esc(surahName(s)) + ' · ' + esc(T('ئایەت', 'Vers', 'Ayah', 'الآية')) + ' ' + nda(a) + '</div>'
        + '<div class="qkRAyahBox">﴿ ' + esc(noBasm(vObj.ar || '')) + ' ﴾</div>'
        + citeHtml
        + (ent && ent.text
          ? paras(ent.text)
          : '<div class="qkNote">' + esc(note) + (ent && ent.offline ? retryHtml : '') + '</div>');
      if (ent && ent.offline && !ent.text) wireRetry();
      body.scrollTop = 0;
      applyFont();
    }

    function stepReader(dir) {
      if (ed === 'ar_mawahib' && window.MAWAHIB_TAFSIR && !(window.MAWAHIB_TAFSIR.surahIndex || {})[String(surah())]) return; /* surah not in the source */
      if (ed === 'ar_mawahib' && window.MAWAHIB_TAFSIR && window.MAWAHIB_TAFSIR.volumes) {
        var vols = window.MAWAHIB_TAFSIR.volumes;
        var np = mwCursor.pageIdx + dir;
        if (np < 0) {
          if (mwCursor.volIdx > 0) {
            mwCursor.volIdx--;
            mwCursor.pageIdx = Math.max(0, vols[mwCursor.volIdx].pages.length - 1);
          } else return;
        } else if (np >= vols[mwCursor.volIdx].pages.length) {
          if (mwCursor.volIdx < vols.length - 1) {
            mwCursor.volIdx++;
            mwCursor.pageIdx = 0;
          } else return;
        } else {
          mwCursor.pageIdx = np;
        }
        mwCursor.syncedSurah = surah() + ':' + ayah();
        paintReader();
        return;
      }
      var s = surah(), V = verses(s), total = V.length || 1;
      var na = ayah() + dir;
      if (na < 1 || na > total) return;
      st().tafsirAyah = na;
      paintReader();
      paint();
    }

    ov.querySelector('#qkRX').addEventListener('click', function () { QkL.close(ov); });
    ov.querySelector('#qkRName').addEventListener('click', function () {
      if (typeof window.openTafsirSourcePickerModal === 'function') window.openTafsirSourcePickerModal();
    });
    ov.querySelector('#qkRSurah').addEventListener('click', function () {
      window.__qkSurahHook = function (sId, aId) {
        if (ed === 'ar_mawahib') syncMawahibCursorToSurah(sId, aId || 1);
        paintReader();
      };
      openSurahSheet('name');
    });
    ov.querySelector('#qkRSearch').addEventListener('click', function () {
      window.__qkSurahHook = function (sId, aId) {
        if (ed === 'ar_mawahib') syncMawahibCursorToSurah(sId, aId || 1);
        paintReader();
      };
      openSurahSheet('word');
    });
    ov.querySelector('#qkRAyah').addEventListener('click', openReaderAyahPicker);
    ov.querySelector('#qkRVol').addEventListener('click', openVolPicker);
    ov.querySelector('#qkRPen').addEventListener('click', openPen);
    ov.querySelector('#qkRPrev').addEventListener('click', function () { stepReader(-1); });
    ov.querySelector('#qkRNext').addEventListener('click', function () { stepReader(1); });

    ov.__repaint = paintReader;
    await paintReader();
  }

  /* ---------- Dedicated Tafsir Audio Engine & Morphing Corner Player (#qkPl) ---------- */
  var plMounted = false;
  var playedKey = null;
  var hookedAudio = null;
  var everPlayed = false;

  function activeQari() {
    try { return (st().qari) || localStorage.getItem('quran_qari') || 'Alafasy_128kbps'; }
    catch (e) { return 'Alafasy_128kbps'; }
  }

  function audioEl() {
    if (window.currentTafsirAudio) return window.currentTafsirAudio;
    if (hookedAudio && !hookedAudio.ended) return hookedAudio;
    return window.mainQuranAudio || hookedAudio || document.querySelector('audio');
  }

  function bindAudioEvents(a) {
    if (!a || hookedAudio === a) return a;
    if (hookedAudio) {
      try {
        hookedAudio.removeEventListener('timeupdate', onTime);
        hookedAudio.removeEventListener('play', onTime);
        hookedAudio.removeEventListener('pause', onTime);
        hookedAudio.removeEventListener('ended', onAyahEnd);
      } catch (e) {}
    }
    hookedAudio = a;
    try {
      a.addEventListener('timeupdate', onTime);
      a.addEventListener('play', onTime);
      a.addEventListener('pause', onTime);
      a.addEventListener('ended', onAyahEnd);
    } catch (e) {}
    return a;
  }

  async function playTafsirAyahNow(sNum, aNum, forceRestart) {
    var s = parseInt(sNum, 10) || surah();
    var a = parseInt(aNum, 10) || ayah();
    var q = activeQari();
    var fullKey = s + ':' + a + ':' + q;

    var curAud = window.currentTafsirAudio;
    if (!forceRestart && curAud && playedKey === fullKey && curAud.paused && !curAud.ended && curAud.currentTime > 0) {
      bindAudioEvents(curAud);
      curAud.play().catch(function () {});
      sync();
      return;
    }

    if (curAud) {
      try { curAud.pause(); } catch (e) {}
    }
    if (window.mainQuranAudio && !window.mainQuranAudio.paused) {
      try { window.mainQuranAudio.pause(); } catch (e) {}
    }

    var sStr = String(s).padStart(3, '0');
    var aStr = String(a).padStart(3, '0');
    var cacheKey = q + '_' + sStr + aStr;
    var primaryUrl = (window.offlineAudioMemoryBlobs && window.offlineAudioMemoryBlobs[cacheKey]) || null;
    if (!primaryUrl && window.CornerPlayer && typeof window.CornerPlayer.hydrateCachedAyahBlob === 'function') {
      try { primaryUrl = await window.CornerPlayer.hydrateCachedAyahBlob(q, s, a); } catch (e) {}
    }
    if (!primaryUrl) primaryUrl = 'https://everyayah.com/data/' + q + '/' + sStr + aStr + '.mp3';
    var fallbackUrl = 'https://everyayah.com/data/Alafasy_128kbps/' + sStr + aStr + '.mp3';

    var aud = new Audio(primaryUrl);
    aud.playbackRate = (st().speed && isFinite(st().speed)) ? st().speed : 1.0;
    window.currentTafsirAudio = aud;
    window.currentTafsirPlayingKey = s + ':' + a;
    playedKey = fullKey;
    everPlayed = true;
    bindAudioEvents(aud);

    /* One state machine for primary → fallback → failure. A load that fails never leaves the UI «playing». */
    var stage = 'primary', stageAt = Date.now();
    function giveUp() {
      if (window.currentTafsirAudio !== aud) return;
      try { aud.pause(); } catch (e) {}
      playedKey = null;
      window.currentTafsirPlayingKey = null;
      sync();
      toast(T('دەنگ بەردەست نییە — ئینتەرنێت پێویستە یان دەنگی ئەم سورەتە دابگرە', 'Audio nicht verfügbar – Internet nötig oder die Sure vorher herunterladen', 'Audio unavailable – connect to the internet or download this surah first', 'الصوت غير متاح – اتصل بالإنترنت أو نزّل هذه السورة أولًا'));
    }
    function onFail() {
      if (window.currentTafsirAudio !== aud || stage === 'dead') return;
      /* The error event and the rejected play() report the same failure — act on it once. */
      if (stage === 'fallback' && Date.now() - stageAt < 800) return;
      if (stage === 'primary') {
        stage = 'fallback'; stageAt = Date.now();
        try { aud.src = fallbackUrl; aud.load(); } catch (e) {}
        aud.play().then(function () { sync(); }).catch(onFail);
        return;
      }
      stage = 'dead';
      giveUp();
    }
    aud.addEventListener('error', onFail);
    aud.play().then(function () { sync(); }).catch(function (err) {
      if (window.currentTafsirAudio !== aud) return;
      if (err && err.name === 'NotAllowedError') { stage = 'dead'; sync(); return; } /* autoplay blocked: stay paused */
      onFail();
    });
    sync();
  }
  window.playTafsirAyahNow = playTafsirAyahNow;

  function togglePlay() {
    var s = surah(), a = ayah(), q = activeQari();
    var fullKey = s + ':' + a + ':' + q;
    var curAud = window.currentTafsirAudio;
    if (curAud && !curAud.paused && !curAud.ended) {
      curAud.pause();
      sync();
      return;
    }
    if (curAud && playedKey === fullKey && curAud.paused && !curAud.ended && curAud.currentTime > 0) {
      bindAudioEvents(curAud);
      curAud.play().catch(function () {});
      sync();
      return;
    }
    playTafsirAyahNow(s, a, true);
  }

  function onTime() { try { sync(); } catch (e) {} }

  function onAyahEnd() {
    var m = repMode(), sObj = st();
    if (m === 'inf' || (typeof m === 'number' && m > 1)) {
      sObj.__qkRepN = (sObj.__qkRepN || 0) + 1;
      if (m === 'inf' || sObj.__qkRepN < m) {
        setTimeout(function () {
          playTafsirAyahNow(surah(), ayah(), true);
        }, 360);
        return;
      }
    }
    sObj.__qkRepN = 0;
    window.currentTafsirPlayingKey = null;
    sync();
  }

  var P_TITLE = {
    surah: function () { return T('سورەت', 'Sure', 'Surah', 'السورة'); },
    qari: function () { return T('قاری', 'Rezitator', 'Reciter', 'القارئ'); },
    tafsir: function () { return T('تەفسیر', 'Tafsir', 'Tafsir', 'التفسير'); },
    pen: function () { return T('قەڵەم', 'Schrift', 'Pen', 'القلم'); }
  };

  function refreshPlayerLabels() {
    var pl = document.getElementById('qkPl');
    if (!pl) return;
    ['surah', 'qari', 'tafsir', 'pen'].forEach(function (act) {
      var sEl = pl.querySelector('.qkBub[data-act="' + act + '"] s');
      if (sEl && P_TITLE[act]) sEl.textContent = P_TITLE[act]();
    });
    var hint = pl.querySelector('.qkDialHint');
    if (hint) hint.textContent = T('بکێشە بۆ گەڕان · لێبدە بۆ هەڵبژاردن', 'Ziehen zum Drehen · Tippen zum Wählen', 'Drag to spin · Tap to pick', 'اسحب للتدوير · اضغط للاختيار');
  }

  var PL_SCALE = 1.24;
  var dialState = null;

  function restRect() {
    var pl = document.getElementById('qkPl');
    if (!pl) return { cx: (window.innerWidth || 390) - 49, cy: (window.innerHeight || 740) - 95 };
    var saved = pl.style.transform;
    pl.classList.add('dragging');
    pl.style.transform = '';
    var r = pl.getBoundingClientRect();
    pl.style.transform = saved;
    void pl.offsetWidth;
    pl.classList.remove('dragging');
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, left: r.left, top: r.top, w: r.width, h: r.height };
  }

  /* Move #qkPl STRICTLY STRAIGHT UP (dx = 0) per DECISIONS.md ★1 */
  function upTargetDelta() {
    var H = window.innerHeight || 740;
    var rr = restRect();
    var targetCy = Math.max(185, Math.min(H - 195, rr.cy - 155));
    return { dx: 0, dy: Math.min(-115, targetCy - rr.cy), cx: rr.cx, cy: targetCy };
  }

  function plToUp(on) {
    var pl = document.getElementById('qkPl'); if (!pl) return;
    pl.classList.remove('dragging');
    if (on) {
      var u = upTargetDelta();
      pl.style.transform = 'translate(0px,' + u.dy.toFixed(0) + 'px) scale(' + PL_SCALE + ')';
    } else {
      pl.style.transform = '';
    }
  }

  function plToCenter(on) {
    var pl = document.getElementById('qkPl'); if (!pl) return;
    pl.classList.remove('dragging');
    if (on) {
      var W = window.innerWidth || 390, H = window.innerHeight || 740;
      var rr = restRect();
      var dx = (W / 2) - rr.cx;
      var dy = (H * 0.46) - rr.cy;
      pl.style.transform = 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px) scale(' + PL_SCALE + ')';
    } else {
      pl.style.transform = '';
    }
  }

  function layoutArc() {
    var pl = document.getElementById('qkPl'); if (!pl) return;
    var W = window.innerWidth || 390, H = window.innerHeight || 740;
    var u = upTargetDelta();
    var centerX = u.cx, centerY = u.cy;
    var list = pl.querySelectorAll('.qkBub');
    /* 4 medallions in a spacious semicircle on the LEFT of the raised right-side player */
    var ANGLES = [248, 203, 157, 112];
    var R = Math.min(128, Math.max(96, Math.min(W * 0.32, H * 0.22)));
    var maxLeftRoom = (centerX - 88) / 0.93;
    var maxTopRoom = (centerY - 46) / 0.94;
    var maxBotRoom = (H - centerY - 46) / 0.94;
    R = Math.max(76, Math.min(R, maxLeftRoom, maxTopRoom, maxBotRoom));
    pl.style.setProperty('--qkOrbit', ((R / PL_SCALE) * 2).toFixed(1) + 'px');
    Array.prototype.forEach.call(list, function (b, i) {
      var rad = (ANGLES[i] || 180) * Math.PI / 180;
      var lx = (Math.cos(rad) * R) / PL_SCALE;
      var ly = (Math.sin(rad) * R) / PL_SCALE;
      b.style.left = lx.toFixed(1) + 'px';
      b.style.top = ly.toFixed(1) + 'px';
    });
    /* decorative gradient arc connecting the four bubbles (graphics only) */
    var arc = pl.querySelector('.qkMenuArc');
    if (arc) {
      var sz = Math.ceil(R + 42);
      arc.setAttribute('width', sz * 2);
      arc.setAttribute('height', sz * 2);
      arc.setAttribute('viewBox', '0 0 ' + (sz * 2) + ' ' + (sz * 2));
      arc.style.left = -sz + 'px';
      arc.style.top = -sz + 'px';
      function pa(a) { var r = a * Math.PI / 180; return [sz + Math.cos(r) * R, sz + Math.sin(r) * R]; }
      var A0 = pa(ANGLES[0]), A3 = pa(ANGLES[ANGLES.length - 1]);
      arc.innerHTML = '<defs><linearGradient id="qkMenuArcG" x1="0" y1="0" x2="0" y2="1">'
        + '<stop offset="0" stop-color="rgba(178,132,255,.55)"/><stop offset="1" stop-color="rgba(255,204,110,.6)"/></linearGradient></defs>'
        + '<path d="M ' + A0[0].toFixed(1) + ' ' + A0[1].toFixed(1) + ' A ' + R + ' ' + R + ' 0 0 0 ' + A3[0].toFixed(1) + ' ' + A3[1].toFixed(1) + '" stroke="url(#qkMenuArcG)" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-dasharray="1 9" opacity=".55"/>';
    }
  }

  /* ---------- Curved Ayah Dial (Arabic numerals ٠١٢٣٤٥٦٧٨٩) ----------
     7 numbers, tight, on the SAME left arc as the player menu (no centre jump). */
  var DIAL_STEP = 22, DIAL_N = 7;
  function dialGeom() {
    var W = window.innerWidth || 390, H = window.innerHeight || 740;
    var u = upTargetDelta();
    var cx = u.cx, cy = u.cy;
    var R = Math.min(128, Math.max(96, Math.min(W * 0.32, H * 0.22)));
    return Math.max(76, Math.min(R, (cx - 88) / 0.93, (cy - 46) / 0.94, (H - cy - 46) / 0.94));
  }

  function buildDial(animate) {
    var host = document.getElementById('qkDial'); if (!host) return;
    var V = verses(surah()), total = V.length || 1;
    var base = dialState ? dialState.base : ayah();
    var DIAL_R = dialGeom();
    var half = (DIAL_N - 1) / 2;
    var items = [];
    for (var i = -half; i <= half; i++) {
      var n = base + i;
      if (n < 1 || n > total) continue;
      items.push({ n: n, i: i });
    }
    /* Left-side arc, centred on 180° like the menu bubbles — tight 22° steps, a dashed base arc,
       a golden progress arc up to the current number and small dots between the medallions. */
    var mid = (items.length - 1) / 2;
    var size = Math.ceil(DIAL_R + 26);
    function pt(ang, r) { var rr = ang * Math.PI / 180; return [size + Math.cos(rr) * (r || DIAL_R), size + Math.sin(rr) * (r || DIAL_R)]; }
    function f(p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }
    var angOf = function (k) { return 180 + ((k - mid) * DIAL_STEP); };
    var p0 = pt(angOf(0)), p1 = pt(angOf(items.length - 1));
    var svg = '<svg class="qkDialArc" width="' + (size * 2) + '" height="' + (size * 2) + '" style="left:' + (-size) + 'px;top:' + (-size) + 'px" viewBox="0 0 ' + (size * 2) + ' ' + (size * 2) + '" fill="none">'
      + '<path d="M ' + f(p0) + ' A ' + DIAL_R + ' ' + DIAL_R + ' 0 0 1 ' + f(p1) + '" stroke="rgba(246,222,157,.30)" stroke-width="1.6" stroke-dasharray="2 8" stroke-linecap="round"/>';
    var kc = -1;
    items.forEach(function (it, k) { if (it.n === base) kc = k; });
    if (kc > 0) {
      var pc = pt(angOf(kc));
      svg += '<path d="M ' + f(p0) + ' A ' + DIAL_R + ' ' + DIAL_R + ' 0 0 1 ' + f(pc) + '" stroke="rgba(255,214,110,.16)" stroke-width="5" stroke-linecap="round"/>'
           + '<path d="M ' + f(p0) + ' A ' + DIAL_R + ' ' + DIAL_R + ' 0 0 1 ' + f(pc) + '" stroke="rgba(255,214,110,.6)" stroke-width="2" stroke-linecap="round"/>';
    }
    for (var dd = 0; dd < items.length - 1; dd++) {
      var pdot = pt(angOf(dd) + DIAL_STEP / 2);
      svg += '<circle class="qkDialDot" cx="' + pdot[0].toFixed(1) + '" cy="' + pdot[1].toFixed(1) + '" r="2.4"/>';
    }
    svg += '</svg>';
    var html = svg;
    items.forEach(function (it, k) {
      var ang = 180 + ((k - mid) * DIAL_STEP);
      var rad = ang * Math.PI / 180;
      var x = Math.cos(rad) * DIAL_R, y = Math.sin(rad) * DIAL_R;
      var cls = 'qkDn' + (animate ? ' in' : '') + (it.n === base ? ' on' : (Math.abs(it.i) > 2 ? ' far' : ''));
      var st = 'left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;';
      if (animate) st += 'animation-delay:' + (0.04 + k * 0.045).toFixed(2) + 's;';
      html += '<span class="' + cls + '" data-a="' + it.n + '" style="' + st + '">' + nda(it.n) + '</span>';
    });
    host.innerHTML = html;
  }

  function dialScroll(amount, dir) {
    if (!dialState) return;
    var V = verses(surah()), total = V.length || 1;
    var nb = Math.max(1, Math.min(total, dialState.base + (amount || 1) * (dir || 1)));
    if (nb === dialState.base) return;
    dialState.base = nb;
    buildDial(false);
  }

  function clearDial() {
    var host = document.getElementById('qkDial');
    if (host) host.innerHTML = '';
    dialState = null;
  }

  function closeGesturesSoft() {
    document.body.classList.remove('qkPlUp', 'qkPlDial');
    var pl = document.getElementById('qkPl');
    if (pl) { pl.classList.remove('dragging'); pl.style.transform = ''; }
    clearDial();
    if (document.body.__qkMenuL) {
      var s = document.body.__qkMenuL;
      document.body.__qkMenuL = null;
      QkL.close(s);
    }
  }

  function closeGestures() {
    var was = document.body.classList.contains('qkPlUp') || document.body.classList.contains('qkPlDial');
    closeGesturesSoft();
    return was;
  }

  function pushStickyLayer() {
    if (!document.body.__qkMenuL) {
      var s = { sticky: 1 };
      document.body.__qkMenuL = s;
      QkL.push(s, function () {
        document.body.__qkMenuL = null;
        document.body.classList.remove('qkPlUp', 'qkPlDial');
        var pl = document.getElementById('qkPl');
        if (pl) { pl.classList.remove('dragging'); pl.style.transform = ''; }
        clearDial();
      });
    }
  }

  function openMenu() {
    clearDial();
    document.body.classList.remove('qkPlDial');
    document.body.classList.add('qkPlUp');
    refreshPlayerLabels();
    layoutArc();
    plToUp(true);
    pushStickyLayer();
    sync();
  }

  function openDial() {
    document.body.classList.remove('qkPlUp');
    document.body.classList.add('qkPlDial');
    refreshPlayerLabels();
    plToUp(true);            /* the dial opens on the same raised spot as the menu — numbers arc to the LEFT */
    dialState = { base: ayah() };
    buildDial(true);
    pushStickyLayer();
  }

  function toggleDial() {
    if (document.body.classList.contains('qkPlDial')) { closeGesturesSoft(); return; }
    openDial();
  }

  function mountPlayer() {
    if (plMounted || !document.getElementById('paneTafsir')) return;
    plMounted = true;
    ensureCSS();
    var el = document.createElement('div');
    el.className = 'qkPl'; el.id = 'qkPl';
    var bubbles = ''
      + '<button type="button" class="qkBub qkB1" data-act="surah"><span class="o">' + IC.surah + '</span><s>' + esc(P_TITLE.surah()) + '</s></button>'
      + '<button type="button" class="qkBub qkB2" data-act="qari"><span class="o">' + IC.qari + '</span><s>' + esc(P_TITLE.qari()) + '</s></button>'
      + '<button type="button" class="qkBub qkB3" data-act="tafsir"><span class="o">' + IC.tafsir + '</span><s>' + esc(P_TITLE.tafsir()) + '</s></button>'
      + '<button type="button" class="qkBub qkB4" data-act="pen"><span class="o">' + IC.pen + '</span><s>' + esc(P_TITLE.pen()) + '</s></button>';
    el.innerHTML = ''
      + '<div class="qkArcw">'
      +   bubbles
      +   '<div class="qkDial" id="qkDial"></div>'
      +   '<div class="qkDialHint">' + esc(T('بکێشە بۆ گەڕان · لێبدە بۆ هەڵبژاردن', 'Ziehen zum Drehen · Tippen zum Wählen', 'Drag to spin · Tap to pick', 'اسحب للتدوير · اضغط للاختيار')) + '</div>'
      +   '<div class="qkArrows">'
      +     '<button type="button" class="qkAr" id="qkArL" title="' + esc(T('دواتر', 'Weiter', 'Next', 'التالي')) + '">◂</button>'
      +     '<button type="button" class="qkAr r" id="qkArR" title="' + esc(T('پێشوو', 'Zurück', 'Previous', 'السابق')) + '">▸</button>'
      +   '</div>'
      +   '<button type="button" class="qkMini star mm1" id="qkStar" title="' + esc(T('پاشەکەوتکردنی ئایەت و تەفسیر', 'Vers & Tafsir speichern', 'Save ayah & tafsir', 'حفظ الآية والتفسير')) + '">☆</button>'
      +   '<button type="button" class="qkMini mm3" id="qkRep" title="' + esc(T('دووبارەکردنەوە', 'Wiederholen', 'Repeat', 'التكرار')) + '">' + repLabel() + '</button>'
      + '</div>'
      + '<button type="button" class="qkCore tafsir-play-btn" id="qkCore" aria-label="Play / Menu">'
      +   '<span class="qkDeco2"></span><span class="qkDeco"></span>'
      +   '<svg class="arc" viewBox="0 0 56 56"><defs><linearGradient id="qkRingGrad" x1="9" y1="6" x2="47" y2="50" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff6d4"/><stop offset=".42" stop-color="#f5c85d"/><stop offset=".72" stop-color="#d2b6ff"/><stop offset="1" stop-color="#9366c9"/></linearGradient></defs><circle class="bg" cx="28" cy="28" r="25"></circle><circle class="pg" id="qkRing" cx="28" cy="28" r="25"></circle></svg>'
      +   '<span class="qkBall"></span>'
      +   '<i class="fa-solid fa-play ico" id="qkIco"></i>'
      + '</button>';
    for (var i = 0; i < 7; i++) {
      var sp = document.createElement('span');
      sp.className = 'qkSp';
      sp.style.setProperty('--r', (i * 51 + 15) + 'deg');
      sp.style.animationDelay = (i * 0.28) + 's';
      el.querySelector('.qkCore').appendChild(sp);
    }
    document.body.appendChild(el);

    var core = el.querySelector('#qkCore');
    var dialHost = el.querySelector('#qkDial');
    /* decorative gradient arc behind the four menu bubbles (graphics only) */
    try {
      var menuArc = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      menuArc.setAttribute('class', 'qkMenuArc');
      el.querySelector('.qkArcw').insertBefore(menuArc, el.querySelector('.qkBub'));
    } catch (e) {}
    var sx = 0, sy = 0, lx = 0, ly = 0, accScroll = 0, mode = null, pid = null, moved = false, suppressClick = false;

    function doBub(bub) {
      var act = bub.getAttribute('data-act');
      document.body.classList.remove('qkPlUp', 'qkPlDial');
      el.classList.remove('dragging');
      el.style.transform = '';
      clearDial();
      if (document.body.__qkMenuL) {
        var sLayer = document.body.__qkMenuL;
        document.body.__qkMenuL = null;
        QkL.replaceStickyBeforeOpen(sLayer);
      }
      if (act === 'surah') openSurahSheet('name');
      else if (act === 'tafsir' && typeof window.openTafsirSourcePickerModal === 'function') window.openTafsirSourcePickerModal();
      else if (act === 'qari' && window.CornerPlayer && window.CornerPlayer.openReciters) window.CornerPlayer.openReciters();
      else if (act === 'pen') openPen();
      reuseHistorySlot = false;
    }

    /* Core orb gesture engine: smooth live follow + straight-up arc + swipe-left dial + swipe-right return */
    function pd(e) {
      if (e.button != null && e.button !== 0) return;
      pid = e.pointerId;
      try { core.setPointerCapture(pid); } catch (x) {}
      sx = e.clientX; sy = e.clientY; lx = sx; ly = sy; accScroll = 0; moved = false;
      var up = document.body.classList.contains('qkPlUp');
      var dl = document.body.classList.contains('qkPlDial');
      mode = up ? 'up' : (dl ? 'dial' : 'rest');
    }

    function pm(e) {
      if (!mode) return;
      if (e.cancelable) e.preventDefault();
      var dx = e.clientX - sx, dy = e.clientY - sy;
      var vdx = e.clientX - lx, vdy = e.clientY - ly;
      lx = e.clientX; ly = e.clientY;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;

      if (mode === 'entered-up' || mode === 'entered-dial' || mode === 'closing') return;

      /* Dial already open: drag right/down returns the player to its corner; vertical/rotational spins numbers */
      if (mode === 'dial') {
        if ((dx > 30 && Math.abs(dx) > Math.abs(dy) * 1.2) || dy > 34) {
          closeGestures();
          mode = 'closing';
          return;
        }
        accScroll += (vdy - vdx * 0.45);
        if (Math.abs(accScroll) >= 16) {
          var steps = Math.min(5, Math.floor(Math.abs(accScroll) / 16));
          var dir = accScroll > 0 ? -1 : 1;
          dialScroll(steps, dir);
          accScroll = 0;
        }
        return;
      }

      /* Menu already open: drag DOWN returns player smoothly to its corner */
      if (mode === 'up') {
        if (dy > 6) {
          var u = upTargetDelta();
          var curY = Math.min(0, u.dy + dy);
          el.classList.add('dragging');
          el.style.transform = 'translate(0px,' + curY.toFixed(0) + 'px) scale(' + PL_SCALE + ')';
        }
        if (dy > 28) {
          closeGestures();
          mode = 'closing';
        }
        return;
      }

      /* Rest state: live follow before threshold, then snap to straight-up menu or center dial */
      if (mode === 'rest') {
        if (dy < -24 && Math.abs(dy) >= Math.abs(dx) * 0.85) {
          mode = 'entered-up';
          openMenu();
          return;
        }
        if (dx < -24 && Math.abs(dx) > Math.abs(dy) * 0.85) {
          mode = 'entered-dial';
          openDial();
          return;
        }
        if (moved) {
          el.classList.add('dragging');
          if (Math.abs(dy) >= Math.abs(dx) && dy < 0) {
            el.style.transform = 'translate(0px,' + Math.max(-40, dy).toFixed(0) + 'px)';
          } else if (dx < 0) {
            el.style.transform = 'translate(' + Math.max(-40, dx).toFixed(0) + 'px,0px)';
          }
        }
      }
    }

    function pu() {
      if (pid != null) { try { core.releasePointerCapture(pid); } catch (x) {} pid = null; }
      el.classList.remove('dragging');
      if (mode === 'rest') {
        el.style.transform = '';
        if (!moved) {
          suppressClick = true;
          togglePlay();
          setTimeout(function () { suppressClick = false; }, 120);
        }
      } else if (mode === 'up') {
        if (!moved) {
          suppressClick = true;
          closeGestures();
          setTimeout(function () { suppressClick = false; }, 120);
        } else {
          plToUp(true);
        }
      } else if (mode === 'dial') {
        if (!moved) {
          suppressClick = true;
          closeGestures();
          setTimeout(function () { suppressClick = false; }, 120);
        } else {
          plToUp(true);
        }
      } else if (mode === 'entered-up' || mode === 'entered-dial' || mode === 'closing') {
        suppressClick = true;
        setTimeout(function () { suppressClick = false; }, 120);
      }
      mode = null;
    }

    core.addEventListener('pointerdown', pd);
    core.addEventListener('pointermove', pm);
    core.addEventListener('pointerup', pu);
    core.addEventListener('pointercancel', pu);
    /* Programmatic .click() support (keyboard / automated test) */
    core.addEventListener('click', function (ev) {
      if (suppressClick) { ev.preventDefault(); ev.stopPropagation(); return; }
      /* soft tap ripple (graphics only) */
      try {
        var rip = document.createElement('span');
        rip.className = 'qkRip';
        core.appendChild(rip);
        setTimeout(function () { rip.remove(); }, 640);
      } catch (e) {}
      if (document.body.classList.contains('qkPlUp') || document.body.classList.contains('qkPlDial')) {
        closeGestures();
        return;
      }
      togglePlay();
    });

    /* Interactive drag-to-spin & tap-to-pick directly on the curved ayah dial ring (#qkDial) */
    var dPid = null, dSx = 0, dSy = 0, dLx = 0, dLy = 0, dAcc = 0, dMoved = false, dTargetAyah = null;
    dialHost.addEventListener('pointerdown', function (e) {
      if (!document.body.classList.contains('qkPlDial')) return;
      e.stopPropagation();
      dPid = e.pointerId;
      try { dialHost.setPointerCapture(dPid); } catch (x) {}
      dSx = e.clientX; dSy = e.clientY; dLx = dSx; dLy = dSy; dAcc = 0; dMoved = false;
      var chip = e.target.closest ? e.target.closest('.qkDn') : null;
      dTargetAyah = chip ? parseInt(chip.getAttribute('data-a'), 10) : null;
    });
    dialHost.addEventListener('pointermove', function (e) {
      if (dPid == null) return;
      if (e.cancelable) e.preventDefault();
      var dx = e.clientX - dSx, dy = e.clientY - dSy;
      var vdx = e.clientX - dLx, vdy = e.clientY - dLy;
      dLx = e.clientX; dLy = e.clientY;
      if (Math.abs(dx) > 7 || Math.abs(dy) > 7) dMoved = true;
      if (dMoved) {
        dAcc += (vdy - vdx * 0.5);
        if (Math.abs(dAcc) >= 15) {
          var steps = Math.min(6, Math.floor(Math.abs(dAcc) / 15));
          dialScroll(steps, dAcc > 0 ? -1 : 1);
          dAcc = 0;
        }
      }
    });
    function dialEnd(e) {
      if (dPid == null) return;
      try { dialHost.releasePointerCapture(dPid); } catch (x) {}
      dPid = null;
      if (!dMoved && dTargetAyah) {
        selectDialAyah(dTargetAyah);
      }
      dTargetAyah = null;
    }
    dialHost.addEventListener('pointerup', dialEnd);
    dialHost.addEventListener('pointercancel', function () { dPid = null; dTargetAyah = null; });
    dialHost.addEventListener('click', function (ev) {
      ev.stopPropagation();
      if (dMoved) return;
      var d = ev.target.closest ? ev.target.closest('.qkDn') : null;
      if (!d) return;
      var n = parseInt(d.getAttribute('data-a'), 10);
      if (n) selectDialAyah(n);
    });
    el.addEventListener('wheel', function (ev) {
      if (!document.body.classList.contains('qkPlDial')) return;
      ev.preventDefault();
      dialScroll(Math.abs(ev.deltaY) > 60 ? 2 : 1, ev.deltaY > 0 ? 1 : -1);
    }, { passive: false });

    function selectDialAyah(n) {
      st().tafsirAyah = n;
      st().qkBasmala = (n === 1);
      st().__qkRepN = 0;
      playedKey = null;
      closeGesturesSoft();
      paint();
      setTimeout(function () { playTafsirAyahNow(surah(), n, true); }, 50);
      toast(T('ئایەتی ', 'Vers ', 'Ayah ', 'الآية ') + nda(n));
    }

    window.addEventListener('resize', function () {
      if (!document.body.classList.contains('qkPlUp') && !document.body.classList.contains('qkPlDial')) return;
      if (dialState) { plToUp(true); buildDial(false); }
      else { layoutArc(); plToUp(true); }
    });

    /* Left-arc menu bubbles */
    el.querySelectorAll('.qkBub').forEach(function (b) {
      b.addEventListener('click', function (ev) { ev.stopPropagation(); doBub(b); });
    });

    /* Star satellite: toggle save Ayah + Tafsir */
    var starBtn = el.querySelector('#qkStar');
    if (starBtn) starBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      addMemory(surah(), ayah(), edition());
    });

    /* Repeat satellite: cycles ١×..٥×, ∞ */
    var repBtn = el.querySelector('#qkRep');
    if (repBtn) repBtn.addEventListener('click', function (ev) {
      ev.stopPropagation();
      repNext();
      repBtn.classList.add('on');
      setTimeout(function () { repBtn.classList.remove('on'); }, 300);
    });

    /* Prev / Next arrows above orb: Right (▸) = Previous ayah (-1), Left (◂) = Next ayah (+1) per Quran RTL */
    var arR = el.querySelector('#qkArR'), arL = el.querySelector('#qkArL');
    function stepAyah(d) {
      var V = verses(surah()), total = V.length || 1;
      var na = Math.max(1, Math.min(total, ayah() + d));
      if (na === ayah()) return;
      var wasPlaying = document.body.classList.contains('qkPlaying');
      st().tafsirAyah = na;
      st().qkBasmala = (na === 1);
      st().__qkRepN = 0;
      playedKey = null;
      paint();
      if (wasPlaying) {
        playTafsirAyahNow(surah(), na, true);
      } else if (window.currentTafsirAudio) {
        try { window.currentTafsirAudio.pause(); window.currentTafsirAudio.currentTime = 0; } catch (e) {}
        sync();
      }
      toast(T('ئایەتی ', 'Vers ', 'Ayah ', 'الآية ') + nda(na));
    }
    if (arR) arR.addEventListener('click', function (ev) { ev.stopPropagation(); stepAyah(-1); });
    if (arL) arL.addEventListener('click', function (ev) { ev.stopPropagation(); stepAyah(1); });

    /* Tap outside closes open menu/dial AND swallows that tap so underlying elements aren't triggered */
    document.addEventListener('pointerdown', function (ev) {
      if (!document.body.classList.contains('qkPlUp') && !document.body.classList.contains('qkPlDial')) return;
      if (!el.contains(ev.target)) {
        ev.preventDefault();
        ev.stopPropagation();
        document.body.__qkSwallowClick = true;
        closeGestures();
        setTimeout(function () { document.body.__qkSwallowClick = false; }, 260);
      }
    }, true);
    document.addEventListener('click', function (ev) {
      if (document.body.__qkSwallowClick) {
        document.body.__qkSwallowClick = false;
        ev.preventDefault();
        ev.stopPropagation();
      }
    }, true);

    setInterval(function () {
      if (dialState && !document.body.classList.contains('qkPlDial')) clearDial();
      sync();
    }, 600);
    sync();
  }

  function sync() {
    var a = audioEl();
    var playing = !!(a && !a.paused && !a.ended && !a.error);
    if (playing) everPlayed = true;
    document.body.classList.toggle('qkPlaying', playing);
    document.body.classList.toggle('qkPlIdle', !playing && !everPlayed);
    document.body.classList.toggle('qkPlPaused', !playing && !!everPlayed);
    var ic = document.getElementById('qkIco');
    if (ic) ic.className = (playing ? 'fa-solid fa-pause' : 'fa-solid fa-play') + ' ico';
    var ring = document.getElementById('qkRing');
    if (ring) {
      var dur = (a && isFinite(a.duration) && a.duration > 0) ? a.duration : 0;
      var cur = (a && isFinite(a.currentTime)) ? a.currentTime : 0;
      var pct = dur ? Math.min(1, cur / dur) : 0;
      ring.style.strokeDashoffset = String(157 - 157 * pct);
    }
    syncStarState();
    var pane = document.getElementById('paneTafsir');
    var on = false;
    if (pane) {
      var prc = pane.getBoundingClientRect();
      on = prc.height > 0 && window.getComputedStyle(pane).display !== 'none';
    }
    var pl = document.getElementById('qkPl');
    if (pl) {
      pl.style.display = on ? '' : 'none';
      if (!on && (document.body.classList.contains('qkPlUp') || document.body.classList.contains('qkPlDial'))) {
        closeGesturesSoft();
      }
      var nav = document.querySelector('.android-bottom-nav');
      var nh = 0;
      if (nav) {
        var nrc = nav.getBoundingClientRect();
        if (nrc.height > 0 && window.getComputedStyle(nav).display !== 'none') nh = Math.round(nrc.height);
      }
      var b = nh ? nh + 16 : 18;
      if (pl.__bot !== b) { pl.__bot = b; pl.style.bottom = b + 'px'; }
    }
  }

  function ensureCSS() {
    var st2 = document.getElementById('qkHubCss');
    if (!st2) {
      st2 = document.createElement('style');
      st2.id = 'qkHubCss';
      document.head.appendChild(st2);
    }
    st2.textContent = CSS;
  }

  /* ---------- Nami PDF Book Reader (3 Volumes) ---------- */
  var PDF_VOLS = {
    1: { file: 'TafsirNami_PDFs/tafsir_nami_vol1.pdf', max: 576 },
    2: { file: 'TafsirNami_PDFs/tafsir_nami_vol2.pdf', max: 496 },
    3: { file: 'TafsirNami_PDFs/tafsir_nami_vol3.pdf', max: 646 }
  };
  function bookIndex() {
    try {
      var BI = (typeof TAFSIR_BOOK_INDEX !== 'undefined') ? TAFSIR_BOOK_INDEX : window.TAFSIR_BOOK_INDEX;
      return (BI && BI.nami) || {};
    } catch (e) { return {}; }
  }
  function pdfCacheName(v) { return 'quran_v3_nami_pdf_v' + v; }
  function volStatus(v) {
    try { return localStorage.getItem('quran_v3_nami_pdf_dl_' + v) === 'ok' ? 'ok' : 'server'; }
    catch (e) { return 'server'; }
  }
  function volDownload(v, onPct) {
    var cfg = PDF_VOLS[v]; if (!cfg) return Promise.resolve(false);
    try { localStorage.setItem('quran_v3_nami_pdf_dl_' + v, 'dl'); } catch (e) {}
    return fetch(cfg.file).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var total = +res.headers.get('content-length') || 0;
      if (res.body && res.body.getReader) {
        var rd = res.body.getReader(), got = 0, parts = [];
        function pump() {
          return rd.read().then(function (r) {
            if (r.done) return new Blob(parts, { type: 'application/pdf' });
            parts.push(r.value); got += r.value.byteLength;
            if (onPct && total) onPct(Math.min(99, Math.round(got / total * 100)));
            return pump();
          });
        }
        return pump();
      }
      return res.blob().then(function (b) { if (onPct) onPct(99); return b; });
    }).then(function (blob) {
      if (!window.caches || !caches.open) return;
      return caches.open(pdfCacheName(v)).then(function (c) { return c.put(new Request(cfg.file), new Response(blob)); });
    }).then(function () {
      try { localStorage.setItem('quran_v3_nami_pdf_dl_' + v, 'ok'); } catch (e) {}
      if (onPct) onPct(100);
      return true;
    }).catch(function () {
      try { localStorage.setItem('quran_v3_nami_pdf_dl_' + v, 'fail'); } catch (e) {}
      return false;
    });
  }
  function pdfSrc(v) {
    var cfg = PDF_VOLS[v];
    if (!window.caches || !caches.open) return Promise.resolve(cfg.file);
    return caches.open(pdfCacheName(v)).then(function (c) {
      return c.match(new Request(cfg.file));
    }).then(function (hit) {
      if (!hit) return cfg.file;
      return hit.blob().then(function (b) { return b.arrayBuffer(); }).then(function (ab) { return new Uint8Array(ab); });
    }).catch(function () { return cfg.file; });
  }

  var pdfDocs = {};
  var pdfState = null;

  /* The pdf.js worker script comes from the SW precache as a Blob URL — its start-up can otherwise stall
     forever through the service worker in long sessions (the user-visible «PDF باز نمی‌شود» bug). */
  function pdfWorkerReady() {
    if (window.__pdfWorkerReady) return window.__pdfWorkerReady;
    window.__pdfWorkerReady = new Promise(function (resolve) {
      var url = new URL('pdf.worker.min.js', location.href).href;
      if (!(window.caches && caches.match)) { resolve(url); return; }
      caches.match(url, { ignoreSearch: true }).then(function (hit) {
        if (!hit) { resolve(url); return; }
        return hit.blob().then(function (b) { resolve(URL.createObjectURL(b)); });
      }).catch(function () { resolve(url); });
    });
    return window.__pdfWorkerReady;
  }

  function openPdfReader(opts) {
    ensureCSS();
    opts = opts || {};
    var old = document.getElementById('qkPdfOv'); if (old) QkL.close(old);
    var s = parseInt(opts.surah || surah(), 10) || 1;
    var bi = bookIndex()[String(s)];
    pdfState = {
      vol: opts.vol || (bi ? bi[0] : (s <= 9 ? 1 : s <= 28 ? 2 : 3)),
      page: opts.page || (bi ? bi[1] : 1),
      pageSurah: s,
      zoom: 1
    };
    var ov = document.createElement('div');
    ov.className = 'qkPdf' + (isRTL() ? '' : ' ltr');
    ov.id = 'qkPdfOv';
    ov.innerHTML = '<div class="qkPdfHd">'
      + '<span class="qkChip gold" style="cursor:default"><i style="color:#fde68a;font-style:normal">✦</i><span>' + esc(T('تەفسیری نامی · PDF', 'Namī · PDF', 'Namī · PDF', 'نامي · PDF')) + '</span></span>'
      + '<button type="button" class="qkChip" id="qkPVol"><i class="fa-solid fa-layer-group" style="color:#f0c46a"></i><span id="qkPVolLbl"></span></button>'
      + '<button type="button" class="qkChip" id="qkPSurah"><i class="fa-solid fa-book-quran" style="color:#6ee7b7"></i><span id="qkPSurahLbl">' + esc(surahName(s)) + ' ▾</span></button>'
      + '<button type="button" class="qkChip" id="qkPQari"><i class="fa-solid fa-microphone" style="color:#fde68a"></i><span>' + esc(T('قاری', 'Rezitator', 'Reciter', 'القارئ')) + '</span></button>'
      + '<button type="button" class="qkChip gold" id="qkPVdl"><span>⤓</span></button>'
      + '<button type="button" class="qkX" id="qkPx" style="margin-inline-start:auto">✕</button>'
      + '</div>'
      + '<div class="qkPdfStage" id="qkPdfStage"><div class="qkPaper" id="qkPaper"><canvas id="qkPdfCv"></canvas></div></div>'
      + '<div class="qkPdfFt">'
      +   '<button type="button" class="qkNav" id="qkPPrev">‹ ' + esc(T('پێشوو', 'Zurück', 'Prev', 'السابق')) + '</button>'
      +   '<span class="qkPos" id="qkPPos"></span>'
      +   '<button type="button" class="qkNav" id="qkPNext">' + esc(T('دواتر', 'Weiter', 'Next', 'التالي')) + ' ›</button>'
      + '</div>'
      + '<div class="qkPdfHint">' + esc(T('ڕاکێشانی ئاسۆیی = هەڵدانەوەی لاپەڕە · دوو کرتە = زووم', 'Wischen = Blättern · Doppeltipp = Zoom', 'Swipe = turn page · Double-tap = zoom', 'اسحب أفقيًا لتقليب الصفحات · نقرة مزدوجة للتكبير')) + '</div>';
    document.body.appendChild(ov);
    QkL.push(ov, function () { ov.remove(); pdfState = null; window.__qkSurahHook = null; });

    var stage = ov.querySelector('#qkPdfStage'), paper = ov.querySelector('#qkPaper'), cv = ov.querySelector('#qkPdfCv');

    function vdlLabel() {
      var vdl = ov.querySelector('#qkPVdl');
      if (!vdl || !pdfState) return;
      var s0 = volStatus(pdfState.vol);
      vdl.querySelector('span').textContent = s0 === 'ok'
        ? ('✓ ' + T('ئۆفلاین', 'offline', 'offline', 'دون اتصال'))
        : ('⤓ ' + T('ئۆفلاین', 'Offline', 'Offline', 'أوفلاين'));   /* optional: reading works without it */
    }
    function setHdr() {
      if (!pdfState) return;
      ov.querySelector('#qkPSurahLbl').textContent = surahName(pdfState.pageSurah || s) + ' ▾';
      ov.querySelector('#qkPVolLbl').textContent = T('بەرگ', 'Band', 'Vol', 'ج') + ' ' + nd(pdfState.vol);
      var cfg = PDF_VOLS[pdfState.vol];
      ov.querySelector('#qkPPos').textContent = nd(pdfState.page) + ' / ' + nd(cfg ? cfg.max : 0);
      vdlLabel();
    }
    function msg(t) {
      var m = paper.querySelector('.qkPdfMsg');
      if (t == null) { if (m) m.remove(); return; }
      if (!m) { m = document.createElement('div'); m.className = 'qkPdfMsg'; paper.appendChild(m); }
      m.innerHTML = t;
    }
    function render() {
      if (!pdfState) return;
      if (typeof pdfjsLib === 'undefined') { msg('pdf.js — ' + esc(T('ئامادە نییە', 'nicht verfügbar', 'unavailable', 'غير متوفر'))); return; }
      var cfg = PDF_VOLS[pdfState.vol]; if (!cfg) return;
      setHdr();
      msg(esc(T('چاوەڕوان بە…', 'Laden…', 'Loading…', 'جارٍ التحميل…')));
      var pre = pdfWorkerReady().then(function (wu) {
        try { if (pdfjsLib.GlobalWorkerOptions) pdfjsLib.GlobalWorkerOptions.workerSrc = wu; } catch (e) {}
        return pdfDocs[cfg.file]
          ? Promise.resolve(pdfDocs[cfg.file])
          : pdfSrc(pdfState.vol).then(function (src) {
              /* disableAutoFetch = only the needed page ranges are fetched (important on mobile data) */
              return pdfjsLib.getDocument(typeof src === 'string' ? { url: src, disableAutoFetch: true, rangeChunkSize: 262144 } : { data: src }).promise;
            });
      });
      /* Watchdog: if the document still isn't there after 30 s, say so instead of spinning forever. */
      setTimeout(function () {
        if (pdfState && !pdfDocs[cfg.file]) {
          var m = paper.querySelector('.qkPdfMsg');
          if (m && /چاوەڕوان|Laden|Loading|جارٍ/.test(m.textContent)) {
            msg(esc(T('کردنەوە درێژ کێشا — چەمدەرس بکە و دووبارە بیکەوە', 'Öffnen dauert zu lange – bitte schließen und erneut öffnen', 'Taking too long – please close and reopen', 'الفتح يستغرق وقتًا طويلاً – أغلقه وافتحه مرة أخرى')));
          }
        }
      }, 30000);
      return pre.then(function (doc) {
        pdfDocs[cfg.file] = doc;
        return doc.getPage(Math.max(1, Math.min(pdfState.page, cfg.max)));
      }).then(function (page) {
        if (!pdfState) return;
        var cssW = Math.max(240, (stage.clientWidth || window.innerWidth) - 44);
        var cssH = Math.max(260, (stage.clientHeight || (window.innerHeight - 160)) - 36);
        var vp1 = page.getViewport({ scale: 1 });
        var fit = Math.min(cssW / vp1.width, cssH / vp1.height);
        var z = pdfState.zoom === 1 ? 1 : 1.85;
        var dpr = Math.min(2, window.devicePixelRatio || 1);
        var vp = page.getViewport({ scale: fit * z * dpr });
        cv.width = Math.floor(vp.width);
        cv.height = Math.floor(vp.height);
        cv.style.width = Math.floor(fit * z * vp1.width) + 'px';
        cv.style.height = Math.floor(fit * z * vp1.height) + 'px';
        msg(null);
        return page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      }).catch(function () {
        msg(esc(T('هەڵە لە کردنەوەی PDF', 'Fehler beim Laden', 'Failed to load PDF', 'تعذر تحميل الملف')));
      });
    }
    function go(dir) {
      if (!pdfState) return;
      var cfg = PDF_VOLS[pdfState.vol]; if (!cfg) return;
      var p = pdfState.page + dir;
      if (p < 1 || p > cfg.max) return;
      pdfState.page = p;
      render();
    }

    ov.querySelector('#qkPPrev').addEventListener('click', function () { go(-1); });
    ov.querySelector('#qkPNext').addEventListener('click', function () { go(1); });
    ov.querySelector('#qkPx').addEventListener('click', function () { QkL.close(ov); });
    ov.querySelector('#qkPVol').addEventListener('click', function () {
      if (!pdfState) return;
      pdfState.vol = (pdfState.vol % 3) + 1;
      pdfState.page = 1;
      pdfState.zoom = 1;
      render();
    });
    ov.querySelector('#qkPVdl').addEventListener('click', function () {
      if (!pdfState) return;
      var v = pdfState.vol;
      if (volStatus(v) === 'ok') {
        toast('✓ ' + T('ئەم بەرگە پێشتر ئۆفلاین کراوە', 'Dieser Band ist bereits offline', 'Volume already offline', 'هذا المجلد محفوظ مسبقًا'));
        return;
      }
      var sp = ov.querySelector('#qkPVdl span');
      volDownload(v, function (pct) { if (sp) sp.textContent = '⤓ ' + nd(pct) + '٪'; }).then(function (ok) {
        vdlLabel();
        if (ok) {
          toast('✓ ' + T('بەرگ داگیرا — ئێستا ئۆفلاینە', 'Band gespeichert', 'Volume saved offline', 'تم حفظ المجلد دون اتصال'));
          delete pdfDocs[PDF_VOLS[v].file];
          render();
        }
      });
    });
    ov.querySelector('#qkPQari').addEventListener('click', function () {
      if (window.CornerPlayer && window.CornerPlayer.openReciters) window.CornerPlayer.openReciters();
    });
    ov.querySelector('#qkPSurah').addEventListener('click', function () {
      window.__qkSurahHook = function (sid) {
        if (!pdfState) return;
        var b = bookIndex()[String(sid)];
        pdfState.vol = b ? b[0] : (sid <= 9 ? 1 : sid <= 28 ? 2 : 3);
        pdfState.page = b ? b[1] : 1;
        pdfState.pageSurah = sid;
        pdfState.zoom = 1;
        setHdr();
        render();
      };
      openSurahSheet('name');
    });

    var px0 = 0, py0 = 0;
    paper.addEventListener('pointerdown', function (ev) { px0 = ev.clientX; py0 = ev.clientY; });
    paper.addEventListener('pointerup', function (ev) {
      if (!pdfState || pdfState.zoom !== 1) return;
      var dx = ev.clientX - px0, dy = ev.clientY - py0;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx > 0 ? 1 : -1);
    });
    var lastTap = 0;
    cv.addEventListener('click', function () {
      if (!pdfState) return;
      var now = Date.now();
      if (now - lastTap < 360) { pdfState.zoom = pdfState.zoom === 1 ? 2 : 1; render(); }
      lastTap = now;
    });

    setHdr();
    requestAnimationFrame(render);
    return ov;
  }

  /* ---------- Public API ---------- */
  var Hub = window.QkHub = {
    enabled: true,
    render: renderHub,
    paint: paint,
    sync: sync,
    openMenu: openMenu,
    openDial: openDial,
    closeGestures: closeGestures,
    openSurahSheet: openSurahSheet,
    openPen: openPen,
    openMemory: openMemory,
    toggleMemory: addMemory,
    isSavedNow: isSavedNow,
    syncStarState: syncStarState,
    openReader: openReader,
    openPdfReader: openPdfReader,
    downloadEditionSurah: downloadEditionSurah,
    downloadBook: downloadBook,
    reconcile: reconcile,
    progress: progress,
    sizeOf: sizeOf,
    ensureJalalayn: ensureJalalaynData,
    volStatus: volStatus,
    volDownload: volDownload,
    status: status,
    srcMeta: SRC_META,
    isDetail: function (id) { return !!DETAIL[id]; },
    __demo: function (what) {
      if (what === 'menu') openMenu();
      if (what === 'paused') { document.body.classList.remove('qkPlaying', 'qkPlUp', 'qkPlIdle'); document.body.classList.add('qkPlPaused'); everPlayed = true; }
      if (what === 'playing') { document.body.classList.add('qkPlaying'); }
      if (what === 'dial') openDial();
      if (what === 'pen') openPen();
      if (what === 'surah') openSurahSheet('name');
      if (what === 'word') openSurahSheet('word');
      if (what === 'sheet' && typeof window.openTafsirSourcePickerModal === 'function') window.openTafsirSourcePickerModal();
      if (what === 'reader') openReader('ar_ruh');
      if (what === 'pdf') openPdfReader({ surah: 2 });
    }
  };

  /* ---------- Boot & Host App Hooks ---------- */
  function boot() {
    ensureCSS();

    /* Own system Back whenever any QkHub layer / sheet / arc menu / dial is open */
    var _hab = window.handleAppBackNavigation;
    if (!_hab || !_hab.__qkHub) {
      var _modalIds = ['surahPickerModal','namiPdfModal','mushafDesignModal','appSettingsModal','typographyModal','khatmPlannerModal','quranSearchModal','bookmarksModal','hujraLessonsModal'];
      window.handleAppBackNavigation = function () {
        for (var _i = 0; _i < _modalIds.length; _i++) {
          var _el = document.getElementById(_modalIds[_i]);
          if (_el && (_el.style.display === 'flex' || _el.style.display === 'block')) {
            if (_hab) return _hab.apply(this, arguments);
            return true;
          }
        }
        if (popHandledTick || skipPop > 0) return true;
        /* Called from a popstate listener = the system Back button: history has ALREADY moved back one entry, so
           only close the layer. Calling history.back() here again used to throw the user out of the whole app. */
        var live = null;
        try { live = window.event; } catch (e) {}
        var fromPop = !!(live && live.type === 'popstate');
        if (stack.length > 0) {
          if (fromPop) { popHandledTick = true; setTimeout(function () { popHandledTick = false; }, 0); }
          QkL.closeTop(!fromPop);
          return true;
        }
        return _hab ? _hab.apply(this, arguments) : false;
      };
      window.handleAppBackNavigation.__qkHub = 1;
      window.handleBottomBackClick = window.handleAppBackNavigation;
    }

    /* ALWAYS route renderTafsirStudio through QkHub when enabled (fixes Bug #2!) */
    if (typeof window.renderTafsirStudio === 'function' && !window.renderTafsirStudio.__qk) {
      var oldRender = window.renderTafsirStudio;
      window.renderTafsirStudio = function () {
        if (Hub.enabled) {
          try { return renderHub(); } catch (e) { console.warn('[QkHub]', e); }
        }
        return oldRender.apply(this, arguments);
      };
      window.renderTafsirStudio.__qk = 1;
    }

    /* Keep QkHub & open standalone reader synced when selectTafsirEdition / surah / ayah changes */
    if (typeof window.selectTafsirEdition === 'function' && !window.selectTafsirEdition.__qk) {
      var origSelect = window.selectTafsirEdition;
      window.selectTafsirEdition = function (id) {
        var r = origSelect.apply(this, arguments);
        var ro = document.getElementById('qkReaderOv');
        if (ro && ro.__repaint) { try { ro.__repaint(); } catch (e) {} }
        return r;
      };
      window.selectTafsirEdition.__qk = 1;
    }

    ['onTafsirSurahChange', 'onTafsirAyahChange', 'stepTafsirAyah'].forEach(function (fnName) {
      if (typeof window[fnName] === 'function' && !window[fnName].__qk) {
        var origFn = window[fnName];
        window[fnName] = function () {
          var res = origFn.apply(this, arguments);
          if (Hub.enabled && document.getElementById('qkHub')) { paint(); sync(); }
          return res;
        };
        window[fnName].__qk = 1;
      }
    });

    if (!window.__qkLangWired) {
      window.__qkLangWired = 1;
      window.addEventListener('app-language-changed', function () {
        refreshPlayerLabels();
        if (document.getElementById('qkHub')) paint();
        var ro = document.getElementById('qkReaderOv');
        if (ro && ro.__repaint) ro.__repaint();
      });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && stack.length > 0) {
          ev.preventDefault();
          QkL.closeTop(true);
        }
      });
    }

    /* If #paneTafsir is already mounted, ensure player & hub are initialized */
    if (document.getElementById('paneTafsir')) {
      mountPlayer();
      sync();
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setTimeout(boot, 1200);
})();
