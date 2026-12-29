'use strict';
/* Site server. No dependencies: Node 20 or newer.
   ADMIN_PASSWORD  first password for /admin.html (12+ characters); later changed in the admin
   PORT            default 3000        DATA_DIR  default ./data
   TG_TOKEN, TG_CHAT  optional: new requests are also sent to Telegram
   SECURE=1        behind HTTPS: marks the session cookie Secure
   TRUST_PROXY=1   behind a reverse proxy: take the visitor address from X-Forwarded-For */
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const env = process.env, PUB = path.join(__dirname, 'public'), DATA = path.resolve(env.DATA_DIR || path.join(__dirname, 'data'));
const UP = path.join(DATA, 'uploads');
fs.mkdirSync(UP, { recursive: true });
const file = n => path.join(DATA, n);
const read = (n, d) => { try { return JSON.parse(fs.readFileSync(file(n), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return d; throw e; } };
const write = (n, v) => { const t = file(n + '.tmp'); fs.writeFileSync(t, JSON.stringify(v, null, 1), { mode: 0o600 }); fs.renameSync(t, file(n)); };

const hash = (p, salt = crypto.randomBytes(16).toString('hex')) => new Promise((ok, no) => crypto.scrypt(p, salt, 64, (e, k) => e ? no(e) : ok(salt + ':' + k.toString('hex'))));
const same = async (p, h) => crypto.timingSafeEqual(Buffer.from(await hash(p, h.split(':')[0])), Buffer.from(h));
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const DAY = 864e5, LIFE = 14 * DAY;
let auth = read('auth.json', null), sessions = read('sessions.json', {});

const hits = new Map(); // simple per-address limits
const limited = (key, max, ms) => {
  const now = Date.now(), a = (hits.get(key) || []).filter(t => now - t < ms);
  a.push(now); hits.set(key, a);
  return a.length > max;
};
setInterval(() => { const now = Date.now(); for (const [k, a] of hits) if (now - a[a.length - 1] > DAY / 24) hits.delete(k); }, 6e5).unref();

const fail = (code, msg) => Object.assign(new Error(msg), { code });
const body = (req, max) => new Promise((ok, no) => {
  const parts = []; let n = 0;
  req.on('data', c => { n += c.length; if (n > max) { no(fail(413, 'Слишком большой файл')); req.pause(); } else parts.push(c); });
  req.on('end', () => ok(Buffer.concat(parts))); req.on('error', no);
});
const json = async (req, max = 2e6) => { try { return JSON.parse(await body(req, max)); } catch (e) { throw e.code ? e : fail(400, 'Неверный запрос'); } };
const send = (res, code, v, head = {}) => { const b = JSON.stringify(v); res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...head }); res.end(b); };
const token = req => (/(?:^|; )sid=([a-f0-9]{64})/.exec(req.headers.cookie || '') || [])[1];
const signed = req => { const t = token(req); return !!t && sessions[sha(t)] > Date.now(); };
const cookie = (v, age) => `sid=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${env.SECURE ? '; Secure' : ''}`;
const ip = req => env.TRUST_PROXY ? String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() || req.socket.remoteAddress : req.socket.remoteAddress;

const base = () => JSON.parse(fs.readFileSync(path.join(PUB, 'content.default.json'), 'utf8'));
// older saved data gets the parts added since
const content = () => { const d = base(), c = read('content.json', null); return c ? { ...d, ...c, heads: { ...d.heads, ...c.heads }, show: { ...d.show, ...c.show }, site: { ...d.site, ...c.site }, home: { ...d.home, ...c.home, about: { ...d.home.about, ...c.home?.about } } } : d; };
const LISTS = ['cats', 'works', 'objects', 'steps', 'faq', 'reviews'];
const valid = c => c && typeof c === 'object' && ['site', 'show', 'calc', 'home'].every(k => c[k] && typeof c[k] === 'object') && LISTS.every(k => Array.isArray(c[k]) && c[k].length <= 500);
const safeSrc = s => typeof s === 'string' && (s === '' || /^(assets\/img|uploads)\/[\w.-]+$/.test(s));
const photos = c => [...c.works.map(w => w.photo), ...c.steps.map(s => s.photo), ...(c.compare ? [c.compare.before, c.compare.after] : []), ...(c.home.about ? [c.home.about.photo] : []), ...(c.home.combo || []).map(x => x.photo), ...c.objects.flatMap(o => o.photos.map(p => p.src))];
const kind = b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'jpg' : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'webp' : b.toString('latin1', 1, 4) === 'PNG' ? 'png' : null;

