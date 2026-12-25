/* =====================================================================================
 * Тренажёр «Экстремумы»: «Что если» под решённой задачей (MC.extDep) — поменять число в условии и увидеть, что стало с точками.
 *
 *   numbersOf(kind, spec) — числа условия, которые можно менять: {field, i, at, end, v, pow, min, max, step};
 *   withNumber(spec, q, v) — то же условие с другим числом; outcome(p, spec, lang) — {p, list, M} задача с новыми данными и её
 *   величины, {z} — разбор MC.extSolve, если в этом формате решать уже нечего, или {error, why} — причины словами;
 *   insight(p, base, now, lang) — что изменилось и чего это не коснулось (строки из посчитанных величин).
 *   mount(p, {lang, reveal, exam}) — блок карточки. До решения закрыт: иначе числа выдали бы ответ.
 * Считает тот же движок, что и ответы (MC.extEngine).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const E = MC.extremum;
  const N = MC.extEngine;
  const { ix, split, KDESC } = MC.extTexts;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const G = () => MC.extTrainer._pure;
  const TXT = split({
    title: ['Что если', 'What if', 'Agar shunday bo‘lsa'], sub: ['поменяйте число в условии и посмотрите, что стало с экстремумами', 'change a number in the statement and see what happens to the extrema', 'shartdagi sonni o‘zgartiring va ekstremumlar bilan nima bo‘lganini ko‘ring'],
    closed: ['Блок откроется, когда вы решите задачу: иначе числа выдали бы ответ.', 'The block opens when you have solved the problem: otherwise the numbers would give the answer away.', 'Masalani yechganingizda ochiladi: aks holda sonlar javobni aytib qo‘yardi.'],
    show: ['Открыть сейчас', 'Open now', 'Hozir ochish'], warn: ['Шаги будут засчитаны как показанные.', 'The steps will count as shown.', 'Qadamlar ko‘rsatilgan deb hisoblanadi.'],
    hint: ['Числа в записи — кнопки. Выберите одно и двигайте ползунок. Пунктир — прежняя функция.', 'The numbers in the record are buttons. Choose one and move the slider. The dashed line is the old function.', 'Yozuvdagi sonlar — tugmalar. Birini tanlab, surgichni suring. Punktir — avvalgi funksiya.'],
    hint2: ['Числа в записи — кнопки. Выберите одно и двигайте ползунок.', 'The numbers in the record are buttons. Choose one and move the slider.', 'Yozuvdagi sonlar — tugmalar. Birini tanlab, surgichni suring.'],
    value: ['Новое число', 'New number', 'Yangi son'], reset: ['Как в условии', 'As in the statement', 'Shartdagidek'], num: [(v) => 'Изменить число ' + v, (v) => 'Change the number ' + v, (v) => v + ' sonini o‘zgartirish'],
    what: ['Величина', 'Quantity', 'Kattalik'], was: ['Было', 'Before', 'Edi'], now: ['Стало', 'Now', 'Bo‘ldi'],
    diff: [(n, m) => 'Изменилось величин: ' + n + ' из ' + m + '.', (n, m) => 'Quantities changed: ' + n + ' of ' + m + '.', (n, m) => 'O‘zgargan kattaliklar: ' + m + ' tadan ' + n + ' tasi.'], none: ['Пока всё как в условии.', 'Everything is still as in the statement.', 'Hozircha hammasi shartdagidek.'],
    bad: ['С такими числами задачи этого формата не получится.', 'These numbers do not give a problem of this format.', 'Bunday sonlar bilan bu formatdagi masala chiqmaydi.'],
    gone: ['С этими числами задача этого формата уже не получается. Вот что происходит с функцией.', 'With these numbers the problem no longer fits this format. This is what happens to the function.', 'Bu sonlar bilan masala bu formatga endi mos emas. Funksiya bilan mana nima bo‘ladi.'],
    i0: ['Точки и значения не изменились: на них это число не влияет.', 'The points and the values have not changed: this number does not affect them.', 'Nuqtalar va qiymatlar o‘zgarmadi: bu son ularga ta’sir qilmaydi.'],
    iUp: [(d) => `Точки остались на месте, а все значения сдвинулись на $${d}$: прибавленное число поднимает или опускает график целиком.`, (d) => `The points stayed where they were and all the values shifted by $${d}$: an added number moves the whole graph up or down.`, (d) => `Nuqtalar joyida qoldi, barcha qiymatlar esa $${d}$ ga siljidi: qo‘shilgan son butun grafikni ko‘taradi yoki tushiradi.`],
    iVal: ['Точки остались на месте, изменились только значения.', 'The points stayed where they were, only the values changed.', 'Nuqtalar joyida qoldi, faqat qiymatlar o‘zgardi.'],
    iFlip: ['Максимумы и минимумы поменялись ролями.', 'The maxima and the minima have changed roles.', 'Maksimum va minimumlar o‘rin almashdi.'],
    iCount: [(a, b) => `Локальных экстремумов было ${a}, стало ${b}.`, (a, b) => `The number of local extrema was ${a} and became ${b}.`, (a, b) => `Lokal ekstremumlar soni ${a} edi, ${b} bo‘ldi.`],
    iMove: [(a, b) => `Точки сдвинулись: было $x = ${a}$, стало $x = ${b}$.`, (a, b) => `The points moved: it was $x = ${a}$, now it is $x = ${b}$.`, (a, b) => `Nuqtalar siljidi: $x = ${a}$ edi, $x = ${b}$ bo‘ldi.`],
    iSaddle: [(a, b) => `Сёдел было ${a}, стало ${b}.`, (a, b) => `The number of saddles was ${a} and became ${b}.`, (a, b) => `Egarlar soni ${a} edi, ${b} bo‘ldi.`],
    big: ['Наибольшее значение', 'The greatest value', 'Eng katta qiymat'], small: ['Наименьшее значение', 'The smallest value', 'Eng kichik qiymat'],
    iG: [(n, a, b) => `${n}: было $${a}$, стало $${b}$.`, (n, a, b) => `${n}: it was $${a}$, now it is $${b}$.`, (n, a, b) => `${n}: $${a}$ edi, $${b}$ bo‘ldi.`],
    iW: [(n, a, b) => `${n} переехало из $x = ${a}$ в $x = ${b}$.`, (n, a, b) => `${n} moved from $x = ${a}$ to $x = ${b}$.`, (n, a, b) => `${n} $x = ${a}$ dan $x = ${b}$ ga ko‘chdi.`],
    iGot: [(n) => n + ' теперь достигается.', (n) => n + ' is now attained.', (n) => n + 'ga endi erishiladi.'],
    iLost: [(n, v) => n + (v ? ` больше не достигается: функция лишь подходит к $${v}$.` : ' исчезло: функция уходит в бесконечность.'), (n, v) => n + (v ? ` is no longer attained: the function only approaches $${v}$.` : ' has disappeared: the function goes to infinity.'), (n, v) => n + (v ? `ga endi erishilmaydi: funksiya faqat $${v}$ ga yaqinlashadi.` : ' yo‘qoldi: funksiya cheksizlikka ketadi.')],
    iCrit: [(a, b) => `Критических точек было ${a}, стало ${b}.`, (a, b) => `The number of critical points was ${a} and became ${b}.`, (a, b) => `Kritik nuqtalar soni ${a} edi, ${b} bo‘ldi.`],
    iMoveP: [(a, b) => `Критические точки сдвинулись: было $${a}$, стало $${b}$.`, (a, b) => `The critical points moved: it was $${a}$, now it is $${b}$.`, (a, b) => `Kritik nuqtalar siljidi: $${a}$ edi, $${b}$ bo‘ldi.`],
    iPar: [(t) => `Чтобы экстремум стоял в нужном месте, теперь нужно ${t}.`, (t) => `To keep the extremum in the required place, now ${t} is needed.`, (t) => `Ekstremum kerakli joyda tursin uchun endi ${t} kerak.`],
    iOpt: [(a, b, q, r) => `Лучшая точка: было $x = ${a}$, стало $x = ${b}$. Ответ: было $${q}$, стало $${r}$.`, (a, b, q, r) => `The best point: it was $x = ${a}$, now it is $x = ${b}$. The answer: it was $${q}$, now it is $${r}$.`, (a, b, q, r) => `Eng yaxshi nuqta: $x = ${a}$ edi, $x = ${b}$ bo‘ldi. Javob: $${q}$ edi, $${r}$ bo‘ldi.`],
    iLam: [(n, l, dc, pr, fact) => `${n} изменилось на $${fact}$. Множитель обещал $\\lambda\\,\\Delta c = ${l}\\cdot ${dc} = ${pr}$: $\\lambda$ — это цена условия, и чем меньше сдвиг, тем точнее обещание.`, (n, l, dc, pr, fact) => `${n} changed by $${fact}$. The multiplier promised $\\lambda\\,\\Delta c = ${l}\\cdot ${dc} = ${pr}$: $\\lambda$ is the price of the constraint, and the smaller the shift, the more accurate the promise.`, (n, l, dc, pr, fact) => `${n} $${fact}$ ga o‘zgardi. Ko‘paytuvchi $\\lambda\\,\\Delta c = ${l}\\cdot ${dc} = ${pr}$ va’da qilgan edi: $\\lambda$ — shart narxi, siljish qancha kichik bo‘lsa, va’da shuncha aniq.`],
    vertex: [(i) => 'вершина ' + i, (i) => 'vertex ' + i, (i) => i + '-uch'], cond: [(i) => 'условие ' + i, (i) => 'condition ' + i, (i) => i + '-shart'], set: ['множество', 'set', 'to‘plam'],
  });
  const TX = (lang) => TXT[LG[ix(lang)]];
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const MANY = ['pts', 'conds'];
  const WHOLE = ['a', 'b', 'c', 'set', 'pts', 'conds']; // здесь минус — часть числа, а не вычитание

  function numbersOf(kind, s) {
    const out = [];
    const text = (field, i, str) => {
      const sg = WHOLE.includes(field);
      const re = sg ? /-?\d+(?:[.,]\d+)?(?!\d*\s*\/)/g : /\d+(?:[.,]\d+)?/g;
      for (let m = re.exec(str); m; m = re.exec(str)) {
        const v = Number(m[0].replace(',', '.'));
        const pow = !sg && /\^\(?$/.test(str.slice(0, m.index));
        if (sg && /\/$/.test(str.slice(0, m.index))) continue; // знаменатель дроби −1/2: число меняют целиком
        const int = Number.isInteger(v);
        const big = Math.max(sg ? 6 : 10, 2 * Math.abs(v));
        out.push({ field, i, at: m.index, end: m.index + m[0].length, v, pow, min: pow ? 1 : sg ? -big : 0, max: pow ? Math.max(5, v + 2) : big, step: int ? (big > 40 ? 5 : 1) : 0.1 });
      }
    };
    E.FIELDS[kind].forEach((n) => {
      if (n === 'goal') return;
      if (MANY.includes(n)) s[n].forEach((t, i) => text(n, i, t));
      else if (s[n] != null && s[n] !== '') text(n, null, String(s[n]));
    });
    return out.map((q) => bound(kind, s, q)).filter((q) => q.max - q.min > 1e-9);
  }
  /** Пределы ползунка, в которых порядок не ломается: вершины идут слева направо, левый конец меньше правого. */
  function bound(kind, s, q) {
    if (kind === 'plot' && q.at === 0) {
      const xs = s.pts.map((t) => parseFloat(t));
      return Object.assign(q, { min: q.i ? xs[q.i - 1] + 1 : q.v - 4, max: q.i < xs.length - 1 ? xs[q.i + 1] - 1 : q.v + 4 });
    }
    if ((kind === 'seg' || kind === 'opt') && (q.field === 'a' || q.field === 'b')) {
      const o = Number(s[q.field === 'a' ? 'b' : 'a']);
      if (Number.isFinite(o)) Object.assign(q, q.field === 'a' ? { max: Math.min(q.max, o - q.step) } : { min: Math.max(q.min, o + q.step) });
    }
    return q;
  }
  function withNumber(spec, q, v) {
    const s = clone(spec);
    const put = (t) => t.slice(0, q.at) + String(v) + t.slice(q.end);
    if (MANY.includes(q.field)) s[q.field][q.i] = put(s[q.field][q.i]); else s[q.field] = put(String(s[q.field]));
    return s;
  }
  function listOf(p, lang) {
    return E.dataOf(p).steps.flatMap((s) => s.fields.map((f) => ({ name: f.name, tex: String(f.lhs), show: f.type === 'num' ? G().KIT.ntex(f.value, lang, 4) : f.show })));
  }
  /** Множество формата для общего разбора. */
  const setOf = (kind, s) => (kind === 'seg' ? '[' + s.a + '; ' + s.b + ']' : kind === 'line' ? s.set : '');
  const ONE = ['crit', 'kink', 'second', 'seg', 'line'];
  function outcome(p, spec, lang) {
    const lg = LG[ix(lang)];
    const r = G().validate({ kind: p.kind, level: 2, title: p.title, story: '', idea: KDESC[lg][p.kind], [p.kind]: spec }, lg, { source: 'custom' });
    if (r.ok) return { p: r.problem, list: listOf(r.problem, lang), M: E.dataOf(r.problem).lm };
    const why = (r.errors || []).map((e) => { const t = String(e).replace(/^\w+:\s+/, ''); return t[0].toUpperCase() + t.slice(1); }).filter(Boolean);
    if (ONE.includes(p.kind)) { const z = MC.extSolve.analyse(spec.f, setOf(p.kind, spec), lang); if (z.ok) return { z, why }; }
    return { error: true, why };
  }

  /** Точки и глобальные значения задачи одной переменной — одинаково для условия и для разбора. */
  function facts(p, o) {
    if (o.z) return { pts: o.z.pts, big: p.kind === 'seg' || p.kind === 'line' ? [o.z.sup, o.z.inf] : null };
    const M = o.M;
    const g = p.kind === 'plot' ? [M.G.M, M.G.m].map((q) => ({ v: q.v, has: true, at: q.at })) : p.kind === 'seg' || p.kind === 'line' ? [M.plan.sup, M.plan.inf] : null;
    return { pts: p.kind === 'plot' ? M.G.pts : M.pts, big: g };
  }
  const near = (a, b) => a === b || Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
  function insight(p, base, now, lang) {
    const T = TX(lang);
    const out = [];
    const nt = (v) => MC.extViews.tn(v, lang, 4).replace(/^\\approx /, '');
    const l$ = (a) => a.map(nt).join(lang === 'en' ? R`,\ ` : R`;\ `);
    const same = (a, b) => a.length === b.length && a.every((v, i) => near(v, b[i]));
    if (p.kind === 'param') {
      const [a, b] = [base.M.plan.val, now.M.plan.val];
      const v = Object.keys(b);
      return [v.every((k) => near(a[k], b[k])) ? T.i0 : T.iPar(v.map((k) => '$' + k + ' = ' + nt(b[k]) + '$').join(', '))];
    }
    if (p.kind === 'opt') {
      const [a, b] = [base.M.plan, now.M.plan];
      return [near(a.x, b.x) && near(a.best.v, b.best.v) ? T.i0 : T.iOpt(nt(a.x), nt(b.x), nt(a.best.v), nt(b.best.v))];
    }
    if (p.kind === 'two') {
      const [a, b] = [base.M.plan.pts, now.M.plan.pts];
      const n = (z, k) => z.filter((q) => (k === 'x' ? q.kind === 'max' || q.kind === 'min' : q.kind === 'saddle')).length;
      const fix = a.length === b.length && a.every((q, i) => near(q.x, b[i].x) && near(q.y, b[i].y));
      if (n(a, 'x') !== n(b, 'x')) out.push(T.iCount(n(a, 'x'), n(b, 'x')));
      if (n(a, 's') !== n(b, 's')) out.push(T.iSaddle(n(a, 's'), n(b, 's')));
      if (fix && a.every((q, i) => q.kind === b[i].kind)) out.push(a.every((q, i) => near(q.z, b[i].z)) ? T.i0 : T.iVal);
      const l2 = (z) => z.map((q) => '(' + nt(q.x) + (lang === 'en' ? R`,\ ` : R`;\ `) + nt(q.y) + ')').join(R`,\ `);
      if (!fix) out.push(T.iMoveP(l2(a), l2(b)));
      return out;
    }
    if (p.kind === 'lagr') {
      const [a, b] = [base.M.plan, now.M.plan];
      [['M', T.big], ['m', T.small]].forEach(([k, n]) => {
        const [u, w] = [a[k], b[k]];
        if (u === null && w === null) return;
        if (u === null || w === null) { out.push(u === null ? T.iGot(n) : T.iLost(n, null)); return; }
        if (near(u, w)) return;
        const dc = b.c - a.c;
        const q = a.pts.find((z) => near(z.z, u));
        const only = p.lagr.f === now.p.lagr.f && p.lagr.g === now.p.lagr.g;
        out.push(only && dc && q ? T.iLam(n, nt(q.l), dc < 0 ? '(' + nt(dc) + ')' : nt(dc), nt(q.l * dc), nt(w - u)) : T.iG(n, nt(u), nt(w)));
      });
      return out.length ? out : [T.i0];
    }
    const [A, B] = [facts(p, base), facts(p, now)];
    const [ax, bx] = [A.pts.map((q) => q.x), B.pts.map((q) => q.x)];
    const ex = (z) => z.pts.filter(E.isX).length;
    const fixed = same(ax, bx);
    const ends = !A.big || A.big.every((q, i) => near(q.v, B.big[i].v) && q.has === B.big[i].has && same(q.at, B.big[i].at));
    const flip = fixed && ex(A) && A.pts.every((q, i) => ({ max: 'min', min: 'max', none: 'none' })[q.kind] === B.pts[i].kind);
    if (ex(A) !== ex(B)) out.push(T.iCount(ex(A), ex(B)));
    else if (flip) out.push(T.iFlip);
    else if (ax.length !== bx.length) out.push(T.iCrit(ax.length, bx.length));
    if (fixed && !flip && A.pts.every((q, i) => q.kind === B.pts[i].kind)) {
      const d = A.pts.map((q, i) => B.pts[i].y - q.y).concat(A.big ? A.big.filter((q, i) => Number.isFinite(q.v) && Number.isFinite(B.big[i].v)).map((q) => B.big[A.big.indexOf(q)].v - q.v) : []);
      const shift = d.length && d.every((v) => near(v, d[0])) && !near(d[0], 0) && p.kind !== 'plot' && sameSet(p, now);
      if (d.every((v) => near(v, 0)) && ends) out.push(T.i0);
      else if (shift) return [T.iUp((d[0] > 0 ? '+' : '') + nt(d[0]))];
      else if (ax.length && !A.big) out.push(T.iVal);
    } else if (!fixed && ax.length === bx.length && ax.length) out.push(T.iMove(l$(ax), l$(bx)));
    if (A.big) {
      [[T.big, 0], [T.small, 1]].forEach(([n, i]) => {
        const [u, w] = [A.big[i], B.big[i]];
        if (u.has !== w.has) out.push(w.has ? T.iGot(n) : T.iLost(n, Number.isFinite(w.v) ? nt(w.v) : null));
        else if (u.has && !near(u.v, w.v)) out.push(T.iG(n, nt(u.v), nt(w.v)));
        if (u.has && w.has && !same(u.at, w.at)) out.push(T.iW(n, l$(u.at), l$(w.at)));
      });
    }
    return (out.length ? out : [T.iVal]).slice(0, 4);
  }
  const sameSet = (p, now) => { const s = now.p ? now.p[p.kind] : now.spec; return !s || setOf(p.kind, s) === setOf(p.kind, p[p.kind]); };

  function mount(p, o = {}) {
    if (!E.KINDS.includes(p.kind) || o.exam || !root.document) return null;
    const H = MC.h;
    const lang = o.lang || MC.lang || 'ru';
    const T = TX(lang);
    const V = MC.extViews;
    const known = V.knownFn(p);
    const el = H('details', { class: 'nn-sheet tk-dep em-dep lm-dep' });
    if ((MC.storage.get('ex-dep', {}) || {}).open) el.open = true;
    const box = H('div', { class: 'nn-sheet-in' });
    el.append(H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, T.title), H('span', { class: 'tr-note-small' }, ' — ' + T.sub)), box);
    el.addEventListener('toggle', () => { MC.storage.set('ex-dep', { open: el.open }); if (el.open) render(); });
    const start = () => { const n = numbersOf(p.kind, p[p.kind]); return Math.max(0, n.findIndex((q) => (p.kind === 'lagr' ? q.field === 'c' : p.kind === 'plot' ? /;/.test(p.plot.pts[q.i].slice(0, q.at)) && q.i === 1 : !q.pow))); };
    const ui = { s: clone(p[p.kind]), k: start() };
    let base = null;
    const res = H('div', { class: 'em-dep-res', 'aria-live': 'polite' });
    const rich = (cls, t) => H('p', { class: cls || null }, MC.fig.rich(t));
    const tex = (t) => MC.math.tex(t, false);
    function table(now) {
      const rows = base.list.map((b) => ({ b, r: now.list.find((q) => q.name === b.name) })).concat(now.list.filter((q) => !base.list.some((b) => b.name === q.name)).map((r) => ({ b: null, r })));
      const n = rows.filter((q) => !q.r || !q.b || q.r.show !== q.b.show || q.r.tex !== q.b.tex).length;
      const cell = (q) => H('td', null, q ? tex(q.show) : '—');
      return [H('p', { class: n ? 'tk-diff' : 'tk-fine' }, n ? T.diff(n, rows.length) : T.none), H('div', { class: 'tk-scroll ex-dep-t' }, H('table', { class: 'tk-tab wide' }, H('thead', null, H('tr', null, [T.what, T.was, T.now].map((t) => H('th', null, t)))),
        H('tbody', null, rows.map(({ b, r }) => H('tr', { class: !r || !b || r.show !== b.show || r.tex !== b.tex ? 'hot' : '' }, H('td', null, b && r && b.tex !== r.tex ? [tex(b.tex), ' → ', tex(r.tex)] : tex((b || r).tex)), cell(b), cell(r))))))];
    }
    const oldF = () => { const f = base.M.f; const s = base.M.set; return (x) => (s && (x < s.a || x > s.b) ? NaN : N.ev(f, x)); };
    function result() {
      const now = outcome(p, ui.s, lang);
      if (now.error) return res.replaceChildren(H('div', { class: 'tr-msg bad' }, now.why.length ? now.why.map((t) => rich(null, t)) : T.bad));
      now.spec = ui.s;
      const W = Math.min(520, (box.clientWidth || 560) - 8);
      const ins = (JSON.stringify(ui.s) === JSON.stringify(p[p.kind]) ? [] : insight(p, base, now, lang)).map((t) => rich('em-ins', t));
      if (now.z) {
        const q = MC.extSolve.report(now.z, lang, { width: W, old: oldF() });
        return res.replaceChildren(H('p', { class: 'tr-note-small' }, T.gone), H('div', { class: 'em-dep-g' }, q.pic, H('div', null, q.head, ...ins, q.say)));
      }
      let pic = null;
      if (ONE.includes(p.kind)) { const z = MC.extSolve.analyse(ui.s.f, setOf(p.kind, ui.s), lang); if (z.ok) pic = MC.extSolve.report(z, lang, { width: W, old: oldF() }).pic; }
      if (!pic) pic = V.netSvg(now.p, 0, V.keysOf(now.p).slice(-1)[0], { lang, known: () => true, view: V.VIEWS(now.p)[0], width: W, u: 0.35 });
      return res.replaceChildren(H('div', { class: 'em-dep-g' }, H('div', null, pic), H('div', null, table(now), ...ins)));
    }
    /** Запись условия, в которой числа — кнопки. */
    function source(nums) {
      const s = ui.s;
      const dec = (t) => (lang === 'en' ? t : String(t).replace('.', ','));
      const row = (name, field, i, str) => {
        const parts = [];
        let at = 0;
        nums.forEach((q, k) => {
          if (q.field !== field || q.i !== i) return;
          parts.push(str.slice(at, q.at));
          const t = str.slice(q.at, q.end);
          const b = H('button', { type: 'button', class: 'lm-n', 'data-n': String(k), 'aria-pressed': String(k === ui.k), 'aria-label': T.num(dec(t)) }, dec(t));
          b.addEventListener('click', () => { ui.k = k; render(); const f = box.querySelector('[data-n="' + k + '"]'); if (f) f.focus({ preventScroll: true }); });
          parts.push(b);
          at = q.end;
        });
        parts.push(str.slice(at));
        return H('div', { class: 'lm-src-r' }, H('span', { class: 'tr-label' }, name), H('code', null, parts.filter((x) => x !== '')));
      };
      const NM = { q: 'Q', y: 'y', set: T.set };
      return H('div', { class: 'lm-src' }, E.FIELDS[p.kind].filter((n) => n !== 'goal').flatMap((n) => (MANY.includes(n) ? s[n].map((t, i) => row(T[n === 'pts' ? 'vertex' : 'cond'](i + 1), n, i, t)) : [row(NM[n] || n, n, null, String(s[n]))])));
    }
    function render() {
      if (!el.open) return;
      const shut = V.keysOf(p).filter((k) => !known(k));
      if (shut.length) {
        const b = MC.ui.button(T.show, { small: true, icon: 'eye' });
        b.addEventListener('click', () => { if (o.reveal) o.reveal(shut); render(); });
        box.replaceChildren(H('div', { class: 'nn-wbw-shut' }, H('p', { class: 'wbw-kind' }, T.closed), o.reveal ? H('div', { class: 'nn-wbw-shut-b' }, b, H('span', { class: 'tr-note-small' }, T.warn)) : null));
        return;
      }
      base = base || { p, list: listOf(p, lang), M: E.dataOf(p).lm };
      const nums = numbersOf(p.kind, ui.s);
      const q = nums[ui.k] || nums[0];
      const back = MC.ui.button(T.reset, { small: true, icon: 'reset' });
      back.addEventListener('click', () => { ui.s = clone(p[p.kind]); ui.k = start(); render(); });
      const src = H('div', null, source(nums));
      const kids = [rich('nn-sheet-hint tr-note-small', ONE.includes(p.kind) ? T.hint : T.hint2), src];
      if (q) {
        const from = clone(ui.s);
        const sl = MC.fig.slider({ label: T.value, min: q.min, max: q.max, step: q.step, value: Math.max(q.min, Math.min(q.max, q.v)), fmt: (v) => G().KIT.num(+(+v).toFixed(4), lang, 4), oninput: (v) => { ui.s = withNumber(from, q, +(+v).toFixed(4)); src.replaceChildren(source(numbersOf(p.kind, ui.s))); result(); } });
        kids.push(H('div', { class: 'em-dep-row' }, sl.el, back));
      }
      kids.push(res);
      box.replaceChildren(...kids);
      result();
    }
    if (el.open) root.setTimeout(() => { if (el.isConnected) render(); }, 0);
    let sig = '';
    return { el, update() { const st = G().stOf(p); const s = JSON.stringify([Object.keys(st.ok || {}), Object.keys(st.seen || {})]); if (s !== sig) { sig = s; render(); } }, destroy() {} };
  }
  MC.extDep = { mount, numbersOf, withNumber, outcome, insight, listOf, facts, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
