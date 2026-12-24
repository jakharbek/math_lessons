/* =====================================================================================
 * Тренажёр «Предел»: лаборатория «Тест предела» (MC.limitLab) — раздел #limit-test, <div id="lm-test">.
 *
 *   calc — «Любой предел»: функция и точка ученика, разбор движком и форматы, в которых это решают вручную;
 *   eps  — «Игра ε–δ»: противник выбирает точность, ученик — окно; у скачка и колебания выиграть нельзя;
 *   race — «Кто быстрее»: логарифм, степень и экспонента, места последнего обгона;
 *   comp — «Где ломается компьютер»: одна и та же функция в двух записях и ошибка каждой при малых x;
 *   path — «Дорога к точке»: угол прямой, парабола и разброс значений на окружности;
 *   seq  — «Когда хватит шагов»: номер N(ε) у последовательностей с разной скоростью.
 * Выводы (say.*) собираются из посчитанных чисел. cardLink(p, ctx) — кнопка карточки задачи: открывает подходящую вкладку
 * с её данными. Чистая часть работает в Node.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const K = MC.lossKit;
  const { pick, tex, txt } = K;
  const S = MC.limSeries;
  const { ruForm } = MC.limitTexts;
  const R = String.raw;
  const doc = root.document;

  /* ------------------------------------ игра ε–δ ------------------------------------ */
  const GAME = {
    hole: { a: 1, L: 2, R: 1, f: (x) => (x * x - 1) / (x - 1), tex: R`\dfrac{x^2-1}{x-1}` },
    para: { a: 2, L: 4, R: 1.5, f: (x) => x * x, tex: 'x^2' },
    sinc: { a: 0, L: 1, R: 3, f: (x) => Math.sin(x) / x, tex: R`\dfrac{\sin x}{x}` },
    damp: { a: 0, L: 0, R: 1, f: (x) => x * Math.sin(1 / x), tex: R`x\,\sin\dfrac1x` },
    jump: { a: 0, L: 1, R: 1.5, f: (x) => (x < 0 ? 0 : 1 + x / 2), tex: R`\begin{cases}0,&x<0\\1+\tfrac{x}{2},&x>0\end{cases}` },
    osc: { a: 0, L: 0, R: 1, f: (x) => Math.sin(1 / x), tex: R`\sin\dfrac1x` },
  };
  /** Данные открытой задачи: игра (многочлен, точка, предел) и дорога (функция двух переменных); null — задачи ещё не было. */
  function ownGame(p) {
    const M = MC.limit.dataOf({ kind: 'eps', eps: p.eps }).lm;
    return { a: M.pt.v, L: M.L.v, R: 1.5, f: (x) => MC.limit.ev(M.f, { x }), tex: MC.expr.toTeX(M.f, MC.lang === 'en' ? '.' : ','), eps: p.eps.eps };
  }
  function ownLane(p) {
    const { ast } = MC.limit.comp(p.path.f, ['x', 'y']);
    return { ast, F: (x, y) => MC.limit.ev(ast, { x, y }), tex: MC.expr.toTeX(ast, MC.lang === 'en' ? '.' : ',') };
  }
  /** Наибольшая ошибка |f − L| в окне 0 < |x − a| < δ. */
  function worst(g, d) {
    let m = 0;
    const N = 3000;
    for (let i = 0; i < N; i++) { const h = d * (1 - i / N) * (1 - 1e-9); for (const s of [-1, 1]) { const y = g.f(g.a + s * h); if (Number.isFinite(y)) m = Math.max(m, Math.abs(y - g.L)); } }
    return m;
  }
  /** Самое широкое годное окно: от точки наружу до первого выхода из полосы; 0 — годных нет. */
  function widest(g, eps) {
    const bad = (h) => [-1, 1].some((s) => Math.abs(g.f(g.a + s * h) - g.L) >= eps);
    let prev = 1e-7;
    if (bad(prev) || worst(g, 1e-6) >= eps) return 0;
    const N = 20000;
    for (let i = 1; i <= N; i++) {
      const h = g.R * 1e-6 ** (1 - i / N);
      if (bad(h)) { let [lo, hi] = [prev, h]; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (bad(m)) hi = m; else lo = m; } return lo; }
      prev = h;
    }
    return g.R;
  }

  /* ------------------------------------ гонка ------------------------------------ */
  /** Логарифмы по основанию 10 значений ln x, x^p, e^{kx} — чтобы сравнивать огромные числа. */
  const RACE = { ln: (x) => Math.log10(Math.log(x)), pow: (x, p) => p * Math.log10(x), exp: (x, p, k) => (k * x) / Math.LN10 };
  /** Последнее x > 1, где u = c·ln x пересекает x: наибольший корень x = c ln x; null — корней нет (c < e). */
  function lastRoot(c) {
    if (c < Math.E) return null;
    let x = c * Math.log(c) + c;
    for (let i = 0; i < 400; i++) { const y = c * Math.log(x); if (Math.abs(y - x) < 1e-13 * x) break; x = y; }
    return x;
  }
  function race(p, k) {
    const a = lastRoot(1 / p); // ln x = x^p ⇔ v = (1/p) ln v, v = ln x
    const e = lastRoot(p / k); // x^p = e^{kx} ⇔ x = (p/k) ln x
    return { p, k, lnPow: a == null ? null : a / Math.LN10, powExp: e }; // lnPow — показатель десятки
  }

  /* ------------------------------------ компьютер ------------------------------------ */
  const sin2 = (x) => Math.sin(x / 2);
  const COMP = {
    cos: { L: 0.5, bad: (x) => (1 - Math.cos(x)) / (x * x), good: (x) => (2 * sin2(x) * sin2(x)) / (x * x), tb: R`\dfrac{1-\cos x}{x^2}`, tg: R`\dfrac{2\sin^2\frac{x}{2}}{x^2}` },
    exp: { L: 1, bad: (x) => (Math.exp(x) - 1) / x, good: (x) => Math.expm1(x) / x, tb: R`\dfrac{e^x-1}{x}`, tg: R`\dfrac{\mathrm{expm1}(x)}{x}` },
    ln: { L: 1, bad: (x) => Math.log(1 + x) / x, good: (x) => Math.log1p(x) / x, tb: R`\dfrac{\ln(1+x)}{x}`, tg: R`\dfrac{\mathrm{log1p}(x)}{x}` },
    root: { L: 0.5, bad: (x) => (Math.sqrt(1 + x) - 1) / x, good: (x) => 1 / (Math.sqrt(1 + x) + 1), tb: R`\dfrac{\sqrt{1+x}-1}{x}`, tg: R`\dfrac{1}{\sqrt{1+x}+1}` },
  };
  function breakdown(id) {
    const q = COMP[id];
    const rows = Array.from({ length: 16 }, (_, i) => { const x = Number('1e-' + (i + 1)); return { k: i + 1, x, bad: q.bad(x), good: q.good(x), eb: Math.abs(q.bad(x) - q.L), eg: Math.abs(q.good(x) - q.L) }; });
    const best = rows.reduce((a, b) => (b.eb < a.eb ? b : a));
    const dead = rows.find((r) => r.k > best.k && r.eb > 0.1 * q.L) || null;
    return { q, rows, best, dead };
  }

  /* ------------------------------------ дороги ------------------------------------ */
  const LANE = {
    xy: { F: (x, y) => (x * y) / (x * x + y * y), tex: R`\dfrac{xy}{x^2+y^2}` },
    trap: { F: (x, y) => (x * x * y) / (x ** 4 + y * y), tex: R`\dfrac{x^2y}{x^4+y^2}` },
    good: { F: (x, y) => (x * x * y) / (x * x + y * y), tex: R`\dfrac{x^2y}{x^2+y^2}` },
    diff: { F: (x, y) => (x * x - y * y) / (x * x + y * y), tex: R`\dfrac{x^2-y^2}{x^2+y^2}` },
  };
  const way = (deg, par) => { const [c, s] = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)]; return par ? (t) => [t, par * t * t] : (t) => [t * c, t * s]; };
  /** Разброс значений на окружности радиуса r: наибольшее минус наименьшее. */
  function spread(F, r) {
    let [lo, hi] = [Infinity, -Infinity];
    const see = (y) => { if (Number.isFinite(y)) { lo = Math.min(lo, y); hi = Math.max(hi, y); } };
    for (let i = 0; i < 3600; i++) { const a = (i * Math.PI) / 1800; see(F(r * Math.cos(a), r * Math.sin(a))); }
    // узкие долины у осей (x²y/(x⁴+y²)): углы порядка r
    for (let i = -400; i <= 400; i++) { const a = Math.sign(i) * 10 ** (-Math.abs(i) / 50); [0, Math.PI / 2, Math.PI, 1.5 * Math.PI].forEach((b) => see(F(r * Math.cos(a + b), r * Math.sin(a + b)))); }
    return { lo, hi, d: hi - lo };
  }
  /** Куда функция приходит по прямой и по параболе: число либо 'inf' | '-inf' | 'none' | 'undef' (только у функции ученика). */
  function lane(id, deg, par) {
    const { F, ast } = typeof id === 'string' ? LANE[id] : id;
    const lead = (P, x, y) => { // P — путь числами: проверить, есть ли там функция; x, y — он же формулой
      const X = MC.expr;
      if (![1e-2, -1e-2, 1e-3, -1e-3].some((t) => Number.isFinite(F(...P(t))))) return 'undef';
      const q = S.limit(X.simplify(X.substitute(ast, { x: { t: 'paren', a: x }, y: { t: 'paren', a: y } })), { v: 0 }, { v: 't' });
      return q.kind === 'num' ? (Math.abs(q.v) < 1e-9 ? 0 : q.v) : q.kind === 'inf' || q.kind === '-inf' ? q.kind : 'none';
    };
    const at = (s) => MC.expr.compile(s, ['t']).ast;
    const near = (v) => +v.toFixed(12); // cos 90° = 0, а cos 45° = sin 45° — без шума последних знаков
    const num = (v) => '(' + near(v).toFixed(12) + ')';
    if (ast) {
      const a = (deg * Math.PI) / 180;
      const [c, s] = [near(Math.cos(a)), near(Math.sin(a))];
      return { line: lead((t) => [c * t, s * t], at(num(Math.cos(a)) + '*t'), at(num(Math.sin(a)) + '*t')), para: lead(way(0, par), at('t'), at(num(par) + '*t^2')), rs: [1, 0.1, 0.01, 0.001].map((r) => Object.assign({ r }, spread(F, r))) };
    }
    const along = (P) => { const t = 1e-7; const [x, y] = P(t); const v = F(x, y); return Math.abs(v) < 1e-5 ? 0 : v; };
    return { line: along(way(deg, 0)), para: along(way(0, par)), rs: [1, 0.1, 0.01, 0.001].map((r) => Object.assign({ r }, spread(F, r))) };
  }

  /* ------------------------------------ последовательности ------------------------------------ */
  const SEQ = {
    euler: { L: Math.E, tex: R`\left(1+\dfrac1n\right)^{n}`, a: (n) => Math.exp(n * Math.log1p(1 / n)) },
    gd: { L: 3, tex: R`w_n = 3+4(1-2\eta)^n`, a: (n, o) => 3 + 4 * (1 - 2 * o.eta) ** n },
    newton: { L: Math.SQRT2, tex: R`w_{n+1}=\dfrac12\left(w_n+\dfrac{2}{w_n}\right),\ w_1=3`, a: (n) => { let w = 3; for (let i = 1; i < Math.min(n, 40); i++) w = (w + 2 / w) / 2; return w; } },
    harm: { L: null, tex: R`1+\dfrac12+\dots+\dfrac1n`, a: (n) => { if (n > 2000) return Math.log(n) + 0.5772156649015329 + 1 / (2 * n); let s = 0; for (let i = 1; i <= n; i++) s += 1 / i; return s; } },
  };
  const EPS = [0.1, 0.01, 0.001, 0.0001];
  /** Для каждой точности — номер, с которого все члены в полосе; null — такого нет. */
  function steps(id, o) {
    const q = SEQ[id];
    if (q.L == null) return EPS.map(() => null);
    if (id === 'gd') { const c = Math.abs(1 - 2 * o.eta); return EPS.map((e) => { if (c >= 1 - 1e-12) return null; if (c < 1e-12) return 1; let n = Math.max(1, Math.floor(Math.log(e / 4) / Math.log(c)) - 1); while (4 * c ** n >= e) n++; while (n > 1 && 4 * c ** (n - 1) < e) n--; return n; }); }
    return EPS.map((e) => { let n = 1; while (Math.abs(q.a(n, o) - q.L) >= e) n++; return n; }); // отклонение здесь убывает
  }

  /* ------------------------------------ выводы ------------------------------------ */
  const say = {
    eps(id, eps, d, lang) {
      const g = typeof id === 'string' ? GAME[id] : id;
      const [w, m] = [worst(g, d), widest(g, eps)];
      const f = (v, k = 4) => tex(v, lang, k);
      const head = w < eps ? [`Раунд ваш: в окне $\\delta=${f(d)}$ наибольшая ошибка $${f(w)}$, это меньше $\\varepsilon=${f(eps)}$.`, `The round is yours: in the window $\\delta=${f(d)}$ the largest error is $${f(w)}$, less than $\\varepsilon=${f(eps)}$.`, `Raund sizniki: $\\delta=${f(d)}$ oynada eng katta xato $${f(w)}$, bu $\\varepsilon=${f(eps)}$ dan kichik.`]
        : [`Окно $\\delta=${f(d)}$ не подходит: внутри него ошибка доходит до $${f(w)}$, а разрешено меньше $${f(eps)}$.`, `The window $\\delta=${f(d)}$ does not fit: inside it the error reaches $${f(w)}$, while less than $${f(eps)}$ is allowed.`, `$\\delta=${f(d)}$ oyna mos emas: uning ichida xato $${f(w)}$ ga yetadi, ruxsat etilgani esa $${f(eps)}$ dan kichik.`];
      const far = m >= g.R;
      const tail = m === 0 ? [' Здесь не поможет никакое окно: сколько ни сужай, ошибка остаётся. Число $L$ пределом не является.', ' No window will help here: however narrow it is, the error stays. The number $L$ is not the limit.', ' Bu yerda hech qanday oyna yordam bermaydi: qancha toraytirmang, xato qoladi. $L$ soni limit emas.']
        : far ? [' При такой точности годится всё, что видно на рисунке.', ' With this accuracy everything visible in the figure will do.', ' Bunday aniqlikda rasmda ko‘ringanining hammasi bo‘ladi.']
          : [` Самое широкое годное окно — около $${f(m)}$. Попросите точность поменьше, и окно придётся сузить.`, ` The widest suitable window is about $${f(m)}$. Ask for a finer accuracy, and the window has to shrink.`, ` Eng keng mos oyna taxminan $${f(m)}$. Aniqroq so‘rang — oynani toraytirishga to‘g‘ri keladi.`];
      return pick(lang, head) + pick(lang, tail);
    },
    race(r, lang) {
      const f = (v, k = 3) => tex(+(+v).toPrecision(4), lang, k);
      const big = (e) => (e < 5 ? f(10 ** e, 1) : '10^{' + tex(+e.toPrecision(4), lang, 1) + '}');
      const [pw, ek] = [r.p === 1 ? 'x' : 'x^{' + f(r.p) + '}', 'e^{' + (r.k === 1 ? '' : f(r.k)) + 'x}'];
      const a = r.lnPow == null ? [`$${pw}$ больше логарифма при всех $x>1$.`, `$${pw}$ is larger than the logarithm for all $x>1$.`, `$${pw}$ barcha $x>1$ da logarifmdan katta.`]
        : [`Степень $${pw}$ окончательно обгоняет логарифм при $x\\approx ${big(r.lnPow)}$; перед этим логарифм был впереди.`, `The power $${pw}$ overtakes the logarithm for good at $x\\approx ${big(r.lnPow)}$; before that the logarithm was ahead.`, `$${pw}$ daraja logarifmni $x\\approx ${big(r.lnPow)}$ da butunlay quvib o‘tadi; undan oldin logarifm oldinda edi.`];
      const b = r.powExp == null ? [` Экспонента $${ek}$ обгоняет степень сразу и больше не уступает.`, ` The exponential $${ek}$ is ahead of the power from the start and never gives way.`, ` $${ek}$ eksponenta darajadan boshidanoq oldinda va boshqa bo‘shashmaydi.`]
        : [` Экспонента $${ek}$ в последний раз обгоняет степень при $x\\approx ${f(r.powExp, 1)}$.`, ` The exponential $${ek}$ overtakes the power for the last time at $x\\approx ${f(r.powExp, 1)}$.`, ` $${ek}$ eksponenta darajani oxirgi marta $x\\approx ${f(r.powExp, 1)}$ da quvib o‘tadi.`];
      const c = [' Числа сдвигают место обгона, но не порядок: на бесконечности логарифм медленнее степени, степень медленнее экспоненты.', ' The numbers shift the place of overtaking but not the order: at infinity the logarithm is slower than the power, and the power is slower than the exponential.', ' Sonlar quvib o‘tish joyini suradi, tartibni esa o‘zgartirmaydi: cheksizlikda logarifm darajadan, daraja esa eksponentadan sekin.'];
      return pick(lang, a) + pick(lang, b) + pick(lang, c);
    },
    comp(B, lang) {
      const f = (v) => tex(v, lang, 4);
      const last = B.rows[B.rows.length - 1];
      const a = [`Точнее всего первая запись при $x=10^{-${B.best.k}}$: ошибка $${pow10(B.best.eb, lang)}$. Дальше она становится хуже, хотя мы ближе к точке.`, `The first formula is most accurate at $x=10^{-${B.best.k}}$: the error is $${pow10(B.best.eb, lang)}$. Beyond that it gets worse although we are closer to the point.`, `Birinchi yozuv $x=10^{-${B.best.k}}$ da eng aniq: xato $${pow10(B.best.eb, lang)}$. Undan keyin nuqtaga yaqinroq bo‘lsak ham, u yomonlashadi.`];
      const b = B.dead ? [` При $x=10^{-${B.dead.k}}$ вместо $${f(B.q.L)}$ компьютер выдаёт $${f(B.dead.bad)}$: разность почти равных чисел съела все знаки.`, ` At $x=10^{-${B.dead.k}}$ instead of $${f(B.q.L)}$ the computer gives $${f(B.dead.bad)}$: the difference of almost equal numbers has eaten all the digits.`, ` $x=10^{-${B.dead.k}}$ da $${f(B.q.L)}$ o‘rniga kompyuter $${f(B.dead.bad)}$ beradi: deyarli teng sonlar ayirmasi barcha raqamlarni yo‘q qildi.`] : ['', '', ''];
      const c = [` Вторая запись — та же функция, но без вычитания близких чисел. При $x=10^{-16}$ её ошибка $${pow10(last.eg, lang)}$.`, ` The second formula is the same function without subtracting close numbers. At $x=10^{-16}$ its error is $${pow10(last.eg, lang)}$.`, ` Ikkinchi yozuv — o‘sha funksiya, lekin yaqin sonlarni ayirmasdan. $x=10^{-16}$ da uning xatosi $${pow10(last.eg, lang)}$.`];
      return pick(lang, a) + pick(lang, b) + pick(lang, c);
    },
    path(id, Q, deg, par, lang) {
      const f = (v) => tex(v, lang, 4);
      const [r1, r4] = [Q.rs[0], Q.rs[3]];
      const same = Math.abs(Q.line - Q.para) < 1e-4;
      const odd = [Q.line, Q.para].some((v) => typeof v === 'string');
      const goes = (v) => pick(lang, typeof v === 'number' ? [`приходит к $${f(v)}$`, `comes to $${f(v)}$`, `$${f(v)}$ ga keladi`] : { inf: ['уходит в $+\\infty$', 'goes to $+\\infty$', '$+\\infty$ ga ketadi'], '-inf': ['уходит в $-\\infty$', 'goes to $-\\infty$', '$-\\infty$ ga ketadi'], none: ['не приходит ни к одному числу', 'comes to no single number', 'hech bir songa kelmaydi'], undef: ['не определена', 'is undefined', 'aniqlanmagan'] }[v]);
      const lost = [Q.line, Q.para].some((v) => typeof v === 'string' && v !== 'undef');
      const a = odd ? [`По прямой функция ${goes(Q.line)}, по параболе ${goes(Q.para)}.${lost ? ' Значит, предела-числа нет.' : ''}`, `Along the line the function ${goes(Q.line)}, along the parabola it ${goes(Q.para)}.${lost ? ' So there is no finite limit.' : ''}`, `To‘g‘ri chiziq bo‘ylab funksiya ${goes(Q.line)}, parabola bo‘ylab ${goes(Q.para)}.${lost ? ' Demak, chekli limit yo‘q.' : ''}`]
        : same ? [`На прямой и на параболе функция приходит к одному числу $${f(Q.line)}$. Это ещё не доказательство: дорог бесконечно много.`, `Along the line and along the parabola the function comes to one number $${f(Q.line)}$. This is no proof yet: there are infinitely many roads.`, `To‘g‘ri chiziq va parabola bo‘ylab funksiya bitta $${f(Q.line)}$ songa keladi. Bu hali isbot emas: yo‘llar cheksiz ko‘p.`]
        : [`По прямой функция приходит к $${f(Q.line)}$, по параболе — к $${f(Q.para)}$. Два разных ответа, значит, предела нет.`, `Along the line the function comes to $${f(Q.line)}$, along the parabola to $${f(Q.para)}$. Two different answers mean there is no limit.`, `To‘g‘ri chiziq bo‘ylab funksiya $${f(Q.line)}$ ga, parabola bo‘ylab $${f(Q.para)}$ ga keladi. Ikki xil javob — demak, limit yo‘q.`];
      const [d1, d2, d3, d4] = Q.rs.map((r) => r.d);
      // разброс исчезает: почти ноль, упал в 50 раз или стабильно убывает на каждом шаге (как √r)
      const gone = d4 < 1e-9 || d4 < 0.02 * d1 || (d3 < 0.6 * d2 && d4 < 0.6 * d3);
      const b = gone && lost ? ['', '', ''] : gone ? [` Разброс на окружности падает вместе с радиусом: от $${f(r1.d)}$ до $${f(r4.d)}$. Он убывает сразу на всех дорогах, поэтому предел есть.`, ` The spread on the circle falls together with the radius: from $${f(r1.d)}$ to $${f(r4.d)}$. It decreases on all the roads at once, so the limit exists.`, ` Aylanadagi tarqoqlik radius bilan birga kamayadi: $${f(r1.d)}$ dan $${f(r4.d)}$ gacha. U barcha yo‘llarda birdaniga kamayadi, shuning uchun limit bor.`]
        : [` Разброс на окружности не исчезает: при $r=${f(r4.r)}$ он всё ещё $${f(r4.d)}$. Рядом с точкой живут разные значения, и предела нет.`, ` The spread on the circle does not vanish: at $r=${f(r4.r)}$ it is still $${f(r4.d)}$. Different values live next to the point, and there is no limit.`, ` Aylanadagi tarqoqlik yo‘qolmaydi: $r=${f(r4.r)}$ da u hali ham $${f(r4.d)}$. Nuqta yonida turli qiymatlar bor va limit yo‘q.`];
      return pick(lang, a) + pick(lang, b);
    },
    seq(id, N, o, lang) {
      const f = (v) => tex(v, lang, 4);
      if (id === 'harm') return pick(lang, [`Слагаемые идут к нулю, а сумма не останавливается: после миллиона слагаемых она равна $${tex(SEQ.harm.a(1e6), lang, 2)}$, после миллиарда — $${tex(SEQ.harm.a(1e9), lang, 2)}$. Предела-числа нет, хотя рост почти незаметен.`, `The terms go to zero, yet the sum does not stop: after a million terms it is $${tex(SEQ.harm.a(1e6), lang, 2)}$, after a billion $${tex(SEQ.harm.a(1e9), lang, 2)}$. There is no finite limit, although the growth is hardly visible.`, `Qo‘shiluvchilar nolga boradi, yig‘indi esa to‘xtamaydi: million haddan keyin u $${tex(SEQ.harm.a(1e6), lang, 2)}$, milliarddan keyin $${tex(SEQ.harm.a(1e9), lang, 2)}$. O‘sish deyarli sezilmasa ham, chekli limit yo‘q.`]);
      if (id === 'euler') return pick(lang, [`Каждый следующий верный знак стоит в 10 раз больше шагов: $${N[0]},\\ ${N[1]},\\ ${N[2]},\\ ${N[3]}$. Так сходятся последовательности с ошибкой порядка $\\frac1n$ — медленно.`, `Every next correct digit costs 10 times more steps: $${N[0]},\\ ${N[1]},\\ ${N[2]},\\ ${N[3]}$. This is how sequences with an error of the order $\\frac1n$ converge: slowly.`, `Har bir keyingi to‘g‘ri raqam 10 marta ko‘p qadam turadi: $${N[0]},\\ ${N[1]},\\ ${N[2]},\\ ${N[3]}$. Xatosi $\\frac1n$ tartibidagi ketma-ketliklar shunday yaqinlashadi — sekin.`]);
      if (id === 'newton') return pick(lang, [`Четырёх знаков хватает уже к члену $w_{${N[3]}}$: на каждом шаге ошибка возводится в квадрат, и число верных знаков примерно удваивается.`, `Four digits are reached already at the term $w_{${N[3]}}$: at every step the error is squared, and the count of correct digits roughly doubles.`, `To‘rt raqamga $w_{${N[3]}}$ hadidayoq yetiladi: har qadamda xato kvadratga ko‘tariladi va to‘g‘ri raqamlar soni taxminan ikki baravar ko‘payadi.`]);
      const q = 1 - 2 * o.eta;
      if (Math.abs(q) < 1e-12) return pick(lang, ['Множитель равен нулю: спуск попадает в минимум за один шаг. Для параболы это лучший темп.', 'The factor is zero: the descent hits the minimum in one step. For a parabola this is the best rate.', 'Ko‘paytuvchi nolga teng: tushish minimumga bir qadamda yetadi. Parabola uchun bu eng yaxshi tezlik.']);
      if (Math.abs(q) > 1 + 1e-12) return pick(lang, [`Множитель $1-2\\eta=${f(q)}$ по модулю больше единицы: отклонение растёт, предела нет. Обучение разошлось.`, `The factor $1-2\\eta=${f(q)}$ exceeds one in absolute value: the deviation grows, there is no limit. Training has diverged.`, `$1-2\\eta=${f(q)}$ ko‘paytuvchi moduli birdan katta: og‘ish o‘sadi, limit yo‘q. O‘qitish uzoqlashdi.`]);
      if (Math.abs(q) > 1 - 1e-12) return pick(lang, ['Множитель равен $-1$: вес вечно прыгает между двумя точками, и предела нет.', 'The factor is $-1$: the weight jumps between two points forever, and there is no limit.', 'Ko‘paytuvchi $-1$ ga teng: vazn abadiy ikki nuqta orasida sakraydi va limit yo‘q.']);
      const cost = Math.log(0.1) / Math.log(Math.abs(q));
      const c1 = +cost.toFixed(1);
      const nc = '$' + tex(cost, lang, 1) + '$';
      return pick(lang, [`Отклонение каждый шаг умножается на $${f(q)}$. Поэтому каждый новый верный знак стоит одинаково — примерно ${nc} ${ruForm(c1, 'шаг', 'шага', 'шагов')}.${q < 0 ? ' Множитель отрицательный: вес подходит к минимуму, перескакивая через него.' : ''}`, `Every step multiplies the deviation by $${f(q)}$. So every new correct digit costs the same: about ${nc} ${c1 === 1 ? 'step' : 'steps'}.${q < 0 ? ' The factor is negative: the weight approaches the minimum jumping over it.' : ''}`, `Har qadamda og‘ish $${f(q)}$ ga ko‘paytiriladi. Shuning uchun har bir yangi to‘g‘ri raqam bir xil turadi: taxminan ${nc} qadam.${q < 0 ? ' Ko‘paytuvchi manfiy: vazn minimumga undan sakrab o‘tib yaqinlashadi.' : ''}`]);
    },
  };
  /** Малое число одной-двумя цифрами: 6,1·10⁻⁹. */
  function pow10(v, lang) {
    if (v === 0) return '0';
    const [m, e] = v.toExponential(1).split('e');
    const t = lang === 'en' ? m : m.replace('.', '{,}');
    return Number(e) >= -2 ? tex(+v.toPrecision(2), lang, 6) : t + R`\cdot 10^{` + Number(e) + '}';
  }

  const T = {
    tabsL: ['Опыты лаборатории', 'Experiments of the lab', 'Laboratoriya tajribalari'],
    tabs: { calc: ['Любой предел', 'Any limit', 'Istalgan limit'], eps: ['Игра ε–δ', 'The ε–δ game', 'ε–δ o‘yini'], race: ['Кто быстрее', 'Who is faster', 'Kim tezroq'], comp: ['Где ломается компьютер', 'Where the computer breaks', 'Kompyuter qayerda buziladi'], path: ['Дорога к точке', 'The road to the point', 'Nuqtaga yo‘l'], seq: ['Когда хватит шагов', 'How many steps are enough', 'Nechta qadam yetadi'] },
    lead: {
      calc: ['Впишите свою функцию и точку. Тренажёр скажет, что даёт подстановка, куда функция идёт с каждой стороны и с какой скоростью, и предложит решить этот предел по шагам.', 'Type your own function and point. The trainer tells what substitution gives, where the function goes on each side and how fast, and offers to solve this limit step by step.', 'O‘z funksiyangiz va nuqtangizni yozing. Trenajyor qo‘yish nima berishini, funksiya har tomondan qayerga va qanday tezlikda borishini aytadi va bu limitni qadamma-qadam yechishni taklif qiladi.'],
      eps: ['Противник называет точность $\\varepsilon$. Подберите окно $\\delta$, внутри которого график не выходит из полосы. Если ответ найдётся на любую точность, предел доказан.', 'The opponent names the accuracy $\\varepsilon$. Find a window $\\delta$ inside which the graph does not leave the band. If there is an answer to every accuracy, the limit is proved.', 'Raqib $\\varepsilon$ aniqlikni aytadi. Ichida grafik yo‘lakdan chiqmaydigan $\\delta$ oynani tanlang. Istalgan aniqlikka javob topilsa, limit isbotlangan.'],
      race: ['Все три функции уходят в бесконечность. Шкала на рисунке — число цифр (десятичный логарифм значения), поэтому видны и миллионы, и числа с сотней нулей.', 'All three functions go to infinity. The scale of the figure is the number of digits (the decimal logarithm of the value), so both millions and numbers with a hundred zeros are visible.', 'Uchala funksiya ham cheksizlikka ketadi. Rasmdagi shkala — raqamlar soni (qiymatning o‘nli logarifmi), shuning uchun millionlar ham, yuzta nolli sonlar ham ko‘rinadi.'],
      comp: ['Проверка числом хороша, пока компьютер не начинает вычитать почти равные числа. Одна линия — обычная запись формулы, другая — та же функция без потери знаков.', 'A numerical check is good until the computer starts subtracting almost equal numbers. One line is the usual formula, the other is the same function without losing digits.', 'Son bilan tekshirish kompyuter deyarli teng sonlarni ayira boshlaguncha yaxshi. Bir chiziq — odatdagi formula, ikkinchisi — raqam yo‘qotmaydigan o‘sha funksiya.'],
      path: ['Поверните прямую, поменяйте крутизну параболы и посмотрите, к какому числу приводит каждая дорога. Таблица показывает разброс значений на окружностях вокруг точки.', 'Turn the line, change the steepness of the parabola and see to which number each road leads. The table shows the spread of the values on circles around the point.', 'To‘g‘ri chiziqni buring, parabola tikligini o‘zgartiring va har bir yo‘l qaysi songa olib borishini ko‘ring. Jadval nuqta atrofidagi aylanalarda qiymatlar tarqoqligini ko‘rsatadi.'],
      seq: ['Предел есть у многих последовательностей, но доходят они до него с разной скоростью. Таблица показывает, с какого номера соблюдается каждая точность.', 'Many sequences have a limit, but they reach it at different speeds. The table shows from which number each accuracy holds.', 'Ko‘p ketma-ketliklarning limiti bor, lekin unga turli tezlikda yetadi. Jadval har bir aniqlik qaysi raqamdan bajarilishini ko‘rsatadi.'],
    },
    f: ['Функция', 'Function', 'Funksiya'], a: ['Точка: число, 0+, inf', 'Point: a number, 0+, inf', 'Nuqta: son, 0+, inf'], win: ['Размах окна', 'Width of the window', 'Oyna kengligi'], ex: ['Примеры:', 'Examples:', 'Misollar:'],
    fn: ['Функция', 'Function', 'Funksiya'], eps: ['Точность $\\varepsilon$', 'Accuracy $\\varepsilon$', 'Aniqlik $\\varepsilon$'], del: ['Ваше окно $\\delta$', 'Your window $\\delta$', 'Sizning oynangiz $\\delta$'], tight: ['Противник: точнее в 2 раза', 'Opponent: twice as fine', 'Raqib: 2 marta aniqroq'], fit: ['Подобрать окно', 'Find a window', 'Oyna tanlash'],
    p: ['Степень $p$', 'Power $p$', 'Daraja $p$'], k: ['Экспонента: $k$', 'Exponential: $k$', 'Eksponenta: $k$'], span: ['Показать до', 'Show up to', 'Ko‘rsatish chegarasi'], dig: ['цифр', 'digits', 'raqam'], ratio: ['отношение', 'ratio', 'nisbat'],
    naive: ['обычная запись', 'the usual formula', 'odatdagi yozuv'], safe: ['без вычитания близких чисел', 'without subtracting close numbers', 'yaqin sonlarni ayirmasdan'], errAx: ['lg ошибки', 'lg of the error', 'xato lg'],
    line: ['Угол прямой', 'Angle of the line', 'Chiziq burchagi'], par: ['Парабола $y=cx^2$, $c$', 'Parabola $y=cx^2$, $c$', 'Parabola $y=cx^2$, $c$'], near: ['Подвести точки ближе', 'Bring the points closer', 'Nuqtalarni yaqinlashtirish'], rad: ['Радиус', 'Radius', 'Radius'], lo: ['Наименьшее', 'Smallest', 'Eng kichik'], hi: ['Наибольшее', 'Largest', 'Eng katta'], sp: ['Разброс', 'Spread', 'Tarqoqlik'], lnL: ['прямая', 'line', 'to‘g‘ri chiziq'], prL: ['парабола', 'parabola', 'parabola'], pos: ['больше нуля', 'positive', 'noldan katta'], neg: ['меньше нуля', 'negative', 'noldan kichik'],
    eta: ['Темп обучения $\\eta$', 'Learning rate $\\eta$', 'O‘qitish tezligi $\\eta$'], acc: ['Точность', 'Accuracy', 'Aniqlik'], from: ['Номер $N$', 'Number $N$', '$N$ raqam'], never: ['никогда', 'never', 'hech qachon'], terms: ['члены', 'terms', 'hadlar'], lim: ['предел', 'the limit', 'limit'], band: ['полоса ε', 'the ε band', 'ε yo‘lagi'], wnd: ['ваше окно', 'your window', 'sizning oynangiz'], l: ['слева', 'on the left', 'chapdan'], r: ['справа', 'on the right', 'o‘ngdan'],
    sqL: ['Последовательность', 'Sequence', 'Ketma-ketlik'],
    seqN: { euler: ['Число $e$', 'The number $e$', '$e$ soni'], gd: ['Градиентный спуск', 'Gradient descent', 'Gradiyent tushishi'], newton: ['Метод Ньютона для $\\sqrt2$', 'Newton’s method for $\\sqrt2$', '$\\sqrt2$ uchun Nyuton usuli'], harm: ['Гармоническая сумма', 'The harmonic sum', 'Garmonik yig‘indi'] },
    game: { hole: ['дырка', 'a hole', 'teshik'], para: ['парабола', 'a parabola', 'parabola'], sinc: ['$\\frac{\\sin x}{x}$', '$\\frac{\\sin x}{x}$', '$\\frac{\\sin x}{x}$'], damp: ['$x\\sin\\frac1x$', '$x\\sin\\frac1x$', '$x\\sin\\frac1x$'], jump: ['скачок', 'a jump', 'sakrash'], osc: ['$\\sin\\frac1x$', '$\\sin\\frac1x$', '$\\sin\\frac1x$'] },
    own: ['ваша задача', 'your problem', 'masalangiz'],
    link: ['Открыть в лаборатории', 'Open in the lab', 'Laboratoriyada ochish'],
  };
  const EXAMPLES = [['sin(3x)/x', '0'], ['(1-cos(x))/x^2', '0'], ['(x^3-8)/(x^2-4)', '2'], ['sqrt(x^2+3x)-x', 'inf'], ['(1+3/x)^(2x)', 'inf'], ['x*ln(x)', '0+'], ['1/(x-2)', '2'], ['sin(1/x)', '0'], ['(-1)^n*n/(n+1)', 'inf']];

  /** Вкладка для задачи. */
  function tabOf(p) { return { path: 'path', eps: 'eps' }[p.kind] || 'calc'; }
  /** Функция и точка задачи для вкладки «Любой предел». */
  function calcOf(p) {
    const s = p[p.kind];
    if (p.kind === 'sides') return { f: s.l, a: s.a + '-' };
    if (p.kind === 'dq') { const X = MC.expr; const M = MC.limit.dataOf(p).lm.plan; const h = { t: 'paren', a: { t: 'add', a: X.compile(s.a, []).ast, b: { t: 'var', n: 'x' } } }; return { f: '(' + X.toText(X.substitute(M.f, { x: h })) + '-(' + X.toText(X.substitute(M.f, { x: { t: 'paren', a: X.compile(s.a, []).ast } })) + '))/x', a: '0' }; }
    if (p.kind === 'squeeze') return { f: X0(s.m) + '*' + X0(s.g), a: s.a };
    if (p.kind === 'expo') return { f: '(' + s.base + ')^(' + s.pow + ')', a: s.a };
    return { f: s.f, a: s.a == null ? (p.kind === 'seq' ? 'inf' : '0') : s.a };
  }
  const X0 = (s) => (/^[\w]+(\([^()]*\))?$/.test(s) ? s : '(' + s + ')');

  /* ------------------------------------ интерфейс ------------------------------------ */
  const live = [];
  function mount(host, lang) {
    // у тренажёра одной составляющей — только её вкладки (parts.js), примеры — из её задач
    const PART = MC.limitPart;
    const names = PART ? PART.tabs : Object.keys(T.tabs);
    const examples = PART && names.includes('calc') ? MC.limitTrainer._pure.bankProblems(lang).slice(0, 8).map((p) => { const c = calcOf(p); return [c.f, c.a]; }) : EXAMPLES;
    const U = K.ui(lang, PART ? PART.id + '-lab' : 'limit-lab', { tab: names[0], f: examples[0][0], a: examples[0][1], w: 0, g: { squeeze: 'damp', sides: 'jump' }[PART && PART.kind] || 'hole', eps: 0.4, del: 0.8, p: 2, k: 0.1, sp: 2, c: PART && PART.kind === 'algebra' ? 'root' : 'cos', lane: 'xy', deg: 45, par: 1, u: 0.3, sq: 'gd', eta: 0.1, own: {} });
    const { H, pref: P, rich, btn, seg, slide, table, concl, t } = U;
    const C = MC.limitChart;
    const nf = (v) => MC.limitViews.nf(v, lang, 4);
    const tx = (v, d) => '$' + U.tex(v, d) + '$';
    const legend = (a) => H('p', { class: 'lm-leg' }, a.map(([c, s]) => H('span', null, H('i', { class: c }), s.includes('$') ? rich(s) : s)));
    const live$ = () => H('div', { 'aria-live': 'polite' });
    const stage = (draw) => { const el = H('div', { class: 'ls-stage lm-fig' }); const paint = () => el.replaceChildren(draw(Math.min(720, el.clientWidth || 560))); if (root.ResizeObserver) { let w = 0; new root.ResizeObserver(() => { const n = el.clientWidth; if (n && Math.abs(n - w) > 2) { w = n; paint(); } }).observe(el); } return { el, paint }; };
    const go = (p) => { if (!p) return; root.location.hash = 'share=' + MC.limitTrainer._pure.encodeShare([p], 'train'); };
    /** Функция открытой задачи — первой в списке вкладки; после перезагрузки строится заново из сохранённого условия. */
    const mine = { eps: null, path: null };
    const setOwn = (k, spec) => { try { mine[k] = { eps: ownGame, path: ownLane }[k]({ [k]: spec }); P.own = Object.assign({}, P.own, { [k]: spec }); } catch (e) { mine[k] = null; } };
    ['eps', 'path'].forEach((k) => { if (P.own && P.own[k]) setOwn(k, P.own[k]); });
    if (P.g === 'own' ? !mine.eps : !GAME[P.g]) P.g = 'para';
    if (P.lane === 'own' ? !mine.path : !LANE[P.lane]) P.lane = 'xy';
    const S0 = {
      calc(body) {
        const out = H('div', { 'aria-live': 'polite', class: 'lm-calc' });
        const attr = { type: 'text', class: 'tk-txt', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', translate: 'no' };
        const inF = H('input', Object.assign({ value: P.f }, attr));
        const inA = H('input', Object.assign({ value: P.a, size: '8' }, attr));
        const fld = (e, l) => H('label', { class: 'tk-cf' }, H('span', { class: 'tr-label' }, t(l)), e);
        let timer = 0;
        const sl = slide(t(T.win), -2, 2, 0.1, P.w, (v) => { P.w = v; draw(); }, 1);
        const sv = sl.el.querySelector('output, .fig-val, .val');
        function draw() {
          U.save();
          const z = MC.limitSolve.analyse(P.f, P.a, lang);
          if (!z.ok) { out.replaceChildren(H('p', { class: 'tr-msg bad' }, z.err)); return; }
          const span = (z.v === 'n' ? 30 : z.pt.inf ? 30 : 2) * 10 ** P.w;
          const r = MC.limitSolve.report(z, lang, { width: Math.min(640, out.clientWidth || 560), span: z.v === 'n' ? Math.max(5, Math.round(span)) : span, go });
          out.replaceChildren(r.head, r.say, r.pic, r.table, r.how);
        }
        const later = () => { P.f = inF.value; P.a = inA.value; root.clearTimeout(timer); timer = root.setTimeout(() => { if (out.isConnected) draw(); }, 260); };
        [inF, inA].forEach((i) => i.addEventListener('input', later));
        const put = (f, a) => { inF.value = P.f = f; inA.value = P.a = a; P.w = 0; sl.set(0); draw(); };
        if (sv) sv.hidden = true;
        body.append(H('div', { class: 'ls-ctl row lm-calc-in' }, fld(inF, T.f), fld(inA, T.a), sl.el), H('div', { class: 'nn-custom-btns lm-ex' }, H('span', { class: 'tr-label' }, t(T.ex)), examples.map(([f, a]) => { const c = MC.expr.compile(f, ['x', 'n']); return btn('$' + MC.expr.toTeX(c.ast, lang === 'en' ? '.' : ',').replace(/\\dfrac/g, '\\frac') + '$', () => put(f, a)); })), out);
        draw();
      },
      eps(body) {
        const out = live$();
        const ctl = H('div', { class: 'ls-ctl row' });
        const fm = H('div', { class: 'lm-res' });
        const g = () => (P.g === 'own' ? mine.eps : GAME[P.g]);
        const st = stage((W) => {
          const q = g();
          const yr = C.range([{ f: (x) => q.f(x), xr: [q.a - q.R, q.a + q.R] }], [q.a - q.R, q.a + q.R], [q.L - P.eps * 1.15, q.L + P.eps * 1.15]);
          return C.pic({ W, xr: [q.a - q.R, q.a + q.R], yr, fs: [{ f: (x) => (x < q.a ? q.f(x) : NaN), cls: 'c-l', xr: [q.a - q.R, q.a - 1e-6], dense: 5 }, { f: (x) => (x > q.a ? q.f(x) : NaN), cls: 'c-r', xr: [q.a + 1e-6, q.a + q.R], dense: 5 }], bandY: [q.L - P.eps, q.L + P.eps, 'eps'], bandX: [[q.a - P.del, q.a + P.del, 'win']], hl: [{ y: q.L, cls: 'lim', label: 'L' }], vl: [{ x: q.a, cls: 'pt' }], xl: 'x', yl: 'f(x)', nf, alt: t(T.tabs.eps) });
        });
        let [se, sd] = [null, null];
        const clamp = () => { P.del = +Math.min(g().R, Math.max(0.001, P.del)).toPrecision(3); };
        function ui() {
          clamp();
          se = slide(t(T.eps), 0.01, 1.2, 0.01, P.eps, (v) => { P.eps = v; draw(); });
          sd = slide(t(T.del), 0.001, g().R, 0.001, P.del, (v) => { P.del = v; draw(); });
          ctl.replaceChildren(se.el, sd.el, btn(t(T.tight), () => { P.eps = Math.max(0.01, +(P.eps / 2).toFixed(2)); se.set(P.eps); draw(); }), btn(t(T.fit), () => { const m = widest(g(), P.eps); if (m) { P.del = Math.floor(m * 1000) / 1000 || 0.001; sd.set(P.del); } draw(); }));
          fm.replaceChildren(MC.math.tex('f(x) = ' + g().tex + R`,\quad a = ` + U.tex(g().a, 4) + R`,\quad L = ` + U.tex(g().L, 4), true));
        }
        function draw() { U.save(); out.replaceChildren(concl(say.eps(P.g === 'own' ? mine.eps : P.g, P.eps, P.del, lang))); st.paint(); }
        body.append(seg(t(T.fn), (mine.eps ? [['own', t(T.own)]] : []).concat(Object.keys(GAME).map((k) => [k, t(T.game[k])])), () => P.g, (v) => { P.g = v; ui(); draw(); }).el, fm, ctl, legend([['l', t(T.l)], ['r', t(T.r)], ['eps', t(T.band)], ['win', t(T.wnd)], ['lim', 'L']]), st.el, out);
        ui();
        draw();
      },
      race(body) {
        const out = live$();
        const tab = H('div');
        const lg = H('div');
        const st = stage((W) => {
          const top = 10 ** P.sp;
          const f = (k) => (x) => RACE[k](x, P.p, P.k);
          return C.pic({ W, xr: [1, top], yr: [-1, Math.max(3, RACE.pow(top, P.p) * 1.6)], fs: [{ f: f('ln'), cls: 'k0' }, { f: f('pow'), cls: 'k1' }, { f: f('exp'), cls: 'k2' }], xl: 'x', yl: 'lg f', nf, alt: t(T.tabs.race) });
        });
        const show = (e) => (e < 5 ? tx(+(10 ** e).toPrecision(4), 2) : '$10^{' + U.tex(+e.toPrecision(5), 1) + '}$');
        function draw() {
          U.save();
          lg.replaceChildren(legend([['k0', '$\\ln x$'], ['k1', '$x^{' + U.tex(P.p, 2) + '}$'], ['k2', '$e^{' + (P.k === 1 ? '' : U.tex(P.k, 2)) + 'x}$']]));
          tab.replaceChildren(table(['$x$', '$\\ln x$', '$x^p$', '$e^{kx}$', '$\\ln x/x^p$', '$x^p/e^{kx}$'], [10, 100, 1000, 10000].map((x) => { const [a, b, c] = ['ln', 'pow', 'exp'].map((k) => RACE[k](x, P.p, P.k)); const small = (e) => (e > -4 ? show(e) : '$10^{' + U.tex(+e.toPrecision(5), 1) + '}$'); return [tx(x), show(a), show(b), show(c), small(a - b), small(b - c)]; })));
          out.replaceChildren(concl(say.race(race(P.p, P.k), lang)));
          st.paint();
        }
        body.append(H('div', { class: 'ls-ctl row' }, slide(t(T.p), 0.1, 5, 0.1, P.p, (v) => { P.p = v; draw(); }).el, slide(t(T.k), 0.01, 1, 0.01, P.k, (v) => { P.k = v; draw(); }).el, seg(t(T.span), [[1, '10'], [2, '100'], [3, '1000'], [4, '10 000']], () => P.sp, (v) => { P.sp = v; draw(); }).el), lg, st.el, tab, out);
        draw();
      },
      comp(body) {
        const out = live$();
        const tab = H('div');
        const lg = H('div');
        const lge = (v) => Math.log10(Math.max(v, 1e-17));
        let B = null;
        const at = (key) => (x) => { const i = Math.max(1, Math.min(15, Math.floor(-x))); const [u, v] = [B.rows[i - 1], B.rows[i]]; return lge(u[key]) + (lge(v[key]) - lge(u[key])) * (-x - i); };
        const st = stage((W) => C.pic({ W, xr: [-16, -1], yr: [-17.6, 0.8], fs: [{ f: at('eb'), cls: 'k1' }, { f: at('eg'), cls: 'k0' }], dots: B.rows.flatMap((r) => [{ x: -r.k, y: lge(r.eb), cls: 'k1', r: 4 }, { x: -r.k, y: lge(r.eg), cls: 'k0', r: 4 }]), xl: 'lg x', yl: t(T.errAx), nf, alt: t(T.tabs.comp) }));
        const v8 = (v) => '$' + (lang === 'en' ? v.toFixed(8) : v.toFixed(8).replace('.', '{,}')) + '$';
        function draw() {
          U.save();
          B = breakdown(P.c);
          lg.replaceChildren(legend([['k1', '$' + B.q.tb + '$ — ' + t(T.naive)], ['k0', '$' + B.q.tg + '$ — ' + t(T.safe)], ]));
          tab.replaceChildren(table(['$x$', t(T.naive), t(T.safe)], B.rows.filter((r) => r.k % 2 === 0 || r === B.dead).map((r) => ({ cls: r.eb > 0.1 * B.q.L ? 'hot' : null, cells: ['$10^{-' + r.k + '}$', v8(r.bad), v8(r.good)] }))));
          out.replaceChildren(concl(say.comp(B, lang)));
          st.paint();
        }
        body.append(seg(t(T.fn), Object.keys(COMP).map((k) => [k, '$' + COMP[k].tb.replace(/\\dfrac/g, '\\frac') + '$']), () => P.c, (v) => { P.c = v; draw(); }).el, lg, st.el, tab, out);
        draw();
      },
      path(body) {
        const out = live$();
        const tab = H('div');
        const cur = () => (P.lane === 'own' ? mine.path : LANE[P.lane]);
        const fm = H('div', { class: 'lm-res' });
        const st = stage((W) => MC.limitViews.mapSvg({ W: Math.min(W, 420), F: cur().F, ps: [way(P.deg, 0), way(0, P.par)], t: 0.95 / 10 ** (2 * P.u), nf, alt: t(T.tabs.path) }));
        const near = slide(t(T.near), 0, 1, 0.01, P.u, (v) => { P.u = v; U.save(); st.paint(); });
        function draw() {
          U.save();
          const Q = lane(P.lane === 'own' ? mine.path : P.lane, P.deg, P.par);
          fm.replaceChildren(MC.math.tex('f = ' + cur().tex, true));
          tab.replaceChildren(table([t(T.rad), t(T.lo), t(T.hi), t(T.sp)], Q.rs.map((r) => [tx(r.r), tx(r.lo), tx(r.hi), tx(r.d)])));
          out.replaceChildren(concl(say.path(P.lane, Q, P.deg, P.par, lang)));
          st.paint();
        }
        body.append(seg(t(T.fn), (mine.path ? [['own', t(T.own)]] : []).concat(Object.keys(LANE).map((k) => [k, '$' + LANE[k].tex.replace(/\\dfrac/g, '\\frac') + '$'])), () => P.lane, (v) => { P.lane = v; draw(); }).el, fm,
          H('div', { class: 'ls-ctl row' }, slide(t(T.line), 0, 175, 5, P.deg, (v) => { P.deg = v; draw(); }).el, slide(t(T.par), -3, 3, 0.5, P.par, (v) => { P.par = v; draw(); }).el, near.el),
          legend([['k0', t(T.lnL)], ['k1', t(T.prL)], ['hp', t(T.pos)], ['hn', t(T.neg)]]), st.el, tab, out);
        draw();
      },
      seq(body) {
        const out = live$();
        const tab = H('div');
        const fm = H('div', { class: 'lm-res' });
        const ctl = H('div', { class: 'ls-ctl row' });
        const q = () => SEQ[P.sq];
        const st = stage((W) => {
          const top = P.sq === 'newton' ? 8 : 30;
          const pts = Array.from({ length: top }, (_, i) => ({ x: i + 1, y: q().a(i + 1, P), cls: 'm', r: 4 }));
          const L = q().L;
          const big = Math.max(...pts.map((d) => Math.abs(d.y - (L || 0))));
          return C.pic({ W, xr: [0, top + 1], fs: [], dots: pts, yr: L != null && big > 8 ? [L - 8, L + 8] : C.range([], [0, 1], pts.map((d) => d.y).concat(L == null ? [] : [L - 0.1, L + 0.1])), hl: L == null ? [] : [{ y: L, cls: 'lim', label: 'L' }], bandY: L == null ? null : [L - 0.1, L + 0.1, 'eps'], xl: 'n', yl: P.sq === 'gd' || P.sq === 'newton' ? 'wₙ' : 'aₙ', nf, alt: t(T.tabs.seq) });
        });
        function draw() {
          U.save();
          const N = steps(P.sq, P);
          fm.replaceChildren(MC.math.tex(q().tex, true));
          ctl.hidden = P.sq !== 'gd';
          tab.replaceChildren(table([t(T.acc), t(T.from)], EPS.map((e, i) => [tx(e), N[i] == null ? t(T.never) : tx(N[i])])));
          out.replaceChildren(concl(say.seq(P.sq, N, P, lang)));
          st.paint();
        }
        ctl.append(slide(t(T.eta), 0.05, 1.1, 0.05, P.eta, (v) => { P.eta = v; draw(); }).el);
        body.append(seg(t(T.sqL), Object.keys(SEQ).map((k) => [k, t(T.seqN[k])]), () => P.sq, (v) => { P.sq = v; draw(); }).el, fm, ctl, legend([['m', t(T.terms)], ['lim', t(T.lim)], ['eps', t(T.band)]]), st.el, tab, out);
        draw();
      },
    };
    const T0 = U.tabs(names.map((k) => [k, t(T.tabs[k])]), t(T.tabsL), (k, body) => { body.append(H('p', { class: 'ls-lead' }, rich(t(T.lead[k])))); S0[k](body); });
    host.replaceChildren(H('div', { class: 'rl ls-lab lm-lab' }, T0.bar, T0.body));
    T0.go(names.includes(P.tab) ? P.tab : names[0]);
    live.push({ open(p) {
      const k = names.includes(tabOf(p)) ? tabOf(p) : names[0];
      if (k === 'calc') { const c = calcOf(p); P.f = c.f; P.a = c.a; P.w = 0; }
      if (k === 'eps') { setOwn(k, p.eps); P.g = mine.eps ? 'own' : 'para'; P.eps = Math.max(0.01, Math.min(1.2, p.eps.eps)); P.del = 0.8; }
      if (k === 'path') { setOwn(k, p.path); if (mine.path) P.lane = 'own'; }
      T0.go(k);
    } });
  }
  function cardLink(p, ctx) {
    if (!doc || (ctx && ctx.exam) || !doc.getElementById('lm-test')) return null;
    const b = MC.ui.button(pick((ctx && ctx.lang) || MC.lang, T.link), { small: true, icon: 'links', onclick: () => {
      autoMount();
      live.forEach((q) => q.open(p));
      doc.getElementById('lm-test').scrollIntoView({ behavior: root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    } });
    return { el: MC.h('div', { class: 'ct-link' }, b), update() {}, destroy() {} };
  }
  function autoMount() {
    const host = doc && doc.getElementById('lm-test');
    if (!host || host.dataset.on) return;
    host.dataset.on = '1';
    mount(host, MC.lang || 'ru');
  }
  if (doc && MC.bus) MC.bus.on('pageready', autoMount);
  MC.limitLab = { ownGame, ownLane, GAME, worst, widest, RACE, race, lastRoot, COMP, breakdown, LANE, way, spread, lane, SEQ, EPS, steps, say, T, EXAMPLES, tabOf, calcOf, mount, cardLink };
})(typeof window !== 'undefined' ? window : globalThis);
