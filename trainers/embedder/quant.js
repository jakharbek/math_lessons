/* =====================================================================================
 * Тренажёр «Embedder»: величины (MC.embQ) — кликабельные обозначения в формулах, карточка каждой величины и
 * модель «Что по чему».
 *
 *   graph(p)              — {list, at: имя → величина, deps, uses}: что из чего считается (по ленте задачи);
 *   mark(tex, ctx)        — обернуть в формуле каждую известную величину (\htmlData{nn=имя}{…});
 *   info(p, имя, lang, K) — карточка: что это, значение, откуда берётся, из чего складывается, где используется;
 *   model(p, t), layout   — схема обучения для MC.nnWbw (trainers/neural-net/wbw.js): слои снизу вверх.
 * Подключается к MC.nnSym и MC.nnWbw через ADAPT[kind]; рисунки (views.js, net3d.js) и «Что если» (dep.js) берут
 * связи отсюда же.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const EM = MC.emb;
  const T = MC.embTexts;
  const { ix, split } = T;
  const LG = ['ru', 'en', 'uz'];
  const core = () => MC.embedderTrainer._pure;

  /* ------------------------------------ связи ------------------------------------ */
  const CACHE = new WeakMap();
  function graph(p) {
    const D = EM.dataOf(p);
    if (CACHE.has(D)) return CACHE.get(D);
    const at = new Map();
    D.given.forEach((g) => at.set(g.name, { name: g.name, tex: g.tex, value: g.value, given: true, step: null, f: null }));
    D.steps.forEach((s) => s.fields.forEach((f) => at.set(f.name, { name: f.name, tex: f.lhs, value: f.value, given: false, step: s.key, t: s.t, type: f.type, f })));
    const deps = new Map();
    const uses = new Map([...at.keys()].map((k) => [k, []]));
    at.forEach((q, k) => {
      let d = [];
      if (q.f) {
        d = String(q.f.src || '').match(/[A-Za-z]+\d*(?:_\d+)?(?:n\d+)?/g) || [];
        if (!q.f.src) {
          const M = D.it[q.t];
          const x = q.f.node && M.BY[q.f.node];
          if (x && x.in) d = x.in.map((id) => M.BY[id].name);
          else if (q.f.help === 'best') d = p.sent.texts.slice(1).map((_, j) => M.sc(j + 2));
        }
      }
      d = [...new Set(d)].filter((x) => x !== k && at.has(x));
      deps.set(k, d);
      d.forEach((x) => uses.get(x).push(k));
    });
    const G = { D, list: [...at.values()], at, deps, uses };
    CACHE.set(D, G);
    return G;
  }
  /** Все величины, от которых зависит name (up = true — которые зависят от неё). */
  function reach(G, name, up) {
    const out = new Set();
    const go = (k) => (up ? G.uses : G.deps).get(k).forEach((x) => { if (!out.has(x)) { out.add(x); go(x); } });
    if (G.at.has(name)) go(name);
    return out;
  }

  /* ------------------------------------ разметка формул ------------------------------------ */
  const DICT = new WeakMap();
  function dict(p) {
    const G = graph(p);
    if (!DICT.has(G)) DICT.set(G, G.list.filter((q) => q.tex).map((q) => [q.tex, q.name]).sort((a, b) => b[0].length - a[0].length));
    return DICT.get(G);
  }
  const isL = (c) => /[A-Za-z]/.test(c || '');
  const close = (s, i) => { // индекс парной скобки к s[i] === '{'
    let d = 0;
    for (let k = i; k < s.length; k++) {
      if (s[k] === '\\') { k++; continue; }
      if (s[k] === '{') d++;
      else if (s[k] === '}' && !--d) return k;
    }
    return -1;
  };
  function hitAt(S, i, list) {
    for (const [t, name] of list) {
      if (!S.startsWith(t, i)) continue;
      const nx = S.slice(i + t.length, i + t.length + 3);
      if (isL(t[0]) && (isL(S[i - 1]) || S[i - 1] === '\\')) continue;
      if (isL(t[t.length - 1]) && (isL(nx[0]) || nx[0] === '(')) continue;
      if (nx[0] === '_' || nx[0] === "'" || nx === '^{(' || nx === '^{a' || nx === '^{b') continue; // та же буква другой величины
      return [t, name];
    }
    return null;
  }
  const wrapTo = (out, name, inner) => {
    const w = '\\htmlData{nn=' + name + '}{' + inner + '}';
    return /[\^_]\s*$/.test(out) || /\\(?:hat|tilde|sqrt|frac|dfrac|tfrac)\s*$/.test(out) ? '{' + w + '}' : w;
  };
  function mark(src, c) {
    const S = String(src || '');
    const list = dict(c.p);
    const G = graph(c.p);
    let out = '';
    let i = 0;
    while (i < S.length) {
      const h = hitAt(S, i, list);
      if (h) {
        // у градиента и потери, и сама величина внутри дроби — тоже кликабельны
        const m = /^\\frac\{\\partial (L(?:\^\{\((\d+)\)\})?)\}\{\\partial (.*)\}$/.exec(h[0]);
        let inner = h[0];
        if (m) {
          const id = h[1].slice(1);
          const k = /n\d+$/.exec(id);
          const own = G.at.has(id) ? id : k && G.at.has(id.slice(0, k.index)) ? id.slice(0, k.index) : null;
          inner = '\\frac{\\partial \\htmlData{nn=L' + (m[2] ? 'n' + m[2] : '') + '}{' + m[1] + '}}{\\partial ' + (own ? '\\htmlData{nn=' + own + '}{' + m[3] + '}' : m[3]) + '}';
        }
        out += wrapTo(out, h[1], inner);
        i += h[0].length;
        continue;
      }
      const m = /^\\(?:text[a-z]*|mathrm|operatorname|begin|end)\{/.exec(S.slice(i, i + 20));
      const e = m ? close(S, i + m[0].length - 1) : -1;
      if (e > 0) { out += S.slice(i, e + 1); i = e + 1; continue; }
      const cmd = /^\\(?:[A-Za-z]+|.)/.exec(S.slice(i, i + 24));
      if (cmd) { out += cmd[0]; i += cmd[0].length; continue; }
      out += S[i++];
    }
    return out;
  }
  const ctxOf = (p, t) => ({ ad: ADAPT, p, t: t || 0 });

  /* ------------------------------------ карточка ------------------------------------ */
  const vecT = (a, b, c, d, e, f) => [[a, b], [c, d], [e, f]];
  const GIV = {
    eta: vecT('Темп обучения', 'Какую долю градиента вычитают за шаг.', 'The learning rate', 'What fraction of the gradient is subtracted per step.', 'O‘qitish tezligi', 'Bir qadamda gradiyentning qancha ulushi ayriladi.'),
    tau: vecT('Температура', 'На неё делят сходства перед softmax. Чем она меньше, тем резче выбор.', 'The temperature', 'The similarities are divided by it before the softmax. The smaller it is, the sharper the choice.', 'Harorat', 'Softmaxdan oldin o‘xshashliklar unga bo‘linadi. U qancha kichik bo‘lsa, tanlov shuncha keskin.'),
    xm: vecT('Порог веса пары', 'Начиная с этого числа соседств вес пары равен 1.', 'The threshold of the pair weight', 'From this co-occurrence count on the weight of the pair is 1.', 'Juftlik vazni chegarasi', 'Shu qo‘shniliklar sonidan boshlab juftlik vazni 1 ga teng.'),
    mp: vecT('Первая позиция', 'Номер места первого слова.', 'The first position', 'The place number of the first word.', 'Birinchi pozitsiya', 'Birinchi so‘zning o‘rin raqami.'),
    np: vecT('Вторая позиция', 'Номер места второго слова.', 'The second position', 'The place number of the second word.', 'Ikkinchi pozitsiya', 'Ikkinchi so‘zning o‘rin raqami.'),
    base: vecT('Основание частот', 'Чем оно больше, тем медленнее крутятся дальние пары координат.', 'The base of the frequencies', 'The larger it is, the slower the later coordinate pairs turn.', 'Chastotalar asosi', 'U qancha katta bo‘lsa, keyingi koordinatalar juftliklari shuncha sekin aylanadi.'),
    E: vecT('Число таблицы эмбеддингов', 'Координата вектора токена: строка — номер токена, столбец — номер координаты.', 'A number of the embedding table', 'A coordinate of a token vector: the row is the token id, the column is the coordinate.', 'Embeddinglar jadvali soni', 'Token vektorining koordinatasi: satr — token raqami, ustun — koordinata raqami.'),
    'lookup.W': vecT('Вес выхода', 'С каким весом координата среднего вектора входит в оценку класса.', 'An output weight', 'The weight with which a coordinate of the mean vector enters the score of a class.', 'Chiqish vazni', 'O‘rtacha vektor koordinatasi sinf bahosiga qanday vazn bilan kiradi.'),
    'lookup.b': vecT('Сдвиг выхода', 'Прибавляется к оценке класса.', 'The output bias', 'Is added to the score of the class.', 'Chiqish siljishi', 'Sinf bahosiga qo‘shiladi.'),
    'sgns.v': vecT('Вектор центрального слова', 'Входной вектор: после обучения обычно именно его и используют.', 'The vector of the centre word', 'The input vector: this is the one usually used after training.', 'Markaziy so‘z vektori', 'Kirish vektori: o‘qitishdan keyin odatda shu ishlatiladi.'),
    'sgns.u': vecT('Выходной вектор', 'Вектор слова в роли соседа. Слово 1 — настоящий сосед, остальные — шум.', 'An output vector', 'The vector of a word in the role of a neighbour. Word 1 is the real neighbour, the others are noise.', 'Chiqish vektori', 'So‘zning qo‘shni rolidagi vektori. 1-so‘z — haqiqiy qo‘shni, qolganlari — shovqin.'),
    'sgns.c': vecT('Частота слова', 'Сколько раз слово встретилось в тексте: отсюда берут вероятности шума.', 'The frequency of a word', 'How many times the word occurs in the text: the noise probabilities come from it.', 'So‘z chastotasi', 'So‘z matnda necha marta uchragan: shovqin ehtimolliklari shundan olinadi.'),
    'cbow.c': vecT('Вектор соседа', 'Входной вектор слова из контекста.', 'The vector of a context word', 'The input vector of a word of the context.', 'Qo‘shni vektori', 'Kontekstdagi so‘zning kirish vektori.'),
    'cbow.u': vecT('Выходной вектор', 'Вектор слова в роли ответа: с ним сравнивают среднее соседей.', 'An output vector', 'The vector of a word in the role of the answer: the mean of the context is compared with it.', 'Chiqish vektori', 'So‘zning javob rolidagi vektori: qo‘shnilar o‘rtachasi u bilan solishtiriladi.'),
    'glove.w': vecT('Вектор слова', 'Вектор центрального слова.', 'The word vector', 'The vector of the centre word.', 'So‘z vektori', 'Markaziy so‘z vektori.'),
    'glove.b': vecT('Сдвиг слова', 'Забирает на себя общую частоту слова.', 'The bias of the word', 'Absorbs the overall frequency of the word.', 'So‘z siljishi', 'So‘zning umumiy chastotasini o‘ziga oladi.'),
    'glove.c': vecT('Вектор соседа', 'Второй набор векторов: слово в роли соседа.', 'The context vector', 'The second set of vectors: the word in the role of a neighbour.', 'Qo‘shni vektori', 'Vektorlarning ikkinchi to‘plami: so‘z qo‘shni rolida.'),
    'glove.t': vecT('Сдвиг соседа', 'Забирает на себя частоту соседнего слова.', 'The bias of the context word', 'Absorbs the frequency of the context word.', 'Qo‘shni siljishi', 'Qo‘shni so‘z chastotasini o‘ziga oladi.'),
    'glove.X': vecT('Число соседств', 'Сколько раз слова встретились рядом во всём тексте.', 'The co-occurrence count', 'How many times the words occurred together in the whole text.', 'Qo‘shniliklar soni', 'So‘zlar butun matnda necha marta yonma-yon uchragan.'),
    'pos.e': vecT('Эмбеддинг слова', 'Вектор слова до того, как к нему прибавили позицию.', 'The word embedding', 'The vector of the word before the position is added.', 'So‘z embeddingi', 'Pozitsiya qo‘shilishidan oldingi so‘z vektori.'),
    'pos.q': vecT('Запрос', 'Вектор запроса до поворота.', 'The query', 'The query vector before the rotation.', 'So‘rov', 'Burishdan oldingi so‘rov vektori.'),
    'pos.k': vecT('Ключ', 'Вектор ключа до поворота.', 'The key', 'The key vector before the rotation.', 'Kalit', 'Burishdan oldingi kalit vektori.'),
    'contrast.a': vecT('Вектор запроса', 'Его двигает обучение, чтобы запрос узнавал свою пару.', 'The query vector', 'Training moves it so that the query recognises its pair.', 'So‘rov vektori', 'So‘rov o‘z juftini tanishi uchun o‘qitish uni siljitadi.'),
    'contrast.b': vecT('Вектор пары', 'Текст, который подходит к запросу с тем же номером; для других запросов он — отрицательный пример.', 'The pair vector', 'The text that matches the query with the same number; for the other queries it is a negative sample.', 'Juft vektori', 'Shu raqamli so‘rovga mos matn; boshqa so‘rovlar uchun u manfiy misol.'),
  };
  const NOTE = split({
    upT: ['Число после шага обучения', 'The number after the training step', 'O‘qitish qadamidan keyingi son'],
    upW: ['Старое число плюс сдвиг $-\\eta\\,\\frac{\\partial L}{\\partial\\theta}$: шаг против градиента.', 'The old number plus the shift $-\\eta\\,\\frac{\\partial L}{\\partial\\theta}$: a step against the gradient.', 'Eski songa $-\\eta\\,\\frac{\\partial L}{\\partial\\theta}$ siljish qo‘shiladi: gradiyentga qarshi qadam.'],
    init: ['Дано в условии.', 'Given in the statement.', 'Shartda berilgan.'],
    fixed: ['Обучение это число не меняет.', 'Training does not change this number.', 'O‘qitish bu sonni o‘zgartirmaydi.'],
    idle: ['Этого токена нет в примере, поэтому его градиент равен нулю и строка не меняется.', 'This token is not in the example, so its gradient is zero and the row does not change.', 'Bu token misolda yo‘q, shuning uchun gradiyenti nol va satr o‘zgarmaydi.'],
    paths: [(n) => 'Величина влияет на потери ' + n + ' путями, вклады складываются.', (n) => 'The quantity acts on the loss along ' + n + ' paths, the contributions are added.', (n) => 'Kattalik yo‘qotishga ' + n + ' yo‘l bilan ta’sir qiladi, hissalar qo‘shiladi.'],
  });
  const plain = (s) => String(s).replace(/\s*\$[^$]*\$/g, '').trim();
  const helpOf = (f, lang) => (f.upd ? { t: NOTE[lang].upT, what: NOTE[lang].upW } : T.FHELP[lang][f.help] || {});
  const givOf = (p, name) => { const k = /^[A-Za-z]+/.exec(name)[0]; return GIV[p.kind + '.' + k] || GIV[k] || GIV.E; };
  function kindOf(name, lang, p) {
    const q = graph(p).at.get(name);
    if (!q) return name;
    return q.given ? givOf(p, name)[ix(lang)][0] : plain(helpOf(q.f, LG[ix(lang)]).t || name);
  }
  function info(p, name, lang, K) {
    const G = graph(p);
    const q = G.at.get(name);
    if (!q) return null;
    const lg = LG[ix(lang)];
    const kit = K || core().KIT;
    const NT = NOTE[lg];
    const out = { key: name, name: q.tex, kind: kindOf(name, lang, p), what: '', value: null, shape: null, step: q.step, iter: EM.trainable(p.kind) && !q.given ? q.t : null, from: [], parts: G.deps.get(name).slice(), used: G.uses.get(name).slice(), concepts: [], notes: [], tag: 'x' };
    if (q.given) {
      out.what = givOf(p, name)[ix(lang)][1];
      out.value = kit.ntex(q.value, lang, 6);
      out.notes.push(NT.init);
      const x = G.D.it[0].BY[name];
      if (x && x.idle) out.notes.push(NT.idle);
      else if (EM.trainable(p.kind) && (!x || x.kind === 'input')) out.notes.push(NT.fixed);
      return out;
    }
    const f = q.f;
    const h = helpOf(f, lg);
    out.what = h.what || '';
    out.value = f.type === 'num' ? kit.ntex(q.value, lang, 4) : f.show;
    if (h.rule && !f.src) out.from.push(h.rule);
    const line = MC.embSheet.linesOf(p, q.step, lang).find((l) => l.name === name);
    if (line) {
      if (line.tex !== q.tex + ' = ' + out.value) out.from.push(line.tex);
      line.more.filter((m) => m.tex).slice(0, 10).forEach((m) => { if (!out.from.includes(m.tex)) out.from.push(m.tex); });
      out.concepts = line.c.slice();
    }
    if (f.grad && f.node) {
      out.tag = 'g';
      const n = EM.gradTerms ? (G.D.it[q.t].uses[f.node] || []).length : 0;
      if (n > 1) out.notes.push(NT.paths(n));
    }
    if (h.err) out.notes.push(h.err);
    return out;
  }
  const nameTex = (p, name) => { const q = graph(p).at.get(name); return q ? q.tex : name; };
  const ADAPT = { mark, ctxOf, info, nameTex, kindOf };

  /* ------------------------------------ «Что по чему» ------------------------------------ */
  const GRP = {
    lookup: { E: ['Таблица E', 'The table E', 'E jadvali'], e: ['Строки примера', 'Rows of the example', 'Misol satrlari'], h: ['Среднее', 'The mean', 'O‘rtacha'], W: ['Веса выхода', 'Output weights', 'Chiqish vaznlari'] },
    sgns: { v: ['Центральное слово', 'The centre word', 'Markaziy so‘z'], u: ['Выходные векторы', 'Output vectors', 'Chiqish vektorlari'] },
    cbow: { c: ['Соседи', 'The context', 'Qo‘shnilar'], h: ['Среднее', 'The mean', 'O‘rtacha'], u: ['Выходные векторы', 'Output vectors', 'Chiqish vektorlari'] },
    glove: { w: ['Слово', 'The word', 'So‘z'], c: ['Векторы соседей', 'Context vectors', 'Qo‘shni vektorlari'], f: ['Вес и цель', 'Weight and target', 'Vazn va maqsad'], s: ['Предсказание и ошибка', 'Prediction and error', 'Bashorat va xato'] },
    contrast: { a: ['Запросы', 'Queries', 'So‘rovlar'], b: ['Пары', 'Pairs', 'Juftlar'], x: ['Нормировка', 'Normalisation', 'Normallash'], s: ['Сходства', 'Similarities', 'O‘xshashliklar'] },
    any: { s: ['Оценки', 'Scores', 'Baholar'], p: ['Вероятности', 'Probabilities', 'Ehtimolliklar'], L: ['Потери', 'The loss', 'Yo‘qotish'] },
  };
  const ALIAS = { lookup: { o: 's', b: 'W' }, glove: { b: 'w', t: 'c', k: 'f', e: 's' }, contrast: { ra: 'x', rb: 'x', y: 'x', q: 'p' } };
  const MODELS = new WeakMap();
  /** Модель схемы: только величины, от которых зависят потери. */
  function model(p, n = 0) {
    const M0 = EM.modelOf(p, n);
    if (MODELS.has(M0)) return MODELS.get(M0);
    const S = new Set(EM.live(M0));
    const M = Object.create(M0);
    // GloVe: вес пары и логарифм счёта — данные задачи, схема начинается с них
    const data = p.kind === 'glove' ? M0.nodes.filter((x) => x.in && x.in.every((q) => M0.BY[q].kind === 'input')).map((x) => x.id) : [];
    if (data.length) M0.nodes.forEach((x) => x.kind === 'input' && S.delete(x.id));
    M.nodes = M0.nodes.filter((x) => S.has(x.id)).map((x) => (data.includes(x.id) ? Object.assign({}, x, { in: undefined, kind: 'input' }) : x));
    M.ids = M.nodes.map((x) => x.id);
    M.BY = Object.fromEntries(M.nodes.map((x) => [x.id, x]));
    M.anc = {};
    M.uses = Object.fromEntries(M.ids.map((id) => [id, M0.uses[id].filter((c) => S.has(c))]));
    M.live = S;
    M.stages = () => EM.stages(M);
    M.ys = [];
    M.t = n;
    const al = ALIAS[p.kind] || {};
    M.nodes.forEach((x) => { const k = /^[A-Za-z]+/.exec(x.id)[0]; x.grp = al[k] || k; });
    M.layout = (W) => layout(M, W);
    M.final = (bars, f) => finalRows(M, bars, f);
    MODELS.set(M0, M);
    return M;
  }
  /** Итог обратного прохода: градиент каждого вектора параметров. */
  function finalRows(M, bars, f) {
    const by = new Map();
    M.nodes.filter((x) => x.kind === 'param').forEach((x) => {
      const m = /^([A-Za-z]+)(\d+)?(?:_(\d+))?$/.exec(x.id);
      const vec = m[1] === 'W' ? 'W' + m[3] : m[3] ? m[1] + m[2] : M.BY[m[1] + '2'] && !['b', 't'].includes(m[1]) ? m[1] : x.id;
      if (!by.has(vec)) by.set(vec, []);
      by.get(vec).push(x);
    });
    const rows = [...by.values()].map((xs) => {
      const one = xs.length === 1;
      const g = M.gName(xs[0].id)[1];
      if (one) return g + ' = ' + f(bars[xs[0].id]);
      const w = /^W/.test(xs[0].id);
      const name = g.replace(/_\{(\d+)(?:,(\d+))?\}\}$/, (q, a, b) => (w ? '_{\\cdot,' + b + '}}' : b ? '_{' + a + '}}' : '}'));
      return name + ' = \\begin{bmatrix}' + xs.map((x) => f(bars[x.id])).join(' & ') + '\\end{bmatrix}';
    });
    const out = [];
    for (let i = 0; i < rows.length; i += 2) out.push(rows.slice(i, i + 2).join(',\\quad '));
    return out;
  }

  /** Схема снизу вверх: слой — ранг величины; вес произведения с одним получателем — точка на стрелке. */
  function layout(M, W) {
    const dots = new Set();
    const pills = new Set();
    M.nodes.forEach((x) => {
      (x.pairs || []).forEach(([, w]) => { if (M.BY[w].kind === 'param' && M.uses[w].length === 1) dots.add(w); });
      (x.bias || []).forEach((b) => pills.add(b));
    });
    const rk = {};
    M.nodes.forEach((x) => { rk[x.id] = x.in ? x.rk : 0; });
    M.nodes.forEach((x) => { if (!x.in && !dots.has(x.id) && !pills.has(x.id)) rk[x.id] = Math.max(0, Math.min(...M.uses[x.id].map((c) => rk[c])) - 1); });
    const boxes = M.nodes.filter((x) => !dots.has(x.id) && !pills.has(x.id));
    const levels = [...new Set(boxes.map((x) => rk[x.id]))].sort((a, b) => a - b);
    const BW = 48;
    const gap = (a, b) => (a.grp !== b.grp ? 22 : /_/.test(a.id) && a.id.split('_')[0] !== b.id.split('_')[0] ? 14 : 6);
    const widthOf = (row) => {
      const step = row.some((x) => x.pairs && x.pairs.some(([, w]) => dots.has(w))) ? (row.some((x) => (x.bias || []).length > 1) ? 124 : 96) : 0;
      let w = 0;
      row.forEach((x, i) => { w += i ? Math.max(BW + gap(row[i - 1], x), step) : BW; });
      return { w, step };
    };
    const rows = levels.map((r) => boxes.filter((x) => rk[x.id] === r));
    const need = Math.max(...rows.map((r) => widthOf(r).w)) + 60;
    const w0 = Math.round(Math.max(W, need));
    const hasDot = (row) => row.some((x) => x.pairs && x.pairs.some(([, w]) => dots.has(w)));
    const hs = rows.map((row, i) => (i === 0 ? 0 : hasDot(row) ? 104 : Math.max(row.length, rows[i - 1].length) > 6 ? 92 : 74));
    const H = 34 + hs.reduce((a, b) => a + b, 0) + 34;
    const P = {};
    const inst = [];
    const segs = [];
    const put = (id, x, y, w, shape, h) => { const q = { x, y, w, h, shape }; if (!P[id]) P[id] = q; inst.push({ id, p: q }); return q; };
    let y = H - 34;
    rows.forEach((row, i) => {
      y -= hs[i];
      const { w, step } = widthOf(row);
      const k = Math.min(1.5, Math.max(1, (w0 - 60) / Math.max(1, w)));
      let x = w0 / 2 - (w * k) / 2 + (BW * k) / 2;
      row.forEach((q, j) => {
        if (j) x += Math.max(BW + gap(row[j - 1], q), step) * k;
        put(q.id, x, y, BW, 'box', 38);
      });
    });
    const edge = (p, tx, ty, g) => {
      const dx = tx - p.x;
      const dy = ty - p.y;
      const sx = Math.abs(dx) > 1e-9 ? (p.w / 2 + g) / Math.abs(dx) : Infinity;
      const sy = Math.abs(dy) > 1e-9 ? (p.h / 2 + g) / Math.abs(dy) : Infinity;
      const f = Math.min(sx, sy);
      return [p.x + dx * f, p.y + dy * f];
    };
    const seg = (a, b, pairs, tip) => segs.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], pairs, tip });
    M.nodes.forEach((x) => {
      if (!x.in) return;
      const b = P[x.id];
      const via = new Map((x.pairs || []).filter(([, w]) => dots.has(w)).map(([a, w]) => [a, w]));
      let k = 0;
      x.in.forEach((id) => {
        if (dots.has(id) || (x.bias || []).includes(id)) return;
        const a = P[id];
        const m1 = edge(a, b.x, b.y, 1);
        const m2 = edge(b, a.x, a.y, 3);
        const w = via.get(id);
        if (!w) { seg(m1, m2, [[id, x.id]], true); return; }
        const f = via.size > 1 ? 0.76 - (0.42 * k++) / (via.size - 1) : 0.6;
        const m = [m1[0] + (m2[0] - m1[0]) * f, m1[1] + (m2[1] - m1[1]) * f];
        seg(m1, m, [[id, x.id]], false);
        seg(m, m2, [[id, x.id], [w, x.id]], true);
        put(w, m[0], m[1], 0, 'dot', 0);
      });
      (x.bias || []).forEach((id, j) => {
        const side = j ? -1 : 1;
        const pl = put(id, b.x + side * (b.w / 2 + 14), b.y - 25, 24, 'pill', 17);
        seg([pl.x - side * 6, pl.y + 9], [b.x + side * (b.w / 2 - 4), b.y - b.h / 2 - 1], [[id, x.id]], false);
      });
    });
    inst.sort((a, b) => (a.p.shape === 'dot') - (b.p.shape === 'dot'));
    return { W: w0, H: Math.round(H), P, inst, segs, vert: false };
  }

  const HINT = split({
    lookup: ['Снизу вверх: строки таблицы $E$ копируются в $e$, усредняются в $h$, дают оценку $o$, вероятность $p$ и потери $L$. Веса $W$ стоят точками на стрелках. Строк, которых нет в примере, на схеме нет: их градиент равен нулю.', 'From bottom to top: the rows of the table $E$ are copied to $e$, averaged into $h$, give the score $o$, the probability $p$ and the loss $L$. The weights $W$ are dots on the arrows. Rows that are not in the example are not drawn: their gradient is zero.', 'Pastdan yuqoriga: $E$ jadval satrlari $e$ ga ko‘chiriladi, $h$ ga o‘rtachalanadi, $o$ baho, $p$ ehtimollik va $L$ yo‘qotishni beradi. $W$ vaznlar strelkalardagi nuqtalar. Misolda yo‘q satrlar chizilmagan: gradiyenti nol.'],
    sgns: ['Вектор $v$ участвует в каждой оценке, поэтому из него выходит много стрелок — его градиент складывается. Координаты $u$ стоят точками на стрелках: каждая нужна только своей оценке.', 'The vector $v$ takes part in every score, so many arrows leave it — its gradient is a sum. The coordinates $u$ are dots on the arrows: each is needed by its own score only.', '$v$ vektor har bir bahoda qatnashadi, shuning uchun undan ko‘p strelka chiqadi — gradiyenti qo‘shiladi. $u$ koordinatalari strelkalardagi nuqtalar: har biri faqat o‘z bahosiga kerak.'],
    cbow: ['Векторы соседей $c$ усредняются в $h$, а $h$ сравнивают с выходным вектором каждого слова (точки на стрелках). Softmax связывает все оценки: каждая вероятность зависит от каждой.', 'The context vectors $c$ are averaged into $h$, and $h$ is compared with the output vector of every word (the dots on the arrows). The softmax ties all scores: every probability depends on each of them.', 'Qo‘shnilar vektorlari $c$ $h$ ga o‘rtachalanadi, $h$ esa har bir so‘zning chiqish vektori bilan solishtiriladi (strelkalardagi nuqtalar). Softmax barcha baholarni bog‘laydi: har bir ehtimollik har biriga bog‘liq.'],
    glove: ['Вес пары $f$ и цель $\\ell = \\ln X$ посчитаны из текста заранее — это данные. Векторы и сдвиги дают предсказание $s$, его разность с целью — ошибка $e$, а $f e^2$ складываются в потери.', 'The weight $f$ and the target $\\ell = \\ln X$ are computed from the text in advance — they are data. The vectors and biases give the prediction $s$, its difference with the target is the error $e$, and $f e^2$ add up to the loss.', 'Juftlik vazni $f$ va $\\ell = \\ln X$ maqsad matndan oldindan hisoblangan — bu ma’lumot. Vektorlar va siljishlar $s$ bashoratni beradi, uning maqsaddan farqi — $e$ xato, $f e^2$ lar yo‘qotishga qo‘shiladi.'],
    contrast: ['Каждый запрос сравнивается с каждой парой, поэтому от любого вектора стрелки идут к целой строке или столбцу сходств. Softmax сравнивает сходства между собой.', 'Every query is compared with every pair, so the arrows go from any vector to a whole row or column of similarities. The softmax compares the similarities with each other.', 'Har bir so‘rov har bir juft bilan solishtiriladi, shuning uchun istalgan vektordan strelkalar o‘xshashliklarning butun satri yoki ustuniga boradi. Softmax o‘xshashliklarni o‘zaro solishtiradi.'],
    xNote: ['Промежуточные векторы сами не обучаются: их накопленные нужны, чтобы дойти до таблиц.', 'The intermediate vectors are not trained themselves: their accumulated derivatives are needed to reach the tables.', 'Oraliq vektorlarning o‘zi o‘qitilmaydi: to‘plangan hosilalari jadvallarga yetib borish uchun kerak.'],
    fin: ['Последние накопленные — градиенты всех векторов: ровно те числа, что в шагах обратного прохода.', 'The last accumulated derivatives are the gradients of all vectors: exactly the numbers of the backward steps.', 'Oxirgi to‘plangan hosilalar — barcha vektorlar gradiyentlari: teskari o‘tish qadamlaridagi sonlarning o‘zi.'],
  });
  const textOf = (kind) => (lang) => {
    const X = HINT[LG[ix(lang)]];
    return { hint: X[kind], xNote: X.xNote, fin: X.fin, grpName: (gk) => ((GRP[kind] || {})[gk] || GRP.any[gk] || [gk, gk, gk])[ix(lang)] };
  };

  EM.KINDS.forEach((k) => {
    if (MC.nnSym) MC.nnSym.ADAPT[k] = ADAPT;
    if (MC.nnWbw && EM.trainable(k)) MC.nnWbw.ADAPT[k] = { model, text: textOf(k) };
  });
  MC.embQ = { graph, reach, mark, ctxOf, info, nameTex, kindOf, model, layout, finalRows, textOf, ADAPT };
})(typeof window !== 'undefined' ? window : globalThis);
