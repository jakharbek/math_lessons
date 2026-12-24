/* Урок 5.4 «Правдоподобие»: одна формула в двух направлениях — вероятность данных и правдоподобие параметра (like-coin),
 * подбор μ и σ по пяти измерениям (fit-normal), прямая по квадратам и по модулям (noise-fit), логистическая регрессия
 * (logit-fit). Чистая математика — MC.likelihoodLesson, её проверяет tests/js/lessons_statistics.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;

  /* ------------------------------------- математика ------------------------------------- */
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const mean = (a) => sum(a) / a.length;
  /** Вероятность k гербов из n: C(n, k)·p^k·(1 − p)^{n−k}. */
  function binom(n, k, p) {
    let c = 1;
    for (let i = 1; i <= k; i++) c = (c * (n - k + i)) / i;
    return c * p ** k * (1 - p) ** (n - k);
  }
  const PACKS = [246, 249, 250, 253, 257];
  /** Лог-правдоподобие нормальной модели. */
  const normLL = (xs, mu, s) => -xs.length * Math.log(s * Math.sqrt(2 * Math.PI)) - sum(xs.map((x) => (x - mu) ** 2)) / (2 * s * s);
  function normFit(xs) {
    const mu = mean(xs);
    const ss = sum(xs.map((x) => (x - mu) ** 2));
    return { mu, ss, s2: ss / xs.length, s: Math.sqrt(ss / xs.length), u2: ss / (xs.length - 1) };
  }
  const LINE = { x: [1, 2, 3, 4, 5, 6], y: [1.5, 2.5, 3.5, 4, 5.5, 7.5] };
  /** Прямая наименьших квадратов. */
  function ols(X, Y) {
    const mx = mean(X);
    const my = mean(Y);
    const w = sum(X.map((x, i) => (x - mx) * (Y[i] - my))) / sum(X.map((x) => (x - mx) ** 2));
    return { w, b: my - w * mx };
  }
  /** Прямая с наименьшей суммой модулей: среди решений есть прямая через две точки, поэтому хватает перебора пар. */
  function lad(X, Y) {
    let best = { v: Infinity };
    for (let i = 0; i < X.length; i++)
      for (let j = i + 1; j < X.length; j++) {
        const w = (Y[j] - Y[i]) / (X[j] - X[i]);
        const b = Y[i] - w * X[i];
        const v = sum(X.map((x, k) => Math.abs(Y[k] - w * x - b)));
        if (v < best.v - 1e-9) best = { w, b, v };
      }
    return best;
  }
  const sig = (z) => 1 / (1 + Math.exp(-z));
  /** ln(1 + e^z) без переполнения. */
  const softplus = (z) => Math.max(z, 0) + Math.log1p(Math.exp(-Math.abs(z)));
  const CLS = { x: [-3, -2, -1.5, -0.5, 0.5, 1, 2, 3], mix: [0, 0, 1, 0, 0, 1, 1, 1], sep: [0, 0, 0, 0, 1, 1, 1, 1] };
  /** Логистическая регрессия: средний log-loss + (λ/2)w², градиент и правдоподобие ответов. */
  function logit(X, Y, w, b, lam = 0) {
    const n = X.length;
    let L = 0;
    let gw = 0;
    let gb = 0;
    X.forEach((x, i) => {
      const z = w * x + b;
      L += softplus(z) - Y[i] * z;
      gw += (sig(z) - Y[i]) * x;
      gb += sig(z) - Y[i];
    });
    return { loss: L / n, total: L / n + (lam / 2) * w * w, gw: gw / n + lam * w, gb: gb / n, like: Math.exp(-L) };
  }
  function descend(X, Y, w, b, lam, eta, steps) {
    for (let i = 0; i < steps; i++) {
      const g = logit(X, Y, w, b, lam);
      w -= eta * g.gw;
      b -= eta * g.gb;
    }
    return { w, b };
  }
  MC.likelihoodLesson = { binom, PACKS, normLL, normFit, LINE, ols, lad, sig, softplus, CLS, logit, descend };
  if (!MC.widget || !MC.Plot) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      c: {
        k: 'Рисунок 1', t: 'Одна формула, два направления', aria: 'Правдоподобие параметра монеты и распределение числа гербов',
        view: 'Что меняется', L: 'Меняется $p$', D: 'Меняется $k$', n: 'Бросков $n$', h: 'Гербов $k$', p: 'Параметр $p$',
        val: 'значение $C_n^k p^k(1-p)^{n-k}$', all: 'всего под графиком', rel: '$\\mathcal L(p) / \\mathcal L(\\hat p)$', best: 'максимум $\\hat p = k/n$',
        nl: (a) => 'Данные закреплены, меняется параметр. Площадь под кривой ' + a + ', а не 1: это не плотность вероятности для p.',
        nd: 'Параметр закреплён, меняются данные. Столбцы — вероятности всех исходов, в сумме 1.',
      },
      f: {
        k: 'Рисунок 2', t: 'Подбор колокола по пяти измерениям', aria: 'Плотность нормальной модели и пять измерений', ariam: 'Линии уровня лог-правдоподобия по μ и σ',
        view: 'Вид', bell: 'Колокол', map: 'Карта $\\ell(\\mu, \\sigma)$', mu: 'Центр $\\mu$', s: 'Разброс $\\sigma$', go: 'К максимуму', x: 'x, г',
        ll: '$\\ell(\\mu, \\sigma)$', max: 'наибольшее значение', loss: 'во сколько раз правдоподобие меньше',
        top: 'Максимум: μ равно среднему, σ — корню из среднего квадрата отклонений.',
        wide: 'Колокол слишком широк: точки под ним, но каждая получает малую плотность.',
        thin: 'Колокол слишком узок: крайние точки получают почти нулевую плотность.',
        off: 'Центр в стороне от данных: дальние точки почти не покрыты.', near: 'Близко к максимуму. Сдвиньте один ползунок и посмотрите, как меняется сумма логарифмов.',
      },
      n: {
        k: 'Рисунок 3', t: 'Квадраты против модулей', aria: 'Шесть точек, прямая наименьших квадратов и прямая наименьших модулей', pt: 'Точка',
        back: 'Вернуть точки', out: 'Сделать выброс', sq: 'MSE: прямая', ab: 'MAE: прямая', ls: 'сумма квадратов', la: 'сумма модулей', l1: 'MSE', l2: 'MAE',
        note: 'Тяните точки вверх и вниз. Обе прямые пересчитываются сразу.',
        far: 'Выброс повернул прямую MSE. Прямая MAE почти не заметила его: модуль растёт линейно, а не квадратично.',
      },
      g: {
        k: 'Рисунок 4', t: 'Логистическая регрессия как поиск максимума', aria: 'Сигмоида, объекты двух классов и вероятности верных ответов', w: 'Вес $w$', b: 'Сдвиг $b$',
        data: 'Классы', mix: 'Пересекаются', sep: 'Разделимы', pen: 'Штраф', no: 'Без штрафа', l2: '$L_2,\\ \\lambda = 0{,}1$',
        one: 'Шаг спуска', many: '100 шагов', zero: 'Сначала', like: 'правдоподобие $\\prod$', loss: 'средний log-loss', gw: '$\\partial L/\\partial w$', gb: '$\\partial L/\\partial b$',
        note: 'Палочка — вероятность, которую модель дала верному ответу. Чем длиннее палочки, тем меньше log-loss.',
        top: 'Градиент практически ноль: это минимум, шаги больше ничего не меняют.',
        inf: 'Классы разделимы: чем круче сигмоида, тем меньше log-loss, и минимума нет. Вес растёт без конца, только всё медленнее.',
      },
    },
    en: {
      c: {
        k: 'Figure 1', t: 'One formula, two directions', aria: 'Likelihood of the coin parameter and the distribution of the number of heads',
        view: 'What varies', L: '$p$ varies', D: '$k$ varies', n: 'Tosses $n$', h: 'Heads $k$', p: 'Parameter $p$',
        val: 'value of $C_n^k p^k(1-p)^{n-k}$', all: 'total under the graph', rel: '$\\mathcal L(p) / \\mathcal L(\\hat p)$', best: 'maximum $\\hat p = k/n$',
        nl: (a) => 'The data are fixed, the parameter varies. The area under the curve is ' + a + ', not 1: this is not a probability density for p.',
        nd: 'The parameter is fixed, the data vary. The bars are the probabilities of all outcomes and add up to 1.',
      },
      f: {
        k: 'Figure 2', t: 'Fitting a bell to five measurements', aria: 'Density of the normal model and five measurements', ariam: 'Level lines of the log-likelihood in μ and σ',
        view: 'View', bell: 'Bell', map: 'Map of $\\ell(\\mu, \\sigma)$', mu: 'Centre $\\mu$', s: 'Spread $\\sigma$', go: 'To the maximum', x: 'x, g',
        ll: '$\\ell(\\mu, \\sigma)$', max: 'largest value', loss: 'likelihood is smaller by a factor of',
        top: 'The maximum: μ is the mean, σ is the root of the mean squared deviation.',
        wide: 'The bell is too wide: the points are under it, but each gets a low density.',
        thin: 'The bell is too narrow: the outer points get almost zero density.',
        off: 'The centre is away from the data: the far points are barely covered.', near: 'Close to the maximum. Move one slider and watch the sum of logarithms change.',
      },
      n: {
        k: 'Figure 3', t: 'Squares versus absolute values', aria: 'Six points, the least squares line and the least absolute deviations line', pt: 'Point',
        back: 'Reset the points', out: 'Make an outlier', sq: 'MSE: line', ab: 'MAE: line', ls: 'sum of squares', la: 'sum of absolute values', l1: 'MSE', l2: 'MAE',
        note: 'Drag the points up and down. Both lines are recomputed at once.',
        far: 'The outlier has turned the MSE line. The MAE line hardly noticed it: the absolute value grows linearly, not quadratically.',
      },
      g: {
        k: 'Figure 4', t: 'Logistic regression as a search for the maximum', aria: 'Sigmoid, objects of two classes and the probabilities of the correct answers', w: 'Weight $w$', b: 'Bias $b$',
        data: 'Classes', mix: 'Overlapping', sep: 'Separable', pen: 'Penalty', no: 'No penalty', l2: '$L_2,\\ \\lambda = 0.1$',
        one: 'Descent step', many: '100 steps', zero: 'Start over', like: 'likelihood $\\prod$', loss: 'mean log-loss', gw: '$\\partial L/\\partial w$', gb: '$\\partial L/\\partial b$',
        note: 'A stick is the probability the model gave to the correct answer. The longer the sticks, the smaller the log-loss.',
        top: 'The gradient is practically zero: this is the minimum, further steps change nothing.',
        inf: 'The classes are separable: the steeper the sigmoid, the smaller the log-loss, and there is no minimum. The weight grows forever, only slower and slower.',
      },
    },
    uz: {
      c: {
        k: '1-rasm', t: 'Bitta formula, ikki yo‘nalish', aria: 'Tanga parametrining haqiqatga o‘xshashligi va gerblar soni taqsimoti',
        view: 'Nima o‘zgaradi', L: '$p$ o‘zgaradi', D: '$k$ o‘zgaradi', n: 'Tashlashlar $n$', h: 'Gerblar $k$', p: 'Parametr $p$',
        val: '$C_n^k p^k(1-p)^{n-k}$ qiymati', all: 'grafik ostida jami', rel: '$\\mathcal L(p) / \\mathcal L(\\hat p)$', best: 'maksimum $\\hat p = k/n$',
        nl: (a) => 'Ma’lumotlar qotirilgan, parametr o‘zgaradi. Egri chiziq ostidagi yuza 1 emas, ' + a + ': bu p uchun ehtimollik zichligi emas.',
        nd: 'Parametr qotirilgan, ma’lumotlar o‘zgaradi. Ustunlar — barcha natijalarning ehtimolliklari, yig‘indisi 1.',
      },
      f: {
        k: '2-rasm', t: 'Beshta o‘lchov bo‘yicha qo‘ng‘iroqni tanlash', aria: 'Normal model zichligi va beshta o‘lchov', ariam: 'Log-haqiqatga o‘xshashlikning μ va σ bo‘yicha sath chiziqlari',
        view: 'Ko‘rinish', bell: 'Qo‘ng‘iroq', map: '$\\ell(\\mu, \\sigma)$ xaritasi', mu: 'Markaz $\\mu$', s: 'Tarqoqlik $\\sigma$', go: 'Maksimumga', x: 'x, g',
        ll: '$\\ell(\\mu, \\sigma)$', max: 'eng katta qiymat', loss: 'haqiqatga o‘xshashlik necha marta kichik',
        top: 'Maksimum: μ o‘rtachaga, σ esa chetlanishlar kvadrati o‘rtachasining ildiziga teng.',
        wide: 'Qo‘ng‘iroq juda keng: nuqtalar uning ostida, lekin har biri kichik zichlik oladi.',
        thin: 'Qo‘ng‘iroq juda tor: chetki nuqtalar deyarli nol zichlik oladi.',
        off: 'Markaz ma’lumotlardan chetda: uzoq nuqtalar deyarli qoplanmagan.', near: 'Maksimumga yaqin. Bitta slayderni suring va logarifmlar yig‘indisi qanday o‘zgarishini kuzating.',
      },
      n: {
        k: '3-rasm', t: 'Kvadratlar va modullar', aria: 'Oltita nuqta, eng kichik kvadratlar to‘g‘ri chizig‘i va eng kichik modullar to‘g‘ri chizig‘i', pt: 'Nuqta',
        back: 'Nuqtalarni qaytarish', out: 'Chetga chiqarish', sq: 'MSE: to‘g‘ri chiziq', ab: 'MAE: to‘g‘ri chiziq', ls: 'kvadratlar yig‘indisi', la: 'modullar yig‘indisi', l1: 'MSE', l2: 'MAE',
        note: 'Nuqtalarni yuqoriga va pastga torting. Ikkala to‘g‘ri chiziq darhol qayta hisoblanadi.',
        far: 'Chetga chiqqan nuqta MSE to‘g‘ri chizig‘ini burib yubordi. MAE to‘g‘ri chizig‘i uni deyarli sezmadi: modul kvadratik emas, chiziqli o‘sadi.',
      },
      g: {
        k: '4-rasm', t: 'Logistik regressiya — maksimumni izlash', aria: 'Sigmoida, ikki sinf obyektlari va to‘g‘ri javoblar ehtimolliklari', w: 'Vazn $w$', b: 'Siljish $b$',
        data: 'Sinflar', mix: 'Kesishadi', sep: 'Ajraladi', pen: 'Jarima', no: 'Jarimasiz', l2: '$L_2,\\ \\lambda = 0{,}1$',
        one: 'Tushish qadami', many: '100 qadam', zero: 'Boshidan', like: 'haqiqatga o‘xshashlik $\\prod$', loss: 'o‘rtacha log-loss', gw: '$\\partial L/\\partial w$', gb: '$\\partial L/\\partial b$',
        note: 'Tayoqcha — model to‘g‘ri javobga bergan ehtimollik. Tayoqchalar qanchalik uzun bo‘lsa, log-loss shunchalik kichik.',
        top: 'Gradiyent amalda nol: bu minimum, qadamlar endi hech narsani o‘zgartirmaydi.',
        inf: 'Sinflar ajraladi: sigmoida qanchalik tik bo‘lsa, log-loss shunchalik kichik, minimum esa yo‘q. Vazn cheksiz o‘sadi, faqat borgan sari sekinroq.',
      },
    },
  });

  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  /** Число с тремя значащими цифрами; очень малые — с порядком: 2,5·10⁻⁷. */
  function small(v) {
    if (v >= 0.001 || v === 0) return U.fmt(v, v >= 0.1 ? 3 : 5);
    const e = Math.floor(Math.log10(v));
    return U.fmt(v / 10 ** e, 2) + '·10' + String(e).replace(/[-\d]/g, (c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]));
  }
  const MARGIN = { l: 38, r: 12, t: 16, b: 28 };

  /* ==================== рисунок 1: одна формула, два направления ==================== */
  MC.widget('like-coin', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.c.k, title: T.c.t });
    const W = widthOf(fig.plot);
    const N = [1, 2, 3, 5, 10, 20, 50];
    const p = new MC.Plot(fig.plot, { width: W, height: W < 520 ? 280 : 340, x: [0, 1], y: [0, 0.3], label: T.c.aria, margin: MARGIN });
    let view = 'L';
    let n = 10;
    let k = 7;
    let q = 0.5;
    const sv = MC.fig.seg(['L', 'D'].map((v) => ({ value: v, label: T.c[v] })), view, (v) => ((view = v), draw()), T.c.view);
    const sp = MC.fig.slider({ label: T.c.p, min: 0, max: 1, step: 0.01, value: q, oninput: (v) => ((q = v), draw()) });
    const sk = MC.fig.slider({ label: T.c.h, min: 0, max: n, step: 1, value: k, fmt: String, oninput: (v) => ((k = v), draw()) });
    const sn = MC.fig.slider({ label: T.c.n, min: 0, max: N.length - 1, step: 1, value: N.indexOf(n), map: (i) => N[i], fmt: String, oninput: (v) => {
      k = Math.round((k / n) * v);
      n = v;
      sk.input.max = n;
      sk.set(k);
      draw();
    } });
    fig.controls.append(sv.el, sp.el, sk.el, sn.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'v', label: T.c.val }, { key: 'a', label: T.c.all }, { key: 'b', label: T.c.best }, { key: 'r', label: T.c.rel }]);
    function draw() {
      const best = k / n;
      const f = (x) => binom(n, k, x);
      const top = view === 'L' ? f(best) : Math.max(...Array.from({ length: n + 1 }, (_, i) => binom(n, i, q)));
      const Y = [0.05, 0.1, 0.2, 0.3, 0.4, 0.5, 0.8, 1].find((v) => v >= top * 1.04) || 1;
      p.setDomain(view === 'L' ? [0, 1] : [-0.6, n + 0.6], [0, Y === 1 ? 1.06 : Y * 1.02]);
      const step = n <= 10 ? 1 : n <= 20 ? 2 : 10;
      p.axes(view === 'L' ? { xLabel: 'p', xTicks: [0, 0.2, 0.4, 0.6, 0.8, 1] } : { xLabel: 'k', xTicks: Array.from({ length: Math.floor(n / step) + 1 }, (_, i) => i * step) });
      p.clear();
      const v = f(q);
      if (view === 'L') {
        const pts = Array.from({ length: 241 }, (_, i) => [i / 240, f(i / 240)]);
        p.polygon([[0, 0], ...pts, [1, 0]], 'area');
        p.path(pts, 'curve accent');
        p.seg(best, 0, best, f(best), 'guide');
        p.dot(best, f(best), 'teal', 5);
        p.seg(q, 0, q, v, 'curve warm thin');
        p.dot(q, v, 'warm', 6);
      } else {
        for (let i = 0; i <= n; i++) {
          const h = binom(n, i, q);
          p.polygon([[i - 0.42, 0], [i - 0.42, h], [i + 0.42, h], [i + 0.42, 0]], 'barr' + (i === k ? ' warm' : ''));
        }
      }
      const area = small(1 / (n + 1));
      ro.set('v', small(v), 'warm');
      ro.set('a', view === 'L' ? area : '1');
      ro.set('b', U.fmt(best, 3));
      ro.set('r', small(v / f(best)));
      setNote(fig, view === 'L' ? T.c.nl(area) : T.c.nd);
    }
    draw();
  });

  /* ==================== рисунок 2: подбор μ и σ ==================== */
  MC.widget('fit-normal', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.f.k, title: T.f.t });
    const W = widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: W < 520 ? 290 : 350, x: [236, 266], y: [0, 0.24], label: T.f.aria, margin: MARGIN });
    const best = normFit(PACKS);
    const lmax = normLL(PACKS, best.mu, best.s);
    let view = 'bell';
    let mu = 247;
    let s = 6;
    const sv = MC.fig.seg(['bell', 'map'].map((v) => ({ value: v, label: T.f[v] })), view, (v) => ((view = v), draw()), T.f.view);
    const sm = MC.fig.slider({ label: T.f.mu, min: 244, max: 258, step: 0.25, value: mu, oninput: (v) => ((mu = v), draw()) });
    const ss = MC.fig.slider({ label: T.f.s, min: 2, max: 9, step: 0.02, value: s, oninput: (v) => ((s = v), draw()) });
    fig.controls.append(sv.el, sm.el, ss.el, MC.fig.button(null, T.f.go, () => {
      mu = best.mu;
      s = best.s;
      sm.set(mu);
      ss.set(s);
      draw();
    }));
    const ro = MC.fig.readout(fig.readout, [{ key: 'l', label: T.f.ll }, { key: 'm', label: T.f.max }, { key: 'r', label: T.f.loss }]);
    function draw() {
      const L = normLL(PACKS, mu, s);
      if (view === 'bell') {
        p.setDomain([236, 266], [0, 0.24]);
        p.axes({ xTicks: [240, 245, 250, 255, 260], yTicks: [0.05, 0.1, 0.15, 0.2], xLabel: T.f.x });
        p.clear();
        const f = (x) => Math.exp(-((x - mu) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));
        p.fn(f, 'curve');
        p.seg(mu, 0, mu, f(mu), 'guide');
        for (const x of PACKS) {
          p.seg(x, 0, x, f(x), 'curve accent');
          p.dot(x, f(x), 'accent', 4);
          p.dot(x, 0, '', 4);
        }
      } else {
        p.setDomain([244, 258], [2, 9]);
        p.axes({ xTicks: [244, 246, 248, 250, 252, 254, 256, 258], yTicks: [2, 3, 4, 5, 6, 7, 8, 9], xLabel: 'μ', yLabel: 'σ' });
        p.contours((x, y) => normLL(PACKS, x, y), [0.1, 0.5, 1, 2, 3, 5, 8, 12].map((d) => lmax - d), { nx: 90 });
        p.clear();
        p.dot(best.mu, best.s, 'teal', 5);
        p.dot(mu, s, 'warm', 6);
      }
      const d = lmax - L;
      ro.set('l', U.fixed(L, 3), 'accent');
      ro.set('m', U.fixed(lmax, 3));
      ro.set('r', d < 1e-4 ? '1' : Math.exp(d) < 1e4 ? U.fmt(Math.exp(d), 2) : '> 10⁴');
      if (d < 0.001) setNote(fig, T.f.top, 'ok');
      else if (d < 0.25) setNote(fig, T.f.near);
      else if (Math.abs(mu - best.mu) > 0.8 * s || Math.abs(mu - best.mu) > 3) setNote(fig, T.f.off);
      else if (s > best.s) setNote(fig, T.f.wide);
      else setNote(fig, T.f.thin);
    }
    draw();
  });

  /* ==================== рисунок 3: MSE и MAE ==================== */
  MC.widget('noise-fit', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.n.k, title: T.n.t });
    const W = widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: W < 520 ? 310 : 370, x: [0.4, 6.6], y: [-3, 19], label: T.n.aria, margin: MARGIN });
    p.axes({ xLabel: 'x', yLabel: 'y', xTicks: [1, 2, 3, 4, 5, 6], yTicks: [0, 5, 10, 15] });
    let Y = LINE.y.slice();
    const put = (i, v) => {
      Y[i] = U.clamp(Math.round(v * 2) / 2, -2.5, 18);
      draw();
    };
    const hs = LINE.x.map((x, i) => {
      const h = p.handle(x, Y[i], (q) => put(i, q.y), '');
      h.el.setAttribute('aria-label', T.n.pt + ' ' + (i + 1));
      h.el.addEventListener('keydown', (e) => {
        const d = { ArrowDown: -1, ArrowLeft: -1, ArrowUp: 1, ArrowRight: 1 }[e.key];
        if (!d) return;
        e.preventDefault();
        put(i, Y[i] + d * (e.shiftKey ? 2 : 0.5));
      });
      return h;
    });
    fig.controls.append(MC.fig.button(null, T.n.out, () => put(5, 17.5)), MC.fig.button('reset', T.n.back, () => {
      Y = LINE.y.slice();
      draw();
    }));
    const ro = MC.fig.readout(fig.readout, [{ key: 'a', label: T.n.sq }, { key: 'b', label: T.n.ab }, { key: 'c', label: T.n.ls }, { key: 'd', label: T.n.la }]);
    const eq = (m) => (Math.abs(m.w - 1) < 1e-9 ? '' : U.fmt(m.w, 2)) + 'x ' + (m.b < 0 ? '−' : '+') + ' ' + U.fmt(Math.abs(m.b), 2);
    function draw() {
      p.clear('main');
      const a = ols(LINE.x, Y);
      const b = lad(LINE.x, Y);
      LINE.x.forEach((x, i) => p.seg(x, Y[i], x, a.w * x + a.b, 'guide'));
      p.lineSlope(0, a.b, a.w, 'curve accent', 'main');
      p.lineSlope(0, b.b, b.w, 'curve warm', 'main');
      p.seg(0.9, 17.6, 1.4, 17.6, 'curve accent', 'main');
      p.text(1.5, 17.6, T.n.l1, 'tick-label', { dy: 4, layer: 'main' });
      p.seg(0.9, 15.6, 1.4, 15.6, 'curve warm', 'main');
      p.text(1.5, 15.6, T.n.l2, 'tick-label', { dy: 4, layer: 'main' });
      hs.forEach((h, i) => {
        h.place(LINE.x[i], Y[i]);
        h.el.setAttribute('aria-valuetext', 'y = ' + U.fmt(Y[i], 1));
      });
      const r = LINE.x.map((x, i) => Y[i] - a.w * x - a.b);
      ro.set('a', eq(a), 'accent');
      ro.set('b', eq(b), 'warm');
      ro.set('c', U.fmt(sum(r.map((v) => v * v)), 2));
      ro.set('d', U.fmt(b.v, 2));
      setNote(fig, Math.max(...LINE.x.map((x, i) => Math.abs(Y[i] - b.w * x - b.b))) > 5 ? T.n.far : T.n.note);
    }
    draw();
  });

  /* ==================== рисунок 4: логистическая регрессия ==================== */
  MC.widget('logit-fit', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.g.k, title: T.g.t });
    const W = widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: W < 520 ? 290 : 350, x: [-3.6, 3.6], y: [-0.08, 1.08], label: T.g.aria, margin: MARGIN });
    p.axes({ yTicks: [0, 0.25, 0.5, 0.75, 1], xTicks: [-3, -2, -1, 0, 1, 2, 3] });
    p.text(3.6, 0, 'x', 'lbl', { dx: -2, dy: -8, anchor: 'end', layer: 'back' });
    let set = 'mix';
    let lam = 0;
    let w = 0;
    let b = 0;
    const sw = MC.fig.slider({ label: T.g.w, min: -2, max: 14, step: 0.01, value: 0, oninput: (v) => ((w = v), draw()) });
    const sb = MC.fig.slider({ label: T.g.b, min: -3, max: 3, step: 0.01, value: 0, oninput: (v) => ((b = v), draw()) });
    const go = (k) => {
      ({ w, b } = descend(CLS.x, CLS[set], w, b, lam, 1, k));
      sync();
    };
    const zero = () => {
      w = 0;
      b = 0;
      sync();
    };
    const sd = MC.fig.seg(['mix', 'sep'].map((v) => ({ value: v, label: T.g[v] })), set, (v) => ((set = v), zero()), T.g.data);
    const sl = MC.fig.seg([{ value: 0, label: T.g.no }, { value: 0.1, label: T.g.l2 }], 0, (v) => ((lam = v), draw()), T.g.pen);
    fig.controls.append(sd.el, sl.el, sw.el, sb.el, MC.fig.button('play', T.g.one, () => go(1)), MC.fig.button('next', T.g.many, () => go(100)), MC.fig.button('reset', T.g.zero, zero));
    const ro = MC.fig.readout(fig.readout, [{ key: 'p', label: T.g.like }, { key: 'l', label: T.g.loss }, { key: 'w', label: T.g.gw }, { key: 'b', label: T.g.gb }]);
    function sync() {
      sw.set(w);
      sb.set(b);
      draw();
    }
    function draw() {
      p.clear();
      const Y = CLS[set];
      CLS.x.forEach((x, i) => p.seg(x, Y[i] ? 0 : 1, x, sig(w * x + b), 'curve thick ' + (Y[i] ? 'accent' : 'warm')));
      p.fn((x) => sig(w * x + b), 'curve', { n: 300 });
      CLS.x.forEach((x, i) => p.dot(x, Y[i], Y[i] ? 'accent' : 'warm', 5.5));
      const g = logit(CLS.x, Y, w, b, lam);
      ro.set('p', small(g.like));
      ro.set('l', U.fixed(g.loss, 4), 'accent');
      ro.set('w', U.fixed(g.gw, 4));
      ro.set('b', U.fixed(g.gb, 4));
      if (Math.hypot(g.gw, g.gb) < 5e-4) setNote(fig, T.g.top, 'ok');
      else if (set === 'sep' && !lam && w > 2) setNote(fig, T.g.inf);
      else setNote(fig, T.g.note);
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
