// Quran Karim V3 - local launcher (double-click the desktop icon)
// Serves this folder on 127.0.0.1 and opens the default browser. Closes itself
// after 45 minutes without requests, so nothing keeps running in the background.
const http = require('http');
const fs = require('fs');
const path = require('path');
const net = require('net');
const url = require('url');
const { spawn } = require('child_process');

const ROOT = __dirname;
const START_PORT = 8899;
const MAX_PORT_TRIES = 12;
const IDLE_MS = 45 * 60 * 1000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.cjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm'
};

function openBrowser(target) {
  try {
    spawn('cmd.exe', ['/c', 'start', '""', target], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
  } catch (e) { /* ignore */ }
}

function portIsOpen(port, cb) {
  const sock = net.connect({ host: '127.0.0.1', port });
  const done = (open) => { sock.destroy(); cb(open); };
  sock.once('connect', () => done(true));
  sock.once('error', () => done(false));
  sock.setTimeout(800, () => done(false));
}

function send(res, status, headers, body) {
  res.writeHead(status, headers);
  if (body && body.pipe) body.pipe(res); else res.end(body);
}

function serveFile(req, res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  fs.stat(filePath, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, { 'Content-Type': 'text/plain; charset=utf-8' }, 'Not found');
    const headers = {
      'Content-Type': type,
      'Cache-Control': 'no-store, must-revalidate',
      'Accept-Ranges': 'bytes'
    };
    const range = req.headers.range;
    if (range && /^bytes=/.test(range)) {
      const [s, e] = range.replace('bytes=', '').split('-');
      const start = parseInt(s, 10) || 0;
      const end = e ? Math.min(parseInt(e, 10), st.size - 1) : st.size - 1;
      if (start > end) return send(res, 416, { 'Content-Range': 'bytes */' + st.size }, '');
      headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + st.size;
      headers['Content-Length'] = end - start + 1;
      return send(res, 206, headers, fs.createReadStream(filePath, { start, end }));
    }
    headers['Content-Length'] = st.size;
    send(res, 200, headers, fs.createReadStream(filePath));
  });
}

let idleTimer = null;
const server = http.createServer((req, res) => {
  if (idleTimer) clearTimeout(idleTimer);
  idleTimer = setTimeout(() => process.exit(0), IDLE_MS);
  idleTimer.unref();

  let pathname;
  try { pathname = decodeURIComponent(url.parse(req.url).pathname || '/'); }
  catch (e) { return send(res, 400, { 'Content-Type': 'text/plain' }, 'Bad request'); }
  if (pathname.endsWith('/')) pathname += 'index.html';

  const target = path.resolve(ROOT, '.' + pathname);
  if (!target.startsWith(ROOT)) return send(res, 403, { 'Content-Type': 'text/plain' }, 'Forbidden');
  serveFile(req, res, target);
});

function listen(port, triesLeft) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && triesLeft > 0) {
      return listen(port + 1, triesLeft - 1);
    }
    process.exit(1);
  });
  server.listen(port, '127.0.0.1', () => {
    const target = 'http://127.0.0.1:' + port + '/index.html';
    openBrowser(target);
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => process.exit(0), IDLE_MS);
    idleTimer.unref();
  });
}

portIsOpen(START_PORT, (open) => {
  if (open) {
    openBrowser('http://127.0.0.1:' + START_PORT + '/index.html');
    setTimeout(() => process.exit(0), 800);
    return;
  }
  listen(START_PORT, MAX_PORT_TRIES);
});
