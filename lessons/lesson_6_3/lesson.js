/* Урок 6.3 «Градиентный спуск: скорость сходимости и ускорение».
 * Рисунки: шаг как минимум параболы-оценки (gd-model), множитель сходимости на квадратичной функции (gd-rate),
 * гонка спуска, тяжёлого шарика и метода Нестерова (gd-race), поиск шага с возвратом (gd-armijo).
 * Чистое ядро MC.gdLesson (функции, методы, параметры по теории, Армихо) проверяет tests/js/lessons_gd.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;

  /* ------------------------------------- ядро: функции ------------------------------------- */
  /** Квадратичная функция в собственном базисе: f(θ) = ½ Σ λᵢ θᵢ². */
  function quad(lams) {
    return {
      f: (p) => 0.5 * p.reduce((s, v, i) => s + lams[i] * v * v, 0),
      g: (p) => p.map((v, i) => lams[i] * v),
      L: Math.max(...lams), mu: Math.min(...lams), fstar: 0, xstar: lams.map(() => 0), lams,
    };
  }
  /** Одномерная функция рисунков 1 и 4: f(x) = ln ch(1,5x) + 0,3x, f'' = 2,25 / ch²(1,5x) ≤ 2,25 = L. */
  const ONE = {
    f: (x) => Math.log(Math.cosh(1.5 * x)) + 0.3 * x,
    d: (x) => 1.5 * Math.tanh(1.5 * x) + 0.3,
    d2: (x) => 2.25 / Math.cosh(1.5 * x) ** 2,
    L: 2.25,
    xstar: Math.atanh(-0.2) / 1.5,
  };
  /** «Банан» Розенброка: f = (1 − x)² + 5(y − x²)², минимум (1; 1), f* = 0. */
  const BANANA = {
    f: (p) => (1 - p[0]) ** 2 + 5 * (p[1] - p[0] * p[0]) ** 2,
    g: (p) => [-2 * (1 - p[0]) - 20 * p[0] * (p[1] - p[0] * p[0]), 10 * (p[1] - p[0] * p[0])],
    fstar: 0, xstar: [1, 1],
  };

  /* ------------------------------------- ядро: методы ------------------------------------- */
  /**
   * Траектория метода из x0 за T шагов.
   *   gd:  θ_{t+1} = θ_t − η∇f(θ_t)
   *   hb:  θ_{t+1} = θ_t − η∇f(θ_t) + β(θ_t − θ_{t−1}),  θ_{−1} = θ_0   (тяжёлый шарик, Поляк)
   *   nag: y_t = θ_t + β_t(θ_t − θ_{t−1}),  θ_{t+1} = y_t − η∇f(y_t)       (Нестеров)
   *        β_t = β (сильно выпуклый случай) или β_t = (t − 1)/(t + 2) при beta: 'auto' (выпуклый случай)
   */
  function run(method, fn, x0, o, T) {
    const P = [x0.slice()];
    let prev = x0.slice();
    let x = x0.slice();
    for (let t = 0; t < T; t++) {
      let nx;
      if (method === 'gd') {
        const g = fn.g(x);
        nx = x.map((v, i) => v - o.eta * g[i]);
      } else if (method === 'hb') {
        const g = fn.g(x);
        nx = x.map((v, i) => v - o.eta * g[i] + o.beta * (v - prev[i]));
      } else {
        const b = o.beta === 'auto' ? Math.max(0, (t - 1) / (t + 2)) : o.beta;
        const y = x.map((v, i) => v + b * (v - prev[i]));
        const g = fn.g(y);
        nx = y.map((v, i) => v - o.eta * g[i]);
      }
      prev = x;
      x = nx;
      P.push(x);
    }
    return P;
  }

  /** Параметры по теории для μ-сильно выпуклой L-гладкой функции. */
  function theory(L, mu) {
    const k = L / mu;
    const sk = Math.sqrt(k);
    return {
      kappa: k,
      gd1: { eta: 1 / L },
      gd: { eta: 2 / (L + mu) },
      hb: { eta: 4 / (Math.sqrt(L) + Math.sqrt(mu)) ** 2, beta: ((sk - 1) / (sk + 1)) ** 2 },
      nag: { eta: 1 / L, beta: (sk - 1) / (sk + 1) },
      rate: { gd1: 1 - 1 / k, gd: (k - 1) / (k + 1), hb: (sk - 1) / (sk + 1), nag: 1 - 1 / sk },
    };
  }
  /** Множитель спуска на квадратичной функции со спектром [μ, L]: q(η) = max(|1 − ημ|, |1 − ηL|). */
  const qOf = (eta, L, mu) => Math.max(Math.abs(1 - eta * mu), Math.abs(1 - eta * L));
  /** Сколько шагов, чтобы множитель q^t стал меньше eps (Infinity, если q ≥ 1). */
  const stepsTo = (q, eps) => (q <= 0 ? 1 : q >= 1 ? Infinity : Math.ceil(Math.log(eps) / Math.log(q)));

  /**
   * Поиск шага с возвратом (Армихо): η = η0, η0β, η0β², … до первого η с
   * f(x − ηg) ≤ f(x) − cη|g|². Возвращает пробы [{eta, val, ok}] и принятый шаг.
   */
  function armijo(f, x, g, o) {
    const g2 = g.reduce((s, v) => s + v * v, 0);
    const fx = f(x);
    const trials = [];
    let eta = o.eta0;
    for (let i = 0; i < 60; i++) {
      const val = f(x.map((v, j) => v - eta * g[j]));
      const ok = val <= fx - o.c * eta * g2;
      trials.push({ eta, val, ok });
      if (ok) return { trials, eta };
      eta *= o.beta;
    }
    return { trials, eta: null };
  }

  const FIG3 = {
    k25: { fn: quad([1, 25]), x: [-5, 5], y: [-1.7, 1.7], start: [-4, 1] },
    k100: { fn: quad([1, 100]), x: [-5, 5], y: [-1.7, 1.7], start: [-4, 1] },
    banana: { fn: BANANA, x: [-2.2, 2.2], y: [-0.9, 3.1], start: [-1.5, 2.5], manual: { gd: { eta: 0.012 }, hb: { eta: 0.012, beta: 0.9 }, nag: { eta: 0.012, beta: 0.9 } } },
  };
  /** Параметры методов рисунка 3: для квадратичных — по теории, для «банана» — подобраны вручную. */
  function fig3Params(key) {
    const c = FIG3[key];
    if (c.manual) return c.manual;
    const th = theory(c.fn.L, c.fn.mu);
    return { gd: th.gd, hb: th.hb, nag: th.nag };
  }

  MC.gdLesson = { quad, ONE, BANANA, run, theory, qOf, stepsTo, armijo, FIG3, fig3Params };
  if (!MC.widget || !MC.fig) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;
  const plotWidth = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  const T = MC.i18n.pick({
    ru: {
      step: 'Шаг', play: 'Пуск', pause: 'Пауза', reset: 'Сначала', fnLabel: 'Функция', stepT: 'шаг $t$',
      f1: {
        kicker: 'Рисунок 1', title: 'Шаг — минимум параболы-оценки', aria: 'График функции, касательная парабола и следующий шаг спуска',
        eta: 'Шаг $\\eta$', model: 'парабола $1/\\eta$', boundL: 'парабола $L$',
        cols: { eta: '$\\eta L$', fx: '$f(x_t)$', fn: '$f(x_{t+1})$', gar: 'оценка теоремы 1' },
        safe: 'Кривизна параболы 1/η не меньше L: парабола лежит над графиком, и спуск по её минимуму гарантированно уменьшает f.',
        risky: 'Кривизна параболы меньше L: парабола местами ниже графика. Теорема 1 ещё гарантирует убывание, пока η < 2/L.',
        bad: 'η ≥ 2/L: теорема 1 ничего не обещает — шаг может увеличить f.',
        up: 'Шаг увеличил функцию: парабола-оценка слишком полога.',
        done: 'Производная почти нулевая: мы в минимуме.',
      },
      f2: {
        kicker: 'Рисунок 2', title: 'Множитель сходимости на квадратичной функции', aria: 'Зависимость множителя q от шага η',
        kappa: 'Обусловленность $\\kappa$', eta: 'Шаг $\\eta L$',
        cols: { q: '$q(\\eta)$', n: 'шагов до $10^{-6}$', best: 'лучший шаг' },
        conv: (n) => 'Сходится: расстояние до минимума за шаг умножается не больше чем на q, до точности 10⁻⁶ нужно ' + n + '.',
        best: 'Это оптимальный шаг 2/(μ + L): обе крайние «моды» затухают одинаково быстро.',
        div: 'q ≥ 1: вдоль направления с λ = L спуск не сходится. Порог устойчивости — η = 2/L.',
        slow: 'Направление с λ = μ затухает медленнее всех: шаг слишком мал для пологой «моды».',
      },
      f3: {
        kicker: 'Рисунок 4', title: 'Спуск, тяжёлый шарик и метод Нестерова', aria: 'Пути трёх методов на карте линий уровня и убывание ошибки',
        k25: 'овраг $\\kappa = 25$', k100: 'овраг $\\kappa = 100$', banana: 'банан',
        gd: 'спуск', hb: 'тяжёлый шарик', nag: 'Нестеров', err: 'lg(f − f*)',
        start: 'Старт. Щёлкните по карте, чтобы выбрать другую начальную точку.',
        stepN: (t) => 'Шаг ' + t + '. Внизу — десятичный логарифм ошибки: прямая линия означает линейную сходимость.',
        params: (txt) => 'Параметры: ' + txt,
        theory: 'по теории (η и β из теорем 4 и 6, у Нестерова η = 1/L)', manual: 'подобраны вручную: η = 0,012, β = 0,9',
      },
      f4: {
        kicker: 'Рисунок 3', title: 'Поиск шага с возвратом (Армихо)', aria: 'Функция вдоль направления спуска и условие Армихо',
        x: 'Точка $x$', eta0: 'Первая проба $\\eta_0$', c: 'Константа $c$', beta: 'Множитель $\\beta$',
        cols: { eta: 'принятый $\\eta$', n: 'проб', low: 'гарантия $\\eta \\ge$' },
        ok: (n) => 'Принят шаг после ' + n + '. Он не меньше min(η₀, 2β(1 − c)/L) — как обещает теорема 5.',
        first: 'Первая проба сразу прошла: η₀ достаточно мал.',
        flat: 'Производная почти нулевая: шагать некуда.',
      },
    },
    en: {
      step: 'Step', play: 'Run', pause: 'Pause', reset: 'Restart', fnLabel: 'Function', stepT: 'step $t$',
      f1: {
        kicker: 'Figure 1', title: 'A step is the minimum of an upper parabola', aria: 'Graph of the function, the tangent parabola and the next descent step',
        eta: 'Step $\\eta$', model: 'parabola $1/\\eta$', boundL: 'parabola $L$',
        cols: { eta: '$\\eta L$', fx: '$f(x_t)$', fn: '$f(x_{t+1})$', gar: 'Theorem 1 bound' },
        safe: 'The curvature 1/η of the parabola is at least L: the parabola lies above the graph, so stepping to its minimum is guaranteed to decrease f.',
        risky: 'The curvature of the parabola is below L: in places it dips under the graph. Theorem 1 still guarantees a decrease while η < 2/L.',
        bad: 'η ≥ 2/L: Theorem 1 promises nothing, and the step may increase f.',
        up: 'The step increased the function: the upper parabola is too flat.',
        done: 'The derivative is almost zero: we are at the minimum.',
      },
      f2: {
        kicker: 'Figure 2', title: 'The convergence factor on a quadratic function', aria: 'The factor q as a function of the step η',
        kappa: 'Condition number $\\kappa$', eta: 'Step $\\eta L$',
        cols: { q: '$q(\\eta)$', n: 'steps to $10^{-6}$', best: 'best step' },
        conv: (n) => 'Converges: each step multiplies the distance to the minimum by at most q; reaching accuracy 10⁻⁶ takes ' + n + '.',
        best: 'This is the optimal step 2/(μ + L): both extreme “modes” decay equally fast.',
        div: 'q ≥ 1: along the direction with λ = L the descent does not converge. The stability threshold is η = 2/L.',
        slow: 'The direction with λ = μ decays slowest of all: the step is too small for the flat “mode”.',
      },
      f3: {
        kicker: 'Figure 4', title: 'Gradient descent, the heavy ball and Nesterov’s method', aria: 'Paths of three methods on a contour map and the decay of the error',
        k25: 'ravine $\\kappa = 25$', k100: 'ravine $\\kappa = 100$', banana: 'banana',
        gd: 'descent', hb: 'heavy ball', nag: 'Nesterov', err: 'lg(f − f*)',
        start: 'Start. Click on the map to choose another starting point.',
        stepN: (t) => 'Step ' + t + '. Below is the base-10 logarithm of the error: a straight line means linear convergence.',
        params: (txt) => 'Parameters: ' + txt,
        theory: 'from theory (η and β from Theorems 4 and 6, η = 1/L for Nesterov)', manual: 'chosen by hand: η = 0.012, β = 0.9',
      },
      f4: {
        kicker: 'Figure 3', title: 'Backtracking line search (Armijo)', aria: 'The function along the descent direction and the Armijo condition',
        x: 'Point $x$', eta0: 'First trial $\\eta_0$', c: 'Constant $c$', beta: 'Factor $\\beta$',
        cols: { eta: 'accepted $\\eta$', n: 'trials', low: 'guarantee $\\eta \\ge$' },
        ok: (n) => 'The step was accepted after ' + n + '. It is at least min(η₀, 2β(1 − c)/L), as Theorem 5 promises.',
        first: 'The first trial passed at once: η₀ is small enough.',
        flat: 'The derivative is almost zero: there is nowhere to step.',
      },
    },
    uz: {
      step: 'Qadam', play: 'Boshlash', pause: 'Pauza', reset: 'Boshidan', fnLabel: 'Funksiya', stepT: 'qadam $t$',
      f1: {
        kicker: '1-rasm', title: 'Qadam — yuqori baho parabolasining minimumi', aria: 'Funksiya grafigi, urinma parabola va tushishning keyingi qadami',
        eta: 'Qadam $\\eta$', model: 'parabola $1/\\eta$', boundL: 'parabola $L$',
        cols: { eta: '$\\eta L$', fx: '$f(x_t)$', fn: '$f(x_{t+1})$', gar: '1-teorema bahosi' },
        safe: 'Parabolaning egriligi 1/η kamida L ga teng: parabola grafikdan yuqorida yotadi, uning minimumiga qadam f ni albatta kamaytiradi.',
        risky: 'Parabolaning egriligi L dan kichik: u ba’zi joylarda grafikdan pastda. η < 2/L ekan, 1-teorema kamayishni hali ham kafolatlaydi.',
        bad: 'η ≥ 2/L: 1-teorema hech narsa va’da qilmaydi — qadam f ni oshirishi mumkin.',
        up: 'Qadam funksiyani oshirdi: yuqori baho parabolasi juda yotiq.',
        done: 'Hosila deyarli nolga teng: biz minimumdamiz.',
      },
      f2: {
        kicker: '2-rasm', title: 'Kvadratik funksiyada yaqinlashish ko‘paytuvchisi', aria: 'q ko‘paytuvchining η qadamga bog‘liqligi',
        kappa: 'Shartlanganlik $\\kappa$', eta: 'Qadam $\\eta L$',
        cols: { q: '$q(\\eta)$', n: '$10^{-6}$ gacha qadamlar', best: 'eng yaxshi qadam' },
        conv: (n) => 'Yaqinlashadi: har qadamda minimumgacha masofa ko‘pi bilan q ga ko‘payadi; 10⁻⁶ aniqlikkacha ' + n + ' kerak.',
        best: 'Bu optimal qadam 2/(μ + L): ikkala chetki «moda» bir xil tez so‘nadi.',
        div: 'q ≥ 1: λ = L yo‘nalishi bo‘ylab tushish yaqinlashmaydi. Barqarorlik chegarasi — η = 2/L.',
        slow: 'λ = μ yo‘nalishi hammadan sekin so‘nadi: qadam yotiq «moda» uchun juda kichik.',
      },
      f3: {
        kicker: '4-rasm', title: 'Gradiyent tushish, og‘ir sharcha va Nesterov usuli', aria: 'Uch usulning sath chiziqlari xaritasidagi yo‘llari va xatoning kamayishi',
        k25: 'jarlik $\\kappa = 25$', k100: 'jarlik $\\kappa = 100$', banana: 'banan',
        gd: 'tushish', hb: 'og‘ir sharcha', nag: 'Nesterov', err: 'lg(f − f*)',
        start: 'Boshlanish. Boshqa boshlang‘ich nuqtani tanlash uchun xaritaga bosing.',
        stepN: (t) => t + '-qadam. Pastda — xatoning o‘nli logarifmi: to‘g‘ri chiziq chiziqli yaqinlashishni bildiradi.',
        params: (txt) => 'Parametrlar: ' + txt,
        theory: 'nazariyadan (η va β — 4- va 6-teoremalardan, Nesterovda η = 1/L)', manual: 'qo‘lda tanlangan: η = 0,012, β = 0,9',
      },
      f4: {
        kicker: '3-rasm', title: 'Qaytish bilan qadam izlash (Armixo)', aria: 'Tushish yo‘nalishi bo‘ylab funksiya va Armixo sharti',
        x: '$x$ nuqta', eta0: 'Birinchi sinov $\\eta_0$', c: '$c$ doimiy', beta: '$\\beta$ ko‘paytuvchi',
        cols: { eta: 'qabul qilingan $\\eta$', n: 'sinovlar', low: 'kafolat $\\eta \\ge$' },
        ok: (n) => 'Qadam ' + n + 'dan keyin qabul qilindi. U min(η₀, 2β(1 − c)/L) dan kichik emas — 5-teorema va’da qilganidek.',
        first: 'Birinchi sinov darhol o‘tdi: η₀ yetarlicha kichik.',
        flat: 'Hosila deyarli nolga teng: qadam tashlashga joy yo‘q.',
      },
    },
  });
  const countSteps = (n) => MC.i18n.count(n, { ru: ['шаг', 'шага', 'шагов'], en: ['step', 'steps'], uz: 'qadam' });
  const countTrials = (n) => MC.i18n.count(n, { ru: ['пробы', 'проб', 'проб'], en: ['trial', 'trials'], uz: 'sinov' });
  const setNote = (fig, text, cls) => {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  };

  /* ------------------------------- рисунок 1: парабола-оценка ------------------------------- */
  MC.widget('gd-model', (el) => {
    const fig = F.shell(el, { kicker: T.f1.kicker, title: T.f1.title });
    const W = plotWidth(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.8 : 0.56)), x: [-3, 3], y: [-0.8, 5], label: T.f1.aria });
    p.axes({ xLabel: 'x', yLabel: 'f(x)' });
    const st = { x: 1.2, eta: 0.35 };
    const eta = F.slider({ label: T.f1.eta, min: 0.05, max: 1.2, step: 0.005, value: st.eta, fmt: (v) => U.fmt(v, 3), oninput: (v) => {
      st.eta = v;
      draw();
    } });
    const stepBtn = F.button('step', T.step, () => {
      st.x = U.clamp(st.x - st.eta * ONE.d(st.x), -2.9, 2.9);
      draw();
    });
    const resetBtn = F.button('reset', T.reset, () => {
      st.x = 1.2;
      draw();
    });
    fig.controls.append(eta.el, H('div', { class: 'row' }, stepBtn, resetBtn));
    const ro = F.readout(fig.readout, [
      { key: 'e', label: T.f1.cols.eta },
      { key: 'a', label: T.f1.cols.fx },
      { key: 'b', label: T.f1.cols.fn },
      { key: 'g', label: T.f1.cols.gar },
    ]);
    function draw() {
      p.clear();
      const x = st.x;
      const fx = ONE.f(x);
      const d = ONE.d(x);
      const nx = x - st.eta * d;
      const model = (y) => fx + d * (y - x) + ((y - x) ** 2) / (2 * st.eta);
      const upper = (y) => fx + d * (y - x) + (ONE.L * (y - x) ** 2) / 2;
      p.fn(upper, 'curve faint dash');
      p.fn(model, 'curve accent thin');
      p.fn(ONE.f, 'curve');
      p.seg(nx, model(nx), nx, ONE.f(nx), 'guide');
      p.dot(nx, model(nx), 'accent small', 4);
      p.dot(nx, ONE.f(nx), 'warm', 5.5);
      p.text(nx, ONE.f(nx), 'x₊', 'lbl warm', { dx: 6, dy: 16 });
      p.handle(x, fx, (pt) => {
        st.x = U.clamp(pt.x, -2.9, 2.9);
        draw();
      });
      const lblX = x > 0 ? -2.85 : 0.6;
      p.text(lblX, 4.6, '— ' + T.f1.model.replace(/\$/g, '').replace('\\eta', 'η'), 'lbl accent');
      p.text(lblX, 4.15, '- - ' + T.f1.boundL.replace(/\$/g, ''), 'lbl');
      const gar = fx - st.eta * (1 - (ONE.L * st.eta) / 2) * d * d;
      ro.set('e', U.fmt(st.eta * ONE.L, 3));
      ro.set('a', U.fmt(fx, 4));
      ro.set('b', U.fmt(ONE.f(nx), 4), ONE.f(nx) <= fx ? 'accent' : 'bad');
      ro.set('g', st.eta * ONE.L < 2 ? '≤ ' + U.fmt(gar, 4) : '—');
      if (Math.abs(d) < 1e-3) setNote(fig, T.f1.done, 'ok');
      else if (ONE.f(nx) > fx) setNote(fig, T.f1.up, 'bad');
      else if (st.eta * ONE.L <= 1) setNote(fig, T.f1.safe, 'ok');
      else if (st.eta * ONE.L < 2) setNote(fig, T.f1.risky, '');
      else setNote(fig, T.f1.bad, 'bad');
    }
    draw();
  });

  /* ------------------------------- рисунок 2: множитель q(η) ------------------------------- */
  MC.widget('gd-rate', (el) => {
    const fig = F.shell(el, { kicker: T.f2.kicker, title: T.f2.title });
    const W = plotWidth(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.75 : 0.5)), x: [0, 2.3], y: [0, 1.3], label: T.f2.aria });
    p.axes({ xLabel: 'ηL', yLabel: 'q' });
    const st = { lk: Math.log10(25), e: 1 };
    const kap = F.slider({ label: T.f2.kappa, min: 0, max: 3, step: 0.01, value: st.lk, map: (v) => 10 ** v, fmt: (v) => U.fmt(v, v < 10 ? 2 : 0), oninput: (v) => {
      st.lk = Math.log10(v);
      draw();
    } });
    const eta = F.slider({ label: T.f2.eta, min: 0.01, max: 2.25, step: 0.005, value: st.e, fmt: (v) => U.fmt(v, 3), oninput: (v) => {
      st.e = v;
      draw();
    } });
    const bestBtn = F.button('level', T.f2.cols.best.replace(/\$/g, ''), () => {
      const k = 10 ** st.lk;
      st.e = 2 / (1 + 1 / k);
      eta.set(st.e);
      draw();
    });
    for (const s of [kap, eta]) s.el.style.flexBasis = '100%';
    fig.controls.append(kap.el, eta.el, H('div', { class: 'row' }, bestBtn));
    const ro = F.readout(fig.readout, [
      { key: 'k', label: '$\\kappa = L/\\mu$' },
      { key: 'q', label: T.f2.cols.q },
      { key: 'n', label: T.f2.cols.n },
    ]);
    function draw() {
      p.clear();
      const k = 10 ** st.lk;
      const mu = 1 / k;
      p.fn((e) => Math.abs(1 - e * mu), 'curve teal thin');
      p.fn((e) => Math.abs(1 - e), 'curve warm thin');
      p.fn((e) => qOf(e, 1, mu), 'curve accent');
      p.seg(0, 1, 2.3, 1, 'guide');
      const best = 2 / (1 + mu);
      p.seg(1, 0, 1, 1.3, 'guide');
      p.seg(2, 0, 2, 1.3, 'guide');
      p.text(1, 1.22, '1/L', 'lbl', { dx: 4 });
      p.text(2, 1.22, '2/L', 'lbl', { dx: 4 });
      p.dot(best, qOf(best, 1, mu), 'hollow', 4.5);
      p.text(2.27, Math.abs(1 - 2.27 * mu) - 0.12, '|1 − ημ|', 'lbl teal', { anchor: 'end' });
      p.text(0.2, 0.62, '|1 − ηL|', 'lbl warm');
      const q = qOf(st.e, 1, mu);
      p.dot(st.e, Math.min(q, 1.3), 'accent', 5.5);
      const n = stepsTo(q, 1e-6);
      ro.set('k', U.fmt(k, k < 10 ? 2 : 0));
      ro.set('q', U.fmt(q, 4), q < 1 ? 'accent' : 'bad');
      ro.set('n', Number.isFinite(n) ? String(n) : '∞');
      if (q >= 1) setNote(fig, T.f2.div, 'bad');
      else if (Math.abs(st.e - best) < 0.006) setNote(fig, T.f2.best + ' ' + T.f2.conv(countSteps(n)), 'ok');
      else if (st.e < best) setNote(fig, T.f2.slow + ' ' + T.f2.conv(countSteps(n)), '');
      else setNote(fig, T.f2.conv(countSteps(n)), '');
    }
    draw();
  });

  /* ------------------------------- рисунок 3: гонка методов ------------------------------- */
  MC.widget('gd-race', (el) => {
    const fig = F.shell(el, { kicker: T.f3.kicker, title: T.f3.title });
    const W = plotWidth(fig.plot);
    const N = 300;
    const M = ['gd', 'hb', 'nag'];
    const CLS = { gd: 'accent', hb: 'warm', nag: 'teal' };
    let key = 'k25';
    let cfg = FIG3[key];
    const st = { start: cfg.start.slice(), t: 0, show: { gd: true, hb: true, nag: true }, paths: {} };
    const map = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.62 : 0.46)), x: cfg.x, y: cfg.y, equal: true, label: T.f3.aria });
    const err = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.55 : 0.34)), x: [0, N], y: [-12, 3], margin: { l: 40, b: 26 } });
    err.axes({ xLabel: 't', yLabel: T.f3.err, yTicks: [-12, -9, -6, -3, 0, 3] });

    const compute = () => {
      const pr = fig3Params(key);
      for (const m of M) st.paths[m] = run(m, cfg.fn, st.start, pr[m], N);
    };
    const setFn = (k) => {
      key = k;
      cfg = FIG3[k];
      st.start = cfg.start.slice();
      map.setDomain(cfg.x, cfg.y);
      map.back.replaceChildren();
      map.axes({ grid: false, labels: false });
      const f0 = cfg.fn.f(cfg.start);
      const levels = Array.from({ length: 18 }, (_, i) => f0 * 1.6 * 0.55 ** i).reverse();
      map.contours((x, y) => cfg.fn.f([x, y]), levels, { major: (c, i) => i % 3 === 0, nx: 160 });
      map.dot(cfg.fn.xstar[0], cfg.fn.xstar[1], 'hollow', 4, 'back');
      reset();
    };
    const reset = () => {
      pl.pause();
      st.t = 0;
      compute();
      draw();
    };
    const step = () => {
      if (st.t >= N) return false;
      st.t = Math.min(N, st.t + (st.t < 40 ? 1 : 3));
      draw();
      return true;
    };
    const choose = F.seg(Object.keys(FIG3).map((k) => ({ value: k, label: T.f3[k] })), key, setFn, T.fnLabel);
    const checks = H('div', { class: 'row' }, ...M.map((m) => F.check(T.f3[m], true, (on) => {
      st.show[m] = on;
      draw();
    }).el));
    const playBtn = F.button('play', T.play, () => pl.toggle());
    const pl = F.player(step, { interval: 70, onchange: (on) => playBtn.replaceChildren(MC.ui.icon(on ? 'pause' : 'play'), on ? T.pause : T.play) });
    const stepBtn = F.button('step', T.step, () => {
      pl.pause();
      step();
    });
    const resetBtn = F.button('reset', T.reset, reset);
    fig.controls.append(choose.el, checks, H('div', { class: 'row' }, stepBtn, playBtn, resetBtn));
    const ro = F.readout(fig.readout, [{ key: 't', label: T.stepT }, ...M.map((m) => ({ key: m, label: T.f3[m] }))]);

    map.svg.addEventListener('click', (e) => {
      const pt = map.toData(e);
      st.start = [U.clamp(pt.x, cfg.x[0] + 0.05, cfg.x[1] - 0.05), U.clamp(pt.y, map.yd[0] + 0.05, map.yd[1] - 0.05)];
      reset();
    });
    map.svg.style.cursor = 'crosshair';

    const lg = (v) => (v > 1e-14 ? Math.log10(v) : -14);
    function draw() {
      map.clear();
      err.clear();
      const fs = cfg.fn.fstar;
      // штриховые — теоретические скорости для квадратичных функций: q^{2t} и ρ^{2t}
      if (!cfg.manual) {
        const th = theory(cfg.fn.L, cfg.fn.mu);
        const f0 = cfg.fn.f(st.start);
        err.path([[0, lg(f0)], [N, lg(f0) + 2 * N * Math.log10(th.rate.gd)]], 'curve accent dash thin');
        err.path([[0, lg(f0)], [N, lg(f0) + 2 * N * Math.log10(th.rate.hb)]], 'curve warm dash thin');
      }
      for (const m of M) {
        if (!st.show[m]) continue;
        const P = st.paths[m];
        const vis = P.slice(0, st.t + 1).filter((q) => Math.abs(q[0]) < 50 && Math.abs(q[1]) < 50);
        map.path(vis, 'curve thin ' + CLS[m]);
        const last = P[st.t];
        if (Math.abs(last[0]) < 50) map.dot(last[0], last[1], CLS[m], 4.5);
        err.path(P.slice(0, st.t + 1).map((q, i) => [i, lg(cfg.fn.f(q) - fs)]), 'curve ' + CLS[m]);
      }
      map.dot(st.start[0], st.start[1], '', 4);
      ro.set('t', String(st.t));
      for (const m of M) ro.set(m, st.show[m] ? U.fmt(cfg.fn.f(st.paths[m][st.t]) - fs, 3) : '—', CLS[m]);
      const params = T.f3.params(cfg.manual ? T.f3.manual : T.f3.theory);
      setNote(fig, (st.t === 0 ? T.f3.start : T.f3.stepN(st.t)) + ' ' + params, '');
    }
    setFn('k25');
  });

  /* ------------------------------- рисунок 4: Армихо ------------------------------- */
  MC.widget('gd-armijo', (el) => {
    const fig = F.shell(el, { kicker: T.f4.kicker, title: T.f4.title });
    const W = plotWidth(fig.plot);
    const st = { x: 2, eta0: 2, c: 0.5, beta: 0.5 };
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.75 : 0.5)), x: [0, 2.2], y: [-1, 4], label: T.f4.aria });
    const sl = (k, o) => F.slider(Object.assign({ label: T.f4[k], step: 0.01, value: st[k], fmt: (v) => U.fmt(v, 2), oninput: (v) => {
      st[k] = v;
      draw();
    } }, o));
    const sx = sl('x', { min: -2.8, max: 2.8 });
    const se = sl('eta0', { min: 0.1, max: 3 });
    const sc = sl('c', { min: 0.05, max: 0.95 });
    const sb = sl('beta', { min: 0.2, max: 0.9 });
    for (const s of [sx, se, sc, sb]) s.el.style.flexBasis = '100%';
    fig.controls.append(sx.el, se.el, sc.el, sb.el);
    const ro = F.readout(fig.readout, [
      { key: 'e', label: T.f4.cols.eta },
      { key: 'n', label: T.f4.cols.n },
      { key: 'l', label: T.f4.cols.low },
    ]);
    function draw() {
      const x = st.x;
      const d = ONE.d(x);
      const fx = ONE.f(x);
      const xmax = st.eta0 * 1.1;
      const phi = (e) => ONE.f(x - e * d);
      let lo = fx - st.c * xmax * d * d;
      let hi = fx;
      for (let i = 0; i <= 100; i++) {
        const v = phi((xmax * i) / 100);
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
      const pad = (hi - lo) * 0.12 + 0.05;
      p.setDomain([0, xmax], [lo - pad, hi + pad]);
      p.axes({ xLabel: 'η', yLabel: 'f(x − ηf′(x))' });
      p.clear();
      p.fn((e) => fx - e * d * d, 'guide');
      p.fn((e) => fx - st.c * e * d * d, 'curve warm thin dash');
      p.fn(phi, 'curve');
      const r = armijo((v) => ONE.f(v[0]), [x], [d], st);
      r.trials.forEach((tr, i) => {
        if (tr.eta > xmax * 1.001) return;
        p.dot(tr.eta, tr.val, tr.ok ? 'accent' : 'hollow', tr.ok ? 6 : 4.5);
        p.text(tr.eta, tr.val, String(i + 1), 'lbl', { dx: 6, dy: -8 });
      });
      const low = Math.min(st.eta0, (2 * st.beta * (1 - st.c)) / ONE.L);
      ro.set('e', r.eta === null ? '—' : U.fmt(r.eta, 4), 'accent');
      ro.set('n', String(r.trials.length));
      ro.set('l', U.fmt(low, 4));
      if (Math.abs(d) < 1e-3) setNote(fig, T.f4.flat, 'ok');
      else if (r.trials.length === 1) setNote(fig, T.f4.first, 'ok');
      else setNote(fig, T.f4.ok(countTrials(r.trials.length)), 'ok');
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