const notify = l => {
  if (!env.TG_TOKEN || !env.TG_CHAT) return;
  fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: env.TG_CHAT, text: `Новая заявка\n${l.name}\n${l.phone}\n${l.work}\n${l.calc}`.trim() }) })
    .then(r => { if (!r.ok) console.error('Telegram answered', r.status); }).catch(e => console.error('Telegram:', e.message));
};

const open = {
  'GET /api/content': (req, res) => send(res, 200, content()),
  'GET /api/me': (req, res) => send(res, 200, { ok: signed(req) }),
  'POST /api/lead': async (req, res) => {
    if (limited('lead' + ip(req), 5, 36e5)) throw fail(429, 'Слишком много заявок. Позвоните нам, пожалуйста.');
    const b = await json(req, 2e4), s = (v, n) => String(v ?? '').trim().slice(0, n);
    if (b.site) return send(res, 200, { ok: true }); // hidden field: only robots fill it
    const l = { id: crypto.randomUUID(), at: new Date().toISOString(), name: s(b.name, 80), phone: s(b.phone, 40), work: s(b.work, 120), calc: s(b.calc, 600), state: 'new' };
    if (!l.name || l.phone.replace(/\D/g, '').length < 10) throw fail(400, 'Укажите имя и телефон');
    const all = read('leads.json', []); all.unshift(l); write('leads.json', all.slice(0, 5000));
    notify(l); send(res, 200, { ok: true });
  },
  'POST /api/login': async (req, res) => {
    if (limited('login' + ip(req), 8, 9e5)) throw fail(429, 'Слишком много попыток. Подождите 15 минут.');
    const { password } = await json(req, 2e3);
    if (typeof password !== 'string' || !await same(password, auth.hash)) throw fail(401, 'Неверный пароль');
    const t = crypto.randomBytes(32).toString('hex'), now = Date.now();
    for (const k in sessions) if (sessions[k] < now) delete sessions[k];
    sessions[sha(t)] = now + LIFE; write('sessions.json', sessions);
    send(res, 200, { ok: true }, { 'Set-Cookie': cookie(t, LIFE / 1000) });
  },
};
const closed = {
  'POST /api/logout': (req, res) => { delete sessions[sha(token(req))]; write('sessions.json', sessions); send(res, 200, { ok: true }, { 'Set-Cookie': cookie('', 0) }); },
  'PUT /api/content': async (req, res) => {
    const c = await json(req), now = content();
    if (!valid(c)) throw fail(400, 'Данные повреждены, изменения не сохранены');
    if (!photos(c).every(safeSrc)) throw fail(400, 'Неверный адрес фотографии');
    if (c.version !== now.version) throw fail(409, 'Сайт уже изменили в другом окне. Обновите страницу.');
    c.version = now.version + 1;
    if (fs.existsSync(file('content.json'))) fs.copyFileSync(file('content.json'), file('content.backup.json'));
    write('content.json', c);
    send(res, 200, { ok: true, version: c.version });
  },
  'POST /api/upload': async (req, res) => {
    const b = await body(req, 10e6), k = kind(b);
    if (!k) throw fail(415, 'Подойдут фотографии JPG, PNG или WebP');
    const n = crypto.randomUUID() + '.' + k;
    await fs.promises.writeFile(path.join(UP, n), b);
    send(res, 200, { src: 'uploads/' + n });
  },
  'GET /api/leads': (req, res) => send(res, 200, read('leads.json', [])),
  'POST /api/leads': async (req, res) => {
    const { id, state } = await json(req, 2e3); let all = read('leads.json', []);
    if (state === 'delete') all = all.filter(l => l.id !== id);
    else if (['new', 'work', 'done'].includes(state)) all.forEach(l => { if (l.id === id) l.state = state; });
    else throw fail(400, 'Неизвестный статус');
    write('leads.json', all); send(res, 200, all);
  },
  'POST /api/password': async (req, res) => {
    const { old, next } = await json(req, 2e3);
    if (limited('pass' + ip(req), 8, 9e5)) throw fail(429, 'Слишком много попыток. Подождите 15 минут.');
    if (typeof old !== 'string' || !await same(old, auth.hash)) throw fail(403, 'Текущий пароль неверный');
    if (typeof next !== 'string' || next.length < 12 || next.length > 200) throw fail(400, 'Новый пароль: не меньше 12 символов');
    auth = { hash: await hash(next) }; write('auth.json', auth);
    const me = sha(token(req)); sessions = { [me]: sessions[me] }; write('sessions.json', sessions); // sign out everyone else
    send(res, 200, { ok: true });
  },
};

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const serve = (req, res, url) => {
  let p; try { p = decodeURIComponent(url); } catch { throw fail(400, 'Неверный адрес'); }
  if (p === '/') p = ({ dark: '/dark.html', red: '/red.html' })[content().theme] || '/index.html';
  if (p === '/admin') { res.writeHead(302, { Location: '/admin.html' }); return res.end(); }
  const up = p.startsWith('/uploads/'), root = up ? UP : PUB, f = path.join(root, up ? p.slice(9) : p);
  if (p.includes('\0') || !f.startsWith(root + path.sep)) throw fail(404, 'Не найдено');
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) return send(res, 404, { error: 'Не найдено' });
    const tag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
    const head = { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', ETag: tag, 'Cache-Control': up ? 'public, max-age=31536000, immutable' : /\.(webp|woff2|jpg)$/.test(f) ? 'public, max-age=86400' : 'no-cache' };
    if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); return res.end(); }
    res.writeHead(200, { ...head, 'Content-Length': st.size });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(f).on('error', () => res.destroy()).pipe(res);
  });
};

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('X-Frame-Options', 'DENY'); res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
  try {
    const url = req.url.split('?')[0], key = req.method + ' ' + url;
    if (url.startsWith('/api/')) {
      if (req.method !== 'GET' && req.headers['x-site'] !== '1') throw fail(403, 'Запрос отклонён'); // cannot be set by another site's form
      if (open[key]) return await open[key](req, res);
      if (!closed[key]) throw fail(404, 'Не найдено');
      if (!signed(req)) throw fail(401, 'Войдите в панель');
      return await closed[key](req, res);
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') throw fail(405, 'Метод не поддерживается');
    serve(req, res, url);
  } catch (e) {
    if (!Number.isInteger(e.code)) console.error(e);
    if (!res.headersSent) send(res, Number.isInteger(e.code) ? e.code : 500, { error: Number.isInteger(e.code) ? e.message : 'Ошибка сервера' }, e.code === 413 ? { Connection: 'close' } : {});
  }
});

(async () => {
  if (!auth) {
    if (!env.ADMIN_PASSWORD || env.ADMIN_PASSWORD.length < 12) { console.error('Set ADMIN_PASSWORD (12 characters or more) for the first start.'); process.exit(1); }
    auth = { hash: await hash(env.ADMIN_PASSWORD) }; write('auth.json', auth);
  }
  server.listen(env.PORT || 3000, () => console.log('Site: http://localhost:' + server.address().port + '  Admin: /admin.html'));
})();
