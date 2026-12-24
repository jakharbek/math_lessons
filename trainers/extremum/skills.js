/* =====================================================================================
 * Тренажёр «Экстремумы»: четырнадцать навыков с бесконечными вопросами (MC.extSkills) — раздел #skills, <div id="ex-skills">.
 *
 * Интерфейс, проверка и прогресс — MC.limitDrill (trainers/limit/drill.js): навык освоен после пяти верных ответов подряд.
 * Навык — {id, n, r, ask, gen(r, lv)}; вопрос — как в drill.js: num (число), pick (opts, i), pic(W, lang) — рисунок.
 * У вопроса с выбором keys — смысл вариантов: max, min, none, …; chk — независимая сверка для теста (extremumtrainer.test.js):
 *   {how: 'value', f, a, b, s}   наибольшее (s = 1) или наименьшее (s = −1) значение f на [a; b] перебором;
 *   {how: 'type', f, x}          тип точки по соседним значениям; {how: 'zero', f, x} — производная в x равна нулю;
 *   {how: 'pick', key}           ключ верного варианта, посчитанный отдельно от номера.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const { tx, poly, kx } = MC.limitDrill;
  const E = MC.extremum;
  const R = String.raw;
  const plus = (v) => (v < 0 ? '-' : '+') + Math.abs(v);
  const f$ = (s) => 'f(x) = ' + tx(s);
  /** Функция на множестве: разделитель концов зависит от языка. */
  const inSet = (f, set) => ['ru', 'en', 'uz'].map((l) => f$(f) + R`,\quad x \in ` + E.setTex(E.readSet(set), l));
  const T3 = {
    max: ['локальный максимум', 'a local maximum', 'lokal maksimum'],
    min: ['локальный минимум', 'a local minimum', 'lokal minimum'],
    none: ['не экстремум', 'not an extremum', 'ekstremum emas'],
    silent: ['признак молчит', 'the test is silent', 'alomat jim'],
    saddle: ['седло', 'a saddle', 'egar'],
  };
  /** Вопрос с выбором: ключи вариантов и ключ верного. */
  const choose = (keys, key, names = T3) => ({ type: 'pick', keys, opts: keys.map((k) => names[k]), i: keys.indexOf(key) });
  const kind3 = (key) => choose(['max', 'min', 'none'], key);

  /* ------------------------------------ графики ------------------------------------ */
  /** Ломаная: вершины с целыми координатами, соседние высоты разные. */
  function graph(r, n, ok) {
    for (let k = 0; k < 400; k++) {
      let x = r.int(-3, 0);
      const nd = [];
      for (let i = 0; i < n; i++) { nd.push({ x, y: r.not(() => r.int(0, 8), nd.length ? nd[nd.length - 1].y : NaN) }); x += r.int(1, 2); }
      const G = E.planGraph(nd);
      if (ok(G)) return G;
    }
    return null;
  }
  const line = (nd) => (x) => { for (let i = 1; i < nd.length; i++) if (x <= nd[i].x + 1e-12 && x >= nd[i - 1].x - 1e-12) return nd[i - 1].y + ((x - nd[i - 1].x) / (nd[i].x - nd[i - 1].x)) * (nd[i].y - nd[i - 1].y); return NaN; };
  const picture = (G, mark) => (W, lang) => {
    const nd = G.nodes;
    const [a, b] = [nd[0].x, nd[nd.length - 1].x];
    return MC.limitChart.pic({ W, H: Math.round(Math.min(300, Math.max(200, W * 0.5))), xr: [a - 0.5, b + 0.5], yr: [-1, 9], fs: [{ f: line(nd), cls: 'c-m', xr: [a, b], dense: 4 }], dots: nd.map((q) => ({ x: q.x, y: q.y, cls: mark === q ? 'cur' : 'v', r: mark === q ? 6 : 3.5, label: mark === q ? 'A' : undefined })), xl: 'x', yl: 'f', nf: (v) => MC.extViews.nf(v, lang, 3), alt: ['График функции на отрезке', 'Graph of a function on a segment', 'Kesmadagi funksiya grafigi'][['ru', 'en', 'uz'].indexOf(lang)] });
  };
  const idOf = (G) => G.nodes.map((q) => q.x + ',' + q.y).join(' ');
  const cnt = (G, k) => G.pts.filter((q) => q.kind === k).length;

  /** Кубическая функция с критическими точками a < b: c(x − a)(x − b) — производная, делённая на 3. */
  function cubic(r) {
    const a = r.nz(3);
    const b = a + 2 * r.int(1, 2);
    const c = r.sgn() * ((a + b) % 2 ? 2 : 1);
    const d = r.int(-4, 4);
    const src = poly([d, 3 * a * b * c, (-3 * (a + b) * c) / 2, c]);
    return { a, b, c, d, src, der: poly([3 * a * b * c, -3 * (a + b) * c, 3 * c]), F: (x) => c * x ** 3 - (3 * (a + b) * c * x * x) / 2 + 3 * a * b * c * x + d };
  }
  const fac = (a, n) => (a ? '(x' + plus(-a) + ')' : 'x') + (n > 1 ? '^' + n : '');

  const WHAT = {
    loc: ['только локальный экстремум', 'only a local extremum', 'faqat lokal ekstremum'],
    both: ['и локальный, и глобальный экстремум', 'both a local and a global extremum', 'ham lokal, ham global ekstremum'],
    glob: ['глобальный, но не локальный экстремум', 'a global but not a local extremum', 'global, lekin lokal emas ekstremum'],
    no: ['ни то ни другое', 'neither', 'hech biri'],
  };
  const CR = {
    zero: [R`да: $f'(x_0) = 0$`, R`yes: $f'(x_0) = 0$`, R`ha: $f'(x_0) = 0$`],
    nod: [R`да: $f'(x_0)$ не существует`, R`yes: $f'(x_0)$ does not exist`, R`ha: $f'(x_0)$ mavjud emas`],
    slope: [R`нет: $f'(x_0) \ne 0$`, R`no: $f'(x_0) \ne 0$`, R`yo‘q: $f'(x_0) \ne 0$`],
    undef: [R`нет: сама $f$ в точке не определена`, R`no: $f$ itself is undefined at the point`, R`yo‘q: $f$ ning o‘zi nuqtada aniqlanmagan`],
  };
  const AT = {
    in: ['достигается внутри', 'attained inside', 'ichkarida erishiladi'],
    end: ['достигается на конце', 'attained at an end', 'uchida erishiladi'],
    sup: ['нет: есть только граница', 'no: there is only a bound', 'yo‘q: faqat chegara bor'],
    inf: ['нет: функция не ограничена', 'no: the function is unbounded', 'yo‘q: funksiya chegaralanmagan'],
  };

  const SKILLS = [
    {
      id: 'count', n: ['Прочитать график', 'Read the graph', 'Grafikni o‘qish'],
      r: ['Локальный максимум — вершина: слева подъём, справа спуск. Локальный минимум — низина. Концы отрезка локальными экстремумами не считаем, но за глобальное значение они спорят.', 'A local maximum is a peak: up on the left, down on the right. A local minimum is a valley. The ends of the segment are not local extrema here, but they do compete for the global value.', 'Lokal maksimum — cho‘qqi: chapda ko‘tarilish, o‘ngda tushish. Lokal minimum — pastlik. Kesma uchlari lokal ekstremum hisoblanmaydi, lekin global qiymat uchun bahsda qatnashadi.'],
      ask: ['Посмотрите на график.', 'Look at the graph.', 'Grafikka qarang.'],
      gen(r, lv) {
        const G = graph(r, 4 + lv, (g) => g.M.at.length === 1 && g.m.at.length === 1 && cnt(g, 'max') + cnt(g, 'min') > 0);
        const v = r.int(0, 3);
        const [k, big] = [v % 2 ? 'min' : 'max', v % 2 === 0];
        const list = G.pts.filter((q) => q.kind === k).map((q) => q.x);
        const g = big ? G.M : G.m;
        const pic = { pic: picture(G), id: idOf(G) + v };
        if (v < 2) {
          return Object.assign(pic, { type: 'num', v: list.length, ask: big ? ['Сколько локальных максимумов у функции?', 'How many local maxima does the function have?', 'Funksiyaning nechta lokal maksimumi bor?'] : ['Сколько локальных минимумов у функции?', 'How many local minima does the function have?', 'Funksiyaning nechta lokal minimumi bor?'],
            steps: [list.length ? [`Направление меняется ${big ? 'с подъёма на спуск' : 'со спуска на подъём'} при $x = ${list.join(R`;\ `)}$.`, `The direction changes from ${big ? 'up to down' : 'down to up'} at $x = ${list.join(R`,\ `)}$.`, `Yo‘nalish ${big ? 'ko‘tarilishdan tushishga' : 'tushishdan ko‘tarilishga'} $x = ${list.join(R`;\ `)}$ da almashadi.`] : [`Поворота ${big ? 'с подъёма на спуск' : 'со спуска на подъём'} нет ни в одной внутренней точке.`, `There is no turn from ${big ? 'up to down' : 'down to up'} at any interior point.`, `Hech bir ichki nuqtada ${big ? 'ko‘tarilishdan tushishga' : 'tushishdan ko‘tarilishga'} burilish yo‘q.`], ['Концы отрезка не считаем: у них нет соседей с одной стороны.', 'The ends of the segment do not count: they have no neighbours on one side.', 'Kesma uchlarini hisoblamaymiz: ularning bir tomonida qo‘shni yo‘q.']],
            wrongs: [[cnt(G, big ? 'min' : 'max'), ['Это число экстремумов другого вида.', 'This is the number of the other extrema.', 'Bu boshqa turdagi ekstremumlar soni.']], [list.length + (g.w === 'in' ? 0 : 1), ['Конец отрезка локальным экстремумом не считаем.', 'An end of the segment is not a local extremum here.', 'Kesma uchi lokal ekstremum hisoblanmaydi.']]].filter(([z]) => z !== list.length),
            chk: { how: 'nodes', nodes: G.nodes, want: k } });
        }
        return Object.assign(pic, { type: 'num', v: g.at[0], ask: big ? ['В какой точке $x$ функция достигает наибольшего значения на отрезке?', 'At which $x$ does the function attain its greatest value on the segment?', 'Funksiya kesmadagi eng katta qiymatiga qaysi $x$ da erishadi?'] : ['В какой точке $x$ функция достигает наименьшего значения на отрезке?', 'At which $x$ does the function attain its smallest value on the segment?', 'Funksiya kesmadagi eng kichik qiymatiga qaysi $x$ da erishadi?'],
          steps: [g.w === 'end' ? ['Сравните все вершины и оба конца: рекорд стоит на конце отрезка.', 'Compare all the vertices and both ends: the record is at an end of the segment.', 'Barcha uchlar va ikkala chetni solishtiring: rekord kesma uchida.'] : ['Сравните все вершины и оба конца: рекорд стоит внутри отрезка.', 'Compare all the vertices and both ends: the record is inside the segment.', 'Barcha uchlar va ikkala chetni solishtiring: rekord kesma ichida.'], `$f(${g.at[0]}) = ${g.v}$`],
          wrongs: (g.v === g.at[0] ? [] : [[g.v, ['Это высота графика, а спрашивают, где она достигается.', 'This is the height of the graph; the question is where it is attained.', 'Bu grafik balandligi, savol esa unga qayerda erishilishi haqida.']]]).concat(G.nodes.filter((q) => q.x !== g.at[0] && q.x !== g.v).map((q) => [q.x, [`Там $f = ${q.y}$. Есть точка ${big ? 'выше' : 'ниже'}.`, `There $f = ${q.y}$. Some point is ${big ? 'higher' : 'lower'}.`, `U yerda $f = ${q.y}$. Undan ${big ? 'balandroq' : 'pastroq'} nuqta bor.`]])),
          chk: { how: 'nodes', nodes: G.nodes, want: big ? 'M' : 'm' } });
      },
    },
    {
      id: 'glob', n: ['Локальный или глобальный', 'Local or global', 'Lokal yoki global'],
      r: ['Локальный экстремум сравнивают только с соседями, глобальный — со всеми точками отрезка. Одна точка может быть и тем и другим, а конец отрезка — только глобальным.', 'A local extremum is compared only with its neighbours, a global one with all the points of the segment. One point may be both, while an end of the segment may only be global.', 'Lokal ekstremum faqat qo‘shnilar bilan, global esa kesmaning barcha nuqtalari bilan solishtiriladi. Bitta nuqta ikkalasi ham bo‘lishi mumkin, kesma uchi esa faqat global.'],
      ask: ['Чем является точка $A$?', 'What is the point $A$?', '$A$ nuqta nima?'],
      gen(r, lv) {
        const want = r.pick(['loc', 'both', 'glob', 'no']);
        const G = graph(r, 4 + lv, (g) => (want === 'glob' ? g.M.w !== 'in' || g.m.w !== 'in' : want === 'both' ? g.M.w !== 'end' || g.m.w !== 'end' : want === 'loc' ? g.pts.some((q) => q.kind !== 'none' && q.y !== g.M.v && q.y !== g.m.v) : g.pts.some((q) => q.kind === 'none')));
        const n = G.nodes;
        const ends = [n[0], n[n.length - 1]];
        const top = (q) => q.y === G.M.v || q.y === G.m.v;
        const all = G.pts.map((q, i) => ({ q: n[i + 1], k: q.kind === 'none' ? 'no' : top(q) ? 'both' : 'loc', t: q.kind })).concat(ends.map((q) => ({ q, k: top(q) ? 'glob' : 'no', t: 'end' })));
        const c = r.pick(all.filter((z) => z.k === want && (want !== 'no' || z.t === 'none')));
        const big = c.q.y === G.M.v;
        const why = {
          loc: [`Рядом с $A$ значения только ${c.t === 'max' ? 'меньше' : 'больше'}, но на отрезке есть точка ${c.t === 'max' ? 'выше' : 'ниже'}.`, `Near $A$ all the values are ${c.t === 'max' ? 'smaller' : 'larger'}, but some point of the segment is ${c.t === 'max' ? 'higher' : 'lower'}.`, `$A$ yaqinida qiymatlar faqat ${c.t === 'max' ? 'kichik' : 'katta'}, lekin kesmada undan ${c.t === 'max' ? 'baland' : 'past'} nuqta bor.`],
          both: [`$A$ — внутренняя точка поворота, и ${big ? 'выше' : 'ниже'} её на отрезке ничего нет.`, `$A$ is an interior turning point, and nothing on the segment is ${big ? 'higher' : 'lower'}.`, `$A$ — ichki burilish nuqtasi va kesmada undan ${big ? 'baland' : 'past'} nuqta yo‘q.`],
          glob: [`$A$ — конец отрезка, и ${big ? 'выше' : 'ниже'} её ничего нет. Локальным экстремумом конец не считаем.`, `$A$ is an end of the segment and nothing is ${big ? 'higher' : 'lower'}. An end is not a local extremum here.`, `$A$ — kesma uchi va undan ${big ? 'baland' : 'past'} nuqta yo‘q. Uchini lokal ekstremum hisoblamaymiz.`],
          no: ['В точке $A$ меняется только крутизна, а направление прежнее.', 'Only the steepness changes at $A$; the direction stays the same.', '$A$ nuqtada faqat tiklik o‘zgaradi, yo‘nalish esa o‘sha.'],
        }[want];
        return Object.assign(choose(['loc', 'both', 'glob', 'no'], want, WHAT), { pic: picture(G, c.q), id: idOf(G) + c.q.x, steps: [why], chk: { how: 'point', nodes: n, x: c.q.x } });
      },
    },
    {
      id: 'crit', n: ['Критические точки', 'Critical points', 'Kritik nuqtalar'],
      r: [R`Критическая точка — та, где $f'(x) = 0$ или производной нет. Найдите производную, приравняйте к нулю и решите уравнение.`, R`A critical point is where $f'(x) = 0$ or the derivative does not exist. Differentiate, set the derivative to zero and solve the equation.`, R`Kritik nuqta — $f'(x) = 0$ bo‘lgan yoki hosila mavjud bo‘lmagan nuqta. Hosilani toping, nolga tenglang va tenglamani yeching.`],
      ask: ['Найдите критическую точку.', 'Find the critical point.', 'Kritik nuqtani toping.'],
      gen(r, lv) {
        if (lv === 1) {
          const [k, a, c] = [r.pick([1, 1, 2, -1]), r.nz(5), r.int(-6, 6)];
          const s = poly([c, -2 * k * a, k]);
          const d = poly([-2 * k * a, 2 * k]);
          return { type: 'num', tex: f$(s), v: a, steps: [`$f'(x) = ${tx(d)}$`, `$${tx(d)} = 0$`], wrongs: [[2 * a, ['Производная $x^2$ — это $2x$: на два тоже нужно разделить.', 'The derivative of $x^2$ is $2x$: you have to divide by two as well.', '$x^2$ hosilasi $2x$: ikkiga ham bo‘lish kerak.']]], chk: { how: 'zero', f: s, x: a } };
        }
        const q = cubic(r);
        const lo = r.f() < 0.5;
        const [v, w] = lo ? [q.a, q.b] : [q.b, q.a];
        return { type: 'num', tex: f$(q.src), v, ask: lo ? ['Критических точек две. Назовите меньшую.', 'There are two critical points. Give the smaller one.', 'Kritik nuqta ikkita. Kichigini ayting.'] : ['Критических точек две. Назовите большую.', 'There are two critical points. Give the larger one.', 'Kritik nuqta ikkita. Kattasini ayting.'],
          steps: [`$f'(x) = ${tx(q.der)}$`, `$${tx(q.der)} = ${tx((3 * q.c) + '*' + fac(q.a, 1) + '*' + fac(q.b, 1))}$`, `$x_1 = ${q.a},\\qquad x_2 = ${q.b}$`], wrongs: [[w, ['Это другая критическая точка.', 'This is the other critical point.', 'Bu boshqa kritik nuqta.']]], chk: { how: 'zero', f: q.src, x: v, other: w } };
      },
    },
    {
      id: 'isc', n: ['Критическая ли точка', 'Is the point critical', 'Nuqta kritikmi'],
      r: [R`Проверьте три вещи по порядку: определена ли $f$ в точке, есть ли там производная и равна ли она нулю. Если $f$ не определена, точка не критическая.`, R`Check three things in order: whether $f$ is defined at the point, whether the derivative exists there and whether it is zero. If $f$ is undefined, the point is not critical.`, R`Uch narsani tartib bilan tekshiring: $f$ nuqtada aniqlanganmi, hosila bormi va u nolga tengmi. $f$ aniqlanmagan bo‘lsa, nuqta kritik emas.`],
      ask: [R`Критическая ли точка $x_0$?`, R`Is the point $x_0$ critical?`, R`$x_0$ nuqta kritikmi?`],
      gen(r) {
        const key = r.pick(['zero', 'nod', 'slope', 'undef']);
        const a = r.nz(4);
        const k = r.int(2, 5);
        const s = {
          zero: () => r.pick(['(x' + plus(-a) + ')^' + r.int(2, 4) + plus(k), poly([k, -2 * a, 1])]),
          nod: () => r.pick(['abs(x' + plus(-a) + ')' + plus(r.nz(4)), 'cbrt((x' + plus(-a) + ')^2)', k + '*abs(x' + plus(-a) + ')+x']),
          slope: () => r.pick([poly([r.int(-3, 3), -2 * a + k, 1]), 'abs(x' + plus(-a - k) + ')', kx(k) + plus(a)]),
          undef: () => r.pick([k + '/(x' + plus(-a) + ')', 'x+' + k + '/(x' + plus(-a) + ')^2']),
        }[key]();
        const why = {
          zero: [R`Функция определена, производная есть, и $f'(` + a + R`) = 0$.`, R`The function is defined, the derivative exists, and $f'(` + a + R`) = 0$.`, R`Funksiya aniqlangan, hosila bor va $f'(` + a + R`) = 0$.`],
          nod: ['Функция определена, но слева и справа наклоны разные: график ломается, производной нет.', 'The function is defined, but the slopes on the left and on the right differ: the graph breaks and there is no derivative.', 'Funksiya aniqlangan, lekin chapdagi va o‘ngdagi qiyaliklar har xil: grafik sinadi, hosila yo‘q.'],
          slope: ['Производная есть, но она не равна нулю: функция проходит точку, не останавливаясь.', 'The derivative exists but is not zero: the function passes the point without stopping.', 'Hosila bor, lekin nolga teng emas: funksiya nuqtadan to‘xtamay o‘tadi.'],
          undef: ['В точке знаменатель равен нулю, и самой функции там нет.', 'The denominator is zero at the point, so the function itself does not exist there.', 'Nuqtada maxraj nolga teng, funksiyaning o‘zi u yerda yo‘q.'],
        }[key];
        return Object.assign(choose(['zero', 'nod', 'slope', 'undef'], key, CR), { tex: f$(s) + R`,\quad x_0 = ` + a, steps: [why], chk: { how: 'crit', f: s, x: a } });
      },
    },
    {
      id: 'sign', n: ['Смена знака производной', 'The sign change of the derivative', 'Hosila ishorasining almashishi'],
      r: [R`Знак $f'$ сменился с плюса на минус — максимум, с минуса на плюс — минимум, не сменился — экстремума нет. Множитель в чётной степени знака не меняет.`, R`If $f'$ changes from plus to minus, it is a maximum; from minus to plus, a minimum; no change, no extremum. A factor to an even power does not change its sign.`, R`$f'$ ishorasi plyusdan minusga o‘tsa — maksimum, minusdan plyusga o‘tsa — minimum, almashmasa — ekstremum yo‘q. Juft darajadagi ko‘paytuvchi ishorasini o‘zgartirmaydi.`],
      ask: [R`Дана производная. Что в точке $x_0$?`, R`The derivative is given. What is at $x_0$?`, R`Hosila berilgan. $x_0$ da nima bor?`],
      gen(r, lv) {
        const a = r.int(-3, 3);
        const b = r.not(() => r.int(-4, 4), a);
        const [m, n] = [lv === 1 ? 1 : r.int(1, 3), lv === 3 ? r.int(1, 2) : 1];
        const k = r.sgn() * r.int(1, 3);
        const D = (x) => k * (x - a) ** m * (x - b) ** n;
        const [l, w] = [Math.sign(D(a - 0.01)), Math.sign(D(a + 0.01))];
        const key = l > 0 && w < 0 ? 'max' : l < 0 && w > 0 ? 'min' : 'none';
        const s = (k === 1 ? '' : k === -1 ? '-' : k + '*') + fac(a, m) + '*' + fac(b, n);
        const sg = (v) => (v > 0 ? '+' : '-');
        return Object.assign(kind3(key), { tex: "f'(x) = " + tx(s) + R`,\quad x_0 = ` + a, steps: [[`Чуть левее $x_0$ знак производной «${sg(l).replace('-', '−')}», чуть правее — «${sg(w).replace('-', '−')}».`, `Just to the left of $x_0$ the sign of the derivative is “${sg(l).replace('-', '−')}”, just to the right it is “${sg(w).replace('-', '−')}”.`, `$x_0$ dan sal chapda hosila ishorasi «${sg(l).replace('-', '−')}», sal o‘ngda — «${sg(w).replace('-', '−')}».`], m % 2 ? [`Множитель $${tx(fac(a, m))}$ стоит в нечётной степени, поэтому меняет знак.`, `The factor $${tx(fac(a, m))}$ has an odd power, so it changes its sign.`, `$${tx(fac(a, m))}$ ko‘paytuvchi toq darajada, shuning uchun ishorasini almashtiradi.`] : [`Множитель $${tx(fac(a, m))}$ стоит в чётной степени и знака не меняет.`, `The factor $${tx(fac(a, m))}$ has an even power and keeps its sign.`, `$${tx(fac(a, m))}$ ko‘paytuvchi juft darajada va ishorasini almashtirmaydi.`]], chk: { how: 'deriv', d: s, x: a } });
      },
    },
    {
      id: 'kink', n: ['Излом', 'A corner', 'Sinish'],
      r: ['Там, где производной нет, сравните наклоны слева и справа. Слева вниз, справа вверх — минимум; слева вверх, справа вниз — максимум; в одну сторону — экстремума нет.', 'Where there is no derivative, compare the slopes on the left and on the right. Down then up is a minimum, up then down a maximum, the same direction means no extremum.', 'Hosila yo‘q joyda chapdagi va o‘ngdagi qiyaliklarni solishtiring. Chapda pastga, o‘ngda yuqoriga — minimum; chapda yuqoriga, o‘ngda pastga — maksimum; bir tomonga — ekstremum yo‘q.'],
      ask: [R`Что в точке излома $x_0$?`, R`What is at the corner $x_0$?`, R`$x_0$ sinish nuqtasida nima bor?`],
      gen(r, lv) {
        const a = r.int(-3, 3);
        const k = r.sgn() * r.int(1, 4);
        const m = lv === 1 ? 0 : r.not(() => r.nz(6), k, -k);
        const x = a ? 'x' + plus(-a) : 'x';
        const s = (k === 1 ? '' : k === -1 ? '-' : k + '*') + 'abs(' + x + ')' + (m ? (m > 0 ? '+' : '-') + kx(Math.abs(m)) : '');
        const [l, w] = [m - k, m + k];
        const key = l > 0 && w < 0 ? 'max' : l < 0 && w > 0 ? 'min' : 'none';
        return Object.assign(kind3(key), { tex: f$(s) + R`,\quad x_0 = ` + a, steps: [[`Слева $|${tx(x)}| = ${a ? `-(${tx(x)})` : '-x'}$, наклон $${l}$.`, `On the left $|${tx(x)}| = ${a ? `-(${tx(x)})` : '-x'}$, the slope is $${l}$.`, `Chapda $|${tx(x)}| = ${a ? `-(${tx(x)})` : '-x'}$, qiyalik $${l}$.`], [`Справа $|${tx(x)}| = ${tx(x)}$, наклон $${w}$.`, `On the right $|${tx(x)}| = ${tx(x)}$, the slope is $${w}$.`, `O‘ngda $|${tx(x)}| = ${tx(x)}$, qiyalik $${w}$.`]], chk: { how: 'type', f: s, x: a } });
      },
    },
    {
      id: 'second', n: ['Вторая производная', 'The second derivative', 'Ikkinchi hosila'],
      r: [R`Если $f'(x_0) = 0$ и $f''(x_0) > 0$, график выгнут чашей — минимум. Если $f''(x_0) < 0$ — максимум. Если $f''(x_0) = 0$, признак ничего не говорит.`, R`If $f'(x_0) = 0$ and $f''(x_0) > 0$, the graph is a cup: a minimum. If $f''(x_0) < 0$, a maximum. If $f''(x_0) = 0$, the test says nothing.`, R`$f'(x_0) = 0$ va $f''(x_0) > 0$ bo‘lsa, grafik kosa — minimum. $f''(x_0) < 0$ bo‘lsa — maksimum. $f''(x_0) = 0$ bo‘lsa, alomat hech narsa demaydi.`],
      ask: [R`Что говорит вторая производная о точке $x_0$?`, R`What does the second derivative say about $x_0$?`, R`Ikkinchi hosila $x_0$ haqida nima deydi?`],
      gen(r, lv) {
        const opts = ['max', 'min', 'silent'];
        if (lv < 3 || r.f() < 0.35) {
          const q = cubic(r);
          const lo = r.f() < 0.5;
          const x = lo ? q.a : q.b;
          const c = 6 * q.c * x - 3 * (q.a + q.b) * q.c;
          const dd = poly([-3 * (q.a + q.b) * q.c, 6 * q.c]);
          return Object.assign(choose(opts, c > 0 ? 'min' : 'max'), { tex: f$(q.src) + R`,\quad x_0 = ` + x, steps: [`$f''(x) = ${tx(dd)}$`, `$f''(${x}) = ${c}$`], chk: { how: 'dd', f: q.src, x } });
        }
        const a = r.nz(3);
        const n = r.int(3, 5);
        const s = r.pick(['', '-']) + fac(a, n) + plus(r.nz(5));
        return Object.assign(choose(opts, 'silent'), { tex: f$(s) + R`,\quad x_0 = ` + a, steps: [[`Во второй производной остаётся множитель $${tx(fac(a, n - 2))}$, поэтому $f''(${a}) = 0$.`, `The factor $${tx(fac(a, n - 2))}$ remains in the second derivative, so $f''(${a}) = 0$.`, `Ikkinchi hosilada $${tx(fac(a, n - 2))}$ ko‘paytuvchi qoladi, shuning uchun $f''(${a}) = 0$.`]], chk: { how: 'dd', f: s, x: a } });
      },
    },
    {
      id: 'high', n: ['Когда признак молчит', 'When the test is silent', 'Alomat jim bo‘lganda'],
      r: [R`Берите производные дальше, пока одна не окажется отличной от нуля. Её номер $n$ чётный — экстремум: при плюсе минимум, при минусе максимум. Номер нечётный — экстремума нет.`, R`Keep differentiating until some derivative is not zero. If its number $n$ is even, it is an extremum: a minimum for plus, a maximum for minus. If the number is odd, there is no extremum.`, R`Hosilalarni bittasi noldan farqli bo‘lguncha oling. Uning $n$ raqami juft bo‘lsa — ekstremum: plyusda minimum, minusda maksimum. Raqam toq bo‘lsa — ekstremum yo‘q.`],
      ask: [R`Что в точке $x_0$?`, R`What is at $x_0$?`, R`$x_0$ da nima bor?`],
      gen(r, lv) {
        const a = lv === 1 ? 0 : r.int(-3, 3);
        const n = r.int(3, 6);
        const k = r.sgn() * r.int(1, 4);
        const s = (k === 1 ? '' : k === -1 ? '-' : k + '*') + fac(a, n) + (lv > 1 ? plus(r.nz(6)) : '');
        const key = n % 2 ? 'none' : k > 0 ? 'min' : 'max';
        let c = k;
        for (let i = 2; i <= n; i++) c *= i;
        return Object.assign(kind3(key), { tex: f$(s) + R`,\quad x_0 = ` + a, steps: [`$f'(${a}) = f''(${a}) = ${n > 3 ? R`\dots = ` : ''}0,\\qquad f^{(${n})}(${a}) = ${c}$`, n % 2 ? [`Номер $${n}$ нечётный: график проходит насквозь.`, `The number $${n}$ is odd: the graph passes through.`, `$${n}$ raqam toq: grafik kesib o‘tadi.`] : [`Номер $${n}$ чётный, а знак — ${c > 0 ? 'плюс' : 'минус'}.`, `The number $${n}$ is even and the sign is ${c > 0 ? 'plus' : 'minus'}.`, `$${n}$ raqam juft, ishora esa ${c > 0 ? 'plyus' : 'minus'}.`]], chk: { how: 'type', f: s, x: a } });
      },
    },
    {
      id: 'seg', n: ['Рекорды на отрезке', 'Records on a segment', 'Kesmadagi rekordlar'],
      r: ['Сравните значения во внутренних критических точках и на обоих концах. Критические точки вне отрезка не участвуют.', 'Compare the values at the interior critical points and at both ends. Critical points outside the segment do not take part.', 'Ichki kritik nuqtalardagi va ikkala uchdagi qiymatlarni solishtiring. Kesmadan tashqaridagi kritik nuqtalar qatnashmaydi.'],
      ask: ['Найдите наибольшее значение на отрезке.', 'Find the greatest value on the segment.', 'Kesmadagi eng katta qiymatni toping.'],
      gen(r, lv) {
        const big = r.f() < 0.5;
        const sg = big ? 1 : -1;
        let [F, s, crit, lo, hi] = [];
        if (lv < 3) {
          const [a, c, k] = [r.nz(3), r.int(-5, 5), r.sgn()];
          s = poly([c, -2 * k * a, k]);
          F = (x) => k * x * x - 2 * k * a * x + c;
          crit = [a];
          lo = lv === 1 ? a - r.int(1, 3) : a + r.int(-3, 1);
          hi = lo + r.int(3, 5);
        } else { const q = cubic(r); [F, s, crit] = [q.F, q.src, [q.a, q.b]]; lo = q.a - r.int(0, 1); hi = r.pick([q.b - 1, q.b + 1]); }
        const cand = [lo, ...crit.filter((x) => x > lo && x < hi), hi];
        const v = sg * Math.max(...cand.map((x) => sg * F(x)));
        const at = cand.find((x) => F(x) === v);
        const out = crit.filter((x) => x < lo || x > hi);
        return { type: 'num', tex: inSet(s, '[' + lo + '; ' + hi + ']'), v, ask: big ? ['Найдите наибольшее значение на отрезке.', 'Find the greatest value on the segment.', 'Kesmadagi eng katta qiymatni toping.'] : ['Найдите наименьшее значение на отрезке.', 'Find the smallest value on the segment.', 'Kesmadagi eng kichik qiymatni toping.'],
          steps: [out.length ? [`Критическая точка $x = ${out.join(R`,\ x = `)}$ лежит вне отрезка и не участвует.`, `The critical point $x = ${out.join(R`,\ x = `)}$ lies outside the segment and does not take part.`, `$x = ${out.join(R`,\ x = `)}$ kritik nuqta kesmadan tashqarida va qatnashmaydi.`] : [`Критические точки внутри отрезка: $x = ${cand.slice(1, -1).join(R`,\ x = `)}$.`, `The critical points inside the segment: $x = ${cand.slice(1, -1).join(R`,\ x = `)}$.`, `Kesma ichidagi kritik nuqtalar: $x = ${cand.slice(1, -1).join(R`,\ x = `)}$.`]].filter(() => out.length || cand.length > 2).concat('$' + cand.map((x) => `f(${x}) = ${F(x)}`).join(R`,\qquad `) + '$'),
          wrongs: [...new Map(cand.concat(out).filter((x) => F(x) !== v).map((x) => [F(x), x]))].map(([y, x]) => [y, out.includes(x) ? [`Это значение в точке $x = ${x}$, а она вне отрезка.`, `This is the value at $x = ${x}$, which lies outside the segment.`, `Bu $x = ${x}$ nuqtadagi qiymat, u esa kesmadan tashqarida.`] : [`Это $f(${x})$. Среди кандидатов есть значение ${big ? 'больше' : 'меньше'}.`, `This is $f(${x})$. One of the candidates gives a ${big ? 'greater' : 'smaller'} value.`, `Bu $f(${x})$. Nomzodlar orasida bundan ${big ? 'kattarog‘i' : 'kichikrog‘i'} bor.`]]).concat(at === v || cand.concat(out).some((x) => F(x) === at) ? [] : [[at, ['Это точка, а спрашивают значение функции в ней.', 'This is the point; the question is about the value of the function there.', 'Bu nuqta, savol esa undagi funksiya qiymati haqida.']]]),
          chk: { how: 'value', f: s, a: lo, b: hi, s: sg } };
      },
    },
    {
      id: 'att', n: ['Достигается ли', 'Is it attained', 'Erishiladimi'],
      r: ['Наибольшее значение есть, только если функция принимает его в какой-то точке множества. Если к числу можно лишь приближаться — у открытого конца или на бесконечности, — это граница, а не наибольшее значение.', 'A greatest value exists only if the function takes it at some point of the set. If you can only approach a number, near an open end or at infinity, it is a bound and not the greatest value.', 'Eng katta qiymat faqat funksiya uni to‘plamning biror nuqtasida qabul qilsa mavjud. Songa faqat yaqinlashish mumkin bo‘lsa — ochiq uchida yoki cheksizlikda, — bu chegara, eng katta qiymat emas.'],
      ask: ['Есть ли у функции наибольшее значение на этом множестве?', 'Does the function have a greatest value on this set?', 'Funksiyaning bu to‘plamda eng katta qiymati bormi?'],
      gen(r) {
        const key = r.pick(['in', 'end', 'sup', 'inf']);
        const a = r.nz(3);
        const k = r.int(1, 3);
        const [f, set] = {
          in: () => r.pick([[poly([r.int(0, 4), 2 * a, -1]), `(${a - k}; ${a + k})`], [k + '/(x^2+' + r.int(1, 4) + ')', '(-inf; inf)'], ['x*exp(-x)', '[0; inf)']]),
          end: () => r.pick([['x^2', `(${-k}; ${k + 1}]`], [k + '/x', `[${k}; inf)`], [kx(k) + plus(a), `(${a}; ${a + 3}]`]]),
          sup: () => r.pick([['x^2', `(${-k}; ${k + 1})`], ['x^2/(x^2+' + k + ')', '(-inf; inf)'], [kx(k) + plus(a), `[${a}; ${a + 3})`], [k + '-exp(-x)', '[0; inf)']]),
          inf: () => r.pick([[k + '/x', `(0; ${k}]`], [poly([a, 0, k]), '[0; inf)'], [k + '/(x' + plus(-a) + ')^2', `(${a}; ${a + 2}]`], ['-ln(x)', `(0; ${k + 1}]`]]),
        }[key]();
        const why = {
          in: ['Внутри есть вершина, и выше неё ничего нет.', 'There is a peak inside and nothing is higher.', 'Ichkarida cho‘qqi bor va undan baland nuqta yo‘q.'],
          end: ['Самое большое значение стоит на конце, и этот конец входит в множество.', 'The greatest value is at an end, and this end belongs to the set.', 'Eng katta qiymat uchida va bu uchi to‘plamga kiradi.'],
          sup: ['Значения подходят к границе сколь угодно близко, но сама граница не достигается: конец не входит или лежит на бесконечности.', 'The values come as close to the bound as you like, but the bound is never reached: the end is excluded or lies at infinity.', 'Qiymatlar chegaraga istalgancha yaqinlashadi, lekin unga yetmaydi: uchi kirmaydi yoki cheksizlikda.'],
          inf: ['Значения растут без предела, поэтому нет даже верхней границы.', 'The values grow without bound, so there is not even an upper bound.', 'Qiymatlar cheksiz o‘sadi, shuning uchun yuqori chegara ham yo‘q.'],
        }[key];
        return Object.assign(choose(['in', 'end', 'sup', 'inf'], key, AT), { tex: inSet(f, set), steps: [why], chk: { how: 'sup', f, set } });
      },
    },
    {
      id: 'par', n: ['Подобрать параметр', 'Find the parameter', 'Parametrni topish'],
      r: [R`В точке экстремума гладкой функции $f'(x_0) = 0$. Найдите производную с буквой, подставьте точку и решите уравнение на букву.`, R`At an extremum of a smooth function $f'(x_0) = 0$. Differentiate with the letter, substitute the point and solve the equation for the letter.`, R`Silliq funksiyaning ekstremum nuqtasida $f'(x_0) = 0$. Harfli hosilani toping, nuqtani qo‘ying va harfga nisbatan tenglamani yeching.`],
      ask: [R`При каком $a$ у функции экстремум в точке $x_0$?`, R`For which $a$ does the function have an extremum at $x_0$?`, R`Qaysi $a$ da funksiya $x_0$ nuqtada ekstremumga ega?`],
      gen(r, lv) {
        const x = r.nz(5);
        const c0 = r.nz(6);
        const V = [
          () => ({ s: 'x^2+a*x' + plus(c0), d: '2x+a', v: -2 * x, sub: 2 * x + ' + a = 0' }),
          () => ({ s: 'x^3+a*x' + plus(c0), d: '3x^2+a', v: -3 * x * x, sub: 3 * x * x + ' + a = 0' }),
          () => { const k = r.int(1, 3) * 2 * Math.abs(x) * r.sgn(); return { s: 'a*x^2' + (k > 0 ? '+' : '-') + kx(Math.abs(k)), d: '2a*x' + plus(k), v: -k / (2 * x), sub: 2 * x + 'a' + plus(k) + ' = 0' }; },
          () => { const t = 2 * r.nz(3); return { s: 'x^3+a*x^2' + plus(c0), d: '3x^2+2a*x', v: (-3 * t) / 2, sub: 3 * t * t + plus(2 * t) + 'a = 0', x: t }; },
          () => { const c = Math.abs(x); return { s: 'x+a/x', d: '1-a/x^2', v: c * c, sub: R`1 - \frac{a}{` + c * c + '} = 0', x: c }; },
        ];
        const q = V[lv === 1 ? 0 : r.int(0, lv === 2 ? 2 : 4)]();
        const x0 = q.x || x;
        const T = (z) => MC.expr.toTeX(MC.expr.compile(z, ['x', 'a']).ast, '.');
        return { type: 'num', tex: 'f(x) = ' + T(q.s) + R`,\quad x_0 = ` + x0, v: q.v, steps: [`$f'(x) = ${T(q.d)}$`, `$${q.sub}$`], wrongs: [], chk: { how: 'zero', f: q.s.replace(/a/g, '(' + q.v + ')'), x: x0 } };
      },
    },
    {
      id: 'opt', n: ['Задача на оптимизацию', 'An optimisation problem', 'Optimallashtirish masalasi'],
      r: ['Запишите то, что нужно сделать наибольшим или наименьшим, выразите через одну переменную, найдите нуль производной и проверьте область.', 'Write down what has to be greatest or smallest, express it through one variable, find the zero of the derivative and check the domain.', 'Eng katta yoki eng kichik qilinadigan narsani yozing, bitta o‘zgaruvchi orqali ifodalang, hosila nolini toping va sohani tekshiring.'],
      ask: ['Решите задачу.', 'Solve the problem.', 'Masalani yeching.'],
      gen(r, lv) {
        const k = r.int(2, 9);
        const V = [
          () => ({ v: k * k, q: `x(${2 * k}-x)`, d: `${2 * k}-2x`, x: k, f: `x*(${2 * k}-x)`, a: 0, b: 2 * k, s: 1, ask: [`Сумма двух положительных чисел равна ${2 * k}. Каким может быть их наибольшее произведение?`, `The sum of two positive numbers is ${2 * k}. What is their greatest possible product?`, `Ikki musbat son yig‘indisi ${2 * k} ga teng. Ularning eng katta ko‘paytmasi nechaga teng?`] }),
          () => ({ v: 2 * k, q: R`x + \frac{` + k * k + '}{x}', d: R`1 - \frac{` + k * k + '}{x^2}', x: k, f: `x+${k * k}/x`, a: 0.05, b: 20 * k, s: -1, ask: [`Произведение двух положительных чисел равно ${k * k}. Какой может быть их наименьшая сумма?`, `The product of two positive numbers is ${k * k}. What is their smallest possible sum?`, `Ikki musbat son ko‘paytmasi ${k * k} ga teng. Ularning eng kichik yig‘indisi nechaga teng?`] }),
          () => ({ v: 2 * k * k, q: `x^2+(${2 * k}-x)^2`, d: `4x-${4 * k}`, x: k, f: `x^2+(${2 * k}-x)^2`, a: 0, b: 2 * k, s: -1, ask: [`Сумма двух чисел равна ${2 * k}. Какой может быть наименьшая сумма их квадратов?`, `The sum of two numbers is ${2 * k}. What is the smallest possible sum of their squares?`, `Ikki son yig‘indisi ${2 * k} ga teng. Ular kvadratlarining eng kichik yig‘indisi nechaga teng?`] }),
          () => { const c = r.int(1, 9); const N = c + 2 * k; return { v: k * k, q: `(x-${c})(${N}-x)`, d: `${N + c}-2x`, x: c + k, f: `(x-${c})*(${N}-x)`, a: c, b: N, s: 1, ask: [`Товар обходится в ${c} за штуку. По цене $x$ покупают $${N} - x$ штук. Какой может быть наибольшая прибыль?`, `An item costs ${c} to make. At the price $x$ people buy $${N} - x$ items. What is the greatest possible profit?`, `Mahsulotning bir donasi ${c} ga tushadi. $x$ narxda $${N} - x$ dona sotib olinadi. Eng katta foyda qancha?`] }; },
          () => ({ v: 2 * k * k, q: `x(${4 * k}-2x)`, d: `${4 * k}-4x`, x: k, f: `x*(${4 * k}-2x)`, a: 0, b: 2 * k, s: 1, ask: [`Забором длиной ${4 * k} м огораживают прямоугольный участок у стены: вдоль стены забор не нужен. Какой может быть наибольшая площадь, м²?`, `A fence ${4 * k} m long encloses a rectangular plot next to a wall; no fence is needed along the wall. What is the greatest possible area, m²?`, `Uzunligi ${4 * k} m to‘siq bilan devor yonidagi to‘g‘ri to‘rtburchak yer o‘raladi: devor bo‘ylab to‘siq kerak emas. Eng katta yuza necha m² bo‘ladi?`] }),
        ];
        const q = V[lv === 1 ? r.int(0, 2) : r.int(1, 4)]();
        return { type: 'num', ask: q.ask, tex: null, id: q.f, v: q.v, steps: [`$Q(x) = ${q.q}$`, `$Q'(x) = ${q.d} = 0,\\qquad x = ${q.x}$`, `$Q(${q.x}) = ${q.v}$`], wrongs: q.x === q.v ? [] : [[q.x, ['Это лучшая точка $x$, а спрашивают само значение.', 'This is the best $x$; the question is about the value itself.', 'Bu eng yaxshi $x$, savol esa qiymatning o‘zi haqida.']]], chk: { how: 'value', f: q.f, a: q.a, b: q.b, s: q.s } };
      },
    },
    {
      id: 'hess', n: ['Две переменные: седло или дно', 'Two variables: saddle or bottom', 'Ikki o‘zgaruvchi: egar yoki tub'],
      r: [R`В критической точке считают $D = f_{xx}f_{yy} - f_{xy}^2$. При $D < 0$ — седло. При $D > 0$ смотрят на $f_{xx}$: плюс — минимум, минус — максимум. При $D = 0$ признак молчит.`, R`At a critical point compute $D = f_{xx}f_{yy} - f_{xy}^2$. $D < 0$ is a saddle. For $D > 0$ look at $f_{xx}$: plus is a minimum, minus a maximum. For $D = 0$ the test is silent.`, R`Kritik nuqtada $D = f_{xx}f_{yy} - f_{xy}^2$ hisoblanadi. $D < 0$ — egar. $D > 0$ bo‘lsa $f_{xx}$ ga qaraladi: plyus — minimum, minus — maksimum. $D = 0$ bo‘lsa alomat jim.`],
      ask: ['Критическая точка. Каков её тип?', 'A critical point. What is its type?', 'Kritik nuqta. Uning turi qanday?'],
      gen(r, lv) {
        const keys = ['max', 'min', 'saddle', 'silent'];
        const want = r.pick(keys);
        let [A, B, C] = [0, 0, 0];
        for (let i = 0; i < 500; i++) {
          [A, B, C] = [2 * r.nz(3), r.int(lv === 1 ? 0 : -5, lv === 1 ? 0 : 5), 2 * r.nz(3)];
          if (want === 'silent') { const t = r.nz(2); [A, B, C] = [2 * r.pick([1, 2, -1]), 0, 0]; B = A * t; C = A * t * t; }
          const D = A * C - B * B;
          if ((D < 0 ? 'saddle' : D === 0 ? 'silent' : A > 0 ? 'min' : 'max') === want) break;
        }
        const D = A * C - B * B;
        const t = (v, m) => (v === 0 ? '' : (v > 0 ? '+' : '-') + (Math.abs(v) === 1 ? '' : Math.abs(v)) + m);
        const f = (t(A / 2, 'x^2') + t(B, 'x*y') + t(C / 2, 'y^2')).replace(/^\+/, '');
        const given = lv < 3 ? 'f_{xx} = ' + A + R`,\quad f_{xy} = ` + B + R`,\quad f_{yy} = ` + C : 'f(x, y) = ' + MC.expr.toTeX(MC.expr.compile(f, ['x', 'y']).ast, '.') + R`,\quad x = y = 0`;
        return Object.assign(choose(keys, want), { tex: given, steps: (lv < 3 ? [] : [`$f_{xx} = ${A},\\qquad f_{xy} = ${B},\\qquad f_{yy} = ${C}$`]).concat(`$D = ${A < 0 ? '(' + A + ')' : A} \\cdot ${C < 0 ? '(' + C + ')' : C} - ${B < 0 ? '(' + B + ')' : B}^2 = ${D}$`, [D > 0 ? [`$D > 0$ и $f_{xx} ${A > 0 ? '>' : '<'} 0$.`, `$D > 0$ and $f_{xx} ${A > 0 ? '>' : '<'} 0$.`, `$D > 0$ va $f_{xx} ${A > 0 ? '>' : '<'} 0$.`] : D < 0 ? [`$D < 0$: в одну сторону вверх, в другую вниз.`, `$D < 0$: up in one direction and down in another.`, `$D < 0$: bir tomonga yuqoriga, boshqa tomonga pastga.`] : ['Определитель равен нулю: нужны другие соображения.', 'The determinant is zero: other arguments are needed.', 'Determinant nolga teng: boshqa mulohaza kerak.']]), chk: { how: 'form', f, lv } });
      },
    },
    {
      id: 'lam', n: ['Экстремум с условием', 'An extremum with a constraint', 'Shartli ekstremum'],
      r: [R`В лучшей точке линии $g = c$ градиенты параллельны: $\nabla f = \lambda \nabla g$. Из двух равенств выразите связь $x$ и $y$ и подставьте в условие.`, R`At the best point of the line $g = c$ the gradients are parallel: $\nabla f = \lambda \nabla g$. Get the relation between $x$ and $y$ from the two equalities and substitute it into the constraint.`, R`$g = c$ chiziqning eng yaxshi nuqtasida gradiyentlar parallel: $\nabla f = \lambda \nabla g$. Ikki tenglikdan $x$ va $y$ bog‘lanishini toping va shartga qo‘ying.`],
      ask: ['Найдите наибольшее значение.', 'Find the greatest value.', 'Eng katta qiymatni toping.'],
      gen(r, lv) {
        const V = [
          () => { const [a, b, m] = [r.int(1, 4), r.int(1, 4), r.int(1, 3)]; const [x, y] = [b * m, a * m]; return { f: 'x*y', g: kx(a) + '+' + kx(b, 'y'), c: 2 * a * b * m, v: x * y, s: 1, st: [`$y = ${a === 1 ? '' : a}\\lambda,\\qquad x = ${b === 1 ? '' : b}\\lambda$`, `$x = ${x},\\qquad y = ${y},\\qquad \\lambda = ${m}$`], pt: x, par: (t) => [t, (2 * a * b * m - a * t) / b] }; },
          () => { const k = r.int(1, 7); return { f: 'x*y', g: 'x+y', c: 2 * k, v: k * k, s: 1, st: [R`$y = \lambda,\qquad x = \lambda$`, `$x = y = ${k}$`], pt: k, par: (t) => [t, 2 * k - t] }; },
          () => { const [p, q, h] = r.pick([[3, 4, 5], [4, 3, 5], [6, 8, 10], [5, 12, 13]]); const m = r.int(1, 5); return { f: kx(p) + '+' + kx(q, 'y'), g: 'x^2+y^2', c: m * m, v: h * m, s: 1, st: [`$${p} = 2\\lambda x,\\qquad ${q} = 2\\lambda y$`, [`Точка лежит в направлении $(${p};\\ ${q})$ на расстоянии $${m}$ от начала.`, `The point lies in the direction $(${p},\\ ${q})$ at the distance $${m}$ from the origin.`, `Nuqta $(${p};\\ ${q})$ yo‘nalishida, boshlang‘ich nuqtadan $${m}$ masofada.`], `$${h} \\cdot ${m} = ${h * m}$`], par: (t) => [m * Math.cos(t), m * Math.sin(t)] }; },
          () => { const k = r.int(1, 9); return { f: 'x^2+y^2', g: 'x+y', c: 2 * k, v: 2 * k * k, s: -1, st: [R`$2x = \lambda,\qquad 2y = \lambda$`, `$x = y = ${k}$`], pt: k, par: (t) => [t, 2 * k - t] }; },
        ];
        const q = V[lv === 1 ? r.int(0, 1) : r.pick([0, 2, 2, 3])]();
        const T = (z) => MC.expr.toTeX(MC.expr.compile(z, ['x', 'y']).ast, '.');
        return { type: 'num', tex: 'f = ' + T(q.f) + R`,\quad ` + T(q.g) + ' = ' + q.c, v: q.v, ask: q.s > 0 ? ['Найдите наибольшее значение $f$ при этом условии.', 'Find the greatest value of $f$ under this constraint.', 'Bu shartda $f$ ning eng katta qiymatini toping.'] : ['Найдите наименьшее значение $f$ при этом условии.', 'Find the smallest value of $f$ under this constraint.', 'Bu shartda $f$ ning eng kichik qiymatini toping.'],
          steps: q.st, wrongs: q.pt && q.pt !== q.v ? [[q.pt, ['Это координата точки, а спрашивают значение функции.', 'This is a coordinate of the point; the question is about the value of the function.', 'Bu nuqta koordinatasi, savol esa funksiya qiymati haqida.']]] : [], chk: { how: 'line', f: q.f, par: q.par, s: q.s } };
      },
    },
  ];
  const DATA = {
    kind: 'ext', skills: SKILLS,
    t: { nav: ['Навыки', 'Skills', 'Ko‘nikmalar'], mixR: ['Все навыки подряд и без названий: сначала узнайте, что здесь нужно сделать. Так и бывает в настоящей задаче.', 'All the skills in a row and without names: first recognise what has to be done. That is how it is in a real problem.', 'Barcha ko‘nikmalar ketma-ket va nomsiz: avval nima qilish kerakligini aniqlang. Haqiqiy masalada ham shunday bo‘ladi.'], solve: ['К задачам тренажёра', 'To the problems', 'Trenajyor masalalariga'] },
  };
  function autoMount() {
    const host = root.document && root.document.getElementById('ex-skills');
    if (!host || host.dataset.on) return;
    host.dataset.on = '1';
    MC.limitDrill.mount(host, DATA, MC.lang || 'ru');
  }
  if (root.document && MC.bus) MC.bus.on('pageready', autoMount);
  MC.extSkills = { DATA, SKILLS, cubic, graph, autoMount };
})(typeof window !== 'undefined' ? window : globalThis);
