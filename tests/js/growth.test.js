// Урок «Рост функции» (articles/growth, critical-points, loss-landscape): ядро MC.growth против численных проверок,
// каждое расчётное число текста на трёх языках, тренировка «Назовите точку», озвучка: реплики, файлы, длительности,
// субтитры. node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['core.js', 'course.js', 'voice.js']) require(path.join(ROOT, 'assets', 'js', f));
require(path.join(ROOT, 'articles', 'growth', 'core.js'));
const MC = globalThis.MC;
const G = MC.growth;
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const LANGS = ['ru', 'en', 'uz'];
const PARTS = ['growth', 'critical-points', 'loss-landscape'];
const page = (id, L) => read((L === 'ru' ? '' : L + '/') + 'articles/' + id + '/index.html');
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, (m || '') + ' ' + a + ' ≠ ' + b);
const diff = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h);

/** Число v с k знаками стоит в тексте части на каждом языке, записанное по его правилам. */
function inText(id, list) {
  for (const L of LANGS) {
    const html = page(id, L);
    for (const [v, k] of list) {
      const s = Math.abs(v).toFixed(k).replace('.', L === 'en' ? '.' : '{,}');
      assert.ok(html.includes(s), id + ' ' + L + ': в тексте нет ' + s);
    }
  }
}

test('функции рисунков: производные совпадают с разностными', () => {
  for (const [id, fn] of Object.entries(G.FN)) {
    for (let k = 1; k < fn.d.length; k++) {
      for (let i = 0; i <= 12; i++) {
        const x = fn.x[0] + ((fn.x[1] - fn.x[0]) * i) / 12;
        near(fn.d[k](x), diff(fn.d[k - 1], x), 1e-5 * (1 + Math.abs(fn.d[k](x))), id + ' производная ' + k + ' в ' + x);
      }
    }
  }
  for (const [id, F] of Object.entries(G.FXY)) {
    for (const [x, y] of [[0.3, -1.2], [2, 1], [-1.4, 0.7]]) {
      const g = F.g(x, y);
      near(g[0], diff((t) => F.f(t, y), x), 1e-6, id + ' f_x');
      near(g[1], diff((t) => F.f(x, t), y), 1e-6, id + ' f_y');
      for (const a of [0, 1.1, 2.5, 4]) near(G.dirDer(g, a), diff((t) => F.f(x + t * Math.cos(a), y + t * Math.sin(a)), 0), 1e-6, id + ' по направлению');
    }
  }
  for (const [u, v] of [[0.4, -1], [1.5, 0.2]]) {
    near(G.NET.g(u, v)[0], diff((t) => G.NET.f(t, v), u), 1e-8);
    near(G.NET.g(u, v)[1], diff((t) => G.NET.f(u, t), v), 1e-8);
    const h = G.NET.h(u, v);
    near(h[0], diff((t) => G.NET.g(t, v)[0], u), 1e-8);
    near(h[1], diff((t) => G.NET.g(u, t)[0], v), 1e-8);
    near(h[2], diff((t) => G.NET.g(u, t)[1], v), 1e-8);
  }
});

test('атлас: вид точки, односторонние наклоны и вторая производная — как у самой функции', () => {
  assert.equal(Object.keys(G.ATLAS).length, 13);
  for (const [id, a] of Object.entries(G.ATLAS)) {
    if (id !== 'edge' && id !== 'wild') for (const d of [1e-2, 1e-3]) assert.equal(G.near(a.f, 0, d).kind, a.kind, id + ' при δ = ' + d);
    const h = 1e-6;
    for (const [side, v] of [[-1, a.l], [1, a.r]]) {
      const q = (a.f(side * h) - a.f(0)) / (side * h);
      if (v === null) assert.ok(!Number.isFinite(q) || Math.abs(q) > 1e5, id + ': наклона быть не должно, ' + q);
      else if (!Number.isFinite(v)) assert.ok(Math.sign(q) === Math.sign(v) && Math.abs(q) > 100, id + ': вертикальный наклон, ' + q);
      else near(q, v, 1e-4, id + ' наклон');
    }
    if (a.s !== null) near((a.f(1e-3) - 2 * a.f(0) + a.f(-1e-3)) / 1e-6, a.s, 1e-3, id + ' вторая производная');
  }
  assert.equal(G.byOrder(G.FN.quart, 0).k, 4);
  assert.equal(G.byOrder(G.FN.quart, 0).kind, 'min');
  assert.equal(G.byOrder(G.FN.cube, 0).k, 3);
  assert.equal(G.byOrder(G.FN.cos, 0).kind, 'max');
});

test('тренировка: верный ответ всегда подтверждают соседи точки', () => {
  const seen = new Set();
  for (let s = 1; s <= 3000; s++) {
    const q = G.question(G.rng(s));
    const n = G.near(q.f, q.x, 0.02);
    seen.add(q.kind);
    if (q.kind === 'flat') {
      assert.ok(q.smooth && Math.abs(diff(q.f, q.x)) < 1e-5 && (n.kind === 'right' || n.kind === 'left' || n.kind === 'flat'), q.id + ': горизонтальный перегиб');
    } else assert.equal(n.kind, q.kind, q.id + ' в ' + q.x);
    if (q.slope !== null) near(q.slope, diff(q.f, q.x), 1e-5, q.id + ' наклон');
    assert.ok(q.x > q.xr[0] && q.x < q.xr[1], q.id + ': точка в кадре');
  }
  assert.deepEqual([...seen].sort(), ['flat', 'left', 'max', 'min', 'right']);
});

