// Тесты тренажёра «Свёрточная сеть» (trainers/cnn): движок против центральной разности (ядра, сдвиги, веса выхода, вход),
// размер карты, встроенный набор на трёх языках (решается эталоном и записью через имена в обоих режимах, потери падают),
// типичные ошибки узнаются, лист «Полная расшифровка» A–E, рисунок (фазы, связи клеток, разбор каждой клетки),
// 3D-модель сети (разборы клеток сходятся с движком, числа нерешённых шагов скрыты, путь клетки до входа),
// задачи от ИИ и «Своя сеть», программа курса и страницы трёх языков.
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/backprop/bp.js', 'trainers/neural-net/mathbase.js',
  'assets/js/cam3d.js', 'trainers/cnn/cnn.js', 'trainers/cnn/bank.js', 'trainers/cnn/cnntr.js', 'trainers/cnn/views.js', 'trainers/cnn/net3d.js', 'trainers/cnn/imgtest.js', 'trainers/cnn/custom.js']) require(path.join(ROOT, f));
const MC = globalThis.MC;
const G = MC.cnnTrainer._pure;
const A = MC.nnArch.cnn;
const V = MC.cnnViews;
const D3 = MC.cnn3D;
const CT = MC.cnnTest;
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
const cellsOf = (p) => {
  const s = p.cnn;
  const d = A.dims(s);
  const qs = [{ g: 'L' }];
  for (let c = 0; c < d.C; c++) for (let i = 0; i < d.H; i++) for (let j = 0; j < d.Wd; j++) qs.push({ g: 'x', c, i, j });
  for (let f = 0; f < d.F; f++) {
    qs.push({ g: 'b', f });
    for (let c = 0; c < d.C; c++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) qs.push({ g: 'k', f, c, u, v });
    for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) qs.push({ g: 'z', f, i, j }, { g: 'a', f, i, j });
    if (d.pool) for (let i = 0; i < d.Hp; i++) for (let j = 0; j < d.Wp; j++) qs.push({ g: 'p', f, i, j });
  }
  for (let k = 0; k < d.flat; k++) {
    qs.push({ g: 'h', k });
    for (let i = 0; i < d.nO; i++) qs.push({ g: 'w', i, k });
  }
  for (let i = 0; i < d.nO; i++) qs.push({ g: 'c', i }, { g: 'o', i });
  return qs;
};

test('движок: размер карты по формуле и градиенты K, b, W, c, X совпадают с центральной разностью', () => {
  const ps = G.bankProblems('ru');
  for (const p of ps) {
    const s = p.cnn;
    const d = A.dims(s);
    assert.equal(d.Ho, Math.floor((d.H + 2 * d.pad - d.k) / d.st) + 1, p.key);
    assert.equal(d.Wo, Math.floor((d.Wd + 2 * d.pad - d.k) / d.st) + 1, p.key);
    assert.equal(d.flat, d.F * d.Hp * d.Wp, p.key);
    const bw = A.run(s, 0)[0].bw;
    const net0 = { K: clone(s.K), b: s.b.slice(), W: clone(s.W), c: s.c.slice() };
    const Lf = (net, x) => {
      const fw = A.forward(net, Object.assign({}, s, { x: x || s.x }));
      return A.lossOf(s.loss, fw.yh, s.y);
    };
    const h = 1e-6;
    const near = (num, g, what) => assert.ok(Math.abs(num - g) <= 1e-5 * Math.max(1, Math.abs(g)), p.key + ' ' + what + ': ' + g + ' ≠ ' + num);
    const chk = (set, g, what) => {
      const n1 = clone(net0);
      const n2 = clone(net0);
      set(n1, h);
      set(n2, -h);
      near((Lf(n1) - Lf(n2)) / (2 * h), g, what);
    };
    s.K.forEach((kf, f) => kf.forEach((kc, c) => kc.forEach((row, u) => row.forEach((_, v) => chk((n, e) => { n.K[f][c][u][v] += e; }, bw.gK[f][c][u][v], 'K' + f + c + u + v)))));
    s.b.forEach((_, f) => chk((n, e) => { n.b[f] += e; }, bw.gb[f], 'b' + f));
    s.W.forEach((row, i) => row.forEach((_, k) => chk((n, e) => { n.W[i][k] += e; }, bw.gW[i][k], 'W' + i + k)));
    s.c.forEach((_, i) => chk((n, e) => { n.c[i] += e; }, bw.gc[i], 'c' + i));
    s.x.forEach((ch, c) => ch.forEach((row, r) => row.forEach((_, q) => {
      const x1 = clone(s.x);
      const x2 = clone(s.x);
      x1[c][r][q] += h;
      x2[c][r][q] -= h;
      near((Lf(net0, x1) - Lf(net0, x2)) / (2 * h), bw.gX[c][r][q], 'x' + c + r + q);
    })));
  }
});

test('набор: 15 задач трёх уровней на трёх языках, решаются эталоном и через имена в обоих режимах, потери падают', () => {
  assert.equal(MC.cnnBank.length, 15);
  for (const L of LANGS) {
    const ps = G.bankProblems(L);
    assert.equal(ps.length, 15, L);
    assert.deepEqual([...new Set(ps.map((p) => p.level))].sort(), [1, 2, 3], L);
    for (const p0 of ps) {
      if (L !== 'ru') assert.doesNotMatch(p0.title + p0.story + p0.idea + G.statement(fresh(p0), L, 'guided'), CYR, p0.key + ' ' + L);
      for (const mode of ['guided', 'free']) for (const how of ['num', 'expr']) solveAll(fresh(p0), mode, L, how);
    }
  }
  for (const raw of MC.cnnBank) {
    const v = G.validate(clone(raw), 'ru');
    assert.ok(v.ok, raw.key + ': ' + JSON.stringify(v.errors));
    const it = A.run(raw.cnn, Math.max(1, raw.cnn.steps));
    for (let t = 1; t < it.length; t++) assert.ok(it[t].L < it[t - 1].L, raw.key + ': потери выросли на шаге ' + t);
  }
  // в наборе есть всё, чем отличается свёрточная сеть
  const specs = MC.cnnBank.map((r) => r.cnn);
  for (const [what, ok] of [['два канала', specs.some((s) => s.x.length === 2)], ['два фильтра', specs.some((s) => s.K.length === 2)],
    ['шаг 2', specs.some((s) => s.stride === 2)], ['отступ', specs.some((s) => s.pad === 1)], ['max-пулинг', specs.some((s) => s.pool === 'max')],
    ['средний пулинг', specs.some((s) => s.pool === 'avg')], ['softmax', specs.some((s) => s.out === 'softmax')], ['градиент по входу', specs.some((s) => s.gx)],
    ['два шага обучения', specs.some((s) => s.steps === 2)], ['ядро 3×3', specs.some((s) => s.K[0][0].length === 3)]]) assert.ok(ok, what);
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
        const a = Object.assign({}, right, { [f.key]: String(w.v) });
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
  assert.ok(seen > 100, 'проверено ошибок: ' + seen);
  for (const w of ['cnFlip', 'cnOneCh', 'cnStride', 'cnColMajor', 'cnOneTerm', 'cnAllCells', 'noBias', 'upHill']) assert.ok(whys.has(w), 'нет ошибки ' + w);
  for (const L of LANGS) for (const w of whys) assert.ok(G.WRONG[L][w], L + ': нет текста ошибки ' + w);
});

