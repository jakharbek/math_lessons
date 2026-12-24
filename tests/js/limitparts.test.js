/* «Предел» по составляющим (trainers/limit/<slug>/): навыки, задачи, рисунки и страницы двенадцати тренажёров.
 * Ответ каждого вопроса сверяется с движком пределов (series.js) или независимым счётом: поле chk у вопроса. */
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '../..');
const LANGS = ['ru', 'en', 'uz'];
const CYR = /[а-яё]/i;
const BAD = /NaN|\bundefined\b(?! at)|Infinity|\[object|\+ ?-|--|\+\+/;
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const FILES = ['assets/js/core.js', 'assets/js/course.js', 'assets/js/expr.js', 'trainers/backprop/bp.js', 'trainers/neural-net/mathbase.js',
  ...['parts', 'series', 'limit', 'steptext', 'help', 'texts', 'base', 'sheet', 'bank'].map((f) => `trainers/limit/${f}.js`), 'trainers/loss/kit.js', 'trainers/limit/drill.js', 'PART', 'trainers/limit/limittr.js',
  'trainers/neural-net/symbols.js', 'trainers/neural-net/sheet.js', ...['quant', 'chart', 'views', 'net3d', 'solve'].map((f) => `trainers/limit/${f}.js`), 'trainers/neural-net/walkp.js',
  ...['walk', 'dep', 'lab', 'custom'].map((f) => `trainers/limit/${f}.js`)];

/* Дочерний процесс: ядро страницы одного приёма. */
if (process.env.LIMIT_PART) {
  globalThis.MC_LIMIT_PART = process.env.LIMIT_PART;
  require(path.join(ROOT, 'assets/js/core.js'));
  require(path.join(ROOT, 'assets/js/course.js'));
  const slug = globalThis.MC.course.trainers.find((t) => t.part === process.env.LIMIT_PART).folder;
  FILES.slice(2).forEach((f) => require(path.join(ROOT, f === 'PART' ? `trainers/${slug}/part.js` : f)));
  const MC = globalThis.MC;
  const G = MC.limitTrainer._pure;
  const out = { kinds: G.KINDS, store: MC.trainerConf.store, bank: {} };
  LANGS.forEach((l) => { out.bank[l] = G.bankProblems(l).map((p) => [p.key, p.kind, p.title]); });
  const p = G.bankProblems('ru').slice(-1)[0];
  out.share = G.decodeShare(G.encodeShare([p], 'train'), 'ru').problems.length;
  out.tabs = MC.limitPart.tabs.every((k) => MC.limitLab.T.tabs[k]);
  process.stdout.write(JSON.stringify(out));
  return;
}

FILES.filter((f) => f !== 'PART').forEach((f) => require(path.join(ROOT, f)));
const MC = globalThis.MC;
const { limitDrill: D, limSeries: S, limit: E, expr: X } = MC;
const G = MC.limitTrainer._pure;
const parts = MC.course.trainers.filter((t) => t.parent === 'limit');
const DATA = parts.map((p) => { delete MC.limitPartData; require(path.join(ROOT, 'trainers', p.folder, 'part.js')); return { p, d: MC.limitPartData }; });
const c = (s) => { const q = X.compile(s, ['x', 'y', 'n', 'h', 't', 'k']); assert.ok(q.ok, s); return q.ast; };
const close = (a, b) => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(b));
/** Предел последовательности с (−1)ⁿ: чётные и нечётные номера отдельно. */
function seqLim(f) {
  const h = [1, -1].map((g) => S.limit(c(f.replace(/\(-1\)\^n/g, `(${g})`).replace(/\(-([\d.]+)\)\^n/g, `(${g})*$1^n`)), S.at('inf'), { v: 'n' }));
  return h[0].kind === h[1].kind && (h[0].kind !== 'num' || close(h[0].v, h[1].v)) ? h[0] : { kind: 'none' };
}
/** Верен ли ответ вопроса по независимому счёту; false — у вопроса нет поля сверки. */
function verify(q, id) {
  const k = q.chk || {};
  let seen = false;
  if (k.f) {
    seen = true;
    const L = k.v === 'n' ? seqLim(k.f) : S.limit(c(k.f), S.at(String(k.a)), { v: k.v || 'x' });
    const w = 'L' in k ? k.L : q.v;
    if (k.none) assert.equal(L.kind, 'none', id + k.f);
    else if (typeof w === 'number') assert.ok(L.kind === 'num' && close(L.v, w), `${id}${k.f} → ${k.a}: ${L.kind} ${L.v} ≠ ${w}`);
    else assert.equal(L.kind, w, id + k.f);
  }
  if (k.form) { seen = true; assert.equal(S.form(c(k.form), S.at(k.a)), k.is, id + k.form); }
  if (k.same) { seen = true; assert.ok(E.sameFn((z) => X.evaluate(c(k.same[0]), z), (z) => X.evaluate(c(k.same[1]), z), q.vars || ['x'], q.range || [0.2, 3]), id + k.same); }
  if (k.near) { seen = true; assert.ok(Math.abs(X.evaluate(c(k.near), { [k.v || 'x']: k.x }) - q.v) < 1e-6, id + k.near); }
  if (k.sides) {
    seen = true;
    const [a, b] = k.sides.map((f, j) => S.limit(c(f), S.at(k.a + (j ? '+' : '-'))));
    const same = a.kind === 'num' && b.kind === 'num' && close(a.v, b.v);
    if (k.is) assert.equal(a.kind !== 'num' || b.kind !== 'num' ? 'second' : !same ? 'jump' : k.c === a.v ? 'cont' : 'rem', k.is, id);
    else assert.equal(q.v, same ? a.v : 'none', id);
  }
  if (k.k) { seen = true; const [a, b] = k.k.map((f) => X.evaluate(c(f), { x: k.a, k: q.v })); assert.ok(close(a, b), id); }
  if (k.ok) { seen = true; assert.ok(k.ok(), id); }
  return seen;
}

