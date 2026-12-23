/* =====================================================================================
 * Тренажёр «Функции потерь»: 3D-модель задачи (MC.loss3D) — поверхность потерь над двумя числами задачи, MC.Plot3D.
 *
 *   axesOf(p)      — какие пары осей есть: два обучаемых параметра; один вес и номер шага; z и смесь MSE–BCE; два числа p и q.
 *   scene(p, n, i) — {f, x, y, z, labels, at, g, to, floor}: функция высоты, пределы, точка, наклоны по осям, точка после шага.
 *   Высота и наклоны — те же, что считает движок (MC.loss), поэтому сходятся с листом и карточками. Работает в Node.
 *   mount(p, ctx)  — блок «Поверхность потерь в 3D» под шагами задачи: вращение, выбор осей и итерации, показ по шагам
 *   (точка → наклон по каждой оси → градиент → шаг). Пока градиент не найден, стрелок нет.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const LS = MC.loss;
  const V = MC.lossViews;
  const { split, ix } = MC.lossTexts;
  const LG = ['ru', 'en', 'uz'];
  const TXT = split({
    title: ['Поверхность потерь в 3D', 'The loss surface in 3D', 'Yo‘qotish sirti 3D da'], sub: ['высота — потери, стрелки — куда они растут и куда идёт шаг', 'the height is the loss, the arrows show where it grows and where the step goes', 'balandlik — yo‘qotish, strelkalar — u qayerga o‘sadi va qadam qayerga boradi'],
    axes: ['Оси', 'Axes', 'O‘qlar'], iter: ['Шаг обучения', 'Training step', 'O‘qitish qadami'], alt: ['Поверхность потерь с точкой текущих чисел задачи', 'The loss surface with the point of the current numbers of the problem', 'Masaladagi joriy sonlar nuqtasi bilan yo‘qotish sirti'],
    keys: ['Вращайте мышью, пальцем или стрелками; двойной щелчок возвращает исходный вид.', 'Rotate with the mouse, a finger or the arrow keys; a double click restores the view.', 'Sichqoncha, barmoq yoki strelkalar bilan aylantiring; ikki marta bosish dastlabki ko‘rinishni qaytaradi.'],
    shut: ['Наклоны и шаг появятся, когда вы найдёте градиент.', 'The slopes and the step will appear once you have found the gradient.', 'Qiyaliklar va qadam gradiyentni topganingizda paydo bo‘ladi.'], open: ['Показать градиент', 'Show the gradient', 'Gradiyentni ko‘rsatish'], warn: ['Шаги станут подсмотренными: минус звезда.', 'The steps become peeked at: minus a star.', 'Qadamlar ko‘rib olingan bo‘ladi: bitta yulduz kamayadi.'],
    sP: ['Точка', 'Point', 'Nuqta'], sX: [(a) => 'Наклон по ' + a, (a) => 'Slope along ' + a, (a) => a + ' bo‘yicha qiyalik'], sG: ['Градиент', 'Gradient', 'Gradiyent'], sU: ['Шаг', 'Step', 'Qadam'], stepN: ['шаг', 'step', 'qadam'], mix: ['доля BCE', 'share of BCE', 'BCE ulushi'],
    dP: [(o) => `Сейчас $${o.x}$, $${o.y}$, высота $L=${o.L}$.`, (o) => `Now $${o.x}$, $${o.y}$, the height is $L=${o.L}$.`, (o) => `Hozir $${o.x}$, $${o.y}$, balandlik $L=${o.L}$.`],
    dA: [(o) => o.s ? `Меняем только эту ось: наклон $${o.g}$, потери растут ${o.s > 0 ? 'к большим' : 'к меньшим'} значениям.` : 'По этой оси наклона нет.', (o) => o.s ? `Only this axis changes: the slope is $${o.g}$, the loss grows towards ${o.s > 0 ? 'larger' : 'smaller'} values.` : 'There is no slope along this axis.', (o) => o.s ? `Faqat shu o‘q o‘zgaradi: qiyalik $${o.g}$, yo‘qotish ${o.s > 0 ? 'katta' : 'kichik'} qiymatlar tomonga o‘sadi.` : 'Bu o‘q bo‘yicha qiyalik yo‘q.'],
    dG: ['Оранжевая стрелка собирает оба наклона: в эту сторону потери растут быстрее всего.', 'The orange arrow joins both slopes: the loss grows fastest this way.', 'To‘q sariq strelka ikkala qiyalikni birlashtiradi: yo‘qotish shu tomonga eng tez o‘sadi.'],
    dU: [(o) => `Синяя точка — после шага: $L$ было $${o.L}$, над новой точкой $${o.L1}$.` + (o.up ? ' Шаг слишком велик, потери выросли.' : ''), (o) => `The blue point is after the step: $L$ was $${o.L}$, above the new point it is $${o.L1}$.` + (o.up ? ' The step is too large, the loss has grown.' : ''), (o) => `Ko‘k nuqta — qadamdan keyin: $L$ $${o.L}$ edi, yangi nuqta ustida $${o.L1}$.` + (o.up ? ' Qadam juda katta, yo‘qotish oshdi.' : '')],
    dPath: ['По одной оси — вес, по другой — номер шага. Долина одна и та же, а точки показывают, как вес к ней спускается.', 'One axis is the weight, the other the number of the step. The valley is the same everywhere, and the points show how the weight goes down to it.', 'Bir o‘qda — vazn, ikkinchisida — qadam raqami. Vodiy hamma joyda bir xil, nuqtalar esa vazn unga qanday tushishini ko‘rsatadi.'],
    dMix: ['С одного края чистая MSE, с другого — BCE. У MSE далеко от ответа плато, у BCE там склон.', 'One edge is pure MSE, the other BCE. Far from the answer MSE has a plateau, while BCE has a slope there.', 'Bir chetda sof MSE, ikkinchisida BCE. MSE da javobdan uzoqda plato, BCE da esa u yerda qiyalik bor.'],
    dKl: ['Высота — $KL(p\\,\\|\\,q)$. Дно долины — точки, где $q$ совпало с $p$: там расхождение равно нулю.', 'The height is $KL(p\\,\\|\\,q)$. The bottom of the valley is where $q$ equals $p$: the divergence is zero there.', 'Balandlik — $KL(p\\,\\|\\,q)$. Vodiy tubi — $q$ va $p$ mos kelgan nuqtalar: u yerda tafovut nolga teng.'],
  });
  const TX = (lang) => TXT[LG[ix(lang)]];
  const fin = (v) => (Number.isFinite(v) ? v : 0);

  /** Пары осей: [{k, a, b}]; у задач с тремя и более параметрами — соседние пары, не больше шести. */
  function axesOf(p) {
    if (p.kind === 'versus') return [{ k: 'mix' }];
    if (p.kind === 'dist') return [{ k: p.dist.p.length === 2 ? 'pq' : 'qq' }];
    const ids = V.paramsOf(p);
    if (ids.length === 1) return [{ k: 'path', a: ids[0] }];
    const out = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (j === i + 1 || ids.length <= 4) out.push({ k: 'two', a: ids[i], b: ids[j] });
    return out.slice(0, 6);
  }
  function kl(p, q) { return p.reduce((s, v, i) => s + (v > 0 ? v * Math.log(v / q[i]) : 0), 0); }
  /** Пределы оси: точка и место после шага внутри, минимум полтора в каждую сторону. */
  const span = (x0, x1) => { const r = Math.max(1.5, Math.min(6, Math.abs(x1 - x0) * 1.4)); return [x0 - r, x0 + r]; };

  function scene(p, n, i) {
    const A = axesOf(p)[i || 0];
    if (A.k === 'mix') {
      const s = p.versus;
      const r = Math.max(6, Math.abs(s.z) + 1);
      const f = (z, m) => (1 - m) * LS.CF.mse.f(z, s.y, s) + m * LS.CF.bce.f(z, s.y, s);
      return { A, f, x: [-r, r], y: [0, 1], labels: { x: 'z', y: 'mix' }, at: [s.z, 1], g: [LS.CF.bce.d(s.z, s.y, s), 0], to: null, also: [[s.z, 0]] };
    }
    if (A.k === 'pq') {
      const f = (a, b) => kl([a, 1 - a], [b, 1 - b]);
      return { A, f, x: [0.03, 0.97], y: [0.03, 0.97], labels: { x: 'p₁', y: 'q₁' }, at: [p.dist.p[0], p.dist.q[0]], g: null, to: null };
    }
    if (A.k === 'qq') {
      const [P, Q] = [p.dist.p, p.dist.q];
      const rest = Q.slice(2).reduce((s, v) => s + v, 0);
      const at = (a, b, r) => kl(P, [a, b].concat(Q.slice(2).map((v) => (v / rest) * r)));
      // остальным исходам остаётся 1 − q₁ − q₂; за диагональю распределений нет — туда поверхность уходит вверх и срезается
      const f = (a, b) => { const r = 1 - a - b; return r >= 0.01 ? at(a, b, r) : at(a, b, 0.01) + (0.01 - r) * 100; };
      return { A, f, x: [0.03, 0.95], y: [0.03, 0.95], labels: { x: 'q₁', y: 'q₂' }, at: [Q[0], Q[1]], g: null, to: null };
    }
    const sl = V.sliceOf(p, n, A.a);
    if (A.k === 'path') {
      const N = p[p.kind].steps;
      const T = Math.max(2, N);
      const pts = Array.from({ length: N + 1 }, (_, k) => LS.modelOf(p, k)).map((M, k) => [M.g[A.a], k]);
      const xs = pts.map((q) => q[0]).concat(sl.xr);
      return { A, f: (w) => sl.f(w), x: [Math.min(...xs), Math.max(...xs)], y: [0, T], labels: { x: V.plain(sl.M, A.a), y: 'n' }, at: [sl.x0, n], g: [sl.g, 0], to: n < N ? [sl.x1, n + 1] : null, path: pts };
    }
    const s = V.spec(p, n);
    const sb = V.sliceOf(p, n, A.b);
    const f = (u, v) => {
      const q = LS.clone(s);
      const net = V.netOf(p.kind, q);
      LS.slot(p.kind, net, A.a).set(u);
      LS.slot(p.kind, net, A.b).set(v);
      try { return LS.runOf({ kind: p.kind, id: 'surf', [p.kind]: q }, 0)[0].g.L; } catch (e) { return NaN; }
    };
    return { A, f, x: span(sl.x0, sl.x1), y: span(sb.x0, sb.x1), labels: { x: V.plain(sl.M, A.a), y: V.plain(sl.M, A.b) }, at: [sl.x0, sb.x0], g: [sl.g, sb.g], to: n < p[p.kind].steps ? [sl.x1, sb.x1] : null };
  }
  /** Сетка высот: поверхность рисуется по ней, движок не вызывается в каждом кадре. */
  function grid(S, n) {
    const Z = Array.from({ length: n + 1 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => S.f(S.x[0] + ((S.x[1] - S.x[0]) * i) / n, S.y[0] + ((S.y[1] - S.y[0]) * j) / n)));
    const all = Z.flatMap((row, j) => row.filter((v, i) => Number.isFinite(v) && !(S.A.k === 'qq' && S.x[0] + ((S.x[1] - S.x[0]) * i) / n + S.y[0] + ((S.y[1] - S.y[0]) * j) / n > 0.97)));
    const need = [S.f(...S.at)].concat(S.to ? [S.f(...S.to)] : []).filter(Number.isFinite);
    const lo = Math.min(...all, ...need);
    const srt = all.slice().sort((a, b) => a - b);
    const top = Math.max(...all);
    // края целиком, пока точка задачи не теряется внизу; иначе срезаем самые высокие углы
    const hi = top - lo <= 5 * (Math.max(...need) - lo) ? top : Math.max(Math.max(...need) + (Math.max(...need) - lo) * 0.15, Math.min(srt[srt.length - 1], Math.max(srt[Math.floor(srt.length * 0.85)], lo + 0.05)));
    const f = (x, y) => {
      const u = Math.max(0, Math.min(n - 1e-9, ((x - S.x[0]) / (S.x[1] - S.x[0])) * n));
      const v = Math.max(0, Math.min(n - 1e-9, ((y - S.y[0]) / (S.y[1] - S.y[0])) * n));
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [a, b] = [u - i, v - j];
      return Z[j][i] * (1 - a) * (1 - b) + Z[j][i + 1] * a * (1 - b) + Z[j + 1][i] * (1 - a) * b + Z[j + 1][i + 1] * a * b;
    };
    return { f, z: [lo, hi > lo ? hi : lo + 1] };
  }

  function mount(p, o = {}) {
    if (!p || !LS.KINDS.includes(p.kind) || o.exam || !root.document || !MC.Plot3D) return null;
    const H = MC.h;
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const K = MC.lossKit;
    const pref = Object.assign({ open: false }, MC.storage.get('loss-3d', {}) || {});
    const known = V.knownFn(p);
    const D = LS.dataOf(p);
    const AX = axesOf(p);
    const train = LS.trainable(p.kind);
    const N = train ? p[p.kind].steps : 0;
    const ui = { n: 0, i: 0 };
    const el = H('details', { class: 'nn-sheet ls-3d' });
    if (pref.open) el.open = true;
    const box = H('div', { class: 'nn-sheet-in ls-3d-in' });
    el.append(H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, X.title), H('span', { class: 'tr-note-small' }, ' — ' + X.sub)), box);
    /** Шаги ленты, где найдены нужные числа: градиент и — для точки после шага — обновление. */
    const nm = (id) => MC.lossQ.graph(p).at.get(LS.modelOf(p, ui.n).gName(id)[0]);
    const gKeys = (S) => (train ? [S.A.a, S.A.b].filter(Boolean).map((id) => nm(id)).filter(Boolean).map((q) => q.step) : D.steps.map((s) => s.key));
    const nfx = (v) => K.tex(v, lang, 4);
    let plot = null;
    let tl = null;
    let ro = null;
    let w0 = 0;
    const seg = (label, opts, get, set) => H('div', { class: 'ct-ctl' }, H('span', { class: 'ct-lbl' }, label), H('div', { class: 'tr-seg ct-seg', role: 'radiogroup', 'aria-label': label }, opts.map(([v, t]) => { const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(get() === v) }, t); b.addEventListener('click', () => { set(v); render(); }); return b; })));

    function render() {
      if (!el.open) return;
      if (tl && tl.pause) tl.pause();
      const S = scene(p, ui.n, ui.i);
      const keys = [...new Set(gKeys(S))].filter(Boolean);
      const see = !S.g || keys.every((k) => known(k));
      const stage = H('div', { class: 'ls-stage' });
      const M = train ? LS.modelOf(p, ui.n) : null;
      const kids = [];
      if (AX.length > 1) kids.push(seg(X.axes, AX.map((a, i) => [i, V.plain(M, a.a) + ', ' + V.plain(M, a.b)]), () => ui.i, (v) => { ui.i = v; }));
      if (N > 0) kids.push(seg(X.iter, Array.from({ length: N + 1 }, (_, i) => [i, String(i)]).filter(([i]) => i === 0 || known((LS.updStep(D.it[i] || { first: {} }, S.A.a)) || 'none')), () => ui.n, (v) => { ui.n = v; }));
      box.replaceChildren(...[kids.length ? H('div', { class: 'ls-ctl row' }, kids) : null, stage].filter(Boolean));
      const W = Math.min(760, stage.clientWidth || 640);
      w0 = stage.clientWidth;
      const G = grid(S, W < 460 ? 22 : 30);
      const names = { x: S.labels.x, y: S.labels.y === 'mix' ? X.mix : S.labels.y === 'n' ? X.stepN : S.labels.y, z: p.kind === 'dist' ? 'KL' : 'L' };
      const cx = (v) => Math.max(S.x[0], Math.min(S.x[1], v));
      const cy = (v) => Math.max(S.y[0], Math.min(S.y[1], v));
      const top = (v) => Math.min(G.z[1], fin(v));
      const L0 = S.f(...S.at);
      const st = [{ key: 'p', label: X.sP, dur: 1, detail: [X.dP({ x: names.x + '=' + nfx(S.at[0]), y: names.y.replace(/ /g, '\\ ') + '=' + nfx(S.at[1]), L: nfx(L0) }), { mix: X.dMix, path: X.dPath, pq: X.dKl, qq: X.dKl }[S.A.k] || ''].join(' ').trim() }];
      if (['mix', 'path', 'pq', 'qq'].includes(S.A.k)) st[0].detail = st[0].detail.replace(/\$([a-zA-Zа-яА-Я‘’ \\]{3,})=/g, '$\\text{$1}=').replace(/\\text\{([^}]*)\}/g, (m, t) => '\\text{' + t.replace(/\\ /g, ' ') + '}');
      if (S.g && see) {
        const ax = [[names.x, S.g[0]], [names.y, S.g[1]]].slice(0, S.A.k === 'two' ? 2 : 1);
        ax.forEach(([a, g], i) => st.push({ key: 'a' + i, label: X.sX(a), dur: 1.4, detail: X.dA({ g: nfx(g), s: Math.abs(g) < 1e-9 ? 0 : g }) }));
        if (S.A.k === 'two') st.push({ key: 'g', label: X.sG, dur: 1.2, detail: X.dG });
        const seeU = S.to && known(LS.updStep(D.it[ui.n + 1] || { first: {} }, S.A.a) || 'none');
        if (seeU) { const L1 = S.f(...S.to); st.push({ key: 'u', label: X.sU, dur: 1.6, detail: X.dU({ L: nfx(L0), L1: nfx(L1), up: L1 > L0 + 1e-9 }) }); }
      }
      let now = null;
      plot = new MC.Plot3D(stage, { width: W, height: Math.round(W * (W < 460 ? 0.95 : 0.64)), x: S.x, y: S.y, z: G.z, label: X.alt, labels: names, onview: () => paint(now) });
      plot.setSurface(G.f, { n: W < 460 ? 22 : 30, clip: true });
      const lev = Array.from({ length: 8 }, (_, i) => G.z[0] + (G.z[1] - G.z[0]) * ((i + 0.6) / 8) ** 1.6);
      const iso = MC.Plot3D.isolines((x, y) => { const v = G.f(x, y); return Number.isFinite(v) ? v : G.z[1] * 2; }, S.x, S.y, lev, 40);
      function paint(s) {
        now = s;
        const i = s ? s.index : 0;
        const u = s ? s.u : 1;
        const idx = (k) => st.findIndex((q) => q.key === k);
        const pr = (k) => { const j = idx(k); return j < 0 || j > i ? 0 : j < i ? 1 : u; };
        plot.begin();
        iso.forEach((q) => plot.floorPath(q.segs, 'p3-contour'));
        const [a, b] = S.at;
        const lx = (S.x[1] - S.x[0]) * 0.26;
        const ly = (S.y[1] - S.y[0]) * 0.26;
        const curve = (fx) => plot.line3(Array.from({ length: 41 }, (_, k) => { const q = fx(k / 40); const v = S.f(...q); return v <= G.z[1] ? [q[0], q[1], v] : null; }), 'curve faint', { bias: 0.12 });
        if (idx('a0') >= 0 && i >= idx('a0')) curve((t) => [S.x[0] + (S.x[1] - S.x[0]) * t, b]);
        if (idx('a1') >= 0 && i >= idx('a1')) curve((t) => [a, S.y[0] + (S.y[1] - S.y[0]) * t]);
        if (S.path) S.path.filter((q) => q[1] <= ui.n).forEach((q) => plot.dot3(q[0], q[1], top(S.f(q[0])), 'ink', 3.5, { bias: 0.3 }));
        (S.also || []).forEach((q) => plot.dot3(q[0], q[1], top(S.f(...q)), 'ink', 5, { bias: 0.3 }));
        if (S.g && see) {
          const [sx, sy] = S.g.map((v) => (Math.abs(v) < 1e-9 ? 0 : Math.sign(v)));
          const along = (q, r) => plot.arrow3([a, b, top(L0)], [q, r, top(S.f(q, r))], 'warm ls-thin');
          if (pr('a0') && sx) plot.floorArrow(a, b, cx(a + sx * lx * pr('a0')), b, 'warm ls-thin');
          if (pr('a0') && sx) along(cx(a + sx * lx * pr('a0')), b);
          if (pr('a1') && sy) plot.floorArrow(a, b, a, cy(b + sy * ly * pr('a1')), 'warm ls-thin');
          if (pr('a1') && sy) along(a, cy(b + sy * ly * pr('a1')));
          if (pr('g')) {
            const len = Math.max(Math.abs(S.g[0]) / lx, Math.abs(S.g[1]) / ly);
            if (len > 1e-9) { const q = [cx(a + (S.g[0] / len) * pr('g')), cy(b + (S.g[1] / len) * pr('g'))]; plot.floorArrow(a, b, q[0], q[1], 'warm'); plot.arrow3([a, b, top(L0)], [q[0], q[1], top(S.f(...q))], 'warm'); }
          }
          if (pr('u') && S.to) {
            const q = [a + (S.to[0] - a) * pr('u'), b + (S.to[1] - b) * pr('u')];
            plot.floorArrow(a, b, cx(q[0]), cy(q[1]), 'accent');
            plot.arrow3([a, b, top(L0)], [cx(q[0]), cy(q[1]), top(S.f(...q))], 'accent');
            plot.line3(Array.from({ length: 21 }, (_, k) => { const m = [a + (q[0] - a) * (k / 20), b + (q[1] - b) * (k / 20)]; return [m[0], m[1], top(S.f(...m))]; }), 'curve accent', { bias: 0.3 });
            plot.dot3(q[0], q[1], top(S.f(...q)), 'accent', 5, { bias: 0.5 });
          }
        }
        plot.line3([[a, b, G.z[0]], [a, b, top(L0)]], 'curve faint dash');
        plot.floorDot(a, b, 'warm', 3.5);
        plot.dot3(a, b, top(L0), 'warm', 6, { bias: 0.5 });
        plot.render();
      }
      tl = null;
      if (st.length > 1) { tl = MC.Plot3D.timeline({ stages: st, paint, host: stage }); box.append(tl.el); tl.refresh(); } else { paint(null); box.append(H('p', { class: 'ls-lead' }, MC.fig.rich(st[0].detail))); }
      if (S.g && !see) box.append(H('div', { class: 'nn-wbw-shut' }, H('p', { class: 'wbw-kind' }, X.shut), o.reveal ? H('div', { class: 'nn-wbw-shut-b' }, MC.ui.button(X.open, { small: true, icon: 'eye', onclick: () => { o.reveal(keys); render(); } }), H('span', { class: 'tr-note-small' }, X.warn)) : null));
      box.append(H('p', { class: 'tr-note-small' }, X.keys));
      if (root.ResizeObserver) { if (ro) ro.disconnect(); ro = new root.ResizeObserver(() => { if (stage.clientWidth && Math.abs(stage.clientWidth - w0) > 4) render(); }); ro.observe(stage); }
    }
    el.addEventListener('toggle', () => { pref.open = el.open; MC.storage.set('loss-3d', pref); if (el.open) render(); });
    if (el.open) root.requestAnimationFrame(render);
    return { el, update: () => { if (el.open && el.isConnected) render(); }, destroy: () => { if (ro) ro.disconnect(); if (tl && tl.pause) tl.pause(); } };
  }
  MC.loss3D = { axesOf, scene, grid, mount, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
