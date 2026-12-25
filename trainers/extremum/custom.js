/* =====================================================================================
 * Тренажёр «Экстремумы» — «Своя задача» (MC.extCustom) и настройка общего интерфейса (MC.trainerConf).
 *
 * Интерфейс страницы — trainers/backprop/app.js; здесь — ядро MC.extTrainer._pure, рисунок MC.extViews, ключ хранения
 * mc:extremum-trainer[:язык], разделы #ex-order и #ex-solve и блоки под шагами задачи (поверхность в 3D, ссылка на
 * лабораторию, разбор по шагам, полная расшифровка, «Что если»).
 *
 * «Своя задача»: функция и множество обычным текстом; вершины графика и условия — по строке.
 *   read(kind, s) → {spec, errs}; write(kind, spec, lang) → запись полей: read(write(spec)) даёт те же данные (тест).
 * «Готовый пример» — данные задач набора, «Случайные числа» — randomGood: новые числа того же вида, пока задачу не примет
 * validate. «Добавить задачу» проверяет её так же, как задачу от ИИ.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const H = (...a) => MC.h(...a);
  const E = MC.extremum;
  const R = String.raw;
  const { ix, split, KIND, KDESC } = MC.extTexts;
  const LG = ['ru', 'en', 'uz'];
  const G = () => MC.extTrainer._pure;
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
    format: ['Запись — как на калькуляторе: x^3-3x, abs(x-2), cbrt(x^2), x*exp(-x), ln(x)/x.', 'Write as on a calculator: x^3-3x, abs(x-2), cbrt(x^2), x*exp(-x), ln(x)/x.', 'Kalkulyatordagidek yozing: x^3-3x, abs(x-2), cbrt(x^2), x*exp(-x), ln(x)/x.'],
    name: ['Своя задача: ', 'Your problem: ', 'O‘z masalangiz: '],
    story: ['Функцию задали вы.', 'You chose the function.', 'Funksiyani siz berdingiz.'],
    f_pts: ['Вершины графика', 'Vertices of the graph', 'Grafik uchlari'],
    h_pts: ['по строке «x; y», слева направо', 'one “x; y” per line, from left to right', 'har satrda «x; y», chapdan o‘ngga'],
    f_f: ['Функция f(x)', 'Function f(x)', 'f(x) funksiya'],
    h_kink: ['с модулем или кубическим корнем: abs(x-3), cbrt(x^2)', 'with an absolute value or a cube root: abs(x-3), cbrt(x^2)', 'modul yoki kub ildiz bilan: abs(x-3), cbrt(x^2)'],
    f_fxy: ['Функция f(x, y)', 'Function f(x, y)', 'f(x, y) funksiya'],
    f_fab: ['Функция с буквами a и b', 'Function with the letters a and b', 'a va b harfli funksiya'],
    h_fab: ['x^3+a*x+b', 'x^3+a*x+b', 'x^3+a*x+b'],
    f_a: ['Левый конец', 'Left end', 'Chap uchi'], f_b: ['Правый конец', 'Right end', 'O‘ng uchi'],
    h_b: ['число или inf', 'a number or inf', 'son yoki inf'],
    f_set: ['Множество', 'Set', 'To‘plam'],
    h_set: ['«[» и «]» — конец входит, «(» и «)» — нет: [0; inf)', '“[” and “]” mean that the end is included, “(” and “)” that it is not: [0; inf)', '«[» va «]» — uchi kiradi, «(» va «)» — kirmaydi: [0; inf)'],
    f_conds: ['Условия экстремума', 'Conditions of the extremum', 'Ekstremum shartlari'],
    h_conds: ['по строке: «1» — экстремум в точке 1, «1; 4» — и равен 4', 'one per line: “1” means an extremum at 1, “1; 4” that it also equals 4', 'har satrda: «1» — 1 nuqtada ekstremum, «1; 4» — va u 4 ga teng'],
    f_q: ['Величина Q(x, y)', 'Quantity Q(x, y)', 'Q(x, y) kattalik'], h_q: ['то, что делают наибольшим или наименьшим', 'what is made greatest or smallest', 'eng katta yoki eng kichik qilinadigan narsa'],
    f_y: ['Связь: y через x', 'Relation: y through x', 'Bog‘lanish: y x orqali'],
    f_goal: ['Что ищем', 'What we look for', 'Nimani izlaymiz'], g_max: ['наибольшее Q', 'the greatest Q', 'eng katta Q'], g_min: ['наименьшее Q', 'the smallest Q', 'eng kichik Q'],
    f_g: ['Левая часть условия g(x, y)', 'Left-hand side of the constraint g(x, y)', 'Shartning chap tomoni g(x, y)'], h_g: ['условие g(x, y) = c', 'the constraint g(x, y) = c', 'g(x, y) = c sharti'],
    f_c: ['Число c', 'The number c', 'c soni'],
    wishesPh: ['Например: только многочлены, круглые ответы, точка без экстремума…', 'For example: polynomials only, round answers, a point without an extremum…', 'Masalan: faqat ko‘phadlar, yaxlit javoblar, ekstremumsiz nuqta…'],
    backupBad: ['Это не файл тренажёра «Экстремумы».', 'This is not an “Extrema” practice file.', 'Bu «Ekstremumlar» mashqining fayli emas.'],
    docTitle: ['Экстремумы: задачи', 'Extrema: problems', 'Ekstremumlar: masalalar'],
    chips: [['круглые ответы', 'с дробями', 'с экспонентой', 'с модулем', 'есть лишняя точка', 'ответ на конце отрезка', 'с ловушкой'], ['round answers', 'with fractions', 'with an exponential', 'with an absolute value', 'there is an extra point', 'the answer at an end', 'with a trap'], ['yaxlit javoblar', 'kasrli', 'eksponentali', 'modulli', 'ortiqcha nuqta bor', 'javob kesma uchida', 'tuzoqli']],
    space: [['Производная и критические точки', 'Знаки и ответ'], ['Derivative and critical points', 'Signs and answer'], ['Hosila va kritik nuqtalar', 'Ishoralar va javob']],
    memo: [[
      R`Локальный экстремум ищем во внутренних точках, где $f' = 0$ или $f'$ не существует. Там $f'$ меняет знак: $+$ на $-$ — максимум, $-$ на $+$ — минимум, знак прежний — экстремума нет.`,
      R`Если $f'(x_0) = 0$, то $f''(x_0) > 0$ — минимум, $f''(x_0) < 0$ — максимум, $f''(x_0) = 0$ — признак молчит: берут знак $f'$ или старшие производные.`,
      R`На отрезке $[a;\ b]$ сравнивают значения во внутренних критических точках и на концах. Если конец не входит, вместо значения берут предел: он может не достигаться.`,
      R`Для $f(x, y)$: $D = f_{xx}f_{yy} - f_{xy}^2$. При $D < 0$ — седло, при $D > 0$ и $f_{xx} > 0$ — минимум, при $D > 0$ и $f_{xx} < 0$ — максимум. С условием $g = c$: $\nabla f = \lambda \nabla g$.`,
    ], [
      R`A local extremum is sought at interior points where $f' = 0$ or $f'$ does not exist. There $f'$ changes its sign: $+$ to $-$ is a maximum, $-$ to $+$ a minimum, the same sign means no extremum.`,
      R`If $f'(x_0) = 0$, then $f''(x_0) > 0$ is a minimum, $f''(x_0) < 0$ a maximum, and for $f''(x_0) = 0$ the test is silent: take the signs of $f'$ or higher derivatives.`,
      R`On a segment $[a,\ b]$ compare the values at the interior critical points and at the ends. If an end is excluded, take the limit instead of the value: it may not be attained.`,
      R`For $f(x, y)$: $D = f_{xx}f_{yy} - f_{xy}^2$. $D < 0$ is a saddle, $D > 0$ with $f_{xx} > 0$ a minimum, $D > 0$ with $f_{xx} < 0$ a maximum. With a constraint $g = c$: $\nabla f = \lambda \nabla g$.`,
    ], [
      R`Lokal ekstremum $f' = 0$ yoki $f'$ mavjud bo‘lmagan ichki nuqtalarda izlanadi. U yerda $f'$ ishorasi almashadi: $+$ dan $-$ ga — maksimum, $-$ dan $+$ ga — minimum, ishora o‘zgarmasa — ekstremum yo‘q.`,
      R`$f'(x_0) = 0$ bo‘lsa, $f''(x_0) > 0$ — minimum, $f''(x_0) < 0$ — maksimum, $f''(x_0) = 0$ — alomat jim: $f'$ ishorasi yoki yuqori hosilalar olinadi.`,
      R`$[a;\ b]$ kesmada ichki kritik nuqtalardagi va uchlardagi qiymatlar solishtiriladi. Uchi kirmasa, qiymat o‘rniga limit olinadi: unga erishilmasligi mumkin.`,
      R`$f(x, y)$ uchun: $D = f_{xx}f_{yy} - f_{xy}^2$. $D < 0$ — egar, $D > 0$ va $f_{xx} > 0$ — minimum, $D > 0$ va $f_{xx} < 0$ — maksimum. $g = c$ shart bilan: $\nabla f = \lambda \nabla g$.`,
    ]],
  });
  const STR = (lang) => S3[LG[ix(lang)]];

  /* ------------------------------------ запись ↔ данные ------------------------------------ */
  const LINES = ['pts', 'conds'];
  const RAW = ['a', 'b', 'set', 'c', 'goal'];
  const clean = (v) => String(v == null ? '' : v).trim().replace(/[−–]/g, '-').replace(/∞/g, 'inf');
  /** «0,5» → «0.5»: в этих полях запятая бывает только десятичной, части разделяет точка с запятой. */
  const dots = (t) => t.replace(/(\d),(\d)/g, '$1.$2');
  function read(kind, s) {
    const spec = {};
    E.FIELDS[kind].forEach((k) => {
      const t = clean(s[k]);
      if (LINES.includes(k)) spec[k] = t.split(/\n+/).map((v) => dots(v.trim())).filter(Boolean);
      else spec[k] = RAW.includes(k) ? dots(t) : MC.limSeries.typed(t);
    });
    return { spec, errs: [] };
  }
  function write(kind, q, lang) {
    const loc = (v) => (LG[ix(lang)] === 'en' ? String(v) : String(v).replace(/(\d)\.(\d)/g, '$1,$2'));
    const o = {};
    E.FIELDS[kind].forEach((k) => { o[k] = LINES.includes(k) ? q[k].map(loc).join('\n') : RAW.includes(k) ? loc(q[k]) : String(q[k]); });
    return o;
  }
  const presetsOf = (kind, lang) => G().bankProblems(LG[ix(lang)]).filter((p) => p.kind === kind);
  /** Короткое имя задачи простым текстом: оно стоит и на кнопках. */
  function short(kind, q) {
    const sg = (v) => String(v).replace(/inf/g, '∞').replace(/(^|[^\w)])-/g, '$1−');
    const t = {
      plot: () => q.pts.map((z) => '(' + sg(z) + ')').join(' '), seg: () => q.f + ', [' + sg(q.a) + '; ' + sg(q.b) + ']', line: () => q.f + ', ' + sg(q.set),
      param: () => q.f + ', x₀ = ' + q.conds.map(sg).join(' | '), opt: () => 'Q = ' + q.q + ', y = ' + q.y, lagr: () => q.f + ', ' + q.g + ' = ' + sg(q.c),
    };
    const s = (t[kind] || (() => q.f))();
    return s.length > 60 ? s.slice(0, 59) + '…' : s;
  }
  function make(kind, spec, lang) {
    const X = STR(lang);
    return G().validate({ kind, level: 2, title: X.name, story: X.story, idea: KDESC[LG[ix(lang)]][kind], [kind]: spec }, LG[ix(lang)], { source: 'custom' });
  }
  function problemOf(kind, s, lang) {
    const v = make(kind, read(kind, s).spec, lang);
    if (v.ok) v.problem.title = STR(lang).name + short(kind, v.problem[kind]);
    else v.errors = v.errors.map((e) => String(e).replace(/^\w+:\s+/, ''));
    return v;
  }

  /* ------------------------------------ случайные числа ------------------------------------ */
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (v) => v[rnd(v.length)];
  const nz = (m) => (1 + rnd(m)) * (rnd(2) ? 1 : -1);
  const { poly, kx } = MC.limitDrill;
  const plus = (v) => (v < 0 ? '-' : '+') + Math.abs(v);
  /** Кубическая функция с критическими точками a и b — корнями производной k(x − a)(x − b). */
  function cubic() {
    const a = nz(3);
    const b = a + 2 * (1 + rnd(2)); // разность чётная: коэффициент при x² целый
    const c = (rnd(2) ? 1 : -1) * ((a + b) % 2 ? 2 : 1);
    return { a, b, src: poly([rnd(9) - 4, 3 * a * b * c, (-3 * (a + b) * c) / 2, c]) };
  }
  const RAND = {
    plot() {
      const n = 4 + rnd(3);
      let x = rnd(5) - 4;
      let y = rnd(8);
      const out = [x + '; ' + y];
      for (let i = 0; i < n; i++) { x += 1 + rnd(2); let z; do { z = rnd(9) - 1; } while (z === y); y = z; out.push(x + '; ' + y); }
      return { pts: out };
    },
    crit() { const k = 1 + rnd(3); return { f: pick([() => cubic().src, () => 'x+' + k * k + '/x', () => 'x*exp(' + kx(-k) + ')', () => poly([rnd(5), 0, 0, -4 * nz(2), 1]), () => { const a = nz(2); return poly([rnd(6), 3 * a * a, -3 * a, 1]); }, () => 'x^2-' + 2 * k * k + '*ln(x)'])() }; },
    kink() { const [a, k] = [nz(4), 1 + rnd(4)]; return { f: pick([() => pick(['', '2*', '-']) + 'abs(x' + plus(a) + ')' + plus(nz(5)), () => 'x^2-' + 2 * k + '*abs(x)', () => 'abs(x^2-' + k * k + ')', () => 'abs(x)' + pick(['+', '-']) + '2x', () => '(x-' + 5 * k + ')*cbrt(x^2)', () => 'cbrt((x' + plus(a) + ')^2)' + plus(nz(4))])() }; },
    second() { const [a, k] = [nz(3), 1 + rnd(2)]; return { f: pick([() => cubic().src, () => 'x^4-' + 2 * k * k + 'x^2' + plus(nz(5)), () => '(x' + plus(a) + ')^' + (3 + rnd(2)) + plus(nz(4)), () => 'x^4' + plus(4 * nz(2)) + 'x^3', () => 'x^2*exp(' + kx(nz(2)) + ')'])() }; },
    seg() {
      return pick([() => { const q = cubic(); const lo = q.a - rnd(3); return { f: q.src, a: String(lo), b: String(lo === q.a ? q.b + rnd(2) : pick([q.b - 1, q.b + 1])) }; }, () => { const c = nz(3); return { f: poly([rnd(7) - 3, -2 * c, 1]), a: String(c - 1 - rnd(3)), b: String(c + 1 + rnd(3)) }; }, () => { const k = 1 + rnd(3); return { f: 'x+' + k * k + '/x', a: '1', b: String(k * k + rnd(4) + 1) }; }])();
    },
    line() {
      const k = 1 + rnd(3);
      const c = nz(3);
      return pick([{ f: poly([rnd(5), -2 * c, 1]), set: '(' + (c - 1 - rnd(2)) + '; ' + (c + 2) + ')' }, { f: 'x+' + k * k + '/x', set: '(0; inf)' }, { f: 'x*exp(' + kx(-k) + ')', set: '[0; inf)' }, { f: k + '/(x^2+' + (1 + rnd(4)) + ')', set: '(-inf; inf)' }, { f: poly([rnd(5), 2 * c, -1]), set: '(-inf; inf)' }, { f: k + '/x', set: pick(['(0; 2]', '[1; inf)']) }]);
    },
    param() { const [c, y] = [nz(3), nz(6)]; return pick([{ f: 'x^2+a*x+b', conds: [c + '; ' + y] }, { f: 'x^3+a*x+b', conds: [c + '; ' + y] }, { f: 'x^3+a*x^2+b*x', conds: [String(c), String(c + 2)] }, { f: 'a*x^2+b*x', conds: [c + '; ' + y] }]); },
    opt() {
      const k = 1 + rnd(5);
      return pick([{ q: 'x*y', y: 4 * k + '-x', a: '0', b: String(4 * k), goal: 'max' }, { q: 'x*y', y: 4 * k + '-2x', a: '0', b: String(2 * k), goal: 'max' }, { q: 'x+y', y: k * k + '/x', a: '0', b: 'inf', goal: 'min' }, { q: 'x*y^2', y: 6 * k + '-2x', a: '0', b: String(3 * k), goal: 'max' }, { q: '2x+2y', y: k * k + '/x', a: '0', b: 'inf', goal: 'min' }, { q: '(x-' + k + ')*y', y: 20 * k + '-10x', a: String(k), b: String(2 * k), goal: 'max' }]);
    },
    two() {
      const [a, b] = [nz(3), nz(3)];
      const lin = (v, c) => (c ? plus(-2 * c) + v : '');
      return { f: pick([() => 'x^2+y^2' + lin('x', a) + lin('y', b), () => 'x^2-y^2' + lin('x', a) + plus(2 * b) + 'y', () => plus(2 * a).replace('+', '') + 'x-x^2-' + (1 + rnd(3)) + 'y^2', () => 'x^3+y^3-' + 3 * (1 + rnd(3)) + 'x*y', () => 'x^2+x*y+y^2-' + 3 * (1 + rnd(3)) + 'x', () => 'x^3-3x+y^2' + lin('y', b)])().replace(/(^|[+-])1(?=[xy])/g, '$1') };
    },
    lagr() { const [k, m] = [1 + rnd(4), 1 + rnd(3)]; return pick([{ f: 'x*y', g: 'x+y', c: String(2 * k) }, { f: 'x^2+y^2', g: kx(m) + '+y', c: String((m * m + 1) * k) }, { f: kx(m) + '+y', g: 'x^2+y^2', c: String((m * m + 1) * k * k) }, { f: 'x*y', g: 'x^2+y^2', c: String(2 * k * k) }]); },
  };
  const randomSpec = (kind) => RAND[kind]();
  function randomGood(kind, lang) {
    for (let k = 0; k < 80; k++) { const q = randomSpec(kind); if (make(kind, q, lang).ok) return write(kind, q, lang); }
    return null;
  }

  function panel(ctx) {
    const lang = ctx.lang || MC.lang || 'ru';
    const X = STR(lang);
    const KEYC = 'extremum-custom' + (ix(lang) ? ':' + LG[ix(lang)] : '');
    const st = Object.assign({ kind: 'crit', d: {} }, MC.storage.get(KEYC, null) || {});
    if (!E.KINDS.includes(st.kind)) st.kind = 'crit';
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
      const goal = () => { const i = H('select', { class: 'nn-select', 'aria-label': X.f_goal }, ['max', 'min'].map((k) => H('option', { value: k, selected: k === s.goal ? '' : null }, X['g_' + k]))); i.addEventListener('change', () => { s.goal = i.value; keep(); }); return wrap(i, 'goal'); };
      const F = {
        plot: () => [area('pts', 6)],
        kink: () => [line('f', 'f', 'kink')],
        seg: () => [line('f'), line('a', 'a', null), line('b', 'b', null)],
        line: () => [line('f'), line('set')],
        param: () => [line('f', 'fab'), area('conds', 2)],
        opt: () => [line('q'), line('y'), line('a', 'a', null), line('b'), goal()],
        two: () => [line('f', 'fxy')],
        lagr: () => [line('f', 'fxy'), line('g'), line('c')],
      }[st.kind] || (() => [line('f')]);
      const KN = KIND[LG[ix(lang)]];
      const sel = H('select', { class: 'nn-select', 'aria-label': X.kind }, E.KINDS.map((k) => H('option', { value: k, selected: k === st.kind ? '' : null }, KN[k])));
      sel.addEventListener('change', () => { st.kind = sel.value; clear(); keep(); render(); });
      const put = (d) => { st.d[st.kind] = d; clear(); keep(); render(); };
      const ready = H('div', { class: 'nn-custom-btns' }, H('span', { class: 'tr-label' }, X.ready), presetsOf(st.kind, lang).map((p, i) => MC.ui.button(p.title, { small: true, onclick: () => put(preset(i)) })));
      const rand = MC.ui.button(X.random, { small: true, icon: 'reset', onclick: () => { const r = randomGood(st.kind, lang); if (!r) say('bad', X.noRand); else put(r); } });
      const add = MC.ui.button(X.add, { kind: 'primary', icon: 'plus', onclick: submit });
      body.replaceChildren(H('label', { class: 'cn-cf' }, H('span', { class: 'tr-label' }, X.kind), sel), H('p', { class: 'tr-note-small' }, MC.fig.rich(KDESC[LG[ix(lang)]][st.kind])), ready, ...(st.kind === 'plot' ? [] : [H('p', { class: 'tr-note-small' }, X.format)]), H('div', { class: 'tk-cfs em-cfs' }, F()), H('div', { class: 'nn-custom-btns' }, rand, add), msg);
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
  MC.extCustom = { panel, STR: S3, read, write, problemOf, presetsOf, randomSpec, randomGood, short };

  const UI = {};
  LG.forEach((l) => { const X = S3[l]; UI[l] = { wishesPh: X.wishesPh, wishChips: X.chips, backupBad: X.backupBad, pr: { docTitle: X.docTitle, memo: X.memo, space: X.space } }; });
  MC.trainerConf = {
    core: MC.extTrainer._pure, views: MC.extViews, store: 'extremum-trainer', host: 'ex', lessons: ['2.2', '6.1'], file: 'extremum-', ui: UI,
    cardExtra: (p, ctx) => {
      const parts = [
        MC.ext3D && MC.ext3D.mount(p, ctx),
        MC.extLab && MC.extLab.cardLink(p, ctx),
        MC.nnWalkP && MC.nnWalkP.mount(p, ctx),
        MC.nnSheet && MC.nnSheet.mount(p, Object.assign({}, ctx, { views: MC.extViews })),
        MC.extDep && MC.extDep.mount(p, ctx),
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