test('двенадцать приёмов: по одному на каждый формат общего тренажёра', () => {
  assert.deepEqual(parts.map((p) => p.part).sort(), G.KINDS.slice().sort());
  DATA.forEach(({ p, d }) => {
    assert.equal(d.kind, p.part);
    assert.equal(D.SIZE[d.kind], d.skills.length, p.id + ': SIZE');
    assert.equal(new Set(d.skills.map((s) => s.id)).size, d.skills.length);
    for (const L of ['en', 'uz']) assert.ok(!CYR.test(p.i18n.title[L] + p.i18n.summary[L]), p.id);
    d.skills.forEach((s) => [s.n, s.r].forEach((a) => { assert.equal(a.length, 3, p.id + s.id); assert.ok(!CYR.test(a[1] + a[2]), p.id + s.id); }));
  });
});

for (const { p, d } of DATA) {
  test(p.id + ': вопросы всех навыков верны, эталон принимается, ошибки узнаются', () => {
    for (const sk of d.skills) {
      const uniq = new Set();
      let checked = 0;
      for (let i = 0; i < 240; i++) {
        const q = D.question(sk, i * 7919 + 1, 1 + (i % 3));
        const id = `${p.id} ${sk.id} #${i} `;
        uniq.add(JSON.stringify([q.tex, q.table, q.v, q.src]));
        if (verify(q, id)) checked++;
        for (const L of LANGS) {
          const all = [D.loc(q.ask || sk.ask, L), q.tex ? D.locTex(q.tex, L) : '', ...q.steps.map((s) => D.loc(s, L)), D.right(q, L), JSON.stringify(q.table || ''), ...(q.opts || []).map((o) => D.loc(o, L))].join(' ¦ ');
          assert.doesNotMatch(all, BAD, id + L);
          if (L !== 'ru') assert.doesNotMatch(all, CYR, id + L);
          const a = q.type === 'pick' ? q.i : q.type === 'expr' ? q.src : typeof q.v === 'number' ? String(q.v) : { inf: '∞', '-inf': '-∞', none: 'нет' }[q.v];
          assert.ok(D.check(q, a, L).ok, id + 'эталон ' + a);
          q.wrongs.forEach(([v, w]) => {
            assert.ok(D.WHY[w], id + w);
            const r = D.check(q, v === 'none' ? 'нет' : typeof v === 'number' ? v.toFixed(12) : String(v), L);
            // при некоторых числах «типичная ошибка» совпадает с верным ответом — тогда она и принимается как верная
            const same = typeof v === 'number' && typeof q.v === 'number' ? Math.abs(v - q.v) <= 1e-9 * Math.max(Math.abs(v), Math.abs(q.v)) : q.type === 'expr' ? E.sameFn((z) => X.evaluate(c(String(v)), z), (z) => X.evaluate(c(q.src), z), q.vars || ['x'], q.range || [0.2, 3]) : v === q.v;
            assert.equal(r.ok, same, id + v);
            if (!same) assert.ok(r.why, id + v + ': ошибка узнана без объяснения');
          });
        }
        assert.ok(q.steps.length, id);
        if (d.kind === 'expo' && typeof q.v === 'number' && q.v !== 0) assert.ok(!D.check(q, '0', 'ru').ok, id + '0 вместо малого числа');
      }
      assert.ok(uniq.size >= 10, `${p.id} ${sk.id}: разных вопросов ${uniq.size}`);
      // «val» и «rate» первого приёма — счёт по формуле самого вопроса, предела там нет
      if (!(d.kind === 'look' && /^(val|rate)$/.test(sk.id))) assert.equal(checked, 240, `${p.id} ${sk.id}: без сверки`);
    }
  });
  test(p.id + ': задачи проходят проверку ядра, рисунок говорит без сбоев на краях ползунков', () => {
    assert.equal(d.bank.length, 6);
    const keys = new Set(MC.limitBank.map((b) => b.key));
    for (const b of d.bank) {
      assert.ok(!keys.has(b.key), b.key);
      keys.add(b.key);
      assert.ok(!JSON.stringify(b.title).includes('$'), b.key + ': название стоит и на кнопке — без формул');
      for (const L of LANGS) {
        const v = G.validate(b, L, { source: 'bank' });
        assert.ok(v.ok, b.key + ' ' + L + ': ' + v.errors);
        const q = v.problem;
        for (const mode of ['guided', 'free']) {
          q.st = { in: {}, ok: {}, h: {}, w: 0 };
          for (const st of G.plan(q, mode, L)) {
            const inp = Object.fromEntries(st.fields.map((z) => [z.key, z.type === 'num' ? String(z.value) : z.value]));
            const r = G.check(q, st.key, inp, L, mode, q.st).fields;
            st.fields.forEach((z) => assert.equal(r[z.key].status, 'correct', [b.key, L, mode, st.key, z.key].join(' ')));
            Object.assign(q.st.in, inp);
            q.st.ok[st.key] = 1;
          }
        }
      }
    }
    const sc = d.scene;
    const segs = (sc.segs || []).reduce((a, s) => a.flatMap((o) => s.opts.map(([v]) => Object.assign({}, o, { [s.k]: v }))), [{}]);
    for (const g of segs) for (const e of [null, 'min', 'max']) {
      const P = Object.assign({}, sc.init, g);
      if (e) sc.sliders.forEach((s) => { P[s.k] = s[e]; });
      LANGS.forEach((L) => { const t = D.loc(sc.say(P, D.kitOf(L)), L); assert.doesNotMatch(t, /NaN|\[object|Infinity|undefined(?! at)/, p.id + JSON.stringify(P)); if (L !== 'ru') assert.doesNotMatch(t, CYR); });
    }
  });
}

test('страница одного приёма: ядро знает только его задачи, прогресс хранится отдельно', () => {
  for (const k of ['look', 'path', 'squeeze', 'seq']) {
    const o = JSON.parse(execFileSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { LIMIT_PART: k, NODE_TEST_CONTEXT: '' }), encoding: 'utf8' }));
    assert.deepEqual(o.kinds, [k]);
    assert.equal(o.store, parts.find((p) => p.part === k).id);
    assert.equal(o.bank.ru.length, 6 + MC.limitBank.filter((b) => b.kind === k).length);
    LANGS.forEach((L) => assert.ok(o.bank[L].every((b) => b[1] === k && b[2])));
    assert.equal(o.share, 1, 'задача приёма открывается по ссылке');
    assert.ok(o.tabs);
  }
});

