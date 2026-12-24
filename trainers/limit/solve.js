/* =====================================================================================
 * Тренажёр «Предел»: разбор любого предела, который ввёл ученик (MC.limitSolve).
 *
 *   analyse(f, a, lang) — {ok, err} или {ok: true, ast, v, pt, f(x), form, L, left, right, lead, rate, kinds, say}:
 *       что даёт подстановка, пределы с двух сторон, главный член отклонения f − L, во сколько раз оно меняется,
 *       если подойти в 10 раз ближе, и форматы тренажёра, в которых этот предел решают вручную.
 *   leadTex(z, pt, v, lang) — главный член формулой: ½(x − 2)², 3·|x|·ln|x| …
 *   problemOf(kind, f, a, lang) — задача тренажёра из этой записи (через validate ядра).
 *   report(z, lang, {width}) — узлы ответа: формула, пояснения, график и таблица. Считает движок MC.limSeries — разложением,
 *       а не подстановкой близких чисел; если предел найден только по числам, об этом сказано.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const X = MC.expr;
  const S = MC.limSeries;
  const E = MC.limit;
  const { ix, split, ruForm } = MC.limitTexts;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const G = () => MC.limitTrainer._pure;
  const ru = (k) => k + ' ' + ruForm(k, 'раз', 'раза', 'раз');
  const TXT = split({
    noF: ['Не удалось прочитать функцию. Пишите так: sin(3x)/x, (x^2-1)/(x-1), sqrt(x+1).', 'The function could not be read. Write it like this: sin(3x)/x, (x^2-1)/(x-1), sqrt(x+1).', 'Funksiyani o‘qib bo‘lmadi. Shunday yozing: sin(3x)/x, (x^2-1)/(x-1), sqrt(x+1).'],
    noA: ['Не удалось прочитать точку. Подойдут 2, -1/2, pi/2, 0+, inf, -inf.', 'The point could not be read. 2, -1/2, pi/2, 0+, inf, -inf will do.', 'Nuqtani o‘qib bo‘lmadi. 2, -1/2, pi/2, 0+, inf, -inf bo‘ladi.'],
    noV: ['Нужна функция одной переменной: x или n.', 'A function of one variable is needed: x or n.', 'Bitta o‘zgaruvchili funksiya kerak: x yoki n.'],
    f_num: ['Подстановка даёт обычное число. Неопределённости нет.', 'Substitution gives an ordinary number. There is no indeterminate form.', 'Qo‘yish oddiy son beradi. Aniqmaslik yo‘q.'],
    f_plain: ['По записи неопределённости нет: ответ складывается из пределов частей.', 'The record shows no indeterminate form: the answer is put together from the limits of the parts.', 'Yozuvda aniqmaslik yo‘q: javob qismlarning limitlaridan yig‘iladi.'],
    oscOk: ['Предел всё же есть: колеблющаяся часть рядом с остальными сходит на нет.', 'The limit still exists: next to the other parts the oscillating one fades away.', 'Limit baribir bor: tebranadigan qism qolganlari yonida yo‘qolib boradi.'],
    evod: ['Чётные и нечётные номера идут к разным местам, поэтому предела нет.', 'The even and the odd terms go to different places, so there is no limit.', 'Juft va toq raqamlar turli joylarga boradi, shuning uchun limit yo‘q.'],
    even: ['чётные', 'even', 'juft'], odd: ['нечётные', 'odd', 'toq'],
    f_ind: [(t) => 'Подстановка даёт $' + t + '$. Это неопределённость: по одной записи ответа не видно, решают скорости.', (t) => 'Substitution gives $' + t + '$. This is an indeterminate form: the record alone does not show the answer, the speeds decide.', (t) => 'Qo‘yish $' + t + '$ beradi. Bu aniqmaslik: yozuvning o‘zidan javob ko‘rinmaydi, tezliklar hal qiladi.'],
    f_c0: ['Подстановка даёт число, делённое на ноль. Это не неопределённость: значения растут по модулю без предела, вопрос только в знаке с каждой стороны.', 'Substitution gives a number divided by zero. This is not an indeterminate form: the absolute values grow without bound, and the only question is the sign on each side.', 'Qo‘yish nolga bo‘lingan son beradi. Bu aniqmaslik emas: qiymatlar moduli cheksiz o‘sadi, savol faqat har tomondagi ishorada.'],
    f_osc: ['Функция колеблется, подстановка ничего не даёт.', 'The function oscillates, substitution gives nothing.', 'Funksiya tebranadi, qo‘yish hech narsa bermaydi.'],
    f_inf: ['Одна из частей неограниченно растёт, и мешать ей некому: неопределённости нет.', 'One of the parts grows without bound and nothing opposes it: there is no indeterminate form.', 'Qismlardan biri cheksiz o‘sadi va unga hech narsa qarshi turmaydi: aniqmaslik yo‘q.'],
    same: ['Слева и справа функция приходит к одному числу.', 'On the left and on the right the function comes to one number.', 'Chapdan va o‘ngdan funksiya bitta songa keladi.'],
    diff: ['Стороны расходятся, поэтому общего предела нет.', 'The sides disagree, so there is no common limit.', 'Tomonlar kelishmaydi, shuning uchun umumiy limit yo‘q.'],
    half: ['С одной стороны от точки функция не определена. Предел есть только с другой: допишите к точке «+» или «-».', 'On one side of the point the function is undefined. The limit exists only on the other: add “+” or “-” to the point.', 'Nuqtaning bir tomonida funksiya aniqlanmagan. Limit faqat boshqa tomondan bor: nuqtaga «+» yoki «-» qo‘shing.'],
    osc: ['Значения не успокаиваются: рядом с точкой функция снова и снова принимает разные числа.', 'The values do not settle: near the point the function takes different numbers again and again.', 'Qiymatlar tinchlanmaydi: nuqta yaqinida funksiya qayta-qayta turli sonlarni oladi.'],
    none: ['Функция не определена там, куда идёт аргумент.', 'The function is undefined where the argument goes.', 'Argument boradigan joyda funksiya aniqlanmagan.'],
    unk: ['Надёжно найти этот предел не получилось. Посмотрите на таблицу и график, но помните: числа не доказывают.', 'This limit could not be found reliably. Look at the table and the graph, but remember that numbers prove nothing.', 'Bu limitni ishonchli topib bo‘lmadi. Jadval va grafikka qarang, lekin sonlar isbot emasligini unutmang.'],
    numeric: ['Этот ответ найден по близким значениям, а не выводом: считайте его догадкой.', 'This answer was found from nearby values, not derived: treat it as a guess.', 'Bu javob keltirib chiqarilmagan, yaqin qiymatlardan topilgan: uni taxmin deb hisoblang.'],
    dev: [(t) => 'Рядом с пределом отклонение почти равно $' + t + '$.', (t) => 'Near the limit the deviation is almost $' + t + '$.', (t) => 'Limit yaqinida og‘ish deyarli $' + t + '$ ga teng.'],
    zero: [(t) => 'Функция ведёт себя почти как $' + t + '$.', (t) => 'The function behaves almost like $' + t + '$.', (t) => 'Funksiya deyarli $' + t + '$ kabi tutadi.'],
    devLR: [(a, b) => 'Главный член слева — $' + a + '$, справа — $' + b + '$.', (a, b) => 'The leading term on the left is $' + a + '$, on the right $' + b + '$.', (a, b) => 'Bosh had chapda $' + a + '$, o‘ngda $' + b + '$.'],
    less: [(k) => 'Подойдите в 10 раз ближе, и отклонение от предела станет меньше примерно в ' + ru(k) + '.', (k) => 'Come 10 times closer, and the deviation from the limit becomes about ' + k + ' times smaller.', (k) => '10 marta yaqinroq borsangiz, limitdan og‘ish taxminan ' + k + ' marta kichrayadi.'],
    lessF: [(k) => 'Уйдите в 10 раз дальше, и отклонение от предела станет меньше примерно в ' + ru(k) + '.', (k) => 'Go 10 times farther, and the deviation from the limit becomes about ' + k + ' times smaller.', (k) => '10 marta uzoqroq borsangiz, limitdan og‘ish taxminan ' + k + ' marta kichrayadi.'],
    more: [(k) => 'Подойдите в 10 раз ближе, и значения вырастут примерно в ' + ru(k) + '.', (k) => 'Come 10 times closer, and the values grow about ' + k + ' times.', (k) => '10 marta yaqinroq borsangiz, qiymatlar taxminan ' + k + ' marta o‘sadi.'],
    moreF: [(k) => 'Уйдите в 10 раз дальше, и значения вырастут примерно в ' + ru(k) + '.', (k) => 'Go 10 times farther, and the values grow about ' + k + ' times.', (k) => '10 marta uzoqroq borsangiz, qiymatlar taxminan ' + k + ' marta o‘sadi.'],
    hole: ['Само значение в точке не существует: на графике здесь дырка.', 'The value at the point does not exist: the graph has a hole here.', 'Nuqtaning o‘zida qiymat yo‘q: grafikda bu yerda teshik.'],
    cont: ['Предел равен значению в точке: функция здесь непрерывна.', 'The limit equals the value at the point: the function is continuous here.', 'Limit nuqtadagi qiymatga teng: funksiya bu yerda uzluksiz.'],
    asym: [(t) => 'На графике это горизонтальная асимптота $y = ' + t + '$.', (t) => 'On the graph this is the horizontal asymptote $y = ' + t + '$.', (t) => 'Grafikda bu gorizontal asimptota: $y = ' + t + '$.'],
    how: ['Решить вручную:', 'Solve it by hand:', 'Qo‘lda yechish:'], other: ['Для ручного решения этой функции нужен другой приём. Все приёмы — в общем тренажёре «Предел».', 'Solving this function by hand needs another technique. All of them are in the general trainer “Limits”.', 'Bu funksiyani qo‘lda yechish uchun boshqa usul kerak. Barcha usullar umumiy «Limit» mashqida.'], noHow: ['Для ручного решения ни один формат не подошёл: можно только исследовать.', 'No format fits for solving by hand: you can only explore it.', 'Qo‘lda yechish uchun birorta format mos kelmadi: faqat tadqiq qilish mumkin.'],
    x: ['аргумент', 'argument', 'argument'], left: ['слева', 'on the left', 'chapdan'], right: ['справа', 'on the right', 'o‘ngdan'], fn: ['функция', 'the function', 'funksiya'], lim: ['предел', 'the limit', 'limit'], was: ['было', 'before', 'avval'], dash: ['нет', 'none', 'yo‘q'], alt: ['График функции', 'Graph of the function', 'Funksiya grafigi'],
  });
  const TX = (lang) => TXT[LG[ix(lang)]];
  const IND = ['0/0', 'inf/inf', 'inf-inf', '0*inf', '1^inf', '0^0', 'inf^0'];

  /** Коэффициент формулой: точное число, если его удаётся узнать. */
  function coefTex(c, lang) {
    const e = S.exact(c);
    return e ? e.tex : G().KIT.ntex(+c.toPrecision(5), lang, 4);
  }
  const powTex = (b, p) => { const f = S.frac(Math.abs(p), 12); const e = f && f[1] > 1 ? f[0] + '/' + f[1] : String(+Math.abs(p).toFixed(4)); return Math.abs(Math.abs(p) - 1) < 1e-9 ? b : b + '^{' + e + '}'; };
  /** c·t^p·ℓ^q → формула через переменную. side: −1 слева, 1 справа, 0 — обе стороны сразу. */
  function monoTex(m, pt, v, side, lang) {
    const a = pt.inf || pt.v === 0 ? v : null;
    const D = a || (pt.v < 0 ? '(' + v + ' + ' + X.toTeX(X.compile(pt.src.replace(/[-+]$/, '').replace(/^-/, ''), []).ast, lang === 'en' ? '.' : ',') + ')' : '(' + v + ' - ' + X.toTeX(X.compile(pt.src.replace(/[-+]$/, ''), []).ast, lang === 'en' ? '.' : ',') + ')');
    const abs = '|' + D.replace(/^\(|\)$/g, '') + '|';
    const p = pt.inf ? -m.p : m.p; // степень самой переменной
    const neg = pt.inf ? pt.v < 0 : side < 0;
    const int = Math.abs(p - Math.round(p)) < 1e-9;
    let c = m.c;
    let base = D;
    if (neg) { if (int) c *= Math.round(p) % 2 ? -1 : 1; else base = abs; }
    let q = m.q || 0;
    const arg = pt.inf && pt.v > 0 ? v : side > 0 && !pt.inf ? D.replace(/^\(|\)$/g, '') : abs;
    if (!pt.inf && Math.abs(q - Math.round(q)) < 1e-9 && Math.round(q) % 2) c = -c; // ℓ = −ln t
    const ln = q ? powTex(R`\ln` + (arg.startsWith('|') ? arg : arg.length > 1 ? '(' + arg + ')' : ' ' + arg), q) : '';
    const up = [p > 1e-9 ? powTex(base, p) : '', q > 0 ? (Math.abs(q - 1) < 1e-9 ? ln : '(' + R`\ln` + (arg.startsWith('|') ? arg : ' ' + arg) + ')^{' + +q.toFixed(3) + '}') : ''].filter(Boolean);
    const dn = [p < -1e-9 ? powTex(base, p) : '', q < 0 ? (Math.abs(q + 1) < 1e-9 ? ln : '(' + R`\ln` + (arg.startsWith('|') ? arg : ' ' + arg) + ')^{' + +(-q).toFixed(3) + '}') : ''].filter(Boolean);
    const j = (a1) => a1.join(R`\,`);
    const cs = coefTex(c, lang);
    const one = Math.abs(Math.abs(c) - 1) < 1e-9;
    if (!up.length && !dn.length) return cs;
    if (dn.length) {
      const f = S.frac(c, 120);
      const n = f && !up.length ? [String(Math.abs(f[0])), f[1]] : null;
      const strip = dn.length === 1 && dn[0] === D && D.startsWith('(') ? D.slice(1, -1) : j(dn);
      if (n) return (c < 0 ? '-' : '') + R`\frac{` + n[0] + '}{' + (n[1] > 1 ? n[1] + R`\,` + j(dn) : strip) + '}';
      return (one ? (c < 0 ? '-' : '') : cs + R`\cdot `) + R`\frac{` + (up.length ? j(up) : '1') + '}{' + strip + '}';
    }
    if (one && up.length === 1 && c > 0 && up[0] === D) return D.replace(/^\(|\)$/g, '');
    return (one ? (c < 0 ? '-' : '') : cs + (/^-?\d+$/.test(cs) || /frac|pi/.test(cs) ? R`\,` : R`\cdot `)) + j(up);
  }
  function leadTex(z, pt, v, side, lang) {
    const e = z.E && z.E.length ? 'e^{' + z.E.map((m, i) => { const t = monoTex(m, pt, v, side, lang); return i && !t.startsWith('-') ? '+' + t : t; }).join('') + '}' : '';
    const m = monoTex(z, pt, v, side, lang);
    return e ? (m === '1' ? e : m === '-1' ? '-' + e : m + R`\,` + e) : m;
  }

  function problemOf(kind, f, a, lang) {
    const lg = LG[ix(lang)];
    const T = MC.limitTexts;
    const spec = { f, a };
    if (kind === 'expo') { const n = S.peel(X.compile(f, ['x']).ast || { t: '' }); if (n.t !== 'pow') return null; spec.base = X.toText(S.peel(n.a)); spec.pow = X.toText(S.peel(n.b)); }
    if (kind === 'trig' && a !== '0') return null;
    if (kind === 'seq') spec.eps = 0.01;
    const r = G().validate({ kind, level: 2, title: T.KIND[lg][kind] + ': ' + f, story: '', idea: T.KDESC[lg][kind], [kind]: spec }, lg, { source: 'custom' });
    return r.ok ? r.problem : null;
  }
  const TRY = ['algebra', 'infty', 'trig', 'expo', 'lhop', 'seq', 'look'];

  function analyse(fs, as, lang) {
    const T = TX(lang);
    const src = S.typed(fs || '');
    const c = X.compile(src, ['x', 'n']);
    if (!src || src.length > 200 || !c.ok) return { ok: false, err: T.noF };
    const vars = [...X.varsOf(c.ast)];
    if (vars.length > 1) return { ok: false, err: T.noV };
    const v = vars[0] || 'x';
    const pt = v === 'n' ? S.at('inf') : S.at(as);
    if (!pt || (!pt.inf && Math.abs(pt.v) > 1000)) return { ok: false, err: T.noA };
    const env = {};
    const f = (x) => X.evaluate(c.ast, { [v]: x });
    let L;
    try { L = S.limit(c.ast, pt, { v, env }); } catch (e) { L = { kind: 'unknown', v: NaN }; }
    let alt = null;
    if (v === 'n') { try { const g = E.planSeq({ f: src, eps: 0.01 }); L = g.L; alt = g.alt ? g : null; } catch (e) { L = { kind: 'unknown', v: NaN }; } }
    let form = 'num';
    try { form = S.form(c.ast, pt, v); } catch (e) { form = 'num'; }
    const value = pt.inf ? NaN : f(pt.v);
    const z = { ok: true, src, a: pt.src, ast: c.ast, v, pt, f, form, L, left: L.left || null, right: L.right || null, alt, value, say: [] };
    // главный член отклонения
    const lead = (s, l) => {
      if (alt) return null;
      if (!l || !['num', 'inf', '-inf'].includes(l.kind)) return null;
      const g = l.kind === 'num' && Math.abs(l.v) > 1e-12 ? { t: 'sub', a: { t: 'paren', a: c.ast }, b: { t: 'num', v: l.v, raw: String(l.v) } } : c.ast;
      let m = null;
      try { m = S.lead(g, pt, s, v); } catch (e) { return null; }
      if (m && l.kind === 'num' && Math.abs(m.c) < 1e-9) return null;
      if (m && l.kind === 'num' && !(m.E && m.E.length) && !(m.p > 1e-9 || (Math.abs(m.p) < 1e-9 && m.q < 0))) return null;
      return m;
    };
    const two = !pt.inf && !pt.side && L.left;
    const ls = two ? [lead(-1, L.left), lead(1, L.right)] : [lead(pt.side || 1, L)];
    z.lead = ls;
    const tex = two ? [ls[0] && leadTex(ls[0], pt, v, -1, lang), ls[1] && leadTex(ls[1], pt, v, 1, lang)] : [ls[0] && leadTex(ls[0], pt, v, pt.inf ? 1 : pt.side, lang)];
    z.leadTex = tex;
    const pure = ls.filter(Boolean).find((m) => !(m.E && m.E.length));
    z.rate = pure && Math.abs(pure.p) > 1e-9 && !pure.q ? 10 ** Math.abs(pure.p) : null;
    z.kinds = L.kind === 'unknown' ? [] : TRY.filter((k) => (k === 'seq') === (v === 'n') && (k !== 'lhop' || (/^(0\/0|inf\/inf)$/.test(form) && L.kind !== 'none'))).filter((k) => problemOf(k, src, pt.src, lang));
    if (z.kinds.length > 1) z.kinds = z.kinds.filter((k) => k !== 'look');
    // пояснения
    const say = (t) => z.say.push(t);
    say(form === 'num' ? (Number.isFinite(value) ? T.f_num : T.f_plain) : form === 'c/0' ? T.f_c0 : form === 'osc' ? T.f_osc : IND.includes(form) ? T.f_ind(E.FORMT[form]) : T.f_inf);
    if (L.kind === 'unknown') say(T.unk);
    else if (L.kind === 'none') say(alt && L.why !== 'osc' ? T.evod : L.why === 'half' ? T.half : L.why === 'osc' ? T.osc : L.why === 'domain' ? T.none : T.diff);
    else if (form === 'osc') say(T.oscOk);
    else if (two && L.kind === 'num') say(T.same);
    if (L.how === 'numeric' && L.kind !== 'unknown') say(T.numeric);
    const kk = z.rate ? G().KIT.num(+z.rate.toPrecision(3), lang, 1) : null;
    const same = two ? tex[0] && tex[0] === tex[1] : !!tex[0];
    if (L.kind === 'num' && same) say((Math.abs(L.v) > 1e-12 ? T.dev : T.zero)(tex[0]) + (kk ? ' ' + (pt.inf ? T.lessF : T.less)(kk) : ''));
    else if (['inf', '-inf'].includes(L.kind) && same) say(T.zero(tex[0]) + (kk ? ' ' + (pt.inf ? T.moreF : T.more)(kk) : ''));
    else if (two && same) say(T.zero(tex[0]));
    else if (two && tex[0] && tex[1]) say(T.devLR(tex[0], tex[1]));
    if (L.kind === 'num') { if (pt.inf) say(v === 'n' ? '' : T.asym(E.limTex(L, lang))); else if (!pt.side) say(Number.isFinite(value) ? (Math.abs(value - L.v) < 1e-9 * Math.max(1, Math.abs(L.v)) ? T.cont : '') : T.hole); }
    z.say = z.say.filter(Boolean).map(MC.limitTexts.tight);
    return z;
  }

  /** lim f = L; у разных сторон — ещё и пределы слева и справа. */
  function headTex(z, lang) {
    const D = lang === 'en' ? '.' : ',';
    const ft = X.toTeX(z.ast, D);
    const body = /^(add|sub|neg)$/.test(S.peel(z.ast).t) ? R`\left(` + ft + R`\right)` : ft;
    const at = (s) => R`\lim_{` + z.v + R` \to ` + (z.pt.inf ? z.pt.tex : X.toTeX(X.compile(z.pt.src.replace(/[-+]$/, ''), []).ast, D) + (s ? (s < 0 ? '^{-}' : '^{+}') : '')) + '}';
    const out = [at(z.pt.side) + ' ' + body + (z.L.kind === 'unknown' ? '' : z.L.kind === 'none' ? R`\ \ ` + E.limTex(z.L, lang).replace(/^\s*/, '') : ' = ' + E.limTex(z.L, lang))];
    const val = (r) => (r.kind === 'unknown' ? '?' : E.limTex(r, lang));
    if (z.L.kind === 'none' && z.L.why !== 'osc' && z.left && z.right) out.push(at(-1) + ' f(x) = ' + val(z.left) + R`,\qquad ` + at(1) + ' f(x) = ' + val(z.right));
    if (z.alt) out.push(R`n = 2k:\ a_n \to ` + val(z.alt.e) + R`,\qquad n = 2k + 1:\ a_n \to ` + val(z.alt.o));
    return out;
  }
  const HS = [0.1, 0.01, 0.001, 0.0001];
  function tableOf(z) {
    if (z.v === 'n') return [1, 2, 3, 10, 11, 100, 1000, 10000].map((n) => [n, z.f(n)]);
    if (z.pt.inf) return [10, 100, 1000, 1e4, 1e5].map((x) => [x * Math.sign(z.pt.v), z.f(x * Math.sign(z.pt.v))]);
    if (z.pt.side) return HS.map((h) => [z.pt.v + z.pt.side * h, z.f(z.pt.v + z.pt.side * h)]);
    return HS.map((h) => [h, z.f(z.pt.v - h), z.f(z.pt.v + h)]);
  }

  function chart(z, lang, W, o = {}) {
    const C = MC.limitChart;
    const T = TX(lang);
    const nf = (v) => MC.limitViews.nf(v, lang, 4);
    const L = z.L;
    const hl = L.kind === 'num' ? [{ y: L.v, cls: 'lim', label: 'L' }] : [];
    const old = o.old ? [{ f: o.old, cls: 'thin dash', dense: 2 }] : [];
    if (z.v === 'n') {
      const N = o.span || 30;
      const pts = Array.from({ length: Math.min(60, N) }, (_, i) => Math.round(1 + (i * (N - 1)) / Math.max(1, Math.min(60, N) - 1))).map((n) => ({ x: n, y: z.f(n), cls: 'm', r: 3.6 }));
      return C.pic({ W, xr: [0, N + 1], fs: [], dots: pts, yr: C.range([], [0, 1], pts.map((p) => p.y).concat(hl.map((h) => h.y))), hl, xl: 'n', yl: 'aₙ', nf, alt: T.alt });
    }
    if (z.pt.inf) {
      const s = Math.sign(z.pt.v);
      const b = o.span || 30;
      const xr = [b / 60, b].map((x) => x * s).sort((p, q) => p - q);
      return C.pic({ W, xr, fs: old.concat({ f: z.f, cls: 'c-m', dense: 3 }), hl, xl: 'x', yl: 'f(x)', nf, alt: T.alt });
    }
    const a = z.pt.v;
    const r = o.span || 2;
    const g = (x) => (Math.abs(x - a) < r * 1e-7 ? NaN : z.f(x));
    const e = r * 1e-6;
    const fs = old.concat([{ f: g, cls: 'c-l', xr: [a - r, a - e], dense: 4 }, { f: g, cls: 'c-r', xr: [a + e, a + r], dense: 4 }]);
    const dots = [];
    const put = (l, cls) => { if (l && l.kind === 'num') dots.push({ x: a, y: l.v, cls, open: true, r: 5.5 }); };
    if (L.kind === 'num') put(L, 'lim'); else { put(z.left, 'l'); put(z.right, 'r'); }
    if (Number.isFinite(z.value) && (L.kind !== 'num' || Math.abs(z.value - L.v) > 1e-9)) dots.push({ x: a, y: z.value, cls: 'v', r: 4.5 });
    return C.pic({ W, xr: [a - r, a + r], fs, dots, hl, vl: [{ x: a, cls: 'pt' }], xl: 'x', yl: 'f(x)', nf, alt: T.alt });
  }

  /** Ответ узлами. o: width, old — прежняя функция, span — размах окна, go(problem) — открыть задачу. */
  function report(z, lang, o = {}) {
    const H = MC.h;
    const T = TX(lang);
    const C = MC.limitChart;
    const w = (t) => (LG[ix(lang)] === 'en' ? t : t.replace('.', ',')).replace('-', '−');
    const cell = (v, l) => {
      if (!Number.isFinite(v)) return H('td', { class: 'q' }, Number.isNaN(v) ? T.dash : v > 0 ? '∞' : '−∞');
      if (Math.abs(v) >= 1e7 || (v !== 0 && Math.abs(v) < 1e-6 && !(l && l.kind === 'num'))) return H('td', null, MC.limitViews.nf(v, lang, 3));
      const s = v.toFixed(6);
      const k = l && l.kind === 'num' ? C.digits(v, l.v, 6) : 0;
      return H('td', null, k > 0 ? H('b', null, w(s.slice(0, k))) : null, w(s.slice(k)));
    };
    const rows = tableOf(z);
    const three = rows[0].length === 3;
    const head = three ? ['h', 'f(a−h)', 'f(a+h)'] : [z.v, z.v === 'n' ? 'aₙ' : 'f(x)'];
    const lims = three ? [z.left || z.L, z.right || z.L] : [z.L];
    const tab = H('div', { class: 'tk-scroll' }, H('table', { class: 'tk-tab lm-tab' }, H('thead', null, H('tr', null, head.map((t, i) => H('th', { class: three && i ? (i === 1 ? 'l' : 'r') : null }, t)))), H('tbody', null, rows.map((r) => H('tr', null, H('td', null, MC.limitViews.nf(r[0], lang, 8)), r.slice(1).map((v, i) => cell(v, lims[i])))))));
    const legend = z.v === 'n' || z.pt.inf ? [['m', T.fn]] : z.pt.side ? [[z.pt.side < 0 ? 'l' : 'r', z.pt.side < 0 ? T.left : T.right]] : [['l', T.left], ['r', T.right]];
    if (z.L.kind === 'num') legend.push(['lim', T.lim]);
    if (o.old) legend.push(['m0', T.was]);
    return {
      head: H('div', { class: 'lm-res' }, headTex(z, lang).map((t) => { const e = H('div', { class: 'lm-res-f' }); e.append(MC.math.tex(t, true)); return e; })),
      say: H('div', { class: 'lm-say' }, z.say.map((t) => H('p', null, MC.fig.rich(t)))),
      pic: H('div', { class: 'lm-fig' }, H('p', { class: 'lm-leg' }, legend.map(([c, t]) => H('span', null, H('i', { class: c }), t))), chart(z, lang, o.width || 560, o)),
      table: tab,
      how: !o.go ? null : H('p', { class: 'lm-how' }, z.kinds.length ? [H('span', { class: 'tr-label' }, T.how), ...z.kinds.map((k) => MC.ui.button(MC.limitTexts.KIND[LG[ix(lang)]][k], { small: true, icon: 'arrow', onclick: () => o.go(problemOf(k, z.src, z.a, lang)) }))] : MC.limitPart ? H('a', { class: 'link', href: '../index.html' }, T.other) : H('span', { class: 'tr-note-small' }, T.noHow)),
    };
  }
  MC.limitSolve = { analyse, leadTex, headTex, tableOf, chart, report, problemOf, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
