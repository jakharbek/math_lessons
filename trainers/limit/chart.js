/* =====================================================================================
 * Тренажёр «Предел»: график (MC.limitChart) — общий для рисунка задачи, «Что если» и лаборатории.
 *
 *   pic(o) — SVG. Кривые o.fs = [{f, cls, xr, brk}] на отрезке o.xr: в местах, где функция не определена или убегает
 *            в бесконечность, линия рвётся. Полосы — bandY / bandX = [от, до, класс], прямые — hl / vl = [{y | x, cls, label}],
 *            отрезки — seg = [{x1, y1, x2, y2, cls}], точки — dots = [{x, y, cls, r, label, open}] (open — выколотая),
 *            onx(x, ev) — рисунок можно тянуть; padL — поле слева не меньше заданного (два рисунка друг под другом). У svg остаются lmX, lmY и lmBack (пиксель → x).
 *   range(fs, xr, need) — пределы по вертикали: без выбросов у вертикальных асимптот; digits(v, L) — сколько первых
 *            знаков записи v уже совпали с L. Работают в Node.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const R3 = (v) => +v.toPrecision(12);
  function ticks(a, b, n) {
    const raw = (b - a) / Math.max(1, n);
    const p = 10 ** Math.floor(Math.log10(raw));
    const s = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw * 0.999);
    const out = [];
    for (let i = Math.ceil(a / s - 1e-9); i * s <= b + 1e-9 * s && out.length < 40; i++) out.push(R3(i * s));
    return out;
  }
  const grid = ([a, b], n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  /** Пределы по вертикали: всё, что рядом с нужными точками; хвосты у асимптот срезаются. */
  function range(fs, xr, need = []) {
    const ys = fs.flatMap((q) => grid(q.xr || xr, 300).map(q.f)).filter(Number.isFinite).sort((p, q) => p - q);
    const nd = need.filter(Number.isFinite);
    if (!ys.length && !nd.length) return [-1, 1];
    const qn = (k) => ys[Math.max(0, Math.min(ys.length - 1, Math.round(k * (ys.length - 1))))];
    let [lo, hi] = ys.length ? [ys[0], ys[ys.length - 1]] : [Math.min(...nd), Math.max(...nd)];
    if (ys.length) {
      const [p, q] = [qn(0.12), qn(0.88)];
      const w = Math.max(q - p, 1e-9);
      if (hi - q > 3 * w) hi = q + 1.2 * w;
      if (p - lo > 3 * w) lo = p - 1.2 * w;
    }
    lo = Math.min(lo, ...nd);
    hi = Math.max(hi, ...nd);
    const m = Math.max(Math.abs(lo), Math.abs(hi));
    if (hi - lo < Math.max(1e-9, m * 1e-9)) { const d = m > 0 ? m * 0.2 : 1; lo -= d; hi += d; }
    const pad = (hi - lo) * 0.1;
    return [lo - pad, hi + pad];
  }
  /** Сколько первых символов десятичной записи v совпали с записью L (для подсветки в таблице). */
  function digits(v, L, d = 6) {
    if (!Number.isFinite(v) || !Number.isFinite(L)) return 0;
    const [a, b] = [v.toFixed(d), L.toFixed(d)];
    if (a === b) return a.length;
    // 1,9999 подходит к 2: совпавших знаков нет, но разница уже меньше единицы разряда
    const e = Math.abs(v - L);
    const k = Math.floor(-Math.log10(e * 2));
    if (e >= 0.5) return 0;
    return (v < 0 ? 1 : 0) + Math.max(1, String(Math.trunc(Math.abs(v))).length) + (k > 0 ? 1 + Math.min(d, k) : 0);
  }
  let uid = 0;
  function pic(o) {
    const W = Math.round(Math.max(270, o.W || 560));
    const H = Math.round(o.H || Math.min(380, Math.max(240, W * 0.58)));
    const nf = o.nf || ((v) => String(v));
    const [a, b] = o.xr;
    const [lo, hi] = o.yr || range(o.fs || [], o.xr, (o.dots || []).filter((d) => d.need !== false).map((d) => d.y).concat((o.hl || []).map((h) => h.y)));
    const yt = ticks(lo, hi, 5);
    const yn = yt.map((y) => nf(y));
    const [T, B, Rr] = [16, 38, 14];
    const L = Math.min(92, Math.max(34, o.padL || 0, 12 + Math.max(...yn.map((s) => s.length)) * 6.8));
    const X = (x) => L + ((x - a) / (b - a)) * (W - L - Rr);
    const Y = (y) => T + ((hi - y) / (hi - lo)) * (H - T - B);
    const cy = (y) => Math.max(T - 4, Math.min(H - B + 4, Y(y)));
    const SV = (t, at, x) => { const e = MC.svg(t, at); if (x != null) e.textContent = x; return e; };
    const svg = MC.svg('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, class: 'em-plane lm-plane', role: 'img', 'aria-label': o.alt || '' });
    const add = (t, at, x) => { const e = SV(t, at, x); svg.append(e); return e; };
    const id = 'lm-c' + ++uid;
    const cp = add('clipPath', { id });
    cp.append(SV('rect', { x: L, y: T - 2, width: W - L - Rr, height: H - T - B + 4 }));
    const clip = 'url(#' + id + ')';
    if (o.bandY) { const [p, q] = [cy(o.bandY[1]), cy(o.bandY[0])]; add('rect', { x: L, y: p, width: W - L - Rr, height: Math.max(0, q - p), class: 'lm-by ' + (o.bandY[2] || '') }); }
    (o.bandX || []).forEach((z) => { const [p, q] = [Math.max(L, X(z[0])), Math.min(W - Rr, X(z[1]))]; if (q > p) add('rect', { x: p, y: T, width: q - p, height: H - T - B, class: 'lm-bx ' + (z[2] || '') }); });
    yt.forEach((y, i) => { add('line', { x1: L, x2: W - Rr, y1: Y(y), y2: Y(y), class: y === 0 ? 'ax' : 'gl' }); add('text', { x: L - 6, y: Y(y) + 4, class: 'tk', 'text-anchor': 'end' }, yn[i]); });
    let last = -1e9;
    ticks(a, b, W < 420 ? 4 : 7).forEach((x) => {
      add('line', { x1: X(x), x2: X(x), y1: T, y2: H - B, class: x === 0 ? 'ax' : 'gl' });
      const s = nf(x);
      const w = s.length * 6.8;
      if (X(x) - w / 2 < last + 8 || X(x) + w / 2 > W) return;
      last = X(x) + w / 2;
      add('text', { x: X(x), y: H - B + 16, class: 'tk', 'text-anchor': 'middle' }, s);
    });
    if (o.yl) add('text', { x: L + 6, y: T + 6, class: 'tk nm' }, o.yl);
    if (o.xl) add('text', { x: W - Rr, y: H - 6, class: 'tk nm', 'text-anchor': 'end' }, o.xl);
    // подпись прямой — с той стороны, где у края нет линии графика
    const labelDy = (h) => {
      if (h.at === 'l') return -6;
      const x = o.xr[1] - (o.xr[1] - o.xr[0]) * 0.02;
      const gaps = (o.fs || []).map((q) => Y(h.y) - Y(q.f(x))).filter((d) => Number.isFinite(d) && d > 0.5 && d < 20); // линии чуть выше прямой
      return !gaps.length ? -6 : Y(h.y) + 16 < Y(lo) ? 14 : -Math.max(...gaps) - 6;
    };
    (o.hl || []).forEach((h) => { if (h.y < lo || h.y > hi) return; add('line', { x1: L, x2: W - Rr, y1: Y(h.y), y2: Y(h.y), class: 'lm-hl ' + (h.cls || '') }); if (h.label) add('text', { x: h.at === 'l' ? L + 6 : W - Rr - 4, y: Y(h.y) + (h.dy || labelDy(h)), class: 'lb ' + (h.cls || ''), 'text-anchor': h.at === 'l' ? 'start' : 'end' }, h.label); });
    (o.vl || []).forEach((v) => { if (v.x < a || v.x > b) return; add('line', { x1: X(v.x), x2: X(v.x), y1: T, y2: H - B, class: 'lm-vl ' + (v.cls || '') }); if (v.label) { const r = X(v.x) > W * 0.72; add('text', { x: X(v.x) + (r ? -5 : 5), y: T + 12 + (v.dy || 0), class: 'lb ' + (v.cls || ''), 'text-anchor': r ? 'end' : 'start' }, v.label); } });
    const far = (hi - lo) * 1.5;
    const top = (y) => Math.max(lo - far, Math.min(hi + far, y));
    (o.fs || []).forEach((q) => {
      const xr = [Math.max(a, (q.xr || o.xr)[0]), Math.min(b, (q.xr || o.xr)[1])];
      if (xr[1] <= xr[0]) return;
      const n = Math.max(200, Math.round((W - L) * (q.dense || 1.5) * ((xr[1] - xr[0]) / (b - a))));
      let run = [];
      const flush = () => { if (run.length > 1) add('path', { d: 'M' + run.map((z) => X(z[0]).toFixed(1) + ' ' + Y(top(z[1])).toFixed(1)).join('L'), class: 'curve ' + (q.cls || ''), 'clip-path': clip }); run = []; };
      let prev = null;
      grid(xr, n).forEach((x) => {
        const y = q.f(x);
        const cut = (q.brk || []).some((z) => prev && prev[0] <= z && x >= z);
        const leap = prev && ((prev[1] > hi && y < lo) || (prev[1] < lo && y > hi));
        if (!Number.isFinite(y) || cut || leap) flush();
        if (Number.isFinite(y)) { run.push([x, y]); prev = [x, y]; } else prev = null;
      });
      flush();
    });
    (o.seg || []).forEach((s) => add('line', { x1: X(s.x1), y1: Y(top(s.y1)), x2: X(s.x2), y2: Y(top(s.y2)), class: s.cls || 'dsh', 'clip-path': clip }));
    (o.dots || []).forEach((d) => {
      if (!Number.isFinite(d.y) || d.x < a - 1e-12 || d.x > b + 1e-12) return;
      const out = d.y > hi || d.y < lo;
      const y = cy(d.y);
      if (out) { const s = d.y > hi ? 1 : -1; add('path', { d: 'M' + X(d.x) + ' ' + (y + s * 2) + 'l-5 ' + s * 8 + 'h10z', class: 'lm-out ' + (d.cls || '') }); } else add('circle', { cx: X(d.x), cy: y, r: d.r || 4.5, class: 'lm-dot ' + (d.cls || '') + (d.open ? ' open' : '') });
      if (d.label) { const r = X(d.x) > W - 100 || d.left; add('text', { x: X(d.x) + (r ? -9 : 9), y: Math.max(T + 10, Math.min(H - B - 4, y + (d.dy || -8))), class: 'lb ' + (d.cls || ''), 'text-anchor': r ? 'end' : 'start' }, d.label); }
    });
    const back = (cx) => { const r = svg.getBoundingClientRect(); return Math.max(a, Math.min(b, a + ((((cx - r.left) * W) / r.width - L) / (W - L - Rr)) * (b - a))); };
    if (o.onx) { svg.classList.add('drag'); svg.addEventListener('pointerdown', (ev) => { ev.preventDefault(); o.onx(back(ev.clientX), 'start', ev); }); }
    svg.lmX = X;
    svg.lmY = Y;
    svg.lsBack = svg.lmBack = back; // lsBack — для перетаскивания в MC.lossKit.ui().stage
    return svg;
  }
  MC.limitChart = { pic, range, ticks, digits };
})(typeof window !== 'undefined' ? window : globalThis);