test('подсказки: под устройство задачи и без ответа — вторая подсказка не кончается числом поля', () => {
  const num = (L, v) => String(+(+v).toFixed(4)).replace('-', '').replace('.', L === 'en' ? '.' : '{,}');
  for (const L of LANGS) {
    for (const p0 of G.bankProblems(L)) {
      for (const mode of ['guided', 'free']) {
        const p = fresh(p0);
        for (const s of G.plan(p, mode, L)) {
          const h = G.hints(p, s.key, L, mode);
          assert.ok(typeof h[0] === 'string' && h[0].length > 10 && !/undefined|=>/.test(h[0]), p.key + ' ' + s.key + ' ' + L);
          if (L !== 'ru') assert.ok(!CYR.test(h.join(' ')), p.key + ' ' + s.key + ' ' + L);
          if (!h[1]) continue;
          for (const f of s.fields) {
            if (f.type !== 'num') continue;
            for (const line of h[1].split('  \n').filter((l) => l.startsWith('$' + f.lhs + ' ='))) {
              const segs = line.slice(1, -1).split(' = ');
              const last = segs[segs.length - 1].replace(/\\left\(|\\right\)|-/g, '');
              assert.notEqual(last, num(L, f.value), 'подсказка выдаёт ответ: ' + p.key + ' ' + s.key + ' ' + line);
            }
          }
        }
      }
    }
  }
  // подсказка шага — под активацию, пулинг и выход задачи
  const byKey = (k) => fresh(G.bankProblems('ru').find((x) => x.key === k));
  const first = (p, pre) => G.hints(p, G.plan(p, 'guided', 'ru').find((s) => s.key.startsWith(pre)).key, 'ru', 'guided')[0];
  assert.match(first(byKey('cn-tanh-k3'), 'ac_'), /tanh/);
  assert.doesNotMatch(first(byKey('cn-tanh-k3'), 'ac_'), /ReLU|sigma/);
  assert.match(first(byKey('cn-avgpool-33'), 'bp_'), /четверть/);
  const sm = G.bankProblems('ru').find((x) => x.cnn.out === 'sig' && x.cnn.loss === 'mse');
  assert.match(first(fresh(sm), 'o_'), /1 - \\hat y/);
});

test('лист «Полная расшифровка»: блоки A–E, у каждого пункта формулы и шаги ленты', () => {
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = fresh(p0);
    const keys = new Set(G.plan(p, 'guided', L).map((s) => s.key));
    for (let t = 0; t < Math.max(1, G.updatesOf(p)); t++) {
      const sh = A.sheet(p, L, t, G.KIT);
      assert.deepEqual(sh.blocks.map((b) => b.key), ['A', 'B', 'C', 'D', 'E'], p.key);
      for (const b of sh.blocks) for (const it of b.items) {
        assert.ok(it.lines.length && it.lines.every((l) => typeof l.tex === 'string' && l.tex && ['m', 'e'].includes(l.form)), p.key + ' ' + it.title);
        for (const k of it.steps) if (t < G.updatesOf(p) || !/_\d+$/.test(k)) assert.ok(keys.has(k) || /^(cv|ac|pl|fl|fc|loss)_/.test(k), p.key + ': шаг ' + k);
        if (L !== 'ru') assert.doesNotMatch(it.title + it.lines.map((l) => l.tex).join(' '), CYR, p.key + ' ' + L);
      }
    }
  }
});

test('рисунок: фазы и шаги ленты, связи клеток, разбор каждой клетки без чисел нерешённых шагов', () => {
  for (const p0 of G.bankProblems('ru')) {
    const p = fresh(p0);
    const pl = G.plan(p, 'guided', 'ru');
    for (const s of pl) {
      const q = V.phaseOfKey(s.key, Math.max(1, G.updatesOf(p)));
      if (q) assert.ok(V.PHASES.includes(q.phase), p.key + ' ' + s.key);
    }
    const qs = cellsOf(p);
    for (const q of qs) {
      if (q.g === 'L') continue;
      assert.ok(V.related(p, q).size > 0, p.key + ' ' + JSON.stringify(q));
    }
    // окно свёртки: клетка Z связана ровно с k·k·C пикселями (с отступом — меньше) и со всеми элементами ядра своего фильтра
    const d = A.dims(p.cnn);
    const rel = V.related(p, { g: 'z', f: 0, i: 0, j: 0 });
    const px = [...rel].filter((id) => id.startsWith('x:')).length;
    assert.ok(px >= 1 && px <= d.k * d.k * d.C, p.key + ': пикселей окна ' + px);
    assert.equal([...rel].filter((id) => id.startsWith('k:0:')).length, d.k * d.k * d.C, p.key);
    for (const L of LANGS) for (const ph of V.PHASES) for (const [kn, label] of [[() => false, 'none'], [() => true, 'all']]) for (const q of qs) {
      const R = V.inspect(p, 0, ph, q, L, kn);
      const where = p.key + ' ' + L + ' ' + ph + ' ' + label + ' ' + JSON.stringify(q);
      assert.ok(R && R.title && R.lines.length, where);
      assert.ok(R.lines.every((l) => typeof l.t === 'string' || typeof l.m === 'string'), where);
      if (L !== 'ru') assert.doesNotMatch(R.title + R.lines.map((l) => l.t || '').join(' '), CYR, where);
    }
    // пока свёртка не решена, разбор клетки Z не выдаёт её значения
    const z = A.run(p.cnn, 0)[0].fw.z[0][0][0];
    const R0 = V.inspect(p, 0, 'fw', { g: 'z', f: 0, i: 0, j: 0 }, 'ru', () => false);
    assert.ok(!R0.lines.some((l) => l.m && l.m.includes('= ' + G.KIT.ntex(z, 'ru', 4)) && Math.abs(z) > 1e-9 && !/^0$/.test(G.KIT.ntex(z, 'ru', 4))), p.key + ': число z видно до решения');
  }
});

