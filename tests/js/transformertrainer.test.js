// Тесты тренажёра «Трансформер» (trainers/transformer): движок против центральной разности (все параметры и данные),
// встроенный набор на трёх языках (решается эталоном и записью через имена в обоих режимах, потери падают),
// типичные ошибки узнаются, подсказки без ответа, лист «Полная расшифровка» A–E сходится сам с собой, «Что по чему»,
// карточки величин, разбор по шагам, 3D-модель, «Своя сеть», лаборатория «Тест Transformer», страницы.
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const T3 = 'trainers/transformer/';
const NN = 'trainers/neural-net/';
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/backprop/bp.js', NN + 'mathbase.js', T3 + 'base.js',
  T3 + 'tf.js', T3 + 'help.js', T3 + 'texts.js', T3 + 'sheet.js', T3 + 'bank.js', T3 + 'tftr.js', NN + 'symbols.js', NN + 'sheet.js', NN + 'wbw.js', T3 + 'quant.js',
  'assets/js/cam3d.js', T3 + 'views.js', T3 + 'net3d.js', NN + 'walkp.js', T3 + 'walk.js', T3 + 'mini.js', T3 + 'lab.js', T3 + 'custom.js']) if (fs.existsSync(path.join(ROOT, f))) require(path.join(ROOT, f));
const { arith } = require('./lib/arith.js');
const MC = globalThis.MC;
const G = MC.transformerTrainer._pure;
const A = MC.nnArch.transformer;
const LANGS = ['ru', 'en', 'uz'];
const CYR = /[а-яё]/i;
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const clone = (x) => JSON.parse(JSON.stringify(x));
const typed = (x) => {
  const s = String(x);
  if (!/e/i.test(s)) return s;
  const [m, e] = s.split(/e/i);
  return m + '*10^(' + Number(e) + ')';
};
const fresh = (p0) => {
  const p = Object.assign({}, p0, { st: null });
  G.stOf(p);
  p.st = { in: {}, ok: {}, h: {}, w: 0 };
  return p;
};
function solveAll(p, mode, L, how) {
  p.st = { in: {}, ok: {}, h: {}, w: 0 };
  for (const s of G.plan(p, mode, L)) {
    const a = {};
    for (const f of s.fields) {
      const e = how === 'expr' ? G.exprFor(p, s.key, f.key, mode) : null;
      a[f.key] = e && e.src ? e.src : typed(f.value);
    }
    Object.assign(p.st.in, a);
    const r = G.check(p, s.key, a, L, mode, p.st);
    assert.ok(r.ok, p.key + ' ' + mode + ' ' + how + ' ' + s.key + ' (' + L + '): ' + JSON.stringify(Object.entries(r.fields).filter(([, f]) => !['correct', 'approx'].includes(f.status))).slice(0, 400));
    p.st.ok[s.key] = 1;
  }
}

test('движок: градиенты всех параметров и данных совпадают с центральной разностью', () => {
  for (const p of G.bankProblems('ru')) {
    const s = p.transformer;
    const M = A.runOf(p, 0)[0];
    const h = 1e-6;
    const Lf = (q) => A.runOf({ kind: 'transformer', transformer: q }, 0)[0].g.L;
    const chk = (set, id) => {
      const n1 = clone(s);
      const n2 = clone(s);
      set(n1, h);
      set(n2, -h);
      const num = (Lf(n1) - Lf(n2)) / (2 * h);
      assert.ok(Math.abs(num - M.bar[id]) <= 1e-6 * Math.max(1, Math.abs(num)), p.key + ' ' + id + ': ' + M.bar[id] + ' ≠ ' + num);
    };
    const mat = (get, key) => get(s).forEach((row, i) => (Array.isArray(row) ? row.forEach((_, j) => chk((q, e) => { get(q)[i][j] += e; }, key + '.' + (i + 1) + '.' + (j + 1))) : chk((q, e) => { get(q)[i] += e; }, key + '.' + (i + 1))));
    s.heads.forEach((_, k) => ['Q', 'K', 'V'].forEach((m) => mat((q) => q.heads[k][m], m + 'AB'[k])));
    if (s.O) mat((q) => q.O, 'O');
    if (s.ffn) ['W1', 'b1', 'W2', 'b2'].forEach((m) => mat((q) => q.ffn[m], m));
    mat((q) => q.U, 'U');
    mat((q) => q.bU, 'bU');
    s.x.forEach((row, t) => row.forEach((_, i) => {
      const id = (s.pos ? 'e.' : 'x.') + (t + 1) + '.' + (i + 1);
      if (M.BY[id]) chk((q, e) => { q.x[t][i] += e; }, id);
    }));
    if (s.mem) mat((q) => q.mem, 'c');
    // веса внимания: строка — доли, замаскированных нет; градиенты оценок в строке дают ноль
    const d = A.dims(s);
    d.heads.forEach((H) => d.rows.forEach((i) => {
      const js = d.sees(i);
      assert.ok(Math.abs(js.reduce((a, j) => a + M.g['a' + H + '.' + i + '.' + j], 0) - 1) < 1e-12, p.key);
      assert.ok(Math.abs(js.reduce((a, j) => a + M.bar['s' + H + '.' + i + '.' + j], 0)) < 1e-12, p.key);
      if (s.mask === 'causal') assert.ok(js.every((j) => j <= i) && !M.BY['a' + H + '.' + i + '.' + (i + 1)], p.key);
    }));
  }
});