test('ход навыка: пять верных подряд, ошибка начинает серию заново, опечатка — нет', () => {
  const mem = {};
  const keep = MC.storage;
  MC.storage = { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v; } };
  try {
    for (let i = 0; i < 4; i++) D.mark('look.val', true);
    D.mark('look.val', false);
    assert.deepEqual([D.recOf('look.val').s, D.recOf('look.val').m], [0, 0]);
    for (let i = 0; i < D.GOAL; i++) D.mark('look.val', true);
    assert.equal(D.recOf('look.val').m, 1);
    D.mark('look.val', false);
    assert.equal(D.recOf('look.val').m, 1, 'освоенное не отбирается');
    D.mark('look.mix', true, 1);
    assert.equal(D.doneOf('look'), 1, '«Вперемешку» — не навык');
  } finally { MC.storage = keep; }
  const q = D.question(DATA[1].d.skills[2], 8, 1);
  assert.ok('parse' in D.check(q, '(((', 'ru'));
  assert.ok('parse' in D.check(q, '', 'ru'));
  assert.deepEqual(D.chunks('f(x) = x^2,\\quad a = 5'), ['f(x) = x^2,', 'a = 5']);
  assert.equal(D.chunks('\\frac{a \\quad b}{c}').length, 1);
});

test('ввод глазами ученика: ½, e⁻², «предела нет», «=», «:» читаются; 0,33 вместо 1/3 — просьба уточнить, а не ошибка', () => {
  const lim = (v, more) => Object.assign({ type: 'lim', v, wrongs: [], steps: [] }, more);
  const ok = (q, list) => list.forEach((s) => assert.deepEqual([s, D.check(q, s, 'ru').ok], [s, true]));
  ok(lim(1 / 3), ['1/3', '2/6', '⅓', '= 1/3', '1:3', '0,333', '.333']);
  ok(lim(0.5), ['½', '0,5', '1/2']);
  ok(lim(Math.exp(-2)), ['e^-2', 'e⁻²', '1/е²', '0,135']);
  ok(lim('none'), ['нет', 'Нет', 'предела нет', 'нет предела', 'не существует', 'none', 'yo‘q', 'limit yo‘q']);
  ok(lim('inf'), ['∞', '+∞', 'плюс бесконечность', 'cheksizlik']);
  ok(lim('-inf'), ['-∞', '−∞', 'минус бесконечность']);
  ok({ type: 'expr', vars: ['x'], src: '5/cos(5x)^2', wrongs: [], steps: [], range: [0.05, 0.2] }, ['5/cos²5x', '5/cos²(5х)', '5/cos^2 5x']);
  for (const [v, s] of [[1 / 3, '0,33'], [1 / 3, '0.33'], [-1 / 3, '−0,33'], [Math.exp(-2), '0,14'], [Math.E, '2,7']]) {
    const r = D.check(lim(v), s, 'ru');
    assert.ok(r.parse && !('ok' in r), s + ' — просьба уточнить');
  }
  for (const [v, s] of [[1 / 3, '0,3'], [1 / 3, '0,34'], [0.05, '0,1'], [2.5, '3'], [1 / 3, '-0,33']]) assert.equal(D.check(lim(v), s, 'ru').ok, false, s + ' — ошибка');
  assert.equal(D.check(lim(0.25, { wrongs: [[0.25001, 'half'], [0.3, 'half']] }), '0,3', 'ru').ok, false);
});