test('3D-модель: слои и места в пространстве, разбор клетки сходится с движком, числа нерешённых шагов скрыты', () => {
  const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
  const sumT = (det) => det.terms.reduce((a, x) => a + x.v, 0);
  const finite = (lay) => Object.values(lay.slices).every((sl) => [sl.x, sl.y, sl.z].every(Number.isFinite));
  for (const p0 of G.bankProblems('ru')) {
    const p = fresh(p0);
    const s = p.cnn;
    const d = A.dims(s);
    const U = Math.max(1, G.updatesOf(p));
    for (let t = 0; t < U; t++) {
      const r = A.runOf(s, t + 1)[t];
      // разбор: Σ произведений (+ сдвиг) = число движка
      for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
        assert.ok(close(sumT(D3.detail(p, t, 'fw', { g: 'z', f, i, j }, 'ru')) + r.net.b[f], r.fw.z[f][i][j]), p.key + ': z');
        assert.ok(close(sumT(D3.detail(p, t, 'bw', { g: 'z', f, i, j }, 'ru')), r.bw.dz[f][i][j]), p.key + ': δ');
      }
      for (let f = 0; f < d.F; f++) for (let c = 0; c < d.C; c++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
        assert.ok(close(sumT(D3.detail(p, t, 'bw', { g: 'k', f, c, u, v }, 'ru')), r.bw.gK[f][c][u][v]), p.key + ': ∂L/∂k');
      }
      for (let i = 0; i < d.nO; i++) {
        assert.ok(close(sumT(D3.detail(p, t, 'fw', { g: 'o', i }, 'ru')) + r.net.c[i], r.fw.o[i]), p.key + ': o');
        for (let k = 0; k < d.flat; k++) assert.ok(close(sumT(D3.detail(p, t, 'bw', { g: 'w', i, k }, 'ru')), r.bw.gW[i][k]), p.key + ': ∂L/∂w');
      }
      for (let k = 0; k < d.flat; k++) assert.ok(close(sumT(D3.detail(p, t, 'bw', { g: 'h', k }, 'ru')), r.bw.gh[k]), p.key + ': ∂L/∂h');
      if (s.gx) for (let c = 0; c < d.C; c++) for (let i = 0; i < d.H; i++) for (let j = 0; j < d.Wd; j++) {
        const det = D3.detail(p, t, 'bw', { g: 'x', c, i, j }, 'ru');
        assert.ok(close(det ? sumT(det) : 0, r.bw.gX[c][i][j]), p.key + ': ∂L/∂x');
      }
      for (const ph of V.PHASES) {
        const M = D3.model(p, t, ph, () => true, 'ru');
        assert.ok(M.layers.length >= (ph === 'up' ? 3 : 7), p.key + ' ' + ph);
        for (const vert of [false, true]) {
          const lay = D3.layout(M, {}, null, vert);
          assert.ok(finite(lay), p.key + ' ' + ph);
          const cam = D3.overviewCam(lay, vert ? 300 : 720, 520);
          assert.ok([cam.tx, cam.ty, cam.tz, cam.dist].every(Number.isFinite) && cam.dist > 0, p.key + ' ' + ph);
          // в кадре вся сеть: каждый угол каждого среза перед камерой и внутри рамки
          const P = D3.projector(cam, vert ? 300 : 720, 520);
          for (const q0 of D3.cornersOf(lay)) {
            const q = P(q0);
            assert.ok(q.z > 0 && q.x >= 0 && q.x <= (vert ? 300 : 720) && q.y >= 0 && q.y <= 520, p.key + ' ' + ph + ': за кадром');
          }
          // «Проход по слоям»: каждая клетка шага есть на сцене
          for (const stg of D3.passStages(p, t, ph, 'ru')) for (const id of stg.ids) {
            const sid = D3.slot(id, d)[0];
            assert.ok(lay.slices[sid], p.key + ' ' + ph + ' ' + stg.key + ': ' + id);
          }
        }
        // разбор каждой клетки: пока шаги не решены, результаты и произведения скрыты
        for (const Ly of M.layers) for (const sl of Ly.slices) for (const row of sl.cells) for (const c of row) {
          if (!c.q) continue;
          const none = D3.detail(p, t, ph, c.q, 'ru', () => false);
          if (!none) continue;
          const where = p.key + ' ' + ph + ' ' + c.id;
          for (const rw of none.rows) for (const it of rw) if (it.grid) for (const rr of it.grid.m) for (const cc of rr) assert.ok(!(cc.res && cc.show), where + ': ' + cc.name);
          assert.ok(none.terms.every((x) => !x.show), where);
          assert.ok(finite(D3.layout(M, {}, D3.detail(p, t, ph, c.q, 'ru'), true)), where);
        }
        // без решённых шагов на сцене нет чисел шагов ленты (кроме входа, ответа y и стартовых параметров)
        const M0 = D3.model(p, t, ph, () => false, 'ru');
        for (const Ly of M0.layers) if (Ly.key0 && !Ly.dim) assert.ok(!Ly.show, p.key + ' ' + ph + ' ' + Ly.key);
      }
    }
    // путь клетки свёртки: назад — ровно пиксели её окна, вперёд — до потерь
    for (let f = 0; f < d.F; f++) for (let i = 0; i < d.Ho; i++) for (let j = 0; j < d.Wo; j++) {
      const ch = D3.chain(p, { g: 'z', f, i, j });
      const xs = new Set((ch.back.find((l) => l.layer === 'x') || { ids: [] }).ids.filter((x) => x.startsWith('x:')));
      const want = new Set();
      for (let c = 0; c < d.C; c++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
        const x = A.cell(d, i, j, u, v);
        if (x) want.add(['x', c, x[0], x[1]].join(':'));
      }
      assert.deepEqual([...xs].sort(), [...want].sort(), p.key + ': окно z');
      assert.ok(ch.all.has('L') && ch.params.has('b:' + f), p.key + ': путь z');
    }
    // рецептивное поле последней карты и число параметров
    const ov = D3.overview(p, 'ru');
    assert.equal(ov.total, d.F * d.C * d.k * d.k + d.F + d.nO * d.flat + d.nO, p.key);
    assert.ok(ov.rf[0] >= Math.min(d.k, d.H) - d.pad && ov.rf[0] <= d.H && ov.rf[1] >= Math.min(d.k, d.Wd) - d.pad && ov.rf[1] <= d.Wd, p.key + ': рецептивное поле');
  }
  // имена клеток без TeX
  assert.equal(D3.plain('\\frac{\\partial L}{\\partial x_{12}}'), '∂L/∂x₁₂');
  assert.equal(D3.plain('\\delta^{\\circ}_{1}'), 'δ°₁');
  assert.equal(D3.plain('k^{(1)}_{11}'), 'k⁽¹⁾₁₁');
  // тексты: одни ключи на трёх языках, в en и uz нет кириллицы
  const flat = (o, pre = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? flat(v, pre + k + '.') : [[pre + k, v]]));
  const keys = (L) => flat(D3.TXT[L]).map(([k]) => k).sort();
  for (const L of ['en', 'uz']) {
    assert.deepEqual(keys(L), keys('ru'), L);
    for (const [k, v] of flat(D3.TXT[L])) {
      const txt = typeof v === 'function' ? String(v(1, 2, 3, 4)) : Array.isArray(v) ? v.join(' ') : String(v);
      assert.doesNotMatch(txt, CYR, L + ' ' + k);
    }
  }
});