test('набор: 16 задач трёх уровней на трёх языках, решаются эталоном и через имена в обоих режимах, потери падают', () => {
  assert.equal(MC.transformerBank.length, 16);
  for (const raw of MC.transformerBank) {
    const v = G.validate(clone(raw), 'ru');
    assert.ok(v.ok, raw.key + ': ' + JSON.stringify(v.errors));
    const it = A.runOf(Object.assign({}, raw), Math.max(1, raw.transformer.steps));
    for (let n = 1; n < it.length; n++) assert.ok(it[n].g.L < it[n - 1].g.L, raw.key + ': потери выросли на шаге ' + n + ' ' + it.map((r) => r.g.L));
  }
  for (const L of LANGS) {
    const ps = G.bankProblems(L);
    assert.equal(ps.length, 16, L);
    assert.deepEqual([...new Set(ps.map((p) => p.level))].sort(), [1, 2, 3], L);
    for (const p0 of ps) {
      if (L !== 'ru') assert.doesNotMatch(p0.title + p0.story + p0.idea + G.statement(fresh(p0), L, 'guided') + JSON.stringify(A.statement(p0, L, G.KIT)), CYR, p0.key + ' ' + L);
      for (const mode of ['guided', 'free']) for (const how of ['num', 'expr']) solveAll(fresh(p0), mode, L, how);
    }
  }
  const S = MC.transformerBank.map((r) => r.transformer);
  for (const [what, ok] of [['маска', S.some((s) => s.mask === 'causal')], ['две головы', S.some((s) => s.heads.length === 2)], ['позиции', S.some((s) => s.pos)], ['перекрёстное внимание', S.some((s) => s.mem)], ['остаточная связь', S.some((s) => s.res)],
    ['LayerNorm после суммы', S.some((s) => s.norm === 'ln' && s.place === 'post')], ['RMSNorm перед подслоем', S.some((s) => s.norm === 'rms' && s.place === 'pre')], ['ReLU', S.some((s) => s.ffn && s.ffn.act === 'relu')], ['GELU', S.some((s) => s.ffn && s.ffn.act === 'gelu')], ['SiLU', S.some((s) => s.ffn && s.ffn.act === 'silu')],
    ['softmax', S.some((s) => s.out === 'softmax')], ['сигмоида', S.some((s) => s.out === 'sig')], ['среднее', S.some((s) => s.read === 'mean')], ['ответ на каждой позиции', S.some((s) => s.read === 'all')], ['два шага обучения', S.some((s) => s.steps === 2)], ['без обновления', S.some((s) => s.steps === 0)]]) assert.ok(ok, what);
});

test('типичные ошибки: каждая заготовленная неверная запись не принимается и объясняется', () => {
  let seen = 0;
  const whys = new Set();
  for (const p0 of G.bankProblems('ru')) {
    const p = fresh(p0);
    const D = G.data(p);
    const inPlan = new Set(G.plan(p, 'guided', 'ru').map((s) => s.key));
    for (const s of D.steps) {
      if (!inPlan.has(s.key)) continue;
      const right = {};
      for (const f of s.fields) right[f.key] = typed(f.value);
      for (const f of s.fields) for (const w of f.wrongs || []) {
        if (Math.abs(w.v - f.value) < 1e-6 * Math.max(1, Math.abs(f.value))) continue;
        const a = Object.assign({}, right, { [f.key]: typed(w.v) });
        const r = G.check(p, s.key, a, 'ru', 'guided', p.st).fields[f.key];
        assert.ok(!['correct', 'approx'].includes(r.status), p.key + ' ' + f.key + ' ' + w.why + ': ' + JSON.stringify(r));
        assert.ok(r.msg && r.msg.length > 10, p.key + ' ' + f.key + ': нет объяснения');
        seen++;
        whys.add(w.why);
      }
      Object.assign(p.st.in, right);
      p.st.ok[s.key] = 1;
    }
  }
  assert.ok(seen > 500, 'проверено ошибок: ' + seen);
  for (const w of Object.keys(A.tables.CAT_OF)) assert.ok(whys.has(w), 'ошибка не встречается в наборе: ' + w);
  for (const L of LANGS) for (const w of new Set([...whys, ...Object.keys(A.tables.CAT_OF)])) assert.ok(G.WRONG[L][w], L + ': нет текста ошибки ' + w);
});

test('подсказки: под устройство задачи и без ответа; справка у каждого поля на трёх языках', () => {
  const num = (L, v) => String(+(+v).toFixed(4)).replace('-', '').replace('.', L === 'en' ? '.' : '{,}');
  const used = new Set();
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) for (const mode of ['guided', 'free']) {
    const p = fresh(p0);
    for (const s of G.plan(p, mode, L)) {
      const h = G.hints(p, s.key, L, mode);
      assert.ok(typeof h[0] === 'string' && h[0].length > 10 && !/undefined|=>/.test(h[0]), p.key + ' ' + s.key + ' ' + L);
      if (L !== 'ru') assert.ok(!CYR.test(h.join(' ')), p.key + ' ' + s.key + ' ' + L);
      for (const f of s.fields) {
        used.add(f.help);
        const fh = G.fieldHelp(p, s.key, f.key, L, mode);
        assert.ok(fh && fh.t && fh.what && fh.rule, p.key + ' ' + s.key + ' ' + f.key + ' ' + L);
        if (L === 'en') assert.ok(!/\{,\}/.test(JSON.stringify(fh)), 'десятичная запятая в справке: ' + f.key);
        if (f.type !== 'num' || !h[1]) continue;
        for (const line of h[1].split('  \n').filter((l) => l.startsWith('$' + f.lhs + ' ='))) {
          const segs = line.slice(1, -1).split(' = ');
          const last = segs[segs.length - 1].replace(/\\left\(|\\right\)|-/g, '');
          assert.notEqual(last, num(L, f.value), 'подсказка выдаёт ответ: ' + p.key + ' ' + s.key + ' ' + line);
        }
      }
    }
  }
  for (const k of Object.keys(A.FHELP.ru)) assert.ok(used.has(k), 'справка ни разу не нужна: ' + k);
});

