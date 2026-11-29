/* =============================================================
   QURAN KARIM V3 — Kurdish meaning bridge (v3_ku_data_bridge.js)
   quran_kurdish_tafsir.js ships the Sorani meaning of every ayah
   (Burhan Muhammad-Amin). The renderers prefer verse.ku /
   KURDISH_TAFSIR_DATA over the German column, so this bridge fills the
   per-verse "ku" field once the data is available and keeps the German
   column untouched for the German UI.
   ============================================================= */
(function () {
  'use strict';

  function fill() {
    try {
      window.V3_GLOSS_LANG = window.quran_app_language || localStorage.getItem('quran_app_language') || 'ku';
      var surahMap = window.KURDISH_TAFSIR_DATA;
      var flat = window.QURAN_KU_MEANING;
      if (!surahMap && flat) {
        surahMap = {};
        Object.keys(flat).forEach(function (key) {
          var parts = key.split(':');
          var s = Number(parts[0]), a = Number(parts[1]);
          if (!s || !a) return;
          if (!surahMap[s]) surahMap[s] = {};
          surahMap[s][a] = flat[key];
        });
        window.KURDISH_TAFSIR_DATA = surahMap;
      }
      if (!surahMap || typeof QURAN_ALL_PAGES === 'undefined' || !QURAN_ALL_PAGES) return false;

      var filled = 0;
      Object.keys(QURAN_ALL_PAGES).forEach(function (page) {
        var list = QURAN_ALL_PAGES[page];
        if (!list || !list.length) return;
        for (var i = 0; i < list.length; i++) {
          var v = list[i];
          if (!v) continue;
          var bucket = surahMap[v.surahNum];
          if (bucket && bucket[v.num]) {
            if (!v.ku) filled++;
            v.ku = bucket[v.num];
          }
        }
      });
      return filled > 0;
    } catch (e) {
      if (window.console && console.warn) console.warn('[V3] Kurdish bridge failed', e);
      return false;
    }
  }

  if (!fill()) {
    document.addEventListener('DOMContentLoaded', fill);
    setTimeout(fill, 300);
    setTimeout(fill, 1500);
  }
})();
