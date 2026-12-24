/* =====================================================================================
 * Тренажёр «Предел»: 3D-модель задачи (MC.limit3D) на MC.Plot3D — для двух форматов, где предел живёт в пространстве:
 *
 *   path — поверхность z = f(x, y) около начала координат: пути поднимаются на неё линиями, точки идут к вершине оси.
 *          Нет предела — у начала координат стоят линии на разной высоте.
 *   dq   — поверхность D(x, h) = (f(x + h) − f(x))/h: по одной оси точка, по другой шаг. Над линией h = 0 функция не
 *          определена, но поверхность подходит к кривой f′(x) — это и есть производная во всех точках сразу.
 *   scene(p) — {f, x, y, z, labels}: высоты считает движок задачи. Работает в Node. mount(p, ctx) — блок карточки.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const E = MC.limit;
  const { ix, split } = MC.limitTexts;
  const LG = ['ru', 'en', 'uz'];
  const TXT = split({
    title: ['Предел в 3D', 'The limit in 3D', 'Limit 3D da'],
    subPath: ['поверхность функции и пути к точке', 'the surface of the function and the paths to the point', 'funksiya sirti va nuqtaga yo‘llar'], subDq: ['наклон секущей для любой точки и любого шага', 'the slope of the secant for any point and any shift', 'istalgan nuqta va siljish uchun kesuvchi qiyaligi'],
    alt: ['Поверхность функции задачи', 'The surface of the function of the problem', 'Masala funksiyasining sirti'],
    keys: ['Вращайте мышью, пальцем или стрелками; двойной щелчок возвращает исходный вид.', 'Rotate with the mouse, a finger or the arrow keys; a double click restores the view.', 'Sichqoncha, barmoq yoki strelkalar bilan aylantiring; ikki marta bosish dastlabki ko‘rinishni qaytaradi.'],
    sS: ['Поверхность', 'Surface', 'Sirt'], sP: [(k) => 'Путь ' + k, (k) => 'Path ' + k, (k) => k + '-yo‘l'], sE: ['Вывод', 'Conclusion', 'Xulosa'], sH: ['Шаг h', 'The shift h', 'h siljish'], sD: ['Производная', 'The derivative', 'Hosila'],
    dSurf: ['Высота — значение функции. В самом начале координат она не определена: туда можно только прийти.', 'The height is the value of the function. At the origin itself it is undefined: one can only come there.', 'Balandlik — funksiya qiymati. Koordinatalar boshining o‘zida u aniqlanmagan: u yerga faqat borish mumkin.'],
    dPath: [(k, L) => `Точка идёт по пути ${k} с двух сторон. Высота, к которой она приходит: $${L}$.`, (k, L) => `The point moves along path ${k} from both sides. The height it comes to is $${L}$.`, (k, L) => `Nuqta ${k}-yo‘l bo‘ylab ikki tomondan boradi. U keladigan balandlik: $${L}$.`],
    dWait: [(k) => `Точка идёт по пути ${k} с двух сторон. Число появится, когда вы решите этот шаг.`, (k) => `The point moves along path ${k} from both sides. The number will appear once you have solved this step.`, (k) => `Nuqta ${k}-yo‘l bo‘ylab ikki tomondan boradi. Bu qadamni yechganingizda son paydo bo‘ladi.`],
    dNo: ['Над одной и той же точкой пути приходят на разную высоту. Одного числа для всех нет — предела нет.', 'Above the same point the paths come to different heights. There is no single number for all, so there is no limit.', 'Bitta nuqta ustida yo‘llar turli balandlikka keladi. Hamma uchun yagona son yo‘q — limit yo‘q.'],
    dYes: ['Все пути приходят на одну высоту, и вся поверхность около точки стягивается к ней.', 'All the paths come to one height, and the whole surface near the point shrinks to it.', 'Barcha yo‘llar bitta balandlikka keladi, nuqta yaqinidagi butun sirt ham unga tortiladi.'],
    dQ: ['По одной оси — точка $x$, по другой — шаг $h$. Высота — наклон секущей. Над линией $h = 0$ поверхности нет: на ноль делить нельзя.', 'One axis is the point $x$, the other is the shift $h$. The height is the slope of the secant. There is no surface above the line $h = 0$: division by zero is impossible.', 'Bir o‘qda — $x$ nuqta, ikkinchisida — $h$ siljish. Balandlik — kesuvchi qiyaligi. $h = 0$ chizig‘i ustida sirt yo‘q: nolga bo‘lib bo‘lmaydi.'],
    dH: ['Точка $x$ стоит на месте, а $h$ уменьшается с двух сторон. Это и есть предел из вашей задачи.', 'The point $x$ stays put while $h$ shrinks from both sides. This is the limit from your problem.', '$x$ nuqta joyida turadi, $h$ esa ikki tomondan kichrayadi. Bu — masalangizdagi limit.'],
    dD: ["Если сделать то же в каждой точке, пределы сложатся в кривую — график производной $f'(x)$.", "If the same is done at every point, the limits form a curve: the graph of the derivative $f'(x)$.", "Har bir nuqtada shunday qilinsa, limitlar egri chiziqqa — $f'(x)$ hosila grafigiga birlashadi."],
    dDw: ['Кривая производной появится, когда вы найдёте предел.', 'The curve of the derivative will appear once you have found the limit.', 'Limitni topganingizda hosila egri chizig‘i paydo bo‘ladi.'],
  });
  const TX = (lang) => TXT[LG[ix(lang)]];
  const has = (p) => p.kind === 'path' || p.kind === 'dq';

  function scene(p) {
    const D = E.dataOf(p);
    const G = D.lm.plan;
    const clampZ = (f, x, y, need) => {
      const n = 41;
      const v = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const z = f(x[0] + ((x[1] - x[0]) * (i + 0.5)) / n, y[0] + ((y[1] - y[0]) * (j + 0.5)) / n); if (Number.isFinite(z)) v.push(z); }
      const r = MC.limitChart.range([{ f: (i) => v[Math.max(0, Math.min(v.length - 1, Math.round(i)))], xr: [0, v.length - 1] }], [0, v.length - 1], need.filter(Number.isFinite));
      return r[1] - r[0] < 1e-6 ? [r[0] - 0.5, r[1] + 0.5] : r;
    };
    if (p.kind === 'path') {
      const f = (x, y) => (Math.hypot(x, y) < 1e-9 ? NaN : G.F(x, y));
      const x = [-1, 1];
      return { f, x, y: x, z: clampZ(f, x, x, G.ps.map((q) => q.lim.v)), labels: { x: 'x', y: 'y', z: 'f' } };
    }
    const F = (x) => E.ev(G.f, { x });
    const d = X1(G.f);
    const f = (x, h) => (Math.abs(h) < 1e-4 ? d(x) : (F(x + h) - F(x)) / h);
    let r = 1.2;
    while (r > 0.1 && ![-1, 1].every((s) => Number.isFinite(F(G.a + 2 * s * r)) && Number.isFinite(d(G.a + s * r)))) r *= 0.75;
    const x = [G.a - r, G.a + r];
    return { f, d, x, y: [-r, r], z: clampZ(f, x, [-r, r], [G.K]), labels: { x: 'x', y: 'h', z: 'D' } };
  }
  const X1 = (ast) => { const d = MC.expr.simplify(MC.expr.diff(ast, 'x')); return (x) => E.ev(d, { x }); };

  function mount(p, o = {}) {
    if (!p || !has(p) || o.exam || !root.document || !MC.Plot3D) return null;
    const H = MC.h;
    const lang = o.lang || MC.lang || 'ru';
    const T = TX(lang);
    const known = MC.limitViews.knownFn(p);
    const pref = Object.assign({ open: false }, MC.storage.get('limit-3d', {}) || {});
    const el = H('details', { class: 'nn-sheet ls-3d lm-3d' });
    if (pref.open) el.open = true;
    const box = H('div', { class: 'nn-sheet-in ls-3d-in' });
    el.append(H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, T.title), H('span', { class: 'tr-note-small' }, ' — ' + (p.kind === 'path' ? T.subPath : T.subDq))), box);
    const G = E.dataOf(p).lm.plan;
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
      const st = [];
      const num = (r) => E.limTex(r, lang);
      if (p.kind === 'path') {
        st.push({ key: 's', label: T.sS, dur: 1, detail: T.dSurf });
        G.ps.forEach((q, i) => st.push({ key: 'p' + i, label: T.sP(i + 1), dur: 2, detail: known('p' + (i + 1)) ? T.dPath(i + 1, num(q.lim)) : T.dWait(i + 1) }));
        if (known('e')) st.push({ key: 'e', label: T.sE, dur: 1.2, detail: G.L.kind === 'num' ? T.dYes : T.dNo });
      } else st.push({ key: 's', label: T.sS, dur: 1, detail: T.dQ }, { key: 'h', label: T.sH, dur: 2.4, detail: T.dH }, { key: 'd', label: T.sD, dur: 1.6, detail: known('e') ? T.dD : T.dDw });
      let now = null;
      const n = W < 460 ? 22 : 30;
      const plot = new MC.Plot3D(stage, { width: W, height: Math.round(W * (W < 460 ? 0.95 : 0.64)), x: S.x, y: S.y, z: S.z, label: T.alt, labels: S.labels, onview: () => paint(now) });
      const cz = (v) => Math.max(S.z[0], Math.min(S.z[1], v));
      plot.setSurface((x, y) => { const v = S.f(x, y); return Number.isFinite(v) ? v : S.f(x + 1e-4, y + 2e-4); }, { n, clip: true });
      const CL = ['', 'accent', 'warm']; // те же цвета, что у путей на плоском рисунке
      const poly = (pts, cls, bias) => plot.line3(pts.map((q) => (q && Number.isFinite(q[2]) && q[2] >= S.z[0] && q[2] <= S.z[1] ? q : null)), cls, { bias: bias || 0.3 });
      function paint(s) {
        now = s;
        const i = s ? s.index : 0;
        const u = s ? s.u : 1;
        const pr = (k) => { const j = st.findIndex((q) => q.key === k); return j < 0 || j > i ? 0 : j < i ? 1 : u; };
        plot.begin();
        if (p.kind === 'path') {
          G.ps.forEach((q, k) => {
            const v = pr('p' + k);
            if (!v) return;
            const P = (t) => { const [x, y] = [E.ev(q.x, { t }), E.ev(q.y, { t })]; return Math.abs(x) <= 1 && Math.abs(y) <= 1 && Math.abs(t) > 1e-6 ? [x, y, S.f(x, y)] : null; };
            const at = 1 - 0.98 * v;
            [-1, 1].forEach((sg) => {
              poly(Array.from({ length: 61 }, (_, j) => P(sg * (1 - (1 - at) * (j / 60)))), 'curve ' + CL[k], 0.3);
              const z = P(sg * at);
              if (z) { plot.dot3(z[0], z[1], cz(z[2]), CL[k], 5, { bias: 0.5 }); plot.floorDot(z[0], z[1], CL[k], 3); }
            });
            if (v === 1 && q.lim.kind === 'num' && known('p' + (k + 1))) plot.dot3(0, 0, cz(q.lim.v), CL[k], 6, { bias: 0.7 });
          });
          plot.line3([[0, 0, S.z[0]], [0, 0, S.z[1]]], 'curve faint dash');
        } else {
          const a = G.a;
          const r = S.y[1];
          const v = pr('h');
          // линия h = 0 на дне: там поверхность не определена
          plot.line3([[S.x[0], 0, S.z[0]], [S.x[1], 0, S.z[0]]], 'curve faint dash');
          if (v) {
            const h = r * (1 - 0.985 * v);
            [-1, 1].forEach((sg, k) => {
              poly(Array.from({ length: 41 }, (_, j) => { const z = sg * (r - (r - h) * (j / 40)); return [a, z, S.f(a, z)]; }), 'curve ' + (k ? 'warm' : 'accent'));
              plot.dot3(a, sg * h, cz(S.f(a, sg * h)), k ? 'warm' : 'accent', 5, { bias: 0.5 });
            });
          }
          const d = pr('d');
          if (d && known('e')) { poly(Array.from({ length: 61 }, (_, j) => { const x = S.x[0] + (S.x[1] - S.x[0]) * (j / 60) * d; return [x, 0, S.d(x)]; }), 'curve teal', 0.4); plot.dot3(a, 0, cz(G.K), 'teal', 6, { bias: 0.7 }); }
        }
        plot.render();
      }
      tl = MC.Plot3D.timeline({ stages: st, paint, host: stage });
      box.append(tl.el, H('p', { class: 'tr-note-small' }, T.keys));
      tl.refresh();
      if (root.ResizeObserver) { if (ro) ro.disconnect(); ro = new root.ResizeObserver(() => { if (stage.clientWidth && Math.abs(stage.clientWidth - w0) > 4) render(); }); ro.observe(stage); }
    }
    el.addEventListener('toggle', () => { MC.storage.set('limit-3d', { open: el.open }); if (el.open) render(); });
    if (el.open) root.requestAnimationFrame(render);
    let sig = '';
    return { el, update() { const s = MC.limitViews.keysOf(p).map(known).join(); if (s !== sig) { sig = s; if (el.open && el.isConnected) render(); } }, destroy() { if (ro) ro.disconnect(); if (tl && tl.pause) tl.pause(); } };
  }
  MC.limit3D = { has, scene, mount, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
