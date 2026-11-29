'use strict';
// Quran ASR Small (Abdou/quran-asr-small, MIT) — sherpa-onnx CTC conformer,
// run fully on device with onnxruntime-web. No audio leaves the browser.
importScripts('vendor/ort/ort.wasm.min.js', 'quran_asr_fbank.js');

const CACHE_NAME = 'quran-asr-small-v1';
const MODEL_FILES = {
  model: {
    url: 'https://huggingface.co/Abdou/quran-asr-small/resolve/main/model.int8.onnx',
    cacheName: 'model.int8.onnx',
    expected: 36081762
  },
  tokens: {
    url: 'https://huggingface.co/Abdou/quran-asr-small/resolve/main/tokens.txt',
    cacheName: 'tokens.txt',
    expected: 180
  }
};

let session = null;
let tokens = null;
let booting = null;

ort.env.wasm.numThreads = 1;
ort.env.wasm.simd = true;
ort.env.wasm.wasmPaths = new URL('vendor/ort/', self.location.href).href;

function post(msg, transfer) { self.postMessage(msg, transfer || []); }

async function readCached(name) {
  try {
    const cache = await caches.open(CACHE_NAME);
    const res = await cache.match(name);
    if (!res) return null;
    const buf = new Uint8Array(await res.arrayBuffer());
    return buf.byteLength > 0 ? buf : null;
  } catch (e) { return null; }
}

async function storeCached(name, bytes) {
  const cache = await caches.open(CACHE_NAME);
  await cache.put(name, new Response(bytes, { headers: { 'content-type': 'application/octet-stream' } }));
}

async function download(name, spec) {
  const res = await fetch(spec.url, { cache: 'no-store' });
  if (!res.ok) throw new Error('HTTP ' + res.status + ' — ' + name);
  const total = Number(res.headers.get('content-length')) || spec.expected || 0;
  const reader = res.body.getReader();
  const chunks = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    post({ type: 'progress', file: name, received: received, total: total,
           pct: total ? Math.min(99, Math.round(received / total * 100)) : 0 });
  }
  const out = new Uint8Array(received);
  let off = 0;
  for (const c of chunks) { out.set(c, off); off += c.length; }
  if (spec.expected && out.byteLength !== spec.expected) {
    throw new Error('قەبارە نادروستە: ' + name + ' ' + out.byteLength + ' ≠ ' + spec.expected);
  }
  await storeCached(spec.cacheName, out);
  return out;
}

async function getFile(name, spec) {
  let bytes = await readCached(spec.cacheName);
  if (bytes && spec.expected && bytes.byteLength !== spec.expected) {
    bytes = null;
    try { const c = await caches.open(CACHE_NAME); await c.delete(spec.cacheName); } catch (e) {}
  }
  if (!bytes) bytes = await download(name, spec);
  return bytes;
}

function decodeTokens(text) {
  const table = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    const idx = line.lastIndexOf(' ');
    table[Number(line.slice(idx + 1))] = line.slice(0, idx);
  }
  return table;
}

async function boot() {
  if (session && tokens) return true;
  if (booting) return booting;
  booting = (async () => {
    post({ type: 'progress', file: 'tokens', received: 0, total: 100, pct: 1 });
    const tokBytes = await getFile('tokens', MODEL_FILES.tokens);
    tokens = decodeTokens(new TextDecoder().decode(tokBytes));
    post({ type: 'progress', file: 'model', received: 0, total: 100, pct: 2 });
    const modelBytes = await getFile('model', MODEL_FILES.model);
    post({ type: 'progress', file: 'model', received: modelBytes.byteLength, total: modelBytes.byteLength, pct: 96 });
    session = await ort.InferenceSession.create(modelBytes, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'all'
    });
    post({ type: 'ready', modelId: 'Abdou/quran-asr-small', bytes: modelBytes.byteLength, tokens: tokens.length });
    return true;
  })();
  try { return await booting; } finally { booting = null; }
}

function ctcDecode(logits, frames, classes) {
  let prev = -1;
  let out = '';
  for (let t = 0; t < frames; t++) {
    let best = 0, bestVal = -Infinity;
    const base = t * classes;
    for (let c = 0; c < classes; c++) {
      const v = logits[base + c];
      if (v > bestVal) { bestVal = v; best = c; }
    }
    if (best !== prev && best !== 0) {
      const token = tokens[best];
      if (token && token !== '<blk>' && token !== '<unk>') out += token;
    }
    prev = best;
  }
  return out.replace(/▁/g, ' ').replace(/\s+/g, ' ').trim();
}

async function transcribe(audio) {
  if (!audio || !audio.length) return { text: '', ms: 0 };
  await boot();
  const started = performance.now();
  const feats = self.QuranASRFbank.computeFbank(audio, { sampleRate: 16000, numBins: 80 });
  const dims = [1, feats.numFrames, 80];
  const input = new ort.Tensor('float32', feats.data, dims);
  const lens = new ort.Tensor('int64', BigInt64Array.from([BigInt(feats.numFrames)]), [1]);
  const feeds = {};
  feeds[session.inputNames[0]] = input;
  feeds[session.inputNames[1]] = lens;
  const results = await session.run(feeds);
  const logits = results[session.outputNames[0]];
  const classes = logits.dims[2];
  const frames = logits.dims[1];
  const text = ctcDecode(logits.data, frames, classes);
  return { text: text, ms: Math.round(performance.now() - started), frames: frames };
}

self.onmessage = async (e) => {
  const msg = e.data || {};
  if (msg.type === 'init') {
    try { await boot(); } catch (err) {
      post({ type: 'error', error: String(err && err.message || err) });
    }
    return;
  }
  if (msg.type === 'transcribe') {
    try {
      const r = await transcribe(msg.audio);
      post({ type: 'result', reqId: msg.reqId, text: r.text, ms: r.ms, frames: r.frames });
    } catch (err) {
      post({ type: 'error', reqId: msg.reqId, error: String(err && err.message || err) });
    }
    return;
  }
  if (msg.type === 'status') {
    const cached = await readCached(MODEL_FILES.model.cacheName);
    post({ type: 'status', ready: !!(session && tokens), cachedBytes: cached ? cached.byteLength : 0, expected: MODEL_FILES.model.expected });
    return;
  }
  if (msg.type === 'delete') {
    try { if (session) await session.release(); } catch (err) {}
    session = null; tokens = null;
    await caches.delete(CACHE_NAME);
    post({ type: 'deleted' });
    return;
  }
};