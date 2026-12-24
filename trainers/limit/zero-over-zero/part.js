/* «Предел» по составляющим: неопределённость 0/0 (algebra) — навыки, задачи и рисунок. Формат данных — ../drill.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const { tx, poly, mul, kx, lim, fr } = MC.limitDrill;
  const R = String.raw;
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const q2 = (P, Q) => `(${poly(P)})/(${poly(Q)})`;
  const val = (c, x) => c.reduceRight((s, k) => s * x + k, 0);
  const CANCEL = (t) => [`Общий множитель $${t}$ не равен нулю рядом с точкой, поэтому его можно сократить.`, `The common factor $${t}$ is not zero next to the point, so it may be cancelled.`, `Umumiy ko‘paytuvchi $${t}$ nuqta yonida nolga teng emas, shuning uchun uni qisqartirish mumkin.`];

  const skills = [
    {
      id: 'form', n: ['Узнать вид после подстановки', 'Recognise the form after substitution', 'Qo‘yishdan keyingi ko‘rinishni bilish'],
      r: [R`Подставьте точку в верх и низ по отдельности. Низ не ноль — ответ уже есть. Ноль только внизу — значения уходят в бесконечность. Ноль и там и там — нужно преобразование.`, R`Substitute the point into the top and the bottom separately. If the bottom is not zero, the answer is ready. A zero only on the bottom means the values go to infinity. Zeros in both places call for a transformation.`, R`Nuqtani surat va maxrajga alohida qo‘ying. Maxraj nol bo‘lmasa — javob tayyor. Faqat maxraj nol bo‘lsa — qiymatlar cheksizlikka ketadi. Ikkalasi ham nol bo‘lsa — shakl almashtirish kerak.`],
      ask: ['Что даёт подстановка?', 'What does substitution give?', 'Qo‘yish nima beradi?'],
      gen(r, lv) {
        const a = r.nz(lv === 1 ? 3 : 5);
        const i = r.int(0, 2);
        const b = r.not(() => r.nz(5), a);
        const c = r.not(() => r.nz(5), a, b);
        const [P, Q] = i === 1 ? [mul([-a, 1], [-b, 1]), mul([-a, 1], [-c, 1])] : i === 0 ? [mul([-(r.f() < 0.5 ? a : b), 1], [-c, 1]), lv > 1 ? mul([-b - 7, 1], [-c - 7, 1]) : [-b - 7, 1]] : [[-b, 1], lv > 1 ? mul([-a, 1], [-c, 1]) : [-a, 1]];
        const i2 = val(Q, a) ? 0 : val(P, a) ? 2 : 1;
        return { type: 'pick', tex: lim(q2(P, Q), a), opts: [['число', 'a number', 'son'], R`$\frac{0}{0}$`, R`$\frac{c}{0},\ c \ne 0$`], i: i2, steps: [[`Верх в точке: $${val(P, a)}$.`, `The top at the point: $${val(P, a)}$.`, `Nuqtada surat: $${val(P, a)}$.`], [`Низ в точке: $${val(Q, a)}$.`, `The bottom at the point: $${val(Q, a)}$.`, `Nuqtada maxraj: $${val(Q, a)}$.`]], chk: { form: q2(P, Q), a: String(a), is: ['num', '0/0', 'c/0'][i2] } };
      },
    },
    {
      id: 'factor', n: ['Вынести известный корень', 'Take out the known root', 'Ma’lum ildizni ajratish'],
      r: [R`Если многочлен равен нулю в точке $a$, он делится на $x - a$. Второй множитель проверьте по крайним членам: старшие перемножаются в старший, свободные — в свободный.`, R`If a polynomial is zero at $a$, it is divisible by $x - a$. Check the other factor by the outer terms: the leading ones multiply into the leading one, the constants into the constant.`, R`Ko‘phad $a$ nuqtada nolga teng bo‘lsa, u $x - a$ ga bo‘linadi. Ikkinchi ko‘paytuvchini chetki hadlar bo‘yicha tekshiring: bosh hadlar ko‘paytmasi bosh hadni, ozod hadlar ko‘paytmasi ozod hadni beradi.`],
      ask: ['Какое выражение стоит вместо знака вопроса?', 'What expression replaces the question mark?', 'So‘roq belgisi o‘rnida qanday ifoda turadi?'],
      gen(r, lv) {
        const a = r.nz(lv === 1 ? 4 : 5);
        const S = lv === 3 ? (r.f() < 0.5 ? [a * a, a, 1] : [r.nz(4), r.nz(3), 1]) : [r.nz(5), lv === 1 ? 1 : r.int(1, 3)];
        const P = mul([-a, 1], S);
        return { type: 'expr', tex: `${tx(poly(P))} = (${tx(poly([-a, 1]))}) \\cdot (\\;?\\;)`, src: poly(S), steps: [[`Старшие члены дают $${S[S.length - 1] === 1 ? '' : S[S.length - 1]}x${S.length > 2 ? '^2' : ''}$, свободные: $${P[0]} : ${a < 0 ? -a : '(' + -a + ')'} = ${S[0]}$.`, `The leading terms give $${S[S.length - 1] === 1 ? '' : S[S.length - 1]}x${S.length > 2 ? '^2' : ''}$, the constants: $${P[0]} : ${a < 0 ? -a : '(' + -a + ')'} = ${S[0]}$.`, `Bosh hadlar $${S[S.length - 1] === 1 ? '' : S[S.length - 1]}x${S.length > 2 ? '^2' : ''}$ ni, ozod hadlar $${P[0]} : ${a < 0 ? -a : '(' + -a + ')'} = ${S[0]}$ ni beradi.`], `$(${tx(poly([-a, 1]))})(${tx(poly(S))}) = ${tx(poly(P))}$`], chk: { same: [`(${poly([-a, 1])})*(${poly(S)})`, poly(P)] } };
      },
    },
    {
      id: 'cancel', n: ['Сократить и подставить', 'Cancel and substitute', 'Qisqartirish va qo‘yish'],
      r: [R`Разложите верх и низ, сократите $x - a$ и подставьте точку в то, что осталось.`, R`Factor the top and the bottom, cancel $x - a$ and substitute the point into what remains.`, R`Surat va maxrajni ko‘paytuvchilarga ajrating, $x - a$ ni qisqartiring va qolganiga nuqtani qo‘ying.`],
      ask: ['Найдите предел.', 'Find the limit.', 'Limitni toping.'],
      gen(r, lv) {
        const a = r.nz(lv === 1 ? 3 : 5);
        const T = [r.not(() => r.nz(5), -a), lv < 3 ? 1 : r.int(1, 3)];
        const U = lv === 1 ? [1] : [r.not(() => r.nz(5), -a, T[0]), 1];
        const [P, Q] = [mul([-a, 1], T), mul([-a, 1], U)];
        const v = val(T, a) / val(U, a);
        return { tex: lim(q2(P, Q), a), v, steps: [`$${tx(q2(P, Q))} = \\dfrac{(${tx(poly([-a, 1]))})(${tx(poly(T))})}{${U.length > 1 ? `(${tx(poly([-a, 1]))})(${tx(poly(U))})` : tx(poly([-a, 1]))}}$`, CANCEL(tx(poly([-a, 1]))), `$x = ${a}: \\ ${tx(U.length > 1 ? q2(T, U) : poly(T))} = ${U.length > 1 ? R`\dfrac{` + val(T, a) + '}{' + val(U, a) + '}' : val(T, a)}${U.length > 1 ? ' = ' + fr(v) : ''}$`], wrongs: [[0, 'zero'], [1, 'one']], chk: { f: q2(P, Q), a: String(a) } };
      },
    },
    {
      id: 'conjtop', n: ['Умножить на сопряжённое', 'Multiply by the conjugate', 'Qo‘shmasiga ko‘paytirish'],
      r: [R`$(\sqrt{A} - \sqrt{B})(\sqrt{A} + \sqrt{B}) = A - B$: корни исчезают. Нижняя часть при этом получает множитель $\sqrt{A} + \sqrt{B}$.`, R`$(\sqrt{A} - \sqrt{B})(\sqrt{A} + \sqrt{B}) = A - B$: the roots disappear. The other part of the fraction gets the factor $\sqrt{A} + \sqrt{B}$.`, R`$(\sqrt{A} - \sqrt{B})(\sqrt{A} + \sqrt{B}) = A - B$: ildizlar yo‘qoladi. Kasrning boshqa qismi $\sqrt{A} + \sqrt{B}$ ko‘paytuvchini oladi.`],
      ask: ['Упростите произведение.', 'Simplify the product.', 'Ko‘paytmani soddalashtiring.'],
      gen(r, lv) {
        const q = r.int(1, 5);
        const A = lv === 1 ? [q * q, 1] : [r.int(1, 9), r.int(1, 4)];
        const Bp = lv === 3 ? [r.int(1, 9), r.not(() => r.int(1, 4), A[1])] : null;
        const D = Bp ? [A[0] - Bp[0], A[1] - Bp[1]] : [A[0] - q * q, A[1]];
        const [s, u] = [`sqrt(${poly(A)})`, Bp ? `sqrt(${poly(Bp)})` : String(q)];
        return { type: 'expr', tex: `\\left(${tx(s + '-' + u)}\\right)\\left(${tx(s + '+' + u)}\\right) = \\;?`, src: poly(D), steps: [`$(${tx(poly(A))}) - ${Bp ? '(' + tx(poly(Bp)) + ')' : q + '^2'}$`, `$= ${tx(poly(D))}$`], wrongs: Bp ? [[poly([A[0] + Bp[0], A[1] + Bp[1]]), 'sign']] : [[poly([A[0] + q * q, A[1]]), 'sign'], [poly([A[0] - q, A[1]]), 'square']], chk: { same: [`(${s}-${u})*(${s}+${u})`, poly(D)] } };
      },
    },
    {
      id: 'conj', n: ['Предел с корнем', 'A limit with a root', 'Ildizli limit'],
      r: [R`Умножьте верх и низ на сопряжённое, сократите то, что обращается в ноль, и подставьте точку. Каждый корень при этом даст своё значение, и они сложатся.`, R`Multiply the top and the bottom by the conjugate, cancel the part that becomes zero and substitute the point. The roots take their values and add up.`, R`Surat va maxrajni qo‘shma ifodaga ko‘paytiring, nolga aylanadigan qismni qisqartiring va nuqtani qo‘ying. Ildizlar o‘z qiymatlarini oladi va qo‘shiladi.`],
      ask: ['Найдите предел.', 'Find the limit.', 'Limitni toping.'],
      gen(r, lv) {
        const q = r.int(1, lv === 1 ? 3 : 5);
        if (lv === 3 && r.f() < 0.6) {
          const m = r.int(2, 7);
          const A = [q * q - m, 1];
          const f = `(${poly([-m, 1])})/(sqrt(${poly(A)})-${q})`;
          return { tex: lim(f, m), v: 2 * q, steps: [`$${tx(f)} = \\dfrac{(${tx(poly([-m, 1]))})(${tx(`sqrt(${poly(A)})+${q}`)})}{${tx(poly([-m, 1]))}}$`, CANCEL(tx(poly([-m, 1]))), `$${tx(`sqrt(${poly(A)})+${q}`)} \\to ${q} + ${q} = ${2 * q}$`], wrongs: [[0, 'zero'], [q, 'half'], [1 / (2 * q), 'flip']], chk: { f, a: String(m) } };
        }
        const k = lv === 1 ? 1 : r.nz(5);
        const m = lv === 1 ? 1 : r.int(1, 3);
        const f = `(sqrt(${poly([q * q, k])})-${q})/${m === 1 ? 'x' : `(${m}x)`}`;
        const v = k / (2 * q * m);
        const den = `${m === 1 ? '' : m}x`;
        return { tex: lim(f, 0), v, steps: [`$${tx(f)} = \\dfrac{${kx(k)}}{${den}\\,(${tx(`sqrt(${poly([q * q, k])})+${q}`)})}$`, CANCEL('x'), `$x = 0: \\ \\dfrac{${k}}{${m === 1 ? `${q} + ${q}` : `${m} \\cdot (${q} + ${q})`}} = ${fr(v)}$`], wrongs: [[0, 'zero'], [k / m, 'dropped'], [k / (q * m), 'half']], chk: { f, a: '0' } };
      },
    },
    {
      id: 'deep', n: ['Кубы и двойной корень', 'Cubes and a double root', 'Kublar va ikki karrali ildiz'],
      r: [R`$x^3 - a^3 = (x - a)(x^2 + ax + a^2)$. Если после сокращения снова вышло $\frac00$, множитель $x - a$ стоял не один раз: сокращайте ещё.`, R`$x^3 - a^3 = (x - a)(x^2 + ax + a^2)$. If $\frac00$ comes out again after cancelling, the factor $x - a$ was there more than once: keep cancelling.`, R`$x^3 - a^3 = (x - a)(x^2 + ax + a^2)$. Qisqartirgandan keyin yana $\frac00$ chiqsa, $x - a$ ko‘paytuvchi bir marta emas ekan: yana qisqartiring.`],
      ask: ['Найдите предел.', 'Find the limit.', 'Limitni toping.'],
      gen(r, lv) {
        const a = r.nz(lv === 1 ? 2 : 3);
        const cube = lv === 1 || r.f() < 0.5;
        const [T, U, g] = cube ? [[a * a, a, 1], lv === 1 ? [1] : [a, 1], [-a, 1]] : [[r.not(() => r.nz(4), -a), 1], [r.not(() => r.nz(4), -a), 1], [a * a, -2 * a, 1]];
        const [P, Q] = [mul(g, T), mul(g, U)];
        const v = val(T, a) / val(U, a);
        const g1 = tx(poly([-a, 1]));
        const G = cube ? `(${g1})` : `(${g1})^2`;
        return { tex: lim(q2(P, Q), a), v, steps: [`$${tx(q2(P, Q))} = \\dfrac{${G}(${tx(poly(T))})}{${U.length > 1 ? `${G}(${tx(poly(U))})` : g1}}$`, `$${U.length > 1 ? tx(q2(T, U)) : tx(poly(T))} \\to ${fr(v)} \\quad (x \\to ${a})$`], wrongs: [[0, 'zero'], [1, 'one']], chk: { f: q2(P, Q), a: String(a) } };
      },
    },
  ];

  const B = (key, level, f, a, title, idea, story) => Object.assign({ key: 'lm-alg-' + key, kind: 'algebra', level, algebra: { f, a }, title, idea }, story ? { story } : {});
  const bank = [
    B('minus', 1, '(x^2+x-2)/(x+2)', '-2', t3('Точка с минусом', 'A point with a minus', 'Minusli nuqta'), t3('В точке $-2$ сокращается множитель $x + 2$: знак в скобке противоположен знаку точки.', 'At $-2$ the factor $x + 2$ is cancelled: the sign in the bracket is opposite to the sign of the point.', '$-2$ nuqtada $x + 2$ ko‘paytuvchi qisqaradi: qavsdagi ishora nuqta ishorasiga qarama-qarshi.')),
    B('flip', 1, '(x-4)/(x^2-16)', '4', t3('Квадраты внизу', 'Squares on the bottom', 'Kvadratlar pastda'), t3('Сокращение оставляет сверху единицу, а не ноль.', 'Cancelling leaves a one on the top and not a zero.', 'Qisqartirish suratda nol emas, bir qoldiradi.')),
    B('lead', 2, '(2x^2-7x+3)/(x^2-9)', '3', t3('Старший коэффициент не единица', 'The leading coefficient is not one', 'Bosh koeffitsiyent bir emas'), t3('Второй множитель начинается с $2x$: так старшие члены сойдутся.', 'The other factor starts with $2x$: this makes the leading terms agree.', 'Ikkinchi ko‘paytuvchi $2x$ dan boshlanadi: shunda bosh hadlar mos keladi.')),
    B('cube', 2, '(x^3-8)/(x^2-4)', '2', t3('Куб против квадрата', 'A cube against a square', 'Kub kvadratga qarshi'), t3('Разность кубов и разность квадратов имеют общий множитель.', 'A difference of cubes and a difference of squares share a factor.', 'Kublar ayirmasi va kvadratlar ayirmasining umumiy ko‘paytuvchisi bor.')),
    B('under', 2, '(x-9)/(sqrt(x)-3)', '9', t3('Корень внизу', 'A root on the bottom', 'Ildiz pastda'), t3('Число $x - 9$ — тоже разность квадратов: корня из $x$ и тройки.', 'The number $x - 9$ is a difference of squares too: of the root of $x$ and three.', '$x - 9$ ham kvadratlar ayirmasi: $x$ ning ildizi va uchning.')),
    B('both', 3, '(sqrt(x+7)-3)/(x^2-4)', '2', t3('Корень сверху, квадрат снизу', 'A root on the top, a square on the bottom', 'Suratda ildiz, maxrajda kvadrat'), t3('Два приёма подряд: сопряжённое сверху и разложение снизу дают один и тот же множитель.', 'Two techniques in a row: the conjugate on the top and factoring on the bottom give the same factor.', 'Ketma-ket ikki usul: suratda qo‘shma ifoda, maxrajda ajratish bir xil ko‘paytuvchini beradi.')),
  ];

  const scene = {
    title: ['Дробь и то, что от неё осталось после сокращения: один и тот же график, только с дыркой', 'The fraction and what is left of it after cancelling: the same graph, only with a hole', 'Kasr va qisqartirgandan keyin qolgani: bir xil grafik, faqat teshigi bor'],
    init: { a: 2, b: -1 }, sliders: [{ k: 'a', l: ['Точка $a$', 'Point $a$', 'Nuqta $a$'], min: -3, max: 3, step: 1, d: 0 }, { k: 'b', l: ['Второй корень $b$', 'Other root $b$', 'Ikkinchi ildiz $b$'], min: -3, max: 3, step: 1, d: 0 }],
    legend: [['b', ['после сокращения', 'after cancelling', 'qisqartirgandan keyin']], ['v', ['дырка', 'the hole', 'teshik']]],
    draw: (P, W, K) => K.C.pic({ W, xr: [-5, 5], yr: [-8, 8], fs: [{ f: (x) => x - P.b, cls: 'c-b' }], hl: [{ y: P.a - P.b, cls: 'lim', label: 'L' }], vl: [{ x: P.a, cls: 'pt', label: 'a' }], dots: [{ x: P.a, y: P.a - P.b, open: true, r: 6 }], xl: 'x', yl: 'f(x)', nf: K.nf }),
    say(P) {
      const f = tx(q2(mul([-P.a, 1], [-P.b, 1]), [-P.a, 1]));
      const [g, v] = [tx(poly([-P.b, 1])), P.a - P.b];
      const dbl = P.a === P.b ? [' Корень двойной, поэтому и предел равен нулю.', ' The root is double, so the limit is zero.', ' Ildiz ikki karrali, shuning uchun limit nolga teng.'] : ['', '', ''];
      return [`$${f} = ${g}$ всюду, кроме $x = ${P.a}$. В самой точке $\\frac00$, а соседи идут к $${P.a} - ${P.b < 0 ? '(' + P.b + ')' : P.b} = ${v}$.${dbl[0]}`, `$${f} = ${g}$ everywhere except $x = ${P.a}$. At the point itself it is $\\frac00$, and the neighbours go to $${P.a} - ${P.b < 0 ? '(' + P.b + ')' : P.b} = ${v}$.${dbl[1]}`, `$${f} = ${g}$ hamma joyda, $x = ${P.a}$ dan tashqari. Nuqtaning o‘zida $\\frac00$, qo‘shnilar esa $${P.a} - ${P.b < 0 ? '(' + P.b + ')' : P.b} = ${v}$ ga boradi.${dbl[2]}`];
    },
  };
  MC.limitPartData = { kind: 'algebra', skills, bank, scene };
})(typeof window !== 'undefined' ? window : globalThis);
