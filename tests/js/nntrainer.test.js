// Тесты тренажёра «Нейронная сеть» (trainers/neural-net, архитектура Dense): движок против численной производной,
// встроенный набор на трёх языках (решается эталоном и записью через имена в обоих режимах, потери падают),
// пример со скриншотов (курс валюты), типичные ошибки, лист «Полная расшифровка» и рисунок сети, задачи от ИИ,
// «Своя сеть», программа курса и страницы трёх языков; общий интерфейс app.js настраивается через MC.trainerConf.
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/backprop/bp.js', 'trainers/neural-net/mathbase.js', 'trainers/neural-net/dense.js', 'trainers/neural-net/bank.js', 'trainers/neural-net/nn.js', 'trainers/neural-net/inspect.js']) require(path.join(ROOT, f));
const MC = globalThis.MC;
const G = MC.nnTrainer._pure;
const A = MC.nnArch.dense;
const LANGS = ['ru', 'en', 'uz'];
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const typed = (x) => {
  const s = String(x);
  if (!/e/i.test(s)) return s;
  const [m, e] = s.split(/e/i);
  return m + '*10^(' + Number(e) + ')';
};
const bank = (key, L = 'ru') => {
  const p = G.bankProblems(L).find((x) => x.key === key);
  assert.ok(p, 'нет задачи ' + key);
  return Object.assign({}, p, { st: null });
};
function solveAll(p, mode = 'guided', L = 'ru', how = 'num') {
  p.st = { in: {}, ok: {}, h: {}, w: 0 };
  for (const s of G.plan(p, mode, L)) {
    const a = {};
    for (const f of s.fields) {
      const e = how === 'expr' ? G.exprFor(p, s.key, f.key, mode) : null;
      a[f.key] = e && e.src ? e.src : typed(f.value);
    }
    Object.assign(p.st.in, a);
    const r = G.check(p, s.key, a, L, mode, p.st);
    assert.ok(r.ok, p.key + ' ' + mode + ' ' + how + ' ' + s.key + ' (' + L + '): ' + JSON.stringify(r.fields));
    p.st.ok[s.key] = 1;
  }
}

test('движок: градиенты dW и db совпадают с центральной разностью у всех задач набора', () => {
  for (const p of G.bankProblems('ru')) {
    const s = p.dense;
    const r = A.run(s, 0)[0];
    const Lf = (W, b) => {
      const f = A.forward({ W, b, acts: s.acts }, s.x);
      return A.lossOf(s.loss, f.a[f.a.length - 1], s.y);
    };
    const h = 1e-6;
    s.W.forEach((M, l) => M.forEach((row, i) => row.forEach((_, j) => {
      const Wp = JSON.parse(JSON.stringify(s.W));
      const Wm = JSON.parse(JSON.stringify(s.W));
      Wp[l][i][j] += h;
      Wm[l][i][j] -= h;
      const num = (Lf(Wp, s.b) - Lf(Wm, s.b)) / (2 * h);
      const g = r.bw.dW[l][i][j];
      assert.ok(Math.abs(num - g) <= 1e-5 * Math.max(1, Math.abs(g)), p.key + ' dW' + (l + 1) + (i + 1) + (j + 1) + ': ' + g + ' / ' + num);
    })));
    s.b.forEach((v, l) => v.forEach((_, i) => {
      const bp = JSON.parse(JSON.stringify(s.b));
      const bm = JSON.parse(JSON.stringify(s.b));
      bp[l][i] += h;
      bm[l][i] -= h;
      const num = (Lf(s.W, bp) - Lf(s.W, bm)) / (2 * h);
      assert.ok(Math.abs(num - r.bw.db[l][i]) <= 1e-5 * Math.max(1, Math.abs(num)), p.key + ' db');
    }));
  }
});

