/* =====================================================================================
 * Тренажёр «Трансформер»: величины блока как граф (MC.transformerQ) — кликабельные формулы (MC.nnSym) и блок «Что по чему»
 * (MC.nnWbw). Сами величины, формулы и производные — в графе движка (tf.js); здесь — ключи, карточки и раскладка схемы.
 *
 *   Ключ величины — id@n (n — шаг обучения), градиент — g.id@n; матрица целиком — M_роль[.голова][.строка]@n (M_q.A, M_x.3),
 *   параметр целиком — M_par.QA@n; средний градиент строки softmax ḡ — gm.A.i@n; темп обучения — eta@0.
 *   mark(tex, c), ctxOf(p, n), info(p, key, lang, K), nameTex(p, key), kindOf(key, lang) — адаптер MC.nnSym.ADAPT.transformer.
 *   layout(M, ширина) — схема «Что по чему»: столбец — позиция, снизу вверх — от входа к потерям; вес — точка на каждой
 *   своей стрелке; остаточная связь идёт по левому краю столбца; μ и σ нормализации — справа. MC.nnWbw.ADAPT.transformer.
 * Проверка — tests/js/transformertrainer.test.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const A = MC.nnArch.transformer;
  const { modelOf, HN, tr3, L3 } = A;
  const R = String.raw;
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);
  const at = (id, n) => id + '@' + n;
  const DATA = ['x', 'e', 'p', 'c', 'xn', 'mux', 'sdx', 'y'];

  /* =================================================================================
   * Ключи и имена
   * ================================================================================= */
  function parse(key) {
    const m = /^(g\.)?([^@]+)(?:@(\d+))?$/.exec(key);
    if (!m) return null;
    const q = m[2].split('.');
    return { g: !!m[1], id: m[2], T: q[0], q, n: +(m[3] || 0), big: q[0].startsWith('M_') };
  }
  const updOf = (p) => {
    const G = MC.transformerTrainer && MC.transformerTrainer._pure;
    return Math.max(1, G && G.updatesOf ? G.updatesOf(p) : p.transformer.steps || 0);
  };
  /** Матрица целиком по id: {role, h, ids, tex(n), par}; null — такой нет. */
  function bigOf(M, id) {
    const q = id.split('.');
    if (q[0] === 'M_par') {
      if (!M.net[q[1]]) return null;
      return { role: 'par', par: q[1], ids: A.parBlock(M, q[1]), tex: (n) => (one(A.parBlock(M, q[1])) ? A.nameAt(M, A.parBlock(M, q[1])[0][0], n) : M.N.W(q[1], n)) };
    }
    const role = q[0].slice(2);
    const h = HN.indexOf(q[1]) >= 0 ? HN.indexOf(q[1]) : null;
    const row = q[h == null ? 1 : 2];
    return A.block(M, role, h, row != null ? +row : null);
  }
  const one = (ids) => ids.length === 1 && ids[0].length === 1;
  /** Все матрицы графа: id. */
  function bigs(M) {
    const out = [];
    const d = M.dm;
    ['x', 'e', 'p', 'c', 'xn', 'm', 'r', 'rn', 'z', 'u', 'f', 'rr', 'rrn', 'mp', 'o', 'yh', 'y'].forEach((r) => {
      const b = A.block(M, r, null);
      if (b && !(r === 'o' && M.lin)) out.push(b.key);
      if (b && ['x', 'xn'].includes(r) && d.rows.length === 1 && d.T > 1) out.push(A.block(M, r, null, d.T).key);
    });
    d.heads.forEach((_, h) => ['q', 'k', 'v', 's', 'a', 'h'].forEach((r) => out.push(A.block(M, r, h).key)));
    Object.keys(M.net).forEach((k) => out.push('M_par.' + k));
    return out;
  }
  function gmTex(M, k, n) {
    const h = HN.indexOf(k.q[1]);
    return R`\overline{g}` + M.N.sup(M.N.hn(h), n) + M.N.sub(k.q[2]);
  }
  function nameTex(p, key) {
    const k = parse(key);
    const M = modelOf(p, 0);
    if (k.T === 'eta') return '\\eta';
    if (k.T === 'gm') return gmTex(M, k, k.n);
    if (k.big) {
      const b = bigOf(M, k.id);
      if (!k.g) return b.tex(k.n);
      return one(b.ids) ? modelOf(p, k.n).gName(b.ids[0][0])[1] : M.N.dL(b.tex(0), k.n);
    }
    return k.g ? modelOf(p, k.n).gName(k.id)[1] : A.nameAt(M, k.id, k.n);
  }

  /* =================================================================================
   * Разметка формул
   * ================================================================================= */
  const DICT = new WeakMap();
  /** Словарь «TeX величины → ключ» для шагов обучения 0…U; сначала числа, затем матрицы. */
  function dict(p) {
    const U = updOf(p);
    const c = DICT.get(p.transformer);
    if (c && c.U >= U) return c;
    const M = modelOf(p, 0);
    const map = new Map();
    const put = (tex, key) => {
      if (!map.has(tex)) map.set(tex, key);
    };
    const bs = bigs(M);
    for (let n = 0; n <= U; n++) {
      M.nodes.forEach((x) => {
        if (n && (x.data || x.kind === 'input')) return;
        put(A.nameAt(M, x.id, n), at(x.id, n));
        if (x.role === 'o' || (M.lin && x.role === 'yh')) put(M.N.dO(x.t, x.i, n)[1], 'g.' + at(x.id, n));
      });
      bs.forEach((id) => put(bigOf(M, id).tex(n), at(id, n && DATA.includes(id.split('.')[0].slice(2)) ? 0 : n)));
      M.dm.heads.forEach((A1) => M.dm.rows.forEach((i) => put(gmTex(M, { q: ['gm', A1, String(i)] }, n), 'gm.' + A1 + '.' + i + '@' + n)));
    }
    put('\\eta', 'eta@0');
    const list = [...map].sort((a, b) => b[0].length - a[0].length);
    const res = { U, map, list, first: {} };
    list.forEach((e) => (res.first[e[0][0]] = res.first[e[0][0]] || []).push(e));
    DICT.set(p.transformer, res);
    return res;
  }
  function brace(s, i) {
    let q = 0;
    for (let k = i; k < s.length; k++) {
      if (s[k] === '{') q++;
      else if (s[k] === '}' && !--q) return k;
    }
    return -1;
  }
  const isL = (ch) => /[A-Za-z]/.test(ch || '');
  const ctxOf = (p, n) => ({ ad: ADAPT, p, t: n || 0 });
  const wrap = (out, key, s) => {
    const w = '\\htmlData{nn=' + key + '}{' + s + '}';
    return /(\\[A-Za-z]+|[\^_])\s*$/.test(out) ? '{' + w + '}' : w;
  };
  function mark(src, c) {
    const D = dict(c.p);
    const S = String(src || '');
    let out = '';
    let i = 0;
    while (i < S.length) {
      if (S.startsWith('\\frac{', i)) {
        const e1 = brace(S, i + 5);
        const e2 = e1 > 0 && S[e1 + 1] === '{' ? brace(S, e1 + 1) : -1;
        if (e2 > 0) {
          const g1 = S.slice(i + 6, e1);
          const g2 = S.slice(e1 + 2, e2);
          const lm = /^\\partial L(?:\^\{\((\d+)\)\})?$/.exec(g1.trim());
          const arg = lm && /^\\partial /.test(g2.trim()) ? g2.trim().slice(9).trim() : null;
          const hit = arg && D.map.get(arg);
          if (hit) {
            // знаменатель пишется без номера шага: номер — у L, а если нет и там — у контекста
            const n = lm[1] != null ? +lm[1] : c.t;
            const k = parse(hit);
            const own = k.n || n;
            const data = DATA.includes(k.big ? k.T.slice(2) : k.T);
            out += wrap(out, 'g.' + at(k.id, own), '\\frac{\\partial \\htmlData{nn=L@' + own + '}{' + g1.trim().slice(9) + '}}{\\partial \\htmlData{nn=' + at(k.id, data ? 0 : own) + '}{' + arg + '}}');
          } else out += '\\frac{' + mark(g1, c) + '}{' + mark(g2, c) + '}';
          i = e2 + 1;
          continue;
        }
      }
      const grp = /^\\(text|operatorname|mathrm|begin|end|mathsf|htmlData)\{/.exec(S.slice(i, i + 20));
      if (grp) {
        let e = brace(S, i + grp[0].length - 1);
        if (grp[1] === 'htmlData' && S[e + 1] === '{') e = brace(S, e + 1);
        if (e > 0) {
          out += S.slice(i, e + 1);
          i = e + 1;
          continue;
        }
      }
      if (S[i] === '\\' || !isL(S[i - 1])) {
        const hit = (D.first[S[i]] || []).find(([tex]) => {
          if (!S.startsWith(tex, i)) return false;
          const nx = S.slice(i + tex.length);
          return !(isL(tex[tex.length - 1]) && isL(nx[0])) && nx[0] !== '_' && nx[0] !== "'" && !nx.startsWith('^{(') && !nx.startsWith('^{\\circ');
        });
        if (hit && !/\\(bar|overline|tilde|mathbf|hat)\{?\s*$/.test(out)) {
          out += wrap(out, hit[1], hit[0]);
          i += hit[0].length;
          continue;
        }
      }
      if (S[i] === '\\') {
        const m = /^\\([A-Za-z]+|.)/.exec(S.slice(i));
        out += m ? m[0] : '\\';
        i += m ? m[0].length : 1;
        continue;
      }
      out += S[i++];
    }
    return out;
  }

  /* =================================================================================
   * Карточка величины
   * ================================================================================= */
  const nrm = [
    ['Среднее строки', 'Среднее чисел одной позиции: LayerNorm вычитает его из каждого числа строки. Соседние позиции в расчёт не входят.', 'Масштаб строки', 'Стандартное отклонение чисел одной позиции (делим на их количество). На него делят каждое число строки.', 'Среднее квадратичное чисел одной позиции. RMSNorm делит на него, ничего не вычитая.', 'Нормализованное число', 'Число строки после нормализации: масштаб строки стал единичным, каким бы ни был вход.'],
    ['Mean of the row', 'The mean of the numbers of one position: LayerNorm subtracts it from every number of the row. The neighbouring positions do not take part.', 'Scale of the row', 'The standard deviation of the numbers of one position (divided by their count). Every number of the row is divided by it.', 'The root mean square of the numbers of one position. RMSNorm divides by it and subtracts nothing.', 'Normalized number', 'A number of the row after normalization: the scale of the row became one, whatever the input was.'],
    ['Satr o‘rtachasi', 'Bitta pozitsiya sonlarining o‘rtachasi: LayerNorm uni satrning har bir sonidan ayiradi. Qo‘shni pozitsiyalar hisobga kirmaydi.', 'Satr masshtabi', 'Bitta pozitsiya sonlarining standart chetlanishi (ularning soniga bo‘linadi). Satrning har bir soni unga bo‘linadi.', 'Bitta pozitsiya sonlarining o‘rtacha kvadratigi. RMSNorm hech narsa ayirmasdan unga bo‘ladi.', 'Normallangan son', 'Normallashdan keyingi satr soni: kirish qanday bo‘lmasin, satr masshtabi bir bo‘ldi.'],
  ];
  /** Вид и смысл величин: [вид, смысл]; смысл — строка или функция узла. */
  const TX = tr3({
    e: [['Эмбеддинг токена', 'Обучаемый в большой сети вектор токена. Здесь он дан: о месте токена в нём ничего нет.'], ['Token embedding', 'The vector of the token, trained in a large network. Here it is given; it says nothing about the place of the token.'], ['Token embeddingi', 'Tokenning vektori, katta tarmoqda o‘qitiladi. Bu yerda u berilgan; unda token o‘rni haqida hech narsa yo‘q.']],
    p: [['Кодирование позиции', 'Числа, которые зависят только от номера места. Без них внимание не различает порядок токенов.'], ['Positional encoding', 'Numbers that depend only on the place. Without them attention cannot tell the order of the tokens.'], ['Pozitsiya kodi', 'Faqat o‘rin raqamiga bog‘liq sonlar. Ularsiz diqqat tokenlar tartibini farqlamaydi.']],
    x: [['Вход блока', 'Число строки токена — то, что видит внимание. Из одной строки получаются и запрос, и ключ, и значение.'], ['Input of the block', 'A number of the token’s row — what attention sees. The query, the key and the value all come from the same row.'], ['Blok kirishi', 'Token satridagi son — diqqat ko‘radigan narsa. So‘rov, kalit va qiymat bitta satrdan olinadi.']],
    c: [['Память кодировщика', 'Строка чужой последовательности: из неё берутся ключи и значения перекрёстного внимания.'], ['Encoder memory', 'A row of the other sequence: the keys and values of cross-attention come from it.'], ['Kodlovchi xotirasi', 'Boshqa ketma-ketlik satri: kesishgan diqqatning kalitlari va qiymatlari undan olinadi.']],
    y: [['Правильный ответ', 'С ним сравнивают ответ сети. Обучение его не меняет.'], ['Correct answer', 'The network’s answer is compared with it. Training does not change it.'], ['To‘g‘ri javob', 'Tarmoq javobi u bilan solishtiriladi. O‘qitish uni o‘zgartirmaydi.']],
    q: [['Запрос', (x) => 'Что ищет позиция ' + x.t + ': с этим вектором сравнивают ключи всех видимых позиций.'], ['Query', (x) => 'What position ' + x.t + ' is looking for: the keys of all visible positions are compared with this vector.'], ['So‘rov', (x) => x.t + '-pozitsiya nimani izlayapti: barcha ko‘rinadigan pozitsiyalar kalitlari shu vektor bilan solishtiriladi.']],
    k: [['Ключ', (x) => 'По чему находят позицию ' + x.t + ': запросы сравнивают именно с ключом, а не с содержимым.'], ['Key', (x) => 'How position ' + x.t + ' is found: queries are compared with the key, not with the content.'], ['Kalit', (x) => x.t + '-pozitsiya nima bo‘yicha topiladi: so‘rovlar mazmun bilan emas, aynan kalit bilan solishtiriladi.']],
    v: [['Значение', (x) => 'Что позиция ' + x.t + ' отдаёт тем, кто на неё смотрит.'], ['Value', (x) => 'What position ' + x.t + ' gives to those who look at it.'], ['Qiymat', (x) => x.t + '-pozitsiya unga qaraganlarga nima beradi.']],
    s: [['Оценка сходства', (x) => 'Насколько запрос позиции ' + x.i + ' подходит к ключу позиции ' + x.j + '. Деление на $\\sqrt{d_k}$ не даёт оценкам расти вместе с длиной векторов.'], ['Similarity score', (x) => 'How well the query of position ' + x.i + ' fits the key of position ' + x.j + '. Dividing by $\\sqrt{d_k}$ keeps the scores from growing with the length of the vectors.'], ['O‘xshashlik bahosi', (x) => x.i + '-pozitsiya so‘rovi ' + x.j + '-pozitsiya kalitiga qanchalik mosligi. $\\sqrt{d_k}$ ga bo‘lish baholarning vektor uzunligi bilan birga o‘sishiga yo‘l qo‘ymaydi.']],
    a: [['Вес внимания', (x) => 'Какую долю внимания позиция ' + x.i + ' отдаёт позиции ' + x.j + '. Доли строки в сумме дают 1.'], ['Attention weight', (x) => 'What share of its attention position ' + x.i + ' gives to position ' + x.j + '. The shares of a row add up to 1.'], ['Diqqat vazni', (x) => x.i + '-pozitsiya diqqatining qancha ulushini ' + x.j + '-pozitsiyaga berishi. Satr ulushlari yig‘indisi 1.']],
    h: [['Выход внимания', (x) => 'Среднее значений видимых позиций с весами внимания: что позиция ' + x.t + ' собрала у остальных.'], ['Attention output', (x) => 'The mean of the values of the visible positions with the attention weights: what position ' + x.t + ' has gathered from the others.'], ['Diqqat chiqishi', (x) => 'Ko‘rinadigan pozitsiyalar qiymatlarining diqqat vaznlari bilan o‘rtachasi: ' + x.t + '-pozitsiya boshqalardan nima yig‘di.']],
    m: [['Смесь голов', 'Выходы голов, склеенные и перемешанные матрицей $W^{O}$: здесь головы впервые видят друг друга.'], ['Mix of the heads', 'The outputs of the heads, joined and mixed by the matrix $W^{O}$: here the heads see each other for the first time.'], ['Boshlar aralashmasi', 'Boshlar chiqishlari ulanib, $W^{O}$ matritsa bilan aralashtirilgan: boshlar bir-birini birinchi marta shu yerda ko‘radi.']],
    r: [['Сумма остаточной связи', 'Вход подслоя плюс его выход. Подслой только добавляет поправку, а сам вход идёт дальше без изменений.'], ['Sum of the residual connection', 'The input of the sublayer plus its output. The sublayer only adds a correction, the input itself goes on unchanged.'], ['Qoldiq bog‘lanish yig‘indisi', 'Qatlamcha kirishi plyus uning chiqishi. Qatlamcha faqat tuzatish qo‘shadi, kirishning o‘zi o‘zgarmay davom etadi.']],
    mux: nrm.map((q) => [q[0], q[1]]), mua: nrm.map((q) => [q[0], q[1]]), mub: nrm.map((q) => [q[0], q[1]]),
    sdx: nrm.map((q) => [q[2], (x) => (x.mu ? q[3] : q[4])]), sda: nrm.map((q) => [q[2], (x) => (x.mu ? q[3] : q[4])]), sdb: nrm.map((q) => [q[2], (x) => (x.mu ? q[3] : q[4])]),
    xn: nrm.map((q) => [q[5], q[6]]), rn: nrm.map((q) => [q[5], q[6]]), rrn: nrm.map((q) => [q[5], q[6]]),
    z: [['Сумма нейрона FFN', 'Числа одной позиции, сложенные с весами, плюс сдвиг — до активации. Соседние позиции сюда не входят.'], ['Sum of an FFN neuron', 'The numbers of one position added with weights plus the bias, before the activation. The neighbouring positions do not take part.'], ['FFN neyroni yig‘indisi', 'Bitta pozitsiya sonlari vaznlar bilan qo‘shilgan plyus siljish — aktivatsiyagacha. Qo‘shni pozitsiyalar kirmaydi.']],
    u: [['Нейрон FFN после активации', 'Нелинейность блока: без неё два слоя FFN слились бы в один.'], ['FFN neuron after the activation', 'The nonlinearity of the block: without it the two layers of the FFN would merge into one.'], ['Aktivatsiyadan keyingi FFN neyroni', 'Blokning nochiziqligi: usiz FFN ning ikki qatlami bittaga qo‘shilib ketardi.']],
    f: [['Выход FFN', 'Поправка, которую FFN добавляет к строке позиции.'], ['Output of the FFN', 'The correction the FFN adds to the row of the position.'], ['FFN chiqishi', 'FFN pozitsiya satriga qo‘shadigan tuzatish.']],
    rr: [['Выход блока', 'Строка позиции после внимания и FFN: старое плюс обе поправки.'], ['Output of the block', 'The row of the position after attention and the FFN: the old one plus both corrections.'], ['Blok chiqishi', 'Diqqat va FFN dan keyingi pozitsiya satri: eskisi plyus ikkala tuzatish.']],
    mp: [['Среднее по позициям', 'Одна строка вместо $T$: так последовательность сводят к одному вектору, чтобы дать один ответ.'], ['Mean over the positions', 'One row instead of $T$: this is how a sequence is reduced to one vector to give one answer.'], ['Pozitsiyalar bo‘yicha o‘rtacha', '$T$ ta satr o‘rniga bitta: bitta javob berish uchun ketma-ketlik shunday bitta vektorga keltiriladi.']],
    o: [['Выход до активации', 'Оценка ответа до последней функции; у языковой модели — логит токена.'], ['Output before the activation', 'The score of the answer before the last function; in a language model — the logit of a token.'], ['Aktivatsiyagacha chiqish', 'Oxirgi funksiyagacha javob bahosi; til modelida — token logiti.']],
    yh: [['Ответ сети', 'То, что сеть отвечает. Его сравнивают с правильным ответом.'], ['Network’s answer', 'What the network answers. It is compared with the correct answer.'], ['Tarmoq javobi', 'Tarmoq beradigan javob. U to‘g‘ri javob bilan solishtiriladi.']],
    Lt: [['Потери позиции', (x) => 'Насколько ответ позиции ' + x.t + ' далёк от правильного.'], ['Loss of the position', (x) => 'How far the answer of position ' + x.t + ' is from the correct one.'], ['Pozitsiya yo‘qotishi', (x) => x.t + '-pozitsiya javobi to‘g‘risidan qanchalik uzoqligi.']],
    L: [['Потери', 'Одно число — насколько ответ далёк от правильного. Обучение уменьшает именно его.'], ['Loss', 'One number — how far the answer is from the correct one. Training decreases exactly this number.'], ['Yo‘qotish', 'Bitta son — javob to‘g‘risidan qanchalik uzoqligi. O‘qitish aynan shuni kamaytiradi.']],
    wq: [['Вес запроса', (x) => 'С каким весом число ' + x.i + ' строки входит в число ' + x.j + ' запроса. Матрица одна на все позиции.'], ['Query weight', (x) => 'The weight with which number ' + x.i + ' of the row enters number ' + x.j + ' of the query. There is one matrix for all positions.'], ['So‘rov vazni', (x) => 'Satrning ' + x.i + '-soni so‘rovning ' + x.j + '-soniga qanday vazn bilan kirishi. Barcha pozitsiyalarga bitta matritsa.']],
    wk: [['Вес ключа', (x) => 'С каким весом число ' + x.i + ' строки входит в число ' + x.j + ' ключа. Матрица одна на все позиции.'], ['Key weight', (x) => 'The weight with which number ' + x.i + ' of the row enters number ' + x.j + ' of the key. There is one matrix for all positions.'], ['Kalit vazni', (x) => 'Satrning ' + x.i + '-soni kalitning ' + x.j + '-soniga qanday vazn bilan kirishi. Barcha pozitsiyalarga bitta matritsa.']],
    wv: [['Вес значения', (x) => 'С каким весом число ' + x.i + ' строки входит в число ' + x.j + ' значения. Матрица одна на все позиции.'], ['Value weight', (x) => 'The weight with which number ' + x.i + ' of the row enters number ' + x.j + ' of the value. There is one matrix for all positions.'], ['Qiymat vazni', (x) => 'Satrning ' + x.i + '-soni qiymatning ' + x.j + '-soniga qanday vazn bilan kirishi. Barcha pozitsiyalarga bitta matritsa.']],
    wo: [['Вес смешивания голов', 'Вес матрицы $W^{O}$: как числа голов складываются в строку блока.'], ['Weight mixing the heads', 'A weight of the matrix $W^{O}$: how the numbers of the heads add up to a row of the block.'], ['Boshlarni aralashtirish vazni', '$W^{O}$ matritsa vazni: boshlar sonlari blok satriga qanday qo‘shiladi.']],
    w1: [['Вес первого слоя FFN', 'Ведёт из строки позиции в скрытый слой FFN. Один на все позиции.'], ['Weight of the first FFN layer', 'Leads from the row of the position to the hidden layer of the FFN. The same for all positions.'], ['FFN birinchi qatlami vazni', 'Pozitsiya satridan FFN yashirin qatlamiga olib boradi. Barcha pozitsiyalarga bitta.']],
    b1: [['Сдвиг первого слоя FFN', 'Прибавляется к сумме нейрона: сдвигает место, где он включается.'], ['Bias of the first FFN layer', 'Is added to the sum of the neuron: it moves the place where the neuron turns on.'], ['FFN birinchi qatlami siljishi', 'Neyron yig‘indisiga qo‘shiladi: neyron yoqiladigan joyni suradi.']],
    w2: [['Вес второго слоя FFN', 'Ведёт из скрытого слоя обратно в строку блока. Один на все позиции.'], ['Weight of the second FFN layer', 'Leads from the hidden layer back to the row of the block. The same for all positions.'], ['FFN ikkinchi qatlami vazni', 'Yashirin qatlamdan blok satriga qaytaradi. Barcha pozitsiyalarga bitta.']],
    b2: [['Сдвиг второго слоя FFN', 'Прибавляется к выходу FFN.'], ['Bias of the second FFN layer', 'Is added to the output of the FFN.'], ['FFN ikkinchi qatlami siljishi', 'FFN chiqishiga qo‘shiladi.']],
    wu: [['Вес выхода', 'Ведёт из строки блока в ответ. У языковой модели столбец $W^{U}$ — «образ» токена, который ищут.'], ['Output weight', 'Leads from the row of the block to the answer. In a language model a column of $W^{U}$ is the “image” of the token being looked for.'], ['Chiqish vazni', 'Blok satridan javobga olib boradi. Til modelida $W^{U}$ ustuni — izlanayotgan token «timsoli».']],
    bu: [['Сдвиг выхода', 'Прибавляется к выходу до последней функции.'], ['Output bias', 'Is added to the output before the last function.'], ['Chiqish siljishi', 'Oxirgi funksiyagacha chiqishga qo‘shiladi.']],
    eta: [['Темп обучения', 'Какую долю градиента берут в шаг.'], ['Learning rate', 'What fraction of the gradient is taken into a step.'], ['O‘rganish tezligi', 'Qadamga gradiyentning qancha ulushi olinishi.']],
    gm: [['Средний градиент строки', 'Градиенты по весам внимания строки, усреднённые с самими этими весами. Оценка растёт в потерях, только если её $g$ больше среднего.'], ['Mean gradient of the row', 'The gradients with respect to the attention weights of the row, averaged with these very weights. A score raises the loss only if its $g$ is above the mean.'], ['Satrning o‘rtacha gradiyenti', 'Satr diqqat vaznlari bo‘yicha gradiyentlarning shu vaznlarning o‘zi bilan o‘rtachasi. Baho yo‘qotishni faqat uning $g$ si o‘rtachadan katta bo‘lsa oshiradi.']],
    g: ['Градиент', 'Gradient', 'Gradiyent'], dO: ['Ошибка выхода δ°', 'Output error δ°', 'Chiqish xatosi δ°'],
    gp: ['Наклон потерь по этому параметру. Параметр один на все позиции, поэтому вклады позиций складываются.', 'The slope of the loss along this parameter. The parameter is the same for all positions, so the contributions of the positions add up.', 'Yo‘qotishning shu parametr bo‘yicha qiyaligi. Parametr barcha pozitsiyalarga bitta, shuning uchun pozitsiyalar hissalari qo‘shiladi.'],
    go: ['Как меняются потери при малом изменении выхода. С этого числа начинается обратный проход.', 'How the loss changes under a small change of the output. The backward pass starts from this number.', 'Chiqish biroz o‘zgarganda yo‘qotish qanday o‘zgarishi. Teskari o‘tish shu sondan boshlanadi.'],
    gm1: [(n) => 'Как меняются потери при малом изменении этой величины. ' + (n > 1 ? 'Она используется в нескольких местах (' + n + ') — вклады складываются.' : 'Путь к потерям начинается с одной стрелки.'), (n) => 'How the loss changes under a small change of this quantity. ' + (n > 1 ? 'It is used in several places (' + n + ') — the contributions add up.' : 'The way to the loss starts with one arrow.'), (n) => 'Shu kattalik biroz o‘zgarganda yo‘qotish qanday o‘zgarishi. ' + (n > 1 ? 'U bir nechta joyda ishlatiladi (' + n + ') — hissalar qo‘shiladi.' : 'Yo‘qotishga yo‘l bitta strelkadan boshlanadi.')],
    gs: ['Оценки одной строки соперничают: softmax раздаёт единицу, поэтому их градиенты в сумме дают ноль.', 'The scores of one row compete: softmax hands out one unit, so their gradients add up to zero.', 'Bitta satr baholari raqobatlashadi: softmax birni taqsimlaydi, shuning uchun ularning gradiyentlari yig‘indisi nol.'],
    gd: ['Чувствительность потерь к данным: обучение их не меняет, но так видно, что повлияло на ошибку сильнее.', 'The sensitivity of the loss to the data: training does not change them, but this shows what affected the error more.', 'Yo‘qotishning ma’lumotlarga sezgirligi: o‘qitish ularni o‘zgartirmaydi, lekin xatoga nima ko‘proq ta’sir qilgani ko‘rinadi.'],
    mat: [(b, tx) => tx + ' — матрица целиком: ' + (b.role === 'par' ? 'строка — откуда идёт вес, столбец — куда.' : b.role === 's' || b.role === 'a' ? 'строка — чей запрос, столбец — чей ключ.' : 'строка — позиция.'), (b, tx) => tx + ' — the whole matrix: ' + (b.role === 'par' ? 'a row is where the weight comes from, a column — where it goes.' : b.role === 's' || b.role === 'a' ? 'a row is whose query, a column — whose key.' : 'a row is a position.'), (b, tx) => tx + ' — butun matritsa: ' + (b.role === 'par' ? 'satr — vazn qayerdan, ustun — qayerga boradi.' : b.role === 's' || b.role === 'a' ? 'satr — kimning so‘rovi, ustun — kimning kaliti.' : 'satr — pozitsiya.')],
    masked: ['Закрытые маской клетки: оценка $-\\infty$, вес ровно $0$, градиент $0$.', 'Cells closed by the mask: the score is $-\\infty$, the weight is exactly $0$, the gradient is $0$.', 'Niqob yopgan kataklar: baho $-\\infty$, vazn aynan $0$, gradiyent $0$.'],
    init: ['Начальное значение из условия задачи.', 'The initial value from the problem.', 'Masala shartidagi boshlang‘ich qiymat.'],
    simple: ['Выход и потери подобраны так, что производные сокращаются: $\\delta^{\\circ} = \\hat y - y$.', 'The output and the loss are chosen so that the derivatives cancel: $\\delta^{\\circ} = \\hat y - y$.', 'Chiqish va yo‘qotish shunday tanlanganki, hosilalar qisqaradi: $\\delta^{\\circ} = \\hat y - y$.'],
    relu0: ["Нейрон выключен: $z \\le 0$, поэтому $\\varphi' = 0$ и ошибка через него не проходит.", "The neuron is off: $z \\le 0$, so $\\varphi' = 0$ and the error does not pass through it.", "Neyron o‘chiq: $z \\le 0$, shuning uchun $\\varphi' = 0$ va xato u orqali o‘tmaydi."],
    grp: [{ in: 'Данные', mem: 'Память', y: 'Ответы', L: 'Потери', pA: 'Внимание', pB: 'Голова B', pO: 'Смешивание', pF: 'FFN', pU: 'Выход', t: (t) => (t === '0' ? 'Среднее' : 'Позиция ' + t) }, { in: 'Data', mem: 'Memory', y: 'Answers', L: 'Loss', pA: 'Attention', pB: 'Head B', pO: 'Mixing', pF: 'FFN', pU: 'Output', t: (t) => (t === '0' ? 'Mean' : 'Position ' + t) }, { in: 'Ma’lumotlar', mem: 'Xotira', y: 'Javoblar', L: 'Yo‘qotish', pA: 'Diqqat', pB: 'B bosh', pO: 'Aralashtirish', pF: 'FFN', pU: 'Chiqish', t: (t) => (t === '0' ? 'O‘rtacha' : t + '-pozitsiya') }],
    hint: [
      'Каждая величина блока — узел схемы: столбец — позиция, снизу вверх — от входа к потерям. Стрелки берутся из формул: $s_{ij} = q_i\\cdot k_j/\\sqrt{d_k}$ даёт стрелки из запроса своей позиции и ключей чужих — только здесь столбцы смотрят друг на друга. Вес — одна величина, хотя точек у него несколько: на каждой стрелке, где он умножает. Остаточная связь — прямая дорога по краю столбца. Выберите верхнюю величину $T$ и нижнюю $B$: тренажёр найдёт все пути, перемножит локальные производные вдоль каждого и сложит вклады.',
      'Every quantity of the block is a node of the diagram: a column is a position, from bottom to top — from the input to the loss. The arrows come from the formulas: $s_{ij} = q_i\\cdot k_j/\\sqrt{d_k}$ gives arrows from the query of the own position and the keys of the others — only here the columns look at each other. A weight is one quantity although it has several dots: one on every arrow where it multiplies. The residual connection is a straight road along the edge of the column. Pick the top quantity $T$ and the bottom one $B$: the trainer finds all paths, multiplies the local derivatives along each one and adds up the contributions.',
      'Blokning har bir kattaligi — sxema tuguni: ustun — pozitsiya, pastdan yuqoriga — kirishdan yo‘qotishga. Strelkalar formulalardan olinadi: $s_{ij} = q_i\\cdot k_j/\\sqrt{d_k}$ o‘z pozitsiyasi so‘rovidan va boshqalar kalitlaridan strelkalar beradi — ustunlar bir-biriga faqat shu yerda qaraydi. Vazn — bitta kattalik, garchi nuqtalari bir nechta bo‘lsa ham: u ko‘paytiradigan har bir strelkada bittadan. Qoldiq bog‘lanish — ustun chetidagi to‘g‘ri yo‘l. Ustki $T$ va ostki $B$ kattalikni tanlang: trenajyor barcha yo‘llarni topadi, har biri bo‘ylab mahalliy hosilalarni ko‘paytiradi va hissalarni qo‘shadi.',
    ],
    xNote: ['Вход, позиции и память — данные этой задачи: их накопленные показывают, как потери откликаются на них, но шаг обучения меняет только матрицы $W$ и сдвиги $b$. В большой сети эмбеддинги тоже обучают — ровно этими градиентами.', 'The input, the positions and the memory are data of this problem: their accumulated derivatives show how the loss responds to them, but the training step changes only the matrices $W$ and the biases $b$. In a large network the embeddings are trained too — with exactly these gradients.', 'Kirish, pozitsiyalar va xotira — shu masala ma’lumotlari: ularning yig‘ilgan hosilalari yo‘qotish ularga qanday javob berishini ko‘rsatadi, lekin o‘qitish qadami faqat $W$ matritsalar va $b$ siljishlarni o‘zgartiradi. Katta tarmoqda embeddinglar ham o‘qitiladi — aynan shu gradiyentlar bilan.'],
    fin: ['Последние накопленные — градиент по всем параметрам: ровно те матрицы $\\partial L/\\partial W$, что в шагах задачи.', 'The last accumulated ones are the gradient with respect to all parameters: exactly the matrices $\\partial L/\\partial W$ from the steps of the problem.', 'Oxirgi yig‘ilgan hosilalar — barcha parametrlar bo‘yicha gradiyent: masala qadamlaridagi aynan o‘sha $\\partial L/\\partial W$ matritsalar.'],
  });
  const CON = {
    e: ['embedding', 'vector'], p: ['posenc'], x: ['embedding', 'vector'], c: ['crossatt'], y: [], q: ['qkv', 'dot'], k: ['qkv', 'dot'], v: ['qkv', 'dot'], s: ['scaled', 'attention', 'dot'], a: ['softmax', 'attention', 'mask'], h: ['attention', 'dot'],
    m: ['multihead', 'dot'], r: ['residual'], z: ['ffn', 'dot', 'affine'], u: ['ffn', 'act'], f: ['ffn', 'dot', 'affine'], rr: ['residual'], mp: ['sum'], o: ['dot', 'affine'], wq: ['qkv', 'sharedpos'], wk: ['qkv', 'sharedpos'], wv: ['qkv', 'sharedpos'], wo: ['multihead'], w1: ['ffn', 'sharedpos'], b1: ['ffn', 'affine'], w2: ['ffn', 'sharedpos'], b2: ['ffn', 'affine'], wu: ['affine'], bu: ['affine'], par: ['matrix'],
  };
  const isNorm = (r) => /^(mu|sd|xn$|rn$|rrn$)/.test(r);

  /** Карточка величины — формат MC.nnSym.info. */
  function info(p, key0, lang, K) {
    const k = parse(key0);
    if (!k) return null;
    const X = TX[L3(lang)];
    const s = p.transformer;
    const U = updOf(p);
    const n = k.n;
    const isG = k.g || k.T === 'gm';
    if (n > (isG ? U - 1 : U)) return null;
    const M = modelOf(p, n);
    const W = A.writer(M, lang, K);
    const { nt, pn } = W;
    const role0 = k.big ? k.T.slice(2) : k.T;
    const data = DATA.includes(role0) || k.T === 'eta';
    const NM = (q) => nameTex(p, q);
    const gk = (q) => 'g.' + at(q, n);
    const vk = (q) => at(q, n);
    const out = { key: '', name: '', kind: '', what: '', value: null, shape: '', step: null, from: [], parts: [], used: [], concepts: [], notes: [], iter: data && !k.g ? null : n, tag: k.g ? 'g' : k.T };
    const fin = (key) => {
      out.key = key;
      out.name = NM(key);
      return done(out, p, U);
    };
    if (k.T === 'eta') {
      [out.kind, out.what] = X.eta;
      out.value = nt(s.eta, 10);
      out.notes.push(X.init);
      out.used = M.nodes.filter((x) => x.kind === 'param').slice(0, 4).map((x) => at(x.id, 1));
      out.concepts.push('gdstep');
      return fin('eta@0');
    }
    const nC = s.norm === 'ln' ? 'layernorm' : 'rmsnorm';
    if (k.T === 'gm') {
      const i = +k.q[2];
      const A1 = k.q[1];
      const h = M.dm.heads.indexOf(A1);
      if (h < 0 || !M.dm.rows.includes(i)) return null;
      const as = M.dm.sees(i).map((j) => 'a' + A1 + '.' + i + '.' + j);
      [out.kind, out.what] = X.gm;
      const v = as.reduce((q, id) => q + M.g[id] * M.bar[id], 0);
      out.value = nt(v);
      out.step = M.BY[as[0]].bar;
      out.from.push(NM(key0) + ' = ' + as.map((id) => M.BY[id].tex + '\\,' + NM(gk(id))).join(' + '), '= ' + as.map((id) => pn(M.g[id]) + '\\cdot ' + pn(M.bar[id])).join(' + ') + ' = ' + nt(v));
      out.parts = [].concat(...as.map((id) => [vk(id), gk(id)]));
      out.used = as.map((id) => gk('s' + id.slice(1)));
      out.concepts.push('softgrad', 'attention');
      return fin(key0);
    }

    // ----- матрицы целиком
    if (k.big) {
      const b = bigOf(M, k.id);
      if (!b || b.ids.some((r) => r.some((q) => q && !M.BY[q]))) return null;
      const all = [].concat(...b.ids).filter(Boolean);
      if (one(b.ids)) return info(p, (k.g ? 'g.' : '') + at(all[0], n), lang, K);
      if (k.g && ['y', 'mux'].includes(b.role)) return null;
      const nd = M.BY[all[0]];
      const ent = X[b.role === 'par' ? nd.role : b.role];
      const nm = NM(key0);
      out.value = W.mat(W.vals(b.ids, k.g ? M.bar : M.g, b.role === 's' && !k.g ? '-\\infty' : 0));
      out.shape = b.ids.length + '\\times ' + b.ids[0].length;
      out.parts = all.map((q) => (k.g ? gk(q) : vk(q)));
      out.kind = k.g ? X.g : ent[0];
      if (b.ids.some((r) => r.includes(null))) out.notes.push(X.masked);
      out.concepts.push(...(isNorm(b.role) ? [nC] : CON[b.role === 'par' ? nd.role : b.role] || []), 'matrix');
      const N = M.N;
      const B = (r, h, row) => A.block(M, r, h, row);
      const TT = (t) => (/[\^']/.test(t) ? '(' + t + ')' : t) + '^{\\mathsf T}';
      const seen = (ids) => [...new Set(ids)];
      if (k.g) {
        out.step = nd.bar;
        out.what = nd.kind === 'param' ? X.gp : b.role === 's' ? X.gs : ['x', 'e', 'p', 'c', 'xn'].includes(b.role) ? X.gd : X.gm1(1).split('. ')[0] + '.';
        if (b.par) {
          const cs = seen(M.uses[all[0]].map((c) => M.BY[c].role));
          const y = B(cs[0], nd.h != null ? nd.h : null);
          const gy = one(y.ids) ? M.gName(y.ids[0][0])[1] : N.dL(y.tex(0), n);
          if (nd.j) {
            const inR = M.BY[M.BY[y.ids[0][0]].pairs[0][1]];
            const inp = B(inR.role, inR.h != null ? inR.h : null, inR.role[0] === 'x' && y.ids.length === 1 && M.dm.T > 1 && y.role !== 'k' && y.role !== 'v' ? M.dm.T : null);
            const two = inR.role === 'h' && M.dm.nH > 1;
            if (inp && !two && inp.ids.length === y.ids.length) out.from.push(nm + ' = ' + (one(inp.ids) ? inp.tex(n) : TT(inp.tex(n))) + '\\,' + gy + ' = ' + W.mat(W.vals(b.ids, M.bar)));
          }
          out.used.push(at(k.id, n + 1));
          out.concepts.push('gradient', 'outer');
        }
        return fin(at('g.' + k.id, n));
      }
      out.step = nd.fw;
      out.what = X.mat(b, ent[0]);
      const h = b.h;
      if (b.par) {
        if (n > 0) {
          out.from.push(nm + ' = ' + NM(at(k.id, n - 1)) + ' + \\Bigl(-\\eta\\,' + NM('g.' + at(k.id, n - 1)) + '\\Bigr)');
          out.concepts.push('gdstep');
          out.parts.unshift(at(k.id, n - 1), 'g.' + at(k.id, n - 1));
        } else out.notes.push(X.init);
        out.used.push(...seen(M.uses[all[0]].map((c) => M.BY[c].role)).map((r) => vk(B(r, nd.h != null ? nd.h : null).key)));
      } else if (['q', 'k', 'v'].includes(b.role)) {
        const src = M.BY[nd.pairs[0][1]].role;
        const x = B(src, null, src[0] === 'x' && b.ids.length === 1 && M.dm.T > 1 && b.role === 'q' ? M.dm.T : null);
        out.from.push(nm + ' = ' + x.tex(n) + '\\,' + N.W(b.role.toUpperCase() + HN[h], n));
        out.used.push(vk(B(b.role === 'v' ? 'h' : 's', h).key));
      } else if (b.role === 's') {
        const [q, e] = [B('q', h), B('k', h)];
        const f = q.tex(n) + '\\,' + (one(e.ids) ? e.tex(n) : TT(e.tex(n)));
        out.from.push(nm + ' = ' + (M.dm.dk > 1 ? '\\frac{' + f + '}{\\sqrt{' + M.dm.dk + '}}' : f));
        out.used.push(vk(B('a', h).key));
      } else if (b.role === 'a') {
        out.from.push(nm + ' = \\operatorname{softmax}(' + B('s', h).tex(n) + ')');
        out.used.push(vk(B('h', h).key));
      } else if (b.role === 'h') out.from.push(nm + ' = ' + B('a', h).tex(n) + '\\,' + B('v', h).tex(n));
      else if (b.role === 'yh' && !M.lin) out.from.push(nm + ' = ' + (s.out === 'sig' ? '\\sigma' : '\\operatorname{softmax}') + '(' + B('o').tex(n) + ')');
      else if (b.role === 'u') out.from.push(nm + ' = \\varphi(' + B('z').tex(n) + ')');
      else if (['x', 'r', 'rr'].includes(b.role) && nd.in) {
        const rs = nd.in.map((q) => M.BY[q]);
        if (!rs.some((q) => q.role === 'h' && M.dm.nH > 1)) out.from.push(nm + ' = ' + rs.map((q) => B(q.role, q.h != null ? q.h : null, q.role === 'x' && b.ids.length === 1 && M.dm.T > 1 ? M.dm.T : null).tex(n)).join(' + '));
      } else if (!nd.in) out.notes.push(X.init);
      return fin(at(k.id, data ? 0 : n));
    }

    const nd = M.BY[k.id];
    if (!nd) return null;
    const role = nd.role;
    if (!k.g) {
      const v = M.g[nd.id];
      const me = nd.tex;
      out.value = nt(v, nd.kind === 'param' ? 6 : role === 'L' || role === 'Lt' ? 5 : 4);
      out.kind = X[role][0];
      out.what = typeof X[role][1] === 'function' ? X[role][1](nd) : X[role][1];
      out.step = nd.fw;
      if (nd.kind === 'param' && n > 0) {
        const P0 = modelOf(p, n - 1);
        out.from.push(me + ' = ' + P0.BY[nd.id].tex + ' + \\Bigl(-\\eta\\,' + P0.gName(nd.id)[1] + '\\Bigr)');
        out.from.push('= ' + nt(P0.g[nd.id], 6) + ' + (-' + nt(s.eta, 6) + ')\\cdot ' + pn(P0.bar[nd.id], 6) + ' = ' + nt(v, 6));
        out.parts = [at(nd.id, n - 1), 'eta@0', 'g.' + at(nd.id, n - 1)];
        out.concepts.push('gdstep');
      } else if (!nd.in) out.notes.push(X.init);
      else {
        const L = role === 'L' || role === 'Lt';
        out.from.push(me + ' = ' + nd.ftex, '= ' + W.num(nd.id) + ' = ' + nt(v, L ? 5 : 4));
        if (role === 'a' && nd.ss.length === 1) out.from.splice(0, 2, me + ' = 1');
        out.parts = nd.in.map(vk);
      }
      out.used = (M.uses[nd.id] || []).map(vk);
      if (nd.kind === 'param') out.used.push(gk(nd.id), at(nd.id, n + 1));
      out.concepts.push(...(isNorm(role) ? [nC] : role === 'yh' ? [M.lin ? 'affine' : s.out === 'sig' ? 'sigmoid' : 'softmax'] : role === 'Lt' || (role === 'L' && !M.dm.all) || role === 'y' ? [s.loss] : role === 'L' ? ['sum'] : CON[role]));
      if (role === 'u') out.concepts.push(nd.act === 'relu' ? 'relu' : 'gelu');
      return fin(at(nd.id, data ? 0 : n));
    }

    // ----- градиенты: сумма по стрелкам, которые выходят из величины
    if (role === 'L') return null;
    const id = nd.al;
    const x = M.BY[id];
    const me = NM(gk(id));
    const g = M.bar[id];
    const cs = (M.uses[id] || []).filter((c) => !(M.BY[c].mu === id && !M.BY[c].sd));
    const isO = x.role === 'o' || (x.role === 'yh' && M.lin);
    out.value = nt(g);
    out.step = x.bar;
    out.kind = isO ? X.dO : X.g;
    out.what = isO ? X.go : x.kind === 'param' ? X.gp : x.role === 's' ? X.gs : x.data || x.kind === 'input' ? X.gd : X.gm1(cs.length);
    if (isO) {
      const [h, y] = ['yh', 'y'].map((q) => q + '.' + x.t + '.' + x.i);
      out.from.push(me + ' = ' + M.BY[h].tex + ' - ' + M.BY[y].tex, '= ' + nt(M.g[h]) + ' - ' + pn(M.g[y]) + ' = ' + nt(g));
      out.parts = [vk(h), vk(y)];
      if (!M.lin) out.notes.push(X.simple);
    } else if (x.role === 's') {
      const a = 'a' + id.slice(1);
      const as = M.BY[a].as;
      if (as.length === 1) out.from.push(me + ' = 0');
      else {
        const gmk = 'gm.' + HN[x.h] + '.' + x.i + '@' + n;
        const mv = as.reduce((q, c) => q + M.g[c] * M.bar[c], 0);
        out.from.push(me + ' = ' + M.BY[a].tex + '\\,\\Bigl(' + NM(gk(a)) + ' - ' + NM(gmk) + '\\Bigr)', '= ' + pn(M.g[a]) + '\\cdot (' + nt(M.bar[a]) + ' - ' + pn(mv) + ') = ' + nt(g));
        out.parts = [vk(a), gk(a), gmk];
      }
    } else {
      const fac = (t) => (MC.nnWbw ? MC.nnWbw.factor(t) : / [+-] /.test(t) ? '\\left(' + t + '\\right)' : t);
      const term = (c) => [c === 'L' ? null : NM(gk(c)), M.BY[c].dtex[id] === '1' && c !== 'L' ? null : c === 'L' ? M.BY[c].dtex[id] : fac(M.BY[c].dtex[id])].filter(Boolean).join('\\cdot ');
      out.from.push(me + ' = ' + cs.map(term).join(' + '));
      out.from.push('= ' + cs.map((c) => (c === 'L' ? nt(M.BY[c].d[id](M.g)) : pn(M.bar[c]) + '\\cdot ' + pn(M.BY[c].d[id](M.g)))).join(' + ') + ' = ' + nt(g));
      cs.forEach((c) => {
        if (c !== 'L') out.parts.push(gk(c));
        const pr = (M.BY[c].pairs || M.BY[c].prs || []).find((q) => q.includes(id));
        if (pr) out.parts.push(vk(pr[0] === id ? pr[1] : pr[0]));
        else if (M.BY[c].dtex[id] !== '1') out.parts.push(vk(c));
      });
      if (x.role === 'z' && x.id && s.ffn.act === 'relu' && M.g[id] <= 0) out.notes.push(X.relu0);
    }
    if (x.kind === 'param') out.used.push(at(id, n + 1));
    else (x.in || []).forEach((q) => out.used.push(gk(q)));
    out.concepts.push(...(isO ? ['delta', 'chain'] : x.role === 's' ? ['softgrad'] : x.role === 'yh' || x.role === 'y' ? ['partial', s.loss] : x.kind === 'param' ? ['gradient', 'sharedpos'] : x.role === 'Lt' ? ['sum'] : ['chain', 'paths'].concat(isNorm(x.role) ? [nC] : ['r', 'rr'].includes(x.role) ? ['residual'] : [])));
    return fin(gk(id));
  }
  /** Убрать повторы и ссылки на то, чего нет (следующий шаг обучения, градиент потерь, матрица из одного числа). */
  function done(out, p, U) {
    const M = modelOf(p, 0);
    const ok = (key) => {
      const k = parse(key);
      if (k.n > (k.g || k.T === 'gm' ? U - 1 : U)) return null;
      if (k.T === 'eta' || k.T === 'gm') return key;
      const pre = k.g ? 'g.' : '';
      if (k.big) {
        const b = bigOf(M, k.id);
        return !b ? null : one(b.ids) ? ok(pre + at(b.ids[0][0], k.n)) : key;
      }
      const x = M.BY[k.id];
      if (!x || (k.g && x.role === 'L')) return null;
      return pre + at(k.g ? x.al : x.id, !k.g && (x.data || x.kind === 'input') ? 0 : k.n);
    };
    out.parts = [...new Set(out.parts.map(ok))].filter((q) => q && q !== out.key);
    out.used = [...new Set(out.used.map(ok))].filter((q) => q && q !== out.key);
    out.concepts = [...new Set(out.concepts)];
    return out;
  }
  const roleOf = (T) => (T.startsWith('M_') ? T.slice(2) : /^[qkvsah][AB]$/.test(T) ? T[0] : { QA: 'wq', QB: 'wq', KA: 'wk', KB: 'wk', VA: 'wv', VB: 'wv', O: 'wo', W1: 'w1', W2: 'w2', U: 'wu', bU: 'bu' }[T] || T);
  const kindOf = (key, lang) => {
    const k = parse(key);
    const X = TX[L3(lang)];
    if (!k) return key;
    if (k.g) return k.T === 'o' ? X.dO : X.g;
    let r = roleOf(k.T);
    if (r === 'par') r = roleOf(k.q[1]);
    return X[r] ? X[r][0] : key;
  };

  /* =================================================================================
   * Схема «Что по чему»: имена узлов, группы, раскладка
   * ================================================================================= */
  const LET = { x: 'x', e: 'e', p: 'p', c: 'c', xn: 'x̃', q: 'q', k: 'k', v: 'v', s: 's', a: 'α', h: 'h', m: 'm', r: 'r', rn: 'r̃', z: 'z', u: 'u', f: 'f', rr: 'r′', rrn: 'r̃′', mp: '⟨r⟩', o: 'o', yh: 'ŷ', y: 'y', mux: 'μ', mua: 'μ', mub: 'μ′', sdx: 'σ', sda: 'σ', sdb: 'σ′', Lt: 'L', L: 'L' };
  function model(p, n = 0) {
    const M = modelOf(p, n);
    if (M.layout) return M;
    const { N, dm: d } = M;
    const it = n ? '(' + n + ')' : '';
    const len = { x: d.d, e: d.d, p: d.d, xn: d.d, c: d.dm, q: d.dk, k: d.dk, v: d.dk, h: d.dk, z: d.f, u: d.f, o: d.nO, yh: d.nO, y: d.nO };
    M.nodes.forEach((x) => {
      const r = x.role;
      const io = ['o', 'yh', 'y'].includes(r);
      const sup = (x.h != null ? N.hn(x.h) : '') + (x.data || x.kind === 'input' ? '' : it);
      if (x.kind === 'param') {
        const w = M.net[x.key];
        x.nm = { b: x.j ? 'w' : 'b', sup: ({ wq: 'Q', wk: 'K', wv: 'V', wo: 'O', w1: '1', b1: '1', w2: '2', b2: '2', wu: 'U', bu: 'U' }[r]) + sup, sub: x.j ? (w.length * w[0].length > 1 ? '' + x.i + x.j : '') : N.ix(w.length, x.i) };
        x.grp = { wq: 'pA', wk: 'pA', wv: 'pA', wo: 'pO', w1: 'pF', b1: 'pF', w2: 'pF', b2: 'pF' }[r] || 'pU';
        if (x.h === 1) x.grp = 'pB';
        return;
      }
      const sub = r === 's' || r === 'a' ? [x.i, x.j] : r === 'L' ? [] : r === 'mp' ? [N.ix(d.D, x.i)] : [io && !d.all ? '' : x.t, x.i ? N.ix(len[r] || d.D, x.i) : ''];
      x.nm = { b: LET[r], sup, sub: sub.filter((q) => q !== '' && q != null).join(',') };
      x.grp = r === 'y' ? 'y' : r === 'c' ? 'mem' : ['x', 'e', 'p'].includes(r) ? 'in' : r === 'L' || r === 'Lt' ? 'L' : 't' + (r === 'mp' ? 0 : x.t);
    });
    M.defBot = 'QA.1.1';
    M.layout = (W) => layout(M, W);
    M.final = (bars, f) => {
      const one1 = (key) => {
        const ids = A.parBlock(M, key);
        return N.dL(N.W(key, 0), n) + ' = ' + (one(ids) ? f(bars[ids[0][0]]) : '\\begin{bmatrix}' + ids.map((r) => r.map((q) => f(bars[q])).join(' & ')).join(' \\\\ ') + '\\end{bmatrix}');
      };
      const s = M.s;
      return d.heads.map((A1) => ['Q' + A1, 'K' + A1, 'V' + A1]).concat(s.O ? [['O']] : [], s.ffn ? [['W1', 'b1'], ['W2', 'b2']] : [], [['U', 'bU']]).map((ks) => ks.map(one1).join(',\\quad '));
    };
    return M;
  }

  function layout(M, W) {
    const d = M.dm;
    const has = (r) => M.nodes.some((x) => x.role === r);
    // ряды снизу вверх: [имя, шаг до предыдущего ряда]
    const rows = [];
    const add = (nm, on, h) => on && rows.push([nm, h]);
    add('e', has('e'), 0);
    add('x', true, 62);
    add('sx', has('sdx'), 58);
    add('xn', has('xn'), 58);
    add('qkv', true, 92);
    add('s', true, 92);
    add('a', true, 62);
    add('h', true, 66);
    add('m', has('m'), 88);
    add('r', has('r'), 62);
    add('sa', has('sda'), 58);
    add('rn', has('rn'), 58);
    add('z', has('z'), 92);
    add('u', has('u'), 62);
    add('f', has('f'), 92);
    add('rr', has('rr'), 62);
    add('sb', has('sdb'), 58);
    add('rrn', has('rrn'), 58);
    add('mp', has('mp'), 70);
    add('o', !M.lin, 92);
    add('yh', true, M.lin ? 92 : 62);
    add('Lt', true, 66);
    add('L', d.all, 66);
    const ROW = { xn: 'xn', q: 'qkv', k: 'qkv', v: 'qkv', mux: 'sx', sdx: 'sx', mua: 'sa', sda: 'sa', mub: 'sb', sdb: 'sb', c: 'x', p: 'e' };
    const Hh = 34 + rows.reduce((a, r, i) => a + (i ? r[1] : 0), 0) + 34;
    const Y = {};
    let y0 = Hh - 34;
    rows.forEach(([r, h], i) => {
      if (i) y0 -= h;
      Y[r] = y0;
    });
    const rowOf = (x) => (x.role === 'L' ? (d.all ? 'L' : 'Lt') : ROW[x.role] || x.role);
    const BW = 48;
    const STEP = { z: 80, f: 80, o: 80 };
    const step = (r) => STEP[r] || (M.lin && r === 'yh' ? 80 : 54);
    // столбцы: позиции последовательности, затем память
    const cols = {};
    const col = (key) => (cols[key] = cols[key] || { key, rows: {}, stat: false, res: 0 });
    M.nodes.forEach((x) => {
      if (x.kind === 'param' || x.role === 'L' || x.role === 'Lt' || x.role === 'y' || x.t === 0 || x.role === 'mp') return;
      const c = col(d.cross && ['c', 'k', 'v'].includes(x.role) ? 'm' + x.t : 'x' + x.t);
      if (/^(mu|sd)/.test(x.role)) c.stat = true;
      const r = rowOf(x);
      (c.rows[r] = c.rows[r] || []).push(x);
    });
    const lossW = 60 + d.nO * 50;
    const order = Object.keys(cols).sort((a, b) => (a[0] === b[0] ? +a.slice(1) - +b.slice(1) : a[0] === 'x' ? -1 : 1));
    const gut = M.s.res ? 14 + d.D * 6 : 10;
    order.forEach((q) => {
      const c = cols[q];
      const full = c.key[0] === 'x' && d.outs.includes(+c.key.slice(1));
      c.body = Math.max(...Object.entries(c.rows).filter(([r]) => !/^s[xab]$/.test(r)).map(([r, l]) => l.length * step(r)), full ? lossW : 0);
      c.w = gut + c.body + (c.stat ? 104 : 0) + 14;
    });
    const mid0 = !d.outs[0];
    const need = Math.max(order.reduce((a, q) => a + cols[q].w, 0) + 12, mid0 ? Math.max(lossW, d.D * 54, d.nO * 80) + 40 : 0);
    const pad = Math.max(0, W - need) / order.length;
    const P = {};
    const inst = [];
    const segs = [];
    const put = (id, x, y, w, shape = 'box', h = 38) => {
      const q = { x, y, w, h, shape };
      if (!P[id]) P[id] = q;
      inst.push({ id, p: q });
      return q;
    };
    let x0 = 6;
    const loss = (t, cx) => {
      const lx = cx - lossW / 2 + 30;
      put(d.all ? 'Lt.' + t : 'L', lx, Y.Lt, 54);
      J(d.nO).forEach((i) => put('y.' + t + '.' + i, lx + 32 + 50 * (i - 0.5), Y.Lt, 44, 'box', 34));
    };
    order.forEach((q) => {
      const c = cols[q];
      c.left = x0 + pad / 2;
      const cx = c.left + gut + c.body / 2;
      Object.entries(c.rows).forEach(([r, l]) => {
        if (/^s[xab]$/.test(r)) l.forEach((x, i) => put(x.id, c.left + gut + c.body + 26 + i * 52, Y[r], BW));
        else l.forEach((x, i) => put(x.id, cx + (i - (l.length - 1) / 2) * step(r), Y[r], BW));
      });
      const t = +c.key.slice(1);
      if (c.key[0] === 'x' && d.outs.includes(t)) loss(t, cx);
      x0 += c.w + pad;
    });
    const wAll = Math.round(Math.max(W, need));
    if (mid0) {
      const cx = wAll / 2;
      const row = (l, r, st) => l.forEach((x, i) => put(x.id, cx + (i - (l.length - 1) / 2) * st, Y[r], BW));
      ['mp', 'o', 'yh'].forEach((r) => row(M.nodes.filter((x) => x.role === r), r, step(r)));
      loss(0, cx);
    }
    if (d.all) put('L', (P['Lt.1'].x + P['Lt.' + d.T].x) / 2, Y.L, 58);
    const edge = (p, tx, ty, g) => {
      const dx = tx - p.x;
      const dy = ty - p.y;
      const sx = Math.abs(dx) > 1e-9 ? (p.w / 2 + g) / Math.abs(dx) : Infinity;
      const sy = Math.abs(dy) > 1e-9 ? (p.h / 2 + g) / Math.abs(dy) : Infinity;
      const f = Math.min(sx, sy);
      return [p.x + dx * f, p.y + dy * f];
    };
    const seg = (a, b, pairs, tip) => segs.push({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], pairs, tip });
    const idx = Object.fromEntries(rows.map(([r], i) => [r, i]));
    for (const x of M.nodes) {
      if (!x.in) continue;
      const b = P[x.id];
      if (x.pairs) {
        x.pairs.forEach(([w, a], k) => {
          const q = P[a];
          const m1 = edge(q, b.x, b.y, 1);
          const m2 = edge(b, q.x, q.y, 3);
          const f = x.pairs.length > 1 ? 0.76 - (0.42 * k) / (x.pairs.length - 1) : 0.6;
          const m = [m1[0] + (m2[0] - m1[0]) * f, m1[1] + (m2[1] - m1[1]) * f];
          seg(m1, m, [[a, x.id]], false);
          seg(m, m2, [[a, x.id], [w, x.id]], true);
          put(w, m[0], m[1], 0, 'dot', 0);
        });
        if (x.bias) {
          const pl = put(x.bias, b.x + b.w / 2 + 15, b.y - 24, 24, 'pill', 17);
          seg([pl.x - 6, pl.y + 9], [b.x + b.w / 2 - 4, b.y - b.h / 2 - 1], [[x.bias, x.id]], false);
        }
        continue;
      }
      for (const id of x.in) {
        const a = P[id];
        const far = ['r', 'rr'].includes(x.role) && idx[rowOf(x)] - idx[rowOf(M.BY[id])] > 1;
        if (far) {
          // остаточная связь: по левому краю столбца, у каждого числа своя дорожка
          const c = cols['x' + x.t];
          const gx = c.left + 5 + (x.i - 1) * 6;
          const y1 = a.y - a.h / 2 - 5 - (x.i - 1) * 2.5;
          const y2 = b.y + b.h / 2 + 7 + (x.i - 1) * 2.5;
          const e = [[id, x.id]];
          seg([a.x, a.y - a.h / 2 - 1], [a.x, y1], e, false);
          seg([a.x, y1], [gx, y1], e, false);
          seg([gx, y1], [gx, y2], e, false);
          seg([gx, y2], [b.x, y2], e, false);
          seg([b.x, y2], [b.x, b.y + b.h / 2 + 2], e, true);
        } else seg(edge(a, b.x, b.y, 1), edge(b, a.x, a.y, 3), [[id, x.id]], true);
      }
    }
    inst.sort((a, b) => (a.p.shape === 'dot') - (b.p.shape === 'dot'));
    return { W: wAll, H: Math.round(Hh), P, inst, segs, vert: false };
  }

  const ADAPT = { mark, ctxOf, info, nameTex, kindOf };
  if (MC.nnSym) MC.nnSym.ADAPT.transformer = ADAPT;
  if (MC.nnWbw) {
    MC.nnWbw.ADAPT.transformer = {
      model,
      text: (lang) => {
        const X = TX[L3(lang)];
        return { hint: X.hint, xNote: X.xNote, fin: X.fin, grpName: (gk) => (/^t\d/.test(gk) ? X.grp.t(gk.slice(1)) : X.grp[gk]) };
      },
    };
  }
  MC.transformerQ = { model, modelOf, layout, parse, bigOf, bigs, nameTex, mark, ctxOf, info, updOf, TX, ADAPT, kindOf };
})(typeof window !== 'undefined' ? window : globalThis);