test('шаг: пояснение, памятка, условие и сводка на трёх языках', () => {
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = fresh(p0);
    solveAll(p, 'guided', L, 'num');
    for (const s of G.plan(p, 'guided', L)) {
      const e = G.explain(p, s.key, L, 'guided');
      const t = typeof e === 'string' ? e : JSON.stringify(e);
      assert.ok(t.length > 10 && !/undefined|NaN|\[object/.test(t), p.key + ' ' + s.key + ': ' + t);
      if (L !== 'ru') assert.doesNotMatch(t + s.title, CYR, p.key + ' ' + s.key);
    }
    const how = A.howto(p, L);
    assert.ok(how.items.length >= 5 && !/undefined/.test(JSON.stringify(how)));
    const sm = A.summary(p, L, G.KIT);
    assert.equal(sm.rows.length, p.transformer.steps + 1, p.key);
  }
});

/* ---------------------------------------------------------------- расшифровка и величины */
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, m + ': ' + a + ' ≠ ' + b);
const texts = (l) => (l.tex && !l.text ? [l.tex] : []).concat(...(l.more || []).map(texts));
/** Матричная арифметика строки «= A B + C = D»: соседние числовые части должны совпасть (с точностью округления). */
function marith(tex) {
  const M = (v) => (typeof v === 'number' ? [[v]] : v);
  const one = (a) => a.length === 1 && a[0].length === 1;
  const mul = (a, b) => {
    if (one(a)) return b.map((r) => r.map((v) => v * a[0][0]));
    if (one(b)) return a.map((r) => r.map((v) => v * b[0][0]));
    return a[0].length === b.length ? a.map((r) => b[0].map((_, j) => r.reduce((q, v, k) => q + v * b[k][j], 0))) : null;
  };
  const parse = (src) => {
    let s = src.replace(/\{,\}/g, '.').replace(/(\d)\\cdot 10\^\{(-?\d+)\}/g, '$1e$2').replace(/\\,/g, '').trim();
    if (/\\infty|\\to|[a-zA-Z]/.test(s.replace(/\de-?\d|\\begin\{bmatrix\}|\\end\{bmatrix\}|\\cdot|\\t?frac|\\sqrt|\\bigl|\\bigr/g, ''))) return null;
    let i = 0;
    const ws = () => { while (/\s/.test(s[i] || '')) i++; };
    const group = () => { let d = 0; const a = i; do { if (s[i] === '{') d++; if (s[i] === '}') d--; i++; } while (d); return s.slice(a + 1, i - 1); };
    const atom = () => {
      ws();
      if (s.startsWith('\\begin{bmatrix}', i)) { const e = s.indexOf('\\end{bmatrix}', i); const b = s.slice(i + 15, e); i = e + 13; return b.split('\\\\').map((r) => r.split('&').map(Number)); }
      if (s.startsWith('\\sqrt', i)) { i += 5; return [[Math.sqrt(parse(group())[0][0])]]; }
      const f = /^\\t?frac/.exec(s.slice(i));
      if (f) { i += f[0].length; const a = s[i] === '{' ? parse(group()) : [[+s[i++]]]; const b = s[i] === '{' ? parse(group()) : [[+s[i++]]]; return a && b ? a.map((r) => r.map((v) => v / b[0][0])) : null; }
      if (s[i] === '(') { let d = 0; const a = i; do { if (s[i] === '(') d++; if (s[i] === ')') d--; i++; } while (d); return parse(s.slice(a + 1, i - 1)); }
      const m = /^-?[\d.]+(e-?\d+)?/.exec(s.slice(i));
      if (!m) return null;
      i += m[0].length;
      return M(+m[0]);
    };
    const prod = () => { let a = atom(); for (;;) { ws(); if (!a || i >= s.length || s[i] === '+') return a; if (s.startsWith('\\cdot', i)) i += 5; const b = atom(); if (!b) return null; a = mul(a, b); } };
    let a = prod();
    while (a && s[i] === '+') { i++; const b = prod(); if (!b) return null; a = a.map((r, k) => r.map((v, j) => v + (b.length === 1 ? b[0] : b[k])[j])); }
    return a;
  };
  if (!/bmatrix/.test(tex) || /\\to|quad/.test(tex)) return 0;
  const vs = tex.split(/\s=\s/).map(parse).filter(Boolean);
  for (let k = 1; k < vs.length; k++) {
    const [a, b] = [vs[k - 1], vs[k]];
    assert.ok(a.length === b.length && a[0].length === b[0].length, 'размеры: ' + tex);
    a.forEach((r, x) => r.forEach((v, y) => assert.ok(Math.abs(v - b[x][y]) <= Math.max(4e-4, 4e-3 * Math.abs(v)), tex + ': ' + v + ' ≠ ' + b[x][y])));
  }
  return Math.max(0, vs.length - 1);
}

