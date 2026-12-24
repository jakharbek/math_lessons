/* «Предел» по составляющим: замечательные пределы и эквивалентные (trig) — навыки, задачи и рисунок. Формат данных — ../drill.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const { tx, kx, lim, fr } = MC.limitDrill;
  const R = String.raw;
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const LIMQ = ['Найдите предел.', 'Find the limit.', 'Limitni toping.'];
  /** Малые множители: запись, коэффициент и степень главного члена. */
  const M = {
    sin: (k) => ({ f: `sin(${kx(k)})`, c: k, p: 1 }), tan: (k) => ({ f: `tan(${kx(k)})`, c: k, p: 1 }), ln: (k) => ({ f: `ln(1${k < 0 ? '-' : '+'}${kx(Math.abs(k))})`, c: k, p: 1 }),
    exp: (k) => ({ f: `(exp(${kx(k)})-1)`, c: k, p: 1 }), root: (k) => ({ f: `(sqrt(1${k < 0 ? '-' : '+'}${kx(Math.abs(k))})-1)`, c: k / 2, p: 1 }), cos: (k) => ({ f: `(1-cos(${kx(k)}))`, c: (k * k) / 2, p: 2 }),
    x: (k) => ({ f: k === 1 ? 'x' : `(${k}x)`, c: k, p: 1 }), x2: (k) => ({ f: k === 1 ? 'x^2' : `(${k}x^2)`, c: k, p: 2 }), arctan: (k) => ({ f: `arctan(${kx(k)})`, c: k, p: 1 }),
  };
  const bare = (s) => s.replace(/^\((.*)\)$/, '$1');
  const lead = (q) => `${q.c === 1 ? '' : q.c === -1 ? '-' : `${MC.limSeries.exact(q.c).src}*`}x${q.p > 1 ? '^' + q.p : ''}`;
  const eqv = (q) => `$${tx(bare(q.f))} \\sim ${q.c === 1 ? '' : q.c === -1 ? '-' : fr(q.c)}\\,x${q.p > 1 ? '^' + q.p : ''}$`;

  const skills = [
    {
      id: 'lead', n: ['Назвать главный член', 'Name the leading term', 'Bosh hadni aytish'],
      r: [R`При $u \to 0$: $\sin u$, $\tan u$, $\ln(1+u)$, $e^u - 1 \sim u$; $\sqrt{1+u} - 1 \sim \frac{u}{2}$; $1 - \cos u \sim \frac{u^2}{2}$. Вместо $u$ подставьте весь аргумент.`, R`For $u \to 0$: $\sin u$, $\tan u$, $\ln(1+u)$, $e^u - 1 \sim u$; $\sqrt{1+u} - 1 \sim \frac{u}{2}$; $1 - \cos u \sim \frac{u^2}{2}$. Substitute the whole argument for $u$.`, R`$u \to 0$ da: $\sin u$, $\tan u$, $\ln(1+u)$, $e^u - 1 \sim u$; $\sqrt{1+u} - 1 \sim \frac{u}{2}$; $1 - \cos u \sim \frac{u^2}{2}$. $u$ o‘rniga butun argumentni qo‘ying.`],
      ask: [R`Чем заменить функцию при $x \to 0$? Ответ — выражение через $x$.`, R`What replaces the function as $x \to 0$? Answer with an expression in $x$.`, R`$x \to 0$ da funksiyani nima bilan almashtirish mumkin? Javob — $x$ orqali ifoda.`],
      gen(r, lv) {
        const n = r.pick(lv === 1 ? ['sin', 'tan', 'exp'] : lv === 2 ? ['ln', 'exp', 'cos', 'root'] : ['ln', 'cos', 'root', 'arctan']);
        const q = M[n](lv === 1 ? r.int(1, 7) : r.nz(n === 'cos' ? 5 : 8));
        const k = Math.abs(q.p === 2 ? Math.sqrt(2 * q.c) : q.c);
        return { type: 'expr', tex: `${tx(bare(q.f))} \\sim \\;? \\qquad (x \\to 0)`, src: lead(q), steps: [eqv(q)], wrongs: [['x' + (q.p > 1 ? '^2' : ''), 'coef']].concat(n === 'cos' ? [[`(${k * k})*x^2`, 'half'], [`(${k})*x^2/2`, 'square']] : n === 'root' ? [[`(${2 * q.c})*x`, 'half']] : []), chk: { f: `${q.f}/(${lead(q)})`, a: '0', L: 1 } };
      },
    },
    {
      id: 'ratio', n: ['Отношение двух малых', 'The ratio of two small quantities', 'Ikki kichik miqdor nisbati'],
      r: ['Замените верх и низ главными членами. Одинаковые степени $x$ сократятся, и останется отношение коэффициентов.', 'Replace the top and the bottom with their leading terms. Equal powers of $x$ cancel, and the ratio of the coefficients remains.', 'Surat va maxrajni bosh hadlariga almashtiring. $x$ ning teng darajalari qisqaradi va koeffitsiyentlar nisbati qoladi.'],
      ask: LIMQ,
      gen(r, lv) {
        const names = lv === 1 ? ['sin', 'x', 'tan'] : lv === 2 ? ['sin', 'tan', 'ln', 'exp'] : ['sin', 'tan', 'ln', 'exp', 'root', 'arctan'];
        const a = M[r.not(() => r.pick(names), 'x')](lv === 1 ? r.int(2, 7) : r.nz(7));
        const b = M[r.pick(names)](r.not(() => r.int(1, 6), Math.abs(a.c)));
        const f = `${a.f}/${b.f}`;
        const v = a.c / b.c;
        return { tex: lim(f, '0'), v, steps: [eqv(a)].concat(/^\(?\d*x\)?$/.test(b.f) ? [] : [eqv(b)], [`$\\dfrac{${tx(lead(a))}}{${tx(lead(b))}} = ${fr(v)}$`]), wrongs: [[1, 'one'], [0, 'zero'], [1 / v, 'flip']], chk: { f, a: '0' } };
      },
    },
    {
      id: 'cos', n: ['Косинус: второй порядок', 'The cosine: second order', 'Kosinus: ikkinchi tartib'],
      r: [R`$1 - \cos kx \sim \frac{k^2x^2}{2}$: коэффициент в квадрате и половина. Внизу для конечного ответа нужна вторая степень $x$.`, R`$1 - \cos kx \sim \frac{k^2x^2}{2}$: the coefficient is squared, and there is a half. The bottom needs the second power of $x$ for a finite answer.`, R`$1 - \cos kx \sim \frac{k^2x^2}{2}$: koeffitsiyent kvadratda va yarim. Javob chekli bo‘lishi uchun maxrajda $x$ ning ikkinchi darajasi kerak.`],
      ask: LIMQ,
      gen(r, lv) {
        const k = r.int(1, 6);
        const a = M.cos(k);
        const b = lv === 1 ? M.x2(1) : lv === 2 ? M.x2(r.int(2, 5)) : r.pick([() => M.cos(r.not(() => r.int(1, 5), k)), () => { const s = M.sin(r.int(1, 4)); return { f: `(x*${s.f})`, c: s.c, p: 2 }; }])();
        const f = `${a.f}/${b.f}`;
        const v = a.c / b.c;
        return { tex: lim(f, '0'), v, steps: [eqv(a)].concat(lv === 3 ? [eqv(b)] : [], [`$${fr(a.c)}${b.c === 1 ? '' : ' : ' + fr(b.c) + ' = ' + fr(v)}$`]), wrongs: [[v * 2, 'half'], [v / k, 'square'], [0, 'zero']], chk: { f, a: '0' } };
      },
    },
    {
      id: 'prod', n: ['Несколько множителей', 'Several factors', 'Bir nechta ko‘paytuvchi'],
      r: ['Каждый множитель заменяйте отдельно, потом сложите степени $x$ сверху и снизу. Сверху степень больше — предел ноль; равны — отношение коэффициентов.', 'Replace every factor separately, then add up the powers of $x$ on the top and on the bottom. A higher power on the top gives zero; equal powers give the ratio of the coefficients.', 'Har bir ko‘paytuvchini alohida almashtiring, keyin surat va maxrajdagi $x$ darajalarini qo‘shing. Suratda daraja katta bo‘lsa — limit nol; teng bo‘lsa — koeffitsiyentlar nisbati.'],
      ask: LIMQ,
      gen(r, lv) {
        const pool = ['sin', 'tan', 'ln', 'exp'];
        const [n1, n2] = r.shuffle(pool);
        const [a, b] = [M[n1](r.int(1, 4)), M[n2](r.int(1, 4))];
        const c = lv === 1 ? M.x2(1) : lv === 2 ? M.cos(r.int(1, 4)) : r.f() < 0.35 ? M.x(r.int(1, 3)) : M.cos(r.int(1, 4));
        const f = `${a.f}*${b.f}/${c.f}`;
        const v = c.p === 2 ? (a.c * b.c) / c.c : 0;
        return { tex: lim(f, '0'), v, steps: [eqv(a), eqv(b)].concat(c.f[1] === '1' ? [eqv(c)] : [], [c.p === 2 ? `$\\dfrac{${a.c * b.c}\\,x^2}{${c.c === 1 ? '' : fr(c.c)}\\,x^2} = ${fr(v)}$` : [`Сверху $x^2$, снизу $x$: остаётся множитель $x \\to 0$.`, `$x^2$ on the top, $x$ on the bottom: the factor $x \\to 0$ remains.`, `Suratda $x^2$, maxrajda $x$: $x \\to 0$ ko‘paytuvchi qoladi.`]]), wrongs: [[v / 2, 'half'], [1, 'one']], chk: { f, a: '0' } };
      },
    },
    {
      id: 'sum', n: ['Суммы, где замена обманывает', 'Sums where replacement deceives', 'Almashtirish aldaydigan yig‘indilar'],
      r: [R`В разности главные части уничтожаются, поэтому берите следующий член: $\sin u \approx u - \frac{u^3}{6}$, $\tan u \approx u + \frac{u^3}{3}$, $e^u \approx 1 + u + \frac{u^2}{2}$, $\ln(1+u) \approx u - \frac{u^2}{2}$.`, R`In a difference the leading parts cancel, so take the next term: $\sin u \approx u - \frac{u^3}{6}$, $\tan u \approx u + \frac{u^3}{3}$, $e^u \approx 1 + u + \frac{u^2}{2}$, $\ln(1+u) \approx u - \frac{u^2}{2}$.`, R`Ayirmada bosh qismlar yo‘qoladi, shuning uchun keyingi hadni oling: $\sin u \approx u - \frac{u^3}{6}$, $\tan u \approx u + \frac{u^3}{3}$, $e^u \approx 1 + u + \frac{u^2}{2}$, $\ln(1+u) \approx u - \frac{u^2}{2}$.`],
      ask: LIMQ,
      gen(r, lv) {
        const k = lv === 1 ? 1 : r.int(1, 4);
        const u = kx(k);
        const p = (n) => (k === 1 ? '' : `${k ** n}`);
        const Q = [
          { f: `(${u}-sin(${u}))/x^3`, v: k ** 3 / 6, s: R`${u} - \sin ${u} \approx \dfrac{${p(3)}x^3}{6}` },
          { f: `(tan(${u})-${u})/x^3`, v: k ** 3 / 3, s: R`\tan ${u} - ${u} \approx \dfrac{${p(3)}x^3}{3}` },
          { f: `(exp(${u})-1-${u})/x^2`, v: k ** 2 / 2, s: R`e^{${u}} - 1 - ${u} \approx \dfrac{${p(2)}x^2}{2}` },
          { f: `(${u}-ln(1+${u}))/x^2`, v: k ** 2 / 2, s: R`${u} - \ln(1 + ${u}) \approx \dfrac{${p(2)}x^2}{2}` },
          { f: `(tan(${u})-sin(${u}))/x^3`, v: k ** 3 / 2, s: R`\tan ${u} - \sin ${u} \approx \dfrac{${p(3)}x^3}{3} + \dfrac{${p(3)}x^3}{6}` },
        ];
        const q = r.pick(lv === 1 ? Q.slice(0, 3) : Q);
        return { tex: lim(q.f, '0'), v: q.v, steps: [`$${q.s}$`, `$${fr(q.v)}$`], wrongs: [[0, 'cancel'], [k, 'cancel']], chk: { f: q.f, a: '0' } };
      },
    },
  ];

  const B = (key, level, f, title, idea) => ({ key: 'lm-trig-' + key, kind: 'trig', level, trig: { f }, title, idea });
  const bank = [
    B('one', 1, 'tan(3x)/x', t3('Тангенс на x', 'The tangent over x', 'Tangensning x ga nisbati'), t3('У маленьких углов тангенс, синус и сам угол почти одно и то же число.', 'For small angles the tangent, the sine and the angle itself are almost the same number.', 'Kichik burchaklarda tangens, sinus va burchakning o‘zi deyarli bir xil son.')),
    B('exp', 1, '(exp(5x)-1)/(2x)', t3('Экспонента минус единица', 'The exponential minus one', 'Eksponenta minus bir'), t3('Коэффициент из показателя спускается в числитель.', 'The coefficient from the exponent comes down to the numerator.', 'Darajadagi koeffitsiyent suratga tushadi.')),
    B('root', 2, '(sqrt(1+6x)-1)/sin(x)', t3('Корень без сопряжённого', 'A root without the conjugate', 'Qo‘shma ifodasiz ildiz'), t3('Замена даёт тот же ответ, что и умножение на сопряжённое, но в одну строку.', 'The replacement gives the same answer as the conjugate, but in one line.', 'Almashtirish qo‘shma ifodaga ko‘paytirish bilan bir xil javobni bir satrda beradi.')),
    B('two', 2, 'x*sin(4x)/(1-cos(2x))', t3('Второй порядок сверху и снизу', 'Second order on the top and on the bottom', 'Suratda ham, maxrajda ham ikkinchi tartib'), t3('Сначала посчитайте степени $x$, потом коэффициенты.', 'Count the powers of $x$ first and then the coefficients.', 'Avval $x$ darajalarini, keyin koeffitsiyentlarni hisoblang.')),
    B('three', 3, 'ln(1+2x)*(exp(3x)-1)/(1-cos(x))', t3('Три функции сразу', 'Three functions at once', 'Birdaniga uchta funksiya'), t3('Каждый множитель живёт отдельно, поэтому заменять их можно по одному.', 'Every factor lives on its own, so they may be replaced one by one.', 'Har bir ko‘paytuvchi alohida, shuning uchun ularni birma-bir almashtirish mumkin.')),
    B('zero', 3, 'sin(x)^2/(3x)', t3('Верх меньше низа', 'The top is smaller than the bottom', 'Surat maxrajdan kichik'), t3('Если сверху степень $x$ больше, предел равен нулю, и коэффициенты уже не важны.', 'If the power of $x$ on the top is higher, the limit is zero, and the coefficients no longer matter.', 'Suratda $x$ darajasi katta bo‘lsa, limit nolga teng va koeffitsiyentlar endi muhim emas.')),
  ];

  const FN = { sin: [Math.sin, (u) => u, R`\sin u`, 'u'], tan: [Math.tan, (u) => u, R`\tan u`, 'u'], exp: [(u) => Math.exp(u) - 1, (u) => u, 'e^u - 1', 'u'], ln: [(u) => Math.log(1 + u), (u) => u, R`\ln(1+u)`, 'u'], cos: [(u) => 1 - Math.cos(u), (u) => (u * u) / 2, R`1-\cos u`, R`\frac{u^2}{2}`] };
  const scene = {
    title: ['Функция и её главный член: насколько близко нужно подойти, чтобы они слились', 'A function and its leading term: how close do we have to come for them to merge', 'Funksiya va uning bosh hadi: ular qo‘shilib ketishi uchun qancha yaqin borish kerak'],
    init: { g: 'sin', u: 0.8 }, segs: [{ k: 'g', l: ['Функция', 'Function', 'Funksiya'], opts: Object.entries(FN).map(([k, q]) => [k, `$${q[2]}$`]) }],
    sliders: [{ k: 'u', l: ['Аргумент $u$', 'Argument $u$', 'Argument $u$'], min: 0.01, max: 1.2, step: 0.01, d: 2 }],
    legend: [['m', ['функция', 'the function', 'funksiya']], ['l dash', ['главный член', 'the leading term', 'bosh had']]],
    draw(P, W, K) {
      const [f, g] = FN[P.g];
      return K.C.pic({ W, xr: [-0.9, 1.3], fs: [{ f, cls: 'k0' }, { f: g, cls: 'k1 dash' }], vl: [{ x: P.u, cls: 'win' }], dots: [{ x: P.u, y: f(P.u), cls: 'm' }, { x: P.u, y: g(P.u), cls: 'l' }], xl: 'u', nf: K.nf });
    },
    say(P, K) {
      const [f, g, a, b] = FN[P.g];
      const [y, z] = [f(P.u), g(P.u)];
      const e = (100 * Math.abs(z - y)) / Math.abs(y);
      const E = K.tex(e, e < 1 ? 3 : 1) + R`\,\%`;
      const w = e < 1 ? ['Для предела этого достаточно: ошибка сама идёт к нулю.', 'This is enough for a limit: the error itself goes to zero.', 'Limit uchun shu yetarli: xatoning o‘zi nolga boradi.'] : ['Далеко от нуля замена грубая. Подведите $u$ ближе.', 'Far from zero the replacement is rough. Bring $u$ closer.', 'Noldan uzoqda almashtirish qo‘pol. $u$ ni yaqinlashtiring.'];
      let k = 5; // знаков столько, чтобы разница была видна
      while (k < 12 && K.tex(y, k) === K.tex(z, k)) k++;
      const v = `$${a} = ${K.tex(y, k)}$`;
      const u = `$${b} = ${K.tex(z, k)}$`;
      return [`При $u = ${K.tex(P.u, 2)}$: ${v}, а ${u}. Ошибка замены — $${E}$. ${w[0]}`, `At $u = ${K.tex(P.u, 2)}$: ${v}, and ${u}. The replacement is off by $${E}$. ${w[1]}`, `$u = ${K.tex(P.u, 2)}$ da: ${v}, ${u}. Almashtirish xatosi — $${E}$. ${w[2]}`];
    },
  };
  MC.limitPartData = { kind: 'trig', skills, bank, scene };
})(typeof window !== 'undefined' ? window : globalThis);
