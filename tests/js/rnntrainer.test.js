// Тесты тренажёра «Рекуррентная сеть» (trainers/rnn): движок против центральной разности (U, W, b, V, c, h0, вход),
// встроенный набор на трёх языках (решается эталоном и записью через имена в обоих режимах, потери падают),
// типичные ошибки узнаются, подсказки без ответа, лист «Полная расшифровка» A–E сходится сам с собой; разбор по шагам,
// 3D-модель (пути величин, слагаемые = движок), «Своя сеть», лаборатория «Тест RNN» (градиенты ячеек, обучение, выводы), страницы.
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/backprop/bp.js', 'trainers/neural-net/mathbase.js', 'trainers/rnn/base.js',
  'trainers/neural-net/symbols.js', 'trainers/neural-net/wbw.js', 'trainers/rnn/rnn.js', 'trainers/rnn/texts.js', 'trainers/rnn/sheet.js', 'trainers/rnn/bank.js', 'trainers/rnn/rnntr.js', 'trainers/rnn/quant.js',
  'assets/js/cam3d.js', 'trainers/rnn/views.js', 'trainers/rnn/net3d.js', 'trainers/neural-net/sheet.js', 'trainers/neural-net/walkp.js', 'trainers/rnn/walk.js', 'trainers/rnn/cells.js', 'trainers/rnn/lab.js', 'trainers/rnn/custom.js']) require(path.join(ROOT, f));
const { arith } = require('./lib/arith.js');
const MC = globalThis.MC;
const G = MC.rnnTrainer._pure;
const A = MC.nnArch.rnn;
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
    assert.ok(r.ok, p.key + ' ' + mode + ' ' + how + ' ' + s.key + ' (' + L + '): ' + JSON.stringify(r.fields).slice(0, 400));
    p.st.ok[s.key] = 1;
  }
}

test('движок: градиенты U, W, b, V, c, начального состояния и входа совпадают с центральной разностью', () => {
  for (const p of G.bankProblems('ru')) {
    const s = p.rnn;
    const bw = A.run(s, 0)[0].bw;
    const h = 1e-6;
    const Lf = (q) => A.lossAll(q, A.forward(A.netOf(q), q)).L;
    const chk = (set, g, what) => {
      const n1 = clone(s);
      const n2 = clone(s);
      set(n1, h);
      set(n2, -h);
      const num = (Lf(n1) - Lf(n2)) / (2 * h);
      assert.ok(Math.abs(num - g) <= 1e-6 * Math.max(1, Math.abs(g)), p.key + ' ' + what + ': ' + g + ' ≠ ' + num);
    };
    for (const [m, gm] of [['U', bw.gU], ['W', bw.gW], ['V', bw.gV]]) s[m].forEach((row, i) => row.forEach((_, j) => chk((q, e) => { q[m][i][j] += e; }, gm[i][j], m + i + j)));
    for (const [m, gm] of [['b', bw.gb], ['c', bw.gc], ['h0', bw.gh0]]) s[m].forEach((_, i) => chk((q, e) => { q[m][i] += e; }, gm[i], m + i));
    s.x.forEach((row, t) => row.forEach((_, j) => chk((q, e) => { q.x[t][j] += e; }, bw.gx[t + 1][j], 'x' + (t + 1) + j)));
    // обрезка: длина вектора шага не больше порога
    if (s.clip > 0) assert.ok(bw.norm * bw.kap <= s.clip * (1 + 1e-12), p.key);
    else assert.equal(bw.kap, 1, p.key);
  }
});

test('набор: 16 задач трёх уровней на трёх языках, решаются эталоном и через имена в обоих режимах, потери падают', () => {
  assert.equal(MC.rnnBank.length, 16);
  for (const L of LANGS) {
    const ps = G.bankProblems(L);
    assert.equal(ps.length, 16, L);
    assert.deepEqual([...new Set(ps.map((p) => p.level))].sort(), [1, 2, 3], L);
    for (const p0 of ps) {
      if (L !== 'ru') assert.doesNotMatch(p0.title + p0.story + p0.idea + G.statement(fresh(p0), L, 'guided'), CYR, p0.key + ' ' + L);
      for (const mode of ['guided', 'free']) for (const how of ['num', 'expr']) solveAll(fresh(p0), mode, L, how);
    }
  }
  for (const raw of MC.rnnBank) {
    const v = G.validate(clone(raw), 'ru');
    assert.ok(v.ok, raw.key + ': ' + JSON.stringify(v.errors));
    const it = A.run(raw.rnn, Math.max(1, raw.rnn.steps));
    for (let n = 1; n < it.length; n++) assert.ok(it[n].L < it[n - 1].L, raw.key + ': потери выросли на шаге ' + n + ' ' + it.map((r) => r.L));
  }
  const S = MC.rnnBank.map((r) => r.rnn);
  for (const [what, ok] of [['tanh', S.some((s) => s.act === 'tanh')], ['сигмоида', S.some((s) => s.act === 'sig')], ['ReLU', S.some((s) => s.act === 'relu')], ['ответ на каждом шаге', S.some((s) => s.mode === 'all')],
    ['softmax', S.some((s) => s.out === 'softmax')], ['обрезка сработала', S.some((s) => s.clip > 0 && A.run(s, 0)[0].bw.kap < 1)], ['h0 ≠ 0', S.some((s) => s.h0.some(Boolean))], ['два шага обучения', S.some((s) => s.steps === 2)],
    ['четыре шага времени', S.some((s) => s.x.length === 4)], ['состояние из двух чисел', S.some((s) => s.W.length === 2)], ['сигмоида с MSE', S.some((s) => s.out === 'sig' && s.loss === 'mse')]]) assert.ok(ok, what);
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
  assert.ok(seen > 300, 'проверено ошибок: ' + seen);
  for (const w of Object.keys(A.tables.CAT_OF)) if (w !== 'rnKapUp') assert.ok(whys.has(w), 'ошибка не встречается в наборе: ' + w);
  for (const L of LANGS) for (const w of new Set([...whys, ...Object.keys(A.tables.CAT_OF)])) assert.ok(G.WRONG[L][w], L + ': нет текста ошибки ' + w);
});

