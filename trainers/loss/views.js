/* =====================================================================================
 * Тренажёр «Функции потерь»: рисунок к задаче (MC.lossViews).
 *
 *   netSvg(p, t, key, {lang, known, view, pair, onPick}) — состояние расчёта на шаге key (ключ шага ленты: ls_0, gw_0…).
 *       known(key) — решён ли шаг: числа нерешённых шагов — «?», касательная и шаг не рисуются.
 *   mount(host, p, {lang, mode, reveal, ask}) — рисунок с проходом по шагам; щелчок по числу открывает карточку (MC.nnSym).
 * Виды: «Кривая» — потери как функция одного параметра: касательная, сторона роста (оранжевая стрелка) и шаг (синяя);
 * «Числа» — таблицы по ходу расчёта; «Форма» — потери одного примера как функция ошибки или оценки z; «Данные» — точки
 * и прямая до и после шага; «Сигнал» — производные MSE и BCE; «Плоскость» — тройка векторов; «Распределения» — p и q.
 * Чистые функции: spec(p, n) — условие с параметрами итерации n, lossAt(spec, kind, id, v), sliceOf(p, n, id).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const LS = MC.loss;
  const H = (...a) => MC.h(...a);
  const SV = (...a) => MC.svg(...a);
  const G = () => MC.lossTrainer._pure;
  const { ix, split } = MC.lossTexts;
  const LG = ['ru', 'en', 'uz'];

  const TXT = split({
    kicker: ['Рисунок', 'Figure', 'Rasm'], title: ['Куда растут потери', 'Where the loss grows', 'Yo‘qotish qayerga o‘sadi'], step: ['Шаг задачи', 'Step of the problem', 'Masala qadami'],
    prev: ['Предыдущий шаг', 'Previous step', 'Oldingi qadam'], next: ['Следующий шаг', 'Next step', 'Keyingi qadam'], start: ['Показать все шаги', 'Show all steps', 'Barcha qadamlarni ko‘rsatish'], pause: ['Пауза', 'Pause', 'Pauza'], view: ['Вид', 'View', 'Ko‘rinish'],
    curve: ['Кривая', 'Curve', 'Egri chiziq'], main: ['Числа', 'Numbers', 'Sonlar'], shape: ['Форма', 'Shape', 'Shakl'], fit: ['Данные', 'Data', 'Ma’lumot'], signal: ['Сигнал', 'Signal', 'Signal'], plane: ['Плоскость', 'Plane', 'Tekislik'], bars: ['Распределения', 'Distributions', 'Taqsimotlar'],
    hint: ['Знак «?» — число нерешённого шага. Касательная и стрелки появляются, когда градиент найден. Нажмите на число в таблице, чтобы увидеть, откуда оно берётся.', 'The sign “?” is a number of an unsolved step. The tangent and the arrows appear once the gradient is found. Click a number in a table to see where it comes from.', '«?» belgisi — yechilmagan qadam soni. Urinma va strelkalar gradiyent topilgach paydo bo‘ladi. Jadvaldagi son qayerdan kelishini ko‘rish uchun uni bosing.'],
    legV: ['Цвет клетки — знак и величина числа в своей таблице:', 'The colour of a cell is the sign and size of the number within its table:', 'Katak rangi — sonning o‘z jadvalidagi ishorasi va kattaligi:'], neg: ['минус', 'minus', 'minus'], pos: ['плюс', 'plus', 'plyus'],
    phG: ['Градиенты: на сколько изменятся потери, если число чуть увеличить', 'Gradients: how the loss changes if the number grows a little', 'Gradiyentlar: son biroz oshsa, yo‘qotish qanchaga o‘zgaradi'], phU: ['Новые значения после шага', 'The new values after the step', 'Qadamdan keyingi yangi qiymatlar'],
    axes: ['Параметр', 'Parameter', 'Parametr'], idle: ['', '', ''],
    up: ['потери растут', 'the loss grows', 'yo‘qotish o‘sadi'], dn: ['шаг', 'step', 'qadam'], flat: ['наклона нет', 'no slope', 'qiyalik yo‘q'],
    altC: ['Потери в зависимости от параметра', 'The loss as a function of the parameter', 'Parametrga bog‘liq yo‘qotish'],
    capQ: [(w) => 'Потери при разных $' + w + '$, остальные числа — как в задаче. Наклон появится после шага с градиентом.', (w) => 'The loss for different $' + w + '$, the other numbers are as in the problem. The slope appears after the gradient step.', (w) => 'Turli $' + w + '$ dagi yo‘qotish, qolgan sonlar masaladagidek. Qiyalik gradiyent qadamidan keyin paydo bo‘ladi.'],
    capR: [(w, g) => 'Наклон $' + g + ' > 0$: если увеличить $' + w + '$, потери вырастут. Рост справа, шаг идёт влево, в «−».', (w, g) => 'The slope is $' + g + ' > 0$: if $' + w + '$ is increased, the loss goes up. It grows to the right, the step goes left, to “−”.', (w, g) => 'Qiyalik $' + g + ' > 0$: $' + w + '$ oshirilsa, yo‘qotish o‘sadi. O‘sish o‘ngda, qadam chapga, «−» tomonga.'],
    capL: [(w, g) => 'Наклон $' + g + ' < 0$: если увеличить $' + w + '$, потери упадут, а если уменьшить — вырастут. Рост слева, шаг идёт вправо, в «+».', (w, g) => 'The slope is $' + g + ' < 0$: if $' + w + '$ is increased, the loss goes down, if decreased, up. It grows to the left, the step goes right, to “+”.', (w, g) => 'Qiyalik $' + g + ' < 0$: $' + w + '$ oshirilsa, yo‘qotish kamayadi, kamaytirilsa — o‘sadi. O‘sish chapda, qadam o‘ngga, «+» tomonga.'],
    capN: [(w) => 'Потери при разных $' + w + '$ после последнего шага обучения. Градиент здесь уже не считают, поэтому наклона на рисунке нет.', (w) => 'The loss for different $' + w + '$ after the last training step. The gradient is not computed here any more, so there is no slope in the figure.', (w) => 'Oxirgi o‘qitish qadamidan keyin turli $' + w + '$ dagi yo‘qotish. Bu yerda gradiyent endi hisoblanmaydi, shuning uchun rasmda qiyalik yo‘q.'],
    capF: [(w) => 'Наклон по $' + w + '$ равен нулю: шаг этот параметр не сдвинет.', (w) => 'The slope along $' + w + '$ is zero: the step does not move this parameter.', (w) => '$' + w + '$ bo‘yicha qiyalik nol: qadam bu parametrni surmaydi.'],
    capS: [(a, b, la, lb) => 'Шаг: $' + a + ' \\to ' + b + '$. ' + 'Если сдвинуть только этот параметр, потери станут $' + lb + '$ вместо $' + la + '$.', (a, b, la, lb) => 'The step: $' + a + ' \\to ' + b + '$. If only this parameter is moved, the loss becomes $' + lb + '$ instead of $' + la + '$.', (a, b, la, lb) => 'Qadam: $' + a + ' \\to ' + b + '$. Faqat shu parametr surilsa, yo‘qotish $' + la + '$ o‘rniga $' + lb + '$ bo‘ladi.'],
    shE: ['ошибка e', 'the error e', 'e xato'], shZ: ['оценка z', 'the score z', 'z baho'], capE: ['Штраф одного примера при разной ошибке. Точки — примеры задачи.', 'The penalty of one example for different errors. The dots are the examples of the problem.', 'Turli xatoda bitta misol jarimasi. Nuqtalar — masala misollari.'], capZ: [(y) => 'Потери примера при разной оценке $z$, правильный класс — ' + y + '. Точка — где модель сейчас.', (y) => 'The loss of the example for different scores $z$, the right class is ' + y + '. The dot shows where the model is now.', (y) => 'Turli $z$ bahoda misol yo‘qotishi, to‘g‘ri sinf — ' + y + '. Nuqta — model hozir qayerda.'],
    capD: ['Точки — примеры, прямая — ответы модели, отрезки между ними — ошибки. После шага синяя прямая — новая.', 'The dots are the examples, the line is the answers of the model, the segments between them are the errors. After the step the blue line is the new one.', 'Nuqtalar — misollar, to‘g‘ri chiziq — model javoblari, orasidagi kesmalar — xatolar. Qadamdan keyin ko‘k chiziq — yangisi.'],
    capV: ['Потери при разных $z$: синяя — BCE, вторая — MSE. На краю, где модель уверенно ошибается, MSE почти плоская, а BCE растёт по прямой.', 'The loss for different $z$: blue is BCE, the other is MSE. At the edge where the model is confidently wrong MSE is almost flat, while BCE grows along a straight line.', 'Turli $z$ dagi yo‘qotish: ko‘k — BCE, ikkinchisi — MSE. Model ishonch bilan adashadigan chetda MSE deyarli yassi, BCE esa to‘g‘ri chiziq bo‘ylab o‘sadi.'],
    capG: ['Наклон по $z$: синяя — BCE, вторая — MSE. Знак у обоих один и тот же, разной бывает только сила сигнала.', 'The slope with respect to $z$: blue is BCE, the other is MSE. The sign of both is the same, only the strength of the signal differs.', '$z$ bo‘yicha qiyalik: ko‘k — BCE, ikkinchisi — MSE. Ikkalasining ishorasi bir xil, faqat signal kuchi farq qiladi.'],
    capB: ['Пары столбиков: $p$ — как бывает на самом деле, $q$ — как думает модель. Чем сильнее они расходятся, тем больше KL.', 'Pairs of bars: $p$ is how it really is, $q$ is what the model believes. The more they differ, the larger KL is.', 'Ustunlar juftligi: $p$ — aslida qanday, $q$ — model qanday o‘ylaydi. Ular qancha ko‘p farq qilsa, KL shuncha katta.'], real: ['на самом деле', 'really', 'aslida'], model: ['по модели', 'by the model', 'model bo‘yicha'],
    capP: ['Внутренний круг проходит через похожий вектор, внешний — на зазор дальше. Потери равны нулю, когда чужой оказался за внешним кругом.', 'The inner circle passes through the positive vector, the outer one is further by the margin. The loss is zero once the negative is outside the outer circle.', 'Ichki aylana o‘xshash vektor orqali o‘tadi, tashqisi zaxiraga uzoqroq. Begona tashqi aylanadan chiqsa, yo‘qotish nol.'],
    moved: ['Пунктирные стрелки — куда векторы сдвинул шаг.', 'The dashed arrows show where the step moved the vectors.', 'Punktir strelkalar — qadam vektorlarni qayerga surdi.'],
  });
  const TX = (lang) => TXT[LG[ix(lang)]];

  const VIEWS = (p) => ({ versus: ['curve', 'signal', 'main'], dist: ['bars', 'main'], reg: ['curve', 'fit', 'shape', 'main'], bin: ['curve', 'shape', 'main'], triplet: ['curve', 'plane', 'main'] }[p.kind] || ['curve', 'main']);
  const viewOf = (p, v) => (VIEWS(p).includes(v) ? v : VIEWS(p)[0]);
  /** Параметры, по которым можно резать потери. */
  const paramsOf = (p) => (LS.trainable(p.kind) ? LS.modelOf(p, 0).nodes.filter((x) => x.kind === 'param').map((x) => x.id) : []);

  /** Условие задачи с параметрами итерации n. */
  function spec(p, n) {
    const s = LS.clone(p[p.kind]);
    if (n) { const M = LS.modelOf(p, n); paramsOf(p).forEach((id) => LS.slot(p.kind, netOf(p.kind, s), id).set(M.g[id])); }
    return s;
  }
  /** Доступ slot() к числам условия: w и b — одним числом или списком. */
  function netOf(kind, s) {
    if (!s.__n) {
      const box = (k) => (Array.isArray(s[k]) ? s[k] : Object.defineProperty([s[k]], 0, { get: () => s[k], set: (v) => { s[k] = v; } }));
      const n = kind === 'triplet' ? { a: s.a, p: s.p, q: s.n } : { w: s.w == null ? null : box('w'), b: s.b == null ? null : box('b'), W: s.W };
      Object.defineProperty(s, '__n', { value: n, enumerable: false });
    }
    return s.__n;
  }
  function lossAt(s, kind, id, v) {
    const q = LS.clone(s);
    LS.slot(kind, netOf(kind, q), id).set(v);
    try { return LS.runOf({ kind, id: 'slice', [kind]: q }, 0)[0].g.L; } catch (e) { return NaN; }
  }
  /** Разрез потерь по параметру id на итерации n: {f, x0, g, x1, xr}. */
  function sliceOf(p, n, id) {
    const M = LS.modelOf(p, n);
    const s = spec(p, n);
    const x0 = M.g[id];
    const g = M.bar ? M.bar[id] : 0;
    const sh = -s.eta * g;
    let r = Math.max(1.5, Math.min(6, Math.abs(sh) * 1.35));
    if (p.kind === 'grow') r = Math.max(r, s.f === 'quad2' ? Math.abs(x0 - s.c[+id.slice(1) - 1]) * 1.25 : s.f === 'quad' ? Math.abs(x0 - s.c[0]) * 1.25 : Math.abs(x0) + Math.sqrt(s.c[0]) * 1.5);
    return { M, f: (v) => lossAt(s, p.kind, id, v), x0, g, x1: x0 + sh, xr: [x0 - r, x0 + r] };
  }

  /** Решён ли шаг: в «Кратко» шаги те же, поэтому хватает отметок хода решения. */
  function knownFn(p) {
    const st = G().stOf(p);
    return (key) => !key || !!st.ok[key] || !!(st.seen && st.seen[key]);
  }
  const keysOf = (p) => LS.dataOf(p).steps.map((s) => s.key);
  const at = (p, key) => Math.max(0, keysOf(p).indexOf(key));
  const nf = (v, lang, d) => G().KIT.num(v, lang, d == null ? 3 : d);

  /** Что показывать на шаге key: {s — шаг, n — итерация, M, ph, on(шаг) — шаг не позже key, ok(шаг) — его числа видны}. */
  function frame(p, key, known) {
    const D = LS.dataOf(p);
    const i = at(p, key);
    const s = D.steps[i];
    const pos = new Map(D.steps.map((q, k) => [q.key, k]));
    const ok = (k) => !k || !known || known(k);
    const on = (k) => !k || (pos.has(k) && pos.get(k) <= i);
    return { D, s, n: s.t, M: D.it[s.t], ph: s.ph, i, on, ok, see: (k) => on(k) && ok(k) };
  }
  /** Когда открыто значение величины x на итерации n: параметр — после своего обновления, вычисляемая — после шага. */
  const stepOf = (M, x) => (x.kind === 'param' ? LS.updStep(M, x.id) : x.fw);

  /** Что показывать в клетке id блока b: {v, name, open, cls} — значение, градиент (обратный проход) или новое значение. */
  function cellOf(p, F, b, id) {
    const { M, D, n, ph, s } = F;
    const g = MC.lossQ ? MC.lossQ.graph(p) : null;
    const x = M.BY[id];
    const out = { x, v: M.g[id], name: x.name, open: F.see(stepOf(M, x)), cls: '' };
    if (ph === 'bw' && b.gstage) {
      const gn = M.gName(id)[0];
      const st = g && g.at.get(gn);
      if (x.kind !== 'param' && M.bar[id] == null) return Object.assign(out, { cls: 'dim' });
      if (x.kind === 'mid' && !st ) return Object.assign(out, { cls: 'dim' });
      return Object.assign(out, { v: M.bar[id], name: st ? gn : null, open: F.see(st ? st.step : x.bar), cls: 'gr' });
    }
    const next = ph === 'up' ? D.it[n + 1] : null;
    if (!next || x.kind !== 'param' || x.fix) return out;
    const now = (M.upd.find((u) => u[0] === s.base) || [0, 0, []])[2].includes(id);
    if (now || F.see(LS.updStep(next, id))) return Object.assign(out, { v: next.g[id], name: next.BY[id].name, open: F.see(now ? s.key : LS.updStep(next, id)), cls: now ? 'nw' : '' });
    return out;
  }

  /* ------------------------------------ матрицы ------------------------------------ */
  function matrices(p, key, cx) {
    const F = frame(p, key, cx.known);
    const { M, D, n, ph, s } = F;
    const g = MC.lossQ ? MC.lossQ.graph(p) : null;
    const X = cx.X;
    const next = ph === 'up' ? D.it[n + 1] : null;
    const upd = next ? new Set((M.upd.find((u) => u[0] === s.base) || [0, 0, []])[2]) : null;
    const hot = new Set(s.fields.map((f) => f.name));
    const cell = (id, scale, b) => {
      if (!id) return H('td', { class: 'nul' }, '–');
      const { v, name, open, cls } = cellOf(p, F, b, id);
      const a = open && scale ? Math.min(1, Math.abs(v) / scale) : 0;
      const kid = open ? nf(v, cx.lang) : '?';
      const td = H('td', { class: [cls, hot.has(name) ? 'hot' : '', open ? (v < 0 ? 'neg' : 'pos') : 'unk'].filter(Boolean).join(' '), style: '--a:' + a.toFixed(3) });
      if (name && cx.onPick && (!g || g.at.has(name))) {
        const bt = H('button', { type: 'button', class: 'em-n', 'data-q': name, title: MC.lossQ.kindOf(name, cx.lang, p) }, kid);
        bt.addEventListener('click', (ev) => { ev.stopPropagation(); cx.onPick(name, bt); });
        td.append(bt);
      } else td.append(H('span', { class: 'em-n' }, kid));
      return td;
    };
    const block = (b) => {
      const ids = b.rows.flatMap((r) => r.ids).filter(Boolean);
      const grad = ph === 'bw' && b.gstage;
      const vals = ids.filter((id) => (grad ? true : F.see(stepOf(M, M.BY[id])))).map((id) => Math.abs(grad ? M.bar[id] || 0 : M.g[id]));
      const scale = Math.max(...vals, 1e-9);
      const st = (grad ? b.gstage : b.stage) + '_' + n;
      const live = ids.some((id) => hot.has(M.BY[id].name) || hot.has(grad ? M.gName(id)[0] : '') || (upd && upd.has(id)));
      const cols = b.cols || null;
      return H('div', { class: 'em-b' + (live ? ' live' : '') + (F.on(st) ? '' : ' later') + (b.side ? ' side' : ''), 'data-b': b.key },
        H('p', { class: 'em-bt' }, H('b', {}, b.title[ix(cx.lang)]), grad && F.on(st) ? H('i', { class: 'g' }, '∂L') : null),
        H('table', { class: 'em-t' }, cols ? H('thead', {}, H('tr', {}, H('th', {}), cols.map((c) => H('th', {}, MC.math.tex(String(c), false))))) : null,
          H('tbody', {}, b.rows.map((r) => H('tr', { class: [r.off ? 'off' : '', r.good ? 'good' : ''].filter(Boolean).join(' '), title: r.off ? X.idle : null }, H('th', { translate: 'no' }, r.label), r.ids.map((id) => cell(id, scale, b)))))));
    };
    const out = [];
    if (ph === 'bw' || ph === 'up') out.push(H('p', { class: 'em-ph ' + ph }, ph === 'bw' ? X.phG : X.phU));
    const flow = [];
    M.blocks.forEach((b, i) => {
      if (i && !b.side && !b.apart && !M.blocks[i - 1].apart) flow.push(H('span', { class: 'em-ar', 'aria-hidden': 'true' }, ph === 'bw' ? '←' : '→'));
      const mul = i ? '·' : '';
      if (b.side && mul) flow.push(H('span', { class: 'em-ar', 'aria-hidden': 'true' }, mul));
      flow.push(block(b));
    });
    out.push(H('div', { class: 'em-flow' }, flow));
    out.push(H('p', { class: 'em-leg' }, X.legV, H('i', { class: 'neg' }), X.neg, H('i', { class: 'pos' }), X.pos));
    return H('div', { class: 'em-main' }, out);
  }
  /* ------------------------------------ кривые ------------------------------------ */
  const nfT = (v, lang, d) => nf(v, lang, d);
  const plain = (M, id) => { const q = M.BY[id].nm; return q.b.replace(/\\/g, '') + String(q.sub).replace(/\d/g, (c) => '₀₁₂₃₄₅₆₇₈₉'[c]).replace(',', ''); };
  const fig = (svg, cap, extra) => H('div', { class: 'em-pl one' }, svg, extra || null, H('p', { class: 'tr-note-small' }, MC.fig.rich(cap)));
  const deep = (v, lang) => G().KIT.ntex(v, lang, 4);
  function curveView(p, key, cx) {
    const { X, lang } = cx;
    if (p.kind === 'versus') return versusView(p, key, cx, false);
    const F = frame(p, key, cx.known);
    const id = cx.pair;
    const S = sliceOf(p, F.n, id);
    const D = F.D;
    const gs = MC.lossQ.graph(p).at.get(F.M.gName(id)[0]);
    const seeG = !!gs && F.see(gs.step);
    const us = LS.updStep(D.it[F.n + 1] || { first: {} }, id);
    const seeU = seeG && F.ph === 'up' && !!us && F.see(us);
    const w = F.M.X(id);
    const d = Math.min((S.xr[1] - S.xr[0]) * 0.14, 1);
    const svg = MC.lossCurve.pic({
      W: cx.width, lang, nf: nfT, alt: X.altC, fs: [{ f: S.f }], xr: S.xr, x0: S.x0, g: seeG ? S.g : null, x1: seeU ? S.x1 : null, near: seeG ? d : 0,
      xl: plain(F.M, id), yl: 'L', upText: X.up, dnText: seeU ? X.dn + ' ' + nf(S.x1 - S.x0, lang, 3) : '', flat: X.flat,
    });
    const nz = Math.abs(S.g) < 1e-12;
    const last = !gs || !D.steps.some((q) => q.key === gs.step);
    const cap = !seeG ? (last ? X.capN : X.capQ)(w) : nz ? X.capF(w) : (S.g > 0 ? X.capR : X.capL)(w, deep(S.g, lang)) + (seeU ? ' ' + X.capS(deep(S.x0, lang), deep(S.x1, lang), deep(S.f(S.x0), lang), deep(S.f(S.x1), lang)) : '');
    return fig(svg, cap);
  }
  function versusView(p, key, cx, grad) {
    const { X, lang } = cx;
    const s = p.versus;
    const c = grad ? 'd' : 'f';
    const f = (k) => (z) => LS.CF[k][c](z, s.y, s);
    const F = frame(p, key, cx.known);
    const see = F.see(grad ? 'gz_0' : 'lv_0');
    const r = Math.max(6, Math.abs(s.z) + 1);
    return fig(MC.lossCurve.pic({
      W: cx.width, lang, nf: nfT, alt: X.altC, fs: [{ f: f('mse') }, { f: f('bce'), cls: 'c-a' }], xr: [-r, r], side: false, xl: 'z', yl: grad ? '∂L/∂z' : 'L',
      vline: [{ x: s.z, cls: 'mk' }], marks: see ? [{ x: s.z, y: f('mse')(s.z), cls: 'pt', label: 'MSE ' + nf(f('mse')(s.z), lang, 4) }, { x: s.z, y: f('bce')(s.z), cls: 'me', label: 'BCE ' + nf(f('bce')(s.z), lang, 4) }] : [],
    }), grad ? X.capG : X.capV);
  }
  function shapeView(p, key, cx) {
    const { X, lang } = cx;
    const s = p[p.kind];
    const F = frame(p, key, cx.known);
    const g = F.M.g;
    const reg = p.kind === 'reg';
    const f = reg ? (e) => LS.LF[s.loss].f(e, s) : (z) => LS.CF[s.loss].f(z, s.y, s);
    const xs = reg ? s.x.map((_, i) => g['e' + (i + 1)]) : [g.z];
    const see = F.see((reg ? 'er_' : 'sc_') + F.n);
    const r = Math.max(reg ? 2 : 5, ...xs.map((v) => Math.abs(v) * 1.2));
    return fig(MC.lossCurve.pic({
      W: cx.width, lang, nf: nfT, alt: X.altC, fs: [{ f }], xr: [-r, r], side: false, xl: reg ? X.shE : X.shZ, yl: reg ? 'ℓ' : 'L',
      marks: see ? xs.map((v, i) => ({ x: v, y: f(v), cls: 'me', label: reg ? String(i + 1) : null })) : [],
    }), reg ? X.capE : X.capZ(s.y));
  }
  function fitView(p, key, cx) {
    const { X, lang } = cx;
    const s = p.reg;
    const F = frame(p, key, cx.known);
    const g = F.M.g;
    const nx = F.ph === 'up' && F.ok(F.s.key) ? F.D.it[F.n + 1].g : null;
    const lo = Math.min(...s.x, 0);
    const hi = Math.max(...s.x, 0);
    const xr = [lo - 0.6, hi + 0.6];
    const line = (q) => (x) => q.w * x + q.b;
    const ys = s.y.concat(xr.map(line(g)), nx ? xr.map(line(nx)) : []);
    const yr = [Math.min(...ys, 0) - 0.5, Math.max(...ys) + 0.8];
    const W = Math.max(270, cx.width || 560);
    const svg = MC.lossCurve.pic({ W, lang, nf: nfT, alt: X.fit, fs: [{ f: line(g) }].concat(nx ? [{ f: line(nx), cls: 'c-a' }] : []), xr, yr, side: false, xl: 'x', yl: 'y', marks: s.x.map((x, i) => ({ x, y: s.y[i], cls: 'pt', r: 5 })) });
    if (F.see('pr_' + F.n)) s.x.forEach((x, i) => svg.insertBefore(SV('line', { x1: svg.lsX(x), x2: svg.lsX(x), y1: svg.lsY(s.y[i]), y2: svg.lsY(line(g)(x)), class: 'ls-er' }), svg.lastChild));
    return fig(svg, X.capD);
  }
  /* ------------------------------------ распределения ------------------------------------ */
  function barsView(p, key, cx) {
    const { X, lang } = cx;
    const s = p.dist;
    const n = s.p.length;
    const W = Math.max(270, Math.min(620, cx.width || 560));
    const Hh = 240;
    const svg = SV('svg', { viewBox: '0 0 ' + W + ' ' + Hh, width: W, height: Hh, class: 'em-plane', role: 'img', 'aria-label': X.bars });
    const add = (t, a, x) => { const e = SV(t, a); if (x != null) e.textContent = x; svg.append(e); };
    const top = Math.max(...s.p, ...s.q);
    const y = (v) => 200 - (v / top) * 160;
    const cw = (W - 20) / n;
    const bw = Math.min(56, cw * 0.34);
    add('line', { x1: 10, x2: W - 10, y1: 200, y2: 200, class: 'ax' });
    s.p.forEach((v, i) => {
      const c = 10 + cw * (i + 0.5);
      [[v, 'ls-bp', -1], [s.q[i], 'ls-bq', 1]].forEach(([z, cls, d]) => { add('rect', { x: d < 0 ? c - bw - 2 : c + 2, y: y(z), width: bw, height: 200 - y(z), class: cls }); add('text', { x: c + d * (bw / 2 + 2), y: y(z) - 6, class: 'lb', 'text-anchor': 'middle' }, nf(z, lang, 3)); });
      add('text', { x: c, y: 220, class: 'lb', 'text-anchor': 'middle' }, s.labels ? s.labels[i] : String(i + 1));
    });
    return fig(svg, X.capB, H('p', { class: 'em-leg' }, H('span', {}, H('i', { class: 'ls-kp' }), 'p — ' + X.real), H('span', {}, H('i', { class: 'ls-kq' }), 'q — ' + X.model)));
  }
  /* ------------------------------------ тройка векторов ------------------------------------ */
  function planeView(p, key, cx) {
    const { X, lang } = cx;
    const F = frame(p, key, cx.known);
    const g = F.M.g;
    const s = p.triplet;
    const nx = F.ph === 'up' && F.ok(F.s.key) ? F.D.it[F.n + 1].g : null;
    const P = { a: [g.a1, g.a2], p: [g.p1, g.p2], q: [g.q1, g.q2] };
    const N = nx ? { a: [nx.a1, nx.a2], p: [nx.p1, nx.p2], q: [nx.q1, nx.q2] } : {};
    const r1 = Math.sqrt(g.Dp);
    const r2 = Math.sqrt(g.Dp + s.m);
    const W = Math.max(280, Math.min(560, cx.width || 560));
    const Hh = Math.round(Math.min(400, W * 0.8));
    const all = Object.values(P).concat(Object.values(N), [[P.a[0] - r2, P.a[1] - r2], [P.a[0] + r2, P.a[1] + r2]]);
    const [x0, x1, y0, y1] = [Math.min(...all.map((q) => q[0])), Math.max(...all.map((q) => q[0])), Math.min(...all.map((q) => q[1])), Math.max(...all.map((q) => q[1]))];
    const k = Math.min((W - 90) / Math.max(1, x1 - x0), (Hh - 50) / Math.max(1, y1 - y0));
    const sx = (x) => W / 2 + (x - (x0 + x1) / 2) * k;
    const sy = (y) => Hh / 2 - (y - (y0 + y1) / 2) * k;
    const svg = SV('svg', { viewBox: '0 0 ' + W + ' ' + Hh, width: W, height: Hh, class: 'em-plane ls-plane', role: 'img', 'aria-label': X.plane });
    const add = (t, a, x) => { const e = SV(t, a); if (x != null) e.textContent = x; svg.append(e); };
    MC.lossCurve.ticks(x0 - 20 / k, x1 + 20 / k, 6).forEach((x) => { add('line', { x1: sx(x), x2: sx(x), y1: 0, y2: Hh, class: x ? 'gl' : 'ax' }); add('text', { x: sx(x), y: Hh - 4, class: 'tk', 'text-anchor': 'middle' }, nf(x, lang, 2)); });
    MC.lossCurve.ticks(y0 - 10 / k, y1 + 10 / k, 5).forEach((y) => { add('line', { x1: 0, x2: W, y1: sy(y), y2: sy(y), class: y ? 'gl' : 'ax' }); add('text', { x: 4, y: sy(y) - 3, class: 'tk' }, nf(y, lang, 2)); });
    if (F.see('ds_' + F.n)) { add('circle', { cx: sx(P.a[0]), cy: sy(P.a[1]), r: r1 * k, class: 'cr' }); add('circle', { cx: sx(P.a[0]), cy: sy(P.a[1]), r: r2 * k, class: 'ls-ring' }); }
    const cls = { a: 'h', p: 'a', q: 'b' };
    const nm = s.labels || ['a', 'p', 'n'];
    Object.entries(P).forEach(([c, v]) => { if (N[c] && Math.hypot(N[c][0] - v[0], N[c][1] - v[1]) * k > 5) { add('line', { x1: sx(v[0]), y1: sy(v[1]), x2: sx(N[c][0]), y2: sy(N[c][1]), class: 'mv v-' + cls[c] }); add('circle', { cx: sx(N[c][0]), cy: sy(N[c][1]), r: 5, class: 'ls-pn v-' + cls[c] }); } });
    Object.entries(P).forEach(([c, v], i) => { const r = sx(v[0]) > W - 80; add('circle', { cx: sx(v[0]), cy: sy(v[1]), r: 6.5, class: 'ls-pt v-' + cls[c] }); add('text', { x: sx(v[0]) + (r ? -10 : 10), y: Math.max(14, sy(v[1]) - 8), class: 'lb v-' + cls[c], 'text-anchor': r ? 'end' : 'start' }, nm[i]); });
    return fig(svg, X.capP + (nx ? ' ' + X.moved : ''));
  }

  function netSvg(p, t, key, o = {}) {
    const lang = o.lang || 'ru';
    const cx = { p, lang, X: TX(lang), known: o.known, onPick: o.onPick, width: o.width, pair: o.pair || LS.modelOf(p, 0).defBot || paramsOf(p)[0] };
    return { main: matrices, curve: curveView, signal: (a, b, c) => versusView(a, b, c, true), shape: shapeView, fit: fitView, plane: planeView, bars: barsView }[viewOf(p, o.view)](p, key, cx);
  }

  /* ------------------------------------ рисунок задачи ------------------------------------ */
  function mount(host, p, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const el = H('div', { class: 'nn-fig em-fig ls-fig' });
    host.replaceChildren(el);
    const fig = MC.fig.shell(el, { kicker: X.kicker, title: X.title });
    const pref = Object.assign({ view: null }, MC.storage.get('loss-view', {}) || {});
    const views = VIEWS(p);
    let view = viewOf(p, pref.view);
    const M0 = LS.modelOf(p, 0);
    const pairs = paramsOf(p);
    let pr = M0.defBot || pairs[0];
    const plan = new Map(G().plan(p, 'guided', lang).map((s) => [s.key, s]));
    let keys = keysOf(p);
    let key = keys[0];
    let timer = null;
    const known = knownFn(p);
    const sym = () => ({ p, t: 0, lang, K: G().KIT, isOpen: known, reveal: o.reveal ? (ks) => { o.reveal(ks); draw(); } : null, stepTitle: (k) => (plan.get(k) || {}).title || k, ask: o.ask });
    const segOf = (label, list, on, cls) => H('div', { class: 'tr-seg nn-phase ' + (cls || ''), role: 'radiogroup', 'aria-label': label, hidden: list.length < 2 }, list.map(([v, t]) => {
      const b = H('button', { type: 'button', role: 'radio', 'data-v': String(v) }, t);
      b.addEventListener('click', () => on(v));
      return b;
    }));
    const seg = segOf(X.view, views.map((v) => [v, X[v]]), (v) => { view = v; MC.storage.set('loss-view', { view }); draw(); });
    const segP = segOf(X.axes, pairs.map((q) => [q, plain(M0, q)]), (v) => { pr = v; draw(); });
    const btn = (icon, title, on) => {
      const b = MC.ui.button('', { small: true, icon, title });
      b.setAttribute('aria-label', title);
      b.addEventListener('click', on);
      return b;
    };
    const go = (d) => { key = keys[Math.max(0, Math.min(keys.length - 1, keys.indexOf(key) + d))]; draw(); };
    const last = () => key === keys[keys.length - 1];
    const face = (icon, title) => { playB.replaceChildren(MC.ui.icon(icon)); playB.setAttribute('aria-label', title); playB.title = title; };
    function stop() { if (timer) root.clearInterval(timer); timer = null; face('play', X.start); }
    const prevB = btn('back', X.prev, () => { stop(); go(-1); });
    const nextB = btn('arrow', X.next, () => { stop(); go(1); });
    const playB = btn('play', X.start, () => {
      if (timer) return stop();
      if (last()) { key = keys[0]; draw(); } else go(1);
      if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
      timer = root.setInterval(() => { if (!el.isConnected || last()) stop(); else go(1); }, 1900);
      face('pause', X.pause);
      return undefined;
    });
    const name = H('span', { class: 'cn-win-h', 'aria-live': 'polite' });
    const wrap = H('div', { class: 'nn-net-wrap em-wrap' });
    fig.plot.append(wrap);
    fig.controls.append(H('div', { class: 'nn-fig-ctl' }, seg, segP), H('div', { class: 'cn-win', role: 'toolbar', 'aria-label': X.step }, prevB, playB, nextB, name));
    fig.note.replaceChildren(MC.fig.rich(X.hint));
    let w0 = 0;
    function draw() {
      keys = keysOf(p);
      if (!keys.includes(key)) key = keys[keys.length - 1];
      seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === view)));
      segP.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === pr)));
      segP.hidden = view !== 'curve' || pairs.length < 2;
      const ae = root.document.activeElement;
      const f = ae && wrap.contains(ae) ? ae.getAttribute('data-q') : null;
      w0 = wrap.clientWidth;
      wrap.replaceChildren(netSvg(p, 0, key, { lang, known, view, pair: pr, width: (w0 || 560) - 2, onPick: (nm, at0) => MC.nnSym.open(nm, sym(), at0) }));
      if (f) { const q = wrap.querySelector('[data-q="' + f + '"]'); if (q) q.focus({ preventScroll: true }); }
      const ttl = (plan.get(key) || G().plan(p, 'guided', lang).find((s) => s.key === key) || {}).title || '';
      name.replaceChildren(MC.fig.rich(keys.indexOf(key) + 1 + ' / ' + keys.length + ' · ' + ttl));
      prevB.disabled = key === keys[0];
      nextB.disabled = last();
    }
    const ro = root.ResizeObserver ? new root.ResizeObserver(() => { if (Math.abs(wrap.clientWidth - w0) > 24) draw(); }) : null;
    if (ro) ro.observe(wrap);
    draw();
    return {
      update(k) { keys = keysOf(p); if (k && keys.includes(k)) key = k; else if (k == null) { const st = G().stOf(p); if (keys.every((q) => st.ok[q])) key = keys[keys.length - 1]; } draw(); },
      select() { draw(); },
      destroy() { stop(); if (ro) ro.disconnect(); },
    };
  }

  MC.lossViews = { mount, netSvg, cellOf, knownFn, keysOf, frame, stepOf, VIEWS, paramsOf, spec, netOf, lossAt, sliceOf, nf, plain, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
