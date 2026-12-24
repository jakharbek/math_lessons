/* «Предел» по составляющим: число e и вид 1^∞ (expo) — навыки, задачи и рисунок. Формат данных — ../drill.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const { tx, poly, kx, lim, fr } = MC.limitDrill;
  const R = String.raw;
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const LIMQ = ['Найдите предел.', 'Find the limit.', 'Limitni toping.'];
  const eT = (p) => (p === 1 ? 'e' : p === 0 ? '1' : `e^{${fr(p)}}`);
  const ONE = (k, t) => `1${k < 0 ? '-' : '+'}${t(Math.abs(k))}`;

  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  /** Знаменатель от 2 до 5, на который число не сокращается: в условии не должно быть дробей вида 2/(4x). */
  const coprime = (r, n) => r.pick([2, 3, 4, 5].filter((d) => gcd(n, d) === 1));

  const skills = [
    {
      id: 'form', n: [R`Узнать вид $1^{\infty}$`, R`Recognise the form $1^{\infty}$`, R`$1^{\infty}$ ko‘rinishini tanish`],
      r: [R`Посмотрите отдельно на основание и на показатель. $1^{\infty}$ — неопределённость, и здесь появляется $e$. Если основание идёт к $c \ne 1$, при растущем показателе ответ $0$ ($0 < c < 1$) или $+\infty$ ($c > 1$). Конечный показатель — просто подстановка.`, R`Look at the base and at the exponent separately. $1^{\infty}$ is an indeterminate form, and this is where $e$ appears. If the base tends to $c \ne 1$ and the exponent grows, the answer is $0$ ($0 < c < 1$) or $+\infty$ ($c > 1$). With a finite exponent just substitute.`, R`Asos va darajaga alohida qarang. $1^{\infty}$ — aniqmaslik, $e$ aynan shu yerda paydo bo‘ladi. Asos $c \ne 1$ ga intilsa va daraja o‘ssa, javob $0$ ($0 < c < 1$) yoki $+\infty$ ($c > 1$). Daraja chekli bo‘lsa, shunchaki qo‘ying.`],
      ask: ['Что получится?', 'What do we get?', 'Nima chiqadi?'],
      gen(r) {
        const i = r.int(0, 3);
        const [a, b] = [r.int(2, 6), r.nz(5)];
        const c = i === 0 ? a : i === 1 ? a + r.int(1, 4) : a - r.int(1, a - 1);
        const z = i === 3;
        const [base, pow, at] = z ? [`(${poly([r.int(2, 5), a])})/(${poly([r.int(1, 4), r.not(() => r.int(1, 6), a)])})`, r.pick(['2', '3', '2+1/x']), 'inf'] : i === 0 && r.f() < 0.4 ? [ONE(b, (k) => kx(k)), '1/x', '0'] : [`(${poly([b, a])})/(${poly([r.not(() => r.nz(5), b), c])})`, r.pick(['x', '2x', 'x^2']), 'inf'];
        const f = `(${base})^(${pow})`;
        const S = MC.limSeries;
        const q = (s) => S.limit(MC.expr.compile(s, ['x']).ast, S.at(at)).v;
        const B = q(base);
        return { type: 'pick', tex: lim(f, at), opts: [R`$1^{\infty}$ — неопределённость`, '$0$', R`$+\infty$`, ['число, хватит подстановки', 'a number, substitution is enough', 'son, qo‘yish kifoya']].map((o, j) => (j ? o : [R`$1^{\infty}$, неопределённость`, R`$1^{\infty}$, indeterminate`, R`$1^{\infty}$, aniqmaslik`])), i, steps: [[`Основание идёт к $${fr(B)}$.`, `The base tends to $${fr(B)}$.`, `Asos $${fr(B)}$ ga intiladi.`], z ? [`Показатель идёт к числу $${fr(q(pow))}$.`, `The exponent tends to the number $${fr(q(pow))}$.`, `Daraja $${fr(q(pow))}$ soniga intiladi.`] : ['Показатель растёт без границы.', 'The exponent grows without a bound.', 'Daraja chegarasiz o‘sadi.']], chk: { ok: () => { const L = S.limit(MC.expr.compile(f, ['x']).ast, S.at(at)); return z ? L.kind === 'num' && Math.abs(L.v - B ** q(pow)) < 1e-9 : i === 0 ? L.kind === 'num' ? Math.abs(B - 1) < 1e-9 : Math.abs(B - 1) < 1e-9 && pow === 'x^2' : i === 1 ? L.v === 0 : L.kind === 'inf'; } } };
      },
    },
    {
      id: 'base', n: [R`$\left(1 + \frac{k}{x}\right)^{mx}$ на бесконечности`, R`$\left(1 + \frac{k}{x}\right)^{mx}$ at infinity`, R`Cheksizlikda $\left(1 + \frac{k}{x}\right)^{mx}$`],
      r: [R`Перемножьте добавку и показатель: $\frac{k}{x} \cdot mx = km$. Ответ — $e^{km}$. Постоянное слагаемое в показателе предела не меняет.`, R`Multiply the addition by the exponent: $\frac{k}{x} \cdot mx = km$. The answer is $e^{km}$. A constant term in the exponent does not change the limit.`, R`Qo‘shimchani darajaga ko‘paytiring: $\frac{k}{x} \cdot mx = km$. Javob — $e^{km}$. Darajadagi o‘zgarmas had limitni o‘zgartirmaydi.`],
      ask: LIMQ,
      gen(r, lv) {
        const [k, m, c] = [lv === 1 ? r.int(1, 6) : r.nz(6), lv === 1 ? 1 : r.int(1, 4), lv === 3 ? r.nz(5) : 0];
        const d = lv === 3 ? coprime(r, k) : 1;
        const f = `(${ONE(k, (n) => (d > 1 ? `${n}/(${d}x)` : `${n}/x`))})^(${poly([c, m])})`;
        const p = (k * m) / d;
        return { tex: lim(f, 'inf'), v: Math.exp(p), steps: [`$${tx(`${k}/(${kx(d)})`)} \\cdot ${c ? `(${tx(poly([c, m]))})` : tx(kx(m))} \\to ${fr(p)}$`, `$${eT(p)}$`], wrongs: [[1, 'onepow'], [p, 'exponly'], ['inf', 'onepow']], chk: { f, a: 'inf' } };
      },
    },
    {
      id: 'zero', n: [R`$(1 + kx)^{m/x}$ у нуля`, R`$(1 + kx)^{m/x}$ near zero`, R`Nol yaqinida $(1 + kx)^{m/x}$`],
      r: [R`Тот же приём у нуля: добавка $kx$ маленькая, показатель $\frac{m}{x}$ огромный. Их произведение $km$ и есть показатель у $e$.`, R`The same technique near zero: the addition $kx$ is small, the exponent $\frac{m}{x}$ is huge. Their product $km$ is the exponent of $e$.`, R`Nol yaqinida ham shu usul: $kx$ qo‘shimcha kichik, $\frac{m}{x}$ daraja ulkan. Ularning ko‘paytmasi $km$ — $e$ ning darajasi.`],
      ask: LIMQ,
      gen(r, lv) {
        const [k, m] = [lv === 1 ? r.int(1, 7) : r.nz(6), lv === 1 ? 1 : r.int(1, 5)];
        const d = lv === 3 ? coprime(r, m) : 1;
        const g = lv === 3 && r.f() < 0.5 ? ['sin', (n) => `sin(${kx(n)})`] : ['', (n) => kx(n)];
        const f = `(${ONE(k, g[1])})^(${m}/${d > 1 ? `(${d}x)` : 'x'})`;
        const p = (k * m) / d;
        return { tex: lim(f, '0'), v: Math.exp(p), steps: (g[0] ? [`$\\sin ${kx(Math.abs(k))} \\sim ${kx(Math.abs(k))}$`] : []).concat(`$${k < 0 ? `(${kx(k)})` : kx(k)} \\cdot ${tx(`${m}/(${kx(d)})`)} = ${fr(p)}$`, `$${eT(p)}$`), wrongs: [[1, 'onepow'], [p, 'exponly'], ['inf', 'onepow']], chk: { f, a: '0' } };
      },
    },
    {
      id: 'split', n: ['Выделить единицу', 'Single out the one', 'Birni ajratish'],
      r: [R`Дробь, которая идёт к единице, записывают как $1 + \dots$: вычтите единицу и приведите к общему знаменателю. $\frac{x+a}{x+b} = 1 + \frac{a-b}{x+b}$.`, R`A fraction that tends to one is written as $1 + \dots$: subtract one and bring to a common denominator. $\frac{x+a}{x+b} = 1 + \frac{a-b}{x+b}$.`, R`Birga intiladigan kasr $1 + \dots$ ko‘rinishida yoziladi: birni ayiring va umumiy maxrajga keltiring. $\frac{x+a}{x+b} = 1 + \frac{a-b}{x+b}$.`],
      ask: ['Что стоит на месте вопроса?', 'What stands in place of the question mark?', 'So‘roq o‘rnida nima turadi?'],
      gen(r, lv) {
        const m = lv === 1 ? 1 : r.int(1, 4);
        const b = r.nz(6);
        const a = r.not(() => r.nz(7), b);
        const n = lv === 3 ? 2 : 1;
        const P = (c) => poly(n === 1 ? [c, m] : [c, 0, m]);
        return { type: 'expr', tex: `\\dfrac{${tx(P(a))}}{${tx(P(b))}} = 1 + {?}`, src: `${a - b}/(${P(b)})`, range: [3, 9], steps: [`$\\dfrac{${tx(P(a))}}{${tx(P(b))}} - 1 = \\dfrac{(${tx(P(a))}) - (${tx(P(b))})}{${tx(P(b))}} = ${tx(`${a - b}/(${P(b)})`)}$`], wrongs: [[`${b - a}/(${P(b)})`, 'sign'], [`${a}/(${P(b)})`, 'dropped']].concat(a + b !== a - b && a + b ? [[`${a + b}/(${P(b)})`, 'sign']] : []), chk: { same: [`(${P(a)})/(${P(b)})-1`, `${a - b}/(${P(b)})`] } };
      },
    },
    {
      id: 'frac', n: ['Степень дроби', 'A power of a fraction', 'Kasrning darajasi'],
      r: [R`Выделите единицу и перемножьте остаток с показателем: $\left(\frac{x+a}{x+b}\right)^{mx} \to e^{(a-b)m}$. Если $x$ сверху и снизу с одинаковым коэффициентом $c$, поделите ещё на $c$.`, R`Single out the one and multiply the rest by the exponent: $\left(\frac{x+a}{x+b}\right)^{mx} \to e^{(a-b)m}$. If $x$ has the same coefficient $c$ on the top and on the bottom, divide by $c$ as well.`, R`Birni ajrating va qoldiqni darajaga ko‘paytiring: $\left(\frac{x+a}{x+b}\right)^{mx} \to e^{(a-b)m}$. $x$ surat va maxrajda bir xil $c$ koeffitsiyentli bo‘lsa, yana $c$ ga bo‘ling.`],
      ask: LIMQ,
      gen(r, lv) {
        const c = lv === 3 ? r.int(2, 4) : 1;
        const m = lv === 1 ? 1 : r.int(1, 3);
        const b = r.nz(5);
        const a = r.not(() => r.nz(5), b);
        const e = lv === 3 ? r.nz(4) : 0;
        const [A, B] = [poly([a, c]), poly([b, c])];
        const f = `((${A})/(${B}))^(${poly([e, m])})`;
        const p = ((a - b) * m) / c;
        return { tex: lim(f, 'inf'), v: Math.exp(p), steps: [`$\\dfrac{${tx(A)}}{${tx(B)}} = 1 + ${tx(`(${a - b})/(${B})`)}$`, `$\\dfrac{${a - b}}{${tx(B)}} \\cdot ${e ? `(${tx(poly([e, m]))})` : kx(m)} \\to ${fr(p)}$`, `$${eT(p)}$`], wrongs: [[1, 'onepow'], [p, 'exponly'], [Math.exp(-p), 'sign'], [Math.exp((a * m) / c), 'dropped']], chk: { f, a: 'inf' } };
      },
    },
    {
      id: 'cos', n: ['Косинус в основании', 'A cosine in the base', 'Asosdagi kosinus'],
      r: [R`$\cos kx = 1 - \frac{k^2x^2}{2} + \dots$, добавка отрицательна и второго порядка. Поэтому показатель должен быть вида $\frac{m}{x^2}$, а ответ — $e^{-k^2m/2}$.`, R`$\cos kx = 1 - \frac{k^2x^2}{2} + \dots$, the addition is negative and of the second order. So the exponent has the form $\frac{m}{x^2}$, and the answer is $e^{-k^2m/2}$.`, R`$\cos kx = 1 - \frac{k^2x^2}{2} + \dots$, qo‘shimcha manfiy va ikkinchi tartibli. Shuning uchun daraja $\frac{m}{x^2}$ ko‘rinishida, javob esa $e^{-k^2m/2}$.`],
      ask: LIMQ,
      gen(r, lv) {
        const [k, m] = [r.int(1, lv === 1 ? 3 : 4), r.int(1, lv === 1 ? 2 : 5)];
        const d = lv === 3 ? coprime(r, m) : 1;
        const f = `cos(${kx(k)})^(${m}/${d > 1 ? `(${d}x^2)` : 'x^2'})`;
        const p = (-k * k * m) / (2 * d);
        return { tex: R`\lim_{x \to 0} \left(\cos ` + kx(k) + R`\right)^{` + tx(`${m}/(${d > 1 ? d : ''}x^2)`).replace('dfrac', 'frac') + '}', v: Math.exp(p), steps: [`$\\cos ${kx(k)} - 1 \\approx -\\dfrac{${k === 1 ? '' : k * k}x^2}{2}$`, `$-\\dfrac{${k === 1 ? '' : k * k}x^2}{2} \\cdot ${tx(`${m}/(${d > 1 ? d : ''}x^2)`)} = ${fr(p)}$`, `$${eT(p)}$`], wrongs: [[1, 'onepow'], [p, 'exponly'], [Math.exp(-p), 'sign'], [Math.exp(2 * p), 'half']], chk: { f, a: '0' } };
      },
    },
  ];

  // Показатель у e — не больше 8 по модулю: e⁻³⁰ на глаз не отличить от нуля, и ответ «0» сошёл бы за верный
  skills.forEach((sk) => {
    const make = sk.gen;
    sk.gen = (r, lv) => {
      let q = make(r, lv);
      while (typeof q.v === 'number' && q.v > 0 && Math.abs(Math.log(q.v)) > 8) q = make(r, lv);
      return q;
    };
  });

  const B = (key, level, base, pow, a, title, idea) => ({ key: 'lm-exp-' + key, kind: 'expo', level, expo: { base, pow, a }, title, idea });
  const bank = [
    B('loss', 1, '1-1/x', 'x', 'inf', t3('Не выиграть ни разу', 'Never winning once', 'Bir marta ham yutmaslik'), t3('Шанс выиграть — один к $n$, попыток тоже $n$. При больших $n$ не повезёт ни разу с вероятностью $1/e \\approx 0.37$.', 'The chance to win is one in $n$, and there are $n$ tries. For large $n$ the probability of never winning is $1/e \\approx 0.37$.', 'Yutish ehtimoli $n$ dan bir, urinishlar ham $n$ ta. Katta $n$ da bir marta ham yutmaslik ehtimoli $1/e \\approx 0.37$.')),
    B('rate', 1, '1+3/x', '2x', 'inf', t3('Ставка и срок перемножаются', 'The rate and the term multiply', 'Stavka va muddat ko‘payadi'), t3('Добавка $3/x$ и показатель $2x$ дают число $6$ — оно и встаёт в показатель $e$.', 'The addition $3/x$ and the exponent $2x$ give the number $6$, which becomes the exponent of $e$.', '$3/x$ qo‘shimcha va $2x$ daraja $6$ sonini beradi — u $e$ ning darajasiga aylanadi.')),
    B('sin', 2, '1+sin(2x)', '3/x', '0', t3('Синус вместо добавки', 'A sine as the addition', 'Qo‘shimcha o‘rnida sinus'), t3('В произведении добавку можно заменить эквивалентной: $\\sin 2x \\sim 2x$.', 'In the product the addition may be replaced with an equivalent: $\\sin 2x \\sim 2x$.', 'Ko‘paytmada qo‘shimchani ekvivalentiga almashtirish mumkin: $\\sin 2x \\sim 2x$.')),
    B('coef', 2, '(2x+3)/(2x-1)', 'x', 'inf', t3('Двойка сверху и снизу', 'A two on the top and on the bottom', 'Suratda ham, maxrajda ham ikki'), t3('Остаток $\\frac{4}{2x-1}$ при умножении на $x$ даёт $2$, а не $4$.', 'The rest $\\frac{4}{2x-1}$ times $x$ gives $2$ and not $4$.', '$\\frac{4}{2x-1}$ qoldiq $x$ ga ko‘paytirilganda $4$ emas, $2$ beradi.')),
    B('cos', 3, 'cos(x)', '1/x^2', '0', t3('Косинус в огромной степени', 'A cosine to a huge power', 'Kosinus ulkan darajada'), t3('Отсюда растёт колокол нормального распределения: $\\cos^n$ при большом $n$ почти сливается с $e^{-nx^2/2}$.', 'This is where the bell curve comes from: $\\cos^n$ for a large $n$ almost merges with $e^{-nx^2/2}$.', 'Normal taqsimot qo‘ng‘irog‘i shundan kelib chiqadi: katta $n$ da $\\cos^n$ grafigi $e^{-nx^2/2}$ bilan deyarli qo‘shilib ketadi.')),
    B('square', 3, '(x^2+1)/(x^2-2)', 'x^2', 'inf', t3('Квадраты вместо первых степеней', 'Squares instead of first powers', 'Birinchi daraja o‘rniga kvadratlar'), t3('Важно не то, какая там степень, а чтобы добавка и показатель сократились до числа.', 'What matters is not the power but that the addition and the exponent cancel to a number.', 'Qaysi daraja ekani emas, qo‘shimcha va daraja songa qisqarishi muhim.')),
  ];

  const scene = {
    title: [R`$n$ начислений в год вместо одного: $\left(1 + \frac{r}{n}\right)^n$ и потолок $e^{r}$`, R`$n$ compoundings a year instead of one: $\left(1 + \frac{r}{n}\right)^n$ and the ceiling $e^{r}$`, R`Yiliga bitta emas, $n$ ta hisoblash: $\left(1 + \frac{r}{n}\right)^n$ va shift $e^{r}$`],
    init: { r: 1, n: 0.3 }, sliders: [{ k: 'r', l: ['Ставка $r$', 'Rate $r$', 'Stavka $r$'], min: 0.2, max: 2, step: 0.1, d: 1 }, { k: 'n', l: ['Число начислений $n$', 'Number of compoundings $n$', 'Hisoblashlar soni $n$'], min: 0, max: 4, step: 0.05, map: (v) => Math.round(10 ** v), d: 0 }],
    legend: [['m', R`$\left(1 + \frac{r}{n}\right)^n$`], ['lim', '$e^r$']],
    draw(P, W, K) {
      const g = (u) => (1 + P.r / 10 ** u) ** 10 ** u;
      const n = Math.round(10 ** P.n);
      return K.C.pic({ W, xr: [0, 4], yr: [Math.max(0, 1 + P.r - (Math.exp(P.r) - 1 - P.r) * 0.3), Math.exp(P.r) + (Math.exp(P.r) - 1 - P.r) * 0.35], fs: [{ f: g, cls: 'k0' }], hl: [{ y: Math.exp(P.r), cls: 'lim', label: 'eʳ' }], dots: [{ x: Math.log10(n), y: (1 + P.r / n) ** n, cls: 'm' }], xl: 'lg n', nf: K.nf });
    },
    say(P, K) {
      const n = Math.round(10 ** P.n);
      const [v, e] = [(1 + P.r / n) ** n, Math.exp(P.r)];
      const g = (100 * (e - v)) / e;
      const G = K.tex(g, g < 0.1 ? 4 : 2) + R`\,\%`;
      return [`$n = ${n}$: рубль превратился в $${K.tex(v, 5)}$. До потолка $e^r = ${K.tex(e, 5)}$ не хватает $${G}$. Чаще начислять можно, а перешагнуть потолок — нет.`, `$n = ${n}$: one unit turned into $${K.tex(v, 5)}$. It is $${G}$ short of the ceiling $e^r = ${K.tex(e, 5)}$. We may compound more often, but we cannot step over the ceiling.`, `$n = ${n}$: bir so‘m $${K.tex(v, 5)}$ ga aylandi. $e^r = ${K.tex(e, 5)}$ shiftgacha $${G}$ yetmaydi. Tez-tez hisoblash mumkin, lekin shiftdan oshib bo‘lmaydi.`];
    },
  };
  MC.limitPartData = { kind: 'expo', skills, bank, scene };
})(typeof window !== 'undefined' ? window : globalThis);