test('величины в формулах: разметка не меняет формулу, у каждой — карточка на трёх языках, арифметика листа (числа и матрицы) и карточек сходится', () => {
  const S = MC.nnSym;
  const by = (k) => fresh(G.bankProblems('ru').find((q) => q.key === k));
  const keys = (p, tex, n = 0) => S.keysIn(S.mark(tex, S.ctxOf(p, n)));
  const p2 = by('tf-heads');
  assert.deepEqual(keys(p2, String.raw`\frac{\partial L}{\partial W^{QA}}`).slice(0, 3), ['g.M_par.QA@0', 'L@0', 'M_par.QA@0']);
  assert.ok(keys(p2, String.raw`\alpha^{A}_{2,1}`).includes('aA.2.1@0'));
  let cards = 0;
  let eqs = 0;
  let mats = 0;
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const q = fresh(p0);
    const steps = new Set(G.data(q).steps.map((s) => s.key));
    const seen = new Set();
    for (let n = 0; n < Math.max(1, G.updatesOf(q)); n++) {
      const cx = S.ctxOf(q, n);
      for (const b of A.sheet(q, L, n, G.KIT).blocks) for (const it of b.items) {
        if (L !== 'ru') assert.doesNotMatch(it.title + it.lines.filter((l) => l.text).map((l) => l.tex).join(), CYR);
        for (const k of it.steps) assert.ok(steps.has(k) || !q.transformer.steps, q.key + ': шаг ленты ' + k);
        for (const l of it.lines) for (const tx of texts(l)) {
          assert.doesNotMatch(tx, /undefined|NaN/, q.key + ' ' + it.title);
          if (L === 'en') assert.doesNotMatch(tx, /\{,\}/, q.key);
          const mk = S.mark(tx, cx);
          assert.equal(mk.replace(/\\htmlData\{nn=[^}]+\}/g, '').replace(/[{}]/g, ''), tx.replace(/[{}]/g, ''), q.key + ': ' + tx);
          S.keysIn(mk).forEach((k) => seen.add(k));
          const r = arith(tx);
          eqs += r.checked;
          assert.equal(r.bad, null, q.key + ' ' + it.title + ': ' + tx + ' — ' + r.bad);
          mats += marith(tx);
        }
      }
    }
    const list = [...seen];
    assert.ok(list.length > 30, q.key);
    for (let i = 0; i < list.length; i++) {
      const k = list[i];
      const D = S.info(q, k, L, G.KIT);
      assert.ok(D, q.key + ' ' + L + ': нет карточки ' + k);
      cards++;
      assert.doesNotMatch(JSON.stringify(D), /NaN|undefined|Infinity/, q.key + ' ' + k + JSON.stringify(D));
      assert.ok(D.kind && D.what && D.name && D.value && S.ADAPT.transformer.kindOf(k, L), q.key + ' ' + k);
      if (L !== 'ru') assert.doesNotMatch(D.kind + D.what + D.notes.join(''), CYR, k);
      for (const c0 of D.concepts) assert.ok(MC.nnBase.CONCEPTS[c0], k + ': понятие ' + c0);
      if (D.step && +D.step.split('_')[1] < q.transformer.steps) assert.ok(steps.has(D.step), q.key + ' ' + k + ': шаг ' + D.step);
      for (const f of D.from) {
        const r = arith(f);
        eqs += r.checked;
        assert.equal(r.bad, null, q.key + ' ' + L + ' ' + k + ': ' + f + ' — ' + r.bad);
      }
      for (const n of [...D.parts, ...D.used]) if (!seen.has(n)) { seen.add(n); list.push(n); }
    }
  }
  assert.ok(cards > 5000 && eqs > 10000 && mats > 1000, 'карточек ' + cards + ', равенств ' + eqs + ', матричных ' + mats);
});

test('«Математическая база»: понятия трансформера на трёх языках, понятия листа существуют', () => {
  const B = MC.nnBase;
  for (const id of ['embedding', 'qkv', 'attention', 'scaled', 'mask', 'crossatt', 'multihead', 'posenc', 'residual', 'layernorm', 'rmsnorm', 'ffn', 'gelu', 'softgrad', 'sharedpos', 'kvcache']) {
    const c = B.CONCEPTS[id];
    assert.ok(c && B.ORDER.includes(id), id);
    for (const r of c.rel) assert.ok(B.CONCEPTS[r], id + ' → ' + r);
    for (const L of LANGS) {
      assert.equal(c[L].length, 6, id + ' ' + L);
      for (const s of c[L]) assert.equal((s.match(/\$/g) || []).length % 2, 0, id + ' ' + L + ': ' + s);
      if (L !== 'ru') assert.doesNotMatch(c[L].join(' '), CYR, id);
      if (L === 'en') assert.doesNotMatch(c[L].join(' '), /\{,\}/, id);
    }
  }
  const walk = (l, w) => { (l.c || []).forEach((c) => assert.ok(B.CONCEPTS[c], w + ': ' + c)); (l.more || []).forEach((m) => walk(m, w)); };
  for (const p0 of G.bankProblems('ru')) for (const b of A.sheet(fresh(p0), 'ru', 0, G.KIT).blocks) for (const it of b.items) for (const l of it.lines) walk(l, p0.key + ' ' + it.title);
});

