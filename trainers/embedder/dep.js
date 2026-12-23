/* =====================================================================================
 * Тренажёр «Embedder»: «Что если» (MC.embDep) — блок карточки задачи.
 *
 *   knobs(p) → [{id, tex, group, get(spec), set(spec, v), min, max, step, int}] — числа условия, которые можно менять;
 *   outcome(p, spec) → {list: [{id, tex | label, v}], main, M} или {error} — итоги задачи с такими данными (чистая);
 *   curve(p, knob, spec, n) → [[x, y]] — главный итог как функция одного числа: потери, потери после шага (для η), произведение
 *     позиций, сходство с первым текстом.
 *   insight(p, knob, base, spec, lang) → [строки] — вывод из посчитанных чисел: прогноз по производной и факт, холостые строки.
 * Итоги — это ответы задачи, поэтому блок открывается, когда все шаги решены или показаны.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const EM = MC.emb;
  const { ix, split } = MC.embTexts;
  const H = (...a) => MC.h(...a);
  const SV = (t, a, x) => { const e = MC.svg(t, a); if (x != null) e.textContent = x; return e; };
  const LG = ['ru', 'en', 'uz'];
  const G = () => MC.embedderTrainer._pure;
  const TXT = split({
    title: ['Что если', 'What if', 'Agar… bo‘lsa'], sub: ['измените одно число и сравните итоги', 'change one number and compare the results', 'bitta sonni o‘zgartirib, natijalarni solishtiring'],
    hint: ['Выберите число условия и двигайте ползунок. Всё остальное пересчитывается сразу.', 'Choose a number of the statement and move the slider. Everything else is recomputed at once.', 'Shartdagi sonni tanlang va surgichni suring. Qolgan hammasi darhol qayta hisoblanadi.'],
    closed: ['Блок сравнивает итоги, то есть ответы задачи. Он откроется, когда вы решите все шаги.', 'This block compares results, that is, the answers of the problem. It opens when you have solved all the steps.', 'Bu blok natijalarni, ya’ni masala javoblarini solishtiradi. U barcha qadamlarni yechganingizda ochiladi.'],
    show: ['Открыть сейчас', 'Open now', 'Hozir ochish'], warn: ['Нерешённые шаги будут показаны (минус звезда).', 'Unsolved steps will be shown (minus a star).', 'Yechilmagan qadamlar ko‘rsatiladi (minus yulduz).'],
    was: ['Было', 'Before', 'Oldin'], now: ['Стало', 'After', 'Keyin'], what: ['Величина', 'Quantity', 'Kattalik'], reset: ['Вернуть данные задачи', 'Restore the problem data', 'Masala ma’lumotlarini qaytarish'],
    same: ['Итоги не изменились.', 'The results have not changed.', 'Natijalar o‘zgarmadi.'], diff: [(n, m) => 'Изменилось итогов: ' + n + ' из ' + m + '.', (n, m) => 'Results changed: ' + n + ' of ' + m + '.', (n, m) => 'O‘zgargan natijalar: ' + m + ' tadan ' + n + ' ta.'],
    bad: ['С таким числом счёт не получается.', 'The computation fails with this number.', 'Bunday son bilan hisoblab bo‘lmaydi.'], start: ['Сдвиньте ползунок — здесь появится вывод.', 'Move the slider and a conclusion will appear here.', 'Surgichni suring — bu yerda xulosa paydo bo‘ladi.'],
    value: ['Значение', 'Value', 'Qiymat'], window: ['Окно', 'Window', 'Oyna'], words: ['Сравнить слова', 'Compare the words', 'So‘zlarni solishtirish'], best: ['Ближайший текст', 'The closest text', 'Eng yaqin matn'], params: ['Параметры и данные', 'Parameters and data', 'Parametrlar va ma’lumotlar'], hyper: ['Настройки', 'Settings', 'Sozlamalar'],
    curveL: [(x) => 'Потери $L$ при разных ' + x + '. Прямая — прогноз по производной в исходной точке.', (x) => 'The loss $L$ for different ' + x + '. The line is the forecast by the derivative at the original point.', (x) => 'Turli ' + x + ' uchun $L$ yo‘qotish. To‘g‘ri chiziq — boshlang‘ich nuqtadagi hosila bo‘yicha bashorat.'],
    curveE: ['Потери после одного шага при разных $\\eta$. Пунктир — потери до шага.', 'The loss after one step for different $\\eta$. The dashed line is the loss before the step.', 'Turli $\\eta$ uchun bir qadamdan keyingi yo‘qotish. Punktir — qadamdan oldingi yo‘qotish.'],
    curveG: ['Как от этого числа зависит произведение.', 'How the product depends on this number.', 'Ko‘paytma bu songa qanday bog‘liq.'], curveS: ['Как от этого числа зависит сходство запроса с первым текстом.', 'How the similarity of the query and the first text depends on this number.', 'So‘rovning birinchi matnga o‘xshashligi bu songa qanday bog‘liq.'],
    alt: ['График зависимости', 'The dependence graph', 'Bog‘liqlik grafigi'],
    idle: ['Эта строка таблицы в примере не участвует: её градиент ноль, и потери от неё не зависят. Так обучение одного текста трогает лишь строки его слов.', 'This row of the table takes no part in the example: its gradient is zero and the loss does not depend on it. That is why training on one text touches only the rows of its words.', 'Jadvalning bu satri misolda qatnashmaydi: gradiyenti nol, yo‘qotish unga bog‘liq emas. Shuning uchun bitta matnda o‘qitish faqat shu matn so‘zlari satrlariga tegadi.'],
    idleS: ['Этого слова нет ни в одном тексте, поэтому сходства не изменились.', 'This word is in none of the texts, so the similarities have not changed.', 'Bu so‘z hech bir matnda yo‘q, shuning uchun o‘xshashliklar o‘zgarmadi.'],
    cut: ['Эта координата отброшена при укорачивании вектора, поэтому сходства прежние.', 'This coordinate is dropped when the vector is shortened, so the similarities are the same.', 'Bu koordinata vektor qisqartirilganda tashlab yuborilgan, shuning uchun o‘xshashliklar o‘zgarmadi.'],
    lin: [(d, g, f, r) => 'Число изменилось на $' + d + '$, производная здесь $' + g + '$. Прогноз: потери изменятся на $' + f + '$, на деле — на $' + r + '$.', (d, g, f, r) => 'The number changed by $' + d + '$, the derivative here is $' + g + '$. The forecast is that the loss changes by $' + f + '$, in fact it changed by $' + r + '$.', (d, g, f, r) => 'Son $' + d + '$ ga o‘zgardi, bu yerda hosila $' + g + '$. Bashorat: yo‘qotish $' + f + '$ ga o‘zgaradi, amalda — $' + r + '$ ga.'],
    linOk: ['Прогноз близок: сдвиг мал, и кривая почти совпадает с касательной.', 'The forecast is close: the change is small and the curve almost coincides with the tangent.', 'Bashorat yaqin: siljish kichik, egri chiziq urinma bilan deyarli ustma-ust.'],
    linBad: ['Прогноз заметно отличается: на таком расстоянии кривая уже отошла от касательной. Поэтому шаг обучения делают небольшим.', 'The forecast is noticeably off: at this distance the curve has left the tangent. That is why the learning step is kept small.', 'Bashorat sezilarli farq qiladi: bunday masofada egri chiziq urinmadan uzoqlashgan. Shuning uchun o‘qitish qadami kichik olinadi.'],
    etaGood: ['Потери до шага от $\\eta$ не зависят. После шага они ниже: шаг удачный.', 'The loss before the step does not depend on $\\eta$. After the step it is lower: a good step.', 'Qadamgacha yo‘qotish $\\eta$ ga bog‘liq emas. Qadamdan keyin u pastroq: qadam muvaffaqiyatli.'],
    etaBad: ['После такого шага потери выросли: он перескочил через низкое место.', 'After such a step the loss has grown: it jumped over the low place.', 'Bunday qadamdan keyin yo‘qotish oshdi: u past joydan sakrab o‘tdi.'],
    same: ['Ответ не изменился: это число на него сейчас не влияет.', 'The answer did not change: this number does not affect it now.', 'Javob o‘zgarmadi: bu son hozir unga ta’sir qilmaydi.'],
    sameMax: ['Ответ не изменился: наибольшим в своём столбце осталось другое число.', 'The answer did not change: another number is still the largest in its column.', 'Javob o‘zgarmadi: o‘z ustunida boshqa son eng kattasi bo‘lib qoldi.'],
    cntUp: [(k, f) => `Пара встречается чаще: цель $\\ln X$ растёт до $${k}$, вес пары — $${f}$.`, (k, f) => `The pair occurs more often: the target $\\ln X$ rises to $${k}$, the weight of the pair is $${f}$.`, (k, f) => `Juftlik ko‘proq uchraydi: maqsad $\\ln X$ $${k}$ gacha o‘sadi, juftlik vazni — $${f}$.`],
    cntDn: [(k, f) => `Пара встречается реже: цель $\\ln X$ опускается до $${k}$, вес пары — $${f}$.`, (k, f) => `The pair occurs less often: the target $\\ln X$ falls to $${k}$, the weight of the pair is $${f}$.`, (k, f) => `Juftlik kamroq uchraydi: maqsad $\\ln X$ $${k}$ gacha tushadi, juftlik vazni — $${f}$.`],
    cntCap: ['Порог $x_{\\max}$ достигнут: вес больше единицы не бывает, меняется только цель.', 'The threshold $x_{\\max}$ is reached: the weight never exceeds one, only the target changes.', 'Chegara $x_{\\max}$ ga yetildi: vazn birdan oshmaydi, faqat maqsad o‘zgaradi.'],
    tauLo: ['Температура меньше — разница сходств сильнее, вероятности резче.', 'A lower temperature makes the differences stronger and the probabilities sharper.', 'Harorat pastroq — o‘xshashliklar farqi kuchliroq, ehtimolliklar keskinroq.'], tauHi: ['Температура больше — вероятности ровнее, модель меньше различает пары.', 'A higher temperature makes the probabilities more even: the model tells the pairs apart less.', 'Harorat balandroq — ehtimolliklar tekisroq, model juftlarni kamroq ajratadi.'],
    shSame: ['Сдвиг между позициями прежний, поэтому и произведение прежнее, хотя сами места другие.', 'The shift between the positions is the same, so the product is the same although the places are different.', 'Pozitsiyalar orasidagi siljish o‘zgarmadi, shuning uchun o‘rinlar boshqa bo‘lsa ham, ko‘paytma o‘sha-o‘sha.'],
    shNew: [(d) => 'Сдвиг стал $' + d + '$ — изменилось и произведение. Чтобы оно вернулось, сдвиньте второе место так же.', (d) => 'The shift is now $' + d + '$, so the product changed too. To bring it back, move the other place in the same way.', (d) => 'Siljish $' + d + '$ bo‘ldi — ko‘paytma ham o‘zgardi. Uni qaytarish uchun ikkinchi o‘rinni ham shuncha suring.'],
    eNo: ['Эмбеддинг слова не входит в произведение двух позиций: поменялась только сумма $x$.', 'The word embedding is not in the product of two positions: only the sum $x$ changed.', 'So‘z embeddingi ikki pozitsiya ko‘paytmasiga kirmaydi: faqat $x$ yig‘indi o‘zgardi.'],
    baseD2: ['При $d = 2$ частота одна и равна 1, поэтому основание ни на что не влияет.', 'With $d = 2$ there is one frequency and it equals 1, so the base affects nothing.', '$d = 2$ da chastota bitta va u 1 ga teng, shuning uchun asos hech narsaga ta’sir qilmaydi.'],
    bestCh: [(a, b) => 'Ближайшим стал другой текст: был ' + a + ', теперь ' + b + '.', (a, b) => 'Another text is the closest now: it was ' + a + ', now it is ' + b + '.', (a, b) => 'Endi boshqa matn eng yaqin: avval ' + a + ', hozir ' + b + '.'], bestSame: ['Сходства изменились, но порядок текстов тот же: ближайший не сменился.', 'The similarities changed but the closest text is the same.', 'O‘xshashliklar o‘zgardi, lekin eng yaqin matn o‘sha-o‘sha.'],
    cooc: [(m, c, c0) => 'С окном ' + m + ' косинус ' + c + (c0 == null ? '' : ', в задаче — ' + c0) + '.', (m, c, c0) => 'With the window ' + m + ' the cosine is ' + c + (c0 == null ? '' : ', in the problem it is ' + c0) + '.', (m, c, c0) => m + ' li oynada kosinus ' + c + (c0 == null ? '' : ', masalada — ' + c0) + '.'],
    coocNo: ['У этих слов нет общих соседей с положительным PMI, поэтому косинус — ноль.', 'These words share no neighbours with a positive PMI, so the cosine is zero.', 'Bu so‘zlarning PMI musbat bo‘lgan umumiy qo‘shnilari yo‘q, shuning uchun kosinus nol.'],
    all: ['Косинус каждого слова с каждым', 'The cosine of every word with every other', 'Har bir so‘zning har biri bilan kosinusi'], noVec: ['У слова нет ни одного соседа с положительным PMI: его строка нулевая, и косинус не определён.', 'The word has no neighbour with a positive PMI: its row is zero and the cosine is undefined.', 'So‘zning PMI musbat bo‘lgan qo‘shnisi yo‘q: satri nol, kosinus aniqlanmagan.'],
  });
  const TX = (lang) => TXT[LG[ix(lang)]];
  const R = String.raw;
  const copy = (p, s) => ({ kind: p.kind, id: 'what-if', [p.kind]: s });
  const spec = (p) => EM.clone(p[p.kind]);
  /** Число, по которому можно двигаться: ±span вокруг исходного. */
  const near = (v, span, step) => ({ min: +(Math.floor((v - span) / step) * step).toFixed(6), max: +(Math.ceil((v + span) / step) * step).toFixed(6), step });

  function knobs(p) {
    if (p.kind === 'cooc') return [];
    const M = EM.modelOf(p, 0);
    const s = p[p.kind];
    const out = [];
    const hyp = (id, tex, get, set, o) => out.push(Object.assign({ id, tex, group: 'hyper', get, set }, o));
    if (EM.trainable(p.kind)) {
      hyp('eta', R`\eta`, (q) => q.eta, (q, v) => { q.eta = v; }, { min: 0, max: +(Math.max(s.eta * 5, 0.2)).toFixed(3), step: s.eta < 0.2 ? 0.005 : 0.05 });
      if (p.kind === 'contrast') hyp('tau', R`\tau`, (q) => q.tau, (q, v) => { q.tau = v; }, { min: 0.05, max: 3, step: 0.05 });
      if (p.kind === 'glove') s.X.forEach((x, i) => hyp('X' + (i + 1), 'X_{' + (i + 1) + '}', (q) => q.X[i], (q, v) => { q.X[i] = v; }, { min: 1, max: Math.round(Math.max(x, s.xmax) * 1.5), step: 1 }));
      M.nodes.filter((x) => x.kind === 'param').forEach((x) => out.push(Object.assign({ id: x.id, tex: M.X(x.id), group: 'data', idle: !!x.idle, get: (q) => EM.slot(p.kind, q, x.id).get(), set: (q, v) => EM.slot(p.kind, q, x.id).set(v) }, near(x.v == null ? M.g[x.id] : x.v, 2, 0.05))));
      return out;
    }
    if (p.kind === 'pos') {
      ['m', 'n'].forEach((c, i) => hyp(c, c, (q) => q.pos[i], (q, v) => { q.pos[i] = v; }, { min: 0, max: 24, step: 1, int: true }));
      hyp('base', 'B', (q) => q.base, (q, v) => { q.base = v; }, { min: 2, max: 200, step: 1, int: true });
      (s.mode === 'sin' ? ['e'] : ['q', 'k']).forEach((c) => s[c].forEach((v, i) => out.push(Object.assign({ id: c + (i + 1), tex: c + '_{' + (i + 1) + '}', group: 'data', get: (q) => q[c][i], set: (q, z) => { q[c][i] = z; } }, near(v, 2, 0.05)))));
      return out;
    }
    s.E.forEach((row, r) => row.forEach((v, i) => out.push(Object.assign({ id: 'E' + (r + 1) + '_' + (i + 1), tex: 'E_{' + (r + 1) + ',' + (i + 1) + '}', group: 'data', idle: !s.texts.flat().includes(r + 1), cut: !!s.cut && i >= s.cut, get: (q) => q.E[r][i], set: (q, z) => { q.E[r][i] = z; } }, near(v, 2, 0.05)))));
    return out;
  }

  function outcome(p, s) {
    const q = copy(p, EM.clone(s));
    let it;
    try { it = EM.runOf(q, EM.trainable(p.kind) ? 1 : 0); } catch (e) { return { error: true }; }
    const M = it[0];
    const list = [];
    const put = (id, tex, v) => list.push({ id, tex, v });
    if (EM.trainable(p.kind)) {
      const ids = p.kind === 'contrast' ? EM.J(s.a.length).map((i) => 'p' + i + '_' + i).concat(s.sym ? EM.J(s.a.length).map((i) => 'q' + i + '_' + i) : []) : M.outs;
      ids.forEach((id) => put(id, M.X(id), M.g[id]));
      put('L', 'L', M.g.L);
      put('L1', 'L^{(1)}', it[1].g.L);
    } else if (p.kind === 'pos') put('gs', 'G(n - m)', M.g.gs);
    else if (p.kind === 'sent') EM.J(s.texts.length - 1).forEach((t) => put(M.sc(t + 1), M.X(M.sc(t + 1)), M.g[M.sc(t + 1)]));
    else { ['ra', 'rb', 'dt', 'c'].forEach((id) => put(id, M.X(id), M.g[id])); }
    let best = null;
    if (p.kind === 'sent') best = EM.J(s.texts.length - 1).reduce((a, t) => (M.g[M.sc(t + 1)] > M.g[M.sc(a + 1)] ? t : a), 1);
    if (list.some((r) => !Number.isFinite(r.v))) return { error: true };
    return { list, best, M, main: p.kind === 'pos' ? M.g.gs : p.kind === 'sent' ? M.g[M.sc(2)] : EM.trainable(p.kind) ? M.g.L : M.g.c };
  }
  const val = (o, id) => o.list.find((r) => r.id === id).v;
  function curve(p, k, s, n = 60) {
    const q = EM.clone(s);
    const out = [];
    const m = k.int ? Math.min(n, k.max - k.min) : n;
    for (let i = 0; i <= m; i++) {
      const x = k.min + ((k.max - k.min) * i) / m;
      k.set(q, k.int ? Math.round(x) : x);
      const o = outcome(p, q);
      out.push([k.int ? Math.round(x) : x, o.error ? NaN : k.id === 'eta' ? val(o, 'L1') : o.main]);
    }
    return out;
  }
  function insight(p, k, base, s, lang) {
    const X = TX(lang);
    const K = G().KIT;
    const nt = (v) => K.ntex(v, lang, 3);
    const o = outcome(p, s);
    if (o.error) return [X.bad];
    const s0 = p[p.kind];
    const d = k.get(s) - k.get(s0);
    if (Math.abs(d) < 1e-12) return [X.start];
    if (k.idle) return [p.kind === 'sent' ? X.idleS : X.idle];
    if (k.cut) return [X.cut];
    if (o.list.every((r) => Math.abs(r.v - val(base, r.id)) < 1e-12) && p.kind !== 'pos') return [s.pool === 'max' ? X.sameMax : X.same];
    if (p.kind === 'sent') return [o.best !== base.best ? X.bestCh(base.best, o.best) : X.bestSame];
    if (p.kind === 'pos') {
      const [a, b] = [s0, s].map((q) => q.pos[1] - q.pos[0]);
      if (k.id[0] === 'e' && s.mode === 'sin') return [X.eNo];
      if (k.id === 'base' && s.d === 2) return [X.baseD2];
      if (k.id === 'm' || k.id === 'n') return [a === b ? X.shSame : X.shNew(nt(b))];
      return [];
    }
    if (k.id === 'eta') return [val(o, 'L1') <= o.main ? X.etaGood : X.etaBad];
    if (k.id === 'tau') return [d < 0 ? X.tauLo : X.tauHi];
    if (k.id[0] === 'X') { // частота пары GloVe: цель ln X и вес f(X)
      const g = o.M.g;
      const j = k.id.slice(1);
      return [(d > 0 ? X.cntUp : X.cntDn)(nt(g['k' + j]), nt(g['f' + j]))].concat(g['f' + j] === 1 ? [X.cntCap] : []);
    }
    // прогноз — от той же точки с прежним значением этого числа: остальные числа могли измениться раньше
    const q0 = EM.clone(s);
    k.set(q0, k.get(s0));
    const from = outcome(p, q0);
    if (from.error) return [];
    const g = from.M.bar[k.id];
    const f = g * d;
    const r = o.main - from.main;
    return [X.lin(nt(d), nt(g), nt(f), nt(r)), Math.abs(f - r) <= 0.15 * Math.max(Math.abs(r), Math.abs(f), 1e-6) ? X.linOk : X.linBad];
  }

  /** Косинусы строк PPMI всех слов текста (для соседств): матрица V×V, NaN — у нулевой строки. */
  function coocAll(s) {
    const C = EM.coocOf(s);
    const P = C.N.map((row, i) => row.map((n, j) => (n ? Math.max(0, Math.log((n * C.D) / (C.sum[i] * C.sum[j]))) : 0)));
    const L = P.map((r) => Math.hypot(...r));
    return { vocab: C.vocab, cos: P.map((a, i) => P.map((b, j) => (L[i] && L[j] ? a.reduce((z, x, k) => z + x * b[k], 0) / (L[i] * L[j]) : NaN))) };
  }

  function plot(p, k, s0, s, base, lang, width) {
    const X = TX(lang);
    const nf = (v, d) => MC.embViews.nf(v, lang, d);
    const pts = curve(p, k, s).filter((q) => Number.isFinite(q[1]));
    const W = Math.max(270, Math.min(560, width || 480));
    const Hh = 210;
    const now = outcome(p, s);
    const yNow = now.error ? null : k.id === 'eta' ? val(now, 'L1') : now.main;
    let lo = Math.min(...pts.map((q) => q[1]));
    let hi = Math.max(...pts.map((q) => q[1]));
    if (k.id === 'eta') { lo = Math.min(lo, base.main); hi = Math.max(hi, base.main); }
    if (hi - lo < 1e-6) { lo -= 0.5; hi += 0.5; }
    const pad = (hi - lo) * 0.1;
    const sx = (x) => 52 + ((x - k.min) / (k.max - k.min)) * (W - 66);
    const sy = (y) => 12 + ((hi + pad - y) / (hi - lo + 2 * pad)) * (Hh - 44);
    const svg = MC.svg('svg', { viewBox: '0 0 ' + W + ' ' + Hh, width: W, height: Hh, class: 'em-plane', role: 'img', 'aria-label': X.alt });
    [lo, (lo + hi) / 2, hi].forEach((y) => svg.append(SV('line', { x1: 52, x2: W - 14, y1: sy(y), y2: sy(y), class: 'gl' }), SV('text', { x: 47, y: sy(y) + 4, class: 'tk', 'text-anchor': 'end' }, nf(y, 2))));
    [k.min, (k.min + k.max) / 2, k.max].forEach((x, i) => svg.append(SV('text', { x: sx(x), y: Hh - 14, class: 'tk', 'text-anchor': ['start', 'middle', 'end'][i] }, nf(x, 3))));
    const clip = SV('clipPath', { id: 'em-dep-c' });
    clip.append(SV('rect', { x: 52, y: 8, width: W - 66, height: Hh - 36 }));
    svg.append(clip);
    if (k.id === 'eta') svg.append(SV('line', { x1: 52, x2: W - 14, y1: sy(now.error ? base.main : now.main), y2: sy(now.error ? base.main : now.main), class: 'dsh' }));
    else if (EM.trainable(p.kind) && k.group === 'data') {
      // касательная — в исходной точке той же кривой (остальные числа — как сейчас)
      const q = EM.clone(s);
      k.set(q, k.get(s0));
      const o = outcome(p, q);
      if (!o.error) { const g = o.M.bar[k.id] || 0; const f = (x) => sy(o.main + g * (x - k.get(s0))); svg.append(SV('line', { x1: sx(k.min), x2: sx(k.max), y1: f(k.min), y2: f(k.max), class: 'tan', 'clip-path': 'url(#em-dep-c)' }), SV('circle', { cx: sx(k.get(s0)), cy: sy(o.main), r: 4, class: 'was' })); }
    }
    svg.append(SV('path', { d: 'M' + pts.map((q) => sx(q[0]).toFixed(1) + ' ' + sy(q[1]).toFixed(1)).join('L'), class: 'curve' }));
    if (yNow != null) svg.append(SV('circle', { cx: sx(Math.max(k.min, Math.min(k.max, k.get(s)))), cy: sy(Math.max(lo - pad, Math.min(hi + pad, yNow))), r: 5.5, class: 'me' }));
    return svg;
  }

  function mount(p, o = {}) {
    if (!EM.KINDS.includes(p.kind) || o.exam || !root.document) return null;
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const V = MC.embViews;
    const known = V.knownFn(p);
    const pref = Object.assign({ open: false }, MC.storage.get('em-dep', {}) || {});
    const el = H('details', { class: 'nn-sheet tk-dep em-dep' });
    if (pref.open) el.open = true;
    const box = H('div', { class: 'nn-sheet-in' });
    el.append(H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, X.title), H('span', { class: 'tr-note-small' }, ' — ' + X.sub)), box);
    el.addEventListener('toggle', () => { MC.storage.set('em-dep', { open: el.open }); if (el.open) render(); });
    const KN = knobs(p);
    const ui = { s: spec(p), k: null };
    const M0 = EM.modelOf(p, 0);
    ui.k = KN.find((k) => k.id === (M0.defBot || (p.kind === 'pos' ? 'n' : 'E1_1'))) || KN.find((k) => k.group === 'data') || KN[0];
    if (p.kind === 'sent') ui.k = KN.find((k) => k.id === 'E' + p.sent.texts[1].find((r) => r > 0) + '_1') || ui.k;
    let base = null;
    const res = H('div', { class: 'em-dep-res', 'aria-live': 'polite' });
    const rich = (cls, t) => { const e = MC.fig.rich(t); return H('p', { class: cls || null }, e); };
    const table = (now) => {
      const eq = (a, b) => +a.toPrecision(9) === +b.toPrecision(9) || Math.abs(a - b) < 1e-12;
      const rows = now.list.map((r) => ({ r, b: base.list.find((q) => q.id === r.id), ch: !eq(r.v, base.list.find((q) => q.id === r.id).v) }));
      const n = rows.filter((r) => r.ch).length + (now.best !== base.best ? 1 : 0);
      const total = rows.length + (base.best == null ? 0 : 1);
      return [H('p', { class: n ? 'tk-diff' : 'tk-fine' }, n ? X.diff(n, total) : X.same), H('div', { class: 'tk-scroll' }, H('table', { class: 'tk-tab wide' }, H('thead', {}, H('tr', {}, [X.what, X.was, X.now].map((t) => H('th', {}, t)))),
        H('tbody', {}, rows.map(({ r, b, ch }) => H('tr', { class: ch ? 'hot' : '' }, H('td', {}, MC.math.tex(r.tex, false)), H('td', {}, V.nf(b.v, lang, 4)), H('td', {}, V.nf(r.v, lang, 4)))), base.best == null ? null : H('tr', { class: now.best !== base.best ? 'hot' : '' }, H('td', {}, X.best), H('td', {}, String(base.best)), H('td', {}, String(now.best))))))];
    };
    function result() {
      const now = outcome(p, ui.s);
      if (now.error) return res.replaceChildren(H('p', { class: 'tr-msg bad' }, X.bad));
      if (p.kind === 'cooc') return coocRes(now);
      const cap = ui.k.id === 'eta' ? X.curveE : EM.trainable(p.kind) ? X.curveL('$' + ui.k.tex + '$') : p.kind === 'pos' ? X.curveG : X.curveS;
      return res.replaceChildren(H('div', { class: 'em-dep-g' }, H('div', {}, plot(p, ui.k, p[p.kind], ui.s, base, lang, Math.min(520, box.clientWidth - 8)), rich('tr-note-small', cap)), H('div', {}, table(now), ...insight(p, ui.k, base, ui.s, lang).map((t) => rich('em-ins', t)))));
    }
    function coocRes(now) {
      const A = coocAll(ui.s);
      const c = val(now, 'c');
      const same = ui.s.a === p.cooc.a && ui.s.b === p.cooc.b;
      return res.replaceChildren(H('p', { class: 'em-ins' }, c < 1e-12 ? X.coocNo : X.cooc(ui.s.m, V.nf(c, lang, 3), same && ui.s.m !== p.cooc.m ? V.nf(val(base, 'c'), lang, 3) : null)),
        H('p', { class: 'em-bt' }, H('b', {}, X.all)), H('div', { class: 'tk-scroll' }, H('table', { class: 'em-t em-cm' }, H('thead', {}, H('tr', {}, H('th', {}), A.vocab.map((w) => H('th', {}, w)))), H('tbody', {}, A.vocab.map((w, i) => H('tr', {}, H('th', {}, w), A.cos[i].map((v, j) => {
          const on = (w === ui.s.a && A.vocab[j] === ui.s.b) || (w === ui.s.b && A.vocab[j] === ui.s.a);
          return H('td', { class: (on ? 'hot ' : '') + 'pos', style: '--a:' + (Number.isFinite(v) ? v : 0).toFixed(3), title: Number.isFinite(v) ? null : X.noVec }, H('span', { class: 'em-n' }, Number.isFinite(v) ? V.nf(v, lang, 2) : '–'));
        })))))));
    }
    function chips(group) {
      return KN.filter((k) => k.group === group).map((k) => {
        const b = H('button', { type: 'button', class: 'tk-dq mini' + (k.idle || k.cut ? ' far' : '') + (Math.abs(k.get(ui.s) - k.get(p[p.kind])) > 1e-12 ? ' des near' : ''), 'data-k': k.id, 'aria-pressed': String(k === ui.k) }, MC.math.tex(k.tex, false));
        b.addEventListener('click', () => { ui.k = k; render(); const f = box.querySelector('[data-k="' + k.id + '"]'); if (f) f.focus({ preventScroll: true }); });
        return b;
      });
    }
    const segm = (label, list, cur, on) => H('div', { class: 'em-dep-row' }, H('span', { class: 'tr-label' }, label), H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': label }, list.map(([v, t]) => { const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(v === cur) }, t); b.addEventListener('click', () => { on(v); render(); }); return b; })));
    function render() {
      if (!el.open) return;
      const shut = V.keysOf(p).filter((k) => !known(k));
      if (shut.length) {
        const b = MC.ui.button(X.show, { small: true, icon: 'eye' });
        b.addEventListener('click', () => { if (o.reveal) o.reveal(shut); render(); });
        box.replaceChildren(H('div', { class: 'nn-wbw-shut' }, H('p', { class: 'wbw-kind' }, X.closed), o.reveal ? H('div', { class: 'nn-wbw-shut-b' }, b, H('span', { class: 'tr-note-small' }, X.warn)) : null));
        return;
      }
      base = base || outcome(p, p[p.kind]);
      const back = MC.ui.button(X.reset, { small: true, icon: 'reset' });
      back.addEventListener('click', () => { ui.s = spec(p); render(); });
      const kids = [];
      if (p.kind === 'cooc') {
        const voc = [...new Set(p.cooc.tokens)];
        const pick = (k) => { const e = H('select', { class: 'nn-select', 'aria-label': X.words }, voc.map((w) => H('option', { value: w, selected: w === ui.s[k] ? '' : null, disabled: w === ui.s[k === 'a' ? 'b' : 'a'] ? '' : null }, w))); e.addEventListener('change', () => { ui.s[k] = e.value; render(); }); return e; };
        kids.push(segm(X.window, EM.J(3).map((m) => [m, String(m)]), ui.s.m, (m) => { ui.s.m = m; }), H('div', { class: 'em-dep-row' }, H('span', { class: 'tr-label' }, X.words), pick('a'), pick('b')), H('p', {}, back), res);
      } else {
        const k = ui.k;
        const v = k.get(ui.s);
        const inp = H('input', { type: 'text', inputmode: 'decimal', class: 'nn-num', size: '7', value: V.nf(v, lang, 4).replace(/\s/g, ''), 'aria-label': X.value });
        const sl = MC.fig.slider({ label: '$' + k.tex + '$', min: k.min, max: k.max, step: k.step, value: Math.max(k.min, Math.min(k.max, v)), fmt: () => '', oninput: (x) => { k.set(ui.s, +(+x).toFixed(6)); inp.value = V.nf(k.get(ui.s), lang, 4).replace(/\s/g, ''); inp.classList.remove('bad'); result(); } });
        inp.addEventListener('input', () => { const x = Number(inp.value.trim().replace(',', '.').replace('−', '-')); const ok = inp.value.trim() !== '' && Number.isFinite(x) && x >= k.min && x <= k.max && (!k.int || Number.isInteger(x)); inp.classList.toggle('bad', !ok); if (ok) { k.set(ui.s, x); sl.set(x); result(); } });
        kids.push(H('p', { class: 'nn-sheet-hint tr-note-small' }, X.hint), H('div', { class: 'tk-dl em-dep-k' }, H('span', { class: 'tr-label' }, X.hyper), chips('hyper')), H('div', { class: 'tk-dl em-dep-k' }, H('span', { class: 'tr-label' }, X.params), chips('data')), H('div', { class: 'em-dep-row' }, sl.el, inp, back), res);
        if (!KN.some((q) => q.group === 'hyper')) kids.splice(1, 1);
      }
      box.replaceChildren(...kids);
      result();
    }
    if (el.open) root.setTimeout(() => { if (el.isConnected) render(); }, 0);
    let sig = '';
    return { el, update() { const st = G().stOf(p); const s = JSON.stringify([Object.keys(st.ok || {}), Object.keys(st.seen || {})]); if (s !== sig) { sig = s; render(); } }, destroy() {} };
  }
  MC.embDep = { mount, knobs, outcome, curve, insight, coocAll, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