test('часть 1: числа текста', () => {
  const sq = (x) => x * x;
  const L = (w) => (w - 2) ** 2 + 1;
  const d = (h) => sq(-3 + h) - 9;
  near(d(0.1) / 0.1, -5.9, 1e-9);
  near(d(-0.1) / -0.1, -6.1, 1e-9);
  near(L(1.2), 1.64, 1e-12);
  near(L(3.6), 3.56, 1e-12);
  assert.deepEqual([-2, 0, 2].map(G.FN.cub.d[1]), [9, -3, 9]);
  inText('growth', [[sq(-2.9), 2], [sq(-3.1), 2], [d(0.1), 2], [d(-0.1), 2], [sq(-2.999), 6], [d(0.001), 6], [L(1.2), 2], [L(3.6), 2], [L(4) - L(3.6), 2],
    [Math.exp(1), 3], [Math.log(5), 3], [Math.log(10), 3], [Math.log(20), 3], [Math.exp(5), 1], [Math.exp(20) / 1e8, 2],
    [G.sig(-5), 4], [G.sig(-5) - 1, 4], [G.sig(3), 4], [G.sig(3) - 1, 4], [1.9 * 1.9 - 6 * 1.9 + 5, 2]]);
  assert.equal(Math.round(Math.exp(10)), 22026);
  // разрывная производная: в точках 1/(2πn) наклон −1, хотя в нуле он 1
  const f = (x) => (x ? x + 2 * x * x * Math.sin(1 / x) : 0);
  near(diff(f, 1 / (2 * Math.PI * 3), 1e-7), -1, 1e-4);
  near((f(1e-6) - f(0)) / 1e-6, 1, 1e-5);
});

test('часть 2: числа текста', () => {
  const E = G.extremes(G.FN.cub, -2, 3, [-1, 1]);
  assert.deepEqual([E.hi, E.lo, E.argHi.length, E.argLo.length], [18, -2, 1, 2]);
  assert.equal(G.extremes(G.FN.cub, -2, 3, [-1, 1], true).hasHi, false);
  assert.equal(G.extremes(G.FN.cub, -2, 3, [-1, 1], true).hasLo, true);
  assert.equal(G.FN.cub.d[0](-3), -18);
  const g = (m) => Math.abs(m - 1) + Math.abs(m - 2) + Math.abs(m - 6);
  assert.deepEqual([g(2), g(3)], [5, 6]);
  for (let m = -3; m < 9; m += 0.01) assert.ok(g(m) >= 5 - 1e-9);
  const c = (x) => x ** 3 - 6 * x * x + 9 * x;
  assert.deepEqual([c(1), c(3)], [4, 0]);
  for (const q of [0.1, 0.35, 0.8]) {
    const H = (p) => -q * Math.log(p) - (1 - q) * Math.log(1 - p);
    for (const p of [0.05, 0.3, 0.9]) near((p - q) / (p * (1 - p)), diff(H, p), 1e-5);
  }
  inText('critical-points', [[G.FN.sig.d[1](0), 2], [G.FN.sig.d[1](4), 4], [G.FN.bce.d[0](5), 4], [G.FN.bce.d[0](10), 6]]);
});

