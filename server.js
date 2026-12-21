/*
 * Christmas Songbook server — zero dependencies (Node 18+).
 * Serves the website from ./public and stores songs your family adds in DATA_DIR/custom-songs.json.
 *
 * Environment:
 *   PORT          port to listen on (default 8080)
 *   DATA_DIR      folder for custom-songs.json (default ./data)
 *   SONGBOOK_PIN  family PIN needed to add/edit/delete songs (recommended; leave empty to allow anyone)
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = parseInt(process.env.PORT || '8080', 10);
const ROOT = path.join(__dirname, 'public');
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const DB = path.join(DATA_DIR, 'custom-songs.json');
const PIN = (process.env.SONGBOOK_PIN || '').trim();
const MAX_SONGS = 1000;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.ico': 'image/x-icon'
};
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
};

fs.mkdirSync(DATA_DIR, { recursive: true });
function readSongs() {
  try { return JSON.parse(fs.readFileSync(DB, 'utf8')); } catch (e) { return []; }
}
function writeSongs(list) {
  const tmp = DB + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(list, null, 2));
  fs.renameSync(tmp, DB);
}

function send(res, code, body, headers) {
  res.writeHead(code, Object.assign({}, SECURITY_HEADERS, headers || {}));
  res.end(body);
}
function json(res, code, obj) {
  send(res, code, JSON.stringify(obj), { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
}
function pinOk(req) {
  if (!PIN) return true;
  const given = Buffer.from(String(req.headers['x-songbook-pin'] || ''));
  const want = Buffer.from(PIN);
  return given.length === want.length && crypto.timingSafeEqual(given, want);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => { size += c.length; if (size > 100 * 1024) { reject(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
function clean(body) {
  const str = (v, max) => String(v == null ? '' : v).replace(/\u0000/g, '').slice(0, max);
  const song = {
    title: str(body.title, 120).trim(),
    lyrics: str(body.lyrics, 20000).replace(/\r\n?/g, '\n').trimEnd(),
    by: str(body.by, 160).trim(),
    art: /^[a-z]{0,20}$/.test(String(body.art || '')) ? String(body.art || '') : '',
    de: !!body.de,
    core: !!body.core && !body.de,
    kind: body.kind === 's' ? 's' : 'f'
  };
  // base = id of a built-in song this is the family's own version of
  if (typeof body.base === 'string' && /^[a-z0-9-]{1,80}$/.test(body.base)) song.base = body.base;
  if (!song.title) throw new Error('Please type the song title.');
  if (!song.lyrics.trim()) throw new Error('Please paste the lyrics.');
  return song;
}

// gentle rate limit for changes: 60 per hour per address
const hits = new Map();
function limited(req) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const now = Date.now(), win = 3600e3;
  const arr = (hits.get(ip) || []).filter((t) => now - t < win);
  arr.push(now); hits.set(ip, arr);
  return arr.length > 60;
}

async function api(req, res, url) {
  const m = url.pathname.match(/^\/api\/songs(?:\/([A-Za-z0-9_-]{1,40}))?\/?$/);
  if (!m) return json(res, 404, { error: 'Not found' });
  const id = m[1];
  if (req.method === 'GET' && !id) return json(res, 200, { songs: readSongs(), pinRequired: !!PIN });
  if (!['POST', 'PUT', 'DELETE'].includes(req.method)) return json(res, 405, { error: 'Method not allowed' });
  if (limited(req)) return json(res, 429, { error: 'Too many changes. Please try again later.' });
  if (!pinOk(req)) return json(res, 401, { error: 'Wrong family PIN.' });
  const list = readSongs();
  try {
    if (req.method === 'POST' && !id) {
      const data = clean(await readBody(req));
      const existing = data.base ? list.findIndex((s) => s.base === data.base) : -1;
      if (existing >= 0) { // only one family version per built-in song: update it
        list[existing] = Object.assign({}, list[existing], data, { updated: new Date().toISOString() });
        writeSongs(list);
        return json(res, 200, { song: list[existing] });
      }
      if (list.length >= MAX_SONGS) return json(res, 400, { error: 'The songbook is full.' });
      const song = Object.assign({ id: crypto.randomBytes(6).toString('hex') }, data, { created: new Date().toISOString() });
      list.push(song); writeSongs(list);
      return json(res, 201, { song });
    }
    const idx = list.findIndex((s) => s.id === id);
    if (idx < 0) return json(res, 404, { error: 'Song not found.' });
    if (req.method === 'PUT') {
      const data = clean(await readBody(req));
      if (list[idx].base && !data.base) data.base = list[idx].base;
      list[idx] = Object.assign({}, list[idx], data, { updated: new Date().toISOString() });
      writeSongs(list);
      return json(res, 200, { song: list[idx] });
    }
    if (req.method === 'DELETE') {
      const [gone] = list.splice(idx, 1); writeSongs(list);
      return json(res, 200, { deleted: gone.id });
    }
  } catch (e) {
    return json(res, 400, { error: e.message && e.message.length < 120 ? e.message : 'Bad request' });
  }
  return json(res, 405, { error: 'Method not allowed' });
}

function serveStatic(req, res, url) {
  if (!['GET', 'HEAD'].includes(req.method)) return send(res, 405, 'Method not allowed');
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch (e) { return send(res, 400, 'Bad request'); }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep)) return send(res, 403, 'Forbidden');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'Not found', { 'Content-Type': 'text/plain; charset=utf-8' });
    const ext = path.extname(file).toLowerCase();
    const cache = ext === '.woff2' || ext === '.png' ? 'public, max-age=2592000' : 'no-cache';
    res.writeHead(200, Object.assign({}, SECURITY_HEADERS, { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': cache }));
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/healthz') return json(res, 200, { ok: true });
  const apiAt = url.pathname.indexOf('/api/');
  if (apiAt >= 0) {
    url.pathname = url.pathname.slice(apiAt);
    api(req, res, url).catch(() => json(res, 500, { error: 'Server error' }));
    return;
  }
  serveStatic(req, res, url);
}).listen(PORT, () => {
  console.log(`Christmas Songbook running on http://localhost:${PORT}  (data: ${DB})`);
  if (!PIN) console.log('WARNING: SONGBOOK_PIN is not set, so anyone who can open the site can add or delete songs.');
});
