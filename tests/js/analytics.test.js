// Google Analytics: каждая страница сайта подключает assets/js/analytics.js (через boot.js или напрямую),
// а сам счётчик не включается вне сайта курса. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const SKIP = new Set(['node_modules', '.git', 'claude-server', 'android']);
function pages(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) pages(p, out);
    else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

test('аналитика: boot.js её грузит, каждая страница подключает boot.js или analytics.js по верному пути', () => {
  assert.match(fs.readFileSync(path.join(ROOT, 'assets/js/boot.js'), 'utf8'), /assets\/js\/analytics\.js/);
  const list = pages(ROOT);
  assert.ok(list.length > 50);
  for (const f of list) {
    const html = fs.readFileSync(f, 'utf8');
    const m = /<script src="([^"]*)(boot|analytics)\.js"/.exec(html);
    assert.ok(m, 'нет аналитики: ' + path.relative(ROOT, f));
    const target = path.resolve(path.dirname(f), m[1] + m[2] + '.js');
    assert.ok(fs.existsSync(target), 'неверный путь в ' + path.relative(ROOT, f));
  }
});

function run(env) {
  const appended = [];
  const ctx = {
    location: { protocol: 'https:', hostname: 'math.javharbek.uz', search: '', ...env.location },
    navigator: { ...env.navigator },
    localStorage: { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = v; }, removeItem(k) { delete this._[k]; } },
    document: { createElement: () => ({}), head: { appendChild: (s) => appended.push(s) } },
    Date,
  };
  ctx.window = ctx;
  let src = fs.readFileSync(path.join(ROOT, 'assets/js/analytics.js'), 'utf8');
  src = src.replace(/var GA_ID = '[^']*';/, "var GA_ID = '" + (env.id || '') + "';");
  vm.runInNewContext(src, ctx);
  return { appended, ctx };
}

test('аналитика: включается только на сайте курса и без отказа посетителя', () => {
  const ID = 'G-TEST123';
  assert.equal(run({ id: ID }).appended.length, 1, 'сайт курса');
  assert.equal(run({ id: ID, location: { hostname: 'jakharbek.github.io' } }).appended.length, 1);
  assert.equal(run({}).appended.length, 0, 'без идентификатора');
  assert.equal(run({ id: ID, location: { protocol: 'http:', hostname: '127.0.0.1' } }).appended.length, 0, 'локально');
  assert.equal(run({ id: ID, location: { protocol: 'file:', hostname: '' } }).appended.length, 0, 'с диска');
  assert.equal(run({ id: ID, navigator: { doNotTrack: '1' } }).appended.length, 0, 'Do Not Track');
  assert.equal(run({ id: ID, navigator: { globalPrivacyControl: true } }).appended.length, 0, 'GPC');
  assert.equal(run({ id: ID, navigator: { webdriver: true } }).appended.length, 0, 'автотесты');
  assert.equal(run({ id: ID, location: { search: '?analytics=off' } }).appended.length, 0, 'отказ');
  const { appended, ctx } = run({ id: ID });
  assert.equal(appended[0].src, 'https://www.googletagmanager.com/gtag/js?id=' + ID);
  const cmds = ctx.dataLayer.map((a) => Array.from(a));
  assert.deepEqual(cmds[0].slice(0, 2), ['consent', 'default']);
  assert.equal(cmds[0][2].ad_storage, 'denied');
  const cfg = cmds.find((c) => c[0] === 'config');
  assert.equal(cfg[1], ID);
  assert.equal(cfg[2].allow_google_signals, false);
});
