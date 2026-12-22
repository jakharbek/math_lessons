/* =====================================================================================
 * Тренажёр «Трансформер» — рисунок блока (MC.transformerViews). Числа — из графа движка, нерешённое — «?». Клетки HTML,
 * а не SVG: выделяются, читаются с экрана, ходят по Tab, на узком экране матрицы просто переносятся.
 *
 *   netSvg(p, n, phase, o) — один шаг обучения n: дорожки «вход → головы → остаток, нормализация, FFN → ответ» из матриц;
 *     строка матрицы — позиция. Веса внимания — тепловая карта «кто на кого смотрит», закрытое маской заштриховано.
 *     Фазы: fw — прямой проход, bw — производные потерь (стрелки назад), up — параметры до и после, re — проверка.
 *     o: {lang, known, hl: {stage, h}, sel: id величины, pos: позиция, onSelect, onPos}.
 *   inspector(p, o)        — разбор выбранной клетки: что это, откуда (буквами и числами), в обратном проходе — производная.
 *   mount(host, p, o)      — рисунок карточки: фазы, шаг обучения, «Проход по блоку» (← ▶ →) с пояснением этапа, разбор.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const A = MC.nnArch.transformer;
  const { HN, tr3, L3 } = A;
  const H = (...a) => MC.h(...a);
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);
  const PHASES = ['fw', 'bw', 'up', 're'];
  const X3 = tr3({
    kicker: ['Рисунок', 'Figure', 'Rasm'], title: ['Блок трансформера', 'The transformer block', 'Transformer bloki'],
    phase: { fw: ['Прямой проход', 'Forward pass', 'To‘g‘ri o‘tish'], bw: ['Обратный проход', 'Backward pass', 'Teskari o‘tish'], up: ['Обновление', 'Update', 'Yangilash'], re: ['Проверка', 'Check', 'Tekshiruv'] },
    phaseHint: {
      fw: ['Строка матрицы — позиция, столбец — номер числа. Позиции встречаются только в карте внимания $\\alpha$, всё остальное считается в каждой строке отдельно.', 'A row of a matrix is a position, a column is the number of the entry. Positions meet only in the attention map $\\alpha$, everything else is computed in every row separately.', 'Matritsa satri — pozitsiya, ustuni — son raqami. Pozitsiyalar faqat $\\alpha$ diqqat xaritasida uchrashadi, qolgan hammasi har bir satrda alohida hisoblanadi.'],
      bw: ['В каждой клетке — производная потерь по ней, счёт идёт от потерь к матрицам внимания. У каждой строки $\\partial L/\\partial S$ сумма равна нулю.', 'Every cell holds the derivative of the loss with respect to it; the computation goes from the loss to the attention matrices. Every row of $\\partial L/\\partial S$ adds up to zero.', 'Har bir katakda — yo‘qotishning shu katak bo‘yicha hosilasi, hisob yo‘qotishdan diqqat matritsalariga boradi. $\\partial L/\\partial S$ ning har bir satri yig‘indisi nol.'],
      up: ['Новые параметры: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$. Матрицы одни на все позиции.', 'New parameters: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$. The matrices are the same for all positions.', 'Yangi parametrlar: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$. Matritsalar barcha pozitsiyalarga bitta.'],
      re: ['Те же токены, новые параметры: прямой проход заново. Сравните карту внимания и потери с прежними.', 'The same tokens, new parameters: the forward pass again. Compare the attention map and the loss with the previous ones.', 'O‘sha tokenlar, yangi parametrlar: to‘g‘ri o‘tish qaytadan. Diqqat xaritasi va yo‘qotishni avvalgisi bilan solishtiring.'],
    },
    iter: ['Шаг обучения', 'Training step', 'O‘qitish qadami'], iterN: [(n) => 'n = ' + n, (n) => 'n = ' + n, (n) => 'n = ' + n],
    unknown: ['«?» — число шага, который вы ещё не решили.', '“?” is a number of a step you have not solved yet.', '«?» — siz hali yechmagan qadam soni.'],
    pickHint: ['Щёлкните клетку — подсветится всё, что с ней связано, и откроется разбор; щёлкните номер строки — останется след одной позиции.', 'Click a cell — everything connected with it lights up and its analysis opens; click a row number — the trace of one position remains.', 'Katakni bosing — u bilan bog‘liq hammasi yoritiladi va tahlili ochiladi; satr raqamini bosing — bitta pozitsiya izi qoladi.'],
    lane: { in: ['Вход', 'Input', 'Kirish'], head: [(a) => (a ? 'Голова ' + a : 'Внимание'), (a) => (a ? 'Head ' + a : 'Attention'), (a) => (a ? a + ' bosh' : 'Diqqat')], blk: ['Остальной блок: каждая строка сама по себе', 'The rest of the block: every row on its own', 'Blokning qolgani: har bir satr o‘zicha'], out: ['Ответ', 'Answer', 'Javob'], par: ['Параметры', 'Parameters', 'Parametrlar'] },
    parSub: ['одни на все позиции', 'the same for all positions', 'barcha pozitsiyalarga bitta'], before: ['Было', 'Before', 'Avval'], after: ['Стало', 'After', 'Keyin'],
    pos: [(t) => 'позиция ' + t, (t) => 'position ' + t, (t) => t + '-pozitsiya'], who: ['кто смотрит ↓ · на кого →', 'who looks ↓ · at whom →', 'kim qaraydi ↓ · kimga →'],
    masked: ['закрыто маской', 'closed by the mask', 'niqob bilan yopilgan'], mean: ['среднее', 'mean', 'o‘rtacha'],
    cap: {
      e: ['эмбеддинги', 'embeddings', 'embeddinglar'], p: ['позиции', 'positions', 'pozitsiyalar'], x: ['вход блока', 'block input', 'blok kirishi'], c: ['память', 'memory', 'xotira'], xn: ['нормированный вход', 'normalized input', 'normallangan kirish'],
      q: ['запросы', 'queries', 'so‘rovlar'], k: ['ключи', 'keys', 'kalitlar'], v: ['значения', 'values', 'qiymatlar'], s: ['оценки', 'scores', 'baholar'], a: ['веса внимания', 'attention weights', 'diqqat vaznlari'], h: ['выход головы', 'head output', 'bosh chiqishi'],
      m: ['смесь голов', 'mix of the heads', 'boshlar aralashmasi'], r: ['вход + внимание', 'input + attention', 'kirish + diqqat'], sa: ['среднее и масштаб', 'mean and scale', 'o‘rtacha va masshtab'], rn: ['после нормализации', 'after normalization', 'normallashdan keyin'], z: ['FFN: суммы', 'FFN: sums', 'FFN: yig‘indilar'], u: ['FFN: активация', 'FFN: activation', 'FFN: aktivatsiya'], f: ['выход FFN', 'FFN output', 'FFN chiqishi'],
      rr: ['плюс FFN', 'plus the FFN', 'plyus FFN'], rrn: ['после нормализации', 'after normalization', 'normallashdan keyin'], mp: ['среднее по позициям', 'mean over positions', 'pozitsiyalar o‘rtachasi'], o: ['до активации', 'before the activation', 'aktivatsiyagacha'], yh: ['ответ', 'answer', 'javob'], y: ['верно', 'correct', 'to‘g‘ri'], L: ['потери', 'loss', 'yo‘qotish'], d: ['ошибка выхода', 'output error', 'chiqish xatosi'],
    },
    stage: {
      x: ['Вход: у каждой позиции своя строка чисел. Если есть позиции, $X = E + P$.', 'The input: every position has its own row of numbers. With positions, $X = E + P$.', 'Kirish: har bir pozitsiyaning o‘z sonlar satri bor. Pozitsiyalar bo‘lsa, $X = E + P$.'],
      qkv: ['Каждая строка умножается на три матрицы: запрос — что ищу, ключ — по чему найти, значение — что отдам.', 'Every row is multiplied by three matrices: the query — what I look for, the key — how to find me, the value — what I give.', 'Har bir satr uchta matritsaga ko‘paytiriladi: so‘rov — nimani izlayman, kalit — qanday topish, qiymat — nima beraman.'],
      s: ['Запрос строки сравнивают с ключами всех видимых позиций: скалярные произведения, делённые на $\\sqrt{d_k}$.', 'The query of the row is compared with the keys of all visible positions: dot products divided by $\\sqrt{d_k}$.', 'Satr so‘rovi barcha ko‘rinadigan pozitsiyalar kalitlari bilan solishtiriladi: $\\sqrt{d_k}$ ga bo‘lingan skalyar ko‘paytmalar.'],
      a: ['Softmax по строке: оценки становятся долями внимания, в сумме $1$.', 'Softmax over the row: the scores become shares of attention adding up to $1$.', 'Satr bo‘yicha softmax: baholar yig‘indisi $1$ bo‘lgan diqqat ulushlariga aylanadi.'],
      h: ['Среднее значений с этими долями — вот что позиция узнала от других.', 'The mean of the values with these shares — this is what the position has learned from the others.', 'Qiymatlarning shu ulushlar bilan o‘rtachasi — pozitsiya boshqalardan shuni bilib oldi.'],
      m: ['Выходы голов стоят рядом и перемешиваются матрицей $W^{O}$.', 'The outputs of the heads stand side by side and are mixed by the matrix $W^{O}$.', 'Boshlar chiqishlari yonma-yon turadi va $W^{O}$ matritsa bilan aralashtiriladi.'],
      r: ['Остаточная связь: к входу прибавляют найденное вниманием, сам вход не теряется.', 'The residual connection: what attention has found is added to the input, the input itself is not lost.', 'Qoldiq bog‘lanish: kirishga diqqat topgani qo‘shiladi, kirishning o‘zi yo‘qolmaydi.'],
      rn: ['Нормализация возвращает строке единичный масштаб.', 'Normalization returns the row to unit scale.', 'Normallash satrga birlik masshtabni qaytaradi.'],
      u: ['FFN: каждая позиция обдумывает собранное сама — расширение и нелинейность.', 'The FFN: every position thinks over what it has gathered on its own — expansion and nonlinearity.', 'FFN: har bir pozitsiya yig‘ganini o‘zi o‘ylab chiqadi — kengaytirish va nochiziqlik.'],
      f: ['Второй слой FFN возвращает ширину блока.', 'The second layer of the FFN returns to the width of the block.', 'FFN ning ikkinchi qatlami blok kengligiga qaytaradi.'],
      rr: ['Вторая остаточная связь: прибавляем поправку FFN.', 'The second residual connection: the correction of the FFN is added.', 'Ikkinchi qoldiq bog‘lanish: FFN tuzatishi qo‘shiladi.'],
      rrn: ['Нормализация выхода блока.', 'Normalization of the block output.', 'Blok chiqishini normallash.'],
      o: ['Из строки (или среднего строк) получается ответ.', 'The answer is made from the row (or the mean of the rows).', 'Javob satrdan (yoki satrlar o‘rtachasidan) olinadi.'],
      L: ['Ответ сравнивают с правильным — получается одно число.', 'The answer is compared with the correct one — one number comes out.', 'Javob to‘g‘risi bilan solishtiriladi — bitta son chiqadi.'],
      par: ['Градиенты параметров: вклады всех позиций сложены.', 'Gradients of the parameters: the contributions of all positions are added up.', 'Parametrlar gradiyentlari: barcha pozitsiyalar hissalari qo‘shilgan.'],
    },
    play: ['Проход по блоку', 'Walk through the block', 'Blok bo‘ylab o‘tish'], prev: ['Предыдущий этап', 'Previous stage', 'Oldingi bosqich'], next: ['Следующий этап', 'Next stage', 'Keyingi bosqich'], start: ['Пустить', 'Play', 'Boshlash'], pause: ['Пауза', 'Pause', 'Pauza'],
    close: ['Закрыть разбор', 'Close the analysis', 'Tahlilni yopish'], ask: ['Спросить наставника', 'Ask the tutor', 'Ustozdan so‘rash'], val: ['Прямой проход', 'Forward pass', 'To‘g‘ri o‘tish'], grad: ['Обратный проход', 'Backward pass', 'Teskari o‘tish'], upd: ['Обновление', 'Update', 'Yangilash'], parts: ['Из чего складывается', 'What it is made of', 'Nimadan tashkil topgan'], used: ['Где используется', 'Where it is used', 'Qayerda ishlatiladi'],
    askText: [(w) => 'Объясни подробно величину $' + w + '$ в трансформере этой задачи: что она значит, откуда берётся и как посчитана.', (w) => 'Explain in detail the quantity $' + w + '$ in the transformer of this problem: what it means, where it comes from and how it is computed.', (w) => 'Shu masala transformeridagi $' + w + '$ kattalikni batafsil tushuntiring: u nimani anglatadi, qayerdan olinadi va qanday hisoblangan.'],
    closed: [(s) => 'Числа откроются, когда вы решите шаг «' + s + '».', (s) => 'The numbers will open when you solve the step “' + s + '”.', (s) => 'Sonlar siz «' + s + '» qadamini yechganingizda ochiladi.'], show: ['Показать', 'Show', 'Ko‘rsatish'], showWarn: ['Шаг станет подсмотренным (минус звезда)', 'The step will count as peeked (one star less)', 'Qadam ko‘rib olingan deb belgilanadi (bitta yulduz kam)'],
  });
  const TX = (lang) => X3[L3(lang)];
  const TXT = { ru: X3[L3('ru')], en: X3[L3('en')], uz: X3[L3('uz')] };
  const Q = () => MC.transformerQ;
  const coreOf = () => MC.transformerTrainer._pure;

  /** Решён ли шаг: подсмотренный (st.seen) тоже открыт. */
  function knownFn(p, mode, lang) {
    const G = coreOf();
    const st = G.stOf(p);
    const keys = new Set(G.plan(p, mode || 'guided', lang).map((s) => s.key));
    const open = (key) => !!st.ok[key] || !!(st.seen && st.seen[key]);
    return (key) => {
      if (!key || keys.has(key)) return !key || open(key);
      // шага нет в задаче (без обновления): новые параметры выдали бы градиент — они открыты вместе с ним
      const m = /^([a-z]+)\d?_(\d+)$/.exec(key);
      const n = m ? +m[2] - (/^u[ufop]$/.test(m[1]) ? 0 : 1) : -1;
      return ['gu_', 'gf_', 'go_', 'gp1_', 'gp2_'].every((k) => !keys.has(k + n) || open(k + n));
    };
  }
  const BACK = ['do', 'gu', 'by', 'bz', 'br', 'bu', 'gf', 'bn', 'bm', 'go', 'bh', 'bs', 'bq', 'gp'];
  const STAGE = { px: 'x', nx: 'x', p: 'qkv', s: 's', a: 'a', h: 'h', mo: 'm', ra: 'r', na: 'rn', fa: 'u', fb: 'f', rb: 'rr', nb: 'rrn', fo: 'o', loss: 'L', do: 'o', gu: 'par', by: 'o', bz: 'rrn', br: 'rr', bu: 'u', gf: 'par', bn: 'rn', bm: 'r', go: 'par', bh: 'h', bs: 's', bq: 'qkv', gp: 'par' };
  /** Фаза, шаг обучения и этап рисунка по ключу шага ленты (p1_0, bs2_0, uf_0, loss_1…). */
  function phaseOfKey(key, U) {
    const m = /^([a-z]+)(\d?)_(\d+)$/.exec(String(key || ''));
    if (!m) return null;
    const t = +m[3];
    const h = m[2] ? +m[2] - 1 : null;
    if (/^u[ufop]$/.test(m[1])) return { phase: 'up', t, stage: 'par', h };
    const stage = STAGE[m[1]];
    if (BACK.includes(m[1])) return { phase: 'bw', t, stage, h };
    return t > 0 && t >= U ? { phase: 're', t: t - 1, stage, h } : { phase: 'fw', t, stage, h };
  }
  /** Величины, связанные с id: входы формулы и те, в чьи формулы она входит. */
  function related(M, id) {
    return !id || !M.BY[id] ? new Set() : new Set([...(M.BY[id].in || []), ...(M.uses[id] || [])]);
  }
  /** Число величины: {v, key}; key — шаг ленты, который его открывает. */
  function valueOf(M, id, grad) {
    const x = M.BY[id];
    return grad ? { v: M.bar[id], key: x.bar } : { v: M.g[id], key: x.fw };
  }
  /** Этапы блока по порядку: [{stage, h}]. */
  function stagesOf(M, phase) {
    const has = (r) => M.nodes.some((x) => x.role === r);
    const out = [{ stage: 'x' }];
    M.dm.heads.forEach((_, h) => ['qkv', 's', 'a', 'h'].forEach((k) => out.push({ stage: k, h })));
    [['m', 'm'], ['r', 'r'], ['rn', 'rn'], ['u', 'u'], ['f', 'f'], ['rr', 'rr'], ['rrn', 'rrn']].forEach(([k, r]) => has(r) && out.push({ stage: k }));
    out.push({ stage: 'o' }, { stage: 'L' });
    return phase === 'bw' ? out.slice(0, -1).reverse().filter((q) => q.stage !== 'x').concat({ stage: 'par' }) : out;
  }

  function netSvg(p, n, phase, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = coreOf();
    const known = o.known || (() => true);
    const grad = phase === 'bw';
    const M = Q().model(p, phase === 're' ? n + 1 : n);
    const s = M.s;
    const d = M.dm;
    const N = M.N;
    const lb = s.labels || {};
    const sel = o.sel && M.BY[o.sel] ? o.sel : null;
    const rel = related(M, sel);
    const live = typeof o.onSelect === 'function';
    const fmt = (v) => G.num(v, lang, Math.abs(v) >= 100 ? 1 : v && Math.abs(v) < 0.001 ? 5 : 3);
    const press = (e, on) => {
      e.addEventListener('click', on);
      e.addEventListener('keydown', (ev) => {
        if (ev.key !== 'Enter' && ev.key !== ' ') return;
        ev.preventDefault();
        on();
      });
      return e;
    };
    const cell = (Mx, id, g, scale, extra) => {
      const q = valueOf(Mx, id, g);
      const x = Mx.BY[id];
      const show = known(q.key);
      const cls = ['cn-c'];
      if (!show) cls.push('unk');
      else if (x.role === 'a' && !g) cls.push('att');
      else if (q.v > 0) cls.push('pos');
      else if (q.v < 0) cls.push('neg');
      if (rel.has(id)) cls.push('rel');
      if (id === sel) cls.push('sel');
      if (extra) cls.push(extra);
      const a = { class: cls.join(' '), style: '--a:' + (show ? Math.min(1, Math.abs(q.v) / scale) : 0).toFixed(3), 'data-cid': id };
      if (live) Object.assign(a, { tabindex: '0', role: 'button', 'aria-pressed': String(id === sel), 'aria-label': (g ? '∂L/∂' : '') + x.nm.b + (x.nm.sup || '') + (x.nm.sub ? ' ' + x.nm.sub : '') + ' = ' + (show ? fmt(q.v) : '?') });
      const e = H('span', a, show ? fmt(q.v) : '?');
      return live ? press(e, () => o.onSelect(id)) : e;
    };
    const rich = (tx, c) => H('span', { class: c || 'cn-gl' }, MC.fig.rich(tx));
    const tok = (list, t) => (list && list[t - 1] ? String(list[t - 1]) : String(t));
    const rowLab = (t, mem) => {
      if (!t) return H('span', { class: 'tf-rl' }, '');
      const name = tok(mem ? lb.m : lb.x, t);
      const on = !mem && o.pos === t;
      const e = H('span', { class: 'tf-rl' + (on ? ' on' : ''), title: X.pos(t), 'data-pos': (mem ? 'm' : '') + t }, name);
      if (!o.onPos || mem) return e;
      e.setAttribute('role', 'button');
      e.setAttribute('tabindex', '0');
      e.setAttribute('aria-pressed', String(on));
      e.setAttribute('aria-label', X.pos(t) + ': ' + name);
      return press(e, () => o.onPos(t));
    };
    const pos = o.pos || (o.hl && o.hl.t) || null;
    const hlAt = (stage, h) => (o.hl && o.hl.stage === stage && (o.hl.h == null || h == null || o.hl.h === h) ? ' hl' : '');
    /** Матрица одной роли: подпись, заголовки столбцов у внимания, строки по позициям. */
    const grid = (role, h, stage, x = {}) => {
      const b = A.block(M, role, h);
      if (!b) return null;
      const g = grad && !x.plain;
      const all = [].concat(...b.ids).filter(Boolean);
      const scale = role === 'a' && !g ? 1 : Math.max(1e-9, ...all.map((id) => Math.abs(valueOf(M, id, g).v)));
      const mem = d.cross && ['c', 'k', 'v'].includes(role);
      const att = role === 's' || role === 'a';
      const rows = b.ids.map((r, i) => {
        const t = b.ts[i];
        return H('div', { class: 'tf-r' + (pos && !mem && t !== pos ? ' dim' : '') }, rowLab(t, mem), r.map((id) => (id ? cell(M, id, g, scale, x.plain ? 'plain' : '') : H('span', { class: 'cn-c tf-mask', title: X.masked }, role === 's' && !g ? '−∞' : '0'))));
      });
      const tx = g ? (role === 'o' || (role === 'yh' && M.lin) ? R0(b, n) : N.dL(b.tex(0), M.t).replace(/\\frac\{(.*?)\}\{(.*)\}$/, '$1/$2')) : b.tex(M.t);
      return H('div', { class: 'tf-g' + hlAt(stage, h), 'data-role': role + (h == null ? '' : HN[h]) }, H('div', { class: 'tf-gt' }, rich('$' + tx + '$'), H('i', null, X.cap[role] ? (g && (role === 'o' || (role === 'yh' && M.lin)) ? X.cap.d : X.cap[role]) : '')),
        att ? H('div', { class: 'tf-r tf-hd', title: X.who }, H('span', { class: 'tf-rl' }, ''), J(b.ids[0].length).map((j) => H('span', { class: 'tf-ch' }, tok(d.cross ? lb.m : lb.x, j)))) : null, ...rows);
    };
    const R0 = (b) => (b.ids.length * b.ids[0].length > 1 ? '\\boldsymbol\\delta^{\\circ}' : M.gName(b.ids[0][0])[1]);
    /** μ и σ нормализации. */
    const stat = (mu, sd, stage) => {
      const ts = M.nodes.filter((x) => x.role === sd).map((x) => x.t);
      if (!ts.length || grad) return null;
      const rs = [mu, sd].filter((r) => M.BY[r + '.' + ts[0]]);
      return H('div', { class: 'tf-g' + hlAt(stage) }, H('div', { class: 'tf-gt' }, rich('$' + rs.map((r) => M.BY[r + '.' + ts[0]].tex.replace(/_\{\d\}$/, '')).join(',\\ ') + '$'), H('i', null, X.cap.sa)), ts.map((t) => H('div', { class: 'tf-r' + (pos && t !== pos ? ' dim' : '') }, rowLab(t), rs.map((r) => cell(M, r + '.' + t, false, 1e9, 'plain')))));
    };
    const arr = (tx) => H('span', { class: 'tf-arr' + (grad ? ' bw' : ''), 'aria-hidden': 'true' }, tx ? H('i', null, MC.fig.rich('$' + tx + '$')) : null, H('b', null, grad ? '←' : '→'));
    const lane = (title, cls, ...parts) => H('div', { class: 'tf-lane ' + cls }, H('div', { class: 'cn-sh' }, title), H('div', { class: 'tf-lb' }, ...parts.filter(Boolean)));
    const parPanel = (Mx, g, title, sub) => {
      const hl = o.hl && o.hl.stage === 'par' ? o.hl.h : undefined;
      const one = (key, h) => {
        const ids = A.parBlock(Mx, key);
        const sc = Math.max(1e-9, ...[].concat(...ids).map((id) => Math.abs(valueOf(Mx, id, g).v)));
        const tx = Mx.N.W(key, g ? 0 : Mx.t);
        return H('div', { class: 'tf-g' + (hl !== undefined && (hl == null || hl === h) ? ' hl' : '') }, H('div', { class: 'tf-gt' }, rich('$' + (g ? '\\partial L/\\partial ' : '') + tx + '$')), ids.map((r) => H('div', { class: 'tf-r' }, r.map((id) => cell(Mx, id, g, sc)))));
      };
      const keys = d.heads.flatMap((a, h) => ['Q', 'K', 'V'].map((k) => one(k + a, h))).concat(['O', 'W1', 'b1', 'W2', 'b2', 'U', 'bU'].filter((k) => Mx.net[k]).map((k) => one(k, -1)));
      return H('div', { class: 'tf-lane par' }, H('div', { class: 'cn-sh' }, title, sub ? H('span', { class: 'rn-sub' }, sub) : null), H('div', { class: 'tf-lb' }, ...keys));
    };
    const box = H('div', { class: 'tf-net' + (pos ? ' trace' : ''), role: 'group', 'aria-label': X.title + ': ' + X.phase[phase] });
    if (phase === 'up') {
      box.classList.add('up');
      box.append(parPanel(M, false, X.before), parPanel(Q().model(p, n + 1), false, X.after, X.parSub));
      return box;
    }
    const plain = { plain: true };
    const W = (k) => N.W(k, M.t);
    const tr = (t) => (grad ? '(' + t + ')^{\\mathsf T}' : t);
    // вход — данные: их производную задача не спрашивает
    box.append(lane(X.lane.in, 'in', s.pos ? grid('e', null, 'x', plain) : null, s.pos ? H('span', { class: 'tf-op' }, '+') : null, s.pos ? grid('p', null, 'x', plain) : null, s.pos ? H('span', { class: 'tf-op' }, '=') : null,
      grid('x', null, 'x', plain), M.nodes.some((x) => x.role === 'xn') ? [arr(''), stat('mux', 'sdx', 'x'), grid('xn', null, 'x', plain)] : null, grid('c', null, 'x', plain)));
    d.heads.forEach((a, h) => {
      box.append(lane(X.lane.head(d.nH > 1 ? a : ''), 'head', grid('q', h, 'qkv'), grid('k', h, 'qkv'), arr(d.dk > 1 ? '\\frac{QK^{\\mathsf T}}{\\sqrt{' + d.dk + '}}' : 'QK^{\\mathsf T}'), grid('s', h, 's'), arr('\\operatorname{softmax}'), grid('a', h, 'a'), H('span', { class: 'tf-op' }, '·'), grid('v', h, 'qkv'), H('span', { class: 'tf-op' }, '='), grid('h', h, 'h')));
    });
    const blk = [];
    if (s.O) blk.push(arr(tr(W('O'))), grid('m', null, 'm'));
    if (s.res) blk.push(arr('+X'), grid('r', null, 'r'));
    if (M.nodes.some((x) => x.role === 'rn')) blk.push(arr(s.norm === 'ln' ? '\\text{LN}' : '\\text{RMS}'), stat('mua', 'sda', 'rn'), grid('rn', null, 'rn'));
    if (s.ffn) {
      blk.push(arr(tr(W('W1'))), grid('z', null, 'u'), arr('\\varphi'), grid('u', null, 'u'), arr(tr(W('W2'))), grid('f', null, 'f'));
      if (s.res) blk.push(arr(s.norm !== 'none' && s.place === 'post' ? '+\\tilde R' : '+R'), grid('rr', null, 'rr'));
      if (M.nodes.some((x) => x.role === 'rrn')) blk.push(arr(s.norm === 'ln' ? '\\text{LN}' : '\\text{RMS}'), stat('mub', 'sdb', 'rrn'), grid('rrn', null, 'rrn'));
    }
    if (blk.length) box.append(lane(X.lane.blk, 'blk', ...blk));
    const out = [];
    if (d.mean) out.push(grid('mp', null, 'o'));
    out.push(arr(tr(W('U'))));
    if (grad) out.push(grid(M.lin ? 'yh' : 'o', null, 'o'));
    else {
      if (!M.lin) out.push(grid('o', null, 'o'), arr(s.out === 'sig' ? '\\sigma' : '\\operatorname{softmax}'));
      out.push(grid('yh', null, 'o'), grid('y', null, 'o', plain), arr(''), H('div', { class: 'tf-g' + hlAt('L') }, H('div', { class: 'tf-gt' }, rich('$' + N.L(M.t)[1] + '$'), H('i', null, X.cap.L)), M.lts.map((id) => H('div', { class: 'tf-r' }, rowLab(M.BY[id].t), cell(M, id, false, 1e9, 'loss'))), H('div', { class: 'tf-r' }, d.all ? H('span', { class: 'tf-rl' }, 'Σ') : null, cell(M, 'L', false, 1e9, 'loss'))));
    }
    box.append(lane(X.lane.out, 'out', ...out));
    if (!o.noPar) box.append(parPanel(M, grad, X.lane.par, X.parSub));
    return box;
  }

  /* =================================================================================
   * Разбор клетки
   * ================================================================================= */
  function inspector(p, o) {
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = coreOf();
    const el = H('section', { class: 'nn-insp', 'aria-live': 'polite', hidden: '', tabindex: '-1' });
    function render(id, n, phase, pick) {
      const M = id && Q().model(p, phase === 're' ? n + 1 : n);
      if (!id || !M.BY[id]) {
        el.hidden = true;
        el.replaceChildren();
        return;
      }
      const nn = M.t;
      const x = M.BY[id];
      const data = x.data || x.kind === 'input';
      const plan = new Map(G.plan(p, o.mode || 'guided', lang).map((s) => [s.key, s]));
      const known = knownFn(p, o.mode, lang);
      const again = () => render(id, n, phase, pick);
      const sym = { p, t: nn, lang, K: G.KIT, isOpen: known, reveal: o.reveal ? (keys) => { o.reveal(keys); again(); } : null, stepTitle: (k) => (plan.get(k) || {}).title || k, ask: o.ask };
      const keys = [[id + '@' + (data ? 0 : nn), X.val]];
      if (phase === 'bw' && id !== 'L') keys.push(['g.' + x.al + '@' + nn, X.grad]);
      if (phase === 'up' && x.kind === 'param') keys.push(['g.' + id + '@' + nn, X.grad], [id + '@' + (nn + 1), X.upd]);
      const infos = keys.map(([k, h]) => [Q().info(p, k, lang, G.KIT), h]).filter(([D]) => D);
      const D0 = infos[0][0];
      const lastD = phase === 'bw' && infos[1] ? infos[1][0] : D0;
      const close = MC.ui.button('', { small: true, icon: 'close', title: X.close });
      close.classList.add('nn-insp-x');
      close.setAttribute('aria-label', X.close);
      close.addEventListener('click', () => pick(null));
      const title = MC.nnSym.renderInto(H('h4', { class: 'nn-insp-title' }), lastD.name + (known(lastD.step) ? ' = ' + lastD.value : ''), false, sym);
      const head = H('div', { class: 'nn-insp-h' }, H('div', { class: 'nn-insp-ht' }, H('span', { class: 'nn-insp-k' }, lastD.kind + ' · ' + X.iter + ' ' + X.iterN(nn)), title), close);
      const tools = H('div', { class: 'nn-insp-tools' });
      if (o.ask) {
        const b = MC.ui.button(X.ask, { small: true, icon: 'chat' });
        b.addEventListener('click', () => o.ask(X.askText(lastD.name)));
        tools.append(b);
      }
      if (MC.nnBase) tools.append(MC.nnBase.indexButton(lang, { ask: o.ask }));
      const body = H('div', { class: 'nn-insp-b' });
      infos.forEach(([D, h], k) => {
        const det = H('details', { class: 'nn-isec', open: '' }, H('summary', { class: 'nn-isec-h' }, infos.length > 1 ? h : D.kind));
        const inn = H('div', { class: 'nn-isec-b' });
        inn.append(MC.nnSym.rich('p', 'nn-item-txt', D.what, sym));
        const shut = !known(D.step);
        D.from.forEach((f, i) => {
          if (shut && i > 0) return;
          const e = MC.nnSym.tex(f, true, sym);
          inn.append(e);
          if (MC.nnBase) MC.nnBase.attach(e, { tex: f, c: i ? [] : D.concepts }, { lang, ask: o.ask, sym });
        });
        D.notes.forEach((t) => inn.append(MC.nnSym.rich('p', 'nn-item-txt', t, sym)));
        if (shut) {
          const ttl = (plan.get(D.step) || {}).title || D.step;
          const b = o.reveal && plan.has(D.step) ? MC.ui.button(X.show, { small: true, icon: 'eye', title: X.showWarn }) : null;
          if (b) b.addEventListener('click', () => { o.reveal([D.step]); again(); });
          inn.append(H('div', { class: 'nn-item-shut' }, MC.fig.rich(X.closed(ttl)), b));
        }
        // связанные клетки: щелчок выбирает их на рисунке
        const chips = (label, list) => {
          const uniq = [...new Set(list.map((q) => Q().parse(q)).filter((q) => !q.g && M.BY[q.id] && q.id !== id && (q.n === nn || M.BY[q.id].data || M.BY[q.id].kind === 'input')).map((q) => q.id))];
          if (!uniq.length) return null;
          return H('div', { class: 'nn-sym-sec' }, H('span', { class: 'tr-label' }, label), H('div', { class: 'nn-sym-chips' }, uniq.map((q) => {
            const b = H('button', { type: 'button', class: 'nn-sym-chip' });
            b.append(MC.nnSym.renderInto(H('span'), M.BY[q].tex, false, null));
            b.addEventListener('click', () => pick(q));
            return b;
          })));
        };
        if (k === 0) [chips(X.parts, D.parts), chips(X.used, D.used)].forEach((c) => c && inn.append(c));
        det.append(inn);
        body.append(det);
      });
      el.replaceChildren(head, tools, H('p', { class: 'nn-sym-hint' }, (MC.nnSym.TXT[lang] || MC.nnSym.TXT.ru).hint), body);
      el.hidden = false;
    }
    return { el, render };
  }

  /* =================================================================================
   * Рисунок карточки
   * ================================================================================= */
  function mount(host, p, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = coreOf();
    const el = H('div', { class: 'nn-fig cn-fig tf-fig' });
    host.replaceChildren(el);
    const fig = MC.fig.shell(el, { kicker: X.kicker, title: X.title });
    const U = () => Math.max(1, G.updatesOf(p));
    const pref = MC.storage.get('transformer-view', {}) || {};
    let phase = PHASES.includes(pref.phase) ? pref.phase : 'fw';
    let n = 0;
    let sel = null;
    let pos = null;
    let hl = null;
    let timer = null;
    const seg = H('div', { class: 'tr-seg nn-phase', role: 'radiogroup', 'aria-label': X.title }, PHASES.map((k) => {
      const b = H('button', { type: 'button', role: 'radio', 'data-ph': k, 'aria-checked': String(k === phase) }, X.phase[k]);
      b.addEventListener('click', () => { phase = k; hl = null; stop(); MC.storage.set('transformer-view', { phase }); draw(); });
      return b;
    }));
    const iterBox = H('div', { class: 'tr-seg nn-iter', role: 'radiogroup', 'aria-label': X.iter });
    const wrap = H('div', { class: 'nn-net-wrap tf-net-wrap' });
    const insp = inspector(p, o);
    const btn = (icon, title, on) => {
      const b = MC.ui.button('', { small: true, icon, title });
      b.setAttribute('aria-label', title);
      b.addEventListener('click', on);
      return b;
    };
    const list = () => stagesOf(Q().model(p, n), phase);
    const at = () => (hl ? list().findIndex((q) => q.stage === hl.stage && (q.h == null || hl.h == null || q.h === hl.h)) : -1);
    /** Проход по этапам блока: прямой — от входа, обратный — от ответа. */
    function walk(dd) {
      if (phase === 'up') phase = 'fw';
      const l = list();
      const i = at();
      hl = l[i < 0 ? (dd > 0 ? 0 : l.length - 1) : (i + dd + l.length) % l.length];
      sel = null;
      draw();
    }
    const last = () => at() === list().length - 1;
    function face(b, icon, title) {
      b.replaceChildren(MC.ui.icon(icon));
      b.setAttribute('aria-label', title);
      b.title = title;
    }
    function stop() {
      if (timer) root.clearInterval(timer);
      timer = null;
      face(playB, 'play', X.start);
    }
    const prevB = btn('back', X.prev, () => { stop(); walk(-1); });
    const nextB = btn('arrow', X.next, () => { stop(); walk(1); });
    const playB = btn('play', X.start, () => {
      if (timer) return stop();
      if (last()) hl = null;
      walk(1);
      if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
      timer = root.setInterval(() => (!el.isConnected || last() ? stop() : walk(1)), 2600);
      face(playB, 'pause', X.pause);
      return undefined;
    });
    const hint = H('p', { class: 'tf-stage-h', 'aria-live': 'polite' });
    const bar = H('div', { class: 'cn-win', role: 'toolbar', 'aria-label': X.play }, H('span', { class: 'tr-label' }, X.play), prevB, playB, nextB);
    fig.plot.append(wrap);
    fig.controls.append(H('div', { class: 'nn-fig-ctl' }, seg, iterBox), bar, hint);
    el.append(insp.el);
    insp.el.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') choose(null); });
    function choose(id) {
      stop();
      sel = id === sel ? null : id;
      hl = null;
      draw();
    }
    function draw() {
      n = Math.min(n, U() - 1);
      seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.ph === phase)));
      iterBox.hidden = U() < 2;
      iterBox.replaceChildren(...J(U()).map((k) => {
        const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(k - 1 === n) }, X.iterN(k - 1));
        b.addEventListener('click', () => { n = k - 1; draw(); });
        return b;
      }));
      const ae = root.document.activeElement;
      const attr = (a) => (ae && ae.getAttribute && wrap.contains(ae) ? ae.getAttribute(a) : null);
      const [f1, f2] = [attr('data-cid'), attr('data-pos')];
      wrap.replaceChildren(netSvg(p, n, phase, { lang, known: knownFn(p, o.mode, lang), sel, pos, hl, onSelect: choose, onPos: (t) => { pos = pos === t ? null : t; draw(); } }));
      const f = f1 ? wrap.querySelector('[data-cid="' + f1 + '"]') : f2 ? wrap.querySelector('[data-pos="' + f2 + '"]') : null;
      if (f) f.focus({ preventScroll: true });
      fig.note.replaceChildren(MC.fig.rich(X.phaseHint[phase] + ' ' + X.unknown + ' ' + X.pickHint));
      bar.hidden = phase === 'up';
      hint.hidden = !hl || !X.stage[hl.stage] || phase === 'up';
      if (!hint.hidden) hint.replaceChildren(MC.fig.rich(X.stage[hl.stage]));
      insp.render(sel, n, phase, choose);
    }
    draw();
    return {
      update(key) {
        const q = phaseOfKey(key, U());
        if (q) {
          phase = q.phase;
          n = Math.min(q.t, U() - 1);
          hl = { stage: q.stage, h: q.h };
        }
        draw();
      },
      select(id) { sel = id; draw(); },
      destroy() { stop(); },
    };
  }

  MC.transformerViews = { mount, netSvg, inspector, knownFn, phaseOfKey, stagesOf, related, valueOf, PHASES, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
