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
  'trainers/cnn/cnn.js', 'trainers/cnn/bank.js', 'trainers/cnn/cnntr.js', 'trainers/cnn/views.js', 'trainers/cnn/net3d.js', 'trainers/cnn/custom.js']) require(path.join(ROOT, f));
const MC = globalThis.MC;
const G = MC.cnnTrainer._pure;
const A = MC.nnArch.cnn;
const V = MC.cnnViews;
const D3 = MC.cnn3D;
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
    assert.match(html, /cnn\.js,(\.\.\/\.\.\/\.\.\/trainers\/cnn\/)?bank\.js,(\.\.\/\.\.\/\.\.\/trainers\/cnn\/)?cnntr\.js,(\.\.\/\.\.\/\.\.\/trainers\/cnn\/)?views\.js,(\.\.\/\.\.\/\.\.\/trainers\/cnn\/)?net3d\.js,(\.\.\/\.\.\/\.\.\/trainers\/|\.\.\/)neural-net\/sheet\.js,(\.\.\/\.\.\/\.\.\/trainers\/cnn\/)?custom\.js,(\.\.\/\.\.\/\.\.\/trainers\/|\.\.\/)backprop\/app\.js"/, f);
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