test('часть 3: градиент, собственные значения, спуск от седла и случайные матрицы', () => {
  const g = G.FXY.ravine.g(2, 1);
  assert.deepEqual(g, [2, 4]);
  inText('loss-landscape', [[Math.hypot(...g), 2], [14 / 3, 2], [1.1 ** 24, 1]]);
  const kinds = [[2, 3, 2, 'saddle', -1, 5], [0, -1, 0, 'saddle', -1, 1], [6, 0, 2, 'min', 2, 6], [-6, 0, 2, 'saddle', -6, 2], [0, -4, 0, 'saddle', -4, 4], [12, -4, 12, 'min', 8, 16], [2, 2, 2, 'degenerate', 0, 4], [2, 0, 0, 'degenerate', 0, 2]];
  for (const [a, b, c, k, l1, l2] of kinds) {
    const e = G.eig(a, b, c);
    near(e.l1, l1, 1e-12);
    near(e.l2, l2, 1e-12);
    assert.equal(G.hessKind(e.l1, e.l2), k);
    for (const [l, v] of [[e.l1, e.v1], [e.l2, e.v2]]) { near(a * v[0] + b * v[1], l * v[0], 1e-9); near(b * v[0] + c * v[1], l * v[1], 1e-9); }
  }
  // таблица шагов: старт (s; s), η = 0,1
  const rows = [0.1, 0.01, 0.001].map((s) => { const p = G.descend(s, s, 0.1, 400); return [G.stepsTo(p, 0.4), G.stepsTo(p, 0.01)]; });
  assert.deepEqual(rows, [[13, 33], [38, 57], [62, 81]]);
  for (const L of LANGS) for (const [a, b] of rows) assert.match(page('loss-landscape', L), new RegExp('<td>\\$' + a + '\\$</td>\\s*<td>\\$' + b + '\\$</td>'), L + ': шаги ' + a);
  assert.equal(G.stepsTo(G.descend(0, 0, 0.1, 400), 0.4), -1);
  assert.equal(G.stepsTo(G.descend(1, -1, 0.1, 400), 0.4), -1);
  assert.ok(G.stepsTo(G.descend(1, -1.01, 0.1, 400), 0.01) > 0);
  // вероятность, что все собственные значения случайной симметричной матрицы положительны: формула против опыта
  const r = G.rng(7);
  const norm = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const N = 200000;
  let two = 0;
  let three = 0;
  for (let i = 0; i < N; i++) {
    const [a, b, c, d, e, f] = [Math.SQRT2 * norm(), norm(), Math.SQRT2 * norm(), norm(), norm(), Math.SQRT2 * norm()];
    const m2 = a * c - b * b;
    if (a > 0 && m2 > 0) { two++; if (a * (c * f - e * e) - b * (b * f - e * d) + d * (b * e - c * d) > 0) three++; }
  }
  const p2 = (2 - Math.SQRT2) / 4;
  const p3 = 1 / 4 - Math.SQRT2 / (2 * Math.PI);
  near(two / N, p2, 0.004);
  near(three / N, p3, 0.002);
  inText('loss-landscape', [[p2, 3], [p3, 3]]);
});

test('рисунки: каждый виджет страниц есть в widgets.js', () => {
  const src = read('articles/growth/widgets.js');
  for (const id of PARTS) for (const m of page(id, 'ru').matchAll(/data-widget="([^"]+)"/g)) assert.ok(src.includes("MC.widget('" + m[1] + "'"), id + ': ' + m[1]);
});

test('озвучка: разделы, реплики рисунков, файлы, длительности и субтитры', async () => {
  const { loadNarration, outputs, sentences } = await import(require('url').pathToFileURL(path.join(ROOT, 'tools', 'presentation_subs.mjs')).href);
  const OK = {
    near: (s) => s.dl > 0 && Math.abs(s.x) <= 2.2,
    signs: (s) => G.FN[s.id] && Number.isFinite(s.x),
    map: (s) => G.FN[s.id],
    atlas: (s) => G.ATLAS[s.id] && s.z >= 0 && s.z <= 3,
    taylor: (s) => G.FN[s.id].d.length === 5,
    edge: (s) => s.a < s.b,
    dir: (s) => G.FXY[s.id] && s.phi >= 0 && s.phi < 360,
    hess: (s) => ['min', 'max', 'saddle', 'trap', 'valley'].includes(s.p),
    net: (s) => ['near', 'far', 'ridge', 'off'].includes(s.p),
  };
  for (const id of PARTS) {
    const dir = path.join(ROOT, 'articles', id);
    const n = loadNarration(dir);
    const html = page(id, 'ru');
    const figs = Array.from(html.matchAll(/data-widget="gp-([^"]+)"/g), (m) => m[1]);
    assert.equal(n.id, id);
    let last = -1;
    n.texts.ru.forEach((s, i) => {
      const w = id + ' ' + s.id;
      assert.equal(s.id, 'a' + String(i).padStart(2, '0'));
      const at = html.indexOf('<section id="' + s.s + '"');
      assert.ok(at >= last, w + ': раздел ' + s.s + ' есть и идёт по порядку');
      last = at;
      assert.ok(!/[\u0300-\u036f$\\]/.test(s.t), w + ': без ударений и формул');
      assert.equal(MC.voice.sentences(s.t).length, sentences(s.t).length);
      for (const [ph, set] of s.c) {
        assert.equal(s.t.split(ph).length, 2, w + ': фраза «' + ph + '» ровно один раз');
        for (const [f, st] of Object.entries(set)) assert.ok(figs.includes(f) && OK[f](st), w + ': рисунок ' + f + ' ' + JSON.stringify(st));
      }
    });
    for (const tr of n.tracks) {
      assert.equal(tr.d.length, n.texts[tr.lang].length, id + ': длительности');
      n.texts[tr.lang].forEach((s, i) => {
        const f = path.join(dir, tr.dir, s.id + '.mp3');
        assert.ok(fs.existsSync(f), 'нет ' + f);
        const b = fs.readFileSync(f);
        const tag = b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0;
        near((b.length - tag) / 16000, tr.d[i], 0.3, id + ' ' + s.id + ': длительность (mp3 128 кбит/с)');
        const rate = s.t.length / tr.d[i];
        assert.ok(rate > 11 && rate < 18, id + ' ' + s.id + ': темп речи ' + rate.toFixed(1) + ' знака в секунду');
      });
    }
    for (const [name, text] of Object.entries(outputs(dir))) assert.equal(read('articles/' + id + '/subtitles/' + name), text, id + ': subtitles/' + name + ' — запустите node tools/presentation_subs.mjs');
  }
});
