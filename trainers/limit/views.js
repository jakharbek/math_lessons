/* =====================================================================================
 * Тренажёр «Предел»: рисунок к задаче (MC.limitViews).
 *
 *   netSvg(p, t, key, {lang, known, view, u}) — состояние решения на шаге key; u ∈ [0; 1] — ползунок вида: насколько
 *       точки подошли к пределу, увеличение микроскопа или радиус окружности. known(key) — решён ли шаг: то, что
 *       ещё не найдено, на рисунке не показано, а в таблице стоит «?».
 *   mount(host, p, {lang, mode, reveal, ask}) — рисунок с видами, ползунком и проходом по шагам.
 * Виды: «График», «Микроскоп» (обе оси растягиваются одинаково), «Даль» (аргумент уходит всё дальше), «Таблица»
 * (совпавшие с пределом знаки выделены), «Части» (множители и их замены, числитель и знаменатель), «Ошибка» |f − L|,
 * «Наклон» секущей как функция h, «Сверху» и «По кругу» — функция двух переменных.
 * Цвета: синий — подход слева, оранжевый — справа, бирюзовый — предел. Функция — та же, что считает движок (MC.limit).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const E = MC.limit;
  const X = MC.expr;
  const C = MC.limitChart;
  const { ix, split } = MC.limitTexts;
  const H = (...a) => MC.h(...a);
  const G = () => MC.limitTrainer._pure;
  const LG = ['ru', 'en', 'uz'];
  const TXT = split({
    kicker: ['Рисунок', 'Figure', 'Rasm'], title: ['Куда идёт функция', 'Where the function goes', 'Funksiya qayerga boradi'], step: ['Шаг задачи', 'Step of the problem', 'Masala qadami'], view: ['Вид рисунка', 'View of the figure', 'Rasm ko‘rinishi'],
    prev: ['Предыдущий шаг', 'Previous step', 'Oldingi qadam'], next: ['Следующий шаг', 'Next step', 'Keyingi qadam'], start: ['Показать все шаги', 'Show all steps', 'Barcha qadamlarni ko‘rsatish'], pause: ['Пауза', 'Pause', 'Pauza'],
    plot: ['График', 'Graph', 'Grafik'], zoom: ['Микроскоп', 'Microscope', 'Mikroskop'], far: ['Даль', 'Far away', 'Uzoq'], table: ['Таблица', 'Table', 'Jadval'], parts: ['Части', 'Parts', 'Qismlar'], err: ['Ошибка', 'Error', 'Xato'], quot: ['Наклон', 'Slope', 'Qiyalik'], map: ['Сверху', 'From above', 'Yuqoridan'], ring: ['По кругу', 'Around', 'Aylana bo‘ylab'],
    sNear: ['Подвести точки ближе', 'Bring the points closer', 'Nuqtalarni yaqinlashtirish'], sZoom: ['Увеличение', 'Magnification', 'Kattalashtirish'], sFar: ['Уйти дальше', 'Go farther', 'Uzoqroqqa borish'], sRing: ['Радиус окружности', 'Radius of the circle', 'Aylana radiusi'], sH: ['Шаг h', 'The shift h', 'h siljish'],
    l: ['слева', 'on the left', 'chapdan'], r: ['справа', 'on the right', 'o‘ngdan'], lim: ['предел', 'the limit', 'limit'], val: ['значение в точке', 'the value at the point', 'nuqtadagi qiymat'], fn: ['функция', 'the function', 'funksiya'], tan: ['касательная', 'the tangent', 'urinma'], sec: ['секущие', 'secants', 'kesuvchilar'], band: ['полоса ±ε', 'the band ±ε', '±ε yo‘lak'], win: ['окно ±δ', 'the window ±δ', '±δ oyna'], low: ['нижняя граница', 'the lower bound', 'quyi chegara'], upp: ['верхняя граница', 'the upper bound', 'yuqori chegara'], ev: ['чётные номера', 'even numbers', 'juft raqamlar'], od: ['нечётные номера', 'odd numbers', 'toq raqamlar'], path: [(k) => 'путь ' + k, (k) => 'path ' + k, (k) => k + '-yo‘l'], eq: ['замена', 'the replacement', 'almashtirish'], num: ['числитель', 'the numerator', 'surat'], den: ['знаменатель', 'the denominator', 'maxraj'], base: ['основание', 'the base', 'asos'], uv: ['произведение u·v', 'the product u·v', 'u·v ko‘paytma'], lh: ['после правила', 'after the rule', 'qoidadan keyin'], pos: ['больше нуля', 'above zero', 'noldan katta'], neg: ['меньше нуля', 'below zero', 'noldan kichik'],
    cPlot: ['Две точки идут по графику к вертикальной линии с двух сторон. Если обе приходят на одну высоту, эта высота и есть предел.', 'Two points move along the graph to the vertical line from two sides. If both come to one height, that height is the limit.', 'Ikki nuqta grafik bo‘ylab vertikal chiziqqa ikki tomondan boradi. Ikkalasi bitta balandlikka kelsa, limit shu balandlikdir.'],
    cOne: ['Точка идёт по графику к нужному месту. Предел — высота, к которой она подходит.', 'The point moves along the graph to the place we need. The limit is the height it approaches.', 'Nuqta grafik bo‘ylab kerakli joyga boradi. Limit — u yaqinlashadigan balandlik.'],
    cInf: ['Аргумент уходит всё дальше, и график прижимается к одной высоте или уходит всё дальше, если предела-числа нет.', 'The argument goes ever farther, and the graph presses against one height, or leaves if there is no finite limit.', 'Argument tobora uzoqlashadi, grafik esa bitta balandlikka yaqinlashadi yoki chekli limit bo‘lmasa, ketib qoladi.'],
    cZoom: ['Обе оси растянуты одинаково. Гладкий график под микроскопом выпрямляется, а скачок так и остаётся скачком.', 'Both axes are stretched equally. Under the microscope a smooth graph straightens, while a jump stays a jump.', 'Ikkala o‘q bir xil cho‘zilgan. Mikroskopda silliq grafik to‘g‘rilanadi, sakrash esa sakrashligicha qoladi.'],
    cFar: ['Окно уходит всё дальше: каждый раз показан кусок до нового, более далёкого места. Следите за числами на вертикальной оси.', 'The window moves away: every time a piece up to a farther place is shown. Watch the numbers on the vertical axis.', 'Oyna uzoqlashadi: har safar yanada uzoqroq joygacha bo‘lgan bo‘lak ko‘rsatiladi. Vertikal o‘qdagi sonlarga qarang.'],
    cEps: ['Полоса — допустимая ошибка $\\varepsilon$. Нужно окно вокруг точки, внутри которого график из полосы не выходит.', 'The band is the allowed error $\\varepsilon$. We need a window around the point inside which the graph does not leave the band.', 'Yo‘lak — ruxsat etilgan $\\varepsilon$ xato. Nuqta atrofida shunday oyna kerakki, uning ichida grafik yo‘lakdan chiqmasin.'],
    cErr: ['Высота — расстояние до предела $|f(x) - L|$. Окно годится, если внутри него линия ниже $\\varepsilon$.', 'The height is the distance to the limit $|f(x) - L|$. A window is good if the line is below $\\varepsilon$ inside it.', 'Balandlik — limitgacha masofa $|f(x) - L|$. Oyna ichida chiziq $\\varepsilon$ dan pastda bo‘lsa, u yaroqli.'],
    cSeq: ['Каждая точка — один член. Предел есть, если за каким-то номером все точки остаются в любой, даже самой узкой полосе.', 'Every dot is one term. The limit exists if after some number all the dots stay in any band, however narrow.', 'Har bir nuqta — bitta had. Biror raqamdan keyin barcha nuqtalar istalgan tor yo‘lakda qolsa, limit mavjud.'],
    cDq: ['Секущая проходит через две точки графика. Когда вторая точка подходит к первой, секущая поворачивается и становится касательной.', 'A secant goes through two points of the graph. As the second point approaches the first, the secant turns and becomes the tangent.', 'Kesuvchi grafikning ikki nuqtasidan o‘tadi. Ikkinchi nuqta birinchisiga yaqinlashganda, kesuvchi burilib urinmaga aylanadi.'],
    cQuot: ['Наклон секущей при разных $h$. При $h = 0$ точка выколота: делить на ноль нельзя. Предел — высота в этом месте.', 'The slope of the secant for different $h$. At $h = 0$ the point is missing: division by zero. The limit is the height at that place.', 'Turli $h$ da kesuvchi qiyaligi. $h = 0$ da nuqta yo‘q: nolga bo‘lib bo‘lmaydi. Limit — shu joydagi balandlik.'],
    cPath: ['Значения функции на каждом пути. Все линии должны прийти на одну высоту при $t = 0$, иначе предела нет.', 'The values of the function on every path. All the lines must come to one height at $t = 0$, otherwise there is no limit.', 'Har bir yo‘ldagi funksiya qiymatlari. $t = 0$ da barcha chiziqlar bitta balandlikka kelishi kerak, aks holda limit yo‘q.'],
    cMap: ['Плоскость сверху: цвет — значение функции, линии — пути к началу координат. Точки идут по ним.', 'The plane from above: the colour is the value of the function, the lines are the paths to the origin. The dots move along them.', 'Tekislik yuqoridan: rang — funksiya qiymati, chiziqlar — koordinatalar boshiga yo‘llar. Nuqtalar ular bo‘ylab yuradi.'],
    cRing: ['Обходим начало координат по окружности и смотрим на значения. Если предел есть, при малом радиусе линия становится плоской.', 'We walk around the origin in a circle and look at the values. If the limit exists, the line becomes flat for a small radius.', 'Koordinatalar boshini aylana bo‘ylab aylanib, qiymatlarga qaraymiz. Limit bo‘lsa, kichik radiusda chiziq tekislanadi.'],
    cSq: ['График колеблется, но заперт между двумя кривыми. Там, где они сходятся, ему некуда деться.', 'The graph oscillates, but it is locked between two curves. Where they meet, it has nowhere to go.', 'Grafik tebranadi, lekin ikki egri chiziq orasida qamalgan. Ular uchrashgan joyda uning boshqa yo‘li yo‘q.'],
    cSqP: ['Коридор появится на рисунке, когда вы найдёте границы.', 'The corridor will appear in the figure once you have found the bounds.', 'Chegaralarni topganingizda, rasmda yo‘lak paydo bo‘ladi.'],
    cTrig: ['Сплошная линия — множитель, пунктир — его замена. Около нуля они сливаются, дальше расходятся.', 'The solid line is a factor, the dashed one is its replacement. Near zero they merge, farther away they part.', 'Yaxlit chiziq — ko‘paytuvchi, punktir — uning almashtirishi. Nol yaqinida ular birlashadi, uzoqda ajraladi.'],
    cTrigP: ['Замены появятся пунктиром, когда вы их найдёте.', 'The replacements will appear as dashed lines once you have found them.', 'Almashtirishlarni topganingizda, ular punktir bilan paydo bo‘ladi.'],
    cExpo: ['Основание идёт к единице, а произведение $u\\,v$ — к числу $c$. Оно и становится показателем у $e$.', 'The base goes to one, and the product $u\\,v$ goes to the number $c$. It becomes the exponent of $e$.', 'Asos birga, $u\\,v$ ko‘paytma esa $c$ songa boradi. Aynan u $e$ ning darajasi bo‘ladi.'],
    cLhop: ['Числитель и знаменатель порознь. Отношение решает не их высота, а то, с какой скоростью каждый из них меняется.', 'The numerator and the denominator separately. The ratio is decided not by their height but by how fast each of them changes.', 'Surat va maxraj alohida. Nisbatni ularning balandligi emas, balki har biri qanday tezlikda o‘zgarishi hal qiladi.'],
    cZoomN: ['Окно сужается к точке. Следите за числами на вертикальной оси: они растут или стороны остаются врозь.', 'The window shrinks to the point. Watch the numbers on the vertical axis: they grow, or the sides stay apart.', 'Oyna nuqtaga toraymoqda. Vertikal o‘qdagi sonlarni kuzating: ular o‘sadi yoki tomonlar alohida qoladi.'],
    cLh2: ['Пунктир — дробь после правила Лопиталя. Это другая функция, но в нужном месте она приходит к той же высоте.', 'The dashed line is the fraction after L’Hôpital’s rule. It is another function, but at the place we need it comes to the same height.', 'Punktir — Lopital qoidasidan keyingi kasr. Bu boshqa funksiya, lekin kerakli joyda u o‘sha balandlikka keladi.'],
    cTab: ['Выделены верные знаки: выделенное число отличается от предела не больше чем на единицу последнего знака. Чем ближе к пределу, тем их больше.', 'The correct digits are highlighted: the highlighted number differs from the limit by at most one unit of its last digit. The closer to the limit, the more of them.', 'To‘g‘ri raqamlar ajratilgan: ajratilgan son limitdan oxirgi raqamining ko‘pi bilan bir birligiga farq qiladi. Limitga qancha yaqin bo‘lsa, ular shuncha ko‘p.'],
    cTabN: ['Предела-числа здесь нет, поэтому совпадающих знаков не появляется.', 'There is no finite limit here, so no matching digits appear.', 'Bu yerda chekli limit yo‘q, shuning uchun mos raqamlar paydo bo‘lmaydi.'],
    shut: ['Числа появятся, когда вы пройдёте этот шаг.', 'The numbers will appear once you have passed this step.', 'Bu qadamdan o‘tganingizda sonlar paydo bo‘ladi.'],
    kq: ['Правая или левая часть зависит от $k$. Она появится, когда вы найдёте число.', 'One of the parts depends on $k$. It will appear once you have found the number.', 'Qismlardan biri $k$ ga bog‘liq. Sonni topganingizda u paydo bo‘ladi.'],
    alt: [(v) => 'Рисунок к задаче: ' + v, (v) => 'The figure of the problem: ' + v, (v) => 'Masala rasmi: ' + v], dash: ['нет', 'none', 'yo‘q'],
  });
  const TX = (lang) => TXT[LG[ix(lang)]];
  const nf = (v, lang, d = 6) => (Number.isFinite(v) ? (Math.abs(v) >= 1e6 || (v !== 0 && Math.abs(v) < 1e-5) ? MC.lossKit.txt(v, lang, 2) : G().KIT.num(+v.toPrecision(10), lang, d)) : '∞');

  /** Расстояние h (или |x|) на ползунке u: от r до r/1000, на бесконечности — от начала до 1000 начал. */
  const VIEWS = (p) => {
    const M = E.dataOf(p).lm;
    if (p.kind === 'path') return ['plot', 'map', 'ring', 'table'];
    if (p.kind === 'eps') return ['plot', 'err', 'table'];
    if (p.kind === 'dq') return ['plot', 'zoom', 'quot', 'table'];
    const parts = ['trig', 'expo', 'lhop'].includes(p.kind) ? ['parts'] : [];
    return ['plot', M.pt.inf ? 'far' : 'zoom'].concat(parts, 'table');
  };
  const viewOf = (p, v) => (VIEWS(p).includes(v) ? v : 'plot');
  function knownFn(p) {
    const st = G().stOf(p);
    return (key) => !key || !!st.ok[key] || !!(st.seen && st.seen[key]);
  }
  const keysOf = (p) => E.dataOf(p).steps.map((s) => s.key);
  /** Функция задачи и её окно. */
  function model(p) {
    const D = E.dataOf(p);
    const M = D.lm;
    const inf = M.pt.inf;
    const sg = inf ? Math.sign(M.pt.v) : 0;
    const f = p.kind === 'dq' ? (x) => E.ev(M.plan.f, { x }) : p.kind === 'path' ? null : (x) => E.evalAt(M, x);
    const r0 = { look: 2, algebra: 2.5, sides: 3, trig: 1.2, expo: 0.9, lhop: 1.4, squeeze: 0.5, dq: 1.6, eps: 1 }[p.kind] || 2;
    const x0 = p.kind === 'lhop' ? 1 : p.kind === 'squeeze' ? 1 : 1;
    const x1 = { infty: 30, expo: 30, lhop: 60, squeeze: 40, seq: 24, look: 30, algebra: 30 }[p.kind] || 30;
    return { D, M, inf, sg, f, a: inf ? null : M.pt.v, r: r0, x0, x1 };
  }
  const fz = (x) => +x.toPrecision(6);
  const two = (x) => +x.toPrecision(2); // сдвиг метки — с двумя значащими цифрами: f(2,8), а не f(2,79947)
  /** «= 2,5» или «≈ 2,6667»: пять знаков, округлённое названо округлённым. */
  const eqn = (v, lang) => (Math.abs(+v.toFixed(5) - v) > 1e-9 * Math.max(1, Math.abs(v)) ? R` \approx ` : ' = ') + G().KIT.ntex(v, lang, 5);

  function frame(p, key, o) {
    const lang = o.lang || 'ru';
    const known = o.known || (() => true);
    const keys = keysOf(p);
    const at = keys.indexOf(key);
    const see = (k) => known(k) && keys.indexOf(k) >= 0 && (at < 0 || keys.indexOf(k) <= at);
    return { lang, X: TX(lang), known, see, at, keys, W: Math.min(720, o.width || 560), n: (v, d) => nf(v, lang, d), u: o.u == null ? 0.35 : o.u };
  }
  const leg = (items) => H('p', { class: 'lm-leg' }, items.filter(Boolean).map(([c, t]) => H('span', {}, H('i', { class: c }), t)));
  const out = (svg, legend, cap, live) => H('div', { class: 'lm-fig' }, legend && legend.length ? leg(legend) : null, svg, live || null, cap ? H('p', { class: 'lm-cap' }, MC.fig.rich(cap)) : null);
  const live = (t) => H('p', { class: 'lm-live', 'aria-live': 'off' }, MC.fig.rich(t));
  const near = (a, r) => (x) => Math.abs(x - a) < r * 1e-6;

  /* ------------------------------------ график ------------------------------------ */
  /** Кривые задачи в окне xr: слева и справа от точки — свои цвета. */
  function curves(p, Q, F, xr) {
    const M = Q.M;
    if (Q.inf || p.kind === 'dq' || p.kind === 'eps') return [{ f: Q.f, cls: Q.inf ? (p.kind === 'squeeze' ? 'c-m thin' : 'c-m') : '' , dense: 2 }];
    const a = Q.a;
    const h = near(a, Q.r);
    const g = (x) => (h(x) ? NaN : Q.f(x));
    if (p.kind === 'sides') {
      const G0 = M.plan;
      const shut = G0.inK && !F.see(keysOf(p)[1]) ? G0.inK : null; // часть с буквой k — после того, как k найдено
      return [shut === 'l' ? null : { f: (x) => E.ev(G0.L, { x }), cls: 'c-l', xr: [xr[0], a - Q.r * 1e-6] }, shut === 'r' ? null : { f: (x) => E.ev(G0.R, { x }), cls: 'c-r', xr: [a + Q.r * 1e-6, xr[1]] }].filter(Boolean);
    }
    const dense = p.kind === 'squeeze' ? 6 : 2;
    return [{ f: g, cls: 'c-l' + (dense > 2 ? ' thin' : ''), xr: [xr[0], a - (xr[1] - xr[0]) * 1e-6], dense }, { f: g, cls: 'c-r' + (dense > 2 ? ' thin' : ''), xr: [a + (xr[1] - xr[0]) * 1e-6, xr[1]], dense }];
  }
  /** Есть ли у функции сторона: корень или логарифм бывают определены только с одной. */
  const sidesOf = (Q) => [-1, 1].filter((s) => Number.isFinite(Q.f(Q.a + s * Q.r * 1e-3)) && Number.isFinite(Q.f(Q.a + s * Q.r * 0.03)));
  function limMarks(p, Q, F) {
    const M = Q.M;
    const o = { hl: [], dots: [] };
    const fin = M.final;
    if (p.kind === 'sides') {
      const G0 = M.plan;
      const kk = !G0.inK || F.see(keysOf(p)[1]);
      const inL = G0.left;
      const inR = G0.right;
      if (F.see('l')) {
        if (inL.kind === 'num' && (G0.inK !== 'l' || kk)) o.dots.push({ x: Q.a, y: inL.v, cls: 'l', open: true, r: 5.5 });
        if (inR.kind === 'num' && (G0.inK !== 'r' || kk)) o.dots.push({ x: Q.a, y: inR.v, cls: 'r', open: true, r: 5.5 });
      }
      if (M.fa != null && Number.isFinite(M.fa) && F.see('e')) o.dots.push({ x: Q.a, y: M.fa, cls: 'v', r: 4.5 });
      return o;
    }
    if (!F.see(fin) || M.L.kind !== 'num') return o;
    o.hl.push({ y: M.L.v, cls: 'lim', label: 'L' });
    if (!Q.inf) o.dots.push({ x: Q.a, y: M.L.v, cls: 'lim', open: M.fa == null, r: 5.5 });
    return o;
  }
  function plotView(p, key, F, zoom) {
    const Q = model(p);
    const T = F.X;
    const M = Q.M;
    const mk = limMarks(p, Q, F);
    if (Q.inf) {
      const x1 = zoom ? 10 ** (1 + 4 * F.u) : Q.x1;
      const xr = [zoom ? x1 / 20 : Q.x0 * 0.2, x1].map((x) => x * Q.sg).sort((a, b) => a - b);
      const x = zoom ? x1 * Q.sg : Q.sg * Q.x0 * (Q.x1 / Q.x0) ** F.u;
      const fs = squeezeCurves(p, Q, F).concat(curves(p, Q, F, xr), lhCurve(p, Q, F));
      const y = Q.f(x);
      const dots = zoom ? [] : [{ x, y, cls: 'r', r: 5.5 }];
      const svg = C.pic({ W: F.W, xr, fs, hl: mk.hl, dots, xl: 'x', yl: 'f(x)', nf: (v) => F.n(v, 4), alt: T.alt(T[zoom ? 'far' : 'plot']), seg: zoom ? [] : [{ x1: x, y1: y, x2: 0, y2: y, cls: 'dsh' }].filter((s) => Number.isFinite(s.y1)) });
      return out(svg, legendOf(p, Q, F), zoom ? T.cFar : p.kind === 'squeeze' ? (F.see('f') ? T.cSq : T.cSqP) : p.kind === 'lhop' && F.see('r1') ? T.cLh2 : T.cInf, F.see(M.final) && !zoom ? live('$x = ' + G().KIT.ntex(fz(x), F.lang, 3) + R`,\quad f(x) = ` + G().KIT.ntex(y, F.lang, 5) + '$') : null);
    }
    const r = zoom ? Q.r / 10 ** (3.5 * F.u) : Q.r;
    const xr = [Q.a - r, Q.a + r];
    const S = p.kind === 'sides' ? [-1, 1] : sidesOf(Q);
    const fs = squeezeCurves(p, Q, F).concat(curves(p, Q, F, xr), lhCurve(p, Q, F));
    const h = two(Q.r * 0.9 / 10 ** (3 * F.u));
    const at = (s) => (p.kind === 'sides' ? E.ev(s < 0 ? M.plan.L : M.plan.R, { x: Q.a + s * h }) : Q.f(Q.a + s * h));
    const vis = (s) => !(p.kind === 'sides' && M.plan.inK === (s < 0 ? 'l' : 'r') && !F.see(keysOf(p)[1]));
    const dots = mk.dots.concat(zoom ? [] : S.filter(vis).map((s) => ({ x: Q.a + s * h, y: at(s), cls: s < 0 ? 'l' : 'r', r: 5.5, need: false })));
    let yr = null;
    if (zoom) {
      // обе оси растянуты одинаково: высота окна уменьшается во столько же раз, что и ширина
      const lim = p.kind === 'sides' ? M.plan.lim : M.L;
      const [lo, hi] = C.range(curves(p, Q, F, [Q.a - Q.r, Q.a + Q.r]).map((q) => Object.assign({}, q, { xr: q.cls.startsWith('c-l') ? [Q.a - Q.r, Q.a - Q.r * 1e-5] : [Q.a + Q.r * 1e-5, Q.a + Q.r] })), [Q.a - Q.r, Q.a + Q.r], mk.dots.map((d) => d.y));
      const k = 10 ** (3.5 * F.u);
      if (lim && lim.kind === 'num') { const half = Math.max(hi - lim.v, lim.v - lo); yr = [lim.v - half / k, lim.v + half / k]; }
    }
    const svg = C.pic({ W: F.W, xr, yr, fs, hl: mk.hl, dots, vl: [{ x: Q.a, cls: 'pt' }], xl: 'x', yl: 'f(x)', nf: (v) => F.n(v, 6), alt: T.alt(T[zoom ? 'zoom' : 'plot']), seg: zoom ? [] : S.filter(vis).map((s) => ({ x1: Q.a + s * h, y1: at(s), x2: Q.a, y2: at(s), cls: 'dsh' })).filter((q) => Number.isFinite(q.y1)) });
    const K = G().KIT;
    const nums = !zoom && F.see(M.final) ? live(S.map((s) => '$f(' + K.ntex(fz(Q.a + s * h), F.lang, 6) + ')' + eqn(at(s), F.lang) + '$').join(' &emsp; ').replace(/&emsp;/g, '\u2003')) : null;
    const cap = zoom ? ((p.kind === 'sides' ? M.plan.lim : M.L).kind === 'num' ? T.cZoom : T.cZoomN) : p.kind === 'squeeze' ? (F.see('f') ? T.cSq : T.cSqP) : p.kind === 'lhop' && F.see('r1') ? T.cLh2 : p.kind === 'sides' && M.plan.inK && !F.see(keysOf(p)[1]) ? T.kq : S.length > 1 ? T.cPlot : T.cOne;
    return out(svg, legendOf(p, Q, F), cap, nums);
  }
  const R = String.raw;
  function squeezeCurves(p, Q, F) {
    if (p.kind !== 'squeeze' || !F.see('f')) return [];
    return [{ f: (x) => E.ev(Q.M.plan.A, { x }), cls: 'c-b' }, { f: (x) => E.ev(Q.M.plan.B, { x }), cls: 'c-b' }];
  }
  function lhCurve(p, Q, F) {
    if (p.kind !== 'lhop') return [];
    const rs = Q.M.plan.rounds.filter((_, i) => F.see('r' + (i + 1)));
    if (!rs.length) return [];
    const z = rs[rs.length - 1];
    const g = (x) => E.ev(z.A1, { x }) / E.ev(z.B1, { x });
    return [{ f: g, cls: 'c-e dash' }];
  }
  function legendOf(p, Q, F) {
    const T = F.X;
    const L = Q.M.L.kind === 'num' && F.see(Q.M.final) ? [['lim', T.lim]] : [];
    if (Q.inf) return [['m', T.fn]].concat(p.kind === 'squeeze' && F.see('f') ? [['b', T.low + ', ' + T.upp]] : [], p.kind === 'lhop' && F.see('r1') ? [['e', T.lh]] : [], L);
    const S = p.kind === 'sides' ? [-1, 1] : sidesOf(Q);
    return S.map((s) => (s < 0 ? ['l', T.l] : ['r', T.r])).concat(p.kind === 'sides' && F.see('e') && Number.isFinite(Q.M.fa) ? [['v', T.val]] : [], p.kind === 'squeeze' && F.see('f') ? [['b', T.low + ', ' + T.upp]] : [], p.kind === 'lhop' && F.see('r1') ? [['e', T.lh]] : [], L);
  }

  /* ------------------------------------ последовательность ------------------------------------ */
  function seqView(p, key, F, zoom) {
    const Q = model(p);
    const T = F.X;
    const G0 = Q.M.plan;
    const top = Math.round(zoom ? 10 ** (1 + 3 * F.u) : Math.min(60, Math.max(24, G0.N ? G0.N + 6 : 24)));
    const from = zoom ? Math.max(1, Math.round(top / 20)) : 1;
    const step = Math.max(1, Math.floor((top - from) / 60) | 1); // нечётный шаг: видны и чётные, и нечётные номера
    const pts = [];
    for (let n = from; n <= top; n += step) pts.push({ x: n, y: G0.a(n), cls: G0.alt ? (n % 2 ? 'r' : 'l') : 'm', r: top - from > 40 ? 3 : 4 });
    const L = G0.L;
    const end = F.see('l') && L.kind === 'num';
    const N = F.see('n') && G0.N ? G0.N : null;
    const svg = C.pic({ W: F.W, xr: [from - (top - from) * 0.02, top + (top - from) * 0.02], fs: [], dots: pts, yr: C.range([], [0, 1], pts.map((q) => q.y).concat(end ? [L.v - G0.eps * (zoom ? 0 : 1), L.v + G0.eps * (zoom ? 0 : 1)] : [])), hl: end ? [{ y: L.v, cls: 'lim', label: 'L' }] : [], bandY: end ? [L.v - G0.eps, L.v + G0.eps, 'eps'] : null, vl: N ? [{ x: N, cls: 'win', label: 'N = ' + N }] : [], xl: 'n', yl: 'aₙ', nf: (v) => F.n(v, 5), alt: T.alt(T[zoom ? 'far' : 'plot']) });
    return out(svg, (G0.alt ? [['l', T.ev], ['r', T.od]] : [['m', 'aₙ']]).concat(end ? [['lim', T.lim], ['eps', T.band]] : []), zoom ? T.cFar : T.cSeq);
  }

  /* ------------------------------------ ε и δ ------------------------------------ */
  function epsView(p, key, F, err) {
    const Q = model(p);
    const T = F.X;
    const G0 = Q.M.plan;
    const r = Math.max(G0.dmax * 3, G0.d * 3);
    const xr = [G0.a - r, G0.a + r];
    const bx = [];
    if (F.see('e')) bx.push([G0.a - G0.dmax, G0.a + G0.dmax, 'max']);
    if (F.see('d')) bx.push([G0.a - G0.d, G0.a + G0.d, 'win']);
    const h = two(r * 0.95 / 10 ** (2 * F.u));
    const g = err ? (x) => Math.abs(Q.f(x) - G0.L) : Q.f;
    const dots = [-1, 1].map((s) => ({ x: G0.a + s * h, y: g(G0.a + s * h), cls: s < 0 ? 'l' : 'r', r: 5, need: false }));
    const lk = F.see('l');
    if (lk && !err) dots.push({ x: G0.a, y: G0.L, cls: 'lim', r: 5, open: true });
    const fs = err ? [{ f: (x) => (x > G0.a ? NaN : g(x)), cls: 'c-l' }, { f: (x) => (x < G0.a ? NaN : g(x)), cls: 'c-r' }] : [{ f: (x) => (x > G0.a ? NaN : g(x)), cls: 'c-l' }, { f: (x) => (x < G0.a ? NaN : g(x)), cls: 'c-r' }];
    const svg = C.pic({ W: F.W, xr, fs, dots, bandX: bx, bandY: lk ? (err ? [0, G0.eps || G0.e, 'eps'] : [G0.L - G0.e, G0.L + G0.e, 'eps']) : null, hl: err ? [{ y: G0.e, cls: 'win', label: 'ε', at: 'l' }] : lk ? [{ y: G0.L, cls: 'lim', label: 'L' }] : [], vl: [{ x: G0.a, cls: 'pt' }], xl: 'x', yl: err ? '|f(x) − L|' : 'f(x)', nf: (v) => F.n(v, 5), alt: T.alt(T[err ? 'err' : 'plot']) });
    const K = G().KIT;
    const x = G0.a + h;
    const e = Math.abs(Q.f(x) - G0.L);
    return out(svg, [['l', T.l], ['r', T.r]].concat(lk ? [['eps', T.band]] : [], bx.length ? [['win', T.win]] : []), err ? T.cErr : T.cEps, F.see('e') ? live(R`$|x - a| = ` + K.ntex(fz(h), F.lang, 5) + R`,\quad |f(x) - L|` + eqn(e, F.lang) + (e < G0.e ? ' < ' : R` \ge `) + R`\varepsilon$`) : null);
  }

  /* ------------------------------------ производная ------------------------------------ */
  function dqView(p, key, F, view) {
    const Q = model(p);
    const T = F.X;
    const G0 = Q.M.plan;
    const K = G().KIT;
    const D = (h) => (Q.f(G0.a + h) - G0.fa) / h;
    if (view === 'quot') {
      const r = Q.r;
      const h = two(r * 0.9 / 10 ** (3 * F.u));
      const end = F.see('e');
      const g = (s) => (x) => (s * x > r * 1e-6 ? D(x) : NaN);
      const svg = C.pic({ W: F.W, xr: [-r, r], fs: [{ f: g(-1), cls: 'c-l' }, { f: g(1), cls: 'c-r' }], dots: [{ x: -h, y: D(-h), cls: 'l', r: 5.5, need: false }, { x: h, y: D(h), cls: 'r', r: 5.5, need: false }, end ? { x: 0, y: G0.K, cls: 'lim', open: true, r: 5.5 } : null].filter((d) => d && Number.isFinite(d.y)), hl: end ? [{ y: G0.K, cls: 'lim', label: 'f′(a)' }] : [], vl: [{ x: 0, cls: 'pt' }], xl: 'h', yl: 'D(h)', nf: (v) => F.n(v, 5), alt: T.alt(T.quot) });
      return out(svg, [['l', 'h < 0'], ['r', 'h > 0']].concat(end ? [['lim', T.lim]] : []), T.cQuot, end ? live('$D(' + K.ntex(fz(h), F.lang, 5) + ')' + eqn(D(h), F.lang) + R`,\quad D(` + K.ntex(fz(-h), F.lang, 5) + ')' + eqn(D(-h), F.lang) + '$') : null);
    }
    const zoom = view === 'zoom';
    const k = zoom ? 10 ** (3 * F.u) : 1;
    const xr = [G0.a - Q.r / k, G0.a + Q.r / k];
    const h = zoom ? null : two(Q.r * 0.9 / 10 ** (2 * F.u));
    const line = (m, cls) => ({ f: (x) => G0.fa + m * (x - G0.a), cls });
    const see = F.see('n');
    const fs = [{ f: Q.f, cls: '' }].concat(F.see('e') ? [line(G0.K, 'c-t')] : [], h && see ? [line(D(h), 'c-s')] : []);
    const base = C.range([{ f: Q.f }], [G0.a - Q.r, G0.a + Q.r]);
    const half = Math.max(base[1] - G0.fa, G0.fa - base[0]) / k;
    const svg = C.pic({ W: F.W, xr, yr: zoom ? [G0.fa - half, G0.fa + half] : base, fs, dots: [{ x: G0.a, y: G0.fa, cls: 'v', r: 5.5 }].concat(h ? [{ x: G0.a + h, y: Q.f(G0.a + h), cls: 'r', r: 5.5 }] : []), xl: 'x', yl: 'f(x)', nf: (v) => F.n(v, 5), alt: T.alt(T[view]) });
    return out(svg, [['m', T.fn]].concat(h && see ? [['s', T.sec]] : [], F.see('e') ? [['t', T.tan]] : []), zoom ? T.cZoom : T.cDq, h && see ? live('$h = ' + K.ntex(fz(h), F.lang, 5) + R`,\quad D(h)` + eqn(D(h), F.lang) + '$') : null);
  }

  /* ------------------------------------ два пути ------------------------------------ */
  /** Плоскость сверху: цвет — значение F(x, y), линии — пути ps = [t → [x, y]], точки на них — при параметре ±t. */
  function mapSvg({ W, F, ps, t, nf: n$, alt }) {
    const pad = 28;
    const S = W - 2 * pad;
    const PX = (x) => pad + ((x + 1) / 2) * S;
    const PY = (y) => pad + ((1 - y) / 2) * S;
    const svg = MC.svg('svg', { viewBox: `0 0 ${W} ${W}`, width: W, height: W, class: 'em-plane lm-plane lm-map', role: 'img', 'aria-label': alt });
    const add = (t, a, x) => { const e = MC.svg(t, a); if (x != null) e.textContent = x; svg.append(e); return e; };
    const n = W < 380 ? 32 : 44;
    const vals = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [x, y] = [-1 + (2 * (i + 0.5)) / n, -1 + (2 * (j + 0.5)) / n]; vals.push([i, j, F(x, y)]); }
    const srt = vals.map((v) => Math.abs(v[2])).filter(Number.isFinite).sort((a, b) => a - b);
    const m = srt[Math.floor(srt.length * 0.96)] || 1;
    vals.forEach(([i, j, v]) => { if (Number.isFinite(v)) add('rect', { x: pad + (i * S) / n, y: pad + ((n - 1 - j) * S) / n, width: S / n, height: S / n, 'shape-rendering': 'crispEdges', class: v < 0 ? 'hn' : 'hp', opacity: (Math.min(1, Math.abs(v) / m) * 0.62).toFixed(3) }); });
    add('line', { x1: pad, x2: W - pad, y1: PY(0), y2: PY(0), class: 'ax' });
    add('line', { x1: PX(0), x2: PX(0), y1: pad, y2: W - pad, class: 'ax' });
    [-1, 1].forEach((v) => { add('text', { x: PX(v), y: W - 9, class: 'tk', 'text-anchor': 'middle' }, n$(v)); add('text', { x: pad - 6, y: PY(v) + 4, class: 'tk', 'text-anchor': 'end' }, n$(v)); });
    add('text', { x: W - 12, y: PY(0) + 4, class: 'tk nm', 'text-anchor': 'middle' }, 'x');
    add('text', { x: PX(0), y: 18, class: 'tk nm', 'text-anchor': 'middle' }, 'y');
    ps.forEach((P, i) => {
      const L = Array.from({ length: 81 }, (_, k) => P(-1 + k / 40)).filter(([x, y]) => Math.abs(x) <= 1 && Math.abs(y) <= 1);
      if (L.length) add('path', { d: 'M' + L.map(([x, y]) => PX(x).toFixed(1) + ' ' + PY(y).toFixed(1)).join('L'), class: 'curve k' + i });
      [-t, t].forEach((z) => { const [x, y] = P(z); if (Math.abs(x) <= 1 && Math.abs(y) <= 1) add('circle', { cx: PX(x), cy: PY(y), r: 5, class: 'lm-dot k' + i }); });
    });
    add('circle', { cx: PX(0), cy: PY(0), r: 5, class: 'lm-dot v open' });
    return svg;
  }
  function pathView(p, key, F, view) {
    const Q = model(p);
    const T = F.X;
    const G0 = Q.M.plan;
    const K = G().KIT;
    const see = (i) => F.see('p' + (i + 1));
    const names = G0.ps.map((_, i) => ['k' + i, T.path(i + 1)]);
    if (view === 'plot') {
      const t = two(0.95 / 10 ** (3 * F.u));
      const g = (q) => (x) => (Math.abs(x) < 1e-6 ? NaN : E.ev(q.g0, { t: x }));
      const fs = G0.ps.map((q, i) => ({ f: g(q), cls: 'k' + i }));
      const dots = G0.ps.flatMap((q, i) => [-t, t].map((x) => ({ x, y: g(q)(x), cls: 'k' + i, r: 5, need: false })).concat(see(i) && q.lim.kind === 'num' ? [{ x: 0, y: q.lim.v, cls: 'k' + i, open: true, r: 6 }] : []));
      return out(C.pic({ W: F.W, xr: [-1, 1], fs, dots, vl: [{ x: 0, cls: 'pt' }], xl: 't', yl: 'f', nf: (v) => F.n(v, 4), alt: T.alt(T.plot) }), names, T.cPath);
    }
    if (view === 'ring') {
      const r = 10 ** (-3 * F.u);
      const f = (d) => G0.F(r * Math.cos((d * Math.PI) / 180), r * Math.sin((d * Math.PI) / 180));
      const big = C.range([{ f: (d) => G0.F(Math.cos((d * Math.PI) / 180), Math.sin((d * Math.PI) / 180)) }], [0, 360]);
      return out(C.pic({ W: F.W, xr: [0, 360], yr: big, fs: [{ f, cls: 'c-m', dense: 3 }], hl: F.see('e') && G0.L.kind === 'num' ? [{ y: G0.L.v, cls: 'lim', label: 'L' }] : [], xl: '°', yl: 'f', nf: (v) => F.n(v, 4), alt: T.alt(T.ring) }), null, T.cRing, live('$r = ' + K.ntex(fz(r), F.lang, 5) + '$'));
    }
    const svg = mapSvg({ W: Math.min(F.W, 400), F: G0.F, ps: G0.ps.map((q) => (z) => [E.ev(q.x, { t: z }), E.ev(q.y, { t: z })]), t: two(0.95 / 10 ** (2 * F.u)), nf: F.n, alt: T.alt(T.map) });
    return out(svg, names.concat([['hp', T.pos], ['hn', T.neg]]), T.cMap);
  }

  /* ------------------------------------ части ------------------------------------ */
  function partsView(p, key, F) {
    const Q = model(p);
    const T = F.X;
    const M = Q.M;
    const xr = Q.inf ? [Q.x0 * 0.2 * Q.sg, Q.x1 * Q.sg].sort((a, b) => a - b) : [Q.a - Q.r, Q.a + Q.r];
    const o = { W: F.W, xr, xl: 'x', nf: (v) => F.n(v, 4), alt: T.alt(T.parts), vl: Q.inf ? [] : [{ x: Q.a, cls: 'pt' }] };
    const of = (a) => (x) => E.ev(a, { x });
    if (p.kind === 'trig') {
      const q = M.plan.q.slice(0, 3);
      const fs = q.flatMap((z, i) => [{ f: of(z.ast), cls: 'k' + i }].concat(F.see('q') ? [{ f: of(z.eq), cls: 'k' + i + ' dash' }] : []));
      return out(C.pic(Object.assign(o, { fs })), q.map((z, i) => ['k' + i, X.toText(z.ast)]).concat(F.see('q') ? [['e', T.eq]] : []), F.see('q') ? T.cTrig : T.cTrigP);
    }
    if (p.kind === 'expo') {
      const g = M.plan;
      const pr = F.see('u');
      const fs = [{ f: of(g.b), cls: 'k0' }].concat(pr ? [{ f: (x) => (Math.abs(x) < 1e-6 && !Q.inf ? NaN : E.ev(g.u, { x }) * E.ev(g.w, { x })), cls: 'k1' }] : []);
      return out(C.pic(Object.assign(o, { fs, hl: [{ y: 1, cls: 'win', label: '1', at: 'l' }].concat(pr ? [{ y: g.c.v, cls: 'lim', label: 'c' }] : []) })), [['k0', T.base]].concat(pr ? [['k1', T.uv]] : []), T.cExpo);
    }
    const z = M.plan.rounds[0] || { A: M.plan.A, B: M.plan.B };
    return out(C.pic(Object.assign(o, { fs: [{ f: of(z.A), cls: 'k0' }, { f: of(z.B), cls: 'k1' }] })), [['k0', T.num], ['k1', T.den]], T.cLhop);
  }

  /* ------------------------------------ таблица ------------------------------------ */
  /** Строки таблицы: {head, rows: [[аргумент, значения…]], L: [пределы по столбцам], keys: [шаг, открывающий столбец]}. */
  function tableOf(p) {
    const Q = model(p);
    const M = Q.M;
    const hs = [1, 0.1, 0.01, 0.001, 0.0001];
    const lim = (r) => (r && r.kind === 'num' ? r.v : NaN);
    if (p.kind === 'path') { const g = M.plan; return { head: ['t'].concat(g.ps.map((_, i) => ['path', i + 1])), rows: hs.map((t) => [t].concat(g.ps.map((q) => E.ev(q.g0, { t })))), L: g.ps.map((q) => lim(q.lim)), keys: g.ps.map((_, i) => 'p' + (i + 1)) }; }
    if (p.kind === 'seq') { const g = M.plan; return { head: ['n', 'aₙ'], rows: [1, 2, 3, 10, 11, 100, 101, 1000, 10000].map((n) => [n, g.a(n)]), L: [lim(g.L)], keys: ['l'] }; }
    if (p.kind === 'dq') { const g = M.plan; const d = (h) => (Q.f(g.a + h) - g.fa) / h; return { head: ['h', 'D(−h)', 'D(h)'], rows: hs.map((h) => [h, d(-h), d(h)]), L: [g.K, g.K], keys: ['e', 'e'] }; }
    if (p.kind === 'eps') { const g = M.plan; return { head: ['h', '|f(a−h) − L|', '|f(a+h) − L|'], rows: [2, 1, 0.5, 0.1, 0.01].map((k) => +(k * g.dmax).toPrecision(4)).map((h) => [h, Math.abs(Q.f(g.a - h) - g.L), Math.abs(Q.f(g.a + h) - g.L)]), L: [0, 0], keys: ['e', 'e'], eps: g.e }; }
    if (Q.inf) return { head: ['x', 'f(x)'], rows: [10, 100, 1000, 1e4, 1e5].map((x) => [x * Q.sg, Q.f(x * Q.sg)]), L: [lim(M.L)], keys: [M.final] };
    if (p.kind === 'sides') { const g = M.plan; return { head: ['h', 'f(a−h)', 'f(a+h)'], rows: hs.map((h) => [h, E.ev(g.L, { x: Q.a - h }), E.ev(g.R, { x: Q.a + h })]), L: [lim(g.left), lim(g.right)], keys: g.inK ? [keysOf(p)[1], keysOf(p)[1]] : ['l', 'l'] }; }
    return { head: ['h', 'f(a−h)', 'f(a+h)'], rows: hs.map((h) => [h, Q.f(Q.a - h), Q.f(Q.a + h)]), L: [lim(M.L.left && M.L.left.kind ? M.L.left : M.L), lim(M.L.right && M.L.right.kind ? M.L.right : M.L)], keys: p.kind === 'look' ? ['l', 'r'] : [M.final, M.final] };
  }
  function tableView(p, key, F) {
    const T = F.X;
    const Z = tableOf(p);
    const cell = (v, i) => {
      if (!F.see(Z.keys[i])) return H('td', { class: 'q' }, '?');
      if (!Number.isFinite(v)) return H('td', { class: 'q' }, T.dash);
      const L = Z.L[i];
      const small = Math.abs(v) < 1e7 && (Math.abs(v) >= 1e-6 || v === 0 || Number.isFinite(L));
      if (Z.eps != null) return H('td', { class: v < Z.eps - 1e-12 ? 'ok' : 'no' }, F.n(v, 6));
      if (!small) return H('td', {}, F.n(v, 3));
      const s = v.toFixed(Math.abs(v) > 9999 && !Number.isFinite(L) ? 0 : 6).replace(/^-(0\.0*)$/, '$1');
      const k = Number.isFinite(L) ? C.digits(v, L, 6) : 0;
      const w = (t) => (F.lang === 'en' ? t : t.replace('.', ',')).replace('-', '−');
      return H('td', {}, k > 0 ? H('b', {}, w(s.slice(0, k))) : null, w(s.slice(k)));
    };
    const head = Z.head.map((t) => (Array.isArray(t) ? T[t[0]](t[1]) : t));
    const any = Z.keys.some((k) => F.see(k));
    return H('div', { class: 'lm-fig' }, H('div', { class: 'tk-scroll' }, H('table', { class: 'tk-tab lm-tab' }, H('thead', {}, H('tr', {}, head.map((t, i) => H('th', { class: i && head.length > 2 ? (p.kind === 'path' ? 'k' + (i - 1) : i === 1 ? 'l' : 'r') : null }, t)))), H('tbody', {}, Z.rows.map((r) => H('tr', {}, H('td', {}, F.n(r[0], 8)), r.slice(1).map(cell)))))),
      H('p', { class: 'lm-cap' }, MC.fig.rich(!any ? T.shut : Z.eps != null ? T.cErr : Z.L.some(Number.isFinite) ? T.cTab : T.cTabN)));
  }

  /** Лист расшифровки показывает рисунок у каждого блока: пусть они будут разными — график, приближение, таблица. */
  function sheetView(p, key) {
    const D = E.dataOf(p);
    const L = [...new Set(D.steps.map((s) => s.block))];
    const i = L.indexOf((D.steps.find((s) => s.key === key) || {}).block);
    const V = VIEWS(p);
    return i <= 0 ? V[0] : i === L.length - 1 ? 'table' : V[Math.min(i, V.length - 2)];
  }
  function netSvg(p, t, key, o = {}) {
    const F = frame(p, key, o);
    const v = viewOf(p, o.view || sheetView(p, key));
    if (v === 'table') return tableView(p, key, F);
    if (v === 'parts') return partsView(p, key, F);
    if (p.kind === 'path') return pathView(p, key, F, v);
    if (p.kind === 'dq') return dqView(p, key, F, v);
    if (p.kind === 'eps') return epsView(p, key, F, v === 'err');
    if (p.kind === 'seq') return seqView(p, key, F, v === 'far');
    return plotView(p, key, F, v !== 'plot');
  }
  /** Подпись ползунка вида; null — у вида его нет. */
  const slideOf = (p, v, T) => (v === 'table' || v === 'parts' || (p.kind === 'seq' && v === 'plot') ? null : v === 'zoom' ? T.sZoom : v === 'far' || (E.dataOf(p).lm.pt.inf && v === 'plot') ? T.sFar : v === 'ring' ? T.sRing : p.kind === 'dq' ? T.sH : T.sNear);

  function mount(host, p, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const T = TX(lang);
    const el = H('div', { class: 'nn-fig em-fig ls-fig lm-figure' });
    host.replaceChildren(el);
    const fig = MC.fig.shell(el, { kicker: T.kicker, title: T.title });
    const pref = Object.assign({ view: null }, MC.storage.get('limit-view', {}) || {});
    const views = VIEWS(p);
    let view = viewOf(p, pref.view);
    let u = 0.35;
    const plan = new Map(G().plan(p, 'guided', lang).map((s) => [s.key, s]));
    let keys = keysOf(p);
    let key = keys[0];
    let timer = null;
    const known = knownFn(p);
    const seg = H('div', { class: 'tr-seg nn-phase', role: 'radiogroup', 'aria-label': T.view }, views.map((v) => {
      const b = H('button', { type: 'button', role: 'radio', 'data-v': v }, T[v]);
      b.addEventListener('click', () => { view = v; MC.storage.set('limit-view', { view }); draw(); });
      return b;
    }));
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
    const sl = MC.fig.slider({ label: T.sNear, min: 0, max: 1, step: 0.01, value: u, fmt: () => '', oninput: (v) => { u = +v; paint(); } });
    const slab = sl.el.querySelector('label, .fig-label, span');
    const slBox = H('div', { class: 'lm-slide' }, sl.el);
    fig.plot.append(wrap);
    fig.controls.append(slBox, H('div', { class: 'nn-fig-ctl' }, seg), H('div', { class: 'cn-win', role: 'toolbar', 'aria-label': T.step }, prevB, playB, nextB, name));
    let w0 = 0;
    function paint() {
      w0 = wrap.clientWidth;
      wrap.replaceChildren(netSvg(p, 0, key, { lang, known, view, u, width: (w0 || 560) - 2 }));
    }
    function draw() {
      keys = keysOf(p);
      if (!keys.includes(key)) key = keys[keys.length - 1];
      seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === view)));
      const s = slideOf(p, view, T);
      slBox.hidden = !s;
      if (s && slab) slab.textContent = s;
      const inp = sl.el.querySelector('input');
      if (s && inp) inp.setAttribute('aria-label', s);
      paint();
      name.replaceChildren(MC.fig.rich(keys.indexOf(key) + 1 + ' / ' + keys.length + ' · ' + ((plan.get(key) || {}).title || '')));
      prevB.disabled = key === keys[0];
      nextB.disabled = last();
    }
    const ro = root.ResizeObserver ? new root.ResizeObserver(() => { if (Math.abs(wrap.clientWidth - w0) > 24) paint(); }) : null;
    if (ro) ro.observe(wrap);
    draw();
    return {
      update(k) { keys = keysOf(p); if (k && keys.includes(k)) key = k; else if (k == null) { const st = G().stOf(p); if (keys.every((q) => st.ok[q])) key = keys[keys.length - 1]; } draw(); },
      select() { draw(); },
      destroy() { stop(); if (ro) ro.disconnect(); },
    };
  }

  MC.limitViews = { mount, netSvg, knownFn, keysOf, VIEWS, model, tableOf, mapSvg, nf, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