test('3D-модель: подписи операций между слоями, место клетки, гистограмма, пол и окно «Прохода по слоям»', () => {
  const MAIN = ['x', 'z', 'a', 'p', 'h', 'o', 'L'];
  const finite3 = (q) => Array.isArray(q) && q.length === 3 && q.every(Number.isFinite);
  for (const p0 of G.bankProblems('ru')) {
    const p = fresh(p0);
    const d = A.dims(p.cnn);
    for (const ph of V.PHASES) {
      for (const vert of [false, true]) {
        const lay = D3.layout(D3.model(p, 0, ph, () => true, 'ru'), {}, null, vert);
        const here = MAIN.filter((k) => lay.layers[k]);
        for (const L of LANGS) {
          const tr = D3.transitions(D3.model(p, 0, ph, () => true, L), lay, L, vert);
          const where = p.key + ' ' + ph + ' ' + L + (vert ? ' сверху вниз' : '');
          if (ph === 'up') {
            assert.equal(tr.length, 0, where);
            continue;
          }
          // стрелка между каждой парой соседних слоёв, по ходу сети (в обратном проходе — против)
          assert.equal(tr.length, here.length - 1, where);
          tr.forEach((T, n) => {
            assert.equal(T.a + T.b, here[n] + here[n + 1], where);
            assert.ok(T.main && !/undefined|NaN|\[object/.test(T.main + ' ' + T.sub), where + ': ' + T.main);
            if (L !== 'ru') assert.doesNotMatch(T.main + ' ' + T.sub, CYR, where);
            assert.ok(finite3(T.from) && finite3(T.to), where);
            const ax = vert ? 1 : 0;
            const go = (T.to[ax] - T.from[ax]) * (vert ? -1 : 1) * (ph === 'bw' ? -1 : 1);
            assert.ok(go > 0, where + ': направление ' + T.a + T.b);
          });
        }
        // пол под картами (на узком экране — стена за ними) и тень у каждого слоя
        const fl = D3.floorOf(lay, vert);
        assert.ok(fl && fl.lines.length > 4 && fl.lines.every((l) => finite3(l.a) && finite3(l.b) && l.op >= 0 && l.op <= 1), p.key + ' ' + ph);
        assert.equal(fl.shadows.length, Object.keys(lay.layers).length, p.key + ' ' + ph);
        assert.ok(fl.shadows.every((sh) => sh.pts.length === 4 && sh.pts.every(finite3)), p.key + ' ' + ph);
        for (const q of D3.cornersOf(lay, (sid) => !/^(det|op)\//.test(sid))) assert.ok((vert ? q[2] : q[1]) > fl.at, p.key + ' ' + ph + ': пол');
      }
      // «где клетка» для каждой клетки сцены
      const M = D3.model(p, 0, ph, () => true, 'ru');
      for (const Ly of M.layers) for (const sl of Ly.slices) for (const row of sl.cells) for (const c of row) {
        for (const L of LANGS) {
          const w = D3.whereOf(c.id, d, L);
          assert.ok(w.length > 2 && !/undefined|NaN/.test(w), p.key + ' ' + c.id + ' ' + L + ': ' + w);
          if (L !== 'ru') assert.doesNotMatch(w, CYR, p.key + ' ' + c.id + ' ' + L);
        }
      }
      // «Проход по слоям»: у шага — операция; у свёртки скользит окно входа, у пулинга — окно карты A
      for (const stg of D3.passStages(p, 0, ph, 'ru')) {
        assert.ok(stg.grp, p.key + ' ' + stg.key);
        if (stg.grp === 'conv') {
          const [f, i, j] = stg.sel.split(':').slice(1).map(Number);
          assert.equal(stg.win.length, d.C * d.k * d.k, p.key + ' ' + stg.key);
          const want = [];
          for (let c = 0; c < d.C; c++) for (let u = 0; u < d.k; u++) for (let v = 0; v < d.k; v++) {
            const x = A.cell(d, i, j, u, v);
            if (x) want.push(['x', c, x[0], x[1]].join(':'));
          }
          assert.deepEqual(stg.win.filter((x) => x.startsWith('x:')).sort(), want.sort(), p.key + ' ' + stg.key + ' (фильтр ' + (f + 1) + ')');
        } else if (stg.grp === 'pool') {
          assert.ok(stg.win.length >= 1 && stg.win.length <= 4 && stg.win.every((x) => x.startsWith('a:' + stg.sel.split(':')[1] + ':')), p.key + ' ' + stg.key);
        } else assert.equal(stg.win, null, p.key + ' ' + stg.key);
      }
    }
  }
  // гистограмма: столбцы равной ширины от наименьшего до наибольшего, сумма — все значения
  const h = D3.hist([1, 2, 2, 3, -1, 0.5], 4);
  assert.equal(h.bins.length, 4);
  assert.equal(h.total, 6);
  assert.equal(h.bins.reduce((a, b) => a + b.n, 0), 6);
  assert.deepEqual([h.lo, h.hi], [-1, 3]);
  assert.deepEqual(h.bins.map((b) => b.n), [1, 1, 1, 3]); // [−1; 0), [0; 1), [1; 2), [2; 3]
  const h1 = D3.hist([2, 2, 2], 12);
  assert.equal(h1.bins.length, 1);
  assert.equal(h1.bins[0].n, 3);
  assert.equal(D3.hist([NaN], 5), null);
});

test('задачи от ИИ и «Своя сеть»: схема, проверка, отказ от неподходящей сети', () => {
  const good = clone(MC.cnnBank[0]);
  assert.ok(G.validate(good, 'ru').ok);
  const bigK = clone(good);
  bigK.cnn.K = [[[[1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4]]]];
  assert.equal(G.validate(bigK, 'ru').ok, false, 'ядро 4×4');
  const wrongW = clone(good);
  wrongW.cnn.W = [wrongW.cnn.W[0].concat([1])];
  assert.equal(G.validate(wrongW, 'ru').ok, false, 'длина весов не равна длине h');
  const lie = clone(good);
  lie.answers = { out: [123.456], grad: [] };
  assert.equal(G.validate(lie, 'ru').ok, false, 'неверный ответ ИИ');
  assert.ok(G.SCHEMA && JSON.stringify(G.SCHEMA).includes('cnn'));
  for (const L of LANGS) assert.ok(G.SYSTEM[L] && G.STR[L].kinds.cnn, L);
  // «Своя сеть»: случайные числа на разных устройствах сети дают проверенную задачу
  const C = MC.cnnCustom;
  let made = 0;
  for (const shape of [{}, { C: 2, F: 2 }, { k: 3, H: 5, W: 5, stride: 2, pad: 1, pool: 'avg' }, { pool: 'max', H: 4, W: 4 }, { pool: 'avg', act: 'tanh', nO: 2, out: 'softmax', loss: 'ce' }, { act: 'sig', out: 'sig', loss: 'bce', gx: true }]) {
    for (let n = 1; n <= 6; n++) {
      const s = Object.assign({}, C.DEF, shape);
      C.shape(s);
      assert.ok(C.randomGood(s, 'ru'), 'случайная сеть ' + JSON.stringify(shape));
      const v = G.validate({ kind: 'cnn', level: 2, title: 'x', story: 'x', idea: 'x', cnn: clone(C.specOf(s)) }, 'ru', { source: 'custom' });
      if (v.ok) made++;
    }
  }
  assert.equal(made, 36);
  for (const L of ['en', 'uz']) {
    const flat = JSON.stringify(C.STR[L]) + Object.values(C.STR[L]).filter((f) => typeof f === 'function').map((f) => String(f(1, 2, 3))).join(' ');
    assert.doesNotMatch(flat, CYR, 'custom ' + L);
    assert.deepEqual(Object.keys(C.STR[L]).sort(), Object.keys(C.STR.ru).sort(), 'custom ' + L);
  }
});

test('страницы, программа курса и тексты интерфейса на трёх языках', () => {
  const tr = MC.course.trainer('cnn');
  assert.ok(tr);
  assert.equal(tr.lesson, '8.3');
  for (const L of ['en', 'uz']) assert.ok(tr.i18n.title[L] && !CYR.test(tr.i18n.title[L] + tr.i18n.summary[L]), L);
  const files = { ru: 'trainers/cnn/index.html', en: 'en/trainers/cnn/index.html', uz: 'uz/trainers/cnn/index.html' };
  const shape = (html) => ({
    ids: [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]),
    rows: (html.match(/<tr>/g) || []).length,
    li: (html.match(/<li>/g) || []).length,
    math: (html.match(/\$/g) || []).length,
    code: (html.match(/<code>/g) || []).length,
  });
  const ru = shape(read(files.ru));
  for (const [L, f] of Object.entries(files)) {
    assert.equal(MC.course.trainerHref('cnn', '', L), f);
    const html = read(f);
    assert.deepEqual(shape(html), ru, L);
    assert.ok(html.includes(' ' + MC.cnnBank.length + ' '), f + ': число задач набора');
    assert.match(html, /<div id="cn-order"><\/div>/);
    assert.match(html, /<div id="cn-solve"><\/div>/);
    assert.match(html, /<section id="cnn-test">\s*<h2>[^<]+<\/h2>[\s\S]*?<div id="cn-test"><\/div>\s*<\/section>\s*<\/main>/, f + ': раздел «Тест CNN» в конце страницы');
    assert.match(html, /cnn\.js,(\.\.\/\.\.\/\.\.\/trainers\/cnn\/)?bank\.js,(\.\.\/\.\.\/\.\.\/trainers\/cnn\/)?cnntr\.js,(\.\.\/\.\.\/\.\.\/trainers\/cnn\/)?views\.js,(\.\.\/\.\.\/\.\.\/trainers\/cnn\/)?net3d\.js,(\.\.\/\.\.\/\.\.\/trainers\/cnn\/)?imgtest\.js,(\.\.\/\.\.\/\.\.\/trainers\/|\.\.\/)neural-net\/sheet\.js,(\.\.\/\.\.\/\.\.\/trainers\/cnn\/)?custom\.js,(\.\.\/\.\.\/\.\.\/trainers\/|\.\.\/)backprop\/app\.js"/, f);
    if (L !== 'ru') assert.ok(!CYR.test(html), L + ': кириллица');
  }
  // имена из раздела «Как вводить ответ» — настоящие имена задач набора
  const names = new Set();
  for (const p0 of G.bankProblems('ru')) {
    const p = fresh(p0);
    for (const s of G.plan(p, 'guided', 'ru')) for (const f of s.fields) names.add(f.name || f.key);
    for (const g of G.data(p).given) names.add(g.name);
  }
  for (const n of ['x_12', 'x2_12', 'k_11', 'k2c1_11', 'b', 'z_11', 'a_11', 'p_11', 'h1', 'w_1', 'w2_3', 'c', 'yh', 'L', 'dO', 'd_11', 'gk_11', 'gb', 'gw_1', 'gx_11', 'k_11_1']) assert.ok(names.has(n), 'имя ' + n);
  // строки модулей: те же ключи на трёх языках, без кириллицы в переводах
  for (const T of [V.TXT, G.STR]) for (const L of ['en', 'uz']) assert.deepEqual(Object.keys(T[L]).sort(), Object.keys(T.ru).sort(), L);
  for (const L of ['en', 'uz']) {
    const flat = JSON.stringify(V.TXT[L]) + Object.values(V.TXT[L].ins).concat(Object.values(V.TXT[L])).filter((f) => typeof f === 'function').map((f) => String(f(1, 2, 3))).join(' ');
    assert.doesNotMatch(flat, CYR, 'views ' + L);
  }
  // общий интерфейс настроен на свёрточную сеть
  const conf = MC.trainerConf;
  assert.equal(conf.core, G);
  assert.equal(conf.views, V);
  assert.equal(conf.host, 'cn');
  assert.equal(conf.store, 'cnn-trainer');
});

/* ---------------------------------------------------------------- «Тест CNN»: своё изображение через слои сети */
const P2 = new Proxy({}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 2 : 2) });
/** Все строки объекта текстов: функции вызываются с «числом» 2 в любом поле. */
function strings(o, out = []) {
  if (typeof o === 'string') out.push(o);
  else if (typeof o === 'function') out.push(String(o(P2, P2, P2, P2)));
  else if (Array.isArray(o)) o.forEach((x) => strings(x, out));
  else if (o && typeof o === 'object') Object.values(o).forEach((x) => strings(x, out));
  return out;
}
const shapeKeys = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.fromEntries(Object.keys(o).sort().map((k) => [k, shapeKeys(o[k])])) : Array.isArray(o) ? o.length : typeof o);
const meanAbs = (T, c, j0, j1) => {
  let s = 0;
  let n = 0;
  for (let i = 0; i < T.H; i++) for (let j = j0; j <= j1; j++) { s += Math.abs(CT.at(T, c, i, j)); n++; }
  return s / n;
};