test('набор: 15 задач трёх уровней на трёх языках, решаются эталоном и через имена в обоих режимах, потери падают', () => {
  assert.equal(MC.nnBank.length, 15);
  for (const L of LANGS) {
    const ps = G.bankProblems(L);
    assert.equal(ps.length, 15, L);
    assert.deepEqual([...new Set(ps.map((p) => p.level))].sort(), [1, 2, 3]);
    for (const p0 of ps) {
      assert.ok(p0.title && p0.story && p0.idea, p0.key);
      if (L !== 'ru') assert.doesNotMatch(p0.title + p0.story + p0.idea, /[а-яё]/i, p0.key + ' ' + L);
      for (const mode of ['guided', 'free']) for (const how of L === 'ru' ? ['num', 'expr'] : ['num']) solveAll(Object.assign({}, p0), mode, L, how);
      const it = A.run(p0.dense, p0.dense.steps + 1);
      for (let t = 0; t < p0.dense.steps; t++) assert.ok(it[t + 1].L < it[t].L, p0.key + ': потери растут на шаге ' + t);
    }
  }
});

test('пример со скриншотов: сеть 2–2–1, курс за два дня, η = 2·10⁻⁹', () => {
  const p = bank('nn-lin-211-rate');
  const [r, r2] = A.run(p.dense, 1);
  const near = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) <= e, a + ' ≠ ' + b);
  near(r.fw.z[1][0], 2411.747);
  near(r.fw.z[1][1], 12087.768);
  near(r.fw.a[2][0], -4355.6111);
  near(r.fw.a[2][0] - p.dense.y[0], -16477.0111);
  near(r2.net.W[0][0][0], 0.7788, 1e-4);
  near(r2.net.W[1][0][0], 0.7795, 1e-4);
  near(r2.fw.a[2][0] - p.dense.y[0], -5721.103, 1e-2);
  assert.ok(r.L / r2.L > 8.2 && r.L / r2.L < 8.4);
});

test('типичные ошибки: забытый сдвиг и шаг по градиенту узнаются', () => {
  const p = G.bankProblems('ru').map((q) => Object.assign({}, q, { st: null })).find((q) => q.dense.b[0][0] !== 0 && q.dense.sizes[0] === 2 && Math.abs(q.dense.b[0][0]) >= 0.1);
  assert.ok(p);
  p.st = { in: {}, ok: {}, h: {}, w: 0 };
  const pl = G.plan(p, 'guided', 'ru');
  const f1 = pl[0];
  const a = {};
  for (const f of f1.fields) a[f.key] = typed(f.value);
  const zk = f1.fields[0].key;
  a[zk] = (f1.fields[0].value - p.dense.b[0][0]).toFixed(4);
  const r = G.check(p, f1.key, a, 'ru', 'guided', p.st).fields[zk];
  assert.ok(!['correct', 'approx'].includes(r.status), p.key + ': ' + JSON.stringify(r));
  assert.ok(r.msg && r.msg.length > 10);
  // шаг по градиенту, а не против него: w + η·g
  for (const s of pl) {
    if (s.key.startsWith('u')) break;
    for (const f of s.fields) p.st.in[f.key] = typed(f.value);
    p.st.ok[s.key] = 1;
  }
  const u = pl.find((s) => s.key.startsWith('u'));
  const b2 = {};
  for (const f of u.fields) b2[f.key] = typed(f.value);
  const k = u.fields[0].key;
  const D = G.data(p);
  const w0 = D.given.find((g) => g.name === k.replace(/_1$/, '')).value;
  b2[k] = String(w0 + (w0 - u.fields[0].value));
  const r2 = G.check(p, u.key, b2, 'ru', 'guided', p.st).fields[k];
  assert.ok(!['correct', 'approx'].includes(r2.status), JSON.stringify(r2));
});

test('лист «Полная расшифровка»: блоки A–E, у каждого пункта формулы и шаги ленты; рисунок для всех фаз', () => {
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = Object.assign({}, p0, { st: null });
    G.stOf(p);
    const keys = new Set(G.plan(p, 'guided', L).map((s) => s.key));
    for (let t = 0; t < Math.max(1, G.updatesOf(p)); t++) {
      const sh = A.sheet(p, L, t, G.KIT);
      assert.deepEqual(sh.blocks.map((b) => b.key), ['A', 'B', 'C', 'D', 'E'], p.key);
      for (const b of sh.blocks) for (const it of b.items) {
        assert.ok(it.lines.length && it.lines.every((l) => typeof l.tex === 'string' && l.tex && ['m', 'e'].includes(l.form)), p.key + ' ' + it.title);
        for (const k of it.steps) if (t < G.updatesOf(p) || !/_\d+$/.test(k)) assert.ok(keys.has(k) || /^(f\d|loss)_/.test(k), p.key + ': шаг ' + k);
        if (L !== 'ru') assert.doesNotMatch(it.title + it.lines.map((l) => l.tex).join(' '), /[а-яё]/i, p.key + ' ' + L);
      }
      for (const ph of ['fw', 'bw', 'up', 're']) {
        const g = A.graph(p, t, ph, G.KIT, L);
        assert.equal(g.cols.length, p.dense.sizes.length);
        assert.equal(g.edges.length, p.dense.W.reduce((s, M) => s + M.length * M[0].length, 0));
      }
    }
  }
});

