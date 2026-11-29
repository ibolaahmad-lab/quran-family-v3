/**
 * Quran Voice AI - Secure Cloudflare Worker Proxy for Groq Whisper
 *
 * Security guarantees:
 * - GROQ_API_KEY is stored ONLY in Cloudflare Workers Secret (env.GROQ_API_KEY).
 * - CORS restricted to allowed production & local development origins.
 * - Per-IP sliding-window rate limiter prevents abuse.
 * - Strict multipart payload and size validation (< 25MB).
 * - 15s upstream AbortController timeout & sanitized JSON responses.
 */

const GROQ_TRANSCRIBE_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB hard ceiling
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 45;

const DEFAULT_ALLOWED_ORIGINS = [
  'https://ibolaahmad-lab.github.io'
];

// Ephemeral per-isolate IP rate limiter (best-effort; complement with Cloudflare WAF Rate Limiting rules)
const ipHits = new Map();

function isOriginAllowed(origin, env) {
  if (!origin) return false;
  // Allow localhost / 127.0.0.1 for local V2 testing on any port
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return true;
  }
  const extra = (env && env.ALLOWED_ORIGINS)
    ? String(env.ALLOWED_ORIGINS).split(',').map(s => s.trim()).filter(Boolean)
    : [];
  const allowed = DEFAULT_ALLOWED_ORIGINS.concat(extra);
  return allowed.includes(origin);
}

function corsHeaders(origin, isAllowed) {
  const headers = {
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400'
  };
  if (isAllowed && origin) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResponse(payload, status, origin, isAllowed, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...corsHeaders(origin, isAllowed),
      ...extraHeaders
    }
  });
}

function checkRateLimit(ip) {
  const now = Date.now();
  const key = ip || 'unknown';
  let timestamps = ipHits.get(key) || [];
  timestamps = timestamps.filter(ts => now - ts < RATE_LIMIT_WINDOW_MS);

  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipHits.set(key, timestamps);
    return false;
  }

  timestamps.push(now);
  ipHits.set(key, timestamps);

  // Prevent unbounded Map growth
  if (ipHits.size > 2000) {
    for (const [k, list] of ipHits.entries()) {
      if (!list.length || now - list[list.length - 1] >= RATE_LIMIT_WINDOW_MS) {
        ipHits.delete(k);
      }
    }
  }
  return true;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const allowed = isOriginAllowed(origin, env);

    if (request.method === 'OPTIONS') {
      if (!allowed) {
        return new Response(null, { status: 403 });
      }
      return new Response(null, {
        status: 204,
        headers: corsHeaders(origin, true)
      });
    }

    // Health check (does not reveal secrets)
    if (request.method === 'GET' && (url.pathname === '/health' || url.pathname === '/api/health')) {
      return jsonResponse(
        { ok: true, service: 'quran-voice-proxy', configured: Boolean(env && env.GROQ_API_KEY) },
        200,
        origin,
        allowed
      );
    }

    if (url.pathname !== '/api/transcribe' && url.pathname !== '/transcribe') {
      return jsonResponse({ error: 'Not found' }, 404, origin, allowed);
    }

    if (request.method !== 'POST') {
      return jsonResponse({ error: 'Method not allowed' }, 405, origin, allowed);
    }

    if (!allowed) {
      return jsonResponse({ error: 'Origin not allowed' }, 403, origin, false);
    }

    if (!env || !env.GROQ_API_KEY) {
      return jsonResponse({ error: 'Transcription service unavailable' }, 503, origin, true);
    }

    const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
    if (!checkRateLimit(clientIp)) {
      return jsonResponse(
        { error: 'Rate limit exceeded. Please wait before sending more audio.' },
        429,
        origin,
        true,
        { 'Retry-After': '10' }
      );
    }

    const contentType = request.headers.get('Content-Type') || '';
    if (!contentType.toLowerCase().includes('multipart/form-data')) {
      return jsonResponse({ error: 'Expected multipart/form-data' }, 400, origin, true);
    }

    let formData;
    try {
      formData = await request.formData();
    } catch (e) {
      return jsonResponse({ error: 'Invalid form data' }, 400, origin, true);
    }

    const audioFile = formData.get('audio') || formData.get('file');
    if (!audioFile || typeof audioFile === 'string') {
      return jsonResponse({ error: 'Missing audio file' }, 400, origin, true);
    }

    if (typeof audioFile.size !== 'number' || audioFile.size === 0) {
      return jsonResponse({ error: 'Empty audio file' }, 400, origin, true);
    }

    if (audioFile.size > MAX_AUDIO_BYTES) {
      return jsonResponse({ error: 'Audio file exceeds 25MB limit' }, 413, origin, true);
    }

    const upstreamForm = new FormData();
    upstreamForm.append('file', audioFile, audioFile.name || 'recitation.wav');
    upstreamForm.append('model', 'whisper-large-v3-turbo');
    upstreamForm.append('language', 'ar');
    upstreamForm.append('temperature', '0');
    upstreamForm.append('response_format', 'verbose_json');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const upstreamRes = await fetch(GROQ_TRANSCRIBE_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.GROQ_API_KEY}`
        },
        body: upstreamForm,
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (!upstreamRes.ok) {
        const retryAfter = upstreamRes.headers.get('Retry-After');
        const extra = retryAfter ? { 'Retry-After': retryAfter } : {};
        return jsonResponse(
          { error: 'Upstream transcription error', status: upstreamRes.status },
          upstreamRes.status === 429 ? 429 : 502,
          origin,
          true,
          extra
        );
      }

      const data = await upstreamRes.json();
      const sanitized = {
        text: typeof data?.text === 'string' ? data.text : '',
        segments: Array.isArray(data?.segments)
          ? data.segments.map(s => ({
              text: typeof s?.text === 'string' ? s.text : '',
              no_speech_prob: typeof s?.no_speech_prob === 'number' ? s.no_speech_prob : undefined
            }))
          : []
      };

      return jsonResponse(sanitized, 200, origin, true);
    } catch (err) {
      clearTimeout(timeoutId);
      const isAbort = err && err.name === 'AbortError';
      return jsonResponse(
        { error: isAbort ? 'Upstream request timed out' : 'Upstream connection failed' },
        isAbort ? 504 : 502,
        origin,
        true
      );
    }
  }
};
