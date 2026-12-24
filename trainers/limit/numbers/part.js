/* «Предел» по составляющим: приблизиться числами (look) — навыки, задачи и рисунок. Формат данных — ../drill.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const { tx, poly, kx, lim } = MC.limitDrill;
  const R = String.raw;
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const n = (v, d = 6) => String(+v.toFixed(d));
  const ev = (f, x) => MC.expr.evaluate(MC.expr.compile(f, ['x']).ast, { x });
  const HS = [0.1, 0.01, 0.001];
  /** Таблица: x и f(x) слева и справа от точки. */
  const table = (f, a, d = 4) => { const xs = HS.map((h) => a - h).concat(HS.slice().reverse().map((h) => a + h)); return [['x'].concat(xs.map((x) => n(x))), ['f(x)'].concat(xs.map((x) => { const y = ev(f, x); return Math.abs(y) >= 1000 ? String(Math.round(y)) : n(y, d); }))]; };

  const skills = [
    {
      id: 'val', n: ['Посчитать значение рядом с точкой', 'Compute a value next to the point', 'Nuqta yonidagi qiymatni hisoblash'],
      r: [R`Сначала упростите функцию, потом подставляйте $x = a + h$. У $\frac{x^2-a^2}{x-a}$ рядом с точкой остаётся просто $x + a$.`, R`Simplify the function first and then substitute $x = a + h$. For $\frac{x^2-a^2}{x-a}$ only $x + a$ remains next to the point.`, R`Avval funksiyani soddalashtiring, keyin $x = a + h$ ni qo‘ying. $\frac{x^2-a^2}{x-a}$ dan nuqta yonida shunchaki $x + a$ qoladi.`],
      ask: ['Чему равно значение?', 'What is the value?', 'Qiymat nechaga teng?'],
      gen(r, lv) {
        const a = r.int(1, 5);
        const h = r.pick(lv === 1 ? [0.1, -0.1] : [0.1, -0.1, 0.01, -0.01]);
        const x = +(a + h).toFixed(4);
        if (lv === 1) { const c = r.nz(5); const f = poly([c, r.int(2, 4)]); return { type: 'num', tex: `f(x) = ${tx(f)},\\quad f(${x}) = \\,?`, v: +ev(f, x).toFixed(6), steps: [`$f(${x}) = ${f.replace('x', R` \cdot ` + x)} = ${n(ev(f, x))}$`] }; }
        const k = lv === 2 ? 1 : r.int(2, 3);
        const f = `(${poly([-k * a * a, 0, k])})/(${poly([-a, 1])})`;
        const v = +(k * (x + a)).toFixed(6);
        return { type: 'num', tex: `f(x) = ${tx(f)},\\quad f(${x}) = \\,?`, v, steps: [`$${tx(f)} = ${k > 1 ? `${k}(x + ${a})` : `x + ${a}`}, \\quad x \\ne ${a}$`, `$f(${x}) = ${k > 1 ? `${k} \\cdot (${x} + ${a})` : `${x} + ${a}`} = ${n(v)}$`], wrongs: [[k * 2 * a, 'dropped']], chk: { near: f, x } };
      },
    },
    {
      id: 'guess', n: ['Прочитать предел по таблице', 'Read the limit from a table', 'Limitni jadvaldan o‘qish'],
      r: ['Смотрите отдельно на левую и правую половины таблицы. Если обе идут к одному числу, это предел. Если числа разные — предела нет; если растут без границы с одним знаком — бесконечность.', 'Look at the left and the right halves of the table separately. If both go to one number, it is the limit. Different numbers mean no limit; values growing without bound with one sign mean infinity.', 'Jadvalning chap va o‘ng yarmiga alohida qarang. Ikkalasi bitta songa borsa — bu limit. Sonlar har xil bo‘lsa — limit yo‘q; bir xil ishora bilan chegarasiz o‘ssa — cheksizlik.'],
      ask: ['Точка — в середине таблицы, между левыми и правыми значениями $x$. Чему равен предел?', 'The point is in the middle of the table, between the left and the right values of $x$. What is the limit?', 'Nuqta jadval o‘rtasida, $x$ ning chap va o‘ng qiymatlari orasida. Limit nechaga teng?'],
      gen(r, lv) {
        const a = r.int(1, 4);
        const k = r.int(2, 5);
        const easy = [() => [`(x^2-${a * a})/(x-${a})`, a, 2 * a], () => [`sin(${k}x)/x`, 0, k], () => [`${k}x+(x-${a})^2`, a, k * a]];
        const hard = [() => [`${k}*x/abs(x)+x`, 0, 'none', [[0, 'avg']]], () => [`${k}/(x-${a})^2`, a, 'inf'], () => [`-${k}/(x-${a})^2`, a, '-inf'], () => [`${k}/(x-${a})`, a, 'none', [['inf', 'noinf'], ['-inf', 'noinf']]], () => ['(sqrt(x+4)-2)/x', 0, 0.25]];
        const [f, p, v, w] = r.pick(lv === 1 ? easy : lv === 2 ? easy.concat(hard) : hard)();
        const L = MC.limSeries.limit(MC.expr.compile(f, ['x']).ast, MC.limSeries.at(String(p)));
        const q = (z) => MC.limit.limTex(z, 'en');
        return { tex: null, table: table(f, p), v, wrongs: w || [], steps: [[`Слева значения идут к $${q(L.left || L)}$, справа — к $${q(L.right || L)}$.`, `On the left the values go to $${q(L.left || L)}$, on the right to $${q(L.right || L)}$.`, `Chapda qiymatlar $${q(L.left || L)}$ ga, o‘ngda $${q(L.right || L)}$ ga boradi.`], [`Таблицу дала функция $f(x) = ${tx(f)}$.`, `The table comes from the function $f(x) = ${tx(f)}$.`, `Jadvalni $f(x) = ${tx(f)}$ funksiya bergan.`]], chk: { f, a: String(p) } };
      },
    },
    {
      id: 'err', n: ['Измерить ошибку', 'Measure the error', 'Xatoni o‘lchash'],
      r: [R`Ошибка — расстояние от значения до предела: $|f(x) - L|$. Именно она должна таять, когда $x$ подходит к точке.`, R`The error is the distance from the value to the limit: $|f(x) - L|$. It is what must melt away as $x$ approaches the point.`, R`Xato — qiymatdan limitgacha masofa: $|f(x) - L|$. $x$ nuqtaga yaqinlashganda aynan shu kamayishi kerak.`],
      ask: [R`Найдите ошибку $|f(x) - L|$ в данной точке.`, R`Find the error $|f(x) - L|$ at the given point.`, R`Berilgan nuqtada $|f(x) - L|$ xatoni toping.`],
      gen(r, lv) {
        const a = r.int(1, 4);
        const h = r.pick(lv < 3 ? [0.1, -0.1] : [0.01, -0.01]);
        const x = +(a + h).toFixed(4);
        const k = r.int(2, 5);
        const [f, L] = lv === 1 ? [poly([r.nz(4), k])] : [poly([r.nz(4), 0, 1])];
        const l = L == null ? ev(f, a) : L;
        const y = +ev(f, x).toFixed(6);
        const v = +Math.abs(y - l).toFixed(6);
        return { type: 'num', tex: `f(x) = ${tx(f)},\\quad L = \\lim_{x \\to ${a}} f(x) = ${l},\\quad x = ${x}`, v, steps: [`$f(${x}) = ${n(y)}$`, `$|${n(y)} - ${l < 0 ? '(' + l + ')' : l}| = ${n(v)}$`], wrongs: [[y, 'diff'], [-v, 'sign']], chk: { f, a: String(a), L: l } };
      },
    },
    {
      id: 'rate', n: ['Узнать скорость приближения', 'Tell the rate of approach', 'Yaqinlashish tezligini bilish'],
      r: [R`Подошли к точке в 10 раз ближе. Ошибка упала в 10 раз — она порядка $h$; в 100 раз — порядка $h^2$; в 1000 — порядка $h^3$.`, R`Come 10 times closer to the point. If the error drops 10 times, it is of the order $h$; 100 times — of the order $h^2$; 1000 times — of the order $h^3$.`, R`Nuqtaga 10 marta yaqinroq bordik. Xato 10 marta kamaysa — u $h$ tartibida; 100 marta — $h^2$ tartibida; 1000 marta — $h^3$ tartibida.`],
      ask: [R`Таблица показывает ошибку на расстоянии $h$ от точки. Какой будет ошибка в последнем столбце?`, R`The table shows the error at the distance $h$ from the point. What is the error in the last column?`, R`Jadval nuqtadan $h$ masofadagi xatoni ko‘rsatadi. Oxirgi ustunda xato qanday bo‘ladi?`],
      gen(r, lv) {
        const p = lv === 1 ? r.int(1, 2) : r.int(1, 3);
        const c = r.int(2, 9);
        const e = (h) => +(c * h ** p).toPrecision(6);
        const s = (v) => (v < 1e-4 ? (() => { const [m, q] = v.toExponential().split('e'); return (m === '1' ? '' : m + R` \cdot `) + '10^{' + Number(q) + '}'; })() : n(v, 6));
        const v = e(0.01);
        return { type: 'num', table: [['h', '1', '0.1', '0.01'], ['|f - L|', s(e(1)), s(e(0.1)), '?']], v, steps: [`$${s(e(1))} : ${s(e(0.1))} = ${10 ** p}$`, [`Ошибка порядка $h${p > 1 ? '^' + p : ''}$: каждый шаг в 10 раз ближе делит её на $${10 ** p}$.`, `The error is of the order $h${p > 1 ? '^' + p : ''}$: every step 10 times closer divides it by $${10 ** p}$.`, `Xato $h${p > 1 ? '^' + p : ''}$ tartibida: har 10 marta yaqin qadam uni $${10 ** p}$ ga bo‘ladi.`], `$${s(e(0.1))} : ${10 ** p} = ${s(v)}$`] };
      },
    },
    {
      id: 'trap', n: ['Не поверить удобным числам', 'Not trusting convenient numbers', 'Qulay sonlarga ishonib qolmaslik'],
      r: [R`Таблица проверяет функцию только в нескольких точках. У колеблющейся функции числа $0{,}1$, $0{,}01$, $0{,}001$ могут случайно попасть в одну фазу. Посмотрите на формулу: гаснет ли колебание?`.replace(/\{,\}/g, '.'), R`A table checks the function only at a few points. For an oscillating function the numbers $0.1$, $0.01$, $0.001$ may happen to hit the same phase. Look at the formula: does the oscillation die out?`, R`Jadval funksiyani faqat bir necha nuqtada tekshiradi. Tebranuvchi funksiyada $0.1$, $0.01$, $0.001$ sonlari tasodifan bir fazaga tushishi mumkin. Formulaga qarang: tebranish so‘nadimi?`],
      ask: ['Посмотрите и на таблицу, и на формулу. Чему равен предел?', 'Look at both the table and the formula. What is the limit?', 'Jadvalga ham, formulaga ham qarang. Limit nechaga teng?'],
      gen(r) {
        const k = r.int(1, 6);
        const c = r.int(1, 9);
        const pool = [
          { f: `sin(${kx(k, 'pi')}/x)`, y: ['0', '0', '0'], v: 'none', w: [[0, 'exists']], s: [R`Синус пробегает все значения от $-1$ до $1$ сколь угодно близко к нулю.`, R`The sine runs through all the values from $-1$ to $1$ arbitrarily close to zero.`, R`Sinus nolga istalgancha yaqinda $-1$ dan $1$ gacha barcha qiymatlarni oladi.`] },
          { f: `cos(${2 * k}pi/x)`, y: ['1', '1', '1'], v: 'none', w: [[1, 'exists']], s: [R`При $x = \frac{${4 * k}}{101}$ косинус равен $0$, а не $1$, и таких точек около нуля бесконечно много.`, R`At $x = \frac{${4 * k}}{101}$ the cosine is $0$ and not $1$, and there are infinitely many such points near zero.`, R`$x = \frac{${4 * k}}{101}$ da kosinus $1$ emas, $0$ ga teng va nol yaqinida bunday nuqtalar cheksiz ko‘p.`] },
          { f: `x*sin(${kx(k, 'pi')}/x)`, y: ['0', '0', '0'], v: 0, w: [['none', 'exists']], s: [R`Здесь множитель $x$ гасит колебание: $|f(x)| \le |x| \to 0$.`, R`Here the factor $x$ damps the oscillation: $|f(x)| \le |x| \to 0$.`, R`Bu yerda $x$ ko‘paytuvchi tebranishni so‘ndiradi: $|f(x)| \le |x| \to 0$.`] },
          { f: `x+0.000${c}`, y: HS.map((h) => n(h + c / 1e4)), v: c / 1e4, w: [[0, 'dropped']], s: [R`Подставьте $x = 0$: остаётся маленькое, но не нулевое число.`, R`Substitute $x = 0$: a small but non-zero number remains.`, R`$x = 0$ ni qo‘ying: kichik, lekin nol bo‘lmagan son qoladi.`] },
        ];
        const q = r.pick(pool);
        return { tex: lim(q.f, '0'), table: [['x', '0.1', '0.01', '0.001'], ['f(x)'].concat(q.y)], v: q.v, wrongs: q.w, steps: [q.s], chk: { f: q.f, a: '0' } };
      },
    },
  ];

  const B = (key, level, f, a, title, idea, story) => Object.assign({ key: 'lm-look-' + key, kind: 'look', level, look: { f, a }, title, idea }, story ? { story } : {});
  const bank = [
    B('line', 1, '3x+1', '2', t3('Разминка: прямая', 'Warm-up: a line', 'Mashq: to‘g‘ri chiziq'), t3('У непрерывной функции соседи идут туда же, где стоит сама точка.', 'For a continuous function the neighbours go exactly where the point itself is.', 'Uzluksiz funksiyada qo‘shnilar nuqtaning o‘zi turgan joyga boradi.')),
    B('cube', 1, '(x^3-1)/(x-1)', '1', t3('Кубы вместо квадратов', 'Cubes instead of squares', 'Kvadratlar o‘rniga kublar'), t3('Таблица подсказывает ответ раньше, чем вы разложите дробь.', 'The table suggests the answer before you factor the fraction.', 'Jadval kasrni ajratishingizdan oldin javobni aytib qo‘yadi.')),
    B('root', 2, '(sqrt(x+1)-1)/x', '0', t3('Корень и половина', 'A root and one half', 'Ildiz va yarim'), t3('Числа идут к половине с двух сторон: снизу и сверху.', 'The numbers approach one half from both sides: from below and from above.', 'Sonlar yarimga ikki tomondan — pastdan va yuqoridan boradi.')),
    B('exp', 2, '(exp(x)-1)/x', '0', t3('Экспонента растёт с единичной скоростью', 'The exponential grows at unit speed', 'Eksponenta birlik tezlikda o‘sadi'), t3('Число $e$ выбрано так, чтобы этот предел был равен единице.', 'The number $e$ is chosen so that this limit equals one.', '$e$ soni shu limit birga teng bo‘ladigan qilib tanlangan.')),
    B('pole', 2, '1/(x-1)', '1', t3('В разные стороны', 'In opposite directions', 'Turli tomonlarga'), t3('Слева и справа функция уходит в противоположные бесконечности, поэтому общего ответа нет.', 'On the left and on the right the function goes to opposite infinities, so there is no common answer.', 'Chapda va o‘ngda funksiya qarama-qarshi cheksizliklarga ketadi, shuning uchun umumiy javob yo‘q.')),
    B('cos', 3, '(1-cos(x))/x^2', '0', t3('Половина, которую калькулятор может потерять', 'A half that a calculator may lose', 'Kalkulyator yo‘qotishi mumkin bo‘lgan yarim'), t3('Чем ближе к нулю, тем меньше верных знаков остаётся у разности близких чисел.', 'The closer to zero, the fewer correct digits are left in a difference of close numbers.', 'Nolga qancha yaqin bo‘lsa, yaqin sonlar ayirmasida shuncha kam to‘g‘ri raqam qoladi.')),
  ];

  const F = { hole: { f: '(x^2-1)/(x-1)', a: 1, L: 2 }, sinc: { f: 'sin(x)/x', a: 0, L: 1 }, jump: { f: 'x/abs(x)+x/2', a: 0, L: null } };
  const scene = {
    title: [R`Подведите метки к точке: на расстоянии $h$ слева и справа`, R`Bring the marks to the point: at the distance $h$ on the left and on the right`, R`Belgilarni nuqtaga yaqinlashtiring: chapda va o‘ngda $h$ masofada`],
    init: { g: 'hole', e: 0 }, segs: [{ k: 'g', l: ['Функция', 'Function', 'Funksiya'], opts: Object.entries(F).map(([k, q]) => [k, '$' + tx(q.f).replace(/dfrac/g, 'frac') + '$']) }],
    sliders: [{ k: 'e', l: ['Расстояние $h$', 'Distance $h$', 'Masofa $h$'], min: -4, max: 0, step: 0.1, map: (v) => 10 ** v, d: 4 }],
    legend: [['l', ['слева', 'left', 'chapda']], ['r', ['справа', 'right', 'o‘ngda']], ['lim', ['предел', 'limit', 'limit']]],
    draw(P, W, K) {
      const q = F[P.g];
      const h = 10 ** P.e;
      const f = (x) => ev(q.f, x);
      const xr = [q.a - 1.3, q.a + 1.3];
      return K.C.pic({ W, xr, fs: [{ f: (x) => (x < q.a ? f(x) : NaN), cls: 'c-l' }, { f: (x) => (x > q.a ? f(x) : NaN), cls: 'c-r' }], hl: q.L == null ? [] : [{ y: q.L, cls: 'lim', label: 'L' }], vl: [{ x: q.a, cls: 'pt' }], dots: (q.L == null ? [] : [{ x: q.a, y: q.L, open: true }]).concat([{ x: q.a - h, y: f(q.a - h), cls: 'l' }, { x: q.a + h, y: f(q.a + h), cls: 'r' }]), xl: 'x', yl: 'f(x)', nf: K.nf });
    },
    say(P, K) {
      const q = F[P.g];
      const h = 10 ** P.e;
      const [a, b] = [ev(q.f, q.a - h), ev(q.f, q.a + h)];
      const [A, Bv] = [K.tex(a, 6), K.tex(b, 6)];
      if (q.L == null) return [`Слева $${A}$, справа $${Bv}$. Разрыв между ними не закрывается, как близко ни подойти: слева значения идут к $-1$, справа к $1$. Общего предела нет.`, `Left $${A}$, right $${Bv}$. The gap between them does not close however near we come: the left values go to $-1$, the right ones to $1$. There is no common limit.`, `Chapda $${A}$, o‘ngda $${Bv}$. Qancha yaqin borsak ham, ular orasidagi farq yopilmaydi: chapdagilar $-1$ ga, o‘ngdagilar $1$ ga boradi. Umumiy limit yo‘q.`];
      const er = K.tex(Math.max(Math.abs(a - q.L), Math.abs(b - q.L)), 8);
      return [`Слева $${A}$, справа $${Bv}$. До числа $${q.L}$ остаётся не больше $${er}$. В самой точке функция не определена, и таблице это не мешает.`, `Left $${A}$, right $${Bv}$. No more than $${er}$ remains to the number $${q.L}$. The function is undefined at the point itself, and the table does not mind.`, `Chapda $${A}$, o‘ngda $${Bv}$. $${q.L}$ songacha ko‘pi bilan $${er}$ qoldi. Nuqtaning o‘zida funksiya aniqlanmagan, jadvalga bu xalaqit bermaydi.`];
    },
  };
  MC.limitPartData = { kind: 'look', skills, bank, scene };
})(typeof window !== 'undefined' ? window : globalThis);
