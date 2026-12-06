'use strict';
// ============================================================================
// Quran ASR — experimental five-engine layer (V3).
// Engines: Google Speech Recognition (existing), Quran ASR Small (on-device
// CTC, MIT), TajweedFormer V4 (official Quran Lab SDK, needs licence key),
// Tarteel (official open model, on-device) and Whisper Quran fine-tune
// (CC-BY-NC, 6.2 GB — not runnable in a browser).
// Every status shown here is measured, never assumed.
// ============================================================================
(function () {
  const IS_DEV = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('devtest') === '1';
  const LS_SERVER = 'quran_whisper_quran_server';
  const state = {
    small: {
      worker: null, installed: false, ready: false, downloading: false, progress: 0,
      bytes: 0, expected: 36081762, error: '', listening: false, processing: false,
      lastText: '', lastMs: 0, segments: 0, tokens: 0
    },
    tarteel: {
      worker: null, loading: false, ready: false, progress: 0, error: '',
      lastText: '', lastMs: 0
    },
    tajweed: {
      key: '', loading: false, ready: false, error: '', client: null, model: null,
      lastText: '', lastMs: 0
    },
    whisperFt: {
      endpoint: (function () { try { return localStorage.getItem(LS_SERVER) || ''; } catch (e) { return ''; } })(),
      error: '', lastText: '', lastMs: 0, ready: false
    },
    compare: { recording: false, recError: '', running: false, clip: null, rows: [], refSurah: 1, refAyah: 1 }
  };

  const SMALL_MODEL_URL = 'https://huggingface.co/Abdou/quran-asr-small/resolve/main/model.int8.onnx';

  function lang() {
    try {
      const l = localStorage.getItem('quran_app_language') || localStorage.getItem('quran_lang') || localStorage.getItem('quran_language') || '';
      if (/^(ku|fa|de|en|ar)/.test(l)) return l.slice(0, 2);
    } catch (e) {}
    return 'ku';
  }

  const T = {
    ku: {
      title: 'پێنج مۆتۆڕی ناسینەوەی دەنگ (تاقیکردنەوەیی)',
      sub: 'هەموو دۆخەکان لە ئامێری ڕاستەقینەوە دەپێورێن — هیچ شتێک ساختە نییە',
      online: 'سەرهێڵ', offline: 'ئۆفلاین', notInst: 'دامەزرێنەر نەکراوە', downloaded: 'داگرتووە', downloading: 'داشبەردەکرێت',
      ready: 'ئامادەیە', listening: 'گوێدەگرێت', processing: 'پرۆسێس دەکات', ok: 'ناسینەوە سەرکەوتوو بوو',
      failed: 'سەرنەکەوت', needsNet: 'پێویستی بە ئینتەرنێتە', unsupported: 'لەم ئامێرە پشتگیری نەکراوە',
      needsKey: 'پێویستی بە کلیلی فەرمی هەیە', download: 'دابەزاندن', del: 'سڕینەوە', listen: 'دەستپێکردن',
      stop: 'وەستان', select: 'هەڵبژاردن', selected: 'هەڵبژێردراو', compare: 'بەراوردکردنی هەموو مۆتۆڕەکان',
      size: 'قەبارە', status: 'دۆخ', mic: 'مایک', micOk: 'ڕێگەپێدراو', micDenied: 'ڕێگەپێنەدراو',
      err: 'هەڵە', close: 'داخستن', keyPh: 'کلیلی qlk_v1_... لێرە دابنێ (لە sdk.quranlab.ai وەربگرە)',
      keySave: 'پشکنین و پاشەکەوتکردن', keyOnly: 'کلیل تەنها لە بیرگەی ئەم تابەوەیە، لە localStorage پاشەکەوت ناکرێت',
    whisperWhy: 'مۆدێلی ٦.١٧ گێگابایت (CC-BY-NC-4.0) ناتوانرێت لە وێبگەڕ بەکاربهێنرێت — سێرڤەرێکی خۆت پێویستە',
    keyGet: 'دەستکەوتنی کلیل', modelPage: 'لاپەڕەی مۆدێل', saveUrl: 'پاشەکەوتکردنی ناونیشان',
    fab: '٥ مۆتۆڕی نوێ',
      rec: 'تۆمارکردن (٥ چرکە)', recStop: 'کۆتایی تۆمارکردن', run: 'بەراوردکردن',
      ref: 'ئایەتی سەرچاوە', wer: 'هەڵەی وشە', latency: 'کات', text: 'دەقی ناسراو',
      googleLive: 'گووگڵ تەنها بە مایکی ڕاستەوخۆ کاردەکات — ناتوانرێت تۆمارەکە دووبارە لێبدرێت',
      noResults: 'هێشتا ئەنجام نییە', modelBytes: 'بایت', downloading2: 'داشبەردەکرێت',
    },
    fa: {
      title: 'پنج موتور تشخیص گفتار (آزمایشی)',
      sub: 'همه وضعیت‌ها روی دستگاه واقعی سنجیده می‌شوند — هیچ چیز ساختگی نیست',
      online: 'آنلاین', offline: 'آفلاین', notInst: 'نصب نشده', downloaded: 'دانلود شده', downloading: 'در حال دانلود',
      ready: 'آماده', listening: 'در حال شنیدن', processing: 'در حال پردازش', ok: 'تشخیص موفق',
      failed: 'ناموفق', needsNet: 'نیازمند اینترنت', unsupported: 'در این دستگاه پشتیبانی نمی‌شود',
      needsKey: 'نیازمند کلید رسمی', download: 'دانلود', del: 'حذف', listen: 'شروع',
      stop: 'توقف', select: 'انتخاب', selected: 'انتخاب‌شده', compare: 'مقایسه همه موتورها',
      size: 'حجم', status: 'وضعیت', mic: 'میکروفون', micOk: 'مجاز', micDenied: 'غیرمجاز',
      err: 'خطا', close: 'بستن', keyPh: 'کلید qlk_v1_... را اینجا وارد کنید (از sdk.quranlab.ai)',
      keySave: 'بررسی و ذخیره', keyOnly: 'کلید فقط در حافظه این تب می‌ماند و در localStorage ذخیره نمی‌شود',
    whisperWhy: 'مدل ۶.۱۷ گیگابایت (CC-BY-NC-4.0) در مرورگر اجرا نمی‌شود — سرور شخصی لازم است',
    keyGet: 'دریافت کلید', modelPage: 'صفحه مدل', saveUrl: 'ذخیره نشانی',
    fab: '۵ موتور جدید',
      rec: 'ضبط (۵ ثانیه)', recStop: 'پایان ضبط', run: 'مقایسه',
      ref: 'آیه مرجع', wer: 'خطای کلمه', latency: 'زمان', text: 'متن تشخیص‌داده‌شده',
      googleLive: 'گوگل فقط با میکروفون زنده کار می‌کند و ضبط را نمی‌پذیرد',
      noResults: 'هنوز نتیجه‌ای نیست', modelBytes: 'بایت', downloading2: 'در حال دانلود',
    },
    de: {
      title: 'Fünf Spracherkennungs-Engines (experimentell)',
      sub: 'Alle Statuswerte werden auf dem echten Gerät gemessen — nichts ist simuliert',
      online: 'Online', offline: 'Offline', notInst: 'Nicht installiert', downloaded: 'Heruntergeladen', downloading: 'Wird heruntergeladen',
      ready: 'Bereit', listening: 'Hört zu', processing: 'Verarbeitet', ok: 'Erkennung erfolgreich',
      failed: 'Fehlgeschlagen', needsNet: 'Internet erforderlich', unsupported: 'Auf diesem Gerät nicht unterstützt',
      needsKey: 'Offizieller Schlüssel erforderlich', download: 'Herunterladen', del: 'Löschen', listen: 'Starten',
      stop: 'Stoppen', select: 'Auswählen', selected: 'Ausgewählt', compare: 'Alle Engines vergleichen',
      size: 'Größe', status: 'Status', mic: 'Mikrofon', micOk: 'Erlaubt', micDenied: 'Verweigert',
      err: 'Fehler', close: 'Schließen', keyPh: 'qlk_v1_... Schlüssel hier einfügen (von sdk.quranlab.ai)',
      keySave: 'Prüfen und speichern', keyOnly: 'Der Schlüssel bleibt nur im Speicher dieses Tabs, nicht in localStorage',
    whisperWhy: '6,17 GB Modell (CC-BY-NC-4.0) läuft nicht im Browser — eigener Server nötig',
    keyGet: 'Schlüssel holen', modelPage: 'Modellseite', saveUrl: 'Adresse speichern',
    fab: '5 Engines (neu)',
      rec: 'Aufnahme (5 s)', recStop: 'Aufnahme beenden', run: 'Vergleichen',
      ref: 'Referenz-Aya', wer: 'Wortfehler', latency: 'Zeit', text: 'Erkannter Text',
      googleLive: 'Google funktioniert nur live mit Mikrofon und akzeptiert keine Aufnahme',
      noResults: 'Noch kein Ergebnis', modelBytes: 'Bytes', downloading2: 'Wird heruntergeladen',
    },
    en: {
      title: 'Five speech engines (experimental)',
      sub: 'Every status is measured on the real device — nothing is simulated',
      online: 'Online', offline: 'Offline', notInst: 'Not installed', downloaded: 'Downloaded', downloading: 'Downloading',
      ready: 'Ready', listening: 'Listening', processing: 'Processing', ok: 'Recognition successful',
      failed: 'Failed', needsNet: 'Requires internet', unsupported: 'Unsupported on this device',
      needsKey: 'Official key required', download: 'Download', del: 'Delete', listen: 'Start',
      stop: 'Stop', select: 'Select', selected: 'Selected', compare: 'Compare all engines',
      size: 'Size', status: 'Status', mic: 'Microphone', micOk: 'Granted', micDenied: 'Denied',
      err: 'Error', close: 'Close', keyPh: 'Paste qlk_v1_... key (get it at sdk.quranlab.ai)',
      keySave: 'Verify and save', keyOnly: 'The key stays in this tab memory only, never in localStorage',
    whisperWhy: '6.17 GB weights (CC-BY-NC-4.0) cannot run in a browser — a self-hosted server is required',
    keyGet: 'Get key', modelPage: 'Model page', saveUrl: 'Save URL',
    fab: '5 engines',
      rec: 'Record (5 s)', recStop: 'Stop recording', run: 'Compare',
      ref: 'Reference ayah', wer: 'Word errors', latency: 'Time', text: 'Recognised text',
      googleLive: 'Google works live with the microphone only and cannot replay a recording',
      noResults: 'No results yet', modelBytes: 'bytes', downloading2: 'Downloading',
    },
    ar: {
      title: 'خمسة محرّكات للتعرّف على الصوت (تجريبي)',
      sub: 'كل الحالات تُقاس على الجهاز الحقيقي — لا شيء مُحاكى',
      online: 'متصل', offline: 'دون اتصال', notInst: 'غير مثبّت', downloaded: 'تم التنزيل', downloading: 'جارٍ التنزيل',
      ready: 'جاهز', listening: 'يستمع', processing: 'جارٍ المعالجة', ok: 'تم التعرّف بنجاح',
      failed: 'فشل', needsNet: 'يتطلّب الإنترنت', unsupported: 'غير مدعوم على هذا الجهاز',
      needsKey: 'مفتاح رسمي مطلوب', download: 'تنزيل', del: 'حذف', listen: 'ابدأ',
      stop: 'إيقاف', select: 'اختيار', selected: 'مختار', compare: 'مقارنة كل المحرّكات',
      size: 'الحجم', status: 'الحالة', mic: 'الميكروفون', micOk: 'مسموح', micDenied: 'مرفوض',
      err: 'خطأ', close: 'إغلاق', keyPh: 'الصق مفتاح qlk_v1_... هنا (من sdk.quranlab.ai)',
      keySave: 'تحقّق واحفظ', keyOnly: 'يبقى المفتاح في ذاكرة هذا التبويب فقط، ولا يُحفظ في localStorage',
      whisperWhy: 'أوزان ٦٫١٧ غيغابايت (CC-BY-NC-4.0) لا تعمل في المتصفح — يلزم خادم خاص',
      keyGet: 'احصل على المفتاح', modelPage: 'صفحة النموذج', saveUrl: 'حفظ العنوان',
      fab: '٥ محرّكات جديدة',
      rec: 'تسجيل (٥ ثوانٍ)', recStop: 'إنهاء التسجيل', run: 'مقارنة',
      ref: 'الآية المرجعية', wer: 'خطأ الكلمات', latency: 'الزمن', text: 'النص المتعرَّف عليه',
      googleLive: 'يعمل Google مع الميكروفون المباشر فقط ولا يقبل إعادة التسجيل',
      noResults: 'لا نتائج بعد', modelBytes: 'بايت', downloading2: 'جارٍ التنزيل',
    }
  };
  function t(key) { const l = lang(); const d = T[l] || (l === 'ar' ? T.en : T.ku); return d[key] || T.en[key] || key; }
  function isRtl() { const l = lang(); return l === 'ku' || l === 'fa' || l === 'ar'; }
  function dirStyle() { return isRtl() ? 'direction:rtl;text-align:right;' : 'direction:ltr;text-align:left;'; }

  // ------------------------------------------------------------------ text tools
  const AR_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u06DD\u06DE]/g;
  function normalizeAr(input) {
    return String(input || '')
      .replace(AR_DIACRITICS, '')
      .replace(/[\u0622\u0623\u0625\u0627\u0671\u0672\u0673]/g, '\u0627')
      .replace(/\u0649/g, '\u064A')
      .replace(/\u0629/g, '\u0647')
      .replace(/\u0624/g, '\u0648')
      .replace(/\u0626/g, '\u064A')
      .replace(/[^\u0621-\u064A\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function tokenizeAr(text) {
    const n = normalizeAr(text);
    return n ? n.split(' ') : [];
  }

  let verseIndex = null;
  function buildVerseIndex() {
    if (verseIndex) return verseIndex;
    verseIndex = [];
    if (typeof QURAN_ALL_PAGES === 'undefined') return verseIndex;
    const seen = new Set();
    Object.keys(QURAN_ALL_PAGES).forEach((p) => {
      const arr = QURAN_ALL_PAGES[p];
      if (!Array.isArray(arr)) return;
      arr.forEach((v) => {
        if (!v || !v.ar) return;
        const key = v.surahNum + ':' + v.num;
        if (seen.has(key)) return;
        seen.add(key);
        const tokens = tokenizeAr(v.ar);
        verseIndex.push({ surah: v.surahNum, ayah: v.num, tokens: tokens, text: v.ar });
      });
    });
    return verseIndex;
  }
  let wordSet = null;
  function quranWordSet() {
    if (wordSet) return wordSet;
    wordSet = new Set();
    buildVerseIndex().forEach((v) => v.tokens.forEach((w) => wordSet.add(w)));
    return wordSet;
  }
  function verseText(surah, ayah) {
    const idx = buildVerseIndex();
    const v = idx.find((x) => x.surah === Number(surah) && x.ayah === Number(ayah));
    return v ? v.text : '';
  }

  // Longest-common-subsequence length over normalised words.
  function lcsLength(a, b) {
    if (!a.length || !b.length) return 0;
    let prev = new Uint16Array(b.length + 1);
    let cur = new Uint16Array(b.length + 1);
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        cur[j] = a[i - 1] === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
      }
      const tmp = prev; prev = cur; cur = tmp;
      cur.fill(0);
    }
    return prev[b.length];
  }

  function matchQuran(text) {
    const q = tokenizeAr(text);
    if (!q.length) return null;
    const idx = buildVerseIndex();
    if (!idx.length) return null;
    const MAX = 6236;
    const byFirst = new Map();
    idx.forEach((v, i) => {
      const first = v.tokens[0];
      if (!first) return;
      let list = byFirst.get(first);
      if (!list) { list = []; byFirst.set(first, list); }
      if (list.length < 60) list.push(i);
    });
    const candidates = new Set();
    for (const tok of q) {
      const list = byFirst.get(tok);
      if (list) list.forEach((i) => candidates.add(i));
    }
    if (!candidates.size) idx.forEach((v, i) => { if (i < MAX) candidates.add(i); });
    let best = null;
    candidates.forEach((i) => {
      const v = idx[i];
      if (!v) return;
      const shared = lcsLength(q, v.tokens);
      const score = shared / Math.max(q.length, v.tokens.length);
      const coverage = shared / q.length;
      const rank = coverage * 0.7 + score * 0.3;
      if (!best || rank > best.rank) best = { surah: v.surah, ayah: v.ayah, rank: rank, coverage: coverage, shared: shared, words: v.tokens.length };
    });
    if (!best) return null;
    best.confident = best.coverage >= 0.55;
    return best;
  }

  function wordErrors(refText, hypText) {
    const a = tokenizeAr(refText), b = tokenizeAr(hypText);
    const prev = new Uint16Array(a.length + 1);
    const cur = new Uint16Array(a.length + 1);
    for (let i = 0; i <= a.length; i++) prev[i] = i;
    for (let j = 1; j <= b.length; j++) {
      cur[0] = j;
      for (let i = 1; i <= a.length; i++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        cur[i] = Math.min(prev[i] + 1, cur[i - 1] + 1, prev[i - 1] + cost);
      }
      prev.set(cur);
    }
    const dist = prev[a.length];
    return { dist: dist, refWords: a.length, hypWords: b.length, rate: a.length ? dist / a.length : 0 };
  }

  function resampleTo16k(samples, sampleRate) {
    if (sampleRate === 16000) return samples;
    const ratio = 16000 / sampleRate;
    const n = Math.max(1, Math.round(samples.length * ratio));
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const src = i / ratio;
      const i0 = Math.floor(src), i1 = Math.min(i0 + 1, samples.length - 1);
      const frac = src - i0;
      out[i] = samples[i0] * (1 - frac) + samples[i1] * frac;
    }
    return out;
  }

  // ------------------------------------------------------- Quran ASR Small (on-device)
  function smallWorker() {
    if (state.small.worker) return state.small.worker;
    const w = new Worker('quran_asr_small_worker.js?v=v3_r41');
    w.onmessage = (e) => {
      const msg = e.data || {};
      const s = state.small;
      if (msg.type === 'progress') {
        s.downloading = true;
        s.progress = Math.max(s.progress, Math.min(99, msg.pct || 0));
        s.bytes = msg.received || s.bytes;
        renderPanel();
      } else if (msg.type === 'ready') {
        s.downloading = false; s.ready = true; s.installed = true; s.progress = 100;
        s.bytes = msg.bytes || s.bytes; s.error = '';
        if (window.QuranVoiceAI && window.QuranVoiceAI.refreshStatus) window.QuranVoiceAI.refreshStatus();
        renderPanel();
      } else if (msg.type === 'status') {
        s.installed = (msg.cachedBytes || 0) >= (msg.expected || 0) * 0.99;
        s.bytes = msg.cachedBytes || 0;
        s.ready = !!msg.ready || s.ready;
        renderPanel();
      } else if (msg.type === 'result') {
        s.processing = false;
        s.lastMs = msg.ms || 0;
        const pending = pendingSmall.get(msg.reqId);
        if (pending) { pendingSmall.delete(msg.reqId); pending(msg); }
        renderPanel();
      } else if (msg.type === 'error') {
        s.downloading = false; s.processing = false; s.error = msg.error || 'error';
        const pending = msg.reqId ? pendingSmall.get(msg.reqId) : null;
        if (pending) { pendingSmall.delete(msg.reqId); pending({ error: s.error }); }
        renderPanel();
      } else if (msg.type === 'deleted') {
        s.installed = false; s.ready = false; s.progress = 0; s.bytes = 0; s.error = '';
        renderPanel();
      }
    };
    w.onerror = (ev) => { state.small.error = (ev && ev.message) || 'worker error'; renderPanel(); };
    state.small.worker = w;
    return w;
  }
  const pendingSmall = new Map();
  let smallSeq = 0;

  function smallInit() {
    const w = smallWorker();
    state.small.downloading = !state.small.ready;
    state.small.error = '';
    w.postMessage({ type: 'init' });
    return w;
  }
  async function probeSmallCache() {
    if (typeof caches === 'undefined') return;
    try {
      const cache = await caches.open('quran-asr-small-v1');
      const m = await cache.match('model.int8.onnx');
      const tk = await cache.match('tokens.txt');
      let size = 0;
      if (m) size = (await m.clone().blob()).size;
      const ok = size >= 36081762 * 0.99 && !!tk;
      state.small.bytes = size;
      state.small.installed = ok;
      if (ok && !state.small.ready) state.small.progress = 100;
      renderPanel();
    } catch (e) {}
  }
  function smallCheck() {
    try { smallWorker().postMessage({ type: 'status' }); } catch (e) {}
  }
  function smallDelete() {
    try { smallWorker().postMessage({ type: 'delete' }); } catch (e) {}
  }
  function smallTranscribe(audio) {
    return new Promise((resolve) => {
      const reqId = ++smallSeq;
      const w = smallWorker();
      const timer = setTimeout(() => { pendingSmall.delete(reqId); resolve({ text: '', error: 'timeout' }); }, 60000);
      pendingSmall.set(reqId, (msg) => { clearTimeout(timer); resolve(msg); });
      const copy = new Float32Array(audio);
      w.postMessage({ type: 'transcribe', reqId: reqId, audio: copy }, [copy.buffer]);
    });
  }

  // Live microphone capture for Quran ASR Small. One stream at a time, own VAD.
  let live = null;
  function startSmallLive(callbacks) {
    callbacks = callbacks || {};
    stopSmallLive();
    if (!state.small.installed && !state.small.ready) {
      state.small.error = t('notInst');
      if (callbacks.onError) callbacks.onError('model-not-installed');
      renderPanel();
      return Promise.resolve(false);
    }
    return navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    }).then((stream) => {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      const ctx = new Ctx({ sampleRate: 16000 });
      const src = ctx.createMediaStreamSource(stream);
      const proc = ctx.createScriptProcessor(4096, 1, 1);
      const mute = ctx.createGain();
      mute.gain.value = 0;
      const session = {
        stream: stream, ctx: ctx, src: src, proc: proc, mute: mute,
        callbacks: callbacks, buf: [], bufLen: 0, voicedMs: 0, silenceMs: 0,
        inSpeech: false, speakingSince: 0, stopping: false
      };
      live = session;
      proc.onaudioprocess = (ev) => {
        if (!live || live !== session || session.stopping) return;
        const input = ev.inputBuffer.getChannelData(0);
        const sampleRate = ctx.sampleRate;
        const chunk = sampleRate === 16000 ? new Float32Array(input) : resampleTo16k(input, sampleRate);
        let sum = 0;
        for (let i = 0; i < chunk.length; i++) sum += chunk[i] * chunk[i];
        const rms = Math.sqrt(sum / chunk.length);
        const ms = chunk.length / 16;
        state.small.lastRms = rms;
        if (rms > (state.small.peakRms || 0)) state.small.peakRms = rms;
        session.buf.push(chunk);
        session.bufLen += chunk.length;
        if (rms >= 0.010) {
          if (!session.inSpeech) { session.inSpeech = true; session.speakingSince = performance.now(); }
          session.voicedMs += ms;
          session.silenceMs = 0;
        } else if (session.inSpeech) {
          session.silenceMs += ms;
        }
        const tooLong = session.bufLen >= 16000 * 14;
        const ended = session.inSpeech && session.silenceMs >= 900 && session.voicedMs >= 700 && session.bufLen >= 16000 * 1.0;
        if (ended || tooLong) {
          const audio = concatFloat(session.buf, session.bufLen);
          session.buf = []; session.bufLen = 0; session.voicedMs = 0;
          session.silenceMs = 0; session.inSpeech = false;
          dispatchSmall(audio, session.callbacks);
        }
      };
      src.connect(proc);
      proc.connect(mute);
      mute.connect(ctx.destination);
      if (ctx.state === 'suspended') ctx.resume();
      state.small.listening = true;
      state.small.error = '';
      if (callbacks.onStart) callbacks.onStart();
      renderPanel();
      return true;
    }).catch((err) => {
      state.small.listening = false;
      state.small.error = (err && err.name === 'NotAllowedError') ? t('micDenied') : String(err && err.message || err);
      if (callbacks.onError) callbacks.onError(err && err.name === 'NotAllowedError' ? 'not-allowed' : 'mic-error');
      renderPanel();
      return false;
    });
  }

  function concatFloat(chunks, total) {
    const out = new Float32Array(total);
    let off = 0;
    for (const c of chunks) { out.set(c, off); off += c.length; }
    return out;
  }

  function dispatchSmall(audio, callbacks) {
    if (!audio.length || audio.length < 16000 * 0.9) return;
    state.small.processing = true;
    renderPanel();
    smallTranscribe(audio).then((res) => {
      if (!res || !res.text) { state.small.processing = false; renderPanel(); return; }
      const tokens = (window.QuranVoiceAI && window.QuranVoiceAI.tokenizeQuranText)
        ? window.QuranVoiceAI.tokenizeQuranText(res.text)
        : tokenizeAr(res.text);
      // Drop a one-word echo that merely repeats the tail of the previous segment.
      const prev = state.small.prevTokens || [];
      if (tokens.length === 1 && prev.length && prev.join('').endsWith(tokens[0])) {
        state.small.processing = false; renderPanel(); return;
      }
      // A lone fragment that is not a Quranic word is noise, not recitation.
      if (tokens.length === 1 && tokens[0].length <= 5 && !quranWordSet().has(tokens[0])) {
        state.small.processing = false; renderPanel(); return;
      }
      if (tokens.length) {
        state.small.installed = true;
        state.small.prevTokens = tokens.slice(-2);
        state.small.lastText = res.text;
        state.small.lastMs = res.ms || state.small.lastMs;
        state.small.segments++;
        if (callbacks && callbacks.onDeltaTokens) callbacks.onDeltaTokens(tokens, true, res.text);
        if (callbacks && callbacks.onTranscript) callbacks.onTranscript(tokens.join(' '), true, tokens, res.text);
      }
      state.small.processing = false;
      renderPanel();
    });
  }

  function stopSmallLive() {
    const session = live;
    live = null;
    if (!session) { state.small.listening = false; return; }
    session.stopping = true;
    if (session.bufLen >= 16000 * 0.5) {
      dispatchSmall(concatFloat(session.buf, session.bufLen), session.callbacks);
    }
    session.buf = []; session.bufLen = 0;
    try { session.proc.onaudioprocess = null; session.proc.disconnect(); } catch (e) {}
    try { session.src.disconnect(); } catch (e) {}
    try { session.mute.disconnect(); } catch (e) {}
    try { session.stream.getTracks().forEach((tr) => tr.stop()); } catch (e) {}
    try { if (session.ctx.state !== 'closed') session.ctx.close(); } catch (e) {}
    state.small.listening = false;
    if (session.callbacks && session.callbacks.onEnd) { try { session.callbacks.onEnd(); } catch (e) {} }
    renderPanel();
  }

  // ------------------------------------------------- Tarteel (official open model)
  function tarteelWorker() {
    if (state.tarteel.worker) return state.tarteel.worker;
    const w = new Worker('quran_offline_whisper_worker.js?v=20261129_r13', { type: 'module' });
    w.onmessage = (e) => {
      const msg = e.data || {};
      const s = state.tarteel;
      if (msg.type === 'progress') { s.loading = true; s.progress = msg.progress || 0; renderPanel(); }
      else if (msg.type === 'ready') { s.loading = false; s.ready = true; s.progress = 100; renderPanel(); }
      else if (msg.type === 'transcript') {
        s.lastText = msg.text || ''; s.lastMs = msg.ms || 0;
        const p = pendingTarteel.get(msg.reqId);
        if (p) { pendingTarteel.delete(msg.reqId); p(msg); }
        renderPanel();
      } else if (msg.type === 'error') {
        s.loading = false; s.error = msg.error || 'error';
        const p = msg.reqId ? pendingTarteel.get(msg.reqId) : null;
        if (p) { pendingTarteel.delete(msg.reqId); p({ text: '', error: s.error }); }
        renderPanel();
      }
    };
    state.tarteel.worker = w;
    return w;
  }
  const pendingTarteel = new Map();
  let tarteelSeq = 0;
  let tarteelTier = 'tiny';
  function tarteelInit(tier) {
    const nextTier = (tier === 'base' || tier === 'tiny') ? tier : (tarteelTier || 'tiny');
    if (tarteelTier !== nextTier) {
      /* switching tier: drop the old model so the worker reloads with the new candidates */
      try { tarteelWorker().terminate(); } catch (e) {}
      state.tarteel.worker = null;
      state.tarteel.ready = false;
    }
    tarteelTier = nextTier;
    state.tarteel.loading = true; state.tarteel.error = '';
    tarteelWorker().postMessage({ type: 'init', tier: tarteelTier });
    renderPanel();
  }
  function tarteelTranscribe(audio) {
    return new Promise((resolve) => {
      const reqId = ++tarteelSeq;
      const w = tarteelWorker();
      const started = performance.now();
      const timer = setTimeout(() => { pendingTarteel.delete(reqId); resolve({ text: '', error: 'timeout' }); }, 90000);
      pendingTarteel.set(reqId, (msg) => { clearTimeout(timer); resolve(Object.assign({ ms: Math.round(performance.now() - started) }, msg)); });
      const copy = new Float32Array(audio);
      w.postMessage({ type: 'transcribe', reqId: reqId, audio: copy }, [copy.buffer]);
    });
  }

  // ------------------------------------------------- TajweedFormer V4 (official SDK)
  let tajweedModule = null;
  async function tajweedLoad() {
    const s = state.tajweed;
    s.error = '';
    if (!s.key) { s.error = t('needsKey'); renderPanel(); return false; }
    s.loading = true; renderPanel();
    try {
      if (!tajweedModule) {
        tajweedModule = await import('https://cdn.jsdelivr.net/npm/@quran-lab/tajweedformer@4.0.3/+esm');
      }
      const api = tajweedModule.loadQuranLab ? await tajweedModule.loadQuranLab({}) : (window.QuranLab && window.QuranLab.v4);
      const Client = (api && api.TajweedClient) || tajweedModule.TajweedClient;
      if (!Client) throw new Error('SDK interface not found');
      s.client = await Client.create({ key: s.key });
      s.model = await s.client.model();
      s.ready = !!s.model;
      s.loading = false;
      renderPanel();
      return s.ready;
    } catch (err) {
      s.loading = false; s.ready = false;
      s.error = String(err && err.message || err);
      renderPanel();
      return false;
    }
  }
  function stopTajweed() {
    try { if (state.tajweed.session) state.tajweed.session.stop(); } catch (e) {}
    state.tajweed.session = null;
    state.tajweed.listening = false;
  }
  async function startTajweedLive(callbacks) {
    const s = state.tajweed;
    if (!s.ready && !(await tajweedLoad())) {
      if (callbacks && callbacks.onError) callbacks.onError('tajweed-not-ready');
      return false;
    }
    try {
      stopTajweed();
      s.session = await s.model.listen({ endOnSilenceMs: 1500 });
      s.listening = true; renderPanel();
      (async () => {
        try {
          for await (const chunk of s.session.chunks) {
            const text = (chunk && chunk.decoded && chunk.decoded.text) || '';
            if (!text) continue;
            s.lastText = text;
            const tokens = window.QuranVoiceAI.tokenizeQuranText(text);
            if (tokens.length && callbacks) {
              if (callbacks.onDeltaTokens) callbacks.onDeltaTokens(tokens, true, text);
              if (callbacks.onTranscript) callbacks.onTranscript(tokens.join(' '), true, tokens, text);
            }
            renderPanel();
          }
        } catch (err) { s.error = String(err && err.message || err); }
        s.listening = false; renderPanel();
      })();
      return true;
    } catch (err) {
      s.error = String(err && err.message || err); s.listening = false; renderPanel();
      return false;
    }
  }

  // --------------------------------- Whisper Quran fine-tune (~6.2 GB, needs a server)
  function whisperServerSet(url) {
    state.whisperFt.endpoint = String(url || '').trim();
    try { localStorage.setItem(LS_SERVER, state.whisperFt.endpoint); } catch (e) {}
    state.whisperFt.ready = !!state.whisperFt.endpoint;
    renderPanel();
  }
  function encodeWav(samples) {
    const buf = new ArrayBuffer(44 + samples.length * 2);
    const view = new DataView(buf);
    const writeStr = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };
    writeStr(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); writeStr(8, 'WAVE');
    writeStr(12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
    view.setUint16(22, 1, true); view.setUint32(24, 16000, true); view.setUint32(28, 32000, true);
    view.setUint16(32, 2, true); view.setUint16(34, 16, true);
    writeStr(36, 'data'); view.setUint32(40, samples.length * 2, true);
    let off = 44;
    for (let i = 0; i < samples.length; i++, off += 2) {
      const v = Math.max(-1, Math.min(1, samples[i]));
      view.setInt16(off, v < 0 ? v * 0x8000 : v * 0x7FFF, true);
    }
    return new Blob([buf], { type: 'audio/wav' });
  }
  async function whisperServerTranscribe(audio) {
    const url = state.whisperFt.endpoint;
    if (!url) throw new Error('no-server');
    const started = performance.now();
    const form = new FormData();
    form.append('file', encodeWav(audio), 'recording.wav');
    form.append('model', 'whisper-quran-v1');
    form.append('language', 'ar');
    const res = await fetch(url, { method: 'POST', body: form });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    return { text: data.text || '', ms: Math.round(performance.now() - started) };
  }

  // ------------------------------------------------------------- registry & status
  const ENGINES = [
    { id: 'google_speech', name: 'Google Speech Recognition', icon: '🌐', offline: false, size: '0 MB', note: 'cloud' },
    { id: 'quran_asr_small', name: 'Quran ASR Small', icon: '📖', offline: true, size: '36.1 MB', note: 'MIT · sherpa-onnx CTC' },
    { id: 'tajweedformer', name: 'TajweedFormer V4', icon: '🕌', offline: false, size: '≈57 MB', hidden: true, note: 'NPL-1.3 · official SDK' },
    { id: 'tarteel', name: 'Tarteel Recognition', icon: '🎙️', offline: true, size: '≈122.6 MB', note: 'open Tarteel model' },
    { id: 'whisper_quran_ft', name: 'Whisper Quran Fine-tuned', icon: '🧠', offline: false, size: '6.17 GB', hidden: true, note: 'CC-BY-NC-4.0' }
  ];

  function micPermission() {
    if (!navigator.permissions || !navigator.permissions.query) return Promise.resolve('unknown');
    return navigator.permissions.query({ name: 'microphone' }).then((p) => p.state).catch(() => 'unknown');
  }

  function statusOf(id) {
    if (id === 'google_speech') {
      const ok = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
      return ok ? { key: 'ready', label: t('ready'), tone: '#34d399' }
                : { key: 'unsupported', label: t('unsupported'), tone: '#f87171' };
    }
    if (id === 'quran_asr_small') {
      const s = state.small;
      if (s.error) return { key: 'failed', label: t('failed'), tone: '#f87171', detail: s.error };
      if (s.listening) return { key: 'listening', label: t('listening'), tone: '#38bdf8' };
      if (s.processing) return { key: 'processing', label: t('processing'), tone: '#a78bfa' };
      if (s.downloading) return { key: 'downloading', label: t('downloading'), tone: '#fbbf24' };
      if (s.ready) return { key: 'ready', label: t('ready'), tone: '#34d399' };
      if (s.installed) return { key: 'downloaded', label: t('downloaded'), tone: '#a78bfa' };
      return { key: 'not_installed', label: t('notInst'), tone: '#94a3b8' };
    }
    if (id === 'tajweedformer') {
      const s = state.tajweed;
      if (s.listening) return { key: 'listening', label: t('listening'), tone: '#38bdf8' };
      if (s.ready) return { key: 'ready', label: t('ready'), tone: '#34d399' };
      if (s.loading) return { key: 'downloading', label: t('processing'), tone: '#fbbf24' };
      if (s.error) return { key: 'failed', label: t('failed'), tone: '#f87171', detail: s.error };
      return { key: 'needs_key', label: t('needsKey'), tone: '#fbbf24' };
    }
    if (id === 'tarteel') {
      const s = state.tarteel;
      const ready = s.ready || !!(window.QuranVoiceAI && window.QuranVoiceAI.isOfflineReady && window.QuranVoiceAI.isOfflineReady());
      if (ready) return { key: 'ready', label: t('ready'), tone: '#34d399' };
      if (s.error) return { key: 'failed', label: t('failed'), tone: '#f87171', detail: s.error };
      if (s.loading) return { key: 'downloading', label: t('downloading'), tone: '#fbbf24' };
      return { key: 'not_installed', label: t('notInst'), tone: '#94a3b8' };
    }
    if (id === 'whisper_quran_ft') {
      const ep = state.whisperFt.endpoint;
      if (!ep) return { key: 'unsupported', label: t('unsupported'), tone: '#f87171', detail: t('whisperWhy') };
      return { key: 'needs_net', label: t('needsNet'), tone: '#fbbf24', detail: ep };
    }
    return { key: 'unknown', label: '—', tone: '#94a3b8' };
  }

  function activeEngineId() {
    const id = (window.QuranVoiceAI && window.QuranVoiceAI.getEngine) ? window.QuranVoiceAI.getEngine() : 'google_speech';
    if (id === 'local_whisper') return 'tarteel';
    return id;
  }

  function engineCard(e) {
    const st = statusOf(e.id);
    const selected = activeEngineId() === e.id;
    const small = state.small;
    const progressBar = (e.id === 'quran_asr_small' && small.downloading)
      ? `<div style="margin-top:8px;"><div style="height:6px;border-radius:99px;background:rgba(255,255,255,0.12);overflow:hidden;"><div style="height:100%;width:${small.progress}%;background:linear-gradient(90deg,#38bdf8,#a78bfa);"></div></div><div style="font-size:0.68rem;color:#94a3b8;margin-top:4px;">${small.progress}% · ${Math.round((small.bytes || 0) / 1048576)} / 34.4 MB</div></div>` : '';
    const actions = [];
    if (e.id === 'quran_asr_small') {
      if (!(small.installed || small.ready)) {
        actions.push(`<button data-act="small-download" style="padding:7px 12px;border-radius:9px;border:none;cursor:pointer;font-weight:700;background:#2563eb;color:#fff;">${t('download')}</button>`);
      } else {
        actions.push(`<span style="font-size:0.7rem;font-weight:800;color:#34d399;">✓ ${(small.bytes / 1048576).toFixed(1)} MB</span>`);
      }
      if (small.installed || small.ready) actions.push(`<button data-act="small-delete" style="padding:7px 12px;border-radius:9px;border:1px solid rgba(248,113,113,0.5);cursor:pointer;font-weight:700;background:transparent;color:#fca5a5;">${t('del')}</button>`);
    }
    if (e.id === 'tajweedformer') {
      actions.push(`<input id="asr5TajweedKey" type="password" placeholder="${t('keyPh')}" style="flex:1 1 100%;min-width:0;padding:7px 9px;border-radius:9px;border:1px solid rgba(255,255,255,0.18);background:rgba(255,255,255,0.06);color:#fff;font-size:0.72rem;">`);
      actions.push(`<button data-act="tajweed-key" style="padding:7px 12px;border-radius:9px;border:none;cursor:pointer;font-weight:700;background:#7c3aed;color:#fff;">${t('keySave')}</button>`);
      actions.push(`<a href="https://sdk.quranlab.ai" target="_blank" rel="noopener noreferrer" style="padding:7px 12px;border-radius:9px;border:1px solid rgba(34,211,238,0.55);background:rgba(34,211,238,0.10);color:#67e8f9;font-weight:700;font-size:0.72rem;text-decoration:none;">${t('keyGet')} ↗</a>`);
    }
    if (e.id === 'tarteel') {
      /* r106: two keyless tiers — tiny (≈40 MB, fast) and base (≈100 MB, much more precise on Quran) */
      const tierBtn = (tier, label, color) => actions.push(`<button data-act="tarteel-tier" data-tier="${tier}" style="padding:7px 12px;border-radius:9px;border:none;cursor:pointer;font-weight:700;background:${color};color:#fff;">${label}</button>`);
      tierBtn('tiny', `⚡ ${t('download')} tiny (~40 MB)`, '#0f766e');
      tierBtn('base', `🎯 ${t('download')} base (~100 MB · دقیق‌تر)`, '#4c1d95');
    }
    if (e.id === 'whisper_quran_ft') {
      if (!state.whisperFt.endpoint) actions.push(`<a href="https://huggingface.co/wasimlhr/whisper-quran-v1" target="_blank" rel="noopener noreferrer" style="font-size:0.7rem;color:#f9a8d4;text-decoration:none;">${t('modelPage')} ↗</a>`);
      actions.push(`<input id="asr5WhisperUrl" type="url" placeholder="https://my-server/transcribe" value="${state.whisperFt.endpoint.replace(/"/g, '&quot;')}" style="flex:1 1 100%;min-width:0;padding:7px 9px;border-radius:9px;border:1px solid rgba(255,255,255,0.18);background:rgba(255,255,255,0.06);color:#fff;font-size:0.72rem;">`);
      actions.push(`<button data-act="whisper-url" style="padding:7px 12px;border-radius:9px;border:none;cursor:pointer;font-weight:700;background:#475569;color:#fff;">${t('saveUrl')}</button>`);
    }
    actions.push(`<button data-act="select" data-id="${e.id}" style="padding:7px 12px;border-radius:9px;border:1px solid ${selected ? '#34d399' : 'rgba(255,255,255,0.25)'};cursor:pointer;font-weight:800;background:${selected ? 'rgba(52,211,153,0.18)' : 'transparent'};color:${selected ? '#34d399' : '#e2e8f0'};">${selected ? t('selected') : t('select')}</button>`);
    return `
      <div class="asr5-card" data-engine="${e.id}" style="border:1px solid ${selected ? 'rgba(52,211,153,0.55)' : 'rgba(255,255,255,0.12)'};border-radius:14px;padding:12px;background:rgba(255,255,255,0.045);display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <span style="font-size:1.2rem;">${e.icon}</span>
          <div style="flex:1 1 130px;min-width:0;">
            <div style="font-weight:800;color:#f8fafc;font-size:0.86rem;overflow-wrap:anywhere;">${e.name}</div>
            <div style="font-size:0.68rem;color:#94a3b8;overflow-wrap:anywhere;">${e.note} · ${e.size} · ${e.offline ? t('offline') : t('online')}</div>
          </div>
          <span style="font-size:0.7rem;font-weight:800;padding:4px 9px;border-radius:99px;background:${st.tone}22;color:${st.tone};border:1px solid ${st.tone}55;">${st.label}</span>
        </div>
        ${st.detail ? `<div style="font-size:0.68rem;color:${st.key === 'failed' ? '#fca5a5' : '#94a3b8'};overflow-wrap:anywhere;line-height:1.5;">${st.key === 'failed' ? t('err') + ': ' : ''}${String(st.detail).slice(0, 180)}</div>` : ''}
        ${progressBar}
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:2px;">${actions.join('')}</div>
        ${e.id === 'quran_asr_small' && state.small.lastText ? `<div style="font-size:0.74rem;color:#cbd5e1;direction:rtl;">${state.small.lastText}</div>` : ''}
      </div>`;
  }

  function panelHtml() {
    const micOk = state._mic === 'granted';
    return `
      <div class="neo3d-hub-sheet" style="width:100%;max-width:560px;max-height:90vh;display:flex;flex-direction:column;padding:16px;overflow:hidden;border-radius:20px;background:linear-gradient(160deg,#0b1220,#111827 55%,#0b1220);border:1px solid rgba(255,255,255,0.1);${dirStyle()}">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,0.08);">
          <div>
            <div style="font-weight:900;color:#fff;font-size:0.98rem;">${t('title')}</div>
            <div style="font-size:0.7rem;color:#94a3b8;margin-top:2px;">${t('sub')}</div>
          </div>
          <button data-act="close" style="width:32px;height:32px;border-radius:10px;border:none;background:rgba(255,255,255,0.08);color:#e2e8f0;cursor:pointer;">✕</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;padding:10px 0 4px;font-size:0.7rem;color:#cbd5e1;">
          <span style="padding:3px 8px;border-radius:99px;background:rgba(255,255,255,0.06);">${t('mic')}: ${micOk ? t('micOk') : (state._mic === 'denied' ? t('micDenied') : state._mic || '—')}</span>
          <span style="padding:3px 8px;border-radius:99px;background:rgba(255,255,255,0.06);">${t('size')}: 36.1 MB (Quran ASR Small)</span>
        </div>
        <div style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:10px;padding:8px 2px 78px;">${ENGINES.filter((e) => !e.hidden).map(engineCard).join('')}</div>
        <div style="padding-top:10px;border-top:1px solid rgba(255,255,255,0.08);display:flex;gap:8px;">
          <button data-act="compare" style="flex:1;padding:10px;border-radius:12px;border:none;cursor:pointer;font-weight:800;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;">${t('compare')}</button>
        </div>
      </div>`;
  }

  function ensurePanel() {
    let el = document.getElementById('quranAsr5Panel');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'quranAsr5Panel';
    el.style.cssText = 'display:none;position:fixed;inset:0;z-index:18000;background:rgba(3,7,18,0.9);backdrop-filter:blur(14px);align-items:center;justify-content:center;padding:14px;';
    el.addEventListener('click', (ev) => {
      if (ev.target === el) closePanel();
      const btn = ev.target.closest && ev.target.closest('[data-act]');
      if (!btn) return;
      handlePanelAction(btn.getAttribute('data-act'), btn.getAttribute('data-id'), btn);
    });
    document.body.appendChild(el);
    return el;
  }
  function openPanel() {
    const el = ensurePanel();
    el.style.display = 'flex';
    micPermission().then((p) => { state._mic = p; renderPanel(); });
    probeSmallCache();
    smallCheck();
    renderPanel();
  }
  function closePanel() {
    const el = document.getElementById('quranAsr5Panel');
    if (el) el.style.display = 'none';
  }
  function renderPanel() {
    const el = document.getElementById('quranAsr5Panel');
    if (!el || el.style.display === 'none') return;
    el.innerHTML = panelHtml();
    const keyInput = document.getElementById('asr5TajweedKey');
    if (keyInput) keyInput.value = state.tajweed.key;
  }
  function handlePanelAction(act, id, btnEl) {
    if (act === 'close') return closePanel();
    if (act === 'small-download') return smallInit();
    if (act === 'small-delete') return smallDelete();
    if (act === 'tarteel-install') return tarteelInit();
    if (act === 'tajweed-key') {
      const el = document.getElementById('asr5TajweedKey');
      state.tajweed.key = el ? el.value.trim() : '';
      return tajweedLoad();
    }
    if (act === 'whisper-url') {
      const el = document.getElementById('asr5WhisperUrl');
      return whisperServerSet(el ? el.value.trim() : '');
    }
    if (act === 'tarteel-install') return tarteelInit('tiny');
    if (act === 'tarteel-tier') return tarteelInit(btnEl && btnEl.dataset && btnEl.dataset.tier ? btnEl.dataset.tier : 'base');
    if (act === 'select') return selectEngine(id);
    if (act === 'compare') return openCompare();
  }

  function selectEngine(id) {
    if (id === 'google_speech') { window.QuranVoiceAI.setEngine('google_speech'); closePanel(); return true; }
    if (id === 'tarteel') { window.QuranVoiceAI.setEngine('local_whisper'); closePanel(); return true; }
    if (id === 'quran_asr_small') {
      if (!state.small.ready && !state.small.installed) {
        state.small.error = t('notInst'); renderPanel(); return false;
      }
      window.QuranVoiceAI.setEngine('quran_asr_small'); closePanel(); return true;
    }
    if (id === 'tajweedformer') {
      if (!state.tajweed.ready) { state.tajweed.error = t('needsKey'); renderPanel(); return false; }
      window.QuranVoiceAI.setEngine('tajweedformer'); closePanel(); return true;
    }
    if (id === 'whisper_quran_ft') {
      if (!state.whisperFt.endpoint) { state.whisperFt.error = t('unsupported'); renderPanel(); return false; }
      window.QuranVoiceAI.setEngine('whisper_quran_ft'); closePanel(); return true;
    }
    return false;
  }

  // --------------------------------------------------------------- comparison mode
  async function startCompareRecording() {
    if (state.compare.recording) return;
    state.compare.recError = '';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks = [];
      state.compare.recorder = rec;
      state.compare.recording = true;
      rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      rec.onstop = async () => {
        state.compare.recording = false;
        try { stream.getTracks().forEach((tr) => tr.stop()); } catch (e) {}
        const blob = new Blob(chunks, { type: chunks[0] ? chunks[0].type : 'audio/webm' });
        try {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          const ctx = new Ctx();
          const buf = await ctx.decodeAudioData(await blob.arrayBuffer());
          const merged = buf.numberOfChannels > 1 ? (() => {
            const left = buf.getChannelData(0), right = buf.getChannelData(1);
            const out = new Float32Array(left.length);
            for (let i = 0; i < left.length; i++) out[i] = (left[i] + right[i]) / 2;
            return out;
          })() : buf.getChannelData(0);
          state.compare.clip = resampleTo16k(new Float32Array(merged), buf.sampleRate);
          if (ctx.state !== 'closed') ctx.close();
        } catch (err) {
          state.compare.recError = String(err && err.message || err);
        }
        renderCompare();
      };
      rec.start();
      renderCompare();
      setTimeout(() => { try { if (rec.state === 'recording') rec.stop(); } catch (e) {} }, 6000);
    } catch (err) {
      state.compare.recording = false;
      state.compare.recError = err && err.name === 'NotAllowedError' ? t('micDenied') : String(err && err.message || err);
      renderCompare();
    }
  }

  function compareRowsHtml() {
    const rows = state.compare.rows;
    if (!rows.length) return `<div style="font-size:0.75rem;color:#94a3b8;">${t('noResults')}</div>`;
    return rows.map((r) => `
      <div style="border:1px solid rgba(255,255,255,0.1);border-radius:12px;padding:9px;background:rgba(255,255,255,0.04);display:flex;flex-direction:column;gap:4px;">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:center;">
          <div style="font-weight:800;color:#e2e8f0;font-size:0.8rem;">${r.name}</div>
          <div style="font-size:0.68rem;color:${r.ok ? '#34d399' : '#f87171'};">${r.ok ? t('ok') : (r.status || t('failed'))}</div>
        </div>
        <div style="font-size:0.75rem;color:#cbd5e1;direction:rtl;min-height:1em;">${r.text || '—'}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:0.66rem;color:#94a3b8;">
          <span>${t('latency')}: ${r.ms != null ? r.ms + ' ms' : '—'}</span>
          <span>${t('wer')}: ${r.wer != null ? r.wer + ' / ' + r.refWords : '—'}</span>
          <span>${r.match ? r.match.surah + ':' + r.match.ayah : '—'}</span>
          <span>${r.offline ? t('offline') : t('online')}</span>
        </div>
        ${r.note ? `<div style="font-size:0.66rem;color:#fbbf24;">${r.note}</div>` : ''}
      </div>`).join('');
  }

  function renderCompare() {
    const el = document.getElementById('quranAsr5Compare');
    if (!el) return;
    const c = state.compare;
    const clipSec = c.clip ? (c.clip.length / 16000).toFixed(1) : null;
    el.innerHTML = `
      <div class="neo3d-hub-sheet" style="width:100%;max-width:600px;max-height:92vh;display:flex;flex-direction:column;padding:16px;overflow:hidden;border-radius:20px;background:linear-gradient(160deg,#0b1220,#111827 55%,#0b1220);border:1px solid rgba(255,255,255,0.1);${dirStyle()}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding-bottom:10px;border-bottom:1px solid rgba(255,255,255,0.08);">
          <div style="font-weight:900;color:#fff;font-size:0.95rem;">${t('compare')}</div>
          <button data-act="close-cmp" style="width:32px;height:32px;border-radius:10px;border:none;background:rgba(255,255,255,0.08);color:#e2e8f0;cursor:pointer;">✕</button>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 0;font-size:0.72rem;color:#cbd5e1;">
          <span>${t('ref')}</span>
          <input id="asr5RefSurah" type="number" min="1" max="114" value="${c.refSurah}" style="width:64px;padding:5px;border-radius:8px;border:1px solid rgba(255,255,255,0.18);background:rgba(255,255,255,0.06);color:#fff;">
          <span>:</span>
          <input id="asr5RefAyah" type="number" min="1" max="286" value="${c.refAyah}" style="width:64px;padding:5px;border-radius:8px;border:1px solid rgba(255,255,255,0.18);background:rgba(255,255,255,0.06);color:#fff;">
          <button data-act="rec" style="margin-left:auto;padding:8px 12px;border-radius:10px;border:none;cursor:pointer;font-weight:800;background:${c.recording ? '#b91c1c' : '#0e7490'};color:#fff;">${c.recording ? t('recStop') : t('rec')}</button>
        </div>
        ${c.recError ? `<div style="font-size:0.7rem;color:#fca5a5;padding-bottom:6px;">${t('err')}: ${c.recError}</div>` : ''}
        <div style="font-size:0.7rem;color:#94a3b8;padding-bottom:6px;">${clipSec ? '🎧 ' + clipSec + ' s · 16 kHz' : '—'}</div>
        <div style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding:4px 2px;">${compareRowsHtml()}</div>
        <div style="padding-top:10px;border-top:1px solid rgba(255,255,255,0.08);display:flex;gap:8px;">
          <button data-act="run" style="flex:1;padding:10px;border-radius:12px;border:none;cursor:pointer;font-weight:800;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;opacity:${c.running || !c.clip ? 0.55 : 1};">${c.running ? t('processing') : t('run')}</button>
        </div>
      </div>`;
  }

  function openCompare() {
    let el = document.getElementById('quranAsr5Compare');
    if (!el) {
      el = document.createElement('div');
      el.id = 'quranAsr5Compare';
      el.style.cssText = 'display:none;position:fixed;inset:0;z-index:18100;background:rgba(3,7,18,0.92);backdrop-filter:blur(14px);align-items:center;justify-content:center;padding:14px;';
      el.addEventListener('click', (ev) => {
        if (ev.target === el) return closeCompare();
        const btn = ev.target.closest && ev.target.closest('[data-act]');
        if (!btn) return;
        const act = btn.getAttribute('data-act');
        if (act === 'close-cmp') return closeCompare();
        if (act === 'rec') return startCompareRecording();
        if (act === 'run') return runComparison();
      });
      document.body.appendChild(el);
    }
    el.style.display = 'flex';
    renderCompare();
  }
  function closeCompare() {
    const el = document.getElementById('quranAsr5Compare');
    if (el) el.style.display = 'none';
  }

  async function runComparison() {
    const c = state.compare;
    if (c.running || !c.clip) return;
    const surahEl = document.getElementById('asr5RefSurah');
    const ayahEl = document.getElementById('asr5RefAyah');
    c.refSurah = Number(surahEl && surahEl.value) || 1;
    c.refAyah = Number(ayahEl && ayahEl.value) || 1;
    const refText = verseText(c.refSurah, c.refAyah);
    c.running = true;
    c.rows = [];
    renderCompare();

    const push = (row) => { c.rows.push(row); renderCompare(); };
    const evaluate = (row, text, ms) => {
      const m = text ? matchQuran(text) : null;
      const err = refText && text ? wordErrors(refText, text) : null;
      return Object.assign(row, {
        ok: !!(text && text.length), text: text || '', ms: ms, match: m,
        wer: err ? err.dist : null, refWords: err ? err.refWords : null
      });
    };

    // Google: live microphone only, cannot replay a clip.
    push({ name: 'Google Speech Recognition', ok: false, status: t('needsNet'), note: t('googleLive'), offline: false });

    // Quran ASR Small (on-device)
    try {
      if (state.small.ready || state.small.installed) {
        const r = await smallTranscribe(c.clip);
        const row = evaluate({ name: 'Quran ASR Small', offline: true }, r.text, r.ms);
        if (r.error) { row.ok = false; row.status = t('failed'); row.note = r.error; }
        push(row);
      } else {
        push({ name: 'Quran ASR Small', ok: false, status: t('notInst'), note: t('download'), offline: true });
      }
    } catch (err) {
      push({ name: 'Quran ASR Small', ok: false, status: t('failed'), note: String(err && err.message || err), offline: true });
    }

    // Tarteel (official open model)
    try {
      const ready = state.tarteel.ready || (window.QuranVoiceAI && window.QuranVoiceAI.isOfflineReady && window.QuranVoiceAI.isOfflineReady());
      if (ready) {
        const r = await tarteelTranscribe(c.clip);
        const row = evaluate({ name: 'Tarteel Recognition', offline: true }, r.text, r.ms);
        if (r.error) { row.ok = false; row.status = t('failed'); row.note = r.error; }
        push(row);
      } else {
        push({ name: 'Tarteel Recognition', ok: false, status: t('notInst'), note: t('download'), offline: true });
      }
    } catch (err) {
      push({ name: 'Tarteel Recognition', ok: false, status: t('failed'), note: String(err && err.message || err), offline: true });
    }

    c.running = false;
    renderCompare();
  }

  // ------------------------------------------------------------------- public API
  function recognizeBuffer(id, audio) {
    if (id === 'quran_asr_small') return smallTranscribe(audio);
    if (id === 'tarteel') return tarteelTranscribe(audio);
    if (id === 'whisper_quran_ft' && state.whisperFt.endpoint) return whisperServerTranscribe(audio);
    return Promise.reject(new Error(id === 'google_speech' ? 'live-only' : 'unsupported'));
  }

  let smallWatchTimer = null;
  function installFromModal() {
    if (!state.small.installed && !state.small.ready) { state.small.error = ''; smallInit(); }
    watchSmallStatus('asr5SmallStatus');
  }
  function deleteFromModal() {
    try { smallDelete(); } catch (e) {}
    setTimeout(() => watchSmallStatus('asr5SmallStatus'), 500);
  }
  function watchSmallStatus(elId) {
    if (smallWatchTimer) clearInterval(smallWatchTimer);
    const paint = () => {
      const el = document.getElementById(elId);
      if (!el) { if (smallWatchTimer) clearInterval(smallWatchTimer); smallWatchTimer = null; return; }
      const s = state.small;
      const st = statusOf('quran_asr_small');
      let txt = st.label;
      if (s.downloading) txt += ' — ' + Math.round(s.progress || 0) + '%';
      if (s.installed && s.bytes) txt += ' · ✓ ' + (s.bytes / 1048576).toFixed(1) + ' MB';
      el.textContent = txt;
      el.style.color = st.tone;
      const done = s.installed || s.ready;
      const dl = document.getElementById('asr5SmallDl');
      const del = document.getElementById('asr5SmallDel');
      if (dl) dl.style.display = done ? 'none' : 'inline-block';
      if (del) del.style.display = done ? 'inline-block' : 'none';
    };
    paint();
    smallWatchTimer = setInterval(paint, 600);
  }

  let modalWatch = null;
  function paintModalStatuses() {
    const map = { asr5SmallStatus: 'quran_asr_small', asr5TajweedStatus: 'tajweedformer', asr5WhisperStatus: 'whisper_quran_ft' };
    let any = false;
    for (const elId of Object.keys(map)) {
      const el = document.getElementById(elId);
      if (!el) continue;
      any = true;
      const id = map[elId];
      const st = statusOf(id);
      let txt = st.label;
      if (id === 'quran_asr_small' && state.small.downloading) txt += ' — ' + Math.round(state.small.progress || 0) + '%';
      if (id === 'quran_asr_small' && state.small.installed && state.small.bytes) txt += ' · ✓ ' + (state.small.bytes / 1048576).toFixed(1) + ' MB';
      if (st.detail) txt += ' — ' + String(st.detail).slice(0, 140);
      el.textContent = txt;
      el.style.color = st.tone;
      if (id === 'quran_asr_small') {
        const done = state.small.installed || state.small.ready;
        const dl = document.getElementById('asr5SmallDl');
        const del = document.getElementById('asr5SmallDel');
        if (dl) dl.style.display = done ? 'none' : 'inline-block';
        if (del) del.style.display = done ? 'inline-block' : 'none';
        if (done) { const setup = document.getElementById('asrSetupSmall'); if (setup) setup.style.display = 'none'; }
      }
    }
    if (!any && modalWatch) { clearInterval(modalWatch); modalWatch = null; }
  }
  function watchModalStatuses() {
    if (modalWatch) clearInterval(modalWatch);
    paintModalStatuses();
    modalWatch = setInterval(paintModalStatuses, 800);
  }
  function tajweedKeyFromModal() {
    const el = document.getElementById('asr5TajweedKeyModal');
    state.tajweed.key = el ? el.value.trim() : '';
    paintModalStatuses();
    tajweedLoad().then(() => {
      if (state.tajweed.ready) { const setup = document.getElementById('asrSetupTajweed'); if (setup) setup.style.display = 'none'; }
      paintModalStatuses();
    });
  }
  function whisperUrlFromModal() {
    const el = document.getElementById('asr5WhisperUrlModal');
    whisperServerSet(el ? el.value.trim() : '');
    paintModalStatuses();
  }

  function summaryLine() {
    const short = { google_speech: 'Google', quran_asr_small: 'ASR Small', tarteel: 'Tarteel', tajweedformer: 'Tajweed', whisper_quran_ft: 'Whisper' };
    const parts = ENGINES.map((e) => short[e.id] + ': ' + statusOf(e.id).label);
    const readyCount = ENGINES.filter((e) => { const k = statusOf(e.id).key; return k === 'ready' || k === 'listening'; }).length;
    return '✓ ' + readyCount + '/' + ENGINES.length + ' — ' + parts.join(' · ');
  }

  window.QuranASR5 = {
    engines: ENGINES,
    summaryLine: summaryLine,
    state: state,
    openPanel: openPanel,
    closePanel: closePanel,
    openCompare: openCompare,
    closeCompare: closeCompare,
    statusOf: statusOf,
    selectEngine: selectEngine,
    matchQuran: matchQuran,
    wordErrors: wordErrors,
    verseText: verseText,
    startSmallLive: startSmallLive,
    stopSmallLive: stopSmallLive,
    startTajweedLive: startTajweedLive,
    stopTajweed: stopTajweed,
    smallInit: smallInit,
    smallDelete: smallDelete,
    tarteelInit: tarteelInit,
    recognizeBuffer: recognizeBuffer,
    resampleTo16k: resampleTo16k,
    refresh: renderPanel,
    installFromModal: installFromModal,
    deleteFromModal: deleteFromModal,
    watchSmallStatus: watchSmallStatus,
    watchModalStatuses: watchModalStatuses,
    tajweedKeyFromModal: tajweedKeyFromModal,
    whisperUrlFromModal: whisperUrlFromModal,
    probeSmallCache: probeSmallCache
  };

  // Single entry point: the card inside the existing engine modal (no floating duplicate).
  function bootFab() {
    if (typeof caches !== 'undefined') setTimeout(() => { try { probeSmallCache(); } catch (e) {} }, 700);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootFab);
  } else { bootFab(); }
})();