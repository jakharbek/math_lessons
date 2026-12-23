/* =====================================================================================
 * Тренажёр «Функции потерь»: «Полная расшифровка» (MC.lossSheet) — вся задача на одном листе. Общий вид листа —
 * trainers/neural-net/sheet.js; здесь — содержание: блок на этап, пункт на шаг ленты, строка на величину.
 *
 * sheet(p, lang, t)     — блоки [{key, title, graph, items}] для MC.nnSheet; t — итерация обучения;
 * linesOf(p, key, lang) — строки одного шага: обозначение = формула = подстановка = число (их же берёт walk.js);
 * work(src, D, lang)    — выкладки записи по действиям: степени, экспоненты, произведения, сумма, деление;
 * more(p, f, lang)      — выкладки величины («Подробнее» у строки, карточка величины в quant.js).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const LS = MC.loss;
  const R = String.raw;
  const { ix } = MC.lossTexts;
  const core = () => MC.lossTrainer._pure;
  const m$ = (s) => '$' + s + '$';

  /* ------------------------------------ названия блоков ------------------------------------ */
  const TITLE = {
    versus: [['Ответ модели', 'The answer of the model', 'Model javobi'], ['Две функции потерь', 'Two loss functions', 'Ikki yo‘qotish funksiyasi'], ['Сигнал до суммы z', 'The signal back to the sum z', 'z yig‘indigacha signal'], ['Сравнение', 'The comparison', 'Solishtirish']],
    dist: [['Энтропия данных', 'The entropy of the data', 'Ma’lumot entropiyasi'], ['Перекрёстная энтропия с моделью', 'The cross-entropy with the model', 'Model bilan kross-entropiya'], ['Расхождение в обе стороны', 'The divergence both ways', 'Ikki tomonga farq']],
    train: [['Прямой проход', 'The forward pass', 'To‘g‘ri o‘tish'], ['Потери', 'The loss', 'Yo‘qotish'], ['Обратный проход: куда растут потери', 'The backward pass: where the loss grows', 'Teskari o‘tish: yo‘qotish qayerga o‘sadi'], ['Обновление', 'The update', 'Yangilash'], ['Проверка с новыми числами', 'The check with the new numbers', 'Yangi sonlar bilan tekshirish']],
    grow: [['Потери сейчас', 'The loss now', 'Hozirgi yo‘qotish'], ['Наклон измерением', 'The slope by measuring', 'O‘lchash bilan qiyalik'], ['Производная и сторона роста', 'The derivative and the side of growth', 'Hosila va o‘sish tomoni'], ['Шаг', 'The step', 'Qadam'], ['Проверка: насколько упали потери', 'The check: how much the loss fell', 'Tekshirish: yo‘qotish qancha kamaydi']],
  };
  const WHERE = { pr: 0, lv: 1, ga: 2, gz: 2, cp: 3, en: 0, ce: 1, kl: 2, kr: 2 };
  const KEY = ['A', 'B', 'C', 'D', 'E'];

  /* ------------------------------------ выкладки записи ------------------------------------ */
  /** Узел записи → {v, sym, val, leaf}; строки действий складываются в out. */
  function work(src, D, lang) {
    const G = core();
    const c = MC.expr.compile(String(src), D.names);
    return c && c.ast ? walk(c.ast, D, lang, G) : [];
  }
  function walk(ast, D, lang, G) {
    const n = (x) => G.KIT.ntex(x, lang, 4);
    const pn = (x) => G.KIT.pn(x, lang, 4);
    const out = [];
    const seen = new Set();
    const line = (tex, conc) => { if (!seen.has(tex)) { seen.add(tex); out.push(conc ? { tex, c: conc } : { tex }); } };
    const strip = (q) => { while (q && q.t === 'paren') q = q.a; return q; };
    const isNum = (q) => q.t === 'num' || (['div', 'mul', 'neg', 'pow'].includes(q.t) && isNum(strip(q.a)) && (!q.b || isNum(strip(q.b))));
    const flat = (q, t) => { q = strip(q); return q.t === t ? flat(q.a, t).concat(flat(q.b, t)) : [q]; };
    const terms = (q, s = 1) => {
      q = strip(q);
      if (q.t === 'add') return terms(q.a, s).concat(terms(q.b, s));
      if (q.t === 'sub') return terms(q.a, s).concat(terms(q.b, -s));
      if (q.t === 'neg' && ['add', 'sub'].includes(strip(q.a).t)) return [[q, s]];
      return [[q, s]];
    };
    const inl = (q) => (q.t === 'div' ? inl(strip(q.a)) + '/' + inl(strip(q.b)) : q.t === 'neg' ? '-' + inl(strip(q.a)) : n(q.v));
    const leaf = (v, sym) => ({ v, sym, leaf: true });
    const done = (v, sym, val, conc) => {
      const a = [sym, val, n(v)].filter((x, i, l) => x && l.indexOf(x) === i);
      if (a.length > 1) line(a.join(' = '), conc);
      return { v, sym: null };
    };
    const S = (r) => (r.sym ? r.sym : n(r.v)); // буква, если это буква; иначе — уже посчитанное число
    const P = (r) => (r.sym ? (/ [+-] |^-/.test(r.sym) ? '(' + r.sym + ')' : r.sym) : pn(r.v));
    const go = (q0) => {
      const q = strip(q0);
      if (q.t === 'num') return leaf(q.v, n(q.v));
      if (q.t === 'const') return leaf(q.n === 'e' ? Math.E : Math.PI, q.n === 'e' ? 'e' : R`\pi`);
      if (q.t === 'var') { const d = D.byName[q.n] || D.given.find((z) => z.name === q.n); return leaf(d ? d.value : NaN, D.texOf[q.n] || q.n); }
      if (q.t === 'neg') { const r = go(q.a); return r.sym ? leaf(-r.v, '-' + r.sym) : { v: -r.v, sym: null }; }
      if (q.t === 'mul') {
        const rs = flat(q, 'mul').map(go);
        const v = rs.reduce((a, r) => a * r.v, 1);
        const any = rs.some((r) => r.sym && !/^[-\d{},.]+$/.test(r.sym));
        return done(v, any ? rs.map((r, i) => (i ? P(r) : S(r))).join(R`\cdot `) : null, rs.map((r, i) => (i ? pn(r.v) : n(r.v))).join(R`\cdot `), ['dot']);
      }
      if (q.t === 'div') {
        if (isNum(q)) return leaf(strip(q.a).v / strip(q.b).v, inl(q));
        const [a, b] = [go(q.a), go(q.b)];
        const v = a.v / b.v;
        return done(v, a.sym || b.sym ? R`\frac{` + S(a) + '}{' + S(b) + '}' : null, R`\frac{` + n(a.v) + '}{' + n(b.v) + '}');
      }
      if (q.t === 'add' || q.t === 'sub') {
        const ts = terms(q).map(([z, s]) => [go(z), s]);
        const v = ts.reduce((a, [r, s]) => a + s * r.v, 0);
        const join = (f) => ts.map(([r, s], i) => (i === 0 ? (s < 0 ? '-' : '') + (s < 0 ? f(r, true) : f(r, false)) : s < 0 ? ' - ' + f(r, true) : ' + ' + f(r, true))).join('');
        const sym = ts.every(([r]) => r.sym) ? join((r, w) => (w && /^-/.test(r.sym) ? '(' + r.sym + ')' : r.sym)) : null;
        return done(v, sym, join((r, w) => (w ? pn(r.v) : n(r.v))), ['sum']);
      }
      if (q.t === 'pow') {
        const b = strip(q.b);
        const r = go(q.a);
        const e = isNum(b) ? inl(b) : null;
        const ex = e == null ? go(b) : null;
        const ev = ex ? ex.v : strip(b).t === 'num' ? b.v : go(b).v;
        const base = r.sym ? (/^[A-Za-z\\][^ ]*$/.test(r.sym) && !/\^/.test(r.sym) ? r.sym : '(' + r.sym + ')') : null;
        const nb = n(r.v);
        const vb = r.v < 0 || /10\^/.test(nb) ? '(' + nb + ')' : nb;
        return done(r.v ** ev, base ? base + '^{' + (e || S(ex)) + '}' : null, vb + '^{' + (e || n(ev)) + '}');
      }
      if (q.t === 'fn') {
        const r = go(q.a);
        const f = { abs: [Math.abs, (x) => R`\left|` + x + R`\right|`, ['mae']], tanh: [Math.tanh, (x) => R`\tanh ` + (/^[\d{},.]+$|^[A-Za-z][^ ]*$/.test(x) ? x : '(' + x + ')'), ['tanh']], cosh: [Math.cosh, (x) => R`\cosh ` + (/^[\d{},.]+$|^[A-Za-z][^ ]*$/.test(x) ? x : '(' + x + ')')], sqrt: [Math.sqrt, (x) => R`\sqrt{` + x + '}'], exp: [Math.exp, (x) => 'e^{' + x + '}', ['exp']], ln: [Math.log, (x) => R`\ln ` + (/^[\d{},.]+$|^[A-Za-z\\][^ ]*$/.test(x) && !/frac/.test(x) ? x : R`\left(` + x + R`\right)`), ['ln']], sin: [Math.sin, (x) => R`\sin ` + (/^-/.test(x) ? '(' + x + ')' : x)], cos: [Math.cos, (x) => R`\cos ` + (/^-/.test(x) ? '(' + x + ')' : x)] }[q.f];
        if (!f) return { v: NaN, sym: null };
        return done(f[0](r.v), r.sym ? f[1](r.sym) : null, f[1](n(r.v)), f[2]);
      }
      return { v: NaN, sym: null };
    };
    const top = strip(ast);
    const r = go(ast);
    // минус перед уже посчитанным числом: −ln p
    if (top.t === 'neg' && !r.sym) line('-' + pn(-r.v) + ' = ' + n(r.v));
    return out;
  }

  /* ------------------------------------ выкладки величины ------------------------------------ */
  const W = {
    sigma: [(s) => 'Здесь ' + m$(R`\sigma(x) = \frac{1}{1 + e^{-x}}`) + ', ' + m$('x = ' + s) + '.', (s) => 'Here ' + m$(R`\sigma(x) = \frac{1}{1 + e^{-x}}`) + ', ' + m$('x = ' + s) + '.', (s) => 'Bu yerda ' + m$(R`\sigma(x) = \frac{1}{1 + e^{-x}}`) + ', ' + m$('x = ' + s) + '.'],
    paths: ['Слагаемое на каждый путь от величины к потерям:', 'One term for every path from the quantity to the loss:', 'Kattalikdan yo‘qotishgacha har bir yo‘lga bitta qo‘shiluvchi:'],
    pos: [(g, w) => m$(g + ' > 0') + ': если увеличить ' + m$(w) + ', потери вырастут. Рост справа, шаг пойдёт влево.', (g, w) => m$(g + ' > 0') + ': if ' + m$(w) + ' is increased, the loss goes up. It grows to the right, the step goes left.', (g, w) => m$(g + ' > 0') + ': ' + m$(w) + ' oshirilsa, yo‘qotish o‘sadi. O‘sish o‘ngda, qadam chapga.'],
    neg: [(g, w) => m$(g + ' < 0') + ': если увеличить ' + m$(w) + ', потери упадут, а если уменьшить — вырастут. Рост слева, шаг пойдёт вправо.', (g, w) => m$(g + ' < 0') + ': if ' + m$(w) + ' is increased, the loss goes down, and if it is decreased, up. It grows to the left, the step goes right.', (g, w) => m$(g + ' < 0') + ': ' + m$(w) + ' oshirilsa, yo‘qotish kamayadi, kamaytirilsa — o‘sadi. O‘sish chapda, qadam o‘ngga.'],
    zero: [(g, w) => m$(g + ' = 0') + ': по ' + m$(w) + ' наклона нет, шаг его не сдвинет.', (g, w) => m$(g + ' = 0') + ': there is no slope along ' + m$(w) + ', the step does not move it.', (g, w) => m$(g + ' = 0') + ': ' + m$(w) + ' bo‘yicha qiyalik yo‘q, qadam uni surmaydi.'],
    kinkIn: [(v, k) => m$(R`\left|e\right| = ` + v + R` \le \kappa = ` + k) + ': ошибка внутри порога, работает парабола.', (v, k) => m$(R`\left|e\right| = ` + v + R` \le \kappa = ` + k) + ': the error is within the threshold, the parabola works.', (v, k) => m$(R`\left|e\right| = ` + v + R` \le \kappa = ` + k) + ': xato chegara ichida, parabola ishlaydi.'],
    kinkOut: [(v, k) => m$(R`\left|e\right| = ` + v + R` > \kappa = ` + k) + ': ошибка за порогом, работает прямая.', (v, k) => m$(R`\left|e\right| = ` + v + R` > \kappa = ` + k) + ': the error is beyond the threshold, the straight line works.', (v, k) => m$(R`\left|e\right| = ` + v + R` > \kappa = ` + k) + ': xato chegaradan tashqarida, to‘g‘ri chiziq ishlaydi.'],
    high: ['Ошибка положительна: ответ завышен.', 'The error is positive: the answer is too high.', 'Xato musbat: javob baland.'],
    low: ['Ошибка отрицательна: ответ занижен.', 'The error is negative: the answer is too low.', 'Xato manfiy: javob past.'],
    off: ['Зазор уже набран: штрафа нет, поэтому и сигнала нет.', 'The margin is already reached: no penalty, hence no signal.', 'Zaxira to‘lgan: jarima yo‘q, demak signal ham yo‘q.'],
    y1: ['Класс 1: работает слагаемое с ' + m$(R`\ln a`) + ', второе умножено на ноль.', 'Class 1: the term with ' + m$(R`\ln a`) + ' works, the other is multiplied by zero.', '1-sinf: ' + m$(R`\ln a`) + ' qo‘shiluvchi ishlaydi, ikkinchisi nolga ko‘paygan.'],
    y0: ['Класс 0: работает слагаемое с ' + m$(R`\ln(1 - a)`) + ', первое умножено на ноль.', 'Class 0: the term with ' + m$(R`\ln(1 - a)`) + ' works, the other is multiplied by zero.', '0-sinf: ' + m$(R`\ln(1 - a)`) + ' qo‘shiluvchi ishlaydi, birinchisi nolga ko‘paygan.'],
    canc: ['Множитель ' + m$('a(1 - a)') + ' из производной сигмоиды сократился со знаменателем производной потерь.', 'The factor ' + m$('a(1 - a)') + ' of the derivative of the sigmoid cancelled with the denominator of the derivative of the loss.', 'Sigmoida hosilasidagi ' + m$('a(1 - a)') + ' ko‘paytuvchi yo‘qotish hosilasi maxraji bilan qisqardi.'],
  };
  const txt = (k, lang, ...a) => { const v = W[k][ix(lang)]; return { text: typeof v === 'function' ? v(...a) : v }; };
  function more(p, f, lang) {
    const G = core();
    const D = LS.dataOf(p);
    const s = p[p.kind];
    const n = (x) => G.KIT.ntex(x, lang, 4);
    const w = f.src ? work(f.src, D, lang) : [];
    // единственная строка совпала бы с самой строкой листа
    const lines = w.length > 1 ? w : [];
    const M = D.it[Math.min(D.it.length - 1, stepOf(D, f).t)];
    const head = (...q) => q.filter(Boolean).concat(lines);
    if (f.type === 'choice') {
      const g = M.bar[f.node];
      return [txt(Math.abs(g) < 1e-12 ? 'zero' : g > 0 ? 'pos' : 'neg', lang, M.gName(f.node)[1] + ' = ' + n(g), M.X(f.node))].map((q) => ({ text: q.text.replace(/ = (\S+) (>|<) 0\$/, ' = $1 $2 0$').replace(/ = 0 = 0\$/, ' = 0$') }));
    }
    const e = f.node && /^(?:L|yh)\d+$/.test(f.node) && p.kind === 'reg' ? M.g['e' + f.node.replace(/^\D+/, '')] : null;
    if (e != null && f.help !== 'pred') {
      if (s.loss === 'huber') return head(txt(Math.abs(e) <= s.kappa ? 'kinkIn' : 'kinkOut', lang, n(Math.abs(e)), n(s.kappa)));
      if (s.loss === 'quantile' || (s.loss === 'mae' && f.help === 'dreg')) return head(txt(e > 0 ? 'high' : 'low', lang));
    }
    switch (f.help) {
      case 'sig': return head(txt('sigma', lang, M.X(M.BY[f.node].in[0])));
      case 'lb_bce': case 'lb_wbce': return head(txt(s.y ? 'y1' : 'y0', lang));
      case 'dz_bce': case 'dz_wbce': case 'dz_smooth': case 'gzb': return head(txt('canc', lang));
      case 'lb_hinge': case 'dz_hinge': case 'ltri': case 'gD': return head(M.on === false ? txt('off', lang) : null);
      case 'gwreg': case 'gbsum': case 'ganc': return lines.length > 1 ? [txt('paths', lang)].concat(lines) : lines;
      default: return lines;
    }
  }
  const stepOf = (D, f) => D.steps.find((q) => q.fields.includes(f)) || { t: 0 };

  /* ------------------------------------ строки и лист ------------------------------------ */
  /** Понятия «Математической базы» по виду величины. */
  const CONC = {
    lgrow: ['lossfn'], shift: ['chain'], moved: ['diffq'], lossh: ['diffq'], quot: ['diffq', 'derivative'], gwgrow: ['derivative', 'growside'], gshift: ['chain'], side: ['growside'], newAll: ['gdstep', 'growside'], dloss: ['linear', 'zeros3'], dpred: ['linear'],
    pred: ['linear'], err: ['lossfn'], pt_mse: ['mse'], pt_mae: ['mae'], pt_huber: ['huber'], pt_quantile: ['quantile'], pt_logcosh: ['logcosh', 'ln'], lmean: ['mean1'], dreg: ['delta', 'mean1'], gwreg: ['chain', 'paths'], gbsum: ['paths'],
    score: ['dot'], sig: ['sigmoid'], lb_bce: ['bce', 'ln', 'mle'], lb_mse: ['mse', 'satur'], lb_wbce: ['weighted', 'bce'], lb_focal: ['focal', 'ln'], lb_smooth: ['smooth', 'bce'], lb_hinge: ['hinge'], smo: ['smooth'], pt: ['focal'], marg: ['hinge'],
    ga_bce: ['derivative', 'ln'], ga_mse: ['derivative', 'mse'], ga_wbce: ['weighted'], ga_smooth: ['smooth'], gpt: ['focal', 'derivative'], dz_bce: ['satur', 'delta'], dz_mse: ['satur', 'chain'], dz_wbce: ['weighted', 'satur'], dz_focal: ['focal', 'chain'], dz_smooth: ['smooth', 'delta'], dz_hinge: ['hinge', 'delta'], gwx: ['chain', 'gradient'], gbz: ['gradient'],
    sder: ['dact', 'sigmoid'], lmse: ['mse'], lbce: ['bce', 'ln'], gam: ['mse', 'derivative'], gab: ['bce', 'derivative'], gzm: ['satur', 'chain'], gzb: ['satur'], ratio: ['satur'], stepz: ['gdstep'],
    soft: ['softmax'], smoc: ['smooth'], lce: ['ce', 'ln', 'mle'], lwce: ['weighted', 'ce'], lsce: ['smooth', 'ce'], dsoft: ['delta', 'ce'], gwm: ['chain', 'gradient'],
    hterm: ['entropy', 'ln'], ent: ['entropy'], cterm: ['ce', 'ln'], xent: ['ce'], kl: ['kl'], rterm: ['kl', 'ln'], klr: ['kl'],
    inter: ['dice'], sums: ['dice'], ldice: ['dice'], gI: ['dice', 'derivative'], gS: ['dice', 'derivative'], ddice: ['chain', 'dice'],
    diff: ['triplet'], dist2: ['norm', 'triplet'], slack: ['triplet'], ltri: ['triplet', 'hinge'], gD: ['triplet'], ganc: ['paths', 'triplet'], gvec: ['chain', 'triplet'],
  };
  function linesOf(p, key, lang) {
    const G = core();
    const D = LS.dataOf(p);
    const s = D.steps.find((q) => q.key === key);
    if (!s) return [];
    const sol = new Map((G.solutionSteps(p, lang, 'guided').find((q) => q.key === key) || { lines: [] }).lines.map((l) => [l.key, l]));
    return s.fields.map((f) => {
      const l = sol.get(f.key);
      if (f.type === 'choice') return { text: m$(f.lhs) + ' ' + LS.SIDES[f.show][['ru', 'en', 'uz'][ix(lang)]] + '.', name: f.name, more: more(p, f, lang), c: CONC[f.help].slice() };
      const line = l ? G.lineTex(l) : f.lhs + ' = ' + G.KIT.ntex(f.value, lang, 4);
      const c = (CONC[f.help] || []).slice();
      return { tex: line, name: f.name, more: more(p, f, lang), c };
    });
  }
  const isTrain = (p) => LS.trainable(p.kind);
  /** Шаги итерации t по блокам: [[номер блока, шаг]…]. */
  function placed(p, t) {
    const D = LS.dataOf(p);
    if (!isTrain(p)) return D.steps.map((s) => [WHERE[s.base], s]);
    if (p.kind === 'grow') {
      const B = { ls: 0, df: 1, gr: 2, uw: 3 };
      const now = D.steps.filter((s) => s.t === t && s.base !== 'dl').map((s) => [B[s.base], s]);
      return now.some(([b]) => b === 3) ? now.concat(D.steps.filter((s) => s.t === t + 1 && (s.base === 'ls' || s.base === 'dl')).map((s) => [4, s])) : now;
    }
    const loss = (s) => s.base === 'ls';
    const cur = D.steps.filter((s) => s.t === t).map((s) => [s.ph === 'fw' ? (loss(s) ? 1 : 0) : s.ph === 'bw' ? 2 : 3, s]);
    const nx = cur.some(([b]) => b === 3) ? D.steps.filter((s) => s.t === t + 1 && s.ph === 'fw').map((s) => [4, s]) : [];
    return cur.concat(nx);
  }
  function sheet(p, lang, t = 0) {
    const G = core();
    const names = TITLE[p.kind] || TITLE.train;
    const title = new Map(G.plan(p, 'guided', lang).map((s) => [s.key, s.title]));
    const blocks = [];
    placed(p, t).forEach(([b, s]) => {
      let q = blocks[blocks.length - 1];
      if (!q || q.key !== KEY[b]) blocks.push((q = { key: KEY[b], title: names[b][ix(lang)], graph: s.key, items: [] }));
      q.graph = s.key;
      q.items.push({ title: title.get(s.key) || s.key, steps: [s.key], hl: { phase: s.key }, lines: linesOf(p, s.key, lang).concat({ text: G.explain(p, s.key, lang) }) });
    });
    return { blocks };
  }
  const sheetTX = {
    ru: { title: 'Полная расшифровка: вся задача на одном листе', hint: 'Каждое число задачи — по формуле, с подставленными числами. «+» у строки раскрывает выкладки по действиям. Пункты ещё не решённых шагов закрыты.' },
    en: { title: 'Full decoding: the whole problem on a single sheet', hint: 'Every number of the problem — by a formula, with the numbers substituted. The “+” at a line opens the work step by step. Items of steps you have not solved yet are closed.' },
    uz: { title: 'To‘liq ochib berish: butun masala bitta varaqda', hint: 'Masalaning har bir soni — formula bilan, sonlar qo‘yilgan holda. Satrdagi «+» hisobni amallar bo‘yicha ochadi. Siz hali yechmagan qadamlarning bandlari yopiq.' },
  };
  LS.KINDS.forEach((k) => { MC.nnArch[k].sheetTX = sheetTX; });
  MC.lossSheet = { sheet, linesOf, more, work, placed, sheetTX, CONC, TITLE };
})(typeof window !== 'undefined' ? window : globalThis);
