/* =====================================================================================
 * Рисунок задачи тренажёра «Градиентный спуск» (MC.gdViews): то, что ученик посчитал, сразу видно.
 *
 * Виды (переключатель над рисунком, запоминается в mc:gd-view):
 *   2D    — одна переменная: график f, точки x_t на нём, касательная и сдвиг −η f′(x_t) на оси;
 *           две переменные: линии уровня, путь P_0 → P_1 → …, стрелки −η∇f и инерции β(P_t − P_{t−1});
 *   3D    — поверхность z = f(x, y) (MC.Plot3D) и путь по ней; линии уровня и путь — на дне;
 *   Граф  — граф вычислений одного шага метода: что из чего считается, числа — для решённых шагов.
 * Под рисунком — график по формату: f(x_t) по шагам; q(η) с порогами 1/L, 2/(μ + L), 2/L; φ(η) = f(P − ηg)
 * с прямой Армихо. На рисунке только то, что ученик уже решил (или что показал тренажёр): рисунок не выдаёт ответ.
 * Каждый решённый шаг — шаг проигрывателя MC.anim.timeline (assets/js/timeline.js) с разбором шага (explain).
 * После решения задачи — «Что если?»: ползунки η (и β) и путь с новыми параметрами пунктиром.
 *
 * Чистые функции (opened, boxOf, levelsOf, stagesOf, graphOf, whatIf) — MC.gdViews._pure, тест gdtrainer.test.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const P = () => MC.gdTrainer._pure;
  const H = (...a) => MC.h(...a);
  const SV = (...a) => MC.svg(...a);

  const STR = {
    ru: {
      kicker: 'Рисунок',
      titles: { steps: 'Путь спуска', momentum: 'Путь спуска с инерцией', rate: 'Как шаг влияет на сходимость', armijo: 'Поиск шага по правилу Армихо' },
      views: { '2d': '2D', '3d': '3D', graph: 'Граф' }, viewAria: 'Вид рисунка', no3d: '3D — только для функций двух переменных',
      side: {
        f: 'Значение функции по шагам',
        q: 'Множитель $q(\\eta)$: во сколько раз за шаг сокращается расстояние до минимума',
        a: 'Значение $\\varphi(\\eta) = f(P - \\eta g)$ вдоль антиградиента и прямая Армихо',
      },
      wait: 'Решите первый шаг — путь появится на рисунке.',
      waitRate: 'Путь с шагом $\\eta$ появится, когда ответите, что будет при этом шаге.',
      waitQ: 'График откроется после шага «Гладкость и выпуклость».',
      waitA: 'График откроется, когда найдёте градиент в точке.',
      waitAfree: 'График откроется, когда найдёте принятый шаг.',
      stage: (t) => 'Шаг ' + (t + 1), stageRun: 'Спуск с шагом $\\eta$', stageTr: (k) => 'Проба ' + (k + 1),
      runDetail: (n) => 'Первые ' + n + ' шагов спуска с заданным $\\eta$.',
      ro: { t: 'шаг $t$', pt: 'точка', f: 'значение $f$', g: '$\\|\\nabla f\\|$', L: '$L$', mu: '$\\mu$', kappa: '$\\kappa$', q: '$q(\\eta)$', eta: '$\\eta$', val: '$\\varphi(\\eta)$', thr: 'порог' },
      whatIf: 'Что если?', whatIfNote: 'Меняйте параметры: пунктиром — путь с новыми значениями (40 шагов), задача не меняется.',
      eta: 'Шаг $\\eta$', beta: 'Инерция $\\beta$', reset: 'Как в задаче',
      verdict: (v) => 'С этими параметрами спуск ' + v + '.', unclear: 'на границе: не видно ни явной сходимости, ни расхождения',
      min: 'минимум', start: 'старт', ok: 'да', no: 'нет', accept: 'принят', shrink: 'меньше',
      graphAria: 'Граф вычислений одного шага', mapAria: 'Линии уровня функции и путь спуска', plotAria: 'График функции и точки спуска', spaceAria: 'Поверхность функции и путь спуска; рисунок можно вращать',
      rotate: 'Поверните рисунок мышью или пальцем; двойной щелчок — исходный вид.',
      legend: { grad: 'сдвиг $-\\eta\\nabla f$', mom: 'инерция $\\beta(P_t - P_{t-1})$', path: 'путь', ghost: 'путь «что если»', arm: 'прямая Армихо $f(P) - c\\eta\\|g\\|^2$', tan: 'касательная $f(P) - \\eta\\|g\\|^2$' },
      gl: { x: 'точка', g: 'градиент', s: 'сдвиг', v: 'инерция', y: 'точка заглядывания', nx: 'новая точка', f: 'значение', H: 'гессиан', L: 'гладкость', mu: 'выпуклость', k: 'число обусловленности', thr: 'порог', opt: 'лучший шаг', q: 'множитель', qo: 'лучший множитель', t: 'шагов', P: 'точка', fP: 'значение', g2: 'квадрат длины', trial: 'проба', fa: 'значение', th: 'порог', ok: 'условие' },
    },
    en: {
      kicker: 'Figure',
      titles: { steps: 'The descent path', momentum: 'The descent path with momentum', rate: 'How the step affects convergence', armijo: 'The Armijo step search' },
      views: { '2d': '2D', '3d': '3D', graph: 'Graph' }, viewAria: 'Figure view', no3d: '3D is only for functions of two variables',
      side: {
        f: 'The function value step by step',
        q: 'The factor $q(\\eta)$: how many times the distance to the minimum shrinks per step',
        a: 'The value $\\varphi(\\eta) = f(P - \\eta g)$ along the antigradient and the Armijo line',
      },
      wait: 'Solve the first step — the path will appear in the figure.',
      waitRate: 'The path with step $\\eta$ appears once you say what happens with this step.',
      waitQ: 'The chart opens after the step “Smoothness and convexity”.',
      waitA: 'The chart opens once you find the gradient at the point.',
      waitAfree: 'The chart opens once you find the accepted step.',
      stage: (t) => 'Step ' + (t + 1), stageRun: 'Descent with step $\\eta$', stageTr: (k) => 'Trial ' + (k + 1),
      runDetail: (n) => 'The first ' + n + ' descent steps with the given $\\eta$.',
      ro: { t: 'step $t$', pt: 'point', f: 'value $f$', g: '$\\|\\nabla f\\|$', L: '$L$', mu: '$\\mu$', kappa: '$\\kappa$', q: '$q(\\eta)$', eta: '$\\eta$', val: '$\\varphi(\\eta)$', thr: 'threshold' },
      whatIf: 'What if?', whatIfNote: 'Change the parameters: the dashed line is the path with the new values (40 steps); the problem stays the same.',
      eta: 'Step $\\eta$', beta: 'Momentum $\\beta$', reset: 'As in the problem',
      verdict: (v) => 'With these parameters the descent ' + v + '.', unclear: 'is on the boundary: neither clear convergence nor divergence',
      min: 'minimum', start: 'start', ok: 'yes', no: 'no', accept: 'accepted', shrink: 'shrink',
      graphAria: 'The computation graph of one step', mapAria: 'Level curves of the function and the descent path', plotAria: 'The graph of the function and the descent points', spaceAria: 'The surface of the function and the descent path; the figure can be rotated',
      rotate: 'Rotate the figure with the mouse or a finger; double-click restores the view.',
      legend: { grad: 'shift $-\\eta\\nabla f$', mom: 'momentum $\\beta(P_t - P_{t-1})$', path: 'path', ghost: '“what if” path', arm: 'Armijo line $f(P) - c\\eta\\|g\\|^2$', tan: 'tangent $f(P) - \\eta\\|g\\|^2$' },
      gl: { x: 'point', g: 'gradient', s: 'shift', v: 'momentum', y: 'look-ahead point', nx: 'new point', f: 'value', H: 'Hessian', L: 'smoothness', mu: 'convexity', k: 'condition number', thr: 'threshold', opt: 'best step', q: 'factor', qo: 'best factor', t: 'steps', P: 'point', fP: 'value', g2: 'squared length', trial: 'trial', fa: 'value', th: 'threshold', ok: 'condition' },
    },
    uz: {
      kicker: 'Rasm',
      titles: { steps: 'Tushish yo‘li', momentum: 'Inersiyali tushish yo‘li', rate: 'Qadam yaqinlashishga qanday ta’sir qiladi', armijo: 'Armixo qoidasi bo‘yicha qadam izlash' },
      views: { '2d': '2D', '3d': '3D', graph: 'Graf' }, viewAria: 'Rasm ko‘rinishi', no3d: '3D — faqat ikki o‘zgaruvchili funksiyalar uchun',
      side: {
        f: 'Funksiya qiymati qadamlar bo‘yicha',
        q: '$q(\\eta)$ ko‘paytuvchisi: minimumgacha masofa har qadamda necha marta qisqaradi',
        a: 'Antigradiyent bo‘ylab $\\varphi(\\eta) = f(P - \\eta g)$ qiymati va Armixo to‘g‘ri chizig‘i',
      },
      wait: 'Birinchi qadamni yeching — yo‘l rasmda paydo bo‘ladi.',
      waitRate: '$\\eta$ qadamli yo‘l shu qadamda nima bo‘lishini aytganingizda paydo bo‘ladi.',
      waitQ: 'Grafik «Silliqlik va qavariqlik» qadamidan keyin ochiladi.',
      waitA: 'Grafik nuqtadagi gradiyentni topganingizda ochiladi.',
      waitAfree: 'Grafik qabul qilingan qadamni topganingizda ochiladi.',
      stage: (t) => (t + 1) + '-qadam', stageRun: '$\\eta$ qadam bilan tushish', stageTr: (k) => (k + 1) + '-sinov',
      runDetail: (n) => 'Berilgan $\\eta$ bilan tushishning dastlabki ' + n + ' qadami.',
      ro: { t: '$t$ qadam', pt: 'nuqta', f: '$f$ qiymati', g: '$\\|\\nabla f\\|$', L: '$L$', mu: '$\\mu$', kappa: '$\\kappa$', q: '$q(\\eta)$', eta: '$\\eta$', val: '$\\varphi(\\eta)$', thr: 'chegara' },
      whatIf: 'Agar…?', whatIfNote: 'Parametrlarni o‘zgartiring: punktir — yangi qiymatlar bilan yo‘l (40 qadam); masala o‘zgarmaydi.',
      eta: '$\\eta$ qadam', beta: '$\\beta$ inersiya', reset: 'Masaladagidek',
      verdict: (v) => 'Bu parametrlar bilan tushish ' + v + '.', unclear: 'chegarada: aniq yaqinlashish ham, uzoqlashish ham ko‘rinmaydi',
      min: 'minimum', start: 'boshlanish', ok: 'ha', no: 'yo‘q', accept: 'qabul', shrink: 'kamaytirish',
      graphAria: 'Bitta qadamning hisoblash grafi', mapAria: 'Funksiyaning sath chiziqlari va tushish yo‘li', plotAria: 'Funksiya grafigi va tushish nuqtalari', spaceAria: 'Funksiya sirti va tushish yo‘li; rasmni aylantirish mumkin',
      rotate: 'Rasmni sichqoncha yoki barmoq bilan aylantiring; ikki marta bosish — dastlabki ko‘rinish.',
      legend: { grad: '$-\\eta\\nabla f$ siljish', mom: '$\\beta(P_t - P_{t-1})$ inersiya', path: 'yo‘l', ghost: '«agar» yo‘li', arm: 'Armixo to‘g‘ri chizig‘i $f(P) - c\\eta\\|g\\|^2$', tan: 'urinma $f(P) - \\eta\\|g\\|^2$' },
      gl: { x: 'nuqta', g: 'gradiyent', s: 'siljish', v: 'inersiya', y: 'oldindan qarash nuqtasi', nx: 'yangi nuqta', f: 'qiymat', H: 'gessian', L: 'silliqlik', mu: 'qavariqlik', k: 'shartlilik soni', thr: 'chegara', opt: 'eng yaxshi qadam', q: 'ko‘paytuvchi', qo: 'eng yaxshi ko‘paytuvchi', t: 'qadam', P: 'nuqta', fP: 'qiymat', g2: 'uzunlik kvadrati', trial: 'sinov', fa: 'qiymat', th: 'chegara', ok: 'shart' },
    },
  };
  const S = (lang) => STR[lang] || STR.ru;
  const finite = (x) => typeof x === 'number' && Number.isFinite(x);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const sub = (n) => String(n).split('').map((c) => (c === '-' ? '₋' : SUB[+c] || c)).join('');

  /* =================================================================================
   * Чистые функции
   * ================================================================================= */
  /**
   * Что уже открыто на рисунке: {its — число решённых шагов подряд, verdict, curv, thr, q, count, ag, trials — число
   * открытых проб Армихо, acc, done}. Шаг открыт, когда он решён или показан (st.ok = 1 | 2).
   */
  function opened(p, mode = 'guided') {
    const ok = (p.st && p.st.ok) || {};
    const is = (k) => ok[k] === 1 || ok[k] === 2;
    const pr = P().progress(p, mode);
    // шаги спуска: по условию и добавленные учеником («Создать следующий шаг»)
    const total = P().totalSteps(p);
    let its = 0;
    while (its < total && is('it' + its)) its++;
    const D = P().data(p);
    let trials = 0;
    if (p.kind === 'armijo' && D && D.arm) {
      if (is('acc')) trials = D.arm.trials.length;
      else while (trials < D.arm.trials.length && is('tr' + trials)) trials++;
    }
    return {
      its, trials, done: pr.done, total,
      // «что было бы дальше» (пунктир, точки после шагов) — только когда пройдены и добавленные шаги: иначе это подсказка
      preview: pr.done && its >= total,
      verdict: is('verdict') || pr.done, curv: is('curv') || pr.done, thr: is('thr') || pr.done, q: is('q') || pr.done,
      count: is('count') || pr.done, ag: is('ag') || pr.done, acc: is('acc') || pr.done,
    };
  }

  /** Точки, которые должны поместиться в рисунок (все, не только открытые: масштаб не прыгает по ходу решения). */
  function keyPoints(p) {
    const D = P().data(p);
    const pts = [p.x0.slice()];
    if (D.run) D.run.X.slice(0, p.kind === 'rate' ? 14 : P().totalSteps(p) + 1).forEach((x) => pts.push(x));
    if (D.long && D.verdict !== 'diverge' && p.kind !== 'rate') D.long.X.slice(0, 12).forEach((x) => pts.push(x));
    if (D.quad && D.quad.xstar) pts.push(D.quad.xstar);
    if (D.arm) D.arm.trials.forEach((t) => pts.push(t.P));
    if (D.run && D.method === 'nag') D.run.Y.forEach((y) => pts.push(y));
    return pts.filter((x) => x.every(finite) && x.every((v) => Math.abs(v) < 1e6));
  }

  /** Область рисунка: {x: [a, b], y: [a, b]} — для одной переменной y — значения f, для двух — вторая координата. */
  function boxOf(p) {
    const D = P().data(p);
    const pts = keyPoints(p);
    const span = (vs, minW) => {
      let a = Math.min(...vs);
      let b = Math.max(...vs);
      const w = Math.max(b - a, minW);
      const c = (a + b) / 2;
      a = c - w / 2;
      b = c + w / 2;
      const pad = 0.18 * (b - a);
      return [a - pad, b + pad];
    };
    if (D.n === 1) {
      const xs = pts.map((x) => x[0]);
      const x = span(xs, 1);
      const fs = [];
      for (let i = 0; i <= 120; i++) {
        const v = D.F.f([x[0] + ((x[1] - x[0]) * i) / 120]);
        if (finite(v)) fs.push(v);
      }
      const mark = pts.map((q) => D.F.f(q)).filter(finite);
      let lo = Math.min(...fs, ...mark);
      let hi = Math.max(...mark, Math.min(Math.max(...fs), Math.max(...mark) * 1.6 + 1));
      if (!(hi > lo)) hi = lo + 1;
      const pad = 0.1 * (hi - lo);
      return { x, y: [lo - pad, hi + pad] };
    }
    const x = span(pts.map((q) => q[0]), 1);
    const y = span(pts.map((q) => q[1]), 1);
    return { x, y };
  }

  /** Минимум и максимум f на сетке области (две переменные) и уровни линий: геометрически сгущаются к минимуму. */
  function levelsOf(p, box, k = 16) {
    const D = P().data(p);
    let lo = Infinity;
    let hi = -Infinity;
    const n = 40;
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= n; j++) {
        const v = D.F.f([box.x[0] + ((box.x[1] - box.x[0]) * i) / n, box.y[0] + ((box.y[1] - box.y[0]) * j) / n]);
        if (finite(v)) {
          lo = Math.min(lo, v);
          hi = Math.max(hi, v);
        }
      }
    }
    if (D.quad && D.quad.fstar !== null && finite(D.quad.fstar)) lo = Math.min(lo, D.quad.fstar);
    const f0 = D.F.f(p.x0);
    const top = Math.min(hi, lo + 1.6 * Math.max(f0 - lo, 1e-9));
    const levels = [];
    for (let i = 1; i <= k; i++) levels.push(lo + (top - lo) * Math.pow(0.66, i - 1));
    return { lo, hi, levels: levels.reverse() };
  }

  /** Шаги проигрывателя по открытому: [{key, label, dur, detail}]. */
  function stagesOf(p, op, lang = 'ru') {
    const L = S(lang);
    const D = P().data(p);
    const out = [];
    if (p.kind === 'steps' || p.kind === 'momentum') {
      for (let t = 0; t < op.its; t++) out.push({ key: 'it' + t, label: L.stage(t), dur: D.method === 'gd' ? 1.8 : 2.4, detail: P().explain(p, 'it' + t, lang) });
    } else if (p.kind === 'rate' && op.verdict) {
      out.push({ key: 'run', label: L.stageRun, dur: 3.2, detail: L.runDetail(runLen(p)) });
    } else if (p.kind === 'armijo') {
      for (let k = 0; k < op.trials; k++) out.push({ key: 'tr' + k, label: L.stageTr(k), dur: 1.6, detail: P().explain(p, 'tr' + k, lang) });
    }
    return out;
  }
  /** Сколько шагов пути показать в формате «Шаг и скорость». */
  function runLen(p) {
    const D = P().data(p);
    if (!D.run) return 0;
    return D.verdict === 'diverge' ? Math.min(8, D.run.X.length - 1) : Math.min(14, D.run.X.length - 1);
  }

  /**
   * Граф вычислений одного шага: {cols, nodes: [{id, col, row, name, show, val, gloss, hot}], edges: [{a, b, label}]}.
   * key — шаг ('it0', 'tr1', 'rate'); open(k) — открыт ли шаг k (числа видны только у открытых).
   */
  function graphOf(p, key, lang = 'ru', op = null) {
    const L = S(lang);
    const pure = P();
    const D = pure.data(p);
    const N = pure.names(p);
    const nt = (P0) => (Array.isArray(P0) ? pure.ptxt(P0, lang, 3) : pure.num(P0, lang, 4));
    const F = N.F;
    const nodes = [];
    const edges = [];
    const node = (id, col, row, name, show, val, gloss, o = {}) => nodes.push(Object.assign({ id, col, row, name, show, val, gloss }, o));
    const edge = (a, b, label = '') => edges.push({ a, b, label });
    const X = N.one ? N.a[0] : 'P';
    if (p.kind === 'steps' || p.kind === 'momentum') {
      const t = Math.max(0, +String(key).replace(/\D/g, '') || 0);
      const R = D.run;
      const vis = !op || op.its > t;
      const v = (x) => (vis ? nt(x) : '?');
      const m = D.method;
      const gname = N.one ? F + '′' : '∇' + F;
      const eta = pure.num(D.eta, lang, 4);
      const beta = pure.num(D.beta, lang, 4);
      node('x', 0, 0, X + sub(t), X + sub(t), nt(R.X[t]), L.gl.x);
      if (m === 'gd') {
        node('g', 1, 0, gname + '(' + X + sub(t) + ')', gname, v(R.G[t]), L.gl.g);
        node('s', 2, 0, '−η' + gname, '−' + eta + ' · ' + gname, v(R.G[t].map((g) => -D.eta * g)), L.gl.s);
        node('n', 3, 0, X + sub(t + 1), X + sub(t) + ' − η' + gname, v(R.X[t + 1]), L.gl.nx, { hot: true });
        node('f', 4, 0, F + '(' + X + sub(t + 1) + ')', F, v(R.Fv[t + 1]), L.gl.f);
        edge('x', 'g', gname);
        edge('g', 's', '· (−η)');
        edge('x', 'n', '+');
        edge('s', 'n', '+');
        edge('n', 'f', F);
        return { cols: 5, nodes, edges };
      }
      const xp = t > 0 ? R.X[t - 1] : R.X[0];
      node('xp', 0, 1, X + sub(t - 1), t > 0 ? X + sub(t - 1) : X + sub(-1) + ' = ' + X + sub(0), nt(xp), L.gl.x);
      node('v', 1, 1, 'β(' + X + sub(t) + ' − ' + X + sub(t - 1) + ')', beta + ' · (' + X + sub(t) + ' − ' + X + sub(t - 1) + ')', v(R.V[t]), L.gl.v);
      edge('x', 'v', '+');
      edge('xp', 'v', '−');
      if (m === 'hb') {
        node('g', 1, 0, gname + '(' + X + sub(t) + ')', gname, v(R.G[t]), L.gl.g);
        node('s', 2, 0, '−η' + gname, '−' + eta + ' · ' + gname, v(R.G[t].map((g) => -D.eta * g)), L.gl.s);
        node('n', 3, 0, X + sub(t + 1), X + sub(t) + ' − η' + gname + ' + β(…)', v(R.X[t + 1]), L.gl.nx, { hot: true });
        node('f', 4, 0, F + '(' + X + sub(t + 1) + ')', F, v(R.Fv[t + 1]), L.gl.f);
        edge('x', 'g', gname);
        edge('g', 's', '· (−η)');
        edge('x', 'n', '+');
        edge('s', 'n', '+');
        edge('v', 'n', '+');
        edge('n', 'f', F);
        return { cols: 5, nodes, edges };
      }
      // Нестеров: сначала заглядываем вперёд, градиент — в точке заглядывания
      const Y = N.one ? '~' + X + sub(t) : '~P' + sub(t);
      node('y', 2, 0, Y, X + sub(t) + ' + β(…)', v(R.Y[t]), L.gl.y);
      node('g', 3, 0, gname + '(' + Y + ')', gname, v(R.G[t]), L.gl.g);
      node('s', 4, 0, '−η' + gname, '−' + eta + ' · ' + gname, v(R.G[t].map((g) => -D.eta * g)), L.gl.s);
      node('n', 5, 0, X + sub(t + 1), Y + ' − η' + gname, v(R.X[t + 1]), L.gl.nx, { hot: true });
      node('f', 6, 0, F + '(' + X + sub(t + 1) + ')', F, v(R.Fv[t + 1]), L.gl.f);
      edge('x', 'y', '+');
      edge('v', 'y', '+');
      edge('y', 'g', gname);
      edge('g', 's', '· (−η)');
      edge('y', 'n', '+');
      edge('s', 'n', '+');
      edge('n', 'f', F);
      return { cols: 7, nodes, edges };
    }
    if (p.kind === 'rate') {
      const r = D.r;
      const o = op || { curv: true, thr: true, q: true, count: true };
      const ask = (a) => p.ask.includes(a);
      const show = (k, x) => (o[k] || !ask(k) ? nt(x) : '?');
      const one = D.n === 1;
      node('H', 0, 0, one ? F + '″' : 'H', one ? F + '″(' + X + ')' : '∇²' + F, one ? nt(r.L) : '[' + D.quad.H.map((row) => row.map((v) => pure.num(v, lang, 3)).join(' ')).join('; ') + ']', L.gl.H);
      node('L', 1, 0, 'L', one ? F + '″' : 'λ max', show('curv', r.L), L.gl.L);
      edge('H', 'L', one ? '' : 'λ');
      if (!one) {
        node('mu', 1, 1, 'μ', 'λ min', show('curv', r.mu), L.gl.mu);
        node('k', 2, 1, 'κ', 'L / μ', show('curv', r.kappa), L.gl.k);
        edge('H', 'mu', 'λ');
        edge('L', 'k', '÷');
        edge('mu', 'k', '÷');
      }
      node('thr', 2, 0, '2/L', '2 / L', show('thr', r.etaMax), L.gl.thr);
      edge('L', 'thr', '2/·');
      node('q', 3, 0, 'q(' + pure.num(p.eta, lang) + ')', 'max|1 − ηλ|', show('q', r.q), L.gl.q, { hot: true });
      edge('L', 'q', 'η');
      if (!one) {
        edge('mu', 'q', 'η');
        node('qo', 3, 1, 'q(η*)', '(κ − 1)/(κ + 1)', show('q', r.qOpt), L.gl.qo);
        edge('k', 'qo', '');
      }
      if (ask('count')) {
        node('t', 4, 0, 't', '⌈' + (p.digits || 3) + ' ln 10 / ln(1/q)⌉', show('count', r.count), L.gl.t);
        edge(one || p.countFor === 'eta' ? 'q' : 'qo', 't', 'ln');
      }
      return { cols: ask('count') ? 5 : 4, nodes, edges };
    }
    if (p.kind === 'armijo') {
      const A = D.arm;
      const k = Math.max(0, +String(key).replace(/\D/g, '') || 0);
      const tr = A.trials[Math.min(k, A.trials.length - 1)];
      const o = op || { ag: true, trials: A.trials.length };
      const vis = o.trials > k;
      const agv = o.ag || vis;
      const v = (x) => (vis ? nt(x) : '?');
      const P0 = N.one ? X + sub(0) : 'P';
      node('P', 0, 0, P0, P0, nt(p.x0), L.gl.P);
      node('g', 1, 0, 'g', N.one ? F + '′(' + P0 + ')' : '∇' + F + '(P)', agv ? nt(A.g) : '?', L.gl.g);
      node('f0', 1, 1, F + '(' + P0 + ')', F, agv ? nt(A.f0) : '?', L.gl.fP);
      node('g2', 2, 1, '‖g‖²', 'g · g', agv ? nt(A.g2) : '?', L.gl.g2);
      node('Q', 2, 0, P0 + ' − ηg', 'η = ' + pure.num(tr.eta, lang, 5), v(tr.P), L.gl.trial);
      node('fa', 3, 0, F + '(' + P0 + ' − ηg)', F, v(tr.val), L.gl.fa);
      node('th', 3, 1, L.ro.thr, F + ' − cη‖g‖²', v(tr.thr), L.gl.th);
      node('ok', 4, 0, '≤ ?', F + '(…) ≤ ' + L.ro.thr, vis ? (tr.ok ? L.ok + ' · ' + L.accept : L.no + ' · ' + L.shrink) : '?', L.gl.ok, { hot: true });
      edge('P', 'g', '∇');
      edge('P', 'f0', F);
      edge('g', 'g2', '‖·‖²');
      edge('P', 'Q', '+');
      edge('g', 'Q', '· (−η)');
      edge('Q', 'fa', F);
      edge('f0', 'th', '−');
      edge('g2', 'th', '· cη');
      edge('fa', 'ok', '');
      edge('th', 'ok', '');
      return { cols: 5, nodes, edges };
    }
    return { cols: 1, nodes, edges };
  }

  /** «Что если?»: путь (40 шагов) и поведение метода задачи с другими η, β. */
  function whatIf(p, eta, beta) {
    const pure = P();
    const D = pure.data(p);
    const method = D.method || 'gd';
    const run = pure.iterate(D.F, { method, eta, beta: method === 'gd' ? 0 : beta, x0: p.x0, T: 40 });
    const verdict = pure.classify(D.F, { method, eta, beta: method === 'gd' ? 0 : beta, x0: p.x0 });
    return { run, verdict, method };
  }
  /** Наибольший шаг для ползунка «Что если?»: за порог 2/L (квадратичная) или в 3 раза больше шага задачи. */
  function etaMaxOf(p) {
    const D = P().data(p);
    const base = D.eta || p.eta || (D.arm ? p.armijo.eta0 : 0.1);
    if (D.quad && D.quad.L > 0) return Math.max(2.4 / D.quad.L, 1.3 * base);
    return 3 * base;
  }

  /* =================================================================================
   * Рисунок
   * ================================================================================= */
  const widthOf = (el) => clamp(Math.round((el && el.clientWidth) || 640), 300, 720);
  const reduceMotion = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /**
   * Смонтировать рисунок задачи в host. o: {lang, mode}. Возвращает {update(key), refresh(), destroy()}:
   * update — шаг key решён или показан (рисунок открывает его и проигрывает), refresh — перерисовать всё (смена режима).
   */
  function mount(host, p, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const L = S(lang);
    const pure = P();
    const D = pure.data(p);
    if (!D || !MC.Plot) return null;
    const two = D.n === 2;
    let mode = o.mode || 'guided';
    let op = opened(p, mode);
    let view = MC.storage ? MC.storage.get('gd-view', '2d') : '2d';
    if (!['2d', '3d', 'graph'].includes(view) || (view === '3d' && (!two || !MC.Plot3D))) view = '2d';
    const box = boxOf(p);
    const lv = two ? levelsOf(p, box) : null;
    const frame = { key: null, e: 1 };
    const ghost = { on: false, eta: D.eta || p.eta, beta: D.beta || 0, res: null };

    const el = H('div', { class: 'gd-fig figure' });
    host.appendChild(el);
    const fig = MC.fig.shell(el, { kicker: L.kicker, title: L.titles[p.kind] });
    const vb = {};
    const views = H('div', { class: 'tr-tabs gd-views', role: 'group', 'aria-label': L.viewAria });
    for (const k of ['2d', '3d', 'graph']) {
      const off = k === '3d' && (!two || !MC.Plot3D);
      const b = H('button', { type: 'button', class: 'tr-tab', 'data-view': k, 'aria-pressed': String(k === view), disabled: off ? true : null, title: off ? L.no3d : null }, L.views[k]);
      b.addEventListener('click', () => {
        if (view === k) return;
        view = k;
        if (MC.storage) MC.storage.set('gd-view', k);
        Object.entries(vb).forEach(([kk, bb]) => bb.setAttribute('aria-pressed', String(kk === view)));
        buildMain();
        paintAll();
      });
      vb[k] = b;
      views.appendChild(b);
    }
    fig.head.insertBefore(views, fig.head.querySelector('.fs-btn, button') || null);
    const mainBox = H('div', { class: 'gd-main' });
    const legend = H('div', { class: 'gd-legend' });
    const wait = H('p', { class: 'gd-wait' });
    const sideTitle = H('p', { class: 'gd-side-h' });
    const sideBox = H('div', { class: 'gd-side-plot' });
    const sideWait = H('p', { class: 'gd-wait' });
    const side = H('div', { class: 'gd-side' }, sideTitle, sideBox, sideWait);
    fig.plot.append(mainBox, legend, wait, side);

    let W = widthOf(host);
    let main = null; // MC.Plot | MC.Plot3D | {svg} графа
    let sidePlot = null;

    /* ------------------------------ проигрыватель ------------------------------ */
    const tl = MC.anim.timeline({
      host: el,
      stages: stagesOf(p, op, lang),
      autoplay: false,
      paint: (s) => {
        frame.key = s.key;
        frame.e = s.done ? 1 : s.e;
        paintAll();
      },
    });
    fig.controls.append(tl.el);
    /** Шаги проигрывателя; пока решённых шагов нет — проигрыватель скрыт. */
    const setSt = (list) => {
      tl.setStages(list);
      tl.el.hidden = !list.length;
    };
    tl.el.hidden = !stagesOf(p, op, lang).length;

    /* ------------------------------ «Что если?» ------------------------------ */
    const wiBox = H('details', { class: 'gd-whatif' });
    const wiNote = H('p', { class: 'gd-whatif-v', 'aria-live': 'polite' });
    const emax = etaMaxOf(p);
    const etaS = MC.fig.slider({ label: L.eta, min: 0.001, max: emax, step: emax / 400, value: Math.min(ghost.eta, emax), fmt: (v) => pure.num(v, lang, 4), oninput: (v) => setGhost({ eta: v }) });
    const hasBeta = D.method === 'hb' || D.method === 'nag';
    const betaS = hasBeta ? MC.fig.slider({ label: L.beta, min: 0, max: 0.98, step: 0.01, value: ghost.beta, fmt: (v) => pure.num(v, lang, 2), oninput: (v) => setGhost({ beta: v }) }) : null;
    const resetB = MC.fig.button('reset', L.reset, () => {
      etaS.set(Math.min(D.eta, emax));
      if (betaS) betaS.set(D.beta);
      setGhost({ eta: D.eta, beta: D.beta });
    });
    wiBox.append(H('summary', null, L.whatIf), H('p', { class: 'gd-whatif-n' }, MC.fig.rich(L.whatIfNote)), H('div', { class: 'gd-whatif-ctl' }, etaS.el, betaS ? betaS.el : null, resetB), wiNote);
    wiBox.addEventListener('toggle', () => {
      ghost.on = wiBox.open;
      if (ghost.on && !ghost.res) setGhost({});
      else paintAll();
    });
    const canWhatIf = p.kind !== 'armijo';
    if (canWhatIf) fig.controls.append(wiBox);
    function setGhost(ch) {
      Object.assign(ghost, ch);
      ghost.res = whatIf(p, ghost.eta, ghost.beta);
      const v = ghost.res.verdict;
      wiNote.replaceChildren(MC.fig.rich(L.verdict(v === 'unclear' ? L.unclear : pure.STR[lang].verdicts[v])));
      paintAll();
    }

    /* ------------------------------ табло ------------------------------ */
    const roItems = p.kind === 'rate' ? (two ? ['L', 'mu', 'kappa', 'q'] : ['L', 'q']) : p.kind === 'armijo' ? ['eta', 'val', 'thr'] : ['t', 'pt', 'f', 'g'];
    const ro = MC.fig.readout(fig.readout, roItems.map((k) => ({ key: k, label: L.ro[k] })));

    /* ------------------------------ построение ------------------------------ */
    function buildMain() {
      W = widthOf(host);
      mainBox.replaceChildren();
      main = null;
      const narrow = W < 520;
      if (view === 'graph') {
        main = { graph: true, svg: SV('svg', { class: 'pl gr gd-gr', role: 'img', 'aria-label': L.graphAria, preserveAspectRatio: 'xMidYMid meet' }) };
        mainBox.append(H('div', { class: 'p3-graph gd-gr-wrap' }, main.svg));
      } else if (view === '3d' && two && MC.Plot3D) {
        const z = [lv.lo, lv.lo + Math.min(lv.hi - lv.lo, 1.8 * Math.max(D.F.f(p.x0) - lv.lo, 1e-9))];
        const p3 = new MC.Plot3D(mainBox, { width: W, height: Math.round(W * (narrow ? 0.9 : 0.66)), x: box.x, y: box.y, z, label: L.spaceAria, labels: { x: p.fn.args[0], y: p.fn.args[1], z: p.fn.name || 'f' }, onview: () => paintAll() });
        p3.setSurface((x, y) => D.F.f([x, y]), { n: narrow ? 22 : 30 });
        p3.iso = MC.Plot3D.isolines((x, y) => D.F.f([x, y]), box.x, box.y, lv.levels.slice(-10), 50);
        main = p3;
        mainBox.append(H('p', { class: 'p3-hint' }, L.rotate));
      } else {
        const pl = new MC.Plot(mainBox, {
          width: W, height: Math.round(W * (two ? (narrow ? 0.78 : 0.56) : narrow ? 0.7 : 0.46)), x: box.x, y: box.y, equal: two && !p.fn.args.includes('w'),
          label: two ? L.mapAria : L.plotAria, margin: { l: 44, b: 30 },
        });
        pl.axes({ grid: !two, xLabel: p.fn.args[0], yLabel: two ? p.fn.args[1] : p.fn.name || 'f' });
        if (two) {
          pl.contours((x, y) => D.F.f([x, y]), lv.levels, { major: (c, i) => i % 3 === 2, nx: narrow ? 100 : 150 });
        }
        main = pl;
      }
      buildSide();
    }

    function buildSide() {
      sideBox.replaceChildren();
      sidePlot = null;
      const narrow = W < 520;
      const h = Math.round(W * (narrow ? 0.5 : 0.3));
      if (p.kind === 'steps' || p.kind === 'momentum') {
        sideTitle.textContent = L.side.f;
        const T = Math.max(op.total || 1, 1);
        const N = op.preview ? Math.min(D.long.X.length - 1, T + 8) : T;
        const fs = D.long.Fv.slice(0, N + 1).filter(finite);
        let lo = Math.min(...fs);
        let hi = Math.max(...fs);
        if (D.quad && D.quad.fstar !== null) lo = Math.min(lo, D.quad.fstar);
        if (!(hi > lo)) hi = lo + 1;
        if (hi - lo > 1e4) hi = Math.max(...D.run.Fv.filter(finite)) * 1.1;
        const pad = 0.1 * (hi - lo);
        sidePlot = new MC.Plot(sideBox, { width: W, height: h, x: [-0.3, N + 0.3], y: [lo - pad, hi + pad], margin: { l: 52, b: 26 } });
        sidePlot.axes({ xLabel: 't', yLabel: p.fn.name || 'f', xTicks: Array.from({ length: N + 1 }, (_, i) => i).filter((i) => N <= 12 || i % 2 === 0) });
        sidePlot.N = N;
      } else if (p.kind === 'rate') {
        sideTitle.replaceChildren(MC.fig.rich(L.side.q));
        const r = D.r;
        const xm = Math.max(1.25 * r.etaMax, 1.15 * p.eta);
        sidePlot = new MC.Plot(sideBox, { width: W, height: h + 30, x: [0, xm], y: [0, 1.5], margin: { l: 44, b: 26 } });
        sidePlot.axes({ xLabel: 'η', yLabel: 'q', yTicks: [0, 0.5, 1, 1.5] });
      } else if (p.kind === 'armijo') {
        sideTitle.replaceChildren(MC.fig.rich(L.side.a));
        const A = D.arm;
        const a0 = p.armijo.eta0;
        const xs = [];
        for (let i = 0; i <= 120; i++) {
          const e = (1.1 * a0 * i) / 120;
          xs.push(D.F.f(p.x0.map((v, j) => v - e * A.g[j])));
        }
        const fs = xs.filter(finite).concat([A.f0, A.f0 - A.g2 * 1.1 * a0 * 0.4]);
        let lo = Math.min(...fs);
        let hi = Math.max(...fs);
        if (hi - lo > 50 * Math.max(1, A.f0 - lo)) hi = A.f0 + 2 * Math.max(1, A.f0 - lo);
        const pad = 0.1 * (hi - lo || 1);
        sidePlot = new MC.Plot(sideBox, { width: W, height: h + 30, x: [0, 1.1 * a0], y: [lo - pad, hi + pad], margin: { l: 52, b: 26 } });
        sidePlot.axes({ xLabel: 'η', yLabel: 'φ' });
      }
    }

    /* ------------------------------ кадр ------------------------------ */
    /** Шаг t анимации и доля u: шаги < t показаны целиком, шаг t — на доле e. */
    function itFrame() {
      const its = op.its;
      if (!its) return { t: -1, e: 1 };
      if (frame.key && /^it/.test(frame.key)) {
        const t = +frame.key.slice(2);
        if (t < its) return { t, e: frame.e };
      }
      return { t: its - 1, e: 1 };
    }
    const lerp = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u);
    const seg = (u, a, b) => clamp((u - a) / (b - a), 0, 1);

    /** Разложение шага t на стрелки: [{from, to, cls}] и итог; фазы анимации по e. */
    function moveOf(t, e) {
      const R = D.run;
      const m = D.method;
      const x = R.X[t];
      const v = R.V[t] || x.map(() => 0);
      const base = m === 'nag' ? R.Y[t] : x;
      const s = R.G[t].map((g) => -D.eta * g);
      const hasV = m !== 'gd' && v.some((a) => Math.abs(a) > 1e-12);
      const ph = hasV ? { v: [0, 0.3], g: [0.3, 0.6], m: [0.6, 1] } : { v: [0, 0], g: [0, 0.45], m: [0.45, 1] };
      const uv = hasV ? seg(e, ph.v[0], ph.v[1]) : 0;
      const ug = seg(e, ph.g[0], ph.g[1]);
      const um = seg(e, ph.m[0], ph.m[1]);
      const arrows = [];
      if (hasV) arrows.push({ from: x, to: lerp(x, x.map((a, i) => a + v[i]), uv), cls: 'teal', on: uv > 0 });
      const gFrom = m === 'hb' ? x.map((a, i) => a + v[i]) : base;
      arrows.push({ from: gFrom, to: lerp(gFrom, gFrom.map((a, i) => a + s[i]), ug), cls: 'warm', on: ug > 0 });
      return { arrows, at: lerp(x, R.X[t + 1], um), um, base, x };
    }

    function paintAll() {
      if (!main) return;
      if (view === 'graph') paintGraph();
      else if (view === '3d') paint3d();
      else if (two) paintMap();
      else paintPlot();
      paintSide();
      paintReadout();
    }

    /** Подписи под рисунком: что означают цвета. */
    function setLegend(items) {
      legend.replaceChildren(...items.map(([cls, text]) => H('span', { class: 'gd-lg ' + cls }, H('i', { 'aria-hidden': 'true' }), MC.fig.rich(text))));
    }

    /* ---------- одна переменная: график функции ---------- */
    function paintPlot() {
      const pl = main;
      pl.clear();
      const f = (x) => D.F.f([x]);
      pl.fn(f, 'curve');
      if (D.quad && D.quad.xstar) pl.dot(D.quad.xstar[0], D.quad.fstar, 'hollow', 4, 'main');
      const yb = pl.yd[0] + 0.06 * (pl.yd[1] - pl.yd[0]);
      const lg = [];
      if (p.kind === 'steps' || p.kind === 'momentum') {
        paintGhost1(pl, f);
        const { t, e } = itFrame();
        const R = D.run;
        pl.dot(p.x0[0], f(p.x0[0]), '', 5);
        pl.text(p.x0[0], f(p.x0[0]), (p.fn.args[0]) + sub(0), 'lbl ink', { dx: 7, dy: -8 });
        for (let k = 0; k < t; k++) {
          pl.seg(R.X[k][0], R.Fv[k], R.X[k + 1][0], R.Fv[k + 1], 'guide');
          pl.dot(R.X[k + 1][0], R.Fv[k + 1], 'accent', 5);
          pl.text(R.X[k + 1][0], R.Fv[k + 1], p.fn.args[0] + sub(k + 1), 'lbl accent', { dx: 7, dy: -8 });
        }
        if (t >= 0) {
          const mv = moveOf(t, e);
          const xb = mv.base[0];
          // касательная в точке, где берётся производная
          const k1 = R.G[t][0];
          const hw = 0.12 * (pl.xd[1] - pl.xd[0]);
          pl.seg(xb - hw, f(xb) - k1 * hw, xb + hw, f(xb) + k1 * hw, 'curve warm thin');
          for (const a of mv.arrows) if (a.on) pl.arrow(a.from[0], yb, a.to[0], yb, a.cls);
          pl.seg(mv.x[0], yb, mv.x[0], f(mv.x[0]), 'guide');
          if (mv.um > 0) {
            pl.dot(mv.at[0], f(mv.at[0]), 'accent', 5.5);
            if (mv.um >= 1) pl.text(R.X[t + 1][0], R.Fv[t + 1], p.fn.args[0] + sub(t + 1), 'lbl accent', { dx: 7, dy: -8 });
          }
          lg.push(['warm', L.legend.grad]);
          if (D.method !== 'gd') lg.push(['teal', L.legend.mom]);
        }
        wait.hidden = op.its > 0;
        wait.replaceChildren(MC.fig.rich(L.wait));
      } else if (p.kind === 'rate') {
        paintGhost1(pl, f);
        pl.dot(p.x0[0], f(p.x0[0]), '', 5);
        pl.text(p.x0[0], f(p.x0[0]), p.fn.args[0] + sub(0), 'lbl ink', { dx: 7, dy: -8 });
        if (op.verdict) {
          const n = Math.max(0, Math.round(runLen(p) * (frame.key === 'run' ? frame.e : 1)));
          const R = D.run;
          for (let k = 0; k < n; k++) {
            pl.seg(R.X[k][0], R.Fv[k], R.X[k + 1][0], R.Fv[k + 1], 'curve accent thin');
            pl.dot(R.X[k + 1][0], R.Fv[k + 1], 'accent small', 3.5);
          }
          lg.push(['accent', L.legend.path]);
        }
        wait.hidden = !p.ask.includes('verdict') || op.verdict;
        wait.replaceChildren(MC.fig.rich(L.waitRate));
      } else if (p.kind === 'armijo') {
        const A = D.arm;
        const x0 = p.x0[0];
        pl.dot(x0, A.f0, '', 5);
        pl.text(x0, A.f0, p.fn.args[0] + sub(0), 'lbl ink', { dx: 7, dy: -8 });
        paintTrials1(pl, f, yb);
        lg.push(['warm', L.legend.grad]);
        wait.hidden = true;
      }
      if (ghost.on && ghost.res) lg.push(['teal dash', L.legend.ghost]);
      setLegend(lg);
    }
    function paintGhost1(pl, f) {
      if (!ghost.on || !ghost.res) return;
      const X = ghost.res.run.X.filter((x) => Math.abs(x[0]) < 1e6);
      const pts = [];
      X.forEach((x) => pts.push([x[0], f(x[0])]));
      pl.path(pts, 'curve teal dash thin');
      X.slice(1).forEach((x) => pl.dot(x[0], f(x[0]), 'small', 2.5, 'main'));
    }
    function trialFrame() {
      const n = op.trials;
      if (!n) return { k: -1, e: 1 };
      if (frame.key && /^tr/.test(frame.key)) {
        const k = +frame.key.slice(2);
        if (k < n) return { k, e: frame.e };
      }
      return { k: n - 1, e: 1 };
    }
    function paintTrials1(pl, f, yb) {
      const A = D.arm;
      const x0 = p.x0[0];
      const { k, e } = trialFrame();
      for (let j = 0; j <= k; j++) {
        const tr = A.trials[j];
        const u = j < k ? 1 : e;
        const xe = x0 + (tr.P[0] - x0) * u;
        pl.arrow(x0, yb, xe, yb, j === k ? 'warm' : 'faint');
        if (u >= 0.999) {
          pl.dot(tr.P[0], tr.val, tr.ok ? 'accent' : 'hollow', tr.ok ? 5.5 : 4.5);
          pl.text(tr.P[0], tr.val, 'η = ' + pure.num(tr.eta, lang, 4), 'lbl' + (tr.ok ? ' accent' : ''), { dx: 6, dy: -8 });
        }
      }
    }

    /* ---------- две переменные: линии уровня ---------- */
    function paintMap() {
      const pl = main;
      pl.clear();
      const lg = [];
      if (D.quad && D.quad.xstar) {
        pl.dot(D.quad.xstar[0], D.quad.xstar[1], 'hollow', 4, 'main');
        if (p.kind === 'rate' && op.curv) paintAxes(pl);
      }
      if (ghost.on && ghost.res) {
        const X = ghost.res.run.X.filter((x) => x.every((v) => Math.abs(v) < 1e6));
        pl.path(X, 'curve teal dash thin');
        X.slice(1).forEach((x) => pl.dot(x[0], x[1], 'small', 2.5, 'main'));
        lg.push(['teal dash', L.legend.ghost]);
      }
      pl.dot(p.x0[0], p.x0[1], '', 5);
      pl.text(p.x0[0], p.x0[1], (p.fn.args.length === 1 ? p.fn.args[0] : 'P') + sub(0), 'lbl ink', { dx: 7, dy: -8 });
      if (p.kind === 'steps' || p.kind === 'momentum') {
        const { t, e } = itFrame();
        const R = D.run;
        if (op.preview && D.verdict !== 'diverge') {
          const X = D.long.X.slice(op.total, Math.max(14, op.total + 6)).filter((x) => x.every((v) => Math.abs(v) < 1e6));
          if (X.length > 1) pl.path(X, 'curve faint dash');
        }
        for (let k = 0; k < t; k++) {
          pl.arrow(R.X[k][0], R.X[k][1], R.X[k + 1][0], R.X[k + 1][1], 'accent', 'main', 8);
          pl.dot(R.X[k + 1][0], R.X[k + 1][1], 'accent', 4.5);
          pl.text(R.X[k + 1][0], R.X[k + 1][1], 'P' + sub(k + 1), 'lbl accent', { dx: 7, dy: -8 });
        }
        if (t >= 0) {
          const mv = moveOf(t, e);
          for (const a of mv.arrows) if (a.on) pl.arrow(a.from[0], a.from[1], a.to[0], a.to[1], a.cls);
          if (D.method === 'nag' && mv.arrows[0].on && e >= 0.3) pl.dot(mv.base[0], mv.base[1], 'hollow small', 3.5);
          if (mv.um > 0) {
            pl.seg(mv.x[0], mv.x[1], mv.at[0], mv.at[1], 'curve accent');
            pl.dot(mv.at[0], mv.at[1], 'accent', 5);
            if (mv.um >= 1) pl.text(R.X[t + 1][0], R.X[t + 1][1], 'P' + sub(t + 1), 'lbl accent', { dx: 7, dy: -8 });
          }
          lg.push(['accent', L.legend.path], ['warm', L.legend.grad]);
          if (D.method !== 'gd') lg.push(['teal', L.legend.mom]);
        }
        wait.hidden = op.its > 0;
        wait.replaceChildren(MC.fig.rich(L.wait));
      } else if (p.kind === 'rate') {
        if (op.verdict) {
          const n = Math.max(0, Math.round(runLen(p) * (frame.key === 'run' ? frame.e : 1)));
          const R = D.run;
          for (let k = 0; k < n; k++) {
            pl.seg(R.X[k][0], R.X[k][1], R.X[k + 1][0], R.X[k + 1][1], 'curve accent thin');
            pl.dot(R.X[k + 1][0], R.X[k + 1][1], 'accent small', 3.5);
          }
          lg.push(['accent', L.legend.path]);
        }
        wait.hidden = !p.ask.includes('verdict') || op.verdict;
        wait.replaceChildren(MC.fig.rich(L.waitRate));
      } else if (p.kind === 'armijo') {
        const A = D.arm;
        const { k, e } = trialFrame();
        if (op.ag || k >= 0) {
          // направление антиградиента — пунктиром до самой дальней пробы
          const far = A.trials[0].P;
          pl.seg(p.x0[0], p.x0[1], far[0], far[1], 'guide');
        }
        for (let j = 0; j <= k; j++) {
          const tr = A.trials[j];
          const u = j < k ? 1 : e;
          const to = lerp(p.x0, tr.P, u);
          pl.arrow(p.x0[0], p.x0[1], to[0], to[1], j === k ? 'warm' : 'faint');
          if (u >= 0.999) {
            pl.dot(tr.P[0], tr.P[1], tr.ok ? 'accent' : 'hollow', tr.ok ? 5 : 4);
            pl.text(tr.P[0], tr.P[1], 'η = ' + pure.num(tr.eta, lang, 4), 'lbl' + (tr.ok ? ' accent' : ''), { dx: 7, dy: 14 });
          }
        }
        lg.push(['warm', L.legend.grad]);
        wait.hidden = true;
      }
      setLegend(lg);
    }
    /** Главные оси квадратичной функции через минимум: вдоль них кривизна μ и L. */
    function paintAxes(pl) {
      const q = D.quad;
      const xs = q.xstar;
      const r = 0.42 * Math.min(pl.xd[1] - pl.xd[0], pl.yd[1] - pl.yd[0]);
      q.lams.forEach((lam, i) => {
        const v = [q.vecs[0][i], q.vecs[1][i]];
        pl.seg(xs[0] - r * v[0], xs[1] - r * v[1], xs[0] + r * v[0], xs[1] + r * v[1], 'guide');
        // подпись — у того конца оси, что внутри рисунка; у правого края — влево от точки
        const inside = (sg) => {
          const x = xs[0] + sg * r * v[0];
          const y = xs[1] + sg * r * v[1];
          return x >= pl.xd[0] && x <= pl.xd[1] && y >= pl.yd[0] && y <= pl.yd[1];
        };
        const sg = inside(1) || !inside(-1) ? 1 : -1;
        const lx = Math.min(Math.max(xs[0] + sg * r * v[0], pl.xd[0]), pl.xd[1]);
        const ly = Math.min(Math.max(xs[1] + sg * r * v[1], pl.yd[0]), pl.yd[1]);
        const end = pl.sx(pl.xd[1]) - pl.sx(lx) < 60;
        pl.text(lx, ly, (i === q.lams.length - 1 ? 'L = ' : 'μ = ') + pure.num(lam, lang, 3), 'lbl', { dx: end ? -4 : 4, dy: -4, anchor: end ? 'end' : 'start' });
      });
    }

    /* ---------- 3D ---------- */
    function paint3d() {
      const v = main;
      const f = (x, y) => D.F.f([x, y]);
      const zc = (z) => clamp(z, v.zd[0], v.zd[1]);
      v.begin();
      v.iso.forEach((l) => v.floorPath(l.segs, 'p3-contour'));
      const lg = [];
      const pathPts = (X) => {
        const out = [];
        for (let k = 0; k + 1 < X.length; k++) {
          for (let i = 0; i <= 12; i++) {
            const q = lerp(X[k], X[k + 1], i / 12);
            out.push([q[0], q[1], zc(f(q[0], q[1]))]);
          }
          out.push(null);
        }
        return out;
      };
      if (ghost.on && ghost.res) {
        const X = ghost.res.run.X.filter((x) => x.every((a) => a >= Math.min(v.xd[0], v.yd[0]) - 1e3 && Math.abs(a) < 1e6));
        v.floorPath([X.map((x) => [clamp(x[0], v.xd[0], v.xd[1]), clamp(x[1], v.yd[0], v.yd[1])])], 'curve teal dash thin');
        lg.push(['teal dash', L.legend.ghost]);
      }
      v.dot3(p.x0[0], p.x0[1], zc(f(p.x0[0], p.x0[1])), 'ink', 5);
      v.floorDot(p.x0[0], p.x0[1], '', 3);
      if (D.quad && D.quad.xstar) v.floorDot(D.quad.xstar[0], D.quad.xstar[1], 'hollow', 3.5);
      const drawPath = (X, last) => {
        v.line3(pathPts(X), 'curve thick accent', { bias: 0.06 });
        v.floorPath([X.map((x) => [x[0], x[1]])], 'curve accent thin');
        X.slice(1).forEach((x, i) => {
          if (i < X.length - 2 || last) v.dot3(x[0], x[1], zc(f(x[0], x[1])), 'accent', 4.5);
        });
      };
      if (p.kind === 'steps' || p.kind === 'momentum') {
        const { t, e } = itFrame();
        const R = D.run;
        if (t >= 0) {
          const mv = moveOf(t, e);
          const X = R.X.slice(0, t + 1).concat(mv.um > 0 ? [mv.at] : []);
          if (X.length > 1) drawPath(X, true);
          for (const a of mv.arrows) if (a.on) v.floorArrow(a.from[0], a.from[1], a.to[0], a.to[1], a.cls);
          lg.push(['accent', L.legend.path], ['warm', L.legend.grad]);
          if (D.method !== 'gd') lg.push(['teal', L.legend.mom]);
        }
        wait.hidden = op.its > 0;
        wait.replaceChildren(MC.fig.rich(L.wait));
      } else if (p.kind === 'rate') {
        if (op.verdict) {
          const n = Math.max(0, Math.round(runLen(p) * (frame.key === 'run' ? frame.e : 1)));
          const X = D.run.X.slice(0, n + 1).map((x) => [clamp(x[0], v.xd[0], v.xd[1]), clamp(x[1], v.yd[0], v.yd[1])]);
          if (X.length > 1) drawPath(X, true);
          lg.push(['accent', L.legend.path]);
        }
        wait.hidden = !p.ask.includes('verdict') || op.verdict;
        wait.replaceChildren(MC.fig.rich(L.waitRate));
      } else if (p.kind === 'armijo') {
        const A = D.arm;
        const { k, e } = trialFrame();
        for (let j = 0; j <= k; j++) {
          const tr = A.trials[j];
          const u = j < k ? 1 : e;
          const to = lerp(p.x0, tr.P, u);
          v.floorArrow(p.x0[0], p.x0[1], to[0], to[1], j === k ? 'warm' : 'faint');
          if (u >= 0.999) v.dot3(tr.P[0], tr.P[1], zc(tr.val), tr.ok ? 'accent' : 'hollow', tr.ok ? 5 : 4);
        }
        lg.push(['warm', L.legend.grad]);
        wait.hidden = true;
      }
      v.render();
      setLegend(lg);
    }

    /* ---------- граф вычислений ---------- */
    function paintGraph() {
      const svg = main.svg;
      let key = frame.key;
      let e = frame.e;
      if (p.kind === 'steps' || p.kind === 'momentum') {
        const f = itFrame();
        key = 'it' + Math.max(0, f.t);
        e = f.t < 0 ? 1 : f.e;
      } else if (p.kind === 'armijo') {
        const f = trialFrame();
        key = 'tr' + Math.max(0, f.k);
        e = f.k < 0 ? 1 : f.e;
      } else {
        key = 'rate';
        e = 1;
      }
      const G = graphOf(p, key, lang, op);
      // шаги графа — слева направо, пока узлы помещаются не уже 104 px; иначе — сверху вниз
      const narrow = W < 560 || (W - 20 - (G.cols - 1) * 26) / G.cols < 104;
      const nw = narrow ? 132 : Math.min(150, Math.floor((W - 20 - (G.cols - 1) * 26) / G.cols));
      const nh = 64;
      const m = 10;
      const rows = Math.max(1, ...G.nodes.map((n) => n.row + 1));
      let Wg;
      let Hg;
      const pos = {};
      if (!narrow) {
        const gap = Math.max(26, (W - 2 * m - G.cols * nw) / Math.max(1, G.cols - 1));
        Wg = Math.max(W, 2 * m + G.cols * nw + (G.cols - 1) * 26);
        Hg = 2 * m + rows * nh + (rows - 1) * 30 + 16;
        G.nodes.forEach((n) => (pos[n.id] = { x: m + n.col * (nw + gap), y: m + 16 + n.row * (nh + 30), w: nw }));
      } else {
        // узкий экран: шаги сверху вниз, ветви — рядом
        Wg = W;
        const cw = (W - 2 * m - 12) / Math.max(1, rows);
        Hg = 2 * m + G.cols * nh + (G.cols - 1) * 34;
        G.nodes.forEach((n) => (pos[n.id] = { x: m + n.row * (cw + 12), y: m + n.col * (nh + 34), w: Math.min(cw, 220) }));
      }
      svg.setAttribute('viewBox', '0 0 ' + Math.round(Wg) + ' ' + Math.round(Hg));
      svg.replaceChildren();
      const by = {};
      G.nodes.forEach((n) => (by[n.id] = n));
      const lit = (n) => n.col <= e * (G.cols - 1) + 1e-9;
      const r1 = (x) => Math.round(x * 10) / 10;
      for (const ed of G.edges) {
        const a = pos[ed.a];
        const b = pos[ed.b];
        if (!a || !b) continue;
        const on = lit(by[ed.b]);
        let d;
        let lx;
        let ly;
        if (!narrow) {
          const x1 = a.x + a.w;
          const y1 = a.y + nh / 2;
          const x2 = b.x;
          const y2 = b.y + nh / 2;
          const cx = (x1 + x2) / 2;
          d = 'M' + r1(x1) + ' ' + r1(y1) + 'C' + r1(cx) + ' ' + r1(y1) + ' ' + r1(cx) + ' ' + r1(y2) + ' ' + r1(x2) + ' ' + r1(y2);
          lx = cx;
          ly = (y1 + y2) / 2 - 5;
        } else {
          const x1 = a.x + a.w / 2;
          const y1 = a.y + nh;
          const x2 = b.x + b.w / 2;
          const y2 = b.y;
          const cy = (y1 + y2) / 2;
          d = 'M' + r1(x1) + ' ' + r1(y1) + 'C' + r1(x1) + ' ' + r1(cy) + ' ' + r1(x2) + ' ' + r1(cy) + ' ' + r1(x2) + ' ' + r1(y2);
          lx = (x1 + x2) / 2 + 6;
          ly = cy + 4;
        }
        svg.appendChild(SV('path', { class: 'gedge' + (on ? ' on' : ''), d }));
        if (ed.label) svg.appendChild(SV('text', { class: 'glabel' + (narrow ? ' side' : ''), x: r1(lx), y: r1(ly) }, ed.label));
      }
      for (const n of G.nodes) {
        const q = pos[n.id];
        const on = lit(n);
        const cut = (s, w) => {
          const max = Math.max(6, Math.floor((w - 12) / 6.6));
          return s.length > max ? s.slice(0, max - 1) + '…' : s;
        };
        const g = SV('g', { class: 'gnode' + (on ? ' on' : '') + (n.hot ? ' f' : '') });
        g.append(
          SV('title', null, n.gloss + ': ' + n.name + ' = ' + n.val),
          SV('rect', { x: r1(q.x), y: r1(q.y), width: r1(q.w), height: nh, rx: 4 }),
          SV('text', { class: 'gname', x: r1(q.x + q.w / 2), y: r1(q.y + 15) }, cut(n.gloss, q.w)),
          SV('text', { class: 'gshow', x: r1(q.x + q.w / 2), y: r1(q.y + 34), 'text-anchor': 'middle' }, cut(n.name, q.w)),
          SV('text', { class: 'gval', x: r1(q.x + q.w / 2), y: r1(q.y + 53), 'text-anchor': 'middle' }, on ? cut(n.val, q.w) : '…'),
        );
        svg.appendChild(g);
      }
      setLegend([]);
      wait.hidden = !(p.kind === 'steps' || p.kind === 'momentum') || op.its > 0;
      wait.replaceChildren(MC.fig.rich(L.wait));
    }

    /* ---------- график под рисунком ---------- */
    function paintSide() {
      const pl = sidePlot;
      if (!pl) return;
      pl.clear();
      sideWait.hidden = true;
      if (p.kind === 'steps' || p.kind === 'momentum') {
        const R = D.long;
        if (D.quad && D.quad.fstar !== null) pl.lineSlope(0, D.quad.fstar, 0, 'guide');
        if (ghost.on && ghost.res) {
          const pts = ghost.res.run.Fv.slice(0, pl.N + 1).map((v, i) => [i, v]);
          pl.path(pts, 'curve teal dash thin');
        }
        const { t, e } = itFrame();
        const done = op.preview;
        const TT = op.total || 0;
        const last = done ? pl.N : t + (e >= 0.999 ? 1 : 0);
        const pts = [];
        const FV = done ? D.long.Fv : R.Fv;
        for (let k = 0; k <= Math.max(0, last); k++) if (finite(FV[k])) pts.push([k, FV[k]]);
        if (pts.length > 1) pl.path(pts.slice(0, TT + 1), 'curve accent');
        if (done && pts.length > TT + 1) pl.path(pts.slice(TT), 'curve faint dash');
        pts.forEach((q, k) => pl.dot(q[0], q[1], k === 0 ? '' : k <= TT ? 'accent' : 'small', k <= TT ? 4.5 : 3));
      } else if (p.kind === 'rate') {
        if (!op.curv) {
          sideWait.hidden = false;
          sideWait.replaceChildren(MC.fig.rich(L.waitQ));
          return;
        }
        const r = D.r;
        pl.lineSlope(0, 1, 0, 'guide');
        if (D.n > 1) pl.fn((e) => Math.abs(1 - e * r.mu), 'curve teal thin');
        pl.fn((e) => Math.abs(1 - e * r.L), 'curve warm thin');
        pl.fn((e) => pure.qOf(e, r.L, r.mu), 'curve accent');
        if (D.n > 1) pl.text(pl.xd[1], Math.abs(1 - pl.xd[1] * r.mu), '|1 − ημ|', 'lbl teal', { dx: -4, dy: 15, anchor: 'end' });
        if (op.thr) {
          const marks = [[r.eta1, '1/L']].concat(D.n > 1 ? [[r.etaOpt, '2/(μ+L)']] : [], [[r.etaMax, '2/L']]);
          // подписи порогов — по строкам сверху: близкие пороги (2/(μ+L) и 2/L при большом κ) не налезают друг на друга
          const rows = [];
          const right = pl.sx(pl.xd[1]);
          marks.forEach(([x, t]) => {
            pl.seg(x, 0, x, 1.45, 'guide');
            const w = 6.5 * t.length + 6;
            const X = pl.sx(x);
            const end = X + 3 + w > right;
            const a = end ? X - 3 - w : X + 3;
            let row = 0;
            while ((rows[row] || []).some(([l, r]) => a < r + 4 && a + w > l - 4)) row++;
            (rows[row] = rows[row] || []).push([a, a + w]);
            pl.text(x, 1.45, t, 'lbl', { dx: end ? -3 : 3, dy: 12 + 14 * row, anchor: end ? 'end' : 'start' });
          });
        }
        if (op.q) {
          pl.dot(p.eta, Math.min(r.q, 1.48), 'accent', 5.5);
          pl.text(p.eta, Math.min(r.q, 1.48), 'q = ' + pure.num(r.q, lang, 3), 'lbl accent', { dx: 7, dy: -8 });
          if (D.n > 1) pl.dot(r.etaOpt, r.qOpt, 'hollow', 4.5);
        }
        if (ghost.on) pl.dot(ghost.eta, Math.min(pure.qOf(ghost.eta, r.L, r.mu), 1.48), 'small', 4);
      } else if (p.kind === 'armijo') {
        const A = D.arm;
        const show = mode === 'free' ? op.acc : op.ag || op.trials > 0;
        if (!show) {
          sideWait.hidden = false;
          sideWait.replaceChildren(MC.fig.rich(mode === 'free' ? L.waitAfree : L.waitA));
          return;
        }
        const phi = (e) => D.F.f(p.x0.map((v, j) => v - e * A.g[j]));
        pl.fn(phi, 'curve');
        pl.lineSlope(0, A.f0, -p.armijo.c * A.g2, 'curve accent dash');
        pl.lineSlope(0, A.f0, -A.g2, 'curve faint dash');
        pl.dot(0, A.f0, '', 4);
        const { k } = trialFrame();
        for (let j = 0; j <= k; j++) {
          const tr = A.trials[j];
          pl.seg(tr.eta, tr.thr, tr.eta, tr.val, 'guide');
          pl.dot(tr.eta, tr.val, tr.ok ? 'accent' : 'hollow', tr.ok ? 5 : 4);
        }
        setSideLegend([['accent dash', L.legend.arm], ['faint dash', L.legend.tan]]);
        return;
      }
      setSideLegend([]);
    }
    const sideLegend = H('div', { class: 'gd-legend' });
    side.append(sideLegend);
    function setSideLegend(items) {
      sideLegend.replaceChildren(...items.map(([cls, text]) => H('span', { class: 'gd-lg ' + cls }, H('i', { 'aria-hidden': 'true' }), MC.fig.rich(text))));
    }

    /* ---------- табло ---------- */
    function paintReadout() {
      if (p.kind === 'steps' || p.kind === 'momentum') {
        const { t, e } = itFrame();
        const k = t < 0 ? 0 : e >= 0.999 ? t + 1 : t;
        const X = D.run.X[k];
        ro.set('t', String(k));
        ro.set('pt', pure.ptxt(X, lang, 4));
        ro.set('f', pure.num(D.run.Fv[k], lang, 4));
        ro.set('g', pure.num(Math.sqrt(D.F.g(X).reduce((s, a) => s + a * a, 0)), lang, 4));
      } else if (p.kind === 'rate') {
        const r = D.r;
        const q = (k, v, open) => ro.set(k, open ? pure.num(v, lang, 4) : '?');
        q('L', r.L, op.curv || !p.ask.includes('curv'));
        if (two) {
          q('mu', r.mu, op.curv || !p.ask.includes('curv'));
          q('kappa', r.kappa, op.curv || !p.ask.includes('curv'));
        }
        q('q', r.q, op.q || !p.ask.includes('q'));
      } else if (p.kind === 'armijo') {
        const { k, e } = trialFrame();
        if (k < 0) {
          ro.set('eta', pure.num(p.armijo.eta0, lang, 4));
          ro.set('val', '?');
          ro.set('thr', '?');
        } else {
          const tr = D.arm.trials[k];
          ro.set('eta', pure.num(tr.eta, lang, 5));
          ro.set('val', e >= 0.999 ? pure.num(tr.val, lang, 4) : '…', e >= 0.999 ? (tr.ok ? 'ok' : 'bad') : '');
          ro.set('thr', e >= 0.999 ? pure.num(tr.thr, lang, 4) : '…');
        }
      }
    }

    function syncWhatIf() {
      wiBox.hidden = !(canWhatIf && op.done);
      if (wiBox.hidden && wiBox.open) wiBox.open = false;
    }

    buildMain();
    syncWhatIf();
    frame.key = null;
    paintAll();

    return {
      el,
      /** Шаг key решён или показан: открыть его на рисунке и проиграть. */
      update(key) {
        const before = op;
        op = opened(p, mode);
        const st = stagesOf(p, op, lang);
        setSt(st);
        if ((op.done !== before.done || op.preview !== before.preview) && (p.kind === 'steps' || p.kind === 'momentum')) buildSide();
        syncWhatIf();
        const sk = p.kind === 'rate' && key === 'verdict' ? 'run' : key;
        if (st.some((s) => s.key === sk) && !reduceMotion()) tl.playFrom(sk);
        else tl.toEnd();
        paintAll();
      },
      /** Смена режима «Подробно / Кратко». */
      setMode(m) {
        mode = m;
        op = opened(p, mode);
        setSt(stagesOf(p, op, lang));
        tl.toEnd();
        buildSide();
        syncWhatIf();
        paintAll();
      },
      refresh() {
        op = opened(p, mode);
        setSt(stagesOf(p, op, lang));
        buildMain();
        syncWhatIf();
        tl.toEnd();
        paintAll();
      },
      destroy() {
        tl.pause();
        el.remove();
      },
    };
  }

  MC.gdViews = { mount, STR, _pure: { opened, boxOf, levelsOf, stagesOf, graphOf, whatIf, etaMaxOf, runLen, keyPoints } };
})(typeof window !== 'undefined' ? window : globalThis);
