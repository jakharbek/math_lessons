/* =====================================================================================
 * Тренажёр «Экстремумы»: рисунок к задаче (MC.extViews).
 *
 *   netSvg(p, t, key, {lang, known, view, u, j, at}) — состояние решения на шаге key; u ∈ [0; 1] — ползунок вида (точка на графике,
 *       размер окна, увеличение, направление разреза), j — какая из найденных точек рассматривается, at — точка на карте.
 *       known(key) — решён ли шаг: то, что ещё не найдено, на рисунке не показано, а в таблице стоит «?».
 *   mount(host, p, {lang, mode, reveal, ask}) — рисунок с видами, ползунком и проходом по шагам.
 * Виды одной переменной: «График», «f и f′» (друг под другом), «Соседи» (окно вокруг точки: локальный или глобальный),
 * «Микроскоп» (излом остаётся изломом), «Изгиб» (f и f″), «Связь» (величина Q на плоскости x, y), «Таблица»; двух переменных —
 * «Карта» с линиями уровня и градиентом, «Разрез» через точку, «Вдоль линии» (условный экстремум становится обычным).
 * Цвета: оранжевый — рост и максимум, синий — спад и минимум, бирюзовый — глобальный экстремум и условие.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const E = MC.extremum;
  const N = MC.extEngine;
  const X = MC.expr;
  const C = MC.limitChart;
  const P = MC.extMap;
  const { ix, split, LG } = MC.extTexts;
  const H = (...a) => MC.h(...a);
  const G = () => MC.extTrainer._pure;
  const R = String.raw;
  const TXT = split({
    kicker: ['Рисунок', 'Figure', 'Rasm'], title: ['Где поворачивает функция', 'Where the function turns', 'Funksiya qayerda buriladi'], step: ['Шаг задачи', 'Step of the problem', 'Masala qadami'], view: ['Вид рисунка', 'View of the figure', 'Rasm ko‘rinishi'], pick: ['Какая точка', 'Which point', 'Qaysi nuqta'],
    prev: ['Предыдущий шаг', 'Previous step', 'Oldingi qadam'], next: ['Следующий шаг', 'Next step', 'Keyingi qadam'], start: ['Показать все шаги', 'Show all steps', 'Barcha qadamlarni ko‘rsatish'], pause: ['Пауза', 'Pause', 'Pauza'],
    plot: ['График', 'Graph', 'Grafik'], signs: ['f и f′', 'f and f′', 'f va f′'], near: ['Соседи', 'Neighbours', 'Qo‘shnilar'], zoom: ['Микроскоп', 'Microscope', 'Mikroskop'], curv: ['Изгиб', 'Bend', 'Egilish'], link: ['Связь', 'Link', 'Bog‘lanish'], table: ['Таблица', 'Table', 'Jadval'], map: ['Карта', 'Map', 'Xarita'], cut: ['Разрез', 'Slice', 'Kesim'], walk: ['Вдоль линии', 'Along the line', 'Chiziq bo‘ylab'],
    sX: ['Точка на графике', 'Point on the graph', 'Grafikdagi nuqta'], sR: ['Размер окна', 'Size of the window', 'Oyna o‘lchami'], sZ: ['Увеличение', 'Magnification', 'Kattalashtirish'], sA: ['Направление разреза', 'Direction of the slice', 'Kesim yo‘nalishi'], sM: ['Точка на карте', 'Point on the map', 'Xaritadagi nuqta'], sL: ['Точка на линии', 'Point on the line', 'Chiziqdagi nuqta'],
    up: ['растёт', 'increases', 'o‘sadi'], dn: ['убывает', 'decreases', 'kamayadi'], max: ['максимум', 'maximum', 'maksimum'], min: ['минимум', 'minimum', 'minimum'], none: ['не экстремум', 'not an extremum', 'ekstremum emas'], saddle: ['седло', 'saddle', 'egar'], glob: ['глобальный', 'global', 'global'], crit: ['критическая точка', 'critical point', 'kritik nuqta'], tan: ['касательная', 'tangent', 'urinma'], cur: ['точка, которую двигаете', 'the point you move', 'siz siljitayotgan nuqta'],
    cup: ['чаша, f″ > 0', 'a cup, f″ > 0', 'kosa, f″ > 0'], hill: ['горка, f″ < 0', 'a hill, f″ < 0', 'tepalik, f″ < 0'], higher: ['выше', 'higher', 'balandroq'], lower: ['ниже', 'lower', 'pastroq'], con: ['условие', 'the constraint', 'shart'], gf: ['∇f — куда растёт f', '∇f: where f grows', '∇f — f qayerga o‘sadi'], gg: ['∇g — поперёк линии', '∇g: across the line', '∇g — chiziqqa ko‘ndalang'], upP: ['подъём', 'the way up', 'ko‘tarilish'], dnP: ['спуск', 'the way down', 'tushish'],
    cPlot: ['Ведите точку по графику. До максимума он поднимается, после — опускается; в минимуме наоборот.', 'Move the point along the graph. It climbs before a maximum and goes down after it; at a minimum it is the other way round.', 'Nuqtani grafik bo‘ylab yuriting. Maksimumgacha u ko‘tariladi, keyin tushadi; minimumda aksincha.'],
    cEnds: ['Концы участвуют только в споре за глобальный экстремум: локальным конец не считаем.', 'The ends take part only in the global contest: an end is not counted as a local extremum.', 'Uchlar faqat global ekstremum bahsida qatnashadi: uchni lokal ekstremum hisoblamaymiz.'],
    cSigns: ['Внизу — производная. Где она выше нуля, график сверху растёт, где ниже — убывает. Экстремум стоит там, где она меняет знак.', 'Below is the derivative. Where it is above zero, the upper graph increases; where it is below, it decreases. An extremum is where it changes its sign.', 'Pastda — hosila. U noldan yuqori joyda yuqoridagi grafik o‘sadi, past joyda kamayadi. Ekstremum hosila ishorasini almashtirgan joyda turadi.'],
    cNear: ['Локальный экстремум сравнивают только с соседями: достаточно одного окна, пусть и крошечного. Глобальный выдерживает любое окно.', 'A local extremum is compared only with its neighbours: one window is enough, however tiny. A global one withstands any window.', 'Lokal ekstremum faqat qo‘shnilari bilan solishtiriladi: bitta, juda kichik bo‘lsa ham, oyna yetarli. Global esa har qanday oynaga bardosh beradi.'],
    cZoom: ['Обе оси растянуты одинаково. Гладкая вершина под микроскопом становится горизонтальной прямой, угол остаётся углом, остриё — остриём.', 'Both axes are stretched equally. Under the microscope a smooth top becomes a horizontal line, a corner stays a corner and a cusp stays a cusp.', 'Ikkala o‘q bir xil cho‘zilgan. Silliq uch mikroskopda gorizontal chiziqqa aylanadi, burchak burchakligicha, o‘tkir uch o‘tkirligicha qoladi.'],
    cCurv: ['Внизу — вторая производная. Где она положительна, график выгнут чашей, где отрицательна — горкой. Критическая точка в чаше — минимум, на горке — максимум.', 'Below is the second derivative. Where it is positive, the graph bends like a cup; where it is negative, like a hill. A critical point in a cup is a minimum, on a hill a maximum.', 'Pastda — ikkinchi hosila. U musbat joyda grafik kosadek, manfiy joyda tepalikdek egilgan. Kosadagi kritik nuqta — minimum, tepalikdagisi — maksimum.'],
    cLink: ['Бирюзовая линия — все пары $(x; y)$, которые разрешает условие. Цвет и линии уровня — величина $Q$. В лучшей точке линия условия касается линии уровня.', 'The teal line is all the pairs $(x, y)$ allowed by the condition. The colour and the level lines are the quantity $Q$. At the best point the line touches a level line.', 'Yashil-ko‘k chiziq — shart ruxsat bergan barcha $(x; y)$ juftliklar. Rang va sath chiziqlari — $Q$ kattalik. Eng yaxshi nuqtada shart chizig‘i sath chizig‘iga urinadi.'],
    cMap: ['Вид сверху. Нажмите на карту: стрелка — градиент, оранжевый путь — подъём, синий — спуск. У дна и вершины линии уровня — кольца, у седла — крест.', 'The view from above. Click the map: the arrow is the gradient, the orange path goes up, the blue one down. Near a bottom or a top the level lines are rings, at a saddle they cross.', 'Yuqoridan ko‘rinish. Xaritani bosing: strelka — gradiyent, to‘q sariq yo‘l — ko‘tarilish, ko‘k — tushish. Tub va cho‘qqi yaqinida sath chiziqlari halqa, egarda esa kesishadi.'],
    cCut: ['Поверхность разрезали через критическую точку. Если при любом повороте разреза точка — минимум, это минимум; если тип меняется — седло.', 'The surface is cut through the critical point. If the point is a minimum in every direction of the slice, it is a minimum; if the type changes, it is a saddle.', 'Sirt kritik nuqta orqali kesilgan. Kesim har qanday burilganda nuqta minimum bo‘lsa — bu minimum; turi o‘zgarsa — egar.'],
    cLag: ['Идти можно только по бирюзовой линии. Пока $\\nabla f$ наклонён к ней, шаг вдоль линии меняет $f$. Где $\\nabla f \\parallel \\nabla g$, менять больше нечего.', 'One may walk only along the teal line. While $\\nabla f$ is inclined to it, a step along the line changes $f$. Where $\\nabla f \\parallel \\nabla g$, there is nothing left to gain.', 'Faqat yashil-ko‘k chiziq bo‘ylab yurish mumkin. $\\nabla f$ unga og‘ma ekan, chiziq bo‘ylab qadam $f$ ni o‘zgartiradi. $\\nabla f \\parallel \\nabla g$ joyda o‘zgartiradigan narsa qolmaydi.'],
    cWalk: ['Распрямили линию условия и отложили по ней $f$. Условный экстремум стал обычным экстремумом функции одной переменной — длины пути $s$.', 'The constraint line is straightened and $f$ is plotted along it. The constrained extremum becomes an ordinary extremum of a function of one variable, the path length $s$.', 'Shart chizig‘ini to‘g‘riladik va uning bo‘ylab $f$ ni qo‘ydik. Shartli ekstremum bitta o‘zgaruvchi — $s$ yo‘l uzunligi funksiyasining oddiy ekstremumiga aylandi.'],
    cTab: ['Вопросительные знаки исчезают по мере решения.', 'The question marks disappear as you solve.', 'Yechish davomida so‘roq belgilari yo‘qoladi.'],
    wD: ['Производная появится под графиком, когда вы её найдёте.', 'The derivative will appear under the graph once you have found it.', 'Hosilani topganingizda, u grafik ostida paydo bo‘ladi.'], wDD: ['Вторая производная появится под графиком, когда вы её найдёте.', 'The second derivative will appear under the graph once you have found it.', 'Ikkinchi hosilani topganingizda, u grafik ostida paydo bo‘ladi.'],
    wP: ['Этот вид откроется, когда вы найдёте критические точки.', 'This view opens once you have found the critical points.', 'Kritik nuqtalarni topganingizda bu ko‘rinish ochiladi.'], wT: ['Этот вид откроется, когда вы назовёте экстремумы.', 'This view opens once you have named the extrema.', 'Ekstremumlarni aytganingizda bu ko‘rinish ochiladi.'],
    wA: ['График появится, когда вы найдёте буквы. Пока видны только условия.', 'The graph will appear once you have found the letters. So far only the conditions are visible.', 'Harflarni topganingizda grafik paydo bo‘ladi. Hozircha faqat shartlar ko‘rinadi.'], wM: ['График $Q(x)$ появится, когда вы составите функцию.', 'The graph of $Q(x)$ will appear once you have composed the function.', 'Funksiyani tuzganingizda $Q(x)$ grafigi paydo bo‘ladi.'],
    lvUp: ['график растёт', 'the graph increases', 'grafik o‘sadi'], lvDn: ['график убывает', 'the graph decreases', 'grafik kamayadi'], lv0: ['касательная горизонтальна', 'the tangent is horizontal', 'urinma gorizontal'], lvK: ['касательной здесь нет', 'there is no tangent here', 'bu yerda urinma yo‘q'],
    nLoc: [(r) => `Наибольший радиус равен $${r}$: экстремум локальный, но не глобальный.`, (r) => `The largest radius is $${r}$: the extremum is local but not global.`, (r) => `Eng katta radius $${r}$: ekstremum lokal, lekin global emas.`],
    nGlo: ['Окно можно расширять сколько угодно — экстремум и локальный, и глобальный.', 'The window may be widened as much as you like: the extremum is both local and global.', 'Oynani istagancha kengaytirish mumkin — ekstremum ham lokal, ham global.'],
    nNone: ['И выше, и ниже есть в любом окне, даже самом маленьком: это не экстремум.', 'There are both higher and lower values in any window, even the smallest: it is not an extremum.', 'Har qanday, eng kichik oynada ham balandroq va pastroq qiymatlar bor: bu ekstremum emas.'],
    zL: [(z, a, b) => `Увеличение ×${z}: слева наклон $${a}$, справа $${b}$.`, (z, a, b) => `Magnification ×${z}: the slope is $${a}$ on the left and $${b}$ on the right.`, (z, a, b) => `×${z} kattalashtirish: qiyalik chapda $${a}$, o‘ngda $${b}$.`],
    cutMin: ['в этом направлении — минимум', 'a minimum in this direction', 'bu yo‘nalishda — minimum'], cutMax: ['в этом направлении — максимум', 'a maximum in this direction', 'bu yo‘nalishda — maksimum'], cut0: ['в этом направлении изгиба нет', 'no bend in this direction', 'bu yo‘nalishda egilish yo‘q'], cutBend: ['изгиб', 'the bend', 'egilish'],
    lagA: [(a) => `Угол между градиентами: ${a}°.`, (a) => `The angle between the gradients: ${a}°.`, (a) => `Gradiyentlar orasidagi burchak: ${a}°.`], lagP: ['Градиенты на одной прямой: здесь $f$ вдоль линии не меняется.', 'The gradients lie on one line: here $f$ does not change along the line.', 'Gradiyentlar bitta to‘g‘ri chiziqda: bu yerda $f$ chiziq bo‘ylab o‘zgarmaydi.'], lagM: ['Есть куда двигаться вдоль линии, чтобы увеличить или уменьшить $f$.', 'One can still move along the line to increase or decrease $f$.', '$f$ ni oshirish yoki kamaytirish uchun chiziq bo‘ylab hali yurish mumkin.'],
    hx: ['x', 'x', 'x'], hw: ['что это', 'what it is', 'bu nima'], hb: ['поведение', 'behaviour', 'xulqi'], hv: ['значение', 'value', 'qiymat'], hr: ['итог', 'verdict', 'xulosa'], ht: ['тип', 'type', 'turi'], hp: ['точка', 'point', 'nuqta'], end: ['конец', 'end', 'uch'], inn: ['внутри', 'inside', 'ichida'], open: ['край, не входит', 'border, excluded', 'chet, kirmaydi'], pole: ['не определена', 'undefined', 'aniqlanmagan'], big: ['наибольшее', 'greatest', 'eng katta'], small: ['наименьшее', 'smallest', 'eng kichik'], best: ['ответ', 'answer', 'javob'], silent: ['признак молчит', 'the test is silent', 'alomat jim'], dash: ['—', '—', '—'], to: ['стремится к', 'tends to', 'intiladi:'],
    alt: [(v) => 'Рисунок к задаче: ' + v, (v) => 'The figure of the problem: ' + v, (v) => 'Masala rasmi: ' + v],
  });
  const NEAR = { nOk: { max: ['в этом окне выше никого нет', 'nobody is higher in this window', 'bu oynada undan baland hech kim yo‘q'], min: ['в этом окне ниже никого нет', 'nobody is lower in this window', 'bu oynada undan past hech kim yo‘q'] }, nBad: { max: ['в окно попали значения выше', 'the window has caught higher values', 'oynaga balandroq qiymatlar tushdi'], min: ['в окно попали значения ниже', 'the window has caught lower values', 'oynaga pastroq qiymatlar tushdi'] } };
  LG.forEach((l, i) => Object.keys(NEAR).forEach((k) => { TXT[l][k] = { max: NEAR[k].max[i], min: NEAR[k].min[i] }; }));
  const TX = (lang) => TXT[LG[ix(lang)]];
  const nf = (v, lang, d = 4) => (Number.isFinite(v) ? G().KIT.num(+(+v).toPrecision(8), lang, d) : v > 0 ? '+∞' : '−∞');
  const tn = (v, lang, d = 3) => (Number.isFinite(v) ? (Math.abs(+v.toFixed(d) - v) > 1e-9 ? R`\approx ` : '') + G().KIT.ntex(v, lang, d) : v > 0 ? R`+\infty` : R`-\infty`);
  const eq = (v, lang, d) => { const s = tn(v, lang, d); return s.startsWith(R`\approx`) ? s : '= ' + s; };

  const VIEWS = (p) => ({ plot: ['plot', 'near', 'table'], crit: ['plot', 'signs', 'near', 'table'], kink: ['plot', 'signs', 'zoom', 'table'], second: ['plot', 'curv', 'near', 'table'], seg: ['plot', 'signs', 'near', 'table'], line: ['plot', 'signs', 'table'], param: ['plot', 'signs', 'table'], opt: ['plot', 'signs', 'link', 'table'], two: ['map', 'cut', 'table'], lagr: ['map', 'walk', 'table'] })[p.kind];
  const viewOf = (p, v) => (VIEWS(p).includes(v) ? v : VIEWS(p)[0]);
  function knownFn(p) {
    const st = G().stOf(p);
    return (key) => !key || !!st.ok[key] || !!(st.seen && st.seen[key]);
  }
  const keysOf = (p) => E.dataOf(p).steps.map((s) => s.key);
  const MARK = { max: 'r', min: 'l', none: 'v', saddle: 'v', silent: 'v' };

  /* ------------------------------------ что уже известно ------------------------------------ */
  function frame(p, key, o) {
    const lang = o.lang || 'ru';
    const known = o.known || (() => true);
    const keys = keysOf(p);
    const at = keys.indexOf(key);
    const see = (k) => known(k) && keys.includes(k) && (at < 0 || keys.indexOf(k) <= at);
    return { p, lang, T: TX(lang), M: E.dataOf(p).lm, see, key, W: Math.min(720, o.width || 560), n: (v, d) => nf(v, lang, d), t: (v, d) => tn(v, lang, d), u: o.u == null ? 0.35 : o.u, j: o.j || 0, at: o.at, grab: o.grab, onxy: o.onxy };
  }
  /** Модель одной переменной: функция, окно, точки и какой шаг что открывает. */
  function one(F) {
    const { p, M, see } = F;
    const ev = (a) => (x) => N.ev(a, x);
    const s = M.set;
    const inS = (x) => !s || (x >= s.a - 1e-9 && x <= s.b + 1e-9);
    const raw = p.kind === 'plot' ? M.fn : ev(M.f);
    const Q = { f: (x) => (inS(x) ? raw(x) : NaN), d: M.d ? ev(M.d) : null, win: M.win, set: s, poles: (M.poles || []).filter((x) => x > M.win[0] && x < M.win[1]), pts: p.kind === 'plot' ? M.G.pts : M.C.pts.filter((q) => inS(q.x) && (!s || (q.x > s.a + 1e-9 && q.x < s.b - 1e-9))) };
    Q.shown = see({ param: 'a', opt: 'm' }[p.kind] || keysOf(p)[0]) || !['param', 'opt'].includes(p.kind);
    Q.found = p.kind === 'plot' ? see('t') : p.kind === 'param' ? see('a') : see('c');
    const typed = { plot: 't', crit: 't', kink: 't', param: 't', opt: 't', seg: 'g', line: 'g', second: 'e' }[p.kind];
    Q.kind = (q) => {
      if (!see(typed)) return null;
      if (p.kind !== 'second') return q.kind;
      const i = M.plan.q.findIndex((z) => Math.abs(z.x - q.x) < 1e-9);
      return i >= 0 && M.plan.q[i].w === 'silent' && !see('n' + (i + 1)) ? null : q.kind;
    };
    Q.colored = see({ crit: 's', kink: 's', second: 'e', seg: 'g', line: 'g' }[p.kind] || typed);
    Q.marks = Q.pts.map((q) => q.x).concat(Q.poles).sort((a, b) => a - b);
    // глобальные экстремумы: только там, где о них спрашивают
    const pl = M.plan;
    Q.big = !see(p.kind === 'plot' || p.kind === 'seg' || p.kind === 'line' || p.kind === 'opt' ? 'g' : '-') ? []
      : p.kind === 'plot' ? M.G.M.at.map((x) => [x, M.G.M.v, 'max']).concat(M.G.m.at.map((x) => [x, M.G.m.v, 'min']))
        : p.kind === 'opt' ? [[pl.x, pl.best.v, pl.big ? 'max' : 'min']]
          : (pl.sup.has ? pl.sup.at.map((x) => [x, pl.sup.v, 'max']) : []).concat(pl.inf.has ? pl.inf.at.map((x) => [x, pl.inf.v, 'min']) : []);
    return Q;
  }
  /** Куски кривой, раскрашенные по знаку g на каждом промежутке. */
  function pieces(f, xr, marks, sg, colored) {
    if (!colored) return [{ f, cls: 'c-m', xr, dense: 2 }];
    return E.gaps(marks.filter((x) => x > xr[0] && x < xr[1]), xr[0], xr[1]).map((q) => { const s = sg(q); return { f, cls: s > 0 ? 'c-r' : s < 0 ? 'c-l' : 'c-m', xr: [q.a, q.b], dense: 2 }; });
  }
  const rise = (f) => (q) => { const h = (q.b - q.a) * 0.05; return Math.sign(f(q.mid + h) - f(q.mid - h)); };
  function dotsOf(F, Q) {
    const o = [];
    if (!Q.shown) return o;
    Q.big.forEach(([x, y]) => o.push({ x, y, cls: 'lim', open: true, r: 9 }));
    const s = Q.set;
    if (s) [[s.a, s.ca], [s.b, s.cb]].forEach(([x, c]) => {
      if (!Number.isFinite(x)) return;
      const y = c ? Q.f(x) : F.M.plan && F.M.plan.l ? (x === s.a ? F.M.plan.l.v : F.M.plan.r.v) : NaN;
      if (Number.isFinite(y)) o.push({ x, y, cls: 'v', open: !c, r: 4.5, need: false });
    });
    if (Q.found) Q.pts.forEach((q) => o.push({ x: q.x, y: q.y, cls: MARK[Q.kind(q)] || 'v', r: 5 }));
    return o;
  }
  const leg = (items) => H('p', { class: 'lm-leg' }, items.filter(Boolean).map(([c, t]) => H('span', {}, H('i', { class: c }), t)));
  const live = (t) => H('p', { class: 'lm-live', 'aria-live': 'off' }, MC.fig.rich(t));
  const cap = (t) => H('p', { class: 'lm-cap' }, MC.fig.rich(t));
  const out = (...a) => H('div', { class: 'lm-fig' }, a.flat().filter(Boolean));
  const legOf = (F, Q) => {
    const k = new Set(Q.found ? Q.pts.map((q) => Q.kind(q)) : []);
    return leg([Q.colored && ['r', F.T.up], Q.colored && ['l', F.T.dn], k.has('max') && ['pt r', F.T.max], k.has('min') && ['pt l', F.T.min], (k.has('none') || k.has(null)) && ['pt', k.has('none') ? F.T.none : F.T.crit], Q.big.length && ['ring', F.T.glob]]);
  };
  const xName = (F) => (F.p.kind === 'opt' ? 'Q' : 'f');

  /* ------------------------------------ одна переменная ------------------------------------ */
  function plotView(F) {
    const Q = one(F);
    const T = F.T;
    const nm = xName(F);
    if (!Q.shown) {
      if (F.p.kind === 'opt') return out(cap(T.wM));
      const cs = F.M.plan.conds;
      const ys = cs.map((q) => q.y).filter((y) => y !== undefined);
      const [lo, hi] = ys.length ? [Math.min(...ys) - 3, Math.max(...ys) + 3] : [-3, 3];
      return out(C.pic({ W: F.W, xr: Q.win, yr: [lo, hi], fs: [], vl: cs.map((q) => ({ x: q.x, label: 'x = ' + F.n(q.x) })), dots: cs.filter((q) => q.y !== undefined).map((q) => ({ x: q.x, y: q.y, cls: 'v' })), xl: 'x', yl: 'f', nf: (v) => F.n(v), alt: T.alt(T.plot) }), cap(T.wA));
    }
    const lo = Math.max(Q.win[0], Q.set ? Q.set.a : -Infinity);
    const hi = Math.min(Q.win[1], Q.set ? Q.set.b : Infinity);
    const x = +(lo + (hi - lo) * F.u).toPrecision(6);
    const y = Q.f(x);
    const h = (hi - lo) * 1e-5;
    const [sl, sr] = [(y - Q.f(x - h)) / h, (Q.f(x + h) - y) / h];
    const k = Number.isFinite(sl) && Number.isFinite(sr) ? (Math.abs(sl - sr) > 1e-2 * Math.max(1, Math.abs(sl)) ? null : (sl + sr) / 2) : Number.isFinite(sl) ? sl : sr;
    const fs = pieces(Q.f, Q.win, Q.marks, rise(Q.f), Q.colored);
    const yr = C.range(fs, Q.win, dotsOf(F, Q).filter((d) => d.need !== false).map((d) => d.y));
    const w = (hi - lo) * 0.13;
    const z = (yr[1] - yr[0]) * 0.22;
    const dx = k === null || !Number.isFinite(k) ? 0 : Math.min(w, Math.abs(k) > 1e-9 ? z / Math.abs(k) : w);
    const pl = F.M.plan;
    const hl = F.p.kind === 'line' && F.see('g') ? [['sup', pl.sup], ['inf', pl.inf]].filter((q) => Number.isFinite(q[1].v)).map(([n, q]) => ({ y: q.v, cls: 'lim', label: (q.has ? n.replace('sup', 'max').replace('inf', 'min') : n) + ' = ' + F.n(q.v) })) : [];
    const svg = C.pic({ W: F.W, xr: Q.win, yr, fs, hl, vl: Q.poles.map((v) => ({ x: v })), seg: dx ? [{ x1: x - dx, y1: y - k * dx, x2: x + dx, y2: y + k * dx, cls: 'ex-tan' }] : [], dots: dotsOf(F, Q).concat({ x, y, cls: 'cur', r: 4.5 }), xl: 'x', yl: nm, nf: (v) => F.n(v), alt: T.alt(T.plot), onx: F.grab });
    const dir = k === null || !Number.isFinite(k) ? T.lvK : Math.abs(k) < 1e-3 * (yr[1] - yr[0]) ? T.lv0 : k > 0 ? T.lvUp : T.lvDn;
    return out(legOf(F, Q), svg, live(`$x ${eq(x, F.lang, 2)}$, $${nm}(x) ${eq(y, F.lang, 3)}$ — ${dir}.`), cap(T.cPlot + (Q.set && Q.set.ca && Q.set.cb ? ' ' + T.cEnds : '')));
  }
  function pair(F, top, bot) {
    const a = C.pic(top);
    const b = C.pic(bot);
    const L = Math.max(a.lmX(top.xr[0]), b.lmX(bot.xr[0]));
    return [C.pic(Object.assign({ padL: L }, top)), C.pic(Object.assign({ padL: L }, bot))];
  }
  function signsView(F) {
    const Q = one(F);
    const T = F.T;
    if (!Q.shown) return plotView(F);
    const nm = xName(F);
    const Ht = Math.round(Math.min(240, Math.max(180, F.W * 0.36)));
    const vl = Q.poles.map((v) => ({ x: v })).concat(Q.found ? Q.pts.map((q) => ({ x: q.x, cls: 'ex-v' })) : []);
    const top = { W: F.W, H: Ht, xr: Q.win, fs: pieces(Q.f, Q.win, Q.marks, rise(Q.f), Q.colored), dots: dotsOf(F, Q), vl, yl: nm, nf: (v) => F.n(v), alt: T.alt(T.plot) };
    if (!F.see(F.p.kind === 'param' ? 'a' : 'd') && F.p.kind !== 'kink') return out(C.pic(top), cap(T.wD));
    const g = (x) => (Q.set && (x < Q.set.a || x > Q.set.b) ? NaN : Q.d(x));
    const bot = { W: F.W, H: Ht, xr: Q.win, fs: pieces(g, Q.win, Q.marks, (q) => Math.sign(g(q.mid)), Q.colored), hl: [{ y: 0, cls: 'ex-zero' }], dots: Q.found ? Q.pts.filter((q) => q.d0).map((q) => ({ x: q.x, y: 0, cls: MARK[Q.kind(q)] || 'v', r: 5 })) : [], vl, xl: 'x', yl: nm + '′', nf: (v) => F.n(v), alt: T.alt(T.signs) };
    return out(legOf(F, Q), pair(F, top, bot), cap(T.cSigns));
  }
  function curvView(F) {
    const Q = one(F);
    const T = F.T;
    const Ht = Math.round(Math.min(240, Math.max(180, F.W * 0.36)));
    const dd = (x) => N.ev(F.M.dd, x);
    const on = F.see('b');
    const z = on ? N.zeros(F.M.dd, Q.win[0], Q.win[1]).concat(Q.poles).sort((a, b) => a - b) : [];
    const cls = (a) => a.map((q) => Object.assign(q, { cls: q.cls === 'c-r' ? 'c-l' : q.cls === 'c-l' ? 'c-r' : q.cls }));
    const col = (f) => cls(pieces(f, Q.win, z, (q) => Math.sign(dd(q.mid)), on));
    const vl = Q.found ? Q.pts.map((q) => ({ x: q.x, cls: 'ex-v' })) : [];
    const top = { W: F.W, H: Ht, xr: Q.win, fs: col(Q.f), dots: dotsOf(F, Q), vl, yl: 'f', nf: (v) => F.n(v), alt: T.alt(T.plot) };
    if (!on) return out(C.pic(top), cap(T.wDD));
    const e = F.see('e');
    const bot = { W: F.W, H: Ht, xr: Q.win, fs: col(dd), hl: [{ y: 0, cls: 'ex-zero' }], dots: Q.found && e ? Q.pts.map((q) => ({ x: q.x, y: dd(q.x), cls: MARK[Q.kind(q)] || 'v', r: 5 })) : [], vl, xl: 'x', yl: 'f″', nf: (v) => F.n(v), alt: T.alt(T.curv) };
    return out(leg([['l', T.cup], ['r', T.hill]]), pair(F, top, bot), cap(T.cCurv));
  }
  /** Радиус первого нарушения: насколько близко к точке есть значение лучше (Infinity — нигде). */
  function radius(f, x0, y0, kind, set) {
    const sg = kind === 'max' ? 1 : -1;
    const eps = 1e-9 * Math.max(1, Math.abs(y0));
    const lim = Math.max(x0 - (set && Number.isFinite(set.a) ? set.a : x0 - 60), (set && Number.isFinite(set.b) ? set.b : x0 + 60) - x0);
    const bad = (r) => [x0 - r, x0 + r].some((x) => { const v = f(x); return Number.isFinite(v) && sg * (v - y0) > eps; });
    const n = 6000;
    for (let i = 1; i <= n; i++) {
      if (!bad((lim * i) / n)) continue;
      let [a, b] = [(lim * (i - 1)) / n, (lim * i) / n];
      for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (bad(m)) b = m; else a = m; }
      return b;
    }
    return Infinity;
  }
  const global = (F, Q, q) => {
    if (F.p.kind === 'plot' || F.p.kind === 'seg') return true;
    const o = N.onSet(F.M.f, { a: -Infinity, b: Infinity, ca: false, cb: false });
    const s = o && (q.kind === 'max' ? o.sup : o.inf);
    return !!(s && s.has && s.at.some((x) => Math.abs(x - q.x) < 1e-6));
  };
  function nearView(F) {
    const Q = one(F);
    const T = F.T;
    if (!Q.found || (F.p.kind === 'plot' && !F.see('t'))) return out(C.pic({ W: F.W, xr: Q.win, fs: pieces(Q.f, Q.win, Q.marks, rise(Q.f), false), xl: 'x', yl: 'f', nf: (v) => F.n(v), alt: T.alt(T.near) }), cap(F.p.kind === 'plot' ? T.wT : T.wP));
    const q = Q.pts[Math.min(F.j, Q.pts.length - 1)];
    if (!q) return plotView(F);
    const wd = Q.win[1] - Q.win[0];
    const s = Q.set;
    const none = q.kind === 'none';
    const R0 = none ? 0 : radius(Q.f, q.x, q.y, q.kind, s);
    const top = Number.isFinite(R0) && R0 ? Math.min(wd * 2, Math.max(1.35 * R0, wd * 0.2)) : s ? Math.max(q.x - s.a, s.b - q.x) : wd * 0.55;
    const r = top * Math.max(0.03, F.u);
    const xr = s ? Q.win : [Math.min(Q.win[0], q.x - top * 1.04), Math.max(Q.win[1], q.x + top * 1.04)];
    const [a, b] = [Math.max(xr[0], q.x - r), Math.min(xr[1], q.x + r)];
    const eps = 1e-9 * Math.max(1, Math.abs(q.y));
    const part = (t) => (x) => { if (x < a || x > b) return NaN; const v = Q.f(x); return t * (v - q.y) > -eps ? v : NaN; };
    const ok = !none && r < R0;
    const base = { f: Q.f, cls: 'c-m thin', xr, dense: 2 };
    // широкое окно у многочлена уводит ось к тысячам: держим высоты самого рисунка
    const yr = s ? null : C.range([{ f: Q.f }], Q.win, [q.y]);
    const svg = C.pic({ W: F.W, xr, ...(yr ? { yr } : {}), fs: [base, { f: part(1), cls: 'c-r', xr, dense: 4 }, { f: part(-1), cls: 'c-l', xr, dense: 4 }], bandX: [[a, b, 'max']], hl: [{ y: q.y, cls: 'lim', at: 'l' }], vl: Q.poles.map((v) => ({ x: v })), dots: [{ x: q.x, y: q.y, cls: MARK[q.kind], r: 6 }], xl: 'x', yl: 'f', nf: (v) => F.n(v), alt: T.alt(T.near) });
    const say = none ? T.nNone : `$r ${eq(r, F.lang, 2)}$: ${ok ? T.nOk[q.kind] : T.nBad[q.kind]}. ` + (Number.isFinite(R0) ? T.nLoc(tn(R0, F.lang, 2)) : global(F, Q, q) ? T.nGlo : '');
    return out(leg([['r', T.higher], ['l', T.lower], ['lim', 'f(' + F.n(q.x) + ')']]), svg, live(say), cap(T.cNear));
  }
  function zoomView(F) {
    const Q = one(F);
    const T = F.T;
    if (!Q.found) return out(C.pic({ W: F.W, xr: Q.win, fs: [{ f: Q.f, cls: 'c-m', dense: 2 }], xl: 'x', yl: 'f', nf: (v) => F.n(v), alt: T.alt(T.zoom) }), cap(T.wP));
    const q = Q.pts[Math.min(F.j, Q.pts.length - 1)];
    const z = 10 ** (3 * F.u);
    const r = 1 / z;
    const W = Math.min(F.W, 560);
    const Hh = Math.round(W * 0.6);
    const ry = r * ((Hh - 54) / (W - 70));
    const f = (x) => Q.f(x);
    const svg = C.pic({ W, H: Hh, xr: [q.x - r, q.x + r], yr: [q.y - ry, q.y + ry], fs: [{ f, cls: 'c-l', xr: [q.x - r, q.x], dense: 4 }, { f, cls: 'c-r', xr: [q.x, q.x + r], dense: 4 }], dots: [{ x: q.x, y: q.y, cls: 'v', r: 5 }], xl: 'x', yl: 'f', nf: (v) => F.n(v, 6), alt: T.alt(T.zoom) });
    const h = r / 2;
    return out(svg, live(T.zL(F.n(+z.toPrecision(2)), tn((q.y - Q.f(q.x - h)) / h, F.lang, 2), tn((Q.f(q.x + h) - q.y) / h, F.lang, 2))), cap(T.cZoom));
  }
  function linkView(F) {
    const Q = one(F);
    const T = F.T;
    if (!F.see('m')) return out(cap(T.wM));
    const pl = F.M.plan;
    const y = (x) => N.ev(pl.y, x);
    const qv = (a, b) => X.evaluate(pl.q, { x: a, y: b });
    const w = Q.win[1] - Q.win[0];
    const [lo, hi] = [Math.max(Q.win[0], pl.a + w * 0.01), Math.min(Q.win[1], pl.b - w * 0.01)];
    const x = +(lo + (hi - lo) * F.u).toPrecision(6);
    const yr = C.range([{ f: y, xr: [lo, hi] }], [lo, hi], [y(pl.x) * 1.4]);
    const box = { x: Q.win, y: [Math.max(yr[0], -Math.abs(yr[1]) * 0.05), yr[1]] };
    const run = Array.from({ length: 160 }, (_, i) => lo + ((hi - lo) * i) / 159).map((v) => [v, y(v)]).filter((v) => Number.isFinite(v[1]) && v[1] < box.y[1] * 1.3);
    const val = qv(x, y(x));
    const done = F.see('g');
    const svg = P.pic({ W: F.W, eq: false, f: qv, box, levels: P.levels(qv, box, 7, [val]), hot: [val], con: [run], dots: (done ? [{ x: pl.x, y: y(pl.x), cls: 'lim', open: true, r: 9 }] : []).concat({ x, y: y(x), cls: 'cur', r: 5 }), nf: (v) => F.n(v), alt: T.alt(T.link) });
    return out(leg([['t', T.con], ['r', 'Q ' + T.higher], ['l', 'Q ' + T.lower], ['pt cur', T.cur]]), svg, live(`$x ${eq(x, F.lang, 2)}$, $y ${eq(y(x), F.lang, 2)}$, $Q ${eq(val, F.lang, 2)}$.`), cap(T.cLink));
  }

  /* ------------------------------------ две переменные ------------------------------------ */
  const f2 = (a) => (x, y) => X.evaluate(a, { x, y });
  /** Путь по градиенту (s = 1 — вверх, −1 — вниз) от точки до края карты или до остановки. */
  function flow(gx, gy, box, at, s) {
    const h = (box.x[1] - box.x[0]) / 260;
    const r = [at.slice()];
    let [x, y] = at;
    const g0 = Math.hypot(gx(x, y), gy(x, y));
    for (let i = 0; i < 900; i++) {
      const d = (a, b) => { const [u, v] = [gx(a, b), gy(a, b)]; const m = Math.hypot(u, v); return m > 1e-3 * Math.min(1, g0) ? [(s * u) / m, (s * v) / m] : null; };
      const a = d(x, y);
      if (!a) break;
      const b = d(x + (a[0] * h) / 2, y + (a[1] * h) / 2);
      if (!b || a[0] * b[0] + a[1] * b[1] < 0) break;
      [x, y] = [x + b[0] * h, y + b[1] * h];
      r.push([x, y]);
      if (x < box.x[0] || x > box.x[1] || y < box.y[0] || y > box.y[1]) break;
    }
    return r;
  }
  function mapView(F) {
    const T = F.T;
    const M = F.M;
    const pl = M.plan;
    const box = M.box;
    const f = f2(M.f);
    const w = box.x[1] - box.x[0];
    const [cx, cy] = [(box.x[0] + box.x[1]) / 2, (box.y[0] + box.y[1]) / 2];
    const a = F.u * 2 * Math.PI;
    const at = F.at || [cx + w * 0.33 * Math.cos(a), cy + w * 0.33 * Math.sin(a)];
    const [gx, gy] = [f2(pl.fx), f2(pl.fy)];
    const [u, v] = [gx(...at), gy(...at)];
    const see = F.see('c');
    const typed = (i) => F.see('p' + (i + 1));
    const sad = see ? pl.pts.filter((q, i) => typed(i) && q.kind === 'saddle').map((q) => q.z) : [];
    const dots = see ? pl.pts.map((q, i) => ({ x: q.x, y: q.y, cls: typed(i) ? MARK[q.kind] : 'v', r: 6 })) : [];
    const svg = P.pic({ W: F.W, eq: true, f, box, levels: P.levels(f, box, 9, sad), hot: sad, path: [{ p: flow(gx, gy, box, at, 1), cls: 'ex-up' }, { p: flow(gx, gy, box, at, -1), cls: 'ex-dn' }], arr: [{ x: at[0], y: at[1], u, v, cls: 'gf', L: 38, label: '∇f' }], dots: dots.concat({ x: at[0], y: at[1], cls: 'cur', r: 4.5 }), nf: (z) => F.n(z), alt: T.alt(T.map), onxy: F.onxy });
    const k = new Set(see ? pl.pts.map((q, i) => (typed(i) ? q.kind : null)) : []);
    const pt = '(' + tn(at[0], F.lang, 2).replace(R`\approx `, '') + (F.lang === 'en' ? R`,\ ` : R`;\ `) + tn(at[1], F.lang, 2).replace(R`\approx `, '') + ')';
    return out(leg([['r', T.upP], ['l', T.dnP], k.has('max') && ['pt r', T.max], k.has('min') && ['pt l', T.min], k.has('saddle') && ['pt', T.saddle], k.has(null) && ['pt', T.crit]]), svg, live(`$f${pt} ${eq(f(...at), F.lang, 3)}$` + (F.see('d') ? `, $\\nabla f \\approx (${G().KIT.ntex(+u.toFixed(2), F.lang, 2)}${F.lang === 'en' ? R`,\ ` : R`;\ `}${G().KIT.ntex(+v.toFixed(2), F.lang, 2)})$` : '') + '.'), cap(T.cMap));
  }
  function cutView(F) {
    const T = F.T;
    const M = F.M;
    if (!F.see('c')) return out(cap(T.wP));
    const q = M.plan.pts[Math.min(F.j, M.plan.pts.length - 1)];
    const a = F.u * Math.PI;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const f = f2(M.f);
    const rr = Math.min(1.2, ...M.plan.pts.filter((z) => z !== q).map((z) => 0.8 * Math.hypot(z.x - q.x, z.y - q.y)));
    const g = (t) => f(q.x + c * t, q.y + s * t);
    const k = q.A * c * c + 2 * q.B * c * s + q.C * s * s;
    // общая для всех направлений высота: видно, как разрез переворачивается
    const rim = Array.from({ length: 72 }, (_, i) => f(q.x + rr * Math.cos(i * Math.PI / 36), q.y + rr * Math.sin(i * Math.PI / 36))).concat(q.z);
    const [lo, hi] = [Math.min(...rim), Math.max(...rim)];
    const pad = (hi - lo) * 0.12;
    const cls = Math.abs(k) < 0.02 * (Math.abs(q.A) + Math.abs(q.C) + Math.abs(q.B)) ? 'c-m' : k > 0 ? 'c-l' : 'c-r';
    const box = { x: [q.x - rr * 1.15, q.x + rr * 1.15], y: [q.y - rr * 1.15, q.y + rr * 1.15] };
    const small = Math.min(F.W < 520 ? F.W * 0.72 : 250, 270);
    const mp = P.pic({ W: Math.max(270, small), eq: true, f, box, levels: P.levels(f, box, 6, [q.z]), hot: [q.z], path: [{ p: [[q.x - c * rr, q.y - s * rr], [q.x + c * rr, q.y + s * rr]], cls: 'ex-cut' }], dots: [{ x: q.x, y: q.y, cls: 'cur', r: 5 }], nf: (z) => F.n(z), alt: T.alt(T.map) });
    const svg = C.pic({ W: F.W < 620 ? F.W : F.W - 290, xr: [-rr, rr], yr: [lo - pad, hi + pad], fs: [{ f: g, cls }], hl: [{ y: q.z, cls: 'lim' }], dots: [{ x: 0, y: q.z, cls: 'cur', r: 5 }], xl: 't', yl: 'f', nf: (z) => F.n(z), alt: T.alt(T.cut) });
    const deg = Math.round((a * 180) / Math.PI);
    return out(H('div', { class: 'ex-cutrow' }, mp, svg), live(`${deg}°: ${cls === 'c-m' ? T.cut0 : k > 0 ? T.cutMin : T.cutMax}` + (F.see('h') ? `, ${T.cutBend} $${'{' + tn(k, F.lang, 2) + '}'}$` : '') + '.'), cap(T.cCut));
  }
  /** Линия условия: ломаные в окне карты и путь вдоль них. */
  function road(M) {
    if (!M.road) { const g = f2(M.plan.g); const ln = P.lines((x, y) => g(x, y), M.box, M.plan.c, 90); Object.defineProperty(M, 'road', { value: { ln, way: P.along(ln) }, configurable: true }); }
    return M.road;
  }
  const spot = (way, u) => { const s = way[way.length - 1].s * Math.min(1, Math.max(0, u)); return way.find((q) => q.s >= s - 1e-9) || way[way.length - 1]; };
  function lagMap(F) {
    const T = F.T;
    const M = F.M;
    const pl = M.plan;
    const f = f2(M.f);
    const r = road(M);
    const q = spot(r.way, F.u);
    const [fu, fv, gu, gv] = [pl.fx, pl.fy, pl.gx, pl.gy].map((a) => f2(a)(q.x, q.y));
    const z = f(q.x, q.y);
    const see = F.see('c');
    const best = F.see('g');
    const cosA = (fu * gu + fv * gv) / (Math.hypot(fu, fv) * Math.hypot(gu, gv));
    const ang = Math.round((Math.acos(Math.max(-1, Math.min(1, cosA))) * 180) / Math.PI);
    const svg = P.pic({ W: F.W, eq: true, f, box: M.box, levels: P.levels(f, M.box, 8, [z]), hot: [z], con: r.ln, arr: [{ x: q.x, y: q.y, u: fu, v: fv, cls: 'gf', L: 46, label: '∇f' }, { x: q.x, y: q.y, u: gu, v: gv, cls: 'gg', L: 30, label: Math.min(ang, 180 - ang) < 14 && ang < 90 ? '' : '∇g' }], dots: (see ? pl.pts.map((w) => ({ x: w.x, y: w.y, cls: best && w.z === pl.M ? 'r' : best && w.z === pl.m ? 'l' : 'v', r: 6 })) : []).concat({ x: q.x, y: q.y, cls: 'cur', r: 5 }), nf: (v) => F.n(v), alt: T.alt(T.map) });
    return out(leg([['t', T.con], ['r', T.gf], ['t', T.gg], ['m0', 'f = ' + F.n(z, 2)], best && pl.M !== null && ['pt r', T.max], best && pl.m !== null && ['pt l', T.min]]), svg, live(T.lagA(ang) + ' ' + (Math.min(ang, 180 - ang) < 2 ? T.lagP : T.lagM)), cap(T.cLag));
  }
  function walkView(F) {
    const T = F.T;
    const M = F.M;
    const pl = M.plan;
    const f = f2(M.f);
    const { way } = road(M);
    const S = way[way.length - 1].s;
    const q = spot(way, F.u);
    const g = (s) => { let [a, b] = [0, way.length - 1]; while (b - a > 1) { const m = (a + b) >> 1; if (way[m].s <= s) a = m; else b = m; } const [A, B] = [way[a], way[b]]; if (A.i !== B.i && s > A.s + 1e-9) return NaN; const t = B.s > A.s && A.i === B.i ? (s - A.s) / (B.s - A.s) : 0; return f(A.x + t * (B.x - A.x), A.y + t * (B.y - A.y)); };
    const see = F.see('c');
    const best = F.see('g');
    const dots = see ? pl.pts.map((w) => { const n = way.reduce((s, z) => (Math.hypot(z.x - w.x, z.y - w.y) < Math.hypot(s.x - w.x, s.y - w.y) ? z : s)); return { x: n.s, y: w.z, cls: best && w.z === pl.M ? 'r' : best && w.z === pl.m ? 'l' : 'v', r: 6 }; }) : [];
    const svg = C.pic({ W: F.W, xr: [0, S], fs: [{ f: g, cls: 'c-m', dense: 2 }], dots: dots.concat({ x: q.s, y: f(q.x, q.y), cls: 'cur', r: 5 }), xl: 's', yl: 'f', nf: (v) => F.n(v), alt: T.alt(T.walk), onx: F.grab });
    return out(svg, live(`$x ${eq(q.x, F.lang, 2)}$, $y ${eq(q.y, F.lang, 2)}$, $f ${eq(f(q.x, q.y), F.lang, 3)}$.`), cap(T.cWalk));
  }

  /* ------------------------------------ таблица ------------------------------------ */
  function tableOf(F) {
    const { p, M, T, see, lang } = F;
    const q$ = (ok, s) => (ok ? s : '?');
    const x$ = (v) => '$' + E.nt(v, lang) + '$';
    const pt = (q) => '$' + E.ptT(q, lang) + '$';
    const pl = M.plan;
    // пока точки не найдены, их число не выдаём: вместо строк — одна с вопросами
    const hid = !!{ two: 1, lagr: 1, second: 1, opt: 1, seg: 1, line: 1, crit: 1, kink: 1 }[p.kind] && !see('c');
    const row = (n) => [Array(n).fill('?')];
    if (p.kind === 'two') return { head: [T.hp, '$A$', '$B$', '$C$', '$D$', T.ht], rows: hid ? row(6) : pl.pts.map((q, i) => { const o = see('p' + (i + 1)); return [q$(see('c'), pt(q)), ...['A', 'B', 'C', 'D'].map((k) => q$(o, x$(q[k]))), q$(o, T[q.kind])]; }) };
    if (p.kind === 'lagr') return { head: [T.hp, R`$\lambda$`, '$f$', T.hr], rows: hid ? row(4) : pl.pts.map((q, i) => [q$(see('c'), pt(q)), q$(see('l'), x$(q.l)), q$(see('v'), x$(q.z)), q$(see('g'), q.z === pl.M ? T.max : q.z === pl.m ? T.min : T.dash)]) };
    if (p.kind === 'second' || p.kind === 'param') {
      const Q = one(F);
      const pts = p.kind === 'second' ? pl.q : pl.at.map((q) => ({ x: q.x, y: q.y, kind: q.kind, c: N.snap(N.ev(M.dd || pl.dd, q.x)) }));
      const on = p.kind === 'second' ? 'e' : 't';
      return { head: ['$x$', "$f''(x)$", T.ht, '$f(x)$'], rows: hid ? row(4) : pts.map((q) => [q$(p.kind === 'param' || see('c'), x$(q.x)), q$(see(on), x$(q.c)), see(on) ? (Q.kind(q) ? T[q.kind] : T.silent) : '?', q$(p.kind === 'param' ? see('a') : see('c') && see('v'), x$(q.y))]) };
    }
    const Q = one(F);
    if (['plot', 'seg', 'line', 'opt'].includes(p.kind)) {
      const s = Q.set;
      const ends = [[s.a, s.ca, pl && pl.l], [s.b, s.cb, pl && pl.r]];
      const inn = Q.pts.map((q) => ({ x: q.x, y: q.y, w: p.kind === 'plot' ? q$(see('t'), T[q.kind]) : T.inn, in: true }));
      const e = ends.filter(([, c]) => c || p.kind !== 'plot').map(([x, c, z]) => ({ x, y: c ? Q.f(x) : z.v, w: c ? T.end : T.open, open: !c }));
      const list = [e[0], ...(hid ? [null] : inn), e[1]];
      const vk = p.kind === 'plot' ? null : p.kind === 'opt' ? 'g' : 'v';
      const g = see('g');
      const big = (q) => { const m = Q.big.filter((z) => !q.open && Math.abs(z[0] - q.x) < 1e-9); return p.kind === 'opt' ? (m.length ? T.best : T.dash) : m.map((z) => (z[2] === 'max' ? T.big : T.small)).join(', ') || T.dash; };
      return { head: ['$x$', T.hw, p.kind === 'opt' ? '$Q$' : '$f$', T.hr], rows: list.map((q) => { if (!q) return ['?', T.inn, '?', '?']; const ok = q.in || p.kind !== 'opt' || see('o'); const v = q.open ? see(p.kind === 'opt' ? 'g' : 'e') : p.kind === 'plot' || see(vk); return [q$(ok, x$(q.x)), q.w, q$(v, (q.open && Number.isFinite(q.y) ? '→ ' : q.open ? '→ ' : '') + x$(q.y)), q$(g, big(q))]; }) };
    }
    if (hid) return { head: ['$x$', "$f'$", '$f$', T.hv], rows: row(4) };
    // промежутки и точки сверху вниз
    const rows = [];
    const gp = M.gaps || [];
    const all = Q.pts.concat(M.poles.map((x) => ({ x, pole: true }))).sort((a, b) => a.x - b.x);
    const sk = see('s');
    E.gaps(all.map((q) => q.x)).forEach((g, i) => {
      const has = gp.find((z) => Math.abs(z.mid - g.mid) < 1e-9 || (z.a === g.a && z.b === g.b));
      if (has) rows.push([q$(see('c'), '$' + E.gapTex(g, lang) + '$'), q$(sk, has.s > 0 ? '+' : '−'), q$(sk, has.s > 0 ? '↗' : '↘'), '']);
      const q = all[i];
      if (q) rows.push(q.pole ? [q$(see('c'), x$(q.x)), '—', '—', T.pole] : [q$(see('c'), x$(q.x)), q$(see('c'), q.d0 ? '0' : '∄'), q$(see('t'), T[q.kind]), E.isX(q) ? q$(see('v'), x$(q.y)) : T.dash]);
    });
    return { head: ['$x$', "$f'$", '$f$', T.hv], rows };
  }
  function tableView(F) {
    const t = tableOf(F);
    const c = (s) => (String(s).includes('$') ? MC.fig.rich(String(s)) : String(s));
    return out(H('div', { class: 'table-wrap' }, H('table', { class: 'data lm-tab ex-tab' }, H('thead', null, H('tr', null, t.head.map((s) => H('th', null, c(s))))), H('tbody', null, t.rows.map((r) => H('tr', null, r.map((s) => H('td', { class: s === '?' ? 'q' : '' }, c(s)))))))), t.rows.some((r) => r.includes('?')) ? cap(F.T.cTab) : null);
  }
  const DRAW = { plot: plotView, signs: signsView, near: nearView, zoom: zoomView, curv: curvView, link: linkView, table: tableView, map: (F) => (F.p.kind === 'lagr' ? lagMap(F) : mapView(F)), cut: cutView, walk: walkView };
  function netSvg(p, t, key, o = {}) {
    const F = frame(p, key, o);
    return DRAW[viewOf(p, o.view)](F);
  }
  /** Подпись ползунка или null, если виду он не нужен. */
  function slideOf(p, view, T, known) {
    if (view === 'plot') return !{ param: 'a', opt: 'm' }[p.kind] || known({ param: 'a', opt: 'm' }[p.kind]) ? T.sX : null;
    if (view === 'link') return known('m') ? T.sX : null;
    if (view === 'near') return known(p.kind === 'plot' ? 't' : 'c') ? T.sR : null;
    if (view === 'zoom') return known('c') ? T.sZ : null;
    if (view === 'cut') return known('c') ? T.sA : null;
    if (view === 'map') return p.kind === 'lagr' ? T.sL : T.sM;
    return view === 'walk' ? T.sL : null;
  }
  const U0 = { plot: 0.35, near: 0.25, zoom: 0, link: 0.3, map: 0.09, cut: 0.06, walk: 0.09 };
  /** Точки, между которыми выбирают в видах «Соседи», «Микроскоп», «Разрез». */
  function picksOf(p, view, known, lang) {
    if (!['near', 'zoom', 'cut'].includes(view) || !known(p.kind === 'plot' ? 't' : 'c')) return [];
    const F = frame(p, null, { lang, known });
    return view === 'cut' ? F.M.plan.pts.map((q) => '$' + E.ptT(q, lang) + '$') : one(F).pts.map((q) => '$' + E.nt(q.x, lang) + '$');
  }

  function mount(host, p, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const T = TX(lang);
    const el = H('div', { class: 'nn-fig em-fig ls-fig lm-figure ex-figure' });
    host.replaceChildren(el);
    const fig = MC.fig.shell(el, { kicker: T.kicker, title: T.title });
    const pref = Object.assign({ view: null }, MC.storage.get('extremum-view', {}) || {});
    let view = viewOf(p, pref.view);
    const us = Object.assign({}, U0);
    let j = 0;
    let at = null;
    const plan = new Map(G().plan(p, 'guided', lang).map((s) => [s.key, s]));
    let keys = keysOf(p);
    let key = keys[0];
    let timer = null;
    const known = knownFn(p);
    const radio = (label, items, on) => H('div', { class: 'tr-seg nn-phase', role: 'radiogroup', 'aria-label': label }, items.map(([v, t]) => { const b = H('button', { type: 'button', role: 'radio', 'data-v': String(v) }, t.includes('$') ? MC.fig.rich(t) : t); b.addEventListener('click', () => on(v)); return b; }));
    const seg = radio(T.view, VIEWS(p).map((v) => [v, p.kind === 'opt' && v === 'signs' ? T[v].replace(/f/g, 'Q') : T[v]]), (v) => { view = v; MC.storage.set('extremum-view', { view }); draw(); });
    const pickBox = H('div', { class: 'nn-fig-ctl' });
    const btn = (icon, title, on) => { const b = MC.ui.button('', { small: true, icon, title }); b.setAttribute('aria-label', title); b.addEventListener('click', on); return b; };
    const go = (d) => { key = keys[Math.max(0, Math.min(keys.length - 1, keys.indexOf(key) + d))]; draw(); };
    const last = () => key === keys[keys.length - 1];
    const face = (icon, title) => { playB.replaceChildren(MC.ui.icon(icon)); playB.setAttribute('aria-label', title); playB.title = title; };
    function stop() { if (timer) root.clearInterval(timer); timer = null; face('play', T.start); }
    const prevB = btn('back', T.prev, () => { stop(); go(-1); });
    const nextB = btn('arrow', T.next, () => { stop(); go(1); });
    const playB = btn('play', T.start, () => {
      if (timer) return stop();
      if (last()) { key = keys[0]; draw(); } else go(1);
      if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
      timer = root.setInterval(() => { if (!el.isConnected || last()) stop(); else go(1); }, 1900);
      face('pause', T.pause);
      return undefined;
    });
    const name = H('span', { class: 'cn-win-h', 'aria-live': 'polite' });
    const wrap = H('div', { class: 'nn-net-wrap em-wrap' });
    const sl = MC.fig.slider({ label: T.sX, min: 0, max: 1, step: 0.005, value: us.plot, fmt: () => '', oninput: (v) => { us[view] = +v; if (view === 'map') { at = null; us.walk = us.map; } if (view === 'walk') us.map = us.walk; paint(); } });
    const slab = sl.el.querySelector('label, .fig-label, span');
    const inp = sl.el.querySelector('input');
    const slBox = H('div', { class: 'lm-slide' }, sl.el);
    fig.plot.append(wrap);
    fig.controls.append(slBox, H('div', { class: 'nn-fig-ctl' }, seg), pickBox, H('div', { class: 'cn-win', role: 'toolbar', 'aria-label': T.step }, prevB, playB, nextB, name));
    let w0 = 0;
    function paint() {
      w0 = wrap.clientWidth;
      wrap.replaceChildren(netSvg(p, 0, key, { lang, known, view, u: us[view], j, at, width: (w0 || 560) - 2, onxy: p.kind === 'two' ? (x, y) => { at = [x, y]; paint(); } : undefined, grab: view === 'plot' || view === 'walk' ? grab : undefined }));
    }
    /** Точку графика можно вести прямо по рисунку. */
    function grab(x, how, ev) {
      const set = (v) => {
        const M = E.dataOf(p).lm;
        const [a, b] = view === 'walk' ? [0, road(M).way[road(M).way.length - 1].s] : [Math.max(M.win[0], M.set ? M.set.a : -Infinity), Math.min(M.win[1], M.set ? M.set.b : Infinity)];
        us[view] = Math.max(0, Math.min(1, (v - a) / (b - a)));
        if (view === 'walk') us.map = us.walk;
        if (inp) inp.value = us[view];
        paint();
      };
      set(x);
      if (wrap.setPointerCapture) wrap.setPointerCapture(ev.pointerId);
      const mv = (e) => { const s = wrap.querySelector('svg'); if (s && s.lmBack) set(s.lmBack(e.clientX)); };
      const up = () => { wrap.removeEventListener('pointermove', mv); wrap.removeEventListener('pointerup', up); wrap.removeEventListener('pointercancel', up); };
      wrap.addEventListener('pointermove', mv);
      wrap.addEventListener('pointerup', up);
      wrap.addEventListener('pointercancel', up);
    }
    function draw() {
      keys = keysOf(p);
      if (!keys.includes(key)) key = keys[keys.length - 1];
      seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === view)));
      const s = slideOf(p, view, T, known);
      slBox.hidden = !s;
      if (s && slab) slab.textContent = s;
      if (s && inp) { inp.setAttribute('aria-label', s); inp.value = us[view]; }
      const pk = picksOf(p, view, known, lang);
      if (j >= pk.length) j = 0;
      pickBox.hidden = pk.length < 2;
      pickBox.replaceChildren(...(pk.length < 2 ? [] : [radio(T.pick, pk.map((t, i) => [i, t]), (i) => { j = i; draw(); })]));
      pickBox.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.v === j)));
      paint();
      name.replaceChildren(MC.fig.rich(keys.indexOf(key) + 1 + ' / ' + keys.length + ' · ' + ((plan.get(key) || {}).title || '')));
      prevB.disabled = key === keys[0];
      nextB.disabled = last();
    }
    const ro = root.ResizeObserver ? new root.ResizeObserver(() => { if (Math.abs(wrap.clientWidth - w0) > 24) paint(); }) : null;
    if (ro) ro.observe(wrap);
    draw();
    return {
      update(k) { keys = keysOf(p); G().plan(p, 'guided', lang).forEach((s) => plan.set(s.key, s)); if (k && keys.includes(k)) key = k; else if (k == null) { const st = G().stOf(p); if (keys.every((q) => st.ok[q])) key = keys[keys.length - 1]; } const m = /^p(\d+)$/.exec(key); if (m && p.kind === 'two') j = +m[1] - 1; draw(); },
      select() { draw(); },
      destroy() { stop(); if (ro) ro.disconnect(); },
    };
  }
  MC.extViews = { mount, netSvg, knownFn, keysOf, VIEWS, tableOf: (p, key, o) => tableOf(frame(p, key, o || {})), radius, flow, road, spot, nf, tn, eq, TXT, one: (p, o) => one(frame(p, null, o || {})), leg, pieces, rise };
})(typeof window !== 'undefined' ? window : globalThis);
