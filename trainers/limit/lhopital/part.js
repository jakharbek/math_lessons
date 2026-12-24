/* «Предел» по составляющим: правило Лопиталя (lhop) — навыки, задачи и рисунок. Формат данных — ../drill.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const { tx, poly, kx, lim, fr } = MC.limitDrill;
  const R = String.raw;
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const LIMQ = ['Найдите предел.', 'Find the limit.', 'Limitni toping.'];
  /** Функции, равные нулю в нуле: [запись, производная, значение производной в нуле]. */
  const Z = {
    sin: (k) => [`sin(${kx(k)})`, `${k === 1 ? '' : k + '*'}cos(${kx(k)})`, k], exp: (k) => [`exp(${kx(k)})-1`, `${k === 1 ? '' : k + '*'}exp(${kx(k)})`, k],
    ln: (k) => [`ln(1+${kx(k)})`, `${k}/(1+${kx(k)})`, k], tan: (k) => [`tan(${kx(k)})`, `${k}/cos(${kx(k)})^2`, k], poly: (k, b) => [poly([0, k, b]), poly([k, 2 * b]), k],
  };
  const D = (f, g) => `$\\dfrac{(${tx(f[0])})'}{(${tx(g[0])})'} = \\dfrac{${tx(f[1])}}{${tx(g[1])}}$`;

  const skills = [
    {
      id: 'ok', n: ['Проверить условие', 'Check the condition', 'Shartni tekshirish'],
      r: [R`Правило работает только для $\frac00$ и $\frac{\infty}{\infty}$. Если подстановка даёт число или $\frac{c}{0}$, производные брать нельзя: ответ получится неверным.`, R`The rule works only for $\frac00$ and $\frac{\infty}{\infty}$. If substitution gives a number or $\frac{c}{0}$, the derivatives may not be taken: the answer would be wrong.`, R`Qoida faqat $\frac00$ va $\frac{\infty}{\infty}$ uchun ishlaydi. Qo‘yish son yoki $\frac{c}{0}$ bersa, hosila olish mumkin emas: javob noto‘g‘ri chiqadi.`],
      ask: ['Можно ли применить правило Лопиталя сразу?', 'May L’Hôpital’s rule be applied right away?', 'Lopital qoidasini darhol qo‘llash mumkinmi?'],
      gen(r) {
        const i = r.int(0, 3);
        const [a, k, m] = [r.nz(3), r.int(1, 5), r.int(2, 5)];
        const [f, at, is] = i === 0 ? r.pick([[`(${Z.exp(k)[0]})/${kx(m)}`.replace(/\/(\d+x)/, '/($1)'), '0', '0/0'], [`(${poly([-a * a, 0, 1])})/(${poly([-a, 1])})`, String(a), '0/0'], [`sin(${kx(k)})/(${poly([0, m, 1])})`, '0', '0/0']])
          : i === 1 ? r.pick([[`ln(x)/x^${m}`, 'inf', 'inf/inf'], [`(${poly([k, 0, m])})/exp(x)`, 'inf', 'inf/inf'], [`exp(${kx(k)})/(${poly([a, m])})`, 'inf', 'inf/inf']])
            : i === 2 ? r.pick([[`cos(${kx(k)})/(${poly([m, 1])})`, '0', 'num'], [`(${poly([k, m, 1])})/(${poly([Math.abs(a) + 1, 2])})`, String(Math.abs(a)), 'num'], [`exp(${kx(k)})/(${poly([m, 1])})`, '0', 'num']])
              : r.pick([[`cos(${kx(k)})/x^2`, '0', 'c/0'], [`(${poly([k, 0, 1])})/(${poly([-a, 1])})^2`, String(a), 'c/0'], [`exp(${kx(k)})/x^2`, '0', 'c/0']]);
        const w = [['Сверху и снизу нули: условие выполнено.', 'Zeros on the top and on the bottom: the condition holds.', 'Surat ham, maxraj ham nol: shart bajarilgan.'], ['Обе части уходят в бесконечность: условие выполнено.', 'Both parts go to infinity: the condition holds.', 'Ikkala qism ham cheksizlikka ketadi: shart bajarilgan.'], ['Низ не равен нулю: подстановка уже даёт ответ.', 'The bottom is not zero: substitution already gives the answer.', 'Maxraj nolga teng emas: qo‘yishning o‘zi javob beradi.'], ['Сверху не ноль, снизу ноль: это бесконечность, а не неопределённость.', 'The top is not zero and the bottom is zero: this is infinity, not an indeterminate form.', 'Surat nol emas, maxraj nol: bu aniqmaslik emas, cheksizlik.']][i];
        return { type: 'pick', tex: lim(f, at), opts: [[R`да, вид $\frac{0}{0}$`, R`yes, the form $\frac{0}{0}$`, R`ha, $\frac{0}{0}$ ko‘rinishi`], [R`да, вид $\frac{\infty}{\infty}$`, R`yes, the form $\frac{\infty}{\infty}$`, R`ha, $\frac{\infty}{\infty}$ ko‘rinishi`], ['нет, это просто число', 'no, it is just a number', 'yo‘q, bu shunchaki son'], [R`нет, вид $\frac{c}{0}$`, R`no, the form $\frac{c}{0}$`, R`yo‘q, $\frac{c}{0}$ ko‘rinishi`]], i, steps: [w], chk: { form: f, a: at, is } };
      },
    },
    {
      id: 'der', n: ['Производная верха и низа', 'The derivatives of the top and the bottom', 'Surat va maxraj hosilasi'],
      r: [R`Дифференцируйте верх и низ отдельно. Это не производная частного: формула $\frac{f'g - fg'}{g^2}$ здесь не нужна. У вложенной функции не забудьте внутреннюю производную.`, R`Differentiate the top and the bottom separately. This is not the derivative of a quotient: the formula $\frac{f'g - fg'}{g^2}$ is not needed here. With a nested function remember the inner derivative.`, R`Surat va maxrajdan alohida hosila oling. Bu bo‘linma hosilasi emas: $\frac{f'g - fg'}{g^2}$ formulasi kerak emas. Murakkab funksiyada ichki hosilani unutmang.`],
      ask: ['Найдите производную этой части дроби.', 'Find the derivative of this part of the fraction.', 'Kasrning shu qismi hosilasini toping.'],
      gen(r, lv) {
        const k = r.int(2, 7);
        const n = r.pick(lv === 1 ? ['sin', 'exp', 'poly'] : lv === 2 ? ['sin', 'exp', 'ln', 'poly'] : ['ln', 'tan', 'cos', 'sqrt', 'sum']);
        const q = n === 'cos' ? [`1-cos(${kx(k)})`, `${k}*sin(${kx(k)})`] : n === 'sqrt' ? [`sqrt(1+${kx(k)})-1`, k % 2 ? `${k}/(2*sqrt(1+${kx(k)}))` : `${k / 2}/sqrt(1+${kx(k)})`] : n === 'sum' ? [`exp(${kx(k)})-1-${kx(k)}`, `${k}*exp(${kx(k)})-${k}`] : Z[n](k, r.nz(5));
        const miss = { sin: `cos(${kx(k)})`, exp: `exp(${kx(k)})`, ln: `1/(1+${kx(k)})`, tan: `1/cos(${kx(k)})^2`, cos: `sin(${kx(k)})`, sqrt: `1/(2*sqrt(1+${kx(k)}))`, sum: `exp(${kx(k)})-${k}` }[n];
        const u = (s) => R`,\quad u = ${s},\ u' = ${k}`;
        const rule = { sin: R`(\sin u)' = \cos u \cdot u'` + u(tx(kx(k))), exp: R`(e^{u})' = e^{u} \cdot u'` + u(tx(kx(k))), ln: R`(\ln u)' = \frac{u'}{u}` + u(tx('1+' + kx(k))), tan: R`(\tan u)' = \frac{u'}{\cos^2 u}` + u(tx(kx(k))), cos: R`(1 - \cos u)' = \sin u \cdot u'` + u(tx(kx(k))), sqrt: R`(\sqrt{u})' = \frac{u'}{2\sqrt{u}}` + u(tx('1+' + kx(k))), sum: R`(e^{u} - 1 - u)' = e^{u} \cdot u' - u'` + u(tx(kx(k))) }[n] || "(x^n)' = n\\,x^{n - 1}";
        return { type: 'expr', tex: `\\left(${tx(q[0])}\\right)' = \\;?`, src: q[1], range: [0.05, 0.2], steps: [`$${rule}$`], wrongs: miss ? [[miss, 'coef']] : [[String(k), 'dropped']], chk: { ok: () => { const c = (s) => MC.expr.compile(s, ['x']); const [f, d] = [c(q[0]), c(q[1])]; return [0.06, 0.13].every((x) => Math.abs((f.eval({ x: x + 1e-5 }) - f.eval({ x: x - 1e-5 })) / 2e-5 - d.eval({ x })) < 1e-4 * Math.max(1, Math.abs(d.eval({ x })))); } } };
      },
    },
    {
      id: 'one', n: ['Один шаг правила', 'One step of the rule', 'Qoidaning bir qadami'],
      r: [R`Проверьте вид, возьмите производные верха и низа, подставьте точку. Если внизу теперь не ноль, это ответ.`, R`Check the form, take the derivatives of the top and the bottom, substitute the point. If the bottom is not zero now, this is the answer.`, R`Ko‘rinishni tekshiring, surat va maxrajdan hosila oling, nuqtani qo‘ying. Maxraj endi nol bo‘lmasa, bu javob.`],
      ask: LIMQ,
      gen(r, lv) {
        if (lv > 1 && r.f() < 0.4) {
          const [a, n, k] = [r.int(1, 2), r.int(3, 5), r.int(2, 6)];
          const f = r.f() < 0.5 ? [poly([-(a ** n)].concat(Array(n - 1).fill(0), 1)), `${n}x^${n - 1}`, n * a ** (n - 1)] : a === 1 ? [`ln(x)`, '1/x', 1] : [`ln(x-1)`, '1/(x-1)', 1];
          const g = [poly([-a * k, k]), String(k), k];
          const s = `(${f[0]})/(${g[0]})`;
          return { tex: lim(s, String(a)), v: f[2] / k, steps: [R`$\left[\frac00\right]$`, D(f, g), `$x = ${a}: \\ ${fr(f[2] / k)}$`], wrongs: [[0, 'zero'], [1, 'one']], chk: { f: s, a: String(a) } };
        }
        const names = lv === 1 ? ['sin', 'exp', 'poly'] : ['sin', 'exp', 'ln', 'tan', 'poly'];
        const n1 = r.pick(names);
        const k = r.int(1, 7);
        const f = Z[n1](k, r.nz(4));
        const g = Z[r.not(() => r.pick(names), n1)](r.not(() => r.int(1, 6), k), r.nz(4));
        const s = `(${f[0]})/(${g[0]})`;
        return { tex: lim(s, '0'), v: f[2] / g[2], steps: [R`$\left[\frac00\right]$`, D(f, g), `$x = 0: \\ ${fr(f[2] / g[2])}$`], wrongs: [[0, 'zero'], [1, 'one'], [g[2] / f[2], 'flip']], chk: { f: s, a: '0' } };
      },
    },
    {
      id: 'twice', n: ['Правило дважды', 'The rule twice', 'Qoida ikki marta'],
      r: [R`После первого шага снова подставьте точку. Опять $\frac00$ — повторите. Число — остановитесь: ещё одна производная испортит ответ.`, R`After the first step substitute the point again. $\frac00$ again — repeat. A number — stop: one more derivative would spoil the answer.`, R`Birinchi qadamdan keyin nuqtani yana qo‘ying. Yana $\frac00$ — takrorlang. Son chiqsa — to‘xtang: ortiqcha hosila javobni buzadi.`],
      ask: LIMQ,
      gen(r, lv) {
        const k = r.int(1, lv === 1 ? 4 : 6);
        const m = lv === 1 ? 1 : r.int(1, 4);
        const c = kx(k);
        const F = [[`exp(${c})-1-${c}`, `${k === 1 ? '' : k + '*'}exp(${c})${-k}`, `${k * k === 1 ? '' : k * k + '*'}exp(${c})`], [`1-cos(${c})`, `${k === 1 ? '' : k + '*'}sin(${c})`, `${k * k === 1 ? '' : k * k + '*'}cos(${c})`], [`${c}-ln(1+${c})`, `${k}-${k}/(1+${c})`, `${k * k}/(1+${c})^2`]];
        const f = r.pick(lv === 1 ? F.slice(0, 2) : F);
        const s = `(${f[0]})/${m === 1 ? 'x^2' : `(${m}x^2)`}`;
        const v = (k * k) / (2 * m);
        return { tex: lim(s, '0'), v, steps: [`$\\dfrac{${tx(f[1])}}{${2 * m}x} \\to \\left[\\frac00\\right]$`, `$\\dfrac{${tx(f[2])}}{${2 * m}} \\to ${fr(v)}$`], wrongs: [[0, 'zero'], [2 * v, 'half'], [k / (2 * m), 'square']], chk: { f: s, a: '0' } };
      },
    },
    {
      id: 'prod', n: [R`Произведение $0 \cdot \infty$`, R`The product $0 \cdot \infty$`, R`$0 \cdot \infty$ ko‘paytma`],
      r: [R`Перенесите один множитель в знаменатель, чтобы получилась дробь: $x \ln x = \frac{\ln x}{1/x}$. Логарифм лучше оставить сверху. На бесконечности так же: $x\,e^{-x} = \frac{x}{e^x}$.`, R`Move one factor to the denominator to get a fraction: $x \ln x = \frac{\ln x}{1/x}$. It is better to keep the logarithm on the top. The same at infinity: $x\,e^{-x} = \frac{x}{e^x}$.`, R`Kasr hosil bo‘lishi uchun bitta ko‘paytuvchini maxrajga o‘tkazing: $x \ln x = \frac{\ln x}{1/x}$. Logarifmni suratda qoldirgan ma’qul. Cheksizlikda ham shunday: $x\,e^{-x} = \frac{x}{e^x}$.`],
      ask: LIMQ,
      gen(r, lv) {
        const [k, m, p] = [r.int(1, 6), r.int(1, 5), r.int(1, 3)];
        const pw = p === 1 ? 'x' : 'x^' + p;
        const Q = [
          { s: `${pw}*ln(${kx(k)})`, a: '0+', v: 0, t: [`$\\dfrac{${tx(`ln(${kx(k)})`)}}{${tx(`x^(-${p})`)}} \\to \\dfrac{1/x}{-${p === 1 ? '' : p}x^{-${p + 1}}} = -\\dfrac{${tx(pw)}}{${p}}$`, '$0$'], w: [['-inf', 'noinf']] },
          { s: `${pw}*exp(-${kx(k)})`, a: 'inf', v: 0, t: [`$\\dfrac{${tx(pw)}}{${tx(`exp(${kx(k)})`)}}$`, ['Экспонента внизу обгоняет любую степень.', 'The exponential on the bottom overtakes any power.', 'Maxrajdagi eksponenta har qanday darajadan o‘zib ketadi.']], w: [['inf', 'noinf']] },
          { s: `${kx(m)}*sin(${k}/x)`, a: 'inf', v: k * m, t: [`$\\dfrac{${m === 1 ? '' : m}\\sin ${kx(k, 't')}}{t}, \\quad t = \\dfrac1x \\to 0$`, `$${m} \\cdot ${k} = ${k * m}$`], w: [[0, 'zero'], [m, 'coef']] },
          { s: `${kx(m)}*(exp(${k}/x)-1)`, a: 'inf', v: k * m, t: [`$\\dfrac{${m === 1 ? '' : m + '('}e^{${k === 1 ? '' : k}t} - 1${m === 1 ? '' : ')'}}{t}, \\quad t = \\dfrac1x \\to 0$`, `$${m} \\cdot ${k} = ${k * m}$`], w: [[0, 'zero'], [m, 'coef']] },
        ];
        const q = r.pick(lv === 1 ? Q.slice(0, 2) : Q);
        return { tex: lim(q.s, q.a), v: q.v, steps: q.t, wrongs: q.w, chk: { f: q.s, a: q.a } };
      },
    },
  ];

  const B = (key, level, f, a, title, idea) => ({ key: 'lm-lh-' + key, kind: 'lhop', level, lhop: { f, a }, title, idea });
  const bank = [
    B('poly', 1, '(x^4-1)/(x^3-1)', '1', t3('Степени без разложения', 'Powers without factoring', 'Ko‘paytuvchilarga ajratmasdan darajalar'), t3('Производные дают $\\frac{4x^3}{3x^2}$ — делить многочлены столбиком не нужно.', 'The derivatives give $\\frac{4x^3}{3x^2}$, so there is no need for long division.', 'Hosilalar $\\frac{4x^3}{3x^2}$ ni beradi — ko‘phadlarni ustun qilib bo‘lish shart emas.')),
    B('logone', 1, 'ln(x)/(x-1)', '1', t3('Логарифм у единицы', 'The logarithm near one', 'Bir yaqinidagi logarifm'), t3('Наклон логарифма в единице равен единице: это и есть ответ.', 'The slope of the logarithm at one equals one: this is the answer.', 'Birda logarifmning qiyaligi birga teng: javob ham shu.')),
    B('cos', 2, '(1-cos(4x))/(2x^2)', '0', t3('Два шага к косинусу', 'Two steps to the cosine', 'Kosinusgacha ikki qadam'), t3('Первый шаг снова даёт ноль на ноль. Проверяйте вид после каждого шага.', 'The first step gives zero over zero again. Check the form after every step.', 'Birinchi qadam yana $\\frac00$ ni beradi. Har qadamdan keyin ko‘rinishni tekshiring.')),
    B('expgrow', 2, 'x^2/exp(x)', 'inf', t3('Экспонента против квадрата', 'The exponential against the square', 'Kvadratga qarshi eksponenta'), t3('Каждая производная снижает степень, а экспонента остаётся собой.', 'Every derivative lowers the power, while the exponential stays the same.', 'Har bir hosila darajani pasaytiradi, eksponenta esa o‘zgarmaydi.')),
    B('trap2', 3, 'cos(x)/(x+1)', '0', t3('Правило, которое нельзя применять', 'A rule that must not be applied', 'Qo‘llab bo‘lmaydigan qoida'), t3('Подстановка даёт единицу, а производные дали бы ноль. Сначала проверьте вид.', 'Substitution gives one, while the derivatives would give zero. Check the form first.', 'Qo‘yish birni beradi, hosilalar esa nol bergan bo‘lardi. Avval ko‘rinishni tekshiring.')),
    B('thrice', 3, '(x-sin(x))/x^3', '0', t3('Три раза подряд', 'Three times in a row', 'Ketma-ket uch marta'), t3('Каждый шаг снимает одну степень. Когда внизу осталось число, пора подставлять.', 'Every step removes one power. When a number is left on the bottom, it is time to substitute.', 'Har qadam bitta darajani olib tashlaydi. Maxrajda son qolganda qo‘yish vaqti keladi.')),
  ];

  const EX = { a: [(x) => Math.exp(x) - 1, (x) => Math.sin(2 * x), [1, 2], R`\frac{e^x - 1}{\sin 2x}`], b: [(x) => Math.sin(3 * x), (x) => x + x * x, [3, 1], R`\frac{\sin 3x}{x + x^2}`], c: [(x) => Math.cos(x), (x) => x + 1, [0, 1], R`\frac{\cos x}{x + 1}`] };
  const scene = {
    title: ['Верх и низ вблизи точки: кривые превращаются в касательные', 'The top and the bottom near the point: the curves turn into tangents', 'Nuqta yaqinida surat va maxraj: egri chiziqlar urinmalarga aylanadi'],
    init: { e: 'a', z: 0 }, segs: [{ k: 'e', l: ['Дробь', 'Fraction', 'Kasr'], opts: Object.entries(EX).map(([k, q]) => [k, `$${q[3]}$`]) }],
    sliders: [{ k: 'z', l: ['Приближение', 'Zoom', 'Yaqinlashtirish'], min: 0, max: 2, step: 0.1, map: (v) => 10 ** v, d: 0 }],
    legend: [['m', ['верх $f$', 'top $f$', 'surat $f$']], ['r', ['низ $g$', 'bottom $g$', 'maxraj $g$']], ['l dash', ['касательные', 'tangents', 'urinmalar']]],
    draw(P, W, K) {
      const [f, g, [p, q]] = EX[P.e];
      const w = 0.6 / 10 ** P.z;
      const c = P.e === 'c' ? 1 : 0;
      return K.C.pic({ W, xr: [-w, w], yr: P.e === 'c' ? [1 - 1.6 * w, 1 + 1.6 * w] : [-1.7 * w, 1.7 * w], fs: [{ f: (x) => c + p * x, cls: 'k1 dash' }, { f: (x) => c + q * x, cls: 'k1 dash' }, { f, cls: 'k0' }, { f: g, cls: 'k2' }], xl: 'x', nf: K.nf });
    },
    say(P, K) {
      const [f, g, [p, q]] = EX[P.e];
      const x = 0.6 / 10 ** P.z / 2;
      const v = `$x = ${K.tex(x, 4)}$: $\\frac{f}{g} = ${K.tex(f(x) / g(x), 4)}$`;
      if (P.e === 'c') return [`${v}. Здесь обе части равны $1$, а не $0$: предел равен $1$. Отношение наклонов дало бы $0$ и обмануло.`, `${v}. Here both parts equal $1$ and not $0$: the limit is $1$. The ratio of the slopes would give $0$ and deceive us.`, `${v}. Bu yerda ikkala qism $0$ emas, $1$ ga teng: limit $1$ ga teng. Qiyaliklar nisbati $0$ berib, aldagan bo‘lardi.`];
      return [`${v}. Наклоны касательных: $${p}$ и $${q}$, их отношение равно $${fr(p / q)}$. Чем ближе, тем точнее кривые ложатся на касательные.`, `${v}. The slopes of the tangents are $${p}$ and $${q}$, their ratio is $${fr(p / q)}$. The closer we are, the better the curves fit the tangents.`, `${v}. Urinmalar qiyaligi: $${p}$ va $${q}$, nisbati $${fr(p / q)}$ ga teng. Qancha yaqin bo‘lsak, egri chiziqlar urinmalarga shuncha yaxshi yotadi.`];
    },
  };
  MC.limitPartData = { kind: 'lhop', skills, bank, scene };
})(typeof window !== 'undefined' ? window : globalThis);
