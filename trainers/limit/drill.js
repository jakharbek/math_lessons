/* =====================================================================================
 * «Предел» по составляющим: отработка навыков (MC.limitDrill) — разделы #skills и #idea страниц trainers/limit/<slug>/.
 *
 * Приём разбит на 5–6 навыков. Навык — один короткий шаг решения: правило, пример с решением и сколько угодно вопросов.
 * Данные приёма — trainers/limit/<slug>/part.js: MC.limitPartData = {kind, skills, scene, bank}.
 *   skill = {id, n, r, ask, gen(r, lv)} — название, правило, вопрос (на трёх языках) и генератор; lv растёт с серией верных ответов;
 *   gen → {tex, ask?, type, v | src | opts + i, steps, wrongs, chk, table?}:
 *     tex — строка или [ru, en, uz], если запись зависит от языка;
 *     type 'lim' — число, ±∞ или «нет» (v — число или 'inf' | '-inf' | 'none'); 'num' — только число;
 *     'expr' — выражение (src, vars, range); 'pick' — выбор (opts, i — номер верного);
 *     pic(W, lang) — рисунок к вопросу (id — чтобы одинаковые не шли подряд);
 *     steps — строки решения: '$…$' или [ru, en, uz]; wrongs — [[ответ, причина из WHY или своя строка на трёх языках]]; chk — {f, a}: предел для сверки в тестах.
 *   scene = {init, segs, sliders, draw(P, W, K) → svg, say(P, K) → [ru, en, uz], legend} — рисунок с ползунками.
 * TeX пишется с десятичной точкой и \tan: loc(tex, lang) даёт запись языка. Случайные числа — Mulberry32 (rnd(seed)).
 * Навык освоен после GOAL верных ответов подряд; опечатка серию не сбивает. «Вперемешку» — все навыки приёма без названий.
 * Прогресс — mc:limit-skills: {'look.val': {s, m, n, ok}}, общий для трёх языков.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const K = MC.lossKit;
  const E = MC.limit;
  const S = MC.limSeries;
  const X = MC.expr;
  const R = String.raw;
  const doc = root.document;
  const GOAL = 5;
  const MIXGOAL = 10;
  const LG = ['ru', 'en', 'uz'];
  const ix = (lang) => Math.max(0, LG.indexOf(lang));
  const pick = (a, lang) => (Array.isArray(a) ? a[ix(lang)] : a);

  /* ------------------------------------ запись ------------------------------------ */
  const locTex = (t, lang) => (lang === 'en' ? t : t.replace(/(\d)\.(\d)/g, '$1{,}$2').replace(/\\arctan(?![a-z])/g, '\\operatorname{arctg}').replace(/\\tan(?![a-z])/g, '\\operatorname{tg}'));
  /** Формулы строки ($…$) — в записи языка; слова не меняются. */
  const loc = (s, lang) => String(pick(s, lang)).replace(/\$([^$]+)\$/g, (_, t) => '$' + locTex(t, lang) + '$');
  const tx = (src, vars = ['x', 'y', 'n', 'h', 't', 'k']) => {
    const c = X.compile(String(src), vars);
    if (!c.ok) throw new Error('part.js: ' + src);
    return X.toTeX(c.ast, '.').replace(/\\left\(([a-z]|\d+)\\right\)/g, '\\left($1\\right)');
  };
  /** Условие «f(x) = …, a = …, L = …» — по частям: на узком экране они переносятся, а не прячутся за край. */
  function chunks(t) {
    const p = t.split(/\s*\\q?quad\s*/);
    const flat = (c) => (c.match(/\{/g) || []).length === (c.match(/\}/g) || []).length && !/\\(begin|end|left(?![\s\S]*\\right))/.test(c);
    return p.length > 1 && p.every((c) => c && flat(c)) ? p : [t];
  }
  /** Многочлен текстом: [6, −5, 1] → «x^2-5x+6». */
  function poly(c, v = 'x') {
    let s = '';
    for (let i = c.length - 1; i >= 0; i--) {
      if (!c[i]) continue;
      const m = i ? (i > 1 ? v + '^' + i : v) : '';
      const k = Math.abs(c[i]);
      s += (c[i] < 0 ? '-' : s ? '+' : '') + (k === 1 && m ? '' : k) + m;
    }
    return s || '0';
  }
  const mul = (a, b) => { const o = Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] += x * y; })); return o; };
  const kx = (k, t = 'x') => (k === 1 ? t : k === -1 ? '-' + t : k + t);
  const sg = (k) => (k < 0 ? '-' : '+') + Math.abs(k); // «+3», «-2» — слагаемое текстом
  const par = (k) => (k < 0 ? '(' + k + ')' : String(k));
  const ptex = (a) => ({ inf: R`+\infty`, '-inf': R`-\infty` }[a] || (/[+-]$/.test(a) ? tx(a.slice(0, -1)) + '^{' + a.slice(-1) + '}' : tx(a)));
  /** Сумма ли это на верхнем уровне: тогда под знаком предела нужны скобки. */
  function isSum(f) {
    let s = f;
    while (/\([^()]*\)/.test(s)) s = s.replace(/\([^()]*\)/g, '_');
    return /^-|[^*/^][-+]/.test(s.replace(/\^-/g, '^'));
  }
  /** Предел формулой: lim('sin(x)/x', '0'). */
  const lim = (f, a, v = 'x') => R`\lim_{${v} \to ${ptex(String(a))}} ` + (isSum(f) ? R`\left(${tx(f)}\right)` : tx(f));
  const fr = (v) => { const e = S.exact(v); return e ? e.tex : String(+v.toPrecision(6)); };
  const res = (v) => (typeof v === 'number' ? { kind: 'num', v } : { kind: v });

  /* ------------------------------------ случайные числа ------------------------------------ */
  function rnd(seed) {
    const f = K.rng(seed);
    const o = {
      f, int: (a, b) => a + Math.floor(f() * (b - a + 1)), pick: (v) => v[Math.floor(f() * v.length)],
      nz: (m) => (1 + Math.floor(f() * m)) * (f() < 0.5 ? -1 : 1), sgn: () => (f() < 0.5 ? -1 : 1),
      shuffle: (v) => { const a = v.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    };
    /** Число, не равное ни одному из данных. */
    o.not = (g, ...bad) => { for (let i = 0; i < 50; i++) { const v = g(); if (!bad.includes(v)) return v; } return g(); };
    return o;
  }

  /* ------------------------------------ причины ошибок ------------------------------------ */
  const WHY = {
    sign: ['Проверьте знак: число то же, но противоположное.', 'Check the sign: the number is right but the opposite one.', 'Ishorani tekshiring: son o‘sha, lekin qarama-qarshisi.'],
    flip: ['Дробь перевёрнута: поменяйте местами верх и низ.', 'The fraction is upside down: swap the top and the bottom.', 'Kasr teskari: surat va maxrajni almashtiring.'],
    zero: ['Ноль сверху ещё не значит, что ответ ноль: внизу тоже ноль. Сначала преобразуйте дробь.', 'A zero on the top does not mean that the answer is zero: the bottom is zero too. Transform the fraction first.', 'Suratdagi nol javob nol degani emas: maxrajda ham nol. Avval kasrni almashtiring.'],
    one: ['Одинаковые символы сверху и снизу не сокращаются до единицы: важно, с какими коэффициентами части идут к нулю или бесконечности.', 'The same symbols on the top and on the bottom do not cancel to one: the coefficients with which the parts go to zero or infinity matter.', 'Surat va maxrajdagi bir xil belgilar birga qisqarmaydi: qismlar nol yoki cheksizlikka qanday koeffitsiyent bilan borishi muhim.'],
    half: ['Потерян множитель: ответ отличается ровно в два раза.', 'A factor is lost: the answer is off exactly by a factor of two.', 'Ko‘paytuvchi yo‘qolgan: javob roppa-rosa ikki marta farq qiladi.'],
    coef: ['Коэффициент внутри функции тоже выходит наружу. Перечитайте аргумент.', 'The coefficient inside the function comes out too. Read the argument again.', 'Funksiya ichidagi koeffitsiyent ham tashqariga chiqadi. Argumentni qayta o‘qing.'],
    square: ['Здесь коэффициент возводится в квадрат.', 'Here the coefficient is squared.', 'Bu yerda koeffitsiyent kvadratga oshiriladi.'],
    other: ['Это число с другой стороны точки.', 'This is the number from the other side of the point.', 'Bu nuqtaning boshqa tomonidagi son.'],
    value: ['Это значение в самой точке. Предел смотрит только на соседей.', 'This is the value at the point itself. The limit looks only at the neighbours.', 'Bu nuqtaning o‘zidagi qiymat. Limit faqat qo‘shnilarga qaraydi.'],
    avg: ['Среднее двух сторон — не предел. Если стороны дают разные числа, общего предела нет.', 'The average of the two sides is not a limit. If the sides give different numbers, there is no common limit.', 'Ikki tomon o‘rtachasi limit emas. Tomonlar har xil son bersa, umumiy limit yo‘q.'],
    noinf: ['Подумайте о знаке с каждой стороны и о том, кто растёт быстрее.', 'Think about the sign on each side and about which part grows faster.', 'Har tomondagi ishora va qaysi qism tezroq o‘sishi haqida o‘ylang.'],
    minusroot: [R`При $x \to -\infty$ корень $\sqrt{x^2}$ равен $-x$: знак меняется.`, R`For $x \to -\infty$ the root $\sqrt{x^2}$ equals $-x$: the sign changes.`, R`$x \to -\infty$ da $\sqrt{x^2}$ ildiz $-x$ ga teng: ishora o‘zgaradi.`],
    exponly: [R`Это только показатель. Ответ — $e$ в этой степени.`, R`This is only the exponent. The answer is $e$ to this power.`, R`Bu faqat daraja. Javob — $e$ ning shu darajasi.`],
    onepow: [R`Основание не равно единице, а только идёт к ней. Вид $1^{\infty}$ — неопределённость.`, R`The base is not one, it only tends to it. $1^{\infty}$ is an indeterminate form.`, R`Asos birga teng emas, faqat unga intiladi. $1^{\infty}$ — aniqmaslik.`],
    diff: ['Из функции нужно вычесть предел: ошибка — это расстояние между ними.', 'The limit has to be subtracted from the function: the error is the distance between them.', 'Funksiyadan limitni ayirish kerak: xato — ular orasidagi masofa.'],
    inv: [R`Окно — это точность, делённая на коэффициент, а не умноженная.`, R`The window is the accuracy divided by the coefficient, not multiplied by it.`, R`Oyna — aniqlikning koeffitsiyentga nisbati, ko‘paytmasi emas.`],
    offby: ['Почти: номер отличается на единицу. Неравенство строгое — проверьте соседний номер подстановкой.', 'Almost: the number is off by one. The inequality is strict — check the neighbouring number by substitution.', 'Deyarli: raqam bittaga farq qiladi. Tengsizlik qat’iy — qo‘shni raqamni qo‘yib tekshiring.'],
    noh: [R`В числителе должно быть приращение: вычтите $f(a)$.`, R`The numerator is an increment: subtract $f(a)$.`, R`Suratda orttirma bo‘lishi kerak: $f(a)$ ni ayiring.`],
    cancel: ['Слагаемые нельзя заменять по одному: главные части уничтожаются, и ответ дают следующие члены.', 'Terms may not be replaced one by one: the leading parts cancel, and the next terms give the answer.', 'Hadlarni birma-bir almashtirib bo‘lmaydi: bosh qismlar yo‘qoladi va javobni keyingi hadlar beradi.'],
    dropped: ['Одно из слагаемых потеряно.', 'One of the terms is lost.', 'Hadlardan biri yo‘qolgan.'],
    side: ['Окно симметрично: берите меньшее из двух расстояний.', 'The window is symmetric: take the smaller of the two distances.', 'Oyna simmetrik: ikki masofaning kichigini oling.'],
    edge: [R`Множитель $|x + a|$ ограничивают сверху на всём окне $|x - a| < 1$, а не в самой точке.`, R`The factor $|x + a|$ is bounded from above on the whole window $|x - a| < 1$ and not at the point itself.`, R`$|x + a|$ ko‘paytuvchi nuqtaning o‘zida emas, butun $|x - a| < 1$ oynada yuqoridan chegaralanadi.`],
    cap: [R`Мы обещали $\delta \le 1$: без этого оценка множителя неверна.`, R`We promised that $\delta \le 1$: without it the bound of the factor is wrong.`, R`$\delta \le 1$ deb va’da bergan edik: usiz ko‘paytuvchining bahosi noto‘g‘ri.`],
    par: [R`Проверьте чётность номера: $(-1)^n$ меняет знак.`, R`Check whether the number is even: $(-1)^n$ changes the sign.`, R`Raqam juft yoki toqligini tekshiring: $(-1)^n$ ishorani o‘zgartiradi.`],
    sub: ['Это предел только чётных или только нечётных членов.', 'This is the limit of the even terms only or of the odd terms only.', 'Bu faqat juft yoki faqat toq hadlarning limiti.'],
    at: [R`Это $f(a)$ — высота точки, а не наклон.`, R`This is $f(a)$, the height of the point and not the slope.`, R`Bu $f(a)$ — nuqta balandligi, qiyalik emas.`],
    smooth: [R`Модуль здесь умножен на $h$ и сглаживается: проверьте обе стороны.`, R`The absolute value is multiplied by $h$ here and smoothed out: check both sides.`, R`Modul bu yerda $h$ ga ko‘paytirilgan va silliqlashadi: ikkala tomonni tekshiring.`],
    path: ['Это ответ для другого пути. Подставьте именно тот, что указан.', 'This is the answer for another path. Substitute exactly the one that is given.', 'Bu boshqa yo‘l uchun javob. Aynan ko‘rsatilganini qo‘ying.'],
    bound: [R`Посчитайте степени $r$: множитель, который остался, гасит зависимость от угла.`, R`Count the powers of $r$: the remaining factor dampens the dependence on the angle.`, R`$r$ darajalarini sanang: qolgan ko‘paytuvchi burchakka bog‘liqlikni so‘ndiradi.`],
    edge2: ['Это другая граница.', 'This is the other bound.', 'Bu boshqa chegara.'],
    sq0: ['Квадрат не бывает отрицательным: он лежит от нуля до единицы.', 'A square is never negative: it lies between zero and one.', 'Kvadrat manfiy bo‘lmaydi: u noldan birgacha.'],
    damped: ['Колебание здесь умножено на величину, которая идёт к нулю, поэтому оно гаснет.', 'The oscillation is multiplied by a quantity that goes to zero here, so it dies out.', 'Tebranish bu yerda nolga boradigan miqdorga ko‘paytirilgan, shuning uchun u so‘nadi.'],
    exists: ['Проверьте, успокаивается ли функция: колебания, которые не затухают, предела не дают.', 'Check whether the function settles down: oscillations that do not die out give no limit.', 'Funksiya tinchlanadimi, tekshiring: so‘nmaydigan tebranishlar limit bermaydi.'],
  };

  /* ------------------------------------ вопрос и проверка ------------------------------------ */
  const partData = () => MC.limitPartData || null;
  /** Уровень вопроса по серии: 0–1 верных — простой, 2–3 — средний, дальше — трудный. */
  const levelOf = (s) => (s < 2 ? 1 : s < 4 ? 2 : 3);
  function question(sk, seed, lv) { return Object.assign({ type: 'lim', wrongs: [], steps: [] }, sk.gen(rnd(seed), lv)); }
  const right = (q, lang) => (q.type === 'pick' ? loc(q.opts[q.i], lang) : q.type === 'expr' ? '$' + locTex(tx(q.src, q.vars), lang) + '$' : '$' + E.limTex(res(q.v), lang) + '$');
  const PARSE = {
    parse: ['Запись не прочиталась. Проверьте скобки и знаки. Ошибкой это не считается.', 'The entry could not be read. Check the brackets and signs. It is not counted as a mistake.', 'Yozuv o‘qilmadi. Qavs va belgilarni tekshiring. Bu xato hisoblanmaydi.'],
    vars: [(v) => 'Здесь нужно выражение через ' + v + '.', (v) => 'An expression in ' + v + ' is expected here.', (v) => 'Bu yerda ' + v + ' orqali ifoda kerak.'],
    num: ['Здесь нужно число.', 'A number is expected here.', 'Bu yerda son kerak.'],
    rough: ['Похоже на верное, но округлено слишком грубо. Запишите дробью, корнем или степенью — или дайте не меньше трёх значащих цифр. Ошибкой это не считается.', 'This looks right but is rounded too coarsely. Write a fraction, a root or a power, or give at least three significant digits. It is not counted as a mistake.', 'To‘g‘riga o‘xshaydi, lekin juda qo‘pol yaxlitlangan. Kasr, ildiz yoki daraja ko‘rinishida yozing yoki kamida uchta qiymatli raqam bering. Bu xato hisoblanmaydi.'],
  };
  /** 0,33 вместо 1/3: правильное округление до двух значащих цифр. Просим точнее, серию не сбрасываем. */
  function coarse(s, v) {
    const m = /^[-+−]?(\d*)[.,](\d+)$/.exec(s.replace(/\s/g, ''));
    return !!m && (m[1] + m[2]).replace(/^0+/, '').length === 2 && Math.abs(v - Number(s.replace(/\s/g, '').replace(',', '.').replace('−', '-'))) <= 0.5000001 * 10 ** -m[2].length;
  }
  /** Причина ошибки: код из WHY или готовая строка на трёх языках. */
  const whyT = (w, lang) => pick(Array.isArray(w) ? w : WHY[w], lang);
  /** {ok} | {parse: сообщение} | {ok: false, why} — опечатка отделена от ошибки. */
  function check(q, input, lang) {
    if (q.type === 'pick') return { ok: Number(input) === q.i, why: q.why ? pick(q.why, lang) : null };
    const s = String(input == null ? '' : input).trim().replace(/^=\s*/, '');
    if (!s) return { parse: '' };
    if (q.type === 'expr') {
      const vars = q.vars || ['x'];
      const c = X.compile(S.typed(s), vars);
      if (!c.ok) return { parse: X.compile(S.typed(s), ['x', 'y', 'n', 'h', 't', 'k']).ok ? pick(PARSE.vars, lang)(vars.join(', ')) : pick(PARSE.parse, lang) };
      const same = (src) => { const w = X.compile(src, vars); return E.sameFn((p) => c.eval(p), (p) => w.eval(p), vars, q.range || [0.2, 3]); };
      if (same(q.src)) return { ok: true };
      const w = q.wrongs.find(([v]) => same(v));
      return { ok: false, why: w ? whyT(w[1], lang) : same('-(' + q.src + ')') ? pick(WHY.sign, lang) : null };
    }
    const z = E.readLim(s);
    if (!z) return { parse: pick(PARSE.parse, lang) };
    const t = res(q.v);
    if (q.type === 'num' && z.kind !== 'num') return { parse: pick(PARSE.num, lang) };
    if (z.kind === t.kind && (z.kind !== 'num' || E.close(z.v, t.v, s))) return { ok: true };
    const near = (a, b) => (typeof b === 'number' ? z.kind === 'num' && Math.abs(z.v - b) < 1e-6 * Math.max(1, Math.abs(b)) : z.kind === b);
    const w = q.wrongs.find(([v]) => near(z, v));
    if (!w && z.kind === 'num' && t.kind === 'num' && coarse(s, t.v)) return { parse: pick(PARSE.rough, lang) };
    let why = w ? w[1] : null;
    if (!why && z.kind === 'num' && t.kind === 'num' && t.v) why = Math.abs(z.v + t.v) < 1e-9 ? 'sign' : Math.abs(z.v * t.v - 1) < 1e-9 && q.type === 'lim' ? 'flip' : Math.abs(z.v / t.v - 2) < 1e-9 || Math.abs(z.v / t.v - 0.5) < 1e-9 ? 'half' : null;
    if (!why && (z.kind === 'inf' || z.kind === '-inf') && (t.kind === 'inf' || t.kind === '-inf')) why = 'noinf';
    return { ok: false, why: why ? whyT(why, lang) : null };
  }

  /* ------------------------------------ прогресс ------------------------------------ */
  const KEY = 'limit-skills';
  const all = () => MC.storage.get(KEY, null) || {};
  const recOf = (id) => Object.assign({ s: 0, m: 0, n: 0, ok: 0 }, all()[id]);
  function mark(id, ok, goal = GOAL) {
    const a = all();
    const r = recOf(id);
    r.n++;
    if (ok) { r.ok++; r.s++; if (r.s >= goal) r.m = 1; } else r.s = 0;
    a[id] = r;
    MC.storage.set(KEY, a);
    return r;
  }
  /** Сколько навыков приёма освоено: [m, всего]; всего — из SIZE, чтобы карта не грузила данные всех приёмов. */
  const SIZE = { look: 5, algebra: 6, sides: 6, infty: 6, trig: 5, expo: 6, lhop: 5, eps: 5, seq: 5, dq: 5, path: 5, squeeze: 5 };
  const doneOf = (kind) => { const a = all(); return Object.keys(a).filter((k) => k.startsWith(kind + '.') && !k.endsWith('.mix') && a[k].m).length; };

  const T = {
    nav: ['Навыки приёма', 'Skills of the technique', 'Usul ko‘nikmalari'], mix: ['Вперемешку', 'All mixed', 'Aralash'],
    mixR: ['Все навыки приёма подряд и без названий: сначала узнайте, что здесь нужно сделать. Так и бывает в настоящей задаче.', 'All the skills in a row and without names: first recognise what has to be done. That is how it is in a real problem.', 'Usulning barcha ko‘nikmalari ketma-ket va nomsiz: avval nima qilish kerakligini aniqlang. Haqiqiy masalada ham shunday bo‘ladi.'],
    rule: ['Правило', 'The rule', 'Qoida'], ex: ['Пример с решением', 'A worked example', 'Yechimli misol'], exNew: ['Другой пример', 'Another example', 'Boshqa misol'],
    check: ['Проверить', 'Check', 'Tekshirish'], show: ['Показать решение', 'Show the solution', 'Yechimni ko‘rsatish'], next: ['Следующий вопрос', 'Next question', 'Keyingi savol'],
    skip: ['Другой вопрос', 'Another question', 'Boshqa savol'], ans: ['Ответ', 'Answer', 'Javob'], sol: ['Решение', 'Solution', 'Yechim'], you: ['Вы ввели', 'You entered', 'Siz kiritdingiz'],
    ok: ['Верно.', 'Correct.', 'To‘g‘ri.'], bad: ['Неверно.', 'Not correct.', 'Noto‘g‘ri.'], again: ['Исправьте ответ или посмотрите решение.', 'Correct the answer or look at the solution.', 'Javobni tuzating yoki yechimni ko‘ring.'],
    shown: ['Разберите решение и попробуйте следующий вопрос: серия начнётся заново.', 'Work through the solution and try the next question: the series starts again.', 'Yechimni o‘rganing va keyingi savolga o‘ting: ketma-ketlik boshidan boshlanadi.'],
    streak: [(s, g) => 'Подряд верно: ' + s + ' из ' + g, (s, g) => 'Correct in a row: ' + s + ' of ' + g, (s, g) => 'Ketma-ket to‘g‘ri: ' + g + ' tadan ' + s],
    done: ['навык освоен', 'skill mastered', 'ko‘nikma egallandi'], doneMsg: ['Навык освоен: ' + GOAL + ' верных ответов подряд.', 'Skill mastered: ' + GOAL + ' correct answers in a row.', 'Ko‘nikma egallandi: ketma-ket ' + GOAL + ' ta to‘g‘ri javob.'],
    go: ['Следующий навык', 'Next skill', 'Keyingi ko‘nikma'], solve: ['К задачам приёма', 'To the problems', 'Usul masalalariga'], ask: ['Спросить наставника', 'Ask the tutor', 'Ustozdan so‘rash'],
    level: [(n) => 'сложность ' + n + ' из 3', (n) => 'difficulty ' + n + ' of 3', (n) => 'qiyinlik: 3 dan ' + n], none: ['нет', 'none', 'yo‘q'],
    prog: [(m, n) => 'навыков освоено: ' + m + ' из ' + n, (m, n) => 'skills mastered: ' + m + ' of ' + n, (m, n) => 'egallangan ko‘nikmalar: ' + n + ' tadan ' + m],
    quote: [(n, q, a) => 'Навык «' + n + '». Вопрос: ' + q + (a ? ' Мой ответ: ' + a + '.' : '') + ' Объясни, как рассуждать, не называя ответ сразу.', (n, q, a) => 'Skill “' + n + '”. Question: ' + q + (a ? ' My answer: ' + a + '.' : '') + ' Explain how to reason without giving the answer at once.', (n, q, a) => '«' + n + '» ko‘nikmasi. Savol: ' + q + (a ? ' Mening javobim: ' + a + '.' : '') + ' Javobni darrov aytmasdan, qanday fikrlashni tushuntir.'],
  };

  // Знак препинания — внутрь формулы (иначе он один уходит на новую строку), равенства через \qquad — отдельными формулами.
  const tidy = (s) => String(s).replace(/\$([^$]+)\$/g, (_, f) => '$' + f.replace(/,\s*\\qquad\s*/g, ',$' + '\u2003$') + '$').replace(/\$([^$\u2003]+)\$([.,;:])/g, (_, f, c) => '$' + f + (c === ',' ? '{,}' : c === ':' ? '{:}' : c) + '$');

  /* ------------------------------------ интерфейс навыков ------------------------------------ */
  function mount(host, data, lang) {
    const H = MC.h;
    const t = (k) => ((data.t && data.t[k]) || T[k])[ix(lang)]; // у страницы могут быть свои слова
    const rich = (s) => MC.fig.rich(tidy(loc(s, lang)));
    const seedNew = () => Math.floor(Math.random() * 4294967296);
    const items = data.skills.concat({ id: 'mix', n: T.mix, r: (data.t && data.t.mixR) || T.mixR, mix: true });
    const idOf = (s) => data.kind + '.' + s.id;
    const goalOf = (s) => (s.mix ? MIXGOAL : GOAL);
    const open = MC.storage.get('limit-skill-open', {}) || {};
    let cur = items.find((s) => s.id === open[data.kind]) || items.find((s) => !recOf(idOf(s)).m) || items[0];
    let q = null; // {sk, Q, state: 'ask' | 'ok' | 'shown', first}
    let last = '';
    const nav = H('div', { class: 'lp-nav', role: 'tablist', 'aria-label': t('nav'), 'aria-orientation': 'vertical' });
    const body = H('div', { class: 'lp-body', role: 'tabpanel', id: 'lp-panel' });
    const dots = (r, g) => H('span', { class: 'lp-dots', 'aria-hidden': 'true' }, Array.from({ length: g }, (_, i) => H('i', { class: r.m || i < r.s ? 'on' : null })));
    function paintNav() {
      nav.replaceChildren(...items.map((s, i) => {
        const r = recOf(idOf(s));
        const b = H('button', { type: 'button', role: 'tab', id: 'lp-t-' + s.id, 'aria-controls': 'lp-panel', 'aria-selected': String(s === cur), tabindex: s === cur ? '0' : '-1', class: r.m ? 'done' : null },
          H('span', { class: 'lp-no' }, r.m ? MC.ui.icon('check') : s.mix ? MC.ui.icon('reset') : String(i + 1)), H('span', { class: 'lp-nm' }, rich(s.n), r.m ? H('small', null, t('done')) : dots(r, goalOf(s))));
        b.addEventListener('click', () => choose(s));
        b.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); choose(items[(items.indexOf(cur) + d + items.length) % items.length]); nav.querySelector('[aria-selected="true"]').focus(); });
        return b;
      }));
      body.setAttribute('aria-labelledby', 'lp-t-' + cur.id);
      paintMap();
    }
    function choose(s) { cur = s; open[data.kind] = s.id; MC.storage.set('limit-skill-open', open); fresh(); paintNav(); draw(); }
    function fresh() {
      const lv = levelOf(recOf(idOf(cur)).s);
      for (let i = 0; i < 12; i++) {
        const seed = seedNew();
        const sk = cur.mix ? data.skills[seed % data.skills.length] : cur;
        const Q = question(sk, seed, cur.mix ? 2 + (seed % 2) : lv);
        const key = sk.id + JSON.stringify([Q.tex, Q.ask, Q.v, Q.table, Q.id]);
        q = { sk, Q, lv, state: 'ask', first: true, val: '' };
        if (key !== last) { last = key; return; }
      }
    }
    const stepsEl = (Q) => H('div', { class: 'lp-steps' }, H('ol', null, Q.steps.filter((s) => loc(s, lang) !== right(Q, lang)).map((s) => H('li', null, H('div', null, rich(s))))), H('p', { class: 'lp-ans' }, H('b', null, t('ans') + ': '), rich(right(Q, lang))));
    const askEl = (sk, Q) => [H('p', { class: 'lp-ask' }, rich(Q.ask || sk.ask)), Q.tex ? H('div', { class: 'lp-tex' }, chunks(pick(Q.tex, lang)).map((c) => MC.math.tex(locTex(c, lang), true))) : null, Q.table ? tableEl(Q.table) : null, Q.pic ? picEl(Q) : null];
    const picEl = (Q) => { const e = H('div', { class: 'ls-stage lm-fig lp-pic' }); const put = () => e.replaceChildren(Q.pic(Math.min(640, e.clientWidth || body.clientWidth - 24 || 320), lang)); put(); if (root.requestAnimationFrame) root.requestAnimationFrame(put); return e; };
    const tableEl = (rows) => H('div', { class: 'table-wrap' }, H('table', { class: 'data lp-tab' }, H('tbody', null, rows.map((r) => H('tr', null, r.map((c, i) => H(i ? 'td' : 'th', null, rich('$' + c + '$'))))))));
    function example(sk) {
      let seed = 7;
      const box = H('div');
      const put = () => { const Q = question(sk, seed, 1); box.replaceChildren(...askEl(sk, Q).filter(Boolean), stepsEl(Q)); };
      const d = H('details', { class: 'lp-ex' }, H('summary', null, t('ex')), box, H('p', null, MC.ui.button(t('exNew'), { small: true, icon: 'reset', onclick: () => { seed = seedNew(); put(); } })));
      d.addEventListener('toggle', () => { if (d.open && !box.childNodes.length) put(); });
      return d;
    }
    const goTo = (s) => { const b = MC.ui.button(t('go') + ': ', { small: true, icon: 'arrow', onclick: () => choose(s) }); b.append(rich(s.n)); return b; };
    function draw(focus) {
      const { sk, Q } = q;
      const id = idOf(cur);
      const rec = recOf(id);
      const goal = goalOf(cur);
      const fb = H('div', { class: 'lp-fb', 'aria-live': 'polite' });
      const meta = H('p', { class: 'lp-meta' });
      const paintMeta = () => { const r = recOf(id); meta.replaceChildren(...[dots(r, goal), H('span', null, r.m ? t('done') : t('streak')(Math.min(r.s, goal), goal)), cur.mix ? null : H('span', { class: 'lp-lv' }, t('level')(q.lv))].filter(Boolean)); };
      const acts = H('div', { class: 'lp-acts' });
      const entry = H('div', { class: 'lp-in' });
      let inp = null;
      const opts = [];
      const askTutor = () => MC.assistant.ask(t('quote')(pick(sk.n, lang), loc(Q.ask || sk.ask, lang) + (Q.tex ? ' $' + locTex(pick(Q.tex, lang), lang) + '$' : ''), Q.type === 'pick' ? '' : q.val));
      const say = (cls, ...ch) => { fb.className = 'lp-fb tr-msg ' + cls; fb.replaceChildren(...ch.filter(Boolean)); };
      function buttons() {
        const B = (k, o, fn) => MC.ui.button(t(k), Object.assign({ small: true, onclick: fn }, o));
        const tutor = MC.assistant ? B('ask', { icon: 'chat' }, askTutor) : null;
        const a = q.state === 'ask'
          ? [Q.type === 'pick' ? null : B('check', { kind: 'primary' }, go), B('show', { icon: 'eye' }, reveal), B('skip', { icon: 'reset' }, next), tutor]
          : [B('next', { kind: 'primary', icon: 'arrow' }, next), tutor];
        acts.replaceChildren(...a.filter(Boolean));
      }
      function finish() {
        [inp, ...opts, ...entry.querySelectorAll('button')].forEach((x) => { if (x) x.disabled = true; });
        buttons();
        paintNav();
        paintMeta();
        const n = acts.querySelector('button');
        if (n) n.focus({ preventScroll: true });
      }
      function go() {
        const r = check(Q, q.val, lang);
        if ('parse' in r) { if (inp) inp.focus(); return r.parse ? say('info', H('p', null, rich(r.parse))) : null; }
        if (!r.ok) {
          if (q.first) { mark(id, false, goal); q.first = false; paintNav(); paintMeta(); }
          if (Q.type === 'pick') { q.state = 'shown'; opts.forEach((o, i) => o.classList.toggle('right', i === Q.i)); say('bad', H('p', null, H('b', null, t('bad') + ' '), r.why ? rich(r.why) : null), stepsEl(Q)); return finish(); }
          say('bad', H('p', null, H('b', null, t('bad') + ' '), r.why ? rich(r.why + ' ') : null, r.why ? null : t('again')));
          inp.setAttribute('aria-invalid', 'true');
          return inp.focus();
        }
        const was = recOf(id).m;
        if (q.first) mark(id, true, goal);
        q.state = 'ok';
        const m = !was && recOf(id).m;
        const nx = items[items.indexOf(cur) + 1];
        say('ok', H('p', null, H('b', null, t('ok') + ' '), rich(right(Q, lang))),
          m && !cur.mix ? H('p', null, t('doneMsg') + ' ', nx ? goTo(nx) : null) : null,
          m && cur.mix ? H('p', null, H('a', { class: 'link', href: '#order' }, t('solve'))) : null,
          H('details', { class: 'lp-sol' }, H('summary', null, t('sol')), stepsEl(Q)));
        return finish();
      }
      function reveal() {
        if (q.first) { mark(id, false, goal); q.first = false; }
        q.state = 'shown';
        say('info', stepsEl(Q), H('p', { class: 'tr-note-small' }, t('shown')));
        finish();
      }
      function next() { fresh(); draw(true); }
      if (Q.type === 'pick') {
        entry.append(H('div', { class: 'lp-opts', role: 'group' }, Q.opts.map((o, i) => { const b = H('button', { type: 'button', class: 'lp-opt' }, rich(o)); b.addEventListener('click', () => { q.val = i; b.classList.add('chosen'); go(); }); opts.push(b); return b; })));
      } else {
        inp = H('input', { type: 'text', class: 'tk-txt', 'aria-label': t('ans'), autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', translate: 'no', enterkeyhint: 'done' });
        const pv = H('p', { class: 'lp-pv' });
        const preview = () => {
          q.val = inp.value;
          inp.removeAttribute('aria-invalid');
          const s = inp.value.trim();
          let z = null;
          if (Q.type === 'expr') { const c = X.compile(S.typed(s), Q.vars || ['x']); z = c.ok ? X.toTeX(c.ast, lang === 'en' ? '.' : ',') : null; } else { const c = E.readLim(s); z = c && c.kind === 'num' ? X.toTeX(c.ast, lang === 'en' ? '.' : ',') : c ? E.limTex(c, lang) : null; }
          pv.replaceChildren(...(s && z ? [t('you') + ': ', MC.math.tex(locTex(z, lang), false)] : []));
        };
        inp.addEventListener('input', preview);
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
        const chip = (l, v, aria) => { const b = H('button', { type: 'button', class: 'tr-key', 'aria-label': aria || l }, l); b.addEventListener('click', () => { inp.value = v; preview(); inp.focus(); }); return b; };
        if (q.val) { inp.value = q.val; preview(); }
        entry.append(H('label', { class: 'lp-field' }, H('span', { class: 'tr-label' }, t('ans')), inp));
        if (Q.type === 'lim') entry.append(H('div', { class: 'lp-chips' }, chip('∞', '∞', '+∞'), chip('−∞', '-∞'), chip(t('none'), t('none'))));
        entry.append(pv);
      }
      body.replaceChildren(H('h3', { class: 'lp-h' }, rich(cur.n)), H('p', { class: 'lp-rule' }, cur.mix ? null : H('b', null, t('rule') + '. '), rich(cur.r)));
      if (!cur.mix) body.append(example(cur));
      body.append(H('div', { class: 'lp-q' }, meta, ...askEl(sk, Q).filter(Boolean), entry, acts, fb));
      paintMeta();
      buttons();
      if (focus) { const f = inp || opts[0]; if (f && !(root.matchMedia && root.matchMedia('(pointer: coarse)').matches)) f.focus({ preventScroll: true }); }
      return rec;
    }
    host.replaceChildren(H('div', { class: 'lp' }, nav, body));
    fresh();
    paintNav();
    draw();
  }

  /* ------------------------------------ рисунок приёма ------------------------------------ */
  function kitOf(lang) {
    const C = MC.limitChart;
    const nf = (v) => (MC.limitViews ? MC.limitViews.nf(v, lang, 4) : K.txt(v, lang, 4));
    return { lang, C, nf, tex: (v, d) => K.tex(v, lang, d), txt: (v, d) => K.txt(v, lang, d), S, E };
  }
  function mountScene(host, sc, lang, store) {
    const U = K.ui(lang, store || 'limit-scene:' + partData().kind, sc.init);
    const { H, pref: P, rich, seg, slide, concl } = U;
    const Kt = kitOf(lang);
    const out = H('div', { 'aria-live': 'polite' });
    const ctl = H('div', { class: 'ls-ctl row' });
    const st = H('div', { class: 'ls-stage lm-fig' });
    const lg = H('p', { class: 'lm-leg' }, (sc.legend || []).map(([c, s]) => H('span', null, H('i', { class: c }), rich(loc(s, lang)))));
    const paint = () => { const s = sc.draw(P, Math.min(720, st.clientWidth || 560), Kt); if (s) { s.setAttribute('aria-label', loc(sc.title, lang).replace(/\$/g, '')); st.replaceChildren(s); } };
    function draw() { U.save(); paint(); out.replaceChildren(concl(tidy(loc(sc.say(P, Kt), lang)))); }
    const nd = (o) => (typeof o.d === 'function' ? o.d(P, Kt) : o.d == null ? 2 : o.d);
    function ui() {
      ctl.replaceChildren(...sc.sliders.filter((o) => !o.when || o.when(P)).map((o) => {
        const s = o.map
          ? MC.fig.slider({ label: loc(o.l, lang), min: o.min, max: o.max, step: o.step, value: P[o.k], fmt: (v) => K.txt(o.map(v), lang, nd(o)), oninput: (v) => { P[o.k] = v; draw(); } })
          : slide(loc(o.l, lang), o.min, o.max, o.step, P[o.k], (v) => { P[o.k] = v; draw(); }, nd(o));
        s.el.classList.add('rl-sl');
        return s.el;
      }));
    }
    const segs = (sc.segs || []).map((o) => seg(loc(o.l, lang), o.opts.map(([v, s]) => [v, loc(s, lang)]), () => P[o.k], (v) => { P[o.k] = v; ui(); draw(); }).el);
    host.replaceChildren(H('div', { class: 'rl lm-lab lp-scene' }, H('p', { class: 'lp-sct' }, rich(loc(sc.title, lang))), ...segs, ctl, lg, st, out));
    if (root.ResizeObserver) { let w = 0; new root.ResizeObserver(() => { const n = st.clientWidth; if (n && Math.abs(n - w) > 2) { w = n; paint(); } }).observe(st); }
    ui();
    draw();
  }

  /** Карта приёмов: в разметке — ссылки, здесь — сколько навыков освоено. */
  function paintMap() {
    if (!doc) return;
    const lang = MC.lang || 'ru';
    doc.querySelectorAll('[data-lp]').forEach((e) => { const k = e.getAttribute('data-lp'); const m = doneOf(k); e.textContent = m ? T.prog[ix(lang)](m, SIZE[k]) : ''; e.classList.toggle('all', m >= SIZE[k]); });
  }
  function autoMount() {
    paintMap();
    const D = partData();
    const lang = MC.lang || 'ru';
    const [a, b] = ['lp-skills', 'lp-scene'].map((i) => doc.getElementById(i));
    if (D && a && !a.childNodes.length) mount(a, D, lang);
    if (D && b && !b.childNodes.length) mountScene(b, D.scene, lang);
  }
  if (doc && MC.bus) MC.bus.on('pageready', autoMount);
  MC.limitDrill = { chunks, GOAL, MIXGOAL, SIZE, WHY, T, loc, locTex, tx, poly, mul, kx, sg, par, lim, fr, ptex, rnd, question, right, check, tidy, levelOf, mark, recOf, doneOf, kitOf, mount, mountScene };
})(typeof window !== 'undefined' ? window : globalThis);