test('«Что по чему»: каждая производная равна сдвигу, накопленные — движку, схема не накладывается', () => {
  const W = MC.nnWbw;
  let pairs = 0;
  for (const p0 of G.bankProblems('ru')) {
    const p = fresh(p0);
    const M = W.model(p, 0);
    const bar = W.backward(M);
    for (const x of M.nodes) near(bar[x.id], M.bar[x.id], 1e-9 * Math.max(1, Math.abs(bar[x.id])), p.key + ' ' + x.id);
    const tops = M.nodes.filter((x) => x.in && (x.role === 'L' || x.i === 1));
    for (const T of tops) for (const x of M.nodes) {
      const v = W.deriv(M, T.id, x.id);
      const q = W.nudge(M, T.id, x.id);
      near(v, q.q, 2e-5 * Math.max(1, Math.abs(v)), p.key + ' ∂' + T.id + '/∂' + x.id);
      if (v === 0 && W.dependsOn(M, T.id, x.id)) assert.ok(W.zeroWhy(M, T.id, x.id), p.key + ' ' + T.id + ' ' + x.id);
      pairs++;
    }
    assert.equal(new Set([].concat(...W.stages(M))).size, M.ids.length, p.key + ': все величины — в шагах обратного прохода');
    for (const width of [340, 720, 1100]) {
      const Lt = M.layout(width);
      for (const id of M.ids) assert.ok(Lt.P[id], p.key + ' ' + id);
      for (const { id, p: q } of Lt.inst) assert.ok(q.x - q.w / 2 >= 0 && q.x + q.w / 2 <= Lt.W && q.y - q.h / 2 >= 0 && q.y + q.h / 2 <= Lt.H, p.key + ' ' + id + ' ' + width);
      const boxes = Lt.inst.filter((q) => q.p.shape !== 'dot');
      boxes.forEach((a, k) => boxes.slice(k + 1).forEach((q) => assert.ok(Math.abs(a.p.x - q.p.x) >= (a.p.w + q.p.w) / 2 || Math.abs(a.p.y - q.p.y) >= (a.p.h + q.p.h) / 2, p.key + ': ' + a.id + ' поверх ' + q.id)));
    }
    for (const row of M.final(bar, (x) => x.toFixed(3))) assert.doesNotMatch(row, /undefined|NaN/);
    for (const L of LANGS) {
      const t = W.ADAPT.transformer.text(L);
      const g = [...new Set(M.nodes.map((x) => x.grp))].map(t.grpName);
      assert.ok(g.every(Boolean));
      if (L !== 'ru') assert.doesNotMatch(t.hint + t.fin + t.xNote + g.join(), CYR);
    }
  }
  assert.ok(pairs > 10000, 'пар ' + pairs);
});

const strings = (o) => {
  if (typeof o === 'string') return [o];
  if (typeof o === 'function') return [o.toString().replace(/\/\/.*|\/\*[\s\S]*?\*\//g, '')];
  return o && typeof o === 'object' ? Object.values(o).flatMap(strings) : [];
};
const shapeKeys = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, shapeKeys(o[k])])) : Array.isArray(o) ? o.length : typeof o);

test('тексты рисунка, разбора, 3D-модели, «Своего блока» и лаборатории: одна форма на трёх языках, без кириллицы в переводах', () => {
  for (const [name, T] of Object.entries({ views: MC.transformerViews.TXT, walk: MC.transformerWalk.TX, net3d: MC.transformer3D.TXT, custom: MC.transformerCustom.STR, lab: MC.transformerLab.TXT })) {
    for (const L of ['en', 'uz']) {
      assert.deepEqual(shapeKeys(T[L]), shapeKeys(T.ru), name + ' ' + L);
      for (const q of strings(T[L])) assert.doesNotMatch(q, CYR, name + ' ' + L);
    }
  }
});

test('разбор по шагам: шаги ссылаются на ленту, равенства сходятся, три языка одной формы', () => {
  const ruBank = G.bankProblems('ru');
  let checked = 0;
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = fresh(p0);
    const keys = new Set(G.plan(p, 'guided', L).map((q) => q.key));
    const ru = fresh(ruBank.find((q) => q.key === p.key));
    for (let n = 0; n < Math.max(1, G.updatesOf(p)); n++) {
      const W = MC.transformerWalk.walkOf(p, L, n, G.KIT);
      const R = MC.transformerWalk.walkOf(ru, 'ru', n, G.KIT);
      assert.equal(W.steps.length, W.count, p.key);
      assert.deepEqual(W.steps.map((x) => [x.id, x.tex.length, x.round.length]), R.steps.map((x) => [x.id, x.tex.length, x.round.length]), p.key + ' ' + L);
      W.steps.forEach((x, k) => {
        assert.equal(x.n, k + 1);
        assert.ok(x.title && x.tex.length, p.key + ' ' + x.id);
        for (const q of x.keys) assert.ok(keys.has(q) || !p.transformer.steps, p.key + ': шаг ленты ' + q);
        if (L !== 'ru') assert.doesNotMatch(JSON.stringify(x), CYR, p.key + ' ' + x.id + ' ' + L);
        for (const t of x.tex) {
          assert.doesNotMatch(t, /undefined|NaN/, p.key + ' ' + x.id);
          const r = arith(t);
          checked += r.checked;
          assert.ok(!r.bad, p.key + ' ' + x.id + ': ' + t + ' — ' + JSON.stringify(r.bad));
        }
      });
    }
  }
  assert.ok(checked > 3000, 'проверено равенств: ' + checked);
});