test('подсказки: под устройство задачи и без ответа; справка у каждого поля на трёх языках', () => {
  const num = (L, v) => String(+(+v).toFixed(4)).replace('-', '').replace('.', L === 'en' ? '.' : '{,}');
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) for (const mode of ['guided', 'free']) {
    const p = fresh(p0);
    for (const s of G.plan(p, mode, L)) {
      const h = G.hints(p, s.key, L, mode);
      assert.ok(typeof h[0] === 'string' && h[0].length > 10 && !/undefined|=>/.test(h[0]), p.key + ' ' + s.key + ' ' + L);
      if (L !== 'ru') assert.ok(!CYR.test(h.join(' ')), p.key + ' ' + s.key + ' ' + L);
      for (const f of s.fields) {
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
    const sm = A.summary(p, L, G.KIT);
    assert.equal(sm.rows.length, p.rnn.steps + 1, p.key);
  }
});

test('лист «Полная расшифровка»: блоки A–E, шаги ленты, арифметика строк', () => {
  const val = (t) => { // число в конце строки поэлементной записи
    const m = /= (-?[\d{},.]+(?:\\cdot 10\^\{-?\d+\})?)$/.exec(t);
    return m ? Number(m[1].replace(/\{,\}/g, '.').replace(/\\cdot 10\^\{(-?\d+)\}/, 'e$1')) : null;
  };
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = fresh(p0);
    const keys = new Set(G.data(p).steps.map((s) => s.key));
    for (let n = 0; n < Math.max(1, G.updatesOf(p)); n++) {
      const sh = A.sheet(p, L, n, G.KIT);
      assert.deepEqual(sh.blocks.map((b) => b.key), ['A', 'B', 'C', 'D', 'E'], p.key);
      for (const b of sh.blocks) for (const it of b.items) {
        const where = p.key + ' ' + L + ' ' + it.title;
        assert.ok(it.lines.length && it.lines.every((l) => typeof l.tex === 'string' && l.tex && !/undefined|NaN/.test(l.tex) && ['m', 'e'].includes(l.form)), where);
        for (const k of it.steps) if (n < p.rnn.steps) assert.ok(keys.has(k), p.key + ': шаг ' + k);
        if (L !== 'ru') assert.doesNotMatch(it.title + it.lines.map((l) => l.tex + JSON.stringify(l.more || '')).join(' '), CYR, where);
        for (const l of it.lines) if (l.more && l.more.length && l.form === 'e') {
          const a = val(l.tex);
          const z = val(l.more[l.more.length - 1].tex || '');
          if (a !== null && z !== null) assert.ok(Math.abs(a - z) <= 1.1e-4 * Math.max(1, Math.abs(a)), where + ': ' + l.tex + ' | ' + l.more[l.more.length - 1].tex);
        }
      }
    }
  }
});

/** Формулы строки листа, разбора или «Подробнее» — вместе с вложенными. */
function texts(l, out = []) {
  if (!l) return out;
  const src = l.text === true ? l.tex : typeof l.text === 'string' ? l.text : null;
  if (src) (src.match(/\$[^$]*\$/g) || []).forEach((x) => out.push(x.slice(1, -1)));
  else if (l.tex) out.push(l.tex);
  (l.more || []).forEach((m) => texts(m, out));
  return out;
}

