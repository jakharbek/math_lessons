/* =====================================================================================
 * Тренажёр «Функции потерь»: величины (MC.lossQ) — кликабельные обозначения в формулах, карточка каждой величины и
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
  const LS = MC.loss;
  const T = MC.lossTexts;
  const { ix, split } = T;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const core = () => MC.lossTrainer._pure;

  /* ------------------------------------ связи ------------------------------------ */
  const CACHE = new WeakMap();
  function graph(p) {
    const D = LS.dataOf(p);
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
          else if (q.f.help === 'side') d = [M.gName(q.f.node)[0]];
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
    eta: vecT('Темп обучения', 'Какую долю градиента вычитают за шаг. Слишком большой — и вес перескочит минимум.', 'The learning rate', 'What fraction of the gradient is subtracted per step. If it is too large, the weight jumps over the minimum.', 'O‘qitish tezligi', 'Bir qadamda gradiyentning qancha ulushi ayriladi. Juda katta bo‘lsa, vazn minimumdan sakrab o‘tadi.'),
    w: vecT('Вес', 'Параметр модели: его меняет обучение, чтобы потери уменьшались.', 'The weight', 'A parameter of the model: training changes it so that the loss decreases.', 'Vazn', 'Model parametri: yo‘qotish kamayishi uchun o‘qitish uni o‘zgartiradi.'),
    b: vecT('Сдвиг', 'Параметр модели: прибавляется к сумме и тоже обучается.', 'The bias', 'A parameter of the model: it is added to the sum and is trained too.', 'Siljish', 'Model parametri: yig‘indiga qo‘shiladi va u ham o‘qitiladi.'),
    x: vecT('Вход', 'Признак примера. Это данные: по ним производную не считают, их не обучают.', 'The input', 'A feature of the example. It is data: it is not trained.', 'Kirish', 'Misol belgisi. Bu ma’lumot: u o‘qitilmaydi.'),
    y: vecT('Правильный ответ', 'С ним сравнивают ответ модели.', 'The right answer', 'The answer of the model is compared with it.', 'To‘g‘ri javob', 'Model javobi u bilan solishtiriladi.'),
    eps: vecT('Малое число $\\varepsilon$', 'Сила сглаживания меток, а у Dice — защита от деления на ноль.', 'The small number $\\varepsilon$', 'The strength of label smoothing, and for Dice the protection from division by zero.', 'Kichik son $\\varepsilon$', 'Belgilarni silliqlash kuchi, Diceda esa nolga bo‘lishdan himoya.'),
    kap: vecT('Порог Хьюбера', 'Ошибки меньше порога штрафуются квадратом, больше — прямой.', 'The Huber threshold', 'Errors below the threshold are penalised by the square, larger ones by a straight line.', 'Huber chegarasi', 'Chegaradan kichik xatolar kvadrat bilan, kattalari to‘g‘ri chiziq bilan jarimalanadi.'),
    tau: vecT('Уровень квантиля', 'Цена единицы, на которую ответ занижен; цена завышения — $1 - \\tau$.', 'The level of the quantile', 'The price of a unit by which the answer is too low; the price of too high is $1 - \\tau$.', 'Kvantil darajasi', 'Javob bir birlikka past bo‘lish narxi; baland bo‘lish narxi — $1 - \\tau$.'),
    om: vecT('Вес класса', 'Во сколько раз дороже ошибка на этом классе.', 'The class weight', 'How many times more an error on this class costs.', 'Sinf vazni', 'Shu sinfdagi xato necha baravar qimmat.'),
    al: vecT('Множитель фокальных потерь', 'Общий вес примера.', 'The factor of the focal loss', 'The overall weight of the example.', 'Fokal yo‘qotish ko‘paytuvchisi', 'Misolning umumiy vazni.'),
    gam: vecT('Степень фокальных потерь', 'Чем она больше, тем сильнее гаснут лёгкие примеры.', 'The power of the focal loss', 'The larger it is, the more the easy examples fade.', 'Fokal yo‘qotish darajasi', 'U qancha katta bo‘lsa, oson misollar shuncha so‘nadi.'),
    'grow.a': vecT('Крутизна чаши', 'Во сколько раз потери растут быстрее обычного квадрата.', 'The steepness of the bowl', 'How many times faster than a plain square the loss grows.', 'Kosa tikligi', 'Yo‘qotish oddiy kvadratdan necha baravar tez o‘sadi.'),
    'grow.c': vecT('Положение минимума', 'Число, которое вычитают внутри скобки: оно сдвигает дно чаши.', 'The place of the minimum', 'The number subtracted inside the bracket: it moves the bottom of the bowl.', 'Minimum o‘rni', 'Qavs ichida ayriladigan son: kosa tubini suradi.'),
    'grow.d': vecT('Высота дна', 'Наименьшее значение потерь. Оно не обязано быть нулём.', 'The height of the bottom', 'The smallest value of the loss. It need not be zero.', 'Tub balandligi', 'Yo‘qotishning eng kichik qiymati. U nol bo‘lishi shart emas.'),
    'grow.h': vecT('Малый сдвиг', 'Проба: на столько сдвигают вес, чтобы измерить наклон. Знак может быть любым.', 'The small shift', 'A probe: the weight is moved by this much to measure the slope. The sign may be any.', 'Kichik siljish', 'Sinov: qiyalikni o‘lchash uchun vazn shuncha suriladi. Ishorasi istalgancha bo‘lishi mumkin.'),
    'versus.z': vecT('Сумма до сигмоиды', 'Оценка модели (логит). Далеко от нуля сигмоида становится плоской.', 'The sum before the sigmoid', 'The score of the model (the logit). Far from zero the sigmoid becomes flat.', 'Sigmoidagacha yig‘indi', 'Model bahosi (logit). Noldan uzoqda sigmoida yassi bo‘ladi.'),
    'dist.p': vecT('Настоящая вероятность', 'Как часто исход случается на самом деле.', 'The true probability', 'How often the outcome really happens.', 'Haqiqiy ehtimollik', 'Natija aslida qanchalik tez-tez bo‘ladi.'),
    'dist.q': vecT('Вероятность по модели', 'Как часто, по мнению модели, случается исход.', 'The probability by the model', 'How often the model believes the outcome happens.', 'Model bo‘yicha ehtimollik', 'Model fikricha, natija qanchalik tez-tez bo‘ladi.'),
    'triplet.a': vecT('Координата якоря', 'Вектор, с которым сравнивают два других.', 'A coordinate of the anchor', 'The vector the two others are compared with.', 'Langar koordinatasi', 'Qolgan ikkitasi solishtiriladigan vektor.'),
    'triplet.p': vecT('Координата похожего', 'Вектор того же класса: он должен быть близко к якорю.', 'A coordinate of the positive', 'A vector of the same class: it must be close to the anchor.', 'O‘xshash koordinatasi', 'O‘sha sinf vektori: langarga yaqin bo‘lishi kerak.'),
    'triplet.q': vecT('Координата чужого', 'Вектор другого класса: он должен быть дальше похожего.', 'A coordinate of the negative', 'A vector of another class: it must be further than the positive.', 'Begona koordinatasi', 'Boshqa sinf vektori: o‘xshashdan uzoqroq bo‘lishi kerak.'),
    'triplet.m': vecT('Зазор', 'На сколько чужой должен быть дальше похожего.', 'The margin', 'By how much the negative must be further than the positive.', 'Zaxira', 'Begona o‘xshashdan qancha uzoq bo‘lishi kerak.'),
  };
  const NOTE = split({
    upT: ['Число после шага обучения', 'The number after the training step', 'O‘qitish qadamidan keyingi son'],
    upW: ['Старое число плюс сдвиг $-\\eta\\,\\frac{\\partial L}{\\partial\\theta}$: шаг против градиента.', 'The old number plus the shift $-\\eta\\,\\frac{\\partial L}{\\partial\\theta}$: a step against the gradient.', 'Eski songa $-\\eta\\,\\frac{\\partial L}{\\partial\\theta}$ siljish qo‘shiladi: gradiyentga qarshi qadam.'],
    init: ['Дано в условии.', 'Given in the statement.', 'Shartda berilgan.'],
    fixed: ['Обучение это число не меняет.', 'Training does not change this number.', 'O‘qitish bu sonni o‘zgartirmaydi.'],
    paths: [(n) => 'Величина влияет на потери ' + n + ' путями, вклады складываются.', (n) => 'The quantity acts on the loss along ' + n + ' paths, the contributions are added.', (n) => 'Kattalik yo‘qotishga ' + n + ' yo‘l bilan ta’sir qiladi, hissalar qo‘shiladi.'],
  });
  const plain = (s) => String(s).replace(/\s*\$[^$]*\$/g, '').trim();
  const helpOf = (f, lang) => (f.upd ? { t: NOTE[lang].upT, what: NOTE[lang].upW } : T.FHELP[lang][f.help] || {});
  const givOf = (p, name) => { const k = /^[A-Za-z]+/.exec(name)[0]; return GIV[p.kind + '.' + k] || GIV[k] || GIV.x; };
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
    const out = { key: name, name: q.tex, kind: kindOf(name, lang, p), what: '', value: null, shape: null, step: q.step, iter: LS.trainable(p.kind) && !q.given ? q.t : null, from: [], parts: G.deps.get(name).slice(), used: G.uses.get(name).slice(), concepts: [], notes: [], tag: 'x' };
    if (q.given) {
      out.what = givOf(p, name)[ix(lang)][1];
      out.value = kit.ntex(q.value, lang, 6);
      out.notes.push(NT.init);
      const x = G.D.it[0].BY[name];
      if (LS.trainable(p.kind) && (!x || x.kind === 'input')) out.notes.push(NT.fixed);
      return out;
    }
    const f = q.f;
    const h = helpOf(f, lg);
    out.what = h.what || '';
    out.value = f.type === 'num' ? kit.ntex(q.value, lang, 4) : R`\text{` + LS.SIDES[f.show][lg] + '}';
    if (h.rule && !f.src) out.from.push(h.rule);
    const line = MC.lossSheet.linesOf(p, q.step, lang).find((l) => l.name === name);
    if (line && !line.tex) {
      out.notes.push(...line.more.map((m) => m.text));
      out.concepts = line.c.slice();
    } else if (line) {
      if (line.tex !== q.tex + ' = ' + out.value) out.from.push(line.tex);
      line.more.filter((m) => m.tex).slice(0, 10).forEach((m) => { if (!out.from.includes(m.tex)) out.from.push(m.tex); });
      out.concepts = line.c.slice();
    }
    if (f.grad && f.node) {
      out.tag = 'g';
      const n = LS.gradTerms ? (G.D.it[q.t].uses[f.node] || []).length : 0;
      if (n > 1) out.notes.push(NT.paths(n));
    }
    if (h.err) out.notes.push(h.err);
    return out;
  }
  const nameTex = (p, name) => { const q = graph(p).at.get(name); return q ? q.tex : name; };
  const ADAPT = { mark, ctxOf, info, nameTex, kindOf };

  /* ------------------------------------ «Что по чему» ------------------------------------ */
  const GRP = {
    grow: { w: ['Вес', 'The weight', 'Vazn'], s: ['Скобка', 'The bracket', 'Qavs'] },
    reg: { w: ['Параметры', 'Parameters', 'Parametrlar'], yh: ['Ответы', 'Answers', 'Javoblar'], e: ['Ошибки', 'Errors', 'Xatolar'], l: ['Потери примеров', 'Losses of examples', 'Misollar yo‘qotishi'] },
    bin: { p: ['Вероятность', 'The probability', 'Ehtimollik'] },
    dice: { p: ['Вероятности', 'Probabilities', 'Ehtimolliklar'], S: ['Области', 'Regions', 'Sohalar'] },
    triplet: { a: ['Якорь', 'The anchor', 'Langar'], p: ['Похожий', 'The positive', 'O‘xshash'], q: ['Чужой', 'The negative', 'Begona'], u: ['Разности', 'Differences', 'Ayirmalar'], D: ['Расстояния', 'Distances', 'Masofalar'] },
    any: { x: ['Вход', 'The input', 'Kirish'], y: ['Ответ', 'The answer', 'Javob'], w: ['Веса и сдвиги', 'Weights and biases', 'Vaznlar va siljishlar'], z: ['Оценки', 'Scores', 'Baholar'], p: ['Вероятности', 'Probabilities', 'Ehtimolliklar'], L: ['Потери', 'The loss', 'Yo‘qotish'] },
  };
  const ALIAS = { reg: { b: 'w' }, bin: { b: 'w', a: 'p', pt: 'p', t: 'y', mg: 'z' }, multi: { b: 'w', t: 'y' }, dice: { b: 'w', I: 'S' }, triplet: { v: 'u', Dp: 'D', Dn: 'D', t: 'L' } };
  const MODELS = new WeakMap();
  /** Модель схемы: только величины, от которых зависят потери. */
  function model(p, n = 0) {
    const M0 = LS.modelOf(p, n);
    if (MODELS.has(M0)) return MODELS.get(M0);
    const S = new Set(LS.live(M0));
    const M = Object.create(M0);
    // сглаженные цели t — постоянные: их стрелок на схеме нет, но значения формулам нужны
    const fix = {};
    M0.nodes.forEach((x) => { if (!S.has(x.id)) fix[x.id] = M0.g[x.id]; });
    M.nodes = M0.nodes.filter((x) => S.has(x.id)).map((x) => (x.in && Object.keys(fix).length ? Object.assign({}, x, { f: (g) => x.f(Object.assign({}, fix, g)), d: Object.fromEntries(Object.entries(x.d).map(([k, d]) => [k, (g) => d(Object.assign({}, fix, g))])) }) : x));
    M.ids = M.nodes.map((x) => x.id);
    M.BY = Object.fromEntries(M.nodes.map((x) => [x.id, x]));
    M.anc = {};
    M.uses = Object.fromEntries(M.ids.map((id) => [id, M0.uses[id].filter((c) => S.has(c))]));
    M.live = S;
    M.stages = () => LS.stages(M);
    M.ys = [];
    M.t = n;
    const al = ALIAS[p.kind] || {};
    M.nodes.forEach((x) => { const k = /^[A-Za-z]+/.exec(x.id)[0]; x.grp = p.kind === 'reg' && /^L\d/.test(x.id) ? 'l' : al[k] || k; });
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
      const vec = m[3] ? m[1] + m[2] : M.BY[m[1] + '2'] ? m[1] : x.id;
      if (!by.has(vec)) by.set(vec, []);
      by.get(vec).push(x);
    });
    const rows = [...by.values()].map((xs) => {
      const one = xs.length === 1;
      const g = M.gName(xs[0].id)[1];
      if (one) return g + ' = ' + f(bars[xs[0].id]);
      const name = g.replace(/_\{(\d+)(?:,(\d+))?\}\}$/, (q, a, b) => (b ? '_{' + a + '}}' : '}'));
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
    grow: ['Снизу вверх: вес входит в скобку, скобка — в потери $L$. Производная $\\frac{\\partial L}{\\partial w}$ — произведение по этому пути, а её знак — сторона роста потерь.', 'From bottom to top: the weight enters the bracket, the bracket enters the loss $L$. The derivative $\\frac{\\partial L}{\\partial w}$ is the product along this path, and its sign is the side of growth of the loss.', 'Pastdan yuqoriga: vazn qavsga, qavs $L$ yo‘qotishga kiradi. $\\frac{\\partial L}{\\partial w}$ hosila — shu yo‘l bo‘yicha ko‘paytma, ishorasi esa yo‘qotish o‘sadigan tomon.'],
    reg: ['Снизу вверх: $w$ и $b$ участвуют в каждом ответе $\\hat y$, поэтому из них выходит по стрелке на пример, а градиент — сумма по примерам. Ответ минус правильный — ошибка $e$, её штраф $\\ell$, среднее штрафов — $L$.', 'From bottom to top: $w$ and $b$ take part in every answer $\\hat y$, so one arrow per example leaves them and the gradient is a sum over the examples. The answer minus the right one is the error $e$, its penalty is $\\ell$, the mean of the penalties is $L$.', 'Pastdan yuqoriga: $w$ va $b$ har bir $\\hat y$ javobda qatnashadi, shuning uchun ulardan har misolga bitta strelka chiqadi, gradiyent esa misollar bo‘yicha yig‘indi. Javob minus to‘g‘risi — $e$ xato, uning jarimasi $\\ell$, jarimalar o‘rtachasi — $L$.'],
    bin: ['Одна цепочка: веса (точки на стрелках) дают сумму $z$, сумма — вероятность, вероятность — потери $L$. Потери меняются — меняется только верхнее звено, остальная цепочка та же.', 'A single chain: the weights (dots on the arrows) give the sum $z$, the sum gives the probability, the probability gives the loss $L$. If the loss is replaced, only the top link changes, the rest of the chain stays.', 'Bitta zanjir: vaznlar (strelkalardagi nuqtalar) $z$ yig‘indini, yig‘indi ehtimollikni, ehtimollik $L$ yo‘qotishni beradi. Yo‘qotish almashsa, faqat yuqori halqa o‘zgaradi, zanjirning qolgani o‘sha.'],
    multi: ['Каждый класс получает свою сумму $z_k$, а softmax сравнивает их: вероятность одного класса зависит от всех сумм. Поэтому потери по правильному классу двигают веса всех классов.', 'Every class gets its own sum $z_k$, and the softmax compares them: the probability of one class depends on all sums. So the loss of the right class moves the weights of all classes.', 'Har bir sinf o‘z $z_k$ yig‘indisini oladi, softmax esa ularni solishtiradi: bir sinf ehtimolligi barcha yig‘indilarga bog‘liq. Shuning uchun to‘g‘ri sinf yo‘qotishi barcha sinflar vaznlarini suradi.'],
    dice: ['Вероятности пикселей собираются в два числа: пересечение $I$ и сумму размеров $S$. Поэтому потери одного пикселя отдельно не посчитать: все они связаны через $I$ и $S$.', 'The probabilities of the pixels are gathered into two numbers: the intersection $I$ and the sum of the sizes $S$. So the loss of one pixel cannot be computed on its own: they are all tied through $I$ and $S$.', 'Piksellar ehtimolliklari ikki songa yig‘iladi: $I$ kesishma va $S$ hajmlar yig‘indisi. Shuning uchun bitta piksel yo‘qotishini alohida hisoblab bo‘lmaydi: hammasi $I$ va $S$ orqali bog‘langan.'],
    triplet: ['Якорь участвует в обоих расстояниях, поэтому его градиент — сумма двух вкладов. Похожий и чужой входят каждый в своё расстояние.', 'The anchor takes part in both distances, so its gradient is a sum of two contributions. The positive and the negative each enter their own distance.', 'Langar ikkala masofada qatnashadi, shuning uchun gradiyenti ikki hissa yig‘indisi. O‘xshash va begona har biri o‘z masofasiga kiradi.'],
    xNote: ['Промежуточные величины сами не обучаются: их накопленные нужны, чтобы дойти до параметров.', 'The intermediate quantities are not trained themselves: their accumulated derivatives are needed to reach the parameters.', 'Oraliq kattaliklarning o‘zi o‘qitilmaydi: to‘plangan hosilalari parametrlarga yetib borish uchun kerak.'],
    fin: ['Последние накопленные — градиенты параметров: знак каждого говорит, в какую сторону потери растут.', 'The last accumulated derivatives are the gradients of the parameters: the sign of each tells which way the loss grows.', 'Oxirgi to‘plangan hosilalar — parametrlar gradiyentlari: har birining ishorasi yo‘qotish qaysi tomonga o‘sishini aytadi.'],
  });
  const textOf = (kind) => (lang) => {
    const X = HINT[LG[ix(lang)]];
    return { hint: X[kind], xNote: X.xNote, fin: X.fin, grpName: (gk) => ((GRP[kind] || {})[gk] || GRP.any[gk] || [gk, gk, gk])[ix(lang)] };
  };

  LS.KINDS.forEach((k) => {
    if (MC.nnSym) MC.nnSym.ADAPT[k] = ADAPT;
    if (MC.nnWbw && LS.trainable(k)) MC.nnWbw.ADAPT[k] = { model, text: textOf(k) };
  });
  MC.lossQ = { graph, reach, mark, ctxOf, info, nameTex, kindOf, model, layout, finalRows, textOf, ADAPT };
})(typeof window !== 'undefined' ? window : globalThis);