test('3D-модель: каждая величина на своём месте и в кадре, клетки не закрывают друг друга, слагаемые складываются в числа движка', () => {
  const D3 = MC.transformer3D;
  const { FOV, YAW, PITCH } = D3.CAM;
  for (const p of G.bankProblems('ru')) {
    for (const vert of [false, true]) {
      const S = D3.scene(p, 0, vert);
      for (const x of S.M.nodes) assert.ok(S.POS[x.id], p.key + ': ' + x.id);
      const [W, H] = vert ? [330, 600] : [720, 540];
      const pts = D3.corners(S.cells);
      const P = MC.cam3d.projector(MC.cam3d.fitCam(pts, YAW.d3 * (vert ? 0.6 : 1), PITCH.d3, W, H, FOV), W, H);
      for (const q of pts.map(P)) assert.ok(q.x >= 0 && q.x <= W && q.y >= 0 && q.y <= H, p.key + ': в кадре');
      const B = S.cells.map((c) => {
        const [x, y, z] = c.pos;
        const m = P(c.pos);
        return { id: c.id, x: m.x, y: m.y, w: Math.abs(P([x + c.w / 2, y, z]).x - P([x - c.w / 2, y, z]).x), h: Math.abs(P([x, y + c.h / 2, z]).y - P([x, y - c.h / 2, z]).y) };
      });
      const side = (u, v, a, b) => Math.max(0, Math.min(u + a / 2, v + b / 2) - Math.max(u - a / 2, v - b / 2));
      B.forEach((a, i) => B.slice(0, i).forEach((b) => {
        const f = (side(a.x, b.x, a.w, b.w) * side(a.y, b.y, a.h, b.h)) / Math.min(a.w * a.h, b.w * b.h);
        assert.ok(f <= 0.12, p.key + (vert ? ' (узкий экран)' : '') + ': ' + a.id + ' закрывает ' + b.id + ' на ' + Math.round(f * 100) + ' %');
      }));
    }
    const { M } = D3.scene(p, 0);
    const sum = (list) => list.reduce((a, q) => a + q.v, 0);
    for (const x of M.nodes) {
      const fw = D3.terms(M, x.id, false);
      if (fw.length) near(sum(fw), M.g[x.id], 1e-9, p.key + ' ' + x.id);
      const bw = D3.terms(M, x.id, true);
      if (bw.length && M.bar[x.id] != null) near(sum(bw), M.bar[x.id], 1e-9, p.key + ' ∂L/∂' + x.id);
    }
    // прошлое потерь — всё, что считается; причинная маска: будущие токены не входят в путь оценки
    assert.equal(D3.path(M, 'L').back.size, M.nodes.length - 1, p.key + ': L зависит от всех величин схемы');
    if (p.transformer.mask === 'causal') {
      for (const x of M.nodes.filter((q) => q.role === 'h')) {
        const t = +x.id.split('.')[1];
        for (const q of D3.path(M, x.id).back) if (/^x\./.test(q)) assert.ok(+q.split('.')[1] <= t, p.key + ': ' + q + ' в прошлом ' + x.id);
      }
    }
    for (const phase of ['fw', 'bw', 're']) for (const L of LANGS) {
      const st = D3.passStages(p, 0, phase, L);
      assert.ok(st.length >= 4, p.key + ' ' + phase);
      st.forEach((q) => assert.ok(q.ids.length && q.label && q.detail, p.key + ' ' + q.key));
    }
  }
});

test('рисунок: нерешённые числа скрыты, в задаче без обновления новые веса открываются вместе с градиентом', () => {
  const V = MC.transformerViews;
  for (const p0 of G.bankProblems('ru')) {
    const p = fresh(p0);
    const plan = G.plan(p, 'guided', 'ru');
    let k = V.knownFn(p, 'guided', 'ru');
    plan.forEach((q) => assert.ok(!k(q.key), p.key + ' ' + q.key));
    assert.ok(!k('uu_0') && !k('p1_1'), p.key);
    p.st.ok = Object.fromEntries(plan.map((q) => [q.key, 1]));
    k = V.knownFn(p, 'guided', 'ru');
    assert.ok(k('uu_0') && k('loss_0') && k('loss_1'), p.key);
    for (const q of plan) assert.ok(V.PHASES.concat('re').includes(V.phaseOfKey(q.key, Math.max(1, G.updatesOf(p))).phase), q.key);
  }
});

test('«Свой блок»: случайные числа для каждого готового устройства проходят проверку тренажёра', () => {
  const C = MC.transformerCustom;
  assert.deepEqual(Object.keys(C.ARCH), ['min', 'enc', 'gpt', 'llama', 'cross']);
  for (const [id, a] of Object.entries(C.ARCH)) for (const L of LANGS) {
    const s = C.shape(clone(a));
    assert.ok(C.randomGood(s, L), id + ' ' + L);
    assert.deepEqual(C.problems(s, C.STR[L]), [], id);
    const r = C.problemOf(s, L);
    assert.ok(!r.errors || !r.errors.length, id + ': ' + JSON.stringify(r.errors));
  }
});

const E = MC.miniTransformer;
const LAB = MC.transformerLab;

test('сеть лаборатории: градиенты — как у центральной разности, KV-кэш даёт тот же ответ, формула цены — как счётчик умножений', () => {
  for (const cfg of [{}, { causal: false }, { pos: 'none' }, { res: false }, { ffn: false }]) {
    const net = new E.Net(Object.assign({ V: 5, d: 4, h: 2, L: 2, ctx: 5 }, cfg));
    const ids = [0, 3, 2, 3, 1];
    const ys = [3, 2, 3, 1, 4];
    const loss = () => E.ceGrad(net.forward(ids), 5, ys, 1).L;
    const run = net.forward(ids);
    const g = net.backward(run, E.ceGrad(run, 5, ys, 1).dO, net.zeros());
    for (const k in g) for (let i = 0; i < g[k].length; i++) {
      const o = net.p[k][i];
      net.p[k][i] = o + 1e-5;
      const a = loss();
      net.p[k][i] = o - 1e-5;
      const b = loss();
      net.p[k][i] = o;
      near(g[k][i], (a - b) / 2e-5, 1e-6, JSON.stringify(cfg) + ' ' + k + '[' + i + ']');
    }
  }
  const n = new E.Net({ V: 5, d: 8, h: 2, L: 2, ctx: 9, ff: 32 });
  const ids = [1, 2, 3, 4, 0, 1, 2, 3, 4];
  const full = n.forward(ids);
  const cache = {};
  const muls = E.countMul(() => ids.forEach((q, t) => n.step(q, cache).forEach((v, j) => near(v, full.O[t * 5 + j], 1e-12, 'кэш'))));
  const C = E.cost({ T: 9, d: 8, L: 2 });
  assert.equal(muls - 9 * 8 * 5, C.sumC, 'умножения с кэшем');
  assert.equal(E.countMul(() => n.forward(ids)) - 9 * 8 * 5, C.full[8], 'умножения без кэша');
  assert.ok(C.sumF > C.sumC);
});

