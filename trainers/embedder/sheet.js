/* =====================================================================================
 * Тренажёр «Embedder»: «Полная расшифровка» (MC.embSheet) — вся задача на одном листе. Общий вид листа —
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
  const EM = MC.emb;
  const R = String.raw;
  const { ix, sep } = MC.embTexts;
  const core = () => MC.embedderTrainer._pure;
  const m$ = (s) => '$' + s + '$';

  /* ------------------------------------ названия блоков ------------------------------------ */
  const TITLE = {
    cooc: [['Считаем соседства', 'Counting the neighbours', 'Qo‘shnilarni sanaymiz'], ['От счёта к PMI и PPMI', 'From counts to PMI and PPMI', 'Sanoqdan PMI va PPMI ga'], ['Сходство двух слов', 'The similarity of the two words', 'Ikki so‘z o‘xshashligi']],
    pos: [['Частоты и углы', 'Frequencies and angles', 'Chastotalar va burchaklar'], ['Векторы двух позиций', 'The vectors of the two positions', 'Ikki pozitsiya vektorlari'], ['Произведение и сдвиг', 'The product and the shift', 'Ko‘paytma va siljish']],
    sent: [['Вектор каждого текста', 'The vector of every text', 'Har bir matn vektori'], ['Сходство с запросом', 'The similarity with the query', 'So‘rov bilan o‘xshashlik'], ['Лучший текст', 'The best text', 'Eng yaxshi matn']],
    train: [['Прямой проход', 'The forward pass', 'To‘g‘ri o‘tish'], ['Потери', 'The loss', 'Yo‘qotish'], ['Обратный проход: градиенты', 'The backward pass: gradients', 'Teskari o‘tish: gradiyentlar'], ['Обновление', 'The update', 'Yangilash'], ['Проверка с новыми числами', 'The check with the new numbers', 'Yangi sonlar bilan tekshirish']],
  };
  const WHERE = { cn: 0, mr: 0, pm: 1, pp: 1, cs: 2, om: 0, an: 0, pe: 1, ad: 1, rq: 1, rk: 1, sh: 2, po: 0, nr: 1, si: 1, be: 2 };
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
        const f = { sqrt: [Math.sqrt, (x) => R`\sqrt{` + x + '}'], exp: [Math.exp, (x) => 'e^{' + x + '}', ['exp']], ln: [Math.log, (x) => R`\ln ` + (/^[\d{},.]+$|^[A-Za-z\\][^ ]*$/.test(x) && !/frac/.test(x) ? x : R`\left(` + x + R`\right)`), ['ln']], sin: [Math.sin, (x) => R`\sin ` + (/^-/.test(x) ? '(' + x + ')' : x)], cos: [Math.cos, (x) => R`\cos ` + (/^-/.test(x) ? '(' + x + ')' : x)] }[q.f];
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
    places: [(w, a) => 'Места слова ' + w + ' в тексте: ' + a + '. В окне каждого места:', (w, a) => 'Places of the word ' + w + ' in the text: ' + a + '. In the window of every place:', (w, a) => w + ' so‘zining matndagi o‘rinlari: ' + a + '. Har bir o‘rin oynasida:'],
    at: [(i, l, k) => 'Место ' + i + ': ' + l + ' — нужных слов ' + k + '.', (i, l, k) => 'Place ' + i + ': ' + l + ' — ' + k + ' of the needed words.', (i, l, k) => i + '-o‘rin: ' + l + ' — kerakli so‘z ' + k + ' ta.'],
    marg: [(w, a) => 'Места слова ' + w + ' в тексте: ' + a + '. Складываем число соседей в окне каждого:', (w, a) => 'Places of the word ' + w + ' in the text: ' + a + '. Add the number of neighbours in the window of each:', (w, a) => w + ' so‘zining matndagi o‘rinlari: ' + a + '. Har birining oynasidagi qo‘shnilar sonini qo‘shamiz:'],
    pos: ['PMI больше нуля — оставляем её.', 'PMI is above zero — keep it.', 'PMI noldan katta — qoldiramiz.'],
    neg: ['PMI меньше нуля — пишем 0.', 'PMI is below zero — write 0.', 'PMI noldan kichik — 0 yozamiz.'],
    never: ['Слова ни разу не соседствовали, поэтому 0.', 'The words were never neighbours, so 0.', 'So‘zlar biror marta ham qo‘shni bo‘lmagan, shuning uchun 0.'],
    row: [(r, i) => 'Токен имеет номер ' + r + ': берём строку ' + r + ' таблицы, координата ' + i + '.', (r, i) => 'The token has the id ' + r + ': take row ' + r + ' of the table, coordinate ' + i + '.', (r, i) => 'Token raqami ' + r + ': jadvalning ' + r + '-satrini olamiz, ' + i + '-koordinata.'],
    max: ['Сравниваем числа этой координаты у токенов текста и берём наибольшее:', 'Compare the numbers of this coordinate over the tokens of the text and take the largest:', 'Matn tokenlarida shu koordinata sonlarini solishtirib, eng kattasini olamiz:'],
    first: ['Берём вектор первого токена (cls).', 'Take the vector of the first token (cls).', 'Birinchi token vektorini olamiz (cls).'],
    one: ['В тексте один токен: среднее равно его вектору.', 'The text has one token: the mean equals its vector.', 'Matnda bitta token: o‘rtacha uning vektoriga teng.'],
    order: ['Сходства по убыванию:', 'The similarities in descending order:', 'O‘xshashliklar kamayish tartibida:'],
    zrow: [(V, u) => 'В таблице ' + V + ' строк, в примере встретились ' + u + ' разных.', (V, u) => 'The table has ' + V + ' rows, the example uses ' + u + ' different ones.', (V, u) => 'Jadvalda ' + V + ' satr, misolda ' + u + ' xili uchradi.'],
    paths: ['Слагаемое на каждый путь от величины к потерям:', 'One term for every path from the quantity to the loss:', 'Kattalikdan yo‘qotishgacha har bir yo‘lga bitta qo‘shiluvchi:'],
    times: [(k, T) => 'Токен стоит в примере ' + k + ' раз из ' + T + ', поэтому его строка получает долю ' + m$(R`\tfrac{` + k + '}{' + T + '}') + ' градиента среднего.', (k, T) => 'The token stands in the example ' + k + ' times out of ' + T + ', so its row gets the share ' + m$(R`\tfrac{` + k + '}{' + T + '}') + ' of the gradient of the mean.', (k, T) => 'Token misolda ' + T + ' tadan ' + k + ' marta turadi, shuning uchun satri o‘rtacha gradiyentining ' + m$(R`\tfrac{` + k + '}{' + T + '}') + ' ulushini oladi.'],
    cap: ['Соседств не меньше порога, поэтому вес равен 1.', 'The count is not below the threshold, so the weight is 1.', 'Qo‘shniliklar chegaradan kam emas, shuning uchun vazn 1.'],
    sigma: [(s) => 'Здесь ' + m$(R`\sigma(x) = \frac{1}{1 + e^{-x}}`) + ', ' + m$('x = ' + s) + '.', (s) => 'Here ' + m$(R`\sigma(x) = \frac{1}{1 + e^{-x}}`) + ', ' + m$('x = ' + s) + '.', (s) => 'Bu yerda ' + m$(R`\sigma(x) = \frac{1}{1 + e^{-x}}`) + ', ' + m$('x = ' + s) + '.'],
  };
  const txt = (k, lang, ...a) => { const v = W[k][ix(lang)]; return { text: typeof v === 'function' ? v(...a) : v }; };
  function more(p, f, lang) {
    const G = core();
    const D = EM.dataOf(p);
    const s = p[p.kind];
    const q = (w) => MC.embTexts.quote(w, lang);
    const n = (x) => G.KIT.ntex(x, lang, 4);
    const id = String(f.node || f.name);
    const m = /(\d+)(?:_(\d+))?$/.exec(id) || [];
    const [a, b] = [Number(m[1]), Number(m[2])];
    const w = f.src ? work(f.src, D, lang) : [];
    // единственная строка совпала бы с самой строкой листа
    const lines = w.length > 1 ? w : [];
    if (p.kind === 'cooc' && (f.help === 'cnt' || (f.help === 'marg' && !f.src))) {
      const C = EM.coocOf(s);
      const word = f.help === 'cnt' ? [s.a, s.b][a - 1] : C.vocab[a - 1];
      const at = s.tokens.map((x, i) => (x === word ? i : -1)).filter((i) => i >= 0);
      const near = (i) => s.tokens.map((x, k) => [x, k]).filter(([, k]) => k !== i && Math.abs(k - i) <= s.m).map(([x]) => x);
      const spots = at.map((i) => i + 1).join(', ');
      if (f.help === 'cnt') return [txt('places', lang, q(word), spots)].concat(at.map((i) => txt('at', lang, i + 1, near(i).map(q).join(', '), near(i).filter((x) => x === C.vocab[b - 1]).length)));
      return [txt('marg', lang, q(word), spots), { tex: at.map((i) => near(i).length).join(' + ') + ' = ' + n(f.value) }];
    }
    switch (f.help) {
      case 'ppmi': return [txt(f.src == null ? 'never' : f.value > 0 ? 'pos' : 'neg', lang)];
      case 'erow': return [txt('row', lang, s.ids[a - 1], b)];
      case 'zrow': return [txt('zrow', lang, s.E.length, new Set(s.ids).size), { tex: s.E.length + ' - ' + new Set(s.ids).size + ' = ' + n(f.value) }];
      case 'pool': {
        const T = s.texts[a - 1].filter((r) => r > 0); // 0 — пустое место PAD
        if (T.length === 1) return [txt('one', lang)];
        if (s.pool === 'cls') return [txt('first', lang)];
        if (s.pool === 'max') return [txt('max', lang), { tex: R`\max(` + T.map((r) => n(s.E[r - 1][b - 1])).join(sep(lang)) + ') = ' + n(f.value) }];
        return lines;
      }
      case 'best': {
        const M = EM.modelOf(p, 0);
        const c = s.texts.slice(1).map((_, k) => [M.X(M.sc(k + 2)), M.g[M.sc(k + 2)]]).sort((x, y) => y[1] - x[1]);
        return [txt('order', lang), { tex: c.map(([t, v]) => t + ' = ' + n(v)).join(R`,\quad `) }];
      }
      case 'gemb': { const k = s.ids.filter((r) => r === a).length; return [txt('times', lang, k, s.ids.length)].concat(lines); }
      case 'fw': return f.value === 1 ? [txt('cap', lang)].concat(lines) : lines;
      case 'sig': return [txt('sigma', lang, String(f.tex).replace(/^\\sigma\((.*)\)$/, '$1'))].concat(lines);
      case 'gvec': case 'gsim': case 'grad_r': return lines.length > 1 ? [txt('paths', lang)].concat(lines) : lines;
      default: return lines;
    }
  }

  /* ------------------------------------ строки и лист ------------------------------------ */
  /** Понятия «Математической базы» по виду величины. */
  const CONC = {
    cnt: ['cooc'], marg: ['cooc', 'sum'], total: ['cooc', 'sum'], pmi: ['pmi', 'ln'], ppmi: ['pmi'], vlen: ['norm', 'cosine'], vdot: ['dot'], cos: ['cosine'],
    erow: ['embedding', 'onehot'], mean: ['pooling'], logit: ['dot'], sig: ['sigmoid'], soft: ['softmax', 'infonce'], softc: ['softmax', 'infonce'], loss: ['ce', 'ln'], delta: ['delta'], gemb: ['sparse', 'paths'], zrow: ['sparse'],
    noise: ['noisep'], pw: ['noisep'], score: ['dot', 'skipgram'], nsl: ['negsample', 'bce', 'ln'], gdx: ['chain', 'gradient'], gvec: ['paths', 'gradient'], gb: ['gradient'], fw: ['glove'], gsc: ['glove', 'dot'], lnx: ['ln', 'glove'], gerr: ['glove'], gloss: ['glove', 'sum'],
    gdel: ['delta', 'glove'], omega: ['sinpos'], angle: ['sinpos'], pe: ['sinpos'], addpe: ['sinpos', 'embedding'], shift: ['shiftinv'], shiftr: ['shiftinv', 'rope'], rot: ['rope'],
    pool: ['pooling'], sim: ['cosine', 'temperature'], best: ['search'], unit: ['norm', 'cosine'], nce: ['infonce', 'ln'], cdel: ['delta', 'infonce'], gsim: ['paths', 'temperature'], gthru: ['normgrad', 'paths'], grad_r: ['normgrad', 'paths'], gshare: ['paths', 'pooling'], newAll: ['gdstep'],
  };
  function linesOf(p, key, lang) {
    const G = core();
    const D = EM.dataOf(p);
    const s = D.steps.find((q) => q.key === key);
    if (!s) return [];
    const sol = new Map((G.solutionSteps(p, lang, 'guided').find((q) => q.key === key) || { lines: [] }).lines.map((l) => [l.key, l]));
    return s.fields.map((f) => {
      const l = sol.get(f.key);
      const line = f.type === 'choice' ? f.lhs + ' = ' + f.show : l ? G.lineTex(l) : f.lhs + ' = ' + G.KIT.ntex(f.value, lang, 4);
      const c = (CONC[f.help] || []).slice();
      if (f.help === 'soft' && p.kind !== 'contrast') c.splice(1, 1, 'ce');
      return { tex: line, name: f.name, more: more(p, f, lang), c };
    });
  }
  const isTrain = (p) => EM.trainable(p.kind);
  /** Шаги итерации t по блокам: [[номер блока, шаг]…]. */
  function placed(p, t) {
    const D = EM.dataOf(p);
    if (!isTrain(p)) return D.steps.map((s) => [WHERE[s.base], s]);
    const loss = (s) => s.base === 'ls' || s.base === 'er';
    const cur = D.steps.filter((s) => s.t === t).map((s) => [s.ph === 'fw' ? (loss(s) ? 1 : 0) : s.ph === 'bw' ? 2 : 3, s]);
    const nx = cur.some(([b]) => b === 3) ? D.steps.filter((s) => s.t === t + 1 && s.ph === 'fw').map((s) => [4, s]) : [];
    return cur.concat(nx);
  }
  function sheet(p, lang, t = 0) {
    const G = core();
    const names = isTrain(p) ? TITLE.train : TITLE[p.kind];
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
  EM.KINDS.forEach((k) => { MC.nnArch[k].sheetTX = sheetTX; });
  MC.embSheet = { sheet, linesOf, more, work, placed, sheetTX, CONC, TITLE };
})(typeof window !== 'undefined' ? window : globalThis);