test('задачи от ИИ: схема, проверка ответов модели, отказ от неподходящей сети', () => {
  const good = JSON.parse(JSON.stringify(MC.nnBank[0]));
  const ok = G.validate(good, 'ru');
  assert.ok(ok.ok, JSON.stringify(ok.errors));
  const bad = JSON.parse(JSON.stringify(good));
  bad.dense.acts = ['relu', 'softmax'];
  assert.equal(G.validate(bad, 'ru').ok, false);
  const big = JSON.parse(JSON.stringify(good));
  big.dense.sizes = [4, 4, 4, 4];
  assert.equal(G.validate(big, 'ru').ok, false);
  assert.ok(G.SCHEMA && JSON.stringify(G.SCHEMA).includes('dense'));
  for (const L of LANGS) assert.ok(G.SYSTEM[L] && G.STR[L].kinds.dense, L);
});

test('страницы, программа курса и тексты интерфейса на трёх языках', () => {
  const tr = MC.course.trainer('neural-net');
  assert.ok(tr);
  assert.equal(tr.lesson, '8.3');
  for (const L of ['en', 'uz']) assert.ok(tr.i18n.title[L] && !/[а-яё]/i.test(tr.i18n.title[L] + tr.i18n.summary[L]), L);
  const files = { ru: 'trainers/neural-net/index.html', en: 'en/trainers/neural-net/index.html', uz: 'uz/trainers/neural-net/index.html' };
  const shape = (html) => ({
    ids: [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]),
    rows: (html.match(/<tr>/g) || []).length,
    math: (html.match(/\$/g) || []).length,
  });
  const ru = shape(read(files.ru));
  for (const [L, f] of Object.entries(files)) {
    assert.equal(MC.course.trainerHref('neural-net', '', L), f);
    const html = read(f);
    assert.deepEqual(shape(html), ru, L);
    assert.ok(html.includes(' ' + MC.nnBank.length + ' '), f + ': число задач набора');
    assert.match(html, /custom\.js,(\.\.\/\.\.\/\.\.\/trainers\/|\.\.\/)backprop\/app\.js"/);
    if (L !== 'ru') assert.ok(!/[а-яё]/i.test(html), L + ': кириллица');
  }
  // строки модулей страницы: те же ключи на трёх языках
  const strOf = (file, name) => {
    const src = read(file);
    const a = src.indexOf('const ' + name + ' = {');
    const b = src.indexOf('\n  };\n', a);
    return new Function('MC', 'return ' + src.slice(a + ('const ' + name + ' = ').length, b + 4))(MC);
  };
  for (const [file, name] of [['trainers/neural-net/sheet.js', 'STR'], ['trainers/neural-net/custom.js', 'STR'], ['trainers/neural-net/custom.js', 'UI'], ['trainers/neural-net/views.js', 'TXT'], ['trainers/neural-net/views.js', 'GROUP'], ['trainers/neural-net/inspect.js', 'TXT']]) {
    const T = strOf(file, name);
    for (const L of ['en', 'uz']) {
      assert.deepEqual(Object.keys(T[L]).sort(), Object.keys(T.ru).sort(), file + ' ' + name + ' ' + L);
      const flat = JSON.stringify(T[L]) + Object.values(T[L]).filter((v) => typeof v === 'function').map((f) => String(f(1, 2, 3))).join(' ');
      assert.doesNotMatch(flat, /[а-яё]/i, file + ' ' + L);
    }
  }
  // общий интерфейс: app.js берёт ядро, рисунок и разделы страницы из MC.trainerConf
  const app = read('trainers/backprop/app.js');
  for (const s of ['MC.trainerConf', 'CONF.cardExtra', 'CONF.orderExtra', "PFX + '-order'"]) assert.ok(app.includes(s), s);
});