test('Тест CNN: свёртка, активация и пулинг совпадают с движком тренажёра на каждой задаче набора', () => {
  for (const p of G.bankProblems('ru')) {
    const s = p.cnn;
    const fw = A.forward({ K: s.K, b: s.b, W: s.W, c: s.c }, s);
    const X = CT.fromNested(s.x);
    const Z = CT.conv(X, s.K, s.b, s.stride, s.pad);
    assert.deepEqual(CT.toNested(Z), fw.z, p.key + ': z — тот же порядок сложения, числа совпадают точно');
    const Ac = CT.act(Z, s.act);
    CT.toNested(Ac).flat(2).forEach((v, n) => assert.ok(Math.abs(v - fw.a.flat(2)[n]) < 1e-12, p.key + ': a'));
    if (s.pool !== 'none') CT.toNested(CT.pool(Ac, s.pool, s.pstride).T).flat(2).forEach((v, n) => assert.ok(Math.abs(v - fw.P.flat(2)[n]) < 1e-12, p.key + ': P'));
    // сеть задачи через run: стадии в том же порядке и с теми же числами
    const R = CT.run(CT.taskSpec(p, 'ru'), X);
    assert.equal(R.error, null);
    assert.deepEqual(R.stages.map((S) => S.kind), ['input', 'conv'].concat(s.act === 'id' ? [] : ['act'], s.pool === 'none' ? [] : ['pool'], ['gap']), p.key);
    assert.deepEqual(CT.toNested(R.stages[1].T), fw.z, p.key + ': run');
    // сеть задачи целиком на изображении, уменьшенном до её входа: размеры задачи, входы в её диапазоне, конечный ŷ
    const TP = CT.taskPass(p, CT.sample('house', 128), false);
    const d = A.dims(s);
    assert.deepEqual([TP.d.C, TP.d.H, TP.d.Wd, TP.d.Ho, TP.d.flat], [d.C, d.H, d.Wd, d.Ho, d.flat], p.key);
    const lo = Math.min(...s.x.flat(2));
    const hi = Math.max(...s.x.flat(2));
    TP.x.flat(2).forEach((v) => assert.ok(v >= lo - 0.006 && v <= hi + 0.006, p.key + ': вход в диапазоне задачи'));
    TP.fw.yh.forEach((v) => assert.ok(Number.isFinite(v), p.key + ': ŷ'));
  }
});

