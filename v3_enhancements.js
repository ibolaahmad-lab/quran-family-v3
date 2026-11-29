/* =============================================================
   QURAN KARIM V3 — enhancement layer (independent file)
   Loaded after app_v4_master_overhaul.js.
   Contents:
     1. Volume boost (100%–200%) for same-origin lesson/audio playback
     2. Shared timeout constants (Stage 2 hardening)
   Nothing here touches V1/V2 code or storage keys.
   ============================================================= */
(function () {
  'use strict';

  // ---- 1. SHARED TIMEOUTS --------------------------------
  const V3_TIMEOUTS = window.V3_TIMEOUTS = Object.freeze({
    cloudAsrMs: 10000,
    offlineWorkerMs: 20000,
    queueFlushMs: 6500,
    downloadRetryDelayMs: 700
  });

  // ---- 2. VOLUME BOOST -----------------------------------
  const BOOST_KEY = 'v3_audio_boost';
  const MIN = 1, MAX = 2;
  let masterGain = null;
  let audioCtx = null;
  const connected = new WeakSet();

  function readBoost() {
    const raw = parseFloat(localStorage.getItem(BOOST_KEY) || '1');
    if (!isFinite(raw)) return 1;
    return Math.min(MAX, Math.max(MIN, raw));
  }

  function ensureGraph() {
    if (audioCtx) return audioCtx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = readBoost();
    masterGain.connect(audioCtx.destination);
    return audioCtx;
  }

  function canBoost(el) {
    const src = el.currentSrc || el.src || '';
    if (!src) return false;
    // Cross-origin media without CORS would go silent through WebAudio.
    return src.startsWith('blob:') || src.startsWith(location.origin) || src.startsWith('/');
  }

  function attach(el) {
    if (!el || connected.has(el) || !canBoost(el)) return;
    const ctx = ensureGraph();
    if (!ctx) return;
    try {
      const source = ctx.createMediaElementSource(el);
      source.connect(masterGain);
      connected.add(el);
    } catch (e) {
      // Already connected elsewhere or not allowed — leave native playback untouched.
    }
  }

  function applyBoost(value) {
    const v = Math.min(MAX, Math.max(MIN, value));
    try { localStorage.setItem(BOOST_KEY, String(v)); } catch (e) {}
    if (masterGain && audioCtx) {
      masterGain.gain.setTargetAtTime(v, audioCtx.currentTime, 0.02);
    }
    const label = document.getElementById('v3BoostLabel');
    if (label) label.textContent = Math.round(v * 100) + '%';
    const slider = document.getElementById('v3BoostSlider');
    if (slider && Number(slider.value) !== Math.round(v * 100)) slider.value = String(Math.round(v * 100));
  }

  document.addEventListener('play', function (e) {
    const el = e.target;
    if (!el || (el.tagName !== 'AUDIO' && el.tagName !== 'VIDEO')) return;
    if (readBoost() <= 1.001) return;
    attach(el);
  }, true);

  function initBoostUI() {
    const slider = document.getElementById('v3BoostSlider');
    if (!slider) return;
    slider.value = String(Math.round(readBoost() * 100));
    applyBoost(readBoost());
    slider.addEventListener('input', function () { applyBoost(Number(slider.value) / 100); });
  }

  window.V3AudioBoost = { get: readBoost, set: applyBoost };
  window.V3_TIMEOUTS = V3_TIMEOUTS;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initBoostUI);

  // ---- 4. KEYBOARD BACK (Esc) ----------------------------
  // Desktop/Chromebook users had no way out of dialogs besides hunting for the X.
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    if (document.body.classList.contains('app-locked')) return;
    const active = document.activeElement;
    if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return;
    if (typeof window.handleAppBackNavigation === 'function') {
      e.preventDefault();
      window.handleAppBackNavigation();
    }
  });
  } else {
    initBoostUI();
  }
})();