test('«Что по чему»: любая пара величин развёрнутой сети — сумма по путям совпадает со сдвигом, накопленные — с BPTT', () => {
  const W = MC.nnWbw;
  let pairs = 0;
  for (const p0 of G.bankProblems('ru')) {
    const p = fresh(p0);
    for (let n = 0; n < Math.max(1, G.updatesOf(p)); n++) {
      const M = W.model(p, n);
      const r = A.run(p.rnn, n)[n];
      const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
      assert.ok(near(M.g.L, r.L), p.key + ': L');
      for (const T of M.ids) for (const B of M.ids) {
        if (!M.BY[T].in || B === T) continue;
        const v = W.deriv(M, T, B);
        const c = W.nudge(M, T, B);
        assert.ok(Math.abs(c.q - v) <= 2e-5 * Math.max(1, Math.abs(v)), p.key + ' n=' + n + ': ∂' + T + '/∂' + B + ' = ' + v + ', сдвиг ' + c.q);
        if (v === 0 && W.dependsOn(M, T, B)) assert.ok(W.zeroWhy(M, T, B), p.key + ' ' + T + ' ' + B);
        pairs++;
      }
      const bar = W.backward(M);
      const d = M.dm;
      for (const x of M.nodes) {
        assert.ok(near(bar[x.id], W.deriv(M, 'L', x.id)), p.key + ' ' + x.id);
        const [i, j, b, t] = [x.i - 1, x.j - 1, r.bw, x.t];
        const e = { z: () => b.dz[t][i], h: () => b.gh[t][i], h0: () => b.gh0[i], x: () => b.gx[t][i], u: () => b.gU[i][j], w: () => b.gW[i][j], b: () => b.gb[i], v: () => b.gV[i][j], c: () => b.gc[i], o: () => b.dO[t][i] }[x.role];
        if (e) assert.ok(near(bar[x.id], e()), p.key + ' ' + x.id + ': ' + bar[x.id] + ' ≠ ' + e());
      }
      assert.equal(new Set([].concat(...W.stages(M))).size, M.ids.length, p.key + ': все величины — в шагах обратного прохода');
      // схема: у каждой величины есть место, у общего веса — точка на каждом шаге времени, ничего не вылезает
      for (const width of [340, 720, 1100]) {
        const Lt = W.layout(M, width);
        for (const id of M.ids) assert.ok(Lt.P[id], id);
        assert.equal(Lt.inst.filter((q) => q.id === 'w.1.1').length, d.T, p.key);
        for (const { id, p: q } of Lt.inst) assert.ok(q.x - q.w / 2 >= 0 && q.x + q.w / 2 <= Lt.W && q.y - q.h / 2 >= 0 && q.y + q.h / 2 <= Lt.H, p.key + ' ' + id + ' ' + width);
        const boxes = Lt.inst.filter((q) => q.p.shape === 'box');
        boxes.forEach((a, k) => boxes.slice(k + 1).forEach((q) => assert.ok(Math.abs(a.p.x - q.p.x) >= (a.p.w + q.p.w) / 2 || Math.abs(a.p.y - q.p.y) >= (a.p.h + q.p.h) / 2, p.key + ': ' + a.id + ' поверх ' + q.id)));
      }
      for (const row of M.final(bar, (x) => x.toFixed(3))) assert.doesNotMatch(row, /undefined|NaN/);
    }
  }
  assert.ok(pairs > 4000, 'пар ' + pairs);
  // путь общего веса памяти к потерям — по одному через каждый шаг времени
  const p3 = fresh(G.bankProblems('ru').find((q) => q.key === 'rn-fade-t3'));
  const M3 = W.model(p3, 0);
  assert.equal(W.countPaths(M3, 'w.1.1', 'L'), 3);
  assert.equal(W.kind(M3, 'z.2.1', 'w.1.1'), 'local');
  assert.equal(W.countPaths(M3, 'w.1.1', 'z.2.1'), 2);
  for (const L of LANGS) {
    const t = W.ADAPT.rnn.text(L);
    if (L !== 'ru') assert.doesNotMatch(t.hint + t.fin + t.xNote + ['in', 'pc', 'po', 'y', 'L', 't2'].map(t.grpName).join(), CYR);
    assert.ok(['in', 'pc', 'po', 'y', 'L', 't2'].every((k) => t.grpName(k)));
  }
});

test('величины в формулах: разметка не меняет формулу, у каждой — карточка на трёх языках, арифметика карточек и листа сходится', () => {
  const S = MC.nnSym;
  const p = fresh(G.bankProblems('ru').find((q) => q.key === 'rn-state2'));
  const c = S.ctxOf(p, 0);
  assert.deepEqual(S.keysIn(S.mark(String.raw`\frac{\partial L}{\partial w_{12}} = \delta_{1,1}h_{0,2} + \delta_{2,1}h_{1,2}`, c)), ['g.w.1.2@0', 'L@0', 'w.1.2@0', 'g.z.1.1@0', 'h.0.2@0', 'g.z.2.1@0', 'h.1.2@0']);
  assert.deepEqual(S.keysIn(S.mark(String.raw`\mathbf h_{2} = \tanh(\mathbf z_{2})`, c)), ['H.2@0', 'Z.2@0']);
  assert.deepEqual(S.keysIn(S.mark(String.raw`W^{\mathsf T}\boldsymbol\delta_{2}`, c)), ['W@0', 'g.Z.2@0']);
  let cards = 0;
  let eqs = 0;
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const q = fresh(p0);
    const keys = new Set(G.data(q).steps.map((s) => s.key));
    const seen = new Set();
    for (let n = 0; n < Math.max(1, G.updatesOf(q)); n++) {
      const cx = S.ctxOf(q, n);
      for (const b of A.sheet(q, L, n, G.KIT).blocks) for (const it of b.items) for (const l of it.lines) for (const tx of texts(l)) {
        const mk = S.mark(tx, cx);
        assert.equal(mk.replace(/\\htmlData\{nn=[^}]+\}/g, '').replace(/[{}]/g, ''), tx.replace(/[{}]/g, ''), q.key + ': ' + tx);
        S.keysIn(mk).forEach((k) => seen.add(k));
        const r = arith(tx);
        eqs += r.checked;
        assert.equal(r.bad, null, q.key + ' ' + it.title + ': ' + tx + ' — ' + r.bad);
      }
    }
    const list = [...seen];
    assert.ok(list.length > 12, q.key);
    for (let i = 0; i < list.length; i++) {
      const k = list[i];
      const D = S.info(q, k, L, G.KIT);
      assert.ok(D, q.key + ' ' + L + ': нет карточки ' + k);
      cards++;
      assert.doesNotMatch(JSON.stringify(D), /NaN|undefined|Infinity/, q.key + ' ' + k + JSON.stringify(D));
      assert.ok(D.kind && D.what && D.name && D.value && S.ADAPT.rnn.kindOf(k, L), q.key + ' ' + k);
      if (L !== 'ru') assert.doesNotMatch(D.kind + D.what + D.notes.join(''), CYR, k);
      for (const c0 of D.concepts) assert.ok(MC.nnBase.CONCEPTS[c0], k + ': понятие ' + c0);
      if (D.step && +D.step.split('_')[1] < q.rnn.steps) assert.ok(keys.has(D.step), q.key + ' ' + k + ': шаг ' + D.step);
      for (const f of D.from) {
        const r = arith(f);
        eqs += r.checked;
        assert.equal(r.bad, null, q.key + ' ' + L + ' ' + k + ': ' + f + ' — ' + r.bad);
      }
      for (const n of [...D.parts, ...D.used]) if (!seen.has(n)) { seen.add(n); list.push(n); }
    }
  }
  assert.ok(cards > 3000 && eqs > 5000, 'карточек ' + cards + ', равенств ' + eqs);
});

