/**
 * QuranVoiceAI v5.0 - Precision Quranic Speech Recognition & Stateful Alignment Engine
 *
 * Engines:
 * 1. 'groq_whisper'  : Cloud Whisper Large-v3-Turbo via 16kHz RIFF WAV live VAD chunks (zero WebM header corruption)
 * 2. 'local_whisper' : 100% Offline Tarteel Quran ONNX Whisper in dedicated ES Module Web Worker (live 16kHz PCM VAD)
 * 3. 'google_speech' : Browser SpeechRecognition with Longest-Common-Prefix (LCP) token delta & alternatives
 *
 * Includes Canonical Uthmani-to-Spoken Normalizer, All 14 Muqatta'at, Isti'adhah/Basmalah Guard,
 * Mid-Ayah Pause Retention, Word Repetition Tolerance, Waqf-wa-Ibtida Backtracking, and Strict Anti-AutoFill.
 */

(function (window) {
  'use strict';

  const STORAGE_ENGINE_KEY = 'quran_voice_engine';
  const STORAGE_OFFLINE_TIER_KEY = 'quran_offline_model_tier';

  // Cloudflare Workers Secure Proxy Endpoint (API key lives ONLY in Cloudflare Secret GROQ_API_KEY)
  const GROQ_PROXY_URL = (typeof window.QURAN_GROQ_PROXY_URL === 'string' && window.QURAN_GROQ_PROXY_URL.trim())
    ? window.QURAN_GROQ_PROXY_URL.trim()
    : 'https://quran-voice-proxy.YOUR-SUBDOMAIN.workers.dev/api/transcribe';

  // Optional user-supplied Groq key: the shipped proxy is a placeholder, so the
  // cloud engine is enabled either by a real proxy URL or by a key the user pastes
  // into the engine dialog (kept locally, sent only to api.groq.com).
  const GROQ_DIRECT_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
  const GROQ_KEY_STORAGE = 'quran_groq_api_key';
  function getGroqKey() {
    try { return (localStorage.getItem(GROQ_KEY_STORAGE) || '').trim(); } catch (e) { return ''; }
  }
  function setGroqKey(key) {
    try {
      const k = String(key || '').trim();
      if (k) localStorage.setItem(GROQ_KEY_STORAGE, k); else localStorage.removeItem(GROQ_KEY_STORAGE);
    } catch (e) {}
  }
  function isCloudConfigured() { return CLOUD_ENGINE_CONFIGURED || !!getGroqKey(); }

  const ENGINES_KNOWN_IDS = ['groq_whisper', 'local_whisper', 'google_speech', 'quran_asr_small', 'tajweedformer', 'whisper_quran_ft'];
  let activeEngineId = 'groq_whisper';
  try {
    const saved = localStorage.getItem(STORAGE_ENGINE_KEY);
    if (saved && ENGINES_KNOWN_IDS.indexOf(saved) !== -1) {
      activeEngineId = saved;
    }
  } catch (e) {}

  let offlineModelTier = 'fast';
  try {
    offlineModelTier = localStorage.getItem(STORAGE_OFFLINE_TIER_KEY) || 'fast';
  } catch (e) {}

  let isCurrentlyListening = false;
  let isFlushingQueue = false;
  let flushSafetyTimer = null;
  let captureBootId = 0;
  let sessionFlushToken = 0;
  let activeCallbacks = null;

  // Live 16kHz PCM WebAudio pipeline state (shared by groq_whisper & local_whisper)
  let micStream = null;
  let audioCtx = null;
  let sourceNode = null;
  let processorNode = null;
  let muteGainNode = null;
  let pcmChunks16k = [];
  let pcmSampleCount = 0;
  let preRollBuffer = new Float32Array(0);
  let noiseFloorRms = 0.004;
  let isSpeechActive = false;
  let speechStartMs = 0;
  let lastVoiceMs = 0;
  let peakChunkRms = 0;
  let nextChunkHasOverlap = false;
  let prevEmittedTokens = [];
  let dispatchSeqCounter = 0;
  let nextExpectedSeq = 1;
  const pendingSeqResults = new Map();
  const overlapSeqSet = new Set();
  const activeFetchControllers = new Set();

  // Offline Web Worker state
  let offlineWorker = null;
  let offlineModelReady = false;
  let offlineModelLoading = false;
  let offlineLoadProgress = 0;
  let offlineLoadedModelName = '';

  // Native SpeechRecognition state
  let nativeSpeechRec = null;
  let nativeRestartTimer = null;
  let nativeSessionId = 0;
  let nativeLastEventAt = 0;
  let nativeRestartAttempt = 0;
  let nativeWatchdog = null;
  let nativeReboot = null;

  // V3.1 — the cloud proxy shipped with a placeholder address, so the *default*
  // engine could never transcribe. Detect that instead of failing silently.
  const CLOUD_ENGINE_CONFIGURED = !/YOUR-SUBDOMAIN|example\.com|\/\/\s*$/i.test(GROQ_PROXY_URL);

  function isNativeSpeechSupported() {
    return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  function engineUsable(engineId) {
    if (engineId === 'groq_whisper') return isCloudConfigured();
    if (engineId === 'local_whisper') return true; // works after the one-time model download
    if (engineId === 'google_speech') return isNativeSpeechSupported();
    // Experimental engines only count as usable once their own adapter proved it.
    if (engineId === 'quran_asr_small') return !!(window.QuranASR5 && window.QuranASR5.state.small.installed);
    if (engineId === 'tajweedformer') return !!(window.QuranASR5 && window.QuranASR5.state.tajweed.ready);
    if (engineId === 'whisper_quran_ft') return !!(window.QuranASR5 && window.QuranASR5.state.whisperFt.endpoint);
    return false;
  }

  function pickUsableEngine() {
    if (engineUsable(activeEngineId)) return activeEngineId;
    if (isNativeSpeechSupported()) return 'google_speech';
    if (isCloudConfigured()) return 'groq_whisper';
    return 'local_whisper';
  }

  // Never boot on an engine that cannot work: the default cloud proxy ships
  // unconfigured, which is why "option 1" appeared dead to users.
  if (!engineUsable(activeEngineId)) {
    const initialEngine = pickUsableEngine();
    if (initialEngine !== activeEngineId) {
      activeEngineId = initialEngine;
      try { localStorage.setItem(STORAGE_ENGINE_KEY, initialEngine); } catch (e) {}
    }
  }

  function asrText(key) {
    let lang = 'ku';
    try { lang = window.quran_app_language || localStorage.getItem('quran_app_language') || 'ku'; } catch (e) {}
    const dict = {
      switched: {
        ku: '🎙️ موتۆری دەنگ گۆڕدرا بۆ Google Live — سێرڤەری Whisper ڕێک نەخراوە',
        ar: '🎙️ تم تغيير محرك الصوت إلى Google Live — خدمة Whisper غير مهيأة',
        de: '🎙️ Spracherkennung auf Google Live umgestellt — Whisper-Server ist nicht konfiguriert',
        en: '🎙️ Switched the voice engine to Google Live — the Whisper server is not configured'
      },
      unavailable: {
        ku: '⚠️ موتۆری دەنگ بەردەست نییە؛ Google Chrome بەکاربهێنە یان مۆدێلی ئۆفلاین دابگرە',
        ar: '⚠️ محرك الصوت غير متاح؛ استخدم Google Chrome أو نزّل النموذج دون اتصال',
        de: '⚠️ Spracherkennung nicht verfügbar — Google Chrome nutzen oder Offline-Modell laden',
        en: '⚠️ No speech engine available — use Google Chrome or download the offline model'
      },
      micDenied: {
        ku: '🎤 مۆڵەتی مایک نەدرا. لە ڕێکخستنەکانی وێبگەڕ ڕێگە بدە',
        ar: '🎤 لم يُسمح بالوصول إلى الميكروفون. اسمح به من إعدادات المتصفح',
        de: '🎤 Mikrofonzugriff verweigert — bitte in den Browser-Einstellungen erlauben',
        en: '🎤 Microphone access denied — allow it in the browser settings'
      }
    };
    const row = dict[key] || {};
    return row[lang] || row.en || '';
  }

  const ENGINES = {
    groq_whisper: {
      id: 'groq_whisper',
      name: 'Whisper AI',
      icon: '⚡',
      color: '#10b981'
    },
    local_whisper: {
      id: 'local_whisper',
      name: 'Tarteel Offline',
      icon: '🧠',
      color: '#38bdf8'
    },
    google_speech: {
      id: 'google_speech',
      name: 'Google Speech',
      icon: '🌐',
      color: '#fbbf24'
    },
    quran_asr_small: {
      id: 'quran_asr_small',
      name: 'Quran ASR Small',
      icon: '📖',
      color: '#a78bfa'
    },
    tajweedformer: {
      id: 'tajweedformer',
      name: 'TajweedFormer V4',
      icon: '🕌',
      color: '#22d3ee'
    },
    whisper_quran_ft: {
      id: 'whisper_quran_ft',
      name: 'Whisper Quran FT',
      icon: '🧠',
      color: '#f472b6'
    }
  };

  // Known Whisper silence/subtitle hallucinations in Arabic
  const WHISPER_HALLUCINATION_PATTERNS = [
    /اشتركوا?\s+في\s+القنا/,
    /لا\s+تنسوا?\s+الاشتراك/,
    /شكرا\s+للمشاهد/,
    /ترجم[ةه]\s+نانسي/,
    /ترجم[ةه]\s+وتدقيق/,
    /الحقوق\s+محفوظ/,
    /قنا[ةه]\s+الجزير/,
    /موسيقى/,
    /^[\s.\u060C\u061B\u061F…\-_]+$/
  ];

  function isWhisperHallucination(rawText) {
    if (!rawText) return true;
    const t = String(rawText).trim();
    if (!t || t.length < 2) return true;
    for (const pat of WHISPER_HALLUCINATION_PATTERNS) {
      if (pat.test(t)) return true;
    }
    return false;
  }

  // =========================================================================
  // 1. CANONICAL UTHMANI & SPOKEN QURANIC ARABIC NORMALIZER
  // =========================================================================

  // Spoken letter-name expansions for all 14 Quranic Muqatta'at (longest first!)
  function normalizeMuqattaatPhrase(text) {
    if (!text) return '';
    let s = String(text)
      .replace(/\b(?:1000|١٠٠٠|١۰۰۰)\b/g, ' الف ')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '');

    // 5-letter Muqatta'at
    s = s.replace(/ك[اآ]ف\s*ه[اآء]?\s*ي[اآء]?\s*ع[يی]ن\s*ص[اآ]د/g, ' كهيعص ');
    // 4-letter Muqatta'at
    s = s.replace(/[اإأآٱ]لف\s*ل[اآ]م\s*م[يی]م\s*ص[اآ]د/g, ' المص ');
    s = s.replace(/[اإأآٱ]لف\s*ل[اآ]م\s*م[يی]م\s*ر[اآ]ء?/g, ' المر ');
    // 3-letter Muqatta'at
    s = s.replace(/ط[اآ]ء?\s*س[يی]ن\s*م[يی]م/g, ' طسم ');
    s = s.replace(/ع[يی]ن\s*س[يی]ن\s*ق[اآ]ف/g, ' عسق ');
    s = s.replace(/[اإأآٱ]لف\s*ل[اآ]م\s*ر[اآ]ء?/g, ' الر ');
    s = s.replace(/(?:[اإأآٱ]لف|[اإأآٱ]لاف|[اإأآٱ]ف)\s*ل[اآ]?م?\s*م[يی]م/g, ' الم ');
    s = s.replace(/[اإأآٱ]لفل[اآ]م\s*م[يی]م/g, ' الم ');
    s = s.replace(/[اإأآٱ]لفل[اآ]م[يی]م/g, ' الم ');
    s = s.replace(/[اإأآٱ]لام[يی]م/g, ' الم ');
    // 2-letter Muqatta'at
    s = s.replace(/ط[اآ]ء?\s*س[يی]ن/g, ' طس ');
    s = s.replace(/ط[اآ]ء?\s*ه[اآ]ء?(?=\s|$)/g, ' طه ');
    s = s.replace(/ي[اآ]ء?\s*س[يی]ن/g, ' يس ');
    s = s.replace(/ح[اآ]ء?\s*م[يی]م/g, ' حم ');
    // 1-letter Muqatta'at (standalone word boundary)
    s = s.replace(/(^|\s)ص[اآ]د(?=\s|$)/g, '$1ص');
    s = s.replace(/(^|\s)ق[اآ]ف(?=\s|$)/g, '$1ق');
    s = s.replace(/(^|\s)ن[وۥ]ن(?=\s|$)/g, '$1ن');

    // Common fused STT words
    s = s.replace(/بسمالله/g, 'بسم الله')
         .replace(/الحمدلله/g, 'الحمد لله')
         .replace(/انشاءالله/g, 'ان شاء الله');

    return s.replace(/\s+/g, ' ').trim();
  }

  function normalizeQuranWord(word) {
    if (!word) return '';
    let s = String(word).trim();
    if (!s) return '';

    if (s === '1000' || s === '١٠٠٠' || s === '١۰۰۰') return 'الف';

    // 1. Strip Quranic stop signs, rub el hizb, sajdah, ayah numbers
    s = s.replace(/[\u06D6-\u06ED\u0600-\u060F\u06DD\u06DE۞۩۝]/g, '');

    // 2. Remove tashkeel & maddah EXCEPT dagger alef (\u0670)
    s = s.replace(/[\u064B-\u065F\u0640]/g, '');

    // 3. Uthmani Waw/Yaa + Dagger-Alef orthography BEFORE generic \u0670 -> ا
    s = s.replace(/صلو\u0670?[ةه]/g, 'صلاه')
         .replace(/زكو\u0670?[ةه]/g, 'زكاه')
         .replace(/حيو\u0670?[ةه]/g, 'حياه')
         .replace(/غدو\u0670?[ةه]/g, 'غداه')
         .replace(/مشكو\u0670?[ةه]/g, 'مشكاه')
         .replace(/نجو\u0670?[ةه]/g, 'نجاه')
         .replace(/منو\u0670?[ةه]/g, 'مناه')
         .replace(/ربو\u0670?ا?/g, 'ربا')
         .replace(/تور[\u0649\u064A]\u0670?[ةه]/g, 'توراه');

    // 4. Strip dagger alef immediately after Alef Maqsura (\u0649) or Alef (so علىٰ -> علي, NOT عليا)
    s = s.replace(/([\u0649\u0627\u0622\u0623\u0625\u0671])\u0670/g, '$1');

    // 5. Convert remaining Uthmani dagger alef to standard Alef (الكتٰب -> الكتاب)
    s = s.replace(/\u0670/g, 'ا');

    // 6. Unify Alef variants
    s = s.replace(/[\u0622\u0623\u0625\u0671]/g, 'ا');

    // 7. Silent plural Waw-Alif BEFORE stripping hamza (so كفروا -> كفرو, while سواء stays سوا)
    s = s.replace(/وا$/g, 'و');

    // 8. Unify Hamza seats
    s = s.replace(/ءا/g, 'ا')
         .replace(/ؤ/g, 'و')
         .replace(/ئ/g, 'ي')
         .replace(/ستهزءون/g, 'ستهزيون')
         .replace(/خاسءين/g, 'خاسيين')
         .replace(/صابءين/g, 'صابيين')
         .replace(/ء/g, '');

    // 9. Unify Yaa / Alef Maqsura / Taa Marbuta / Kaf
    s = s.replace(/[\u0649\u064A\u06CC]/g, 'ي');
    s = s.replace(/ة/g, 'ه');
    s = s.replace(/[\u0643\u06A9\u06AA]/g, 'ك');

    // 10. Collapse elongated Madd letters
    s = s.replace(/ا+/g, 'ا').replace(/ي+/g, 'ي').replace(/و+/g, 'و');

    // 11. Keep Arabic letters only
    s = s.replace(/[^\u0621-\u064A]/g, '');
    if (!s) return '';

    // 12. Canonicalize Uthmani demonstratives, pronouns & names
    s = s.replace(/^([وفبكل]?)هاذا$/, '$1هذا')
         .replace(/^([وفبكل]?)هاذه$/, '$1هذه')
         .replace(/^([وفبكل]?)هاولاء?$/, '$1هولا')
         .replace(/^([وفبكل]?)هولاء?$/, '$1هولا')
         .replace(/^([وفبكل]?)هاكذا$/, '$1هكذا')
         .replace(/^([وفبكل]?)ذالك(م|ما|ن)?$/, '$1ذلك$2')
         .replace(/^([وف]?)لاكن(ه|هم|كم|ا|نا)?$/, '$1لكن$2')
         .replace(/^([وف]?)اولايك(م)?$/, '$1اوليك$2')
         .replace(/^([وفبكل]?)الرحمان$/, '$1الرحمن')
         .replace(/^رحمان$/, 'رحمن')
         .replace(/^([وفبكل]?)الصراط$/, '$1السراط')
         .replace(/^صراط$/, 'سراط')
         .replace(/^([وفبكل]?)الاه(كم|نا|هم|ي|ين|ا)?$/, '$1اله$2')
         .replace(/^([وفبكل]?)ابراهم$/, '$1ابراهيم')
         .replace(/^([وفبكل]?)اسمعيل$/, '$1اسماعيل')
         .replace(/^([وفبكل]?)اسحق$/, '$1اسحاق')
         .replace(/^([وفبكل]?)هرون$/, '$1هارون')
         .replace(/^([وفبكل]?)سليمن$/, '$1سليمان')
         .replace(/^([وفبكل]?)(ال)?ملئكه$/, '$1$2ملايكه')
         .replace(/^ياسين$/, 'يس')
         .replace(/^طاها$/, 'طه')
         .replace(/^حاميم$/, 'حم');

    return s;
  }

  function tokenizeQuranText(text) {
    if (!text) return [];
    const pre = normalizeMuqattaatPhrase(text);
    const rawParts = pre.split(/\s+/).filter(Boolean);
    const out = [];
    for (let i = 0; i < rawParts.length; i++) {
      const n = normalizeQuranWord(rawParts[i]);
      if (n) out.push(n);
    }
    return out;
  }

  function normalizeQuranPhrase(text) {
    return tokenizeQuranText(text).join(' ');
  }

  /**
   * Identically extracts displayable & matchable words from a verse object in QURAN_ALL_PAGES.
   * Strips prepended Bismillah on Ayah 1 of Surahs 2..114 (except 9) and attaches standalone
   * Quranic pause marks (ۛ, ۖ, ۗ, ۚ, ۘ, ۙ, ۞, ۩) to adjacent words so DOM word indices
   * and alignment target indices NEVER drift apart!
   */
  function extractCleanVerseWords(verseObj) {
    if (!verseObj || !verseObj.ar) return { displayWords: [], normWords: [] };
    let rawAr = String(verseObj.ar).trim();

    let rawTokens = rawAr.split(/\s+/).filter(Boolean);

    // Reliably strip 4-word Bismillah prefix from Ayah 1 of Surahs 2..114 (except Surah 1 & Surah 9)
    if (verseObj.num === 1 && verseObj.surahNum !== 1 && verseObj.surahNum !== 9) {
      let checkIdx = 0;
      if (rawTokens[0] && !normalizeQuranWord(rawTokens[0])) checkIdx = 1; // leading ۞ if any
      if (
        rawTokens.length >= checkIdx + 4 &&
        normalizeQuranWord(rawTokens[checkIdx]) === 'بسم' &&
        normalizeQuranWord(rawTokens[checkIdx + 1]) === 'الله' &&
        normalizeQuranWord(rawTokens[checkIdx + 2]) === 'الرحمن' &&
        normalizeQuranWord(rawTokens[checkIdx + 3]) === 'الرحيم'
      ) {
        rawTokens = rawTokens.slice(checkIdx + 4);
      }
    }

    const displayWords = [];
    const normWords = [];
    let pendingLeadingSymbol = '';

    for (let i = 0; i < rawTokens.length; i++) {
      const tok = rawTokens[i];
      const norm = normalizeQuranWord(tok);
      if (!norm) {
        // Token is purely a stop sign / hizb mark (e.g. ۛ, ۖ, ۞)
        if (displayWords.length > 0) {
          displayWords[displayWords.length - 1] += '\u00A0' + tok;
        } else {
          pendingLeadingSymbol = tok + '\u00A0';
        }
      } else {
        displayWords.push(pendingLeadingSymbol + tok);
        pendingLeadingSymbol = '';
        normWords.push(norm);
      }
    }

    return { displayWords, normWords };
  }

  // Non-native phonetic key (Kurdish, Persian, Turkish, German accents)
  function toPhoneticRoot(normW) {
    if (!normW) return '';
    return normW
      .replace(/[صث]/g, 'س')
      .replace(/[ذضظ]/g, 'ز')
      .replace(/ط/g, 'ت')
      .replace(/ح/g, 'ه')
      .replace(/ع/g, 'ا')
      .replace(/[قغ]/g, 'ك')
      .replace(/ا+/g, 'ا');
  }

  function stripDefinitePrefix(w) {
    if (!w || w.length < 4) return w;
    if (w.startsWith('وال') || w.startsWith('فال') || w.startsWith('بال') || w.startsWith('كال')) {
      return w.length >= 6 ? w.slice(3) : w;
    }
    if (w.startsWith('لل') && w.length >= 5) return w.slice(2);
    if (w.startsWith('ال') && w.length >= 5) return w.slice(2);
    if ((w[0] === 'و' || w[0] === 'ف' || w[0] === 'ب' || w[0] === 'ل') && w.length >= 5) {
      return w.slice(1);
    }
    return w;
  }

  function editDistance(a, b) {
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const dp = new Array(n + 1);
    for (let j = 0; j <= n; j++) dp[j] = j;
    for (let i = 1; i <= m; i++) {
      let prev = dp[0];
      dp[0] = i;
      for (let j = 1; j <= n; j++) {
        const temp = dp[j];
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
        prev = temp;
      }
    }
    return dp[n];
  }

  // Muqatta'at component letter sequences for streaming engines that emit letter names one by one
  const MUQATTAAT_SEQUENCES = {
    'الم': ['الف', 'لام', 'ميم'],
    'المص': ['الف', 'لام', 'ميم', 'صاد'],
    'الر': ['الف', 'لام', 'را'],
    'المر': ['الف', 'لام', 'ميم', 'را'],
    'كهيعص': ['كاف', 'ها', 'يا', 'عين', 'صاد'],
    'طسم': ['طا', 'سين', 'ميم'],
    'طس': ['طا', 'سين'],
    'طه': ['طا', 'ها'],
    'يس': ['يا', 'سين'],
    'حم': ['حا', 'ميم'],
    'عسق': ['عين', 'سين', 'قاف']
  };

  /**
   * Strict Quran Word Matcher:
   * - NEVER matches two unrelated words merely sharing 'ال'
   * - Supports Uthmani orthography & Qira'at (مالك/ملك)
   * - Supports Kurdish/Persian phonetic consonantal shifts ONLY when root stems match >= 82%
   */
  function doQuranWordsMatch(spokenRaw, targetRaw) {
    const n1 = normalizeQuranWord(spokenRaw);
    const n2 = normalizeQuranWord(targetRaw);
    if (!n1 || !n2) return false;
    if (n1 === n2) return true;

    // Qira'at & well-known Quranic pairs
    if ((n1 === 'مالك' && n2 === 'ملك') || (n1 === 'ملك' && n2 === 'مالك')) return true;

    // Tajweed nasal assimilation (Idgham/Iqlab fused forms)
    if (
      (n1 === 'ميقول' && n2 === 'منيقول') ||
      (n1 === 'مربهم' && n2 === 'منربهم') ||
      (n1 === 'ممبعد' && n2 === 'منبعد')
    ) return true;

    // Non-native phonetic exact match (e.g. السرات == الصراط, زلك == ذلك, المستكيم == المستقيم)
    const p1 = toPhoneticRoot(n1);
    const p2 = toPhoneticRoot(n2);
    if (p1 === p2 && p1.length >= 2) return true;

    // Short words (<= 3 chars, e.g. لا, في, من, ما, الم, يس, طه, حم, ص, ق, ن) MUST match exactly above!
    if (n1.length <= 3 || n2.length <= 3) return false;

    // Compare roots AFTER stripping 'ال' / 'و' so 'الرحمن' vs 'الكتاب' has 0% false overlap!
    const root1 = stripDefinitePrefix(n1);
    const root2 = stripDefinitePrefix(n2);
    if (root1 === root2 && root1.length >= 3) {
      // Only allow prefix difference if spoken & target don't contradict meaning (length diff <= 2)
      if (Math.abs(n1.length - n2.length) <= 2) return true;
    }

    const pRoot1 = toPhoneticRoot(root1);
    const pRoot2 = toPhoneticRoot(root2);
    if (pRoot1 === pRoot2 && pRoot1.length >= 3 && Math.abs(n1.length - n2.length) <= 2) {
      return true;
    }

    // Strict edit distance for longer words (>= 5 chars): at most 1 char difference on >=5-char root
    if (root1.length >= 4 && root2.length >= 4 && Math.abs(root1.length - root2.length) <= 1) {
      const dist = editDistance(pRoot1, pRoot2);
      const maxL = Math.max(pRoot1.length, pRoot2.length);
      if (dist <= 1 && (1 - dist / maxL) >= 0.80) {
        return true;
      }
    }

    // r106: long Quranic words (roots >= 6 chars) tolerate up to 2 char differences (>= 75% alike).
    // Generic Arabic STT routinely mis-hears 2 letters inside long recited words (e.g. يستنطئك / يستنبئك).
    if (root1.length >= 6 && root2.length >= 6 && Math.abs(root1.length - root2.length) <= 2) {
      const dist2 = editDistance(pRoot1, pRoot2);
      const maxL2 = Math.max(pRoot1.length, pRoot2.length);
      if (dist2 <= 2 && (1 - dist2 / maxL2) >= 0.75) {
        return true;
      }
    }

    return false;
  }

  /**
   * Strips opening Isti'adhah (أعوذ بالله من الشيطان الرجيم) and opening Basmalah
   * (بسم الله الرحمن الرحيم) when the target verse itself does NOT start with Basmalah.
   * Returns { tokens, sawIstiadhah, sawBasmalah }.
   */
  function stripOpeningFormulas(tokens, targetStartsWithBasmalah) {
    if (!tokens || tokens.length === 0) {
      return { tokens: [], sawIstiadhah: false, sawBasmalah: false };
    }
    let idx = 0;
    let sawIstiadhah = false;
    let sawBasmalah = false;

    const istiadhahSet = new Set(['اعوذ', 'بالله', 'من', 'الشيطان', 'الرجيم', 'السميع', 'العليم']);
    while (idx < tokens.length && istiadhahSet.has(tokens[idx])) {
      // Only treat 'من' or 'بالله' as Isti'adhah if 'اعوذ' or 'الشيطان' or 'الرجيم' is present near start
      if (tokens[idx] === 'اعوذ' || tokens.includes('الشيطان') || tokens.includes('الرجيم')) {
        sawIstiadhah = true;
        idx++;
      } else {
        break;
      }
    }

    if (!targetStartsWithBasmalah && idx < tokens.length) {
      // Check for full or partial Basmalah spoken at start of a Surah (e.g. before الم in Al-Baqarah)
      const basmalahWords = ['بسم', 'الله', 'الرحمن', 'الرحيم'];
      if (tokens[idx] === 'بسم' || (tokens[idx] === 'الله' && tokens[idx + 1] === 'الرحمن')) {
        sawBasmalah = true;
        while (idx < tokens.length && basmalahWords.includes(tokens[idx])) {
          idx++;
        }
      }
    }

    return {
      tokens: tokens.slice(idx),
      sawIstiadhah,
      sawBasmalah
    };
  }

  // =========================================================================
  // 2. STATEFUL QURAN ALIGNMENT ENGINE (Pauses, Repeats, Waqf/Ibtida Backtrack)
  // =========================================================================
  function createRecitationAligner() {
    let targetNormWords = [];
    let cursor = 0;          // Current active position where reciter is speaking (can backtrack!)
    let frontier = 0;        // Highest word index revealed so far (monotonic reveal progress)
    let muqattaatProgress = 0; // Tracks split ['الف', 'لام', 'ميم'] tokens if spoken separately

    return {
      setTargetWords(normWords, initialRevealed = 0) {
        targetNormWords = Array.isArray(normWords) ? normWords.slice() : [];
        cursor = Math.max(0, Math.min(targetNormWords.length, initialRevealed));
        frontier = cursor;
        muqattaatProgress = 0;
      },

      reset() {
        cursor = 0;
        frontier = 0;
        muqattaatProgress = 0;
      },

      getState() {
        return {
          cursor,
          frontier,
          totalWords: targetNormWords.length,
          isComplete: targetNormWords.length > 0 && frontier >= targetNormWords.length
        };
      },

      /**
       * Feeds newly spoken normalized delta tokens into the stateful aligner.
       * Returns:
       * {
       *   matchedWords: frontier,
       *   cursor,
       *   totalWords,
       *   isComplete,
       *   didAdvance,
       *   didBacktrack,
       *   sawBasmalah,
       *   sawIstiadhah,
       *   remainingTokens // Unconsumed tokens AFTER completing the ayah (for instant next-ayah carry-over!)
       * }
       */
      feedTokens(rawOrNormTokens, options = {}) {
        const T = targetNormWords.length;
        if (T === 0) {
          return {
            matchedWords: 0, cursor: 0, totalWords: 0, isComplete: false,
            didAdvance: false, didBacktrack: false, sawBasmalah: false, sawIstiadhah: false,
            remainingTokens: []
          };
        }

        const targetStartsWithBasmalah = (targetNormWords[0] === 'بسم');
        let tokens = rawOrNormTokens.map(normalizeQuranWord).filter(Boolean);

        // Strip opening Isti'adhah / Basmalah only when at start of verse (frontier === 0)
        let sawBasmalah = false;
        let sawIstiadhah = false;
        if (frontier === 0 && options.allowOpeningBasmalah !== false) {
          const stripped = stripOpeningFormulas(tokens, targetStartsWithBasmalah);
          tokens = stripped.tokens;
          sawBasmalah = stripped.sawBasmalah;
          sawIstiadhah = stripped.sawIstiadhah;
        }

        const prevFrontier = frontier;
        let didBacktrack = false;
        let sIdx = 0;

        while (sIdx < tokens.length && frontier < T) {
          const sw = tokens[sIdx];
          const tw = targetNormWords[cursor];

          // A. Check split Muqatta'at letter-by-letter sequence (e.g. 'الف' -> 'لام' -> 'ميم' for 'الم')
          const muqSeq = MUQATTAAT_SEQUENCES[tw];
          if (muqSeq) {
            if (doQuranWordsMatch(sw, tw)) {
              // Matched whole 'الم' directly
              cursor++;
              if (cursor > frontier) frontier = cursor;
              muqattaatProgress = 0;
              sIdx++;
              continue;
            }
            // Check if spoken tokens starting at sIdx match the full remaining letter names
            if (sw === muqSeq[muqattaatProgress] || doQuranWordsMatch(sw, muqSeq[muqattaatProgress])) {
              muqattaatProgress++;
              sIdx++;
              if (muqattaatProgress >= muqSeq.length) {
                cursor++;
                if (cursor > frontier) frontier = cursor;
                muqattaatProgress = 0;
              }
              continue;
            } else if (sw === muqSeq[0]) {
              // Restarted saying 'الف...'
              muqattaatProgress = 1;
              sIdx++;
              continue;
            }
          }

          // B. Direct 1-to-1 match at current cursor
          if (doQuranWordsMatch(sw, tw)) {
            cursor++;
            if (cursor > frontier) frontier = cursor;
            muqattaatProgress = 0;
            sIdx++;
            continue;
          }

          // C. Compound 2 spoken tokens -> 1 Uthmani word (e.g. 'يا' + 'ايها' -> 'يايها', 'ها' + 'انتم' -> 'هانتم')
          if (sIdx + 1 < tokens.length) {
            const joinedSpoken = normalizeQuranWord(sw + tokens[sIdx + 1]);
            if (doQuranWordsMatch(joinedSpoken, tw)) {
              cursor++;
              if (cursor > frontier) frontier = cursor;
              muqattaatProgress = 0;
              sIdx += 2;
              continue;
            }
          }

          // D. Compound 1 spoken token -> 2 target words (e.g. 'انلا'/'الا' -> 'ان' + 'لا', 'مما' -> 'من' + 'ما')
          if (cursor + 1 < T) {
            const joinedTarget = normalizeQuranWord(tw + targetNormWords[cursor + 1]);
            if (doQuranWordsMatch(sw, joinedTarget)) {
              cursor += 2;
              if (cursor > frontier) frontier = cursor;
              muqattaatProgress = 0;
              sIdx++;
              continue;
            }
          }

          // E. Immediate single-word repetition: user repeated the word they JUST spoke (cursor - 1)
          if (cursor > 0 && doQuranWordsMatch(sw, targetNormWords[cursor - 1])) {
            sIdx++;
            continue;
          }

          // F. Multi-word Backtracking (Waqf & Ibtida'): user paused, went back several words in this ayah, and re-recited!
          if (cursor > 1) {
            let backtrackPos = -1;
            const maxBack = Math.max(0, cursor - 12);
            for (let b = cursor - 2; b >= maxBack; b--) {
              if (doQuranWordsMatch(sw, targetNormWords[b])) {
                // Require either a distinctive word (>= 4 letters) OR 2-word confirmation so short 'في'/'من' doesn't false-rewind
                const nextConfirms = (sIdx + 1 < tokens.length && b + 1 < T && doQuranWordsMatch(tokens[sIdx + 1], targetNormWords[b + 1]));
                if (targetNormWords[b].length >= 4 || nextConfirms || b === 0) {
                  backtrackPos = b;
                  break;
                }
              }
            }
            if (backtrackPos !== -1) {
              cursor = backtrackPos + 1;
              didBacktrack = true;
              muqattaatProgress = 0;
              sIdx++;
              continue;
            }
          }

          // G. Safe 1-word micro-bridge ONLY if STT dropped a tiny particle AND the user clearly spoke TWO consecutive exact words ahead
          if (
            cursor + 2 < T &&
            sIdx + 1 < tokens.length &&
            targetNormWords[cursor].length <= 3 &&
            doQuranWordsMatch(sw, targetNormWords[cursor + 1]) &&
            doQuranWordsMatch(tokens[sIdx + 1], targetNormWords[cursor + 2])
          ) {
            cursor += 3;
            if (cursor > frontier) frontier = cursor;
            sIdx += 2;
            continue;
          }

          // I. Forward jump (r106): the reciter started mid-ayah or skipped a passage ahead.
          //    Strict gate so common short words can never hijack the aligner:
          //    the ahead word must match AND the NEXT spoken token must confirm the following target word.
          if (cursor + 1 < T && sIdx + 1 < tokens.length) {
            const maxAhead = Math.min(T - 1, cursor + 10);
            let jumpPos = -1;
            for (let p = cursor + 1; p <= maxAhead; p++) {
              if (doQuranWordsMatch(sw, targetNormWords[p]) && doQuranWordsMatch(tokens[sIdx + 1], targetNormWords[p + 1])) {
                // A distinctive word (>= 4 letters) anywhere, or two 3-letter words in a row
                if (targetNormWords[p].length >= 4 || (targetNormWords[p].length >= 3 && targetNormWords[p + 1].length >= 3)) {
                  jumpPos = p;
                  break;
                }
              }
            }
            if (jumpPos !== -1) {
              cursor = jumpPos + 1;
              if (cursor > frontier) frontier = cursor;
              muqattaatProgress = 0;
              sIdx++;
              continue;
            }
          }

          // H. Spoken word did NOT match expected word -> DO NOT ADVANCE (Never auto-fill wrong words!)
          sIdx++;
        }

        const isComplete = frontier >= T;
        const remainingTokens = isComplete ? tokens.slice(sIdx) : [];

        return {
          matchedWords: frontier,
          cursor,
          totalWords: T,
          isComplete,
          didAdvance: frontier > prevFrontier,
          didBacktrack,
          sawBasmalah,
          sawIstiadhah,
          remainingTokens
        };
      }
    };
  }

  // =========================================================================
  // 3. 16kHz PCM LIVE AUDIO RECORDER & RIFF WAV ENCODER (Zero WebM Bugs!)
  // =========================================================================
  function downsampleTo16k(inputFloat32, inputSampleRate) {
    if (!inputFloat32 || inputFloat32.length === 0) {
      return new Float32Array(0);
    }
    if (inputSampleRate === 16000) {
      return new Float32Array(inputFloat32);
    }
    const inLen = inputFloat32.length;
    const ratio = inputSampleRate / 16000;
    const outLength = Math.max(1, Math.round(inLen / ratio));
    const out = new Float32Array(outLength);

    if (ratio > 1.05) {
      // Anti-aliasing symmetric triangular (Bartlett) FIR low-pass filter (~8kHz Nyquist cutoff)
      const radius = ratio;
      for (let i = 0; i < outLength; i++) {
        const center = (i + 0.5) * ratio - 0.5;
        const start = Math.max(0, Math.ceil(center - radius));
        const end = Math.min(inLen - 1, Math.floor(center + radius));
        let sum = 0;
        let wSum = 0;
        for (let k = start; k <= end; k++) {
          const w = 1 - Math.abs(k - center) / radius;
          if (w > 0) {
            sum += inputFloat32[k] * w;
            wSum += w;
          }
        }
        out[i] = wSum > 0 ? (sum / wSum) : (inputFloat32[Math.min(inLen - 1, Math.max(0, Math.round(center)))] || 0);
      }
      return out;
    }

    // Upsampling fallback (< 16kHz hardware) via linear interpolation
    for (let i = 0; i < outLength; i++) {
      const pos = i * ratio;
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const s0 = inputFloat32[idx] || 0;
      const s1 = inputFloat32[Math.min(idx + 1, inLen - 1)] || 0;
      out[i] = s0 + frac * (s1 - s0);
    }
    return out;
  }

  function mergeFloat32Chunks(chunks, totalSamples) {
    const out = new Float32Array(totalSamples);
    let offset = 0;
    for (let i = 0; i < chunks.length; i++) {
      out.set(chunks[i], offset);
      offset += chunks[i].length;
    }
    return out;
  }

  function encodeWav16kMono(float32Samples) {
    const numSamples = float32Samples.length;
    const buffer = new ArrayBuffer(44 + numSamples * 2);
    const view = new DataView(buffer);

    function writeAscii(offset, str) {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    }

    writeAscii(0, 'RIFF');
    view.setUint32(4, 36 + numSamples * 2, true);
    writeAscii(8, 'WAVE');
    writeAscii(12, 'fmt ');
    view.setUint32(16, 16, true);      // PCM chunk size
    view.setUint16(20, 1, true);       // PCM format = 1
    view.setUint16(22, 1, true);       // Mono = 1 channel
    view.setUint32(24, 16000, true);   // 16000 Hz
    view.setUint32(28, 32000, true);   // Byte rate (16000 * 2)
    view.setUint16(32, 2, true);       // Block align
    view.setUint16(34, 16, true);      // 16-bit samples
    writeAscii(36, 'data');
    view.setUint32(40, numSamples * 2, true);

    let offset = 44;
    for (let i = 0; i < numSamples; i++) {
      const s = Math.max(-1, Math.min(1, float32Samples[i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
      offset += 2;
    }

    return new Blob([buffer], { type: 'audio/wav' });
  }

  function clearFlushState() {
    isFlushingQueue = false;
    window._qvai_flushing = false;
    if (flushSafetyTimer) {
      clearTimeout(flushSafetyTimer);
      flushSafetyTimer = null;
    }
  }

  function abortInFlightCloudRequests() {
    for (const ctrl of activeFetchControllers) {
      try { ctrl.abort(); } catch (e) {}
    }
    activeFetchControllers.clear();
  }

  function deduplicateOverlapBoundary(prevTokens, curTokens) {
    if (!prevTokens || prevTokens.length === 0 || !curTokens || curTokens.length === 0) {
      return curTokens;
    }
    const maxOverlap = Math.min(2, prevTokens.length, curTokens.length);
    for (let len = maxOverlap; len >= 1; len--) {
      let allMatch = true;
      for (let j = 0; j < len; j++) {
        const pNorm = normalizeQuranWord(prevTokens[prevTokens.length - len + j]);
        const cNorm = normalizeQuranWord(curTokens[j]);
        if (!pNorm || !cNorm || !doQuranWordsMatch(cNorm, pNorm)) {
          allMatch = false;
          break;
        }
      }
      if (allMatch) {
        return curTokens.slice(len);
      }
    }
    return curTokens;
  }

  function emitOrderedTranscript(seq, rawText, callbacks, token) {
    if (typeof token === 'number' && token !== sessionFlushToken) {
      return;
    }
    pendingSeqResults.set(seq, rawText);
    while (pendingSeqResults.has(nextExpectedSeq)) {
      const curSeq = nextExpectedSeq;
      const txt = pendingSeqResults.get(curSeq);
      pendingSeqResults.delete(curSeq);
      nextExpectedSeq++;

      const wasOverlap = overlapSeqSet.has(curSeq);
      overlapSeqSet.delete(curSeq);

      if (txt && (isCurrentlyListening || isFlushingQueue)) {
        let cleanTokens = tokenizeQuranText(txt);
        if (wasOverlap && cleanTokens.length > 0 && prevEmittedTokens.length > 0) {
          cleanTokens = deduplicateOverlapBoundary(prevEmittedTokens, cleanTokens);
        }
        if (cleanTokens.length > 0) {
          prevEmittedTokens = cleanTokens.slice(-3);
          const cleanPhrase = cleanTokens.join(' ');
          if (callbacks && callbacks.onDeltaTokens) {
            callbacks.onDeltaTokens(cleanTokens, true, txt);
          }
          if (callbacks && callbacks.onTranscript) {
            callbacks.onTranscript(cleanPhrase, true, cleanTokens, txt);
          }
        }
      }
    }

    if (!isCurrentlyListening && isFlushingQueue && nextExpectedSeq > dispatchSeqCounter) {
      clearFlushState();
      if (callbacks && callbacks.onEnd) {
        try { callbacks.onEnd(); } catch (e) {}
      }
    }
  }

  async function startLivePcmCapture(mode, callbacks) {
    const myBootId = ++captureBootId;
    const myFlushToken = ++sessionFlushToken;

    clearFlushState();
    abortInFlightCloudRequests();
    if (offlineWorker) {
      try { offlineWorker.postMessage({ type: 'clear_queue' }); } catch (e) {}
    }
    cleanupAudioPipeline();

    dispatchSeqCounter = 0;
    nextExpectedSeq = 1;
    pendingSeqResults.clear();
    overlapSeqSet.clear();
    nextChunkHasOverlap = false;
    prevEmittedTokens = [];
    pcmChunks16k = [];
    pcmSampleCount = 0;
    preRollBuffer = new Float32Array(0);
    noiseFloorRms = 0.004;
    isSpeechActive = false;
    speechStartMs = 0;
    lastVoiceMs = 0;
    peakChunkRms = 0;

    if (mode === 'local_whisper') {
      const ok = await ensureOfflineWorkerReady(callbacks);
      if (!ok || myBootId !== captureBootId) return;
    }

    let acquiredStream = null;
    try {
      acquiredStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
    } catch (err) {
      if (myBootId !== captureBootId) return;
      console.warn('[QuranVoiceAI] Mic permission error:', err);
      isCurrentlyListening = false;
      if (callbacks && callbacks.onError) callbacks.onError('not-allowed');
      return;
    }

    // Guard against rapid Start/Stop while getUserMedia prompt/device was opening
    if (myBootId !== captureBootId) {
      try { acquiredStream.getTracks().forEach(t => t.stop()); } catch (e) {}
      return;
    }
    micStream = acquiredStream;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    const createdCtx = new AudioCtx();
    if (createdCtx.state === 'suspended') {
      try { await createdCtx.resume(); } catch (e) {}
    }

    if (myBootId !== captureBootId) {
      try { acquiredStream.getTracks().forEach(t => t.stop()); } catch (e) {}
      try { createdCtx.close(); } catch (e) {}
      if (micStream === acquiredStream) micStream = null;
      return;
    }
    audioCtx = createdCtx;

    const nativeRate = audioCtx.sampleRate || 48000;
    sourceNode = audioCtx.createMediaStreamSource(micStream);
    processorNode = audioCtx.createScriptProcessor(4096, 1, 1);
    muteGainNode = audioCtx.createGain();
    muteGainNode.gain.value = 0;

    isCurrentlyListening = true;
    if (callbacks && callbacks.onStart) callbacks.onStart();

    processorNode.onaudioprocess = (ev) => {
      if (!isCurrentlyListening || myBootId !== captureBootId) return;
      const input = ev.inputBuffer.getChannelData(0);
      const chunk16k = downsampleTo16k(input, nativeRate);

      // Compute RMS energy
      let sumSq = 0;
      for (let i = 0; i < chunk16k.length; i++) {
        sumSq += chunk16k[i] * chunk16k[i];
      }
      const rms = Math.sqrt(sumSq / Math.max(1, chunk16k.length));
      const now = Date.now();

      // Lowered 0.007 floor preserves quiet Tajweed endings while still tracking room noise
      const voiceThreshold = Math.max(0.007, Math.min(0.036, noiseFloorRms * 2.5));

      if (rms > voiceThreshold) {
        if (!isSpeechActive) {
          isSpeechActive = true;
          speechStartMs = now;
          peakChunkRms = rms;
          if (preRollBuffer.length > 0) {
            pcmChunks16k.push(preRollBuffer);
            pcmSampleCount += preRollBuffer.length;
            preRollBuffer = new Float32Array(0);
          }
        } else if (rms > peakChunkRms) {
          peakChunkRms = rms;
        }
        lastVoiceMs = now;
        pcmChunks16k.push(chunk16k);
        pcmSampleCount += chunk16k.length;

        // Continuous unbroken recitation >= 5.5s -> split at quietest valley in last 600ms with 250ms overlap
        const speechDur = now - speechStartMs;
        if (speechDur >= 5500 && pcmSampleCount >= 16000 * 4.5) {
          const full = mergeFloat32Chunks(pcmChunks16k, pcmSampleCount);
          const searchStart = Math.max(16000 * 2, full.length - 9600); // last 600ms
          const win = 800; // 50ms window
          let bestValleyIdx = full.length;
          let minWinEnergy = Infinity;
          for (let p = searchStart; p + win <= full.length; p += 320) {
            let e = 0;
            for (let k = p; k < p + win; k++) e += full[k] * full[k];
            if (e < minWinEnergy) {
              minWinEnergy = e;
              bestValleyIdx = p + Math.floor(win / 2);
            }
          }
          const toSend = full.slice(0, bestValleyIdx);
          const overlapSamples = 4000; // 250ms overlap prevents mid-word / Madd vowel clipping
          const overlapStart = Math.max(0, bestValleyIdx - overlapSamples);
          const tail = full.slice(overlapStart);
          const curWasOverlap = nextChunkHasOverlap;

          pcmChunks16k = tail.length > 0 ? [tail] : [];
          pcmSampleCount = tail.length;
          speechStartMs = now - Math.round((tail.length / 16000) * 1000);
          const capturedPeak = peakChunkRms;
          peakChunkRms = rms;
          nextChunkHasOverlap = true;

          dispatchPcmUtterance(mode, toSend, capturedPeak, callbacks, {
            isOverlap: curWasOverlap,
            flushToken: myFlushToken
          });
        }
      } else {
        if (isSpeechActive) {
          pcmChunks16k.push(chunk16k);
          pcmSampleCount += chunk16k.length;
          const silenceDur = now - lastVoiceMs;
          // 750ms breath pause -> natural Hafs/Tarteel pause tolerance without cutting Madd
          if (silenceDur >= 750) {
            const full = mergeFloat32Chunks(pcmChunks16k, pcmSampleCount);
            const capturedPeak = peakChunkRms;
            const curWasOverlap = nextChunkHasOverlap;
            pcmChunks16k = [];
            pcmSampleCount = 0;
            isSpeechActive = false;
            peakChunkRms = 0;
            nextChunkHasOverlap = false;
            if (full.length >= 3200) { // >= 0.20s
              dispatchPcmUtterance(mode, full, capturedPeak, callbacks, {
                isOverlap: curWasOverlap,
                flushToken: myFlushToken
              });
            }
          }
        } else {
          // Adapt noise floor smoothly during silence & keep ~250ms pre-roll so initial consonants are never clipped
          noiseFloorRms = Math.min(0.018, noiseFloorRms * 0.96 + rms * 0.04);
          const combined = new Float32Array(preRollBuffer.length + chunk16k.length);
          combined.set(preRollBuffer, 0);
          combined.set(chunk16k, preRollBuffer.length);
          const maxPreRoll = 4000; // 250ms at 16kHz
          preRollBuffer = combined.length > maxPreRoll ? combined.slice(combined.length - maxPreRoll) : combined;
        }
      }
    };

    sourceNode.connect(processorNode);
    processorNode.connect(muteGainNode);
    muteGainNode.connect(audioCtx.destination);
  }

  function sleepMs(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async function fetchCloudTranscriptWithRetry(wavBlob, token) {
    const maxRetries = 2;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (token !== sessionFlushToken) return null;

      const useProxy = CLOUD_ENGINE_CONFIGURED;
      const apiKey = getGroqKey();
      if (!useProxy && !apiKey) return null;

      const fd = new FormData();
      let endpoint = GROQ_PROXY_URL;
      const headers = {};
      if (useProxy) {
        fd.append('audio', wavBlob, 'recitation.wav');
      } else {
        // Direct Groq OpenAI-compatible transcription API (browser -> api.groq.com).
        fd.append('file', wavBlob, 'recitation.wav');
        fd.append('model', 'whisper-large-v3-turbo');
        fd.append('language', 'ar');
        fd.append('response_format', 'json');
        fd.append('temperature', '0');
        fd.append('prompt', 'تلاوة قرآنية بالعربية');
        endpoint = GROQ_DIRECT_URL;
        headers['Authorization'] = 'Bearer ' + apiKey;
      }

      const controller = new AbortController();
      activeFetchControllers.add(controller);
      const timer = setTimeout(() => controller.abort(), 12000); // 12s per-request timeout

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          body: fd,
          headers,
          signal: controller.signal
        });
        clearTimeout(timer);
        activeFetchControllers.delete(controller);

        if (res.ok) {
          return await res.json();
        }

        // Exponential backoff on HTTP 429 or transient 502/504 without forcibly switching engines
        if ((res.status === 429 || res.status === 502 || res.status === 504) && attempt < maxRetries) {
          let delayMs = 1000 * Math.pow(2, attempt); // 1s, 2s
          const retryAfter = parseInt(res.headers.get('Retry-After') || '', 10);
          if (!Number.isNaN(retryAfter) && retryAfter > 0 && retryAfter <= 4) {
            delayMs = retryAfter * 1000;
          }
          await sleepMs(delayMs);
          continue;
        }

        console.warn('[QuranVoiceAI Groq Proxy] HTTP status:', res.status);
        if ((res.status === 401 || res.status === 403) && typeof window.showToast === 'function') {
          window.showToast('🔑 کلیل Groq نادروستە — لە ڕێکخستنەکانی دەنگ کلیلی دروست دابنێ');
        } else if ((res.status === 429 || res.status === 503) && typeof window.showToast === 'function') {
          window.showToast('⚠️ سرویس ابری موقتاً در دسترس نیست؛ موتور آفلاین یا مرورگر را امتحان کنید');
        }
        return null;
      } catch (err) {
        clearTimeout(timer);
        activeFetchControllers.delete(controller);
        if (token !== sessionFlushToken) return null;
        if (attempt < maxRetries) {
          await sleepMs(1000 * Math.pow(2, attempt));
          continue;
        }
        console.warn('[QuranVoiceAI Groq] Request timeout or network error:', err && err.name ? err.name : err);
        return null;
      }
    }
    return null;
  }

  async function dispatchPcmUtterance(mode, float32Samples, peakRms, callbacks, opts = {}) {
    const minSamples = opts.isFinalFlush ? 2400 : 3200;
    const minPeak = opts.isFinalFlush ? 0.0065 : 0.0075;
    if (!float32Samples || float32Samples.length < minSamples || peakRms < minPeak) return;

    const seq = ++dispatchSeqCounter;
    const token = typeof opts.flushToken === 'number' ? opts.flushToken : sessionFlushToken;
    if (opts.isOverlap) {
      overlapSeqSet.add(seq);
    }

    if (mode === 'local_whisper') {
      dispatchToOfflineWorker(seq, float32Samples, callbacks, token);
      return;
    }

    // If offline while Groq selected, seamlessly route to Offline Worker or unblock sequence
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      if (offlineModelReady) {
        dispatchToOfflineWorker(seq, float32Samples, callbacks, token);
      } else {
        emitOrderedTranscript(seq, '', callbacks, token);
      }
      return;
    }

    const wavBlob = encodeWav16kMono(float32Samples);
    const data = await fetchCloudTranscriptWithRetry(wavBlob, token);
    if (!data) {
      emitOrderedTranscript(seq, '', callbacks, token);
      return;
    }

    let rawText = (data && data.text) ? String(data.text).trim() : '';

    // Filter high no_speech_prob segments
    if (data && Array.isArray(data.segments) && data.segments.length > 0) {
      const kept = data.segments
        .filter(seg => (typeof seg.no_speech_prob !== 'number' || seg.no_speech_prob < 0.68))
        .map(seg => seg.text || '')
        .join(' ')
        .trim();
      rawText = kept;
    }

    if (isWhisperHallucination(rawText)) {
      emitOrderedTranscript(seq, '', callbacks, token);
      return;
    }

    emitOrderedTranscript(seq, rawText, callbacks, token);
  }

  // =========================================================================
  // 4. DEDICATED OFFLINE TARTEEL QURAN WHISPER ENGINE (Web Worker)
  // =========================================================================
  const pendingWorkerReqs = new Map();

  function getOrCreateOfflineWorker() {
    if (offlineWorker) return offlineWorker;
    offlineWorker = new Worker('quran_offline_whisper_worker.js?v=20261206_r107', { type: 'module' });

    offlineWorker.onmessage = (e) => {
      const msg = e.data || {};
      if (msg.type === 'progress') {
        offlineModelLoading = true;
        offlineLoadProgress = msg.progress || 0;
        updateOfflineProgressUI(offlineLoadProgress, 'loading');
      } else if (msg.type === 'ready') {
        offlineModelLoading = false;
        offlineModelReady = true;
        offlineLoadProgress = 100;
        offlineLoadedModelName = msg.modelId || '';
        updateOfflineProgressUI(100, 'ready');
        updateEngineBadgesUI();
        const tsetup = document.getElementById('asrSetupTarteel');
        if (tsetup) tsetup.style.display = 'none';
      } else if (msg.type === 'transcript') {
        const handler = pendingWorkerReqs.get(msg.reqId);
        if (handler) {
          pendingWorkerReqs.delete(msg.reqId);
          handler(msg.text || '');
        }
      } else if (msg.type === 'error') {
        console.warn('[Offline Quran Worker]:', msg.error);
        offlineModelLoading = false;
        updateOfflineProgressUI(0, 'error', msg.error);
        if (msg.reqId && pendingWorkerReqs.has(msg.reqId)) {
          const handler = pendingWorkerReqs.get(msg.reqId);
          pendingWorkerReqs.delete(msg.reqId);
          handler('');
        }
      }
    };

    return offlineWorker;
  }

  function ensureOfflineWorkerReady(callbacks, forceReload = false) {
    if (offlineModelReady && !forceReload) return Promise.resolve(true);

    return new Promise((resolve) => {
      const w = getOrCreateOfflineWorker();
      offlineModelLoading = true;
      updateOfflineProgressUI(Math.max(2, offlineLoadProgress), 'loading');

      if (typeof window.showToast === 'function') {
        window.showToast('🧠 در حال بارگذاری مدل قرآنی ترتیل آفلاین...');
      }

      const checkHandler = (ev) => {
        const msg = ev.data || {};
        if (msg.type === 'ready') {
          w.removeEventListener('message', checkHandler);
          if (typeof window.showToast === 'function') {
            window.showToast('✅ مدل قرآنی آفلاین آماده و ذخیره شد (۱۰۰٪ بدون اینترنت)!');
          }
          resolve(true);
        } else if (msg.type === 'error' && !msg.reqId) {
          w.removeEventListener('message', checkHandler);
          if (typeof window.showToast === 'function') {
            window.showToast('⚠️ بارگذاری مدل آفلاین نیاز به یک‌بار اتصال اولیه اینترنت دارد.');
          }
          if (callbacks && callbacks.onError) callbacks.onError(msg.error);
          resolve(false);
        }
      };
      w.addEventListener('message', checkHandler);
      w.postMessage({ type: 'init', tier: offlineModelTier, forceReload });
    });
  }

  function dispatchToOfflineWorker(seq, float32Samples, callbacks, token) {
    const w = getOrCreateOfflineWorker();
    const copy = new Float32Array(float32Samples);
    let settled = false;
    const reqTimer = setTimeout(() => {
      if (settled) return;
      settled = true;
      pendingWorkerReqs.delete(seq);
      emitOrderedTranscript(seq, '', callbacks, token);
    }, 20000);

    pendingWorkerReqs.set(seq, (rawText) => {
      if (settled) return;
      settled = true;
      clearTimeout(reqTimer);
      if (isWhisperHallucination(rawText)) {
        emitOrderedTranscript(seq, '', callbacks, token);
      } else {
        emitOrderedTranscript(seq, rawText, callbacks, token);
      }
    });
    w.postMessage({ type: 'transcribe', reqId: seq, audio: copy }, [copy.buffer]);
  }

  function updateOfflineProgressUI(pct, state, errMsg) {
    const bar = document.getElementById('offlineModelProgressBar');
    const lbl = document.getElementById('offlineModelProgressLabel');
    if (bar) {
      bar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
      bar.style.background = state === 'error' ? '#ef4444' : (state === 'ready' ? '#10b981' : '#38bdf8');
    }
    if (lbl) {
      if (state === 'ready') {
        lbl.textContent = '✅ مدل قرآنی ترتیل آفلاین روی دستگاه ذخیره و آماده است (100%)';
        lbl.style.color = '#34d399';
      } else if (state === 'error') {
        lbl.textContent = '⚠️ خطا در دانلود مدل آفلاین: ' + (errMsg || 'اینترنت را بررسی کنید');
        lbl.style.color = '#fca5a5';
      } else {
        lbl.textContent = `⬇️ در حال دانلود و نصب مدل قرآنی آفلاین... ${pct}%`;
        lbl.style.color = '#38bdf8';
      }
    }
  }

  // =========================================================================
  // 5. NATIVE BROWSER SPEECH RECOGNITION (LCP Token-Delta Engine)
  // =========================================================================
  function startNativeGoogleListening(callbacks) {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      if (callbacks.onError) callbacks.onError('not-supported');
      return;
    }

    stopNativeGoogleOnly();
    const mySession = ++nativeSessionId;
    const emittedByIndex = {}; // resultIndex -> Array<normToken> already emitted

    // Exactly ONE live recognizer at a time. Two concurrent instances steal the
    // microphone from each other and freeze recognition forever (start() succeeds
    // but no result/end event ever arrives), which was the "recognition locks
    // after a verse/page" bug.
    let liveRec = null;
    let bootPending = false;

    function scheduleRestart(delayMs) {
      if (mySession !== nativeSessionId) return;
      if (nativeRestartTimer) clearTimeout(nativeRestartTimer);
      nativeRestartTimer = setTimeout(() => {
        nativeRestartTimer = null;
        if (isCurrentlyListening && mySession === nativeSessionId) bootInstance();
      }, Math.max(30, delayMs || 50));
    }

    function bootInstance() {
      if (!isCurrentlyListening || mySession !== nativeSessionId) return;
      if (liveRec || bootPending) return;

      bootPending = true;
      const rec = new SpeechRec();
      rec.lang = 'ar-SA';
      rec.continuous = true;
      rec.interimResults = true;
      rec.maxAlternatives = 5;

      rec.onstart = () => {
        bootPending = false;
        if (mySession !== nativeSessionId) return;
        nativeLastEventAt = Date.now();
        nativeRestartAttempt = 0;
        for (const k of Object.keys(emittedByIndex)) delete emittedByIndex[k];
      };

      rec.onresult = (event) => {
        if (!isCurrentlyListening || mySession !== nativeSessionId) return;
        nativeLastEventAt = Date.now();

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          if (!res || !res[0]) continue;

          // Pick primary transcript, or if hint word provided by caller, check alternatives
          let chosenRaw = res[0].transcript || '';
          if (typeof callbacks.pickBestAlternative === 'function' && res.length > 1) {
            const alts = [];
            for (let a = 0; a < res.length; a++) alts.push(res[a].transcript || '');
            const picked = callbacks.pickBestAlternative(alts);
            if (picked) chosenRaw = picked;
          }

          const newTokens = tokenizeQuranText(chosenRaw);
          const prevTokens = emittedByIndex[i] || [];

          // Compute Longest Common Prefix so already-emitted words are NEVER re-sent,
          // while newly fused Muqatta'at ('الف لام' + 'ميم' -> 'الم') ARE emitted cleanly!
          let lcp = 0;
          const minLen = Math.min(prevTokens.length, newTokens.length);
          while (lcp < minLen && prevTokens[lcp] === newTokens[lcp]) {
            lcp++;
          }

          const deltaTokens = newTokens.slice(lcp);
          emittedByIndex[i] = newTokens;

          if (deltaTokens.length > 0) {
            if (callbacks.onDeltaTokens) {
              callbacks.onDeltaTokens(deltaTokens, !!res.isFinal, chosenRaw);
            }
            if (callbacks.onTranscript) {
              callbacks.onTranscript(deltaTokens.join(' '), !!res.isFinal, deltaTokens, chosenRaw);
            }
          }
        }
      };

      rec.onerror = (e) => {
        if (mySession !== nativeSessionId) return;
        const errCode = (e && e.error) || '';
        nativeLastEventAt = Date.now();

        // Fatal errors: permission, no microphone, service blocked -> stop, do not loop.
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed' || errCode === 'audio-capture') {
          isCurrentlyListening = false;
          if (callbacks.onError) callbacks.onError(errCode === 'audio-capture' ? 'audio-capture' : 'not-allowed');
          return;
        }

        // Transient (no-speech, network, aborted, language-not-supported): back off and restart.
        nativeRestartAttempt = Math.min(nativeRestartAttempt + 1, 6);
        if (errCode === 'network' && nativeRestartAttempt >= 3 && callbacks.onError) {
          callbacks.onError('network');
        }
        scheduleRestart(Math.min(2000, 120 * Math.pow(2, nativeRestartAttempt - 1)));
      };

      rec.onspeechstart = () => { nativeLastEventAt = Date.now(); };
      rec.onaudiostart = () => { nativeLastEventAt = Date.now(); };

      rec.onend = () => {
        bootPending = false;
        if (liveRec === rec) liveRec = null;
        if (mySession !== nativeSessionId) return;
        if (isCurrentlyListening) {
          nativeRestartAttempt = Math.min(nativeRestartAttempt + 1, 6);
          scheduleRestart(Math.min(1500, 60 * nativeRestartAttempt));
        } else if (callbacks.onEnd) {
          callbacks.onEnd();
        }
      };

      nativeSpeechRec = rec;
      liveRec = rec;
      try {
        rec.start();
        bootPending = false;
      } catch (err) {
        // InvalidStateError while the previous instance is still closing: retry, never die quietly.
        if (liveRec === rec) liveRec = null;
        bootPending = false;
        nativeRestartAttempt = Math.min(nativeRestartAttempt + 1, 6);
        scheduleRestart(Math.min(1500, 120 * nativeRestartAttempt));
      }
    }

    isCurrentlyListening = true;
    nativeLastEventAt = Date.now();
    nativeRestartAttempt = 0;
    if (callbacks.onStart) callbacks.onStart();
    bootInstance();
    nativeReboot = bootInstance;

    // Watchdog: Chrome sometimes drops the recognition session without firing onend.
    if (nativeWatchdog) clearInterval(nativeWatchdog);
    nativeWatchdog = setInterval(() => {
      if (mySession !== nativeSessionId || !isCurrentlyListening) {
        clearInterval(nativeWatchdog);
        nativeWatchdog = null;
        return;
      }
      // A healthy Chrome session fires events constantly; ~4.5 s of total silence
      // means the recognizer died silently (the "recognition freezes at the ayah
      // marker" bug) — reboot it instead of waiting 14 s.
      if (Date.now() - nativeLastEventAt < 3200) return;
      nativeLastEventAt = Date.now();
      // Stop the stuck session and let a single delayed boot take over. Booting
      // immediately after abort() raced with the closing instance and produced
      // two recognizers fighting for the mic (the frozen state users reported).
      const stale = liveRec;
      liveRec = null;
      try { if (stale) stale.abort(); } catch (e) {}
      try { if (nativeSpeechRec && nativeSpeechRec !== stale) nativeSpeechRec.abort(); } catch (e) {}
      nativeRestartTimer && clearTimeout(nativeRestartTimer);
      nativeRestartTimer = setTimeout(() => {
        nativeRestartTimer = null;
        if (isCurrentlyListening && mySession === nativeSessionId) bootInstance();
      }, 250);
    }, 1200);
  }

  function stopNativeGoogleOnly() {
    nativeSessionId++;
    if (nativeRestartTimer) {
      clearTimeout(nativeRestartTimer);
      nativeRestartTimer = null;
    }
    if (nativeWatchdog) {
      clearInterval(nativeWatchdog);
      nativeWatchdog = null;
    }
    nativeReboot = null;
    if (nativeSpeechRec) {
      try {
        nativeSpeechRec.onend = null;
        nativeSpeechRec.onerror = null;
        nativeSpeechRec.onresult = null;
        nativeSpeechRec.abort();
      } catch (e) {}
      nativeSpeechRec = null;
    }
  }

  function cleanupAudioPipeline() {
    if (processorNode) {
      try { processorNode.disconnect(); } catch (e) {}
      processorNode.onaudioprocess = null;
      processorNode = null;
    }
    if (sourceNode) {
      try { sourceNode.disconnect(); } catch (e) {}
      sourceNode = null;
    }
    if (muteGainNode) {
      try { muteGainNode.disconnect(); } catch (e) {}
      muteGainNode = null;
    }
    if (micStream) {
      try { micStream.getTracks().forEach(t => t.stop()); } catch (e) {}
      micStream = null;
    }
    if (audioCtx && audioCtx.state !== 'closed') {
      try { audioCtx.close(); } catch (e) {}
      audioCtx = null;
    }
    pcmChunks16k = [];
    pcmSampleCount = 0;
    isSpeechActive = false;
  }

  // =========================================================================
  // 6. ENGINE SWITCHING & MODAL UI
  // =========================================================================
  function changeActiveEngine(engineId) {
    if (!ENGINES[engineId]) return;
    const wasListening = isCurrentlyListening;
    const savedCallbacks = activeCallbacks;

    if (wasListening) {
      QuranVoiceAI.stopListening();
    }

    activeEngineId = engineId;
    try { localStorage.setItem(STORAGE_ENGINE_KEY, engineId); } catch (e) {}
    updateEngineBadgesUI();

    if (window.Murajaa && typeof window.Murajaa.updateVoiceEngineBadge === 'function') {
      window.Murajaa.updateVoiceEngineBadge();
    }

    if (typeof window.showToast === 'function') {
      window.showToast(`✨ ${ENGINES[engineId].icon} ${ENGINES[engineId].name}`);
    }

    if (wasListening && savedCallbacks) {
      setTimeout(() => QuranVoiceAI.startListening(savedCallbacks), 120);
    }
  }

  function setOfflineTier(tier, triggerDownload = false) {
    offlineModelTier = (tier === 'pro') ? 'pro' : 'fast';
    try { localStorage.setItem(STORAGE_OFFLINE_TIER_KEY, offlineModelTier); } catch (e) {}
    offlineModelReady = false;
    offlineLoadProgress = 0;
    if (triggerDownload) {
      ensureOfflineWorkerReady(null, true);
    }
    openEngineSettingsModal();
  }

  const QuranVoiceAI = {
    getEngine: () => activeEngineId,
    setEngine: changeActiveEngine,
    getEnginesList: () => Object.values(ENGINES),
    engineCardClick: engineCardClick,
    isListening: () => isCurrentlyListening,
    isFlushing: () => isFlushingQueue,
    isOfflineReady: () => offlineModelReady,

    // Shared Quran Linguistic & Alignment API
    normalizeQuranWord,
    normalizeQuranPhrase,
    normalizeMuqattaatPhrase,
    tokenizeQuranText,
    extractCleanVerseWords,
    doQuranWordsMatch,
    stripOpeningFormulas,
    createRecitationAligner,
    downsampleTo16k,

    preloadOfflineModel: (tier) => {
      if (tier) {
        offlineModelTier = tier;
        try { localStorage.setItem(STORAGE_OFFLINE_TIER_KEY, tier); } catch (e) {}
      }
      return ensureOfflineWorkerReady(null, true);
    },

    setOfflineTier,

    // Groq cloud key (direct api.groq.com). Saved locally in this browser only.
    saveGroqKey: (key) => {
      setGroqKey(key);
      updateEngineBadgesUI();
      const ok = !!getGroqKey();
      if (ok) {
        activeEngineId = 'groq_whisper';
        try { localStorage.setItem(STORAGE_ENGINE_KEY, activeEngineId); } catch (e) {}
      }
      if (typeof window.showToast === 'function') {
        window.showToast(ok ? '✅ کلیل پاشەکەوت کرا — مۆتۆڕی Groq ئامادەیە' : '⚠️ کلیل نەنووسرا');
      }
      openEngineSettingsModal();
      return ok;
    },
    hasGroqKey: () => !!getGroqKey(),

    // Wipe a half-downloaded / corrupted model so the download can start clean.
    resetOfflineModel: async () => {
      try {
        if (offlineWorker) { try { offlineWorker.terminate(); } catch (e) {} offlineWorker = null; }
        offlineModelReady = false;
        offlineModelLoading = false;
        offlineLoadProgress = 0;
        offlineLoadedModelName = '';
        pendingWorkerReqs.clear();
        if (typeof caches !== 'undefined') {
          const names = await caches.keys();
          await Promise.all(names.filter(n => /transformers|model|whisper|huggingface/i.test(n)).map(n => caches.delete(n)));
        }
        if (typeof indexedDB !== 'undefined' && indexedDB.databases) {
          const dbs = await indexedDB.databases();
          (dbs || []).filter(d => /transformers|model|whisper/i.test(d.name || '')).forEach(d => { try { indexedDB.deleteDatabase(d.name); } catch (e) {} });
        }
        updateOfflineProgressUI(0, 'idle');
        updateEngineBadgesUI();
        if (typeof window.showToast === 'function') window.showToast('🧹 کاش مۆدێل پاککرایەوە — دووبارە دابگرە');
      } catch (e) { console.warn('resetOfflineModel', e); }
      return true;
    },

    startListening: (callbacks = {}) => {
      QuranVoiceAI.stopListening();

      // If the chosen engine cannot work in this browser/config, fall back instead of
      // pretending to listen (the old default used an unconfigured cloud proxy).
      if ((activeEngineId === 'whisper_quran_ft' || activeEngineId === 'tajweedformer') && !engineUsable(activeEngineId)) {
        const needMsg = activeEngineId === 'whisper_quran_ft'
          ? 'Whisper Quran FT پێویستی بە سێرڤەر هەیە — ناونیشانی سێرڤەر لە کارتەکە دابنێ'
          : 'TajweedFormer پێویستی بە کلیلی qlk_v1 هەیە — لە sdk.quranlab.ai وەریبگرە';
        if (typeof window.showToast === 'function') window.showToast(needMsg);
        if (callbacks && callbacks.onError) callbacks.onError(activeEngineId === 'whisper_quran_ft' ? 'server-required' : 'key-required');
        return;
      }
      if (!engineUsable(activeEngineId)) {
        const next = pickUsableEngine();
        if (next !== activeEngineId) {
          activeEngineId = next;
          try { localStorage.setItem(STORAGE_ENGINE_KEY, next); } catch (e) {}
          updateEngineBadgesUI();
          if (typeof window.showToast === 'function') window.showToast(asrText('switched'));
        }
      }
      if (!engineUsable(activeEngineId) && typeof window.showToast === 'function') {
        window.showToast(asrText('unavailable'));
      }

      activeCallbacks = callbacks;
      if (activeEngineId === 'groq_whisper') {
        startLivePcmCapture('groq_whisper', callbacks);
      } else if (activeEngineId === 'local_whisper') {
        startLivePcmCapture('local_whisper', callbacks);
      } else if (activeEngineId === 'quran_asr_small') {
        isCurrentlyListening = true;
        if (window.QuranASR5 && window.QuranASR5.startSmallLive) {
          window.QuranASR5.startSmallLive(callbacks).then((ok) => {
            if (!ok) {
              isCurrentlyListening = false;
              if (callbacks.onError) callbacks.onError('model-not-installed');
            }
          });
        } else {
          isCurrentlyListening = false;
        }
      } else if (activeEngineId === 'tajweedformer') {
        isCurrentlyListening = true;
        if (window.QuranASR5 && window.QuranASR5.startTajweedLive) {
          window.QuranASR5.startTajweedLive(callbacks).then((ok) => {
            if (!ok) {
              isCurrentlyListening = false;
              if (callbacks.onError) callbacks.onError('tajweed-not-ready');
            }
          });
        } else {
          isCurrentlyListening = false;
        }
      } else {
        startNativeGoogleListening(callbacks);
      }
    },

    stopListening: () => {
      // Cancel any half-opened getUserMedia / AudioContext startup immediately
      captureBootId++;
      const wasActive = isCurrentlyListening;
      const savedCallbacks = activeCallbacks;
      const savedToken = sessionFlushToken;
      isCurrentlyListening = false;

      // Flush any final spoken audio >= 0.15s (2400 samples) before closing
      if (wasActive && pcmSampleCount >= 2400 && savedCallbacks && (activeEngineId === 'groq_whisper' || activeEngineId === 'local_whisper')) {
        const finalPcm = mergeFloat32Chunks(pcmChunks16k, pcmSampleCount);
        const peak = peakChunkRms;
        const hadOverlap = nextChunkHasOverlap;
        pcmChunks16k = [];
        pcmSampleCount = 0;
        nextChunkHasOverlap = false;
        if (peak >= 0.0065) {
          dispatchPcmUtterance(activeEngineId, finalPcm, peak, savedCallbacks, {
            isFinalFlush: true,
            isOverlap: hadOverlap,
            flushToken: savedToken
          });
        }
      }

      // Keep ordered flush open until in-flight worker/cloud sequences finish (up to 6.5s max)
      if (wasActive && nextExpectedSeq <= dispatchSeqCounter && (activeEngineId === 'groq_whisper' || activeEngineId === 'local_whisper')) {
        isFlushingQueue = true;
        window._qvai_flushing = true;
        if (flushSafetyTimer) clearTimeout(flushSafetyTimer);
        flushSafetyTimer = setTimeout(() => {
          clearFlushState();
          if (savedCallbacks && savedCallbacks.onEnd) {
            try { savedCallbacks.onEnd(); } catch (e) {}
          }
        }, 6500);
      } else {
        clearFlushState();
      }

      if (window.QuranASR5) {
        try { window.QuranASR5.stopSmallLive(); } catch (e) {}
        try { window.QuranASR5.stopTajweed(); } catch (e) {}
      }
      stopNativeGoogleOnly();
      cleanupAudioPipeline();
    },

    openEngineModal: openEngineSettingsModal,
    closeEngineModal: closeEngineSettingsModal
  };

  function updateEngineBadgesUI() {
    const current = ENGINES[activeEngineId] || ENGINES.groq_whisper;
    const badges = document.querySelectorAll('.voice-engine-switch-pill');
    badges.forEach(b => {
      b.innerHTML = `
        <span class="engine-badge-icon" style="color: ${current.color};">${current.icon}</span>
        <span class="engine-badge-title">${current.name}</span>
      `;
      b.style.borderColor = current.color;
    });
  }

  function injectStyles() {
    if (document.getElementById('quranVoiceAIStyles')) return;
    const style = document.createElement('style');
    style.id = 'quranVoiceAIStyles';
    style.textContent = `
      .voice-engine-switch-pill {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 4px 9px;
        border-radius: 20px;
        background: linear-gradient(135deg, rgba(16, 24, 38, 0.92), rgba(8, 14, 22, 0.98));
        border: 1.2px solid #10b981;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.5), inset 0 1px 2px rgba(255, 255, 255, 0.15);
        cursor: pointer;
        font-family: inherit;
        font-size: 0.68rem;
        font-weight: 800;
        color: #f8fafc;
        transition: all 0.22s ease;
        user-select: none;
      }
      .voice-engine-switch-pill:hover {
        transform: scale(1.05);
      }
      .engine-card-option {
        border-radius: 16px;
        padding: 12px 14px;
        cursor: pointer;
        border: 1.5px solid rgba(255, 255, 255, 0.1);
        background: rgba(15, 23, 42, 0.65);
        transition: all 0.2s ease;
        display: flex;
        align-items: flex-start;
        gap: 12px;
      }
      .engine-card-option:hover {
        background: rgba(30, 41, 59, 0.88);
        border-color: rgba(255, 255, 255, 0.25);
      }
      .engine-card-option.active-engine {
        border-color: #10b981;
        background: linear-gradient(135deg, rgba(16, 185, 129, 0.2), rgba(6, 95, 70, 0.3));
        box-shadow: 0 6px 20px rgba(16, 185, 129, 0.22);
      }
    `;
    document.head.appendChild(style);
  }

  function getModalTranslations() {
    let lang = 'ku';
    try {
      lang = localStorage.getItem('quran_app_language') || window.currentAppLanguage || 'ku';
    } catch (e) {}
    const dict = {
      ku: {
        title: 'ڕێکخستنی زیرەکی دەنگی قورئان (v5.0)',
        subtitle: '٥ مۆتۆڕ — بەکارهێنانی ئاسان: کارت هەڵبژێرە، ڕێکخستنەکەی خۆی دەکرێتەوە',
        e1_title: 'Groq Whisper AI (سەرهێڵ و خێراترین) ⭐',
        e1_badge: 'پێشنیارکراو',
        e1_desc: 'وردترین مۆتۆری زیرەکی دەستکرد بۆ قورئان (الم، تەجوید، گەڕانەوە بۆ دواوە و وەستان) بە فایلی دەنگی ستانداردی WAV.',
        e2_title: 'Tarteel Whisper (١٠٠٪ ئۆفلاین - مۆدێلی نوێی قورئانی)',
        e2_badge: 'بێ ئینتەرنێت',
        e2_desc: 'مۆدێلی تایبەتی ڕاهێنراو لەسەر قورئان (Tarteel Quran ONNX) کە لەناو ئامێرەکەت کار دەکات بەبێ ئینتەرنێت.',
        e3_title: 'وێبگەڕی گووگڵ (ڕاستەوخۆ و خۆڕایی)',
        e3_badge: 'خێرا',
        e3_desc: 'ناسینەوەی دەستبەجێی وشەکان بە ئەلگۆریتمی نوێی بێ دووبارەبوونەوە و دژە پڕکردنەوەی هەڵە.',
        dlFast: 'مۆدێلی خێرا (57MB)',
        dlPro: 'مۆدێلی پڕۆفیشناڵ (98MB)',
        dlBtn: '⬇️ داگرتن / نوێکردنەوەی فایلی ئۆفلاین',
        dlReady: '✅ مۆدێلی ئۆفلاینی قورئان ئامادەیە (100%)',
        dlIdle: 'بۆ کارکردنی ١٠٠٪ بێ ئینتەرنێت، یەک جار مۆدێلەکە دابگرە:',
        e1_off: 'کلیلەکە لە خوارەوە دابنێ بۆ چالاککردنی Groq (نەک ئەوەی مۆتۆڕەکە کار نەکات)',
        e1_key: 'کلیلی Groq (بەخۆڕایی لە console.groq.com) دابنێ — دواتر ئەم مۆتۆڕە خێراترین و وردترینە.',
        e1_save: 'پاشەکەوت',
        dlReset: '🧹 پاککردنەوەی کاش و دەستپێکردنەوەی داگرتن',
        e4_title: 'Quran ASR Small (ئۆفلاین · ٣٦ MB)',
        e4_desc: 'مۆدێلی MIT ی 33M — بێ ئینتەرنێت دەقی عەرەبی دەناسێتەوە؛ یەکجار دابەزێنە.',
        e4_dl: '⬇️ دابەزاندن (٣٦ MB)',
        e4_del: '🗑 سڕینەوەی مۆدێل',
        e5_title: 'TajweedFormer V4 (تجوید — ٥٧ MB)',
        e5_desc: 'SDK ی فەرمی Quran Lab؛ کلیلی qlk_v1 لە sdk.quranlab.ai وەربگرە (NPL-1.3).',
        e5_select: 'هەڵبژاردن',
        e5_ph: 'qlk_v1_...',
        e5_save: 'پشکنین',
        e5_get: 'وەرگرتنی کلیل',
        e6_title: 'Whisper Quran Fine-tuned (٦.١٧ GB)',
        e6_desc: 'لە وێبگەڕ ناکرێت — URL ی سێرڤەری خۆت دابنێ (CC-BY-NC-4.0).',
        e6_save: 'پاشەکەوتکردنی ناونیشان',
        e6_model: 'لاپەڕەی مۆدێل'
      },
      fa: {
        title: 'تنظیمات هوش مصنوعی تشخیص تلاوت (نسخه ۵)',
        subtitle: 'سه موتور واقعی با پشتیبانی وقف و ابتدا، تکرار کلمه و حروف مقطعه',
        e1_title: 'Groq Whisper AI (ابری فوق‌دقیق) ⭐',
        e1_badge: 'پیشنهادی',
        e1_desc: 'ارسال زنده قطعات استاندارد WAV بدون قطع شدن وسط آیه؛ تشخیص دقیق «الم»، وقف، برگشت به عقب و تکرار کلمات.',
        e2_title: 'Tarteel Whisper (۱۰۰٪ آفلاین — مدل جدید قرآنی ترتیل)',
        e2_badge: 'بدون اینترنت',
        e2_desc: 'مدل تخصصی آموزش‌دیده روی تلاوت قرآن کریم (Tarteel Quran ONNX) با اجرای زنده درون مرورگر بدون نیاز به اینترنت.',
        e3_title: 'موتور زنده مرورگر (گوگل کروم / سافاری)',
        e3_badge: 'آنی',
        e3_desc: 'تشخیص لحظه‌ای کلمه‌به‌کلمه با الگوریتم جدید ضد پر شدن خودکار آیات.',
        dlFast: 'مدل سریع ترتیل (57MB)',
        dlPro: 'مدل حرفه‌ای ترتیل (98MB)',
        dlBtn: '⬇️ دانلود / آپدیت مدل آفلاین قرآن',
        dlReady: '✅ مدل قرآنی آفلاین نصب و آماده استفاده است (100%)',
        dlIdle: 'برای فعال‌سازی ۱۰۰٪ آفلاین، مدل جدید قرآنی را یک‌بار دانلود نمایید:',
        e1_off: 'کلید را در پایین وارد کنید تا Groq فعال شود',
        e1_key: 'کلید Groq را وارد کنید (رایگان از console.groq.com) — سپس این موتور سریع‌ترین و دقیق‌ترین است.',
        e1_save: 'ذخیره',
        dlReset: '🧹 پاک‌سازی کش و شروع دوباره دانلود',
        e4_title: 'Quran ASR Small (آفلاین · ۳۶ مگابایت)',
        e4_desc: 'مدل MIT با ۳۳ میلیون پارامتر — بدون اینترنت متن عربی را می‌شناسد؛ یک‌بار دانلود کنید.',
        e4_dl: '⬇️ دانلود (۳۶MB)',
        e4_del: '🗑 حذف مدل',
        e5_title: 'TajweedFormer V4 (تجوید — ۵۷MB)',
        e5_desc: 'SDK رسمی Quran Lab؛ کلید qlk_v1 را از sdk.quranlab.ai بگیر (NPL-1.3).',
        e5_select: 'انتخاب',
        e5_ph: 'qlk_v1_...',
        e5_save: 'بررسی',
        e5_get: 'دریافت کلید',
        e6_title: '۶. Whisper Quran Fine-tuned (۶.۱۷ گیگابایت)',
        e6_desc: 'در مرورگر اجرا نمی‌شود — نشانی سرور خودت را بگذار (CC-BY-NC-4.0).',
        e6_save: 'ذخیره نشانی',
        e6_model: 'صفحه مدل'
      },
      de: {
        title: 'Koran-Spracherkennung KI (v5.0)',
        subtitle: 'Präzises Wort-für-Wort-Tracking mit Pause & Wiederholung',
        e1_title: 'Groq Whisper AI (Ultra-Präzise Cloud) ⭐',
        e1_badge: 'Empfohlen',
        e1_desc: 'Höchste Koran-Genauigkeit (Alif-Lam-Mim, Waqf, Rücksprung & Wortwiederholung) via 16kHz WAV-Stream.',
        e2_title: 'Tarteel Whisper (100% Offline Koran-Modell)',
        e2_badge: 'Offline',
        e2_desc: 'Speziell auf Koranrezitation trainiertes Tarteel-ONNX-Modell direkt im Browser ohne Internet.',
        e3_title: 'Google / Browser Live-Erkennung',
        e3_badge: 'Sofort',
        e3_desc: 'Verzögerungsfreie Live-Erkennung ohne falsches Ausfüllen.',
        dlFast: 'Schnell-Modell (57MB)',
        dlPro: 'Pro-Modell (98MB)',
        dlBtn: '⬇️ Offline-Koranmodell laden / aktualisieren',
        dlReady: '✅ Offline-Koranmodell installiert & bereit (100%)',
        dlIdle: 'Für 100% Offline-Betrieb einmalig das Koran-Modell herunterladen:',
        e1_off: 'Schlüssel unten einfügen, um Groq zu aktivieren',
        e1_key: 'Groq-Schlüssel einfügen (kostenlos auf console.groq.com) — dann ist dieser Motor der schnellste und genaueste.',
        e1_save: 'Speichern',
        dlReset: '🧹 Cache leeren und Download neu starten',
        e4_title: 'Quran ASR Small (Offline · 36 MB)',
        e4_desc: 'MIT-Modell (33M) — erkennt arabischen Text ohne Internet; einmal herunterladen.',
        e4_dl: '⬇️ Laden (36 MB)',
        e4_del: '🗑 Modell löschen',
        e5_title: 'TajweedFormer V4 (Tajweed — 57 MB)',
        e5_desc: 'Offizielles Quran-Lab-SDK; qlk_v1-Schlüssel von sdk.quranlab.ai (NPL-1.3).',
        e5_select: 'Auswählen',
        e5_ph: 'qlk_v1_...',
        e5_save: 'Prüfen',
        e5_get: 'Schlüssel holen',
        e6_title: 'Whisper Quran Fine-tuned (6,17 GB)',
        e6_desc: 'läuft nicht im Browser — eigene Server-URL eintragen (CC-BY-NC-4.0).',
        e6_save: 'Adresse speichern',
        e6_model: 'Modellseite'
      },
      en: {
        title: 'Quran voice AI settings (v5.0)',
        subtitle: 'Three recognition engines with pause, repeat and word-by-word tracking',
        e1_title: 'Groq Whisper AI (ultra-precise cloud) ⭐',
        e1_badge: 'Recommended',
        e1_desc: 'Highest Quran accuracy (Alif-Lam-Mim, waqf, backtracking and word repetition) via a 16 kHz WAV stream.',
        e2_title: 'Tarteel Whisper (100% offline Quran model)',
        e2_badge: 'No internet',
        e2_desc: 'A Tarteel ONNX model trained on Quran recitation, running directly in your browser.',
        e3_title: 'Google / browser live recognition',
        e3_badge: 'Instant',
        e3_desc: 'Zero-delay live recognition that never fills in words you did not recite.',
        dlFast: 'Fast model (57MB)',
        dlPro: 'Pro model (98MB)',
        dlBtn: '⬇️ Download / update the offline model',
        dlReady: '✅ Offline Quran model installed and ready (100%)',
        dlIdle: 'Download the Quran model once for 100% offline use:',
        e1_off: 'Paste the key below to enable Groq',
        e1_key: 'Paste your Groq key (free at console.groq.com) — this engine then becomes the fastest and most accurate.',
        e1_save: 'Save',
        dlReset: '🧹 Clear cache and restart download',
        e4_title: 'Quran ASR Small (offline · 36 MB)',
        e4_desc: 'MIT 33M model — recognizes Arabic text without internet; download once.',
        e4_dl: '⬇️ Download (36 MB)',
        e4_del: '🗑 Delete model',
        e5_title: 'TajweedFormer V4 (tajweed — 57 MB)',
        e5_desc: 'Official Quran Lab SDK; get a qlk_v1 key at sdk.quranlab.ai (NPL-1.3).',
        e5_select: 'Select',
        e5_ph: 'qlk_v1_...',
        e5_save: 'Verify',
        e5_get: 'Get key',
        e6_title: 'Whisper Quran Fine-tuned (6.17 GB)',
        e6_desc: 'Cannot run in the browser — enter your own server URL (CC-BY-NC-4.0).',
        e6_save: 'Save URL',
        e6_model: 'Model page'
      }
    };
    return dict[lang] || dict.ku;
  }

  function openEngineSettingsModal() {
    let modal = document.getElementById('voiceEngineModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'voiceEngineModal';
      modal.className = 'typography-modal-overlay';
      modal.style.cssText = 'display: flex; position: fixed; inset: 0; background: rgba(3, 7, 18, 0.88); z-index: 17000; backdrop-filter: blur(16px); align-items: center; justify-content: center; padding: 14px;';
      modal.onclick = (e) => { if (e.target === modal) closeEngineSettingsModal(); };
      document.body.appendChild(modal);
    }

    const t = getModalTranslations();
    const progPct = offlineModelReady ? 100 : offlineLoadProgress;
    const cloudOn = isCloudConfigured();
    const keySaved = !!getGroqKey();

    modal.innerHTML = `
      <div class="neo3d-hub-sheet" style="width: 100%; max-width: 500px; max-height: 90vh; display: flex; flex-direction: column; padding: 18px 16px; overflow: hidden; border-radius: 26px; background: linear-gradient(165deg, #0d1722 0%, #060b10 100%); border: 1.5px solid rgba(56, 189, 248, 0.35); box-shadow: 0 28px 65px rgba(0,0,0,0.95); direction: rtl; text-align: right;">
        <div style="padding: 0 4px 12px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); display: flex; align-items: center; justify-content: space-between;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <div style="width: 38px; height: 38px; border-radius: 12px; font-size: 1.1rem; background: linear-gradient(135deg, #10b981, #047857); display: flex; align-items: center; justify-content: center; color: #fff;">
              <i class="fa-solid fa-microphone-lines"></i>
            </div>
            <div>
              <div style="font-weight: 900; color: #fff; font-size: 0.96rem;">${t.title}</div>
              <div style="font-size: 0.7rem; color: #34d399;">${t.subtitle}</div>
            </div>
          </div>
          <button onclick="QuranVoiceAI.closeEngineModal()" style="width: 32px; height: 32px; border-radius: 10px; background: rgba(255,255,255,0.08); border: none; color: #cbd5e1; cursor: pointer;"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <div style="flex: 1; overflow-y: auto; padding: 14px 4px; display: flex; flex-direction: column; gap: 10px;">
          <!-- Quran ASR Small (offline, 36 MB) — part of the unified engine list -->
          <div class="engine-card-option ${activeEngineId === 'quran_asr_small' ? 'active-engine' : ''}" id="asr5SmallCard"
               onclick="QuranVoiceAI.engineCardClick('quran_asr_small', this)"
               style="border:1px solid rgba(167,139,250,0.45); background:linear-gradient(135deg, rgba(167,139,250,0.12), rgba(34,211,238,0.07)); cursor:pointer;">
            <div style="font-size:1.5rem; width:42px; height:42px; border-radius:12px; background:rgba(167,139,250,0.22); display:flex; align-items:center; justify-content:center; flex-shrink:0;">📖</div>
            <div style="flex:1; min-width:0;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                <div style="font-weight:800; font-size:0.86rem; color:#fff;">${t.e4_title}</div>
                <span style="font-size:0.64rem; background:#7c3aed; color:#fff; padding:2px 6px; border-radius:5px; font-weight:800;">NEW</span>
              </div>
              <div style="font-size:0.71rem; color:#c4b5fd; margin-top:4px; line-height:1.45;">${t.e4_desc}</div>
              <div id="asr5SmallStatus" style="font-size:0.68rem; color:#94a3b8; margin-top:4px;"></div>
              <div id="asrSetupSmall" onclick="event.stopPropagation();" style="display:none; gap:6px; margin-top:6px; flex-wrap:wrap;">
                <button id="asr5SmallDl" type="button" onclick="event.stopPropagation(); if(window.QuranASR5){QuranASR5.installFromModal();}" style="padding:6px 12px;border-radius:8px;border:none;cursor:pointer;font-weight:700;font-size:0.72rem;background:#2563eb;color:#fff;">${t.e4_dl}</button>
                <button id="asr5SmallDel" type="button" onclick="event.stopPropagation(); if(window.QuranASR5){QuranASR5.deleteFromModal();}" style="display:none;padding:6px 12px;border-radius:8px;border:1px solid rgba(248,113,113,0.5);cursor:pointer;font-weight:700;font-size:0.72rem;background:transparent;color:#fca5a5;">${t.e4_del}</button>
              </div>
            </div>
          </div>
          <!-- 2. Tarteel Offline Whisper -->
          <div class="engine-card-option ${activeEngineId === 'local_whisper' ? 'active-engine' : ''}" onclick="QuranVoiceAI.setEngine('local_whisper');">
            <div style="font-size: 1.5rem; width: 42px; height: 42px; border-radius: 12px; background: rgba(56, 189, 248, 0.2); display: flex; align-items: center; justify-content: center; flex-shrink: 0;">🧠</div>
            <div style="flex: 1;">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
                <div style="font-weight: 800; font-size: 0.86rem; color: #fff;">${t.e2_title}</div>
                <span style="font-size: 0.64rem; background: #0284c7; color: #fff; padding: 2px 6px; border-radius: 5px; font-weight: 800;">${t.e2_badge}</span>
              </div>
              <div style="font-size: 0.71rem; color: #94a3b8; margin-top: 4px; line-height: 1.45;">${t.e2_desc}</div>

              <!-- Offline Quran Model Manager -->
              <div id="asrSetupTarteel" onclick="event.stopPropagation();" style="display:none; margin-top: 8px; padding: 8px 10px; border-radius: 10px; background: rgba(2, 6, 23, 0.65); border: 1px solid rgba(56, 189, 248, 0.25);">
                <div style="display: flex; gap: 6px; margin-bottom: 7px;">
                  <button type="button" onclick="QuranVoiceAI.setOfflineTier('fast', false)" style="flex: 1; padding: 4px 6px; border-radius: 7px; font-size: 0.68rem; font-weight: 800; cursor: pointer; border: 1px solid ${offlineModelTier === 'fast' ? '#38bdf8' : 'rgba(255,255,255,0.12)'}; background: ${offlineModelTier === 'fast' ? 'rgba(56,189,248,0.22)' : 'rgba(255,255,255,0.04)'}; color: #fff;">⚡ ${t.dlFast}</button>
                  <button type="button" onclick="QuranVoiceAI.setOfflineTier('pro', false)" style="flex: 1; padding: 4px 6px; border-radius: 7px; font-size: 0.68rem; font-weight: 800; cursor: pointer; border: 1px solid ${offlineModelTier === 'pro' ? '#38bdf8' : 'rgba(255,255,255,0.12)'}; background: ${offlineModelTier === 'pro' ? 'rgba(56,189,248,0.22)' : 'rgba(255,255,255,0.04)'}; color: #fff;">🎯 ${t.dlPro}</button>
                </div>
                <div id="offlineModelProgressLabel" style="font-size: 0.68rem; font-weight: 700; color: ${offlineModelReady ? '#34d399' : '#cbd5e1'}; margin-bottom: 5px;">
                  ${offlineModelReady ? t.dlReady : t.dlIdle}
                </div>
                <div style="width: 100%; height: 6px; border-radius: 4px; background: rgba(255,255,255,0.1); overflow: hidden; margin-bottom: 7px;">
                  <div id="offlineModelProgressBar" style="width: ${progPct}%; height: 100%; background: ${offlineModelReady ? '#10b981' : '#38bdf8'}; transition: width 0.25s ease;"></div>
                </div>
                <button type="button" onclick="QuranVoiceAI.preloadOfflineModel(); QuranVoiceAI.setEngine('local_whisper');" style="width: 100%; padding: 6px 10px; border-radius: 8px; border: none; background: linear-gradient(135deg, #0284c7, #0369a1); color: #fff; font-weight: 800; font-size: 0.74rem; cursor: pointer;">
                  ${t.dlBtn}
                </button>
                <button type="button" onclick="QuranVoiceAI.resetOfflineModel()" style="width: 100%; margin-top: 5px; padding: 5px 10px; border-radius: 8px; border: 1px solid rgba(248,113,113,0.4); background: rgba(248,113,113,0.12); color: #fca5a5; font-weight: 700; font-size: 0.68rem; cursor: pointer;">
                  ${t.dlReset}
                </button>
              </div>
            </div>
          </div>

          <!-- 3. Native Browser Google/Safari -->
          <div class="engine-card-option ${activeEngineId === 'google_speech' ? 'active-engine' : ''}" onclick="QuranVoiceAI.setEngine('google_speech'); QuranVoiceAI.closeEngineModal();">
            <div style="font-size: 1.5rem; width: 42px; height: 42px; border-radius: 12px; background: rgba(245, 158, 11, 0.2); display: flex; align-items: center; justify-content: center; flex-shrink: 0;">🌐</div>
            <div style="flex: 1;">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
                <div style="font-weight: 800; font-size: 0.86rem; color: #fff;">${t.e3_title}</div>
                <span style="font-size: 0.64rem; background: #d97706; color: #fff; padding: 2px 6px; border-radius: 5px; font-weight: 800;">${t.e3_badge}</span>
              </div>
              <div style="font-size: 0.71rem; color: #94a3b8; margin-top: 4px; line-height: 1.45;">${t.e3_desc}</div>
            </div>
          </div>
          <!-- TajweedFormer V4 (official SDK, key required) -->
          <div class="engine-card-option" id="asr5TajweedCard" onclick="QuranVoiceAI.engineCardClick('tajweedformer', this)" style="border:1px solid rgba(34,211,238,0.35); background:linear-gradient(135deg, rgba(34,211,238,0.10), rgba(124,58,237,0.08));">
            <div style="font-size:1.5rem; width:42px; height:42px; border-radius:12px; background:rgba(34,211,238,0.2); display:flex; align-items:center; justify-content:center; flex-shrink:0;">🕌</div>
            <div style="flex:1; min-width:0;">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                <div style="font-weight:800; font-size:0.86rem; color:#fff;">${t.e5_title}</div>
                <span style="font-size:0.64rem; background:#0e7490; color:#fff; padding:2px 6px; border-radius:5px; font-weight:800;">SDK</span>
              </div>
              <div style="font-size:0.71rem; color:#a5f3fc; margin-top:4px; line-height:1.45;">${t.e5_desc}</div>
              <div id="asr5TajweedStatus" style="font-size:0.68rem; color:#94a3b8; margin-top:4px;"></div>
              <div id="asrSetupTajweed" onclick="event.stopPropagation();" style="display:none; gap:6px; margin-top:6px; flex-wrap:wrap; align-items:center;">
                <input id="asr5TajweedKeyModal" type="password" placeholder="${t.e5_ph}" style="flex:1 1 140px; min-width:0; padding:6px 9px; border-radius:8px; border:1px solid rgba(255,255,255,0.18); background:rgba(255,255,255,0.06); color:#fff; font-size:0.72rem;">
                <button type="button" onclick="event.stopPropagation(); if(window.QuranASR5){QuranASR5.tajweedKeyFromModal();}" style="padding:6px 10px;border-radius:8px;border:none;cursor:pointer;font-weight:700;font-size:0.72rem;background:#7c3aed;color:#fff;">${t.e5_save}</button>
                <a href="https://sdk.quranlab.ai" target="_blank" rel="noopener noreferrer" style="padding:6px 10px;border-radius:8px;border:1px solid rgba(34,211,238,0.55);background:rgba(34,211,238,0.10);color:#67e8f9;font-weight:700;font-size:0.72rem;text-decoration:none;">${t.e5_get} ↗</a>
                <button type="button" onclick="event.stopPropagation(); QuranVoiceAI.setEngine('tajweedformer'); QuranVoiceAI.closeEngineModal();" style="padding:6px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.25);cursor:pointer;font-weight:700;font-size:0.72rem;background:transparent;color:#e2e8f0;">${t.e5_select}</button>
              </div>
            </div>
          </div>

          <!-- 1. Groq Whisper Cloud (disabled when the proxy URL is still the placeholder) -->
          <div class="engine-card-option ${activeEngineId === 'groq_whisper' && cloudOn ? 'active-engine' : ''}"
               onclick="QuranVoiceAI.engineCardClick('groq_whisper', this)">
            <div style="font-size: 1.5rem; width: 42px; height: 42px; border-radius: 12px; background: rgba(16, 185, 129, 0.2); display: flex; align-items: center; justify-content: center; flex-shrink: 0;">⚡</div>
            <div style="flex: 1;">
              <div style="display: flex; justify-content: space-between; align-items: center; gap: 6px;">
                <div style="font-weight: 800; font-size: 0.86rem; color: #fff;">${t.e1_title}</div>
                <span style="font-size: 0.64rem; background: ${cloudOn ? '#10b981' : '#64748b'}; color: #042f2e; padding: 2px 6px; border-radius: 5px; font-weight: 800;">${CLOUD_ENGINE_CONFIGURED ? t.e1_badge : '✕'}</span>
              </div>
              <div style="font-size: 0.71rem; color: #94a3b8; margin-top: 4px; line-height: 1.45;">${t.e1_desc}</div>
              <div style="margin-top: 6px; font-size: 0.65rem; font-weight: 700; color: ${cloudOn ? '#34d399' : '#fbbf24'}; display: flex; align-items: center; gap: 5px;">
                <i class="fa-solid fa-shield-halved"></i>
                <span>${CLOUD_ENGINE_CONFIGURED ? 'Secure Server Proxy Active (Key Managed Server-Side)' : (keySaved ? '✓ Groq API Key' : t.e1_off)}</span>
              </div>
              ${CLOUD_ENGINE_CONFIGURED ? '' : `
              <div id="asrSetupGroq" onclick="event.stopPropagation();" style="display:none; margin-top: 8px; padding: 8px 10px; border-radius: 10px; background: rgba(2, 6, 23, 0.7); border: 1px solid rgba(16,185,129,0.25);">
                <div style="font-size: 0.66rem; color: #cbd5e1; margin-bottom: 5px; line-height: 1.5;">
                  ${t.e1_key}
                </div>
                <div style="display: flex; gap: 6px;">
                  <input id="groqApiKeyInput" type="password" placeholder="gsk_..." value="${keySaved ? '••••••••••••' : ''}"
                    style="flex: 1; min-width: 0; padding: 7px 9px; border-radius: 8px; border: 1px solid rgba(148,163,184,0.35); background: rgba(15,23,42,0.9); color: #fff; font-size: 0.72rem;" />
                  <button type="button" onclick="QuranVoiceAI.saveGroqKey(document.getElementById('groqApiKeyInput').value)" style="padding: 7px 12px; border-radius: 8px; border: none; background: #10b981; color: #042f2e; font-weight: 800; font-size: 0.72rem; cursor: pointer;">${t.e1_save}</button>
                </div>
              </div>`}
            </div>
          </div>

        </div>
      </div>
    `;
    modal.style.display = 'flex';
    if (window.QuranASR5) {
      try {
        if (window.QuranASR5.probeSmallCache) window.QuranASR5.probeSmallCache();
        if (window.QuranASR5.watchModalStatuses) window.QuranASR5.watchModalStatuses();
      } catch (e) {}
    }
  }

  function engineReadyForLaunch(id) {
    if (id === 'google_speech') return true;
    if (id === 'groq_whisper') return isCloudConfigured() || !!getGroqKey();
    if (id === 'local_whisper') return offlineModelReady;
    if (window.QuranASR5) {
      if (id === 'quran_asr_small') return !!(window.QuranASR5.state.small.installed || window.QuranASR5.state.small.ready);
      if (id === 'tajweedformer') return !!window.QuranASR5.state.tajweed.ready;
    }
    return false;
  }

  function engineCardClick(id, el) {
    if (engineReadyForLaunch(id)) {
      activeEngineId = id;
      try { localStorage.setItem(STORAGE_ENGINE_KEY, id); } catch (e) {}
      updateEngineBadgesUI();
      closeEngineSettingsModal();
      return;
    }
    const map = { groq_whisper: 'asrSetupGroq', local_whisper: 'asrSetupTarteel', quran_asr_small: 'asrSetupSmall', tajweedformer: 'asrSetupTajweed' };
    Object.keys(map).forEach((k) => { const n = document.getElementById(map[k]); if (n) n.style.display = 'none'; });
    const target = map[id] ? document.getElementById(map[id]) : null;
    if (target) {
      const flex = (id === 'quran_asr_small' || id === 'tajweedformer');
      target.style.display = flex ? 'flex' : 'block';
    }
    if (id !== 'google_speech') {
      activeEngineId = id;
      try { localStorage.setItem(STORAGE_ENGINE_KEY, id); } catch (e) {}
      updateEngineBadgesUI();
    }
  }

  function closeEngineSettingsModal() {
    const modal = document.getElementById('voiceEngineModal');
    if (modal) modal.style.display = 'none';
  }

  // ---- Auto-recovery + startup sanity checks (V3.1) ----------------------
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !isCurrentlyListening) return;
    if (activeEngineId === 'groq_whisper' || activeEngineId === 'local_whisper') {
      if (audioCtx && audioCtx.state === 'suspended') {
        try { audioCtx.resume(); } catch (e) {}
      }
      return;
    }
    // Native session often dies while the tab/app is in the background.
    if (Date.now() - nativeLastEventAt > 8000 && typeof nativeReboot === 'function') {
      nativeLastEventAt = Date.now();
      try { if (nativeSpeechRec) nativeSpeechRec.abort(); } catch (e) {}
      nativeReboot();
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    injectStyles();
    updateEngineBadgesUI();

    // The shipped default engine (cloud Whisper) points at a placeholder proxy, so it
    // could never answer. Move to a working engine once, and tell the user what happened.
    setTimeout(() => {
      if (engineUsable(activeEngineId)) return;
      const next = pickUsableEngine();
      if (next === activeEngineId) return;
      activeEngineId = next;
      try { localStorage.setItem(STORAGE_ENGINE_KEY, next); } catch (e) {}
      updateEngineBadgesUI();
      if (window.Murajaa && typeof window.Murajaa.updateVoiceEngineBadge === 'function') {
        try { window.Murajaa.updateVoiceEngineBadge(); } catch (e) {}
      }
      if (typeof window.showToast === 'function') window.showToast(asrText('switched'));
    }, 1200);
  });

  window.QuranVoiceAI = QuranVoiceAI;

})(window);
