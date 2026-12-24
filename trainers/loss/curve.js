/* =====================================================================================
 * Тренажёр «Функции потерь»: рисунок кривой (MC.lossCurve) — общий для задачи, раздела «Куда растёт loss», «Что если»
 * и лаборатории.
 *
 *   pic(o) — SVG: кривые o.fs = [{f, cls, label}] на отрезке o.xr, точка x0 с касательной наклона g, стрелки под осью:
 *            оранжевая — куда потери растут, синяя — куда идёт шаг; o.x1 — точка после шага. Необязательное:
 *            yr — пределы по вертикали, marks — [{x, y, cls, label}], vline — [{x, label, cls}], side: false — без стрелок,
 *            near: δ — выделить соседние куски кривой (рост и спад), xl, yl — подписи осей, onx(x) — точку можно двигать.
 *   range(fs, xr, extra) — пределы по вертикали; ticks(a, b, n) — круглые деления. Работают в Node.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const R3 = (v) => Math.round(v * 1e6) / 1e6;
  function ticks(a, b, n) {
    const raw = (b - a) / Math.max(1, n);
    const p = 10 ** Math.floor(Math.log10(raw));
    const s = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw * 0.999);
    const out = [];
    for (let i = Math.ceil(a / s - 1e-9); i * s <= b + 1e-9 * s; i++) out.push(R3(i * s));
    return out;
  }
  const sample = (f, [a, b], n) => Array.from({ length: n + 1 }, (_, i) => { const x = a + ((b - a) * i) / n; return [x, f(x)]; });
  /** Пределы по вертикали: вся кривая, но не выше cap высот нужных точек (крутые края обрезаются). */
  function range(fs, xr, extra = []) {
    const ys = fs.flatMap((q) => sample(q.f, xr, 80).map((z) => z[1])).filter(Number.isFinite);
    const need = extra.filter(Number.isFinite);
    let lo = Math.min(...ys, ...need);
    let hi = Math.max(...ys, ...need);
    if (need.length) {
      const top = Math.max(...need);
      // у самого дна не приближаем больше чем в 8 раз: иначе чаша превращается в отвесную линию
      hi = Math.min(hi, Math.max(top + (top - lo) * 1.1, lo + 0.05, lo + (hi - lo) / 8));
      hi = Math.max(hi, top);
    }
    if (hi - lo < 1e-6) { lo -= 0.5; hi += 0.5; }
    const pad = (hi - lo) * 0.08;
    return [lo - (lo >= 0 && lo - pad < 0 ? Math.min(lo, pad) : pad), hi + pad];
  }
  let uid = 0;
  function pic(o) {
    const W = Math.round(Math.max(270, o.W || 560));
    const side = o.side !== false && o.g != null;
    const H = Math.round(o.H || Math.min(380, Math.max(250, W * 0.58))) + (side ? 34 : 0);
    const lang = o.lang || 'ru';
    const nf = o.nf || ((v) => String(v));
    const SV = (t, a, x) => { const e = MC.svg(t, a); if (x != null) e.textContent = x; return e; };
    const [a, b] = o.xr;
    const [L, Rr, T, B] = [46, 14, 16, side ? 74 : 40];
    const f0 = o.fs[0].f;
    const y0 = o.x0 == null ? null : o.y0 == null ? f0(o.x0) : o.y0;
    const [lo, hi] = o.yr || range(o.fs, o.xr, [y0, o.x1 == null ? NaN : f0(o.x1)].concat((o.marks || []).map((m) => m.y)));
    const X = (x) => L + ((x - a) / (b - a)) * (W - L - Rr);
    const Y = (y) => T + ((hi - y) / (hi - lo)) * (H - T - B);
    const svg = MC.svg('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, class: 'em-plane ls-plane', role: 'img', 'aria-label': o.alt || '' });
    const add = (t, at, x) => { const e = SV(t, at, x); svg.append(e); return e; };
    const id = 'ls-c' + ++uid;
    const cp = add('clipPath', { id });
    cp.append(SV('rect', { x: L, y: T - 6, width: W - L - Rr, height: H - T - B + 12 }));
    const clip = 'url(#' + id + ')';
    ticks(lo, hi, 5).forEach((y) => { add('line', { x1: L, x2: W - Rr, y1: Y(y), y2: Y(y), class: y === 0 ? 'ax' : 'gl' }); add('text', { x: L - 6, y: Y(y) + 4, class: 'tk', 'text-anchor': 'end' }, nf(y, lang, 3)); });
    ticks(a, b, W < 420 ? 5 : 8).forEach((x) => { add('line', { x1: X(x), x2: X(x), y1: T, y2: H - B, class: x === 0 ? 'ax' : 'gl' }); add('text', { x: X(x), y: H - B + 15, class: 'tk', 'text-anchor': 'middle' }, nf(x, lang, 3)); });
    if (o.yl) add('text', { x: L + 6, y: T + 6, class: 'tk nm' }, o.yl);
    if (o.xl) add('text', { x: W - Rr, y: side ? H - B - 6 : H - B + 32, class: 'tk nm', 'text-anchor': 'end' }, o.xl);
    // jump — точки скачка: линия в них рвётся, а не соединяет обе стороны
    const path = (f, xr, cls, jump) => {
      const at = [xr[0], ...(jump || []).filter((x) => x > xr[0] && x < xr[1]), xr[1]];
      if (at.length > 2) { at.slice(1).forEach((x, i) => path(f, [at[i] + (i ? 1e-9 : 0), x - (i < at.length - 2 ? 1e-9 : 0)], cls)); return; }
      const P = sample(f, xr, 160).filter((q) => Number.isFinite(q[1]));
      if (P.length) add('path', { d: 'M' + P.map((q) => X(q[0]).toFixed(1) + ' ' + Y(Math.max(lo - (hi - lo), Math.min(hi + (hi - lo), q[1]))).toFixed(1)).join('L'), class: cls, 'clip-path': clip });
    };
    (o.vline || []).forEach((v) => { if (v.x >= a && v.x <= b) { add('line', { x1: X(v.x), x2: X(v.x), y1: T, y2: H - B, class: v.cls || 'mk' }); if (v.label) add('text', { x: X(v.x) + (X(v.x) > W * 0.7 ? -6 : 6), y: T + 20 + (v.dy || 0), class: 'lb', 'text-anchor': X(v.x) > W * 0.7 ? 'end' : 'start' }, v.label); } });
    o.fs.forEach((q) => path(q.f, o.xr, 'curve ' + (q.cls || ''), q.jump));
    const s = o.g == null ? 0 : Math.sign(Math.abs(o.g) < 1e-9 ? 0 : o.g);
    if (o.x0 != null) {
      if (o.g != null) {
        // касательная — в пределах рисунка, но не длиннее половины ширины
        const w = (b - a) * 0.3;
        const t = (x) => y0 + o.g * (x - o.x0);
        add('line', { x1: X(o.x0 - w), y1: Y(t(o.x0 - w)), x2: X(o.x0 + w), y2: Y(t(o.x0 + w)), class: 'ls-tan', 'clip-path': clip });
      }
      if (o.near && s) {
        path(f0, [o.x0, o.x0 + s * o.near].sort((p, q) => p - q), 'ls-up');
        path(f0, [o.x0, o.x0 - s * o.near].sort((p, q) => p - q), 'ls-dn');
      }
      add('line', { x1: X(o.x0), x2: X(o.x0), y1: Y(y0), y2: H - B, class: 'dsh' });
      if (o.x1 != null) {
        const c = Math.max(a, Math.min(b, o.x1));
        const y1 = f0(o.x1);
        add('line', { x1: X(c), x2: X(c), y1: Y(Math.max(lo, Math.min(hi, y1))), y2: H - B, class: 'dsh' });
        if (c === o.x1) add('circle', { cx: X(c), cy: Y(Math.max(lo, Math.min(hi, y1))), r: 5, class: 'ls-nx' });
      }
      add('circle', { cx: X(o.x0), cy: Y(Math.max(lo, Math.min(hi, y0))), r: 6.5, class: 'me' });
    }
    (o.marks || []).forEach((m) => {
      if (m.x < a || m.x > b) return;
      add('circle', { cx: X(m.x), cy: Y(Math.max(lo, Math.min(hi, m.y))), r: m.r || 4.5, class: m.cls || 'was' });
      if (m.label) add('text', { x: X(m.x) + (X(m.x) > W - 90 ? -8 : 8), y: Math.max(T + 10, Y(Math.min(hi, m.y)) - 8), class: 'lb', 'text-anchor': X(m.x) > W - 90 ? 'end' : 'start' }, m.label);
    });
    if (side && o.x0 != null) {
      // стрелки под осью: рост — оранжевая, шаг — синяя, всегда в разные стороны
      const yy = H - 40;
      const arrow = (x0, x1, cls) => { const d = Math.sign(x1 - x0); add('line', { x1: x0, x2: x1 - d * 7, y1: yy, y2: yy, class: 'ls-ar ' + cls }); add('path', { d: 'M' + x1 + ' ' + yy + 'l' + -d * 9 + ' -5v10z', class: 'ls-ah ' + cls }); };
      const lab = (d, cls, txt) => {
        const w = txt.length * 7.3;
        let x = X(o.x0) + d * 8;
        if (d > 0 && x + w > W - 4) x = Math.max(4, W - 4 - w); else if (d < 0 && x - w < 4) x = Math.min(W - 4, 4 + w);
        add('text', { x, y: d > 0 ? H - 22 : H - 22, class: 'lb ' + cls, 'text-anchor': d > 0 ? 'start' : 'end' }, txt);
        return [d > 0 ? x : x - w, d > 0 ? x + w : x];
      };
      add('circle', { cx: X(o.x0), cy: yy, r: 3, class: 'ls-o' });
      if (!s) add('text', { x: X(o.x0), y: H - 22, class: 'lb', 'text-anchor': 'middle' }, o.flat || '');
      else {
        const len = Math.max(34, Math.min((W - L) * 0.24, 110));
        const x1 = Math.max(6, Math.min(W - 6, X(o.x0) + s * len));
        if (Math.abs(x1 - X(o.x0)) > 12) arrow(X(o.x0), x1, 'up');
        const st = o.x1 == null ? null : Math.max(4, Math.min(W - 4, X(o.x0) - s * Math.max(12, Math.abs(X(o.x1) - X(o.x0)))));
        if (st != null && Math.abs(st - X(o.x0)) > 8) arrow(X(o.x0), st, 'dn');
        const A = lab(s, 'up', o.upText || '');
        if (o.x1 != null && o.dnText) {
          // подпись шага — с другой стороны; не помещается рядом — строкой ниже
          const e = lab(-s, 'dn', o.dnText);
          if (A[0] < e[1] + 10 && e[0] < A[1] + 10) svg.lastChild.setAttribute('y', H - 6);
        }
      }
    }
    if (o.onx && o.x0 != null) {
      const back = (ev) => { const r = svg.getBoundingClientRect(); return Math.max(a, Math.min(b, a + ((((ev.clientX - r.left) * W) / r.width - L) / (W - L - Rr)) * (b - a))); };
      svg.classList.add('drag');
      svg.addEventListener('pointerdown', (ev) => { ev.preventDefault(); o.onx(back(ev), 'start', ev); });
    }
    svg.lsX = X;
    svg.lsY = Y;
    svg.lsBack = (cx) => { const r = svg.getBoundingClientRect(); return Math.max(a, Math.min(b, a + ((((cx - r.left) * W) / r.width - L) / (W - L - Rr)) * (b - a))); };
    return svg;
  }
  MC.lossCurve = { pic, range, ticks, sample };
})(typeof window !== 'undefined' ? window : globalThis);
