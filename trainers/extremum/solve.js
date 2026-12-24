/* =====================================================================================
 * Тренажёр «Экстремумы»: разбор любой функции на любом множестве (MC.extSolve) — вкладка лаборатории и «Что если».
 *
 *   analyse(f, set, lang) — {ok: false, err} или {ok: true, ast, set, d, pts, poles, sup, inf, say, …}:
 *       критические точки внутри множества с типом, точная верхняя и нижняя граница и достигаются ли они;
 *   problemOf(kind, z, lang) — задача тренажёра из этой записи (через validate ядра) или null;
 *   chart(z, lang, W, {old}) — график; report(z, lang, {width, old, go}) — узлы ответа: формулы, пояснения, таблица точек.
 *
 * Считает движок MC.extEngine. Множество режется на части в точках разрыва и на краях области определения; граница всего
 * множества — лучшая из границ частей. Если движок не уверен (предел на краю не находится, точек бесконечно много), ответа
 * нет, а сказано, что мешает.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const X = MC.expr;
  const S = MC.limSeries;
  const E = MC.extremum;
  const N = MC.extEngine;
  const { ix, split } = MC.extTexts;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const INF = Infinity;
  const G = () => MC.extTrainer._pure;
  const TXT = split({
    noF: ['Не удалось прочитать функцию. Пишите так: x^3-3x, abs(x-2), x*exp(-x).', 'The function could not be read. Write it like this: x^3-3x, abs(x-2), x*exp(-x).', 'Funksiyani o‘qib bo‘lmadi. Shunday yozing: x^3-3x, abs(x-2), x*exp(-x).'],
    noV: ['Нужна функция одной переменной x.', 'A function of one variable x is needed.', 'Bitta x o‘zgaruvchili funksiya kerak.'],
    noS: ['Не удалось прочитать множество. Подойдут [-2; 3], (0; inf), (-inf; inf).', 'The set could not be read. [-2; 3], (0; inf), (-inf; inf) will do.', 'To‘plamni o‘qib bo‘lmadi. [-2; 3], (0; inf), (-inf; inf) bo‘ladi.'],
    far: ['Концы множества берите от −1000 до 1000 или inf.', 'Take the ends of the set from −1000 to 1000 or inf.', 'To‘plam uchlarini −1000 dan 1000 gacha yoki inf oling.'],
    nowhere: ['На этом множестве функция нигде не определена.', 'The function is not defined anywhere on this set.', 'Bu to‘plamda funksiya hech qayerda aniqlanmagan.'],
    flat: ['На целом промежутке производная равна нулю: функция там постоянна, и отдельных точек экстремума не выделить.', 'The derivative is zero on a whole interval: the function is constant there, so there are no separate points of extremum.', 'Butun bir oraliqda hosila nolga teng: funksiya u yerda o‘zgarmas, alohida ekstremum nuqtalarini ajratib bo‘lmaydi.'],
    many: ['Критических точек слишком много. Возьмите отрезок покороче.', 'There are too many critical points. Take a shorter segment.', 'Kritik nuqtalar juda ko‘p. Qisqaroq kesma oling.'],
    unk: ['Не удалось надёжно найти, как функция ведёт себя у края множества. Возьмите отрезок с включёнными концами.', 'The behaviour of the function near the border of the set could not be found reliably. Take a segment with included ends.', 'Funksiya to‘plam chetida o‘zini qanday tutishini ishonchli topib bo‘lmadi. Uchlari kiritilgan kesma oling.'],
    none: ['Критических точек внутри множества нет.', 'There are no critical points inside the set.', 'To‘plam ichida kritik nuqta yo‘q.'],
    up: ['Функция всё время растёт.', 'The function increases all the time.', 'Funksiya doim o‘sadi.'], dn: ['Функция всё время убывает.', 'The function decreases all the time.', 'Funksiya doim kamayadi.'],
    noX: ['Критические точки есть, но знак производной ни в одной не меняется: локальных экстремумов нет.', 'There are critical points, but the derivative does not change its sign at any of them: no local extrema.', 'Kritik nuqtalar bor, lekin hosila ishorasi hech birida almashmaydi: lokal ekstremum yo‘q.'],
    M: [(v, a) => `Наибольшее значение равно $${v}$ и достигается при $x = ${a}$.`, (v, a) => `The greatest value is $${v}$, attained at $x = ${a}$.`, (v, a) => `Eng katta qiymat $${v}$ ga teng, unga $x = ${a}$ da erishiladi.`],
    m: [(v, a) => `Наименьшее значение равно $${v}$ и достигается при $x = ${a}$.`, (v, a) => `The smallest value is $${v}$, attained at $x = ${a}$.`, (v, a) => `Eng kichik qiymat $${v}$ ga teng, unga $x = ${a}$ da erishiladi.`],
    S: [(v) => `Значения подходят к $${v}$ сколь угодно близко снизу, но самого числа не достигают: наибольшего значения нет.`, (v) => `The values come as close to $${v}$ from below as you like but never reach it: there is no greatest value.`, (v) => `Qiymatlar $${v}$ ga pastdan istalgancha yaqinlashadi, lekin unga yetmaydi: eng katta qiymat yo‘q.`],
    J: [(v) => `Значения подходят к $${v}$ сколь угодно близко сверху, но самого числа не достигают: наименьшего значения нет.`, (v) => `The values come as close to $${v}$ from above as you like but never reach it: there is no smallest value.`, (v) => `Qiymatlar $${v}$ ga yuqoridan istalgancha yaqinlashadi, lekin unga yetmaydi: eng kichik qiymat yo‘q.`],
    Si: ['Сверху функция не ограничена: наибольшего значения нет.', 'The function is unbounded from above: there is no greatest value.', 'Funksiya yuqoridan chegaralanmagan: eng katta qiymat yo‘q.'],
    Ji: ['Снизу функция не ограничена: наименьшего значения нет.', 'The function is unbounded from below: there is no smallest value.', 'Funksiya quyidan chegaralanmagan: eng kichik qiymat yo‘q.'],
    end: [(a) => `При $x = ${a}$ стоит конец множества: это глобальный рекорд, но не локальный экстремум.`, (a) => `At $x = ${a}$ there is an end of the set: it is a global record but not a local extremum.`, (a) => `$x = ${a}$ — to‘plamning uchi: bu global rekord, lekin lokal ekstremum emas.`],
    scan: ['Критические точки искались на отрезке от −30 до 30: дальше тренажёр не смотрел.', 'The critical points were searched for from −30 to 30: the trainer did not look farther.', 'Kritik nuqtalar −30 dan 30 gacha oraliqda izlandi: trenajyor undan nariga qaramadi.'],
    x: ['точка', 'point', 'nuqta'], y: ['значение', 'value', 'qiymat'], why: ['почему критическая', 'why critical', 'nega kritik'], sg: ['знак f′', 'sign of f′', 'f′ ishorasi'], type: ['тип', 'type', 'turi'],
    z0: ['f′ = 0', 'f′ = 0', 'f′ = 0'], zn: ['f′ нет', 'no f′', 'f′ yo‘q'],
    max: ['локальный максимум', 'local maximum', 'lokal maksimum'], min: ['локальный минимум', 'local minimum', 'lokal minimum'], non: ['не экстремум', 'not an extremum', 'ekstremum emas'],
    leg: [['растёт', 'убывает', 'глобальный', 'прежняя функция'], ['increases', 'decreases', 'global', 'the old function'], ['o‘sadi', 'kamayadi', 'global', 'avvalgi funksiya']],
    how: ['Решить вручную:', 'Solve it by hand:', 'Qo‘lda yechish:'], alt: ['График функции с точками экстремума', 'Graph of the function with its extrema', 'Funksiya grafigi va ekstremum nuqtalari'],
  });
  const TX = (lang) => TXT[LG[ix(lang)]];

  /** Границы на множестве: по частям между разрывами и краями области определения. */
  function bounds(ast, set, C) {
    const F = (x) => N.ev(ast, x);
    const within = (x) => x > set.a + 1e-9 && x < set.b - 1e-9;
    const holes = N.special(ast).dens.flatMap((n) => N.zeros(n, set.a, set.b)); // здесь функции нет, даже если машина считает иначе
    const cut = C.poles.concat(holes).filter(within);
    // края области определения: места, где значение перестаёт существовать
    const [u, w] = [Math.max(set.a, -30), Math.min(set.b, 30)];
    const has = (x) => Number.isFinite(F(x));
    let prev = null;
    for (let i = 0; i <= 600; i++) {
      const x = u + ((w - u) * (i + 0.37)) / 601;
      const h = has(x);
      if (prev && prev.h !== h) { let [p, q] = [prev.x, x]; for (let k = 0; k < 60; k++) { const m = (p + q) / 2; if (has(m) === prev.h) p = m; else q = m; } cut.push(N.snap(h ? q : p)); }
      prev = { x, h };
    }
    cut.sort((p, q) => p - q);
    const m = [set.a, ...cut.filter((x, i) => within(x) && (!i || x - cut[i - 1] > 1e-6)), set.b];
    const shut = (x) => holes.concat(C.poles).some((v) => Math.abs(v - x) < 1e-9);
    const parts = [];
    for (let i = 0; i + 1 < m.length; i++) {
      const [a, b] = [m[i], m[i + 1]];
      const g = E.gaps([], a, b)[0];
      if (!Number.isFinite(F(g.mid))) continue;
      const ca = (i ? true : set.ca) && has(a) && !shut(a);
      const cb = (i + 2 < m.length ? true : set.cb) && has(b) && !shut(b);
      const q = N.onSet(ast, { a, b, ca, cb });
      if (!q) return null;
      parts.push(q);
    }
    if (!parts.length) return { empty: true };
    const best = (k, s) => {
      const v = s * Math.max(...parts.map((q) => s * q[k].v));
      const at = parts.filter((q) => q[k].has && (q[k].v === v || (Number.isFinite(v) && Math.abs(q[k].v - v) <= 1e-9 * Math.max(1, Math.abs(v))))).flatMap((q) => q[k].at);
      return { v, has: at.length > 0, at: at.filter((x, i) => at.findIndex((y) => Math.abs(y - x) < 1e-9) === i) };
    };
    return { parts, sup: best('sup', 1), inf: best('inf', -1) };
  }
  const readSet = (s) => { const t = String(s || '').replace(/[−–]/g, '-').replace(/∞/g, 'inf').replace(/(\d),(\d)/g, '$1.$2').trim(); return t ? E.readSet(t) : { a: -INF, b: INF, ca: false, cb: false }; };

  function analyse(fs, ss, lang) {
    const T = TX(lang);
    const src = S.typed(fs || '');
    const c = X.compile(src, ['x']);
    if (!src || src.length > 200) return { ok: false, err: T.noF };
    if (!c.ok) return { ok: false, err: X.compile(src, ['x', 'y', 'a', 'b', 't', 'n']).ok ? T.noV : T.noF };
    const set = readSet(ss);
    if (!set) return { ok: false, err: T.noS };
    if ([set.a, set.b].some((v) => Number.isFinite(v) && Math.abs(v) > 1000)) return { ok: false, err: T.far };
    const ast = c.ast;
    const wide = !MC.limit.ratOf(ast, 'x') && (set.a < -30 || set.b > 30);
    if (!X.varsOf(ast).size) return { ok: false, err: T.flat };
    let C = null;
    try { C = N.crit(ast, { lo: set.a, hi: set.b }); } catch (e) { return { ok: false, err: T.unk }; }
    if (C.pts.some((q) => q.kind === 'flat')) return { ok: false, err: T.flat };
    if (C.pts.length > 24) return { ok: false, err: T.many };
    const B = bounds(ast, set, C);
    if (!B) return { ok: false, err: T.unk };
    if (B.empty) return { ok: false, err: T.nowhere };
    const pts = C.pts.filter((q) => q.kind !== 'edge' && q.x > set.a + 1e-9 && q.x < set.b - 1e-9);
    const z = { ok: true, src, ast, set, d: C.d, C, pts, poles: C.poles, sup: B.sup, inf: B.inf, parts: B.parts, wide, say: [] };
    const nt = (v) => E.nt(v, lang);
    const l$ = (a) => a.map(nt).join(lang === 'en' ? R`,\ ` : R`;\ `);
    const say = (t) => z.say.push(t);
    if (!pts.length) {
      say(T.none);
      if (B.parts.length === 1 && !C.poles.some((x) => x > set.a && x < set.b)) { const g = B.parts[0]; const w = E.gaps([], g.l.x, g.r.x)[0].mid; say(N.ev(C.d, w) > 0 ? T.up : T.dn); }
    } else if (!pts.some(E.isX)) say(T.noX);
    say(B.sup.has ? T.M(nt(B.sup.v), l$(B.sup.at)) : Number.isFinite(B.sup.v) ? T.S(nt(B.sup.v)) : T.Si);
    say(B.inf.has ? T.m(nt(B.inf.v), l$(B.inf.at)) : Number.isFinite(B.inf.v) ? T.J(nt(B.inf.v)) : T.Ji);
    const ends = [[set.a, set.ca], [set.b, set.cb]].filter(([x, k]) => k && [B.sup, B.inf].some((q) => q.has && q.at.some((v) => Math.abs(v - x) < 1e-9))).map((q) => q[0]);
    if (ends.length) say(T.end(l$(ends)));
    if (wide && X.varsOf(C.d).size) say(T.scan);
    return z;
  }

  function problemOf(kind, z, lang) {
    const lg = LG[ix(lang)];
    const spec = { f: z.src };
    if (kind === 'seg') Object.assign(spec, { a: E.txt(z.set.a, 'en'), b: E.txt(z.set.b, 'en') });
    if (kind === 'line') spec.set = E.setSrc(z.set);
    const T = MC.extTexts;
    const r = G().validate({ kind, level: 2, title: T.KIND[lg][kind] + ': ' + z.src, story: '', idea: T.KDESC[lg][kind], [kind]: spec }, lg, { source: 'custom' });
    return r.ok ? r.problem : null;
  }
  /** Форматы, в которых эту функцию решают вручную. */
  const kindsOf = (z, lang) => {
    const all = z.set.a === -INF && z.set.b === INF;
    return (all ? ['crit', 'kink', 'second', 'line'] : z.set.ca && z.set.cb ? ['seg'] : ['line']).filter((k) => problemOf(k, z, lang));
  };

  function chart(z, lang, W, o = {}) {
    const V = MC.extViews;
    const T = TX(lang);
    const F = (x) => N.ev(z.ast, x);
    const { set } = z;
    const m = z.pts.map((q) => q.x).concat(z.poles, [set.a, set.b]);
    let w = E.win(m, set.a, set.b);
    // нет ни одной точки: окно вокруг нуля или вокруг конца
    if (!(w[1] > w[0])) w = [w[0] - 2, w[0] + 2];
    const pad = (w[1] - w[0]) * 0.06;
    const xr = [w[0] - (Number.isFinite(set.a) ? pad : 0), w[1] + (Number.isFinite(set.b) ? pad : 0)];
    const f = (x) => (x < set.a - 1e-9 || x > set.b + 1e-9 ? NaN : F(x));
    const fs = V.pieces(f, xr, z.pts.map((q) => q.x).concat(z.poles).sort((a, b) => a - b), V.rise(f), true);
    const dots = [];
    z.sup.at.forEach((x) => dots.push({ x, y: z.sup.v, cls: 'lim', open: true, r: 9 }));
    z.inf.at.forEach((x) => dots.push({ x, y: z.inf.v, cls: 'lim', open: true, r: 9 }));
    [[set.a, set.ca, 'l'], [set.b, set.cb, 'r']].forEach(([x, c, s]) => { if (!Number.isFinite(x)) return; const g = z.parts.map((q) => q[s]).find((q) => q.x === x); const y = c ? F(x) : g ? g.v : NaN; if (Number.isFinite(y)) dots.push({ x, y, cls: 'v', open: !c, r: 4.5 }); });
    z.pts.forEach((q) => dots.push({ x: q.x, y: q.y, cls: { max: 'r', min: 'l' }[q.kind] || 'v', r: 5 }));
    const yr = MC.limitChart.range(fs, xr, dots.map((q) => q.y));
    if (o.old) fs.unshift({ f: o.old, cls: 'thin dash', dense: 2 });
    const hl = [z.sup, z.inf].filter((q) => !q.has && Number.isFinite(q.v)).map((q) => ({ y: q.v, cls: 'lim' }));
    return MC.limitChart.pic({ W, xr, yr, fs, dots, hl, vl: z.poles.map((x) => ({ x })), xl: 'x', yl: 'f', nf: (v) => V.nf(v, lang, 4), alt: T.alt });
  }
  function report(z, lang, o = {}) {
    const H = MC.h;
    const T = TX(lang);
    const D = lang === 'en' ? '.' : ',';
    const tex = (t, d) => MC.math.tex(t, !!d);
    const nt = (v) => tex(E.nt(v, lang));
    const L = T.leg;
    const s$ = (s) => (s === null ? '·' : s > 0 ? '+' : s < 0 ? '−' : '0');
    return {
      head: H('div', { class: 'lm-res' }, ['f(x) = ' + X.toTeX(z.ast, D) + R`,\quad x \in ` + E.setTex(z.set, lang), "f'(x) = " + X.toTeX(z.d, D)].map((t) => H('div', { class: 'lm-res-f' }, tex(t, true)))),
      say: H('div', { class: 'lm-say' }, z.say.map((t) => H('p', null, MC.fig.rich(t.replace(/\$\.$/, '.$'))))),
      pic: H('div', { class: 'lm-fig' }, H('p', { class: 'lm-leg' }, [['r', L[0]], ['l', L[1]], (z.sup.has || z.inf.has) && ['ring', L[2]], o.old && ['m0', L[3]]].filter(Boolean).map(([c, t]) => H('span', null, H('i', { class: c }), t))), chart(z, lang, o.width || 560, o)),
      table: !z.pts.length ? null : H('div', { class: 'tk-scroll' }, H('table', { class: 'tk-tab ex-pts' }, H('thead', null, H('tr', null, [T.x, T.y, T.why, T.sg, T.type].map((t) => H('th', null, t)))),
        H('tbody', null, z.pts.map((q) => H('tr', null, H('td', null, nt(q.x)), H('td', null, nt(q.y)), H('td', null, q.d0 ? T.z0 : T.zn), H('td', null, s$(q.sl) + ' → ' + s$(q.sr)), H('td', { class: { max: 'r', min: 'l' }[q.kind] || null }, T[q.kind === 'none' ? 'non' : q.kind])))))),
      how: !o.go ? null : (() => { const k = kindsOf(z, lang); return k.length ? H('p', { class: 'lm-how' }, H('span', { class: 'tr-label' }, T.how), k.map((q) => MC.ui.button(MC.extTexts.KIND[LG[ix(lang)]][q], { small: true, icon: 'arrow', onclick: () => o.go(problemOf(q, z, lang)) }))) : null; })(),
    };
  }
  MC.extSolve = { analyse, bounds, readSet, problemOf, kindsOf, chart, report, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
