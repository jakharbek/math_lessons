/* «Предел» по составляющим: на бесконечности (infty) — навыки, задачи и рисунок. Формат данных — ../drill.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const { tx, poly, lim, fr } = MC.limitDrill;
  const R = String.raw;
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const LIMQ = ['Найдите предел.', 'Find the limit.', 'Limitni toping.'];
  /** Случайный многочлен степени n со старшим коэффициентом k. */
  const rp = (r, n, k) => Array.from({ length: n + 1 }, (_, i) => (i === n ? k : r.int(-5, 5)));
  const mono = (k, n) => tx(poly(Array(n).fill(0).concat(k)));
  const q2 = (P, Q) => `(${poly(P)})/(${poly(Q)})`;
  const KEEP = (a, b) => [`Старшие члены: $${a}$ сверху и $${b}$ снизу.`, `The leading terms: $${a}$ on the top and $${b}$ on the bottom.`, `Bosh hadlar: suratda $${a}$, maxrajda $${b}$.`];

  const skills = [
    {
      id: 'equal', n: ['Степени равны', 'Equal powers', 'Darajalar teng'],
      r: ['Если старшие степени сверху и снизу одинаковы, предел — отношение старших коэффициентов. Младшие члены при огромном $x$ незаметны.', 'If the highest powers on the top and on the bottom are the same, the limit is the ratio of the leading coefficients. The lower terms are negligible for a huge $x$.', 'Surat va maxrajdagi eng yuqori darajalar bir xil bo‘lsa, limit bosh koeffitsiyentlar nisbatiga teng. Ulkan $x$ da kichik hadlar sezilmaydi.'],
      ask: LIMQ,
      gen(r, lv) {
        const n = lv === 1 ? r.int(1, 2) : r.int(2, 3);
        const [a, b] = [r.nz(lv === 1 ? 6 : 9), r.int(1, lv === 1 ? 3 : 7)];
        const [P, Q] = [rp(r, n, a), rp(r, n, b)];
        if (P.slice(0, n).every((c) => !c)) P[0] = 1;
        if (Q.slice(0, n).every((c) => !c)) Q[0] = 2;
        // часть чисел прячем: многочлен записан не по порядку
        const shuf = lv === 3 && P[0];
        const top = shuf ? poly([P[0]]) + poly([0].concat(P.slice(1))).replace(/^(?!-)/, '+') : poly(P);
        const f = `(${top})/(${poly(Q)})`;
        return { tex: lim(f, 'inf'), v: a / b, steps: [KEEP(mono(a, n), mono(b, n)), `$\\dfrac{${mono(a, n)}}{${mono(b, n)}} = ${fr(a / b)}$`], wrongs: [[1, 'one'], ['inf', 'noinf']], chk: { f, a: 'inf' } };
      },
    },
    {
      id: 'degree', n: ['Сравнить степени', 'Compare the powers', 'Darajalarni solishtirish'],
      r: [R`Сверху степень меньше — предел $0$. Больше — бесконечность, а её знак даёт отношение старших членов: при $x \to -\infty$ нечётная степень отрицательна.`, R`A lower power on the top gives $0$. A higher one gives infinity, and its sign comes from the ratio of the leading terms: for $x \to -\infty$ an odd power is negative.`, R`Suratda daraja kichik bo‘lsa — limit $0$. Katta bo‘lsa — cheksizlik, ishorasini bosh hadlar nisbati beradi: $x \to -\infty$ da toq daraja manfiy.`],
      ask: LIMQ,
      gen(r, lv) {
        const [n, m] = r.pick(lv === 1 ? [[1, 2], [2, 1], [1, 3], [3, 1]] : [[1, 2], [2, 1], [3, 1], [3, 2], [2, 3], [4, 2]]);
        const neg = lv > 1 && r.f() < 0.6;
        const [a, b] = [r.nz(5), r.int(1, 4)];
        const f = q2(rp(r, n, a), rp(r, m, b));
        const s = Math.sign(a) * (neg ? (-1) ** (n - m) : 1);
        const v = n < m ? 0 : s > 0 ? 'inf' : '-inf';
        const k = Math.abs(n - m);
        const mm = tx(k === 1 ? 'x' : 'x^' + k);
        const rest = `${a === b ? '' : a === -b ? '-' : fr(a / b) + ' \\cdot '}${mm}`;
        return { tex: lim(f, neg ? '-inf' : 'inf'), v, steps: [KEEP(mono(a, n), mono(b, m)), n < m ? [`Остаётся число, делённое на $${mm}$, — это ноль.`, `A number divided by $${mm}$ remains, which is zero.`, `$${mm}$ ga bo‘lingan son qoladi — bu nol.`] : [`Остаётся $${rest}$ при $x \\to ${neg ? '-' : '+'}\\infty$.`, `$${rest}$ remains for $x \\to ${neg ? '-' : '+'}\\infty$.`, `$x \\to ${neg ? '-' : '+'}\\infty$ da $${rest}$ qoladi.`]], wrongs: [[a / b, 'noinf'], [n < m ? 'inf' : 0, 'noinf']], chk: { f, a: neg ? '-inf' : 'inf' } };
      },
    },
    {
      id: 'root', n: ['Корень из многочлена', 'The root of a polynomial', 'Ko‘phad ildizi'],
      r: [R`При $x \to +\infty$ корень $\sqrt{m^2x^2 + \dots}$ ведёт себя как $mx$: степень под корнем делится пополам, коэффициент извлекается.`, R`For $x \to +\infty$ the root $\sqrt{m^2x^2 + \dots}$ behaves like $mx$: the power under the root is halved and the root of the coefficient is taken.`, R`$x \to +\infty$ da $\sqrt{m^2x^2 + \dots}$ ildiz $mx$ kabi bo‘ladi: ildiz ostidagi daraja ikkiga bo‘linadi, koeffitsiyentdan ildiz olinadi.`],
      ask: LIMQ,
      gen(r, lv) {
        const [m, b] = [r.int(1, 5), r.int(1, 4)];
        const c = lv === 3 ? r.nz(3) : 0;
        const u = `sqrt(${poly([r.nz(7), r.int(-4, 4), m * m])})`;
        const f = `${c && m + c !== 0 ? `(${poly([0, c])}+${u})` : u}/(${poly([r.nz(6), b])})`;
        const v = (m + (c && m + c !== 0 ? c : 0)) / b;
        return { tex: lim(f, 'inf'), v, steps: [`$${tx(u)} \\sim ${m === 1 ? '' : m}x$`, KEEP(mono(v * b, 1), mono(b, 1)), `$${fr(v)}$`], wrongs: [[(m * m + (c && m + c !== 0 ? c : 0)) / b, 'square'], [-v, 'sign'], [1, 'one']], chk: { f, a: 'inf' } };
      },
    },
    {
      id: 'minus', n: ['Корень при x → −∞', 'A root for x → −∞', 'x → −∞ da ildiz'],
      r: [R`$\sqrt{x^2} = |x|$, а при $x \to -\infty$ это $-x$. Поэтому $\sqrt{m^2x^2 + \dots}$ ведёт себя как $-mx$, а не как $mx$.`, R`$\sqrt{x^2} = |x|$, and for $x \to -\infty$ this is $-x$. So $\sqrt{m^2x^2 + \dots}$ behaves like $-mx$ and not like $mx$.`, R`$\sqrt{x^2} = |x|$, $x \to -\infty$ da bu $-x$. Shuning uchun $\sqrt{m^2x^2 + \dots}$ ildiz $mx$ emas, $-mx$ kabi bo‘ladi.`],
      ask: LIMQ,
      gen(r, lv) {
        const [m, b] = [r.int(1, 5), lv === 1 ? r.int(1, 3) : r.nz(4)];
        const u = `sqrt(${poly([r.nz(7), lv === 1 ? 0 : r.int(-4, 4), m * m])})`;
        const c = lv === 3 ? r.not(() => r.nz(4), m) : 0;
        const f = `${c ? `(${poly([0, c])}+${u})` : u}/(${poly([r.nz(6), b])})`;
        const v = (c - m) / b;
        return { tex: lim(f, '-inf'), v, steps: [`$${tx(u)} \\sim |${m === 1 ? '' : m}x| = -${m === 1 ? '' : m}x$`, KEEP(mono(c - m, 1), mono(b, 1)), `$${fr(v)}$`], wrongs: [[(c + m) / b, 'minusroot']], chk: { f, a: '-inf' } };
      },
    },
    {
      id: 'diff', n: ['Разность ∞ − ∞', 'The difference ∞ − ∞', '∞ − ∞ ayirma'],
      r: [R`Умножьте и разделите на сопряжённое: $\sqrt{x^2 + bx} - x = \frac{bx}{\sqrt{x^2 + bx} + x}$. Внизу две одинаковые части, поэтому ответ — $\frac{b}{2}$.`, R`Multiply and divide by the conjugate: $\sqrt{x^2 + bx} - x = \frac{bx}{\sqrt{x^2 + bx} + x}$. There are two equal parts on the bottom, so the answer is $\frac{b}{2}$.`, R`Qo‘shma ifodaga ko‘paytiring va bo‘ling: $\sqrt{x^2 + bx} - x = \frac{bx}{\sqrt{x^2 + bx} + x}$. Maxrajda ikki teng qism bor, shuning uchun javob $\frac{b}{2}$.`],
      ask: LIMQ,
      gen(r, lv) {
        const m = lv < 3 ? 1 : r.int(2, 3);
        const [b, d] = [lv === 1 ? 2 * r.int(1, 6) : r.nz(9), lv === 1 ? 0 : r.nz(6)];
        const c = lv === 3 ? r.nz(3) : 0;
        const u = `sqrt(${poly([d, b, m * m])})`;
        const f = `${u}-${c ? `(${poly([c, m])})` : m === 1 ? 'x' : m + 'x'}`;
        const v = b / (2 * m) - c;
        const mx = m === 1 ? 'x' : m + 'x';
        return { tex: lim(f, 'inf'), v, steps: [`$${tx(u)} - ${mx} = \\dfrac{${tx(poly([d, b]))}}{${tx(u)} + ${mx}}$`, `$\\to \\dfrac{${b}}{${2 * m}}${b % (2 * m) && Math.abs(b) !== 2 * m ? '' : ' = ' + fr(b / (2 * m))}$`].concat(c ? [`$${fr(b / (2 * m))} ${c < 0 ? '+' : '-'} ${Math.abs(c)} = ${fr(v)}$`] : []), wrongs: [[0, 'zero'], [b / m - c, 'half'], [b / (2 * m), 'dropped']], chk: { f, a: 'inf' } };
      },
    },
    {
      id: 'speed', n: ['Логарифм, степень, экспонента', 'Logarithm, power, exponential', 'Logarifm, daraja, eksponenta'],
      r: [R`$\ln x \ll x^p \ll e^{x}$ при $x \to +\infty$. Частное «медленная на быструю» идёт к нулю, «быстрая на медленную» — к бесконечности, какими бы ни были коэффициенты.`, R`$\ln x \ll x^p \ll e^{x}$ for $x \to +\infty$. The quotient “slow over fast” goes to zero and “fast over slow” to infinity, whatever the coefficients are.`, R`$x \to +\infty$ da $\ln x \ll x^p \ll e^{x}$. Sekinning tezga nisbati nolga, tezning sekinga nisbati cheksizlikka boradi, koeffitsiyentlar qanday bo‘lishidan qat’i nazar.`],
      ask: LIMQ,
      gen(r, lv) {
        const p = r.int(1, 6);
        const pw = p === 1 ? 'x' : 'x^' + p;
        const F = [[lv === 1 ? 'ln(x)' : `ln(x)^${r.int(2, 3)}`, 0], [lv === 3 ? 'sqrt(x)' : pw, 1], [lv === 1 ? 'exp(x)' : `exp(${r.int(2, 3)}x)`, 2]];
        const [i, j] = r.pick([[0, 1], [1, 0], [1, 2], [2, 1], [0, 2], [2, 0]]);
        const k = lv > 1 ? r.nz(9) : r.int(1, 9);
        const f = `${k === 1 ? '' : k === -1 ? '-' : k + '*'}${F[i][0]}/${F[j][0]}`;
        const v = i < j ? 0 : k > 0 ? 'inf' : '-inf';
        return { tex: lim(f, 'inf'), v, steps: [`$${tx(F[Math.min(i, j)][0])} \\ll ${tx(F[Math.max(i, j)][0])}$`, i < j ? ['Быстрая функция стоит внизу: дробь тает.', 'The fast function is on the bottom: the fraction melts away.', 'Tez funksiya maxrajda: kasr nolga boradi.'] : ['Быстрая функция стоит наверху: дробь растёт без границы.', 'The fast function is on the top: the fraction grows without a bound.', 'Tez funksiya suratda: kasr chegarasiz o‘sadi.']], wrongs: [[1, 'one'], [i < j ? 'inf' : 0, 'noinf']], chk: { f, a: 'inf' } };
      },
    },
  ];

  const B = (key, level, f, a, title, idea) => ({ key: 'lm-inf-' + key, kind: 'infty', level, infty: { f, a }, title, idea });
  const bank = [
    B('line', 1, '(4x-3)/(2x+5)', 'inf', t3('Две прямые', 'Two lines', 'Ikki to‘g‘ri chiziq'), t3('Гипербола прижимается к горизонтальной прямой: её высота и есть предел.', 'A hyperbola hugs a horizontal line: its height is the limit.', 'Giperbola gorizontal to‘g‘ri chiziqqa yaqinlashadi: uning balandligi limitdir.')),
    B('cubes', 1, '(6x^3+x)/(2x^3-5)', '-inf', t3('Кубы при минус бесконечности', 'Cubes at minus infinity', 'Minus cheksizlikda kublar'), t3('Когда степени равны, направление не важно: знаки сверху и снизу меняются вместе.', 'When the powers are equal, the direction does not matter: the signs on the top and on the bottom change together.', 'Darajalar teng bo‘lsa, yo‘nalish muhim emas: surat va maxraj ishorasi birga o‘zgaradi.')),
    B('grow', 2, '(x^3-2x)/(5x^2+1)', '-inf', t3('Числитель обгоняет', 'The numerator overtakes', 'Surat o‘zib ketadi'), t3('Остаётся первая степень $x$, а она при $x \\to -\\infty$ отрицательна.', 'The first power of $x$ remains, and it is negative for $x \\to -\\infty$.', '$x$ ning birinchi darajasi qoladi, u esa $x \\to -\\infty$ da manfiy.')),
    B('rootsum', 2, '(x+sqrt(4x^2+1))/(3x-2)', 'inf', t3('Корень складывается с x', 'A root is added to x', 'Ildiz x ga qo‘shiladi'), t3('Сначала замените корень его главным членом, потом складывайте.', 'Replace the root with its leading term first and then add.', 'Avval ildizni bosh hadiga almashtiring, keyin qo‘shing.')),
    B('minus2', 3, 'sqrt(9x^2-x)/(3x+1)', '-inf', t3('Тот же корень, другой конец оси', 'The same root, the other end of the axis', 'O‘sha ildiz, o‘qning boshqa uchi'), t3('Слева корень положителен, а знаменатель отрицателен, поэтому ответ со знаком минус.', 'On the left the root is positive and the denominator is negative, so the answer has a minus sign.', 'Chapda ildiz musbat, maxraj manfiy, shuning uchun javob minus ishorali.')),
    B('diff2', 3, 'sqrt(4x^2+3x)-2x', 'inf', t3('Зазор между корнем и прямой', 'The gap between a root and a line', 'Ildiz va to‘g‘ri chiziq orasidagi farq'), t3('Разность двух огромных чисел может быть меньше единицы. Её показывает сопряжённое.', 'The difference of two huge numbers may be less than one. The conjugate reveals it.', 'Ikki ulkan son ayirmasi birdan kichik bo‘lishi mumkin. Uni qo‘shma ifoda ko‘rsatadi.')),
  ];

  const scene = {
    title: [R`Доля каждого слагаемого в $x^2 + 10x + 100$ при растущем $x$`, R`The share of every term of $x^2 + 10x + 100$ as $x$ grows`, R`$x$ o‘sganda $x^2 + 10x + 100$ dagi har bir hadning ulushi`],
    init: { e: 1 }, sliders: [{ k: 'e', l: ['Аргумент $x$', 'Argument $x$', 'Argument $x$'], min: 0, max: 4, step: 0.1, map: (v) => 10 ** v, d: 1 }],
    legend: [['m', '$x^2$'], ['l', '$10x$'], ['r', '$100$']],
    draw(P, W, K) {
      const sh = (i) => (u) => { const x = 10 ** u; const s = x * x + 10 * x + 100; return (100 * [x * x, 10 * x, 100][i]) / s; };
      return K.C.pic({ W, xr: [0, 4], yr: [-4, 106], fs: [{ f: sh(0), cls: 'k0' }, { f: sh(1), cls: 'k1' }, { f: sh(2), cls: 'k2' }], vl: [{ x: P.e, cls: 'win' }], dots: [0, 1, 2].map((i) => ({ x: P.e, y: sh(i)(P.e), cls: ['m', 'l', 'r'][i] })), xl: 'lg x', yl: '%', nf: K.nf });
    },
    say(P, K) {
      const x = 10 ** P.e;
      const s = x * x + 10 * x + 100;
      const [a, b, c] = [x * x, 10 * x, 100].map((v) => K.tex((100 * v) / s, 2) + R`\,\%`);
      const w = x * x / s > 0.99 ? ['От младших членов почти ничего не осталось, их можно отбросить.', 'Almost nothing is left of the lower terms, they may be dropped.', 'Kichik hadlardan deyarli hech narsa qolmadi, ularni tashlab yuborish mumkin.'] : x * x / s > 0.5 ? ['Старший член уже главный, но младшие ещё заметны.', 'The leading term is already the main one, but the lower ones are still visible.', 'Bosh had allaqachon asosiy, lekin kichiklari hali sezilarli.'] : P.e > 0.95 ? ['Слагаемые пока сравнимы: при $x = 10$ они равны, а дальше $x^2$ уходит вперёд.', 'The terms are still comparable: they are equal at $x = 10$, and then $x^2$ pulls ahead.', 'Qo‘shiluvchilar hali yaqin: $x = 10$ da ular teng, keyin $x^2$ oldinga chiqadi.'] : ['Около нуля главные как раз младшие члены. Поэтому правило старшей степени работает только на бесконечности.', 'Near zero the lower terms are the main ones. That is why the rule of the highest power works only at infinity.', 'Nol yaqinida aynan kichik hadlar asosiy. Shuning uchun yuqori daraja qoidasi faqat cheksizlikda ishlaydi.'];
      return [`Квадрат даёт $${a}$ суммы, $10x$ — $${b}$, сотня — $${c}$. ${w[0]}`, `The square gives $${a}$ of the sum, $10x$ gives $${b}$, the hundred gives $${c}$. ${w[1]}`, `Kvadrat yig‘indining $${a}$ ini, $10x$ $${b}$ ini, yuz esa $${c}$ ini beradi. ${w[2]}`];
    },
  };
  MC.limitPartData = { kind: 'infty', skills, bank, scene };
})(typeof window !== 'undefined' ? window : globalThis);
