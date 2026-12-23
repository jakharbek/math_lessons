// Тесты ячеек LSTM и GRU в тренажёре «Рекуррентная сеть»: движок против центральной разности и против ячеек лаборатории
// (cells.js), встроенный набор на трёх языках (решается эталоном и записью через имена в обоих режимах, потери падают),
// типичные ошибки, подсказки без ответа, лист A–E, «Что по чему», карточки, разбор по шагам, рисунок и 3D-модель, «Своя сеть».
// node --test tests/js/gatedtrainer.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
// порядок скриптов — как на странице (без интерфейса app.js)
const html = read('trainers/rnn/index.html');
const list = /data-scripts="([^"]+)"/.exec(html)[1].split(',').map((x) => path.join('trainers/rnn', x.trim()));
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js'].concat(list.filter((x) => !/calc\.js|app\.js|trainers\/neural-net\/sheet/.test(x)), 'trainers/neural-net/sheet.js')) if (!/calc\.js/.test(f)) require(path.join(ROOT, f));
const { arith } = require('./lib/arith.js');
const MC = globalThis.MC;
const G = MC.rnnTrainer._pure;
const GT = MC.gated;
const LANGS = ['ru', 'en', 'uz'];
const CYR = /[а-яё]/i;
const KIT = G.KIT;
const bank = (L = 'ru') => G.bankProblems(L).filter((p) => p.kind !== 'rnn');
const typed = (x) => {
  const s = String(x);
  if (!/e/i.test(s)) return s;
  const [m, e] = s.split(/e/i);
  return m + '*10^(' + Number(e) + ')';
};
const zero = () => ({ in: {}, ok: {}, h: {}, w: 0 });
function solveAll(p, mode, L, how) {
  p.st = zero();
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

test('движок: градиенты всех параметров, входов и начальных h, c совпадают с центральной разностью', () => {
  for (const p of bank()) {
    const s = p[p.kind];
    const M = GT.modelOf(p, 0);
    for (const x of M.nodes) {
      if (x.in || x.role === 'y') continue;
      const L = (e) => {
        const q = GT.clone(s);
        const k = x.id.split('.')[0];
        const at = x.kind === 'param' ? (k === 'V' ? q.V : k === 'by' ? q.by : q.gates[k[1]][k[0]]) : x.role === 'x' ? q.x : q[x.role + '0'];
        if (x.kind === 'param' && x.j) at[x.i - 1][x.j - 1] += e;
        else if (x.role === 'x') at[x.t - 1][x.i - 1] += e;
        else at[x.i - 1] += e;
        return GT.modelOf({ kind: p.kind, [p.kind]: q }, 0).g.L;
      };
      const num = (L(1e-5) - L(-1e-5)) / 2e-5;
      assert.ok(Math.abs(num - M.bar[x.id]) < 1e-7 * Math.max(1, Math.abs(num)), p.key + ' ' + x.id + ': ' + num + ' ≠ ' + M.bar[x.id]);
    }
  }
});

test('движок: состояния совпадают с ячейками лаборатории', () => {
  for (const p of bank()) {
    const s = p[p.kind];
    const d = GT.dims(s);
    const gs = GT.CELL[p.kind].gates;
    const net = new MC.rnnCells.Net({ type: p.kind, I: d.nI, H: d.nH, O: d.nO });
    net.P.U.set(gs.flatMap((g) => s.gates[g].U.flat()));
    net.P.W.set(gs.flatMap((g) => s.gates[g].W.flat()));
    net.P.b.set(gs.flatMap((g) => s.gates[g].b));
    const run = net.forward(s.x, { h: Float64Array.from(s.h0), c: Float64Array.from(s.c0 || s.h0) });
    const M = GT.modelOf(p, 0);
    for (let t = 1; t <= d.T; t++) for (let i = 1; i <= d.nH; i++) assert.ok(Math.abs(run[t - 1].h[i - 1] - M.g['h.' + t + '.' + i]) < 1e-12, p.key);
  }
});

test('набор: LSTM и GRU на всех уровнях, тексты на трёх языках, потери падают', () => {
  const P = bank();
  for (const k of GT.KINDS) for (const l of [1, 2, 3]) assert.ok(P.some((p) => p.kind === k && p.level === l), k + ' уровня ' + l);
  for (const q of MC.rnnBank) for (const f of ['title', 'story', 'idea']) for (const L of LANGS) {
    assert.ok(q[f][L], q.key + ' ' + f + ' ' + L);
    if (L !== 'ru') assert.ok(!CYR.test(q[f][L]), q.key + ' ' + f + ' ' + L + ' кириллица');
  }
  for (const p of P) for (let n = 1; n <= p[p.kind].steps + 1; n++) assert.ok(GT.modelOf(p, n).g.L < GT.modelOf(p, n - 1).g.L, p.key + ' шаг ' + n);
});

test('каждая задача решается числами и записью через имена в обоих режимах', () => {
  for (const L of LANGS) for (const p of bank(L)) for (const mode of G.MODES) {
    solveAll(p, mode, L, 'num');
    if (L === 'ru') solveAll(p, mode, L, 'expr');
    assert.ok(G.summary(p, L).rows.length >= 1);
  }
});

test('тексты: названия, вводные, подсказки, справка и разбор на трёх языках; подсказки без ответа', () => {
  for (const L of LANGS) for (const p of bank(L)) {
    const st = G.statement(p, L);
    const texts = [st.formula, st.task].concat(st.extra, G.howto(p, L).items);
    for (const mode of G.MODES) for (const s of G.plan(p, mode, L)) {
      const h = G.hints(p, s.key, L, mode);
      assert.ok(s.title && G.stepIntro(p, s, L).length > 20 && h[0], p.key + ' ' + s.key + ' ' + L);
      texts.push(s.title, G.stepIntro(p, s, L), h[0], G.explain(p, s.key, L));
      for (const f of s.fields) {
        const H = G.fieldHelp(p, s.key, f.key, L, mode);
        assert.ok(H && H.t && H.what && H.how.length && H.ex.length && H.err, p.key + ' ' + f.key + ' справка ' + f.help);
        assert.ok(G.NUDGE[L][f.help], 'что проверить: ' + f.help);
        texts.push(H.t, H.what, H.rule, H.exIn, H.err);
        if (h[1]) for (const line of h[1].split('  \n')) if (line.startsWith('$' + f.lhs + ' =')) {
          const last = line.slice(1, -1).split(' = ').pop();
          assert.ok(!/^-?\d+([.,{}]*\d+)*$/.test(last) || /\+|cdot/.test(last), p.key + ' ' + s.key + ' подсказка кончается числом: ' + line);
        }
      }
    }
    for (const t of texts) {
      assert.ok(typeof t === 'string' && !/undefined|NaN|\[object/.test(t), p.key + ' ' + L + ': ' + t);
      if (L !== 'ru') assert.ok(!CYR.test(t), p.key + ' ' + L + ': ' + t);
      if (L === 'en') assert.ok(!/\{,\}/.test(t), p.key + ': ' + t);
      assert.equal((t.match(/\$/g) || []).length % 2, 0, t);
    }
  }
});

test('типичные ошибки узнаются, у каждой — текст на трёх языках и группа', () => {
  const seen = new Set();
  for (const p of bank()) {
    const D = G.data(p);
    p.st = zero();
    for (const s of G.plan(p, 'guided', 'ru')) {
      for (const f of s.fields) {
        const q = D.byName[f.name];
        for (const w of q.wrongs || []) {
          seen.add(w.why);
          const r = G.check(p, s.key, { [f.key]: typed(w.v) }, 'ru', 'guided', { in: Object.assign({}, p.st.in, { [f.key]: typed(w.v) }), ok: p.st.ok, h: {}, w: 0 });
          assert.ok(!r.fields[f.key].ok, p.key + ' ' + f.key + ' ' + w.why + ' принято');
        }
        p.st.in[f.key] = typed(f.value);
      }
      p.st.ok[s.key] = 1;
    }
  }
  for (const k of seen) for (const L of LANGS) assert.ok(G.WRONG[L][k], k + ' ' + L);
  const own = Object.keys(G.WRONG.ru).filter((k) => /^gt/.test(k));
  for (const k of own) {
    assert.ok(seen.has(k), 'ошибка ' + k + ' нигде не встречается');
    assert.ok(G.CAT_OF[k], 'группа ' + k);
  }
});

const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, m + ': ' + a + ' ≠ ' + b);
/** Все тексты строки разбора вместе с вложенными «Подробнее». */
const texts = (l) => (l.tex ? [l.tex] : (String(l.text).match(/\$[^$]+\$/g) || []).map((x) => x.slice(1, -1))).concat(...(l.more || []).map(texts));

test('лист A–E и карточки: разметка не меняет формулу, у каждой величины — карточка на трёх языках, арифметика сходится', () => {
  const S = MC.nnSym;
  let cards = 0;
  let eqs = 0;
  for (const L of LANGS) for (const q of bank(L)) {
    q.st = zero();
    const steps = new Set(G.data(q).steps.map((s) => s.key));
    const seen = new Set();
    const sh = MC.nnArch[q.kind];
    for (let n = 0; n < Math.max(1, G.updatesOf(q)); n++) {
      const cx = S.ctxOf(q, n);
      for (const b of sh.sheet(q, L, n, KIT).blocks) for (const it of b.items) {
        if (L !== 'ru') assert.doesNotMatch(it.title + JSON.stringify(it.lines), CYR, q.key);
        for (const k of it.steps) assert.ok(steps.has(k) || !q[q.kind].steps, q.key + ': шаг ленты ' + k);
        for (const l of it.lines) for (const tx of texts(l)) {
          assert.doesNotMatch(tx, /undefined|NaN/, q.key + ' ' + it.title);
          if (L === 'en') assert.doesNotMatch(tx, /\{,\}/, q.key);
          const mk = S.mark(tx, cx);
          assert.equal(mk.replace(/\\htmlData\{nn=[^}]+\}/g, '').replace(/[{}]/g, ''), tx.replace(/[{}]/g, ''), q.key + ': ' + tx);
          S.keysIn(mk).forEach((k) => seen.add(k));
          const r = arith(tx);
          eqs += r.checked;
          assert.equal(r.bad, null, q.key + ' ' + it.title + ': ' + tx);
        }
      }
    }
    const list = [...seen];
    assert.ok(list.length > 40, q.key + ': величин ' + list.length);
    for (let i = 0; i < list.length; i++) {
      const k = list[i];
      const D = S.info(q, k, L, KIT);
      assert.ok(D, q.key + ' ' + L + ': нет карточки ' + k);
      cards++;
      assert.doesNotMatch(JSON.stringify(D), /NaN|undefined|Infinity/, q.key + ' ' + k + JSON.stringify(D));
      assert.ok(D.kind && D.what && D.name && D.value && S.ADAPT[q.kind].kindOf(k, L, q), q.key + ' ' + k);
      if (L !== 'ru') assert.doesNotMatch(D.kind + D.what + D.notes.join(''), CYR, k);
      for (const c0 of D.concepts) assert.ok(MC.nnBase.CONCEPTS[c0], k + ': понятие ' + c0);
      if (D.step && +D.step.split('_')[1] < q[q.kind].steps) assert.ok(steps.has(D.step), q.key + ' ' + k + ': шаг ' + D.step);
      for (const f of D.from) {
        const r = arith(f);
        eqs += r.checked;
        assert.equal(r.bad, null, q.key + ' ' + L + ' ' + k + ': ' + f);
      }
      for (const n of [...D.parts, ...D.used]) if (!seen.has(n)) { seen.add(n); list.push(n); }
    }
  }
  assert.ok(cards > 3000 && eqs > 10000, 'карточек ' + cards + ', равенств ' + eqs);
});