test('обучение на тексте: потери начинаются у ln V и падают, опыт повторяется, вывод на трёх языках', () => {
  const make = () => {
    const L = new E.TextLab(E.prepText(LAB.TXT.ru.samples[1][1]), { ctx: 12, L: 1 });
    const l0 = L.evalAll().L;
    for (let i = 0; i < 120; i++) L.step();
    return { L, l0, l1: L.evalAll().L };
  };
  const a = make();
  const b = make();
  near(a.l0, a.L.base, 0.4, 'начало у ln V');
  assert.ok(a.l1 < a.l0 / 2, a.l0 + ' → ' + a.l1);
  assert.equal(a.l1, b.l1);
  assert.equal(a.L.sample(20, 0.5, 'к'), b.L.sample(20, 0.5, 'к'));
  for (const l of LANGS) {
    const t = LAB.textReport(a.L, l, a.L.heads(a.l1));
    assert.ok(t.length > 60 && !/undefined|NaN/.test(t), t);
    if (l !== 'ru') assert.doesNotMatch(t, CYR);
  }
});

test('свои слова и токены задачи: без позиций и маски порядок не важен, позиции и маска его возвращают, маска прячет будущее', () => {
  for (const l of LANGS) {
    const words = LAB.wordsOf(LAB.TXT[l].sample);
    const run = (exp, pos, mask) => {
      const o = { words, exp, pos, mask, seed: 1 };
      const r = LAB.exper(o);
      const t = LAB.wordsReport(r, o, l);
      assert.ok(t.length > 30 && !/undefined|NaN/.test(t), t);
      r.a.forEach((h) => h.al.forEach((row, i) => {
        near(row.reduce((s, v) => s + v, 0), 1, 1e-12, 'строка α');
        if (mask === 'causal') row.forEach((v, j) => assert.ok(j <= i || v === 0));
      }));
      return r.shift;
    };
    for (const exp of ['rev', 'swap']) {
      assert.ok(run(exp, 'none', 'none').every((v) => v === 0), 'перестановка');
      assert.ok(Math.max(...run(exp, 'sin', 'none')) > 0.01, 'позиции');
      assert.ok(Math.max(...run(exp, 'none', 'causal')) > 0.01, 'маска');
    }
    const s = run('last', 'sin', 'causal');
    assert.ok(s.slice(0, -1).every((v) => v === 0) && s[s.length - 1] > 0, 'будущее не влияет на прошлое');
  }
  for (const p of G.bankProblems('ru')) assert.ok(LAB.exper({ p, exp: 'rev', pos: 'none', mask: 'none' }).shift.every((v) => v === 0), p.key);
});

test('деление на √d_k: без него softmax насыщается, с ним — нет; выводы о цене на трёх языках', () => {
  const R = E.scaleRun();
  const o = R[R.length - 1];
  assert.equal(o.dk, 256);
  near(o.std, 16, 1, 'разброс ≈ √d_k');
  assert.ok(o.raw.max > 0.85 && o.sc.max < 0.45 && o.sc.g > 5 * o.raw.g);
  for (const l of LANGS) for (const t of [LAB.scaleReport(R, l), ...[256, 2048].map((T) => LAB.costReport({ T, d: 64, L: 4 }, E.cost({ T, d: 64, L: 4 }), l))]) {
    assert.ok(t.length > 60 && !/undefined|NaN/.test(t), t);
    if (l !== 'ru') assert.doesNotMatch(t, CYR);
  }
});

test('что убрать: «после такого же» выучивает только полная сеть, без позиций не найти первый символ', () => {
  const race = (task, T, max) => {
    const R = new E.Race({ task, T });
    while (R.it < max && R.runs[0].done == null) { R.step(); if (R.it % 10 === 0) R.measure(); }
    return R;
  };
  const of = (R, id) => R.runs.find((r) => r.id === id);
  const R = race('after', 6, 600);
  assert.ok(of(R, 'full').done != null, 'полная сеть научилась');
  for (const id of ['nopos', 'one', 'nores']) assert.ok(of(R, id).acc < 0.8, id + ': ' + of(R, id).acc);
  const F = race('first', 6, 300);
  assert.ok(of(F, 'full').done != null && of(F, 'nopos').acc < 0.7);
  for (const l of LANGS) {
    const t = LAB.raceReport(R, l);
    assert.ok(!/undefined|NaN/.test(t) && t.length > 100, t);
    if (l !== 'ru') assert.doesNotMatch(t, CYR);
  }
});

