/* =====================================================================================
 * Тренажёр «Предел»: «Полная расшифровка» (MC.limitSheet) — вся задача на одном листе. Общий вид листа —
 * trainers/neural-net/sheet.js; здесь — содержание: блок на этап решения, пункт на шаг ленты, строка на величину.
 *
 * sheet(p, lang)        — блоки [{key, title, graph, items}] для MC.nnSheet;
 * linesOf(p, key, lang) — строки одного шага: обозначение = формула = подстановка = значение (их же берёт walk.js);
 * more(p, f, lang)      — выкладки величины по действиям («Подробнее» у строки, карточка величины в quant.js);
 * evalSteps(ast, lang)  — числовое выражение по действиям: самые глубокие действия считаются первыми.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const E = MC.limit;
  const X = MC.expr;
  const S = MC.limSeries;
  const T0 = MC.limitTexts;
  const R = String.raw;
  const ix = T0.ix;
  const core = () => MC.limitTrainer._pure;
  const DEC = (l) => (l === 'en' ? '.' : ',');

  /* ------------------------------------ выражение по действиям ------------------------------------ */
  const isNum = (n) => !!n && (n.t === 'num' || (n.t === 'paren' && isNum(n.a)) || (n.t === 'neg' && n.a.t === 'num'));
  const val = (n) => X.evaluate(n, {});
  const leaf = (v) => { const r = +v.toPrecision(8); return r < 0 ? { t: 'paren', a: { t: 'neg', a: { t: 'num', v: -r } } } : { t: 'num', v: r }; };
  /** Лишние скобки: вокруг неотрицательного числа и вложенные. */
  function trim(n) {
    if (!n || typeof n !== 'object') return n;
    const o = Object.assign({}, n);
    ['a', 'b'].forEach((k) => { if (n[k]) o[k] = trim(n[k]); });
    if (o.t === 'paren' && (o.a.t === 'paren' || o.a.t === 'num')) return o.a;
    return o;
  }
  /** Посчитать за один ход все действия, у которых аргументы — уже числа. */
  function once(n) {
    if (!n || isNum(n) || n.t === 'var') return n;
    if (n.t === 'const') return n;
    const kids = ['a', 'b'].filter((k) => n[k]);
    if (kids.length && kids.every((k) => isNum(n[k]) || n[k].t === 'const')) { const v = val(n); return Number.isFinite(v) && n.t !== 'paren' ? leaf(v) : n; }
    const o = Object.assign({}, n);
    kids.forEach((k) => { o[k] = once(n[k]); });
    return o;
  }
  function evalSteps(ast, lang, max = 6) {
    let cur = trim(ast);
    const val = (n) => { const v = X.evaluate(n, {}); return Number.isFinite(v) ? v : 0; };
    const out = [X.toTeX(cur, DEC(lang))];
    const vals = [val(cur)];
    for (let i = 0; i < 12 && !isNum(cur); i++) {
      const nx = trim(once(cur));
      const t = X.toTeX(nx, DEC(lang));
      if (t !== out[out.length - 1]) { out.push(t); vals.push(val(nx)); } else if (nx === cur || JSON.stringify(nx) === JSON.stringify(cur)) break;
      cur = nx;
    }
    const bare = out.map((t) => t.replace(/^\\left\((-?[\d.{},]+)\\right\)$/, '$1'));
    const keep = bare.map((_, i) => i).filter((i) => bare.length <= max || i < max - 1 || i === bare.length - 1);
    const list = keep.map((i) => bare[i]);
    // где число округлено — «≈»
    list.rel = keep.map((i, j) => (j && Math.abs(vals[i] - vals[keep[j - 1]]) > 1e-10 * Math.max(1e-3, Math.abs(vals[0])) ? '\\approx ' : '= '));
    return list;
  }
  const chain = (ast, lang) => { const q = evalSteps(ast, lang); return q.length > 1 ? q.slice(1).map((t, i) => (i ? '' : q[0] + ' ') + q.rel[i + 1] + t) : []; };

  /* ------------------------------------ названия блоков ------------------------------------ */
  const TITLE = {
    form: ['Что даёт подстановка', 'What the substitution gives', 'Qo‘yish nima beradi'], tables: ['Числа с двух сторон', 'Numbers on both sides', 'Ikki tomondagi sonlar'], limit: ['Предел', 'The limit', 'Limit'],
    trans: ['Преобразование', 'The transformation', 'Shakl almashtirish'], sides: ['Пределы с двух сторон', 'The limits on both sides', 'Ikki tomon limitlari'], point: ['Что происходит в точке', 'What happens at the point', 'Nuqtada nima bo‘ladi'],
    k: ['Условие непрерывности', 'The condition of continuity', 'Uzluksizlik sharti'], lead: ['Главные члены', 'The leading terms', 'Bosh hadlar'], check: ['Предел и проверка числом', 'The limit and a numerical check', 'Limit va son bilan tekshirish'],
    eqv: ['Замена эквивалентными', 'Replacing with equivalents', 'Ekvivalentlarga almashtirish'], exp: ['Дорога к числу e', 'The way to the number e', 'e soniga yo‘l'], round: [(k) => 'Правило Лопиталя, шаг ' + k, (k) => 'L’Hôpital’s rule, round ' + k, (k) => 'Lopital qoidasi, ' + k + '-qadam'],
    diff: ['Разность f(x) − L', 'The difference f(x) − L', 'f(x) − L ayirma'], delta: ['Выбор дельты', 'Choosing delta', 'Deltani tanlash'], best: ['Наибольшая дельта', 'The largest delta', 'Eng katta delta'], terms: ['Члены последовательности', 'The terms of the sequence', 'Ketma-ketlik hadlari'],
    num: ['Номер N для заданной точности', 'The number N for the given accuracy', 'Berilgan aniqlik uchun N raqami'], values: ['Два значения функции', 'Two values of the function', 'Funksiyaning ikki qiymati'], quot: ['Разностное отношение', 'The difference quotient', 'Ayirmali nisbat'], tan: ['Производная и касательная', 'The derivative and the tangent', 'Hosila va urinma'],
    path: [(k) => 'Путь ' + k, (k) => 'Path ' + k, (k) => k + '-yo‘l'], paths: ['Вывод по всем путям', 'The conclusion over all paths', 'Barcha yo‘llar bo‘yicha xulosa'], osc: ['Колеблющийся множитель', 'The oscillating factor', 'Tebranuvchi ko‘paytuvchi'], corr: ['Коридор', 'The corridor', 'Yo‘lak'],
  };
  const BLOCK = {
    look: { A: 'form', B: 'tables', C: 'limit' }, algebra: { A: 'form', B: 'trans', C: 'check' }, infty: { A: 'form', B: 'lead', C: 'check' }, trig: { A: 'form', B: 'eqv', C: 'check' }, expo: { A: 'form', B: 'exp', C: 'check' }, lhop: { B: 'check' },
    eps: { A: 'diff', B: 'delta', C: 'best' }, seq: { A: 'terms', B: 'limit', C: 'num' }, dq: { A: 'values', B: 'quot', C: 'tan' }, path: { B: 'paths' }, squeeze: { A: 'osc', B: 'corr', C: 'check' },
  };
  function blockTitle(p, key, lang) {
    const w = (k, ...a) => { const v = TITLE[k][ix(lang)]; return typeof v === 'function' ? v(...a) : v; };
    if (p.kind === 'sides') { const inK = E.dataOf(p).lm.plan.inK; return w(key === 'A' ? 'sides' : inK && key === 'B' ? 'k' : 'point'); }
    if (/\d$/.test(key)) return w(p.kind === 'path' ? 'path' : 'round', key.slice(1));
    return w(BLOCK[p.kind][key]);
  }

  /* ------------------------------------ выкладки величины ------------------------------------ */
  const W = T0.split({
    parts: ['Смотрим на части по отдельности:', 'Look at the parts separately:', 'Qismlarga alohida qaraymiz:'],
    acts: ['По действиям:', 'Action by action:', 'Amallar bo‘yicha:'],
    tab: ['Числа из таблицы:', 'The numbers of the table:', 'Jadvaldagi sonlar:'],
    plug: ['Формула в точке определена — подставляем:', 'The formula is defined at the point — substitute:', 'Formula nuqtada aniqlangan — qo‘yamiz:'],
    close: ['Возьмём точку совсем рядом:', 'Take a point very close:', 'Juda yaqin nuqtani olamiz:'],
    cmpS: ['Сравниваем две стороны:', 'Compare the two sides:', 'Ikki tomonni solishtiramiz:'],
    fact: ['Разложение на множители:', 'The factorization:', 'Ko‘paytuvchilarga ajratish:'],
    main: ['Вдали от нуля остаётся самое быстрое слагаемое:', 'Far from zero only the fastest term remains:', 'Noldan uzoqda eng tez o‘sadigan had qoladi:'],
    keep: ['Оставляем только главные члены:', 'Keep only the leading terms:', 'Faqat bosh hadlarni qoldiramiz:'],
    sign: ['Меняем только знак между слагаемыми:', 'Only the sign between the two terms changes:', 'Faqat ikki had orasidagi ishora o‘zgaradi:'],
    sq: ['Разность квадратов убирает корни:', 'The difference of squares removes the roots:', 'Kvadratlar ayirmasi ildizlarni yo‘qotadi:'],
    ratio: ['Общий множитель сокращён, остаётся:', 'The common factor is cancelled, what remains is:', 'Umumiy ko‘paytuvchi qisqardi, qoladi:'],
    lead: ['Отношение к главному члену стремится к единице. Проверка далеко от нуля:', 'The ratio to the leading term tends to one. A check far from zero:', 'Bosh hadga nisbat birga intiladi. Noldan uzoqda tekshiramiz:'],
    eq: [(x) => 'Проверка при ' + x + ': функция и её замена почти равны.', (x) => 'A check at ' + x + ': the function and its replacement are almost equal.', (x) => x + ' da tekshiramiz: funksiya va uning o‘rnini bosuvchi deyarli teng.'],
    mult: ['Перемножаем замены числителя и делим на замены знаменателя:', 'Multiply the replacements of the numerator and divide by those of the denominator:', 'Surat almashtirishlarini ko‘paytirib, maxrajnikiga bo‘lamiz:'],
    one: ['Вычитаем единицу из основания:', 'Subtract one from the base:', 'Asosdan birni ayiramiz:'],
    prod: ['Произведение при большом показателе:', 'The product for a large exponent:', 'Daraja katta bo‘lgandagi ko‘paytma:'],
    red: ['После упрощения:', 'After simplification:', 'Soddalashtirgandan keyin:'],
    band: ['Где график пересекает края полосы:', 'Where the graph crosses the edges of the band:', 'Grafik yo‘lak chetlarini qayerda kesadi:'],
    ends: ['Значения множителя на концах отрезка:', 'The values of the factor at the ends of the interval:', 'Kesma uchlaridagi ko‘paytuvchi qiymatlari:'],
    edge: ['Последний номер, где точность ещё нарушена, и следующий за ним:', 'The last number where the accuracy still fails and the next one:', 'Aniqlik hali buziladigan oxirgi raqam va undan keyingisi:'],
    from1: ['Точность соблюдается с самого первого члена:', 'The accuracy holds from the very first term:', 'Aniqlik birinchi haddan boshlab bajariladi:'],
    par: ['Подставляем значение степени минус единицы:', 'Substitute the value of the power of minus one:', 'Minus birning darajasi qiymatini qo‘yamiz:'],
    diff: ['Вычитаем и выносим h:', 'Subtract and take h out:', 'Ayiramiz va h ni qavsdan chiqaramiz:'],
    on: ['Подставляем координаты пути и сокращаем:', 'Substitute the coordinates of the path and cancel:', 'Yo‘l koordinatalarini qo‘yib, qisqartiramiz:'],
    three: ['Сравниваем три числа:', 'Compare the three numbers:', 'Uchta sonni solishtiramiz:'],
  });
  const lt = (r, l) => E.limTex(r, l);
  const nt = (v, l) => lt({ kind: 'num', v }, l);
  const wrapT = (t) => R`\left(` + t + R`\right)`;
  function more(p, f, lang) {
    const L = W[lang] || W.ru;
    const D = E.dataOf(p);
    const M = D.lm;
    const G = M.plan;
    const tx = (a) => X.toTeX(a, DEC(lang));
    const n = (v, d = 6) => E.dec(v, lang, d);
    const tex = (s) => ({ tex: s });
    const text = (s) => ({ text: s });
    const at = (a, x, v = 'x') => X.substitute(a, { [v]: x < 0 ? { t: 'paren', a: { t: 'neg', a: { t: 'num', v: -x } } } : { t: 'num', v: x } });
    const calc = (a) => { const c = chain(a, lang); return c.length > 1 ? [text(L.acts)].concat(c.map(tex)) : []; };
    const q = (k) => D.byName[k];
    const own = () => { // числовая запись величины: имена заменены числами
      if (!f.src) return [];
      const c = X.compile(f.src, [...D.given.map((g) => g.name), ...D.steps.flatMap((s) => s.fields.map((z) => z.name))]);
      if (!c.ok) return [];
      const m = {};
      [...X.varsOf(c.ast)].forEach((k) => { const g = D.given.find((z) => z.name === k) || q(k); const v = g ? g.value : NaN; m[k] = v < 0 ? { t: 'paren', a: { t: 'neg', a: { t: 'num', v: +(-v).toPrecision(8) } } } : { t: 'num', v: +(+v).toPrecision(8) }; });
      return Object.values(m).some((z) => Number.isNaN((z.a ? z.a.a : z).v)) ? [] : calc(X.substitute(c.ast, m));
    };
    const partsOf = (a, pt, v = 'x') => {
      const z = S.peel(a);
      if (!['div', 'mul', 'add', 'sub'].includes(z.t)) return [];
      return [text(L.parts)].concat([z.a, z.b].map((u) => { const r = S.limit(u, pt, { v }); const big = r.kind === 'num' ? null : S.limit({ t: 'fn', f: 'abs', a: u }, pt, { v }); if (big && r.kind === 'none' && big.kind === 'inf') return tex(E.limArrow(pt, v) + ' ' + (/^(add|sub|neg)$/.test(u.t) ? wrapT(tx(u)) : tx(u)) + R` = \infty`); return r.kind === 'unknown' ? null : tex(E.limArrow(pt, v) + ' ' + (/^(add|sub|neg)$/.test(u.t) ? wrapT(tx(u)) : tx(u)) + ' = ' + lt(r, lang)); }).filter(Boolean));
    };
    const mainOf = (z) => (z.d === 0 ? nt(z.C, lang) : (z.C === 1 ? '' : z.C === -1 ? '-' : nt(z.C, lang) + R`\,`) + 'x' + (z.d === 1 ? '' : '^{' + nt(z.d, lang) + '}'));
    switch (f.help) {
      case 'form': {
        if (p.kind === 'lhop') { const k = Number(f.name.slice(1)); const r = k ? G.rounds[k - 1] : { A: G.A, B: G.B }; return partsOf({ t: 'div', a: r.A, b: r.B }, M.pt); }
        return p.kind === 'expo' ? partsOf({ t: 'mul', a: S.peel(M.plan.b), b: M.plan.w }, M.pt) : partsOf(M.f, M.pt);
      }
      case 'limL': case 'limR': {
        const s = f.help === 'limL' ? 'l' : 'r';
        if (p.kind === 'look') return [text(L.tab), tex([1, 2, 3].map((i) => n(q(s + i).value, 7)).join(R`\ \to\ `) + R`\ \to\ ` + f.show)];
        const a = f.help === 'limL' ? G.L : G.R;
        const v = E.ev(a, { x: M.pt.v });
        if (Number.isFinite(v)) return [text(L.plug), tex(tx(at(a, M.pt.v)) + ' = ' + nt(v, lang))];
        const x = +(M.pt.v + (s === 'l' ? -0.001 : 0.001)).toFixed(6);
        const w = E.ev(a, { x });
        return Number.isFinite(w) ? [text(L.close), tex('f(' + n(x) + ') = ' + tx(at(a, x)) + (Math.abs(w - +w.toPrecision(6)) < 1e-12 ? ' = ' : R` \approx `) + n(+w.toPrecision(6)))] : [];
      }
      case 'lim': return q('A') && q('B') && ['look', 'sides'].includes(p.kind) && !(G && G.inK) ? [text(L.cmpS), tex(q('A').lhs + ' = ' + q('A').show), tex(q('B').lhs + ' = ' + q('B').show)] : [];
      case 'quot': { const up = f.name === 'n1'; return [text(L.fact), tex(tx(S.peel(up ? G.num : G.den)) + ' = ' + M.factor + R`\,` + wrapT(f.show))]; }
      case 'conj': return [text(L.sign), tex(tx(S.peel(G.up ? G.num : G.den)) + R`\ \to\ ` + f.show)];
      case 'prod': { const [a, b] = p.kind === 'infty' ? [S.peel(M.f), G.conj] : [S.peel(G.up ? G.num : G.den), G.conj]; return [text(L.sq), tex(wrapT(tx(a.a)) + '^{2} - ' + wrapT(tx(a.b)) + '^{2} = ' + f.show), tex(wrapT(tx(a)) + wrapT(tx(b)) + ' = ' + f.show)]; }
      case 'simp': return [text(L.ratio), tex('g(x) = ' + f.show)];
      case 'withK': return [text(L.plug), tex(tx(at(G.inK === 'l' ? G.l : G.r, M.pt.v)) + ' = ' + f.show)];
      case 'deg': return [text(L.main), tex(tx(S.peel(f.name === 'p' ? G.num : G.den)) + R` \sim ` + mainOf(f.name === 'p' ? G.A : G.B))];
      case 'coef': {
        const up = f.name === 'A';
        const z = up ? G.A : G.B;
        const x = Math.sign(M.pt.v) * 1000;
        const a = up ? G.num : G.den;
        return [text(L.lead), tex(R`\frac{` + tx(S.peel(at(a, x))) + '}{' + (z.C === 1 ? '' : z.C === -1 ? '-' : nt(z.C, lang) + R`\cdot `) + (x < 0 ? wrapT(n(x)) : n(x)) + (z.d === 1 ? '' : '^{' + nt(z.d, lang) + '}') + R`} \approx ` + n(E.ev(a, { x }) / (z.C * Math.abs(x) ** z.d * (x < 0 && z.d % 2 ? -1 : 1)), 5))];
      }
      case 'limInf': return [text(L.keep), tex(R`f(x) \sim \frac{` + nt(G.A.C, lang) + '}{' + nt(G.B.C, lang) + '}' + (G.A.d === G.B.d ? '' : R`\,x^{` + nt(G.A.d - G.B.d, lang) + '}') + R`\ \to\ ` + f.show)];
      case 'eqv': {
        const z = G.q[Number(f.name.slice(1)) - 1];
        return [text(L.eq('$x = ' + n(0.01) + '$')), tex(tx(at(z.ast, 0.01)) + R` \approx ` + n(+E.ev(z.ast, { x: 0.01 }).toPrecision(6), 12)), tex(tx(at(z.eq, 0.01)) + R` \approx ` + n(+E.ev(z.eq, { x: 0.01 }).toPrecision(6), 12))];
      }
      case 'eqAll': return [text(L.mult), tex(R`f(x) \sim ` + f.show)];
      case 'ux': return [text(L.one), tex(tx(S.peel(G.b)) + ' - 1 = ' + f.show)];
      case 'uv': { const x = M.pt.inf ? Math.sign(M.pt.v) * 1000 : M.pt.v + 0.001; return [text(L.prod), tex(R`x = ` + n(x) + R`:\quad u\,v \approx ` + n(E.ev(G.u, { x }) * E.ev(G.w, { x }), 5))]; }
      case 'dBot': { const r = G.rounds[Number(f.name.slice(1)) - 1]; return r.red ? [text(L.red), tex(R`\frac{` + tx(r.A1) + '}{' + tx(r.B1) + '} = ' + tx(r.red))] : []; }
      case 'gfac': return [text(L.fact), tex('f(x) - L = ' + wrapT('x - a') + R`\,` + wrapT(f.show))];
      case 'Mq': { const g = q('g').ast; return [text(L.ends)].concat([G.a - 1, G.a + 1].map((x) => tex(R`\left|g(` + n(x) + R`)\right| = ` + nt(Math.abs(E.ev(g, { x })), lang)))); }
      case 'dside': { const x = f.name === 'dl1' ? G.x1 : G.x2; const y = E.ev(G.f, { x }); return [text(L.band), tex('f(x) = L ' + (y > G.L ? '+' : '-') + R` \varepsilon = ` + n(y)), tex('x_{' + (f.name === 'dl1' ? 1 : 2) + '} ' + (Math.abs(x - +x.toFixed(6)) < 1e-10 ? '= ' : R`\approx `) + n(x))]; }
      case 'Nmin': {
        const row = (k) => tex(R`\left|a_{` + k + R`} - L\right| \approx ` + n(+Math.abs(G.a(k) - G.L.v).toPrecision(6), 9) + (Math.abs(G.a(k) - G.L.v) < G.eps - 1e-12 ? ' < ' : R` \ge `) + R`\varepsilon`);
        return G.N > 1 ? [text(L.edge), row(G.N - 1), row(G.N)] : [text(L.from1), row(1)];
      }
      case 'subl': { const a = f.name === 'Le' ? G.E : G.O; return [text(L.par), tex(R`a_{n} = ` + tx(X.simplify(a)) + R`\ \to\ ` + f.show)]; }
      case 'dquo': return [text(L.diff), tex(R`\frac{` + tx(G.fs) + (G.fa < 0 ? ' + ' : ' - ') + nt(Math.abs(G.fa), lang) + '}{h} = ' + f.show)];
      case 'along': { const z = G.ps[Number(f.name.slice(1)) - 1]; return [text(L.on), tex(tx(z.g0) + ' = ' + f.show)]; }
      case 'type': return ['A', 'B', 'V', 'L'].filter((k) => q(k) && (G.inK ? k === 'L' : k !== 'L')).length > 1 ? [text(L.three)].concat(['A', 'B', 'V'].map((k) => tex(q(k).lhs + ' = ' + q(k).show))) : [];
      default: return f.type === 'num' ? own() : [];
    }
  }

  /* ------------------------------------ строки и лист ------------------------------------ */
  /** Понятия «Математической базы» по виду величины. */
  const CONC = {
    form: ['indet'], near: ['nbh'], limL: ['oneside'], limR: ['oneside'], lim: ['limit', 'oneside'], zeroTop: ['indet'], zeroBot: ['indet'], quot: ['cancel'], conj: ['conj'], prod: ['conj'], simp: ['cancel'], gval: ['limit', 'cont'], chk: ['numcheck'],
    withK: ['cont'], kval: ['cont'], fval: ['cont'], type: ['discont'], deg: ['mainterm'], coef: ['mainterm', 'sqrtabs'], limInf: ['asym', 'mainterm'], eqv: ['equiv', 'remark1'], eqAll: ['equiv'], base1: ['indet', 'enum'], ux: ['enum'], uv: ['enum'], ec: ['enum'],
    dTop: ['lhop', 'derivative'], dBot: ['lhop', 'derivative'], polyLim: ['cont'], gfac: ['epsdelta'], Mlin: ['epsdelta'], Mq: ['epsdelta'], delta: ['epsdelta'], dside: ['epsdelta'], dmax: ['epsdelta'], term: ['seq'], subl: ['subseq'], limSeq: ['seq', 'subseq'], dist: ['seq'], Nmin: ['seqeps'],
    fa: ['diffq'], fah: ['diffq'], dquo: ['diffq', 'cancel'], dqn: ['diffq', 'tangent'], deriv: ['derivative', 'tangent'], tanb: ['tangent'], along: ['paths2'], limPath: ['paths2'], limTwo: ['paths2'], range: ['squeeze'], bound: ['squeeze'], limB: ['squeeze'],
  };
  function linesOf(p, key, lang) {
    const G = core();
    const D = E.dataOf(p);
    const s = D.steps.find((q) => q.key === key);
    const sol = new Map((G.solutionSteps(p, lang, 'guided').find((q) => q.key === key) || { lines: [] }).lines.map((l) => [l.key, l]));
    return s.fields.map((f) => {
      const l = sol.get(f.key);
      const line = f.type === 'choice' ? f.lhs + ' = ' + f.show : f.type === 'text' && f.tex && f.role !== 'delta' ? f.lhs + ' = ' + f.tex + ' = ' + f.show : G.lineTex(l);
      return { tex: line, name: f.name, more: more(p, f, lang), c: CONC[f.help] || [] };
    });
  }
  function sheet(p, lang) {
    const G = core();
    const D = E.dataOf(p);
    const title = new Map(G.plan(p, 'guided', lang).map((s) => [s.key, s.title]));
    const blocks = [];
    D.steps.forEach((s) => {
      let b = blocks[blocks.length - 1];
      if (!b || b.key !== s.block) blocks.push((b = { key: s.block, title: blockTitle(p, s.block, lang), graph: s.key, items: [] }));
      b.graph = s.key;
      const ex = G.explain(p, s.key, lang);
      b.items.push({ title: title.get(s.key) || s.key, steps: [s.key], hl: { phase: s.key }, lines: linesOf(p, s.key, lang).concat(ex ? { text: ex } : []) });
    });
    return { blocks };
  }
  const sheetTX = {
    ru: { title: 'Полная расшифровка: вся задача на одном листе', hint: 'Каждая величина задачи — по формуле, с подставленными числами. «+» у строки раскрывает выкладки по действиям. Пункты шагов, которые вы ещё не решили, закрыты.' },
    en: { title: 'Full decoding: the whole problem on a single sheet', hint: 'Every quantity of the problem — by a formula, with the numbers substituted. The “+” at a line opens the work step by step. Items of steps you have not solved yet are closed.' },
    uz: { title: 'To‘liq ochib berish: butun masala bitta varaqda', hint: 'Masalaning har bir kattaligi — formula bilan, sonlar qo‘yilgan holda. Satrdagi «+» hisobni amallar bo‘yicha ochadi. Siz hali yechmagan qadamlarning bandlari yopiq.' },
  };
  E.KINDS.forEach((k) => { MC.nnArch[k].sheetTX = sheetTX; });
  MC.limitSheet = { sheet, linesOf, more, blockTitle, evalSteps, sheetTX, CONC };
})(typeof window !== 'undefined' ? window : globalThis);
