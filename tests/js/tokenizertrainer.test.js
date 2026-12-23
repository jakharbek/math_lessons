// Тесты тренажёра «Токенизатор» (trainers/tokenizer): движок против независимых реализаций (BPE и WordPiece простым перебором,
// Витерби и шаг EM — перебором всех разбиений, UTF-8 — против TextEncoder, лаборатория — против обучения с нуля),
// встроенный набор на трёх языках (решается эталоном и записью через имена в обоих режимах), типичные ошибки,
// подсказки без ответа, лист и карточки величин, разбор по шагам, 3D-модель, «Что если», «Своя задача», лаборатория, страницы.
// node --test "tests/js/*.test.js"
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const TK = 'trainers/tokenizer/';
const NN = 'trainers/neural-net/';
for (const f of ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'assets/js/cam3d.js', NN + 'mathbase.js', NN + 'symbols.js', NN + 'walkp.js',
  'trainers/backprop/bp.js', ...['engine', 'tok', 'help', 'texts', 'bank', 'toktr', 'base', 'sheet', 'quant', 'views', 'net3d', 'walk', 'dep', 'lab', 'custom'].map((x) => TK + x + '.js')]) require(path.join(ROOT, f));
const { arith } = require('./lib/arith.js');
const MC = globalThis.MC;
const G = MC.tokenizerTrainer._pure;
const E = MC.tokEngine;
const A = MC.nnArch;
const LANGS = ['ru', 'en', 'uz'];
const CYR = /[а-яё]/i;
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const near = (a, b, m, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, m + ': ' + a + ' ≠ ' + b);
/** Текст без токенов: в них могут быть буквы любого алфавита. */
const plain = (s) => String(s).replace(/\\text(?:tt)?\{[^}]*\}/g, '').replace(/[«“][^»”]*[»”]/g, '').replace(/UTF-8: [^"]+/g, '');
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
      const e = how === 'expr' && f.type === 'num' ? G.exprFor(p, s.key, f.key, mode) : null;
      a[f.key] = e && e.src ? e.src : f.type === 'num' ? String(f.value) : f.value;
    }
    Object.assign(p.st.in, a);
    const r = G.check(p, s.key, a, L, mode, p.st);
    assert.ok(r.ok, p.key + ' ' + mode + ' ' + how + ' ' + s.key + ' (' + L + '): ' + JSON.stringify(r.fields).slice(0, 400));
    p.st.ok[s.key] = 1;
  }
  return p;
}