test('«Математическая база»: понятия рекуррентных сетей на трёх языках, понятия листа существуют', () => {
  const B = MC.nnBase;
  for (const id of ['rcell', 'rstate', 'unroll', 'sharedw', 'bptt', 'vanish', 'clipping', 'tbptt']) {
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

/* ---------------------------------------------------------------- тексты модулей */
const P2 = new Proxy({}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 2 : k === Symbol.iterator ? undefined : k === 'list' || k === 'done' || k === 'rest' ? [] : 2) });
/** Все строки объекта текстов; функции вызываются с «числом» 2 в любом поле. */
function strings(o, out = []) {
  if (typeof o === 'string') out.push(o);
  else if (typeof o === 'function') strings(o(P2, P2, P2, P2), out);
  else if (Array.isArray(o)) o.forEach((x) => strings(x, out));
  else if (o && typeof o === 'object') Object.values(o).forEach((x) => strings(x, out));
  return out;
}
const shapeKeys = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, shapeKeys(o[k])])) : Array.isArray(o) ? o.length : typeof o);
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, m + ': ' + a + ' ≠ ' + b);

test('тексты рисунка, разбора, 3D-модели, «Своей сети» и лаборатории: одна форма на трёх языках, без кириллицы в переводах', () => {
  for (const [name, T] of Object.entries({ views: MC.rnnViews.TXT, walk: MC.rnnWalk.TX, net3d: MC.rnn3D.TXT, custom: MC.rnnCustom.STR, lab: MC.rnnLab.TXT })) {
    for (const L of ['en', 'uz']) {
      assert.deepEqual(shapeKeys(T[L]), shapeKeys(T.ru), name + ' ' + L);
      for (const q of strings(T[L])) assert.doesNotMatch(q, CYR, name + ' ' + L);
    }
  }
});

test('разбор по шагам: число шагов задаёт сеть, шаги ссылаются на ленту, равенства сходятся, три языка одной формы', () => {
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = fresh(p0);
    const d = A.dims(p.rnn);
    const keys = new Set(G.plan(p, 'guided', L).map((q) => q.key));
    const ru = G.bankProblems('ru').find((q) => q.key === p.key);
    for (let n = 0; n < Math.max(1, G.updatesOf(p)); n++) {
      const W = MC.rnnWalk.walkOf(p, L, n, G.KIT);
      const R = MC.rnnWalk.walkOf(ru, 'ru', n, G.KIT);
      assert.equal(W.steps.length, W.count, p.key);
      assert.equal(W.count, R.count, p.key + ' ' + L);
      assert.ok(W.count >= 2 * d.T + 6, p.key + ': не короче прохода туда и обратно');
      W.steps.forEach((x, k) => {
        assert.equal(x.n, k + 1);
        for (const q of x.keys || []) assert.ok(keys.has(q) || !p.rnn.steps, p.key + ': шаг ленты ' + q);
        if (k) assert.ok(x.keys.some((q) => keys.has(q)), p.key + ': шаг закрыт, пока не решён');
        assert.equal((x.lines || []).length, (R.steps[k].lines || []).length, p.key + ' шаг ' + (k + 1) + ' ' + L);
        if (L !== 'ru') assert.doesNotMatch(JSON.stringify(x), CYR, p.key + ' шаг ' + (k + 1) + ' ' + L);
        for (const l of x.lines || []) if (l.tex) for (const e of arith(l.tex)) assert.ok(e.ok, p.key + ' шаг ' + (k + 1) + ': ' + l.tex);
      });
    }
  }
});

/** На обзоре клетки не закрывают друг друга: доля перекрытия проекций — не больше 12 % меньшей клетки. */
function noOverlap(p) {
  const D3 = MC.rnn3D;
  const { FOV, YAW, PITCH } = D3.CAM;
  for (const vert of [false, true]) {
    const S = D3.scene(p, 0, vert);
    const [W, H] = vert ? [330, 600] : [720, 540];
    const P = MC.cam3d.projector(MC.cam3d.fitCam(D3.corners(S.cells), YAW.d3 * (vert ? 0.6 : 1), PITCH.d3, W, H, FOV), W, H);
    const B = S.cells.map((c) => {
      const [x, y, z] = c.pos;
      const m = P(c.pos);
      return { id: c.id, x: m.x, y: m.y, w: Math.abs(P([x + c.w / 2, y, z]).x - P([x - c.w / 2, y, z]).x), h: Math.abs(P([x, y + c.h / 2, z]).y - P([x, y - c.h / 2, z]).y) };
    });
    const side = (u, v, a, b) => Math.max(0, Math.min(u + a / 2, v + b / 2) - Math.max(u - a / 2, v - b / 2));
    B.forEach((a, i) => B.slice(0, i).forEach((b) => {
      const f = (side(a.x, b.x, a.w, b.w) * side(a.y, b.y, a.h, b.h)) / Math.min(a.w * a.h, b.w * b.h);
      assert.ok(f <= 0.12, (p.key || 'сеть 3–3–3') + (vert ? ' (узкий экран)' : '') + ': ' + a.id + ' закрывает ' + b.id + ' на ' + Math.round(f * 100) + ' %');
    }));
  }
}