test('«Математическая база»: понятия вентилей на трёх языках, понятия листа существуют, обозначения — свои у каждой ячейки', () => {
  const B = MC.nnBase;
  for (const id of ['gate', 'memcell', 'cec', 'gru', 'fbias']) {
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
  for (const p of bank()) for (const b of MC.nnArch[p.kind].sheet(p, 'ru', 0, KIT).blocks) for (const it of b.items) for (const l of it.lines) walk(l, p.key + ' ' + it.title);
  const sy = (tex, kind, L = 'ru') => B.symbols(tex, L, kind).map((q) => q.tex);
  assert.ok(sy('c_{2} = f_{2} \\cdot c_{1} + i_{2} \\cdot \\tilde c_{2}', 'lstm').join(' ').includes('\\mathbf c_t'));
  assert.deepEqual(sy('m_{2} = r_{2} \\cdot h_{1}', 'gru'), ['\\mathbf h_t,\\ h_{t,i}', '\\mathbf r_t', '\\mathbf m_t']);
  assert.ok(!sy('\\sigma\\bigl(a^{z}_{2}\\bigr)', 'gru').includes('\\mathbf z_t'), 'пометка вентиля — не сам вентиль');
  for (const k of GT.KINDS) {
    assert.ok(B.SYMBOLS_FOR[k].length > 15, k);
    for (const q of B.SYMBOLS_FOR[k]) for (const L of LANGS) assert.ok(q[L] && (L === 'ru' || !CYR.test(q[L])), k + ' ' + q.tex);
  }
});

test('«Что по чему»: каждая производная равна сдвигу, накопленные — движку, схема не накладывается', () => {
  const W = MC.nnWbw;
  let pairs = 0;
  for (const p of bank()) {
    const M = W.model(p, 0);
    const bar = W.backward(M);
    for (const x of M.nodes) near(bar[x.id], M.bar[x.id], 1e-9 * Math.max(1, Math.abs(bar[x.id])), p.key + ' ' + x.id);
    for (const T of M.nodes.filter((x) => x.in)) for (const x of M.nodes) {
      const v = W.deriv(M, T.id, x.id);
      near(v, W.nudge(M, T.id, x.id).q, 2e-5 * Math.max(1, Math.abs(v)), p.key + ' ∂' + T.id + '/∂' + x.id);
      if (v === 0 && W.dependsOn(M, T.id, x.id)) assert.ok(W.zeroWhy(M, T.id, x.id), p.key + ' ' + T.id + ' ' + x.id);
      pairs++;
    }
    assert.equal(new Set([].concat(...W.stages(M))).size, M.ids.length, p.key + ': все величины — в шагах обратного прохода');
    for (const width of [340, 720, 1100]) {
      const Lt = M.layout(width);
      for (const id of M.ids) assert.ok(Lt.P[id], p.key + ' нет места: ' + id);
      for (const { id, p: q } of Lt.inst) assert.ok(q.x - q.w / 2 >= 0 && q.x + q.w / 2 <= Lt.W && q.y - q.h / 2 >= 0 && q.y + q.h / 2 <= Lt.H, p.key + ' за краем ' + id + ' ' + width);
      const boxes = Lt.inst.filter((q) => q.p.shape !== 'dot');
      boxes.forEach((a, k) => boxes.slice(k + 1).forEach((q) => assert.ok(Math.abs(a.p.x - q.p.x) >= (a.p.w + q.p.w) / 2 || Math.abs(a.p.y - q.p.y) >= (a.p.h + q.p.h) / 2, p.key + ' ' + width + ': ' + a.id + ' поверх ' + q.id)));
      const dots = Lt.inst.filter((q) => q.p.shape === 'dot');
      dots.forEach((a, k) => {
        dots.slice(k + 1).forEach((q) => assert.ok(Math.hypot(a.p.x - q.p.x, a.p.y - q.p.y) >= 9, p.key + ' ' + width + ': точки ' + a.id + ' и ' + q.id));
        boxes.forEach((q) => assert.ok(Math.abs(a.p.x - q.p.x) >= q.p.w / 2 || Math.abs(a.p.y - q.p.y) >= q.p.h / 2, p.key + ' ' + width + ': точка ' + a.id + ' под ' + q.id));
      });
    }
    for (const row of M.final(bar, (x) => x.toFixed(3))) assert.doesNotMatch(row, /undefined|NaN/);
    for (const L of LANGS) {
      const t = W.ADAPT[p.kind].text(L);
      const g = [...new Set(M.nodes.map((x) => x.grp))].map(t.grpName);
      assert.ok(g.every((x) => x && !/undefined/.test(x)), p.key + ' ' + g);
      if (L !== 'ru') assert.doesNotMatch(t.hint + t.fin + t.xNote + g.join(), CYR);
    }
  }
  assert.ok(pairs > 3000, 'пар ' + pairs);
});

/* ---------------------------------------------------------------- разбор, рисунок, 3D-модель */
const shapeOf = (x) => {
  if (Array.isArray(x)) return x.map(shapeOf);
  if (x && typeof x === 'object') return Object.fromEntries(Object.keys(x).sort().map((k) => [k, shapeOf(x[k])]));
  return typeof x;
};
/** Формулы с двойным верхним индексом KaTeX не рисует: a^{f}^2. */
const DOUBLE_SUP = /\^(\{[^{}]*\}|[^{\\])\s*\^/;

test('разбор по шагам: шаги идут от входа к проверке, ссылаются на ленту, равенства сходятся, три языка одной формы', () => {
  let checked = 0;
  for (const kind of ['lstm', 'gru']) {
    const TX = MC.gatedWalk.TX[kind] || MC.gatedWalk.TX;
    if (TX.ru) for (const L of ['en', 'uz']) assert.deepEqual(shapeOf(TX[L]), shapeOf(TX.ru), kind + ' ' + L);
  }
  for (const L of LANGS) for (const p of bank(L)) {
    p.st = zero();
    const keys = new Set(G.data(p).steps.map((q) => q.key));
    for (let n = 0; n < Math.max(1, G.updatesOf(p)); n++) {
      const w = MC.nnWalkP.ADAPT[p.kind].walkOf(p, L, n, KIT);
      assert.equal(w.count, w.steps.length);
      const ids = w.steps.map((q) => q.id);
      assert.equal(new Set(ids).size, ids.length, p.key + ': id шагов');
      assert.equal(ids[0], 'given');
      assert.equal(ids[ids.length - 1], 'check');
      const T = p[p.kind].x.length;
      assert.ok(w.count >= 7 + 4 * T, p.key + ': ' + w.count);
      for (const q of w.steps) {
        const txt = [q.title].concat(q.tex, q.text, q.round, ...q.qa.map((a) => [a.q].concat(a.a)));
        for (const t of txt) {
          assert.doesNotMatch(t, /undefined|NaN|\[object/, p.key + ' ' + q.id);
          assert.doesNotMatch(t, DOUBLE_SUP, p.key + ' ' + q.id);
          if (L !== 'ru') assert.doesNotMatch(t, CYR, p.key + ' ' + q.id);
          if (L === 'en') assert.doesNotMatch(t, /\{,\}/, p.key + ' ' + q.id);
        }
        if (p[p.kind].steps) for (const k of q.keys) assert.ok(keys.has(k), p.key + ': шаг ленты ' + k);
        for (const t of q.tex) {
          const a = arith(t);
          checked += a.checked;
          assert.equal(a.bad, null, p.key + ' ' + L + ' ' + q.id + ': ' + t);
        }
      }
    }
  }
  assert.ok(checked > 3000, String(checked));
  // раздел страницы: у трёх ячеек — одни и те же входы, ответ и η
  const [a, b, c] = Object.values(MC.rnnWalk.KEYS).map((k) => G.bankProblems('ru').find((q) => q.key === k)).map((q) => q[q.kind]);
  for (const q of [b, c]) assert.deepEqual([q.x, q.y, q.eta, q.h0], [a.x, a.y, a.eta, a.h0]);
});

/** Клетки 3D-модели на экране не закрывают друг друга больше чем на 12 %. */
function noOverlap(p) {
  const C3 = MC.cam3d;
  const D = MC.rnn3D;
  for (const [vert, W, H] of [[false, 720, 480], [true, 330, 600]]) {
    const S = D.ADAPT[p.kind].scene(p, 0, vert);
    const cam = C3.fitCam(D.corners(S.cells), D.CAM.YAW.d3 * (vert ? 0.6 : 1), D.CAM.PITCH.d3, W, H, D.CAM.FOV);
    const P = C3.projector(cam, W, H);
    for (const q of D.corners(S.cells).map(P)) assert.ok(q.x >= 0 && q.x <= W && q.y >= 0 && q.y <= H, p.key + ': в кадре');
    const B = S.cells.map((c) => {
      const [x, y, z] = c.pos;
      const m = P(c.pos);
      return { id: c.id, x: m.x, y: m.y, w: Math.abs(P([x + c.w / 2, y, z]).x - P([x - c.w / 2, y, z]).x), h: Math.abs(P([x, y - c.h / 2, z]).y - P([x, y + c.h / 2, z]).y) };
    });
    const side = (u, v, a, b) => Math.max(0, Math.min(u + a / 2, v + b / 2) - Math.max(u - a / 2, v - b / 2));
    B.forEach((a, i) => B.slice(0, i).forEach((b) => {
      const f = (side(a.x, b.x, a.w, b.w) * side(a.y, b.y, a.h, b.h)) / Math.min(a.w * a.h, b.w * b.h);
      assert.ok(f <= 0.12, (p.key || p.kind) + ' ' + W + ': ' + a.id + ' и ' + b.id + ' — ' + f.toFixed(2));
    }));
  }
}

test('3D-модель: каждая величина на своём месте, путь — прошлое и будущее, слагаемые складываются в числа движка', () => {
  const D = MC.rnn3D;
  for (const p of bank()) {
    const S = D.ADAPT[p.kind].scene(p, 0, false);
    for (const x of S.M.nodes) assert.ok(S.POS[x.id], p.key + ': ' + x.id);
    noOverlap(p);
    const M = S.M;
    const T = p[p.kind].x.length;
    for (let t = 1; t <= T; t++) {
      const q = D.path(M, 'h.' + t + '.1');
      for (let s = 1; s <= T; s++) assert.equal(q.back.has('x.' + s + '.1'), s <= t, p.key + ': вход ' + s + ' в прошлом h' + t);
    }
    for (const x of M.nodes) for (const back of [false, true]) {
      const list = D.ADAPT[p.kind].terms(M, x.id, back);
      const v = back ? M.bar[x.id] : M.g[x.id];
      if (list.length && v != null) near(list.reduce((a, q) => a + q.v, 0), v, 1e-9, p.key + ' ' + (back ? '∂L/∂' : '') + x.id);
    }
    for (const phase of ['fw', 'bw', 're']) for (const L of LANGS) {
      const st = D.ADAPT[p.kind].passStages(p, 0, phase, L);
      const times = st.filter((q) => q.time).map((q) => q.time);
      assert.ok(times.length >= 2 * T, p.key);
      assert.deepEqual(times, times.slice().sort((a, b) => (phase === 'bw' ? b - a : a - b)), p.key + ': порядок времени ' + phase);
      st.forEach((q) => {
        assert.ok(q.ids.length && q.label && q.detail, q.key);
        if (L !== 'ru') assert.doesNotMatch(q.label + (typeof q.detail === 'string' ? q.detail : ''), CYR);
      });
    }
  }
  // самая большая ячейка: 4 шага, 3 входа, 2 числа состояния, 3 ответа на каждом шаге
  const m = (r, c) => Array.from({ length: r }, (_, i) => Array.from({ length: c }, (__, j) => 0.1 * (i + 1) - 0.2 * j + 0.1));
  const z = (n) => Array(n).fill(0.1);
  const one = (k) => [0, 1, 2].map((q) => +(q === k));
  for (const kind of ['lstm', 'gru']) {
    const gates = Object.fromEntries(GT.CELL[kind].gates.map((g) => [g, { U: m(2, 3), W: m(2, 2), b: z(2) }]));
    noOverlap({ kind, [kind]: Object.assign({ x: m(4, 3), h0: z(2), gates, V: m(3, 2), by: z(3), out: 'softmax', loss: 'ce', mode: 'all', y: [1, 2, 0, 1].map(one), clip: 0, eta: 0.1, steps: 0 }, kind === 'lstm' ? { c0: z(2) } : {}) });
  }
});

test('рисунок: нерешённые числа скрыты, решённые открыты; тексты трёх языков одной формы', () => {
  const V = MC.rnnViews;
  for (const p of bank()) {
    p.st = zero();
    const plan = G.plan(p, 'guided', 'ru');
    let k = V.knownFn(p, 'guided', 'ru');
    plan.forEach((q) => assert.ok(!k(q.key), p.key + ' ' + q.key));
    p.st.ok = Object.fromEntries(plan.map((q) => [q.key, 1]));
    k = V.knownFn(p, 'guided', 'ru');
    plan.forEach((q) => assert.ok(k(q.key), p.key + ' ' + q.key));
    for (const q of plan) assert.ok(V.PHASES.concat('re').includes(V.phaseOfKey(q.key, Math.max(1, G.updatesOf(p))).phase), q.key);
  }
  for (const [name, X] of [['рисунок', MC.gatedViews.TXT], ['3D, LSTM', MC.gated3D.TXT.lstm], ['3D, GRU', MC.gated3D.TXT.gru], ['лаборатория', MC.rnnLab.TXT], ['своя сеть', MC.rnnCustom.STR]]) for (const L of ['en', 'uz']) {
    assert.ok(X.ru && X[L], name);
    assert.deepEqual(shapeOf(X[L]), shapeOf(X.ru), name + ' ' + L);
    assert.doesNotMatch(JSON.stringify(X[L]), CYR, name + ' ' + L);
  }
});

/* ---------------------------------------------------------------- «Своя сеть», лаборатория, страницы */
test('«Своя сеть»: случайные LSTM и GRU проходят проверку, готовые вентили делают то, что обещают', () => {
  const C = MC.rnnCustom;
  for (const kind of ['lstm', 'gru']) for (const T of [2, 4]) for (const nH of [1, 2]) for (const [out, nO] of [['id', 1], ['softmax', 3]]) for (const mode of ['last', 'all']) {
    const s = C.shape(Object.assign({}, C.DEF, { kind, T, nI: 2, nH, nO, out, mode, steps: 1 }));
    assert.deepEqual(C.problems(s, C.STR.ru), []);
    assert.ok(C.randomGood(s, 'ru'), [kind, T, nH, out, mode].join());
    const p = G.validate({ kind, title: 'Т', [kind]: C.specOf(s) }, 'ru');
    assert.ok(p.ok, JSON.stringify(p.errors));
  }
});

test('лаборатория: память и вентили ячейки с вентилями — как в движке задачи, влияние входа — как сдвиг', () => {
  const CL = MC.rnnCells;
  const LAB = MC.rnnLab;
  for (const p of bank()) {
    const s = p[p.kind];
    const r = CL.rollout(s, s.x);
    const M = GT.modelOf(p, 0);
    for (let t = 1; t <= r.T; t++) {
      r.h[t].forEach((v, i) => near(v, M.g['h.' + t + '.' + (i + 1)], 1e-12, p.key + ' h' + t));
      if (p.kind === 'lstm') r.c[t].forEach((v, i) => near(v, M.g['c.' + t + '.' + (i + 1)], 1e-12, p.key + ' c' + t));
      s.x[0].forEach((_, j) => {
        const at = (d) => CL.rollout(s, s.x.map((q, a) => (a === t - 1 ? q.map((v, k) => (k === j ? v + d : v)) : q))).h[r.T];
        const [a, b] = [at(1e-5), at(-1e-5)];
        a.forEach((v, i) => near(r.J[t][i][j], (v - b[i]) / 2e-5, 1e-7, p.key + ' ∂h/∂x' + t));
      });
    }
  }
  // готовые ячейки «помнит»: импульс из первого шага доходит до конца
  for (const id of ['lstm', 'gru']) {
    const r = CL.rollout(LAB.READY[id], LAB.KINDS.imp(12, 1));
    assert.ok(Math.abs(r.h[12][0]) > 0.5 * Math.abs(r.h[1][0]), id + ': ' + r.h.map((q) => q[0].toFixed(2)));
    for (const L of LANGS) {
      const t = LAB.seqReport(r, L).join(' ');
      assert.doesNotMatch(t, /undefined|NaN/);
      if (L !== 'ru') assert.doesNotMatch(t, CYR);
    }
  }
});

test('страницы: шпаргалка вентилей на трёх языках, формулы без двойных индексов, имена существуют', () => {
  const names = new Set();
  for (const p of bank()) {
    p.st = zero();
    for (const s of G.plan(p, 'guided', 'ru')) for (const f of s.fields) names.add(f.name || f.key);
    for (const g of G.data(p).given) names.add(g.name);
  }
  for (const [L, f] of Object.entries({ ru: 'trainers/rnn/index.html', en: 'en/trainers/rnn/index.html', uz: 'uz/trainers/rnn/index.html' })) {
    const page = read(f);
    const sec = page.slice(page.indexOf('<section id="gates">'), page.indexOf('<section id="what-by-what">'));
    assert.ok(sec.length > 3000, L);
    for (const t of page.match(/\$[^$]+\$/g)) assert.doesNotMatch(t, DOUBLE_SUP, L + ': ' + t);
    for (const n of ['LSTM', 'GRU']) assert.ok(page.includes('<strong>' + n + '</strong>'), L + ' ' + n);
    assert.ok(page.includes(' ' + bank().filter((p) => p.kind === 'lstm').length + ' ') && page.includes(' ' + MC.rnnBank.length + ' '), L);
    for (const n of ['uf', 'wf', 'bf', 'af2', 'f2', 'df2', 'c1', 'ct1', 'ht1', 'm1', 'by', 'dy']) {
      assert.ok(page.includes('<code>' + n + '</code>'), L + ': ' + n);
      assert.ok(names.has(n), 'имя ' + n);
    }
  }
});

module.exports = { MC, G, GT, bank, LANGS, CYR, zero, solveAll, arith, KIT, read };