test('Тест CNN: ядра делают то, что о них написано; размеры карт, поле зрения, параметры и умножения — по формулам', () => {
  const img = CT.sample('stripes', 128);
  const X = CT.fromImage(img, 64, 64, 'gray', false);
  // тождественное ядро с отступом 1 повторяет вход
  assert.deepEqual([...CT.conv(X, [[CT.KER.ident]], [0], 1, 1).d], [...X.d]);
  // размытие постоянного изображения — то же число внутри карты
  const flat = CT.fromImage(CT.raster(() => [0.4, 0.4, 0.4], 32), 16, 16, 'gray', false);
  CT.conv(flat, [[CT.KER.blur]], [0], 1, 0).d.forEach((v) => assert.ok(Math.abs(v - 0.4) < 1e-12));
  // «Полосы»: слева вертикальные, справа горизонтальные — вертикальные края сильны слева, горизонтальные справа
  const Z = CT.conv(X, [[CT.KER.vedge], [CT.KER.hedge]], [0, 0], 1, 0);
  assert.ok(meanAbs(Z, 0, 0, 27) > 8 * meanAbs(Z, 0, 34, 61), 'вертикальные края — слева');
  assert.ok(meanAbs(Z, 1, 34, 61) > 8 * meanAbs(Z, 1, 0, 27), 'горизонтальные края — справа');
  // «Вертикальные − горизонтальные» во втором слое: синий (> 0) слева, оранжевый (< 0) справа
  const vh = CT.run(CT.classicSpec({ k1: ['vedge', 'hedge'], s1: 1, p1: 0, act1: 'relu', pool1: 'none', l2: true, k2: ['vh'], act2: 'id', pool2: 'none' }, 1, 'ru'), X);
  const L2 = vh.stages[vh.stages.length - 2].T;
  let left = 0;
  let right = 0;
  for (let i = 0; i < L2.H; i++) for (let j = 0; j < L2.W; j++) (j < 26 ? (left += CT.at(L2, 0, i, j)) : j > 34 ? (right += CT.at(L2, 0, i, j)) : 0);
  assert.ok(left > 0 && right < 0, 'vh: ' + left + ' / ' + right);
  // «Оба края рядом» слабее «Все признаки», но не пусто на букве
  const two = CT.run(CT.classicSpec({ k1: ['vedge', 'hedge'], act1: 'relu', pool1: 'max', l2: true, k2: ['all', 'corner'], act2: 'relu', pool2: 'none' }, 1, 'ru'), CT.fromImage(CT.sample('letter', 128), 64, 64, 'gray', false));
  const g2 = two.stages[two.stages.length - 1].vals;
  assert.ok(g2[1] > 0 && g2[1] < g2[0], 'corner: ' + g2);
  // второй слой недоступен без нужных ядер первого
  const noVH = CT.classicSpec({ k1: ['blur'], l2: true, k2: ['corner', 'vh'] }, 1, 'ru');
  assert.deepEqual(noVH.layers[1].ids, ['all']);
  // свёртка 3×3 → max 2×2 → свёртка 3×3 с отступом 1 → max 2×2: размеры, поле зрения 3 → 4 → 8 → 10
  const pref = { k1: ['vedge', 'hedge', 'diag', 'outline'], s1: 1, p1: 0, act1: 'relu', pool1: 'max', l2: true, k2: ['all', 'corner', 'vh'], act2: 'relu', pool2: 'max' };
  const R = CT.run(CT.classicSpec(pref, 1, 'ru'), X);
  assert.deepEqual(R.stages.map((S) => S.kind + (S.T ? S.T.C + 'x' + S.T.H + 'x' + S.T.W : '')), ['input1x64x64', 'conv4x62x62', 'act4x62x62', 'pool4x31x31', 'conv3x31x31', 'act3x31x31', 'pool3x15x15', 'gap']);
  assert.deepEqual(R.stages.map((S) => S.rf), [1, 3, 3, 4, 8, 8, 10, 10]);
  assert.equal(R.params, 4 * (9 + 1) + 3 * (4 * 9 + 1));
  assert.equal(R.mults, 4 * 62 * 62 * 9 + 3 * 31 * 31 * 36);
  // шаг 2 и отступ 1: (64 + 2 − 3) / 2 + 1 = 32, поле зрения 3 → 5 → 13 → 17
  const R2 = CT.run(CT.classicSpec(Object.assign({}, pref, { s1: 2, p1: 1, pool2: 'avg' }), 1, 'ru'), X);
  assert.deepEqual(R2.stages.filter((S) => S.T).map((S) => S.T.H), [64, 32, 32, 16, 16, 16, 8]);
  assert.deepEqual(R2.stages.map((S) => S.rf), [1, 3, 3, 5, 13, 13, 17, 17]);
  // цветной вход: три среза по трети ядра, параметров втрое больше
  const R3 = CT.run(CT.classicSpec({ k1: ['vedge'], act1: 'relu', pool1: 'none' }, 3, 'ru'), CT.fromImage(CT.sample('shapes', 128), 32, 32, 'rgb', false));
  assert.equal(R3.stages[1].params, 3 * 9 + 1);
  // карта меньше окна — честная ошибка, а не пустые карты
  assert.equal(CT.run(CT.classicSpec(Object.assign({}, pref, { s1: 2 }), 1, 'ru'), CT.fromImage(img, 4, 4, 'gray', false)).error, 'small');
});

test('Тест CNN: изображение, образцы, поле зрения клетки и разбор её вычисления', () => {
  for (const id of CT.SIDS) {
    const im = CT.sample(id, 128);
    assert.equal(im.data.length, 128 * 128 * 4, id);
    const g = CT.fromImage(im, 32, 32, 'gray', false);
    const st = CT.stats(g).per[0];
    assert.ok(st.max - st.min > 0.3, id + ': образец не однотонный');
    assert.ok(st.min >= 0 && st.max <= 1, id);
    // уменьшение 128 → 64 — среднее четырёх пикселей: средняя яркость сохраняется
    const a = CT.fromImage(im, 128, 128, 'gray', false);
    const b = CT.fromImage(im, 64, 64, 'gray', false);
    assert.ok(Math.abs(CT.stats(a).per[0].mean - CT.stats(b).per[0].mean) < 1e-9, id + ': среднее');
    const inv = CT.fromImage(im, 64, 64, 'gray', true);
    inv.d.forEach((v, n) => assert.ok(Math.abs(v + b.d[n] - 1) < 1e-12));
  }
  // неквадратное изображение: берётся середина
  const wide = { w: 4, h: 2, data: new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 255, 0, 0, 0, 255, 255, 255, 255, 255, 255, 255, 255, 255, 0, 0, 0, 255]) };
  assert.deepEqual([...CT.fromImage(wide, 2, 2, 'gray', false).d].map((v) => Math.round(v * 1000) / 1000), [1, 1, 1, 1]);
  // поле зрения: пиксель вне участка клетки не меняет её число, размер участка внутри карты — rf × rf
  const pref = { k1: ['vedge', 'outline'], s1: 2, p1: 1, act1: 'id', pool1: 'avg', l2: true, k2: ['all'], act2: 'id', pool2: 'avg' };
  const spec = CT.classicSpec(pref, 1, 'ru');
  const X = CT.fromImage(CT.sample('house', 128), 64, 64, 'gray', false);
  const R = CT.run(spec, X);
  const last = R.stages.length - 2;
  for (const [i, j] of [[3, 3], [0, 0], [7, 5]]) {
    const rects = CT.regionBack(R, last, i, i, j, j);
    const r0 = rects[0];
    if (i === 3) assert.deepEqual([r0.r1 - r0.r0 + 1, r0.q1 - r0.q0 + 1], [R.rf, R.rf]);
    const v0 = CT.at(R.stages[last].T, 0, i, j);
    for (const [r, q] of [[r0.r0 - 1, r0.q0], [r0.r1 + 1, r0.q1], [r0.r0, r0.q1 + 1], [r0.r1, r0.q0 - 1]]) {
      if (r < 0 || q < 0 || r >= 64 || q >= 64) continue;
      const X2 = CT.tensor(1, 64, 64);
      X2.d.set(X.d);
      X2.d[r * 64 + q] += 5;
      assert.ok(Math.abs(CT.at(CT.run(spec, X2).stages[last].T, 0, i, j) - v0) < 1e-12, 'пиксель вне поля зрения ' + r + ',' + q);
    }
    const X3 = CT.tensor(1, 64, 64);
    X3.d.set(X.d);
    for (let r = r0.r0; r <= r0.r1; r++) for (let q = r0.q0; q <= r0.q1; q++) X3.d[r * 64 + q] = 0.5 + 0.37 * Math.sin(r * 1.7 + q);
    assert.ok(Math.abs(CT.at(CT.run(spec, X3).stages[last].T, 0, i, j) - v0) > 1e-9, 'поле зрения влияет на клетку');
  }
  // разбор клетки: сумма произведений + b = z, φ(z) = a, пулинг — наибольшее или среднее окна, на каждой стадии
  const R2 = CT.run(CT.classicSpec({ k1: ['vedge', 'hedge', 'custom'], custom: [[0, 1, 0], [1, -4, 1], [0, 1, 0]], s1: 1, p1: 1, act1: 'relu', pool1: 'max', l2: true, k2: ['all', 'corner', 'vh'], act2: 'tanh', pool2: 'avg' }, 1, 'ru'), X);
  R2.stages.forEach((S, idx) => {
    if (!S.T) return;
    for (const [c, i, j] of [[0, 0, 0], [S.T.C - 1, S.T.H - 1, S.T.W - 1], [S.T.C - 1, S.T.H >> 1, S.T.W >> 2]]) {
      const ch = CT.cellChain(R2, idx, c, i, j);
      for (const st of ch) {
        if (st.kind === 'conv') {
          assert.equal(st.sum + st.b, st.z, 'conv ' + idx);
          assert.equal(st.sums.reduce((x, y) => x + y, 0).toFixed(12), st.sum.toFixed(12));
          st.prod.forEach((pc, q) => pc.forEach((row, u) => row.forEach((v, w) => assert.equal(v, st.win[q][u][w].pad ? 0 : st.K[q][u][w] * st.win[q][u][w].v))));
        }
        if (st.kind === 'act') assert.ok(Math.abs(st.a - (st.fn === 'relu' ? Math.max(0, st.z) : Math.tanh(st.z))) < 1e-15);
        if (st.kind === 'pool') {
          const vs = st.cells.map((x) => x.v);
          assert.ok(Math.abs(st.v - (st.type === 'max' ? Math.max(...vs) : vs.reduce((x, y) => x + y, 0) / 4)) < 1e-12);
          if (st.type === 'max') assert.equal(vs[st.pick], st.v);
        }
      }
      const top = ch[0];
      const val = top.kind === 'conv' ? top.z : top.kind === 'act' ? top.a : top.v;
      assert.ok(Math.abs(val - CT.at(S.T, c, i, j)) < 1e-12, 'разбор = клетка, стадия ' + idx);
    }
  });
});