test('3D-модель: каждая величина на своём месте, путь — ровно прошлое и будущее, слагаемые складываются в числа движка', () => {
  const D3 = MC.rnn3D;
  for (const p of G.bankProblems('ru')) {
    const d = A.dims(p.rnn);
    for (const vert of [false, true]) {
      const S = D3.scene(p, 0, vert);
      for (const x of S.M.nodes) assert.ok(S.POS[x.id], p.key + ': ' + x.id);
      const seen = new Set();
      S.cells.forEach((c) => { const k = c.pos.map((v) => v.toFixed(2)).join(); assert.ok(!seen.has(k), p.key + ': клетки не совпадают ' + c.id); seen.add(k); });
      assert.equal(S.frames.length, d.T);
      // вся сеть — в кадре
      for (const [W, H] of [[720, 480], [330, 600]]) {
        const pts = D3.corners(S.cells);
        const P = MC.cam3d.projector(MC.cam3d.fitCam(pts, 0.5, 0.3, W, H), W, H);
        for (const q of pts.map(P)) assert.ok(q.x >= 0 && q.x <= W && q.y >= 0 && q.y <= H, p.key + ': в кадре');
      }
    }
    noOverlap(p);
    const { M } = D3.scene(p, 0);
    for (let t = 1; t <= d.T; t++) {
      const q = D3.path(M, 'h.' + t + '.1');
      for (let s = 1; s <= d.T; s++) {
        assert.equal(q.back.has('x.' + s + '.1'), s <= t, p.key + ': вход ' + s + ' в прошлом h' + t);
        if (s > t) assert.ok(q.fwd.has('h.' + s + '.1') , p.key + ': h' + s + ' в будущем h' + t);
        else assert.ok(!q.fwd.has('h.' + s + '.1'));
      }
      assert.ok(q.back.has('w.1.1') && !q.back.has('v.1.1') && q.fwd.has('L'));
    }
    for (const x of M.nodes) {
      const sum = (list) => list.reduce((a, q) => a + q.v, 0);
      const fw = D3.terms(M, x.id, false);
      if (fw.length) near(sum(fw), M.g[x.id], 1e-9, p.key + ' ' + x.id);
      const bw = D3.terms(M, x.id, true);
      if (bw.length && M.bar[x.id] != null) near(sum(bw), M.bar[x.id], 1e-9, p.key + ' ∂L/∂' + x.id);
    }
    for (const phase of ['fw', 'bw', 're']) for (const L of LANGS) {
      const st = D3.passStages(p, 0, phase, L);
      assert.ok(st.length >= d.T * 2);
      const times = st.filter((q) => q.time).map((q) => q.time);
      assert.deepEqual(times, times.slice().sort((a, b) => (phase === 'bw' ? b - a : a - b)), p.key + ': порядок времени ' + phase);
      st.forEach((q) => assert.ok(q.ids.length && q.label && q.detail, q.key));
    }
  }
  // самая большая сеть, которую можно собрать: 4 шага, 3 входа, 3 нейрона, 3 ответа на каждом шаге
  const m3 = [[0.5, 0.1, -0.2], [0.3, 0.4, 0.1], [-0.1, 0.2, 0.6]];
  const one = (k) => [0, 1, 2].map((q) => +(q === k));
  noOverlap({ kind: 'rnn', rnn: { x: [0, 1, 2, 0].map(one), h0: [0, 0, 0], U: m3, W: m3, b: [0, 0, 0], V: m3, c: [0, 0, 0], act: 'tanh', out: 'softmax', loss: 'ce', mode: 'all', y: [1, 2, 0, 1].map(one), clip: 0, eta: 0.1, steps: 0, labels: null } });
});

test('рисунок: нерешённые числа скрыты, в задаче без обновления новые веса открываются вместе с градиентом', () => {
  const V = MC.rnnViews;
  for (const p0 of G.bankProblems('ru')) {
    const p = fresh(p0);
    const plan = G.plan(p, 'guided', 'ru');
    let k = V.knownFn(p, 'guided', 'ru');
    plan.forEach((q) => assert.ok(!k(q.key), p.key + ' ' + q.key));
    assert.ok(!k('uh_0') && !k('uv_0') && !k('s1_1'), p.key);
    p.st.ok = Object.fromEntries(plan.map((q) => [q.key, 1]));
    k = V.knownFn(p, 'guided', 'ru');
    assert.ok(k('uh_0') && k('s1_1') && k('loss_0'), p.key);
    for (const q of plan) assert.ok(V.PHASES.concat('re').includes(V.phaseOfKey(q.key, Math.max(1, G.updatesOf(p))).phase), q.key);
  }
});

test('«Своя сеть»: случайные числа для разных устройств проходят проверку тренажёра', () => {
  const C = MC.rnnCustom;
  let made = 0;
  for (const T of [2, 4]) for (const nH of [1, 3]) for (const act of A.ACTS) for (const [out, loss, nO] of [['id', 'mse', 1], ['sig', 'bce', 1], ['softmax', 'ce', 3]]) for (const mode of ['last', 'all']) {
    const s = C.shape(Object.assign({}, C.DEF, { T, nI: 1, nH, nO, act, out, loss, mode }));
    C.randomGood(s, 'ru');
    const v = G.validate({ kind: 'rnn', title: 'Т', statement: '', rnn: C.specOf(s) }, 'ru');
    if (v && (v.problem || v.ok || v.p)) made++;
    else if (A.LIM.par >= A.dims(C.specOf(s)).nPar) assert.fail(JSON.stringify([T, nH, act, out, mode, v]).slice(0, 300));
  }
  assert.ok(made > 20, String(made));
});