test('разбор элемента сети: вход, слои, нейроны, связи, активации, потери — у каждой задачи, на трёх языках', () => {
  const I = MC.nnInspect;
  const nums = (o) => JSON.stringify(o);
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = Object.assign({}, p0, { st: null });
    G.stOf(p);
    const keys = new Set(G.plan(p, 'guided', L).map((s) => s.key));
    const all = I.targets(p);
    const Ln = p.dense.sizes.length - 1;
    // все элементы: вход, по слою — слой и активация, нейроны, связи; потери
    assert.equal(all.length, 2 + 2 * Ln + p.dense.sizes.slice(1).reduce((a, n) => a + n, 0) + p.dense.W.reduce((a, M) => a + M.length * M[0].length, 0), p.key);
    for (let t = 0; t < Math.max(1, G.updatesOf(p)); t++) for (const sel of all) {
      const d = I.details(p, t, sel, L, G.KIT);
      const where = p.key + ' ' + L + ' t=' + t + ' ' + JSON.stringify(sel);
      assert.ok(d && d.kicker && d.title && d.sections.length >= 2, where);
      assert.doesNotMatch(nums(d), /NaN|undefined|Infinity/, where);
      if (L !== 'ru') assert.doesNotMatch(nums(d), /[а-яё]/i, where);
      for (const sc of d.sections) {
        assert.ok(sc.h && sc.lines.length, where + ' ' + sc.id);
        // раздел закрыт шагами ленты задачи (кроме обновления, если в задаче нет шага обучения)
        for (const k of sc.steps) assert.ok(keys.has(k) || (G.updatesOf(p) === 0 && /^u\d_/.test(k)), where + ': шаг ' + k);
      }
    }
  }
  // числа разбора — те же, что у движка: пример со скриншотов
  const p = bank('nn-lin-211-rate');
  const n1 = I.details(p, 0, { type: 'neuron', l: 1, i: 1 }, 'ru', G.KIT);
  const fw = n1.sections.find((s) => s.id === 'fw').lines[0].tex;
  assert.match(fw, /2411\{,\}747/);
  const ls = I.details(p, 0, { type: 'loss' }, 'ru', G.KIT);
  assert.ok(ls.sections.some((s) => s.id === 'after'));
  const inp = I.details(p, 0, { type: 'input' }, 'ru', G.KIT);
  assert.ok(inp.sections.find((s) => s.id === 'scale').lines.some((l) => l.note), 'большие входы — предупреждение о нормировке');
  // страницы подключают разбор перед рисунком
  for (const f of ['trainers/neural-net/index.html', 'en/trainers/neural-net/index.html', 'uz/trainers/neural-net/index.html']) {
    const html = read(f);
    assert.ok(html.indexOf('inspect.js') > 0 && html.indexOf('inspect.js') < html.indexOf('views.js'), f);
  }
});