test('записи условий: стык с параметром принадлежит правой формуле, дроби в показателе несократимы, нет лишних «1 ·» и скобок', () => {
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const skill = (part, id) => DATA.find((x) => x.d.kind === part).d.skills.find((s) => s.id.split('.').pop() === id);
  for (let i = 0; i < 300; i++) {
    assert.match(D.question(skill('sides', 'k'), i, 1 + (i % 3)).tex, /k x[^\\]*, & x \\ge/);
    for (const id of ['base', 'zero', 'cos']) for (const m of D.question(skill('expo', id), i, 3).tex.matchAll(/frac\{(\d+)\}\{(\d+) x/g)) assert.equal(gcd(+m[1], +m[2]), 1, m[0]);
    for (const id of ['val', 'degree', 'conj', 'line']) {
      const k = { val: 'look', degree: 'infty', conj: 'algebra', line: 'path' }[id];
      const t = D.question(skill(k, id), i, 1 + (i % 3)).steps.map((s) => D.loc(s, 'en')).join(' ');
      assert.doesNotMatch(t, /(^|[^\d.])1 \\cdot x|\{\([^()]*\)\}|= \([^()]*\)(\$|,)|\{\(-?\d+\)\\,/, t);
    }
  }
});

test('рисунок приёма: вывод верен на всём диапазоне ползунков, разные числа и записаны по-разному', () => {
  const scenes = Object.fromEntries(parts.map((p) => [p.part, DATA.find((x) => x.p === p).d.scene]));
  const grid = (o) => Array.from({ length: 41 }, (_, i) => +(o.min + ((o.max - o.min) * i) / 40).toFixed(6));
  for (const [k, sc] of Object.entries(scenes)) for (const L of LANGS) {
    const kit = D.kitOf(L);
    const segs = (sc.segs || []).flatMap((s) => s.opts.map(([v]) => ({ [s.k]: v })));
    for (const g of segs.length ? segs : [{}]) for (const o of sc.sliders) for (const v of grid(o)) {
      const t = D.loc(sc.say({ ...sc.init, ...g, [o.k]: v }, kit), L);
      assert.doesNotMatch(t, /NaN|(?<!is )undefined|Infinity|[−—] \$-?\d+([.,{}\d]*)\$\./, `${k} ${L} ${v}: ${t}`);
    }
  }
  const kit = D.kitOf('ru');
  const skill = (part, id) => DATA.find((x) => x.d.kind === part).d.skills.find((s) => s.id === id);
  const nums = (t) => [...t.matchAll(/\$([^$]+)\$/g)].map((m) => m[1].split('= ').pop());
  for (const g of ['par', 'root']) { const [l, r] = nums(scenes.eps.say({ g, e: 0.05 }, kit)[0]); assert.notEqual(l, r); }
  for (const g of ['sin', 'tan', 'exp', 'ln', 'cos']) { const [, f, m] = nums(scenes.trig.say({ g, u: 0.01 }, kit)[0]); assert.notEqual(f, m); }
  assert.match(scenes.infty.say({ e: 1 }, kit)[0], /сравнимы/);
  assert.equal(D.tidy('$a = 1, \\qquad b = 2$. Да, $c$, и $d$: всё'), '$a = 1,$\u2003$b = 2.$ Да, $c{,}$ и $d{:}$ всё');
  for (let i = 0; i < 60; i++) assert.doesNotMatch(D.question(skill('path', 'polar'), i, 1 + (i % 3)).steps.map((s) => D.loc(s, 'en')).join(' '), /-?\b1\\,r/);
});

test('страницы собраны из источников, одинаковы на трёх языках, ссылки ведут на файлы', () => {
  assert.match(execFileSync(process.execPath, [path.join(ROOT, 'tools/limit_parts.mjs'), '--check'], { encoding: 'utf8' }), /актуальны/);
  const shape = (h) => ({ ids: [...h.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]), math: (h.match(/\$/g) || []).length, tags: [...h.slice(h.indexOf('<body')).matchAll(/<\/?[a-z0-9]+/g)].map((m) => m[0]).join(' ') });
  for (const p of parts) for (const L of LANGS) {
    const f = MC.course.trainerHref(p.id, '', L);
    const h = read(f);
    if (L !== 'ru') { assert.ok(!CYR.test(h.replace(/<!--.*?-->/g, '')), f + ': кириллица'); }
    const [a, b] = [shape(h), shape(read(MC.course.trainerHref(p.id, '', 'ru')))];
    assert.deepEqual([a.ids, a.tags], [b.ids, b.tags], f);
    if (L === 'en') assert.ok(!h.includes('{,}\\d') && !/\\operatorname\{tg\}/.test(h), f);
    for (const q of [...h.match(/data-scripts="([^"]+)"/)[1].split(','), ...[...h.matchAll(/href="(\.\.[^"#]+)"/g)].map((m) => m[1])]) assert.ok(fs.existsSync(path.join(ROOT, path.dirname(f), q)), f + ': ' + q);
    assert.match(h, new RegExp(`data-trainer="${p.id}" data-part="${p.part}"`));
    assert.doesNotMatch(h, /&lt;\/?(p|b|strong|code|a)\b/);
  }
});