test('Тест CNN: пояснения и «Что изменилось» из чисел изображения, тексты на трёх языках', () => {
  for (const L of ['en', 'uz']) {
    assert.deepEqual(shapeKeys(CT.TXT[L]), shapeKeys(CT.TXT.ru), L + ': те же ключи');
    for (const s of strings(CT.TXT[L])) assert.doesNotMatch(s, CYR, L + ': ' + s.slice(0, 80));
  }
  for (const L of LANGS) {
    assert.deepEqual(Object.keys(CT.TXT[L].K).sort(), CT.KIDS.concat('custom').sort(), L);
    assert.deepEqual(Object.keys(CT.TXT[L].K2).sort(), CT.L2IDS.slice().sort(), L);
    for (const s of strings(CT.TXT[L])) assert.doesNotMatch(s, /undefined|NaN|\[object/, L + ': ' + s.slice(0, 80));
  }
  const prefs = [
    { k1: ['vedge', 'hedge', 'diag', 'outline'], s1: 1, p1: 0, act1: 'relu', pool1: 'max', l2: true, k2: ['all', 'corner', 'vh'], act2: 'relu', pool2: 'max' },
    { k1: ['blur'], s1: 2, p1: 1, act1: 'sig', pool1: 'avg', l2: true, k2: ['all'], act2: 'tanh', pool2: 'none' },
    { k1: ['sharpen', 'emboss', 'ident', 'adiag', 'custom'], custom: [[1, 0, -1], [0, 0, 0], [-1, 0, 1]], s1: 1, p1: 1, act1: 'id', pool1: 'none', l2: false },
  ];
  for (const L of LANGS) {
    let prev = null;
    for (const id of CT.SIDS) {
      for (const [n, pref] of prefs.entries()) {
        const C = n === 2 ? 3 : 1;
        const R = CT.run(CT.classicSpec(pref, C, L), CT.fromImage(CT.sample(id, 128), 48, 48, C === 3 ? 'rgb' : 'gray', n === 1));
        R.stages.forEach((S, idx) => {
          const e = CT.explain(R, idx, L, { inv: n === 1 });
          assert.ok(e.length > 40, L + ' ' + id + ' ' + S.kind);
          assert.doesNotMatch(e, /undefined|NaN|Infinity|\[object/, e);
          if (L !== 'ru') assert.doesNotMatch(e, CYR, e);
        });
        assert.doesNotMatch(CT.rfText(R, L), /undefined|NaN/);
        const sum = CT.summary(R, L);
        if (prev) {
          const lines = CT.diff(prev, sum, { key: 'k1', from: 'a', to: 'b' }, L);
          assert.ok(lines.length >= 2 && lines[0].includes('a → b'), lines.join(' | '));
          lines.forEach((l) => assert.doesNotMatch(l, /undefined|NaN/));
        }
        prev = sum;
      }
    }
  }
  // числа по правилам языка
  assert.equal(CT.fmt(-0.25, 'ru'), '−0,25');
  assert.equal(CT.fmt(-0.25, 'en'), '−0.25');
  assert.equal(CT.fmt(3, 'uz'), '3');
  assert.equal(CT.int(242172, 'en'), '242,172');
});

test('Тест CNN: опыты «что меняет каждое свойство» — числа по формулам, выводы из чисел, три языка', () => {
  const finite = (T) => T.d.every((v) => Number.isFinite(v));
  const words = (E) => [E.text, E.note || ''].concat(...E.tiles.map((t) => [t.label].concat(...t.facts.map((x) => x.map(String)))));
  const check = (E, L, what) => {
    assert.ok(!E.error, what + ': ' + E.error);
    assert.ok(E.tiles.length >= 2 && E.text.length > 60, what);
    for (const t of E.tiles) assert.ok(finite(t.T) && t.T.H > 0 && t.T.W > 0, what + ' ' + t.label);
    for (const s of words(E)) {
      assert.doesNotMatch(s, /undefined|NaN|Infinity|\[object|null/, what + ': ' + s.slice(0, 120));
      if (L !== 'ru') assert.doesNotMatch(s, CYR, what + ': ' + s.slice(0, 120));
    }
  };
  const prefs = [
    { k1: ['vedge', 'hedge', 'diag', 'outline'], s1: 1, p1: 0, act1: 'relu', pool1: 'max', l2: true, k2: ['all', 'corner', 'vh'], act2: 'relu', pool2: 'max' },
    { k1: ['blur', 'vedge'], s1: 2, p1: 1, act1: 'sig', pool1: 'avg', l2: false },
    { k1: ['emboss'], s1: 1, p1: 1, act1: 'tanh', pool1: 'none', l2: true, k2: ['all'], act2: 'id', pool2: 'avg' },
  ];
  assert.deepEqual(CT.EXP_IDS, ['ker', 's', 'p', 'act', 'pool', 'size', 'shift', 'noise']);
  // то, на чём держится вывод опыта «Ядро»: на ровном месте яркости v отклик = (сумма чисел ядра)·v
  const flat = CT.tensor(1, 8, 8);
  flat.d.fill(0.6);
  for (const kid of CT.KIDS) {
    const Z = CT.conv(flat, [[CT.KER[kid]]], [0], 1, 0);
    const want = 0.6 * CT.kSum([CT.KER[kid]]);
    assert.ok(Z.d.every((v) => Math.abs(v - want) < 1e-12), kid);
  }
  // классические сети: каждый образец, три набора настроек, серый и цвет
  for (const L of LANGS) {
    for (const id of (L === 'ru' ? CT.SIDS : ['house', 'stripes'])) {
      for (const [n, pref] of prefs.entries()) {
        const C = n === 1 ? 3 : 1;
        const spec = CT.classicSpec(pref, C, L);
        const img = CT.sample(id, 128);
        const R = CT.run(spec, CT.fromImage(img, 48, 48, spec.ch, false));
        const B = CT.expBase(spec, img, { size: 48, inv: false, f: 1, rf: R.rf });
        for (const e of CT.EXP_IDS) {
          const E = CT.experiment(e, B, L, { d: 1, sigma: 0.1 });
          const what = L + ' ' + id + ' #' + n + ' ' + e;
          check(E, L, what);
          if (e === 'ker') {
            assert.equal(E.tiles.length, CT.KIDS.length, what);
            assert.ok(E.tiles.some((t) => t.now), what + ': ядро сети отмечено');
            for (const t of E.tiles) assert.equal(t.facts[0][1], CT.fmt(CT.kSum([CT.KER[t.key]]), L, 2), what + ' ' + t.key);
          }
          if (e === 's') {
            const [Z1, Z2] = E.tiles.map((t) => t.T);
            for (let i = 0; i < Z2.H; i++) for (let j = 0; j < Z2.W; j++) assert.equal(CT.at(Z2, 0, i, j), CT.at(Z1, 0, 2 * i, 2 * j), what);
          }
          if (e === 'p') {
            const [Z0, Z1] = E.tiles.map((t) => t.T);
            assert.equal(Z1.H - Z0.H, B.s === 1 ? 2 : 1, what);
          }
          if (e === 'act') {
            const T = Object.fromEntries(E.tiles.map((t) => [t.key, t.T]));
            assert.ok(T.relu.d.every((v) => v >= 0), what);
            assert.ok(T.sig.d.every((v) => v > 0 && v < 1) && T.tanh.d.every((v) => v > -1 && v < 1), what);
            T.id.d.forEach((v, k) => assert.equal(T.relu.d[k], Math.max(0, v)));
          }
          if (e === 'pool') {
            const T = Object.fromEntries(E.tiles.map((t) => [t.key, t.T]));
            assert.equal(T.max.H, Math.floor(T.none.H / 2), what);
            for (let i = 0; i < T.max.H; i++) {
              for (let j = 0; j < T.max.W; j++) {
                const w = [0, 1].flatMap((u) => [0, 1].map((v) => CT.at(T.none, 0, 2 * i + u, 2 * j + v)));
                assert.equal(CT.at(T.max, 0, i, j), Math.max(...w));
                assert.ok(Math.abs(CT.at(T.avg, 0, i, j) - (w[0] + w[1] + w[2] + w[3]) / 4) < 1e-12);
              }
            }
          }
          if (e === 'size') {
            assert.deepEqual(E.tiles.map((t) => t.key), CT.EXP_SIZES, what);
            for (const t of E.tiles) assert.equal(t.T.W, Math.floor((t.key + 2 * B.p - B.k) / B.s) + 1, what);
          }
          if (e === 'shift') {
            assert.equal(E.bars.length, R.stages.length, what);
            assert.equal(E.eq, B.s === 1 ? 'yes' : 'stride', what + ': эквивариантность свёртки');
            if (B.s === 1) assert.ok(E.n > 100, what);
          }
          if (e === 'noise' && id === 'house' && n === 0) {
            assert.ok(Math.abs(E.meas / E.pred - 1) < 0.1, what + ': шум на карте ' + E.meas + ' ≈ ' + E.pred);
            assert.ok(Math.abs(E.mb / E.pb - 1) < 0.1, what + ': у размытия ' + E.mb + ' ≈ ' + E.pb);
          }
        }
      }
    }
  }
  // сдвиг на шаг 2 при шаге свёртки 2 — снова эквивариантность
  {
    const spec = CT.classicSpec(prefs[1], 1, 'ru');
    const img = CT.sample('shapes', 128);
    const B = CT.expBase(spec, img, { size: 64, inv: false, f: 0, rf: 3 });
    const E = CT.experiment('shift', B, 'ru', { d: 2 });
    assert.equal(E.eq, 'yes');
  }
  // сети из задач набора: первая карта опыта «Ядро» — ядро задачи
  for (const L of LANGS) {
    for (const p of MC.cnnBank) {
      const spec = CT.taskSpec(p, L);
      const img = CT.sample('house', 128);
      let X0 = CT.fromImage(img, 32, 32, spec.ch, false);
      const R = CT.run(spec, X0);
      const B = CT.expBase(spec, img, { size: 32, inv: false, f: 0, rf: R.rf });
      for (const e of CT.EXP_IDS) {
        const E = CT.experiment(e, B, L, { d: 1, sigma: 0.1 });
        check(E, L, L + ' ' + p.key + ' ' + e);
        if (e === 'ker') assert.ok(E.tiles[0].now && E.tiles[0].label === B.name && !E.tiles[0].apply, p.key);
        for (const t of E.tiles) assert.ok(!t.apply || t.apply.key === 'size', p.key + ' ' + e + ': настройки сети задачи не меняются');
      }
    }
  }
});

test('Тест CNN: сдвиг, шум, участки самых сильных клеток и мера изменения', () => {
  const T = CT.tensor(1, 3, 4);
  T.d.forEach((_, k) => { T.d[k] = k; });
  const S = CT.shiftT(T, 1, 0);
  for (let i = 0; i < 3; i++) {
    assert.equal(CT.at(S, 0, i, 0), CT.at(T, 0, i, 0), 'край повторяется');
    for (let j = 1; j < 4; j++) assert.equal(CT.at(S, 0, i, j), CT.at(T, 0, i, j - 1));
  }
  const D = CT.shiftT(T, 0, 2);
  assert.equal(CT.at(D, 0, 2, 3), CT.at(T, 0, 0, 3));
  // шум: то же зерно — тот же шум; среднее ≈ 0, разброс ≈ σ
  const Z = CT.tensor(1, 64, 64);
  const N1 = CT.noiseT(Z, 0.2, 7);
  assert.deepEqual(Array.from(N1.d), Array.from(CT.noiseT(Z, 0.2, 7).d));
  assert.notDeepEqual(Array.from(N1.d), Array.from(CT.noiseT(Z, 0.2, 8).d));
  const m = N1.d.reduce((a, v) => a + v, 0) / N1.d.length;
  const sd = Math.sqrt(N1.d.reduce((a, v) => a + (v - m) * (v - m), 0) / N1.d.length);
  assert.ok(Math.abs(m) < 0.01 && Math.abs(sd / 0.2 - 1) < 0.05, m + ' ' + sd);
  // участки: по убыванию, только положительные, не ближе sep по Чебышёву
  const img = CT.sample('checker', 128);
  const spec = CT.classicSpec({ k1: ['vedge', 'outline'], s1: 1, p1: 0, act1: 'relu', pool1: 'none', l2: false }, 1, 'ru');
  const R = CT.run(spec, CT.fromImage(img, 64, 64, 'gray', false));
  const top = CT.topCells(R.stages[1].T, 1, 5, 4);
  assert.equal(top.length, 5);
  top.forEach((q, n) => {
    assert.ok(q.v > 0 && q.v === CT.at(R.stages[1].T, 1, q.i, q.j));
    if (n) assert.ok(top[n - 1].v >= q.v);
    for (const r of top.slice(0, n)) assert.ok(Math.max(Math.abs(r.i - q.i), Math.abs(r.j - q.j)) >= 4);
  });
  // мера изменения ‖B − A‖ / ‖A‖
  assert.equal(CT.relChange([3, 4], [3, 4]), 0);
  assert.ok(Math.abs(CT.relChange([3, 4], [0, 0]) - 1) < 1e-12);
  assert.ok(Math.abs(CT.relChange([3, 4], [6, 8]) - 1) < 1e-12);
  assert.equal(CT.kSum([[[1, -1], [2, 0]]]), 2);
  assert.equal(CT.kSq([[[1, -1], [2, 0]]]), 6);
  assert.deepEqual(CT.perC([[3, 6]], 3), [[[1, 2]], [[1, 2]], [[1, 2]]]);
});
