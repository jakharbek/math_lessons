/* «Предел» по составляющим: определение ε–δ (eps) — навыки, задачи и рисунок. Формат данных — ../drill.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const { tx, poly, sg } = MC.limitDrill;
  const R = String.raw;
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const n9 = (v) => +v.toPrecision(9);
  /** Прямая k·x + b в точке a с точностью ε. */
  function task(r, lv) {
    const k = lv === 1 ? r.int(2, 5) : r.nz(9);
    const [a, b] = [r.int(-3, 4), r.nz(7)];
    const d = r.pick(lv === 1 ? [0.1, 0.2, 0.5] : [0.01, 0.02, 0.05, 0.1, 0.2]);
    return { k, a, b, d, eps: n9(d * Math.abs(k)), f: poly([b, k]), L: k * a + b };
  }
  const given = (q) => R`f(x) = ${tx(q.f)},\quad a = ${q.a},\quad L = ${q.L}`;
  const mod = (s) => R`\left|${s}\right|`;
  const xa = (a) => (a ? `x ${a < 0 ? '+' : '-'} ${Math.abs(a)}` : 'x');

  const skills = [
    {
      id: 'dist', n: [R`Записать расстояние $|f(x) - L|$`, R`Write the distance $|f(x) - L|$`, R`$|f(x) - L|$ masofani yozish`],
      r: [R`Подставьте $f$ и $L$ в $f(x) - L$, приведите подобные и вынесите множитель. Должна появиться разность $x - a$: без неё $\delta$ не найти.`, R`Substitute $f$ and $L$ into $f(x) - L$, collect like terms and take out the factor. The difference $x - a$ must appear: without it $\delta$ cannot be found.`, R`$f(x) - L$ ga $f$ va $L$ ni qo‘ying, o‘xshash hadlarni ixchamlang va ko‘paytuvchini qavsdan chiqaring. $x - a$ ayirma paydo bo‘lishi kerak: usiz $\delta$ ni topib bo‘lmaydi.`],
      ask: [R`Чему равно $M$ в равенстве $|f(x) - L| = M \cdot |x - a|$?`, R`What is $M$ in the equality $|f(x) - L| = M \cdot |x - a|$?`, R`$|f(x) - L| = M \cdot |x - a|$ tenglikda $M$ nimaga teng?`],
      gen(r, lv) {
        const q = task(r, lv);
        const M = Math.abs(q.k);
        return { type: 'num', tex: given(q), v: M, steps: [`$${mod(tx(q.f) + ' ' + sg(-q.L).replace(/^([+-])0$/, ''))} = ${mod(tx(poly([-q.k * q.a, q.k])))}$`, `$= ${M}\\,|${xa(q.a)}|$`], wrongs: q.k < 0 ? [[q.k, 'sign']] : [], chk: { ok: () => Math.abs(Math.abs(q.k * (q.a + 0.3) + q.b - q.L) - M * 0.3) < 1e-9 } };
      },
    },
    {
      id: 'delta', n: [R`Найти $\delta$ для прямой`, R`Find $\delta$ for a line`, R`To‘g‘ri chiziq uchun $\delta$ topish`],
      r: [R`Нужно $M|x-a| < \varepsilon$, значит $|x-a| < \frac{\varepsilon}{M}$. Наибольшее годное $\delta = \frac{\varepsilon}{M}$, любое меньшее тоже подходит. Чем круче прямая, тем уже окно.`, R`We need $M|x-a| < \varepsilon$, that is $|x-a| < \frac{\varepsilon}{M}$. The largest suitable $\delta$ is $\frac{\varepsilon}{M}$, and any smaller one fits too. The steeper the line, the narrower the window.`, R`$M|x-a| < \varepsilon$ kerak, demak $|x-a| < \frac{\varepsilon}{M}$. Eng katta yaroqli $\delta = \frac{\varepsilon}{M}$, undan kichigi ham yaraydi. Chiziq qancha tik bo‘lsa, oyna shuncha tor.`],
      ask: [R`Найдите наибольшее годное $\delta$.`, R`Find the largest suitable $\delta$.`, R`Eng katta yaroqli $\delta$ ni toping.`],
      gen(r, lv) {
        const q = task(r, lv);
        const M = Math.abs(q.k);
        return { type: 'num', tex: given(q) + R`,\quad \varepsilon = ` + q.eps, v: q.d, steps: [`$|f(x) - L| = ${M}\\,|${xa(q.a)}| < ${q.eps}$`, `$|${xa(q.a)}| < \\dfrac{${q.eps}}{${M}} = ${q.d}$`], wrongs: M === 1 ? [] : [[n9(q.eps * M), 'inv'], [q.eps, 'coef']], chk: { ok: () => Math.abs(q.eps / M - q.d) < 1e-9 } };
      },
    },
    {
      id: 'fit', n: [R`Проверить готовое $\delta$`, R`Check a given $\delta$`, R`Berilgan $\delta$ ni tekshirish`],
      r: [R`Встаньте на край окна: $x = a \pm \delta$. Если и там $|f(x) - L| \le \varepsilon$, для прямой $\delta$ годится. Если больше — окно слишком широкое.`, R`Stand at the edge of the window: $x = a \pm \delta$. If $|f(x) - L| \le \varepsilon$ holds even there, this $\delta$ fits a line. If it is greater, the window is too wide.`, R`Oyna chetiga boring: $x = a \pm \delta$. U yerda ham $|f(x) - L| \le \varepsilon$ bo‘lsa, to‘g‘ri chiziq uchun $\delta$ yaraydi. Katta bo‘lsa — oyna juda keng.`],
      ask: [R`Годится ли это $\delta$?`, R`Does this $\delta$ fit?`, R`Bu $\delta$ yaraydimi?`],
      gen(r, lv) {
        const q = task(r, Math.max(lv, 1));
        const c = r.pick([0.5, 1, 2, 1.5]);
        const d = n9(q.d * c);
        const M = Math.abs(q.k);
        const w = n9(M * d);
        return { type: 'pick', tex: given(q) + R`,\quad \varepsilon = ` + q.eps + R`,\quad \delta = ` + d, opts: [['да', 'yes', 'ha'], ['нет', 'no', 'yo‘q']], i: c <= 1 ? 0 : 1, steps: [`$|f(a \\pm \\delta) - L| = ${M} \\cdot ${d} = ${w} ${c < 1 ? '<' : c === 1 ? '=' : '>'} ${q.eps}$`, c <= 1 ? [`Внутри окна $|x - a| < \\delta$, поэтому ошибка строго меньше $${q.eps}$.`, `Inside the window $|x - a| < \\delta$, so the error is strictly less than $${q.eps}$.`, `Oyna ichida $|x - a| < \\delta$, shuning uchun xato qat’iy $${q.eps}$ dan kichik.`] : ['Рядом с краем окна график выходит из полосы.', 'Near the edge of the window the graph leaves the band.', 'Oyna cheti yaqinida grafik yo‘lakdan chiqadi.']], chk: { ok: () => (Math.abs(q.k) * d <= q.eps + 1e-12) === (c <= 1) } };
      },
    },
    {
      id: 'win', n: ['Окно для кривой', 'The window for a curve', 'Egri chiziq uchun oyna'],
      r: [R`Решите $f(x) = L - \varepsilon$ и $f(x) = L + \varepsilon$. У кривой концы стоят на разном расстоянии от $a$. Окно симметрично, поэтому $\delta$ — меньшее из двух расстояний.`, R`Solve $f(x) = L - \varepsilon$ and $f(x) = L + \varepsilon$. For a curve the ends are at different distances from $a$. The window is symmetric, so $\delta$ is the smaller of the two distances.`, R`$f(x) = L - \varepsilon$ va $f(x) = L + \varepsilon$ ni yeching. Egri chiziqda uchlar $a$ dan har xil masofada. Oyna simmetrik, shuning uchun $\delta$ — ikki masofaning kichigi.`],
      ask: [R`Найдите наибольшее годное $\delta$. Ответ — точное число, округлять не придётся.`, R`Find the largest suitable $\delta$. The answer is an exact number, no rounding is needed.`, R`Eng katta yaroqli $\delta$ ni toping. Javob — aniq son, yaxlitlash kerak emas.`],
      gen(r, lv) {
        // √x: концы — квадраты; x²: концы — корни из круглых чисел
        const rt = r.f() < 0.5;
        const c = r.int(0, 5);
        const s = `${rt ? 'sqrt(x)' : 'x^2'}${c && lv > 1 ? sg(c) : ''}`;
        const c0 = lv > 1 ? c : 0;
        if (rt) {
          const [m, e] = [r.int(2, 7), r.pick(lv === 1 ? [1] : [1, 0.5])];
          const [l, u] = [(m - e) ** 2, (m + e) ** 2];
          const v = m * m - l;
          return { type: 'num', tex: R`f(x) = ${tx(s)},\quad a = ${m * m},\quad L = ${m + c0},\quad \varepsilon = ${e}`, v, steps: [`$x_1 = ${m - e}^2 = ${l}, \\qquad x_2 = ${m + e}^2 = ${u}$`, `$${m * m} - ${l} = ${v}, \\qquad ${u} - ${m * m} = ${u - m * m}$`, `$\\delta = \\min(${v};\\ ${u - m * m}) = ${v}$`], wrongs: [[u - m * m, 'side'], [e, 'coef']], chk: { ok: () => Math.abs(Math.sqrt(m * m - v) - (m - e)) < 1e-9 && Math.sqrt(m * m + v) <= m + e } };
        }
        const [m, d] = [r.int(1, 6), r.pick(lv === 1 ? [1] : [1, 0.5, 0.1])];
        const u = n9((m + d) ** 2);
        const eps = n9(u - m * m);
        const lo = m * m - eps;
        const x1 = lo > 0 ? n9(Math.sqrt(lo)) : null;
        const X1 = x1 === null ? R`\text{—}` : +x1.toFixed(3);
        return { type: 'num', tex: R`f(x) = ${tx(s)},\quad a = ${m},\quad L = ${m * m + c0},\quad \varepsilon = ${eps}`, v: d, steps: [`$x_2 = \\sqrt{${m * m} + ${eps}} = ${n9(m + d)}, \\qquad ${n9(m + d)} - ${m} = ${d}$`, x1 === null ? ['Слева график до нижнего края полосы рядом с точкой не доходит.', 'On the left the graph does not reach the lower edge of the band near the point.', 'Chapda grafik nuqta yaqinida yo‘lakning pastki chetiga yetmaydi.'] : `$x_1 = \\sqrt{${m * m} - ${eps}} \\approx ${X1}, \\qquad ${m} - ${X1} \\approx ${+(m - x1).toFixed(3)}$`, [`Меньшее расстояние — правое: $\\delta = ${d}$.`, `The smaller distance is the right one: $\\delta = ${d}$.`, `Kichik masofa — o‘ngdagisi: $\\delta = ${d}$.`]], wrongs: [[eps, 'coef']].concat(x1 === null ? [] : [[+(m - x1).toFixed(6), 'side']]), chk: { ok: () => Math.abs((m + d) ** 2 - m * m - eps) < 1e-7 && m * m - (m - d) ** 2 <= eps + 1e-9 } };
      },
    },
    {
      id: 'par', n: [R`Приём $\delta = \min\left(1; \frac{\varepsilon}{M}\right)$`, R`The technique $\delta = \min\left(1, \frac{\varepsilon}{M}\right)$`, R`$\delta = \min\left(1; \frac{\varepsilon}{M}\right)$ usuli`],
      r: [R`$|x^2 - a^2| = |x - a|\,|x + a|$, и второй множитель меняется. Пообещайте $\delta \le 1$: тогда $|x + a| < 2a + 1 = M$ (при $a > 0$). Осталось $M|x-a| < \varepsilon$, и $\delta = \min\left(1; \frac{\varepsilon}{M}\right)$.`, R`$|x^2 - a^2| = |x - a|\,|x + a|$, and the second factor varies. Promise that $\delta \le 1$: then $|x + a| < 2a + 1 = M$ (for $a > 0$). It remains to have $M|x-a| < \varepsilon$, so $\delta = \min\left(1; \frac{\varepsilon}{M}\right)$.`, R`$|x^2 - a^2| = |x - a|\,|x + a|$, ikkinchi ko‘paytuvchi o‘zgaradi. $\delta \le 1$ deb va’da bering: unda $|x + a| < 2a + 1 = M$ ($a > 0$ da). $M|x-a| < \varepsilon$ qoldi, demak $\delta = \min\left(1; \frac{\varepsilon}{M}\right)$.`],
      ask: [R`Пообещайте $\delta \le 1$ и оцените множитель $|x + a|$ на этом окне. Какое $\delta$ получится из такой оценки?`, R`Promise that $\delta \le 1$ and bound the factor $|x + a|$ on that window. Which $\delta$ does this bound give?`, R`$\delta \le 1$ deb va’da bering va shu oynada $|x + a|$ ko‘paytuvchini baholang. Bunday bahodan qanday $\delta$ chiqadi?`],
      gen(r, lv) {
        const a = r.int(1, lv === 1 ? 4 : 9);
        const M = 2 * a + 1;
        const big = lv === 3 && r.f() < 0.4;
        const d = big ? 1 : r.pick(lv === 1 ? [0.1, 0.5, 0.2] : [0.01, 0.02, 0.05, 0.1]);
        const eps = n9(big ? M * r.pick([2, 1.5, 3]) : M * d);
        const c = lv > 1 ? r.nz(5) : 0;
        return { type: 'num', tex: R`f(x) = ${tx(poly([c, 0, 1]))},\quad a = ${a},\quad \varepsilon = ${eps}`, v: d, steps: [`$|x^2 - ${a * a}| = |x - ${a}|\\,|x + ${a}|, \\qquad {|x + ${a}|} < ${M}$`, `$\\dfrac{\\varepsilon}{M} = \\dfrac{${eps}}{${M}} = ${n9(eps / M)}$`, `$\\delta = \\min(1;\\ ${n9(eps / M)}) = ${d}$`], wrongs: [[eps, 'coef'], [n9(eps / (2 * a)), 'edge']].concat(big ? [[n9(eps / M), 'cap']] : []), chk: { ok: () => (a + d) ** 2 - a * a <= eps + 1e-9 } };
      },
    },
  ];

  const B = (key, level, f, a, eps, title, idea) => ({ key: 'lm-eps-' + key, kind: 'eps', level, eps: { f, a, eps }, title, idea });
  const bank = [
    B('steep', 1, '10x+3', '1', 0.1, t3('Крутая прямая', 'A steep line', 'Tik to‘g‘ri chiziq'), t3('Прямая растёт в десять раз быстрее аргумента, поэтому окно в десять раз уже полосы.', 'The line grows ten times as fast as the argument, so the window is ten times as narrow as the band.', 'Chiziq argumentdan o‘n marta tez o‘sadi, shuning uchun oyna yo‘lakdan o‘n marta tor.')),
    B('flat', 1, 'x/2+1', '4', 0.1, t3('Пологая прямая', 'A gentle line', 'Yotiq to‘g‘ri chiziq'), t3('Здесь $\\delta$ больше $\\varepsilon$: ошибка в аргументе уменьшается вдвое.', 'Here $\\delta$ is larger than $\\varepsilon$: the error of the argument is halved.', 'Bu yerda $\\delta$ $\\varepsilon$ dan katta: argumentdagi xato ikki marta kamayadi.')),
    B('neg', 2, '1-4x', '-2', 0.2, t3('Отрицательный наклон', 'A negative slope', 'Manfiy qiyalik'), t3('Знак наклона не важен: расстояние считают по модулю.', 'The sign of the slope does not matter: a distance is an absolute value.', 'Qiyalik ishorasi muhim emas: masofa modul bilan hisoblanadi.')),
    B('zero', 2, 'x^2', '0', 0.09, t3('Парабола в вершине', 'A parabola at its vertex', 'Parabola uchida'), t3('В нуле множитель $|x + a|$ сам маленький, и окно получается шире: $\\delta = \\sqrt{\\varepsilon}$.', 'At zero the factor $|x + a|$ is small itself, and the window is wider: $\\delta = \\sqrt{\\varepsilon}$.', 'Nolda $|x + a|$ ko‘paytuvchining o‘zi kichik va oyna kengroq chiqadi: $\\delta = \\sqrt{\\varepsilon}$.')),
    B('par3', 3, 'x^2+1', '3', 0.7, t3('Парабола в точке три', 'A parabola at three', 'Uch nuqtadagi parabola'), t3('Пообещайте $\\delta \\le 1$ — и второй множитель перестанет мешать.', 'Promise that $\\delta \\le 1$, and the second factor stops being a problem.', '$\\delta \\le 1$ deb va’da bering — va ikkinchi ko‘paytuvchi xalaqit bermay qoladi.')),
    B('lead', 3, '2x^2-x', '1', 0.4, t3('Парабола с коэффициентом', 'A parabola with a coefficient', 'Koeffitsiyentli parabola'), t3('Вынесите $x - a$ за скобку: второй множитель — прямая, и её легко ограничить на окне шириной в единицу.', 'Take out $x - a$: the second factor is a line, and it is easy to bound on a window of width one.', '$x - a$ ni qavsdan chiqaring: ikkinchi ko‘paytuvchi — to‘g‘ri chiziq, uni bir kenglikdagi oynada chegaralash oson.')),
  ];

  const FN = { line: { f: (x) => 2 * x - 1, inv: [(y) => (y + 1) / 2], a: 2, t: '2x - 1', yr: [0, 6] }, par: { f: (x) => x * x / 2, inv: [(y) => Math.sqrt(2 * y)], a: 2, t: R`\frac{x^2}{2}`, yr: [0, 5] }, root: { f: (x) => 2 * Math.sqrt(x), inv: [(y) => (y * y) / 4], a: 1, t: R`2\sqrt{x}`, yr: [0, 4] } };
  const win = (P) => { const q = FN[P.g]; const L = q.f(q.a); const [l, u] = [q.inv[0](Math.max(0, L - P.e)), q.inv[0](L + P.e)]; return { L, l, u, d: Math.min(q.a - l, u - q.a), a: q.a }; };
  const scene = {
    title: [R`Полоса $\varepsilon$ на оси $y$ и самое широкое окно $\delta$ на оси $x$`, R`The band $\varepsilon$ on the $y$ axis and the widest window $\delta$ on the $x$ axis`, R`$y$ o‘qidagi $\varepsilon$ yo‘lak va $x$ o‘qidagi eng keng $\delta$ oyna`],
    init: { g: 'par', e: 0.8 }, segs: [{ k: 'g', l: ['Функция', 'Function', 'Funksiya'], opts: Object.entries(FN).map(([k, q]) => [k, `$${q.t}$`]) }],
    sliders: [{ k: 'e', l: [R`Точность $\varepsilon$`, R`Accuracy $\varepsilon$`, R`Aniqlik $\varepsilon$`], min: 0.05, max: 1.2, step: 0.05, d: 2 }],
    legend: [['m', ['график', 'graph', 'grafik']], ['eps', [R`полоса $\varepsilon$`, R`the band $\varepsilon$`, R`$\varepsilon$ yo‘lak`]], ['win', [R`окно $\delta$`, R`the window $\delta$`, R`$\delta$ oyna`]]],
    draw(P, W, K) { const q = FN[P.g]; const w = win(P); return K.C.pic({ W, xr: [0, 3.6], yr: q.yr, fs: [{ f: q.f, cls: 'k0' }], bandY: [w.L - P.e, w.L + P.e], bandX: [[w.a - w.d, w.a + w.d]], dots: [{ x: w.a, y: w.L, cls: 'm', open: true }], xl: 'x', yl: 'f(x)', nf: K.nf }); },
    say(P, K) {
      const w = win(P);
      const same = Math.abs(w.a - w.l - w.u + w.a) < 1e-9;
      let k = 3; // разные запасы и записаны по-разному
      while (!same && k < 8 && K.tex(w.a - w.l, k) === K.tex(w.u - w.a, k)) k++;
      const [l, u, d] = [w.a - w.l, w.u - w.a, w.d].map((v) => K.tex(v, k));
      const t = same ? ['Прямая даёт одинаковый запас с обеих сторон.', 'A line leaves the same room on both sides.', 'To‘g‘ri chiziq ikkala tomonda bir xil zaxira beradi.'] : ['Запасы разные, поэтому берём меньший: окно должно быть симметричным.', 'The rooms differ, so we take the smaller one: the window has to be symmetric.', 'Zaxiralar har xil, shuning uchun kichigini olamiz: oyna simmetrik bo‘lishi kerak.'];
      return [`Слева до края полосы $${l}$, справа $${u}$. Значит, $\\delta = ${d}$. ${t[0]}`, `To the edge of the band it is $${l}$ on the left and $${u}$ on the right. So $\\delta = ${d}$. ${t[1]}`, `Yo‘lak chetigacha chapda $${l}$, o‘ngda $${u}$. Demak, $\\delta = ${d}$. ${t[2]}`];
    },
  };
  MC.limitPartData = { kind: 'eps', skills, bank, scene };
})(typeof window !== 'undefined' ? window : globalThis);
