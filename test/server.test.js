'use strict';
const { test, before, after } = require('node:test'), assert = require('node:assert/strict');
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const PW = 'only-for-this-test-1', H = { 'X-Site': '1', 'Content-Type': 'application/json' };
let child, base, dir, cookie;
const call = (m, u, b, h = {}) => fetch(base + u, { method: m, headers: { ...H, ...h }, body: b === undefined ? undefined : typeof b === 'string' || b instanceof Uint8Array ? b : JSON.stringify(b) });
before(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-'));
  child = spawn(process.execPath, ['server.js'], { cwd: path.join(__dirname, '..'), env: { ...process.env, PORT: '0', DATA_DIR: dir, ADMIN_PASSWORD: PW } });
  base = await new Promise(ok => child.stdout.on('data', d => ok(/http:\/\/localhost:\d+/.exec(d)[0])));
});
after(() => { child.kill(); fs.rmSync(dir, { recursive: true }); });

test('site opens, private files do not', async () => {
  assert.equal((await fetch(base + '/')).status, 200);
  for (const u of ['/server.js', '/..%2fserver.js', '/%2e%2e/package.json', '/uploads/..%2fauth.json', '/data/auth.json']) assert.equal((await fetch(base + u)).status, 404, u);
});
test('closed without a password', async () => {
  for (const [m, u] of [['PUT', '/api/content'], ['POST', '/api/upload'], ['GET', '/api/leads'], ['POST', '/api/leads'], ['POST', '/api/password']]) assert.equal((await call(m, u, m === 'GET' ? undefined : {})).status, 401, u);
  assert.equal((await call('POST', '/api/login', { password: 'wrong' })).status, 401);
  assert.equal((await fetch(base + '/api/login', { method: 'POST', body: '{}' })).status, 403);
});
test('login, save, conflict', async () => {
  const r = await call('POST', '/api/login', { password: PW });
  assert.equal(r.status, 200); assert.match(r.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/);
  cookie = { Cookie: r.headers.get('set-cookie').split(';')[0] };
  const c = await (await fetch(base + '/api/content')).json(); c.works[0].price = 777;
  assert.equal((await call('PUT', '/api/content', c, cookie)).status, 200);
  assert.equal((await (await fetch(base + '/api/content')).json()).works[0].price, 777);
  assert.equal((await call('PUT', '/api/content', c, cookie)).status, 409);
  assert.equal((await call('PUT', '/api/content', { works: 1 }, cookie)).status, 400);
  c.version = 2; c.works[0].photo = 'javascript:alert(1)';
  assert.equal((await call('PUT', '/api/content', c, cookie)).status, 400);
});
test('design is chosen in the panel', async () => {
  const c = await (await fetch(base + '/api/content')).json();
  for (const [t, mark] of [['light', 'class="gate"'], ['dark', 'dark.css'], ['red', 'red.css']]) {
    c.theme = t; const r = await (await call('PUT', '/api/content', c, cookie)).json(); c.version = r.version;
    assert.ok((await (await fetch(base + '/')).text()).includes(mark), t);
  }
});
test('uploads accept photos only', async () => {
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
  const { src } = await (await call('POST', '/api/upload', jpg, cookie)).json();
  const f = await fetch(base + '/' + src); assert.equal(f.headers.get('content-type'), 'image/jpeg'); assert.equal((await f.arrayBuffer()).byteLength, 7);
  assert.equal((await call('POST', '/api/upload', '<svg onload=alert(1)>', cookie)).status, 415);
});
test('requests', async () => {
  assert.equal((await call('POST', '/api/lead', { name: 'Анна', phone: '123' })).status, 400);
  assert.equal((await call('POST', '/api/lead', { name: 'Анна', phone: '+7 000 000-00-00', work: 'Плитка' })).status, 200);
  await call('POST', '/api/lead', { name: 'bot', phone: '+7 000 000-00-00', site: 'x' });
  let l = await (await call('GET', '/api/leads', undefined, cookie)).json(); assert.equal(l.length, 1);
  l = await (await call('POST', '/api/leads', { id: l[0].id, state: 'done' }, cookie)).json(); assert.equal(l[0].state, 'done');
  l = await (await call('POST', '/api/leads', { id: l[0].id, state: 'delete' }, cookie)).json(); assert.equal(l.length, 0);
});
test('password change signs out others; guessing is limited', async () => {
  const other = { Cookie: (await call('POST', '/api/login', { password: PW })).headers.get('set-cookie').split(';')[0] };
  assert.equal((await call('POST', '/api/password', { old: 'no', next: 'another-long-pass' }, cookie)).status, 403);
  assert.equal((await call('POST', '/api/password', { old: PW, next: 'another-long-pass' }, cookie)).status, 200);
  assert.equal((await call('GET', '/api/leads', undefined, other)).status, 401);
  assert.equal((await call('GET', '/api/leads', undefined, cookie)).status, 200);
  let s; for (let i = 0; i < 9; i++) s = (await call('POST', '/api/login', { password: 'x' })).status;
  assert.equal(s, 429);
});
