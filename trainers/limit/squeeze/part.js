/* «Предел» по составляющим: зажатая функция (squeeze) — навыки, задачи и рисунок. Формат данных — ../drill.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const { tx, poly, lim } = MC.limitDrill;
  const R = String.raw;
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const LIMQ = ['Найдите предел.', 'Find the limit.', 'Limitni toping.'];
  const pw = (k, n) => `${k === 1 ? '' : k === -1 ? '-' : k}${n === 1 ? 'x' : 'x^' + n}`;

  const skills = [
    {
      id: 'range', n: ['Границы ограниченной части', 'The bounds of the bounded part', 'Chegaralangan qism chegaralari'],
      r: [R`$-1 \le \sin u \le 1$ и $-1 \le \cos u \le 1$ при любом $u$, каким бы диким оно ни было. Квадраты лежат от $0$ до $1$. Множитель и слагаемое снаружи переносят границы.`, R`$-1 \le \sin u \le 1$ and $-1 \le \cos u \le 1$ for any $u$, however wild it is. The squares lie between $0$ and $1$. An outside factor and term move the bounds.`, R`$u$ qanchalik murakkab bo‘lmasin, $-1 \le \sin u \le 1$ va $-1 \le \cos u \le 1$. Kvadratlar $0$ dan $1$ gacha. Tashqaridagi ko‘paytuvchi va qo‘shiluvchi chegaralarni suradi.`],
      ask: ['Найдите указанную границу.', 'Find the bound asked for.', 'So‘ralgan chegarani toping.'],
      gen(r, lv) {
        const [k, c] = [lv === 1 ? r.int(1, 5) : r.nz(6), r.int(-5, 6)];
        const fn = r.pick(['sin', 'cos']);
        const sq = lv === 3 && r.f() < 0.6;
        const u = r.pick(['1/x', '1/x^2', '5x', 'x^2']);
        const g = `${fn}(${u})${sq ? '^2' : ''}`;
        const ks = Math.abs(k) === 1 ? '' : Math.abs(k) + '*';
        const s = c ? `${c}${k < 0 ? '-' : '+'}${ks}${g}` : `${k < 0 ? '-' : ''}${ks}${g}`;
        const ends = [c + k * (sq ? 0 : -1), c + k].sort((a, b) => a - b);
        const hi = r.f() < 0.5;
        const v = ends[+hi];
        return { type: 'num', ask: hi ? ['Найдите наибольшее значение выражения.', 'Find the greatest value of the expression.', 'Ifodaning eng katta qiymatini toping.'] : ['Найдите наименьшее значение выражения.', 'Find the least value of the expression.', 'Ifodaning eng kichik qiymatini toping.'], tex: tx(s), v, steps: [`$${sq ? 0 : -1} \\le ${tx(g)} \\le 1$`, `$${ends[0]} \\le ${tx(s)} \\le ${ends[1]}$`], wrongs: [[ends[+!hi], 'edge2']].concat(sq ? [[c - Math.abs(k), 'sq0'], [c + Math.abs(k), 'sq0']] : []).filter(([w]) => w !== v), chk: { ok: () => { const e = MC.expr.compile(s, ['x']); let [m, M] = [Infinity, -Infinity]; for (let i = 1; i < 40000; i++) { const y = e.eval({ x: 0.05 + i * 1e-4 }); m = Math.min(m, y); M = Math.max(M, y); } return Math.abs((hi ? M : m) - v) < 0.01; } } };
      },
    },
    {
      id: 'bound', n: ['Записать оценку', 'Write the bound', 'Bahoni yozish'],
      r: [R`Замените ограниченную часть её наибольшим модулем: $|m(x) \cdot g(x)| \le C\,|m(x)|$. Осталось посмотреть, гаснет ли $m(x)$.`, R`Replace the bounded part with the greatest value of its absolute value: $|m(x) \cdot g(x)| \le C\,|m(x)|$. It remains to see whether $m(x)$ dies out.`, R`Chegaralangan qismni modulining eng katta qiymatiga almashtiring: $|m(x) \cdot g(x)| \le C\,|m(x)|$. $m(x)$ so‘nadimi, shunga qarash qoldi.`],
      ask: [R`Запишите самую точную оценку сверху для модуля при $x > 0$.`, R`Write the sharpest upper bound of the absolute value for $x > 0$.`, R`$x > 0$ da modul uchun eng aniq yuqori bahoni yozing.`],
      gen(r, lv) {
        const [k, n] = [lv === 1 ? r.int(1, 5) : r.nz(6), r.int(1, 3)];
        const g = r.pick(['sin(1/x)', 'cos(1/x)', 'sin(1/x^2)', 'cos(3/x)']);
        const inf = lv > 1 && r.f() < 0.4;
        const c = lv === 3 ? r.int(1, 4) : 0;
        const m = inf ? `${Math.abs(k)}/${n === 1 ? 'x' : 'x^' + n}` : pw(k, n);
        const G = inf ? g.replace('1/x^2', 'x^2').replace('1/x', 'x').replace('3/x', '3x') : g;
        const s = c ? `${m}*(${c}+${G})` : inf ? `${m}*${G}` : `${m}*${G}`;
        const C = Math.abs(k) * (c + 1);
        const src = inf ? `${C}/${n === 1 ? 'x' : 'x^' + n}` : pw(C, n);
        return { type: 'expr', tex: `\\left|${tx(s)}\\right| \\le \\;?`, src, steps: [c ? `$\\left|${c} + ${tx(G)}\\right| \\le ${c + 1}$` : `$\\left|${tx(G)}\\right| \\le 1$`, `$\\left|${tx(s)}\\right| \\le ${tx(src)}$`], wrongs: [[inf ? `1/${n === 1 ? 'x' : 'x^' + n}` : pw(1, n), 'coef']].concat(c ? [[inf ? `${Math.abs(k) * c}/${n === 1 ? 'x' : 'x^' + n}` : pw(Math.abs(k) * c, n), 'dropped']] : []).filter(([w]) => w !== src), chk: { ok: () => { const e = MC.expr.compile(s, ['x']); const b = MC.expr.compile(src, ['x']); let M = 0; for (let i = 1; i < 60000; i++) { const x = inf ? 1 + i * 1e-3 : i * 3e-5 + 0.02; M = Math.max(M, Math.abs(e.eval({ x })) / b.eval({ x })); } return M <= 1 + 1e-9 && M > 0.98; } } };
      },
    },
    {
      id: 'zero', n: ['Зажать у нуля', 'Squeeze near zero', 'Nol yaqinida qisish'],
      r: [R`$-C|m| \le m \cdot g \le C|m|$. Если $m(x) \to 0$, обе границы идут к нулю и тянут функцию за собой. Постоянное слагаемое просто сдвигает ответ.`, R`$-C|m| \le m \cdot g \le C|m|$. If $m(x) \to 0$, both bounds go to zero and pull the function along. A constant term just shifts the answer.`, R`$-C|m| \le m \cdot g \le C|m|$. $m(x) \to 0$ bo‘lsa, ikkala chegara nolga boradi va funksiyani ergashtiradi. O‘zgarmas had javobni shunchaki suradi.`],
      ask: LIMQ,
      gen(r, lv) {
        const [k, n, c] = [r.nz(6), r.int(1, 3), lv === 1 ? 0 : r.nz(7)];
        const g = r.pick(['sin(1/x)', 'cos(1/x)', 'sin(2/x)', 'cos(1/x^2)', 'sin(1/x)^2']);
        const f = `${c ? c + (k < 0 ? '-' : '+') : k < 0 ? '-' : ''}${pw(Math.abs(k), n)}*${g}`;
        const C = `${Math.abs(k) === 1 ? '' : Math.abs(k)}${n === 1 ? '|x|' : n === 3 ? '|x|^3' : 'x^2'}`;
        return { tex: lim(f, '0'), v: c, steps: [`$\\left|${tx(pw(k, n) + '*' + g)}\\right| \\le ${C} \\to 0$`].concat(c ? [`$${c} + 0 = ${c}$`] : ['$0$']), wrongs: [['none', 'damped'], [c + k, 'dropped']], chk: { ok: () => { const e = MC.expr.compile(f, ['x']); return [1e-5, -3e-6, 7e-7].every((x) => Math.abs(e.eval({ x }) - c) < 1e-4); } } };
      },
    },
    {
      id: 'inf', n: ['Зажать на бесконечности', 'Squeeze at infinity', 'Cheksizlikda qisish'],
      r: [R`Синус и косинус на бесконечности колеблются вечно, но деление на растущую степень гасит колебания: $\left|\frac{\sin x}{x}\right| \le \frac{1}{|x|} \to 0$. Рядом с $x$ ограниченное слагаемое незаметно.`, R`At infinity the sine and the cosine oscillate forever, but dividing by a growing power dampens the oscillations: $\left|\frac{\sin x}{x}\right| \le \frac{1}{|x|} \to 0$. Next to $x$ a bounded term is negligible.`, R`Cheksizlikda sinus va kosinus abadiy tebranadi, lekin o‘suvchi darajaga bo‘lish tebranishni so‘ndiradi: $\left|\frac{\sin x}{x}\right| \le \frac{1}{|x|} \to 0$. $x$ yonida chegaralangan had sezilmaydi.`],
      ask: LIMQ,
      gen(r, lv) {
        const [a, b, k] = [r.nz(6), r.int(1, 5), r.int(1, 5)];
        const g = r.pick(['sin(x)', 'cos(x)', 'sin(3x)', 'cos(x^2)']);
        if (lv === 1 || r.f() < 0.4) {
          const n = r.int(1, 2);
          const f = `${k === 1 ? '' : k + '*'}${g}/${n === 1 ? 'x' : 'x^2'}`;
          return { tex: lim(f, 'inf'), v: 0, steps: [`$\\left|${tx(f)}\\right| \\le ${tx(`${k}/${n === 1 ? 'x' : 'x^2'}`)} \\to 0$`], wrongs: [['none', 'damped'], [k, 'one']], chk: { ok: () => Math.abs(MC.expr.compile(f, ['x']).eval({ x: 1e7 })) < 1e-5 } };
        }
        const f = `(${poly([0, a])}+${k === 1 ? '' : k + '*'}${g})/(${poly([r.nz(6), b])})`;
        return { tex: lim(f, 'inf'), v: a / b, steps: [`$\\dfrac{${tx(poly([0, a]))} + ${k === 1 ? '' : k}${tx(g)}}{x} = ${a} + ${tx(`${k === 1 ? '' : k + '*'}${g}/x`)} \\to ${a}$`, [`Низ, делённый на $x$, идёт к $${b}$.`, `The bottom divided by $x$ tends to $${b}$.`, `Maxrajning $x$ ga nisbati $${b}$ ga intiladi.`]], wrongs: [['none', 'damped'], [(a + k) / b, 'damped']], chk: { ok: () => Math.abs(MC.expr.compile(f, ['x']).eval({ x: 1e7 }) - a / b) < 1e-5 } };
      },
    },
    {
      id: 'ok', n: ['Сработает ли зажим', 'Will the squeeze work', 'Qisish ishlaydimi'],
      r: [R`Зажим работает, если границы идут к одному числу. Множитель гаснет — предел есть. Множитель идёт к числу, не равному нулю, — колебания остаются, предела нет.`, R`The squeeze works if the bounds go to one number. If the factor dies out, the limit exists. If the factor goes to a non-zero number, the oscillations remain, and there is no limit.`, R`Chegaralar bitta songa borsa, qisish ishlaydi. Ko‘paytuvchi so‘nsa — limit bor. Ko‘paytuvchi noldan farqli songa borsa — tebranish qoladi, limit yo‘q.`],
      ask: ['Что происходит с пределом?', 'What happens to the limit?', 'Limit bilan nima bo‘ladi?'],
      gen(r) {
        const [k, m] = [r.int(1, 5), r.int(1, 5)];
        const good = r.f() < 0.5;
        const g = r.pick(['sin(1/x)', 'cos(1/x)', 'sin(1/x^2)']);
        const [f, at] = r.f() < 0.65 ? [good ? r.pick([`${pw(k, r.int(1, 3))}*${g}`, `sin(${pw(k, 1)})*${g}`, `(exp(x)-1)*${g}`]) : r.pick([`(${poly([k, m])})*${g}`, `cos(${pw(k, 1)})*${g}`, `exp(x)*${g}`]), '0'] : [good ? r.pick([`cos(x)/${pw(k, 1).replace(/^(\d.*)$/, '($1)')}`, `exp(-x)*sin(${pw(k, 1)})`]) : r.pick([`(${poly([k, m])})/(${poly([1, m])})*sin(x)`, `(1+1/x)*cos(${pw(k, 1)})`]), 'inf'];
        return { type: 'pick', tex: lim(f, at), opts: [['предел — ноль: множитель гаснет', 'the limit is zero: the factor dies out', 'limit nol: ko‘paytuvchi so‘nadi'], ['предела нет: колебания остаются', 'there is no limit: the oscillations remain', 'limit yo‘q: tebranish qoladi']], i: good ? 0 : 1, steps: [good ? ['Множитель рядом с колебанием идёт к нулю, обе границы — тоже.', 'The factor next to the oscillation goes to zero, and so do both bounds.', 'Tebranish yonidagi ko‘paytuvchi nolga boradi, ikkala chegara ham.'] : ['Множитель идёт к числу, не равному нулю: размах колебаний не исчезает.', 'The factor goes to a non-zero number: the swing of the oscillations does not vanish.', 'Ko‘paytuvchi noldan farqli songa boradi: tebranish kengligi yo‘qolmaydi.']], chk: { ok: () => { const e = MC.expr.compile(f, ['x']); let M = 0; for (let i = 0; i < 400; i++) M = Math.max(M, Math.abs(e.eval({ x: at === '0' ? 1e-5 + i * 1.7e-7 : 600 + i * 0.13 }))); return good ? M < 0.01 : M > 0.8; } } };
      },
    },
  ];

  const B = (key, level, m, g, lo, hi, a, title, idea) => ({ key: 'lm-sq-' + key, kind: 'squeeze', level, squeeze: { m, g, lo, hi, a }, title, idea });
  const bank = [
    B('first', 1, 'x', 'sin(1/x)', -1, 1, '0', t3('Колебания в воронке', 'Oscillations in a funnel', 'Voronkadagi tebranishlar'), t3('Прямые $y = x$ и $y = -x$ сходятся в нуле, и графику между ними деваться некуда.', 'The lines $y = x$ and $y = -x$ meet at zero, and the graph between them has nowhere to go.', '$y = x$ va $y = -x$ chiziqlar nolda uchrashadi, oradagi grafik boshqa joyga bora olmaydi.')),
    B('decay', 1, 'exp(-x)', 'sin(x)', -1, 1, 'inf', t3('Затухающая волна', 'A fading wave', 'So‘nuvchi to‘lqin'), t3('Экспонента гасит волну быстрее любой степени.', 'The exponential dampens the wave faster than any power.', 'Eksponenta to‘lqinni har qanday darajadan tez so‘ndiradi.')),
    B('square', 2, '1/x^2', 'cos(x)', -1, 1, 'inf', t3('Косинус над квадратом', 'The cosine over a square', 'Kvadrat ustidagi kosinus'), t3('Косинус не успокаивается никогда, но частное успокаивается.', 'The cosine never settles down, but the quotient does.', 'Kosinus hech qachon tinchlanmaydi, bo‘linma esa tinchlanadi.')),
    B('shift', 2, 'x^2', '2+cos(1/x)', 1, 3, '0', t3('Границы не симметричны', 'The bounds are not symmetric', 'Chegaralar simmetrik emas'), t3('Зажим не требует симметрии: хватает любых двух границ с одним пределом.', 'The squeeze does not need symmetry: any two bounds with one limit are enough.', 'Qisishga simmetriya kerak emas: limiti bir xil istalgan ikki chegara yetarli.')),
    B('sinsq', 3, '2x^2', 'sin(1/x)^2', 0, 1, '0', t3('Квадрат синуса', 'The square of the sine', 'Sinus kvadrati'), t3('Квадрат не бывает отрицательным, поэтому нижняя граница — ноль.', 'A square is never negative, so the lower bound is zero.', 'Kvadrat manfiy bo‘lmaydi, shuning uchun quyi chegara — nol.')),
    B('lnx', 3, '1/x', '3+2*sin(x)', 1, 5, 'inf', t3('Колебание со сдвигом', 'A shifted oscillation', 'Surilgan tebranish'), t3('Сначала найдите границы скобки, потом делите на $x$.', 'Find the bounds of the bracket first and then divide by $x$.', 'Avval qavs chegaralarini toping, keyin $x$ ga bo‘ling.')),
  ];

  const FN = { a: { f: (x) => x * Math.sin(1 / x), b: (x) => Math.abs(x), t: R`x \sin\frac1x`, ok: true }, b: { f: (x) => x * x * Math.cos(1 / x), b: (x) => x * x, t: R`x^2 \cos\frac1x`, ok: true }, c: { f: (x) => Math.sin(1 / x), b: () => 1, t: R`\sin\frac1x`, ok: false } };
  const scene = {
    title: ['Две границы и функция между ними', 'Two bounds and a function between them', 'Ikki chegara va ular orasidagi funksiya'],
    init: { g: 'a', z: 0 }, segs: [{ k: 'g', l: ['Функция', 'Function', 'Funksiya'], opts: Object.entries(FN).map(([k, q]) => [k, `$${q.t}$`]) }],
    sliders: [{ k: 'z', l: ['Приближение', 'Zoom', 'Yaqinlashtirish'], min: 0, max: 2, step: 0.1, map: (v) => 10 ** v, d: 0 }],
    legend: [['m', ['функция', 'function', 'funksiya']], ['l dash', ['границы', 'bounds', 'chegaralar']]],
    draw(P, W, K) { const q = FN[P.g]; const w = 0.5 / 10 ** P.z; const M = q.b(w) * 1.15; return K.C.pic({ W, xr: [-w, w], yr: [-M, M], fs: [{ f: q.b, cls: 'k1 dash' }, { f: (x) => -q.b(x), cls: 'k1 dash' }, { f: (x) => (x ? q.f(x) : NaN), cls: 'k0' }], xl: 'x', nf: K.nf }); },
    say(P, K) {
      const q = FN[P.g];
      const w = 0.5 / 10 ** P.z;
      const g = 2 * q.b(w);
      const G = g < 1e-3 ? (() => { const e = Math.floor(Math.log10(g)); return `${K.tex(g / 10 ** e, 1)} \\cdot 10^{${e}}`; })() : K.tex(g, 4);
      const e = K.tex(w, 4);
      return q.ok ? [`При $|x| \\le ${e}$ между границами остаётся не больше $${G}$. Зазор исчезает, и функция вынуждена прийти к $0$.`, `For $|x| \\le ${e}$ at most $${G}$ is left between the bounds. The gap vanishes, and the function has to come to $0$.`, `$|x| \\le ${e}$ da chegaralar orasida ko‘pi bilan $${G}$ qoladi. Oraliq yo‘qoladi va funksiya $0$ ga kelishga majbur.`] : [`При $|x| \\le ${e}$ зазор всё ещё $${G}$: границы не сходятся, зажим не работает, и предела нет.`, `For $|x| \\le ${e}$ the gap is still $${G}$: the bounds do not meet, the squeeze does not work, and there is no limit.`, `$|x| \\le ${e}$ da oraliq hali ham $${G}$: chegaralar uchrashmaydi, qisish ishlamaydi va limit yo‘q.`];
    },
  };
  MC.limitPartData = { kind: 'squeeze', skills, bank, scene };
})(typeof window !== 'undefined' ? window : globalThis);
