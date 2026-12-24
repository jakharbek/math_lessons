/* «Предел» по составляющим: производная как предел (dq) — навыки, задачи и рисунок. Формат данных — ../drill.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const { tx, poly, lim, sg, fr, par } = MC.limitDrill;
  const R = String.raw;
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  /** Квадратный трёхчлен и точка: приращение f(a+h) − f(a) = A·h + B·h². */
  function task(r, lv) {
    const B = lv === 1 ? 1 : r.nz(3);
    const [b, c] = [lv === 1 ? 0 : r.int(-5, 5), lv === 1 ? r.int(0, 5) : r.nz(6)];
    const a = r.nz(lv === 1 ? 4 : 5);
    return { f: poly([c, b, B]), a, B, b, c, A: 2 * B * a + b, v: B * a * a + b * a + c };
  }
  const h1 = (q) => poly([0, q.A, q.B], 'h');
  const h2 = (q) => poly([q.A, q.B], 'h');

  const skills = [
    {
      id: 'inc', n: ['Приращение функции', 'The increment of a function', 'Funksiya orttirmasi'],
      r: [R`Подставьте $a + h$ вместо $x$ целиком, в скобках, раскройте и вычтите $f(a)$. Все слагаемые без $h$ обязаны уничтожиться.`, R`Substitute $a + h$ for $x$ as a whole, in brackets, expand and subtract $f(a)$. All the terms without $h$ must cancel.`, R`$x$ o‘rniga $a + h$ ni butunligicha, qavsda qo‘ying, oching va $f(a)$ ni ayiring. $h$ siz barcha hadlar yo‘qolishi shart.`],
      ask: [R`Найдите $f(a + h) - f(a)$ и упростите. Ответ — через $h$.`, R`Find $f(a + h) - f(a)$ and simplify. Answer in terms of $h$.`, R`$f(a + h) - f(a)$ ni toping va soddalashtiring. Javob — $h$ orqali.`],
      gen(r, lv) {
        const q = task(r, lv);
        const full = poly([q.v, q.A, q.B], 'h');
        return { type: 'expr', vars: ['h'], tex: R`f(x) = ${tx(q.f)},\quad a = ${q.a}`, src: h1(q), steps: [`$f(${q.a} + h) = ${tx(q.f.replace(/x/g, `(${q.a}+h)`).replace(/(\d)\(/g, '$1*('))} = ${tx(full)}$`, `$f(${q.a}) = ${q.v}$`, `$f(${q.a} + h) - f(${q.a}) = ${tx(h1(q))}$`], wrongs: q.v ? [[full, 'noh']] : [], chk: { ok: () => { const c = MC.expr.compile(q.f, ['x']); return [0.3, -0.7].every((h) => Math.abs(c.eval({ x: q.a + h }) - c.eval({ x: q.a }) - q.A * h - q.B * h * h) < 1e-9); } } };
      },
    },
    {
      id: 'quo', n: ['Разностное отношение', 'The difference quotient', 'Ayirmali nisbat'],
      r: [R`Поделите приращение на $h$ почленно. Рядом с пределом $h \ne 0$, поэтому сокращать можно. Получится наклон секущей.`, R`Divide the increment by $h$ term by term. Near the limit $h \ne 0$, so cancelling is allowed. The result is the slope of the secant.`, R`Orttirmani $h$ ga hadma-had bo‘ling. Limit yaqinida $h \ne 0$, shuning uchun qisqartirish mumkin. Natija — kesuvchining qiyaligi.`],
      ask: [R`Упростите $\frac{f(a + h) - f(a)}{h}$.`, R`Simplify $\frac{f(a + h) - f(a)}{h}$.`, R`$\frac{f(a + h) - f(a)}{h}$ ni soddalashtiring.`],
      gen(r, lv) {
        if (lv === 3 && r.f() < 0.5) {
          const [a, k] = [r.nz(5), r.int(1, 6)];
          return { type: 'expr', vars: ['h'], tex: R`f(x) = \dfrac{${k}}{x},\quad a = ${a}`, src: `-${k}/(${a}*(${a}+h))`, range: [0.1, 0.6], steps: [`$\\dfrac{${k}}{${a} + h} - \\dfrac{${k}}{${a}} = \\dfrac{${k} \\cdot ${par(a)} - ${k}(${a} + h)}{${par(a)}(${a} + h)} = \\dfrac{-${k === 1 ? '' : k}h}{${par(a)}(${a} + h)}$`, `$: h \\ \\Rightarrow\\ \\dfrac{-${k}}{${par(a)}(${a} + h)}$`], wrongs: [], chk: { ok: () => Math.abs((k / (a + 0.3) - k / a) / 0.3 + k / (a * (a + 0.3))) < 1e-9 } };
        }
        const q = task(r, lv);
        return { type: 'expr', vars: ['h'], tex: R`f(x) = ${tx(q.f)},\quad a = ${q.a},\quad f(${q.a} + h) - f(${q.a}) = ${tx(h1(q))}`, src: h2(q), steps: [`$\\dfrac{${tx(h1(q))}}{h} = ${tx(h2(q))}$`], wrongs: [[h1(q), 'dropped']], chk: { same: [`(${h1(q)})/h`, h2(q)] } };
      },
    },
    {
      id: 'val', n: ['Предел отношения — наклон', 'The limit of the quotient is the slope', 'Nisbat limiti — qiyalik'],
      r: [R`Когда $h$ сокращён, просто поставьте $h = 0$. То, что осталось, — производная $f'(a)$, наклон касательной.`, R`When $h$ is cancelled, just put $h = 0$. What remains is the derivative $f'(a)$, the slope of the tangent.`, R`$h$ qisqarganda, shunchaki $h = 0$ ni qo‘ying. Qolgani — $f'(a)$ hosila, urinmaning qiyaligi.`],
      ask: [R`Найдите $f'(a)$ как предел разностного отношения.`, R`Find $f'(a)$ as the limit of the difference quotient.`, R`$f'(a)$ ni ayirmali nisbat limiti sifatida toping.`],
      gen(r, lv) {
        if (lv === 3 && r.f() < 0.5) {
          const m = r.int(1, 6);
          const a = m * m;
          return { type: 'num', tex: R`f(x) = \sqrt{x},\quad a = ${a}`, v: 1 / (2 * m), steps: [`$\\dfrac{\\sqrt{${a} + h} - ${m}}{h} = \\dfrac{h}{h\\,(\\sqrt{${a} + h} + ${m})} = \\dfrac{1}{\\sqrt{${a} + h} + ${m}}$`, `$h \\to 0: \\ \\dfrac{1}{${2 * m}}$`], wrongs: [[m, 'at'], [2 * m, 'flip']].filter(([w]) => w !== 1 / (2 * m)), chk: { f: `(sqrt(${a}+h)-${m})/h`, a: '0', v: 'h' } };
        }
        const q = task(r, lv);
        return { type: 'num', tex: R`f(x) = ${tx(q.f)},\quad a = ${q.a}`, v: q.A, steps: [`$\\dfrac{f(${q.a} + h) - f(${q.a})}{h} = ${tx(h2(q))}$`, `$h \\to 0: \\ ${q.A}$`], wrongs: q.v !== q.A ? [[q.v, 'at']] : [], chk: { f: `(${h1(q)})/h`, a: '0', v: 'h' } };
      },
    },
    {
      id: 'what', n: ['Узнать производную в пределе', 'Recognise a derivative in a limit', 'Limitda hosilani tanish'],
      r: [R`$\lim_{h \to 0} \frac{f(a+h) - f(a)}{h} = f'(a)$. Посмотрите, что стоит вместо $f(a+h)$: внутри видно $a$, снаружи — функция. Вычитаемое должно быть равно $f(a)$.`, R`$\lim_{h \to 0} \frac{f(a+h) - f(a)}{h} = f'(a)$. Look at what stands for $f(a+h)$: $a$ is visible inside, the function outside. The subtracted number must equal $f(a)$.`, R`$\lim_{h \to 0} \frac{f(a+h) - f(a)}{h} = f'(a)$. $f(a+h)$ o‘rnida nima turganiga qarang: ichida $a$, tashqarisida funksiya ko‘rinadi. Ayiriluvchi son $f(a)$ ga teng bo‘lishi kerak.`],
      ask: ['Производная какой функции и в какой точке здесь записана?', 'The derivative of which function and at which point is written here?', 'Bu yerda qaysi funksiyaning qaysi nuqtadagi hosilasi yozilgan?'],
      gen(r) {
        const m = r.int(2, 5);
        const n = r.int(2, 4);
        const Q = [
          { e: `((${m}+h)^${n}-${m ** n})/h`, f: `x^${n}`, a: m, o: [[`x^${n}`, 0], [`x^${n + 1}`, m], [`x^${n}`, m ** n]] },
          { e: `(sqrt(${m * m}+h)-${m})/h`, f: 'sqrt(x)', a: m * m, o: [['sqrt(x)', m], ['x^2', m], ['sqrt(x)', 0]] },
          { e: `(exp(h)-1)/h`, f: 'exp(x)', a: 0, o: [['exp(x)', 1], ['ln(x)', 1], ['x*exp(x)', 0]] },
          { e: `(${m === 2 ? '' : m - 1 + '*'}ln(1+h))/h`, f: `${m === 2 ? '' : m - 1 + '*'}ln(x)`, a: 1, o: [[`${m === 2 ? '' : m - 1 + '*'}ln(x)`, 0], [`${m === 2 ? '' : m - 1 + '*'}exp(x)`, 1], [`${m + 1}*ln(x)`, 1]] },
          { e: `(sin(pi/${m}+h)-sin(pi/${m}))/h`, f: 'sin(x)', a: `\\frac{\\pi}{${m}}`, A: Math.PI / m, o: [['sin(x)', 0], ['cos(x)', `\\frac{\\pi}{${m}}`], ['x*sin(x)', `\\frac{\\pi}{${m}}`]] },
          { e: `(1/(${m}+h)-1/${m})/h`, f: '1/x', a: m, o: [['1/x', 0].map((v, i) => (i ? `\\frac{1}{${m}}` : v)), ['ln(x)', m], ['x', m]] },
        ];
        const q = r.pick(Q);
        const w = (f, a) => R`$f(x) = ${tx(f)},\ a = ${a}$`;
        const order = r.shuffle([0, 1, 2, 3]);
        const all = [[q.f, q.a]].concat(q.o);
        const A = q.A || q.a;
        const inner = q.f.replace(/\bx\b/g, typeof q.a === 'string' ? `(pi/${m}+h)` : `(${q.a}+h)`);
        return { type: 'pick', tex: lim(q.e, '0', 'h'), opts: order.map((j) => w(...all[j])), i: order.indexOf(0), steps: [`$f(a + h) = ${tx(inner)}, \\qquad f(a) = ${fr(MC.expr.evaluate(MC.expr.compile(q.f, ['x']).ast, { x: A }))}$`], chk: { ok: () => { const c = MC.expr.compile(q.f, ['x']); const e = MC.expr.compile(q.e, ['h']); return [0.2, -0.1].every((h) => Math.abs((c.eval({ x: A + h }) - c.eval({ x: A })) / h - e.eval({ h })) < 1e-9); } } };
      },
    },
    {
      id: 'corner', n: ['Излом: наклона нет', 'A corner: no slope', 'Sinish: qiyalik yo‘q'],
      r: [R`У функции с модулем посчитайте отношение отдельно для $h > 0$ и $h < 0$. Разные числа — касательной нет, хотя сама функция непрерывна.`, R`For a function with an absolute value compute the quotient separately for $h > 0$ and $h < 0$. Different numbers mean that there is no tangent, although the function itself is continuous.`, R`Modulli funksiyada nisbatni $h > 0$ va $h < 0$ uchun alohida hisoblang. Sonlar har xil bo‘lsa — urinma yo‘q, garchi funksiya uzluksiz bo‘lsa ham.`],
      ask: ['Найдите предел или напишите «нет».', 'Find the limit or type “none”.', 'Limitni toping yoki «yo‘q» deb yozing.'],
      gen(r, lv) {
        const [k, m] = [r.int(1, 6), r.nz(6)];
        const s = r.int(0, lv === 1 ? 1 : 2);
        if (s === 2) {
          const f = `(${m}h+${k === 1 ? '' : k + '*'}h*abs(h))/h`;
          return { tex: lim(f, '0', 'h'), v: m, steps: [`$${m} + ${k === 1 ? '' : k}|h|$`, `$h \\to 0: \\ ${m}$`], wrongs: [['none', 'smooth'], [m + k, 'dropped']], chk: { f, a: '0', v: 'h' } };
        }
        const side = s === 1 ? r.pick(['+', '-']) : '';
        const f = lv === 1 ? `${k === 1 ? '' : k + '*'}abs(h)/h` : `(${k === 1 ? '' : k + '*'}abs(h)${m < 0 ? '-' : '+'}${Math.abs(m) === 1 ? '' : Math.abs(m)}h)/h`;
        const c = lv === 1 ? 0 : m;
        const v = side === '+' ? c + k : side === '-' ? c - k : 'none';
        return { tex: lim(f, '0' + side, 'h'), v, steps: [`$h > 0: \\ ${c ? `${k} ${sg(c)} = ` : ''}${c + k}$`, `$h < 0: \\ ${c ? `-${k} ${sg(c)} = ` : ''}${c - k}$`].concat(side ? [[`Берём сторону $h ${side === '+' ? '>' : '<'} 0$.`, `Take the side $h ${side === '+' ? '>' : '<'} 0$.`, `$h ${side === '+' ? '>' : '<'} 0$ tomonni olamiz.`]] : [['Стороны дают разные наклоны: предела нет.', 'The sides give different slopes: there is no limit.', 'Tomonlar har xil qiyalik beradi: limit yo‘q.']]), wrongs: side ? [[side === '+' ? c - k : c + k, 'other']] : [[c, 'avg'], [c + k, 'other'], [c - k, 'other']], chk: { f, a: '0' + side, v: 'h' } };
      },
    },
  ];

  const B = (key, level, f, a, title, idea) => ({ key: 'lm-dq-' + key, kind: 'dq', level, dq: { f, a }, title, idea });
  const bank = [
    B('line', 1, '3x+2', '1', t3('Наклон прямой', 'The slope of a line', 'To‘g‘ri chiziq qiyaligi'), t3('У прямой отношение не зависит от $h$: секущая совпадает с самой прямой.', 'For a line the quotient does not depend on $h$: the secant is the line itself.', 'To‘g‘ri chiziqda nisbat $h$ ga bog‘liq emas: kesuvchi chiziqning o‘zi.')),
    B('para', 1, 'x^2-4x', '2', t3('Вершина параболы', 'The vertex of a parabola', 'Parabola uchi'), t3('Наклон ноль — признак вершины: здесь функция перестаёт убывать и начинает расти.', 'A zero slope marks the vertex: here the function stops falling and starts growing.', 'Nol qiyalik — uchning belgisi: bu yerda funksiya kamayishdan to‘xtab, o‘sa boshlaydi.')),
    B('cube', 2, 'x^3', '-1', t3('Куб в отрицательной точке', 'A cube at a negative point', 'Manfiy nuqtadagi kub'), t3('Слагаемые с $h$ и $h^2$ после деления гаснут, остаётся только $3a^2$.', 'The terms with $h$ and $h^2$ die out after the division, and only $3a^2$ remains.', '$h$ va $h^2$ li hadlar bo‘lgandan keyin so‘nadi, faqat $3a^2$ qoladi.')),
    B('loss', 2, '(3x-6)^2', '1', t3('Наклон функции потерь', 'The slope of a loss function', 'Yo‘qotish funksiyasi qiyaligi'), t3('Градиентный спуск на каждом шаге использует именно это число.', 'Gradient descent uses exactly this number on every step.', 'Gradiyent tushish har qadamda aynan shu sondan foydalanadi.')),
    B('hyper', 3, '2/(x+1)', '1', t3('Гипербола со сдвигом', 'A shifted hyperbola', 'Surilgan giperbola'), t3('Приведите дроби к общему знаменателю — и $h$ сократится.', 'Bring the fractions to a common denominator, and $h$ cancels.', 'Kasrlarni umumiy maxrajga keltiring — va $h$ qisqaradi.')),
    B('rootline', 3, 'sqrt(2x+1)', '4', t3('Корень из прямой', 'The root of a line', 'To‘g‘ri chiziqdan ildiz'), t3('Умножение на сопряжённое снимает корень, а двойка изнутри выходит наружу.', 'Multiplying by the conjugate removes the root, and the two from the inside comes out.', 'Qo‘shma ifodaga ko‘paytirish ildizni yo‘qotadi, ichkaridagi ikki esa tashqariga chiqadi.')),
  ];

  const FN = { par: { f: (x) => x * x / 2, a: 1, d: 1, t: R`\frac{x^2}{2}`, xr: [-2, 4], yr: [-2, 6] }, cube: { f: (x) => x * x * x / 4 - x, a: 2, d: 2, t: R`\frac{x^3}{4} - x`, xr: [-1, 4.2], yr: [-3, 9] }, abs: { f: Math.abs, a: 0, d: null, t: '|x|', xr: [-3, 3], yr: [-1.5, 3] } };
  const scene = {
    title: [R`Секущая через $a$ и $a + h$ превращается в касательную`, R`The secant through $a$ and $a + h$ turns into the tangent`, R`$a$ va $a + h$ orqali o‘tgan kesuvchi urinmaga aylanadi`],
    init: { g: 'par', h: 1.5 }, segs: [{ k: 'g', l: ['Функция', 'Function', 'Funksiya'], opts: Object.entries(FN).map(([k, q]) => [k, `$${q.t}$`]) }],
    sliders: [{ k: 'h', l: ['Шаг $h$', 'Step $h$', 'Qadam $h$'], min: -2, max: 2, step: 0.05, d: 2 }],
    legend: [['m', ['функция', 'function', 'funksiya']], ['r', ['секущая', 'secant', 'kesuvchi']], ['l dash', ['касательная', 'tangent', 'urinma']]],
    draw(P, W, K) {
      const q = FN[P.g];
      const y = q.f(q.a);
      const h = P.h;
      const k = h ? (q.f(q.a + h) - y) / h : null;
      return K.C.pic({ W, xr: q.xr, yr: q.yr, fs: [{ f: q.f, cls: 'k0' }].concat(q.d === null ? [] : [{ f: (x) => y + q.d * (x - q.a), cls: 'k1 dash' }], k === null ? [] : [{ f: (x) => y + k * (x - q.a), cls: 'k2' }]), dots: [{ x: q.a, y, cls: 'm' }].concat(h ? [{ x: q.a + h, y: q.f(q.a + h), cls: 'r' }] : []), xl: 'x', nf: K.nf });
    },
    say(P, K) {
      const q = FN[P.g];
      if (Math.abs(P.h) < 1e-9) return [R`При $h = 0$ точки слились: $\frac{0}{0}$, секущей нет. Поэтому и нужен предел.`, R`At $h = 0$ the points merge: $\frac{0}{0}$, there is no secant. This is why we need a limit.`, R`$h = 0$ da nuqtalar qo‘shilib ketdi: $\frac{0}{0}$, kesuvchi yo‘q. Limit aynan shuning uchun kerak.`];
      const k = K.tex((q.f(q.a + P.h) - q.f(q.a)) / P.h, 4);
      const h = K.tex(P.h, 2);
      if (q.d === null) return [`$h = ${h}$: наклон секущей $${k}$. Справа всегда $1$, слева всегда $-1$: в изломе касательной нет.`, `$h = ${h}$: the slope of the secant is $${k}$. It is always $1$ on the right and $-1$ on the left: there is no tangent at a corner.`, `$h = ${h}$: kesuvchi qiyaligi $${k}$. O‘ngda doim $1$, chapda doim $-1$: sinishda urinma yo‘q.`];
      return [`$h = ${h}$: наклон секущей $${k}$, наклон касательной $${q.d}$. Уменьшайте $h$ с любой стороны: разница исчезает.`, `$h = ${h}$: the slope of the secant is $${k}$, that of the tangent is $${q.d}$. Make $h$ smaller from either side: the difference vanishes.`, `$h = ${h}$: kesuvchi qiyaligi $${k}$, urinma qiyaligi $${q.d}$. $h$ ni istalgan tomondan kichraytiring: farq yo‘qoladi.`];
    },
  };
  MC.limitPartData = { kind: 'dq', skills, bank, scene };
})(typeof window !== 'undefined' ? window : globalThis);
