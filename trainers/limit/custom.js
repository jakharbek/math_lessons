/* =====================================================================================
 * Тренажёр «Предел» — «Своя задача» (MC.limitCustom) и настройка общего интерфейса (MC.trainerConf).
 *
 * Интерфейс страницы — trainers/backprop/app.js; здесь — ядро MC.limitTrainer._pure, рисунок MC.limitViews, ключ хранения
 * mc:limit-trainer[:язык], разделы #lm-order и #lm-solve и блоки под шагами задачи (поверхность в 3D, ссылка на лабораторию,
 * разбор по шагам, полная расшифровка, «Что если»).
 *
 * «Своя задача»: функции и точка обычным текстом; пути к точке — по строке «t; t^2».
 *   read(kind, s) → {spec, errs}; write(kind, spec, lang) → запись полей: read(write(spec)) даёт те же данные (тест).
 * «Готовый пример» — данные задач набора, «Случайные числа» — randomGood: новые числа того же вида, пока задачу не примет
 * validate. «Добавить задачу» проверяет её так же, как задачу от ИИ.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const H = (...a) => MC.h(...a);
  const E = MC.limit;
  const R = String.raw;
  const { ix, split, KIND, KDESC } = MC.limitTexts;
  const LG = ['ru', 'en', 'uz'];
  const G = () => MC.limitTrainer._pure;
  const S3 = split({
    title: ['Своя задача', 'Your own problem', 'O‘z masalangiz'],
    sub: ['Впишите свою функцию — тренажёр сделает из неё задачу со всеми шагами и полной расшифровкой.', 'Type your own function — the trainer turns it into a problem with all the steps and the full decoding.', 'O‘z funksiyangizni yozing — trenajyor undan barcha qadamlari va to‘liq ochib berilishi bilan masala yasaydi.'],
    kind: ['Формат', 'Format', 'Format'],
    ready: ['Готовый пример:', 'A ready example:', 'Tayyor misol:'],
    random: ['Случайные числа', 'Random numbers', 'Tasodifiy sonlar'],
    add: ['Добавить задачу', 'Add the problem', 'Masalani qo‘shish'],
    added: ['Задача добавлена в список.', 'The problem is added to the list.', 'Masala ro‘yxatga qo‘shildi.'],
    bad: ['Данные не подходят:', 'The data do not fit:', 'Ma’lumotlar mos emas:'],
    noRand: ['Не получилось подобрать числа — попробуйте ещё раз.', 'No suitable numbers were found — try again.', 'Mos sonlar topilmadi — yana urinib ko‘ring.'],
    format: ['Запись — как на калькуляторе: x^2, sqrt(x+4), sin(3x)/x, exp(2x), ln(1+x).', 'Write as on a calculator: x^2, sqrt(x+4), sin(3x)/x, exp(2x), ln(1+x).', 'Kalkulyatordagidek yozing: x^2, sqrt(x+4), sin(3x)/x, exp(2x), ln(1+x).'],
    name: ['Своя задача: ', 'Your problem: ', 'O‘z masalangiz: '],
    story: ['Функцию задали вы.', 'You chose the function.', 'Funksiyani siz berdingiz.'],
    f_f: ['Функция f(x)', 'Function f(x)', 'f(x) funksiya'],
    f_fxy: ['Функция f(x, y)', 'Function f(x, y)', 'f(x, y) funksiya'],
    f_fn: ['Член последовательности', 'Term of the sequence', 'Ketma-ketlik hadi'],
    h_fn: ['через номер n: (2n+1)/n, 3+4*0.8^n, (-1)^n/n', 'through the number n: (2n+1)/n, 3+4*0.8^n, (-1)^n/n', 'n raqam orqali: (2n+1)/n, 3+4*0.8^n, (-1)^n/n'],
    f_a: ['Точка', 'Point', 'Nuqta'],
    h_a: ['число, к которому идёт x', 'the number x tends to', 'x intiladigan son'],
    h_ai: ['inf или -inf', 'inf or -inf', 'inf yoki -inf'],
    h_aa: ['число, 0+, 0-, inf или -inf', 'a number, 0+, 0-, inf or -inf', 'son, 0+, 0-, inf yoki -inf'],
    f_l: ['Слева от точки, f(x)', 'To the left of the point, f(x)', 'Nuqtadan chapda, f(x)'],
    f_r: ['Справа от точки, f(x)', 'To the right of the point, f(x)', 'Nuqtadan o‘ngda, f(x)'],
    h_r: ['букву k тренажёр попросит найти', 'the trainer will ask to find the letter k', 'k harfini trenajyor topishni so‘raydi'],
    f_c: ['Значение в самой точке', 'Value at the point itself', 'Nuqtaning o‘zidagi qiymat'],
    h_c: ['пусто — не определено', 'empty means undefined', 'bo‘sh — aniqlanmagan'],
    f_base: ['Основание', 'Base', 'Asos'],
    h_base: ['должно идти к 1: 1+2/x', 'must tend to 1: 1+2/x', '1 ga borishi kerak: 1+2/x'],
    f_pow: ['Показатель', 'Exponent', 'Ko‘rsatkich'],
    h_pow: ['должен идти к бесконечности: 3x', 'must tend to infinity: 3x', 'cheksizlikka borishi kerak: 3x'],
    f_eps: ['Точность ε', 'Accuracy ε', 'Aniqlik ε'],
    h_eps: ['от 0,0001 до 2', 'from 0.0001 to 2', '0,0001 dan 2 gacha'],
    f_paths: ['Пути к точке (0; 0)', 'Paths to the point (0, 0)', '(0; 0) nuqtaga yo‘llar'],
    h_paths: ['две или три строки «x; y» через t: «t; t^2»', 'two or three lines “x; y” through t: “t; t^2”', 't orqali ikki yoki uch satr «x; y»: «t; t^2»'],
    f_m: ['Множитель, который гаснет', 'The factor that dies out', 'So‘nuvchi ko‘paytuvchi'],
    f_g: ['Множитель, который колеблется', 'The factor that oscillates', 'Tebranuvchi ko‘paytuvchi'],
    h_g: ['sin(1/x), cos(x)', 'sin(1/x), cos(x)', 'sin(1/x), cos(x)'],
    f_lo: ['Он не меньше', 'It is at least', 'U kamida'],
    f_hi: ['и не больше', 'and at most', 'va ko‘pi bilan'],
    h_trig: ['точка всегда 0', 'the point is always 0', 'nuqta doim 0'],
    wishesPh: ['Например: только корни, круглые ответы, пределы с ловушкой…', 'For example: roots only, round answers, limits with a trap…', 'Masalan: faqat ildizlar, yaxlit javoblar, tuzoqli limitlar…'],
    backupBad: ['Это не файл тренажёра «Предел».', 'This is not a “Limit” practice file.', 'Bu «Limit» mashqining fayli emas.'],
    docTitle: ['Предел: задачи', 'Limit: problems', 'Limit: masalalar'],
    badNum: [(n, s) => n + ': не разобрать число «' + s + '»', (n, s) => n + ': cannot read the number “' + s + '”', (n, s) => n + ': «' + s + '» sonini o‘qib bo‘lmadi'],
    partPh: ['Например: круглые ответы, дробные коэффициенты, с ловушкой…', 'For example: round answers, fractional coefficients, with a trap…', 'Masalan: yaxlit javoblar, kasr koeffitsiyentlar, tuzoqli…'],
    partChips: [['круглые ответы', 'дробные ответы', 'отрицательные числа', 'длиннее обычного', 'с ловушкой'], ['round answers', 'fractional answers', 'negative numbers', 'longer than usual', 'with a trap'], ['yaxlit javoblar', 'kasr javoblar', 'manfiy sonlar', 'odatdagidan uzunroq', 'tuzoqli']],
    chips: [['с корнями', 'круглые ответы', 'предела нет', 'односторонние пределы', 'бесконечный ответ', 'сравнение скоростей', 'с ловушкой'], ['with roots', 'round answers', 'no limit exists', 'one-sided limits', 'an infinite answer', 'comparing speeds', 'with a trap'], ['ildizli', 'yaxlit javoblar', 'limit yo‘q', 'bir tomonli limitlar', 'cheksiz javob', 'tezliklarni solishtirish', 'tuzoqli']],
    space: [['Решение', 'Ответ'], ['Solution', 'Answer'], ['Yechim', 'Javob']],
    memo: [[
      R`Сначала подставьте точку. Число — это ответ. $\frac{c}{0}$ при $c \ne 0$ — бесконечность, смотрите знак с каждой стороны. $\frac00$, $\frac{\infty}{\infty}$, $\infty - \infty$, $0\cdot\infty$, $1^{\infty}$ — неопределённость, выражение нужно преобразовать.`,
      R`Около нуля: $\sin u \sim u$, $\operatorname{tg} u \sim u$, $\ln(1+u) \sim u$, $e^u - 1 \sim u$, $1 - \cos u \sim \frac{u^2}{2}$, $\sqrt{1+u} - 1 \sim \frac{u}{2}$. Заменяют множители, а не слагаемые.`,
      R`На бесконечности: $\ln x \ll x^p \ll e^x$; в дроби остаются старшие степени; $\left(1 + \frac{c}{x}\right)^{x} \to e^{c}$. При $x \to -\infty$ корень $\sqrt{x^2} = -x$.`,
      R`Предел есть, когда левый и правый равны. Правило Лопиталя — только для $\frac00$ и $\frac{\infty}{\infty}$. Два пути с разными ответами доказывают, что предела нет.`,
    ], [
      R`Substitute the point first. A number is the answer. $\frac{c}{0}$ with $c \ne 0$ is infinity, look at the sign on each side. $\frac00$, $\frac{\infty}{\infty}$, $\infty - \infty$, $0\cdot\infty$, $1^{\infty}$ are indeterminate, the expression has to be transformed.`,
      R`Near zero: $\sin u \sim u$, $\tan u \sim u$, $\ln(1+u) \sim u$, $e^u - 1 \sim u$, $1 - \cos u \sim \frac{u^2}{2}$, $\sqrt{1+u} - 1 \sim \frac{u}{2}$. Replace factors, not summands.`,
      R`At infinity: $\ln x \ll x^p \ll e^x$; in a fraction the highest powers remain; $\left(1 + \frac{c}{x}\right)^{x} \to e^{c}$. For $x \to -\infty$ the root $\sqrt{x^2} = -x$.`,
      R`The limit exists when the left and the right ones are equal. L’Hôpital’s rule works only for $\frac00$ and $\frac{\infty}{\infty}$. Two paths with different answers prove that there is no limit.`,
    ], [
      R`Avval nuqtani qo‘ying. Son chiqsa — javob shu. $c \ne 0$ da $\frac{c}{0}$ — cheksizlik, har tomonda ishorasiga qarang. $\frac00$, $\frac{\infty}{\infty}$, $\infty - \infty$, $0\cdot\infty$, $1^{\infty}$ — aniqmaslik, ifodani almashtirish kerak.`,
      R`Nol yaqinida: $\sin u \sim u$, $\operatorname{tg} u \sim u$, $\ln(1+u) \sim u$, $e^u - 1 \sim u$, $1 - \cos u \sim \frac{u^2}{2}$, $\sqrt{1+u} - 1 \sim \frac{u}{2}$. Ko‘paytuvchilar almashtiriladi, qo‘shiluvchilar emas.`,
      R`Cheksizlikda: $\ln x \ll x^p \ll e^x$; kasrda eng yuqori darajalar qoladi; $\left(1 + \frac{c}{x}\right)^{x} \to e^{c}$. $x \to -\infty$ da $\sqrt{x^2} = -x$.`,
      R`Chap va o‘ng limitlar teng bo‘lsa, limit bor. Lopital qoidasi faqat $\frac00$ va $\frac{\infty}{\infty}$ uchun. Turli javobli ikki yo‘l limit yo‘qligini isbotlaydi.`,
    ]],
  });
  const STR = (lang) => S3[LG[ix(lang)]];

  /* ------------------------------------ запись ↔ данные ------------------------------------ */
  const NUM = ['eps', 'lo', 'hi'];
  function read(kind, s, lang) {
    const X = STR(lang);
    const errs = [];
    const spec = {};
    E.FIELDS[kind].forEach((k) => {
      const t0 = String(s[k] == null ? '' : s[k]).trim().replace(/[−–]/g, '-');
      const t = k === 'a' ? t0 : MC.limSeries.typed(t0);
      if (k === 'paths') spec.paths = t.split(/\n+/).map((v) => v.trim()).filter(Boolean);
      else if (NUM.includes(k)) { const x = Number(t.replace(',', '.')); if (!t || !Number.isFinite(x)) errs.push(X.badNum(X['f_' + k], t)); spec[k] = x; }
      else if (k === 'c') spec.c = t || null;
      else spec[k] = t;
    });
    return { spec, errs };
  }
  function write(kind, q, lang) {
    const nf = (v) => (LG[ix(lang)] === 'en' ? String(v) : String(v).replace('.', ','));
    const o = {};
    E.FIELDS[kind].forEach((k) => { o[k] = k === 'paths' ? q.paths.join('\n') : NUM.includes(k) ? nf(q[k]) : q[k] == null ? '' : String(q[k]); });
    return o;
  }
  const presetsOf = (kind, lang) => G().bankProblems(LG[ix(lang)]).filter((p) => p.kind === kind);
  /** Короткое имя задачи простым текстом: оно стоит и на кнопках. */
  function short(kind, q) {
    const to = (a) => (a == null ? '' : ', x → ' + String(a).replace('inf', '∞').replace('-', '−'));
    const t = { sides: () => q.l + ' | ' + q.r + to(q.a), expo: () => '(' + q.base + ')^(' + q.pow + ')' + to(q.a), squeeze: () => '(' + q.m + ') · ' + q.g + to(q.a), seq: () => q.f + ', n → ∞', path: () => q.f + ', (x; y) → (0; 0)', trig: () => q.f + to('0') };
    const s = (t[kind] || (() => q.f + to(q.a)))();
    return s.length > 60 ? s.slice(0, 59) + '…' : s;
  }
  function make(kind, spec, lang) {
    const X = STR(lang);
    return G().validate({ kind, level: 2, title: X.name, story: X.story, idea: KDESC[LG[ix(lang)]][kind], [kind]: spec }, LG[ix(lang)], { source: 'custom' });
  }
  function problemOf(kind, s, lang) {
    const r = read(kind, s, lang);
    if (r.errs.length) return { ok: false, errors: r.errs };
    const v = make(kind, r.spec, lang);
    if (v.ok) v.problem.title = STR(lang).name + short(kind, v.problem[kind]);
    else v.errors = v.errors.map((e) => String(e).replace(/^\w+:\s+/, ''));
    return v;
  }

  /* ------------------------------------ случайные числа ------------------------------------ */
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (v) => v[rnd(v.length)];
  const nz = (m) => (1 + rnd(m)) * (rnd(2) ? 1 : -1);
  /** Многочлен текстом: [6, −5, 1] → «x^2-5x+6». */
  function poly(c) {
    let s = '';
    for (let i = c.length - 1; i >= 0; i--) {
      if (!c[i]) continue;
      const m = i ? (i > 1 ? 'x^' + i : 'x') : '';
      const k = Math.abs(c[i]);
      s += (c[i] < 0 ? '-' : s ? '+' : '') + (k === 1 && m ? '' : k) + m;
    }
    return s || '0';
  }
  const br = (c) => { const s = poly(c); return /^\w+$/.test(s) ? s : '(' + s + ')'; };
  const mul = (a, b) => { const o = Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] += x * y; })); return o; };
  const k$ = (k, t) => (k === 1 ? t : k === -1 ? '-' + t : k + t);
  const RAND = {
    look() {
      const [a, k] = [nz(4), 1 + rnd(4)];
      return pick([() => ({ f: '(' + poly([-a * a, 0, 1]) + ')/(' + poly([-a, 1]) + ')', a: String(a) }), () => ({ f: 'sin(' + k$(k, 'x') + ')/x', a: '0' }), () => ({ f: k$(k, 'x') + '/abs(x)+x', a: '0' }), () => ({ f: k + '/(' + poly([-a, 1]) + ')^2', a: String(a) }), () => ({ f: '(' + poly(mul([-a, 1], [nz(3), k])) + ')/(' + poly([-a, 1]) + ')', a: String(a) })])();
    },
    algebra() {
      const a = nz(4);
      return pick([() => { let [b, c] = [nz(4), nz(4)]; if (b === a) b = -a; if (c === a) c = -a; if (b === c) c = a + (a === -1 ? 2 : 1); return { f: '(' + poly(mul([-a, 1], [-b, pick([1, 1, 2])])) + ')/(' + poly(mul([-a, 1], [-c, 1])) + ')', a: String(a) }; }, () => { const q = 1 + rnd(4); return { f: '(sqrt(' + poly([q * q, pick([1, 1, 2, -1])]) + ')-' + q + ')/' + pick(['x', '(2x)']), a: '0' }; }, () => { const [q, m] = [1 + rnd(3), 2 + rnd(5)]; return { f: '(' + poly([-m, 1]) + ')/(sqrt(' + poly([q * q - m, 1]) + ')-' + q + ')', a: String(m) }; }])();
    },
    sides() {
      const a = nz(3);
      const ln = () => poly([rnd(9) - 4, nz(3)]);
      return pick([() => ({ l: ln(), r: ln(), c: String(rnd(7) - 3), a: String(a) }), () => ({ l: poly([-a * a, 0, 1]).replace(/^(.*)$/, '($1)/(' + poly([-a, 1]) + ')'), r: poly([nz(4), 1]), c: pick([null, String(2 * a)]), a: String(a) }), () => ({ l: poly([rnd(7) - 3, 0, 1]), r: 'k*x' + pick(['+1', '-1', '+2']), c: null, a: String(a) })])();
    },
    infty() {
      return pick([() => ({ f: '(' + poly([rnd(9) - 4, nz(5), 1 + rnd(5)]) + ')/(' + poly([1 + rnd(4), rnd(3), 1 + rnd(4)]) + ')', a: pick(['inf', '-inf']) }), () => ({ f: '(' + poly([nz(6), 1 + rnd(6)]) + ')/(' + poly([1 + rnd(5), nz(3), 1 + rnd(4)]) + ')', a: 'inf' }), () => { const m = 1 + rnd(4); return { f: 'sqrt(' + poly([rnd(6), 1 + rnd(5), m * m]) + ')/(' + poly([nz(5), 1 + rnd(3)]) + ')', a: pick(['inf', '-inf']) }; }, () => ({ f: 'sqrt(' + poly([0, 2 * nz(5), 1]) + ')-x', a: 'inf' })])();
    },
    trig() {
      const k = 1 + rnd(5);
      const m = 1 + ((k + rnd(4)) % 5); // не равно k: отношение одинаковых множителей неинтересно
      const s = (v) => k$(v, 'x');
      return { f: pick([`sin(${s(k)})/sin(${s(m)})`, `(1-cos(${s(k)}))/x^2`, `ln(1+${s(k)})/(exp(${s(m)})-1)`, `tan(${s(k)})/(${s(m)})`, `(1-cos(${s(k)}))/(x*sin(${s(m)}))`, `(exp(${s(k)})-1)/sin(${s(m)})`]) };
    },
    expo() {
      const [k, m] = [nz(4), 1 + rnd(3)];
      return pick([() => ({ base: '1' + (k < 0 ? '-' : '+') + Math.abs(k) + '/x', pow: k$(m, 'x'), a: 'inf' }), () => ({ base: br([k, 1]) + '/' + br([k + nz(3), 1]), pow: k$(m, 'x'), a: 'inf' }), () => ({ base: '1' + (k < 0 ? '-' : '+') + k$(Math.abs(k), 'x'), pow: m + '/x', a: '0' })])();
    },
    lhop() {
      const [k, m] = [1 + rnd(4), 1 + rnd(4)];
      const s = (v) => k$(v, 'x');
      return pick([{ f: `(exp(${s(k)})-1)/sin(${s(m)})`, a: '0' }, { f: `(exp(${s(k)})-1-${s(k)})/x^2`, a: '0' }, { f: `(1-cos(${s(k)}))/(${m === 1 ? '' : m}x^2)`, a: '0' }, { f: `${k === 1 ? '' : k + '*'}ln(x)/(${s(m)})`, a: 'inf' }, { f: 'x^2/exp(' + s(k) + ')', a: 'inf' }, { f: `(${poly([-1, 0, 0, 1])})/(${poly([-m, m])})`, a: '1' }]);
    },
    eps() { return Object.assign(pick([() => ({ f: poly([rnd(9) - 4, nz(5)]), a: String(nz(4)) }), () => ({ f: poly([0, 0, 1]), a: String(1 + rnd(4)) })])(), { eps: pick([0.5, 0.3, 0.2, 0.1, 0.05, 0.01]) }); },
    seq() {
      const n = (s) => s.replace(/x/g, 'n');
      return Object.assign({ f: pick([() => '(' + n(poly([nz(5), 1 + rnd(4)])) + ')/(' + n(poly([1 + rnd(4), 1])) + ')', () => (1 + rnd(5)) + '+' + (1 + rnd(5)) + '*0.' + (3 + rnd(6)) + '^n', () => (1 + rnd(4)) + '+(-1)^n/' + pick(['n', '(2n)']), () => '(-1)^n*n/(n+' + (1 + rnd(3)) + ')'])() }, { eps: pick([0.1, 0.05, 0.02, 0.01]) });
    },
    dq() { return pick([() => ({ f: poly([rnd(5) - 2, rnd(5) - 2, 1 + rnd(3)]), a: String(nz(4)) }), () => ({ f: (1 + rnd(4)) + '/x', a: String(nz(4)) }), () => ({ f: 'sqrt(x)', a: pick(['1', '4', '9']) }), () => ({ f: 'x^3', a: String(nz(2)) })])(); },
    path() {
      const [k, m] = [1 + rnd(3), nz(3)];
      return pick([{ f: k$(k, 'x') + '*y/(x^2+y^2)', paths: ['t; 0', 't; ' + k$(m, 't')] }, { f: '(x^2-' + (k === 1 ? '' : k) + 'y^2)/(x^2+y^2)', paths: ['t; 0', '0; t'] }, { f: k$(k, 'x') + '^2*y/(x^4+y^2)', paths: ['t; ' + k$(m, 't'), 't; t^2'] }, { f: 'x^2*y/(x^2+' + (k === 1 ? '' : k) + 'y^2)', paths: ['t; 0', 't; ' + k$(m, 't'), 't^2; t'] }]);
    },
    squeeze() { const k = 1 + rnd(4); return Object.assign(pick([{ m: k$(k, 'x') + '^2', g: 'sin(' + (1 + rnd(3)) + '/x)', a: '0' }, { m: k$(nz(4), 'x'), g: 'cos(1/x)', a: '0' }, { m: k + '/x', g: 'sin(' + k$(1 + rnd(3), 'x') + ')', a: 'inf' }]), { lo: -1, hi: 1 }); },
  };
  const randomSpec = (kind) => RAND[kind]();
  function randomGood(kind, lang) {
    for (let k = 0; k < 80; k++) { const q = randomSpec(kind); if (make(kind, q, lang).ok) return write(kind, q, lang); }
    return null;
  }

  function panel(ctx) {
    const lang = ctx.lang || MC.lang || 'ru';
    const X = STR(lang);
    const PART = MC.limitPart;
    const kinds = PART ? [PART.kind] : E.KINDS;
    const KEYC = (PART ? PART.id : 'limit') + '-custom' + (ix(lang) ? ':' + LG[ix(lang)] : '');
    const st = Object.assign({ kind: PART ? PART.kind : 'algebra', d: {} }, MC.storage.get(KEYC, null) || {});
    if (!kinds.includes(st.kind)) st.kind = PART ? PART.kind : 'algebra';
    const preset = (i) => write(st.kind, presetsOf(st.kind, lang)[i][st.kind], lang);
    const data = () => (st.d[st.kind] = Object.assign(preset(0), st.d[st.kind] || {}));
    const keep = () => MC.storage.set(KEYC, st);
    const el = H('details', { class: 'nn-custom tr-card cn-custom tk-custom em-custom ls-custom lm-custom' });
    const body = H('div', { class: 'nn-custom-in' });
    el.append(H('summary', { class: 'nn-custom-sum' }, H('b', null, X.title), H('span', { class: 'tr-note-small' }, ' — ' + X.sub)), body);
    const msg = H('div', { class: 'nn-custom-msg', 'aria-live': 'polite' });
    const say = (cls, ...ch) => { msg.className = 'nn-custom-msg tr-msg ' + cls; msg.replaceChildren(...ch); };
    const fail = (errs) => say('bad', H('b', null, X.bad), H('ul', null, errs.map((e) => H('li', null, MC.fig.rich(e)))));
    const clear = () => { msg.replaceChildren(); msg.className = 'nn-custom-msg'; };
    function render() {
      const s = data();
      const common = { spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', translate: 'no' };
      const wrap = (e, f, h) => H('label', { class: 'tk-cf' }, H('span', { class: 'tr-label' }, X['f_' + f]), e, h && X['h_' + h] ? H('small', null, X['h_' + h]) : null);
      const line = (k, f = k, h = f) => { const i = H('input', Object.assign({ class: 'tk-txt', type: 'text', value: s[k] == null ? '' : String(s[k]), 'aria-label': X['f_' + f] }, common)); i.addEventListener('input', () => { s[k] = i.value; keep(); }); i.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); }); return wrap(i, f, h); };
      const area = (k, n) => { const i = H('textarea', Object.assign({ class: 'tk-txt em-ta', rows: String(n), 'aria-label': X['f_' + k] }, common)); i.value = s[k] || ''; i.addEventListener('input', () => { s[k] = i.value; keep(); }); return wrap(i, k, k); };
      const F = {
        infty: () => [line('f'), line('a', 'a', 'ai')],
        trig: () => [line('f', 'f', 'trig')],
        sides: () => [line('l'), line('r'), line('c'), line('a')],
        expo: () => [line('base'), line('pow'), line('a', 'a', 'aa')],
        lhop: () => [line('f'), line('a', 'a', 'aa')],
        eps: () => [line('f'), line('a'), line('eps')],
        seq: () => [line('f', 'fn'), line('eps')],
        path: () => [line('f', 'fxy'), area('paths', 3)],
        squeeze: () => [line('m'), line('g'), line('lo'), line('hi'), line('a', 'a', 'aa')],
      }[st.kind] || (() => [line('f'), line('a')]);
      const KN = KIND[LG[ix(lang)]];
      const sel = H('select', { class: 'nn-select', 'aria-label': X.kind }, kinds.map((k) => H('option', { value: k, selected: k === st.kind ? '' : null }, KN[k])));
      sel.addEventListener('change', () => { st.kind = sel.value; clear(); keep(); render(); });
      const put = (d) => { st.d[st.kind] = d; clear(); keep(); render(); };
      const ready = H('div', { class: 'nn-custom-btns' }, H('span', { class: 'tr-label' }, X.ready), presetsOf(st.kind, lang).map((p, i) => MC.ui.button(p.title, { small: true, onclick: () => put(preset(i)) })));
      const rand = MC.ui.button(X.random, { small: true, icon: 'reset', onclick: () => { const r = randomGood(st.kind, lang); if (!r) say('bad', X.noRand); else put(r); } });
      const add = MC.ui.button(X.add, { kind: 'primary', icon: 'plus', onclick: submit });
      body.replaceChildren(...(PART ? [] : [H('label', { class: 'cn-cf' }, H('span', { class: 'tr-label' }, X.kind), sel)]), H('p', { class: 'tr-note-small' }, MC.fig.rich(KDESC[LG[ix(lang)]][st.kind])), ready, H('p', { class: 'tr-note-small' }, X.format), H('div', { class: 'tk-cfs em-cfs' }, F()), H('div', { class: 'nn-custom-btns' }, rand, add), msg);
    }
    function submit() {
      const r = problemOf(st.kind, data(), lang);
      if (!r.ok) return fail(r.errors);
      say('ok', H('span', null, X.added));
      return ctx.add([r.problem]);
    }
    el.addEventListener('toggle', () => { if (el.open && !body.childNodes.length) render(); });
    return el;
  }
  MC.limitCustom = { panel, STR: S3, read, write, problemOf, presetsOf, randomSpec, randomGood, short };

  const UI = {};
  LG.forEach((l) => { const X = S3[l]; UI[l] = { wishesPh: MC.limitPart ? X.partPh : X.wishesPh, wishChips: MC.limitPart ? X.partChips : X.chips, backupBad: X.backupBad, pr: { docTitle: MC.limitPart ? MC.limitTexts.KIND[l][MC.limitPart.kind] : X.docTitle, memo: X.memo, space: X.space } }; });
  MC.trainerConf = {
    core: MC.limitTrainer._pure, views: MC.limitViews, store: MC.limitPart ? MC.limitPart.id : 'limit-trainer', host: 'lm', lessons: ['2.1', '2.2'], file: MC.limitPart ? MC.limitPart.id + '-' : 'limit-', ui: UI,
    cardExtra: (p, ctx) => {
      const parts = [
        MC.limit3D && MC.limit3D.mount(p, ctx),
        MC.limitLab && MC.limitLab.cardLink(p, ctx),
        MC.nnWalkP && MC.nnWalkP.mount(p, ctx),
        MC.nnSheet && MC.nnSheet.mount(p, Object.assign({}, ctx, { views: MC.limitViews })),
        MC.limitDep && MC.limitDep.mount(p, ctx),
      ].filter(Boolean);
      if (parts.length < 2) return parts[0] || null;
      return {
        el: H('div', { class: 'nn-extra' }, parts.map((x) => x.el)),
        update: (key) => parts.forEach((x) => x.update && x.update(key)),
        destroy: () => parts.forEach((x) => x.destroy && x.destroy()),
      };
    },
    orderExtra: (ctx) => panel(ctx),
  };
})(typeof window !== 'undefined' ? window : globalThis);
