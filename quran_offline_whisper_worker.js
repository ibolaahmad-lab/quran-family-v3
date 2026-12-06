/**
 * Dedicated Offline Quran Whisper AI Web Worker (ES Module)
 * Runs a Quran-finetuned Whisper ONNX model 100% locally in-browser
 * via WebAssembly without freezing the UI thread.
 *
 * v3.1 fix: the old worker only tried Transformers.js v2 and models exported
 * with ONNX IR 9 (unsupported by the bundled onnxruntime, which silently threw
 * "Unsupported model type: whisper"). It now prefers Transformers.js v3
 * (onnxruntime supports IR 9), loads a genuine Quran-tuned model and falls
 * back to Xenova/whisper-tiny so the offline download always completes.
 */

const RUNTIMES = [
  { url: 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0/dist/transformers.min.js', v3: true },
  { url: 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js', v3: false }
];

/* r107: models are mirrored on OUR OWN GitHub Pages origin (same host as the app!), so the
   download works even where huggingface.co is unreachable/blocked. HF repos remain as fallbacks. */
const SELF_BASE = 'https://ibolaahmad-lab.github.io/quran-asr-models/';
const QURAN_MODELS = {
  v3: {
    tiny: [
      SELF_BASE + 'tarteel-tiny/',
      'omartariq612/tarteel-ai-whisper-tiny-ar-quran-onnx',
      'onnx-community/whisper-tiny'
    ],
    /* base = the official Tarteel base model (whisper-base-ar-quran), ONNX-converted —
       noticeably more precise on Quranic recitation than tiny. Fully keyless. */
    base: [
      SELF_BASE + 'tarteel-base/',
      'eventhorizon0/tarteel-ai-onnx-whisper-base-ar-quran',
      'omartariq612/tarteel-ai-whisper-tiny-ar-quran-onnx'
    ]
  },
  v2: {
    tiny: ['Xenova/whisper-tiny'],
    base: ['Xenova/whisper-base']
  }
};

/* per-tier dtype: tiny is stored as q4, base as fp16 (99.7MB merged, under the git limit) */
function tierDtype(tier) { return tier === 'base' ? 'fp16' : 'q4'; }

function tierCandidates(rt, tier) {
  const table = rt.v3 ? QURAN_MODELS.v3 : QURAN_MODELS.v2;
  if (tier === 'base') return table.base || table.tiny;
  return table.tiny || table.base;
}

const MAX_WORKER_QUEUE = 8;

let runtime = null;          // { pipeline, v3 }
let activeTranscriber = null;
let loadedModelId = null;
let loadingPromise = null;
let isProcessingQueue = false;
const transcribeQueue = [];

function post(msg) {
  try { self.postMessage(msg); } catch (e) {}
}

async function ensureTransformersLoaded() {
  if (runtime) return runtime;

  let lastErr = null;
  for (const r of RUNTIMES) {
    try {
      const mod = await import(r.url);
      if (mod && mod.pipeline) {
        if (mod.env) {
          mod.env.allowLocalModels = false;
          mod.env.useBrowserCache = true;
        }
        runtime = { pipeline: mod.pipeline, v3: r.v3 };
        return runtime;
      }
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Could not load Transformers.js runtime');
}

async function loadQuranModel(tier = 'fast', forceReload = false) {
  if (activeTranscriber && !forceReload) {
    post({ type: 'ready', modelId: loadedModelId, tier });
    return activeTranscriber;
  }
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    try {
      const rt = await ensureTransformersLoaded();
      const fileProgress = {};

      const reportProgress = (p) => {
        if (!p) return;
        if (p.status === 'ready') {
          post({ type: 'progress', progress: 99, status: 'finalizing', modelId: loadedModelId });
          return;
        }
        if (p.file && typeof p.progress === 'number') {
          fileProgress[p.file] = Math.max(0, Math.min(100, p.progress));
          const vals = Object.values(fileProgress);
          const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
          post({
            type: 'progress',
            progress: Math.min(97, Math.round(avg)),
            file: p.file,
            status: p.status || 'downloading',
            modelId: loadedModelId
          });
        }
      };

      const candidates = tierCandidates(rt, tier);
      let loaded = null;
      let finalId = null;
      let lastErr = null;

      for (const candidate of candidates) {
        try {
          const opts = rt.v3
            ? { dtype: tierDtype(tier), progress_callback: reportProgress }
            : { quantized: true, progress_callback: reportProgress };
          loaded = await rt.pipeline('automatic-speech-recognition', candidate, opts);
          finalId = candidate;
          break;
        } catch (err) {
          lastErr = err;
          fileProgress.length = 0;
          for (const k of Object.keys(fileProgress)) delete fileProgress[k];
          /* r107: if every candidate of this tier failed (e.g. fp16 unsupported on this device),
             fall back to the tiny q8 model that always loads, so the engine never goes dead. */
          if (candidate === candidates[candidates.length - 1] && tier === 'base') {
            try {
              const tinyList = tierCandidates(rt, 'tiny').slice().reverse();
              for (const fb of tinyList) {
                try {
                  loaded = await rt.pipeline('automatic-speech-recognition', fb, { dtype: 'q8', progress_callback: reportProgress });
                  finalId = fb + ' (q8 fallback)';
                  break;
                } catch (err2) { lastErr = err2; }
              }
            } catch (e3) { lastErr = e3; }
          }
        }
      }

      if (!loaded) throw lastErr || new Error('Failed to initialize offline Quran model');

      activeTranscriber = loaded;
      loadedModelId = finalId;
      post({ type: 'progress', progress: 100, status: 'ready', modelId: finalId });
      post({ type: 'ready', modelId: finalId, tier, runtime: rt.v3 ? 'v3' : 'v2' });
      return activeTranscriber;
    } catch (err) {
      post({ type: 'error', error: err && err.message ? err.message : String(err) });
      return null;
    } finally {
      loadingPromise = null;
    }
  })();

  return loadingPromise;
}

async function runSingleTranscription(float32Samples, reqId) {
  if (!activeTranscriber) {
    await loadQuranModel('fast', false);
  }
  if (!activeTranscriber || !float32Samples || float32Samples.length < 2400) {
    post({ type: 'transcript', text: '', reqId });
    return;
  }

  try {
    let output = null;
    try {
      output = await activeTranscriber(float32Samples, {
        language: 'ar',
        task: 'transcribe',
        chunk_length_s: 20,
        stride_length_s: 3
      });
    } catch (innerErr) {
      output = await activeTranscriber(float32Samples);
    }

    const text = (output && output.text) ? String(output.text).trim() : '';
    post({ type: 'transcript', text, reqId, modelId: loadedModelId });
  } catch (err) {
    post({ type: 'error', error: err && err.message ? err.message : String(err), reqId });
  }
}

async function drainTranscribeQueue() {
  if (isProcessingQueue) return;
  isProcessingQueue = true;
  try {
    while (transcribeQueue.length > 0) {
      const task = transcribeQueue.shift();
      if (!task) continue;
      await runSingleTranscription(task.audio, task.reqId);
    }
  } finally {
    isProcessingQueue = false;
  }
}

function enqueueTranscription(float32Samples, reqId) {
  if (typeof reqId === 'undefined' || reqId === null) return;

  while (transcribeQueue.length >= MAX_WORKER_QUEUE) {
    const dropped = transcribeQueue.shift();
    if (dropped && typeof dropped.reqId !== 'undefined') {
      post({ type: 'transcript', text: '', reqId: dropped.reqId, skipped: true });
    }
  }

  transcribeQueue.push({ audio: float32Samples, reqId });
  drainTranscribeQueue();
}

self.onmessage = async (event) => {
  const msg = event.data || {};
  if (msg.type === 'init' || msg.type === 'preload') {
    await loadQuranModel(msg.tier || 'fast', !!msg.forceReload);
  } else if (msg.type === 'transcribe') {
    enqueueTranscription(msg.audio, msg.reqId);
  } else if (msg.type === 'clear_queue') {
    while (transcribeQueue.length > 0) {
      const item = transcribeQueue.shift();
      if (item && typeof item.reqId !== 'undefined') {
        post({ type: 'transcript', text: '', reqId: item.reqId, cancelled: true });
      }
    }
  }
};
