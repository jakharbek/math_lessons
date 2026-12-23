/* =====================================================================================
 * Тренажёр «Embedder»: рисунок к задаче (MC.embViews).
 *
 *   netSvg(p, t, key, {lang, known, view, pair, onPick}) — состояние расчёта на шаге key (ключ шага ленты: lk_0, gu_0…).
 *       known(key) — решён ли шаг: числа нерешённых шагов — «?».
 *   mount(host, p, {lang, mode, reveal, ask}) — рисунок с проходом по шагам; щелчок по числу открывает карточку (MC.nnSym).
 * Виды: «Матрицы» — таблицы чисел по ходу расчёта (в обратном проходе — градиенты, в обновлении — новые значения);
 * «Плоскость» — векторы стрелками, после обновления видно, кто куда сдвинулся; «Сдвиг» (позиции) — произведение
 * как функция расстояния. Данные — M.blocks и M.vecs движка (emb.js).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const EM = MC.emb;
  const H = (...a) => MC.h(...a);
  const SV = (...a) => MC.svg(...a);
  const G = () => MC.embedderTrainer._pure;
  const { ix, split } = MC.embTexts;
  const LG = ['ru', 'en', 'uz'];

  /** Что значит цвет вектора: зависит от формата задачи. */
  const LEG = {
    lookup: { h: ['вектор текста', 'the text vector', 'matn vektori'], a: ['слова текста', 'words of the text', 'matn so‘zlari'], off: ['слов нет в тексте', 'words not in the text', 'matnda yo‘q so‘zlar'] },
    sgns: { h: ['слово в центре', 'the centre word', 'markazdagi so‘z'], a: ['настоящий сосед', 'the real neighbour', 'haqiqiy qo‘shni'], b: ['шум', 'noise', 'shovqin'] },
    cbow: { h: ['среднее соседей', 'the mean of the context', 'qo‘shnilar o‘rtachasi'], a: ['пропущенное слово', 'the missing word', 'tushib qolgan so‘z'], b: ['остальной словарь', 'the rest of the vocabulary', 'lug‘atning qolgani'], c: ['соседи', 'context words', 'qo‘shnilar'] },
    glove: { h: ['слово', 'the word', 'so‘z'], a: ['слова рядом', 'context words', 'yonidagi so‘zlar'] },
    pos: { a: ['место m', 'the place m', 'm o‘rin'], b: ['место n', 'the place n', 'n o‘rin'] },
    rope: { a: ['запрос q: до поворота и после', 'the query q before and after the turn', 'q so‘rov: burishdan oldin va keyin'], b: ['ключ k: до поворота и после', 'the key k before and after the turn', 'k kalit: burishdan oldin va keyin'] },
    sent: { h: ['запрос', 'the query', 'so‘rov'], a: ['тексты', 'texts', 'matnlar'] },
    contrast: { a: ['запросы a', 'the queries a', 'a so‘rovlar'], b: ['их пары b', 'their pairs b', 'ularning b juftlari'] },
  };

  const TXT = split({
    kicker: ['Рисунок', 'Figure', 'Rasm'], title: ['Что происходит с векторами', 'What happens to the vectors', 'Vektorlar bilan nima bo‘ladi'], step: ['Шаг задачи', 'Step of the problem', 'Masala qadami'],
    prev: ['Предыдущий шаг', 'Previous step', 'Oldingi qadam'], next: ['Следующий шаг', 'Next step', 'Keyingi qadam'], start: ['Показать все шаги', 'Show all steps', 'Barcha qadamlarni ko‘rsatish'], pause: ['Пауза', 'Pause', 'Pauza'], view: ['Вид', 'View', 'Ko‘rinish'],
    main: ['Матрицы', 'Matrices', 'Matritsalar'], plane: ['Плоскость', 'Plane', 'Tekislik'], shift: ['Сдвиг', 'Shift', 'Siljish'],
    hint: ['Знак «?» — число нерешённого шага. Нажмите на число, чтобы увидеть, откуда оно берётся.', 'The sign “?” is a number of an unsolved step. Click a number to see where it comes from.', '«?» belgisi — yechilmagan qadam soni. Son qayerdan kelishini ko‘rish uchun uni bosing.'],
    legV: ['Цвет клетки — знак и величина числа в своей таблице:', 'The colour of a cell is the sign and size of the number within its table:', 'Katak rangi — sonning o‘z jadvalidagi ishorasi va kattaligi:'], neg: ['минус', 'minus', 'minus'], pos: ['плюс', 'plus', 'plyus'],
    phG: ['Градиенты: на сколько изменятся потери, если число чуть увеличить', 'Gradients: how the loss changes if the number grows a little', 'Gradiyentlar: son biroz oshsa, yo‘qotish qanchaga o‘zgaradi'], phU: ['Новые значения после шага', 'The new values after the step', 'Qadamdan keyingi yangi qiymatlar'],
    axes: ['Координаты', 'Coordinates', 'Koordinatalar'], moved: ['Пунктир — где вектор был до шага.', 'The dashed line is where the vector was before the step.', 'Punktir — vektor qadamdan oldin qayerda edi.'],
    cosT: ['Косинус между векторами', 'The cosine between the vectors', 'Vektorlar orasidagi kosinus'], hid: ['Часть векторов скрыта: их шаги ещё не решены.', 'Some vectors are hidden: their steps are not solved yet.', 'Ba’zi vektorlar yashirin: qadamlari hali yechilmagan.'],
    ofd: [(d) => 'Вектор состоит из ' + d + ' чисел; на рисунке видны два из них.', (d) => 'The vector has ' + d + ' numbers; the picture shows two of them.', (d) => 'Vektor ' + d + ' ta sondan iborat; rasmda ikkitasi ko‘rinadi.'],
    altP: ['Векторы на плоскости', 'The vectors on a plane', 'Tekislikdagi vektorlar'], altS: ['Произведение в зависимости от сдвига', 'The product as a function of the shift', 'Siljishga bog‘liq ko‘paytma'],
    shX: ['сдвиг n − m', 'the shift n − m', 'siljish n − m'], shY: ['произведение', 'the product', 'ko‘paytma'],
    shR: ['Каждая точка кривой — произведение повёрнутых q и k на таком расстоянии. Сами места в формулу не входят, важен только сдвиг.', 'Every point of the curve is the product of the rotated q and k at that distance. The places themselves are not in the formula, only the shift matters.', 'Egri chiziqning har bir nuqtasi — shunday masofadagi burilgan q va k ko‘paytmasi. O‘rinlarning o‘zi formulaga kirmaydi, faqat siljish muhim.'],
    shN: ['Каждая точка кривой — произведение двух позиций на таком расстоянии. Сами места в формулу не входят, важен только сдвиг.', 'Every point of the curve is the product of two positions at that distance. The places themselves are not in the formula, only the shift matters.', 'Egri chiziqning har bir nuqtasi — shunday masofadagi ikki pozitsiya ko‘paytmasi. O‘rinlarning o‘zi formulaga kirmaydi, faqat siljish muhim.'],
    text: ['Текст', 'Text', 'Matn'], win: [(w, m) => 'окно слова «' + w + '»: по ' + m + ' в обе стороны', (w, m) => 'the window of “' + w + '”: ' + m + ' both ways', (w, m) => '«' + w + '» oynasi: ikki tomonga ' + m + ' tadan'], idle: ['нет в примере', 'not in the example', 'misolda yo‘q'], best: ['ближайший', 'closest', 'eng yaqin'],
  });
  const TX = (lang) => TXT[LG[ix(lang)]];

  const dimOf = (p) => { const v = EM.modelOf(p, 0).vecs || []; return v.length ? v[0].ids.length : 0; };
  const VIEWS = (p) => ['main'].concat(p.kind === 'cooc' ? [] : ['plane'], p.kind === 'pos' ? ['shift'] : []);
  const viewOf = (p, v) => (VIEWS(p).includes(v) ? v : 'main');
  /** Пары координат для плоскости: у позиций — пары одной частоты. */
  function pairsOf(p) {
    const d = dimOf(p);
    if (p.kind === 'pos') return EM.J(d / 2).map((k) => [2 * k - 1, 2 * k]);
    const out = [];
    for (let i = 1; i <= d; i++) for (let j = i + 1; j <= d; j++) out.push([i, j]);
    return out;
  }

  /** Решён ли шаг: в «Кратко» шаги те же, поэтому хватает отметок хода решения. */
  function knownFn(p) {
    const st = G().stOf(p);
    return (key) => !key || !!st.ok[key] || !!(st.seen && st.seen[key]);
  }
  const keysOf = (p) => EM.dataOf(p).steps.map((s) => s.key);
  const at = (p, key) => Math.max(0, keysOf(p).indexOf(key));
  const nf = (v, lang, d) => G().KIT.num(v, lang, d == null ? 3 : d);

  /** Что показывать на шаге key: {s — шаг, n — итерация, M, ph, on(шаг) — шаг не позже key, ok(шаг) — его числа видны}. */
  function frame(p, key, known) {
    const D = EM.dataOf(p);
    const i = at(p, key);
    const s = D.steps[i];
    const pos = new Map(D.steps.map((q, k) => [q.key, k]));
    const ok = (k) => !k || !known || known(k);
    const on = (k) => !k || (pos.has(k) && pos.get(k) <= i);
    return { D, s, n: s.t, M: D.it[s.t], ph: s.ph, i, on, ok, see: (k) => on(k) && ok(k) };
  }
  /** Когда открыто значение величины x на итерации n: параметр — после своего обновления, вычисляемая — после шага. */
  const stepOf = (M, x) => (x.kind === 'param' ? EM.updStep(M, x.id) : x.fw);

  /** Что показывать в клетке id блока b: {v, name, open, cls} — значение, градиент (обратный проход) или новое значение. */
  function cellOf(p, F, b, id) {
    const { M, D, n, ph, s } = F;
    const g = MC.embQ ? MC.embQ.graph(p) : null;
    const x = M.BY[id];
    const out = { x, v: M.g[id], name: x.name, open: F.see(stepOf(M, x)), cls: '' };
    if (ph === 'bw' && b.gstage) {
      const gn = M.gName(id)[0];
      const st = g && g.at.get(gn);
      if (x.kind === 'mid' && !st && b.key !== 'e') return Object.assign(out, { cls: 'dim' });
      return Object.assign(out, { v: x.idle ? 0 : M.bar[id], name: st ? gn : null, open: !!x.idle || F.see(st ? st.step : x.bar), cls: 'gr' });
    }
    const next = ph === 'up' ? D.it[n + 1] : null;
    if (!next || x.kind !== 'param' || x.fix) return out;
    const now = (M.upd.find((u) => u[0] === s.base) || [0, 0, []])[2].includes(id);
    if (now || F.see(EM.updStep(next, id))) return Object.assign(out, { v: next.g[id], name: next.BY[id].name, open: F.see(now ? s.key : EM.updStep(next, id)), cls: now ? 'nw' : '' });
    return out;
  }

  /* ------------------------------------ матрицы ------------------------------------ */
  function matrices(p, key, cx) {
    const F = frame(p, key, cx.known);
    const { M, D, n, ph, s } = F;
    const g = MC.embQ ? MC.embQ.graph(p) : null;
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
        const bt = H('button', { type: 'button', class: 'em-n', 'data-q': name, title: MC.embQ.kindOf(name, cx.lang, p) }, kid);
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
        H('table', { class: 'em-t' }, cols ? H('thead', {}, H('tr', {}, H('th', {}), cols.map((c) => H('th', {}, String(c))))) : null,
          H('tbody', {}, b.rows.map((r) => H('tr', { class: [r.off ? 'off' : '', r.good ? 'good' : ''].filter(Boolean).join(' '), title: r.off ? X.idle : null }, H('th', { translate: 'no' }, r.label), r.ids.map((id) => cell(id, scale, b)))))));
    };
    const out = [];
    if (p.kind === 'cooc') out.push(textStrip(p, F, cx));
    if (ph === 'bw' || ph === 'up') out.push(H('p', { class: 'em-ph ' + ph }, ph === 'bw' ? X.phG : X.phU));
    const flow = [];
    M.blocks.forEach((b, i) => {
      if (i && !b.side && !b.apart && !M.blocks[i - 1].apart) flow.push(H('span', { class: 'em-ar', 'aria-hidden': 'true' }, ph === 'bw' ? '←' : '→'));
      const mul = p.kind === 'sent' || (b.key === 'b' && p.contrast.norm) ? '' : p.kind === 'contrast' || p.kind === 'pos' ? '·' : '×';
      if (b.side && mul) flow.push(H('span', { class: 'em-ar', 'aria-hidden': 'true' }, mul));
      flow.push(block(b));
    });
    out.push(H('div', { class: 'em-flow' }, flow));
    out.push(H('p', { class: 'em-leg' }, X.legV, H('i', { class: 'neg' }), X.neg, H('i', { class: 'pos' }), X.pos));
    return H('div', { class: 'em-main' }, out);
  }
  /** Текст задачи о соседствах: место слова и его окно. */
  function textStrip(p, F, cx) {
    const s = p.cooc;
    const w = [s.a, s.b];
    return H('div', { class: 'em-text' }, w.map((a) => {
      const pos = s.tokens.map((x, i) => (x === a ? i : -1)).filter((i) => i >= 0);
      return H('div', { class: 'em-tr' }, H('span', { class: 'em-tl' }, cx.X.win(a, s.m)), H('span', { class: 'em-tw', translate: 'no' }, s.tokens.map((x, i) => H('span', { class: 'em-w' + (pos.includes(i) ? ' c' : pos.some((k) => Math.abs(k - i) <= s.m) ? ' n' : '') }, x))));
    }));
  }

  /* ------------------------------------ плоскость ------------------------------------ */
  /** Векторы на шаге key: [{key, label, cls, v, old, thin, from}] — координаты pair. */
  function vecsAt(p, key, known, pair) {
    const F = frame(p, key, known);
    const { M, D, n, ph } = F;
    const next = ph === 'up' ? D.it[n + 1] : null;
    let hidden = 0;
    const list = [];
    M.vecs.forEach((q) => {
      const need = q.ids.map((id) => stepOf(M, M.BY[id])).find((k) => !F.see(k));
      if (need) { hidden += F.on(need) || q.upd ? 1 : 0; return; }
      const v = q.ids.map((id) => M.g[id]);
      const moved = next && q.upd && q.ids.every((id) => F.see(EM.updStep(next, id)));
      const nv = moved ? q.ids.map((id) => next.g[id]) : null;
      const from = q.from && M.vecs.find((z) => z.key === q.from);
      list.push(Object.assign({}, q, { all: nv || v, all0: moved ? v : null, xy: pair.map((i) => (nv || v)[i - 1]), old: moved ? pair.map((i) => v[i - 1]) : from ? pair.map((i) => M.g[from.ids[i - 1]]) : null, turn: !!from }));
    });
    return { list, hidden, F };
  }
  const cosOf = (a, b) => { const d = a.reduce((s, x, i) => s + x * b[i], 0); const l = Math.hypot(...a) * Math.hypot(...b); return l ? d / l : 0; };
  /** Пары векторов, косинус которых важен для задачи. */
  function cosPairs(p, list) {
    const by = (k) => list.find((q) => q.key === k);
    if (p.kind === 'contrast') return list.filter((q) => q.key[0] === 'a').map((q) => [q, by('b' + q.pair)]).filter((q) => q[1]);
    if (p.kind === 'pos') return p.pos.mode === 'sin' ? [[by('p1'), by('p2')]].filter((q) => q[0] && q[1]) : [[by('qr'), by('kr')]].filter((q) => q[0] && q[1]);
    if (p.kind === 'lookup') return [];
    const h = list.find((q) => q.cls === 'h');
    return h ? list.filter((q) => q !== h && q.cls !== 'c' && q.cls !== 'off').map((q) => [h, q]) : [];
  }
  function plane(p, key, cx) {
    const X = cx.X;
    const lang = cx.lang;
    const { list, hidden, F } = vecsAt(p, key, cx.known, cx.pair);
    const W = Math.max(280, Math.min(560, cx.width || 560));
    const Hh = Math.round(Math.min(W * 0.78, 400));
    const pts = list.flatMap((q) => [q.xy].concat(q.old ? [q.old] : []));
    const circle = list.some((q) => q.circle);
    if (circle) pts.push([1, 1], [-1, -1]);
    const lim = (k, f) => f(0, ...pts.map((q) => q[k]));
    let [x0, x1, y0, y1] = [lim(0, Math.min), lim(0, Math.max), lim(1, Math.min), lim(1, Math.max)];
    const span = Math.max(x1 - x0, ((y1 - y0) * W) / Hh, 1) * 1.28;
    const cxm = (x0 + x1) / 2;
    const cym = (y0 + y1) / 2;
    const k = (W - 20) / span;
    const sx = (x) => W / 2 + (x - cxm) * k;
    const sy = (y) => Hh / 2 - (y - cym) * k;
    const step = [0.25, 0.5, 1, 2, 5, 10].find((z) => z * k >= 46) || 20;
    const svg = SV('svg', { viewBox: '0 0 ' + W + ' ' + Hh, width: W, height: Hh, class: 'em-plane', role: 'img', 'aria-label': X.altP });
    const add = (tag, at0, txt) => { const e = SV(tag, at0); if (txt != null) e.textContent = txt; svg.append(e); return e; };
    const lo = (c, h) => [Math.ceil((c - h) / step), Math.floor((c + h) / step)];
    const [ax, bx] = lo(cxm, W / 2 / k);
    const [ay, by] = lo(cym, Hh / 2 / k);
    for (let i = ax; i <= bx; i++) {
      add('line', { x1: sx(i * step), x2: sx(i * step), y1: 0, y2: Hh, class: i ? 'gl' : 'ax' });
      if (i && sx(i * step) > 14 && sx(i * step) < W - 14) add('text', { x: sx(i * step), y: Math.min(Hh - 5, Math.max(12, sy(0) + 14)), class: 'tk', 'text-anchor': 'middle' }, nf(i * step, lang, 2));
    }
    for (let i = ay; i <= by; i++) {
      add('line', { x1: 0, x2: W, y1: sy(i * step), y2: sy(i * step), class: i ? 'gl' : 'ax' });
      if (i && sy(i * step) > 14 && sy(i * step) < Hh - 14) add('text', { x: Math.max(24, Math.min(W - 6, sx(0) - 5)), y: sy(i * step) + 4, class: 'tk', 'text-anchor': 'end' }, nf(i * step, lang, 2));
    }
    if (circle) add('circle', { cx: sx(0), cy: sy(0), r: k, class: 'cr' });
    const arrow = (a, b, cls) => {
      const [X0, Y0, X1, Y1] = [sx(a[0]), sy(a[1]), sx(b[0]), sy(b[1])];
      const L = Math.hypot(X1 - X0, Y1 - Y0);
      const g = SV('g', { class: cls });
      if (L < 2) g.append(SV('circle', { cx: X1, cy: Y1, r: 4 }));
      else {
        const u = [(X1 - X0) / L, (Y1 - Y0) / L];
        const hd = Math.min(10, L * 0.45);
        g.append(SV('line', { x1: X0, y1: Y0, x2: X1 - u[0] * hd * 0.8, y2: Y1 - u[1] * hd * 0.8 }), SV('path', { d: 'M' + X1 + ' ' + Y1 + 'L' + (X1 - u[0] * hd - u[1] * hd * 0.45) + ' ' + (Y1 - u[1] * hd + u[0] * hd * 0.45) + 'L' + (X1 - u[0] * hd + u[1] * hd * 0.45) + ' ' + (Y1 - u[1] * hd - u[0] * hd * 0.45) + 'Z' }));
      }
      svg.append(g);
    };
    const order = { off: 0, c: 1, b: 2, a: 3, h: 4 };
    const L = list.slice().sort((a, b) => order[a.cls] - order[b.cls]);
    L.forEach((q) => {
      if (q.old && q.turn) {
        const a0 = Math.atan2(q.old[1], q.old[0]);
        const th = Math.atan2(q.xy[1], q.xy[0]) - a0;
        const r = Math.hypot(...q.xy) * k * 0.5;
        const d = th <= -Math.PI ? th + 2 * Math.PI : th > Math.PI ? th - 2 * Math.PI : th;
        const pt = (z) => sx(0) + Math.cos(z) * r + ' ' + (sy(0) - Math.sin(z) * r);
        if (r > 6) add('path', { d: 'M' + pt(a0) + 'A' + r + ' ' + r + ' 0 0 ' + (d > 0 ? 0 : 1) + ' ' + pt(a0 + d), class: 'arc v-' + q.cls });
      } else if (q.old) {
        arrow([0, 0], q.old, 'v ghost v-' + q.cls);
        if (Math.hypot(sx(q.xy[0]) - sx(q.old[0]), sy(q.xy[1]) - sy(q.old[1])) > 6) add('line', { x1: sx(q.old[0]), y1: sy(q.old[1]), x2: sx(q.xy[0]), y2: sy(q.xy[1]), class: 'mv v-' + q.cls });
      }
      arrow([0, 0], q.xy, 'v v-' + q.cls + (q.thin ? ' thin' : ''));
    });
    // подписи: у конца стрелки, наложившиеся раздвигаются по вертикали; одинаковые точки — одной подписью
    const labs = [];
    L.slice().reverse().forEach((q) => {
      const [x, y] = [sx(q.xy[0]), sy(q.xy[1])];
      const same = labs.find((z) => Math.hypot(z.x0 - x, z.y0 - y) < 3 && z.cls === q.cls);
      if (same) { same.t += ', ' + q.label; return; }
      const right = q.xy[0] >= 0;
      labs.push({ x0: x, y0: y, x: x + (right ? 9 : -9), y: y + (q.xy[1] >= 0 ? -5 : 13), t: q.label, right, cls: q.cls });
    });
    labs.forEach((q) => { q.w = q.t.length * 8.2 + 6; const l = q.right ? q.x : q.x - q.w; if (l < 4) { q.right = true; q.x = 4; } else if (l + q.w > W - 4) { q.right = true; q.x = Math.max(4, W - 4 - q.w); } });
    for (let it = 0; it < 40; it++) {
      let moved = false;
      labs.forEach((a, i) => labs.slice(i + 1).forEach((b) => {
        const [la, lb] = [a, b].map((q) => (q.right ? q.x : q.x - q.w));
        const dy = 15 - Math.abs(a.y - b.y);
        if (la < lb + b.w && lb < la + a.w && dy > 0) { const s = a.y <= b.y ? 1 : -1; a.y -= (s * dy) / 2; b.y += (s * dy) / 2; moved = true; }
      }));
      labs.forEach((q) => { q.y = Math.max(13, Math.min(Hh - 6, q.y)); });
      if (!moved) break;
    }
    labs.forEach((q) => add('text', { x: q.x, y: q.y, class: 'lb v-' + q.cls, 'text-anchor': q.right ? 'start' : 'end' }, q.t));
    const cl = [...new Set(list.map((q) => q.cls))].sort((a, b) => order[b] - order[a]);
    const cs = cosPairs(p, list);
    const tex = (v) => nf(v, lang, 3);
    return H('div', { class: 'em-pl' }, svg, H('div', { class: 'em-side' },
      H('p', { class: 'em-leg col' }, cl.map((c) => H('span', {}, H('i', { class: 'v-' + c }), (LEG[p.kind === 'pos' ? p.pos.mode === 'rope' ? 'rope' : 'pos' : p.kind][c] || [''])[ix(lang)]))),
      cs.length ? H('div', { class: 'em-cos' }, H('p', { class: 'em-bt' }, H('b', {}, X.cosT)), H('table', {}, H('tbody', {}, cs.map(([a, b]) => H('tr', {}, H('th', { translate: 'no' }, a.label + ' · ' + b.label), H('td', {}, a.all0 || b.all0 ? tex(cosOf(a.all0 || a.all, b.all0 || b.all)) + ' → ' : null, H('b', {}, tex(cosOf(a.all, b.all))))))))) : null,
      F.ph === 'up' && list.some((q) => q.all0) ? H('p', { class: 'tr-note-small' }, X.moved) : null,
      hidden ? H('p', { class: 'tr-note-small' }, X.hid) : null,
      dimOf(p) > 2 ? H('p', { class: 'tr-note-small' }, X.ofd(dimOf(p))) : null));
  }

  /* ------------------------------------ сдвиг ------------------------------------ */
  /** Произведение двух позиций как функция сдвига s (чистая функция). */
  function shiftCurve(p) {
    const s = p.pos;
    const w = EM.J(s.d / 2).map((k) => 1 / s.base ** ((2 * (k - 1)) / s.d));
    if (s.mode === 'sin') return (x) => w.reduce((a, q) => a + Math.cos(x * q), 0);
    return (x) => w.reduce((a, q, k) => { const [q1, q2, k1, k2] = [s.q[2 * k], s.q[2 * k + 1], s.k[2 * k], s.k[2 * k + 1]]; return a + (q1 * k1 + q2 * k2) * Math.cos(x * q) + (q2 * k1 - q1 * k2) * Math.sin(x * q); }, 0);
  }
  function shiftView(p, key, cx) {
    const X = cx.X;
    const F = frame(p, key, cx.known);
    const f = shiftCurve(p);
    const d = p.pos.pos[1] - p.pos.pos[0];
    const R = Math.max(6, Math.ceil(Math.abs(d) * 1.4), p.pos.d > 2 ? 12 : 0);
    const W = Math.max(280, Math.min(720, cx.width || 640));
    const Hh = 260;
    const xs = Array.from({ length: 241 }, (_, i) => -R + (2 * R * i) / 240);
    const ys = xs.map(f);
    const [a, b] = [Math.min(...ys, 0), Math.max(...ys, 0)];
    const pad = (b - a) * 0.12 || 1;
    const sx = (x) => 44 + ((x + R) / (2 * R)) * (W - 60);
    const sy = (y) => 14 + ((b + pad - y) / (b - a + 2 * pad)) * (Hh - 52);
    const svg = SV('svg', { viewBox: '0 0 ' + W + ' ' + Hh, width: W, height: Hh, class: 'em-plane', role: 'img', 'aria-label': X.altS });
    const add = (tag, at0, txt) => { const e = SV(tag, at0); if (txt != null) e.textContent = txt; svg.append(e); };
    const st = [1, 2, 5, 10, 20, 50].find((z) => (R / z) <= (W < 460 ? 4 : 8)) || 100;
    for (let x = -Math.floor(R / st) * st; x <= R; x += st) { add('line', { x1: sx(x), x2: sx(x), y1: 10, y2: Hh - 36, class: x ? 'gl' : 'ax' }); add('text', { x: sx(x), y: Hh - 21, class: 'tk', 'text-anchor': 'middle' }, String(x).replace('-', '−')); }
    [a, 0, b].filter((v, i, l) => l.findIndex((z) => Math.abs(sy(z) - sy(v)) < 14) === i).forEach((v) => { add('line', { x1: 44, x2: W - 16, y1: sy(v), y2: sy(v), class: v ? 'gl' : 'ax' }); add('text', { x: 39, y: sy(v) + 4, class: 'tk', 'text-anchor': 'end' }, nf(v, cx.lang, 2)); });
    add('path', { d: 'M' + xs.map((x, i) => sx(x).toFixed(1) + ' ' + sy(ys[i]).toFixed(1)).join('L'), class: 'curve' });
    for (let x = -R; x <= R; x++) add('circle', { cx: sx(x), cy: sy(f(x)), r: 2.5, class: 'pt' });
    add('line', { x1: sx(d), x2: sx(d), y1: 10, y2: Hh - 36, class: 'mk' });
    if (F.ok('sh_0')) { add('circle', { cx: sx(d), cy: sy(f(d)), r: 5.5, class: 'me' }); add('text', { x: sx(d) + (d < R / 2 ? 10 : -10), y: Math.max(22, sy(f(d)) - 9), class: 'lb v-a', 'text-anchor': d < R / 2 ? 'start' : 'end' }, nf(f(d), cx.lang, 3)); }
    add('text', { x: W - 16, y: Hh - 5, class: 'tk', 'text-anchor': 'end' }, X.shX + ' = ' + String(d).replace('-', '−'));
    return H('div', { class: 'em-pl one' }, svg, H('p', { class: 'tr-note-small' }, p.pos.mode === 'rope' ? X.shR : X.shN));
  }

  function netSvg(p, t, key, o = {}) {
    const lang = o.lang || 'ru';
    const cx = { p, lang, X: TX(lang), known: o.known, onPick: o.onPick, width: o.width, pair: o.pair || pairsOf(p)[0] };
    const v = viewOf(p, o.view);
    return v === 'plane' ? plane(p, key, cx) : v === 'shift' ? shiftView(p, key, cx) : matrices(p, key, cx);
  }

  /* ------------------------------------ рисунок задачи ------------------------------------ */
  function mount(host, p, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const el = H('div', { class: 'nn-fig em-fig' });
    host.replaceChildren(el);
    const fig = MC.fig.shell(el, { kicker: X.kicker, title: X.title });
    const pref = Object.assign({ view: 'main' }, MC.storage.get('embedder-view', {}) || {});
    const views = VIEWS(p);
    let view = viewOf(p, pref.view);
    let pr = 0;
    const pairs = p.kind === 'cooc' ? [[1, 2]] : pairsOf(p);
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
    const seg = segOf(X.view, views.map((v) => [v, X[v]]), (v) => { view = v; MC.storage.set('embedder-view', { view }); draw(); });
    const segP = segOf(X.axes, pairs.map((q, i) => [i, q.join('–')]), (v) => { pr = v; draw(); });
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
      segP.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.v === pr)));
      segP.hidden = view !== 'plane' || pairs.length < 2;
      const ae = root.document.activeElement;
      const f = ae && wrap.contains(ae) ? ae.getAttribute('data-q') : null;
      w0 = wrap.clientWidth;
      wrap.replaceChildren(netSvg(p, 0, key, { lang, known, view, pair: pairs[pr], width: (w0 || 560) - 2, onPick: (nm, at0) => MC.nnSym.open(nm, sym(), at0) }));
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

  MC.embViews = { mount, netSvg, cellOf, knownFn, keysOf, frame, stepOf, vecsAt, cosPairs, LEG, cosOf, pairsOf, VIEWS, shiftCurve, dimOf, nf, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