/* ---------------------------------------------------------------- «Тест RNN» */
const CL = MC.rnnCells;
const LAB = MC.rnnLab;

test('ячейки RNN, GRU и LSTM: градиенты всех параметров и начальной памяти совпадают с центральной разностью', () => {
  const xs = [0, [0.3, -0.5, 1], 2, 1, [0.2, 0.1, 0.4]];
  const w = [[0.3, -1], null, [1, 0.5], null, [2, -0.7]];
  for (const type of CL.TYPES) {
    const net = new CL.Net({ type, I: 3, H: 4, O: 2, seed: 3 });
    const s0 = { h: Float64Array.from([0.1, -0.2, 0.3, 0.4]), c: Float64Array.from([0.5, 0.1, -0.3, 0.2]) };
    const f = () => net.forward(xs, s0).reduce((a, q, t) => a + (w[t] ? q.o[0] * w[t][0] + q.o[1] * w[t][1] : 0), 0);
    const bw = net.backward(net.forward(xs, s0), w);
    const chk = (arr, i, g, what) => {
      const v = arr[i];
      arr[i] = v + 1e-5;
      const a = f();
      arr[i] = v - 1e-5;
      const b = f();
      arr[i] = v;
      near((a - b) / 2e-5, g, 1e-7, type + ' ' + what);
    };
    for (const k of CL.NAMES) for (let i = 0; i < net.P[k].length; i++) chk(net.P[k], i, bw.G[k][i], k + i);
    for (let i = 0; i < 4; i++) {
      chk(s0.h, i, bw.dh0[i], 'h0');
      if (type === 'lstm') chk(s0.c, i, bw.dc0[i], 'c0');
    }
  }
});

