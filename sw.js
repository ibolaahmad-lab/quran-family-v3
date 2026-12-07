// Service Worker — Quran Karim V3 (independent line)
// Isolation rules:
//   1. Only requests inside this app's own folder are handled.
//   2. Only V3 caches are created or purged. V1/V2 caches are never touched.
const APP_ROOT = new URL('./', self.location).pathname; // e.g. /quran-v3/ or /
const CACHE_NAME = 'quran-karim-v3-cache-v3_r116';
const V3_PREFIX = 'quran-karim-v3-cache-';
const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './quran_v3_192.png',
  './quran_v3_512.png',
  './quran_v3.ico',
  './surahs_data.js',
  './quran_all_pages.js',
  './tafsir_multilingual.js',
  './word_by_word_data.js',
  './tafsir_data.js',
  './tafsir_data_offline.js',
  './tafsir_index_data.js?v=v3_r85',
  './mawahib_reader.js?v=v3_r85',
  './ruh_reader.js?v=v3_r85',
  './nami_reader.js?v=v3_r85',
  './corner_player.js?v=v3_r111',
  './tafsir_sheet.js?v=v3_r101',
  './tafsir_hub.js?v=v3_r113',
  './tafsir_fa_jalalayn.js?v=v3_r101',
  './quran_kurdish_tafsir.js',
  './pdf.min.js',
  './pdf.worker.min.js',
  './i18n.js?v=v3_r101',
  './quran_voice_ai_engine.js?v=v3_r110',
  './quran_asr_engines_v5.js?v=v3_r107',
  './quran_asr_small_worker.js?v=v3_r85',
  './quran_asr_fbank.js?v=v3_r85',
  './vendor/ort/ort.wasm.min.js',
  './quran_offline_whisper_worker.js?v=v3_r85',
  './tafsir_nami_audio_data.js?v=v3_r85',
  './sana_skala_data.js?v=v3_r85',
  './sana_skala_ui.js?v=v3_r85',
  './app.js?v=v3_r114',
  './app_ultimate_extensions.js?v=v3_r116',
  './smart_voice_fx.js?v=v3_r111',
  './dalail_chapters_data.js',
  './burda_chapters_data.js',
  './dalail_burda_tajweed_data.js',
  './authentic_duas_azkar_data.js',
  './asmaa_allah_data.js',
  './hujra_lessons_data.js?v=v3_r85',
  './hujra_lessons_engine.js?v=v3_r85',
  './app_v4_master_overhaul.js?v=v3_r113',
  './murajaa_features_engine.js?v=v3_r113',
  './pwa_installer.js?v=v3_r114',
  './v3_enhancements.js?v=v3_r85',
  './v3_l10n_runtime.js?v=v3_r110',
  './tafsir_nami_text_data.js?v=v3_r85',
  './nami_tafsir_sync.js?v=v3_r85',
  './v3_ku_data_bridge.js?v=v3_r85',
  './UthmanicHafs1Ver18.woff2',
  './uthmanic_hafs.woff2',
  './quran_font.woff2',
  './amiri_quran.woff2',
  './scheherazade_new.woff2',
  './noto_kufi_arabic.ttf',
  './kurdish_harmattan.ttf',
  './header_banner_v2.jpg',
  './images/dua_3d_art.jpg',
  './images/allah_calligraphy.jpg'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await Promise.allSettled(PRECACHE_ASSETS.map(asset => cache.add(asset)));
    })
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(names => Promise.all(names.map(name => {
        const isStaleShell = name !== CACHE_NAME && (
          name.startsWith(V3_PREFIX) ||
          /^quran-(karim|family|hifz)-(?!asr|tafsir|audio|pdf|book)/i.test(name)
        );
        if (isStaleShell) {
          console.log('[SW V3] purging old shell cache:', name);
          return caches.delete(name);
        }
      })))
      .then(() => self.clients.claim())
  );
});

function isInScope(urlStr) {
  try {
    const url = new URL(urlStr);
    if (url.origin !== self.location.origin) return false;
    return url.pathname.startsWith(APP_ROOT);
  } catch (e) { return false; }
}

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = event.request.url;

  // HuggingFace ONNX weights are handled by Transformers.js' own cache
  if (url.includes('huggingface.co/')) return;
  // Audio needs native Range support and must not fill the cache (194 MB).
  if (/\/sana_skala_audio\//i.test(url) || /\.mp3(\?|$)/i.test(url)) return;
  // Never interfere with other apps on the same origin (V1 / V2 live outside this scope)
  if (!isInScope(url)) return;

  const isCacheableRuntime =
    url.startsWith(self.location.origin) ||
    url.includes('cdn.jsdelivr.net/npm/@xenova/transformers') ||
    url.includes('cdn.jsdelivr.net/npm/@huggingface/transformers');
  /* The 67 MB tafsir PDFs are cached ONLY via the explicit ⤓ volume download (own cache) —
     a runtime cache.put of a full 67 MB response stalls low-end devices. */
  if (isCacheableRuntime && (/\.pdf(\?|$)/i.test(url) || url.includes('/TafsirNami_PDFs/'))) {
    event.respondWith(fetch(event.request));
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (isCacheableRuntime && response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone)).catch(() => {});
        }
        return response;
      })
      .catch(async () => {
        const exact = await caches.match(event.request);
        if (exact) return exact;
        const loose = await caches.match(event.request, { ignoreSearch: true });
        if (loose) return loose;
        // Last resort: same pathname, different query string (e.g. ?v=v3_r85).
        try {
          const cache = await caches.open(CACHE_NAME);
          const keys = await cache.keys();
          const target = new URL(event.request.url);
          const found = keys.find(k => new URL(k.url).pathname === target.pathname);
          if (found) {
            const hit = await cache.match(found);
            if (hit) return hit;
          }
        } catch (e) {}
        if (event.request.mode === 'navigate') {
          return (await caches.match('./index.html')) || Response.error();
        }
        return Response.error();
      })
  );
});