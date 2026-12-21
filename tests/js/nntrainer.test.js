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
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/backprop/bp.js', 'trainers/neural-net/mathbase.js', 'trainers/neural-net/dense.js', 'trainers/neural-net/bank.js', 'trainers/neural-net/nn.js', 'trainers/neural-net/inspect.js', 'trainers/neural-net/symbols.js', 'trainers/neural-net/wbw.js']) require(path.join(ROOT, f));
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

test('набор: 17 задач трёх уровней на трёх языках, решаются эталоном и через имена в обоих режимах, потери падают', () => {
  assert.equal(MC.nnBank.length, 17);
  for (const L of LANGS) {
    const ps = G.bankProblems(L);
    assert.equal(ps.length, 17, L);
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

// ---------- Кликабельные величины в формулах (symbols.js, MC.nnSym) и арифметика всех расшифровок ----------

/** Арифметика TeX-строки: «a = b = c» — соседние части, которые считаются числом, должны совпасть. */
function arith(tex) {
  const brace = (s, i) => { let d = 0; for (let k = i; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}') { d--; if (!d) return k; } } return -1; };
  const conv = (s0) => {
    let s = s0.replace(/\{,\}/g, '.').replace(/\\(?:left|right|bigl|bigr|Bigl|Bigr|,|;|!|quad)/g, ' ').replace(/\\ /g, ' ').replace(/−/g, '-');
    for (let g = 0; g < 20 && /\\t?frac/.test(s); g++) {
      const m = /\\t?frac/.exec(s);
      const i = m.index + m[0].length;
      if (s[i] !== '{') { s = s.slice(0, m.index) + '(' + s[i] + '/' + s[i + 1] + ')' + s.slice(i + 2); continue; }
      const e1 = brace(s, i);
      const e2 = brace(s, e1 + 1);
      if (e1 < 0 || e2 < 0) return null;
      s = s.slice(0, m.index) + '((' + s.slice(i + 1, e1) + ')/(' + s.slice(e1 + 2, e2) + '))' + s.slice(e2 + 1);
    }
    s = s.replace(/(\d)\s*\\cdot\s*10\^\{(-?\d+)\}/g, '$1e$2');
    for (let g = 0; g < 10 && /e\^\{/.test(s); g++) { const i = s.indexOf('e^{'); const e = brace(s, i + 2); s = s.slice(0, i) + 'Math.exp(' + s.slice(i + 3, e) + ')' + s.slice(e + 1); }
    for (let g = 0; g < 10 && /\^\{/.test(s); g++) { const i = s.indexOf('^{'); const e = brace(s, i + 1); s = s.slice(0, i) + '**(' + s.slice(i + 2, e) + ')' + s.slice(e + 1); }
    s = s.replace(/\\cdot/g, '*').replace(/\\max/g, 'Math.max').replace(/\\sigma/g, 'SIG').replace(/\\tanh/g, 'Math.tanh').replace(/\\ln/g, 'Math.log').replace(/Math\.log\s+([\d.]+)/g, 'Math.log($1)').trim();
    if (!s || !/\d/.test(s) || /[a-zA-Z\\]/.test(s.replace(/Math\.(exp|max|tanh|log)|SIG|e-?\d/g, ''))) return null;
    try { const v = Function('SIG', 'return (' + s + ')')((x) => 1 / (1 + Math.exp(-x))); return Number.isFinite(v) ? v : null; } catch (e) { return null; }
  };
  if (!tex || /bmatrix|\\to|:\\/.test(tex)) return { checked: 0, bad: null };
  const vals = tex.split(/=(?![^{]*\})/).map((x) => conv(x.trim())).filter((v) => v != null);
  let checked = 0;
  for (let k = 1; k < vals.length; k++) {
    checked++;
    const a = vals[k - 1];
    const b = vals[k];
    if (Math.abs(a - b) > Math.max(5e-3 * Math.max(Math.abs(a), Math.abs(b)), 2e-4)) return { checked, bad: a + ' ≠ ' + b };
  }
  return { checked, bad: null };
}

test('расшифровки: арифметика каждой строки листа, разбора и «Подробнее» сходится', () => {
  let checked = 0;
  const walk = (l, where) => {
    if (!l) return;
    const src = l.text === true ? l.tex : typeof l.text === 'string' ? l.text : null;
    const parts = src ? (src.match(/\$[^$]*\$/g) || []).map((m) => m.slice(1, -1)) : l.tex ? [l.tex] : [];
    for (const tx of parts) {
      const r = arith(tx);
      checked += r.checked;
      assert.equal(r.bad, null, where + ': ' + tx + ' — ' + r.bad);
    }
    (l.more || []).forEach((m) => walk(m, where));
    if (l.table) l.table.rows.forEach((rw) => rw.forEach((c) => walk({ text: c }, where)));
  };
  for (const p0 of G.bankProblems('ru')) {
    const p = Object.assign({}, p0, { st: null });
    for (let t = 0; t < Math.max(1, G.updatesOf(p)); t++) {
      for (const b of A.sheet(p, 'ru', t, G.KIT).blocks) for (const it of b.items) for (const l of it.lines) walk(l, p.key + ' лист ' + it.title);
      for (const sel of MC.nnInspect.targets(p)) for (const sc of MC.nnInspect.details(p, t, sel, 'ru', G.KIT).sections) for (const l of sc.lines) walk(l, p.key + ' ' + JSON.stringify(sel));
    }
  }
  assert.ok(checked > 5000, 'сверено равенств: ' + checked);
});

test('величины в формулах: разметка, карточка у каждой, цепочки «из чего» и «где» замкнуты, арифметика карточек', () => {
  const S = MC.nnSym;
  // ∂L/∂W — градиент целиком, L и W внутри — свои величины
  const p = bank('nn-lin-221');
  const c = S.ctxOf(p, 0);
  const m = S.mark(String.raw`\frac{\partial L}{\partial W^{[2]}_{11}} = \delta^{[2]}_{1}\,a^{[1]}_{1}`, c);
  assert.deepEqual(S.keysIn(m), ['gw.2.1.1.0', 'L.0', 'w.2.1.1.0', 'd.2.1.0', 'a.1.1.0']);
  assert.deepEqual(S.keysIn(S.mark(String.raw`\frac{\partial L}{\partial \mathbf z^{[2]}}`, c)), ['D.2.0', 'L.0', 'Z.2.0']);
  assert.deepEqual(S.keysIn(S.mark(String.raw`\mathbf W^{[1]}_{\text{new}} = \mathbf W^{[1]} + (-\eta\,g)`, c)), ['W.1.1', 'W.1.0', 'eta']);
  // \bar x — среднее, не вход; после \hat/^ разметка получает свою группу
  assert.deepEqual(S.keysIn(S.mark(String.raw`\bar x = 1`, c)), []);
  assert.match(S.mark('e^x_1', c), /\^\{\\htmlData/);
  // карточка: L = ½(ŷ − y)² и её числа
  const L0 = S.info(p, 'L.0', 'ru', G.KIT);
  assert.equal(L0.step, 'loss_0');
  assert.deepEqual(L0.parts, ['a.2.1.0', 'y.1']);
  assert.match(L0.from[1], /= 0\{,\}5$/);
  // все величины всех формул всех задач на трёх языках
  let cards = 0;
  let eqs = 0;
  for (const Lg of LANGS) for (const p0 of G.bankProblems(Lg)) {
    const q = Object.assign({}, p0, { st: null });
    const seen = new Set();
    for (let t = 0; t < Math.max(1, G.updatesOf(q)); t++) {
      const cx = S.ctxOf(q, t);
      const add = (tx) => {
        const mk = S.mark(tx, cx);
        assert.equal(mk.replace(/\\htmlData\{nn=[^}]+\}/g, '').replace(/[{}]/g, ''), tx.replace(/[{}]/g, ''), q.key + ': разметка меняет формулу ' + tx);
        S.keysIn(mk).forEach((k) => seen.add(k));
      };
      const walk = (l) => {
        if (!l) return;
        const src = l.text === true ? l.tex : typeof l.text === 'string' ? l.text : null;
        if (src) (src.match(/\$[^$]*\$/g) || []).forEach((x) => add(x.slice(1, -1)));
        else if (l.tex) add(l.tex);
        (l.more || []).forEach(walk);
      };
      for (const b of A.sheet(q, Lg, t, G.KIT).blocks) for (const it of b.items) it.lines.forEach(walk);
      for (const sel of MC.nnInspect.targets(q)) for (const sc of MC.nnInspect.details(q, t, sel, Lg, G.KIT).sections) sc.lines.forEach(walk);
    }
    const list = [...seen];
    for (let i = 0; i < list.length; i++) {
      const k = list[i];
      const D = S.info(q, k, Lg, G.KIT);
      assert.ok(D, q.key + ' ' + Lg + ': нет карточки ' + k);
      cards++;
      const js = JSON.stringify(D);
      assert.doesNotMatch(js, /NaN|undefined|Infinity/, q.key + ' ' + k);
      if (Lg !== 'ru') assert.doesNotMatch(D.kind + D.what + D.notes.join(''), /[А-Яа-яЁё]/, q.key + ' ' + Lg + ' ' + k);
      assert.ok(D.kind && D.what && D.name, q.key + ' ' + k);
      for (const c0 of D.concepts) assert.ok(MC.nnBase.CONCEPTS[c0], q.key + ' ' + k + ': понятие ' + c0);
      // шаг, который открывает числа карточки (если его нет в условии задачи — числа открыты сразу)
      if (D.step) assert.match(D.step, /^(f\d|loss|o|d\d|g\d|u\d)_\d+$/, q.key + ' ' + k);
      for (const f of D.from) {
        const r = arith(f);
        eqs += r.checked;
        assert.equal(r.bad, null, q.key + ' ' + Lg + ' ' + k + ': ' + f + ' — ' + r.bad);
      }
      for (const n of [...D.parts, ...D.used]) if (!seen.has(n)) { seen.add(n); list.push(n); }
    }
  }
  assert.ok(cards > 3000 && eqs > 1000, 'карточек ' + cards + ', равенств ' + eqs);
  // страницы подключают справочник величин до рисунка и листа
  for (const f of ['trainers/neural-net/index.html', 'en/trainers/neural-net/index.html', 'uz/trainers/neural-net/index.html']) {
    const html = read(f);
    assert.ok(html.indexOf('symbols.js') > html.indexOf('inspect.js') && html.indexOf('symbols.js') < html.indexOf('views.js'), f);
  }
});

test('«Что по чему» (wbw.js): любая пара величин сети — сумма по путям совпадает со сдвигом, обратный проход — с движком', () => {
  const W = MC.nnWbw;
  let pairs = 0;
  for (const p of G.bankProblems('ru')) {
    const U = Math.max(1, G.updatesOf(p));
    for (let t = 0; t < U; t++) {
      const M = W.model(p, t);
      const r = A.run(p.dense, t)[t];
      assert.ok(Math.abs(M.g.L - r.L) <= 1e-12 * Math.max(1, r.L), p.key + ': L');
      // каждая вычисляемая сверху, любая снизу: производная по схеме = центральной разности
      for (const T of M.ids) {
        if (!M.BY[T].in) continue;
        for (const B of M.ids) {
          if (B === T) continue;
          const v = W.deriv(M, T, B);
          const c = W.nudge(M, T, B);
          assert.ok(Math.abs(c.q - v) <= 2e-5 * Math.max(1, Math.abs(v)), p.key + ' t=' + t + ': ∂' + T + '/∂' + B + ' = ' + v + ', сдвиг ' + c.q);
          if (!W.dependsOn(M, T, B)) assert.equal(v, 0, p.key + ' ' + T + ' ' + B);
          if (W.dependsOn(M, T, B) && W.countPaths(M, B, T) <= 64) assert.equal(W.paths(M, B, T).length, W.countPaths(M, B, T));
          pairs++;
        }
      }
      // накопленные: z̄ = δ, W̄ = ∂L/∂W, b̄ = ∂L/∂b — те же числа, что шаги задачи
      const bar = W.backward(M);
      const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
      for (let l = 1; l <= M.Ln; l++) {
        for (let i = 1; i <= M.sizes[l]; i++) {
          assert.ok(near(bar['z' + l + '_' + i], r.bw.delta[l][i - 1]), p.key + ': δ' + l + i);
          assert.ok(near(bar[M.bId(l, i)], r.bw.db[l - 1][i - 1]), p.key + ': b' + l + i);
          for (let j = 1; j <= M.sizes[l - 1]; j++) assert.ok(near(bar[M.wId(l, i, j)], r.bw.dW[l - 1][i - 1][j - 1]), p.key + ': W' + l + i + j);
        }
      }
      for (const id of M.ids) assert.ok(near(bar[id], W.deriv(M, 'L', id)), p.key + ': L̄ ' + id);
      // формулы: без чисел — когда шаги не решены
      for (const L of LANGS) {
        const B0 = M.wId(1, 1, 1);
        const hid = W.pairTex(M, 'L', B0, L, false);
        assert.doesNotMatch(hid, new RegExp(G.KIT.ntex(W.deriv(M, 'L', B0), L, 4).replace(/[{}\\]/g, '\\$&') + ' \\\\end'), p.key);
        assert.match(W.pairTex(M, 'L', B0, L, true), /\\end\{aligned\}|= /, p.key);
        assert.ok(W.barTex(M, B0, L, bar, true).startsWith('\\bar{W}'), p.key);
      }
    }
  }
  assert.ok(pairs > 2000, 'пар ' + pairs);
});

test('«Что по чему»: почему ноль, ключи шагов, строки на трёх языках, страницы', () => {
  const W = MC.nnWbw;
  const M = W.model(bank('nn-relu-121'), 0);
  assert.deepEqual(W.zeroWhy(M, 'L', 'W1_21'), { type: 'factors', list: [{ c: 'a1_2', d: 'z1_2', why: 'relu' }] });
  assert.deepEqual(W.zeroWhy(M, 'z1_1', 'W1_21'), { type: 'apart', into: ['z1_2'] });
  assert.deepEqual(W.zeroWhy(M, 'z1_1', 'L'), { type: 'after' });
  assert.equal(W.kind(M, 'W1_11', 'x1'), 'leafTop');
  assert.equal(W.kind(M, 'L', 'z2_1'), 'localAcc');
  assert.equal(W.kind(M, 'L', 'W1_11'), 'acc');
  assert.equal(W.kind(M, 'z2_1', 'W1_11'), 'chain');
  assert.equal(W.kind(M, 'z1_1', 'W1_11'), 'local');
  const ks = W.pairKeys(M, 'L', 'W1_11');
  for (const k of ['f1_0', 'f2_0', 'loss_0', 'g1_0']) assert.ok(ks.includes(k), k);
  assert.ok(!W.pairKeys(M, 'z1_1', 'W1_11').some((k) => /^[gdo]/.test(k)), 'частичная — без шагов обратного прохода');
  // softmax: каждая ŷ получает стрелки от всех z слоя
  const S = W.model(bank('nn-soft-223'), 0);
  assert.deepEqual(S.BY.a2_1.in, ['z2_1', 'z2_2', 'z2_3']);
  assert.equal(W.countPaths(S, 'x1', 'L'), 2 * 3 * 3);
  // перекрёстная энтропия: выход неправильного класса (y = 0) в потери не входит — это не «выход совпал с ответом»
  assert.deepEqual(W.zeroWhy(S, 'L', 'a2_2'), { type: 'factors', list: [{ c: 'L', d: 'a2_2', why: 'ce0' }] });
  // softmax не меняется от одинакового сдвига всех входов: a1_3 входит в z2_1 и z2_2 с весом 0,5
  const C = W.model(bank('nn-soft-232'), 0);
  assert.deepEqual(W.zeroWhy(C, 'L', 'a1_3'), { type: 'cancel', shift: true });
  // MSE: ∂L/∂ŷ = 0 — выход совпал с ответом
  const F = W.model(bank('nn-lin-222'), 0);
  assert.equal(W.zeroWhy(F, 'L', 'z2_1').list[0].why, 'fit');
  // накопленные на путях — шаги обратного прохода: вход x̄ = Σ W·δ¹ выдаёт δ¹
  assert.ok(W.pairKeys(M, 'L', 'x1').includes('d1_0'), 'x̄ закрыт вместе с δ¹');
  assert.ok(W.pairKeys(M, 'L', 'W1_11').includes('d1_0'), '«через соседей» показывает δ¹');
  // строки: одни и те же ключи, без кириллицы в en и uz
  const keys = (o, pf = '') => Object.keys(o).flatMap((k) => (o[k] && typeof o[k] === 'object' ? keys(o[k], pf + k + '.') : [pf + k])).sort();
  assert.deepEqual(keys(W.STR.en), keys(W.STR.ru));
  assert.deepEqual(keys(W.STR.uz), keys(W.STR.ru));
  const texts = (o) => Object.values(o).flatMap((v) => (typeof v === 'function' ? [String(v('A', 'B', 'C'))] : v && typeof v === 'object' ? texts(v) : [String(v)]));
  for (const L of ['en', 'uz']) for (const s of texts(W.STR[L])) assert.doesNotMatch(s, /[А-Яа-яЁё]/, L + ': ' + s);
  // страницы: модуль после листа и до custom.js, шпаргалка со ссылкой на статью
  for (const f of ['trainers/neural-net/index.html', 'en/trainers/neural-net/index.html', 'uz/trainers/neural-net/index.html']) {
    const html = read(f);
    assert.ok(html.indexOf('wbw.js') > html.indexOf('sheet.js') && html.indexOf('wbw.js') < html.indexOf('custom.js'), f);
    assert.match(html, /<section id="what-by-what">[\s\S]*?href="\.\.\/\.\.\/articles\/what-by-what\/index\.html"[\s\S]*?<\/section>/, f);
  }
});
