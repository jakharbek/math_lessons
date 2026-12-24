/* «Предел» по составляющим: последовательности (seq) — навыки, задачи и рисунок. Формат данных — ../drill.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const { tx, poly, lim, sg, fr } = MC.limitDrill;
  const R = String.raw;
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const n9 = (v) => +v.toPrecision(9);
  const ev = (f, n) => MC.expr.evaluate(MC.expr.compile(f, ['n']).ast, { n });
  const L = (f) => lim(f, 'inf', 'n').replace(R`+\infty`, R`\infty`);
  const an = (f) => R`a_n = ${tx(f)}`;

  const skills = [
    {
      id: 'term', n: ['Вычислить член', 'Compute a term', 'Hadni hisoblash'],
      r: [R`$n$ — номер, целое число от единицы. Подставьте его везде, где стоит $n$. $(-1)^n$ равно $1$ при чётном $n$ и $-1$ при нечётном.`, R`$n$ is a number in the row, a whole number from one on. Substitute it wherever $n$ stands. $(-1)^n$ equals $1$ for an even $n$ and $-1$ for an odd one.`, R`$n$ — tartib raqami, birdan boshlanadigan butun son. Uni $n$ turgan hamma joyga qo‘ying. $(-1)^n$ juft $n$ da $1$ ga, toq $n$ da $-1$ ga teng.`],
      ask: ['Найдите член последовательности.', 'Find the term of the sequence.', 'Ketma-ketlik hadini toping.'],
      gen(r, lv) {
        const n = lv === 1 ? r.int(1, 5) : r.int(2, 9);
        const [a, b, c] = [r.int(1, 5), r.nz(6), r.int(1, 5)];
        const f = lv === 1 ? `(${poly([b, a], 'n')})/n` : lv === 2 ? `(-1)^n${a === 1 ? '' : '*' + a}/(n+${c})` : `${b}+(-1)^n/(${a}n${sg(c)})`;
        const v = ev(f, n);
        const w = lv === 1 ? [[a, 'exists']] : [[ev(f.replace('(-1)^n', '(-1)^(n+1)'), n), 'par']];
        return { type: 'num', tex: an(f) + R`,\quad a_{${n}} = \;?`, v, steps: (lv === 1 ? [] : [`$(-1)^{${n}} = ${n % 2 ? -1 : 1}$`]).concat(`$a_{${n}} = ${tx(f.replace(/\((-?)(\d*)n/g, (_, m, k) => `(${m}${k ? k + '*' : ''}${n}`).replace(/\((\d+\*)?n/g, `($1${n}`).replace(/n/g, String(n)).replace('*1*', '*'))} = ${fr(v)}$`), wrongs: w.filter(([x]) => x !== v), chk: { near: f, x: n, v: 'n' } };
      },
    },
    {
      id: 'lim', n: ['Предел дроби', 'The limit of a fraction', 'Kasr limiti'],
      r: [R`Здесь $n$ всегда растёт к бесконечности, поэтому всё решают старшие члены: их степени и коэффициенты. Слагаемое $\frac{(-1)^n}{n}$ гаснет вместе с $\frac1n$.`, R`Here $n$ always grows to infinity, so the leading terms decide everything: their powers and coefficients. The term $\frac{(-1)^n}{n}$ dies out together with $\frac1n$.`, R`Bu yerda $n$ doim cheksizlikka o‘sadi, shuning uchun hammasini bosh hadlar hal qiladi: darajasi va koeffitsiyenti. $\frac{(-1)^n}{n}$ had $\frac1n$ bilan birga so‘nadi.`],
      ask: ['Найдите предел последовательности.', 'Find the limit of the sequence.', 'Ketma-ketlik limitini toping.'],
      gen(r, lv) {
        const [a, b, c, d] = [r.nz(7), r.int(1, 5), r.nz(8), r.int(1, 8)];
        const k = r.int(0, lv === 1 ? 1 : 3);
        const Q = [
          [`(${poly([c, a], 'n')})/(${poly([d, b], 'n')})`, a / b, [`$\\dfrac{${tx(poly([0, a], 'n'))}}{${tx(poly([0, b], 'n'))}} = ${fr(a / b)}$`]],
          [`(${poly([c, a], 'n')})/(${poly([d, 0, b], 'n')})`, 0, [['Степень внизу больше: дробь идёт к нулю.', 'The power on the bottom is higher: the fraction goes to zero.', 'Maxrajda daraja katta: kasr nolga boradi.']]],
          [`${c}+(-1)^n${b === 1 ? '' : '*' + b}/n`, c, [`$\\left|\\dfrac{(-1)^n ${b === 1 ? '' : '\\cdot ' + b}}{n}\\right| = \\dfrac{${b}}{n} \\to 0$`, `$${c} + 0 = ${c}$`]],
          [`(${poly([0, c, a], 'n')})/(${poly([d, 0, b], 'n')})`, a / b, [`$\\dfrac{${tx(poly([0, 0, a], 'n'))}}{${tx(poly([0, 0, b], 'n'))}} = ${fr(a / b)}$`]],
        ][k];
        return { tex: L(Q[0]), v: Q[1], steps: Q[2], wrongs: [['none', 'exists'], [1, 'one']], chk: { f: Q[0], a: 'inf', v: 'n' } };
      },
    },
    {
      id: 'geo', n: [R`Степень $q^n$`, R`The power $q^n$`, R`$q^n$ daraja`],
      r: [R`$q^n \to 0$ при $|q| < 1$; $q^n \to +\infty$ при $q > 1$; при $q \le -1$ предела нет. Сначала найдите, что гаснет, остальное и есть ответ.`, R`$q^n \to 0$ for $|q| < 1$; $q^n \to +\infty$ for $q > 1$; for $q \le -1$ there is no limit. First find what dies out, the rest is the answer.`, R`$|q| < 1$ da $q^n \to 0$; $q > 1$ da $q^n \to +\infty$; $q \le -1$ da limit yo‘q. Avval nima so‘nishini toping, qolgani — javob.`],
      ask: ['Найдите предел последовательности.', 'Find the limit of the sequence.', 'Ketma-ketlik limitini toping.'],
      gen(r, lv) {
        const [c, b] = [r.nz(8), r.nz(6)];
        const k = lv === 1 ? 0 : r.int(0, 3);
        const q = [() => r.int(1, 9) / 10, () => r.pick([1.1, 1.5, 2, 3]), () => -r.int(1, 9) / 10, () => r.pick([-1, -2, -1.5])][k]();
        const f = `${c}${b < 0 ? '-' : '+'}${Math.abs(b) === 1 ? '' : Math.abs(b) + '*'}${q < 0 ? `(${q})` : q}^n`;
        const v = k === 1 ? (b > 0 ? 'inf' : '-inf') : k === 3 ? 'none' : c;
        return { tex: L(f), v, steps: [`$|q| = ${Math.abs(q)} ${Math.abs(q) < 1 ? '< 1' : Math.abs(q) > 1 ? '> 1' : '= 1'}$`, k === 1 ? [`$${q}^n$ растёт без границы, множитель ${b > 0 ? 'положительный' : 'отрицательный'}.`, `$${q}^n$ grows without a bound, the factor is ${b > 0 ? 'positive' : 'negative'}.`, `$${q}^n$ chegarasiz o‘sadi, ko‘paytuvchi ${b > 0 ? 'musbat' : 'manfiy'}.`] : k === 3 ? [`$(${q})^n$ меняет знак и не затухает: предела нет.`, `$(${q})^n$ changes its sign and does not die out: there is no limit.`, `$(${q})^n$ ishorasini o‘zgartiradi va so‘nmaydi: limit yo‘q.`] : `$${q < 0 ? `(${q})` : q}^n \\to 0, \\qquad ${c} + 0 = ${c}$`], wrongs: [[c + b, 'dropped']].concat(k === 1 || k === 3 ? [[c, 'exists']] : [['none', 'exists']]), chk: { f, a: 'inf', v: 'n', none: k === 3 } };
      },
    },
    {
      id: 'n', n: ['С какого номера достаточно близко', 'From which number on it is close enough', 'Qaysi raqamdan boshlab yetarlicha yaqin'],
      r: [R`Запишите $|a_n - L| < \varepsilon$ и решите относительно $n$. Неравенство строгое: если получилось $n > 50$, первый подходящий номер равен $51$.`, R`Write $|a_n - L| < \varepsilon$ and solve it for $n$. The inequality is strict: if it gives $n > 50$, the first suitable number is $51$.`, R`$|a_n - L| < \varepsilon$ ni yozing va $n$ ga nisbatan yeching. Tengsizlik qat’iy: $n > 50$ chiqsa, birinchi yaroqli raqam $51$ bo‘ladi.`],
      ask: [R`Найдите наименьший номер $N$, с которого все члены ближе к пределу, чем $\varepsilon$.`, R`Find the smallest number $N$ from which on all the terms are closer to the limit than $\varepsilon$.`, R`Barcha hadlar limitga $\varepsilon$ dan yaqin bo‘ladigan eng kichik $N$ raqamni toping.`],
      gen(r, lv) {
        const [k, c] = [r.int(1, 6), r.nz(7)];
        const eps = r.pick(lv === 1 ? [0.1, 0.5, 0.2] : [0.01, 0.02, 0.05, 0.1]);
        const sq = lv === 3 && r.f() < 0.5;
        const alt = lv === 3 && !sq;
        const f = `${c}+${alt ? '(-1)^n' + (k === 1 ? '' : '*' + k) : k}/${sq ? 'n^2' : 'n'}`;
        const X = n9(k / eps);
        const b = sq ? Math.sqrt(X) : X;
        const N = Math.floor(b + 1e-9) + 1;
        return { type: 'num', tex: an(f) + R`,\quad \varepsilon = ` + eps, v: N, steps: [`$|a_n - ${c < 0 ? `(${c})` : c}| = \\dfrac{${k}}{${sq ? 'n^2' : 'n'}} < ${eps}$`, sq ? `$n^2 > ${X} \\ \\Rightarrow\\ n > ${+b.toFixed(3)}$` : `$n > \\dfrac{${k}}{${eps}} = ${X}$`, `$N = ${N}$`], wrongs: [[N - 1, 'offby'], [N + 1, 'offby']].concat(sq ? [[Math.floor(X) + 1, 'square']] : []), chk: { ok: () => Math.abs(ev(f, N) - c) < eps - 1e-12 && Math.abs(ev(f, N + 1) - c) < eps && (N === 1 || Math.abs(ev(f, N - 1) - c) >= eps - 1e-12) } };
      },
    },
    {
      id: 'sub', n: ['Две подпоследовательности', 'Two subsequences', 'Ikki qism ketma-ketlik'],
      r: [R`Если в формуле $(-1)^n$, посмотрите отдельно на чётные и нечётные номера. Пределы совпали — это общий предел. Разные — предела нет.`, R`If the formula contains $(-1)^n$, look at the even and the odd numbers separately. If the limits agree, this is the common limit. If they differ, there is no limit.`, R`Formulada $(-1)^n$ bo‘lsa, juft va toq raqamlarga alohida qarang. Limitlar teng chiqsa — bu umumiy limit. Har xil bo‘lsa — limit yo‘q.`],
      ask: ['Найдите предел или напишите «нет».', 'Find the limit or type “none”.', 'Limitni toping yoki «yo‘q» deb yozing.'],
      gen(r, lv) {
        const [b, c, d] = [r.int(1, 5), r.int(1, 7), lv === 1 ? 0 : r.nz(6)];
        const dies = r.f() < 0.45;
        const frac = dies ? `${b}n/(n^2+${c})` : `${b}n/(${r.pick(['n', '2n'])}+${c})`;
        const f = `${d ? d + '+' : ''}(-1)^n*${b === 1 ? frac.slice(1) : frac}`;
        const g = dies ? 0 : /\(2n/.test(frac) ? b / 2 : b;
        return { tex: L(f), v: dies ? d : 'none', steps: [[`Чётные $n$: предел $${fr(d + g)}$.`, `Even $n$: the limit is $${fr(d + g)}$.`, `Juft $n$: limit $${fr(d + g)}$.`], [`Нечётные $n$: предел $${fr(d - g)}$.`, `Odd $n$: the limit is $${fr(d - g)}$.`, `Toq $n$: limit $${fr(d - g)}$.`], dies ? ['Оба предела одинаковы.', 'Both limits are the same.', 'Ikkala limit bir xil.'] : ['Пределы разные, общего нет.', 'The limits differ, there is no common one.', 'Limitlar har xil, umumiysi yo‘q.']], wrongs: dies ? [['none', 'exists']] : [[d + g, 'sub'], [d - g, 'sub'], [d, 'avg']], chk: { f, a: 'inf', v: 'n', none: !dies } };
      },
    },
  ].map((s) => { const g = s.gen; return Object.assign(s, { gen(r, lv) { const q = g(r, lv); if (q.type === 'expr') q.vars = ['n']; return q; } }); });

  const B = (key, level, f, eps, title, idea) => ({ key: 'lm-seq-' + key, kind: 'seq', level, seq: { f, eps }, title, idea });
  const bank = [
    B('one', 1, '1/n', 0.01, t3('Самая простая последовательность', 'The simplest sequence', 'Eng oddiy ketma-ketlik'), t3('Члены никогда не станут нулём, но подойдут к нему ближе любого заданного числа.', 'The terms never become zero, but they come closer to it than any given number.', 'Hadlar hech qachon nol bo‘lmaydi, lekin unga har qanday berilgan sondan ham yaqinlashadi.')),
    B('avg', 1, '(4n-1)/(2n)', 0.05, t3('Дробь с двойкой в пределе', 'A fraction whose limit is two', 'Limiti ikki bo‘lgan kasr'), t3('Разделите числитель на знаменатель почленно — и предел с ошибкой видны сразу.', 'Divide the numerator by the denominator term by term, and both the limit and the error are visible at once.', 'Suratni maxrajga hadma-had bo‘ling — limit ham, xato ham darrov ko‘rinadi.')),
    B('half', 2, '2-0.5^n', 0.01, t3('Каждый шаг — половина пути', 'Every step is half of the way', 'Har qadam — yo‘lning yarmi'), t3('Ошибка делится пополам на каждом шаге, поэтому сотая доля достигается за семь шагов.', 'The error is halved on every step, so one hundredth is reached in seven steps.', 'Xato har qadamda ikkiga bo‘linadi, shuning uchun yuzdan birga yetti qadamda yetiladi.')),
    B('osc', 2, '2*(-0.5)^n', 0.05, t3('Колебания, которые затухают', 'Oscillations that die out', 'So‘nadigan tebranishlar'), t3('Знак меняется всё время, но размах уменьшается, и предел существует.', 'The sign keeps changing, but the swing shrinks, and the limit exists.', 'Ishora doim o‘zgaradi, lekin tebranish kichrayadi va limit mavjud.')),
    B('jump', 3, '1+(-1)^n', 0.1, t3('Прыжки между нулём и двойкой', 'Jumps between zero and two', 'Nol va ikki orasidagi sakrashlar'), t3('Единица посередине — среднее, а не предел: ни один член к ней не подходит.', 'The one in the middle is an average and not a limit: no term comes close to it.', 'O‘rtadagi bir — limit emas, o‘rtacha: birorta had unga yaqin kelmaydi.')),
    B('square', 3, '3+5/n^2', 0.05, t3('Ошибка порядка единицы на квадрат', 'An error of the order one over a square', 'Kvadratga teskari tartibli xato'), t3('Квадрат сильно сокращает ожидание: сравните номер с тем, что дала бы первая степень.', 'The square shortens the wait a lot: compare the number with what the first power would give.', 'Kvadrat kutishni ancha qisqartiradi: raqamni birinchi daraja beradigani bilan solishtiring.')),
  ];

  const SQ = { a: { f: (n) => 1 + 2 / n, t: R`1 + \frac2n`, L: 1 }, b: { f: (n) => 1 + 2 * (-0.8) ** n, t: '1 + 2(-0.8)^n', L: 1 }, c: { f: (n) => 1 + (-1) ** n * n / (n + 2), t: R`1 + \frac{(-1)^n n}{n + 2}`, L: null } };
  const firstN = (q, e) => { if (q.L === null) return null; let N = 1; for (let n = 1; n <= 400; n++) if (Math.abs(q.f(n) - q.L) >= e) N = n + 1; return N; };
  const scene = {
    title: [R`Полоса шириной $2\varepsilon$ вокруг числа $1$: с какого номера члены её больше не покидают`, R`A band of width $2\varepsilon$ around the number $1$: from which number on the terms never leave it`, R`$1$ soni atrofidagi $2\varepsilon$ kenglikdagi yo‘lak: qaysi raqamdan boshlab hadlar undan chiqmaydi`],
    init: { s: 'b', e: 0.4 }, segs: [{ k: 's', l: ['Последовательность', 'Sequence', 'Ketma-ketlik'], opts: Object.entries(SQ).map(([k, q]) => [k, `$${q.t}$`]) }],
    sliders: [{ k: 'e', l: [R`Точность $\varepsilon$`, R`Accuracy $\varepsilon$`, R`Aniqlik $\varepsilon$`], min: 0.08, max: 1.4, step: 0.02, d: 2 }],
    legend: [['pt', ['внутри полосы', 'inside the band', 'yo‘lak ichida']], ['pt r', ['снаружи', 'outside', 'tashqarida']]],
    draw(P, W, K) { const q = SQ[P.s]; const N = firstN(q, P.e); return K.C.pic({ W, xr: [0, 31], yr: [-1, 3.4], fs: [], bandY: [1 - P.e, 1 + P.e], hl: [{ y: 1, cls: 'lim' }], vl: N && N <= 30 ? [{ x: N - 0.5, cls: 'win' }] : [], dots: Array.from({ length: 30 }, (_, i) => ({ x: i + 1, y: q.f(i + 1), cls: Math.abs(q.f(i + 1) - 1) < P.e ? 'm' : 'r', r: 3.4 })), xl: 'n', nf: K.nf }); },
    say(P, K) {
      const q = SQ[P.s];
      const N = firstN(q, P.e);
      const e = K.tex(P.e, 2);
      if (N === null) return P.e > 1 ? [`При $\\varepsilon = ${e}$ в полосу попало всё, но это ничего не доказывает: полосу нужно уметь сузить. Уменьшите $\\varepsilon$.`, `With $\\varepsilon = ${e}$ everything fits into the band, but this proves nothing: we must be able to narrow the band. Make $\\varepsilon$ smaller.`, `$\\varepsilon = ${e}$ da hammasi yo‘lakka tushdi, lekin bu hech narsani isbotlamaydi: yo‘lakni toraytira olish kerak. $\\varepsilon$ ni kamaytiring.`] : ['Чётные номера идут к $2$, нечётные — к $0$. В узкой полосе вокруг $1$ останутся лишь первые члены: предела нет.', 'The even numbers go to $2$ and the odd ones to $0$. Only the first terms stay in a narrow band around $1$: there is no limit.', 'Juft raqamlar $2$ ga, toqlari $0$ ga boradi. $1$ atrofidagi tor yo‘lakda faqat dastlabki hadlar qoladi: limit yo‘q.'];
      return [`При $\\varepsilon = ${e}$ подходит $N = ${N}$: дальше из полосы не выходит ни один член.`, `For $\\varepsilon = ${e}$ the number $N = ${N}$ works: from there on no term leaves the band.`, `$\\varepsilon = ${e}$ uchun $N = ${N}$ yaraydi: undan keyin birorta had yo‘lakdan chiqmaydi.`];
    },
  };
  MC.limitPartData = { kind: 'seq', skills, bank, scene };
})(typeof window !== 'undefined' ? window : globalThis);
