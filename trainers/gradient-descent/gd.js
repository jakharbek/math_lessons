/* =====================================================================================
 * Тренажёр «Градиентный спуск» (trainers/gradient-descent): чистая логика без DOM — MC.gdTrainer._pure.
 *
 * Четыре формата задач, как в уроках 6.1 и 6.3:
 *   steps    — шаги спуска x_{t+1} = x_t − η∇f(x_t) по одной или двум переменным; затем (по желанию) — что будет дальше;
 *   rate     — шаг и скорость сходимости на квадратичной функции: L, μ, κ, порог 2/L, шаги 1/L и 2/(μ + L),
 *              множитель q(η) = max(|1 − ημ|, |1 − ηL|), число шагов и поведение спуска (теорема 4 урока 6.3);
 *   momentum — тяжёлый шарик x_{t+1} = x_t − η∇f(x_t) + β(x_t − x_{t−1}) и метод Нестерова; параметры по теореме 6;
 *   armijo   — поиск шага с возвратом: пробы η₀, η₀β, … до условия f(P − ηg) ≤ f(P) − cη‖g‖².
 *
 * Все числа задачи считает тренажёр (data): ИИ присылает только условие и свои ответы — их сверяет validate,
 * ошибочная задача один раз уходит модели на исправление. Ответ ученика — число (можно дробью, корнем, π)
 * или формула производной; число принимается точно или с точностью до записанного округления, а в следующем
 * шаге — и от собственного округлённого числа ученика. Типичные ошибки (шаг по градиенту, забытый η, инерция
 * с другим знаком, 1/L вместо 2/L…) узнаются и объясняются (whyWrong).
 *
 * Режимы: guided («Подробно» — градиент, сдвиг, новая точка, значение функции) и free («Кратко» — только
 * новая точка и значение). Проверка — tests/js/gdtrainer.test.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const ID = 'gradient-descent';
  const E = () => MC.expr;
  const LANGS = ['ru', 'en', 'uz'];
  const KINDS = ['steps', 'rate', 'momentum', 'armijo'];
  const VERDICTS = ['monotone', 'oscillate', 'stall', 'diverge'];
  const ASKS = ['curv', 'thr', 'q', 'count', 'verdict'];
  const MODES = ['guided', 'free'];
  const pickL = (d, lang) => (d && typeof d === 'object' && !Array.isArray(d) ? (d[lang] !== undefined ? d[lang] : d.ru) : d);

  /* =================================================================================
   * Числа: текст и TeX по правилам языка (ru, uz — запятая и «;», en — точка и «,»)
   * ================================================================================= */
  function plain(x, d = 5) {
    let s = String(Number((+x).toFixed(d)));
    if (s === '-0') s = '0';
    return s;
  }
  /** Очень большое или очень малое (не ноль) число: {m: мантисса, e: порядок} или null. */
  function sci(x) {
    const a = Math.abs(x);
    if (!(a >= 1e6 || (a > 0 && a < 1e-5 && Number(x.toFixed(5)) === 0))) return null;
    const e = Math.floor(Math.log10(a));
    let m = Number((x / Math.pow(10, e)).toFixed(3));
    return { m, e };
  }
  /** Число для текста: «−0,25», «1,25·10^12». */
  const num = (x, lang, d = 5) => {
    if (!Number.isFinite(x)) return x > 0 ? '∞' : x < 0 ? '−∞' : '—';
    const sc = sci(x);
    const fix = (s) => s.replace('-', '−').replace('.', lang === 'en' ? '.' : ',');
    return sc ? fix(String(sc.m)) + '·10^' + String(sc.e).replace('-', '−') : fix(plain(x, d));
  };
  /** Число для TeX: «-0{,}25», «1{,}25\cdot 10^{12}». */
  const ntex = (x, lang, d = 5) => {
    if (!Number.isFinite(x)) return x > 0 ? '\\infty' : '-\\infty';
    const sc = sci(x);
    const fix = (s) => s.replace('.', lang === 'en' ? '.' : '{,}');
    return sc ? fix(String(sc.m)) + '\\cdot 10^{' + sc.e + '}' : fix(plain(x, d));
  };
  /** Число в скобках, если отрицательное: для подстановок «0{,}25\cdot(-8)». */
  const pn = (x, lang, d = 5) => (x < 0 && Number.isFinite(x) ? '(' + ntex(x, lang, d) + ')' : ntex(x, lang, d));
  /** Простая дробь, если число — p/q с небольшим q и бесконечной десятичной записью: \frac{1}{6} \approx 0{,}16667. */
  function fracOf(x) {
    if (!Number.isFinite(x)) return null;
    for (let q = 2; q <= 400; q++) {
      const p = Math.round(x * q);
      if (Math.abs(x * q - p) < 1e-9 * Math.max(1, Math.abs(x * q))) {
        let r = q;
        while (r % 2 === 0) r /= 2;
        while (r % 5 === 0) r /= 5;
        return r === 1 ? null : { p, q };
      }
    }
    return null;
  }
  function exactTex(x, lang, d = 5) {
    const fr = fracOf(x);
    if (!fr) return ntex(x, lang, d);
    const s = (fr.p < 0 ? '-' : '') + '\\frac{' + Math.abs(fr.p) + '}{' + fr.q + '}';
    return s + ' \\approx ' + ntex(x, lang, d);
  }
  const sepT = (lang) => (lang === 'en' ? ',\\ ' : ';\\ ');
  /** Точка в TeX: одно число или (a; b). */
  const ptex = (P, lang, d = 5) => (P.length === 1 ? ntex(P[0], lang, d) : '(' + P.map((v) => ntex(v, lang, d)).join(sepT(lang)) + ')');
  const ptxt = (P, lang, d = 4) => (P.length === 1 ? num(P[0], lang, d) : '(' + P.map((v) => num(v, lang, d)).join(lang === 'en' ? ', ' : '; ') + ')');
  const norm2 = (v) => v.reduce((s, a) => s + a * a, 0);
  const finite = (x) => typeof x === 'number' && Number.isFinite(x);
  const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

  /* =================================================================================
   * Линейная алгебра для квадратичных функций (n ≤ 3)
   * ================================================================================= */
  /** Собственные значения симметричной матрицы (метод Якоби), по возрастанию; vecs — столбцы. */
  function eigSym(A) {
    const n = A.length;
    const a = A.map((r) => r.slice());
    const V = a.map((_, i) => a.map((__, j) => (i === j ? 1 : 0)));
    for (let sweep = 0; sweep < 60; sweep++) {
      let off = 0;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
      if (off < 1e-24) break;
      for (let p = 0; p < n; p++) {
        for (let q = p + 1; q < n; q++) {
          if (Math.abs(a[p][q]) < 1e-15) continue;
          const th = (a[q][q] - a[p][p]) / (2 * a[p][q]);
          const t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
          const c = 1 / Math.sqrt(t * t + 1);
          const s = t * c;
          for (let k = 0; k < n; k++) {
            const akp = a[k][p];
            const akq = a[k][q];
            a[k][p] = c * akp - s * akq;
            a[k][q] = s * akp + c * akq;
          }
          for (let k = 0; k < n; k++) {
            const apk = a[p][k];
            const aqk = a[q][k];
            a[p][k] = c * apk - s * aqk;
            a[q][k] = s * apk + c * aqk;
          }
          for (let k = 0; k < n; k++) {
            const vkp = V[k][p];
            const vkq = V[k][q];
            V[k][p] = c * vkp - s * vkq;
            V[k][q] = s * vkp + c * vkq;
          }
        }
      }
    }
    const idx = a.map((_, i) => i).sort((i, j) => a[i][i] - a[j][j]);
    return { vals: idx.map((i) => a[i][i]), vecs: idx.map((i) => V.map((r) => r[i])) };
  }
  /** Решение A x = b (Гаусс с выбором главного элемента); null, если матрица вырождена. */
  function solve(A, b) {
    const n = A.length;
    const M = A.map((r, i) => r.concat([b[i]]));
    for (let c = 0; c < n; c++) {
      let piv = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
      if (Math.abs(M[piv][c]) < 1e-12) return null;
      [M[c], M[piv]] = [M[piv], M[c]];
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const k = M[r][c] / M[c][c];
        for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j];
      }
    }
    return M.map((r, i) => r[n] / r[i]);
  }

  /* =================================================================================
   * Функция задачи
   * ================================================================================= */
  const ARG_RE = /^[a-df-z]$/;
  /**
   * Скомпилировать функцию задачи: {ok, n, args, f(P), g(P), gradAst, tex(lang), gtex(lang, i)} или {ok: false, error}.
   * Градиент — символьный (MC.expr.diff + simplify); формулы градиента от ИИ только сверяются с ним.
   */
  function compileFn(fn) {
    if (!fn || !Array.isArray(fn.args) || !fn.args.length || fn.args.length > 2) return { ok: false, error: 'args' };
    const args = fn.args.map(String);
    if (!args.every((a) => ARG_RE.test(a)) || new Set(args).size !== args.length) return { ok: false, error: 'args' };
    const c = E().compile(String(fn.expr || ''), args);
    if (!c.ok) return { ok: false, error: 'expr' };
    const gradAst = args.map((a) => E().simplify(E().diff(c.ast, a)));
    const scope = (P) => {
      const s = {};
      args.forEach((a, i) => (s[a] = P[i]));
      return s;
    };
    return {
      ok: true,
      n: args.length,
      args,
      name: /^[A-Za-z]$/.test(fn.name || '') ? fn.name : 'f',
      ast: c.ast,
      f: (P) => E().evaluate(c.ast, scope(P)),
      g: (P) => gradAst.map((a) => E().evaluate(a, scope(P))),
      gradAst,
      tex: (lang) => c.tex(lang === 'en' ? '.' : ','),
      gtex: (lang, i) => E().toTeX(gradAst[i], lang === 'en' ? '.' : ','),
      gtext: (i) => E().toText(gradAst[i]),
    };
  }

  /** Квадратичная ли функция (гессиан постоянен) и её спектр: {H, lams, L, mu, kappa, xstar, fstar, vecs} или null. */
  function quadInfo(F) {
    const n = F.n;
    const h = 1e-3;
    const hess = (P) => {
      const H = [];
      for (let i = 0; i < n; i++) {
        const row = [];
        for (let j = 0; j < n; j++) {
          const a = P.slice();
          const b = P.slice();
          a[j] += h;
          b[j] -= h;
          row.push((F.g(a)[i] - F.g(b)[i]) / (2 * h));
        }
        H.push(row);
      }
      return H;
    };
    const pts = [[0.3, -0.7], [1.9, 2.3], [-2.6, 0.9], [4.1, -3.3]].map((p) => p.slice(0, n));
    const Hs = pts.map(hess);
    const H0 = Hs[0];
    if (!H0.every((r) => r.every(finite))) return null;
    for (const H of Hs) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!close(H[i][j], H0[i][j], 1e-6)) return null;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!close(H0[i][j], H0[j][i], 1e-6)) return null;
    // проверка самой функции: f(P) = f(0) + g(0)·P + ½ PᵀHP в нескольких точках
    const z = new Array(n).fill(0);
    const f0 = F.f(z);
    const g0 = F.g(z);
    const H = H0.map((r) => r.map((v) => Math.round(v * 1e8) / 1e8));
    for (const P of pts) {
      const q = f0 + g0.reduce((s, v, i) => s + v * P[i], 0) + 0.5 * P.reduce((s, v, i) => s + v * H[i].reduce((t, w, j) => t + w * P[j], 0), 0);
      if (!close(q, F.f(P), 1e-7)) return null;
    }
    const eg = eigSym(H);
    const lams = eg.vals.map((v) => Math.round(v * 1e9) / 1e9);
    const L = lams[n - 1];
    const mu = lams[0];
    const xstar = mu > 0 ? solve(H, g0.map((v) => -v)) : null;
    return { H, lams, vecs: eg.vecs, L, mu, kappa: mu > 0 ? L / mu : Infinity, xstar, fstar: xstar ? F.f(xstar) : null };
  }

  /* =================================================================================
   * Методы
   * ================================================================================= */
  /**
   * Траектория из x0 за T шагов: {X: [x0, …, x_T], G: [∇f в точке вычисления], Y: [ỹ_t] (Нестеров),
   * V: [β(x_t − x_{t−1})] (тяжёлый шарик и Нестеров), Fv: [f(x_t)]}.
   *   gd:  x_{t+1} = x_t − η∇f(x_t)
   *   hb:  x_{t+1} = x_t − η∇f(x_t) + β(x_t − x_{t−1}),  x_{−1} = x_0
   *   nag: ỹ_t = x_t + β(x_t − x_{t−1}),  x_{t+1} = ỹ_t − η∇f(ỹ_t)
   */
  function iterate(F, o) {
    const X = [o.x0.slice()];
    const G = [];
    const Y = [];
    const V = [];
    let prev = o.x0.slice();
    let x = o.x0.slice();
    const beta = o.method === 'gd' ? 0 : o.beta || 0;
    for (let t = 0; t < o.T; t++) {
      const v = x.map((a, i) => beta * (a - prev[i]));
      let nx;
      if (o.method === 'nag') {
        const y = x.map((a, i) => a + v[i]);
        const g = F.g(y);
        Y.push(y);
        G.push(g);
        nx = y.map((a, i) => a - o.eta * g[i]);
      } else {
        const g = F.g(x);
        G.push(g);
        Y.push(x.slice());
        nx = x.map((a, i) => a - o.eta * g[i] + v[i]);
      }
      V.push(v);
      prev = x;
      x = nx;
      X.push(x);
    }
    return { X, G, Y, V, Fv: X.map((P) => F.f(P)) };
  }

  /**
   * Что делает метод при долгом счёте: 'monotone' (сходится, не перелетая минимум ни по одной координате),
   * 'oscillate' (сходится, перелетая минимум), 'stall' (ни сходится, ни расходится), 'diverge' или 'unclear'
   * (поведение на границе, ушёл в бесконечность без роста f и т. п. — для вопроса «что дальше» не годится).
   */
  function classify(F, o) {
    const N = o.N || 4000;
    const X = [o.x0.slice()];
    let prev = o.x0.slice();
    let x = o.x0.slice();
    const beta = o.method === 'gd' ? 0 : o.beta || 0;
    const scale = Math.max(1, ...o.x0.map(Math.abs));
    for (let t = 0; t < N; t++) {
      const v = x.map((a, i) => beta * (a - prev[i]));
      const base = o.method === 'nag' ? x.map((a, i) => a + v[i]) : x;
      const g = F.g(base);
      const nx = base.map((a, i) => a - o.eta * g[i] + (o.method === 'nag' ? 0 : v[i]));
      prev = x;
      x = nx;
      if (!x.every(finite) || Math.max(...x.map(Math.abs)) > 1e7 * scale) {
        const fs = X.slice(-5).map((P) => F.f(P));
        return fs.length < 2 || fs[fs.length - 1] > fs[0] || !finite(F.f(x)) ? 'diverge' : 'unclear';
      }
      X.push(x);
    }
    const gN = Math.sqrt(norm2(F.g(x)));
    const g0 = Math.sqrt(norm2(F.g(o.x0)));
    const gMid = Math.sqrt(norm2(F.g(X[Math.floor(N / 2)])));
    const converged = gN <= 1e-9 * Math.max(1, g0) || (gN < 0.2 * gMid && gN < 1e-4 * Math.max(1, g0));
    if (!converged) {
      // постоянные колебания: |x_t − x_{t−2}| мал, но шаг не мал
      const a = X[N];
      const b = X[N - 2];
      const c = X[N - 1];
      const cyc = Math.sqrt(norm2(a.map((v, i) => v - b[i])));
      const jump = Math.sqrt(norm2(a.map((v, i) => v - c[i])));
      if (cyc < 1e-6 * Math.max(1, jump) && jump > 1e-6) return 'stall';
      return gN > 0.9 * gMid ? 'stall' : 'unclear';
    }
    const xs = x;
    let flips = 0;
    let unsure = false;
    for (let i = 0; i < xs.length; i++) {
      let last = 0;
      let k = 0;
      for (const P of X) {
        const d = P[i] - xs[i];
        if (Math.abs(d) < 1e-7 * Math.max(1, Math.abs(xs[i]), Math.abs(o.x0[i] - xs[i]))) continue;
        const s = Math.sign(d);
        if (last && s !== last) k++;
        last = s;
      }
      if (k === 1 || k === 2) unsure = true;
      flips = Math.max(flips, k);
    }
    if (flips >= 3) return 'oscillate';
    if (flips === 0 && !unsure) return 'monotone';
    return o.method === 'gd' ? (flips ? 'oscillate' : 'monotone') : 'unclear';
  }

  /** Параметры по теории для μ-сильно выпуклой L-гладкой квадратичной функции (урок 6.3, теоремы 4, 6, 7). */
  function theory(L, mu) {
    const k = L / mu;
    const sk = Math.sqrt(k);
    const rho = (sk - 1) / (sk + 1);
    return {
      kappa: k, rho,
      gd: { eta1: 1 / L, etaMax: 2 / L, etaOpt: 2 / (L + mu), qOpt: (k - 1) / (k + 1) },
      hb: { eta: 4 / (Math.sqrt(L) + Math.sqrt(mu)) ** 2, beta: rho * rho, rate: rho },
      nag: { eta: 1 / L, beta: rho },
    };
  }
  const qOf = (eta, L, mu) => Math.max(Math.abs(1 - eta * mu), Math.abs(1 - eta * L));
  /** Число шагов t, чтобы q^t ≤ 10^{−digits}: ⌈digits·ln 10 / ln(1/q)⌉. */
  const stepsTo = (q, digits) => (q <= 1e-12 ? 1 : q >= 1 ? Infinity : Math.ceil((digits * Math.LN10) / Math.log(1 / q) - 1e-9));

  /** Поиск шага с возвратом (Армихо): {g, g2, f0, trials: [{eta, P, val, thr, ok}], eta, P, fP}. */
  function armijoRun(F, x, o) {
    const g = F.g(x);
    const g2 = norm2(g);
    const f0 = F.f(x);
    const trials = [];
    let eta = o.eta0;
    for (let k = 0; k < 12; k++) {
      const P = x.map((v, i) => v - eta * g[i]);
      const val = F.f(P);
      const thr = f0 - o.c * eta * g2;
      const ok = val <= thr + 1e-12 * Math.max(1, Math.abs(thr));
      trials.push({ eta, P, val, thr, ok });
      if (ok) return { g, g2, f0, trials, eta, P, fP: val };
      eta *= o.shrink;
    }
    return { g, g2, f0, trials, eta: null, P: null, fP: null };
  }

  /* =================================================================================
   * Тексты
   * ================================================================================= */
  const STR = {
    ru: {
      title: 'Градиентный спуск',
      summary: 'Тренажёр: шаги градиентного спуска вручную, выбор шага и скорость сходимости, инерция и метод Нестерова, правило Армихо; задачи составляет ИИ, числа проверяет тренажёр.',
      kicker: 'Тренажёр', toLessons: 'уроки 6.1 и 6.3',
      kinds: { steps: 'Шаги спуска', rate: 'Шаг и скорость сходимости', momentum: 'Инерция и Нестеров', armijo: 'Поиск шага (Армихо)' },
      kindsDesc: {
        steps: 'Посчитать несколько шагов $x_{t+1} = x_t - \\eta\\nabla f(x_t)$ и предсказать, что будет дальше.',
        rate: 'Для квадратичной функции найти $L$, $\\mu$, $\\kappa$, порог $2/L$, лучший шаг $\\frac{2}{\\mu + L}$, множитель $q(\\eta)$ и число шагов.',
        momentum: 'Шаги тяжёлого шарика и метода Нестерова; параметры $\\eta$, $\\beta$ по теореме 6.',
        armijo: 'Пробовать $\\eta_0, \\eta_0\\beta, \\ldots$, пока не выполнится условие Армихо.',
      },
      levels: [
        { name: 'Простой', desc: 'Одна переменная, «круглые» числа: $x^2$, $(x - 3)^2$, шаг $\\eta = 0{,}25$.' },
        { name: 'Средний', desc: 'Две переменные, овраг $x^2 + 5y^2$, функция потерь линейной регрессии, инерция.' },
        { name: 'Сложный', desc: 'Невыпуклые функции («банан»), логистические потери, метод Нестерова, правило Армихо, $\\kappa = 100$.' },
      ],
      modes: { guided: 'Подробно', free: 'Кратко' },
      modesHint: { guided: 'градиент, сдвиг, новая точка и значение функции — каждое число отдельно', free: 'только новая точка и значение функции — промежуточное считайте сами' },
      verdicts: {
        monotone: 'сходится монотонно — подходит к минимуму с одной стороны',
        oscillate: 'сходится с колебаниями — перелетает минимум, но размах убывает',
        stall: 'не сходится и не расходится — прыгает туда-обратно',
        diverge: 'расходится — уходит всё дальше от минимума',
      },
      yes: 'да, принять', no: 'нет, уменьшить',
      // проверка
      ok: 'Верно.', approx: (v) => 'Верно с точностью до округления; точно: ' + v + '.', carried: 'Верно для вашего округлённого числа выше.',
      wrong: 'Неверно.', empty: 'Впишите ответ.', needNum: 'Нужно число: например, 0,25, 1/6 или 2sqrt(2).', needExpr: 'Не получилось разобрать формулу.',
      exprVars: (v) => 'Формула может зависеть только от ' + v + '.',
      // шаги
      stepGrad: 'Формула градиента', stepGrad1: 'Формула производной',
      stepParams: 'Параметры по теореме 6', stepParamsNag: 'Параметры метода Нестерова',
      stepIt: (t) => 'Шаг ' + (t + 1), stepVerdict: 'Что будет дальше?',
      stepCurv: 'Гладкость и выпуклость', stepThr: 'Какой шаг брать', stepQ: 'Множитель сходимости', stepCount: 'Сколько шагов нужно',
      stepAg: 'Градиент в точке', stepTrial: (k) => 'Проба ' + (k + 1), stepAcc: 'Принятый шаг',
      // разбор
      decreased: (d) => 'функция уменьшилась на $' + d + '$', increased: (d) => 'функция выросла на $' + d + '$ — шаг слишком велик', increasedMom: (d) => 'функция выросла на $' + d + '$: у методов с инерцией $f$ не обязана убывать на каждом шаге', same: 'функция не изменилась',
      done: 'Задача решена.', doneShown: 'Задача разобрана — часть ответов показал тренажёр.',
    },
    en: {
      title: 'Gradient descent',
      summary: 'Practice: gradient-descent steps by hand, choosing the step and the convergence rate, momentum and Nesterov’s method, the Armijo rule; the AI writes the problems, the trainer checks every number.',
      kicker: 'Practice', toLessons: 'lessons 6.1 and 6.3',
      kinds: { steps: 'Descent steps', rate: 'Step size and convergence rate', momentum: 'Momentum and Nesterov', armijo: 'Step search (Armijo)' },
      kindsDesc: {
        steps: 'Compute a few steps $x_{t+1} = x_t - \\eta\\nabla f(x_t)$ and predict what happens next.',
        rate: 'For a quadratic function find $L$, $\\mu$, $\\kappa$, the threshold $2/L$, the best step $\\frac{2}{\\mu + L}$, the factor $q(\\eta)$ and the number of steps.',
        momentum: 'Steps of the heavy ball and of Nesterov’s method; the parameters $\\eta$, $\\beta$ from Theorem 6.',
        armijo: 'Try $\\eta_0, \\eta_0\\beta, \\ldots$ until the Armijo condition holds.',
      },
      levels: [
        { name: 'Easy', desc: 'One variable, round numbers: $x^2$, $(x - 3)^2$, step $\\eta = 0.25$.' },
        { name: 'Medium', desc: 'Two variables, the ravine $x^2 + 5y^2$, the loss of linear regression, momentum.' },
        { name: 'Hard', desc: 'Non-convex functions (the “banana”), logistic loss, Nesterov’s method, the Armijo rule, $\\kappa = 100$.' },
      ],
      modes: { guided: 'Step by step', free: 'Compact' },
      modesHint: { guided: 'the gradient, the shift, the new point and the function value — each number separately', free: 'only the new point and the function value — do the intermediate arithmetic yourself' },
      verdicts: {
        monotone: 'converges monotonically — approaches the minimum from one side',
        oscillate: 'converges with oscillations — overshoots the minimum, but the swings shrink',
        stall: 'neither converges nor diverges — jumps back and forth',
        diverge: 'diverges — moves ever farther from the minimum',
      },
      yes: 'yes, accept', no: 'no, shrink',
      ok: 'Correct.', approx: (v) => 'Correct up to rounding; exactly: ' + v + '.', carried: 'Correct for your rounded number above.',
      wrong: 'Not correct.', empty: 'Enter an answer.', needNum: 'A number is needed: for example 0.25, 1/6 or 2sqrt(2).', needExpr: 'Could not read the formula.',
      exprVars: (v) => 'The formula may depend only on ' + v + '.',
      stepGrad: 'The gradient formula', stepGrad1: 'The derivative formula',
      stepParams: 'Parameters from Theorem 6', stepParamsNag: 'Parameters of Nesterov’s method',
      stepIt: (t) => 'Step ' + (t + 1), stepVerdict: 'What happens next?',
      stepCurv: 'Smoothness and convexity', stepThr: 'Which step to take', stepQ: 'The convergence factor', stepCount: 'How many steps are needed',
      stepAg: 'The gradient at the point', stepTrial: (k) => 'Trial ' + (k + 1), stepAcc: 'The accepted step',
      decreased: (d) => 'the function decreased by $' + d + '$', increased: (d) => 'the function grew by $' + d + '$ — the step is too large', increasedMom: (d) => 'the function grew by $' + d + '$: with momentum, $f$ need not decrease at every step', same: 'the function did not change',
      done: 'Problem solved.', doneShown: 'Problem worked through — the trainer showed some of the answers.',
    },
    uz: {
      title: 'Gradiyent tushish',
      summary: 'Mashq: gradiyent tushish qadamlarini qo‘lda hisoblash, qadamni tanlash va yaqinlashish tezligi, inersiya va Nesterov usuli, Armixo qoidasi; masalalarni AI tuzadi, sonlarni mashq tekshiradi.',
      kicker: 'Mashq', toLessons: '6.1 va 6.3-darslar',
      kinds: { steps: 'Tushish qadamlari', rate: 'Qadam va yaqinlashish tezligi', momentum: 'Inersiya va Nesterov', armijo: 'Qadamni izlash (Armixo)' },
      kindsDesc: {
        steps: 'Bir necha $x_{t+1} = x_t - \\eta\\nabla f(x_t)$ qadamini hisoblash va keyin nima bo‘lishini aytish.',
        rate: 'Kvadratik funksiya uchun $L$, $\\mu$, $\\kappa$, $2/L$ chegarasi, eng yaxshi qadam $\\frac{2}{\\mu + L}$, $q(\\eta)$ ko‘paytuvchisi va qadamlar sonini topish.',
        momentum: 'Og‘ir sharcha va Nesterov usuli qadamlari; $\\eta$, $\\beta$ parametrlari 6-teorema bo‘yicha.',
        armijo: 'Armixo sharti bajarilguncha $\\eta_0, \\eta_0\\beta, \\ldots$ ni sinash.',
      },
      levels: [
        { name: 'Oson', desc: 'Bitta o‘zgaruvchi, «yumaloq» sonlar: $x^2$, $(x - 3)^2$, qadam $\\eta = 0{,}25$.' },
        { name: 'O‘rta', desc: 'Ikki o‘zgaruvchi, $x^2 + 5y^2$ jarlik, chiziqli regressiya yo‘qotish funksiyasi, inersiya.' },
        { name: 'Qiyin', desc: 'Qavariq bo‘lmagan funksiyalar («banan»), logistik yo‘qotish, Nesterov usuli, Armixo qoidasi, $\\kappa = 100$.' },
      ],
      modes: { guided: 'Batafsil', free: 'Qisqa' },
      modesHint: { guided: 'gradiyent, siljish, yangi nuqta va funksiya qiymati — har bir son alohida', free: 'faqat yangi nuqta va funksiya qiymati — oraliq hisobni o‘zingiz bajaring' },
      verdicts: {
        monotone: 'monoton yaqinlashadi — minimumga bir tomondan keladi',
        oscillate: 'tebranib yaqinlashadi — minimumdan o‘tib ketadi, lekin tebranish kamayadi',
        stall: 'na yaqinlashadi, na uzoqlashadi — u yoqqa-bu yoqqa sakraydi',
        diverge: 'uzoqlashadi — minimumdan tobora uzoqlashib ketadi',
      },
      yes: 'ha, qabul qilish', no: 'yo‘q, kamaytirish',
      ok: 'To‘g‘ri.', approx: (v) => 'Yaxlitlash aniqligida to‘g‘ri; aniq qiymat: ' + v + '.', carried: 'Yuqoridagi yaxlitlangan soningiz uchun to‘g‘ri.',
      wrong: 'Noto‘g‘ri.', empty: 'Javobni yozing.', needNum: 'Son kerak: masalan, 0,25, 1/6 yoki 2sqrt(2).', needExpr: 'Formulani o‘qib bo‘lmadi.',
      exprVars: (v) => 'Formula faqat ' + v + ' ga bog‘liq bo‘lishi mumkin.',
      stepGrad: 'Gradiyent formulasi', stepGrad1: 'Hosila formulasi',
      stepParams: '6-teorema bo‘yicha parametrlar', stepParamsNag: 'Nesterov usuli parametrlari',
      stepIt: (t) => (t + 1) + '-qadam', stepVerdict: 'Keyin nima bo‘ladi?',
      stepCurv: 'Silliqlik va qavariqlik', stepThr: 'Qanday qadam olish kerak', stepQ: 'Yaqinlashish ko‘paytuvchisi', stepCount: 'Nechta qadam kerak',
      stepAg: 'Nuqtadagi gradiyent', stepTrial: (k) => (k + 1) + '-sinov', stepAcc: 'Qabul qilingan qadam',
      decreased: (d) => 'funksiya $' + d + '$ ga kamaydi', increased: (d) => 'funksiya $' + d + '$ ga oshdi — qadam juda katta', increasedMom: (d) => 'funksiya $' + d + '$ ga oshdi: inersiyali usullarda $f$ har qadamda kamayishi shart emas', same: 'funksiya o‘zgarmadi',
      done: 'Masala yechildi.', doneShown: 'Masala tahlil qilindi — javoblarning bir qismini mashq ko‘rsatdi.',
    },
  };
  const S = (lang) => STR[lang] || STR.ru;

  /* ------------------------------ тексты шагов (с формулами) ------------------------------ */
  /** Обозначения задачи: имя функции, точка (x_t или P_t), производная по переменной и т. п. — TeX. */
  function names(p) {
    const n = p.fn.args.length;
    const F = p.fn.name || 'f';
    const one = n === 1;
    const a = p.fn.args;
    const pt = (t) => (one ? a[0] + '_{' + t + '}' : 'P_{' + t + '}');
    const tl = (t) => (one ? '\\tilde ' + a[0] + '_{' + t + '}' : '\\tilde P_{' + t + '}');
    const co = (i, t) => a[i] + '_{' + t + '}';
    const d = (i, at) => (one ? F + "'(" + at + ')' : '\\frac{\\partial ' + F + '}{\\partial ' + a[i] + '}(' + at + ')');
    const grad = (at) => (one ? F + "'(" + at + ')' : '\\nabla ' + F + '(' + at + ')');
    return { n, F, one, a, pt, tl, co, d, grad, x: one ? a[0] : 'P' };
  }

  /* =================================================================================
   * Данные задачи: все числа считает тренажёр
   * ================================================================================= */
  const CACHE = typeof WeakMap === 'function' ? new WeakMap() : null;
  /** Шагов спуска сверх условия, которые добавил ученик («Добавить следующий шаг»): st.more, 0…MORE_MAX. */
  const MORE_MAX = 20;
  const MORE_BOUND = 1e4;
  function moreOf(p) {
    if (!p || !(p.kind === 'steps' || p.kind === 'momentum')) return 0;
    const v = Math.floor(Number(p.st && p.st.more) || 0);
    return Math.max(0, Math.min(MORE_MAX, v));
  }
  /** Всего шагов спуска: по условию и добавленных. */
  const totalSteps = (p) => (p.T || 0) + moreOf(p);
  /** Можно ли добавить ещё шаг: формат с шагами, не больше MORE_MAX, следующая точка — конечное «разумное» число. */
  function canMore(p) {
    if (!(p.kind === 'steps' || p.kind === 'momentum')) return false;
    if (moreOf(p) >= MORE_MAX) return false;
    const D = data(p);
    if (!D || !D.long) return false;
    const t = totalSteps(p) + 1;
    const X = D.long.X[t];
    const G = D.long.G[t - 1];
    return !!X && X.every((v) => finite(v) && Math.abs(v) < MORE_BOUND) && finite(D.long.Fv[t]) && Math.abs(D.long.Fv[t]) < MORE_BOUND * MORE_BOUND
      && !!G && G.every((v) => finite(v) && Math.abs(v) < MORE_BOUND);
  }
  function data(p) {
    if (CACHE && CACHE.has(p)) {
      const C = CACHE.get(p);
      // ученик добавил или убрал шаг: пересчитать путь на месте (рисунок держит этот же объект)
      if (C.run && C.more !== moreOf(p)) {
        C.more = moreOf(p);
        C.run = iterate(C.F, { method: C.method, eta: C.eta, beta: C.beta, x0: p.x0, T: (p.T || 0) + C.more });
      }
      return C;
    }
    const F = compileFn(p.fn);
    if (!F.ok) return null;
    const D = { F, n: F.n, quad: quadInfo(F) };
    if (p.kind === 'steps' || p.kind === 'momentum') {
      let eta = p.eta;
      let beta = p.kind === 'momentum' ? p.beta : 0;
      if (p.kind === 'momentum' && p.theory && D.quad && D.quad.mu > 0) {
        const th = theory(D.quad.L, D.quad.mu);
        D.th = th;
        eta = p.method === 'nag' ? th.nag.eta : th.hb.eta;
        beta = p.method === 'nag' ? th.nag.beta : th.hb.beta;
      }
      D.eta = eta;
      D.beta = beta;
      D.method = p.kind === 'steps' ? 'gd' : p.method;
      D.more = moreOf(p);
      D.run = iterate(F, { method: D.method, eta, beta, x0: p.x0, T: p.T + D.more });
      if (p.verdict) D.verdict = classify(F, { method: D.method, eta, beta, x0: p.x0 });
      D.long = iterate(F, { method: D.method, eta, beta, x0: p.x0, T: 40 });
    } else if (p.kind === 'rate') {
      const q = D.quad;
      if (!q || !(q.mu > 0)) return Object.assign(D, { bad: 'notQuad' });
      const th = theory(q.L, q.mu);
      D.th = th;
      D.eta = p.eta;
      D.beta = 0;
      D.method = 'gd';
      D.r = {
        L: q.L, mu: q.mu, kappa: q.kappa, etaMax: th.gd.etaMax, eta1: th.gd.eta1, etaOpt: th.gd.etaOpt,
        q: qOf(p.eta, q.L, q.mu), qOpt: th.gd.qOpt,
      };
      D.countQ = p.countFor === 'eta' || F.n === 1 ? D.r.q : D.r.qOpt;
      D.r.count = stepsTo(D.countQ, p.digits || 3);
      if (p.ask.includes('verdict')) D.verdict = classify(F, { method: 'gd', eta: p.eta, beta: 0, x0: p.x0 });
      D.run = iterate(F, { method: 'gd', eta: p.eta, beta: 0, x0: p.x0, T: 40 });
      D.long = D.run;
    } else if (p.kind === 'armijo') {
      D.arm = armijoRun(F, p.x0, p.armijo);
    }
    if (CACHE) CACHE.set(p, D);
    return D;
  }

  /* =================================================================================
   * План задачи: шаги и поля
   * ================================================================================= */
  /**
   * Шаги задачи в режиме mode: [{key, title, fields: [{key, role, t, i, lhs, type: num|expr|choice, value, options}]}].
   * Поле с guided: true видно только в режиме «Подробно». Шаг без полей в режиме пропускается.
   */
  function plan(p, mode = 'guided', lang = 'ru') {
    const D = data(p);
    if (!D) return [];
    const L = S(lang);
    const N = names(p);
    const out = [];
    const fld = (key, role, lhs, value, o = {}) => Object.assign({ key, role, lhs, value, type: 'num' }, o);
    const kind = p.kind;
    if ((kind === 'steps' || kind === 'momentum' || kind === 'armijo') && p.formula) {
      out.push({
        key: 'grad', title: N.one ? L.stepGrad1 : L.stepGrad, guided: true,
        fields: N.a.map((v, i) => fld('gf' + i, 'gf', N.one ? N.F + "'(" + v + ')' : '\\frac{\\partial ' + N.F + '}{\\partial ' + v + '}', null, { type: 'expr', i })),
      });
    }
    if (kind === 'momentum' && p.theory && D.th) {
      const nag = p.method === 'nag';
      out.push({
        key: 'params', title: nag ? L.stepParamsNag : L.stepParams,
        fields: (nag ? [] : [fld('rho', 'rho', '\\rho', D.th.rho)]).concat([
          fld('peta', 'peta', '\\eta', D.eta),
          fld('pbeta', 'pbeta', '\\beta', D.beta),
        ]),
      });
    }
    if (kind === 'steps' || kind === 'momentum') {
      const R = D.run;
      const m = D.method;
      const extra = [];
      for (let t = 0; t < p.T + D.more; t++) {
        const fields = [];
        if (m === 'nag') {
          N.a.forEach((v, i) => fields.push(fld('y' + t + '_' + i, 'y', N.one ? N.tl(t) : '\\tilde ' + N.co(i, t), R.Y[t][i], { t, i, guided: true })));
          N.a.forEach((v, i) => fields.push(fld('g' + t + '_' + i, 'g', N.d(i, N.tl(t)), R.G[t][i], { t, i, guided: true })));
        } else {
          N.a.forEach((v, i) => fields.push(fld('g' + t + '_' + i, 'g', N.d(i, N.pt(t)), R.G[t][i], { t, i, guided: true })));
          if (m === 'gd') N.a.forEach((v, i) => fields.push(fld('s' + t + '_' + i, 's', '-\\eta\\,' + N.d(i, N.pt(t)), -D.eta * R.G[t][i], { t, i, guided: true })));
          if (m === 'hb') N.a.forEach((v, i) => fields.push(fld('v' + t + '_' + i, 'v', '\\beta\\,(' + (N.one ? N.pt(t) + ' - ' + N.pt(t - 1) : N.co(i, t) + ' - ' + N.co(i, t - 1)) + ')', R.V[t][i], { t, i, guided: true })));
        }
        N.a.forEach((v, i) => fields.push(fld('x' + t + '_' + i, 'x', N.co(i, t + 1), R.X[t + 1][i], { t, i })));
        fields.push(fld('f' + t, 'f', N.F + '(' + N.pt(t + 1) + ')', R.Fv[t + 1], { t }));
        // шаги сверх условия — после всех шагов задачи (и после «Что будет дальше?»), по желанию ученика
        if (t < p.T) out.push({ key: 'it' + t, title: L.stepIt(t), t, fields });
        else extra.push({ key: 'it' + t, title: L.stepIt(t), t, fields, extra: true });
      }
      if (p.verdict && D.verdict) out.push({ key: 'verdict', title: L.stepVerdict, fields: [fld('verdict', 'verdict', '', D.verdict, { type: 'choice', options: VERDICTS })] });
      out.push(...extra);
    } else if (kind === 'rate') {
      const r = D.r;
      const one = D.n === 1;
      for (const a of ASKS) {
        if (!p.ask.includes(a)) continue;
        if (a === 'curv') out.push({ key: 'curv', title: L.stepCurv, fields: one ? [fld('L', 'L', 'L', r.L)] : [fld('L', 'L', 'L', r.L), fld('mu', 'mu', '\\mu', r.mu), fld('kappa', 'kappa', '\\kappa', r.kappa)] });
        if (a === 'thr') out.push({ key: 'thr', title: L.stepThr, fields: [fld('etaMax', 'etaMax', '\\eta_{\\max}', r.etaMax), fld('eta1', 'eta1', '\\frac{1}{L}', r.eta1)].concat(one ? [] : [fld('etaOpt', 'etaOpt', '\\eta^{*}', r.etaOpt)]) });
        if (a === 'q') out.push({ key: 'q', title: L.stepQ, fields: [fld('q', 'q', 'q(' + ntex(p.eta, lang) + ')', r.q)].concat(one ? [] : [fld('qOpt', 'qOpt', 'q(\\eta^{*})', r.qOpt)]) });
        if (a === 'count') out.push({ key: 'count', title: L.stepCount, fields: [fld('count', 'count', 't', r.count, { int: true })] });
        if (a === 'verdict' && D.verdict) out.push({ key: 'verdict', title: L.stepVerdict, fields: [fld('verdict', 'verdict', '', D.verdict, { type: 'choice', options: VERDICTS })] });
      }
    } else if (kind === 'armijo') {
      const A = D.arm;
      out.push({
        key: 'ag', title: L.stepAg, guided: true,
        fields: N.a.map((v, i) => fld('ag' + i, 'ag', N.d(i, N.x === 'P' ? 'P' : N.a[0] + '_{0}'), A.g[i], { i })).concat([
          fld('g2', 'g2', N.one ? N.F + "'(" + N.a[0] + '_{0})^{2}' : '\\|\\nabla ' + N.F + '(P)\\|^{2}', A.g2),
          fld('f0', 'f0', N.F + '(' + (N.one ? N.a[0] + '_{0}' : 'P') + ')', A.f0),
        ]),
      });
      const base = N.one ? N.a[0] + '_{0}' : 'P';
      const gname = N.one ? N.F + "'(" + base + ')' : 'g';
      A.trials.forEach((tr, k) => {
        out.push({
          key: 'tr' + k, title: L.stepTrial(k), k, guided: true,
          fields: [
            fld('fa' + k, 'fa', N.F + '(' + base + ' - ' + ntex(tr.eta, lang) + (N.one ? '\\,' : '') + gname + ')', tr.val, { k }),
            fld('th' + k, 'th', N.F + '(' + base + ') - c\\cdot ' + pn(tr.eta, lang) + (N.one ? '\\cdot ' + N.F + "'(" + base + ')^{2}' : '\\,\\|g\\|^{2}'), tr.thr, { k }),
            fld('ok' + k, 'ok', '', tr.ok ? 'yes' : 'no', { k, type: 'choice', options: ['yes', 'no'] }),
          ],
        });
      });
      out.push({
        key: 'acc', title: L.stepAcc,
        fields: [fld('aeta', 'aeta', '\\eta', A.eta)].concat(N.a.map((v, i) => fld('ax' + i, 'ax', N.one ? N.a[0] + '_{1}' : v + '^{+}', A.P[i], { i })), [fld('af', 'af', N.F + '(' + (N.one ? N.a[0] + '_{1}' : 'P^{+}') + ')', A.fP)]),
      });
    }
    // режим: поля guided видны только «Подробно»
    return out.map((s) => {
      if (mode === 'guided') return s;
      if (s.guided) return null;
      const fields = s.fields.filter((f) => !f.guided);
      return fields.length ? Object.assign({}, s, { fields }) : null;
    }).filter(Boolean);
  }
  /** Различаются ли режимы для этой задачи (у «Шага и скорости» — нет). */
  const hasModes = (p) => p.kind !== 'rate';

  /* =================================================================================
   * Проверка ответа ученика
   * ================================================================================= */
  function decimals(src) {
    const m = String(src).replace(/\s/g, '').replace('−', '-').match(/^[-+]?\d*[.,](\d+)$/);
    return m ? m[1].length : -1;
  }
  /** Похоже ли число x (записанное как src) на y: 'exact', 'approx' (до записанного округления) или false. */
  function near(x, y, src) {
    if (!finite(x) || !finite(y)) return false;
    if (Math.abs(x - y) <= 1e-6 * Math.max(1, Math.abs(y))) return 'exact';
    const dec = decimals(src);
    // выражение с дробными числами (2 − 0,25·1,33): округление — по самому точному из них, только относительное
    if (dec < 0 && literalDecimals(src) > 0) return Math.abs(x - y) <= 0.002 * Math.abs(y) ? 'approx' : false;
    // округление засчитывается, если в записи хотя бы две значащие цифры: 0,2 вместо 1/6 — уже другой шаг
    const sig = String(src).replace(/[^0-9]/g, '').replace(/^0+/, '').length;
    if (dec >= 0 && Math.abs(x - y) <= 0.002 * Math.abs(y)) return 'approx';
    if (dec >= 0 && sig >= 2 && Math.abs(x - y) <= 0.5 * Math.pow(10, -dec) + 1e-12) return 'approx';
    return false;
  }
  /** Число из ввода ученика (дробь, корень, π) или null. */
  function parseNum(src) {
    const c = E().compile(String(src || ''), []);
    if (!c.ok || c.vars.length) return null;
    const v = c.eval({});
    return finite(v) ? v : null;
  }

  /* ------------------- имена в ответе: выражение через числа задачи ------------------- *
   * В числовом поле можно писать не только число, но и выражение через имена из контекста шага:
   * данные условия (eta, beta, c, x0…), числа прошлых шагов (x1, L, mu, g…) и поля этого шага выше
   * (g0 → x1 → f). Тренажёр сам считает значение: «x0 - eta*g0» — это 0 − 0,25·(−6) = 1,5.
   * Значение функции f(…) имени не получает: формулу функции ученик пишет сам — это часть шага.
   */
  const GREEK_ALIAS = { eta: 'η', beta: 'β', mu: 'μ', kappa: 'κ', rho: 'ρ' };
  // поля, числа которых нужны и в следующих шагах (точка, параметры); остальные — только внутри своего шага
  const LOCAL_ROLES = ['g', 's', 'v', 'y', 'f', 'fa', 'th', 'count', 'aeta', 'ax', 'af', 'etaMax', 'eta1', 'etaOpt'];
  /** Имя поля в выражениях и его TeX или null (у поля нет имени). */
  function nameOf(p, f) {
    const N = names(p);
    const a = N.a[f.i || 0];
    const sub = (base, t) => (N.one ? base + t : base + a + t);
    const subT = (base, t) => (N.one ? base + '_{' + t + '}' : base + '_{' + a + ',' + t + '}');
    switch (f.role) {
      case 'g': return { name: sub('g', f.t), tex: subT('g', f.t) };
      case 's': return { name: sub('s', f.t), tex: subT('s', f.t) };
      case 'v': return { name: sub('v', f.t), tex: subT('v', f.t) };
      case 'y': return { name: a + 't' + f.t, tex: '\\tilde ' + a + '_{' + f.t + '}' };
      case 'x': return { name: a + (f.t + 1), tex: a + '_{' + (f.t + 1) + '}' };
      case 'rho': return { name: 'rho', tex: '\\rho' };
      case 'peta': return { name: 'eta', tex: '\\eta' };
      case 'pbeta': return { name: 'beta', tex: '\\beta' };
      case 'L': return { name: 'L', tex: 'L' };
      case 'mu': return { name: 'mu', tex: '\\mu' };
      case 'kappa': return { name: 'kappa', tex: '\\kappa' };
      case 'q': return { name: 'q', tex: 'q' };
      case 'qOpt': return { name: 'qopt', tex: 'q^{*}' };
      case 'ag': return N.one ? { name: 'g', tex: 'g' } : { name: 'g' + a, tex: 'g_{' + a + '}' };
      case 'g2': return { name: 'g2', tex: '\\|g\\|^{2}' };
      case 'f0': return { name: 'f0', tex: N.F + '(' + (N.one ? N.a[0] + '_{0}' : 'P') + ')' };
      default: return null;
    }
  }
  /**
   * Контекст поля fieldKey шага stepKey: [{name, alias, tex, value, from: 'given' | 'prev' | 'field', key?}].
   * value — число или null (поле этого шага ещё пусто или не разобрано). inputs — ввод ученика в шаге.
   */
  function context(p, stepKey, fieldKey, inputs, mode = 'guided') {
    const D = data(p);
    if (!D) return [];
    const N = names(p);
    const steps = plan(p, mode, 'ru');
    const k = steps.findIndex((s) => s.key === stepKey);
    if (k < 0) return [];
    const step = steps[k];
    const out = [];
    const seen = new Set(N.a);
    const add = (name, tex, value, from, key, lhs) => {
      if (seen.has(name)) return;
      seen.add(name);
      const e = { name, tex, value: finite(value) ? value : null, from, lhs: lhs || tex };
      if (GREEK_ALIAS[name]) e.alias = GREEK_ALIAS[name];
      if (key) e.key = key;
      out.push(e);
    };
    const kind = p.kind;
    // данные условия
    if (kind === 'steps' || kind === 'momentum') {
      const known = !(kind === 'momentum' && p.theory);
      if (known) add('eta', '\\eta', D.eta, 'given');
      if (known && D.method !== 'gd') add('beta', '\\beta', D.beta, 'given');
      if (kind === 'momentum' && p.theory && D.quad && step.key === 'params') {
        add('mu', '\\mu', D.quad.mu, 'given');
        add('L', 'L', D.quad.L, 'given');
      }
      if (step.t !== undefined) {
        for (let tt = 0; tt <= step.t; tt++) N.a.forEach((a, i) => add(a + tt, a + '_{' + tt + '}', D.run.X[tt][i], tt ? 'prev' : 'given'));
      }
    } else if (kind === 'rate') {
      add('eta', '\\eta', p.eta, 'given');
    } else if (kind === 'armijo') {
      const A = p.armijo;
      add('c', 'c', A.c, 'given');
      add('beta', '\\beta', A.shrink, 'given');
      if (step.k !== undefined) add('eta', '\\eta', D.arm.trials[step.k].eta, 'given');
      add('eta0', '\\eta_{0}', A.eta0, 'given');
      N.a.forEach((a, i) => add(a + '0', N.one ? a + '_{0}' : a + '_{P}', p.x0[i], 'given'));
    }
    // числа прошлых шагов (точные)
    for (let j = 0; j < k; j++) {
      for (const f of steps[j].fields) {
        if (f.type !== 'num' || LOCAL_ROLES.includes(f.role)) continue;
        const nm = nameOf(p, f);
        if (nm) add(nm.name, nm.tex, f.value, 'prev', null, f.lhs);
      }
    }
    // поля этого шага выше — по вводу ученика
    for (const f of step.fields) {
      if (f.key === fieldKey) break;
      if (f.type !== 'num') continue;
      const nm = nameOf(p, f);
      if (!nm || seen.has(nm.name)) continue;
      const src = String((inputs || {})[f.key] || '').trim();
      const r = src ? evalField(p, stepKey, f.key, src, inputs, mode) : null;
      add(nm.name, nm.tex, r && r.ok ? r.value : null, 'field', f.key, f.lhs);
    }
    return out;
  }
  /**
   * Значение ввода поля с учётом контекста: {ok: true, value, used: [имена], ast} или
   * {ok: false, error: {code: 'empty' | 'unknown' | 'pending' | 'undef' | код разбора, extra}}.
   */
  function evalField(p, stepKey, fieldKey, src, inputs, mode = 'guided') {
    const text = String(src == null ? '' : src).trim();
    if (!text) return { ok: false, error: { code: 'empty' } };
    const ctx = context(p, stepKey, fieldKey, inputs, mode);
    const vars = [];
    const scope = {};
    const byName = {};
    ctx.forEach((e) => [e.name].concat(e.alias ? [e.alias] : []).forEach((n) => {
      vars.push(n);
      scope[n] = e.value;
      byName[n] = e;
    }));
    const c = E().compile(text, vars);
    if (!c.ok) return { ok: false, error: c.error, ctx, src: c.src };
    const used = c.vars.map((n) => byName[n]).filter(Boolean);
    const pending = used.filter((e) => e.value === null);
    if (pending.length) return { ok: false, error: { code: 'pending', extra: pending }, ctx };
    let v;
    try {
      v = c.eval(scope);
    } catch (e) {
      v = NaN;
    }
    if (!finite(v)) return { ok: false, error: { code: 'undef' }, ctx };
    return { ok: true, value: v, used, ast: c.ast, ctx };
  }
  /** Сколько знаков после запятой у самого точного числа в записи (0,25·1,33 → 2); −1 — дробных чисел нет. */
  function literalDecimals(src) {
    let d = -1;
    String(src).replace(/\d*[.,](\d+)/g, (m, f) => (d = Math.max(d, f.length)));
    return d;
  }
  /**
   * TeX подстановки: «x_{0} - \eta\,g_{0} = 0 - 0{,}25 \cdot (-6) = 1{,}5». Возвращает {expr, subst, value, rel}:
   * expr — запись с именами, subst — с числами (null, если имён нет), value — TeX результата, rel — '=' или '\approx'.
   */
  function evalTex(r, lang = 'ru') {
    const dec = lang === 'en' ? '.' : ',';
    const names = {};
    (r.ctx || []).forEach((e) => {
      names[e.name] = e.tex;
      if (e.alias) names[e.alias] = e.tex;
    });
    const expr = E().toTeX(r.ast, dec, { names });
    let exactSub = true;
    let subst = null;
    if (r.used.length) {
      const map = {};
      r.used.forEach((e) => {
        const raw = plain(Math.abs(e.value), 4);
        if (Math.abs(+raw - Math.abs(e.value)) > 1e-12) exactSub = false;
        const nnode = { t: 'num', v: +raw, raw };
        const node = e.value < 0 ? { t: 'paren', a: { t: 'neg', a: nnode } } : nnode;
        map[e.name] = node;
        if (e.alias) map[e.alias] = node;
      });
      subst = E().toTeX(E().substitute(r.ast, map), dec, { dot: true });
    }
    const v = r.value;
    const sc = Math.abs(v - Number(plain(v, 6))) < 1e-12;
    return { expr, subst, substRel: exactSub ? '=' : '\\approx', value: ntex(v, lang, 6), rel: sc ? '=' : '\\approx' };
  }
  /* ------------------- справка поля: что это, как считать, пример, в этой задаче ------------------- *
   * У каждой роли поля — название, смысл, формула, порядок счёта, разобранный пример на своих числах (не из задачи)
   * и частая ошибка. Пример — TeX с «{,}»: в en запятая становится точкой. «В этой задаче» — запись через имена
   * (exprFor), без числа ответа.
   */
  const FHELP = {
    ru: {
      g: { t: 'Производная (градиент) в текущей точке', what: 'Наклон функции там, где стоит точка. Знак говорит, куда функция растёт, величина — насколько круто.', rule: "f'(x_t)", how: ['Возьмите формулу производной (шаг «Формула производной» или посчитайте её сами).', 'Подставьте в неё текущую точку $x_t$ — последнее найденное число.'], exIn: '$f(x) = x^2$, $x_0 = 3$', ex: ["f'(x) = 2x", "f'(x_0) = 2\\cdot 3 = 6"], err: 'Производная берётся в текущей точке, а не в старте и не в прошлой.' },
      g_nag: { t: 'Градиент в заглянувшей вперёд точке', what: 'Нестеров считает градиент не в $x_t$, а в точке $\\tilde x_t$, куда инерция уже унесла шарик.', rule: "f'(\\tilde x_t)", how: ['Сначала найдите $\\tilde x_t = x_t + \\beta(x_t - x_{t-1})$ (поле выше).', 'Подставьте $\\tilde x_t$ в формулу производной.'], exIn: '$f(x) = x^2$, $\\tilde x_1 = 0{,}75$', ex: ["f'(\\tilde x_1) = 2\\cdot 0{,}75 = 1{,}5"], err: 'Градиент в $x_t$ — это тяжёлый шарик, не Нестеров.' },
      s: { t: 'Сдвиг: шаг против градиента', what: 'На сколько и куда сдвинется точка. Минус — потому что идём вниз, против наклона.', rule: "s_t = -\\eta\\, f'(x_t)", how: ['Умножьте производную из поля выше на $\\eta$.', 'Поменяйте знак.'], exIn: "$\\eta = 0{,}25$, $f'(x_0) = 6$", ex: ["s_0 = -\\eta\\, f'(x_0) = -0{,}25\\cdot 6 = -1{,}5"], err: 'Без минуса шаг уходит вверх по склону.' },
      v: { t: 'Инерция: прошлый сдвиг, умноженный на β', what: 'Тяжёлый шарик помнит, куда двигался: к градиентному шагу прибавляется часть прошлого сдвига.', rule: '\\beta\\,(x_t - x_{t-1})', how: ['Возьмите прошлый сдвиг: новая точка минус старая, $x_t - x_{t-1}$.', 'Умножьте на $\\beta$. На первом шаге прошлого сдвига нет — инерция $0$.'], exIn: '$\\beta = 0{,}5$, $x_0 = 3$, $x_1 = 1{,}5$', ex: ['\\beta(x_1 - x_0) = 0{,}5\\cdot(1{,}5 - 3) = -0{,}75'], err: 'Порядок важен: $x_t - x_{t-1}$, новое минус старое.' },
      y: { t: 'Заглядывание вперёд (Нестеров)', what: 'Точка, куда шарик долетел бы по инерции, ещё до градиентного шага.', rule: '\\tilde x_t = x_t + \\beta\\,(x_t - x_{t-1})', how: ['Посчитайте прошлый сдвиг $x_t - x_{t-1}$ и умножьте на $\\beta$.', 'Прибавьте к $x_t$. На первом шаге $\\tilde x_0 = x_0$.'], exIn: '$\\beta = 0{,}5$, $x_0 = 3$, $x_1 = 1{,}5$', ex: ['\\tilde x_1 = 1{,}5 + 0{,}5\\cdot(1{,}5 - 3) = 0{,}75'], err: 'Заглядывают от $x_t$, а не от $x_{t-1}$.' },
      x: { t: 'Новая точка', what: 'Куда пришла точка после шага: текущая точка плюс сдвиг. Знак «минус» из формулы спуска уже сидит внутри сдвига.', rule: "x_{t+1} = x_t + s_t = x_t + \\bigl(-\\eta\\, f'(x_t)\\bigr)", how: ['Возьмите текущую точку $x_t$.', 'Прибавьте сдвиг $s_t = -\\eta f\'(x_t)$ из поля выше вместе с его знаком: минус уже внутри сдвига, второй раз его не пишут.'], exIn: '$x_0 = 3$, сдвиг $-1{,}5$', ex: ["x_1 = x_0 + \\bigl(-\\eta\\, f'(x_0)\\bigr) = 3 + (-1{,}5) = 1{,}5"], err: 'Сдвиг прибавляют к точке; сам сдвиг — это ещё не точка.' },
      x_hb: { t: 'Новая точка (тяжёлый шарик)', what: 'Градиентный шаг плюс инерция.', rule: "x_{t+1} = x_t + \\bigl(-\\eta\\, f'(x_t)\\bigr) + v_t,\\quad v_t = \\beta\\,(x_t - x_{t-1})", how: ['Прибавьте к $x_t$ сдвиг $-\\eta f\'(x_t)$ со своим знаком.', 'Прибавьте инерцию $v_t$ из поля выше — тоже со своим знаком.'], exIn: "$x_1 = 1{,}5$, $\\eta = 0{,}25$, $f'(x_1) = 3$, инерция $-0{,}75$", ex: ['x_2 = 1{,}5 + (-0{,}25\\cdot 3) + (-0{,}75) = 1{,}5 + (-0{,}75) + (-0{,}75) = 0'], err: 'Забытая инерция превращает метод в обычный спуск.' },
      x_nag: { t: 'Новая точка (Нестеров)', what: 'Градиентный шаг делается из заглянувшей вперёд точки.', rule: "x_{t+1} = \\tilde x_t + \\bigl(-\\eta\\, f'(\\tilde x_t)\\bigr)", how: ['Возьмите $\\tilde x_t$ из поля выше.', 'Прибавьте сдвиг $-\\eta f\'(\\tilde x_t)$ со своим знаком — градиент берётся в $\\tilde x_t$.'], exIn: "$\\tilde x_1 = 0{,}75$, $\\eta = 0{,}25$, $f'(\\tilde x_1) = 1{,}5$", ex: ['x_2 = 0{,}75 + (-0{,}25\\cdot 1{,}5) = 0{,}75 + (-0{,}375) = 0{,}375'], err: 'Шаг делается от $\\tilde x_t$, а не от $x_t$.' },
      f: { t: 'Значение функции в новой точке', what: 'Насколько низко спустились. Сравните с прошлым значением: при удачном шаге оно меньше.', rule: 'f(x_{t+1})', how: ['Подставьте новую точку в саму функцию (не в производную).', 'Посчитайте.'], exIn: '$f(x) = x^2$, $x_1 = 1{,}5$', ex: ['f(x_1) = 1{,}5^2 = 2{,}25'], err: 'Подставлять нужно в $f$, а не в $f\'$.' },
      gf: { t: 'Формула производной', what: 'Одна формула на все шаги: по ней считается наклон в любой точке.', rule: "f'(x),\\ \\frac{\\partial f}{\\partial x}", how: ['Продифференцируйте каждое слагаемое: $(x^n)\' = n x^{n-1}$, постоянная — $0$.', 'По нескольким переменным: остальные переменные — как числа.'], exIn: '$f(x, y) = x^2 y + y^2$', ex: ['\\frac{\\partial f}{\\partial x} = 2xy', '\\frac{\\partial f}{\\partial y} = x^2 + 2y'], err: 'Нужна формула через переменную, а не число в точке.' },
      rho: { t: 'Число ρ из теоремы 6', what: 'Множитель, с которым ускоренные методы приближаются к минимуму.', rule: '\\rho = \\frac{\\sqrt{\\kappa} - 1}{\\sqrt{\\kappa} + 1},\\ \\kappa = L/\\mu', how: ['Найдите $\\kappa = L/\\mu$.', 'Подставьте $\\sqrt{\\kappa}$ в формулу.'], exIn: '$L = 9$, $\\mu = 1$', ex: ['\\kappa = 9,\\ \\rho = \\frac{3 - 1}{3 + 1} = 0{,}5'], err: 'Под корнем — $\\kappa$, а не $L$.' },
      peta: { t: 'Шаг η по теореме 6', what: 'Шаг, при котором метод сходится с гарантированной скоростью.', rule: '\\text{шарик: } \\eta = \\frac{4}{(\\sqrt L + \\sqrt\\mu)^2};\\quad \\text{Нестеров: } \\eta = \\frac1L', how: ['Возьмите $L$ и $\\mu$ из условия.', 'Подставьте в формулу своего метода.'], exIn: '$L = 9$, $\\mu = 1$', ex: ['\\text{шарик: } \\eta = \\frac{4}{(3 + 1)^2} = 0{,}25', '\\text{Нестеров: } \\eta = \\frac19'], err: 'У шарика и Нестерова формулы разные.' },
      pbeta: { t: 'Инерция β по теореме 6', what: 'Сколько от прошлого сдвига сохраняется.', rule: '\\text{шарик: } \\beta = \\rho^2;\\quad \\text{Нестеров: } \\beta = \\rho', how: ['Найдите $\\rho$ (поле выше или по формуле).', 'Для шарика возведите в квадрат.'], exIn: '$\\rho = 0{,}5$', ex: ['\\text{шарик: } \\beta = 0{,}25', '\\text{Нестеров: } \\beta = 0{,}5'], err: 'У шарика $\\beta = \\rho^2$, у Нестерова — $\\rho$.' },
      L: { t: 'L — наибольшая кривизна', what: 'Самая крутая «выгнутость» функции: наибольшее собственное значение гессиана (у одной переменной — вторая производная).', rule: 'L = \\lambda_{\\max}(\\nabla^2 f)', how: ['Найдите вторые производные — у квадратичной функции это числа.', 'Возьмите наибольшее собственное значение (у диагонального гессиана — наибольшее число на диагонали).'], exIn: '$f = x^2 + 5y^2$', ex: ['\\nabla^2 f = \\begin{pmatrix} 2 & 0 \\\\ 0 & 10 \\end{pmatrix},\\ L = 10'], err: 'У $a x^2$ кривизна $2a$, а не $a$.' },
      mu: { t: 'μ — наименьшая кривизна', what: 'Самое пологое направление: наименьшее собственное значение гессиана.', rule: '\\mu = \\lambda_{\\min}(\\nabla^2 f)', how: ['Тот же гессиан, что для $L$.', 'Возьмите наименьшее собственное значение.'], exIn: '$f = x^2 + 5y^2$', ex: ['\\mu = 2'], err: 'Не перепутайте: $\\mu \\le L$.' },
      kappa: { t: 'κ — число обусловленности', what: 'Во сколько раз самое крутое направление круче самого пологого. Чем больше κ, тем медленнее спуск.', rule: '\\kappa = L/\\mu', how: ['Разделите $L$ на $\\mu$.'], exIn: '$L = 10$, $\\mu = 2$', ex: ['\\kappa = 10/2 = 5'], err: 'Большее делят на меньшее: $\\kappa \\ge 1$.' },
      etaMax: { t: 'Порог устойчивости 2/L', what: 'Шаг больше этого порога раскачивает спуск по самому крутому направлению.', rule: '\\eta_{\\max} = 2/L', how: ['Разделите $2$ на $L$.'], exIn: '$L = 10$', ex: ['2/L = 0{,}2'], err: '$1/L$ — другой шаг, вдвое меньше.' },
      eta1: { t: 'Шаг 1/L', what: 'Шаг с лучшей гарантией убывания $f$ для любой гладкой функции.', rule: '1/L', how: ['Разделите $1$ на $L$.'], exIn: '$L = 10$', ex: ['1/L = 0{,}1'], err: '' },
      etaOpt: { t: 'Лучший постоянный шаг', what: 'На квадратичной функции уравнивает множители $|1-\\eta\\mu|$ и $|1-\\eta L|$.', rule: '\\eta^* = \\frac{2}{\\mu + L}', how: ['Сложите $\\mu$ и $L$.', 'Разделите $2$ на сумму.'], exIn: '$L = 10$, $\\mu = 2$', ex: ['\\eta^* = \\frac{2}{12} = \\frac16 \\approx 0{,}1667'], err: '$1/L$ — не лучший шаг, а самый осторожный.' },
      q: { t: 'Множитель сходимости q(η)', what: 'Во сколько раз за шаг сокращается расстояние до минимума (в худшем направлении).', rule: 'q(\\eta) = \\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)', how: ['Посчитайте $|1 - \\eta\\mu|$ и $|1 - \\eta L|$.', 'Возьмите большее. У одной переменной $\\mu = L$ — множитель один.'], exIn: '$\\eta = 0{,}15$, $\\mu = 2$, $L = 10$', ex: ['|1 - 0{,}3| = 0{,}7,\\ |1 - 1{,}5| = 0{,}5', 'q = 0{,}7'], err: 'Нужен больший из двух, и без квадрата.' },
      qOpt: { t: 'Множитель при лучшем шаге', what: 'Скорость спуска при $\\eta^*$: зависит только от $\\kappa$.', rule: 'q(\\eta^*) = \\frac{\\kappa - 1}{\\kappa + 1}', how: ['Найдите $\\kappa = L/\\mu$.', 'Подставьте в формулу.'], exIn: '$\\kappa = 5$', ex: ['q = \\frac{4}{6} = \\frac23'], err: '$1 - 1/\\kappa$ — множитель другой теоремы.' },
      count: { t: 'Сколько шагов нужно', what: 'Наименьшее $t$, при котором расстояние сократилось в $10^d$ раз: $q^t \\le 10^{-d}$.', rule: 't = \\left\\lceil \\frac{d\\,\\ln 10}{\\ln(1/q)} \\right\\rceil', how: ['Прологарифмируйте: $t \\ge d\\ln 10 / \\ln(1/q)$.', 'Округлите вверх до целого.'], exIn: '$q = 2/3$, $d = 3$', ex: ['\\frac{3\\cdot 2{,}3026}{0{,}4055} \\approx 17{,}04', 't = 18'], err: 'Округляют вверх: при 17 шагах ещё не хватает.' },
      ag: { t: 'Градиент в точке P', what: 'Направление самого крутого подъёма; спуск пойдёт против него.', rule: 'g = \\nabla f(P)', how: ['Найдите производную по каждой переменной.', 'Подставьте точку $P$.'], exIn: '$f(x) = x^2$, $x_0 = 3$', ex: ["g = f'(3) = 6"], err: '' },
      g2: { t: 'Квадрат длины градиента', what: 'Нужен в условии Армихо: обещанное убывание пропорционально $\\|g\\|^2$.', rule: '\\|g\\|^2 = g_1^2 + g_2^2', how: ['Возведите каждую координату градиента в квадрат.', 'Сложите (корень не извлекайте).'], exIn: '$g = 6$', ex: ['\\|g\\|^2 = 36'], err: 'Квадрат длины, а не длина.' },
      f0: { t: 'Значение в исходной точке', what: 'От него отсчитывается обещанное убывание.', rule: 'f(P)', how: ['Подставьте $P$ в функцию.'], exIn: '$f(x) = x^2$, $x_0 = 3$', ex: ['f(3) = 9'], err: '' },
      fa: { t: 'Значение в пробной точке', what: 'Сколько на самом деле даёт шаг $\\eta$.', rule: 'f\\bigl(P + (-\\eta g)\\bigr)', how: ['Найдите пробную точку: прибавьте к $P$ сдвиг $-\\eta g$ со своим знаком.', 'Подставьте её в функцию.'], exIn: '$x_0 = 3$, $g = 6$, $\\eta = 0{,}5$', ex: ['P + (-\\eta g) = 3 + (-0{,}5\\cdot 6) = 0', 'f(0) = 0'], err: 'Против градиента: минус, а не плюс.' },
      th: { t: 'Порог Армихо', what: 'Сколько шаг обязан дать: часть $c$ от линейного прогноза убывания.', rule: 'f(P) - c\\,\\eta\\,\\|g\\|^2', how: ['Перемножьте $c$, $\\eta$ и $\\|g\\|^2$.', 'Вычтите из $f(P)$.'], exIn: '$f(P) = 9$, $c = 0{,}5$, $\\eta = 0{,}5$, $\\|g\\|^2 = 36$', ex: ['9 - 0{,}5\\cdot 0{,}5\\cdot 36 = 0'], err: 'Не забудьте $c$ и квадрат длины.' },
      ok: { t: 'Принять шаг?', what: 'Шаг принимают, если значение в пробной точке не больше порога.', rule: 'f(P - \\eta g) \\le f(P) - c\\,\\eta\\,\\|g\\|^2', how: ['Сравните два числа выше.', 'Да — шаг принят; нет — $\\eta \\leftarrow \\beta\\eta$.'], exIn: 'значение $0$, порог $0$', ex: ['0 \\le 0 \\Rightarrow \\text{да}'], err: '' },
      aeta: { t: 'Принятый шаг', what: 'Первая проба, на которой выполнилось условие Армихо.', rule: '\\eta = \\eta_0\\beta^k', how: ['Найдите первую пробу с ответом «да».'], exIn: '$\\eta_0 = 1$ — нет, $0{,}5$ — да', ex: ['\\eta = 0{,}5'], err: 'Не первая проба, а первая удачная.' },
      ax: { t: 'Новая точка', what: 'Шаг принятым $\\eta$ против градиента.', rule: 'P^{+} = P + (-\\eta g)', how: ['Посчитайте сдвиг $-\\eta g$ с принятым $\\eta$.', 'Прибавьте его к $P$ со своим знаком.'], exIn: '$x_0 = 3$, $\\eta = 0{,}5$, $g = 6$', ex: ['x_1 = 3 + (-0{,}5\\cdot 6) = 3 + (-3) = 0'], err: '' },
      af: { t: 'Значение в новой точке', what: 'Совпадает со значением в удачной пробе.', rule: 'f(P^{+})', how: ['Подставьте новую точку в функцию.'], exIn: '$x_1 = 0$', ex: ['f(0) = 0'], err: '' },
      verdict: { t: 'Что будет дальше', what: 'На квадратичной функции каждое направление умножается за шаг на $1 - \\eta\\lambda$.', rule: '1 - \\eta\\lambda', how: ['Посчитайте множитель для каждой кривизны $\\lambda$.', 'Все в $(0;1)$ — монотонно; есть отрицательный, но $|\\cdot| < 1$ — колебания; $|\\cdot| = 1$ — на месте; $|\\cdot| > 1$ — расходится.'], exIn: '$f = x^2$ ($\\lambda = 2$)', ex: ['\\eta = 0{,}25:\\ 0{,}5 \\to \\text{монотонно}', '\\eta = 0{,}75:\\ -0{,}5 \\to \\text{колебания}', '\\eta = 1{,}1:\\ -1{,}2 \\to \\text{расходится}'], err: '' },
    },
    en: {
      g: { t: 'Derivative (gradient) at the current point', what: 'The slope of the function where the point is. The sign tells where the function grows, the size — how steeply.', rule: "f'(x_t)", how: ['Take the derivative formula (the “Derivative formula” step, or work it out).', 'Substitute the current point $x_t$ — the last number found.'], exIn: '$f(x) = x^2$, $x_0 = 3$', ex: ["f'(x) = 2x", "f'(x_0) = 2\\cdot 3 = 6"], err: 'The derivative is taken at the current point, not at the start and not at the previous one.' },
      g_nag: { t: 'Gradient at the look-ahead point', what: 'Nesterov takes the gradient not at $x_t$ but at $\\tilde x_t$, where momentum has already carried the ball.', rule: "f'(\\tilde x_t)", how: ['First find $\\tilde x_t = x_t + \\beta(x_t - x_{t-1})$ (the box above).', 'Substitute $\\tilde x_t$ into the derivative formula.'], exIn: '$f(x) = x^2$, $\\tilde x_1 = 0.75$', ex: ["f'(\\tilde x_1) = 2\\cdot 0{,}75 = 1{,}5"], err: 'The gradient at $x_t$ is the heavy ball, not Nesterov.' },
      s: { t: 'Shift: a step against the gradient', what: 'How far and where the point moves. The minus is there because we go down, against the slope.', rule: "s_t = -\\eta\\, f'(x_t)", how: ['Multiply the derivative from the box above by $\\eta$.', 'Flip the sign.'], exIn: "$\\eta = 0.25$, $f'(x_0) = 6$", ex: ["s_0 = -\\eta\\, f'(x_0) = -0{,}25\\cdot 6 = -1{,}5"], err: 'Without the minus the step goes uphill.' },
      v: { t: 'Momentum: the previous shift times β', what: 'The heavy ball remembers where it was moving: part of the previous shift is added to the gradient step.', rule: '\\beta\\,(x_t - x_{t-1})', how: ['Take the previous shift: new point minus old, $x_t - x_{t-1}$.', 'Multiply by $\\beta$. On the first step there is no previous shift — momentum is $0$.'], exIn: '$\\beta = 0.5$, $x_0 = 3$, $x_1 = 1.5$', ex: ['\\beta(x_1 - x_0) = 0{,}5\\cdot(1{,}5 - 3) = -0{,}75'], err: 'Order matters: $x_t - x_{t-1}$, new minus old.' },
      y: { t: 'Look-ahead (Nesterov)', what: 'The point the ball would reach by momentum alone, before the gradient step.', rule: '\\tilde x_t = x_t + \\beta\\,(x_t - x_{t-1})', how: ['Compute the previous shift $x_t - x_{t-1}$ and multiply by $\\beta$.', 'Add it to $x_t$. On the first step $\\tilde x_0 = x_0$.'], exIn: '$\\beta = 0.5$, $x_0 = 3$, $x_1 = 1.5$', ex: ['\\tilde x_1 = 1{,}5 + 0{,}5\\cdot(1{,}5 - 3) = 0{,}75'], err: 'Look ahead from $x_t$, not from $x_{t-1}$.' },
      x: { t: 'New point', what: 'Where the point lands after the step: the current point plus the shift. The minus of the descent formula already sits inside the shift.', rule: "x_{t+1} = x_t + s_t = x_t + \\bigl(-\\eta\\, f'(x_t)\\bigr)", how: ['Take the current point $x_t$.', 'Add the shift $s_t = -\\eta f\'(x_t)$ from the box above together with its sign: the minus is already inside the shift, do not write it a second time.'], exIn: '$x_0 = 3$, shift $-1.5$', ex: ["x_1 = x_0 + \\bigl(-\\eta\\, f'(x_0)\\bigr) = 3 + (-1{,}5) = 1{,}5"], err: 'The shift is added to the point; the shift itself is not the point yet.' },
      x_hb: { t: 'New point (heavy ball)', what: 'The gradient step plus momentum.', rule: "x_{t+1} = x_t + \\bigl(-\\eta\\, f'(x_t)\\bigr) + v_t,\\quad v_t = \\beta\\,(x_t - x_{t-1})", how: ['Add the shift $-\\eta f\'(x_t)$ to $x_t$ with its sign.', 'Add the momentum $v_t$ from the box above, also with its sign.'], exIn: "$x_1 = 1.5$, $\\eta = 0.25$, $f'(x_1) = 3$, momentum $-0.75$", ex: ['x_2 = 1{,}5 + (-0{,}25\\cdot 3) + (-0{,}75) = 1{,}5 + (-0{,}75) + (-0{,}75) = 0'], err: 'Forgotten momentum turns the method into plain descent.' },
      x_nag: { t: 'New point (Nesterov)', what: 'The gradient step is made from the look-ahead point.', rule: "x_{t+1} = \\tilde x_t + \\bigl(-\\eta\\, f'(\\tilde x_t)\\bigr)", how: ['Take $\\tilde x_t$ from the box above.', 'Add the shift $-\\eta f\'(\\tilde x_t)$ with its sign — the gradient is taken at $\\tilde x_t$.'], exIn: "$\\tilde x_1 = 0.75$, $\\eta = 0.25$, $f'(\\tilde x_1) = 1.5$", ex: ['x_2 = 0{,}75 + (-0{,}25\\cdot 1{,}5) = 0{,}75 + (-0{,}375) = 0{,}375'], err: 'The step starts from $\\tilde x_t$, not from $x_t$.' },
      f: { t: 'Function value at the new point', what: 'How low we got. Compare with the previous value: after a good step it is smaller.', rule: 'f(x_{t+1})', how: ['Substitute the new point into the function itself (not into the derivative).', 'Compute.'], exIn: '$f(x) = x^2$, $x_1 = 1.5$', ex: ['f(x_1) = 1{,}5^2 = 2{,}25'], err: 'Substitute into $f$, not into $f\'$.' },
      gf: { t: 'Derivative formula', what: 'One formula for all steps: it gives the slope at any point.', rule: "f'(x),\\ \\frac{\\partial f}{\\partial x}", how: ['Differentiate every term: $(x^n)\' = n x^{n-1}$, a constant gives $0$.', 'With several variables, treat the others as numbers.'], exIn: '$f(x, y) = x^2 y + y^2$', ex: ['\\frac{\\partial f}{\\partial x} = 2xy', '\\frac{\\partial f}{\\partial y} = x^2 + 2y'], err: 'A formula in the variable is needed, not a number at a point.' },
      rho: { t: 'The number ρ of Theorem 6', what: 'The factor with which the accelerated methods approach the minimum.', rule: '\\rho = \\frac{\\sqrt{\\kappa} - 1}{\\sqrt{\\kappa} + 1},\\ \\kappa = L/\\mu', how: ['Find $\\kappa = L/\\mu$.', 'Substitute $\\sqrt{\\kappa}$ into the formula.'], exIn: '$L = 9$, $\\mu = 1$', ex: ['\\kappa = 9,\\ \\rho = \\frac{3 - 1}{3 + 1} = 0{,}5'], err: 'Under the root is $\\kappa$, not $L$.' },
      peta: { t: 'Step η by Theorem 6', what: 'The step with which the method converges at the guaranteed rate.', rule: '\\text{ball: } \\eta = \\frac{4}{(\\sqrt L + \\sqrt\\mu)^2};\\quad \\text{Nesterov: } \\eta = \\frac1L', how: ['Take $L$ and $\\mu$ from the statement.', 'Substitute into the formula of your method.'], exIn: '$L = 9$, $\\mu = 1$', ex: ['\\text{ball: } \\eta = \\frac{4}{(3 + 1)^2} = 0{,}25', '\\text{Nesterov: } \\eta = \\frac19'], err: 'The heavy ball and Nesterov have different formulas.' },
      pbeta: { t: 'Momentum β by Theorem 6', what: 'How much of the previous shift is kept.', rule: '\\text{ball: } \\beta = \\rho^2;\\quad \\text{Nesterov: } \\beta = \\rho', how: ['Find $\\rho$ (the box above or the formula).', 'For the heavy ball, square it.'], exIn: '$\\rho = 0.5$', ex: ['\\text{ball: } \\beta = 0{,}25', '\\text{Nesterov: } \\beta = 0{,}5'], err: 'Heavy ball: $\\beta = \\rho^2$; Nesterov: $\\rho$.' },
      L: { t: 'L — the largest curvature', what: 'The steepest bend of the function: the largest eigenvalue of the Hessian (for one variable — the second derivative).', rule: 'L = \\lambda_{\\max}(\\nabla^2 f)', how: ['Find the second derivatives — for a quadratic function they are numbers.', 'Take the largest eigenvalue (for a diagonal Hessian — the largest diagonal entry).'], exIn: '$f = x^2 + 5y^2$', ex: ['\\nabla^2 f = \\begin{pmatrix} 2 & 0 \\\\ 0 & 10 \\end{pmatrix},\\ L = 10'], err: 'For $a x^2$ the curvature is $2a$, not $a$.' },
      mu: { t: 'μ — the smallest curvature', what: 'The flattest direction: the smallest eigenvalue of the Hessian.', rule: '\\mu = \\lambda_{\\min}(\\nabla^2 f)', how: ['The same Hessian as for $L$.', 'Take the smallest eigenvalue.'], exIn: '$f = x^2 + 5y^2$', ex: ['\\mu = 2'], err: 'Do not swap them: $\\mu \\le L$.' },
      kappa: { t: 'κ — the condition number', what: 'How many times the steepest direction is steeper than the flattest. The larger κ, the slower the descent.', rule: '\\kappa = L/\\mu', how: ['Divide $L$ by $\\mu$.'], exIn: '$L = 10$, $\\mu = 2$', ex: ['\\kappa = 10/2 = 5'], err: 'The larger is divided by the smaller: $\\kappa \\ge 1$.' },
      etaMax: { t: 'Stability threshold 2/L', what: 'A step above this threshold makes descent swing ever wider along the steepest direction.', rule: '\\eta_{\\max} = 2/L', how: ['Divide $2$ by $L$.'], exIn: '$L = 10$', ex: ['2/L = 0{,}2'], err: '$1/L$ is a different step, half as large.' },
      eta1: { t: 'Step 1/L', what: 'The step with the best guarantee of decrease of $f$ for any smooth function.', rule: '1/L', how: ['Divide $1$ by $L$.'], exIn: '$L = 10$', ex: ['1/L = 0{,}1'], err: '' },
      etaOpt: { t: 'The best constant step', what: 'On a quadratic function it balances the factors $|1-\\eta\\mu|$ and $|1-\\eta L|$.', rule: '\\eta^* = \\frac{2}{\\mu + L}', how: ['Add $\\mu$ and $L$.', 'Divide $2$ by the sum.'], exIn: '$L = 10$, $\\mu = 2$', ex: ['\\eta^* = \\frac{2}{12} = \\frac16 \\approx 0{,}1667'], err: '$1/L$ is not the best step but the most cautious one.' },
      q: { t: 'Convergence factor q(η)', what: 'How many times per step the distance to the minimum shrinks (in the worst direction).', rule: 'q(\\eta) = \\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)', how: ['Compute $|1 - \\eta\\mu|$ and $|1 - \\eta L|$.', 'Take the larger. With one variable $\\mu = L$ — one factor.'], exIn: '$\\eta = 0.15$, $\\mu = 2$, $L = 10$', ex: ['|1 - 0{,}3| = 0{,}7,\\ |1 - 1{,}5| = 0{,}5', 'q = 0{,}7'], err: 'The larger of the two is needed, and without a square.' },
      qOpt: { t: 'Factor at the best step', what: 'The rate of descent at $\\eta^*$: it depends on $\\kappa$ only.', rule: 'q(\\eta^*) = \\frac{\\kappa - 1}{\\kappa + 1}', how: ['Find $\\kappa = L/\\mu$.', 'Substitute into the formula.'], exIn: '$\\kappa = 5$', ex: ['q = \\frac{4}{6} = \\frac23'], err: '$1 - 1/\\kappa$ is the factor of another theorem.' },
      count: { t: 'How many steps are needed', what: 'The smallest $t$ with which the distance shrinks $10^d$ times: $q^t \\le 10^{-d}$.', rule: 't = \\left\\lceil \\frac{d\\,\\ln 10}{\\ln(1/q)} \\right\\rceil', how: ['Take logarithms: $t \\ge d\\ln 10 / \\ln(1/q)$.', 'Round up to an integer.'], exIn: '$q = 2/3$, $d = 3$', ex: ['\\frac{3\\cdot 2{,}3026}{0{,}4055} \\approx 17{,}04', 't = 18'], err: 'Round up: 17 steps are not enough yet.' },
      ag: { t: 'Gradient at the point P', what: 'The direction of the steepest ascent; descent goes against it.', rule: 'g = \\nabla f(P)', how: ['Find the derivative with respect to every variable.', 'Substitute the point $P$.'], exIn: '$f(x) = x^2$, $x_0 = 3$', ex: ["g = f'(3) = 6"], err: '' },
      g2: { t: 'Squared length of the gradient', what: 'Used in the Armijo condition: the promised decrease is proportional to $\\|g\\|^2$.', rule: '\\|g\\|^2 = g_1^2 + g_2^2', how: ['Square every coordinate of the gradient.', 'Add them up (do not take the root).'], exIn: '$g = 6$', ex: ['\\|g\\|^2 = 36'], err: 'The squared length, not the length.' },
      f0: { t: 'Value at the starting point', what: 'The promised decrease is counted from it.', rule: 'f(P)', how: ['Substitute $P$ into the function.'], exIn: '$f(x) = x^2$, $x_0 = 3$', ex: ['f(3) = 9'], err: '' },
      fa: { t: 'Value at the trial point', what: 'What the step $\\eta$ actually gives.', rule: 'f\\bigl(P + (-\\eta g)\\bigr)', how: ['Find the trial point: add the shift $-\\eta g$ to $P$ with its sign.', 'Substitute it into the function.'], exIn: '$x_0 = 3$, $g = 6$, $\\eta = 0.5$', ex: ['P + (-\\eta g) = 3 + (-0{,}5\\cdot 6) = 0', 'f(0) = 0'], err: 'Against the gradient: minus, not plus.' },
      th: { t: 'Armijo threshold', what: 'What the step must deliver: the fraction $c$ of the linear forecast of decrease.', rule: 'f(P) - c\\,\\eta\\,\\|g\\|^2', how: ['Multiply $c$, $\\eta$ and $\\|g\\|^2$.', 'Subtract from $f(P)$.'], exIn: '$f(P) = 9$, $c = 0.5$, $\\eta = 0.5$, $\\|g\\|^2 = 36$', ex: ['9 - 0{,}5\\cdot 0{,}5\\cdot 36 = 0'], err: 'Do not forget $c$ and the squared length.' },
      ok: { t: 'Accept the step?', what: 'The step is accepted if the value at the trial point is not above the threshold.', rule: 'f(P - \\eta g) \\le f(P) - c\\,\\eta\\,\\|g\\|^2', how: ['Compare the two numbers above.', 'Yes — the step is accepted; no — $\\eta \\leftarrow \\beta\\eta$.'], exIn: 'value $0$, threshold $0$', ex: ['0 \\le 0 \\Rightarrow \\text{yes}'], err: '' },
      aeta: { t: 'Accepted step', what: 'The first trial for which the Armijo condition held.', rule: '\\eta = \\eta_0\\beta^k', how: ['Find the first trial answered “yes”.'], exIn: '$\\eta_0 = 1$ — no, $0.5$ — yes', ex: ['\\eta = 0{,}5'], err: 'Not the first trial but the first successful one.' },
      ax: { t: 'New point', what: 'A step of the accepted $\\eta$ against the gradient.', rule: 'P^{+} = P + (-\\eta g)', how: ['Compute the shift $-\\eta g$ with the accepted $\\eta$.', 'Add it to $P$ with its sign.'], exIn: '$x_0 = 3$, $\\eta = 0.5$, $g = 6$', ex: ['x_1 = 3 + (-0{,}5\\cdot 6) = 3 + (-3) = 0'], err: '' },
      af: { t: 'Value at the new point', what: 'It equals the value at the successful trial.', rule: 'f(P^{+})', how: ['Substitute the new point into the function.'], exIn: '$x_1 = 0$', ex: ['f(0) = 0'], err: '' },
      verdict: { t: 'What happens next', what: 'On a quadratic function every direction is multiplied per step by $1 - \\eta\\lambda$.', rule: '1 - \\eta\\lambda', how: ['Compute the factor for every curvature $\\lambda$.', 'All in $(0, 1)$ — monotone; one negative but $|\\cdot| < 1$ — oscillations; $|\\cdot| = 1$ — stalls; $|\\cdot| > 1$ — diverges.'], exIn: '$f = x^2$ ($\\lambda = 2$)', ex: ['\\eta = 0{,}25:\\ 0{,}5 \\to \\text{monotone}', '\\eta = 0{,}75:\\ -0{,}5 \\to \\text{oscillates}', '\\eta = 1{,}1:\\ -1{,}2 \\to \\text{diverges}'], err: '' },
    },
    uz: {
      g: { t: 'Joriy nuqtadagi hosila (gradiyent)', what: 'Nuqta turgan joyda funksiyaning qiyaligi. Ishora funksiya qayerga o‘sishini, kattalik esa qanchalik tikligini aytadi.', rule: "f'(x_t)", how: ['Hosila formulasini oling («Hosila formulasi» qadami yoki o‘zingiz toping).', 'Unga joriy nuqta $x_t$ ni — oxirgi topilgan sonni qo‘ying.'], exIn: '$f(x) = x^2$, $x_0 = 3$', ex: ["f'(x) = 2x", "f'(x_0) = 2\\cdot 3 = 6"], err: 'Hosila boshlang‘ich yoki oldingi nuqtada emas, joriy nuqtada olinadi.' },
      g_nag: { t: 'Oldinga qaralgan nuqtadagi gradiyent', what: 'Nesterov gradiyentni $x_t$ da emas, inersiya sharchani olib borgan $\\tilde x_t$ nuqtada oladi.', rule: "f'(\\tilde x_t)", how: ['Avval $\\tilde x_t = x_t + \\beta(x_t - x_{t-1})$ ni toping (yuqoridagi maydon).', '$\\tilde x_t$ ni hosila formulasiga qo‘ying.'], exIn: '$f(x) = x^2$, $\\tilde x_1 = 0{,}75$', ex: ["f'(\\tilde x_1) = 2\\cdot 0{,}75 = 1{,}5"], err: '$x_t$ dagi gradiyent — bu og‘ir sharcha, Nesterov emas.' },
      s: { t: 'Siljish: gradiyentga qarshi qadam', what: 'Nuqta qancha va qayerga siljiydi. Minus — chunki qiyalikka qarshi pastga boramiz.', rule: "s_t = -\\eta\\, f'(x_t)", how: ['Yuqoridagi maydondagi hosilani $\\eta$ ga ko‘paytiring.', 'Ishorasini almashtiring.'], exIn: "$\\eta = 0{,}25$, $f'(x_0) = 6$", ex: ["s_0 = -\\eta\\, f'(x_0) = -0{,}25\\cdot 6 = -1{,}5"], err: 'Minussiz qadam qiyalik yuqorisiga ketadi.' },
      v: { t: 'Inersiya: oldingi siljish β ga ko‘paytirilgan', what: 'Og‘ir sharcha qayerga harakatlanganini eslaydi: gradiyent qadamiga oldingi siljishning bir qismi qo‘shiladi.', rule: '\\beta\\,(x_t - x_{t-1})', how: ['Oldingi siljishni oling: yangi nuqtadan eskisi, $x_t - x_{t-1}$.', '$\\beta$ ga ko‘paytiring. Birinchi qadamda oldingi siljish yo‘q — inersiya $0$.'], exIn: '$\\beta = 0{,}5$, $x_0 = 3$, $x_1 = 1{,}5$', ex: ['\\beta(x_1 - x_0) = 0{,}5\\cdot(1{,}5 - 3) = -0{,}75'], err: 'Tartib muhim: $x_t - x_{t-1}$, yangidan eskisi.' },
      y: { t: 'Oldinga qarash (Nesterov)', what: 'Gradiyent qadamigacha sharcha inersiya bilan yetib boradigan nuqta.', rule: '\\tilde x_t = x_t + \\beta\\,(x_t - x_{t-1})', how: ['Oldingi siljish $x_t - x_{t-1}$ ni hisoblab, $\\beta$ ga ko‘paytiring.', '$x_t$ ga qo‘shing. Birinchi qadamda $\\tilde x_0 = x_0$.'], exIn: '$\\beta = 0{,}5$, $x_0 = 3$, $x_1 = 1{,}5$', ex: ['\\tilde x_1 = 1{,}5 + 0{,}5\\cdot(1{,}5 - 3) = 0{,}75'], err: '$x_{t-1}$ dan emas, $x_t$ dan oldinga qaraladi.' },
      x: { t: 'Yangi nuqta', what: 'Qadamdan keyin nuqta qayerga keldi: joriy nuqta plyus siljish. Tushish formulasidagi minus allaqachon siljish ichida.', rule: "x_{t+1} = x_t + s_t = x_t + \\bigl(-\\eta\\, f'(x_t)\\bigr)", how: ['Joriy nuqta $x_t$ ni oling.', 'Yuqoridagi maydondagi $s_t = -\\eta f\'(x_t)$ siljishni o‘z ishorasi bilan qo‘shing: minus siljishning ichida, uni ikkinchi marta yozmang.'], exIn: '$x_0 = 3$, siljish $-1{,}5$', ex: ["x_1 = x_0 + \\bigl(-\\eta\\, f'(x_0)\\bigr) = 3 + (-1{,}5) = 1{,}5"], err: 'Siljish nuqtaga qo‘shiladi; siljishning o‘zi hali nuqta emas.' },
      x_hb: { t: 'Yangi nuqta (og‘ir sharcha)', what: 'Gradiyent qadami plyus inersiya.', rule: "x_{t+1} = x_t + \\bigl(-\\eta\\, f'(x_t)\\bigr) + v_t,\\quad v_t = \\beta\\,(x_t - x_{t-1})", how: ['$x_t$ ga $-\\eta f\'(x_t)$ siljishni o‘z ishorasi bilan qo‘shing.', 'Yuqoridagi maydondagi $v_t$ inersiyani ham o‘z ishorasi bilan qo‘shing.'], exIn: "$x_1 = 1{,}5$, $\\eta = 0{,}25$, $f'(x_1) = 3$, inersiya $-0{,}75$", ex: ['x_2 = 1{,}5 + (-0{,}25\\cdot 3) + (-0{,}75) = 1{,}5 + (-0{,}75) + (-0{,}75) = 0'], err: 'Unutilgan inersiya usulni oddiy tushishga aylantiradi.' },
      x_nag: { t: 'Yangi nuqta (Nesterov)', what: 'Gradiyent qadami oldinga qaralgan nuqtadan qo‘yiladi.', rule: "x_{t+1} = \\tilde x_t + \\bigl(-\\eta\\, f'(\\tilde x_t)\\bigr)", how: ['Yuqoridagi maydondan $\\tilde x_t$ ni oling.', '$-\\eta f\'(\\tilde x_t)$ siljishni o‘z ishorasi bilan qo‘shing — gradiyent $\\tilde x_t$ da olinadi.'], exIn: "$\\tilde x_1 = 0{,}75$, $\\eta = 0{,}25$, $f'(\\tilde x_1) = 1{,}5$", ex: ['x_2 = 0{,}75 + (-0{,}25\\cdot 1{,}5) = 0{,}75 + (-0{,}375) = 0{,}375'], err: 'Qadam $x_t$ dan emas, $\\tilde x_t$ dan qo‘yiladi.' },
      f: { t: 'Yangi nuqtadagi funksiya qiymati', what: 'Qanchalik pastga tushdik. Oldingi qiymat bilan solishtiring: yaxshi qadamdan keyin u kichikroq.', rule: 'f(x_{t+1})', how: ['Yangi nuqtani funksiyaning o‘ziga (hosilaga emas) qo‘ying.', 'Hisoblang.'], exIn: '$f(x) = x^2$, $x_1 = 1{,}5$', ex: ['f(x_1) = 1{,}5^2 = 2{,}25'], err: '$f\'$ ga emas, $f$ ga qo‘yish kerak.' },
      gf: { t: 'Hosila formulasi', what: 'Barcha qadamlar uchun bitta formula: u istalgan nuqtadagi qiyalikni beradi.', rule: "f'(x),\\ \\frac{\\partial f}{\\partial x}", how: ['Har bir qo‘shiluvchini differensiallang: $(x^n)\' = n x^{n-1}$, o‘zgarmas — $0$.', 'Bir nechta o‘zgaruvchida qolganlari — son kabi.'], exIn: '$f(x, y) = x^2 y + y^2$', ex: ['\\frac{\\partial f}{\\partial x} = 2xy', '\\frac{\\partial f}{\\partial y} = x^2 + 2y'], err: 'Nuqtadagi son emas, o‘zgaruvchi orqali formula kerak.' },
      rho: { t: '6-teoremadagi ρ soni', what: 'Tezlashtirilgan usullar minimumga yaqinlashadigan ko‘paytuvchi.', rule: '\\rho = \\frac{\\sqrt{\\kappa} - 1}{\\sqrt{\\kappa} + 1},\\ \\kappa = L/\\mu', how: ['$\\kappa = L/\\mu$ ni toping.', '$\\sqrt{\\kappa}$ ni formulaga qo‘ying.'], exIn: '$L = 9$, $\\mu = 1$', ex: ['\\kappa = 9,\\ \\rho = \\frac{3 - 1}{3 + 1} = 0{,}5'], err: 'Ildiz ostida $L$ emas, $\\kappa$.' },
      peta: { t: '6-teorema bo‘yicha η qadam', what: 'Usul kafolatlangan tezlik bilan yaqinlashadigan qadam.', rule: '\\text{sharcha: } \\eta = \\frac{4}{(\\sqrt L + \\sqrt\\mu)^2};\\quad \\text{Nesterov: } \\eta = \\frac1L', how: ['Shartdan $L$ va $\\mu$ ni oling.', 'O‘z usulingiz formulasiga qo‘ying.'], exIn: '$L = 9$, $\\mu = 1$', ex: ['\\text{sharcha: } \\eta = \\frac{4}{(3 + 1)^2} = 0{,}25', '\\text{Nesterov: } \\eta = \\frac19'], err: 'Sharcha va Nesterovda formulalar har xil.' },
      pbeta: { t: '6-teorema bo‘yicha β inersiya', what: 'Oldingi siljishning qancha qismi saqlanadi.', rule: '\\text{sharcha: } \\beta = \\rho^2;\\quad \\text{Nesterov: } \\beta = \\rho', how: ['$\\rho$ ni toping (yuqoridagi maydon yoki formula).', 'Sharcha uchun kvadratga ko‘taring.'], exIn: '$\\rho = 0{,}5$', ex: ['\\text{sharcha: } \\beta = 0{,}25', '\\text{Nesterov: } \\beta = 0{,}5'], err: 'Sharchada $\\beta = \\rho^2$, Nesterovda — $\\rho$.' },
      L: { t: 'L — eng katta egrilik', what: 'Funksiyaning eng tik egilishi: gessianning eng katta xos qiymati (bitta o‘zgaruvchida — ikkinchi hosila).', rule: 'L = \\lambda_{\\max}(\\nabla^2 f)', how: ['Ikkinchi hosilalarni toping — kvadratik funksiyada ular sonlar.', 'Eng katta xos qiymatni oling (diagonal gessianda — diagonaldagi eng katta son).'], exIn: '$f = x^2 + 5y^2$', ex: ['\\nabla^2 f = \\begin{pmatrix} 2 & 0 \\\\ 0 & 10 \\end{pmatrix},\\ L = 10'], err: '$a x^2$ da egrilik $a$ emas, $2a$.' },
      mu: { t: 'μ — eng kichik egrilik', what: 'Eng yotiq yo‘nalish: gessianning eng kichik xos qiymati.', rule: '\\mu = \\lambda_{\\min}(\\nabla^2 f)', how: ['$L$ uchun olingan gessian.', 'Eng kichik xos qiymatni oling.'], exIn: '$f = x^2 + 5y^2$', ex: ['\\mu = 2'], err: 'Adashtirmang: $\\mu \\le L$.' },
      kappa: { t: 'κ — shartlanganlik soni', what: 'Eng tik yo‘nalish eng yotig‘idan necha marta tik. κ qancha katta bo‘lsa, tushish shuncha sekin.', rule: '\\kappa = L/\\mu', how: ['$L$ ni $\\mu$ ga bo‘ling.'], exIn: '$L = 10$, $\\mu = 2$', ex: ['\\kappa = 10/2 = 5'], err: 'Kattasi kichigiga bo‘linadi: $\\kappa \\ge 1$.' },
      etaMax: { t: '2/L turg‘unlik chegarasi', what: 'Bu chegaradan katta qadam eng tik yo‘nalishda tushishni tebratib yuboradi.', rule: '\\eta_{\\max} = 2/L', how: ['$2$ ni $L$ ga bo‘ling.'], exIn: '$L = 10$', ex: ['2/L = 0{,}2'], err: '$1/L$ — boshqa, ikki marta kichik qadam.' },
      eta1: { t: '1/L qadam', what: 'Istalgan silliq funksiyada $f$ kamayishining eng yaxshi kafolatli qadami.', rule: '1/L', how: ['$1$ ni $L$ ga bo‘ling.'], exIn: '$L = 10$', ex: ['1/L = 0{,}1'], err: '' },
      etaOpt: { t: 'Eng yaxshi o‘zgarmas qadam', what: 'Kvadratik funksiyada $|1-\\eta\\mu|$ va $|1-\\eta L|$ ko‘paytuvchilarini tenglashtiradi.', rule: '\\eta^* = \\frac{2}{\\mu + L}', how: ['$\\mu$ va $L$ ni qo‘shing.', '$2$ ni yig‘indiga bo‘ling.'], exIn: '$L = 10$, $\\mu = 2$', ex: ['\\eta^* = \\frac{2}{12} = \\frac16 \\approx 0{,}1667'], err: '$1/L$ — eng yaxshi emas, eng ehtiyotkor qadam.' },
      q: { t: 'q(η) yaqinlashish ko‘paytuvchisi', what: 'Bir qadamda minimumgacha masofa necha marta qisqaradi (eng yomon yo‘nalishda).', rule: 'q(\\eta) = \\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)', how: ['$|1 - \\eta\\mu|$ va $|1 - \\eta L|$ ni hisoblang.', 'Kattasini oling. Bitta o‘zgaruvchida $\\mu = L$ — ko‘paytuvchi bitta.'], exIn: '$\\eta = 0{,}15$, $\\mu = 2$, $L = 10$', ex: ['|1 - 0{,}3| = 0{,}7,\\ |1 - 1{,}5| = 0{,}5', 'q = 0{,}7'], err: 'Ikkalasining kattasi kerak, kvadratsiz.' },
      qOpt: { t: 'Eng yaxshi qadamdagi ko‘paytuvchi', what: '$\\eta^*$ dagi tushish tezligi: faqat $\\kappa$ ga bog‘liq.', rule: 'q(\\eta^*) = \\frac{\\kappa - 1}{\\kappa + 1}', how: ['$\\kappa = L/\\mu$ ni toping.', 'Formulaga qo‘ying.'], exIn: '$\\kappa = 5$', ex: ['q = \\frac{4}{6} = \\frac23'], err: '$1 - 1/\\kappa$ — boshqa teorema ko‘paytuvchisi.' },
      count: { t: 'Nechta qadam kerak', what: 'Masofa $10^d$ marta qisqaradigan eng kichik $t$: $q^t \\le 10^{-d}$.', rule: 't = \\left\\lceil \\frac{d\\,\\ln 10}{\\ln(1/q)} \\right\\rceil', how: ['Logarifmlang: $t \\ge d\\ln 10 / \\ln(1/q)$.', 'Butun songacha yuqoriga yaxlitlang.'], exIn: '$q = 2/3$, $d = 3$', ex: ['\\frac{3\\cdot 2{,}3026}{0{,}4055} \\approx 17{,}04', 't = 18'], err: 'Yuqoriga yaxlitlanadi: 17 qadam hali yetmaydi.' },
      ag: { t: 'P nuqtadagi gradiyent', what: 'Eng tik ko‘tarilish yo‘nalishi; tushish unga qarshi boradi.', rule: 'g = \\nabla f(P)', how: ['Har bir o‘zgaruvchi bo‘yicha hosilani toping.', '$P$ nuqtani qo‘ying.'], exIn: '$f(x) = x^2$, $x_0 = 3$', ex: ["g = f'(3) = 6"], err: '' },
      g2: { t: 'Gradiyent uzunligining kvadrati', what: 'Armixo shartida kerak: va’da qilingan kamayish $\\|g\\|^2$ ga proporsional.', rule: '\\|g\\|^2 = g_1^2 + g_2^2', how: ['Gradiyentning har bir koordinatasini kvadratga ko‘taring.', 'Qo‘shing (ildiz olmang).'], exIn: '$g = 6$', ex: ['\\|g\\|^2 = 36'], err: 'Uzunlik emas, uzunlik kvadrati.' },
      f0: { t: 'Boshlang‘ich nuqtadagi qiymat', what: 'Va’da qilingan kamayish undan hisoblanadi.', rule: 'f(P)', how: ['$P$ ni funksiyaga qo‘ying.'], exIn: '$f(x) = x^2$, $x_0 = 3$', ex: ['f(3) = 9'], err: '' },
      fa: { t: 'Sinov nuqtasidagi qiymat', what: '$\\eta$ qadam aslida qancha beradi.', rule: 'f\\bigl(P + (-\\eta g)\\bigr)', how: ['Sinov nuqtasini toping: $P$ ga $-\\eta g$ siljishni o‘z ishorasi bilan qo‘shing.', 'Uni funksiyaga qo‘ying.'], exIn: '$x_0 = 3$, $g = 6$, $\\eta = 0{,}5$', ex: ['P + (-\\eta g) = 3 + (-0{,}5\\cdot 6) = 0', 'f(0) = 0'], err: 'Gradiyentga qarshi: plyus emas, minus.' },
      th: { t: 'Armixo chegarasi', what: 'Qadam nima berishi shart: kamayish chiziqli bashoratining $c$ qismi.', rule: 'f(P) - c\\,\\eta\\,\\|g\\|^2', how: ['$c$, $\\eta$ va $\\|g\\|^2$ ni ko‘paytiring.', '$f(P)$ dan ayiring.'], exIn: '$f(P) = 9$, $c = 0{,}5$, $\\eta = 0{,}5$, $\\|g\\|^2 = 36$', ex: ['9 - 0{,}5\\cdot 0{,}5\\cdot 36 = 0'], err: '$c$ va uzunlik kvadratini unutmang.' },
      ok: { t: 'Qadam qabul qilinsinmi?', what: 'Sinov nuqtasidagi qiymat chegaradan katta bo‘lmasa, qadam qabul qilinadi.', rule: 'f(P - \\eta g) \\le f(P) - c\\,\\eta\\,\\|g\\|^2', how: ['Yuqoridagi ikki sonni solishtiring.', 'Ha — qadam qabul; yo‘q — $\\eta \\leftarrow \\beta\\eta$.'], exIn: 'qiymat $0$, chegara $0$', ex: ['0 \\le 0 \\Rightarrow \\text{ha}'], err: '' },
      aeta: { t: 'Qabul qilingan qadam', what: 'Armixo sharti bajarilgan birinchi sinov.', rule: '\\eta = \\eta_0\\beta^k', how: ['Javobi «ha» bo‘lgan birinchi sinovni toping.'], exIn: '$\\eta_0 = 1$ — yo‘q, $0{,}5$ — ha', ex: ['\\eta = 0{,}5'], err: 'Birinchi sinov emas, birinchi muvaffaqiyatli sinov.' },
      ax: { t: 'Yangi nuqta', what: 'Qabul qilingan $\\eta$ bilan gradiyentga qarshi qadam.', rule: 'P^{+} = P + (-\\eta g)', how: ['Qabul qilingan $\\eta$ bilan $-\\eta g$ siljishni hisoblang.', 'Uni $P$ ga o‘z ishorasi bilan qo‘shing.'], exIn: '$x_0 = 3$, $\\eta = 0{,}5$, $g = 6$', ex: ['x_1 = 3 + (-0{,}5\\cdot 6) = 3 + (-3) = 0'], err: '' },
      af: { t: 'Yangi nuqtadagi qiymat', what: 'Muvaffaqiyatli sinovdagi qiymat bilan bir xil.', rule: 'f(P^{+})', how: ['Yangi nuqtani funksiyaga qo‘ying.'], exIn: '$x_1 = 0$', ex: ['f(0) = 0'], err: '' },
      verdict: { t: 'Keyin nima bo‘ladi', what: 'Kvadratik funksiyada har bir yo‘nalish bir qadamda $1 - \\eta\\lambda$ ga ko‘payadi.', rule: '1 - \\eta\\lambda', how: ['Har bir $\\lambda$ egrilik uchun ko‘paytuvchini hisoblang.', 'Hammasi $(0;1)$ da — monoton; manfiysi bor, lekin $|\\cdot| < 1$ — tebranish; $|\\cdot| = 1$ — joyida; $|\\cdot| > 1$ — uzoqlashadi.'], exIn: '$f = x^2$ ($\\lambda = 2$)', ex: ['\\eta = 0{,}25:\\ 0{,}5 \\to \\text{monoton}', '\\eta = 0{,}75:\\ -0{,}5 \\to \\text{tebranish}', '\\eta = 1{,}1:\\ -1{,}2 \\to \\text{uzoqlashadi}'], err: '' },
    },
  };

  /** Ключ справки поля: роль, а у градиента и новой точки — ещё и метод. */
  function helpKey(p, f) {
    const D = data(p);
    const m = D ? D.method : 'gd';
    if (f.role === 'g' && m === 'nag') return 'g_nag';
    if (f.role === 'x' && m === 'hb') return 'x_hb';
    if (f.role === 'x' && m === 'nag') return 'x_nag';
    return f.role;
  }
  /**
   * Запись поля через имена контекста (то, что можно вписать вместо числа): {src, tex} или null —
   * у поля нет такой записи (формула производной, выбор, число шагов, принятая проба).
   */
  function exprFor(p, stepKey, fieldKey, mode = 'guided') {
    const D = data(p);
    if (!D) return null;
    const N = names(p);
    const step = plan(p, mode, 'ru').find((s) => s.key === stepKey);
    const f = step && step.fields.find((x) => x.key === fieldKey);
    if (!f || f.type !== 'num') return null;
    const ctx = context(p, stepKey, fieldKey, {}, mode);
    const vars = [];
    const texNames = {};
    ctx.forEach((e) => [e.name].concat(e.alias ? [e.alias] : []).forEach((n) => {
      vars.push(n);
      texNames[n] = e.tex;
    }));
    const has = (n) => vars.includes(n);
    const a = N.a[f.i || 0];
    const t = f.t;
    const nameOfRole = (role, i) => {
      const g = step.fields.find((x) => x.role === role && (i === undefined || x.i === i));
      const nm = g && nameOf(p, g);
      return nm && has(nm.name) ? nm.name : null;
    };
    // выражение через имена точки: подставить в формулу (функции или производной) вместо аргументов
    const at = (ast, point) => {
      const map = {};
      N.a.forEach((x, j) => {
        const c = E().compile(point[j], vars);
        map[x] = c.ok ? c.ast : { t: 'var', n: point[j] };
      });
      return E().toText(E().substitute(ast, map));
    };
    const grad = (i, point) => at(D.F.gradAst[i], point);
    const pts = (tt) => N.a.map((x) => x + tt);
    const mom = (x, tt) => (tt ? ' + beta*(' + x + tt + ' - ' + x + (tt - 1) + ')' : '');
    let src = null;
    const r = f.role;
    if (r === 'g') src = grad(f.i, D.method === 'nag' ? N.a.map((x) => x + 't' + t) : pts(t));
    else if (r === 's') src = '-eta*' + (nameOfRole('g', f.i) || '(' + grad(f.i, pts(t)) + ')');
    else if (r === 'v') src = t ? 'beta*(' + a + t + ' - ' + a + (t - 1) + ')' : '0';
    else if (r === 'y') src = a + t + mom(a, t);
    else if (r === 'x') {
      const g = nameOfRole('g', f.i);
      if (D.method === 'gd') src = nameOfRole('s', f.i) ? a + t + ' + ' + nameOfRole('s', f.i) : a + t + ' + (-eta*' + (g || '(' + grad(f.i, pts(t)) + ')') + ')';
      else if (D.method === 'hb') src = a + t + ' + (-eta*' + (g || '(' + grad(f.i, pts(t)) + ')') + ')' + (nameOfRole('v', f.i) ? ' + ' + nameOfRole('v', f.i) : mom(a, t));
      else {
        const y = nameOfRole('y', f.i) || '(' + a + t + mom(a, t) + ')';
        src = y + ' + (-eta*' + (g || '(' + grad(f.i, N.a.map((x) => '(' + x + t + mom(x, t) + ')')) + ')') + ')';
      }
    } else if (r === 'f') src = at(D.F.ast, pts(t + 1));
    else if (r === 'rho') src = '(sqrt(L) - sqrt(mu))/(sqrt(L) + sqrt(mu))';
    else if (r === 'peta') src = D.method === 'nag' ? '1/L' : '4/(sqrt(L) + sqrt(mu))^2';
    else if (r === 'pbeta') src = D.method === 'nag' ? '(sqrt(L) - sqrt(mu))/(sqrt(L) + sqrt(mu))' : 'rho^2';
    else if (r === 'kappa') src = 'L/mu';
    else if (r === 'etaMax') src = '2/L';
    else if (r === 'eta1') src = '1/L';
    else if (r === 'etaOpt') src = '2/(mu + L)';
    else if (r === 'q') src = Math.abs(1 - p.eta * D.r.L) >= Math.abs(1 - p.eta * D.r.mu) ? 'abs(1 - eta*L)' : 'abs(1 - eta*mu)';
    else if (r === 'qOpt') src = '(kappa - 1)/(kappa + 1)';
    else if (r === 'ag') src = grad(f.i, pts(0));
    else if (r === 'g2') src = N.one ? 'g^2' : N.a.map((x) => 'g' + x + '^2').join(' + ');
    else if (r === 'f0') src = at(D.F.ast, pts(0));
    else if (r === 'th') src = 'f0 - c*eta*g2';
    else if (r === 'fa') src = at(D.F.ast, N.a.map((x) => x + '0 + (-eta*' + (N.one ? 'g' : 'g' + x) + ')'));
    if (!src) return null;
    const c = E().compile(src, vars);
    if (!c.ok || c.vars.some((n) => !has(n))) return null;
    // та же запись, где поля этого шага раскрыты: s₁ → (−η f′(x₁)) — знак сдвига виден прямо в формуле
    const open = Object.assign({}, texNames);
    let opened = false;
    ctx.forEach((e) => {
      if (e.from !== 'field' || !c.vars.some((n) => n === e.name || n === e.alias) || !e.lhs || e.lhs === e.tex) return;
      const t = /^\s*-/.test(e.lhs) ? '\\bigl(' + e.lhs + '\\bigr)' : e.lhs;
      open[e.name] = t;
      if (e.alias) open[e.alias] = t;
      opened = true;
    });
    return {
      src,
      tex: E().toTeX(c.ast, ',', { names: texNames }),
      texEn: E().toTeX(c.ast, '.', { names: texNames }),
      open: opened ? E().toTeX(c.ast, ',', { names: open }) : null,
      openEn: opened ? E().toTeX(c.ast, '.', { names: open }) : null,
    };
  }
  /**
   * Справка поля для окна «Как считать»: {key, t, what, rule, how, exIn, ex, err, here} на языке lang.
   * here — запись через имена этой задачи ({lhs, tex}); у производной — только когда формула уже известна
   * (дана в условии или шаг «Формула производной» решён), чтобы справка не выдавала ответ того шага.
   */
  function fieldHelp(p, stepKey, fieldKey, lang = 'ru', mode = 'guided', st) {
    const step = plan(p, mode, lang).find((s) => s.key === stepKey);
    const f = step && step.fields.find((x) => x.key === fieldKey);
    if (!f) return null;
    const key = helpKey(p, f);
    const H = (FHELP[lang] || FHELP.ru)[key] || FHELP.ru[key];
    if (!H) return null;
    const en = lang === 'en';
    const dot = (s) => (en ? String(s).replace(/\{,\}/g, '.') : s);
    let here = null;
    const formulaKnown = !p.formula || ((st || p.st || {}).ok || {}).grad;
    if (!(['g', 'ag'].includes(f.role) && !formulaKnown)) {
      const e = exprFor(p, stepKey, fieldKey, mode);
      if (e) here = { lhs: f.lhs, tex: en ? e.texEn : e.tex, open: en ? e.openEn : e.open };
    }
    return { key, role: f.role, lhs: f.lhs, t: H.t, what: H.what, rule: H.rule, how: H.how.slice(), exIn: dot(H.exIn), ex: H.ex.map(dot), err: H.err, here };
  }

  /** Текст ошибки ввода с именами: неизвестное имя (и какие есть), имя ещё без числа. */
  const CTXS = {
    ru: {
      unknown: (w, list) => 'Имя «' + w + '» здесь неизвестно. ' + (list ? 'Можно: ' + list + '.' : 'Здесь нужно число.'),
      pending: (list) => 'Нет числа в поле ' + list + ' выше — выражение считается через него.',
      undef: 'Выражение не определено при этих числах (деление на ноль, корень из отрицательного…).',
      parse: 'Не получилось разобрать запись. Пишите число (0,25, 1/6, 2sqrt(2)) или выражение через имена.',
    },
    en: {
      unknown: (w, list) => 'The name “' + w + '” is unknown here. ' + (list ? 'You can use: ' + list + '.' : 'A number is needed here.'),
      pending: (list) => 'The box ' + list + ' above has no number yet — the expression is computed from it.',
      undef: 'The expression is undefined for these numbers (division by zero, root of a negative…).',
      parse: 'Could not read the entry. Write a number (0.25, 1/6, 2sqrt(2)) or an expression in the names.',
    },
    uz: {
      unknown: (w, list) => '«' + w + '» nomi bu yerda noma’lum. ' + (list ? 'Ishlatish mumkin: ' + list + '.' : 'Bu yerda son kerak.'),
      pending: (list) => 'Yuqoridagi ' + list + ' maydonida hali son yo‘q — ifoda shu orqali hisoblanadi.',
      undef: 'Bu sonlarda ifoda aniqlanmagan (nolga bo‘lish, manfiy sondan ildiz…).',
      parse: 'Yozuvni o‘qib bo‘lmadi. Son (0,25, 1/6, 2sqrt(2)) yoki nomlar orqali ifoda yozing.',
    },
  };
  function evalMessage(r, lang = 'ru') {
    const C = CTXS[lang] || CTXS.ru;
    const e = r.error || {};
    if (e.code === 'unknown') {
      // слово целиком (g5, а не g): с позиции ошибки
      const m = r.src && e.pos != null ? /^[A-Za-zα-ωΑ-Ω_][A-Za-zα-ωΑ-Ω_0-9]*/.exec(r.src.slice(e.pos)) : null;
      return C.unknown(m ? m[0] : e.extra || '', (r.ctx || []).map((x) => x.name).join(', '));
    }
    if (e.code === 'pending') return C.pending(e.extra.map((x) => '$' + x.lhs + '$').join(', '));
    if (e.code === 'undef') return C.undef;
    return C.parse;
  }

  /**
   * Альтернативные эталоны шага итерации t: те же формулы, но от чисел ученика — его x_t, x_{t−1} из прошлых
   * принятых шагов и его промежуточных чисел этого шага, если они верны с точностью до записанного округления
   * (от неверного промежуточного числа ничего не переносится). {fieldKey: [значения]}.
   */
  function carried(p, t, st, inputs, mode = 'guided') {
    const D = data(p);
    const R = D.run;
    const okk = (st && st.ok) || {};
    const prevIn = (st && st.in) || {};
    const cur = inputs || {};
    // число ученика (поле key шага sk) вместо эталона exact, если оно верно с точностью до своего округления
    const ownIn = (sk, all, key, exact) => {
      const src = all[key];
      if (src === undefined || src === null || !String(src).trim()) return exact;
      const r = evalField(p, sk, key, src, all, mode);
      return r.ok && near(r.value, exact, String(src)) ? r.value : exact;
    };
    const own = (key, exact) => ownIn('it' + t, cur, key, exact);
    const pick = (tt) => {
      if (tt <= 0) return p.x0.slice();
      if (okk['it' + (tt - 1)] !== 1) return R.X[tt].slice();
      return R.X[tt].map((v, i) => ownIn('it' + (tt - 1), prevIn, 'x' + (tt - 1) + '_' + i, v));
    };
    const xs = pick(t);
    const xp = t > 0 ? pick(t - 1) : xs.slice();
    const alt = {};
    const add = (k, v) => {
      if (finite(v)) (alt[k] = alt[k] || []).push(v);
    };
    const m = D.method;
    const v = xs.map((a, i) => D.beta * (a - xp[i]));
    v.forEach((a, i) => add('v' + t + '_' + i, a));
    const vm = v.map((a, i) => own('v' + t + '_' + i, a));
    let base = xs;
    if (m === 'nag') {
      const y = xs.map((a, i) => a + v[i]);
      y.forEach((a, i) => add('y' + t + '_' + i, a));
      base = y.map((a, i) => own('y' + t + '_' + i, a));
    }
    const g = D.F.g(base);
    g.forEach((a, i) => add('g' + t + '_' + i, a));
    const gm = g.map((a, i) => own('g' + t + '_' + i, a));
    gm.forEach((a, i) => add('s' + t + '_' + i, -D.eta * a));
    const sm = gm.map((a, i) => (m === 'gd' ? own('s' + t + '_' + i, -D.eta * a) : -D.eta * a));
    for (const ss of [g.map((a) => -D.eta * a), sm]) {
      const nx = base.map((a, i) => a + ss[i] + (m === 'hb' ? vm[i] : 0));
      nx.forEach((a, i) => add('x' + t + '_' + i, a));
      add('f' + t, D.F.f(nx));
    }
    // значение функции — и от вписанной учеником новой точки (если она верна с точностью до округления)
    const xm = R.X[t + 1].map((a, i) => own('x' + t + '_' + i, a));
    add('f' + t, D.F.f(xm));
    return alt;
  }

  /** Сообщения о типичных ошибках. */
  const WRONG = {
    ru: {
      sign: 'Знак наоборот.', fself: 'Это значение самой функции, а не производной.', swap: 'Это производная по другой переменной.',
      oldGrad: 'Градиент взят в прошлой точке — его нужно пересчитать в новой.',
      upHill: 'Шаг сделан по градиенту — вверх по склону. Спуск идёт против градиента: $x_{t+1} = x_t - \\eta\\nabla f(x_t)$.',
      noEta: 'Забыт шаг $\\eta$: сдвиг — это $\\eta$, умноженное на градиент.', shiftOnly: 'Это сдвиг $-\\eta\\nabla f$; прибавьте его к текущей точке.',
      oldF: 'Это значение функции в прошлой точке; посчитайте её в новой.',
      noMomentum: 'Это шаг обычного спуска: забыто слагаемое инерции $\\beta(x_t - x_{t-1})$.', momSign: 'Инерция прибавляется: $+\\beta(x_t - x_{t-1})$.',
      velSign: 'Скорость — это $x_t - x_{t-1}$ (новое минус старое), а не наоборот.', noBeta: 'Забыт множитель $\\beta$.',
      nagAtX: 'Это градиент в $x_t$, как у тяжёлого шарика. Нестеров считает градиент в заглянувшей вперёд точке $\\tilde x_t = x_t + \\beta(x_t - x_{t-1})$.',
      nagFromX: 'Градиентный шаг у Нестерова делается из $\\tilde x_t$, а не из $x_t$: $x_{t+1} = \\tilde x_t - \\eta\\nabla f(\\tilde x_t)$.',
      lHalf: 'Это коэффициент при квадрате. $L$ — вторая производная (наибольшее собственное значение гессиана): у $a x^2$ она равна $2a$.',
      lmuSwap: '$L$ — наибольшая кривизна, $\\mu$ — наименьшая. Похоже, они перепутаны.',
      kappaInv: '$\\kappa = L/\\mu \\ge 1$ — большее делить на меньшее.',
      etaMax1: 'Это $1/L$ — шаг с лучшей гарантией убывания. Порог, за которым спуск может разойтись, — $2/L$.',
      eta1Max: 'Это $2/L$ — порог устойчивости. А $1/L$ — вдвое меньше.',
      etaOptIs1: 'Это $1/L$. На квадратичной функции лучший постоянный шаг — $\\frac{2}{\\mu + L}$: он уравновешивает множители $|1 - \\eta\\mu|$ и $|1 - \\eta L|$.',
      qOne: 'Это множитель только одного направления. $q(\\eta)$ — наибольший из двух: $\\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)$.',
      qSquare: 'Это квадрат множителя (множитель по $f$). Здесь нужен множитель по расстоянию до минимума — без квадрата.',
      qOptTh3: 'Это $1 - 1/\\kappa$ — множитель теоремы 3 (по $f$, шаг $1/L$). При шаге $\\frac{2}{\\mu+L}$ множитель $\\frac{\\kappa - 1}{\\kappa + 1}$.',
      countFloor: 'Почти: число шагов округляется вверх — при меньшем $t$ множитель $q^t$ ещё больше нужного.',
      countSq: 'Похоже, взят множитель в квадрате; считайте по $q$, а не по $q^2$.',
      normNotSq: 'Это длина градиента. В условии Армихо — квадрат длины $\\|g\\|^2$.', absSum: 'Это сумма модулей; нужна сумма квадратов.',
      thrNoC: 'Забыт множитель $c$: порог — $f(P) - c\\,\\eta\\,\\|g\\|^2$.', thrNorm: 'В пороге нужен квадрат длины градиента $\\|g\\|^2$.',
      faPlus: 'Пробная точка — против градиента: $P - \\eta g$.', faOld: 'Это значение в исходной точке; нужно в пробной.',
      firstEta: 'Это первая проба $\\eta_0$; она не прошла условие.', notFirstOk: 'Принимается первая проба, на которой выполнилось условие.',
      vMonotone: 'Посмотрите на знак $x_t - x^*$: он не меняется, когда множитель $1 - \\eta\\lambda$ положителен.',
      vOscillate: 'Если множитель $1 - \\eta\\lambda$ отрицателен хотя бы по одному направлению, точка перескакивает минимум.',
      vStall: 'Когда множитель по модулю равен 1, точка не приближается и не удаляется.',
      vDiverge: 'Если хотя бы по одному направлению $|1 - \\eta\\lambda| > 1$, расстояние до минимума растёт.',
      okWrong: 'Сравните два числа: условие выполнено, если значение в пробной точке не больше порога.',
      exprValue: 'Это значение производной в старте. Здесь нужна формула — выражение через переменную, чтобы считать по ней все шаги.', exprFactor: 'Почти: формула отличается от верной постоянным множителем. Проверьте коэффициенты: $(a\\,x^n)\' = a\\,n\\,x^{n-1}$.',
      exprAt: (lhs, mine, ref) => 'Проверка в старте: ваша формула даёт $' + lhs + ' = ' + mine + '$, а должно получиться $' + ref + '$.', exprElse: 'Продифференцируйте каждое слагаемое отдельно и сложите.',
      exprSign: 'Знак наоборот.', exprSelf: 'Это сама функция, а не производная.', exprOther: 'Это производная по другой переменной.',
    },
    en: {
      sign: 'The sign is reversed.', fself: 'This is the value of the function itself, not of the derivative.', swap: 'This is the derivative with respect to the other variable.',
      oldGrad: 'The gradient is taken at the previous point — recompute it at the new one.',
      upHill: 'The step went along the gradient — uphill. Descent goes against the gradient: $x_{t+1} = x_t - \\eta\\nabla f(x_t)$.',
      noEta: 'The step $\\eta$ is missing: the shift is $\\eta$ times the gradient.', shiftOnly: 'This is the shift $-\\eta\\nabla f$; add it to the current point.',
      oldF: 'This is the function value at the previous point; compute it at the new one.',
      noMomentum: 'This is a plain descent step: the momentum term $\\beta(x_t - x_{t-1})$ is missing.', momSign: 'Momentum is added: $+\\beta(x_t - x_{t-1})$.',
      velSign: 'The velocity is $x_t - x_{t-1}$ (new minus old), not the other way round.', noBeta: 'The factor $\\beta$ is missing.',
      nagAtX: 'This is the gradient at $x_t$, as in the heavy ball. Nesterov takes the gradient at the look-ahead point $\\tilde x_t = x_t + \\beta(x_t - x_{t-1})$.',
      nagFromX: 'Nesterov’s gradient step starts from $\\tilde x_t$, not from $x_t$: $x_{t+1} = \\tilde x_t - \\eta\\nabla f(\\tilde x_t)$.',
      lHalf: 'This is the coefficient of the square. $L$ is the second derivative (the largest eigenvalue of the Hessian): for $a x^2$ it is $2a$.',
      lmuSwap: '$L$ is the largest curvature and $\\mu$ the smallest. They seem to be swapped.',
      kappaInv: '$\\kappa = L/\\mu \\ge 1$ — the larger divided by the smaller.',
      etaMax1: 'This is $1/L$, the step with the best decrease guarantee. The threshold beyond which descent may diverge is $2/L$.',
      eta1Max: 'This is $2/L$, the stability threshold. $1/L$ is half of it.',
      etaOptIs1: 'This is $1/L$. On a quadratic function the best constant step is $\\frac{2}{\\mu + L}$: it balances the factors $|1 - \\eta\\mu|$ and $|1 - \\eta L|$.',
      qOne: 'This is the factor of one direction only. $q(\\eta)$ is the larger of the two: $\\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)$.',
      qSquare: 'This is the factor squared (the factor for $f$). Here the factor for the distance to the minimum is needed — without the square.',
      qOptTh3: 'This is $1 - 1/\\kappa$, the factor of Theorem 3 (for $f$, step $1/L$). With the step $\\frac{2}{\\mu+L}$ the factor is $\\frac{\\kappa - 1}{\\kappa + 1}$.',
      countFloor: 'Almost: the number of steps is rounded up — with a smaller $t$ the factor $q^t$ is still too large.',
      countSq: 'It looks like the squared factor was used; count with $q$, not with $q^2$.',
      normNotSq: 'This is the length of the gradient. The Armijo condition uses the squared length $\\|g\\|^2$.', absSum: 'This is the sum of absolute values; the sum of squares is needed.',
      thrNoC: 'The factor $c$ is missing: the threshold is $f(P) - c\\,\\eta\\,\\|g\\|^2$.', thrNorm: 'The threshold needs the squared length of the gradient $\\|g\\|^2$.',
      faPlus: 'The trial point goes against the gradient: $P - \\eta g$.', faOld: 'This is the value at the starting point; the value at the trial point is needed.',
      firstEta: 'This is the first trial $\\eta_0$; it failed the condition.', notFirstOk: 'The first trial that satisfies the condition is accepted.',
      vMonotone: 'Look at the sign of $x_t - x^*$: it does not change while the factor $1 - \\eta\\lambda$ is positive.',
      vOscillate: 'If the factor $1 - \\eta\\lambda$ is negative in at least one direction, the point jumps over the minimum.',
      vStall: 'When the factor has absolute value 1, the point neither approaches nor moves away.',
      vDiverge: 'If $|1 - \\eta\\lambda| > 1$ in at least one direction, the distance to the minimum grows.',
      okWrong: 'Compare the two numbers: the condition holds if the value at the trial point is not above the threshold.',
      exprValue: 'This is the value of the derivative at the start. A formula is needed here — an expression in the variable, so that every step can be computed with it.', exprFactor: 'Almost: the formula is off by a constant factor. Check the coefficients: $(a\\,x^n)\' = a\\,n\\,x^{n-1}$.',
      exprAt: (lhs, mine, ref) => 'Check at the start: your formula gives $' + lhs + ' = ' + mine + '$, but it should be $' + ref + '$.', exprElse: 'Differentiate every term separately and add up.',
      exprSign: 'The sign is reversed.', exprSelf: 'This is the function itself, not the derivative.', exprOther: 'This is the derivative with respect to the other variable.',
    },
    uz: {
      sign: 'Ishora teskari.', fself: 'Bu hosilaning emas, funksiyaning o‘zining qiymati.', swap: 'Bu boshqa o‘zgaruvchi bo‘yicha hosila.',
      oldGrad: 'Gradiyent oldingi nuqtada olingan — uni yangi nuqtada qayta hisoblang.',
      upHill: 'Qadam gradiyent bo‘ylab — qiyalik yuqorisiga qo‘yildi. Tushish gradiyentga qarshi: $x_{t+1} = x_t - \\eta\\nabla f(x_t)$.',
      noEta: '$\\eta$ qadam unutilgan: siljish — gradiyentning $\\eta$ ga ko‘paytmasi.', shiftOnly: 'Bu $-\\eta\\nabla f$ siljish; uni joriy nuqtaga qo‘shing.',
      oldF: 'Bu oldingi nuqtadagi qiymat; funksiyani yangi nuqtada hisoblang.',
      noMomentum: 'Bu oddiy tushish qadami: $\\beta(x_t - x_{t-1})$ inersiya qo‘shiluvchisi unutilgan.', momSign: 'Inersiya qo‘shiladi: $+\\beta(x_t - x_{t-1})$.',
      velSign: 'Tezlik — $x_t - x_{t-1}$ (yangidan eskisi ayriladi), aksincha emas.', noBeta: '$\\beta$ ko‘paytuvchi unutilgan.',
      nagAtX: 'Bu og‘ir sharchadagi kabi $x_t$ dagi gradiyent. Nesterov gradiyentni oldinga qaralgan $\\tilde x_t = x_t + \\beta(x_t - x_{t-1})$ nuqtada oladi.',
      nagFromX: 'Nesterovda gradiyent qadami $x_t$ dan emas, $\\tilde x_t$ dan qo‘yiladi: $x_{t+1} = \\tilde x_t - \\eta\\nabla f(\\tilde x_t)$.',
      lHalf: 'Bu kvadrat oldidagi koeffitsiyent. $L$ — ikkinchi hosila (gessianning eng katta xos qiymati): $a x^2$ uchun u $2a$ ga teng.',
      lmuSwap: '$L$ — eng katta egrilik, $\\mu$ — eng kichigi. Ular almashib qolganga o‘xshaydi.',
      kappaInv: '$\\kappa = L/\\mu \\ge 1$ — kattasi kichigiga bo‘linadi.',
      etaMax1: 'Bu $1/L$ — kamayish kafolati eng yaxshi qadam. Tushish uzoqlashishi mumkin bo‘lgan chegara — $2/L$.',
      eta1Max: 'Bu $2/L$ — turg‘unlik chegarasi. $1/L$ esa undan ikki marta kichik.',
      etaOptIs1: 'Bu $1/L$. Kvadratik funksiyada eng yaxshi o‘zgarmas qadam — $\\frac{2}{\\mu + L}$: u $|1 - \\eta\\mu|$ va $|1 - \\eta L|$ ko‘paytuvchilarini tenglashtiradi.',
      qOne: 'Bu faqat bitta yo‘nalish ko‘paytuvchisi. $q(\\eta)$ — ikkalasining kattasi: $\\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)$.',
      qSquare: 'Bu ko‘paytuvchining kvadrati ($f$ bo‘yicha ko‘paytuvchi). Bu yerda minimumgacha masofa bo‘yicha ko‘paytuvchi kerak — kvadratsiz.',
      qOptTh3: 'Bu $1 - 1/\\kappa$ — 3-teorema ko‘paytuvchisi ($f$ bo‘yicha, $1/L$ qadam). $\\frac{2}{\\mu+L}$ qadamda ko‘paytuvchi $\\frac{\\kappa - 1}{\\kappa + 1}$.',
      countFloor: 'Deyarli: qadamlar soni yuqoriga yaxlitlanadi — kichikroq $t$ da $q^t$ hali kerakligidan katta.',
      countSq: 'Kvadratga ko‘tarilgan ko‘paytuvchi olinganga o‘xshaydi; $q^2$ bo‘yicha emas, $q$ bo‘yicha hisoblang.',
      normNotSq: 'Bu gradiyent uzunligi. Armixo shartida uzunlik kvadrati $\\|g\\|^2$ turadi.', absSum: 'Bu modullar yig‘indisi; kvadratlar yig‘indisi kerak.',
      thrNoC: '$c$ ko‘paytuvchi unutilgan: chegara — $f(P) - c\\,\\eta\\,\\|g\\|^2$.', thrNorm: 'Chegarada gradiyent uzunligining kvadrati $\\|g\\|^2$ kerak.',
      faPlus: 'Sinov nuqtasi gradiyentga qarshi: $P - \\eta g$.', faOld: 'Bu boshlang‘ich nuqtadagi qiymat; sinov nuqtasidagisi kerak.',
      firstEta: 'Bu birinchi sinov $\\eta_0$; u shartdan o‘tmadi.', notFirstOk: 'Shart bajarilgan birinchi sinov qabul qilinadi.',
      vMonotone: '$x_t - x^*$ ishorasiga qarang: $1 - \\eta\\lambda$ ko‘paytuvchi musbat bo‘lsa, u o‘zgarmaydi.',
      vOscillate: 'Agar $1 - \\eta\\lambda$ ko‘paytuvchi hech bo‘lmasa bitta yo‘nalishda manfiy bo‘lsa, nuqta minimumdan sakrab o‘tadi.',
      vStall: 'Ko‘paytuvchining moduli 1 ga teng bo‘lsa, nuqta yaqinlashmaydi ham, uzoqlashmaydi ham.',
      vDiverge: 'Agar hech bo‘lmasa bitta yo‘nalishda $|1 - \\eta\\lambda| > 1$ bo‘lsa, minimumgacha masofa o‘sadi.',
      okWrong: 'Ikki sonni solishtiring: sinov nuqtasidagi qiymat chegaradan katta bo‘lmasa, shart bajariladi.',
      exprValue: 'Bu hosilaning boshlang‘ich nuqtadagi qiymati. Bu yerda formula kerak — barcha qadamlarni hisoblash uchun o‘zgaruvchi orqali ifoda.', exprFactor: 'Deyarli: formula o‘zgarmas ko‘paytuvchiga farq qiladi. Koeffitsiyentlarni tekshiring: $(a\\,x^n)\' = a\\,n\\,x^{n-1}$.',
      exprAt: (lhs, mine, ref) => 'Boshlang‘ich nuqtada tekshiruv: formulangiz $' + lhs + ' = ' + mine + '$ beradi, lekin $' + ref + '$ chiqishi kerak.', exprElse: 'Har bir qo‘shiluvchini alohida differensiallang va qo‘shing.',
      exprSign: 'Ishora teskari.', exprSelf: 'Bu hosila emas, funksiyaning o‘zi.', exprOther: 'Bu boshqa o‘zgaruvchi bo‘yicha hosila.',
    },
  };

  /** Почему число неверно: текст о типичной ошибке или ''. */
  function whyWrong(p, f, x, src, lang) {
    const W = WRONG[lang] || WRONG.ru;
    const D = data(p);
    const is = (y) => finite(y) && !!near(x, y, src);
    const t = f.t;
    const i = f.i;
    if (p.kind === 'steps' || p.kind === 'momentum') {
      const R = D.run;
      const xt = R.X[t] || p.x0;
      const xp = t > 0 ? R.X[t - 1] : xt;
      const g = R.G[t];
      const gx = D.F.g(xt);
      const eta = D.eta;
      const beta = D.beta;
      if (f.role === 'g') {
        if (is(-g[i])) return W.sign;
        if (D.method === 'nag' && is(gx[i]) && !is(g[i])) return W.nagAtX;
        if (g.some((v, j) => j !== i && is(v))) return W.swap;
        if (t > 0 && is(R.G[t - 1][i])) return W.oldGrad;
        if (is(D.F.f(R.Y[t]))) return W.fself;
      } else if (f.role === 's') {
        if (is(eta * g[i])) return W.upHill;
        if (is(-g[i])) return W.noEta;
      } else if (f.role === 'x') {
        const v = R.V[t][i];
        const base = D.method === 'nag' ? R.Y[t] : xt;
        if (is(base[i] + eta * g[i] + (D.method === 'hb' ? v : 0))) return W.upHill;
        if (is(base[i] - g[i] + (D.method === 'hb' ? v : 0))) return W.noEta;
        if (is(-eta * g[i])) return W.shiftOnly;
        if (D.method === 'hb' && Math.abs(v) > 1e-12) {
          if (is(xt[i] - eta * g[i])) return W.noMomentum;
          if (is(xt[i] - eta * g[i] - v)) return W.momSign;
        }
        if (D.method === 'nag') {
          if (is(R.Y[t][i] - eta * gx[i]) && !close(gx[i], g[i], 1e-9)) return W.nagAtX;
          if (Math.abs(R.V[t][i]) > 1e-12 && is(xt[i] - eta * g[i])) return W.nagFromX;
          if (is(xt[i] - eta * gx[i])) return W.noMomentum;
        }
        if (t > 0 && is(xt[i] - eta * R.G[t - 1][i])) return W.oldGrad;
      } else if (f.role === 'f') {
        if (is(R.Fv[t])) return W.oldF;
      } else if (f.role === 'v') {
        if (is(-R.V[t][i])) return W.velSign;
        if (Math.abs(beta - 1) > 1e-9 && is(xt[i] - xp[i]) && Math.abs(xt[i] - xp[i]) > 1e-12) return W.noBeta;
      } else if (f.role === 'y') {
        if (is(xt[i] - (R.Y[t][i] - xt[i]))) return W.velSign;
        if (is(xt[i] + (xt[i] - xp[i])) && Math.abs(beta - 1) > 1e-9 && Math.abs(xt[i] - xp[i]) > 1e-12) return W.noBeta;
      }
    } else if (p.kind === 'rate') {
      const r = D.r;
      const q = D.quad;
      if (f.role === 'L') {
        if (is(r.L / 2)) return W.lHalf;
        if (D.n > 1 && is(r.mu) && !is(r.L)) return W.lmuSwap;
      } else if (f.role === 'mu') {
        if (is(r.mu / 2)) return W.lHalf;
        if (is(r.L)) return W.lmuSwap;
      } else if (f.role === 'kappa') {
        if (is(1 / r.kappa)) return W.kappaInv;
        if (is(r.kappa / 2) || is(r.kappa * 2)) return '';
      } else if (f.role === 'etaMax') {
        if (is(r.eta1)) return W.etaMax1;
      } else if (f.role === 'eta1') {
        if (is(r.etaMax)) return W.eta1Max;
      } else if (f.role === 'etaOpt') {
        if (is(r.eta1)) return W.etaOptIs1;
      } else if (f.role === 'q') {
        const a = Math.abs(1 - p.eta * q.mu);
        const b = Math.abs(1 - p.eta * q.L);
        if (D.n > 1 && (is(Math.min(a, b))) && !is(r.q)) return W.qOne;
        if (is(r.q * r.q) && !is(r.q)) return W.qSquare;
        if (is(1 - p.eta * q.L) && !is(r.q)) return W.qOne;
      } else if (f.role === 'qOpt') {
        if (is(1 - 1 / r.kappa)) return W.qOptTh3;
        if (is(r.qOpt * r.qOpt)) return W.qSquare;
      } else if (f.role === 'count') {
        if (is(r.count - 1)) return W.countFloor;
        if (is(stepsTo(D.countQ * D.countQ, p.digits || 3))) return W.countSq;
      }
    } else if (p.kind === 'armijo') {
      const A = D.arm;
      if (f.role === 'ag') {
        if (is(-A.g[i])) return W.sign;
        if (A.g.some((v, j) => j !== i && is(v))) return W.swap;
      } else if (f.role === 'g2') {
        if (is(Math.sqrt(A.g2))) return W.normNotSq;
        if (D.n > 1 && is(A.g.reduce((s, v) => s + Math.abs(v), 0))) return W.absSum;
      } else if (f.role === 'fa') {
        const tr = A.trials[f.k];
        if (is(A.f0)) return W.faOld;
        if (is(D.F.f(p.x0.map((v, j) => v + tr.eta * A.g[j])))) return W.faPlus;
      } else if (f.role === 'th') {
        const tr = A.trials[f.k];
        if (is(A.f0 - tr.eta * A.g2)) return W.thrNoC;
        if (is(A.f0 - p.armijo.c * tr.eta * Math.sqrt(A.g2))) return W.thrNorm;
      } else if (f.role === 'aeta') {
        if (A.trials.length > 1 && is(A.trials[0].eta)) return W.firstEta;
        if (A.trials.some((tr) => !tr.ok && is(tr.eta))) return W.notFirstOk;
      } else if (f.role === 'ax') {
        if (is(p.x0[i] + A.eta * A.g[i])) return W.faPlus;
        if (A.trials.length > 1 && is(p.x0[i] - A.trials[0].eta * A.g[i])) return W.firstEta;
      }
    }
    if (f.role === 'peta' || f.role === 'pbeta' || f.role === 'rho') {
      if (D.th && f.role === 'pbeta' && p.method === 'hb' && is(D.th.rho)) return W.noBeta.replace(/.*/, lang === 'en' ? 'This is $\\rho$; the heavy ball uses $\\beta = \\rho^2$.' : lang === 'uz' ? 'Bu $\\rho$; og‘ir sharchada $\\beta = \\rho^2$.' : 'Это $\\rho$; у тяжёлого шарика $\\beta = \\rho^2$.');
    }
    return '';
  }
  /** Сообщение о неверном выборе (вывод о поведении). */
  function whyChoice(p, f, value, lang) {
    const W = WRONG[lang] || WRONG.ru;
    if (f.role === 'ok') return W.okWrong;
    if (f.role === 'verdict') return { monotone: W.vMonotone, oscillate: W.vOscillate, stall: W.vStall, diverge: W.vDiverge }[f.value] || '';
    return '';
  }

  /**
   * Проверить ответы шага: inputs — {fieldKey: строка}. Ответ: {ok, fields: {key: {status, msg, exact?}}}.
   * status: correct | approx | wrong | empty | parse. st — ход задачи (для чисел ученика из прошлых шагов).
   */
  function check(p, stepKey, inputs, lang = 'ru', mode = 'guided', st = null) {
    const L = S(lang);
    const step = plan(p, mode, lang).find((s) => s.key === stepKey) || plan(p, 'guided', lang).find((s) => s.key === stepKey);
    if (!step) return { ok: false, fields: {} };
    const D = data(p);
    const res = {};
    // режим, в плане которого есть этот шаг: по нему же строится контекст имён
    const cm = plan(p, mode, lang).some((s) => s.key === stepKey) ? mode : 'guided';
    const alt = step.t !== undefined && (p.kind === 'steps' || p.kind === 'momentum') ? carried(p, step.t, st, inputs, cm) : {};
    for (const f of step.fields) {
      const src = String((inputs || {})[f.key] === undefined ? '' : inputs[f.key]).trim();
      if (!src) {
        res[f.key] = { status: 'empty', msg: L.empty };
        continue;
      }
      if (f.type === 'choice') {
        res[f.key] = src === f.value ? { status: 'correct', msg: L.ok } : { status: 'wrong', msg: whyChoice(p, f, src, lang) || L.wrong };
        continue;
      }
      if (f.type === 'expr') {
        res[f.key] = checkExpr(p, f, src, lang);
        continue;
      }
      const ev = evalField(p, stepKey, f.key, src, inputs, cm);
      if (!ev.ok) {
        res[f.key] = { status: 'parse', msg: evalMessage(ev, lang) };
        continue;
      }
      const x = ev.value;
      const nd = nudge(p, f, mode, lang);
      const wrong = nd ? L.wrong + ' ' + nd : L.wrong;
      if (f.int && Math.abs(x - Math.round(x)) > 1e-9) {
        const why = whyWrong(p, f, x, src, lang);
        res[f.key] = { status: 'wrong', msg: why || wrong };
        continue;
      }
      const r = near(x, f.value, src);
      if (r === 'exact' && !(f.int && Math.round(x) !== f.value)) {
        res[f.key] = { status: 'correct', msg: L.ok };
        continue;
      }
      if (r === 'approx' && !f.int) {
        res[f.key] = { status: 'approx', msg: L.approx(num(f.value, lang, 6)), exact: f.value };
        continue;
      }
      if (!f.int && (alt[f.key] || []).some((y) => near(x, y, src))) {
        res[f.key] = { status: 'approx', msg: L.carried, exact: f.value, carried: true };
        continue;
      }
      const why = whyWrong(p, f, x, src, lang);
      res[f.key] = { status: 'wrong', msg: why || wrong };
    }
    void D;
    const ok = step.fields.every((f) => res[f.key] && (res[f.key].status === 'correct' || res[f.key].status === 'approx'));
    return { ok, fields: res };
  }

  /** Формула производной: сравнение с символьной производной в точках вокруг траектории. */
  function checkExpr(p, f, src, lang) {
    const L = S(lang);
    const W = WRONG[lang] || WRONG.ru;
    const D = data(p);
    const args = p.fn.args;
    const c = E().compile(src, args);
    if (!c.ok) return { status: 'parse', msg: L.needExpr };
    const x0 = p.x0;
    const at = {};
    args.forEach((a, j) => (at[a] = x0[j]));
    const refAt = E().evaluate(D.F.gradAst[f.i], at);
    // число вместо формулы: значение производной в старте
    if (!c.vars.length) {
      const v = c.eval({});
      if (finite(v) && finite(refAt) && Math.abs(v - refAt) <= 1e-6 * Math.max(1, Math.abs(refAt))) return { status: 'wrong', msg: W.exprValue };
    }
    const ranges = rangesOf(p);
    const ref = (P) => E().evaluate(D.F.gradAst[f.i], P);
    const mine = (P) => c.eval(P);
    const eq = (fa, fb) => E().equivalent(fa, fb, ranges, { n: 10, tol: 1e-7 }).ok;
    if (eq(mine, ref)) return { status: 'correct', msg: L.ok };
    if (eq(mine, (P) => -ref(P))) return { status: 'wrong', msg: W.exprSign };
    if (eq(mine, (P) => E().evaluate(D.F.ast, P))) return { status: 'wrong', msg: W.exprSelf };
    if (args.length > 1 && eq(mine, (P) => E().evaluate(D.F.gradAst[1 - f.i], P))) return { status: 'wrong', msg: W.exprOther };
    // постоянный множитель: k·f' с k ≠ 1 (забыт показатель степени или коэффициент)
    if (finite(refAt) && Math.abs(refAt) > 1e-9) {
      const k = mine(at) / refAt;
      if (finite(k) && Math.abs(k) > 1e-9 && Math.abs(k - 1) > 1e-6 && eq(mine, (P) => k * ref(P))) return { status: 'wrong', msg: W.exprFactor };
    }
    // иначе — сравнение в старте: что даёт формула ученика и что должно получиться
    const mv = mine(at);
    const N = names(p);
    const lhs = (N.one ? N.F + "'(" + N.a[0] + '_0)' : '\\frac{\\partial ' + N.F + '}{\\partial ' + args[f.i] + '}(P_0)');
    if (finite(mv) && finite(refAt) && Math.abs(mv - refAt) > 1e-6 * Math.max(1, Math.abs(refAt))) return { status: 'wrong', msg: L.wrong + ' ' + W.exprAt(lhs, ntex(mv, lang), ntex(refAt, lang)) };
    return { status: 'wrong', msg: L.wrong + ' ' + W.exprElse };
  }
  /** Область для численных сравнений формул: вокруг старта и траектории. */
  function rangesOf(p) {
    const D = data(p);
    const pts = [p.x0].concat(D && D.run ? D.run.X : []);
    const r = {};
    p.fn.args.forEach((a, i) => {
      const vs = pts.map((P) => P[i]).filter(finite);
      const lo = Math.min(...vs);
      const hi = Math.max(...vs);
      const pad = Math.max(1, 0.5 * (hi - lo));
      r[a] = [lo - pad, hi + pad];
    });
    return r;
  }

  /* =================================================================================
   * Условие, подсказки и разбор
   * ================================================================================= */
  const TX = {
    ru: {
      fn: 'Функция', start: 'старт', step: 'шаг', steps: (n) => (n === 1 ? 'один шаг' : n + (n < 5 ? ' шага' : ' шагов')),
      taskSteps: (N, T, x0, eta) => 'Сделайте ' + T + ' градиентного спуска $' + (N.one ? N.x + '_{t+1} = ' + N.x + '_t - \\eta\\,' + N.F + "'(" + N.x + '_t)' : 'P_{t+1} = P_t - \\eta\\,\\nabla ' + N.F + '(P_t)') + '$ из $' + x0 + '$ с шагом $\\eta = ' + eta + '$.',
      taskHb: (N, T, x0, eta, beta) => 'Сделайте ' + T + ' метода тяжёлого шарика $' + N.x + '_{t+1} = ' + N.x + '_t - \\eta\\,' + (N.one ? N.F + "'(" + N.x + '_t)' : '\\nabla ' + N.F + '(P_t)') + ' + \\beta\\,(' + N.x + '_t - ' + N.x + '_{t-1})$, $' + N.x + '_{-1} = ' + N.x + '_0$, из $' + x0 + '$' + (eta ? ' с $\\eta = ' + eta + '$, $\\beta = ' + beta + '$' : '') + '.',
      taskNag: (N, T, x0, eta, beta) => 'Сделайте ' + T + ' метода Нестерова: $\\tilde ' + N.x + '_t = ' + N.x + '_t + \\beta\\,(' + N.x + '_t - ' + N.x + '_{t-1})$, $' + N.x + '_{t+1} = \\tilde ' + N.x + '_t - \\eta\\,' + (N.one ? N.F + "'(\\tilde " + N.x + '_t)' : '\\nabla ' + N.F + '(\\tilde P_t)') + '$, $' + N.x + '_{-1} = ' + N.x + '_0$, из $' + x0 + '$' + (eta ? ' с $\\eta = ' + eta + '$, $\\beta = ' + beta + '$' : '') + '. (В уроке 6.3 заглянувшая вперёд точка обозначена $y_t$.)',
      theoryHb: (mu, L) => 'Параметры возьмите из теоремы 6: $\\mu = ' + mu + '$, $L = ' + L + '$, $\\rho = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$, $\\eta = \\frac{4}{(\\sqrt L + \\sqrt\\mu)^2}$, $\\beta = \\rho^2$.',
      theoryNag: (mu, L) => 'Параметры для сильно выпуклой функции: $\\mu = ' + mu + '$, $L = ' + L + '$, $\\eta = \\frac1L$, $\\beta = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$.',
      verdictQ: 'Затем ответьте, что будет со спуском дальше.',
      taskRate: (eta) => 'Функция квадратичная. Ответьте на вопросы о спуске с постоянным шагом; заданный шаг $\\eta = ' + eta + '$.',
      askCount: (d, opt) => 'Число шагов: наименьшее $t$, при котором $q^t \\le 10^{-' + d + '}$ — расстояние до минимума уменьшится в $10^{' + d + '}$ раз' + (opt ? ', при лучшем шаге $\\eta^*$.' : ', при заданном шаге.'),
      askVerdict: (x0) => 'Поведение: спуск с заданным шагом из $' + x0 + '$.',
      taskArmijo: (N, x0, a) => 'Найдите шаг поиском с возвратом в точке $' + (N.one ? N.x + '_0' : 'P') + ' = ' + x0 + '$: пробуйте $\\eta = ' + a.eta0 + '$, затем уменьшайте в $\\beta = ' + a.shrink + '$ раза, пока не выполнится условие Армихо $' + N.F + '(' + (N.one ? N.x + '_0' : 'P') + ' - \\eta g) \\le ' + N.F + '(' + (N.one ? N.x + '_0' : 'P') + ') - c\\,\\eta\\,\\|g\\|^2$, $c = ' + a.c + '$, $g = \\nabla ' + N.F + '$.',
      intro: {
        grad: 'Сначала — формула градиента: по ней считаются все шаги.',
        params: 'Посчитайте параметры метода по теории.',
        it: (N, t) => 'Из точки $' + N.pt(t) + '$ — в $' + N.pt(t + 1) + '$.',
        verdict: 'Подумайте, что делает шаг с расстоянием до минимума по каждому направлению.',
        curv: 'Гессиан квадратичной функции постоянный; $L$ — наибольшее, $\\mu$ — наименьшее его собственное значение, $\\kappa = L/\\mu$.',
        curv1: '$L$ — вторая производная (она постоянна).',
        thr: 'Порог устойчивости $\\eta_{\\max} = 2/L$, шаг с лучшей гарантией $1/L$ и лучший шаг для квадратичной функции $\\eta^* = \\frac{2}{\\mu + L}$.',
        thr1: 'Порог устойчивости $\\eta_{\\max} = 2/L$ и шаг $1/L$.',
        q: 'Множитель, на который за шаг умножается расстояние до минимума (теорема 4 урока 6.3).',
        count: '',
        ag: 'Градиент $g$ в точке, квадрат его длины и значение функции — они нужны в условии Армихо.',
        tr: (eta) => 'Проба $\\eta = ' + eta + '$: значение в пробной точке и порог.',
        acc: 'Первая проба, на которой условие выполнено, даёт шаг; сделайте его.',
      },
    },
    en: {
      fn: 'Function', start: 'start', step: 'step', steps: (n) => (n === 1 ? 'one step' : n + ' steps'),
      taskSteps: (N, T, x0, eta) => 'Make ' + T + ' of gradient descent $' + (N.one ? N.x + '_{t+1} = ' + N.x + '_t - \\eta\\,' + N.F + "'(" + N.x + '_t)' : 'P_{t+1} = P_t - \\eta\\,\\nabla ' + N.F + '(P_t)') + '$ from $' + x0 + '$ with step $\\eta = ' + eta + '$.',
      taskHb: (N, T, x0, eta, beta) => 'Make ' + T + ' of the heavy-ball method $' + N.x + '_{t+1} = ' + N.x + '_t - \\eta\\,' + (N.one ? N.F + "'(" + N.x + '_t)' : '\\nabla ' + N.F + '(P_t)') + ' + \\beta\\,(' + N.x + '_t - ' + N.x + '_{t-1})$, $' + N.x + '_{-1} = ' + N.x + '_0$, from $' + x0 + '$' + (eta ? ' with $\\eta = ' + eta + '$, $\\beta = ' + beta + '$' : '') + '.',
      taskNag: (N, T, x0, eta, beta) => 'Make ' + T + ' of Nesterov’s method: $\\tilde ' + N.x + '_t = ' + N.x + '_t + \\beta\\,(' + N.x + '_t - ' + N.x + '_{t-1})$, $' + N.x + '_{t+1} = \\tilde ' + N.x + '_t - \\eta\\,' + (N.one ? N.F + "'(\\tilde " + N.x + '_t)' : '\\nabla ' + N.F + '(\\tilde P_t)') + '$, $' + N.x + '_{-1} = ' + N.x + '_0$, from $' + x0 + '$' + (eta ? ' with $\\eta = ' + eta + '$, $\\beta = ' + beta + '$' : '') + '. (Lesson 6.3 calls the look-ahead point $y_t$.)',
      theoryHb: (mu, L) => 'Take the parameters from Theorem 6: $\\mu = ' + mu + '$, $L = ' + L + '$, $\\rho = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$, $\\eta = \\frac{4}{(\\sqrt L + \\sqrt\\mu)^2}$, $\\beta = \\rho^2$.',
      theoryNag: (mu, L) => 'Parameters for a strongly convex function: $\\mu = ' + mu + '$, $L = ' + L + '$, $\\eta = \\frac1L$, $\\beta = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$.',
      verdictQ: 'Then say what will happen to the descent next.',
      taskRate: (eta) => 'The function is quadratic. Answer the questions about descent with a constant step; the given step is $\\eta = ' + eta + '$.',
      askCount: (d, opt) => 'Number of steps: the smallest $t$ with $q^t \\le 10^{-' + d + '}$ — the distance to the minimum shrinks $10^{' + d + '}$ times' + (opt ? ', with the best step $\\eta^*$.' : ', with the given step.'),
      askVerdict: (x0) => 'Behaviour: descent with the given step from $' + x0 + '$.',
      taskArmijo: (N, x0, a) => 'Find the step by backtracking at the point $' + (N.one ? N.x + '_0' : 'P') + ' = ' + x0 + '$: try $\\eta = ' + a.eta0 + '$, then multiply it by $\\beta = ' + a.shrink + '$ until the Armijo condition $' + N.F + '(' + (N.one ? N.x + '_0' : 'P') + ' - \\eta g) \\le ' + N.F + '(' + (N.one ? N.x + '_0' : 'P') + ') - c\\,\\eta\\,\\|g\\|^2$ holds, $c = ' + a.c + '$, $g = \\nabla ' + N.F + '$.',
      intro: {
        grad: 'First, the gradient formula: every step is computed from it.',
        params: 'Compute the parameters of the method from the theory.',
        it: (N, t) => 'From the point $' + N.pt(t) + '$ to $' + N.pt(t + 1) + '$.',
        verdict: 'Think about what a step does to the distance to the minimum in each direction.',
        curv: 'The Hessian of a quadratic function is constant; $L$ is its largest eigenvalue, $\\mu$ the smallest, $\\kappa = L/\\mu$.',
        curv1: '$L$ is the second derivative (it is constant).',
        thr: 'The stability threshold $\\eta_{\\max} = 2/L$, the step with the best guarantee $1/L$ and the best step for a quadratic function $\\eta^* = \\frac{2}{\\mu + L}$.',
        thr1: 'The stability threshold $\\eta_{\\max} = 2/L$ and the step $1/L$.',
        q: 'The factor by which a step multiplies the distance to the minimum (Theorem 4 of lesson 6.3).',
        count: '',
        ag: 'The gradient $g$ at the point, its squared length and the function value — the Armijo condition needs them.',
        tr: (eta) => 'Trial $\\eta = ' + eta + '$: the value at the trial point and the threshold.',
        acc: 'The first trial that satisfies the condition gives the step; take it.',
      },
    },
    uz: {
      fn: 'Funksiya', start: 'boshlanish', step: 'qadam', steps: (n) => (n === 1 ? 'bitta qadam' : n + ' ta qadam'),
      taskSteps: (N, T, x0, eta) => '$' + x0 + '$ dan $\\eta = ' + eta + '$ qadam bilan gradiyent tushishning ' + T + 'ini bajaring: $' + (N.one ? N.x + '_{t+1} = ' + N.x + '_t - \\eta\\,' + N.F + "'(" + N.x + '_t)' : 'P_{t+1} = P_t - \\eta\\,\\nabla ' + N.F + '(P_t)') + '$.',
      taskHb: (N, T, x0, eta, beta) => '$' + x0 + '$ dan' + (eta ? ' $\\eta = ' + eta + '$, $\\beta = ' + beta + '$ bilan' : '') + ' og‘ir sharcha usulining ' + T + 'ini bajaring: $' + N.x + '_{t+1} = ' + N.x + '_t - \\eta\\,' + (N.one ? N.F + "'(" + N.x + '_t)' : '\\nabla ' + N.F + '(P_t)') + ' + \\beta\\,(' + N.x + '_t - ' + N.x + '_{t-1})$, $' + N.x + '_{-1} = ' + N.x + '_0$.',
      taskNag: (N, T, x0, eta, beta) => '$' + x0 + '$ dan' + (eta ? ' $\\eta = ' + eta + '$, $\\beta = ' + beta + '$ bilan' : '') + ' Nesterov usulining ' + T + 'ini bajaring: $\\tilde ' + N.x + '_t = ' + N.x + '_t + \\beta\\,(' + N.x + '_t - ' + N.x + '_{t-1})$, $' + N.x + '_{t+1} = \\tilde ' + N.x + '_t - \\eta\\,' + (N.one ? N.F + "'(\\tilde " + N.x + '_t)' : '\\nabla ' + N.F + '(\\tilde P_t)') + '$, $' + N.x + '_{-1} = ' + N.x + '_0$. (6.3-darsda oldinga qaralgan nuqta $y_t$ deb belgilangan.)',
      theoryHb: (mu, L) => 'Parametrlarni 6-teoremadan oling: $\\mu = ' + mu + '$, $L = ' + L + '$, $\\rho = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$, $\\eta = \\frac{4}{(\\sqrt L + \\sqrt\\mu)^2}$, $\\beta = \\rho^2$.',
      theoryNag: (mu, L) => 'Kuchli qavariq funksiya uchun parametrlar: $\\mu = ' + mu + '$, $L = ' + L + '$, $\\eta = \\frac1L$, $\\beta = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$.',
      verdictQ: 'So‘ng tushish bilan keyin nima bo‘lishini ayting.',
      taskRate: (eta) => 'Funksiya kvadratik. O‘zgarmas qadamli tushish haqidagi savollarga javob bering; berilgan qadam $\\eta = ' + eta + '$.',
      askCount: (d, opt) => 'Qadamlar soni: $q^t \\le 10^{-' + d + '}$ bo‘ladigan eng kichik $t$ — minimumgacha masofa $10^{' + d + '}$ marta kamayadi' + (opt ? ', eng yaxshi $\\eta^*$ qadamda.' : ', berilgan qadamda.'),
      askVerdict: (x0) => 'Xatti-harakat: berilgan qadam bilan $' + x0 + '$ dan tushish.',
      taskArmijo: (N, x0, a) => '$' + (N.one ? N.x + '_0' : 'P') + ' = ' + x0 + '$ nuqtada qaytish bilan izlab qadamni toping: $\\eta = ' + a.eta0 + '$ ni sinang, so‘ng Armixo sharti $' + N.F + '(' + (N.one ? N.x + '_0' : 'P') + ' - \\eta g) \\le ' + N.F + '(' + (N.one ? N.x + '_0' : 'P') + ') - c\\,\\eta\\,\\|g\\|^2$ bajarilguncha uni $\\beta = ' + a.shrink + '$ ga ko‘paytiring, $c = ' + a.c + '$, $g = \\nabla ' + N.F + '$.',
      intro: {
        grad: 'Avval — gradiyent formulasi: barcha qadamlar u bo‘yicha hisoblanadi.',
        params: 'Usul parametrlarini nazariya bo‘yicha hisoblang.',
        it: (N, t) => '$' + N.pt(t) + '$ nuqtadan $' + N.pt(t + 1) + '$ ga.',
        verdict: 'Qadam har bir yo‘nalish bo‘yicha minimumgacha masofani nima qilishini o‘ylang.',
        curv: 'Kvadratik funksiya gessiani o‘zgarmas; $L$ — uning eng katta, $\\mu$ — eng kichik xos qiymati, $\\kappa = L/\\mu$.',
        curv1: '$L$ — ikkinchi hosila (u o‘zgarmas).',
        thr: 'Turg‘unlik chegarasi $\\eta_{\\max} = 2/L$, kafolati eng yaxshi qadam $1/L$ va kvadratik funksiya uchun eng yaxshi qadam $\\eta^* = \\frac{2}{\\mu + L}$.',
        thr1: 'Turg‘unlik chegarasi $\\eta_{\\max} = 2/L$ va $1/L$ qadam.',
        q: 'Bir qadamda minimumgacha masofa ko‘paytiriladigan son (6.3-darsning 4-teoremasi).',
        count: '',
        ag: 'Nuqtadagi $g$ gradiyent, uzunligining kvadrati va funksiya qiymati — ular Armixo shartida kerak.',
        tr: (eta) => '$\\eta = ' + eta + '$ sinovi: sinov nuqtasidagi qiymat va chegara.',
        acc: 'Shart bajarilgan birinchi sinov qadamni beradi; uni qo‘ying.',
      },
    },
  };
  const TXL = (lang) => TX[lang] || TX.ru;

  /** Условие задачи: {formula (TeX), task (текст с $…$), extra: [строки]}. */
  function statement(p, lang = 'ru') {
    const X = TXL(lang);
    const D = data(p);
    const N = names(p);
    const formula = N.F + '(' + N.a.join(', ') + ') = ' + D.F.tex(lang);
    const x0 = (N.one ? N.x + '_0 = ' : 'P_0 = ') + ptex(p.x0, lang);
    const extra = [];
    let task = '';
    if (p.kind === 'steps') {
      task = X.taskSteps(N, X.steps(p.T), x0, ntex(p.eta, lang));
      if (p.verdict) extra.push(X.verdictQ);
    } else if (p.kind === 'momentum') {
      const th = p.theory && D.th;
      const f = p.method === 'nag' ? X.taskNag : X.taskHb;
      task = f(N, X.steps(p.T), x0, th ? '' : ntex(p.eta, lang), th ? '' : ntex(p.beta, lang));
      if (th) extra.push((p.method === 'nag' ? X.theoryNag : X.theoryHb)(ntex(D.quad.mu, lang), ntex(D.quad.L, lang)));
    } else if (p.kind === 'rate') {
      task = X.taskRate(ntex(p.eta, lang));
      if (p.ask.includes('count')) extra.push(X.askCount(p.digits || 3, !(p.countFor === 'eta' || D.n === 1)));
      if (p.ask.includes('verdict')) extra.push(X.askVerdict(x0));
    } else if (p.kind === 'armijo') {
      const a = p.armijo;
      task = X.taskArmijo(N, ptex(p.x0, lang), { eta0: ntex(a.eta0, lang), shrink: ntex(a.shrink, lang), c: ntex(a.c, lang) });
    }
    return { formula, task, extra };
  }

  /** Вводный текст шага (что найти). */
  function stepIntro(p, step, lang = 'ru') {
    const X = TXL(lang).intro;
    const N = names(p);
    const D = data(p);
    if (step.key === 'grad') return X.grad;
    if (step.key === 'params') return X.params;
    if (/^it/.test(step.key)) return X.it(N, step.t);
    if (step.key === 'verdict') return X.verdict;
    if (step.key === 'curv') return D.n === 1 ? X.curv1 : X.curv;
    if (step.key === 'thr') return D.n === 1 ? X.thr1 : X.thr;
    if (step.key === 'q') return X.q;
    if (step.key === 'count') return TXL(lang).askCount(p.digits || 3, !(p.countFor === 'eta' || D.n === 1));
    if (step.key === 'ag') return X.ag;
    if (/^tr/.test(step.key)) return X.tr(ntex(D.arm.trials[step.k].eta, lang));
    if (step.key === 'acc') return X.acc;
    return '';
  }

  /* ------------------------------- подсказки ------------------------------- */
  const HINT = {
    ru: {
      grad1: (N) => (N.one ? 'Производная суммы — сумма производных; $(x^n)\' = n x^{n-1}$, константа даёт 0.' : 'Частная производная по переменной: остальные переменные — как числа.'),
      grad2: (N, vals) => 'Проверьте формулу в старте: должно получиться $' + vals + '$.',
      it1: (N, m, t) => (m === 'nag' ? 'Сначала заглянувшая вперёд точка $\\tilde ' + N.x + '_' + t + ' = ' + N.x + '_' + t + ' + \\beta(' + N.x + '_' + t + ' - ' + N.x + '_{' + (t - 1) + '})$, потом градиент в ней и шаг из неё.' : m === 'hb' ? 'Градиент в $' + N.pt(t) + '$, затем $' + N.x + '_{' + (t + 1) + '} = ' + N.x + '_' + t + ' - \\eta' + (N.one ? '\\,' + N.F + "'" : '\\nabla ' + N.F) + ' + \\beta(' + N.x + '_' + t + ' - ' + N.x + '_{' + (t - 1) + '})$.' : (N.one ? 'Производная в $' : 'Градиент в $') + N.pt(t) + '$, сдвиг $-\\eta' + (N.one ? '\\,' + N.F + "'" : '\\nabla ' + N.F) + '$, новая точка — текущая плюс сдвиг; затем значение функции в ней.'),
      verdict1: 'Для квадратичной функции по каждому собственному направлению шаг умножает отклонение на $1 - \\eta\\lambda$.',
      verdict2: (s) => 'Множители этой задачи: $' + s + '$.',
      verdict2n: 'Посмотрите на ваши шаги: как меняется знак $' + 'x_t - x^*' + '$ и размах?',
      curv1: 'Для $a x^2$ вторая производная $2a$; у суммы квадратов по разным переменным собственные значения — вторые производные по каждой.',
      curv2: (s) => 'Гессиан: $' + s + '$.',
      thr1: 'Шаг $1/L$ — лучшая гарантия убывания (теорема 1), $2/L$ — порог (теорема 4), $\\frac{2}{\\mu + L}$ — лучший постоянный шаг на квадратичной функции.',
      thr2: (L, mu) => '$L = ' + L + '$' + (mu ? ', $\\mu = ' + mu + '$' : '') + '.',
      q1: '$q(\\eta) = \\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)$, а при лучшем шаге $q = \\frac{\\kappa - 1}{\\kappa + 1}$.',
      count1: 'Нужно $q^t \\le 10^{-d}$: $t \\ge \\frac{d\\,\\ln 10}{\\ln(1/q)}$; округлите вверх.',
      params1: (nag) => (nag ? '$\\eta = 1/L$, $\\beta = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$, где $\\kappa = L/\\mu$.' : '$\\kappa = L/\\mu$, $\\rho = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$, $\\eta = \\frac{4}{(\\sqrt L + \\sqrt\\mu)^2}$, $\\beta = \\rho^2$.'),
      params2: (k) => '$\\kappa = ' + k + '$.',
      ag1: 'Подставьте точку в формулу градиента; $\\|g\\|^2$ — сумма квадратов координат.',
      tr1: 'Пробная точка $P - \\eta g$; порог $f(P) - c\\,\\eta\\,\\|g\\|^2$. Условие выполнено, если значение не больше порога.',
      tr2: (s) => 'Пробная точка: $' + s + '$.',
      acc1: 'Шаг — $\\eta$ первой удачной пробы; новая точка — $P - \\eta g$.',
    },
    en: {
      grad1: (N) => (N.one ? 'The derivative of a sum is the sum of derivatives; $(x^n)\' = n x^{n-1}$, a constant gives 0.' : 'A partial derivative treats the other variables as numbers.'),
      grad2: (N, vals) => 'Check the formula at the start: you should get $' + vals + '$.',
      it1: (N, m, t) => (m === 'nag' ? 'First the look-ahead point $\\tilde ' + N.x + '_' + t + ' = ' + N.x + '_' + t + ' + \\beta(' + N.x + '_' + t + ' - ' + N.x + '_{' + (t - 1) + '})$, then the gradient there and the step from there.' : m === 'hb' ? 'The gradient at $' + N.pt(t) + '$, then $' + N.x + '_{' + (t + 1) + '} = ' + N.x + '_' + t + ' - \\eta' + (N.one ? '\\,' + N.F + "'" : '\\nabla ' + N.F) + ' + \\beta(' + N.x + '_' + t + ' - ' + N.x + '_{' + (t - 1) + '})$.' : (N.one ? 'The derivative at $' : 'The gradient at $') + N.pt(t) + '$, the shift $-\\eta' + (N.one ? '\\,' + N.F + "'" : '\\nabla ' + N.F) + '$, the new point is the current one plus the shift; then the function value there.'),
      verdict1: 'For a quadratic function, along each eigen-direction a step multiplies the deviation by $1 - \\eta\\lambda$.',
      verdict2: (s) => 'The factors of this problem: $' + s + '$.',
      verdict2n: 'Look at your steps: how do the sign of $x_t - x^*$ and the swing change?',
      curv1: 'For $a x^2$ the second derivative is $2a$; for a sum of squares in different variables the eigenvalues are the second derivatives in each variable.',
      curv2: (s) => 'The Hessian: $' + s + '$.',
      thr1: 'The step $1/L$ has the best decrease guarantee (Theorem 1), $2/L$ is the threshold (Theorem 4), $\\frac{2}{\\mu + L}$ is the best constant step on a quadratic function.',
      thr2: (L, mu) => '$L = ' + L + '$' + (mu ? ', $\\mu = ' + mu + '$' : '') + '.',
      q1: '$q(\\eta) = \\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)$, and with the best step $q = \\frac{\\kappa - 1}{\\kappa + 1}$.',
      count1: 'You need $q^t \\le 10^{-d}$: $t \\ge \\frac{d\\,\\ln 10}{\\ln(1/q)}$; round up.',
      params1: (nag) => (nag ? '$\\eta = 1/L$, $\\beta = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$, where $\\kappa = L/\\mu$.' : '$\\kappa = L/\\mu$, $\\rho = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$, $\\eta = \\frac{4}{(\\sqrt L + \\sqrt\\mu)^2}$, $\\beta = \\rho^2$.'),
      params2: (k) => '$\\kappa = ' + k + '$.',
      ag1: 'Substitute the point into the gradient formula; $\\|g\\|^2$ is the sum of squared coordinates.',
      tr1: 'The trial point is $P - \\eta g$; the threshold is $f(P) - c\\,\\eta\\,\\|g\\|^2$. The condition holds if the value is not above the threshold.',
      tr2: (s) => 'The trial point: $' + s + '$.',
      acc1: 'The step is the $\\eta$ of the first successful trial; the new point is $P - \\eta g$.',
    },
    uz: {
      grad1: (N) => (N.one ? 'Yig‘indining hosilasi — hosilalar yig‘indisi; $(x^n)\' = n x^{n-1}$, o‘zgarmas 0 beradi.' : 'Xususiy hosilada qolgan o‘zgaruvchilar son deb qaraladi.'),
      grad2: (N, vals) => 'Formulani boshlang‘ich nuqtada tekshiring: $' + vals + '$ chiqishi kerak.',
      it1: (N, m, t) => (m === 'nag' ? 'Avval oldinga qaralgan nuqta $\\tilde ' + N.x + '_' + t + ' = ' + N.x + '_' + t + ' + \\beta(' + N.x + '_' + t + ' - ' + N.x + '_{' + (t - 1) + '})$, so‘ng undagi gradiyent va undan qadam.' : m === 'hb' ? '$' + N.pt(t) + '$ dagi gradiyent, so‘ng $' + N.x + '_{' + (t + 1) + '} = ' + N.x + '_' + t + ' - \\eta' + (N.one ? '\\,' + N.F + "'" : '\\nabla ' + N.F) + ' + \\beta(' + N.x + '_' + t + ' - ' + N.x + '_{' + (t - 1) + '})$.' : '$' + N.pt(t) + '$ dagi gradiyent, $-\\eta' + (N.one ? '\\,' + N.F + "'" : '\\nabla ' + N.F) + '$ siljish, yangi nuqta — joriy nuqta plyus siljish; so‘ng undagi funksiya qiymati.'),
      verdict1: 'Kvadratik funksiyada har bir xos yo‘nalish bo‘yicha qadam og‘ishni $1 - \\eta\\lambda$ ga ko‘paytiradi.',
      verdict2: (s) => 'Bu masalaning ko‘paytuvchilari: $' + s + '$.',
      verdict2n: 'Qadamlaringizga qarang: $x_t - x^*$ ishorasi va tebranish qanday o‘zgaryapti?',
      curv1: '$a x^2$ uchun ikkinchi hosila $2a$; turli o‘zgaruvchilar kvadratlari yig‘indisida xos qiymatlar — har bir o‘zgaruvchi bo‘yicha ikkinchi hosilalar.',
      curv2: (s) => 'Gessian: $' + s + '$.',
      thr1: '$1/L$ qadam — kamayishning eng yaxshi kafolati (1-teorema), $2/L$ — chegara (4-teorema), $\\frac{2}{\\mu + L}$ — kvadratik funksiyadagi eng yaxshi o‘zgarmas qadam.',
      thr2: (L, mu) => '$L = ' + L + '$' + (mu ? ', $\\mu = ' + mu + '$' : '') + '.',
      q1: '$q(\\eta) = \\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)$, eng yaxshi qadamda esa $q = \\frac{\\kappa - 1}{\\kappa + 1}$.',
      count1: '$q^t \\le 10^{-d}$ kerak: $t \\ge \\frac{d\\,\\ln 10}{\\ln(1/q)}$; yuqoriga yaxlitlang.',
      params1: (nag) => (nag ? '$\\eta = 1/L$, $\\beta = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$, bu yerda $\\kappa = L/\\mu$.' : '$\\kappa = L/\\mu$, $\\rho = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$, $\\eta = \\frac{4}{(\\sqrt L + \\sqrt\\mu)^2}$, $\\beta = \\rho^2$.'),
      params2: (k) => '$\\kappa = ' + k + '$.',
      ag1: 'Nuqtani gradiyent formulasiga qo‘ying; $\\|g\\|^2$ — koordinatalar kvadratlari yig‘indisi.',
      tr1: 'Sinov nuqtasi $P - \\eta g$; chegara $f(P) - c\\,\\eta\\,\\|g\\|^2$. Qiymat chegaradan katta bo‘lmasa, shart bajariladi.',
      tr2: (s) => 'Sinov nuqtasi: $' + s + '$.',
      acc1: 'Qadam — birinchi muvaffaqiyatli sinovning $\\eta$ si; yangi nuqta — $P - \\eta g$.',
    },
  };
  /** Матрица в TeX. */
  const mtex = (H, lang) => (H.length === 1 ? ntex(H[0][0], lang) : '\\begin{pmatrix}' + H.map((r) => r.map((v) => ntex(v, lang)).join(' & ')).join(' \\\\ ') + '\\end{pmatrix}');

  /** Подсказки шага: две ступени (Markdown с $…$). */
  function hints(p, stepKey, lang = 'ru') {
    const Hh = HINT[lang] || HINT.ru;
    const D = data(p);
    const N = names(p);
    const step = plan(p, 'guided', lang).find((s) => s.key === stepKey);
    if (!step) return [];
    const k = stepKey;
    if (k === 'grad') return [Hh.grad1(N), Hh.grad2(N, (N.one ? N.F + "'(" + N.x + '_0)' : '\\nabla ' + N.F + '(P_0)') + ' = ' + ptex(D.F.g(p.x0), lang))];
    const H2 = HINT2[lang] || HINT2.ru;
    if (/^it/.test(k)) {
      const t = step.t;
      const R = D.run;
      const o = {
        one: N.one, F: N.F, pt: N.pt(t), ptn: N.pt(t + 1), ptp: N.pt(t - 1), tl: N.tl(t),
        xt: ptex(R.X[t], lang), xp: ptex(t > 0 ? R.X[t - 1] : R.X[0], lang),
        eta: ntex(D.eta, lang), beta: ntex(D.beta || 0, lang),
        gf: gfTex(p, lang), gsym: N.one ? N.F + "'" : '\\nabla ' + N.F,
      };
      return [Hh.it1(N, D.method, t), D.method === 'nag' ? H2.itNag(o) : D.method === 'hb' ? H2.itHb(o) : H2.itGd(o)];
    }
    if (k === 'verdict') {
      const v1 = N.one ? H2.verdict1one : Hh.verdict1;
      if (D.quad) {
        const facs = D.quad.lams.map((l) => '1 - ' + pn(D.eta, lang) + '\\cdot ' + ntex(l, lang) + ' = ' + ntex(1 - D.eta * l, lang));
        return [v1, D.method === 'gd' ? Hh.verdict2(facs.join(',\\quad ')) : Hh.verdict2n];
      }
      return [v1, Hh.verdict2n];
    }
    if (k === 'curv') return [Hh.curv1, Hh.curv2(mtex(D.quad.H, lang))];
    if (k === 'thr') return [Hh.thr1, Hh.thr2(ntex(D.r.L, lang), D.n > 1 ? ntex(D.r.mu, lang) : '')];
    if (k === 'q') return [Hh.q1, H2.q({ one: D.n === 1, eta: pn(p.eta, lang), mu: pn(D.r.mu, lang), L: pn(D.r.L, lang), kappa: exact0(D.r.kappa, lang) })];
    if (k === 'count') return [Hh.count1, H2.count({ d: String(p.digits || 3), q: exact0(D.countQ, lang) })];
    if (k === 'params') return [Hh.params1(p.method === 'nag'), Hh.params2(ntex(D.th.kappa, lang))];
    if (k === 'ag') return [Hh.ag1, H2.ag({ P: (N.one ? N.a[0] + '_0' : 'P') + ' = ' + ptex(p.x0, lang), gf: gfTex(p, lang) })];
    if (/^tr/.test(k)) {
      const tr = D.arm.trials[step.k];
      return [Hh.tr1, Hh.tr2(ptex(tr.P, lang))];
    }
    if (k === 'acc') return [Hh.acc1, H2.acc({ k: String(D.arm.trials.findIndex((tr) => tr.ok) + 1), g: ptex(D.arm.g, lang) })];
    return [];
  }

  /* ------------------------- что проверить, если неверно ------------------------- */
  /**
   * Подсказка «что проверить» по роли поля: не выдаёт ответ, а указывает, откуда берётся число.
   * Ключ — роль поля; функция получает {one, m (метод), free}.
   */
  const NUDGE = {
    ru: {
      g: (o) => (o.m === 'nag' ? 'Градиент берётся в заглянувшей вперёд точке (первое поле шага), а не в текущей.' : o.one ? 'Подставьте текущую точку в формулу производной $f\'$.' : 'Подставьте координаты текущей точки в частную производную по этой переменной.'),
      s: () => 'Сдвиг — это градиент из этого шага, умноженный на $-\\eta$.',
      v: () => 'Инерция — это $\\beta$, умноженное на разность текущей и прошлой точек (новое минус старое).',
      y: () => 'Заглянувшая вперёд точка: текущая плюс $\\beta\\cdot$(текущая − прошлая).',
      x: (o) => (o.free ? (o.m === 'hb' ? 'Посчитайте градиент в текущей точке, умножьте на $-\\eta$, прибавьте к точке и добавьте инерцию $\\beta(x_t - x_{t-1})$.' : o.m === 'nag' ? 'Сначала точка $\\tilde x_t = x_t + \\beta(x_t - x_{t-1})$, затем шаг из неё по градиенту в ней.' : 'Посчитайте градиент в текущей точке, умножьте на $\\eta$ и вычтите из точки.') : o.m === 'hb' ? 'Новая точка — текущая плюс $-\\eta\\cdot$градиент плюс инерция из этого шага.' : o.m === 'nag' ? 'Новая точка — заглянувшая вперёд точка минус $\\eta\\cdot$градиент в ней.' : 'Новая точка — текущая точка плюс сдвиг из этого шага.'),
      f: () => 'Подставьте новую точку в саму функцию $f$, а не в производную.',
      rho: () => '$\\rho = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$, где $\\kappa = L/\\mu$.',
      peta: () => 'Возьмите формулу шага из условия и подставьте $L$ и $\\mu$.',
      pbeta: () => 'Возьмите формулу $\\beta$ из условия и подставьте $\\kappa$.',
      L: (o) => (o.one ? '$L$ — вторая производная квадратичной функции: у $a x^2$ она равна $2a$.' : '$L$ — наибольшая кривизна: наибольшее собственное значение гессиана.'),
      mu: () => '$\\mu$ — наименьшая кривизна: наименьшее собственное значение гессиана.',
      kappa: () => '$\\kappa = L/\\mu$ — большее делить на меньшее.',
      etaMax: () => 'Порог — такой $\\eta$, при котором $|1 - \\eta L| = 1$: дальше спуск расходится.',
      eta1: () => 'Шаг с лучшей гарантией убывания из теоремы 1 урока 6.3.',
      etaOpt: () => 'Лучший постоянный шаг уравнивает $|1 - \\eta\\mu|$ и $|1 - \\eta L|$.',
      q: () => '$q(\\eta) = \\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)$ при $\\eta$ из условия.',
      qOpt: () => 'При лучшем шаге $q = \\frac{\\kappa - 1}{\\kappa + 1}$.',
      count: () => 'Нужно наименьшее целое $t$, при котором $q^t \\le 10^{-d}$.',
      ag: () => 'Подставьте точку $P$ в формулу производной.',
      g2: () => 'Квадрат длины градиента — сумма квадратов его координат.',
      f0: () => 'Значение функции в исходной точке $P$.',
      fa: () => 'Пробная точка — $P - \\eta g$; подставьте её в $f$.',
      th: () => 'Порог — $f(P) - c\\,\\eta\\,\\|g\\|^2$ при $\\eta$ этой пробы.',
      aeta: () => 'Шаг — $\\eta$ первой пробы, на которой условие выполнилось.',
      ax: () => 'Новая точка — $P - \\eta g$ с принятым $\\eta$.',
      af: () => 'Подставьте новую точку в $f$.',
    },
    en: {
      g: (o) => (o.m === 'nag' ? 'The gradient is taken at the look-ahead point (the first field of the step), not at the current one.' : o.one ? 'Substitute the current point into the derivative formula $f\'$.' : 'Substitute the coordinates of the current point into the partial derivative with respect to this variable.'),
      s: () => 'The shift is the gradient of this step multiplied by $-\\eta$.',
      v: () => 'The momentum is $\\beta$ times the difference of the current and the previous points (new minus old).',
      y: () => 'The look-ahead point: the current one plus $\\beta\\cdot$(current − previous).',
      x: (o) => (o.free ? (o.m === 'hb' ? 'Compute the gradient at the current point, multiply by $-\\eta$, add it to the point and add the momentum $\\beta(x_t - x_{t-1})$.' : o.m === 'nag' ? 'First the point $\\tilde x_t = x_t + \\beta(x_t - x_{t-1})$, then a gradient step from it with the gradient there.' : 'Compute the gradient at the current point, multiply by $\\eta$ and subtract from the point.') : o.m === 'hb' ? 'The new point is the current one plus $-\\eta\\cdot$gradient plus the momentum of this step.' : o.m === 'nag' ? 'The new point is the look-ahead point minus $\\eta\\cdot$the gradient there.' : 'The new point is the current point plus the shift of this step.'),
      f: () => 'Substitute the new point into the function $f$ itself, not into the derivative.',
      rho: () => '$\\rho = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$, where $\\kappa = L/\\mu$.',
      peta: () => 'Take the step formula from the statement and substitute $L$ and $\\mu$.',
      pbeta: () => 'Take the formula for $\\beta$ from the statement and substitute $\\kappa$.',
      L: (o) => (o.one ? '$L$ is the second derivative of the quadratic function: for $a x^2$ it equals $2a$.' : '$L$ is the largest curvature: the largest eigenvalue of the Hessian.'),
      mu: () => '$\\mu$ is the smallest curvature: the smallest eigenvalue of the Hessian.',
      kappa: () => '$\\kappa = L/\\mu$ — the larger divided by the smaller.',
      etaMax: () => 'The threshold is the $\\eta$ with $|1 - \\eta L| = 1$: beyond it descent diverges.',
      eta1: () => 'The step with the best decrease guarantee from Theorem 1 of lesson 6.3.',
      etaOpt: () => 'The best constant step equalises $|1 - \\eta\\mu|$ and $|1 - \\eta L|$.',
      q: () => '$q(\\eta) = \\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)$ with $\\eta$ from the statement.',
      qOpt: () => 'At the best step $q = \\frac{\\kappa - 1}{\\kappa + 1}$.',
      count: () => 'You need the smallest integer $t$ with $q^t \\le 10^{-d}$.',
      ag: () => 'Substitute the point $P$ into the derivative formula.',
      g2: () => 'The squared length of the gradient is the sum of the squares of its coordinates.',
      f0: () => 'The value of the function at the initial point $P$.',
      fa: () => 'The trial point is $P - \\eta g$; substitute it into $f$.',
      th: () => 'The threshold is $f(P) - c\\,\\eta\\,\\|g\\|^2$ with this trial’s $\\eta$.',
      aeta: () => 'The step is the $\\eta$ of the first trial where the condition held.',
      ax: () => 'The new point is $P - \\eta g$ with the accepted $\\eta$.',
      af: () => 'Substitute the new point into $f$.',
    },
    uz: {
      g: (o) => (o.m === 'nag' ? 'Gradiyent joriy nuqtada emas, oldinga qaralgan nuqtada (qadamning birinchi maydoni) olinadi.' : o.one ? 'Joriy nuqtani $f\'$ hosila formulasiga qo‘ying.' : 'Joriy nuqta koordinatalarini shu o‘zgaruvchi bo‘yicha xususiy hosilaga qo‘ying.'),
      s: () => 'Siljish — shu qadamdagi gradiyentning $-\\eta$ ga ko‘paytmasi.',
      v: () => 'Inersiya — $\\beta$ ning joriy va oldingi nuqtalar ayirmasiga (yangi minus eski) ko‘paytmasi.',
      y: () => 'Oldinga qaralgan nuqta: joriy nuqta plyus $\\beta\\cdot$(joriy − oldingi).',
      x: (o) => (o.free ? (o.m === 'hb' ? 'Joriy nuqtada gradiyentni hisoblang, $-\\eta$ ga ko‘paytirib nuqtaga qo‘shing va $\\beta(x_t - x_{t-1})$ inersiyani qo‘shing.' : o.m === 'nag' ? 'Avval $\\tilde x_t = x_t + \\beta(x_t - x_{t-1})$ nuqta, keyin undan o‘sha yerdagi gradiyent bo‘yicha qadam.' : 'Joriy nuqtada gradiyentni hisoblang, $\\eta$ ga ko‘paytiring va nuqtadan ayiring.') : o.m === 'hb' ? 'Yangi nuqta — joriy nuqta plyus $-\\eta\\cdot$gradiyent plyus shu qadamdagi inersiya.' : o.m === 'nag' ? 'Yangi nuqta — oldinga qaralgan nuqta minus undagi $\\eta\\cdot$gradiyent.' : 'Yangi nuqta — joriy nuqta plyus shu qadamdagi siljish.'),
      f: () => 'Yangi nuqtani hosilaga emas, $f$ funksiyaning o‘ziga qo‘ying.',
      rho: () => '$\\rho = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1}$, bunda $\\kappa = L/\\mu$.',
      peta: () => 'Shartdagi qadam formulasini oling va $L$ hamda $\\mu$ ni qo‘ying.',
      pbeta: () => 'Shartdagi $\\beta$ formulasini oling va $\\kappa$ ni qo‘ying.',
      L: (o) => (o.one ? '$L$ — kvadratik funksiyaning ikkinchi hosilasi: $a x^2$ da u $2a$ ga teng.' : '$L$ — eng katta egrilik: gessianning eng katta xos qiymati.'),
      mu: () => '$\\mu$ — eng kichik egrilik: gessianning eng kichik xos qiymati.',
      kappa: () => '$\\kappa = L/\\mu$ — kattasini kichigiga bo‘ling.',
      etaMax: () => 'Chegara — $|1 - \\eta L| = 1$ bo‘ladigan $\\eta$: undan keyin tushish uzoqlashadi.',
      eta1: () => '6.3-darsning 1-teoremasidagi kamayishning eng yaxshi kafolatini beruvchi qadam.',
      etaOpt: () => 'Eng yaxshi o‘zgarmas qadam $|1 - \\eta\\mu|$ va $|1 - \\eta L|$ ni tenglashtiradi.',
      q: () => 'Shartdagi $\\eta$ da $q(\\eta) = \\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)$.',
      qOpt: () => 'Eng yaxshi qadamda $q = \\frac{\\kappa - 1}{\\kappa + 1}$.',
      count: () => '$q^t \\le 10^{-d}$ bo‘ladigan eng kichik butun $t$ kerak.',
      ag: () => '$P$ nuqtani hosila formulasiga qo‘ying.',
      g2: () => 'Gradiyent uzunligining kvadrati — koordinatalari kvadratlarining yig‘indisi.',
      f0: () => 'Funksiyaning boshlang‘ich $P$ nuqtadagi qiymati.',
      fa: () => 'Sinov nuqtasi — $P - \\eta g$; uni $f$ ga qo‘ying.',
      th: () => 'Chegara — shu sinovdagi $\\eta$ bilan $f(P) - c\\,\\eta\\,\\|g\\|^2$.',
      aeta: () => 'Qadam — shart bajarilgan birinchi sinovdagi $\\eta$.',
      ax: () => 'Yangi nuqta — qabul qilingan $\\eta$ bilan $P - \\eta g$.',
      af: () => 'Yangi nuqtani $f$ ga qo‘ying.',
    },
  };
  /** «Что проверить» для поля f (пустая строка — подсказки нет). */
  function nudge(p, f, mode, lang = 'ru') {
    const Nd = NUDGE[lang] || NUDGE.ru;
    const fn = Nd[f.role];
    if (!fn) return '';
    const D = data(p);
    return fn({ one: names(p).one, m: D && D.method, free: mode === 'free' });
  }

  /* ------------------------- подсказки: вычисление с числами ------------------------- */
  /** Вторая подсказка: та же работа, но с числами этой задачи — без результата. */
  const HINT2 = {
    ru: {
      itGd: (o) => 'Текущая точка $' + o.pt + ' = ' + o.xt + '$. Подставьте её в $' + o.gf + '$, затем $' + o.ptn + ' = ' + o.pt + ' - ' + o.eta + '\\cdot ' + o.gsym + '(' + o.pt + ')$' + (o.one ? '' : ' по каждой координате') + ' и найдите $' + o.F + '(' + o.ptn + ')$.',
      itHb: (o) => 'Текущая точка $' + o.pt + ' = ' + o.xt + '$, прошлая $' + o.ptp + ' = ' + o.xp + '$. Градиент в $' + o.pt + '$ — по $' + o.gf + '$; затем $' + o.ptn + ' = ' + o.pt + ' - ' + o.eta + '\\cdot ' + o.gsym + '(' + o.pt + ') + ' + o.beta + '\\,(' + o.pt + ' - ' + o.ptp + ')$.',
      itNag: (o) => 'Сначала $' + o.tl + ' = ' + o.xt + ' + ' + o.beta + '\\cdot(' + o.xt + ' - ' + o.xp + ')$, затем градиент в ней по $' + o.gf + '$ и $' + o.ptn + ' = ' + o.tl + ' - ' + o.eta + '\\cdot ' + o.gsym + '(' + o.tl + ')$.',
      verdict1one: 'Для квадратичной функции каждый шаг умножает расстояние до минимума $x_t - x^*$ на одно и то же число $1 - \\eta f\'\'$.',
      q: (o) => (o.one ? '$q = |1 - ' + o.eta + '\\cdot ' + o.L + '|$.' : 'Сравните $|1 - ' + o.eta + '\\cdot ' + o.mu + '|$ и $|1 - ' + o.eta + '\\cdot ' + o.L + '|$: $q$ — большее. При $\\eta^*$ — $\\frac{\\kappa - 1}{\\kappa + 1}$ с $\\kappa = ' + o.kappa + '$.'),
      count: (o) => 'Посчитайте $\\frac{' + o.d + '\\,\\ln 10}{\\ln(1/' + o.q + ')}$ и округлите вверх.',
      ag: (o) => 'Подставьте $' + o.P + '$ в $' + o.gf + '$.',
      acc: (o) => 'Первая проба с ответом «да» — проба ' + o.k + '. Новая точка — $P - \\eta\\,g$ при $g = ' + o.g + '$.',
    },
    en: {
      itGd: (o) => 'The current point is $' + o.pt + ' = ' + o.xt + '$. Substitute it into $' + o.gf + '$, then $' + o.ptn + ' = ' + o.pt + ' - ' + o.eta + '\\cdot ' + o.gsym + '(' + o.pt + ')$' + (o.one ? '' : ' coordinate by coordinate') + ', and find $' + o.F + '(' + o.ptn + ')$.',
      itHb: (o) => 'The current point is $' + o.pt + ' = ' + o.xt + '$, the previous one $' + o.ptp + ' = ' + o.xp + '$. The gradient at $' + o.pt + '$ — by $' + o.gf + '$; then $' + o.ptn + ' = ' + o.pt + ' - ' + o.eta + '\\cdot ' + o.gsym + '(' + o.pt + ') + ' + o.beta + '\\,(' + o.pt + ' - ' + o.ptp + ')$.',
      itNag: (o) => 'First $' + o.tl + ' = ' + o.xt + ' + ' + o.beta + '\\cdot(' + o.xt + ' - ' + o.xp + ')$, then the gradient there by $' + o.gf + '$ and $' + o.ptn + ' = ' + o.tl + ' - ' + o.eta + '\\cdot ' + o.gsym + '(' + o.tl + ')$.',
      verdict1one: 'For a quadratic function every step multiplies the distance to the minimum $x_t - x^*$ by the same number $1 - \\eta f\'\'$.',
      q: (o) => (o.one ? '$q = |1 - ' + o.eta + '\\cdot ' + o.L + '|$.' : 'Compare $|1 - ' + o.eta + '\\cdot ' + o.mu + '|$ and $|1 - ' + o.eta + '\\cdot ' + o.L + '|$: $q$ is the larger one. At $\\eta^*$ it is $\\frac{\\kappa - 1}{\\kappa + 1}$ with $\\kappa = ' + o.kappa + '$.'),
      count: (o) => 'Compute $\\frac{' + o.d + '\\,\\ln 10}{\\ln(1/' + o.q + ')}$ and round up.',
      ag: (o) => 'Substitute $' + o.P + '$ into $' + o.gf + '$.',
      acc: (o) => 'The first trial with “yes” is trial ' + o.k + '. The new point is $P - \\eta\\,g$ with $g = ' + o.g + '$.',
    },
    uz: {
      itGd: (o) => 'Joriy nuqta $' + o.pt + ' = ' + o.xt + '$. Uni $' + o.gf + '$ ga qo‘ying, keyin $' + o.ptn + ' = ' + o.pt + ' - ' + o.eta + '\\cdot ' + o.gsym + '(' + o.pt + ')$' + (o.one ? '' : ' har bir koordinata bo‘yicha') + ' va $' + o.F + '(' + o.ptn + ')$ ni toping.',
      itHb: (o) => 'Joriy nuqta $' + o.pt + ' = ' + o.xt + '$, oldingisi $' + o.ptp + ' = ' + o.xp + '$. $' + o.pt + '$ dagi gradiyent — $' + o.gf + '$ bo‘yicha; keyin $' + o.ptn + ' = ' + o.pt + ' - ' + o.eta + '\\cdot ' + o.gsym + '(' + o.pt + ') + ' + o.beta + '\\,(' + o.pt + ' - ' + o.ptp + ')$.',
      itNag: (o) => 'Avval $' + o.tl + ' = ' + o.xt + ' + ' + o.beta + '\\cdot(' + o.xt + ' - ' + o.xp + ')$, keyin undagi gradiyent $' + o.gf + '$ bo‘yicha va $' + o.ptn + ' = ' + o.tl + ' - ' + o.eta + '\\cdot ' + o.gsym + '(' + o.tl + ')$.',
      verdict1one: 'Kvadratik funksiyada har bir qadam minimumgacha masofa $x_t - x^*$ ni bir xil $1 - \\eta f\'\'$ soniga ko‘paytiradi.',
      q: (o) => (o.one ? '$q = |1 - ' + o.eta + '\\cdot ' + o.L + '|$.' : '$|1 - ' + o.eta + '\\cdot ' + o.mu + '|$ va $|1 - ' + o.eta + '\\cdot ' + o.L + '|$ ni solishtiring: $q$ — kattasi. $\\eta^*$ da $\\kappa = ' + o.kappa + '$ bilan $\\frac{\\kappa - 1}{\\kappa + 1}$.'),
      count: (o) => '$\\frac{' + o.d + '\\,\\ln 10}{\\ln(1/' + o.q + ')}$ ni hisoblang va yuqoriga yaxlitlang.',
      ag: (o) => '$' + o.P + '$ ni $' + o.gf + '$ ga qo‘ying.',
      acc: (o) => '«Ha» javobli birinchi sinov — ' + o.k + '-sinov. Yangi nuqta — $g = ' + o.g + '$ da $P - \\eta\\,g$.',
    },
  };
  /** Точная запись без приближения: «\\frac{12}{13}», а не «\\frac{12}{13} \\approx 0,92308». */
  const exact0 = (x, lang) => exactTex(x, lang).split(' \\approx ')[0];
  /** Формулы производных задачи одной строкой TeX: f'(x) = … или ∂f/∂x = …, ∂f/∂y = … */
  function gfTex(p, lang) {
    const D = data(p);
    const N = names(p);
    return N.a.map((v, i) => (N.one ? N.F + "'(" + v + ')' : '\\frac{\\partial ' + N.F + '}{\\partial ' + v + '}') + ' = ' + D.F.gtex(lang, i)).join(',\\ ');
  }

  /* ------------------------- смысл шага ------------------------- */
  const MEAN = {
    ru: {
      right: 'Производная положительна — функция растёт вправо, поэтому шаг идёт влево.',
      left: 'Производная отрицательна — функция растёт влево, поэтому шаг идёт вправо.',
      zero: 'Производная равна нулю — точка стоит на месте: это стационарная точка.',
      dir: 'Сдвиг направлен против градиента — туда, где $f$ убывает быстрее всего.',
      shorter: (k) => 'Шаг короче прошлого в $' + k + '$ раза: ближе к минимуму склон положе.',
      longer: (k) => 'Шаг длиннее прошлого в $' + k + '$ раза: градиент вырос, точку уносит дальше.',
      over: (x) => 'Точка перескочила минимум $x^* = ' + x + '$: знак $x_t - x^*$ сменился.',
      mom: 'Инерция продолжает движение в прежнем направлении.',
      nag: 'Градиент взят в заглянувшей вперёд точке — метод заранее «чувствует» склон.',
    },
    en: {
      right: 'The derivative is positive — the function grows to the right, so the step goes left.',
      left: 'The derivative is negative — the function grows to the left, so the step goes right.',
      zero: 'The derivative is zero — the point stays put: it is a stationary point.',
      dir: 'The shift points against the gradient — where $f$ decreases fastest.',
      shorter: (k) => 'The step is $' + k + '$ times shorter than the previous one: near the minimum the slope is gentler.',
      longer: (k) => 'The step is $' + k + '$ times longer than the previous one: the gradient grew, the point is carried away.',
      over: (x) => 'The point jumped over the minimum $x^* = ' + x + '$: the sign of $x_t - x^*$ changed.',
      mom: 'The momentum keeps the motion going in the same direction.',
      nag: 'The gradient is taken at the look-ahead point — the method “feels” the slope in advance.',
    },
    uz: {
      right: 'Hosila musbat — funksiya o‘ngga o‘sadi, shuning uchun qadam chapga ketadi.',
      left: 'Hosila manfiy — funksiya chapga o‘sadi, shuning uchun qadam o‘ngga ketadi.',
      zero: 'Hosila nolga teng — nuqta joyida turadi: bu statsionar nuqta.',
      dir: 'Siljish gradiyentga qarshi — $f$ eng tez kamayadigan tomonga yo‘nalgan.',
      shorter: (k) => 'Qadam oldingisidan $' + k + '$ marta qisqa: minimumga yaqin qiyalik yotiqroq.',
      longer: (k) => 'Qadam oldingisidan $' + k + '$ marta uzun: gradiyent oshdi, nuqta uzoqlashmoqda.',
      over: (x) => 'Nuqta minimum $x^* = ' + x + '$ dan sakrab o‘tdi: $x_t - x^*$ ishorasi o‘zgardi.',
      mom: 'Inersiya harakatni avvalgi yo‘nalishda davom ettiradi.',
      nag: 'Gradiyent oldinga qaralgan nuqtada olinadi — usul qiyalikni oldindan «sezadi».',
    },
  };
  /** Одно-два предложения о смысле шага t: направление, длина по сравнению с прошлым, перескок, инерция. */
  function meaning(p, t, lang = 'ru') {
    const M = MEAN[lang] || MEAN.ru;
    const D = data(p);
    const R = D.run;
    const N = names(p);
    const out = [];
    const g = R.G[t];
    if (N.one && D.method === 'gd') out.push(Math.abs(g[0]) < 1e-12 ? M.zero : g[0] > 0 ? M.right : M.left);
    else if (t === 0 && D.method === 'gd') out.push(M.dir);
    if (D.method === 'nag' && t === 0) out.push(M.nag);
    const len = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    const xs = D.quad && D.quad.mu > 0 && N.one ? D.quad.xstar[0] : null;
    if (xs !== null && (R.X[t][0] - xs) * (R.X[t + 1][0] - xs) < -1e-12) out.push(M.over(ntex(xs, lang)));
    else if (t > 0 && D.method === 'gd') {
      const a = len(R.X[t + 1], R.X[t]);
      const b = len(R.X[t], R.X[t - 1]);
      if (a > 1e-12 && b > 1e-12) {
        const k = b / a;
        if (k > 1.15) out.push(M.shorter(ntex(k, lang, 2)));
        else if (k < 1 / 1.15) out.push(M.longer(ntex(1 / k, lang, 2)));
      }
    }
    if (D.method !== 'gd' && t > 0 && R.V[t].some((v) => Math.abs(v) > 1e-12)) out.push(M.mom);
    return out.filter(Boolean).join(' ');
  }

  /* ------------------------- памятка «Как решать» ------------------------- */
  const HOWTO = {
    ru: {
      title: 'Как решать',
      steps: ['Найдите формулу производной (градиента): по ней считаются все шаги.', 'В текущей точке посчитайте градиент, сдвиг $-\\eta\\nabla f$ и новую точку $x_{t+1} = x_t - \\eta\\nabla f(x_t)$.', 'Подставьте новую точку в $f$: при удачном шаге значение уменьшается.', 'Поведение решают множители $1 - \\eta\\lambda$: от 0 до 1 — монотонно, от −1 до 0 — с колебаниями, по модулю больше 1 — расходится.'],
      rate: ['$L$ и $\\mu$ — наибольшая и наименьшая кривизна (собственные значения гессиана), $\\kappa = L/\\mu$.', 'Пороги: за $2/L$ спуск расходится, $1/L$ — гарантия убывания, $\\frac{2}{\\mu + L}$ — лучший постоянный шаг.', 'За шаг расстояние до минимума умножается не больше чем на $q(\\eta) = \\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)$.', 'Число шагов — наименьшее целое $t$ с $q^t \\le 10^{-d}$.'],
      momentum: ['Тяжёлый шарик: $x_{t+1} = x_t - \\eta\\nabla f(x_t) + \\beta(x_t - x_{t-1})$ — к обычному шагу добавляется инерция.', 'Нестеров: сначала заглянуть вперёд, $\\tilde x_t = x_t + \\beta(x_t - x_{t-1})$, и взять градиент там.', 'На первом шаге $x_{-1} = x_0$: инерции ещё нет.', 'Параметры по известным $\\mu$ и $L$ — из теоремы 6 урока 6.3.'],
      armijo: ['Посчитайте в точке $P$ градиент $g$, $\\|g\\|^2$ и $f(P)$.', 'Проба $\\eta$: точка $P - \\eta g$, её значение и порог $f(P) - c\\,\\eta\\,\\|g\\|^2$.', 'Значение не больше порога — шаг принят; иначе $\\eta \\leftarrow \\beta\\eta$ и новая проба.', 'Принятый шаг — первая удачная проба.'],
      theory: (id, sec) => 'Теория — урок ' + id + ', раздел «' + sec + '»',
      sec: { step: 'Шаг в одномерном случае', quadratic: 'Квадратичная функция: точный ответ', momentum: 'Ускорение: инерция', stepsize: 'Как выбрать шаг' },
    },
    en: {
      title: 'How to solve',
      steps: ['Find the derivative (gradient) formula: every step is computed with it.', 'At the current point compute the gradient, the shift $-\\eta\\nabla f$ and the new point $x_{t+1} = x_t - \\eta\\nabla f(x_t)$.', 'Substitute the new point into $f$: after a good step the value decreases.', 'The behaviour is decided by the factors $1 - \\eta\\lambda$: between 0 and 1 — monotone, between −1 and 0 — oscillating, larger than 1 in absolute value — diverging.'],
      rate: ['$L$ and $\\mu$ are the largest and the smallest curvature (eigenvalues of the Hessian), $\\kappa = L/\\mu$.', 'Thresholds: beyond $2/L$ descent diverges, $1/L$ guarantees a decrease, $\\frac{2}{\\mu + L}$ is the best constant step.', 'Per step the distance to the minimum is multiplied by at most $q(\\eta) = \\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)$.', 'The number of steps is the smallest integer $t$ with $q^t \\le 10^{-d}$.'],
      momentum: ['Heavy ball: $x_{t+1} = x_t - \\eta\\nabla f(x_t) + \\beta(x_t - x_{t-1})$ — momentum is added to the usual step.', 'Nesterov: first look ahead, $\\tilde x_t = x_t + \\beta(x_t - x_{t-1})$, and take the gradient there.', 'At the first step $x_{-1} = x_0$: there is no momentum yet.', 'The parameters from known $\\mu$ and $L$ come from Theorem 6 of lesson 6.3.'],
      armijo: ['At the point $P$ compute the gradient $g$, $\\|g\\|^2$ and $f(P)$.', 'A trial $\\eta$: the point $P - \\eta g$, its value and the threshold $f(P) - c\\,\\eta\\,\\|g\\|^2$.', 'The value is not above the threshold — the step is accepted; otherwise $\\eta \\leftarrow \\beta\\eta$ and a new trial.', 'The accepted step is the first successful trial.'],
      theory: (id, sec) => 'Theory — lesson ' + id + ', section “' + sec + '”',
      sec: { step: 'A step in one dimension', quadratic: 'A quadratic function: the exact answer', momentum: 'Acceleration: momentum', stepsize: 'How to choose the step' },
    },
    uz: {
      title: 'Qanday yechiladi',
      steps: ['Hosila (gradiyent) formulasini toping: barcha qadamlar u bilan hisoblanadi.', 'Joriy nuqtada gradiyentni, $-\\eta\\nabla f$ siljishni va yangi nuqta $x_{t+1} = x_t - \\eta\\nabla f(x_t)$ ni hisoblang.', 'Yangi nuqtani $f$ ga qo‘ying: yaxshi qadamdan keyin qiymat kamayadi.', 'Xatti-harakatni $1 - \\eta\\lambda$ ko‘paytuvchilar hal qiladi: 0 dan 1 gacha — monoton, −1 dan 0 gacha — tebranish bilan, moduli 1 dan katta — uzoqlashadi.'],
      rate: ['$L$ va $\\mu$ — eng katta va eng kichik egrilik (gessianning xos qiymatlari), $\\kappa = L/\\mu$.', 'Chegaralar: $2/L$ dan keyin tushish uzoqlashadi, $1/L$ — kamayish kafolati, $\\frac{2}{\\mu + L}$ — eng yaxshi o‘zgarmas qadam.', 'Har qadamda minimumgacha masofa ko‘pi bilan $q(\\eta) = \\max(|1 - \\eta\\mu|,\\ |1 - \\eta L|)$ ga ko‘payadi.', 'Qadamlar soni — $q^t \\le 10^{-d}$ bo‘ladigan eng kichik butun $t$.'],
      momentum: ['Og‘ir sharcha: $x_{t+1} = x_t - \\eta\\nabla f(x_t) + \\beta(x_t - x_{t-1})$ — oddiy qadamga inersiya qo‘shiladi.', 'Nesterov: avval oldinga qarash, $\\tilde x_t = x_t + \\beta(x_t - x_{t-1})$, va gradiyentni o‘sha yerda olish.', 'Birinchi qadamda $x_{-1} = x_0$: inersiya hali yo‘q.', 'Ma’lum $\\mu$ va $L$ bo‘yicha parametrlar — 6.3-darsning 6-teoremasidan.'],
      armijo: ['$P$ nuqtada $g$ gradiyentni, $\\|g\\|^2$ ni va $f(P)$ ni hisoblang.', '$\\eta$ sinovi: $P - \\eta g$ nuqta, undagi qiymat va $f(P) - c\\,\\eta\\,\\|g\\|^2$ chegara.', 'Qiymat chegaradan katta emas — qadam qabul qilinadi; aks holda $\\eta \\leftarrow \\beta\\eta$ va yangi sinov.', 'Qabul qilingan qadam — birinchi muvaffaqiyatli sinov.'],
      theory: (id, sec) => 'Nazariya — ' + id + '-dars, «' + sec + '» bo‘limi',
      sec: { step: 'Bir o‘lchovli holatda qadam', quadratic: 'Kvadratik funksiya: aniq javob', momentum: 'Tezlashtirish: inersiya', stepsize: 'Qadamni qanday tanlash kerak' },
    },
  };
  const HOWTO_LINK = { steps: ['6.1', 'step'], rate: ['6.3', 'quadratic'], momentum: ['6.3', 'momentum'], armijo: ['6.3', 'stepsize'] };
  /** Памятка формата: {title, items (Markdown), lesson, anchor, link (подпись ссылки)}. */
  function howto(p, lang = 'ru') {
    const H = HOWTO[lang] || HOWTO.ru;
    const [lesson, anchor] = HOWTO_LINK[p.kind] || HOWTO_LINK.steps;
    return { title: H.title, items: H[p.kind] || H.steps, lesson, anchor, link: H.theory(lesson, H.sec[anchor]) };
  }

  /* ------------------------------- разбор шага ------------------------------- */
  const EXPL = {
    ru: { min: 'Минимум', not: 'не выполнено', yes: 'выполнено', accept: 'шаг принят', reject: 'уменьшаем шаг', from: 'из', farther: 'дальше' },
    en: { min: 'Minimum', not: 'fails', yes: 'holds', accept: 'the step is accepted', reject: 'shrink the step', from: 'from', farther: 'further' },
    uz: { min: 'Minimum', not: 'bajarilmadi', yes: 'bajarildi', accept: 'qadam qabul qilindi', reject: 'qadamni kamaytiramiz', from: 'dan', farther: 'keyin' },
  };
  /** Разбор решённого (или показанного) шага: Markdown с $…$ — вычисление с числами и смысл. */
  function explain(p, stepKey, lang = 'ru') {
    const D = data(p);
    const N = names(p);
    const L = S(lang);
    const X = EXPL[lang] || EXPL.ru;
    const eta = ntex(D.eta === undefined ? p.eta : D.eta, lang);
    const k = stepKey;
    if (k === 'grad') return '$' + N.a.map((v, i) => (N.one ? N.F + "'(" + v + ')' : '\\frac{\\partial ' + N.F + '}{\\partial ' + v + '}') + ' = ' + D.F.gtex(lang, i)).join(',\\qquad ') + '$.';
    if (k === 'params') {
      const th = D.th;
      const kap = exactTex(th.kappa, lang);
      if (p.method === 'nag') return '$\\kappa = ' + kap + '$, $\\eta = \\frac{1}{L} = ' + exactTex(D.eta, lang) + '$, $\\beta = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1} = ' + exactTex(D.beta, lang) + '$.';
      return '$\\kappa = ' + kap + '$, $\\rho = \\frac{\\sqrt\\kappa - 1}{\\sqrt\\kappa + 1} = ' + exactTex(th.rho, lang) + '$, $\\eta = \\frac{4}{(\\sqrt L + \\sqrt\\mu)^2} = ' + exactTex(D.eta, lang) + '$, $\\beta = \\rho^2 = ' + exactTex(D.beta, lang) + '$.';
    }
    if (/^it/.test(k)) {
      const t = +k.slice(2);
      const R = D.run;
      const xt = R.X[t];
      const x1 = R.X[t + 1];
      const g = R.G[t];
      const parts = [];
      const vec = (P) => ptex(P, lang);
      if (D.method === 'nag') parts.push('\\tilde ' + (N.one ? N.x + '_' + t : 'P_' + t) + ' = ' + vec(xt) + ' + ' + ntex(D.beta, lang) + '\\cdot' + (N.one ? pn(R.V[t][0] / (D.beta || 1), lang) : vec(R.V[t].map((v) => v / (D.beta || 1)))) + ' = ' + vec(R.Y[t]));
      parts.push((N.one ? N.F + "'(" + (D.method === 'nag' ? '\\tilde ' + N.x + '_' + t : N.x + '_' + t) + ')' : '\\nabla ' + N.F + '(' + (D.method === 'nag' ? '\\tilde P_' + t : 'P_' + t) + ')') + ' = ' + vec(g));
      const shift = g.map((v) => -D.eta * v);
      if (D.method === 'gd') parts.push('-\\eta\\,' + (N.one ? N.F + "'" : '\\nabla ' + N.F) + ' = -' + eta + '\\cdot' + (N.one ? pn(g[0], lang) : vec(g)) + ' = ' + vec(shift));
      const base = D.method === 'nag' ? R.Y[t] : xt;
      let line = (N.one ? N.x + '_{' + (t + 1) + '}' : 'P_{' + (t + 1) + '}') + ' = ' + vec(base) + ' + ' + (N.one ? pn(shift[0], lang) : vec(shift));
      if (D.method === 'hb') line += ' + ' + (N.one ? pn(R.V[t][0], lang) : vec(R.V[t]));
      parts.push(line + ' = ' + vec(x1));
      const df = R.Fv[t + 1] - R.Fv[t];
      const fl = N.F + '(' + N.pt(t + 1) + ') = ' + ntex(R.Fv[t + 1], lang);
      const word = Math.abs(df) < 1e-12 ? L.same : df < 0 ? L.decreased(ntex(-df, lang)) : D.method === 'gd' ? L.increased(ntex(df, lang)) : L.increasedMom(ntex(df, lang));
      const mean = meaning(p, t, lang);
      return parts.map((s) => '$' + s + '$').join('; ') + '; $' + fl + '$: ' + word + '.' + (mean ? ' ' + mean : '');
    }
    if (k === 'verdict') {
      const v = D.verdict;
      let s = '**' + L.verdicts[v] + '.** ';
      if (D.quad && D.method === 'gd') {
        const facs = D.quad.lams.map((l) => ntex(1 - D.eta * l, lang));
        s += (lang === 'en' ? 'The factors $1 - \\eta\\lambda$ are ' : lang === 'uz' ? '$1 - \\eta\\lambda$ ko‘paytuvchilar: ' : 'Множители $1 - \\eta\\lambda$: ') + '$' + facs.join(',\\ ') + '$. ';
      }
      const l = D.long;
      const T = l.X.length - 1;
      s += (lang === 'en' ? 'After ' + T + ' steps: ' : lang === 'uz' ? T + ' qadamdan keyin: ' : 'Через ' + T + ' шагов: ') + '$' + N.F + ' = ' + ntex(l.Fv[T], lang, 6) + '$.';
      return s;
    }
    if (k === 'curv') {
      const r = D.r;
      return D.n === 1 ? '$L = ' + N.F + "'' = " + ntex(r.L, lang) + '$.' : '$' + mtex(D.quad.H, lang) + '$: $\\lambda = ' + D.quad.lams.map((v) => ntex(v, lang)).join(',\\ ') + '$, $L = ' + ntex(r.L, lang) + '$, $\\mu = ' + ntex(r.mu, lang) + '$, $\\kappa = ' + exactTex(r.kappa, lang) + '$.';
    }
    if (k === 'thr') {
      const r = D.r;
      return '$\\eta_{\\max} = \\frac{2}{L} = ' + exactTex(r.etaMax, lang) + '$, $\\frac{1}{L} = ' + exactTex(r.eta1, lang) + '$' + (D.n > 1 ? ', $\\eta^* = \\frac{2}{\\mu + L} = \\frac{2}{' + ntex(r.mu + r.L, lang) + '} = ' + exactTex(r.etaOpt, lang) + '$' : '') + '.';
    }
    if (k === 'q') {
      const r = D.r;
      const a = Math.abs(1 - p.eta * r.mu);
      const b = Math.abs(1 - p.eta * r.L);
      const s = D.n > 1 ? '$q(' + ntex(p.eta, lang) + ') = \\max(' + ntex(a, lang) + ',\\ ' + ntex(b, lang) + ') = ' + exactTex(r.q, lang) + '$, $q(\\eta^*) = \\frac{\\kappa - 1}{\\kappa + 1} = ' + exactTex(r.qOpt, lang) + '$.' : '$q(' + ntex(p.eta, lang) + ') = |1 - ' + ntex(p.eta, lang) + '\\cdot ' + ntex(r.L, lang) + '| = ' + exactTex(r.q, lang) + '$.';
      return s + (r.q >= 1 ? (lang === 'en' ? ' Since $q \\ge 1$, this step does not converge.' : lang === 'uz' ? ' $q \\ge 1$ bo‘lgani uchun bu qadam yaqinlashmaydi.' : ' Раз $q \\ge 1$, с этим шагом спуск не сходится.') : '');
    }
    if (k === 'count') {
      const d = p.digits || 3;
      const v = (d * Math.LN10) / Math.log(1 / D.countQ);
      return '$t \\ge \\frac{' + d + '\\ln 10}{\\ln(1/' + ntex(D.countQ, lang, 4) + ')} \\approx ' + ntex(v, lang, 3) + '$, $t = ' + D.r.count + '$.';
    }
    if (k === 'ag') {
      const A = D.arm;
      return '$g = ' + ptex(A.g, lang) + '$, $\\|g\\|^2 = ' + A.g.map((v) => pn(v, lang) + '^2').join(' + ') + ' = ' + ntex(A.g2, lang) + '$, $' + N.F + ' = ' + ntex(A.f0, lang) + '$.';
    }
    if (/^tr/.test(k)) {
      const tr = D.arm.trials[+k.slice(2)];
      return '$' + ptex(tr.P, lang) + '$: $' + N.F + ' = ' + ntex(tr.val, lang) + '$, ' + (lang === 'en' ? 'threshold' : lang === 'uz' ? 'chegara' : 'порог') + ' $' + ntex(D.arm.f0, lang) + ' - ' + ntex(p.armijo.c, lang) + '\\cdot ' + ntex(tr.eta, lang) + '\\cdot ' + ntex(D.arm.g2, lang) + ' = ' + ntex(tr.thr, lang) + '$: ' + (tr.ok ? X.yes + ', ' + X.accept : X.not + ', ' + X.reject) + '.';
    }
    if (k === 'acc') {
      const A = D.arm;
      const bound = Math.min(p.armijo.eta0, D.quad ? (2 * p.armijo.shrink * (1 - p.armijo.c)) / D.quad.L : Infinity);
      return '$\\eta = ' + ntex(A.eta, lang) + '$, $' + ptex(p.x0, lang) + ' - ' + ntex(A.eta, lang) + '\\cdot ' + ptex(A.g, lang) + ' = ' + ptex(A.P, lang) + '$, $' + N.F + ' = ' + ntex(A.fP, lang) + '$.' + (D.quad && finite(bound) ? (lang === 'en' ? ' The theory guarantees $\\eta \\ge \\min(\\eta_0,\\ 2\\beta(1 - c)/L) = ' : lang === 'uz' ? ' Nazariya $\\eta \\ge \\min(\\eta_0,\\ 2\\beta(1 - c)/L) = ' : ' Теория гарантирует $\\eta \\ge \\min(\\eta_0,\\ 2\\beta(1 - c)/L) = ') + ntex(bound, lang) + '$' + (lang === 'uz' ? ' ni kafolatlaydi.' : '.') : '');
    }
    return '';
  }

  /* =================================================================================
   * Проверка задачи (от ИИ и из набора) и нормализация
   * ================================================================================= */
  const VERR = {
    ru: {
      kind: 'неизвестный формат', fn: 'функция не разбирается или переменные не однобуквенные (кроме e)', x0: 'старт: нужно столько чисел, сколько переменных',
      eta: 'шаг η должен быть положительным', T: 'число шагов — от 1 до 4', grad: (i) => 'формула градиента №' + (i + 1) + ' не совпадает с производной функции',
      blow: 'числа на траектории не конечны или слишком велики', verdict: 'поведение спуска на границе — вопрос «что дальше» неоднозначен',
      method: 'метод — gd, hb или nag', beta: 'β должна быть в [0; 1)', quad: 'для этого формата нужна квадратичная функция с положительно определённым гессианом',
      ask: 'не выбран ни один вопрос', count: 'для числа шагов нужен множитель q < 1', armijo: 'параметры Армихо: η₀ > 0, 0 < β < 1, 0 < c < 1',
      zero: 'градиент в стартовой точке равен нулю', trials: 'слишком много проб (больше 5)',
      ans: (k, a, b) => 'ответ ' + k + ' = ' + a + ', а по расчёту тренажёра ' + b,
    },
    en: {
      kind: 'unknown format', fn: 'the function cannot be parsed or the variables are not single letters (except e)', x0: 'start: as many numbers as variables are needed',
      eta: 'the step η must be positive', T: 'the number of steps is 1 to 4', grad: (i) => 'gradient formula #' + (i + 1) + ' does not match the derivative of the function',
      blow: 'the numbers along the path are not finite or too large', verdict: 'the behaviour is borderline — the question “what next” is ambiguous',
      method: 'the method is gd, hb or nag', beta: 'β must lie in [0, 1)', quad: 'this format needs a quadratic function with a positive definite Hessian',
      ask: 'no question selected', count: 'the number of steps needs a factor q < 1', armijo: 'Armijo parameters: η₀ > 0, 0 < β < 1, 0 < c < 1',
      zero: 'the gradient at the start is zero', trials: 'too many trials (more than 5)',
      ans: (k, a, b) => 'answer ' + k + ' = ' + a + ', but the trainer computes ' + b,
    },
    uz: {
      kind: 'noma’lum format', fn: 'funksiyani o‘qib bo‘lmadi yoki o‘zgaruvchilar bir harfli emas (e dan tashqari)', x0: 'boshlanish: o‘zgaruvchilar soncha son kerak',
      eta: 'η qadam musbat bo‘lishi kerak', T: 'qadamlar soni — 1 dan 4 gacha', grad: (i) => (i + 1) + '-gradiyent formulasi funksiya hosilasiga mos emas',
      blow: 'trayektoriyadagi sonlar chekli emas yoki juda katta', verdict: 'tushish xatti-harakati chegarada — «keyin nima» savoli bir ma’noli emas',
      method: 'usul — gd, hb yoki nag', beta: 'β [0; 1) da bo‘lishi kerak', quad: 'bu format uchun gessiani musbat aniqlangan kvadratik funksiya kerak',
      ask: 'birorta savol tanlanmagan', count: 'qadamlar soni uchun q < 1 kerak', armijo: 'Armixo parametrlari: η₀ > 0, 0 < β < 1, 0 < c < 1',
      zero: 'boshlang‘ich nuqtada gradiyent nolga teng', trials: 'sinovlar juda ko‘p (5 tadan ortiq)',
      ans: (k, a, b) => 'javob ' + k + ' = ' + a + ', mashq hisobi esa ' + b,
    },
  };
  const clip = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
  const numOr = (v, d) => (typeof v === 'number' && finite(v) ? v : d);

  /**
   * Проверить и нормализовать задачу: {ok, problem, errors}. raw — от ИИ (строки) или из набора ({ru, en, uz}).
   * Ответы ИИ (raw.answers) сверяются с расчётом тренажёра.
   */
  function validate(raw, lang = 'ru', meta = {}) {
    const V = VERR[lang] || VERR.ru;
    const errors = [];
    const r = raw || {};
    const kind = KINDS.includes(r.kind) ? r.kind : null;
    if (!kind) return { ok: false, errors: [V.kind] };
    const fnRaw = r.fn || {};
    const fn = { name: /^[A-Za-z]$/.test(fnRaw.name || '') ? fnRaw.name : 'f', args: (fnRaw.args || []).map(String), expr: String(fnRaw.expr || '') };
    const F = compileFn(fn);
    if (!F.ok) return { ok: false, errors: [V.fn] };
    const p = {
      id: meta.id || r.id || 'p' + Math.random().toString(36).slice(2, 9),
      key: r.key || null,
      source: meta.source || r.source || 'ai',
      kind,
      level: [1, 2, 3].includes(r.level) ? r.level : 2,
      title: clip(pickL(r.title, lang), 90),
      story: clip(pickL(r.story, lang), 400),
      idea: clip(pickL(r.idea, lang), 300),
      fn,
      x0: Array.isArray(r.x0) ? r.x0.map(Number) : [],
      eta: Number(r.eta),
      beta: numOr(r.beta, 0),
      method: kind === 'momentum' ? r.method : 'gd',
      T: Math.round(Number(r.steps || r.T || 0)),
      verdict: !!r.verdict && (kind === 'steps'),
      formula: !!r.formula && kind !== 'rate',
      theory: !!r.theory && kind === 'momentum',
      armijo: r.armijo ? { eta0: Number(r.armijo.eta0), shrink: Number(r.armijo.shrink), c: Number(r.armijo.c) } : null,
      ask: kind === 'rate' ? ASKS.filter((a) => (r.ask || []).includes(a)) : [],
      digits: Math.max(1, Math.min(9, Math.round(Number(r.digits) || 3))),
      countFor: r.countFor === 'eta' ? 'eta' : 'opt',
      st: null,
    };
    if (p.x0.length !== F.n || !p.x0.every(finite) || p.x0.some((v) => Math.abs(v) > 1e3)) errors.push(V.x0);
    if (Array.isArray(fnRaw.grad) && fnRaw.grad.length) {
      const ranges = {};
      fn.args.forEach((a, i) => (ranges[a] = [(p.x0[i] || 0) - 3, (p.x0[i] || 0) + 3]));
      fnRaw.grad.slice(0, F.n).forEach((gs, i) => {
        const c = E().compile(String(gs || ''), fn.args);
        const ok = c.ok && E().equivalent((P) => c.eval(P), (P) => E().evaluate(F.gradAst[i], P), ranges, { n: 10, tol: 1e-6 }).ok;
        if (!ok) errors.push(V.grad(i));
      });
    }
    if (errors.length) return { ok: false, errors };
    if (kind === 'steps' || kind === 'momentum') {
      if (!(p.T >= 1 && p.T <= 4)) errors.push(V.T);
      if (kind === 'momentum' && !['hb', 'nag'].includes(p.method)) errors.push(V.method);
      if (kind === 'momentum' && p.theory) {
        const q = quadInfo(F);
        if (!q || !(q.mu > 0)) errors.push(V.quad);
      } else {
        if (!(p.eta > 0 && p.eta <= 100)) errors.push(V.eta);
        if (kind === 'momentum' && !(p.beta >= 0 && p.beta < 1)) errors.push(V.beta);
      }
      if (kind === 'steps') p.beta = 0;
    } else if (kind === 'rate') {
      const q = quadInfo(F);
      if (!q || !(q.mu > 0)) errors.push(V.quad);
      if (!(p.eta > 0 && p.eta <= 100)) errors.push(V.eta);
      if (!p.ask.length) errors.push(V.ask);
      p.T = 0;
    } else if (kind === 'armijo') {
      const a = p.armijo;
      if (!a || !(a.eta0 > 0 && a.shrink > 0 && a.shrink < 1 && a.c > 0 && a.c < 1)) errors.push(V.armijo);
      p.eta = a ? a.eta0 : 0;
      p.T = 0;
    }
    if (errors.length) return { ok: false, errors };
    // числа: считает тренажёр
    const D = data(p);
    if (!D) return { ok: false, errors: [V.fn] };
    const big = (P) => !P.every(finite) || P.some((v) => Math.abs(v) > 1e4);
    if (D.run && (D.run.X.slice(0, (p.T || 0) + 1).some(big) || !D.run.Fv.slice(0, (p.T || 0) + 1).every(finite))) errors.push(V.blow);
    if (D.run && D.run.G.slice(0, p.T || 0).some(big)) errors.push(V.blow);
    if (kind === 'steps' && p.verdict && !VERDICTS.includes(D.verdict)) errors.push(V.verdict);
    if (kind === 'rate') {
      if (p.ask.includes('count') && !(D.countQ < 1)) errors.push(V.count);
      if (p.ask.includes('verdict') && !VERDICTS.includes(D.verdict)) errors.push(V.verdict);
    }
    if (kind === 'armijo') {
      const A = D.arm;
      if (A.g2 < 1e-12) errors.push(V.zero);
      else if (!A.P || A.trials.length > 5) errors.push(V.trials);
      else if (!A.trials.every((tr) => finite(tr.val) && Math.abs(tr.val) < 1e7)) errors.push(V.blow);
    }
    if (errors.length) return { ok: false, errors };
    // ответы модели
    const ans = r.answers || {};
    const cmp = (key, mine, ref) => {
      if (mine === undefined || mine === null || mine === '' || (typeof mine === 'number' && !finite(mine))) return;
      if (Array.isArray(mine) && !mine.length) return;
      const a = Array.isArray(mine) ? mine.map(Number) : [Number(mine)];
      const b = Array.isArray(ref) ? ref : [ref];
      const bad = a.length !== b.length || a.some((v, j) => !(Math.abs(v - b[j]) <= Math.max(2e-3, 3e-3 * Math.abs(b[j]))));
      if (bad) errors.push(V.ans(key, JSON.stringify(mine), JSON.stringify(b.map((v) => +(+v).toPrecision(8)))));
    };
    if (D.run && (kind === 'steps' || kind === 'momentum')) {
      if (Array.isArray(ans.points)) ans.points.slice(0, p.T).forEach((P, t) => cmp('points[' + t + ']', P, D.run.X[t + 1]));
      if (Array.isArray(ans.values)) ans.values.slice(0, p.T).forEach((v, t) => cmp('values[' + t + ']', v, D.run.Fv[t + 1]));
      if (p.verdict && typeof ans.verdict === 'string' && VERDICTS.includes(ans.verdict) && ans.verdict !== D.verdict) errors.push(V.ans('verdict', ans.verdict, D.verdict));
    }
    if (kind === 'rate') {
      const rr = D.r;
      const want = { curv: ['L', 'mu', 'kappa'], thr: ['etaMax', 'etaOpt'], q: ['q'], count: ['count'] };
      for (const a of p.ask) for (const key of want[a] || []) if (typeof ans[key] === 'number' && ans[key] !== 0) cmp(key, ans[key], rr[key]);
      if (p.ask.includes('verdict') && typeof ans.verdict === 'string' && VERDICTS.includes(ans.verdict) && ans.verdict !== D.verdict) errors.push(V.ans('verdict', ans.verdict, D.verdict));
    }
    if (kind === 'armijo' && typeof ans.accepted === 'number' && ans.accepted > 0) cmp('accepted', ans.accepted, D.arm.eta);
    if (errors.length) return { ok: false, errors };
    if (!p.title) p.title = S(lang).kinds[kind];
    return { ok: true, problem: p, errors: [] };
  }

  /** Встроенный набор на языке страницы: проверенные задачи. */
  function bankProblems(lang = 'ru') {
    const raw = (MC.gdBank || []);
    return raw.map((b) => validate(b, lang, { source: 'bank', id: 'b-' + b.key })).filter((r) => r.ok).map((r) => r.problem);
  }

  /* =================================================================================
   * Ход решения: статус и звёзды
   * ================================================================================= */
  function stOf(p) {
    const st = p.st && typeof p.st === 'object' ? p.st : (p.st = {});
    st.in = st.in || {};
    st.ok = st.ok || {};
    st.h = st.h || {};
    st.w = Math.max(0, Math.floor(Number(st.w) || 0));
    return st;
  }
  /** Сводка: {keys, n, solved, done, shown, started, hints, wrong, next} — по шагам режима mode. */
  function progress(p, mode = 'guided') {
    const all = plan(p, mode, 'ru');
    // добавленные шаги (extra) — по желанию: на «решено» и звёзды не влияют
    const req = all.filter((s) => !s.extra);
    const ext = all.filter((s) => s.extra);
    const keys = req.map((s) => s.key);
    const fkeys = new Set();
    req.forEach((s) => s.fields.forEach((f) => fkeys.add(f.key)));
    const st = p.st || {};
    const ok = st.ok || {};
    const inp = st.in || {};
    const isDone = (k) => ok[k] === 1 || ok[k] === 2;
    const solvedAll = keys.length > 0 && keys.every((k) => ok[k] === 1 || ok[k] === 2);
    return {
      keys,
      n: keys.length,
      solved: keys.length > 0 && keys.every((k) => ok[k] === 1),
      done: solvedAll,
      shown: keys.some((k) => ok[k] === 2),
      // подсмотрено: ответ шага показали, а потом шаг решали заново («Решить самому»), или показали ответ одного поля
      peeked: keys.some((k) => (st.seen || {})[k]) || Object.keys(st.fs || {}).some((k) => st.fs[k] && fkeys.has(k)),
      started: keys.some((k) => ok[k]) || Object.keys(inp).some((k) => String(inp[k] || '').trim()),
      hints: Object.keys(st.h || {}).filter((k) => keys.includes(k) && st.h[k] > 0).length,
      wrong: Math.max(0, Math.floor(Number(st.w) || 0)),
      next: keys.find((k) => !isDone(k)) || (ext.find((s) => !isDone(s.key)) || {}).key || null,
      count: keys.filter((k) => ok[k] === 1 || ok[k] === 2).length,
      // добавленные шаги: сколько, сколько решено самим, сколько пройдено (решено или показано)
      more: { n: ext.length, solved: ext.filter((s) => ok[s.key] === 1).length, count: ext.filter((s) => isDone(s.key)).length, keys: ext.map((s) => s.key) },
    };
  }
  /** Звёзды за задачу: 3 минус подсказки, показанные (или подсмотренные) ответы и три и больше ошибок. */
  function starsFor(p, mode = 'guided') {
    const pr = progress(p, mode);
    if (!pr.done) return 0;
    if (pr.shown && pr.keys.every((k) => (p.st.ok || {})[k] === 2)) return 0;
    return Math.max(0, 3 - (pr.hints > 0 ? 1 : 0) - (pr.shown || pr.peeked ? 1 : 0) - (pr.wrong >= 3 ? 1 : 0));
  }
  function statusOf(p, mode = 'guided') {
    const pr = progress(p, mode);
    if (pr.done) return pr.shown ? 'shown' : 'solved';
    return pr.started ? 'tried' : 'new';
  }

  /* =================================================================================
   * Заказ у ИИ: схема, системный промпт, запрос
   * ================================================================================= */
  const str = { type: 'string' };
  const nm = { type: 'number' };
  const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
  const SCHEMA = obj({
    problems: {
      type: 'array',
      items: obj({
        kind: { type: 'string', enum: KINDS },
        level: { type: 'integer', enum: [1, 2, 3] },
        title: str,
        story: str,
        idea: str,
        fn: obj({ name: str, args: { type: 'array', items: str }, expr: str, grad: { type: 'array', items: str } }),
        x0: { type: 'array', items: nm },
        eta: nm,
        beta: nm,
        method: { type: 'string', enum: ['gd', 'hb', 'nag'] },
        steps: { type: 'integer' },
        verdict: { type: 'boolean' },
        formula: { type: 'boolean' },
        theory: { type: 'boolean' },
        armijo: obj({ eta0: nm, shrink: nm, c: nm }),
        ask: { type: 'array', items: { type: 'string', enum: ASKS } },
        digits: { type: 'integer' },
        countFor: { type: 'string', enum: ['opt', 'eta'] },
        answers: obj({
          points: { type: 'array', items: { type: 'array', items: nm } },
          values: { type: 'array', items: nm },
          verdict: { type: 'string', enum: VERDICTS.concat(['']) },
          L: nm, mu: nm, kappa: nm, etaMax: nm, etaOpt: nm, q: nm, count: { type: 'integer' }, accepted: nm,
        }),
      }),
    },
  });

  const SYSTEM = {
    ru: [
      'Ты составляешь задачи для тренажёра «Градиентный спуск» курса «Математика по косточкам» (уроки 6.1 «Градиент и градиентный спуск» и 6.3 «Скорость сходимости и ускорение»). Отвечай только JSON по схеме.',
      'Форматы (kind):',
      '- steps — шаги спуска x_{t+1} = x_t − η∇f(x_t): функция 1–2 переменных, старт x0, шаг eta, steps = 1–4 шага (для двух переменных — не больше 3). verdict: true — добавить вопрос «что будет дальше» (только если поведение ясно: монотонная сходимость, сходимость с колебаниями, зацикливание или расхождение). formula: true — сначала ученик пишет формулу градиента.',
      '- rate — шаг и скорость сходимости: только квадратичная функция с положительно определённым гессианом (например x^2 + 5y^2, 0.5(x^2 + 25y^2), x^2 + x*y + y^2, 3x^2). eta — заданный шаг для вопросов q и verdict. ask — подмножество [curv (L, μ, κ), thr (2/L, 1/L, 2/(μ+L)), q (q(η) и q(η*)), count (число шагов до уменьшения расстояния в 10^digits раз; countFor: opt — при лучшем шаге, eta — при заданном), verdict (поведение при заданном шаге из x0)].',
      '- momentum — тяжёлый шарик (method: hb) или Нестеров (method: nag), steps = 1–3, eta и beta. theory: true — параметры по теории (тогда функция квадратичная, eta и beta тренажёр посчитает сам: для hb η = 4/(√L+√μ)², β = ρ², ρ = (√κ−1)/(√κ+1); для nag η = 1/L, β = ρ); подбирай κ = 4, 9, 16 или 25, чтобы числа были простыми.',
      '- armijo — поиск шага с возвратом: точка x0, armijo.eta0, armijo.shrink (β), armijo.c; проб должно быть 2–4.',
      'Функция: fn.name — одна буква (f или L), fn.args — однобуквенные переменные (x; x и y; w и b), fn.expr — формула в синтаксисе: + - * / ^, скобки, exp, ln, sqrt, sin, cos, sigma; умножение пиши явно (5*y^2). fn.grad — формулы частных производных в том же синтаксисе.',
      'Числа подбирай так, чтобы считать вручную: шаг 0.1, 0.25, 0.5; старт — небольшие целые; на первых шагах — конечные десятичные дроби. Уровень 1 — одна переменная; уровень 2 — две переменные, линейная регрессия (функция потерь как сумма квадратов остатков), инерция; уровень 3 — невыпуклые функции, логистические потери ln(1 + exp(-x)), Нестеров, Армихо, κ = 100.',
      'answers — твои ответы, тренажёр сверит их со своим расчётом: points — точки x_1..x_T (массивы координат), values — f(x_1)..f(x_T), verdict — monotone | oscillate | stall | diverge или пусто, L, mu, kappa, etaMax, etaOpt, q, count, accepted (шаг Армихо). Неиспользуемые числа — 0, массивы — пустые.',
      'title — короткое название (до 60 символов), story — 0–2 предложения контекста (например, «подбираем вес w и сдвиг b линейной модели»), idea — одна фраза: чему учит задача. Не пиши ответы в title, story и idea. Формулы в тексте — в $…$ (TeX). Неиспользуемые поля: beta 0, method gd, armijo с нулями, ask пустой, digits 3, countFor opt.',
    ].join('\n'),
    en: [
      'You write problems for the “Gradient descent” practice page of the course “Math, bone by bone” (lessons 6.1 “The gradient and gradient descent” and 6.3 “Convergence rates and acceleration”). Reply with JSON matching the schema only.',
      'Formats (kind):',
      '- steps — descent steps x_{t+1} = x_t − η∇f(x_t): a function of 1–2 variables, start x0, step eta, steps = 1–4 steps (at most 3 for two variables). verdict: true adds the question “what happens next” (only if the behaviour is clear: monotone convergence, convergence with oscillations, a cycle or divergence). formula: true — the student first writes the gradient formula.',
      '- rate — step size and convergence rate: only a quadratic function with a positive definite Hessian (for example x^2 + 5y^2, 0.5(x^2 + 25y^2), x^2 + x*y + y^2, 3x^2). eta is the given step for the questions q and verdict. ask is a subset of [curv (L, μ, κ), thr (2/L, 1/L, 2/(μ+L)), q (q(η) and q(η*)), count (steps until the distance shrinks 10^digits times; countFor: opt — with the best step, eta — with the given step), verdict (behaviour with the given step from x0)].',
      '- momentum — the heavy ball (method: hb) or Nesterov (method: nag), steps = 1–3, eta and beta. theory: true — parameters from the theory (then the function is quadratic and the trainer computes eta and beta itself: for hb η = 4/(√L+√μ)², β = ρ², ρ = (√κ−1)/(√κ+1); for nag η = 1/L, β = ρ); choose κ = 4, 9, 16 or 25 so the numbers are simple.',
      '- armijo — backtracking step search: point x0, armijo.eta0, armijo.shrink (β), armijo.c; there should be 2–4 trials.',
      'Function: fn.name is one letter (f or L), fn.args are single-letter variables (x; x and y; w and b), fn.expr is a formula in the syntax: + - * / ^, brackets, exp, ln, sqrt, sin, cos, sigma; write multiplication explicitly (5*y^2). fn.grad are the partial-derivative formulas in the same syntax.',
      'Choose numbers that can be computed by hand: steps 0.1, 0.25, 0.5; small integer starts; terminating decimals in the first steps. Level 1 — one variable; level 2 — two variables, linear regression (a sum-of-squared-residuals loss), momentum; level 3 — non-convex functions, logistic loss ln(1 + exp(-x)), Nesterov, Armijo, κ = 100.',
      'answers are your own answers; the trainer checks them against its computation: points — the points x_1..x_T (arrays of coordinates), values — f(x_1)..f(x_T), verdict — monotone | oscillate | stall | diverge or empty, L, mu, kappa, etaMax, etaOpt, q, count, accepted (the Armijo step). Unused numbers are 0, unused arrays empty.',
      'title — a short name (up to 60 characters), story — 0–2 sentences of context (for example “we tune the weight w and the bias b of a linear model”), idea — one sentence on what the problem teaches. Do not put answers into title, story or idea. Formulas in text go in $…$ (TeX). Unused fields: beta 0, method gd, armijo with zeros, empty ask, digits 3, countFor opt.',
    ].join('\n'),
    uz: [
      'Sen «Matematika: mayda detallarigacha» kursining «Gradiyent tushish» mashqi uchun masalalar tuzasan (6.1 «Gradiyent va gradiyent tushish» va 6.3 «Yaqinlashish tezligi va tezlashtirish» darslari). Faqat sxema bo‘yicha JSON bilan javob ber.',
      'Formatlar (kind):',
      '- steps — tushish qadamlari x_{t+1} = x_t − η∇f(x_t): 1–2 o‘zgaruvchili funksiya, x0 boshlanish, eta qadam, steps = 1–4 qadam (ikki o‘zgaruvchida — ko‘pi bilan 3). verdict: true — «keyin nima bo‘ladi» savolini qo‘shish (faqat xatti-harakat aniq bo‘lsa: monoton yaqinlashish, tebranib yaqinlashish, sikl yoki uzoqlashish). formula: true — o‘quvchi avval gradiyent formulasini yozadi.',
      '- rate — qadam va yaqinlashish tezligi: faqat gessiani musbat aniqlangan kvadratik funksiya (masalan x^2 + 5y^2, 0.5(x^2 + 25y^2), x^2 + x*y + y^2, 3x^2). eta — q va verdict savollari uchun berilgan qadam. ask — [curv (L, μ, κ), thr (2/L, 1/L, 2/(μ+L)), q (q(η) va q(η*)), count (masofa 10^digits marta kamayguncha qadamlar soni; countFor: opt — eng yaxshi qadamda, eta — berilgan qadamda), verdict (x0 dan berilgan qadam bilan xatti-harakat)] ning qism to‘plami.',
      '- momentum — og‘ir sharcha (method: hb) yoki Nesterov (method: nag), steps = 1–3, eta va beta. theory: true — parametrlar nazariya bo‘yicha (u holda funksiya kvadratik, eta va beta ni mashq o‘zi hisoblaydi: hb uchun η = 4/(√L+√μ)², β = ρ², ρ = (√κ−1)/(√κ+1); nag uchun η = 1/L, β = ρ); sonlar oddiy bo‘lishi uchun κ = 4, 9, 16 yoki 25 ni tanla.',
      '- armijo — qaytish bilan qadam izlash: x0 nuqta, armijo.eta0, armijo.shrink (β), armijo.c; sinovlar 2–4 ta bo‘lsin.',
      'Funksiya: fn.name — bitta harf (f yoki L), fn.args — bir harfli o‘zgaruvchilar (x; x va y; w va b), fn.expr — sintaksisdagi formula: + - * / ^, qavslar, exp, ln, sqrt, sin, cos, sigma; ko‘paytirishni aniq yoz (5*y^2). fn.grad — xuddi shu sintaksisdagi xususiy hosilalar formulalari.',
      'Sonlarni qo‘lda hisoblasa bo‘ladigan qilib tanla: qadam 0.1, 0.25, 0.5; boshlanish — kichik butun sonlar; birinchi qadamlarda — chekli o‘nli kasrlar. 1-daraja — bitta o‘zgaruvchi; 2-daraja — ikki o‘zgaruvchi, chiziqli regressiya (qoldiqlar kvadratlari yig‘indisi ko‘rinishidagi yo‘qotish), inersiya; 3-daraja — qavariq bo‘lmagan funksiyalar, logistik yo‘qotish ln(1 + exp(-x)), Nesterov, Armixo, κ = 100.',
      'answers — sening javoblaring, mashq ularni o‘z hisobi bilan solishtiradi: points — x_1..x_T nuqtalar (koordinatalar massivlari), values — f(x_1)..f(x_T), verdict — monotone | oscillate | stall | diverge yoki bo‘sh, L, mu, kappa, etaMax, etaOpt, q, count, accepted (Armixo qadami). Ishlatilmagan sonlar — 0, massivlar — bo‘sh.',
      'title — qisqa nom (60 belgigacha), story — 0–2 gapli kontekst (masalan, «chiziqli modelning w vazni va b siljishini tanlaymiz»), idea — bitta gap: masala nimaga o‘rgatadi. title, story va idea ga javoblarni yozma. Matndagi formulalar — $…$ ichida (TeX). Ishlatilmagan maydonlar: beta 0, method gd, armijo nollar bilan, ask bo‘sh, digits 3, countFor opt.',
    ].join('\n'),
  };

  const REQ = {
    ru: {
      head: (n) => 'Составь ' + n + ' ' + (n === 1 ? 'задачу' : n < 5 ? 'задачи' : 'задач') + ' для тренажёра «Градиентный спуск».',
      level: (lv, d) => 'Уровень ' + lv + ': ' + d, kinds: 'Форматы (распредели задачи между ними): ', wishes: 'Пожелания ученика: ',
      similar: (s) => 'Сделай задачу того же устройства, что эта, но с другими числами: ', repair: (list) => 'Тренажёр нашёл ошибки в задачах:\n' + list + '\nИсправь эти задачи (остальные оставь как есть) и пришли все задачи заново в том же формате.',
    },
    en: {
      head: (n) => 'Write ' + n + ' problem' + (n === 1 ? '' : 's') + ' for the “Gradient descent” practice page.',
      level: (lv, d) => 'Level ' + lv + ': ' + d, kinds: 'Formats (spread the problems among them): ', wishes: 'Student’s wishes: ',
      similar: (s) => 'Make a problem with the same structure as this one, but with other numbers: ', repair: (list) => 'The trainer found errors in the problems:\n' + list + '\nFix these problems (keep the others as they are) and send all problems again in the same format.',
    },
    uz: {
      head: (n) => '«Gradiyent tushish» mashqi uchun ' + n + ' ta masala tuz.',
      level: (lv, d) => lv + '-daraja: ' + d, kinds: 'Formatlar (masalalarni ular orasida taqsimla): ', wishes: 'O‘quvchining istaklari: ',
      similar: (s) => 'Shu masala tuzilishidagi, lekin boshqa sonli masala tuz: ', repair: (list) => 'Mashq masalalarda xatolar topdi:\n' + list + '\nShu masalalarni tuzat (qolganlarini o‘zgartirma) va barcha masalalarni xuddi shu formatda qaytadan yubor.',
    },
  };
  const DEFAULT_ORDER = { level: 1, kinds: ['steps'], count: 3, wishes: '', custom: null };

  /** Текст запроса к ИИ по настройкам заказа. */
  function buildRequest(order, lang = 'ru', o = {}) {
    const R = REQ[lang] || REQ.ru;
    const L = S(lang);
    const lv = [1, 2, 3].includes(order.level) ? order.level : 1;
    const kinds = (order.kinds || []).filter((k) => KINDS.includes(k));
    const lines = [R.head(Math.max(1, Math.min(6, order.count || 3)))];
    lines.push(R.level(lv, L.levels[lv - 1].desc.replace(/\$/g, '')));
    lines.push(R.kinds + (kinds.length ? kinds : ['steps']).map((k) => k + ' (' + L.kinds[k] + ')').join(', ') + '.');
    if (order.wishes && order.wishes.trim()) lines.push(R.wishes + order.wishes.trim());
    if (o.similar) lines.push(R.similar(o.similar));
    return lines.join('\n');
  }
  function messagesFor(request, lang = 'ru', repair) {
    const msgs = [{ role: 'system', content: SYSTEM[lang] || SYSTEM.ru }, { role: 'user', content: request }];
    if (repair) {
      msgs.push({ role: 'assistant', content: repair.previous });
      msgs.push({ role: 'user', content: (REQ[lang] || REQ.ru).repair(repair.list) });
    }
    return msgs;
  }
  /** JSON из ответа модели (с ```json … ``` или без). */
  function parseJson(text) {
    if (text && typeof text === 'object') return text;
    const s = String(text || '').trim();
    const m = s.match(/```(?:json)?\s*([\s\S]*?)```/);
    const body = m ? m[1] : s;
    try {
      return JSON.parse(body);
    } catch (e) {
      const a = body.indexOf('{');
      const b = body.lastIndexOf('}');
      if (a >= 0 && b > a) {
        try {
          return JSON.parse(body.slice(a, b + 1));
        } catch (e2) {
          return null;
        }
      }
      return null;
    }
  }
  /** Сырая задача для повторной проверки (ссылка «Похожая», резервная копия). */
  function rawOf(p) {
    return {
      kind: p.kind, level: p.level, title: p.title, story: p.story, idea: p.idea, fn: Object.assign({}, p.fn), x0: p.x0.slice(), eta: p.eta, beta: p.beta,
      method: p.method, steps: p.T, verdict: p.verdict, formula: p.formula, theory: p.theory, armijo: p.armijo, ask: p.ask.slice(), digits: p.digits, countFor: p.countFor,
    };
  }

  /* =================================================================================
   * Контекст для наставника и итоговая таблица
   * ================================================================================= */
  const CTX = {
    ru: { problem: 'Задача', kind: 'Формат', mode: 'Режим', step: 'Сейчас ученик на шаге', inputs: 'Что ученик вписал', ref: 'Эталон тренажёра (не выдавай ученику сразу — сначала наводящий вопрос)', none: 'пусто', story: 'Контекст', solved: 'решён', shown: 'показан тренажёром' },
    en: { problem: 'Problem', kind: 'Format', mode: 'Mode', step: 'The student is now on step', inputs: 'What the student entered', ref: 'The trainer’s reference (do not hand it to the student at once — ask a leading question first)', none: 'empty', story: 'Context', solved: 'solved', shown: 'shown by the trainer' },
    uz: { problem: 'Masala', kind: 'Format', mode: 'Rejim', step: 'O‘quvchi hozir shu qadamda', inputs: 'O‘quvchi nima yozdi', ref: 'Mashq namunasi (o‘quvchiga darhol berma — avval yo‘naltiruvchi savol ber)', none: 'bo‘sh', story: 'Kontekst', solved: 'yechilgan', shown: 'mashq ko‘rsatgan' },
  };
  /** Что сейчас на экране: условие, шаги, ввод ученика и эталон — для ИИ-наставника. */
  function contextText(p, lang = 'ru', mode = 'guided') {
    if (!p) return '';
    const C = CTX[lang] || CTX.ru;
    const L = S(lang);
    const s = statement(p, lang);
    const st = p.st || {};
    const lines = [C.problem + ': $' + s.formula + '$. ' + s.task + (s.extra.length ? ' ' + s.extra.join(' ') : ''), C.kind + ': ' + L.kinds[p.kind] + '. ' + C.mode + ': ' + L.modes[mode] + '.'];
    if (p.story) lines.push(C.story + ': ' + p.story);
    const pr = progress(p, mode);
    if (pr.next) {
      const step = plan(p, mode, lang).find((x) => x.key === pr.next);
      lines.push(C.step + ': ' + step.title + '.');
    }
    const steps = plan(p, mode, lang);
    const ins = [];
    const refs = [];
    for (const step of steps) {
      const okv = (st.ok || {})[step.key];
      for (const f of step.fields) {
        const v = (st.in || {})[f.key];
        const val = f.type === 'choice' ? (f.role === 'verdict' ? L.verdicts[f.value] : f.value === 'yes' ? L.yes : L.no) : f.type === 'expr' ? D_gtext(p, f.i) : num(f.value, lang, 6);
        if (v && String(v).trim()) ins.push(step.title + ': ' + (f.lhs ? '$' + f.lhs + '$ = ' : '') + String(v).slice(0, 60) + (okv === 1 ? ' (' + C.solved + ')' : okv === 2 ? ' (' + C.shown + ')' : ''));
        refs.push(step.title + ': ' + (f.lhs ? '$' + f.lhs + '$ = ' : '') + val);
      }
    }
    lines.push(C.inputs + ': ' + (ins.length ? '\n' + ins.join('\n') : C.none));
    lines.push(C.ref + ':\n' + refs.join('\n'));
    return lines.join('\n');
  }
  const D_gtext = (p, i) => {
    const D = data(p);
    return D ? D.F.gtext(i) : '';
  };

  /** Таблица итогов задачи (после решения): строки t, x_t, f(x_t), ‖∇f(x_t)‖ — шаги задачи и ещё несколько. */
  function summaryRows(p, extra = 5) {
    const D = data(p);
    if (!D || !D.long) return [];
    // добавленные шаги: в таблице — только пройденные; пока есть непройденный, «что было бы дальше» не показываем
    const ok = (p.st && p.st.ok) || {};
    const total = totalSteps(p);
    let open = p.T || 0;
    while (open < total && (ok['it' + open] === 1 || ok['it' + open] === 2)) open++;
    const T = open < total ? open : Math.min(D.long.X.length - 1, total + extra);
    const rows = [];
    for (let t = 0; t <= T; t++) {
      const P = D.long.X[t];
      rows.push({ t, P, f: D.long.Fv[t], g: Math.sqrt(norm2(D.F.g(P))), mine: t <= total, extra: t > (p.T || 0) && t <= total });
    }
    return rows;
  }

  const pure = {
    ID, KINDS, VERDICTS, ASKS, MODES, STR, WRONG, TX, HINT, VERR, SYSTEM, SCHEMA, REQ, DEFAULT_ORDER,
    num, ntex, exactTex, fracOf, ptex, ptxt, eigSym, solve, compileFn, quadInfo, iterate, classify, theory, qOf, stepsTo, armijoRun,
    data, plan, hasModes, MORE_MAX, moreOf, totalSteps, canMore, near, parseNum, decimals, check, checkExpr, whyWrong, carried, statement, stepIntro, hints, explain, names,
    NUDGE, HINT2, MEAN, HOWTO, CTXS, nudge, meaning, howto, gfTex, context, evalField, evalTex, evalMessage, nameOf, literalDecimals,
    FHELP, helpKey, exprFor, fieldHelp,
    validate, bankProblems, stOf, progress, starsFor, statusOf, buildRequest, messagesFor, parseJson, rawOf, contextText, summaryRows, rangesOf,
  };
  MC.gdTrainer = MC.gdTrainer || {};
  MC.gdTrainer._pure = pure;
})(typeof window !== 'undefined' ? window : globalThis);
