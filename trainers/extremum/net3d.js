/* =====================================================================================
 * Тренажёр «Экстремумы»: 3D-модель задачи (MC.ext3D) на MC.Plot3D — для двух переменных.
 *
 *   two  — поверхность z = f(x, y): критические точки, по два разреза через каждую (вдоль главных направлений матрицы Гессе:
 *          чаша, горка или седло видны сразу) и путь спуска из точки рядом;
 *   lagr — поверхность и линия условия, поднятая на неё: точка идёт вдоль линии, вершины и низины этой линии — условные экстремумы.
 *   scene(p) — {f, x, y, z}; axes(q) — главные направления и изгибы вдоль них. Работают в Node. mount(p, ctx) — блок карточки.
 * Цвета те же, что на карте: оранжевый — максимум и подъём, синий — минимум и спуск, бирюзовый — условие.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const E = MC.extremum;
  const X = MC.expr;
  const { ix, split, LG } = MC.extTexts;
  const TXT = split({
    title: ['Экстремум в 3D', 'The extremum in 3D', 'Ekstremum 3D da'],
    subTwo: ['поверхность функции и её вершины, низины и сёдла', 'the surface of the function with its tops, bottoms and saddles', 'funksiya sirti va uning cho‘qqilari, tublari va egarlari'], subLagr: ['поверхность и дорога по ней, которую задаёт условие', 'the surface and the road on it set by the constraint', 'sirt va undagi shart belgilagan yo‘l'],
    alt: ['Поверхность функции задачи', 'The surface of the function of the problem', 'Masala funksiyasining sirti'],
    keys: ['Вращайте мышью, пальцем или стрелками; двойной щелчок возвращает исходный вид.', 'Rotate with the mouse, a finger or the arrow keys; a double click restores the view.', 'Sichqoncha, barmoq yoki strelkalar bilan aylantiring; ikki marta bosish dastlabki ko‘rinishni qaytaradi.'],
    sS: ['Поверхность', 'Surface', 'Sirt'], sP: [(k) => 'Точка ' + k, (k) => 'Point ' + k, (k) => k + '-nuqta'], sG: ['Спуск', 'Descent', 'Tushish'], sR: ['Дорога', 'The road', 'Yo‘l'], sW: ['Прогулка', 'The walk', 'Sayr'], sE: ['Вывод', 'Conclusion', 'Xulosa'],
    dSurf: ['Высота — значение функции. На вершине, на дне и в седле касательная плоскость горизонтальна: там градиент равен нулю.', 'The height is the value of the function. At a top, at a bottom and at a saddle the tangent plane is horizontal: the gradient is zero there.', 'Balandlik — funksiya qiymati. Cho‘qqida, tubda va egarda urinma tekislik gorizontal: u yerda gradiyent nolga teng.'],
    dWait: ['Точки появятся на поверхности, когда вы найдёте их.', 'The points will appear on the surface once you have found them.', 'Nuqtalarni topganingizda, ular sirtda paydo bo‘ladi.'],
    dMin: [(q) => `$${q}$: оба разреза выгнуты чашей. Куда ни шагни — вверх, это минимум.`, (q) => `$${q}$: both slices bend like a cup. Any step goes up, so it is a minimum.`, (q) => `$${q}$: ikkala kesim kosadek egilgan. Qayerga qadam bosmang — yuqoriga, bu minimum.`],
    dMax: [(q) => `$${q}$: оба разреза выгнуты горкой. Куда ни шагни — вниз, это максимум.`, (q) => `$${q}$: both slices bend like a hill. Any step goes down, so it is a maximum.`, (q) => `$${q}$: ikkala kesim tepalikdek egilgan. Qayerga qadam bosmang — pastga, bu maksimum.`],
    dSad: [(q) => `$${q}$: один разрез — чаша, другой — горка. Это седло: есть и подъём, и спуск.`, (q) => `$${q}$: one slice is a cup, the other a hill. It is a saddle: there is both a way up and a way down.`, (q) => `$${q}$: bir kesim — kosa, ikkinchisi — tepalik. Bu egar: ko‘tarilish ham, tushish ham bor.`],
    dHid: [(q) => `$${q}$: два разреза через точку. Решите её шаг, чтобы увидеть вывод.`, (q) => `$${q}$: two slices through the point. Solve its step to see the conclusion.`, (q) => `$${q}$: nuqta orqali ikki kesim. Xulosani ko‘rish uchun uning qadamini yeching.`],
    dGo: ['Шарик выпустили сбоку. Он идёт против градиента, то есть туда, где поверхность падает быстрее всего.', 'A ball is released from the side. It goes against the gradient, that is where the surface falls fastest.', 'Sharcha chetdan qo‘yib yuborildi. U gradiyentga qarshi, ya’ni sirt eng tez pasayadigan tomonga boradi.'],
    dRoad: ['Условие $g = c$ — линия на дне. Поднимем её на поверхность: это дорога, с которой сходить нельзя.', 'The constraint $g = c$ is a line on the floor. Lift it to the surface: this is a road one may not leave.', '$g = c$ shart — tubdagi chiziq. Uni sirtga ko‘taramiz: bu — chiqib ketish mumkin bo‘lmagan yo‘l.'],
    dWalk: ['Идём по дороге. Поверхность вокруг может подниматься и дальше, но нам важна только высота самой дороги.', 'We walk along the road. The surface around may rise further, but only the height of the road matters.', 'Yo‘l bo‘ylab boramiz. Atrofdagi sirt yana ko‘tarilishi mumkin, lekin bizga faqat yo‘lning balandligi muhim.'],
    dTops: ['Вершины и низины дороги — условные экстремумы. Вершиной всей поверхности они быть не обязаны.', 'The tops and the bottoms of the road are the constrained extrema. They need not be tops of the whole surface.', 'Yo‘lning cho‘qqilari va tublari — shartli ekstremumlar. Ular butun sirtning cho‘qqisi bo‘lishi shart emas.'],
    x: ['x', 'x', 'x'],
  });
  const TX = (lang) => TXT[LG[ix(lang)]];
  const has = (p) => p.kind === 'two' || p.kind === 'lagr';
  const f2 = (a) => (x, y) => X.evaluate(a, { x, y });
  function scene(p) {
    const M = E.dataOf(p).lm;
    const f = f2(M.f);
    const { x, y } = M.box;
    const v = [];
    const n = 40;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const z = f(x[0] + ((x[1] - x[0]) * i) / n, y[0] + ((y[1] - y[0]) * j) / n); if (Number.isFinite(z)) v.push(z); }
    v.sort((a, b) => a - b);
    // края карты уходят высоко: срезаем их, но критические точки и дорогу оставляем целиком
    const need = M.pts.map((q) => q.z);
    if (p.kind === 'lagr') MC.extViews.road(M).way.forEach((q) => need.push(f(q.x, q.y)));
    const q = (k) => v[Math.round(k * (v.length - 1))];
    const [a, b] = [Math.min(q(0.07), ...need), Math.max(q(0.93), ...need)];
    const pad = (b - a) * 0.06 || 1;
    return { f, x, y, z: [Math.max(a - pad, Math.min(v[0], a) - pad), b + pad] };
  }
  /** Главные направления: собственные векторы [[A, B], [B, C]] и изгибы вдоль них. */
  function axes(q) {
    const t = Math.atan2(2 * q.B, q.A - q.C) / 2;
    return [t, t + Math.PI / 2].map((a) => { const [c, s] = [Math.cos(a), Math.sin(a)]; return { u: [c, s], k: q.A * c * c + 2 * q.B * c * s + q.C * s * s }; });
  }

  function mount(p, o = {}) {
    if (!p || !has(p) || o.exam || !root.document || !MC.Plot3D) return null;
    const H = MC.h;
    const lang = o.lang || MC.lang || 'ru';
    const T = TX(lang);
    const V = MC.extViews;
    const known = V.knownFn(p);
    const pref = Object.assign({ open: false }, MC.storage.get('extremum-3d', {}) || {});
    const el = H('details', { class: 'nn-sheet ls-3d lm-3d' });
    if (pref.open) el.open = true;
    const box = H('div', { class: 'nn-sheet-in ls-3d-in' });
    const two = p.kind === 'two';
    el.append(H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, T.title), H('span', { class: 'tr-note-small' }, ' — ' + (two ? T.subTwo : T.subLagr))), box);
    const M = E.dataOf(p).lm;
    const S = scene(p);
    let tl = null;
    let ro = null;
    let w0 = 0;
    function render() {
      if (!el.open) return;
      if (tl && tl.pause) tl.pause();
      const stage = H('div', { class: 'ls-stage' });
      box.replaceChildren(stage);
      const W = Math.min(760, stage.clientWidth || 640);
      w0 = stage.clientWidth;
      const pt = (q) => E.ptT(q, lang);
      const st = [{ key: 's', label: T.sS, dur: 1, detail: known('c') ? T.dSurf : T.dSurf + ' ' + T.dWait }];
      if (two) {
        if (known('c')) M.pts.forEach((q, i) => st.push({ key: 'p' + i, label: T.sP(i + 1), dur: 1.8, detail: known('p' + (i + 1)) ? { min: T.dMin, max: T.dMax, saddle: T.dSad }[q.kind](pt(q)) : T.dHid(pt(q)) }));
        st.push({ key: 'g', label: T.sG, dur: 2.4, detail: T.dGo });
      } else {
        st.push({ key: 'r', label: T.sR, dur: 1.6, detail: T.dRoad }, { key: 'w', label: T.sW, dur: 4, detail: T.dWalk });
        if (known('g')) st.push({ key: 'e', label: T.sE, dur: 1.2, detail: T.dTops });
      }
      let now = null;
      const n = W < 460 ? 22 : 30;
      const plot = new MC.Plot3D(stage, { width: W, height: Math.round(W * (W < 460 ? 0.95 : 0.64)), x: S.x, y: S.y, z: S.z, label: T.alt, labels: { x: 'x', y: 'y', z: 'f' }, onview: () => paint(now) });
      plot.setSurface(S.f, { n, clip: true });
      const ok = (x, y, z) => x >= S.x[0] - 1e-9 && x <= S.x[1] + 1e-9 && y >= S.y[0] - 1e-9 && y <= S.y[1] + 1e-9 && z >= S.z[0] && z <= S.z[1];
      const on = (x, y) => { const z = S.f(x, y); return ok(x, y, z) ? [x, y, z] : null; };
      const cz = (v) => Math.max(S.z[0], Math.min(S.z[1], v));
      const CL = { max: 'warm', min: 'accent', saddle: '' };
      const w = S.x[1] - S.x[0];
      let fall = null;
      if (two) {
        // шарик — с высокого края карты
        const M2 = M.plan;
        const [gx, gy] = [f2(M2.fx), f2(M2.fy)];
        const rim = Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12 + 0.21; return [(S.x[0] + S.x[1]) / 2 + w * 0.4 * Math.cos(a), (S.y[0] + S.y[1]) / 2 + w * 0.4 * Math.sin(a)]; }).filter(([x, y]) => on(x, y));
        const runs = rim.map((q) => V.flow(gx, gy, M.box, q, -1)).sort((a, b) => b.length - a.length);
        fall = runs[0] || null;
      }
      const way = two ? null : V.road(M).way;
      function paint(s) {
        now = s;
        const i = s ? s.index : 0;
        const u = s ? s.u : 1;
        const pr = (k) => { const j = st.findIndex((q) => q.key === k); return j < 0 || j > i ? 0 : j < i ? 1 : u; };
        plot.begin();
        if (two) {
          M.pts.forEach((q, k) => {
            const v = pr('p' + k);
            if (!v || !known('c')) return;
            const t = known('p' + (k + 1));
            const r = Math.min(w * 0.3, ...M.pts.filter((z) => z !== q).map((z) => 0.62 * Math.hypot(z.x - q.x, z.y - q.y))) * v;
            axes(q).forEach((a) => plot.line3(Array.from({ length: 41 }, (_, j) => { const d = r * (j / 20 - 1); return on(q.x + a.u[0] * d, q.y + a.u[1] * d); }), 'curve ' + (t ? (a.k > 0 ? 'accent' : 'warm') : ''), { bias: 0.35 }));
            plot.dot3(q.x, q.y, cz(q.z), t ? CL[q.kind] : '', 6, { bias: 0.7 });
            plot.floorDot(q.x, q.y, t ? CL[q.kind] : '', 3);
          });
          const g = pr('g');
          if (g && fall) {
            const m = Math.max(2, Math.round((fall.length - 1) * g) + 1);
            const part = fall.slice(0, m);
            plot.line3(part.map((q) => on(q[0], q[1])), 'curve accent', { bias: 0.4 });
            const e = part[part.length - 1];
            const z = on(e[0], e[1]);
            if (z) plot.dot3(z[0], z[1], z[2], '', 6, { bias: 0.8 });
          }
        } else {
          const r = pr('r');
          if (r) {
            const m = Math.max(2, Math.round(way.length * r));
            const cut = [];
            way.slice(0, m).forEach((q, j) => { if (j && q.i !== way[j - 1].i) cut.push(null); cut.push(q); });
            plot.line3(cut.map((q) => (q ? [q.x, q.y, S.z[0]] : null)), 'curve teal dash', { bias: 0.1 });
            plot.line3(cut.map((q) => (q ? on(q.x, q.y) : null)), 'curve teal thick', { bias: 0.4 });
          }
          const v = pr('w');
          if (v) { const q = V.spot(way, v); const z = on(q.x, q.y); if (z) { plot.dot3(z[0], z[1], z[2], '', 6, { bias: 0.8 }); plot.floorDot(q.x, q.y, '', 3); } }
          if (pr('e') && known('g')) M.pts.forEach((q) => plot.dot3(q.x, q.y, cz(q.z), q.z === M.plan.M ? 'warm' : q.z === M.plan.m ? 'accent' : 'teal', 7, { bias: 0.9 }));
        }
        plot.render();
      }
      tl = MC.Plot3D.timeline({ stages: st, paint, host: stage });
      box.append(tl.el, H('p', { class: 'tr-note-small' }, T.keys));
      tl.refresh();
      if (root.ResizeObserver) { if (ro) ro.disconnect(); ro = new root.ResizeObserver(() => { if (stage.clientWidth && Math.abs(stage.clientWidth - w0) > 4) render(); }); ro.observe(stage); }
    }
    el.addEventListener('toggle', () => { MC.storage.set('extremum-3d', { open: el.open }); if (el.open) render(); });
    if (el.open) root.requestAnimationFrame(render);
    let sig = '';
    return { el, update() { const s = V.keysOf(p).map(known).join(); if (s !== sig) { sig = s; if (el.open && el.isConnected) render(); } }, destroy() { if (ro) ro.disconnect(); if (tl && tl.pause) tl.pause(); } };
  }
  MC.ext3D = { has, scene, axes, mount, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