/* ---------------------------------------------------------------- движок против перебора */
/** Обучение «в лоб»: на каждом слиянии все пары считаются заново. */
function naive(words, K, end, wp) {
  let segs = words.map(({ w }) => (wp ? [...w].map((c, i) => (i ? '##' + c : c)) : [...w, ...(end ? ['_'] : [])]));
  const hist = [];
  for (let t = 0; t < K; t++) {
    const pc = new Map();
    const sc = new Map();
    segs.forEach((s, j) => s.forEach((x, i) => {
      sc.set(x, (sc.get(x) || 0) + words[j].n);
      if (i + 1 < s.length) { const k = x + ' ' + s[i + 1]; pc.set(k, (pc.get(k) || 0) + words[j].n); }
    }));
    let best = null;
    let v = 0;
    for (const [k, n] of pc) { const [a, b] = k.split(' '); const q = wp ? n / (sc.get(a) * sc.get(b)) : n; if (q > v + 1e-12) { v = q; best = [a, b]; } }
    const tok = best[0] + (wp ? best[1].replace(/^##/, '') : best[1]);
    segs = segs.map((s) => { const o = []; for (let i = 0; i < s.length; i++) if (s[i] === best[0] && s[i + 1] === best[1]) { o.push(tok); i++; } else o.push(s[i]); return o; });
    hist.push({ best, tok, segs });
  }
  return hist;
}
const segsAll = (w, toks) => (w === '' ? [[]] : toks.flatMap((t, k) => (w.startsWith(t) ? segsAll(w.slice(t.length), toks).map((r) => [k, ...r]) : [])));

test('движок: слияния BPE и WordPiece совпадают с пересчётом «в лоб»; учебный корпус — 113 → 62 токена', () => {
  for (const p of G.bankProblems('ru')) {
    if (!['bpe', 'wptrain'].includes(p.kind)) continue;
    const s = p[p.kind];
    const T = G.data(p).tok;
    naive(s.words, s.K, s.end, p.kind === 'wptrain').forEach((h, t) => {
      const b = T.stages[t].best;
      assert.deepEqual([b.a, b.b, b.token], [...h.best, h.tok], p.key + ' слияние ' + (t + 1));
      assert.deepEqual(T.stages[t + 1].segs, h.segs, p.key + ' разбиения ' + (t + 1));
    });
  }
  const p = G.bankProblems('ru').find((q) => q.key === 'tk-bpe-hug');
  const by = G.data(p).byName;
  assert.deepEqual(['N0', 'N1', 'N2', 'N3', 'V0', 'V3'].map((k) => by[k].value), [113, 93, 77, 62, 7, 10]);
  const w = G.data(G.bankProblems('ru').find((q) => q.key === 'tk-wp-first')).tok.stages[0].best;
  assert.deepEqual([w.a, w.b], ['##g', '##s'], 'на тех же словах WordPiece склеивает другую пару');
});

test('движок: кодирование — правило с наименьшим номером первым; WordPiece — самый длинный кусок', () => {
  const rules = [['e', 's'], ['es', 't'], ['l', 'o'], ['lo', 'w'], ['e', 'r']];
  const r = E.encodeBpe('lowest', rules, false);
  assert.deepEqual(r.out || r.steps.at(-1).seg, ['low', 'est']);
  const V = ['[UNK]', 'h', 'hu', 'hug', '##s', '##g', '##gs'];
  assert.deepEqual(E.encodeWp('hugs', V).out, ['hug', '##s']);
  const u = E.encodeWp('hugz', V);
  assert.deepEqual([u.out, u.unk], [['[UNK]'], true], 'незнакомая буква — всё слово [UNK]');
});

test('движок: Витерби и ожидаемые числа токенов совпадают с перебором всех разбиений', () => {
  let seen = 0;
  const cases = G.bankProblems('ru').filter((p) => p.kind === 'unigram').map((p) => p.unigram);
  cases.push({ word: 'abab', toks: [['a', 3], ['b', 5], ['ab', 2], ['ba', 4], ['aba', 1]].map(([t, n]) => ({ t, n })) });
  for (const s of cases) {
    const ns = s.toks.map((q) => q.n != null ? q.n : q.c);
    const Z = ns.reduce((a, b) => a + b, 0);
    const pr = ns.map((n) => n / Z);
    const lat = E.lattice(s.word, s.toks);
    const all = segsAll(s.word, s.toks.map((q) => q.t)).map((k) => ({ k, P: k.reduce((a, i) => a * pr[i], 1) }));
    const top = all.reduce((a, b) => (b.P > a.P ? b : a));
    const V = E.viterbi(lat, pr.map(Math.log));
    assert.deepEqual(V.path.map((a) => a.k), top.k, s.word);
    near(Math.exp(V.best[lat.L]), top.P, s.word);
    const F = E.forwardBackward(lat, pr);
    const sum = all.reduce((a, q) => a + q.P, 0);
    near(F.Z, sum, 'сумма');
    pr.forEach((_, i) => near(F.e[i], all.reduce((a, q) => a + q.P * q.k.filter((x) => x === i).length, 0) / sum, 'E[' + s.toks[i].t + ']'));
    seen += all.length;
  }
  assert.ok(seen > 8);
});

test('движок: UTF-8 совпадает с TextEncoder на всех границах длины', () => {
  const enc = new TextEncoder();
  for (const u of [0, 0x41, 0x7f, 0x80, 0xe9, 0x42f, 0x7ff, 0x800, 0x2018, 0x20ac, 0xffff, 0x10000, 0x1f431, 0x10ffff]) assert.deepEqual(E.utf8(u).bytes, [...enc.encode(String.fromCodePoint(u))], u.toString(16));
});

/* ---------------------------------------------------------------- набор */
test('набор: 19 задач шести форматов и трёх уровней решаются на трёх языках в обоих режимах', () => {
  assert.equal(MC.tokenizerBank.length, 19);
  for (const L of LANGS) {
    const ps = G.bankProblems(L);
    assert.equal(ps.length, 19, L);
    assert.deepEqual([...new Set(ps.map((p) => p.level))].sort(), [1, 2, 3]);
    assert.deepEqual([...new Set(ps.map((p) => p.kind))].sort(), [...MC.tok.KINDS].sort());
    for (const p0 of ps) {
      if (L !== 'ru') assert.doesNotMatch(plain(p0.title + p0.story + p0.idea + JSON.stringify(G.statement(fresh(p0), L, 'guided'))), CYR, p0.key + ' ' + L);
      for (const mode of ['guided', 'free']) for (const how of ['num', 'expr']) {
        const p = solveAll(fresh(p0), mode, L, how);
        for (const s of G.plan(p, mode, L)) {
          const e = G.explain(p, s.key, L);
          assert.ok(e && !/undefined|NaN|\[object/.test(e + s.title), p.key + ' ' + s.key);
          if (L !== 'ru') assert.doesNotMatch(plain(e + s.title), CYR, p.key + ' ' + s.key + ' ' + L);
        }
        const S = G.summary(p, L);
        assert.ok(S.rows.length && !/undefined|NaN/.test(JSON.stringify(S)));
      }
      assert.ok(G.howto(p0, L).items.length >= 3);
    }
  }
});

test('типичные ошибки не принимаются и объясняются; подсказки не выдают ответ; справка у каждого поля', () => {
  const whys = new Set();
  const D0 = (L, v) => String(+(+v).toFixed(4)).replace('.', L === 'en' ? '.' : '{,}');
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = fresh(p0);
    const D = G.data(p);
    for (const s of G.plan(p, 'guided', L)) {
      const right = {};
      for (const f of s.fields) right[f.key] = f.type === 'num' ? String(f.value) : f.value;
      const h = G.hints(p, s.key, L, 'guided');
      assert.ok(h[0] && h[0].length > 10 && !/undefined|=>/.test(h.join()), p.key + ' ' + s.key);
      for (const f of s.fields) {
        const H = G.fieldHelp(p, s.key, f.key, L, 'guided');
        assert.ok(H && H.t && H.what && H.rule, p.key + ' ' + f.key);
        if (L === 'en') assert.ok(!/\{,\}/.test(JSON.stringify(H)), 'десятичная запятая: ' + f.key);
        assert.ok(G.NUDGE[L][f.help], 'нет «что проверить»: ' + f.help);
        if (f.type === 'num' && h[1]) for (const line of h[1].split('  \n').filter((l) => l.startsWith('$' + f.lhs + ' ='))) assert.notEqual(line.slice(1, -1).split(' = ').pop(), D0(L, f.value), 'подсказка выдаёт ответ: ' + p.key + ' ' + line);
        for (const w of (D.byName[f.name || f.key] || f).wrongs || []) {
          assert.ok(G.WRONG[L][w.why], L + ': нет текста ошибки ' + w.why);
          if (w.v === f.value || (typeof w.v === 'number' && Math.abs(w.v - f.value) < 1e-6 * Math.max(1, Math.abs(f.value)))) continue;
          const r = G.check(p, s.key, Object.assign({}, right, { [f.key]: String(w.v) }), L, 'guided', p.st).fields[f.key];
          assert.ok(!['correct', 'approx'].includes(r.status) && r.msg, p.key + ' ' + f.key + ' ' + w.why + ': ' + JSON.stringify(r));
          whys.add(w.why);
        }
      }
      Object.assign(p.st.in, right);
      p.st.ok[s.key] = 1;
    }
  }
  assert.ok(whys.size >= 12, 'видов ошибок: ' + [...whys]);
});

/* ---------------------------------------------------------------- лист, карточки, разбор */
test('лист и карточки: арифметика сходится, каждая величина размечена и имеет карточку', () => {
  const Q = MC.tokQ;
  let eqs = 0;
  let cards = 0;
  const eq = (tx, m) => { assert.doesNotMatch(tx, /undefined|NaN/, m); const r = arith(tx); eqs += r.checked; assert.equal(r.bad, null, m + ': ' + tx + ' — ' + r.bad); };
  for (const L of LANGS) for (const p0 of G.bankProblems(L)) {
    const p = fresh(p0);
    const c = Q.ctxOf(p, 0);
    const steps = new Set(G.data(p).steps.map((s) => s.key));
    const seen = new Set();
    for (const b of MC.tokSheet.sheet(p, L).blocks) for (const it of b.items) {
      it.steps.forEach((k) => { assert.ok(steps.has(k), p.key + ' ' + k); seen.add(k); });
      if (L !== 'ru') assert.doesNotMatch(plain(it.title + it.lines.map((l) => l.text || '').join()), CYR, p.key);
      for (const l of it.lines) {
        if (l.tex) { eq(l.tex, p.key + ' ' + it.title); assert.ok(Q.mark(l.tex, c).includes('nn=' + l.name + '}'), p.key + ': не размечена ' + l.name); }
        (l.more || []).forEach((x) => x.tex && eq(x.tex, p.key + ' ' + it.title));
        (l.c || []).forEach((x) => assert.ok(MC.nnBase.CONCEPTS[x], 'понятие ' + x));
      }
    }
    G.plan(p, 'guided', L).forEach((s) => assert.ok(seen.has(s.key), p.key + ': шага нет на листе ' + s.key));
    for (const q of Q.graph(p).list) {
      const I = Q.info(p, q.name, L, G.KIT);
      assert.ok(I && I.kind && I.what && I.name && I.value, p.key + ' ' + q.name);
      I.from.forEach((x) => eq(x, p.key + ' карточка ' + q.name));
      cards++;
    }
  }
  assert.ok(eqs > 1000 && cards > 1000, eqs + ' ' + cards);
});

test('разбор по шагам: шаг на каждый шаг ленты, условие и вопросы на трёх языках', () => {
  assert.equal(MC.tokWalk.KEYS.length, 6);
  for (const L of LANGS) for (const p of G.bankProblems(L)) {
    const w = MC.tokWalk.walkOf(p, L);
    assert.equal(w.steps.length, w.count, p.key);
    assert.equal(w.count, G.plan(p, 'guided', L).length + 1, p.key);
    for (const s of w.steps) for (const t of [...s.tex, ...s.text, ...s.qa.flatMap((q) => [q.q, ...q.a])]) {
      assert.ok(t && !/undefined|NaN/.test(t), p.key + ' ' + s.id);
      assert.equal((t.match(/\$/g) || []).length % 2, 0, p.key + ': ' + t);
      if (L !== 'ru') assert.doesNotMatch(plain(t), CYR, p.key + ' ' + L);
    }
  }
});

/* ---------------------------------------------------------------- рисунки */
test('3D-модель: бруски не пересекаются и видны целиком во всех видах; нерешённое не показано', () => {
  const C3 = MC.cam3d;
  const D = MC.tok3D;
  const hit = (a, b) => ['x', 'y', 'z'].every((k, i) => Math.abs(a[k] - b[k]) < (a['whd'[i]] + b['whd'[i]]) / 2 - 1e-6);
  for (const L of ['ru', 'uz']) for (const p of G.bankProblems(L)) for (const s of G.plan(p, 'guided', L)) for (const cols of p.kind === 'unigram' ? [0] : [0, 9]) {
    const B = D.scene(p, s.key, () => true, L, cols).boxes;
    assert.ok(B.length && new Set(B.map((b) => b.id)).size === B.length, p.key);
    B.forEach((a, i) => B.slice(0, i).forEach((b) => assert.ok(!hit(a, b), p.key + ' ' + s.key + ': ' + a.id + ' и ' + b.id)));
    B.forEach((b) => b.q && assert.ok(MC.tokQ.graph(p).at.has(b.q), p.key + ': нет величины ' + b.q));
    const C = D.cornersOf(B);
    for (const [W, H] of [[720, 480], [340, 380]]) for (const v of Object.values(D.VIEW)) {
      const P = C3.projector(C3.fitCam(C, v.yaw, v.pitch, W, H, D.FOV), W, H);
      C.forEach((q) => { const t = P(q); assert.ok(t.x > -1 && t.x < W + 1 && t.y > -1 && t.y < H + 1, p.key + ' ' + s.key + ': за кадром'); });
    }
  }
  const p = G.bankProblems('ru').find((q) => q.key === 'tk-bpe-hug');
  const last = G.plan(p, 'guided', 'ru').at(-1).key;
  assert.ok(D.scene(p, last, () => false, 'ru').boxes.every((b) => [...String(b.label)].length <= 1), 'слитые токены видны до решения');
});

test('«Что от чего зависит»: частота зависит и от слов, где пара или символ исчезли при слиянии', () => {
  for (const L of LANGS) for (const p of G.bankProblems(L)) {
    if (p.kind !== 'bpe' && p.kind !== 'wptrain') continue;
    const g = MC.tokQ.graph(p);
    const T = G.data(p).tok;
    T.stages.slice(1, p[p.kind].K + 1).forEach((S, n) => {
      const was = T.stages[n];
      const names = g.D.steps.flatMap((s) => s.fields).filter((f) => f.role === 'sf' && f.name.startsWith('g' + (n + 1) + '_'));
      names.forEach((f) => { // символ, которого стало меньше, зависит от выбранного слияния
        const lost = was.syms.some((y) => f.lhs.includes('(' + MC.tok.tt(y.t) + ')') && y.n > f.value);
        if (lost && T.best[n + 1]) assert.ok(MC.tokQ.reach(g, f.name, false).has('b' + (n + 1)), p.key + ' ' + L + ': ' + f.name);
      });
    });
  }
});

/* ---------------------------------------------------------------- своя задача и лаборатория */
test('«Своя задача»: готовые примеры и случайные данные проходят проверку на трёх языках', () => {
  const C = MC.tokenizerCustom;
  for (const L of LANGS) for (const k of MC.tok.KINDS) {
    C.PRESETS[k].forEach((s, i) => { const r = C.problemOf(k, s, L); assert.ok(r.ok, L + ' ' + k + ' ' + i + ': ' + JSON.stringify(r.errors)); });
    for (let i = 0; i < 6; i++) {
      const s = C.randomGood(k, L);
      assert.ok(s, L + ' ' + k + ': случайные данные');
      solveAll(fresh(C.problemOf(k, s, L).problem), 'guided', L, 'expr');
    }
  }
  assert.equal(C.problemOf('bpe', Object.assign({}, C.PRESETS.bpe[0], { words: '' }), 'ru').ok, false);
});

test('лаборатория: быстрый пересчёт пар = обучение с нуля, текст собирается обратно, выводы — из чисел', () => {
  const Lb = MC.tokenizerLab;
  LANGS.forEach((L, i) => {
    const text = Lb.STORY[i];
    const m = E.fit(text, 90, 'bpe');
    // независимая проверка первых слияний: частота на момент слияния и наибольшая среди всех пар
    const cnt = new Map();
    E.preSplit(text).forEach((w) => cnt.set(w, (cnt.get(w) || 0) + 1));
    let segs = [...cnt].map(([w, n]) => ({ s: [...w], n }));
    m.merges.slice(0, 25).forEach(([a, b, n], t) => {
      const pc = new Map();
      segs.forEach((q) => q.s.forEach((x, k) => { if (k + 1 < q.s.length) { const kk = x + '\u0001' + q.s[k + 1]; pc.set(kk, (pc.get(kk) || 0) + q.n); } }));
      assert.equal(pc.get(a + '\u0001' + b), n, L + ' слияние ' + (t + 1));
      assert.equal(Math.max(...pc.values()), n, L + ' слияние ' + (t + 1) + ': не самая частая пара');
      segs = segs.map((q) => { const o = []; for (let k = 0; k < q.s.length; k++) if (q.s[k] === a && q.s[k + 1] === b) { o.push(a + b); k++; } else o.push(q.s[k]); return { s: o, n: q.n }; });
    });
    for (let k = 1; k < m.hist.length; k++) assert.ok(m.hist[k][1] <= m.hist[k - 1][1], 'текст не становится длиннее');
    const phrase = Lb.TXT[i].phrase0;
    for (const how of Lb.HOWS) {
      const M = Lb.fitOf(text, how, Lb.rangeOf(text, how)[1]);
      const t = E.encode(M, phrase);
      if (how !== 'wp') assert.equal(E.decode(M, t), phrase, L + ' ' + how);
      const rep = Lb.textReport(M, phrase, L);
      assert.ok(rep.includes(String(M.vocab.length)) && !/undefined|NaN/.test(rep), rep);
    }
    const b = E.fit(text, 300, 'byte');
    assert.equal(E.decode(b, E.encode(b, 'Ў 漢 🚀')), 'Ў 漢 🚀', 'байтовый BPE записывает любой символ');
    const R = Lb.compare(text, phrase, 300);
    for (const s of [Lb.cmpReport(R, L), Lb.sizeReport(m, L), Lb.langReport(Lb.langTax(0.8, 420), L)]) { assert.doesNotMatch(s, /undefined|NaN/); if (L !== 'ru') assert.doesNotMatch(s, CYR); }
    assert.equal(Lb.TXT[i].cases.length, Lb.TXT[0].cases.length);
    // сравнение на равных: выученных токенов сверх алфавита поровну, алфавиты у каждого свои
    for (const k of [20, 60, 300]) {
      const q = Lb.compare(text, phrase, k).map((x) => x.m.vocab.length - x.m.base);
      assert.ok(q[0] > 0 && q[0] <= k && q.every((x) => x === q[0]), L + ' ' + q);
    }
    // выводы не противоречат токенам: [UNK] — не «целое слово», «одинаковы» — только когда токены совпали
    const wp = Lb.fitOf(text, 'wp', Lb.rangeOf(text, 'wp')[1]);
    const rep = Lb.textReport(wp, phrase + ' QxQ7', L);
    assert.ok(rep.includes('[UNK]') && !rep.includes('QxQ7'), rep);
    const G2 = Lb.TXT[i].edge;
    for (const how of Lb.HOWS) {
      const M = Lb.fitOf(text, how, Lb.rangeOf(text, how)[1]);
      Lb.TXT[i].cases.forEach(([, a, b]) => {
        const same = JSON.stringify(E.encode(M, a).map((x) => x.t)) === JSON.stringify(E.encode(M, b).map((x) => x.t));
        const e = Lb.edgeReport(M, a, b, L);
        assert.equal(e.startsWith(G2.diff), !same, L + ' ' + how + ': ' + e);
        if (L !== 'ru') assert.doesNotMatch(e, CYR);
      });
    }
    assert.equal(Lb.edgeReport(wp, 'QQ', 'ZZ', L), G2.unkSame);
  });
  // несколько пробелов подряд — как в GPT-2: последний уходит к слову
  assert.deepEqual(E.preSplit('a   b c'), ['a', '  ', ' b', ' c']);
});

/* ---------------------------------------------------------------- страницы */
test('страницы и программа курса на трёх языках', () => {
  const tr = MC.course.trainer('tokenizer');
  assert.equal(tr.lesson, '8.3');
  for (const L of ['en', 'uz']) assert.ok(tr.i18n.title[L] && !CYR.test(tr.i18n.title[L] + tr.i18n.summary[L]), L);
  const files = { ru: 'trainers/tokenizer/index.html', en: 'en/trainers/tokenizer/index.html', uz: 'uz/trainers/tokenizer/index.html' };
  const shape = (h) => ({ ids: [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]), math: (h.match(/\$/g) || []).length, tags: [...h.slice(h.indexOf('<body')).matchAll(/<\/?[a-z0-9]+/g)].map((m) => m[0]) });
  const scripts = (h) => h.match(/data-scripts="([^"]+)"/)[1].split(',');
  const base = (h) => scripts(h).map((q) => path.basename(q));
  for (const [i, [L, f]] of Object.entries(files).entries()) {
    assert.equal(MC.course.trainerHref('tokenizer', '', L), f);
    const h = read(f);
    assert.deepEqual(shape(h), shape(read(files.ru)), L);
    assert.deepEqual(base(h), base(read(files.ru)), L);
    for (const q of scripts(h)) assert.ok(fs.existsSync(path.join(ROOT, path.dirname(f), q)), f + ': ' + q);
    assert.ok(h.includes(' ' + MC.tokenizerBank.length + ' '), f + ': число задач набора');
    for (const t of Object.values(MC.tokenizerLab.TXT[i].tabs)) assert.ok(h.includes(t), f + ': ' + t);
    if (L !== 'ru') assert.ok(!CYR.test(h), L + ': кириллица');
  }
  const conf = MC.trainerConf;
  assert.deepEqual([conf.core === G, conf.views === MC.tokViews, conf.store, conf.host], [true, true, 'tokenizer-trainer', 'tk']);
});