test('обозначения: векторы полужирные, при размере 1 — буквы без транспонирования, линейный выход — ŷ', () => {
  const by = (k) => G.bankProblems('ru').find((p) => p.key === k).rnn;
  const V = by('rn-lang3');
  const S = by('rn-first-t2');
  const F = String.raw`\frac{\partial L}{\partial h_t} = V^{\mathsf T}\delta^{\circ}_t + W^{\mathsf T}\delta_{t+1}, \delta_t = h\odot\varphi'(z_t)`;
  assert.equal(A.vecTex(F, V), String.raw`\frac{\partial L}{\partial \mathbf h_t} = V^{\mathsf T}\boldsymbol\delta^{\circ}_t + W^{\mathsf T}\boldsymbol\delta_{t+1}, \boldsymbol\delta_t = \mathbf h\odot\varphi'(\mathbf z_t)`);
  assert.equal(A.vecTex(F, S), String.raw`\frac{\partial L}{\partial h_t} = v\delta^{\circ}_t + w\delta_{t+1}, \delta_t = h\cdot\varphi'(z_t)`);
  assert.equal(A.vecTex(String.raw`\sum_t\delta_t x_t^{\mathsf T} + \delta_{t,i}h_{t,j} + v_{ij} + \hat y_i`, V), String.raw`\sum_t\boldsymbol\delta_t \mathbf x_t^{\mathsf T} + \delta_{t,i}h_{t,j} + v_{ij} + \hat y_i`);
  assert.equal(A.vecTex(String.raw`\frac{\partial L}{\partial o} = \operatorname{softmax}(\mathbf h_t)`, S), String.raw`\frac{\partial L}{\partial \hat y} = \operatorname{softmax}(h_t)`);
  for (const L of LANGS) {
    for (const p of G.bankProblems(L)) {
      G.stOf(p);
      const d = A.dims(p.rnn);
      const K = { ntex: (v, l, q) => G.num(v, l, q), pn: (v, l, q) => G.num(v, l, q), sqTex: G.KIT.sqTex };
      const texts = [A.statement(p, L, K).formula.replace(/^|$/g, '$')].concat(A.howto(p, L).items);
      for (const s of G.plan(p, 'guided', L)) {
        const intro = G.stepIntro(p, s, L);
        assert.ok(intro.length > 20 && !/undefined|\[object/.test(intro), p.key + ' ' + s.key + ': ' + intro);
        texts.push(s.title, intro, G.hints(p, s.key, L)[0], A.explain(p, s, L, K));
      }
      for (const b of A.sheet(p, L, 0, K).blocks) for (const i of b.items) texts.push(i.title);
      const T = texts.join(' ');
      // вектор целиком — z_t, h_t, δ_t без номера элемента
      const plain = [...T.matchAll(/\$[^$]+\$/g)].map((m) => m[0]).join(' ').replace(/\\varphi'\(z\)/g, '');
      assert.equal(/(^|[^f])\s[zh]_(t|\{t-1\})/.test(plain.replace(/\\mathbf [zh]/g, '')), d.nH === 1, p.key + ' ' + L);
      assert.equal(/\\mathbf [zhb]|\\boldsymbol\\delta(?!\^)/.test(plain), d.nH > 1, p.key + ' ' + L);
      if (p.rnn.h0.some(Boolean)) assert.doesNotMatch(T, /память ещё пуста|still empty|hali bo‘sh/);
    }
  }
});

test('своя последовательность: состояния — как у движка задачи, влияние входа — как у разностной производной', () => {
  for (const p of G.bankProblems('ru')) {
    const s = p.rnn;
    const R = CL.rollout(s, s.x);
    const fw = A.forward(A.netOf(s), s);
    for (let t = 1; t <= R.T; t++) R.h[t].forEach((v, i) => near(v, fw.h[t][i], 1e-12, p.key + ' h' + t));
    s.x.forEach((r, t) => r.forEach((v, j) => {
      const a = clone(s.x);
      const b = clone(s.x);
      a[t][j] += 1e-6;
      b[t][j] -= 1e-6;
      const [ha, hb] = [CL.rollout(s, a).h[R.T], CL.rollout(s, b).h[R.T]];
      ha.forEach((q, i) => near((q - hb[i]) / 2e-6, R.J[t + 1][i][j], 1e-6, p.key + ' ∂h/∂x' + t));
    }));
  }
  const xs = LAB.KINDS.imp(12, 1);
  const infl = (id) => CL.rollout(LAB.cellOf(id, 'relu'), xs).infl;
  near(infl('keep')[1], 1, 1e-12, 'w = 1 с ReLU хранит');
  near(infl('fade')[1], 0.5 ** 11, 1e-12, 'w = 0,5 угасает');
  near(infl('boom')[1], 1.5 ** 11, 1e-9, 'w = 1,5 взрывается');
  assert.equal(infl('zero')[1], 0);
  const say = (id, L) => LAB.seqReport(CL.rollout(LAB.cellOf(id, 'relu'), xs), L).join(' ');
  // w = 0 и последний вход 0: ReLU выключен, не влияет ни один вход — об этом сказано прямо, без «сильнее всего»
  for (const [L, re] of [['ru', /Ни один вход/], ['en', /No input affects/], ['uz', /hech bir kirish/]]) assert.match(say('zero', L), re);
  assert.doesNotMatch(say('zero', 'ru'), /Сильнее всего/);
  assert.match(LAB.seqReport(CL.rollout(LAB.cellOf('zero', 'tanh'), xs), 'ru').join(' '), /ничего/);
  assert.match(LAB.seqReport(CL.rollout(LAB.cellOf('fade', 'tanh'), xs), 'ru').join(' '), /меньше 1\u00a0% от самого сильного/);
  assert.match(say('keep', 'ru'), /ещё в памяти/);
  assert.match(say('boom', 'en'), /amplifies/);
  const e = { kind: 'ch', t: 1, d: 0.1 };
  const cell = LAB.cellOf('keep', 'relu');
  assert.match(LAB.seqReport(CL.rollout(cell, xs), 'en', e, CL.rollout(cell, LAB.variant(xs, e)))[1], /moved by 0\.1\. The derivative predicted 0\.1\./);
  assert.deepEqual(LAB.parseSeq('1; 0,5; −2', 1), [[1], [0.5], [-2]]);
  assert.deepEqual(LAB.parseSeq('1 0; 0,5 1', 2), [[1, 0], [0.5, 1]]);
  for (const bad of ['', '1; два', '1 2; 3', Array(41).fill('1').join(';')]) assert.equal(LAB.parseSeq(bad, 1), null, bad);
  for (const L of LANGS) assert.deepEqual(LAB.parseSeq(LAB.seqText([[1], [-0.5], [0.25]], L), 1), [[1], [-0.5], [0.25]], L);
});

test('обучение на тексте: потери начинаются у ln V и падают, сеть запоминает короткий текст, опыт повторяется', () => {
  assert.equal(CL.prepText('коротко').err, 'short');
  assert.equal(CL.prepText('а'.repeat(30)).err, 'same');
  assert.equal(CL.prepText(Array.from({ length: 60 }, (_, i) => String.fromCharCode(0x410 + i)).join('')).err, 'vocab');
  assert.equal([...CL.prepText('аб '.repeat(400)).text].length, CL.TEXT_MAX);
  for (const L of LANGS) for (const [, t] of LAB.TXT[L].samples) assert.equal(CL.prepText(t).err, null, L);
  const P = CL.prepText('карл у клары украл кораллы, а клара у карла украла кларнет.');
  const run = (type) => {
    const T = new CL.TextLab(P, { type, H: 24, lr: 0.01, k: 16 });
    const first = T.step().L;
    near(first, T.base, 0.4, type + ': до обучения потери ≈ ln V');
    for (let i = 0; i < 500; i++) T.step();
    return T;
  };
  for (const type of ['gru', 'lstm']) {
    const T = run(type);
    assert.ok(T.smooth < 0.15 && T.accuracy() > 0.95, type + ': ' + T.smooth);
    assert.equal(T.sample(20, 0, 'карл'), P.text.slice(0, 24), type + ' дописывает текст');
    assert.match(LAB.textReport(T, 'ru'), /заучивание/);
  }
  assert.equal(run('gru').smooth, run('gru').smooth);
  const bad = new CL.TextLab(P, { type: 'relu', H: 16, lr: 1e200, clip: 0 });
  for (let i = 0; i < 20; i++) bad.step();
  assert.ok(bad.bad);
  assert.match(LAB.textReport(bad, 'ru'), /бесконечн/);
});

test('путь градиента: затухает у RNN с малым W, взрывается у ReLU с большим, LSTM с «помнить» доносит; обрезка ограничивает норму', () => {
  const F = (type, scale, forget = 1, clip = 0) => CL.gradFlow({ type, scale, forget, clip, T: 30 });
  assert.equal(LAB.kindOf(F('rnn', 0.5).ratio[0]), 'gone');
  assert.equal(LAB.kindOf(F('relu', 2).ratio[0]), 'boom');
  assert.ok(F('lstm', 1, 3).ratio[0] > 0.1);
  assert.ok(F('gru', 1, 3).ratio[0] > 30 * F('rnn', 1).ratio[0]);
  near(F('relu', 2).ratio[29], 1, 1e-12, 'последний шаг');
  assert.equal(F('relu', 2, 1, 5).gc, 5);
  near(F('rnn', 1).per ** 29, F('rnn', 1).ratio[0], 1e-9, 'множитель за шаг');
  const all = (c) => CL.TYPES.map((t) => F(t, 2, 1, c));
  assert.match(LAB.gradReport(all(0), 0, 'ru'), /Включите обрезку/);
  assert.match(LAB.gradReport(all(5), 5, 'ru'), /ограничила/);
});

test('кто дольше помнит: ответы задач верны, на 40 шагах GRU и LSTM учатся, а обычная RNN — нет', () => {
  const rnd = CL.mulberry32(1);
  for (let i = 0; i < 50; i++) {
    const a = CL.example('first', 12, rnd);
    assert.equal(a.x.length, 12);
    assert.equal(a.x[0], a.y);
    assert.ok(a.x.slice(1).every((v) => v >= 2));
    const b = CL.example('major', 12, rnd);
    assert.equal(b.x.length, 13);
    assert.equal(b.y, b.x.filter((v) => v === 1).length > 6 ? 1 : 0);
  }
  const R = new CL.Race({ task: 'first', T: 40, forget: 3 });
  assert.match(LAB.raceReport(R, 'ru'), /50 %/);
  for (let i = 1; i <= 150; i++) {
    R.step();
    if (i % 10 === 0) R.measure();
  }
  const by = Object.fromEntries(R.runs.map((r) => [r.type, r]));
  assert.ok(by.gru.done != null && by.lstm.done != null && by.rnn.done == null, JSON.stringify(R.runs.map((r) => [r.type, r.acc])));
  assert.match(LAB.raceReport(R, 'ru'), /мешает затухание/);
  // научились все: вывод зависит от того, насколько RNN отстала и есть ли куда удлинять
  const all = (rnn, T) => ({ it: 1000, T, runs: [['rnn', rnn], ['gru', 60], ['lstm', 90]].map(([type, done]) => ({ type, done, acc: 1 })) });
  assert.match(LAB.raceReport(all(930, 40), 'ru'), /в 16 раз больше обновлений/);
  assert.match(LAB.raceReport(all(240, 40), 'ru'), /в 4 раза больше/);
  assert.match(LAB.raceReport(all(70, 20), 'ru'), /Увеличьте число шагов/);
  assert.doesNotMatch(LAB.raceReport(all(70, 40), 'ru'), /Увеличьте/);
});

test('страницы и программа курса на трёх языках', () => {
  const tr = MC.course.trainer('rnn');
  assert.equal(tr.lesson, '8.3');
  for (const L of ['en', 'uz']) assert.ok(tr.i18n.title[L] && !CYR.test(tr.i18n.title[L] + tr.i18n.summary[L]), L);
  const files = { ru: 'trainers/rnn/index.html', en: 'en/trainers/rnn/index.html', uz: 'uz/trainers/rnn/index.html' };
  const shape = (html) => ({
    ids: [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]),
    math: (html.match(/\$/g) || []).length,
    code: [...html.matchAll(/<code>([^<]+)<\/code>/g)].map((m) => m[1]),
    tags: [...html.slice(html.indexOf('<body>')).matchAll(/<\/?[a-z0-9]+/g)].map((m) => m[0]),
  });
  const scripts = (html) => html.match(/data-scripts="([^"]+)"/)[1].split(',').map((q) => q.replace(/^.*\/(?=[^/]+\/[^/]+$)/, '').replace(/^rnn\//, ''));
  const ru = shape(read(files.ru));
  for (const [L, f] of Object.entries(files)) {
    assert.equal(MC.course.trainerHref('rnn', '', L), f);
    const html = read(f);
    assert.deepEqual(shape(html), ru, L);
    assert.deepEqual(scripts(html), scripts(read(files.ru)), L);
    for (const q of html.match(/data-scripts="([^"]+)"/)[1].split(',')) assert.ok(fs.existsSync(path.join(ROOT, path.dirname(f), q)), f + ': ' + q);
    assert.ok(html.includes(' ' + MC.rnnBank.length + ' '), f + ': число задач набора');
    for (const t of Object.values(LAB.TXT[L].tabs)) assert.ok(html.includes('<strong>' + t + '</strong>'), f + ': ' + t);
    if (L !== 'ru') assert.ok(!CYR.test(html), L + ': кириллица');
  }
  const names = new Set();
  for (const p0 of G.bankProblems('ru')) {
    const p = fresh(p0);
    for (const s of G.plan(p, 'guided', 'ru')) for (const f of s.fields) names.add(f.name || f.key);
    for (const g of G.data(p).given) names.add(g.name);
  }
  for (const n of ['x2', 'x2_2', 'h1', 'z2', 'd2', 'u', 'w', 'v', 'w_12', 'b', 'c', 'yh', 'L', 'dO', 'gn', 'kc', 'gw', 'gu', 'gh1', 'w_1', 'w_12_1']) assert.ok(names.has(n), 'имя ' + n);
  const conf = MC.trainerConf;
  assert.equal(conf.core, G);
  assert.equal(conf.views, MC.rnnViews);
  assert.equal(conf.store, 'rnn-trainer');
  assert.equal(conf.host, 'rn');
});
