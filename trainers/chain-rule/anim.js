/* =====================================================================================
 * Анимации примера тренажёра «Цепное правило»: «Пример» — как функция ведёт себя (график рисуется вслед за
 * точкой, затем таблица значений), «Решение» — разбор по шагам (звенья и их производные, касательная к графику
 * и график производной, таблица: произведение производных звеньев против разностной производной).
 *
 * Данные (exampleData, solutionData) — чистые функции, их проверяет tests/js/anim.test.js; числа берутся из тех
 * же формул, что проверяет тренажёр (chainAnswer, lessonOf), и каждая строка таблицы решения сверяется с
 * разностной производной. Рисунок — mount(host, problem, {lang, done}) на MC.Plot; движок — requestAnimationFrame
 * с «Пуск/Пауза», «Сначала», ползунком хода и переходом к шагу. prefers-reduced-motion — сразу конечный кадр.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const E = () => MC.expr;
  const TR = () => MC.trainer.chainRule._pure;
  const H = (...a) => MC.h(...a);

  const STR = {
    ru: {
      title: 'Анимация', toggle: 'Показать или скрыть анимацию',
      tabs: { example: 'Пример', solution: 'Решение' },
      play: 'Пуск', pause: 'Пауза', restart: 'Сначала', scrub: 'Ход анимации',
      locked: 'Анимация решения откроется после верного ответа или «Показать решение».',
      stages: { graph: 'График', table: 'Таблица', links: 'Звенья', rule: 'Правило', answer: 'Ответ', tangent: 'Касательная' },
      ex1: (f, v) => 'Точка бежит по оси $' + v + '$: для каждого $' + v + '$ считаем $' + f + '$ и рисуем график.',
      ex2: 'Таблица значений: те же точки графика числами — каждую строку видно на рисунке.',
      fixed: (list) => 'Остальные переменные закреплены: ' + list + '.',
      point: (pt) => 'Точка задачи: ' + pt + '.',
      sol1: 'Шаг 1. Раскладываем функцию на звенья и берём производную каждого звена по его переменной.',
      sol1Mixed: 'Шаг 1. Главное правило — и производная каждой части.',
      sol1Plain: 'Шаг 1. Производная по правилам дифференцирования.',
      sol2: (f, v) => 'Шаг 2. Производная — это наклон касательной: касательная скользит по графику $' + f + '$, а внизу её наклон рисует график $' + f + "'(" + v + ')$.',
      sol3: 'Шаг 3. Проверка таблицей: в каждой точке произведение производных звеньев совпадает с разностной производной — ответ верен.',
      sol3Mixed: 'Шаг 3. Проверка таблицей: в каждой точке значение по правилу совпадает с разностной производной — ответ верен.',
      sol3Plain: 'Шаг 3. Проверка таблицей: в каждой точке ответ совпадает с разностной производной.',
      product: 'Произведение', byRule: 'По правилу', byAnswer: 'По ответу', quotient: 'Разностная',
      quotientTitle: 'Разностная производная (f(x+h) − f(x−h)) / 2h при малом h — определение производной числом',
      slope: 'наклон касательной', tangent: 'касательная', value: 'значение',
      plotF: (f) => 'График функции ' + f, plotD: (f) => 'График производной ' + f + '′',
      tableLabel: 'Таблица значений',
    },
    en: {
      title: 'Animation', toggle: 'Show or hide the animation',
      tabs: { example: 'Problem', solution: 'Solution' },
      play: 'Play', pause: 'Pause', restart: 'Restart', scrub: 'Animation progress',
      locked: 'The solution animation opens after a correct answer or “Show the solution”.',
      stages: { graph: 'Graph', table: 'Table', links: 'Links', rule: 'Rule', answer: 'Answer', tangent: 'Tangent' },
      ex1: (f, v) => 'A point runs along the $' + v + '$ axis: for every $' + v + '$ we compute $' + f + '$ and draw the graph.',
      ex2: 'Table of values: the same points of the graph as numbers — every row can be seen in the picture.',
      fixed: (list) => 'The other variables are fixed: ' + list + '.',
      point: (pt) => 'The point of the problem: ' + pt + '.',
      sol1: 'Step 1. Split the function into links and differentiate each link with respect to its own variable.',
      sol1Mixed: 'Step 1. The main rule — and the derivative of each part.',
      sol1Plain: 'Step 1. The derivative by the differentiation rules.',
      sol2: (f, v) => 'Step 2. The derivative is the slope of the tangent: the tangent slides along the graph of $' + f + '$, and below, its slope draws the graph of $' + f + "'(" + v + ')$.',
      sol3: 'Step 3. Check with a table: at every point the product of the link derivatives equals the difference quotient — the answer is correct.',
      sol3Mixed: 'Step 3. Check with a table: at every point the value by the rule equals the difference quotient — the answer is correct.',
      sol3Plain: 'Step 3. Check with a table: at every point the answer equals the difference quotient.',
      product: 'Product', byRule: 'By the rule', byAnswer: 'By the answer', quotient: 'Difference',
      quotientTitle: 'Difference quotient (f(x+h) − f(x−h)) / 2h for small h — the definition of the derivative as a number',
      slope: 'slope of the tangent', tangent: 'tangent', value: 'value',
      plotF: (f) => 'Graph of ' + f, plotD: (f) => 'Graph of the derivative ' + f + '′',
      tableLabel: 'Table of values',
    },
    uz: {
      title: 'Animatsiya', toggle: 'Animatsiyani ko‘rsatish yoki yashirish',
      tabs: { example: 'Misol', solution: 'Yechim' },
      play: 'Boshlash', pause: 'To‘xtatish', restart: 'Boshidan', scrub: 'Animatsiya borishi',
      locked: 'Yechim animatsiyasi to‘g‘ri javobdan yoki «Yechimni ko‘rsatish»dan keyin ochiladi.',
      stages: { graph: 'Grafik', table: 'Jadval', links: 'Bo‘g‘inlar', rule: 'Qoida', answer: 'Javob', tangent: 'Urinma' },
      ex1: (f, v) => 'Nuqta $' + v + '$ o‘qi bo‘ylab yuguradi: har bir $' + v + '$ uchun $' + f + '$ ni hisoblaymiz va grafikni chizamiz.',
      ex2: 'Qiymatlar jadvali: grafikning o‘sha nuqtalari sonlarda — har bir qatorni rasmda ko‘rish mumkin.',
      fixed: (list) => 'Qolgan o‘zgaruvchilar qotirilgan: ' + list + '.',
      point: (pt) => 'Masala nuqtasi: ' + pt + '.',
      sol1: '1-qadam. Funksiyani bo‘g‘inlarga ajratamiz va har bir bo‘g‘inning o‘z o‘zgaruvchisi bo‘yicha hosilasini olamiz.',
      sol1Mixed: '1-qadam. Asosiy qoida — va har bir qismning hosilasi.',
      sol1Plain: '1-qadam. Differensiallash qoidalari bo‘yicha hosila.',
      sol2: (f, v) => '2-qadam. Hosila — urinmaning qiyaligi: urinma $' + f + '$ grafigi bo‘ylab siljiydi, pastda esa uning qiyaligi $' + f + "'(" + v + ')$ grafigini chizadi.',
      sol3: '3-qadam. Jadval bilan tekshirish: har bir nuqtada bo‘g‘inlar hosilalarining ko‘paytmasi ayirmali hosilaga teng — javob to‘g‘ri.',
      sol3Mixed: '3-qadam. Jadval bilan tekshirish: har bir nuqtada qoida bo‘yicha qiymat ayirmali hosilaga teng — javob to‘g‘ri.',
      sol3Plain: '3-qadam. Jadval bilan tekshirish: har bir nuqtada javob ayirmali hosilaga teng.',
      product: 'Ko‘paytma', byRule: 'Qoida bo‘yicha', byAnswer: 'Javob bo‘yicha', quotient: 'Ayirmali',
      quotientTitle: 'Ayirmali hosila (f(x+h) − f(x−h)) / 2h kichik h da — hosilaning son bilan ta’rifi',
      slope: 'urinma qiyaligi', tangent: 'urinma', value: 'qiymat',
      plotF: (f) => f + ' funksiya grafigi', plotD: (f) => f + '′ hosila grafigi',
      tableLabel: 'Qiymatlar jadvali',
    },
  };
  const S = (lang) => STR[lang] || STR.ru;

  /* ------------------------------------ числа ------------------------------------ */
  const round = (x, d = 2) => Math.round(x * 10 ** d) / 10 ** d;
  function fmt(x, lang, d = 4) {
    const prev = MC.lang;
    MC.lang = lang;
    try {
      return MC.util && MC.util.fmt ? MC.util.fmt(x, d) : String(Number(x.toFixed(d)));
    } finally {
      MC.lang = prev;
    }
  }
  const texNum = (x, lang, d = 4) => fmt(x, lang, d).replace(/,/g, '{,}').replace(/−/g, '-');
  function niceStep(span, count) {
    const raw = span / Math.max(1, count);
    const pow = Math.pow(10, Math.floor(Math.log10(raw)));
    const err = raw / pow;
    return (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * pow;
  }

  /** По какой переменной идёт рисунок и где закреплены остальные: точка задачи, иначе середина отрезка. */
  function sweepOf(p) {
    const v = p.wrt;
    const r = p.vars.find((q) => q.name === v) || { min: -2, max: 2 };
    const pt = {};
    (p.point || []).forEach((q) => (pt[q.name] = q.value));
    const fixed = {};
    // без точки задачи — на трети пути от середины к правому краю, круглым числом: в середине (часто 0) срез бывает
    // вырожденным (sin(x²y) при y = 0 — прямая)
    for (const q of p.vars) if (q.name !== v) fixed[q.name] = Number.isFinite(pt[q.name]) ? pt[q.name] : Math.round((q.min + 0.75 * (q.max - q.min)) * 2) / 2;
    return { v, fixed, x: [r.min, r.max], x0: Number.isFinite(pt[v]) ? pt[v] : null };
  }
  const at = (sw, x) => Object.assign({}, sw.fixed, { [sw.v]: x });

  /** Кривая по n точкам и устойчивая область по y (3–97 % значений с полями; далёкие точки — разрыв). */
  function curve(f, sw, n = 240) {
    const pts = [];
    const vals = [];
    for (let k = 0; k <= n; k++) {
      const x = sw.x[0] + ((sw.x[1] - sw.x[0]) * k) / n;
      const y = f(at(sw, x));
      const ok = E().finite(y);
      pts.push(ok ? [x, y] : null);
      if (ok) vals.push(y);
    }
    if (!vals.length) return null;
    vals.sort((a, b) => a - b);
    let lo = vals[Math.floor(vals.length * 0.03)];
    let hi = vals[Math.min(vals.length - 1, Math.ceil(vals.length * 0.97))];
    if (!(hi - lo > 1e-9)) {
      lo -= 1;
      hi += 1;
    }
    const pad = (hi - lo) * 0.14;
    lo -= pad;
    hi += pad;
    if (lo > 0 && lo < (hi - lo) * 0.25) lo = -(hi - lo) * 0.04; // ось x видна, если график почти касается её
    if (hi < 0 && -hi < (hi - lo) * 0.25) hi = (hi - lo) * 0.04;
    const span = hi - lo;
    return { pts: pts.map((q) => (q && q[1] > lo - 3 * span && q[1] < hi + 3 * span ? q : null)), y: [lo, hi] };
  }

  /** Удобные x для таблицы: круглые значения внутри отрезка, где все fs конечны; точка задачи — всегда. */
  function tableXs(sw, fs, count = 6) {
    const [a, b] = sw.x;
    const step = niceStep(b - a, count);
    let xs = [];
    for (let x = Math.ceil(a / step - 1e-9) * step; x <= b + 1e-9; x += step) xs.push(+x.toPrecision(10));
    xs = xs.map((x) => (Math.abs(x) < step * 1e-9 ? 0 : x)).filter((x) => fs.every((f) => E().finite(f(at(sw, x)))));
    if (xs.length > 7) {
      const k = Math.ceil(xs.length / 7);
      xs = xs.filter((_, i) => i % k === 0);
    }
    if (sw.x0 !== null && !xs.some((x) => Math.abs(x - sw.x0) < 1e-9) && fs.every((f) => E().finite(f(at(sw, sw.x0))))) xs.push(sw.x0);
    return xs.sort((p, q) => p - q);
  }

  /** «Пример»: {sweep, f: кривая, rows: [{x, y}], x0: {x, y} | null, fname, fixedText}. */
  function exampleData(p, lang = 'ru') {
    const c = E().compile(p.fn.expr, p.fn.args);
    if (!c.ok) return null;
    const sw = sweepOf(p);
    const f = curve(c.eval, sw);
    if (!f) return null;
    const rows = tableXs(sw, [c.eval]).map((x) => ({ x, y: c.eval(at(sw, x)) }));
    const y0 = sw.x0 !== null ? c.eval(at(sw, sw.x0)) : NaN;
    return {
      sweep: sw, f, rows, fn: c.eval, name: p.fn.name,
      x0: E().finite(y0) ? { x: sw.x0, y: y0 } : null,
      fname: p.fn.name + '(' + p.fn.args.join(', ') + ')',
      fixedText: Object.entries(sw.fixed).map(([k, v]) => '$' + k + ' = ' + texNum(v, lang, 2) + '$').join(', '),
    };
  }

  /**
   * «Решение»: {sweep, f, d: кривые функции и производной, steps: {mode, items: [{tex, dtex}], lines: [tex]},
   * cols: [{tex, title?}], rows: [{x, cells: [число], ok}], x0}. Таблица: x, значения звеньев (от x наружу), производные
   * звеньев, их произведение и разностная производная; без цепочки — части, их производные и значение по правилу.
   */
  function solutionData(p, lang = 'ru') {
    const T = TR();
    const L = S(lang);
    const fc = E().compile(p.fn.expr, p.fn.args);
    const ac = E().compile(p.answer.expr, p.fn.args);
    if (!fc.ok || !ac.ok) return null;
    const sw = sweepOf(p);
    const f = curve(fc.eval, sw);
    const d = curve(ac.eval, sw);
    if (!f || !d) return null;
    const decimal = lang === 'en' ? '.' : ',';
    const lesson = T.lessonOf(p, lang);
    const quot = (s) => E().derivative(fc.eval, s, sw.v);
    const noEq = (t) => String(t).replace(/\s*=\s*$/, '');
    const lhs = noEq(lesson.lhs);
    const steps = { mode: 'plain', items: [], lines: [] };
    let cols = [];
    let calc = null; // s → [ячейки], последняя — значение производной по разбору
    if (lesson.chain) {
      const plan = T.chainPlan(p);
      const ans = T.chainAnswer(p, plan.length, lang);
      const rows = T.chainRows(p, ans.k);
      const ce = ans.chain.map((l, i) => E().compile(l.e, rows[i].vars));
      const cd = ans.chain.map((l, i) => E().compile(l.d, rows[i].vars));
      if (ce.every((q) => q.ok) && cd.every((q) => q.ok)) {
        steps.mode = 'chain';
        steps.items = lesson.chain.links.map((l) => ({ tex: l.out + ' = ' + l.etex, dtex: l.dlabel + ' = ' + l.dtex }));
        steps.lines = [lhs + ' = ' + lesson.chain.chainTex, '= ' + lesson.chain.productTex, lhs + ' = ' + lesson.chain.assembledTex, lhs + ' = ' + p.answer.tex];
        const inner = [];
        for (let i = ans.k - 1; i >= 1; i--) inner.push({ tex: rows[i].out });
        cols = inner.concat(rows.map((r) => ({ tex: r.dtex.replace(/\\dfrac/g, '\\tfrac') })), [{ tex: L.product, text: true }]);
        calc = (s) => {
          const vals = {};
          const fac = [];
          for (let i = ans.k - 1; i >= 0; i--) {
            const sc = i === ans.k - 1 ? s : Object.assign({}, sw.fixed, { [rows[i].in]: vals[rows[i].in] });
            vals[rows[i].out] = ce[i].eval(sc);
            fac[i] = cd[i].eval(sc);
          }
          const prod = fac.reduce((m, x) => m * x, 1);
          const out = [];
          for (let i = ans.k - 1; i >= 1; i--) out.push(vals[rows[i].out]);
          return out.concat(fac, [prod]);
        };
      }
    }
    if (!calc && lesson.mixed) {
      const top = (() => {
        let x = fc.ast;
        while (x.t === 'paren') x = x.a;
        return x;
      })();
      const bare = (x) => (x.t === 'paren' ? bare(x.a) : x);
      const parts = [bare(top.a), bare(top.b)].map((a) => {
        const g = E().compile(E().toText(a), p.fn.args);
        const dd = E().diff(a, sw.v);
        const dg = dd ? E().compile(E().toText(E().simplify(dd)), p.fn.args) : null;
        return g.ok && dg && dg.ok ? { g, dg } : null;
      });
      if (parts.every(Boolean)) {
        const m = lesson.mixed;
        const [gn, hn] = m.parts.map((q) => q.name);
        steps.mode = 'mixed';
        steps.items = m.parts.map((q) => ({ tex: q.name + ' = ' + q.tex, dtex: q.name + "' = " + q.dtex }));
        steps.lines = [lhs + ' = ' + m.ruleTex, lhs + ' = ' + p.answer.tex];
        cols = [{ tex: gn }, { tex: gn + "'" }, { tex: hn }, { tex: hn + "'" }, { tex: L.byRule, text: true }];
        const op = m.op;
        const sgn = top.t === 'sub' ? -1 : 1;
        calc = (s) => {
          const [G, dG, Hh, dH] = [parts[0].g.eval(s), parts[0].dg.eval(s), parts[1].g.eval(s), parts[1].dg.eval(s)];
          const r = op === 'mul' ? dG * Hh + G * dH : op === 'div' ? (dG * Hh - G * dH) / (Hh * Hh) : dG + sgn * dH;
          return [G, dG, Hh, dH, r];
        };
      }
    }
    if (!calc) {
      steps.lines = [lhs + ' = ' + p.answer.tex];
      cols = [{ tex: L.byAnswer, text: true }];
      calc = (s) => [ac.eval(s)];
    }
    if (p.kind === 'value' && p.point.length) steps.lines.push(noEq(T.answerLhs(p, lang)) + ' = ' + texNum(p.value, lang, 4));
    cols = [{ tex: sw.v }].concat(cols, [{ tex: L.quotient, text: true, title: L.quotientTitle }]);
    const xs = tableXs(sw, [fc.eval, ac.eval, (s) => calc(s).reduce((m, x) => m + x, 0), quot]);
    const rows = xs.map((x) => {
      const s = at(sw, x);
      const cells = calc(s);
      const q = quot(s);
      const val = cells[cells.length - 1];
      return { x, cells: [x].concat(cells, [q]), ok: E().close(val, q, 1e-5) && E().close(ac.eval(s), q, 1e-5) };
    });
    void decimal;
    const y0 = sw.x0 !== null ? fc.eval(at(sw, sw.x0)) : NaN;
    return {
      sweep: sw, f, d, steps, cols, rows, fn: fc.eval, dfn: ac.eval,
      x0: E().finite(y0) ? { x: sw.x0, y: y0, k: ac.eval(at(sw, sw.x0)) } : null,
      fname: p.fn.name, fixedText: Object.entries(sw.fixed).map(([k, v]) => '$' + k + ' = ' + texNum(v, lang, 2) + '$').join(', '),
    };
  }

  /* ------------------------------------ рисунок ------------------------------------ */
  const memo = new Map(); // ход анимации примера при перерисовке карточки: id:вкладка → t
  const DUR = { example: 9000, solution: 15000 };
  const STAGES = {
    example: [{ key: 'graph', from: 0, to: 0.62 }, { key: 'table', from: 0.62, to: 1 }],
    solution: [{ key: 'links', from: 0, to: 0.28 }, { key: 'tangent', from: 0.28, to: 0.72 }, { key: 'table', from: 0.72, to: 1 }],
  };
  const ease = (u) => (u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2);

  /**
   * Блок «Анимация» в карточке примера. o = {lang, done, tab, onTab(tab)}: done — решён или разобран (иначе вкладка
   * «Решение» закрыта), tab — открытая вкладка. Возвращает элемент; рисует, когда попадёт в документ.
   */
  function mount(p, o = {}) {
    const lang = o.lang || 'ru';
    const L = S(lang);
    const reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    let tab = o.tab === 'solution' && o.done ? 'solution' : 'example';
    const el = H('section', { class: 'tr-anim', 'aria-label': L.title });
    const tabs = H('div', { class: 'tr-tabs', role: 'tablist', 'aria-label': L.title });
    const tb = {};
    for (const k of ['example', 'solution']) {
      const locked = k === 'solution' && !o.done;
      const b = H('button', { type: 'button', role: 'tab', class: 'tr-tab', 'aria-selected': String(k === tab), disabled: locked ? true : null, title: locked ? L.locked : null }, L.tabs[k]);
      b.addEventListener('click', () => {
        if (tab === k) return;
        tab = k;
        Object.entries(tb).forEach(([kk, bb]) => bb.setAttribute('aria-selected', String(kk === tab)));
        if (o.onTab) o.onTab(tab);
        build(true);
      });
      tb[k] = b;
      tabs.appendChild(b);
    }
    // вид рисунка: 2D (графики), 3D (MC.Plot3D) и граф вычислений — animviews.js; без него остаётся только 2D
    const VW = MC.trainerAnimViews || null;
    const VL = VW ? VW.STR[lang] || VW.STR.ru : null;
    let space = null; // данные 3D, считаются один раз
    const spaceOf = () => (space === null ? (space = (VW && MC.Plot3D && VW.spaceData(p, lang)) || false) : space);
    let view = VW && (o.view === '3d' || o.view === 'graph') ? o.view : '2d';
    if (view === '3d' && !spaceOf()) view = '2d';
    const vb = {};
    const views = VW ? H('div', { class: 'tr-tabs tr-anim-views', role: 'group', 'aria-label': VL.viewAria }) : null;
    if (VW) {
      for (const k of ['2d', '3d', 'graph']) {
        const off = k === '3d' && !spaceOf();
        const b = H('button', { type: 'button', class: 'tr-tab', 'data-view': k, 'aria-pressed': String(k === view), disabled: off ? true : null, title: off ? VL.no3d : null }, VL.views[k]);
        b.addEventListener('click', () => {
          if (view === k) return;
          view = k;
          Object.entries(vb).forEach(([kk, bb]) => bb.setAttribute('aria-pressed', String(kk === view)));
          if (o.onView) o.onView(view);
          build(false);
        });
        vb[k] = b;
        views.appendChild(b);
      }
    }
    const playBtn = H('button', { type: 'button', class: 'icon-btn tr-anim-play', title: L.play, 'aria-label': L.play }, MC.ui.icon('play'));
    const restartBtn = H('button', { type: 'button', class: 'icon-btn', title: L.restart, 'aria-label': L.restart }, MC.ui.icon('reset'));
    const scrub = H('input', { type: 'range', class: 'tr-anim-scrub', min: '0', max: '1000', step: '1', value: '0', 'aria-label': L.scrub });
    const chips = H('div', { class: 'tr-anim-chips' });
    const caption = H('p', { class: 'tr-anim-cap', 'aria-live': 'polite' });
    const stage = H('div', { class: 'tr-anim-stage' });
    const lock = o.done ? null : H('p', { class: 'tr-anim-lock' }, L.locked);
    const toggle = H('button', { type: 'button', class: 'icon-btn tr-anim-toggle', title: L.toggle, 'aria-label': L.toggle, 'aria-expanded': String(o.open !== false) }, MC.ui.icon('arrow'));
    const body = H('div', { class: 'tr-anim-body' }, stage, caption, H('div', { class: 'tr-anim-ctl' }, playBtn, restartBtn, scrub, chips));
    el.append(H('div', { class: 'tr-anim-head' }, H('strong', { class: 'tr-work-title' }, L.title), tabs, views, toggle), ...[lock, body].filter(Boolean));
    let open = o.open !== false;
    el.classList.toggle('closed', !open);
    toggle.addEventListener('click', () => {
      open = !open;
      el.classList.toggle('closed', !open);
      toggle.setAttribute('aria-expanded', String(open));
      if (o.onToggle) o.onToggle(open);
      if (!open) setPlaying(false);
      else if (!started) start();
      else build(false);
    });

    let t = 0;
    let playing = false;
    let last = 0;
    let raf = 0;
    let draw = null;
    let stageKey = null;
    const key = () => (p.id || p.key || '') + ':' + tab;
    const rich = (text) => (MC.fig && MC.fig.rich ? MC.fig.rich(text) : document.createTextNode(text.replace(/\$/g, '')));
    const tex = (s, display) => {
      const n = H(display ? 'div' : 'span', { class: display ? 'tr-display' : null });
      MC.math.set(n, s, display);
      return n;
    };
    function setPlaying(on) {
      playing = on;
      playBtn.replaceChildren(MC.ui.icon(on ? 'pause' : 'play'));
      playBtn.title = on ? L.pause : L.play;
      playBtn.setAttribute('aria-label', playBtn.title);
      el.classList.toggle('playing', on);
      if (on) {
        if (t >= 1) t = 0;
        last = 0;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(frame);
      }
    }
    function frame(ts) {
      if (!el.isConnected) return setPlaying(false);
      if (playing) {
        if (last) t = Math.min(1, t + (ts - last) / DUR[tab]);
        last = ts;
        if (t >= 1) setPlaying(false);
      }
      paint();
      if (playing) raf = requestAnimationFrame(frame);
    }
    function paint() {
      memo.set(key(), t);
      scrub.value = String(Math.round(t * 1000));
      if (draw) draw(t);
      const st = STAGES[tab].find((s) => t < s.to) || STAGES[tab][STAGES[tab].length - 1];
      if (st.key !== stageKey) {
        stageKey = st.key;
        [...chips.children].forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.k === st.key)));
        if (draw && draw.caption) caption.replaceChildren(rich(draw.caption(st.key)));
      }
    }
    playBtn.addEventListener('click', () => setPlaying(!playing));
    restartBtn.addEventListener('click', () => {
      t = 0;
      setPlaying(true);
    });
    scrub.addEventListener('input', () => {
      setPlaying(false);
      t = Number(scrub.value) / 1000;
      paint();
    });

    function build(autoplay) {
      setPlaying(false);
      stage.replaceChildren();
      chips.replaceChildren();
      stageKey = null;
      const data = tab === 'example' ? exampleData(p, lang) : solutionData(p, lang);
      if (!data) {
        draw = null;
        return;
      }
      STAGES[tab].forEach((s, n) => {
        const c = H('button', { type: 'button', class: 'tr-anim-chip', 'data-k': s.key, 'aria-pressed': 'false' }, H('b', null, String(n + 1)), L.stages[s.key]);
        c.addEventListener('click', () => {
          t = s.from;
          setPlaying(true);
        });
        chips.appendChild(c);
      });
      draw = tab === 'example' ? exampleView(data) : solutionView(data);
      const saved = memo.get(key());
      t = reduce ? 1 : saved !== undefined ? saved : 0;
      paint();
      if (autoplay && !reduce && t < 1) setPlaying(true);
    }

    const width = () => Math.max(260, Math.min(720, stage.clientWidth || 600));
    // поле слева под самые длинные подписи делений по y (−1000, 0,25 …)
    const leftFor = (y, h) => {
      const ticks = MC.fig && MC.fig.ticks ? MC.fig.ticks(y[0], y[1], Math.max(3, Math.round((h - 44) / 60))) : [];
      const len = Math.max(1, ...ticks.map((v) => MC.util.fmt(v, 2).length));
      return { l: Math.max(36, Math.round(14 + 7.2 * len)) };
    };
    function plotBox(cls, label) {
      const host = H('div', { class: 'tr-anim-plot ' + cls, role: 'img', 'aria-label': label });
      stage.appendChild(host);
      return host;
    }
    const nearest = (pts, x) => {
      let best = null;
      for (const q of pts) if (q && (!best || Math.abs(q[0] - x) < Math.abs(best[0] - x))) best = q;
      return best;
    };
    const inY = (pl, y) => y >= pl.yd[0] && y <= pl.yd[1];
    function legend(items) {
      return H('div', { class: 'tr-cmp-keys tr-anim-keys' }, items.map(([cls, text]) => H('span', { class: 'tr-cmp-key' }, H('i', { class: 'tr-sw ' + cls, 'aria-hidden': 'true' }), rich(text))));
    }
    function tableOf(head, rows, cellFmt) {
      const trs = rows.map((r) => H('tr', null, cellFmt(r)));
      const tbl = H('table', { class: 'data tr-anim-table', 'aria-label': L.tableLabel }, H('thead', null, H('tr', null, head)), H('tbody', null, trs));
      const wrap = H('div', { class: 'table-wrap tr-anim-tw' }, tbl);
      return { wrap, trs };
    }
    function revealRows(trs, u) {
      const n = trs.length;
      const shown = u >= 1 ? n : Math.floor(u * (n + 0.999));
      trs.forEach((tr, i) => {
        tr.classList.toggle('pending', i >= shown);
        tr.classList.toggle('cur', u < 1 && i === shown - 1);
      });
      return shown - 1;
    }

    /** Подпись шага в виде 3D или «Граф» (тексты — animviews.js). */
    function altCaption(kind, k, D, fork) {
      const C = VL.cap[kind];
      const key = k === 'table' && tab === 'solution' ? 'table3' : k === 'tangent' && fork && C.tangentFork ? 'tangentFork' : k;
      return (C[key] || '') + (D.fixedText ? ' ' + L.fixed(D.fixedText) : '');
    }
    /** Рисунок вида 3D или «Граф» и его данные; null — вид недоступен (тогда 2D). */
    function altPicture(D) {
      const w = width();
      if (view === 'graph') {
        const G = VW.graphData(p, lang);
        if (!G) return null;
        const host = plotBox('alt', VL.graphAria);
        return { kind: 'graph', G, pic: VW.graphPicture(host, G, { lang, width: w }), fork: G.fork };
      }
      const S3 = spaceOf();
      if (!S3) return null;
      const host = plotBox('alt p3', VL.space);
      const pic = VW.spacePicture(host, S3, { lang, width: w, sweep: D.sweep, repaint: () => paint() });
      const G = VW.graphData(p, lang); // точка, где показываем касательную, — та же, что у графа
      const lb = S3.labels;
      const names = VL.legend[S3.kind](lb.x, lb.y, lb.z);
      const cls = S3.kind === 'curve' ? ['warm solid', 'accent', '', 'teal'] : S3.kind === 'path' ? ['warm solid', 'accent dash'] : ['accent', 'warm solid'];
      stage.appendChild(legend(names.map((t, i) => [cls[i], t])));
      return { kind: S3.kind, S3, pic, xStar: G ? G.x : null };
    }

    function exampleAltView(D, A) {
      const sw = D.sweep;
      const read = H('div', { class: 'tr-anim-read' });
      stage.appendChild(read);
      const head = [H('th', null, tex(sw.v)), H('th', null, tex(D.fname))];
      const tb = tableOf(head, D.rows, (r) => [H('td', null, fmt(r.x, lang, 3)), H('td', null, fmt(r.y, lang, 4))]);
      stage.appendChild(tb.wrap);
      const g = STAGES.example;
      const fn = (t) => {
        let st;
        if (t < g[0].to) {
          const x = sw.x[0] + (sw.x[1] - sw.x[0]) * ease(t / g[0].to);
          revealRows(tb.trs, 0);
          st = { x, traced: x, dots: [], tangent: false, fwd: 1, bwd: 0 };
        } else {
          const ri = revealRows(tb.trs, (t - g[1].from) / (g[1].to - g[1].from));
          const x = ri >= 0 && t < 1 ? D.rows[ri].x : D.x0 ? D.x0.x : A.G ? A.G.x : A.xStar !== undefined ? A.xStar : null;
          st = { x, traced: null, dots: D.rows.slice(0, ri + 1).map((r) => r.x), tangent: false, fwd: 1, bwd: 0 };
        }
        if (st.x === null && A.G) st.x = A.G.x;
        A.pic.draw(st);
        const txt = A.kind === 'graph' ? '' : A.pic.read(st);
        read.replaceChildren(txt ? rich(txt) : '');
      };
      fn.caption = (k) => altCaption(A.kind, k, D, A.fork) + (D.x0 && k === 'table' ? ' ' + L.point('$' + sw.v + ' = ' + texNum(D.x0.x, lang, 3) + '$') : '');
      return fn;
    }

    function exampleView(D) {
      if (view !== '2d') {
        const A = altPicture(D);
        if (A) return exampleAltView(D, A);
      }
      const w = width();
      const sw = D.sweep;
      const host = plotBox('', L.plotF(D.fname));
      const ph = w < 480 ? 230 : 290;
      const pl = new MC.Plot(host, { width: w, height: ph, x: sw.x, y: D.f.y, margin: leftFor(D.f.y, ph), label: L.plotF(D.fname) });
      pl.axes({ xLabel: sw.v, yLabel: D.fname });
      const read = H('div', { class: 'tr-anim-read' });
      stage.appendChild(read);
      const head = [H('th', null, tex(sw.v)), H('th', null, tex(D.fname))];
      const tb = tableOf(head, D.rows, (r) => [H('td', null, fmt(r.x, lang, 3)), H('td', null, fmt(r.y, lang, 4))]);
      stage.appendChild(tb.wrap);
      const g = STAGES.example;
      const fn = (t) => {
        pl.clear();
        let xt;
        let rowIdx = -1;
        if (t < g[0].to) {
          const u = ease(t / g[0].to);
          xt = sw.x[0] + (sw.x[1] - sw.x[0]) * u;
          pl.path(D.f.pts.filter((q) => !q || q[0] <= xt), 'curve');
          revealRows(tb.trs, 0);
        } else {
          pl.path(D.f.pts, 'curve');
          const u = (t - g[1].from) / (g[1].to - g[1].from);
          rowIdx = revealRows(tb.trs, u);
          tb.trs.forEach((tr, i) => i <= rowIdx && pl.dot(D.rows[i].x, D.rows[i].y, 'faint', 3.5));
          xt = rowIdx >= 0 && t < 1 ? D.rows[rowIdx].x : D.x0 ? D.x0.x : null;
        }
        let q = xt !== null && xt !== undefined ? nearest(D.f.pts.filter((r) => !r || r[0] <= xt + 1e-9), xt) : null;
        if (rowIdx >= 0 && t < 1) q = [D.rows[rowIdx].x, D.rows[rowIdx].y];
        if (t >= 1 && D.x0) q = [D.x0.x, D.x0.y];
        if (q && inY(pl, q[1])) {
          const y0 = pl.yd[0] <= 0 && pl.yd[1] >= 0 ? 0 : pl.yd[0];
          pl.seg(q[0], y0, q[0], q[1], 'guide');
          pl.dot(q[0], q[1], t >= 1 && D.x0 ? 'warm' : 'accent');
          read.replaceChildren(rich('$' + sw.v + ' = ' + texNum(q[0], lang, 3) + '$, $\\; ' + D.name + ' = ' + texNum(q[1], lang, 4) + '$'));
        } else if (t >= 1) read.replaceChildren();
      };
      fn.caption = (k) => (k === 'graph' ? L.ex1(D.fname, sw.v) : L.ex2) + (D.fixedText ? ' ' + L.fixed(D.fixedText) : '') + (D.x0 && k === 'table' ? ' ' + L.point('$' + sw.v + ' = ' + texNum(D.x0.x, lang, 3) + '$') : '');
      return fn;
    }

    function solutionView(D) {
      const w = width();
      const sw = D.sweep;
      const f = D.fname;
      const fv = f + '(' + sw.v + ')';
      const dv = f + "'(" + sw.v + ')';
      // шаг 1: звенья и производные
      const items = D.steps.items.map((it) => H('li', { class: 'tr-anim-step' }, tex(it.tex), it.dtex ? tex(it.dtex) : null));
      const lines = D.steps.lines.map((s) => H('div', { class: 'tr-anim-line' }, tex(s, true)));
      const box = H('div', { class: 'tr-anim-steps' }, items.length ? H('ol', null, items) : null, lines);
      stage.appendChild(box);
      const A = view !== '2d' ? altPicture(D) : null;
      if (A) return solutionAltView(D, A, items.concat(lines));
      // шаг 2: функция с касательной и производная под ней
      const h1 = plotBox('', L.plotF(fv));
      const th = w < 480 ? 200 : 250;
      const lh = w < 480 ? 150 : 180;
      const m = { l: Math.max(leftFor(D.f.y, th).l, leftFor(D.d.y, lh).l) }; // одна левая граница — общая ось x
      const top = new MC.Plot(h1, { width: w, height: th, x: sw.x, y: D.f.y, margin: m, label: L.plotF(fv) });
      top.axes({ xLabel: sw.v, yLabel: fv });
      const h2 = plotBox('low', L.plotD(f));
      const low = new MC.Plot(h2, { width: w, height: lh, x: sw.x, y: D.d.y, margin: m, label: L.plotD(f) });
      low.axes({ xLabel: sw.v, yLabel: dv });
      stage.appendChild(legend([['', '$' + fv + '$'], ['warm solid', L.tangent], ['accent', '$' + dv + '$']]));
      const read = H('div', { class: 'tr-anim-read' });
      stage.appendChild(read);
      // шаг 3: таблица
      const head = D.cols.map((c) => H('th', { title: c.title || null }, c.text ? c.tex : tex(c.tex)));
      head.push(H('th', { 'aria-label': '✓' }, ''));
      const tb = tableOf(head, D.rows, (r) => r.cells.map((v, i) => H('td', { class: i === r.cells.length - 1 || i === r.cells.length - 2 ? 'em' : null }, fmt(v, lang, i === 0 ? 3 : 4))).concat(H('td', { class: 'tr-anim-ok' + (r.ok ? '' : ' bad') }, r.ok ? '✓' : '✗')));
      stage.appendChild(tb.wrap);
      const g = STAGES.solution;
      const fn = (t) => {
        top.clear();
        low.clear();
        // шаг 1 — строки появляются по одной
        const all = items.concat(lines);
        const u1 = Math.min(1, t / g[0].to);
        const shown = t >= g[0].to ? all.length : Math.floor(u1 * (all.length + 0.999));
        all.forEach((n, i) => {
          n.classList.toggle('pending', i >= shown);
          n.classList.toggle('cur', t < g[0].to && i === shown - 1);
        });
        let xt = null;
        if (t < g[0].to) {
          top.path(D.f.pts, 'curve faint');
          revealRows(tb.trs, 0);
        } else if (t < g[1].to) {
          const u = ease((t - g[1].from) / (g[1].to - g[1].from));
          xt = sw.x[0] + (sw.x[1] - sw.x[0]) * u;
          top.path(D.f.pts, 'curve');
          low.path(D.d.pts.filter((q) => !q || q[0] <= xt), 'curve accent');
          revealRows(tb.trs, 0);
        } else {
          top.path(D.f.pts, 'curve');
          low.path(D.d.pts, 'curve accent');
          const u = (t - g[2].from) / (g[2].to - g[2].from);
          const ri = revealRows(tb.trs, u);
          tb.trs.forEach((tr, i) => i <= ri && low.dot(D.rows[i].x, D.rows[i].cells[D.rows[i].cells.length - 1], 'faint', 3.5));
          xt = ri >= 0 && t < 1 ? D.rows[ri].x : D.x0 ? D.x0.x : null;
        }
        if (xt === null) {
          read.replaceChildren();
          return;
        }
        const y = D.fn(at(sw, xt));
        const k = D.dfn(at(sw, xt));
        if (!E().finite(y) || !E().finite(k)) return;
        if (inY(top, y)) {
          top.lineSlope(xt, y, k, 'curve warm');
          top.dot(xt, y, 'warm');
        }
        top.seg(xt, top.yd[0], xt, top.yd[1], 'guide');
        low.seg(xt, low.yd[0], xt, low.yd[1], 'guide');
        if (inY(low, k)) low.dot(xt, k, 'accent');
        read.replaceChildren(rich('$' + sw.v + ' = ' + texNum(xt, lang, 3) + '$: ' + L.slope + ' $= ' + f + "'(" + texNum(xt, lang, 3) + ') = ' + texNum(k, lang, 4) + '$'));
      };
      fn.caption = (k) => (k === 'links' ? (D.steps.mode === 'chain' ? L.sol1 : D.steps.mode === 'mixed' ? L.sol1Mixed : L.sol1Plain)
        : k === 'tangent' ? L.sol2(f, sw.v)
          : D.steps.mode === 'chain' ? L.sol3 : D.steps.mode === 'mixed' ? L.sol3Mixed : L.sol3Plain) + (D.fixedText ? ' ' + L.fixed(D.fixedText) : '');
      return fn;
    }

    function solutionAltView(D, A, all) {
      const sw = D.sweep;
      const read = H('div', { class: 'tr-anim-read' });
      stage.appendChild(read);
      const head = D.cols.map((c) => H('th', { title: c.title || null }, c.text ? c.tex : tex(c.tex)));
      head.push(H('th', { 'aria-label': '✓' }, ''));
      const tb = tableOf(head, D.rows, (r) => r.cells.map((v, i) => H('td', { class: i === r.cells.length - 1 || i === r.cells.length - 2 ? 'em' : null }, fmt(v, lang, i === 0 ? 3 : 4))).concat(H('td', { class: 'tr-anim-ok' + (r.ok ? '' : ' bad') }, r.ok ? '✓' : '✗')));
      stage.appendChild(tb.wrap);
      const g = STAGES.solution;
      const x0 = A.G ? A.G.x : A.xStar !== undefined && A.xStar !== null ? A.xStar : D.x0 ? D.x0.x : null;
      const fn = (t) => {
        const u1 = Math.min(1, t / g[0].to);
        const shown = t >= g[0].to ? all.length : Math.floor(u1 * (all.length + 0.999));
        all.forEach((n, i) => {
          n.classList.toggle('pending', i >= shown);
          n.classList.toggle('cur', t < g[0].to && i === shown - 1);
        });
        let st;
        if (t < g[0].to) {
          revealRows(tb.trs, 0);
          st = A.G ? { x: x0, fwd: ease(u1), bwd: 0 } : { x: null, traced: null, dots: [], tangent: false };
        } else if (t < g[1].to) {
          revealRows(tb.trs, 0);
          const u = ease((t - g[1].from) / (g[1].to - g[1].from));
          st = A.G ? { x: x0, fwd: 1, bwd: u } : { x: sw.x[0] + (sw.x[1] - sw.x[0]) * u, traced: null, dots: [], tangent: true };
        } else {
          const ri = revealRows(tb.trs, (t - g[2].from) / (g[2].to - g[2].from));
          const x = ri >= 0 && t < 1 ? D.rows[ri].x : x0 !== null ? x0 : D.rows.length ? D.rows[0].x : null;
          st = { x, fwd: 1, bwd: 1, traced: null, dots: D.rows.slice(0, ri + 1).map((r) => r.x), tangent: true };
        }
        A.pic.draw(st);
        const txt = A.pic.read(st);
        read.replaceChildren(txt ? rich(txt) : '');
      };
      fn.caption = (k) => altCaption(A.kind, k, D, A.fork);
      return fn;
    }

    // рисуем, как только блок попал в документ (ширина берётся из контейнера); пуск — когда он виден на экране
    let started = false;
    let seen = false;
    const start = () => {
      if (started || !el.isConnected || !open) return;
      started = true;
      build(seen);
    };
    let tries = 0;
    const attach = () => {
      if (!el.isConnected) {
        if (++tries < 120) requestAnimationFrame(attach);
        return;
      }
      start();
      if (!root.IntersectionObserver) return;
      const io = new root.IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        seen = true;
        if (!started) start();
        else if (!playing && t < 1 && !reduce && open && draw) setPlaying(true);
      }, { threshold: 0.25 });
      io.observe(el);
    };
    requestAnimationFrame(attach);
    el._start = start;
    return el;
  }

  MC.trainerAnim = { STR, sweepOf, curve, tableXs, exampleData, solutionData, mount, _memo: memo };
})(typeof window !== 'undefined' ? window : globalThis);