test('страницы и программа курса на трёх языках', () => {
  const tr = MC.course.trainer('transformer');
  assert.equal(tr.lesson, '8.3');
  for (const L of ['en', 'uz']) assert.ok(tr.i18n.title[L] && !CYR.test(tr.i18n.title[L] + tr.i18n.summary[L]), L);
  const files = { ru: 'trainers/transformer/index.html', en: 'en/trainers/transformer/index.html', uz: 'uz/trainers/transformer/index.html' };
  const shape = (html) => ({
    ids: [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]),
    math: (html.match(/\$/g) || []).length,
    code: [...html.matchAll(/<code>([^<]+)<\/code>/g)].map((m) => m[1]),
    tags: [...html.slice(html.indexOf('<body>')).matchAll(/<\/?[a-z0-9]+/g)].map((m) => m[0]),
  });
  const scripts = (html) => html.match(/data-scripts="([^"]+)"/)[1].split(',').map((q) => q.replace(/^.*\/(?=[^/]+\/[^/]+$)/, '').replace(/^transformer\//, ''));
  const ru = shape(read(files.ru));
  for (const [L, f] of Object.entries(files)) {
    assert.equal(MC.course.trainerHref('transformer', '', L), f);
    const html = read(f);
    assert.deepEqual(shape(html), ru, L);
    assert.deepEqual(scripts(html), scripts(read(files.ru)), L);
    for (const q of html.match(/data-scripts="([^"]+)"/)[1].split(',')) assert.ok(fs.existsSync(path.join(ROOT, path.dirname(f), q)), f + ': ' + q);
    assert.ok(html.includes(' ' + MC.transformerBank.length + ' '), f + ': число задач набора');
    const plain = html.replace(/<[^>]+>/g, '').replace(/\$\\sqrt\{?d_k\}?\$/g, '√d_k');
    for (const t of Object.values(LAB.TXT[L].tabs)) assert.ok(plain.includes(t), f + ': ' + t);
    if (L !== 'ru') assert.ok(!CYR.test(html), L + ': кириллица');
  }
  const names = new Set();
  for (const p0 of G.bankProblems('ru')) {
    const p = fresh(p0);
    for (const s of G.plan(p, 'guided', 'ru')) for (const f of s.fields) names.add(f.name || f.key);
    for (const g of G.data(p).given) names.add(g.name);
  }
  for (const n of ['x2_1', 'q2', 'k1', 'v1', 'h2', 's2_1', 'al2_1', 'qA2', 'alB2_1', 'wq_11', 'wk_21', 'wv_11', 'wo_12', 'wu', 'bu', 'yh', 'L', 'dO', 'gs2_1', 'gwq_11', 'wq_11_1']) assert.ok(names.has(n) && read(files.ru).includes(n), 'имя ' + n);
  const conf = MC.trainerConf;
  assert.equal(conf.core, G);
  assert.equal(conf.views, MC.transformerViews);
  assert.equal(conf.store, 'transformer-trainer');
  assert.equal(conf.host, 'tf');
});

test('формулы: у буквы не бывает двух верхних индексов (RMSNorm после обновления), в том числе у блоков из «Своего блока»', (t) => {
  const C = MC.transformerCustom;
  const rnd = Math.random;
  let z = 12345;
  Math.random = () => (z = (z * 16807) % 2147483647) / 2147483647; // повторяемые «случайные» числа блоков
  t.after(() => { Math.random = rnd; });
  const own = Object.keys(C.ARCH).map((k) => {
    const s = C.shape(clone(C.ARCH[k]));
    assert.ok(C.randomGood(s, 'ru'), k);
    return C.problemOf(s, 'ru').problem;
  });
  const rms = C.shape(Object.assign(clone(C.ARCH.gpt || C.ARCH[Object.keys(C.ARCH)[2]]), { norm: 'rms', steps: 1 }));
  assert.ok(C.randomGood(rms, 'ru'));
  for (const p of G.bankProblems('ru').concat(own, C.problemOf(rms, 'ru').problem)) {
    const tex = JSON.stringify(A.sheet(p, 'ru', 0, G.KIT)) + G.plan(p, 'guided', 'ru').map((s) => G.hints(p, s.key, 'ru', 'guided').join(' ')).join(' ');
    // x^{(1)}_{2}^{2} — KaTeX такую формулу не строит
    const bad = tex.match(/\^\{[^{}]*\}(_\{[^{}]*\}|_\w)?\^.{0,10}/);
    assert.equal(bad, null, (p.key || p.title) + ': ' + (bad && bad[0]));
  }
});

test('ответ: верное маленькое число, округлённое до одной значащей цифры, — просьба записать точнее, а не ошибка', () => {
  for (const L of LANGS) {
    const p = fresh(G.bankProblems(L).find((q) => q.key === 'tf-first'));
    solveAll(p, 'guided', L, (f) => G.answerText(p, f, L));
    const step = G.plan(p, 'guided', L).find((s) => s.key === 'loss_1');
    const f = step.fields.find((x) => x.key === 'L_1');
    const go = (src) => G.check(p, 'loss_1', Object.assign({}, p.st.in, { L_1: src }), L, 'guided', p.st).fields.L_1.status;
    assert.ok(f.value > 0.00025 && f.value < 0.0003);
    assert.equal(go('0.0003'), 'coarse');
    assert.equal(go('0.00027'), 'approx');
    assert.equal(go('0.0004'), 'wrong');
    assert.equal(go('-0.0003'), 'wrong');
  }
  assert.equal(G.KIT.sqTex(G.KIT.pn(-2e-5, 'ru')), '(-2\\cdot 10^{-5})^{2}');
  assert.equal(G.KIT.sqTex(G.KIT.pn(2e-5, 'ru')), '(2\\cdot 10^{-5})^{2}');
  assert.equal(G.KIT.ntex(-1.1e-16, 'ru'), '0');
  // в контрольной такой ответ засчитывается: совета там не видно
  const p = fresh(G.bankProblems('ru').find((q) => q.key === 'tf-first'));
  for (const s of G.plan(p, 'guided', 'ru')) for (const f of s.fields) p.st.in[f.key] = f.key === 'L_1' ? '0,0003' : G.answerText(p, f, 'ru');
  assert.equal(G.gradeExam([p], 'ru').right, 1);
});
