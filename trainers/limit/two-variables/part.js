/* «Предел» по составляющим: две переменные и пути (path) — навыки, задачи и рисунок. Формат данных — ../drill.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const { tx, fr } = MC.limitDrill;
  const R = String.raw;
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const TO0 = (f) => R`\lim_{(x, y) \to (0, 0)} ` + tx(f);
  const co = (k, s) => (k === 1 ? s : k === -1 ? '-' + s : k + s);
  /** Подставить путь x = X(t), y = Y(t) текстом. */
  const along = (f, x, y) => f.replace(/\*?x/g, (s) => `*(${x})`).replace(/\*?y/g, () => `*(${y})`).replace(/(^|[(+-])\*/g, '$1');

  const skills = [
    {
      id: 'axis', n: ['Подойти по оси', 'Come along an axis', 'O‘q bo‘ylab yaqinlashish'],
      r: [R`На оси $x$ везде $y = 0$, на оси $y$ — $x = 0$. Подставьте ноль и сократите: получится обычный предел одной переменной.`, R`On the $x$ axis $y = 0$ everywhere, on the $y$ axis $x = 0$. Substitute the zero and cancel: an ordinary limit in one variable remains.`, R`$x$ o‘qida hamma joyda $y = 0$, $y$ o‘qida — $x = 0$. Nolni qo‘ying va qisqartiring: oddiy bir o‘zgaruvchili limit qoladi.`],
      ask: ['Найдите предел вдоль указанной оси.', 'Find the limit along the given axis.', 'Ko‘rsatilgan o‘q bo‘ylab limitni toping.'],
      gen(r, lv) {
        const [a, b, c, d, m] = [r.nz(6), r.nz(6), r.int(1, 5), r.int(1, 5), lv === 1 ? 0 : r.nz(5)];
        const X = r.f() < 0.5;
        const f = `(${co(a, 'x^2')}${m ? (m < 0 ? '-' : '+') + co(Math.abs(m), 'x*y') : ''}${b < 0 ? '-' : '+'}${co(Math.abs(b), 'y^2')})/(${co(c, 'x^2')}+${co(d, 'y^2')})`;
        const v = X ? a / c : b / d;
        const g = X ? along(f, 't', '0') : along(f, '0', 't');
        return { tex: TO0(f) + (X ? R`,\quad y = 0` : R`,\quad x = 0`), v, steps: [X ? `$y = 0: \\ \\dfrac{${co(a, 'x^2')}}{${co(c, 'x^2')}} = ${fr(v)}$` : `$x = 0: \\ \\dfrac{${co(b, 'y^2')}}{${co(d, 'y^2')}} = ${fr(v)}$`], wrongs: [[X ? b / d : a / c, 'path'], [0, 'zero']], chk: { f: g, a: '0', v: 't' } };
      },
    },
    {
      id: 'line', n: [R`Прямая $y = kx$`, R`The line $y = kx$`, R`$y = kx$ to‘g‘ri chiziq`],
      r: [R`Подставьте $y = kx$ и вынесите $x^2$ сверху и снизу. Если в ответе осталось $k$, разные прямые дают разные числа.`, R`Substitute $y = kx$ and take $x^2$ out on the top and on the bottom. If $k$ remains in the answer, different lines give different numbers.`, R`$y = kx$ ni qo‘ying, surat va maxrajdan $x^2$ ni qavsdan chiqaring. Javobda $k$ qolsa, har xil chiziqlar har xil son beradi.`],
      ask: ['Найдите предел вдоль этой прямой.', 'Find the limit along this line.', 'Shu to‘g‘ri chiziq bo‘ylab limitni toping.'],
      gen(r, lv) {
        const [a, c, d] = [r.nz(5), lv === 1 ? 1 : r.int(1, 4), lv === 1 ? 1 : r.int(1, 4)];
        const k = lv === 1 ? r.pick([1, -1, 2]) : r.nz(3);
        const e = lv === 3 ? r.nz(3) : 0;
        const f = `(${co(a, 'x*y')}${e ? (e < 0 ? '-' : '+') + co(Math.abs(e), 'y^2') : ''})/(${co(c, 'x^2')}+${co(d, 'y^2')})`;
        const v = (a * k + e * k * k) / (c + d * k * k);
        return { tex: TO0(f) + R`,\quad y = ${co(k, 'x')}`, v, steps: [`$\\dfrac{${e ? `(${a * k} ${e < 0 ? '-' : '+'} ${Math.abs(e * k * k)})\\,x^2` : tx(co(a * k, 'x^2'))}}{(${c} + ${d * k * k})\\,x^2} = ${fr(v)}$`], wrongs: [[a / (c + d), 'path'], [0, 'zero']], chk: { f: along(f, 't', `${k}*t`), a: '0', v: 't' } };
      },
    },
    {
      id: 'para', n: [R`Парабола $y = kx^2$`, R`The parabola $y = kx^2$`, R`$y = kx^2$ parabola`],
      r: [R`Если внизу $x^4 + y^2$, прямые обманывают: все они дают ноль. Кривая $y = kx^2$ уравнивает степени: и $x^4$, и $y^2$ становятся порядка $x^4$.`, R`If the bottom is $x^4 + y^2$, lines deceive: they all give zero. The curve $y = kx^2$ makes the powers equal: both $x^4$ and $y^2$ become of the order $x^4$.`, R`Maxrajda $x^4 + y^2$ bo‘lsa, to‘g‘ri chiziqlar aldaydi: ularning hammasi nol beradi. $y = kx^2$ egri chiziq darajalarni tenglashtiradi: $x^4$ ham, $y^2$ ham $x^4$ tartibli bo‘ladi.`],
      ask: ['Найдите предел вдоль этой кривой.', 'Find the limit along this curve.', 'Shu egri chiziq bo‘ylab limitni toping.'],
      gen(r, lv) {
        const [a, c, k] = [r.nz(6), lv === 1 ? 1 : r.int(1, 4), lv === 1 ? r.pick([1, 2, -1]) : r.nz(3)];
        const line = lv > 1 && r.f() < 0.3;
        const f = `${co(a, 'x^2*y')}/(${co(c, 'x^4')}+y^2)`.replace(/^(-?\d*)x/, '$1x');
        const v = line ? 0 : (a * k) / (c + k * k);
        return { tex: TO0(f) + R`,\quad y = ${co(k, line ? 'x' : 'x^2')}`, v, steps: line ? [`$\\dfrac{${co(a * k, 'x^3')}}{${co(c, 'x^4')} + ${co(k * k, 'x^2')}} = \\dfrac{${co(a * k, 'x')}}{${co(c, 'x^2')} + ${k * k}} \\to 0$`] : [`$\\dfrac{${co(a * k, 'x^4')}}{(${c} + ${k * k})\\,x^4} = ${fr(v)}$`], wrongs: line ? [[(a * k) / (c + k * k), 'path']] : [[0, 'zero']], chk: { f: along(f, 't', line ? `${k}*t` : `${k}*t^2`), a: '0', v: 't' } };
      },
    },
    {
      id: 'dec', n: ['Сделать вывод', 'Draw the conclusion', 'Xulosa chiqarish'],
      r: ['Два пути с разными пределами доказывают, что общего предела нет. Одинаковые числа на нескольких путях ничего не доказывают: путей бесконечно много, и нужна оценка сверху.', 'Two paths with different limits prove that there is no common limit. Equal numbers along several paths prove nothing: there are infinitely many paths, and an upper bound is needed.', 'Limitlari har xil ikki yo‘l umumiy limit yo‘qligini isbotlaydi. Bir nechta yo‘lda bir xil son hech narsani isbotlamaydi: yo‘llar cheksiz ko‘p, yuqoridan baho kerak.'],
      ask: ['Что можно утверждать про общий предел?', 'What can be said about the common limit?', 'Umumiy limit haqida nima deyish mumkin?'],
      gen(r) {
        const same = r.f() < 0.45;
        const paths = r.shuffle(['y = 0', 'x = 0', 'y = x', 'y = -x', 'y = 2x', 'y = x^2']).slice(0, r.int(2, 3));
        const v = r.int(-4, 4);
        const vals = paths.map(() => v);
        if (!same) vals[r.int(0, vals.length - 1)] = v + r.nz(4);
        return { type: 'pick', table: [[R`\text{path}`].concat(paths), [R`\lim`].concat(vals)].map((row, i) => (i ? row : ['(x, y)'].concat(paths))), opts: [['предела нет', 'there is no limit', 'limit yo‘q'], [`предел равен $${v}$`, `the limit equals $${v}$`, `limit $${v}$ ga teng`], ['пока ничего: нужна оценка', 'nothing yet: a bound is needed', 'hozircha hech narsa: baho kerak']], i: same ? 2 : 0, steps: [same ? [`Все пути дали $${v}$. Это кандидат на предел, но не доказательство.`, `All the paths gave $${v}$. This is a candidate for the limit but not a proof.`, `Barcha yo‘llar $${v}$ berdi. Bu limitga nomzod, lekin isbot emas.`] : ['Есть два пути с разными числами. Этого достаточно.', 'There are two paths with different numbers. This is enough.', 'Har xil sonli ikki yo‘l bor. Shu yetarli.']], chk: { ok: () => new Set(vals).size === (same ? 1 : 2) } };
      },
    },
    {
      id: 'polar', n: [R`Оценка через $r$`, R`A bound in terms of $r$`, R`$r$ orqali baho`],
      r: [R`Замена $x = r\cos\varphi$, $y = r\sin\varphi$: внизу $x^2 + y^2 = r^2$. Если после сокращения остаётся $r$ в положительной степени, предел — ноль. Если степень нулевая, ответ зависит от угла, и предела нет.`, R`Substitute $x = r\cos\varphi$, $y = r\sin\varphi$: the bottom is $x^2 + y^2 = r^2$. If a positive power of $r$ remains after cancelling, the limit is zero. If the power is zero, the answer depends on the angle, and there is no limit.`, R`$x = r\cos\varphi$, $y = r\sin\varphi$ almashtirish: maxrajda $x^2 + y^2 = r^2$. Qisqartirgandan keyin $r$ ning musbat darajasi qolsa, limit — nol. Daraja nol bo‘lsa, javob burchakka bog‘liq va limit yo‘q.`],
      ask: ['Найдите предел или напишите «нет».', 'Find the limit or type “none”.', 'Limitni toping yoki «yo‘q» deb yozing.'],
      gen(r, lv) {
        const s = lv === 3 ? 2 : 1;
        const n = r.f() < 0.4 ? 2 * s : 2 * s + r.int(1, 2);
        const i = r.int(1, n - 1);
        const a = r.nz(6);
        const pw = (v, k) => (k === 1 ? v : `${v}^${k}`);
        const f = `${co(a, `${pw('x', i)}*${pw('y', n - i)}`)}/${s === 1 ? '(x^2+y^2)' : '(x^2+y^2)^2'}`;
        const e = n - 2 * s;
        return { tex: TO0(f), v: e ? 0 : 'none', steps: [`$\\dfrac{${co(a, `r^{${n}}`)}\\,${i === 1 ? '\\cos\\varphi' : `\\cos^{${i}}\\varphi`}\\,${n - i === 1 ? '\\sin\\varphi' : `\\sin^{${n - i}}\\varphi`}}{r^{${2 * s}}} = ${co(a, '')}${e ? (e === 1 ? 'r\\,' : `r^{${e}}\\,`) : ''}${i === 1 ? '\\cos\\varphi' : `\\cos^{${i}}\\varphi`}\\,${n - i === 1 ? '\\sin\\varphi' : `\\sin^{${n - i}}\\varphi`}$`, e ? [`По модулю не больше $${Math.abs(a) === 1 ? '' : Math.abs(a)}${e === 1 ? 'r' : `r^{${e}}`} \\to 0$ при любом угле.`, `Its absolute value is at most $${Math.abs(a) === 1 ? '' : Math.abs(a)}${e === 1 ? 'r' : `r^{${e}}`} \\to 0$ for any angle.`, `Moduli istalgan burchakda $${Math.abs(a) === 1 ? '' : Math.abs(a)}${e === 1 ? 'r' : `r^{${e}}`} \\to 0$ dan katta emas.`] : ['$r$ сократился: число зависит от угла, предела нет.', '$r$ is cancelled: the number depends on the angle, there is no limit.', '$r$ qisqardi: son burchakka bog‘liq, limit yo‘q.']], wrongs: e ? [['none', 'bound']] : [[0, 'path']], chk: { ok: () => { const c = MC.expr.compile(f, ['x', 'y']); const g = (t, q) => c.eval({ x: q * Math.cos(t), y: q * Math.sin(t) }); return e ? [0.4, 1.1, 2.5].every((t) => Math.abs(g(t, 1e-4)) <= Math.abs(a) * 1e-4 + 1e-12) : Math.abs(g(0.7, 1e-4) - g(0, 1e-4)) > 1e-3; } } };
      },
    },
  ];

  const B = (key, level, f, paths, title, idea) => ({ key: 'lm-path-' + key, kind: 'path', level, path: { f, paths }, title, idea });
  const bank = [
    B('axes', 1, '(x^2-y^2)/(x^2+y^2)', ['t; 0', '0; t'], t3('Две оси — два ответа', 'Two axes, two answers', 'Ikki o‘q — ikki javob'), t3('Начинайте с осей: это самая дешёвая проверка, и часто её хватает.', 'Start with the axes: this is the cheapest check, and it is often enough.', 'O‘qlardan boshlang: bu eng arzon tekshiruv va ko‘pincha u yetadi.')),
    B('smooth', 1, 'x*y+3', ['t; 0', 't; t'], t3('Функция без подвоха', 'A function without a catch', 'Hiylasiz funksiya'), t3('У непрерывной функции все пути ведут к её значению.', 'For a continuous function all paths lead to its value.', 'Uzluksiz funksiyada barcha yo‘llar uning qiymatiga olib boradi.')),
    B('slope', 2, '3x*y/(x^2+2y^2)', ['t; 0', 't; t', 't; -t'], t3('Ответ зависит от наклона', 'The answer depends on the slope', 'Javob qiyalikka bog‘liq'), t3('На каждой прямой своё число, поэтому поверхность в нуле похожа на винтовую лестницу.', 'Every line has its own number, so the surface near zero looks like a spiral staircase.', 'Har bir chiziqda o‘z soni bor, shuning uchun sirt nol yaqinida aylanma zinaga o‘xshaydi.')),
    B('cubes', 2, '(x^3+y^3)/(x^2+y^2)', ['t; 0', 't; t', 't; 2t'], t3('Кубы над квадратами', 'Cubes over squares', 'Kvadratlar ustida kublar'), t3('Сверху степень выше, поэтому остаётся множитель $r$, и он гасит всё.', 'The power on the top is higher, so a factor $r$ remains and dampens everything.', 'Suratda daraja yuqori, shuning uchun $r$ ko‘paytuvchi qoladi va hammasini so‘ndiradi.')),
    B('hidden', 3, '2x*y^2/(x^2+y^4)', ['t; 0', 't; t', 't^2; t'], t3('Кривая, которая всё меняет', 'A curve that changes everything', 'Hammasini o‘zgartiradigan egri chiziq'), t3('Прямые дают ноль, а парабола $x = y^2$ — единицу.', 'Lines give zero, but the parabola $x = y^2$ gives one.', 'To‘g‘ri chiziqlar nol beradi, $x = y^2$ parabola esa bir.')),
    B('fourth', 3, 'x^2*y^2/(x^2+y^2)', ['t; 0', 't; t', 't; t^2'], t3('Запас в две степени', 'A margin of two powers', 'Ikki darajalik zaxira'), t3('Оценка $x^2 \\le x^2 + y^2$ даёт $|f| \\le y^2$ — и предел доказан сразу для всех путей.', 'The bound $x^2 \\le x^2 + y^2$ gives $|f| \\le y^2$, and the limit is proved for all paths at once.', '$x^2 \\le x^2 + y^2$ bahosi $|f| \\le y^2$ ni beradi — va limit barcha yo‘llar uchun birdan isbotlanadi.')),
  ];

  const FN = { a: { F: (x, y) => (x * y) / (x * x + y * y), t: R`\frac{xy}{x^2+y^2}`, g: (c, s) => c * s, r0: true }, b: { F: (x, y) => (x * x * y) / (x * x + y * y), t: R`\frac{x^2y}{x^2+y^2}` }, c: { F: (x, y) => (x * x - y * y) / (x * x + y * y), t: R`\frac{x^2-y^2}{x^2+y^2}`, r0: true } };
  const scene = {
    title: ['Вид сверху: подойдите к нулю под разными углами', 'A view from above: come to zero at different angles', 'Yuqoridan ko‘rinish: nolga har xil burchaklarda yaqinlashing'],
    init: { g: 'a', f: 45, r: 0 }, segs: [{ k: 'g', l: ['Функция', 'Function', 'Funksiya'], opts: Object.entries(FN).map(([k, q]) => [k, `$${q.t}$`]) }],
    sliders: [{ k: 'f', l: [R`Угол $\varphi$, градусы`, R`Angle $\varphi$, degrees`, R`Burchak $\varphi$, gradus`], min: 0, max: 180, step: 5, d: 0 }, { k: 'r', l: ['Расстояние $r$', 'Distance $r$', 'Masofa $r$'], min: -3, max: 0, step: 0.1, map: (v) => 10 ** v, d: 3 }],
    legend: [],
    draw(P, W, K) { const f = (P.f * Math.PI) / 180; return MC.limitViews.mapSvg({ W: Math.min(W, 420), F: FN[P.g].F, ps: [(t) => [t * Math.cos(f), t * Math.sin(f)]], t: 10 ** P.r, nf: K.nf }); },
    say(P, K) {
      const q = FN[P.g];
      const f = (P.f * Math.PI) / 180;
      const r = 10 ** P.r;
      const v = K.tex(q.F(r * Math.cos(f), r * Math.sin(f)), 4);
      const R0 = `$r = ${K.tex(r, 3)}$, $\\varphi = ${P.f}^\\circ$: $f = ${v}$`;
      return q.r0 ? [`${R0}. Расстояние ничего не меняет, а угол меняет: на каждом луче своё число, общего предела нет.`, `${R0}. The distance changes nothing, but the angle does: every ray has its own number, there is no common limit.`, `${R0}. Masofa hech narsani o‘zgartirmaydi, burchak esa o‘zgartiradi: har bir nurda o‘z soni, umumiy limit yo‘q.`] : [`${R0}. Угол меняет значение, но оно не больше $r$ по модулю и гаснет на любом луче: предел равен $0$.`, `${R0}. The angle changes the value, but its absolute value is at most $r$ and dies out along any ray: the limit is $0$.`, `${R0}. Burchak qiymatni o‘zgartiradi, lekin u moduli bo‘yicha $r$ dan katta emas va istalgan nurda so‘nadi: limit $0$ ga teng.`];
    },
  };
  MC.limitPartData = { kind: 'path', skills, bank, scene };
})(typeof window !== 'undefined' ? window : globalThis);
