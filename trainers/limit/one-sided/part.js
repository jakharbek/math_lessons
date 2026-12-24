/* «Предел» по составляющим: две стороны и разрывы (sides) — навыки, задачи и рисунок. Формат данных — ../drill.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const { tx, poly, kx, lim, sg } = MC.limitDrill;
  const R = String.raw;
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const ev = (f, x) => MC.expr.evaluate(MC.expr.compile(f, ['x']).ast, { x });
  /** Кусочная функция: формула слева, справа и, если задано, значение в точке; own — точка принадлежит правой формуле. */
  const cases = (l, r, a, c, own) => R`f(x) = \begin{cases} ${tx(l)}, & x < ${a} \\ ${c == null ? '' : c + `, & x = ${a} \\\\ `}${tx(r)}, & x ${own ? '\\ge' : '>'} ${a} \end{cases}`;
  const line = (r, m = 4) => poly([r.nz(5), r.nz(m)]);
  const SIDE = [['слева', 'on the left', 'chapda'], ['справа', 'on the right', 'o‘ngda']];

  const skills = [
    {
      id: 'side', n: ['Выбрать формулу нужной стороны', 'Choose the formula of the right side', 'Kerakli tomon formulasini tanlash'],
      r: [R`$x \to a^-$ — подходим слева, работает формула для $x < a$. $x \to a^+$ — справа, формула для $x > a$. Значение в самой точке не участвует.`, R`$x \to a^-$ means coming from the left, the formula for $x < a$ works. $x \to a^+$ means from the right, the formula for $x > a$. The value at the point takes no part.`, R`$x \to a^-$ — chapdan yaqinlashamiz, $x < a$ uchun formula ishlaydi. $x \to a^+$ — o‘ngdan, $x > a$ uchun formula. Nuqtaning o‘zidagi qiymat qatnashmaydi.`],
      ask: ['Найдите односторонний предел.', 'Find the one-sided limit.', 'Bir tomonli limitni toping.'],
      gen(r, lv) {
        const a = r.int(-3, 3);
        const [l, q] = [line(r), lv === 1 ? line(r) : poly([r.nz(4), r.int(-2, 2), 1])];
        const right = r.f() < 0.5;
        const c = lv === 1 ? null : r.int(-6, 6);
        const f = right ? q : l;
        const v = ev(f, a);
        return { tex: cases(l, q, a, c) + R`\qquad \lim_{x \to ${a}^${right ? '+' : '-'}} f(x) = \;?`, v, steps: [[`Идём ${SIDE[+right][0]}: берём $${tx(f)}$.`, `Coming ${right ? 'from the right' : 'from the left'}: take $${tx(f)}$.`, `${right ? 'O‘ngdan' : 'Chapdan'} boramiz: $${tx(f)}$ ni olamiz.`], `$x = ${a}: \\ ${v}$`], wrongs: [[ev(right ? l : q, a), 'other']].concat(c == null ? [] : [[c, 'value']]), chk: { f, a: String(a) } };
      },
    },
    {
      id: 'sign', n: ['Знак бесконечности', 'The sign of infinity', 'Cheksizlik ishorasi'],
      r: [R`При $\frac{c}{0}$ возьмите точку чуть сбоку: например, $x = a + 0.1$ справа. Знак дроби в ней — это знак бесконечности. Чётная степень внизу знака не меняет.`, R`For $\frac{c}{0}$ take a point slightly aside: for example, $x = a + 0.1$ on the right. The sign of the fraction there is the sign of infinity. An even power on the bottom does not change the sign.`, R`$\frac{c}{0}$ da biroz chetdagi nuqtani oling: masalan, o‘ngda $x = a + 0.1$. Kasrning u yerdagi ishorasi cheksizlik ishorasidir. Maxrajdagi juft daraja ishorani o‘zgartirmaydi.`],
      ask: ['Найдите предел.', 'Find the limit.', 'Limitni toping.'],
      gen(r, lv) {
        const a = r.int(-4, 4);
        const right = r.f() < 0.5;
        const [k, m] = [lv === 1 ? r.int(1, 5) : r.nz(6), lv === 1 ? 1 : r.int(1, 3)];
        const rev = lv === 3 && r.f() < 0.5;
        const D = rev ? poly([a, -1]) : poly([-a, 1]);
        const f = `${k < 0 ? '-' : ''}${Math.abs(k)}/${m > 1 ? `(${D})^${m}` : /^\w$/.test(D) ? D : `(${D})`}`;
        const s = Math.sign(k) * ((right ? 1 : -1) * (rev ? -1 : 1)) ** m;
        const at = `${a}${right ? '+' : '-'}`;
        return { tex: lim(f, at), v: s > 0 ? 'inf' : '-inf', steps: [[`${right ? 'Справа' : 'Слева'} от точки $${tx(D)} ${(right ? 1 : -1) * (rev ? -1 : 1) > 0 ? '>' : '<'} 0$.`, `To the ${right ? 'right' : 'left'} of the point $${tx(D)} ${(right ? 1 : -1) * (rev ? -1 : 1) > 0 ? '>' : '<'} 0$.`, `Nuqtadan ${right ? 'o‘ngda' : 'chapda'} $${tx(D)} ${(right ? 1 : -1) * (rev ? -1 : 1) > 0 ? '>' : '<'} 0$.`], [`Дробь ${s > 0 ? 'положительна' : 'отрицательна'}, а по модулю растёт без границы.`, `The fraction is ${s > 0 ? 'positive' : 'negative'} and its absolute value grows without a bound.`, `Kasr ${s > 0 ? 'musbat' : 'manfiy'}, moduli esa chegarasiz o‘sadi.`]], wrongs: [[s > 0 ? '-inf' : 'inf', 'noinf'], ['none', 'noinf']], chk: { f, a: at } };
      },
    },
    {
      id: 'abs', n: ['Раскрыть модуль с одной стороны', 'Open the absolute value on one side', 'Modulni bir tomonda ochish'],
      r: [R`$|u| = u$, если $u > 0$, и $|u| = -u$, если $u < 0$. Выберите сторону, посмотрите на знак и уберите модуль до вычисления предела.`, R`$|u| = u$ if $u > 0$ and $|u| = -u$ if $u < 0$. Choose the side, look at the sign and remove the absolute value before computing the limit.`, R`$u > 0$ bo‘lsa $|u| = u$, $u < 0$ bo‘lsa $|u| = -u$. Tomonni tanlang, ishoraga qarang va limitni hisoblashdan oldin modulni olib tashlang.`],
      ask: ['Найдите односторонний предел.', 'Find the one-sided limit.', 'Bir tomonli limitni toping.'],
      gen(r, lv) {
        const a = lv === 1 ? 0 : r.nz(4);
        const right = r.f() < 0.5;
        const s = right ? 1 : -1;
        const k = r.int(1, 5);
        const u = poly([-a, 1]);
        const [f, v, g] = lv < 3 ? [`${k === 1 ? '' : k + '*'}abs(${u})/(${u})`, s * k, `${s * k}`] : [`(${poly([-a * a, 0, 1])})/abs(${u})`, s * 2 * a, tx(s > 0 ? poly([a, 1]) : `-(${poly([a, 1])})`)];
        const at = `${a}${right ? '+' : '-'}`;
        return { tex: lim(f, at), v, steps: [`$x ${right ? '>' : '<'} ${a}: \\ |${tx(u)}| = ${right ? tx(u) : `-(${tx(u)})`.replace('-(x)', '-x')}$`, [`После сокращения остаётся $${g}$.`, `After cancelling $${g}$ remains.`, `Qisqartirgandan keyin $${g}$ qoladi.`], `$${lv < 3 ? '' : `x = ${a}: \\ `}${v}$`], wrongs: [[-v, 'sign']], chk: { f, a: at } };
      },
    },
    {
      id: 'both', n: ['Решить, есть ли общий предел', 'Decide whether the common limit exists', 'Umumiy limit bormi, hal qilish'],
      r: ['Посчитайте обе стороны. Числа совпали — это и есть предел. Не совпали — предела нет, и среднее брать нельзя.', 'Compute both sides. If the numbers agree, this is the limit. If not, there is no limit, and the average may not be taken.', 'Ikkala tomonni hisoblang. Sonlar teng chiqsa — limit shu. Teng bo‘lmasa — limit yo‘q, o‘rtachasini olish mumkin emas.'],
      ask: [R`Найдите $\lim f(x)$ в точке стыка. Если его нет, напишите «нет».`, R`Find $\lim f(x)$ at the junction point. If it does not exist, type “none”.`, R`Tutashgan nuqtada $\lim f(x)$ ni toping. U bo‘lmasa, «yo‘q» deb yozing.`],
      gen(r, lv) {
        const a = r.int(-3, 3);
        const l = lv === 1 ? line(r) : poly([r.nz(4), r.int(-2, 2), 1]);
        const L = ev(l, a);
        const same = r.f() < 0.5;
        const shift = same ? 0 : r.nz(4);
        const q = r.not(() => { const m = r.nz(4); return poly([L - m * a + shift, m]); }, l);
        const Q = ev(q, a);
        const c = L + r.nz(5);
        return { tex: cases(l, q, a, lv === 1 ? null : c), v: same ? L : 'none', steps: [`$x \\to ${a}^-: \\ ${L}$`, `$x \\to ${a}^+: \\ ${Q}$`, same ? ['Стороны дали одно число.', 'The sides gave one number.', 'Tomonlar bitta son berdi.'] : ['Числа разные, общего предела нет.', 'The numbers differ, there is no common limit.', 'Sonlar har xil, umumiy limit yo‘q.']], wrongs: (same ? [['none', 'value']] : [[(L + Q) / 2, 'avg'], [L, 'other'], [Q, 'other']]).concat(lv === 1 ? [] : [[c, 'value']]), chk: { sides: [l, q], a } };
      },
    },
    {
      id: 'type', n: ['Назвать вид разрыва', 'Name the type of discontinuity', 'Uzilish turini aytish'],
      r: ['Сравните три вещи: предел слева, предел справа и значение. Все равны — функция непрерывна. Стороны равны, а значение другое — разрыв устранимый. Стороны — разные числа — скачок. Одной из сторон нет — второй род.', 'Compare three things: the left limit, the right limit and the value. All equal — the function is continuous. The sides are equal but the value differs — a removable discontinuity. The sides are different numbers — a jump. One of the sides does not exist — the second kind.', 'Uch narsani solishtiring: chap limit, o‘ng limit va qiymat. Hammasi teng — funksiya uzluksiz. Tomonlar teng, qiymat boshqa — bartaraf etiladigan uzilish. Tomonlar har xil son — sakrash. Tomonlardan biri yo‘q — ikkinchi tur.'],
      ask: ['Какая это точка?', 'What kind of point is it?', 'Bu qanday nuqta?'],
      gen(r) {
        const a = r.int(-3, 3);
        const i = r.int(0, 3);
        const l = r.f() < 0.5 ? line(r) : poly([r.nz(3), 0, 1]);
        const L = ev(l, a);
        const m = r.nz(3);
        const q = i === 3 ? `${r.int(1, 3)}/${a === 0 ? 'x' : `(${poly([-a, 1])})`}` : poly([L - m * a + (i === 2 ? r.nz(4) : 0), m]);
        const c = i === 0 ? L : i === 1 ? L + r.nz(4) : r.f() < 0.5 ? L : L + r.nz(3);
        const Q = i === 3 ? R`+\infty` : ev(q, a);
        return { type: 'pick', tex: cases(l, q, a, c), opts: [['непрерывна', 'continuous', 'uzluksiz'], ['устранимый разрыв', 'removable discontinuity', 'bartaraf etiladigan uzilish'], ['скачок', 'jump', 'sakrash'], ['разрыв второго рода', 'discontinuity of the second kind', 'ikkinchi tur uzilish']], i, steps: [`$x \\to ${a}^-: \\ ${L}, \\qquad x \\to ${a}^+: \\ ${Q}, \\qquad f(${a}) = ${c}$`], chk: { sides: [l, q], a, c, is: ['cont', 'rem', 'jump', 'second'][i] } };
      },
    },
    {
      id: 'k', n: ['Подобрать параметр без разрыва', 'Choose a parameter that removes the break', 'Uzilishsiz parametrni tanlash'],
      r: ['Непрерывность — это уравнение: предел слева равен пределу справа. Подставьте точку в обе формулы и решите уравнение относительно $k$.', 'Continuity is an equation: the left limit equals the right one. Substitute the point into both formulas and solve the equation for $k$.', 'Uzluksizlik — tenglama: chap limit o‘ng limitga teng. Nuqtani ikkala formulaga qo‘ying va tenglamani $k$ ga nisbatan yeching.'],
      ask: ['При каком $k$ функция непрерывна в точке стыка?', 'For which $k$ is the function continuous at the junction point?', 'Qaysi $k$ da funksiya tutashgan nuqtada uzluksiz?'],
      gen(r, lv) {
        const a = r.nz(3);
        const k = lv < 3 ? r.nz(5) : r.nz(9) / 2;
        const l = lv === 1 ? poly([r.nz(4), r.int(1, 3)]) : poly([r.nz(4), 0, 1]);
        const L = ev(l, a);
        const b = L - k * a;
        const kq = `k*x${b ? sg(b) : ''}`;
        return { type: 'num', tex: cases(l, kq, a, null, true), v: k, steps: [`$x \\to ${a}^-: \\ ${L}$`, `$x \\to ${a}^+: \\ ${kx(a, 'k')}${b ? ' ' + sg(b) : ''}$`, `$${kx(a, 'k')}${b ? ' ' + sg(b) : ''} = ${L} \\ \\Rightarrow\\ k = ${MC.limitDrill.fr(k)}$`], wrongs: [[-k, 'sign'], [L / a, 'dropped']], chk: { k: [l, kq], a } };
      },
    },
  ];

  const B = (key, level, l, q, c, a, title, idea) => ({ key: 'lm-side-' + key, kind: 'sides', level, sides: { l, r: q, c, a }, title, idea });
  const bank = [
    B('cont', 1, '2x+1', 'x^2', '9', '3', t3('Числа разные — и всё-таки проверьте', 'Different formulas — check anyway', 'Formulalar har xil — baribir tekshiring'), t3('Разные формулы не всегда дают разные пределы и не всегда одинаковые: решает подстановка.', 'Different formulas do not always give different limits, nor always equal ones: substitution decides.', 'Har xil formulalar doim har xil yoki doim bir xil limit bermaydi: qo‘yish hal qiladi.')),
    B('smooth', 1, 'x+2', 'x^2', '4', '2', t3('Две формулы без шва', 'Two formulas without a seam', 'Choksiz ikki formula'), t3('Если стороны и значение совпали, функция непрерывна, хотя записана двумя формулами.', 'If the sides and the value agree, the function is continuous even though it is written with two formulas.', 'Tomonlar va qiymat teng bo‘lsa, funksiya ikki formula bilan yozilgan bo‘lsa ham uzluksiz.')),
    B('relu', 2, '0', 'x', '0', '0', t3('Функция ReLU в нуле', 'The ReLU function at zero', 'Nolda ReLU funksiyasi'), t3('У ReLU есть излом, но нет разрыва: обе стороны приходят в ноль.', 'ReLU has a corner but no discontinuity: both sides come to zero.', 'ReLU da sinish bor, lekin uzilish yo‘q: ikkala tomon ham nolga keladi.')),
    B('step', 2, '-1', '1', '0', '0', t3('Знак числа', 'The sign of a number', 'Son ishorasi'), t3('Ступенька — самый простой скачок: значение посередине пределом не становится.', 'A step is the simplest jump: the value in the middle does not become the limit.', 'Zinapoya — eng oddiy sakrash: o‘rtadagi qiymat limit bo‘lib qolmaydi.')),
    B('exp', 3, 'exp(1/x)', 'x+1', '1', '0', t3('Экспонента, которая гаснет слева', 'An exponential that dies out on the left', 'Chapda so‘nadigan eksponenta'), t3('Слева показатель уходит в минус бесконечность, и экспонента становится нулём.', 'On the left the exponent goes to minus infinity, and the exponential becomes zero.', 'Chapda daraja minus cheksizlikka ketadi va eksponenta nolga aylanadi.')),
    B('k2', 3, 'k*x^2+1', '5-x', '', '2', t3('Подгоните параболу к прямой', 'Fit a parabola to a line', 'Parabolani to‘g‘ri chiziqqa moslang'), t3('Параметр внутри левой формулы ищется так же: приравняйте стороны.', 'A parameter inside the left formula is found in the same way: make the sides equal.', 'Chap formuladagi parametr ham shunday topiladi: tomonlarni tenglashtiring.')),
  ];

  const scene = {
    title: [R`Двигайте правый кусок: $f(x) = x^2$ слева и $kx + 1$ справа от точки $1$`, R`Move the right piece: $f(x) = x^2$ to the left and $kx + 1$ to the right of the point $1$`, R`O‘ng bo‘lakni suring: $1$ nuqtadan chapda $f(x) = x^2$, o‘ngda $kx + 1$`],
    init: { k: 1.5, c: 2 }, sliders: [{ k: 'k', l: ['Параметр $k$', 'Parameter $k$', 'Parametr $k$'], min: -2, max: 2, step: 0.5, d: 1 }, { k: 'c', l: ['Значение $f(1)$', 'Value $f(1)$', 'Qiymat $f(1)$'], min: -1, max: 3, step: 0.5, d: 1 }],
    legend: [['l', ['левый кусок', 'left piece', 'chap bo‘lak']], ['r', ['правый кусок', 'right piece', 'o‘ng bo‘lak']], ['pt', ['значение в точке', 'value at the point', 'nuqtadagi qiymat']]],
    draw: (P, W, K) => K.C.pic({ W, xr: [-1.5, 3], yr: [-2.2, 5], fs: [{ f: (x) => (x < 1 ? x * x : NaN), cls: 'c-l' }, { f: (x) => (x > 1 ? P.k * x + 1 : NaN), cls: 'c-r' }], vl: [{ x: 1, cls: 'pt' }], dots: [{ x: 1, y: 1, cls: 'l', open: true, r: 6 }, { x: 1, y: P.k + 1, cls: 'r', open: true, r: 6 }, { x: 1, y: P.c, cls: 'm', r: 5 }], xl: 'x', yl: 'f(x)', nf: K.nf }),
    say(P, K) {
      const [L, Q, c] = [1, P.k + 1, P.c].map((v) => K.tex(v, 1));
      const w = P.k ? (['Разные числа — скачок. Никакое значение в точке его не закроет.', 'The numbers differ: a jump. No value at the point can close it.', 'Sonlar har xil — sakrash. Nuqtadagi hech qanday qiymat uni yopmaydi.']) : P.c === 1 ? ['Всё совпало: функция непрерывна.', 'Everything agrees: the function is continuous.', 'Hammasi teng: funksiya uzluksiz.'] : ['Стороны сошлись, а точка стоит отдельно: разрыв устранимый, достаточно передвинуть её.', 'The sides meet, but the point stands apart: the discontinuity is removable, moving the point is enough.', 'Tomonlar uchrashdi, nuqta esa alohida: uzilish bartaraf etiladi, nuqtani surish kifoya.'];
      return [`Слева $${L}$, справа $${Q}$, в точке $${c}$. ${w[0]}`, `Left $${L}$, right $${Q}$, at the point $${c}$. ${w[1]}`, `Chapda $${L}$, o‘ngda $${Q}$, nuqtada $${c}$. ${w[2]}`];
    },
  };
  MC.limitPartData = { kind: 'sides', skills, bank, scene };
})(typeof window !== 'undefined' ? window : globalThis);
