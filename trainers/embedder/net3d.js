/* =====================================================================================
 * Тренажёр «Embedder»: 3D-модель (MC.emb3D) — SVG-сцена на камере MC.cam3d.
 *
 * Два вида:
 *   «Матрицы»      — bars(p, key, ok, lang, narrow): таблицы расчёта брусками, высота — величина числа, цвет — знак;
 *                    слева направо по ходу счёта (на узком экране — от дальних к ближним), параметры — в глубине;
 *   «Пространство» — space(p, key, ok, lang): векторы стрелками. d ≥ 3 — три координаты; d = 2 — векторы лежат на полу, а высота
 *                    над концом вектора — его скалярное произведение с опорным вектором: все высоты лежат на одной плоскости.
 *   scene(...) → {boxes: [{id, g, x, y, z, w, h, d, cls, label, q}], arrows: [{id, g, to, from, cls, label, old}], groups, labels, floor, plane}
 *     — чистая функция (тест: бруски не пересекаются, всё в кадре). x — вправо, y — вверх, z — к зрителю.
 * Числа нерешённых шагов не показываются. «Шаги» — общий проигрыватель MC.anim.timeline.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const C3 = MC.cam3d;
  const EM = MC.emb;
  const { ix, split } = MC.embTexts;
  const H = (...a) => MC.h(...a);
  const FOV = 0.42;
  const PITCH = 1.9; // шаг строк по глубине: дальняя строка видна за ближней
  const HMAX = 1.5;
  const VIEW = { d3: { yaw: -0.46, pitch: 0.62 }, front: { yaw: 0, pitch: 0.14 }, top: { yaw: 0, pitch: 1.25 } };
  const VIEW_N = { ...VIEW, d3: { yaw: -0.16, pitch: 0.8 } }; // узкий экран: кадр высокий, поэтому смотрим круче и почти прямо
  const GAP = 0.12;
  const LG = ['ru', 'en', 'uz'];
  const TXT = split({
    title: ['3D-модель', '3D model', '3D model'], sub: ['таблицы брусками и векторы в пространстве', 'tables as blocks and vectors in space', 'jadvallar g‘ishtchalar bilan va fazodagi vektorlar'],
    steps: ['Шаги', 'Steps', 'Qadamlar'], open: ['Весь рисунок', 'The whole figure', 'Butun rasm'], view: ['Ракурс', 'Angle', 'Rakurs'], d3: ['3D', '3D', '3D'], front: ['Спереди', 'Front', 'Oldidan'], top: ['Сверху', 'Top', 'Yuqoridan'],
    what: ['Что показать', 'What to show', 'Nimani ko‘rsatish'], bars: ['Матрицы', 'Matrices', 'Matritsalar'], space: ['Пространство', 'Space', 'Fazo'],
    plus: ['Приблизить', 'Zoom in', 'Yaqinlashtirish'], minus: ['Отдалить', 'Zoom out', 'Uzoqlashtirish'], home: ['Показать целиком', 'Show everything', 'To‘liq ko‘rsatish'],
    keys: ['Тянуть — вращать, Shift + тянуть — сдвигать, Ctrl + колесо или щипок — приближать; ← → ↑ ↓ — поворот, + − — масштаб, 0 — целиком, Esc — назад.', 'Drag to rotate, Shift + drag to move, Ctrl + wheel or pinch to zoom; ← → ↑ ↓ rotate, + − zoom, 0 fits, Esc goes back.', 'Tortish — aylantirish, Shift + tortish — surish, Ctrl + g‘ildirak yoki chimchilash — yaqinlashtirish; ← → ↑ ↓ — burish, + − — masshtab, 0 — sig‘dirish, Esc — orqaga.'],
    drag: ['Щёлкните по модели, чтобы приближать колесом', 'Click the model to zoom with the wheel', 'G‘ildirak bilan yaqinlashtirish uchun modelni bosing'], card: ['Карточка величины', 'Card of the quantity', 'Kattalik kartochkasi'], wait: ['Это число нерешённого шага.', 'This is a number of an unsolved step.', 'Bu yechilmagan qadam soni.'],
    aboutB: ['Каждый брусок — одно число. Высота показывает величину внутри своей таблицы, цвет — знак. В обратном проходе на тех же местах стоят градиенты, в обновлении — новые значения.', 'Every block is one number. Its height shows the size within its table, the colour shows the sign. In the backward pass the same places hold gradients, in the update they hold the new values.', 'Har bir g‘ishtcha — bitta son. Balandligi o‘z jadvalidagi kattalikni, rangi ishorani ko‘rsatadi. Orqaga yo‘lda shu joylarda gradiyentlar, yangilashda yangi qiymatlar turadi.'],
    aboutC: ['Город соседств: высота бруска — число или PPMI пары слов. Две последние таблицы — строки-эмбеддинги и их косинус.', 'A city of co-occurrences: the height of a block is the count or the PPMI of a pair of words. The last tables are the embedding rows and their cosine.', 'Qo‘shniliklar shahri: g‘ishtcha balandligi — so‘zlar juftligining soni yoki PPMI. Oxirgi jadvallar — embedding satrlari va ularning kosinusi.'],
    aboutS: ['Векторы слов в трёх координатах. Похожие направления — большой косинус. После обновления видно, кто повернулся и куда.', 'The word vectors in three coordinates. Similar directions mean a large cosine. After the update you can see who turned and where.', 'So‘z vektorlari uch koordinatada. O‘xshash yo‘nalish — katta kosinus. Yangilashdan keyin kim qayoqqa burilgani ko‘rinadi.'],
    aboutP: [(a) => 'Векторы лежат на полу, а столбик над концом вектора — его скалярное произведение с вектором «' + a + '». Все столбики упираются в одну наклонную плоскость: оценка меняется линейно и быстрее всего растёт в направлении этого вектора.', (a) => 'The vectors lie on the floor and the post over the tip of a vector is its dot product with the vector “' + a + '”. All the posts touch one tilted plane: the score changes linearly and grows fastest in the direction of this vector.', (a) => 'Vektorlar polda yotadi, vektor uchidagi ustuncha esa uning «' + a + '» vektori bilan skalyar ko‘paytmasi. Barcha ustunchalar bitta qiya tekislikka tegadi: baho chiziqli o‘zgaradi va shu vektor yo‘nalishida eng tez o‘sadi.'],
    dot: [(a) => 'произведение с ' + a, (a) => 'dot product with ' + a, (a) => a + ' bilan ko‘paytma'], len: ['длина', 'length', 'uzunlik'], cos: [(a) => 'косинус с ' + a, (a) => 'cosine with ' + a, (a) => a + ' bilan kosinus'], old: ['было', 'before', 'avval'], coord: ['координаты', 'coordinates', 'koordinatalar'],
    ofd: ['Показаны первые три координаты.', 'The first three coordinates are shown.', 'Dastlabki uch koordinata ko‘rsatilgan.'], empty: ['Векторы появятся, когда будут решены их шаги.', 'The vectors will appear when their steps are solved.', 'Vektorlar qadamlari yechilganda paydo bo‘ladi.'],
  });
  LG.forEach((l) => { TXT[l].views = { d3: TXT[l].d3, front: TXT[l].front, top: TXT[l].top }; });
  const TX = (lang) => TXT[LG[ix(lang)]];
  const V = () => MC.embViews;

  /* ------------------------------------ матрицы брусками ------------------------------------ */
  function bars(p, key, ok, lang, narrow) {
    const F = V().frame(p, key, ok);
    const { M, s } = F;
    const boxes = [];
    const groups = [];
    const labels = [];
    const hot = new Set(s.fields.map((f) => f.name));
    // столбцы: параметры (side) стоят в глубине за тем, на что умножаются
    const cols = [];
    M.blocks.forEach((b) => { if (b.side && cols.length) cols[cols.length - 1].push(b); else cols.push([b]); });
    let z0 = 0;
    const put = (b, x, z1) => {
      const grad = F.ph === 'bw' && b.gstage;
      const all = b.rows.flatMap((r) => r.ids).filter(Boolean).map((id) => V().cellOf(p, F, b, id));
      const mx = Math.max(1e-9, ...all.filter((c) => c.open).map((c) => Math.abs(c.v)));
      const R = b.rows.length;
      const name = b.title[ix(lang)];
      groups.push({ id: b.key, name });
      b.rows.forEach((r, i) => {
        const z = z1 - (R - 1 - i) * PITCH;
        r.ids.forEach((id, j) => {
          if (!id) return;
          const c = V().cellOf(p, F, b, id);
          const h = c.open ? 0.12 + (HMAX * Math.abs(c.v)) / mx : 0.3;
          boxes.push({ id: b.key + '.' + id, g: b.key, x: x + j + 0.5, y: h / 2, z, w: 1 - GAP, h, d: 1 - GAP, v: c.v, open: c.open, cls: (!c.open ? 'unk' : c.v < 0 ? 'neg' : 'pos') + (c.name && hot.has(c.name) ? ' hot' : '') + (r.off ? ' idle' : ''), label: c.open ? V().nf(c.v, lang, Math.abs(c.v) >= 100 ? 0 : 2) : '?', q: c.name, tip: name + (r.label ? ' · ' + r.label : '') });
        });
        if (r.label) labels.push({ text: String(r.label), at: [x - 0.25, 0.1, z], g: b.key, end: true });
      });
      labels.push({ text: (grad ? '∂L: ' : '') + name, at: [x + Math.max(...b.rows.map((r) => r.ids.length)) / 2, 0, z1 + 1.05], g: b.key, mid: true, head: true });
      return R * PITCH;
    };
    const wOf = (b) => Math.max(...b.rows.map((r) => r.ids.length));
    const lOf = (b) => Math.max(0, ...b.rows.map((r) => String(r.label || '').length)) * 0.26;
    // ряды: длинная цепочка таблиц переносится ближе к зрителю, иначе бруски получились бы крошечными
    const C = cols.map((c) => {
      const tw = (b) => b.title[ix(lang)].length * 0.2; // ширина заголовка под таблицей
      const left = Math.max(...c.map(lOf));
      const w = Math.max(...c.map(wOf), Math.min(7, Math.max(...c.map(tw))));
      return { c, left, w, full: left + w + 1, deep: c.reduce((a, b) => a + b.rows.length * PITCH + 1.6, 0) };
    });
    // перенос по ширине lim; из всех ширин берётся та, при которой сцена в кадре крупнее всего
    const wrap = (lim) => {
      const out = [];
      let used = Infinity;
      C.forEach((q) => { if (used + q.full > lim + 1e-9) { out.push([]); used = 0; } out[out.length - 1].push(q); used += q.full; });
      return out;
    };
    const sum = (line) => line.reduce((a, q) => a + q.full, 0);
    const V0 = narrow ? { sin: 0.72, cos: 0.7, hw: 1.15 } : { sin: 0.58, cos: 0.81, hw: 0.45 }; // наклон камеры и отношение сторон кадра
    const cost = (R) => Math.max(...R.map(sum), (R.reduce((a, line) => a + Math.max(...line.map((q) => q.deep)) + 1, 0) * V0.sin + HMAX * V0.cos) / V0.hw);
    const rows = C.flatMap((_, a) => C.slice(a).map((__, b) => wrap(sum(C.slice(a, a + b + 1))))).reduce((a, b) => (cost(b) < cost(a) - 1e-9 ? b : a), [C]);
    rows.forEach((line, r) => {
      if (r) z0 += Math.max(...line.map((q) => q.deep)) + 1;
      let x0 = 0;
      line.forEach(({ c, left, w }) => {
        x0 += left;
        let z = z0;
        c.forEach((b) => { z -= put(b, x0 + (w - wOf(b)) / 2, z) + 1.6; });
        x0 += w + 1;
      });
    });
    return { boxes, arrows: [], groups, labels };
  }

  /* ------------------------------------ пространство векторов ------------------------------------ */
  /** Опорный вектор для высоты при d = 2: {v, label} или null. */
  function anchorOf(p, list, F) {
    const by = (k) => list.find((q) => q.key === k);
    if (p.kind === 'lookup') { const c = p.lookup.W[0].length > 1 ? p.lookup.y : 1; return { v: p.lookup.W.map((_, i) => F.M.g['W' + (i + 1) + '_' + c]), label: 'w' + (p.lookup.W[0].length > 1 ? EM.sbn(c) : '') }; }
    const q = p.kind === 'pos' ? by(p.pos.mode === 'sin' ? 'p1' : 'qr') : p.kind === 'contrast' ? by('a1') : list.find((z) => z.cls === 'h');
    return q ? { v: q.all, label: q.label, key: q.key } : null;
  }
  function space(p, key, ok, lang) {
    const dim = V().dimOf(p);
    const { list, F } = V().vecsAt(p, key, ok, [1, 2]);
    const flat = dim === 2;
    const A = flat ? anchorOf(p, list, F) : null;
    const mx = Math.max(1e-6, ...list.flatMap((q) => (q.all0 ? q.all.concat(q.all0) : q.all).slice(0, 3).map(Math.abs)), A ? Math.max(...A.v.map(Math.abs)) * 0.6 : 0);
    const k = 3 / mx;
    const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
    const hs = A ? list.map((q) => dot(q.all, A.v)) : [];
    const kh = A ? 2 / Math.max(1e-6, ...hs.map(Math.abs)) : 0;
    const pt = (v) => (flat ? [v[0] * k, 0, -v[1] * k] : [v[0] * k, v[2] * k, -v[1] * k]);
    const arrows = list.map((q, i) => ({
      id: 'v.' + q.key, g: 'v', key: q.key, from: [0, 0, 0], to: pt(q.all), old: q.all0 ? pt(q.all0) : null, cls: q.cls, thin: !!q.thin, label: q.label, all: q.all, all0: q.all0,
      post: A ? [pt(q.all)[0], hs[i] * kh, pt(q.all)[2]] : null, dot: A ? hs[i] : null, cos: A && !(q.key === A.key) ? V().cosOf(q.all, A.v) : null,
    }));
    const E = 3.4;
    // плоскость оценок — только над концами векторов: на весь пол она закрыла бы кадр
    const side = (c) => { const v = arrows.map((a) => a.to[c]).concat(0); return [Math.max(-E, Math.min(...v) - 0.35), Math.min(E, Math.max(...v) + 0.35)]; };
    const [px, pz] = [side(0), side(2)];
    const plane = A ? [[px[0], pz[0]], [px[1], pz[0]], [px[1], pz[1]], [px[0], pz[1]]].map(([x, z]) => [x, (dot([x / k, -z / k], A.v)) * kh, z]) : null;
    return { boxes: [], arrows, groups: [], labels: [], plane, anchor: A, E, flat, axes: [[[-E, 0, 0], [E, 0, 0], '1'], [[0, 0, E], [0, 0, -E], '2']].concat(flat ? [] : [[[0, -E, 0], [0, E, 0], '3']]) };
  }
  const MODES = (p) => (p.kind === 'cooc' ? ['bars'] : ['bars', 'space']);
  function scene(p, key, ok, lang = 'ru', narrow = false, mode = 'bars') {
    const S = (mode === 'space' && MODES(p).includes('space') ? space : bars)(p, key, ok || (() => true), lang, narrow);
    if (S.boxes.length) {
      const xs = S.boxes.flatMap((b) => [b.x - b.w / 2, b.x + b.w / 2]);
      const zs = S.boxes.flatMap((b) => [b.z - b.d / 2, b.z + b.d / 2]);
      S.floor = { x0: Math.min(...xs) - 0.4, x1: Math.max(...xs) + 0.4, z0: Math.min(...zs) - 0.4, z1: Math.max(...zs) + 0.4 };
    } else S.floor = { x0: -3.4, x1: 3.4, z0: -3.4, z1: 3.4 };
    return S;
  }
  const cornersOf = (list) => list.flatMap((b) => [-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [-1, 1].map((k) => [b.x + (i * b.w) / 2, b.y + (j * b.h) / 2, b.z + (k * b.d) / 2]))));
  /** Точки, которые должны попасть в кадр. */
  function pointsOf(S, g) {
    const f = S.floor;
    if (!S.boxes.length) return [[f.x0, 0, f.z0], [f.x1, 0, f.z0], [f.x1, 0, f.z1], [f.x0, 0, f.z1]].concat(S.arrows.flatMap((a) => [a.to].concat(a.post ? [a.post] : [], a.old ? [a.old] : [])), S.flat ? [[0, 2.2, 0]].concat(S.plane || []) : S.axes[2].slice(0, 2));
    const pts = cornersOf(g ? S.boxes.filter((b) => b.g === g) : S.boxes);
    S.labels.forEach((q) => { if (g && q.g !== g) return; const n = String(q.text).length; if (q.end) pts.push([q.at[0] - 0.27 * n, q.at[1], q.at[2]]); else pts.push([q.at[0] - 0.1 * n, q.at[1], q.at[2] + 0.3], [q.at[0] + 0.1 * n, q.at[1], q.at[2] + 0.3]); });
    return pts;
  }

  /* ------------------------------------ блок карточки ------------------------------------ */
  function mount(p, o = {}) {
    if (!p || !EM.KINDS.includes(p.kind) || o.exam || !root.document || !C3) return null;
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = o.G || MC.embedderTrainer._pure;
    const W3 = MC.embViews;
    const pref = Object.assign({ open: false, view: 'd3', mode: 'bars' }, MC.storage.get('em-3d', {}) || {});
    if (!VIEW[pref.view]) pref.view = 'd3';
    const save = () => MC.storage.set('em-3d', pref);
    const keys = W3.keysOf(p);
    const plan = new Map(G.plan(p, 'guided', lang).map((s) => [s.key, s]));
    const known = W3.knownFn(p);
    const okAt = (key) => (k) => { const i = keys.indexOf(k); return i >= 0 && i <= keys.indexOf(key) && known(k); };
    const st = { key: keys[0], g: null, sel: null };
    const reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const S = (...a) => MC.svg(...a);
    const el = H('details', { class: 'nn-sheet cn-3d tk-3d em-3d' });
    if (pref.open) el.open = true;
    const svg = S('svg', { class: 'c3-svg', tabindex: '0', role: 'group', 'aria-label': X.title + '. ' + X.keys });
    const tip = H('div', { class: 'c3-tip', hidden: '' });
    const hint = H('div', { class: 'c3-hint', hidden: '' }, X.drag);
    const chips = H('div', { class: 'c3-chips', role: 'group', 'aria-label': X.title });
    const ib = (icon, t, fn) => { const b = H('button', { type: 'button', class: 'icon-btn c3-ib', title: t, 'aria-label': t }, MC.ui.icon(icon)); b.addEventListener('click', fn); return b; };
    const zoom = H('div', { class: 'c3-zoom' }, ib('plus', X.plus, () => dolly(0.8)), ib('minus', X.minus, () => dolly(1.25)), ib('reset', X.home, () => focus(null)));
    const views = H('div', { class: 'c3-views', role: 'radiogroup', 'aria-label': X.view }, Object.entries(X.views).map(([k, t]) => {
      const b = H('button', { type: 'button', role: 'radio', 'data-v': k, 'aria-checked': String(pref.view === k) }, t);
      b.addEventListener('click', () => { pref.view = k; save(); views.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x.dataset.v === k))); fly(home()); });
      return b;
    }));
    const list = MODES(p);
    const mode = () => (list.includes(pref.mode) ? pref.mode : 'bars');
    const modes = H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': X.what, hidden: list.length < 2 ? '' : null }, list.map((k) => {
      const b = H('button', { type: 'button', role: 'radio', 'data-m': k, 'aria-checked': String(mode() === k) }, X[k]);
      b.addEventListener('click', () => { pref.mode = k; save(); st.g = null; st.sel = null; modes.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x.dataset.m === k))); draw(); });
      return b;
    }));
    const about = H('p', { class: 'tk-fine' });
    const stage = H('div', { class: 'c3-stage' }, svg, zoom, views, tip, hint);
    const passBox = H('div', { class: 'c3-pass' });
    const panel = H('div', { class: 'c3-panel', 'aria-live': 'polite' });
    const box = H('div', { class: 'c3-box nn-sheet-in' }, modes, about, chips, stage, passBox, panel, H('p', { class: 'c3-keys' }, X.keys));
    el.append(H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, X.title), H('span', { class: 'tr-note-small' }, ' — ' + X.sub)), box);
    const fs = MC.anim && MC.anim.fullscreen ? MC.anim.fullscreen(box, { onchange: () => { size(); build(); fly(home(), true); } }) : null;
    if (fs) zoom.append(fs.button);
    let SC = null;
    let W = 720;
    let Hh = 480;
    let cam = null;
    let anim = null;
    let tl = null;
    const size = () => { W = stage.clientWidth || 720; Hh = stage.clientHeight || 480; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh); };
    const narrow = () => W < 560;
    const build = () => { SC = scene(p, st.key, okAt(st.key), lang, narrow(), mode()); if (st.sel && !SC.boxes.concat(SC.arrows).some((b) => b.id === st.sel)) st.sel = null; if (st.g && !SC.groups.some((g) => g.id === st.g)) st.g = null; };
    function home() {
      const pts = pointsOf(SC, st.g);
      return C3.fitCam(pts, (narrow() ? VIEW_N : VIEW)[pref.view].yaw, (narrow() ? VIEW_N : VIEW)[pref.view].pitch, W, Hh, FOV);
    }
    function fly(to, now) {
      if (anim) root.cancelAnimationFrame(anim);
      anim = null;
      if (now || reduce || !cam) { cam = to; paint(); return; }
      const from = Object.assign({}, cam);
      const t0 = root.performance.now();
      const tick = (t) => {
        const e0 = Math.max(0, Math.min(1, (t - t0) / 480));
        const e = 1 - (1 - e0) ** 3;
        Object.keys(to).forEach((k) => { cam[k] = k === 'dist' ? from.dist * (to.dist / from.dist) ** e : from[k] + (to[k] - from[k]) * e; });
        paint();
        anim = e0 < 1 && el.isConnected ? root.requestAnimationFrame(tick) : null;
      };
      anim = root.requestAnimationFrame(tick);
    }
    const dolly = (k) => { if (anim) root.cancelAnimationFrame(anim); cam.dist = Math.max(4, Math.min(400, cam.dist * k)); paint(); };
    const fx = (v) => v.toFixed(1);
    const FACES = [[[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], 'v'], [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], 'v'], [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], 't'], [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], 'f'], [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], 'f']];
    function paint() {
      const P = C3.projector(cam, W, Hh);
      const eye = C3.eyeOf(cam);
      const out = [];
      const f = SC.floor;
      const FL = [[f.x0, 0, f.z0], [f.x1, 0, f.z0], [f.x1, 0, f.z1], [f.x0, 0, f.z1]].map(P);
      if (FL.every((q) => q.z > 0.4)) out.push(S('polygon', { class: 'tk3-floor', points: FL.map((q) => fx(q.x) + ',' + fx(q.y)).join(' ') }));
      if (!SC.boxes.length) { paintSpace(P, out); svg.replaceChildren(...out); return; }
      const sel = SC.boxes.find((b) => b.id === st.sel);
      const dim = (b) => (st.g ? b.g !== st.g : false) || (sel && b.id !== sel.id);
      // ряды не пересекаются по z: сначала дальние ряды, в ряду — дальние по x, затем снизу вверх
      const order = SC.boxes.slice().sort((a, b) => (Math.abs(a.z - b.z) > 0.01 ? Math.abs(b.z - eye[2]) - Math.abs(a.z - eye[2]) : 0) || (Math.abs(a.y - a.h / 2 - b.y + b.h / 2) > 0.01 ? (eye[1] > 0 ? (a.y - a.h / 2) - (b.y - b.h / 2) : (b.y - b.h / 2) - (a.y - a.h / 2)) : 0) || Math.abs(b.x - eye[0]) - Math.abs(a.x - eye[0]));
      order.forEach((b) => {
        const g = S('g', { class: 'tk3-b ' + b.cls + (dim(b) ? ' dim' : '') + (b.id === st.sel ? ' sel' : ''), 'data-id': b.id });
        const at = (c) => P([b.x + (c[0] * b.w) / 2, b.y + (c[1] * b.h) / 2, b.z + (c[2] * b.d) / 2]);
        let bad = false;
        FACES.forEach(([n, cs, k]) => {
          const m = [b.x + (n[0] * b.w) / 2, b.y + (n[1] * b.h) / 2, b.z + (n[2] * b.d) / 2];
          if ((eye[0] - m[0]) * n[0] + (eye[1] - m[1]) * n[1] + (eye[2] - m[2]) * n[2] <= 0) return;
          const pts = cs.map(at);
          if (pts.some((q) => q.z < 0.4)) { bad = true; return; }
          g.append(S('polygon', { class: 'tk3-f ' + k, points: pts.map((q) => fx(q.x) + ',' + fx(q.y)).join(' ') }));
        });
        if (bad) return;
        const top = cam.pitch > 0.75 || b.h < 0.35; // подпись — на верхней грани
        const m = top ? P([b.x, b.y + b.h / 2, b.z]) : P([b.x, b.y + (b.h > 0.9 ? b.h / 2 - 0.42 : 0), b.z + b.d / 2]);
        const a = top ? P([b.x - b.w / 2, b.y + b.h / 2, b.z]) : P([b.x - b.w / 2, b.y, b.z + b.d / 2]);
        const c = top ? P([b.x + b.w / 2, b.y + b.h / 2, b.z]) : P([b.x + b.w / 2, b.y, b.z + b.d / 2]);
        const t = b.label;
        const fz = Math.min(18, m.s * (top ? 0.6 : Math.min(0.6, b.h * 0.95)), (Math.abs(c.x - a.x) / Math.max(1, t.length)) * 1.5);
        if (fz >= 5.5) g.append(S('text', { class: 'tk3-t', x: fx(m.x), y: fx(m.y), 'font-size': fx(fz) }, t));
        out.push(g);
      });
      SC.labels.forEach((q) => {
        if (!q.text || (st.g && q.g !== st.g)) return;
        const a = P(q.at);
        const fz = Math.min(q.head ? 13.5 : 13, a.s * (q.head ? 0.42 : 0.46));
        if (a.z < 0.4 || fz < 6) return;
        out.push(S('text', { class: 'tk3-l' + (q.head ? ' head' : ''), x: fx(a.x), y: fx(a.y), 'font-size': fx(fz), style: 'text-anchor:' + (q.end ? 'end' : q.mid ? 'middle' : 'start') }, q.text));
      });
      svg.replaceChildren(...out);
    }
    /** Стрелки: пол с осями, плоскость оценки, столбики высоты, векторы от дальних к ближним. */
    function paintSpace(P, out) {
      const line = (a, b, cls) => { const [p1, p2] = [P(a), P(b)]; if (p1.z > 0.4 && p2.z > 0.4) out.push(S('line', { class: cls, x1: fx(p1.x), y1: fx(p1.y), x2: fx(p2.x), y2: fx(p2.y) })); return p2; };
      const text = (t, q, cls, end) => out.push(Object.assign(S('text', { class: cls, x: fx(q.x), y: fx(q.y), 'text-anchor': end || 'middle' }), { textContent: t }));
      SC.axes.forEach(([a, b, t]) => { const q = line(a, b, 'em3-ax'); text(t, { x: q.x, y: q.y - 5 }, 'em3-t'); });
      if (SC.plane) out.push(S('polygon', { class: 'em3-pl', points: SC.plane.map((q) => { const z = P(q); return fx(z.x) + ',' + fx(z.y); }).join(' ') }));
      const labs = [];
      SC.arrows.slice().sort((a, b) => P(b.to).z - P(a.to).z).forEach((a) => {
        const n = out.length;
        const dimmed = st.sel && st.sel !== a.id;
        if (a.post) { line(a.to, a.post, 'em3-post v-' + a.cls); const q = P(a.post); out.push(S('circle', { class: 'em3-dot v-' + a.cls, cx: fx(q.x), cy: fx(q.y), r: 3.6 })); }
        if (a.old) { line(a.from, a.old, 'em3-v ghost v-' + a.cls); line(a.old, a.to, 'em3-mv v-' + a.cls); }
        const [o0, t0] = [P(a.from), P(a.to)];
        const L = Math.hypot(t0.x - o0.x, t0.y - o0.y);
        if (L < 2) out.push(S('circle', { class: 'em3-dot v-' + a.cls, cx: fx(t0.x), cy: fx(t0.y), r: 4.5 }));
        else {
          const u = [(t0.x - o0.x) / L, (t0.y - o0.y) / L];
          const hd = Math.min(11, L * 0.45);
          out.push(S('line', { class: 'em3-hit', x1: fx(o0.x), y1: fx(o0.y), x2: fx(t0.x), y2: fx(t0.y) }), S('line', { class: 'em3-v v-' + a.cls + (a.thin ? ' thin' : ''), x1: fx(o0.x), y1: fx(o0.y), x2: fx(t0.x - u[0] * hd * 0.8), y2: fx(t0.y - u[1] * hd * 0.8) }),
            S('path', { class: 'em3-h v-' + a.cls, d: 'M' + fx(t0.x) + ' ' + fx(t0.y) + 'L' + fx(t0.x - u[0] * hd - u[1] * hd * 0.45) + ' ' + fx(t0.y - u[1] * hd + u[0] * hd * 0.45) + 'L' + fx(t0.x - u[0] * hd + u[1] * hd * 0.45) + ' ' + fx(t0.y - u[1] * hd - u[0] * hd * 0.45) + 'Z' }));
        }
        const right = t0.x >= o0.x;
        labs.push({ a, t: a.label, x: t0.x + (right ? 8 : -8), y: t0.y + (t0.y <= o0.y ? -6 : 14), right, w: a.label.length * 7.3 + 4 });
        out.slice(n).forEach((e) => { e.setAttribute('data-id', a.id); if (dimmed) e.classList.add('dim'); });
      });
      // подписи не наезжают друг на друга и не выходят за край
      labs.forEach((q) => { if (q.right && q.x + q.w > W - 4) q.x = W - 4 - q.w; if (!q.right && q.x - q.w < 4) q.x = 4 + q.w; });
      for (let it = 0; it < 40; it++) {
        let mv = false;
        labs.forEach((a, i) => labs.slice(i + 1).forEach((b) => {
          const [la, lb] = [a, b].map((q) => (q.right ? q.x : q.x - q.w));
          const dy = 15 - Math.abs(a.y - b.y);
          if (la < lb + b.w && lb < la + a.w && dy > 0) { const s = a.y <= b.y ? 1 : -1; a.y -= (s * dy) / 2; b.y += (s * dy) / 2; mv = true; }
        }));
        labs.forEach((q) => { q.y = Math.max(46, Math.min(Hh - 8, q.y)); });
        if (!mv) break;
      }
      labs.forEach((q) => { text(q.t, q, 'em3-l v-' + q.a.cls + (st.sel && st.sel !== q.a.id ? ' dim' : ''), q.right ? 'start' : 'end'); out[out.length - 1].setAttribute('data-id', q.a.id); });
      if (!SC.arrows.length) text(X.empty, { x: W / 2, y: Hh / 2 }, 'em3-t');
    }
    const num = (v) => W3.nf(v, lang, 4);
    const item = (k, v) => H('li', {}, H('span', {}, k + ': '), v);
    function drawPanel() {
      about.textContent = mode() === 'bars' ? (p.kind === 'cooc' ? X.aboutC : X.aboutB) : (SC.anchor ? X.aboutP(String(SC.anchor.label).replace(/^[«“]|[»”]$/g, '')) : X.aboutS) + (W3.dimOf(p) > 3 ? ' ' + X.ofd : '');
      const b = SC.boxes.concat(SC.arrows).find((q) => q.id === st.sel);
      if (!b) { panel.replaceChildren(); panel.hidden = true; return; }
      panel.hidden = false;
      if (b.to) {
        const vec = (v) => '(' + v.map(num).join(lang === 'en' ? ', ' : '; ') + ')';
        panel.replaceChildren(H('h4', { translate: 'no' }, b.label), H('ul', { class: 'tk3-i' }, item(X.coord, vec(b.all)), b.all0 ? item(X.old, vec(b.all0)) : null, item(X.len, num(Math.hypot(...b.all))), b.dot == null ? null : item(X.dot(SC.anchor.label), num(b.dot)), b.cos == null ? null : item(X.cos(SC.anchor.label), num(b.cos))));
        return;
      }
      const kids = [H('h4', {}, b.tip), H('ul', { class: 'tk3-i' }, H('li', {}, b.q && MC.embQ.graph(p).at.has(b.q) ? MC.math.tex(MC.embQ.graph(p).at.get(b.q).tex + ' = ' + (b.open ? G.KIT.ntex(b.v, lang, 6) : String.raw`\text{?}`), false) : b.open ? num(b.v) : '?'))];
      if (!b.open) kids.push(H('p', { class: 'tk-fine' }, X.wait));
      if (b.q && MC.embQ.graph(p).at.has(b.q)) {
        const c = MC.ui.button(X.card, { small: true, icon: 'plus' });
        c.addEventListener('click', () => MC.nnSym.open(b.q, { p, t: 0, lang, K: G.KIT, isOpen: known, reveal: o.reveal ? (ks) => { o.reveal(ks); draw(true); } : null, stepTitle: (k) => (plan.get(k) || {}).title || k, ask: o.ask }, c));
        kids.push(c);
      }
      panel.replaceChildren(...kids);
    }
    function drawChips() {
      chips.hidden = !SC.groups.length;
      chips.replaceChildren(...[{ id: null, name: X.open }].concat(SC.groups).map((g) => {
        const c = H('button', { type: 'button', class: 'c3-chip', 'aria-pressed': String(st.g === g.id) }, g.name);
        c.addEventListener('click', () => focus(st.g === g.id ? null : g.id));
        return c;
      }));
    }
    function draw(keep) {
      if (!el.open) return;
      size();
      build();
      drawChips();
      drawPanel();
      if (keep && cam) paint();
      else fly(home());
    }
    const focus = (g) => { st.g = g; st.sel = null; draw(); };
    function setupPass() {
      const stages = keys.map((k) => ({ key: k, label: (plan.get(k) || {}).title || k, dur: 1.5, detail: () => (known(k) ? G.explain(p, k, lang) : G.stepIntro(p, plan.get(k), lang, 'guided')) }));
      tl = MC.anim.timeline({ host: passBox, keyHost: passBox, autoplay: false, stages, paint: (sx) => { const s = stages[sx.index]; if (!s || s.key === st.key || !el.open) return; st.key = s.key; draw(true); } });
      passBox.replaceChildren(tl.el);
    }
    /* ---- мышь, палец, клавиши ---- */
    const ptr = new Map();
    let moved = 0;
    let armed = false;
    let pressed = null;
    const hit = (e) => { const q = e.target && e.target.closest && e.target.closest('[data-id]'); return q ? q.getAttribute('data-id') : null; };
    const pan = (dx, dy) => { const { r, u } = C3.basis(cam); const k = (cam.dist * Math.tan(FOV / 2) * 2) / Hh; ['tx', 'ty', 'tz'].forEach((a, i) => { cam[a] += (-dx * r[i] + dy * u[i]) * k; }); };
    svg.addEventListener('contextmenu', (e) => e.preventDefault());
    svg.addEventListener('pointerdown', (e) => {
      armed = true;
      hint.hidden = true;
      if (!ptr.size) { moved = 0; pressed = hit(e); }
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (svg.setPointerCapture) svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', (e) => {
      const was = ptr.get(e.pointerId);
      if (!was) {
        const b = SC && SC.boxes.concat(SC.arrows).find((q) => q.id === hit(e));
        tip.hidden = !b;
        if (!b) return;
        const r = stage.getBoundingClientRect();
        tip.textContent = b.to ? b.label : b.tip + ' = ' + (b.open ? num(b.v) : '?');
        tip.style.left = Math.min(e.clientX - r.left + 12, W - 170) + 'px';
        tip.style.top = Math.max(4, e.clientY - r.top - 34) + 'px';
        return;
      }
      const dx = e.clientX - was.x;
      const dy = e.clientY - was.y;
      if (ptr.size === 2) {
        const q = [...ptr].find(([k]) => k !== e.pointerId)[1];
        const d0 = Math.hypot(was.x - q.x, was.y - q.y);
        const d1 = Math.hypot(e.clientX - q.x, e.clientY - q.y);
        if (d0 > 0 && d1 > 0) cam.dist = Math.max(4, Math.min(400, cam.dist * (d0 / d1)));
        pan(dx / 2, dy / 2);
        moved += 10;
      }
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptr.size === 1) {
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved < 5) return;
        if (anim) root.cancelAnimationFrame(anim);
        if (e.shiftKey || e.buttons === 2 || e.buttons === 4) pan(dx, dy);
        else { cam.yaw -= dx * 0.008; cam.pitch = Math.max(0.02, Math.min(1.4, cam.pitch + dy * 0.008)); }
      }
      tip.hidden = true;
      paint();
    });
    const release = (e) => {
      if (!ptr.delete(e.pointerId) || ptr.size) return;
      if (moved >= 5 || e.type !== 'pointerup') return;
      if (!pressed && st.g && !st.sel) { focus(null); return; }
      st.sel = pressed && pressed !== st.sel ? pressed : null;
      drawPanel();
      paint();
    };
    svg.addEventListener('pointerup', release);
    svg.addEventListener('pointercancel', release);
    svg.addEventListener('pointerleave', () => { tip.hidden = true; });
    stage.addEventListener('mouseleave', () => { armed = false; });
    svg.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && !e.metaKey && !armed) { hint.hidden = false; root.clearTimeout(hint._t); hint._t = root.setTimeout(() => { hint.hidden = true; }, 1400); return; }
      e.preventDefault();
      dolly(Math.exp(e.deltaY * 0.0014));
    }, { passive: false });
    svg.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || !cam) return;
      const rot = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
      if (rot) { cam.yaw += rot[0]; cam.pitch = Math.max(0.02, Math.min(1.4, cam.pitch + rot[1])); paint(); }
      else if (e.key === '+' || e.key === '=') dolly(0.85);
      else if (e.key === '-') dolly(1.18);
      else if (e.key === '0') focus(null);
      else if (e.key === 'Escape' && (st.sel || st.g)) { if (st.sel) { st.sel = null; drawPanel(); paint(); } else focus(null); }
      else return;
      e.preventDefault();
    });
    el.addEventListener('toggle', () => {
      pref.open = el.open;
      save();
      if (el.open) start();
      else if (tl) tl.pause();
    });
    let ro = null;
    let lw = 0;
    function start() { if (!tl) setupPass(); draw(); }
    if (root.ResizeObserver) {
      ro = new root.ResizeObserver(() => { const w = stage.clientWidth; if (!el.open || !SC || Math.abs(w - lw) < 4) return; lw = w; size(); build(); fly(home(), true); });
      ro.observe(stage);
    }
    if (el.open) root.setTimeout(() => { if (el.isConnected && !tl) start(); }, 0);
    return {
      el,
      update(key) { const k = key && keys.includes(key) ? key : null; if (k) { st.key = k; if (tl) tl.seek && tl.seek(tlAt(k)); } if (el.open) draw(true); },
      destroy() { if (tl) tl.pause(); if (ro) ro.disconnect(); if (anim) root.cancelAnimationFrame(anim); },
    };
    function tlAt(k) { return (keys.indexOf(k) + 0.02) * 1.5; }
  }
  MC.emb3D = { scene, pointsOf, cornersOf, mount, MODES, VIEW, VIEW_N, FOV, PITCH, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