test('«Математическая база» и «Подробнее»: понятия на трёх языках, выкладки по шагам сходятся с движком', () => {
  const B = MC.nnBase;
  // понятия: заголовок, кратко, четыре уровня (идея → определение → почему так → пример) на трёх языках
  assert.equal(B.ORDER.length, Object.keys(B.CONCEPTS).length);
  const texOk = (s, where) => {
    assert.equal((s.match(/\$/g) || []).length % 2, 0, where + ': непарные $');
    // TeX-команда без «\» — признак строки в одинарных кавычках, где JS съел обратную черту
    for (const m of s.match(/\$[^$]*\$/g) || []) assert.doesNotMatch(m, /(^|[^\\a-z])(mathbf|frac|partial|eta|delta|varphi|cdot|sigma|odot|mathsf|boldsymbol|sum|hat)\b/, where + ': ' + m);
  };
  for (const id of B.ORDER) {
    const c = B.CONCEPTS[id];
    assert.ok(c.f && c.lesson && MC.course.byId(c.lesson), id + ': формула и урок');
    for (const r of c.rel) assert.ok(B.CONCEPTS[r] && r !== id, id + ' → ' + r);
    for (const L of LANGS) {
      assert.equal(c[L].length, 2 + B.LEVELS[L].length, id + ' ' + L);
      c[L].forEach((s, k) => { assert.ok(String(s).trim().length > 3, id + ' ' + L + ' ' + k); texOk(String(s), id + ' ' + L + ' ' + k); });
      if (L !== 'ru') assert.doesNotMatch(c[L].join(' '), /[а-яё]/i, id + ' ' + L);
    }
  }
  for (const L of ['en', 'uz']) {
    assert.deepEqual(Object.keys(B.UI[L]).sort(), Object.keys(B.UI.ru).sort(), 'UI ' + L);
    assert.doesNotMatch(JSON.stringify(B.UI[L]) + B.UI[L].sign('a', 'b') + B.UI[L].deeper(1, 2), /[а-яё]/i, 'UI ' + L);
  }
  for (const s of B.SYMBOLS) for (const L of LANGS) texOk(s[L], 'символ ' + s.tex);
  // распознавание понятий по формуле
  assert.deepEqual(B.detect('\\sigma(z) = \\frac{1}{1 + e^{-z}}').filter((x) => x === 'sigmoid'), ['sigmoid']);
  assert.ok(B.detect('W^{[2]}_{\\text{new}} = W + \\Bigl(-\\eta\\,\\frac{\\partial L}{\\partial W}\\Bigr)').includes('gdstep'));
  // строки «По шагам»: последнее действие даёт то же число, что и строка; глубина раскрытия — до знака произведения
  const tail = (s) => { const m = String(s).match(/=\s*([−\-]?[\d{},]+)\s*$/); return m ? m[1] : null; };
  let lines = 0;
  let deep = 0;
  const walk = (l, where, d) => {
    if (!l.more) return;
    assert.ok(l.more.length, where);
    deep = Math.max(deep, d);
    const v = tail(l.tex || l.text);
    if (v && l.more.some((m) => m.tex) && !/\\end\{bmatrix\}\s*$/.test(l.tex || '')) assert.ok(l.more.some((m) => tail(m.tex || m.text) === v), where + ': ' + (l.tex || l.text) + ' ⇐ ' + l.more.map((m) => m.tex || m.text).join(' | '));
    for (const m of l.more) {
      lines++;
      assert.doesNotMatch(JSON.stringify(m), /NaN|undefined|Infinity/, where);
      for (const c of m.c || []) assert.ok(B.CONCEPTS[c], where + ': понятие ' + c);
      if (m.text) texOk(m.text, where);
      walk(m, where, d + 1);
    }
  };
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = Object.assign({}, p0, { st: null });
    for (let t = 0; t < Math.max(1, G.updatesOf(p)); t++) {
      for (const b of A.sheet(p, L, t, G.KIT).blocks) for (const it of b.items) for (const l of it.lines) if (!l.text) walk(l, p.key + ' ' + L + ' лист ' + it.title, 1);
      for (const sel of MC.nnInspect.targets(p)) for (const sc of MC.nnInspect.details(p, t, sel, L, G.KIT).sections) for (const l of sc.lines) walk(l, p.key + ' ' + L + ' ' + JSON.stringify(sel), 1);
    }
  }
  assert.ok(lines > 1000 && deep >= 3, 'выкладок ' + lines + ', глубина ' + deep);
  // числа выкладок — числа движка: нейрон 1 слоя 1 задачи со скриншотов
  const p = bank('nn-lin-211-rate');
  const z = MC.nnInspect.details(p, 0, { type: 'neuron', l: 1, i: 1 }, 'ru', G.KIT).sections.find((s) => s.id === 'fw').lines[0];
  assert.match(z.more[z.more.length - 1].tex, /= 2411\{,\}747$/);
  // страницы подключают базу перед движком
  for (const f of ['trainers/neural-net/index.html', 'en/trainers/neural-net/index.html', 'uz/trainers/neural-net/index.html']) {
    const html = read(f);
    assert.ok(html.indexOf('mathbase.js') > 0 && html.indexOf('mathbase.js') < html.indexOf('dense.js'), f);
  }
});
