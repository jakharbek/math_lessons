/* Рисование слайдов презентации «Рост функции»: холст 1280 × 720, всё — функция времени.
 * PD.plot — оси и кривые, PD.surf — поверхность z = f(x, y), PD.levels — линии уровня, PD.arrow, PD.dot, PD.text.
 * Цвета по смыслу, как в уроке: up — рост, down — спад и шаг, ok — итог, bad — ошибка. */
(function (root) {
  'use strict';
  const C = { bg: '#0B111C', surface: '#141C2C', ink: '#EEF2F8', muted: '#8E9BB0', line: '#243049', edge: '#46526C', accent: '#93A5FF', up: '#F2B05E', down: '#62B8F5', ok: '#72DBA2', bad: '#F47FB7' };
  const SERIF = '"Literata", Georgia, "Times New Roman", serif';
  const SANS = '"IBM Plex Sans", "Segoe UI", system-ui, sans-serif';
  const MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => { const u = clamp(t); return u * u * (3 - 2 * u); };
  const mix = (a, b, t) => a + (b - a) * t;
  const num = (v, k = 2) => { let s = (Math.abs(v) < 0.5 * 10 ** -k ? 0 : v).toFixed(k); if (s.includes('.')) s = s.replace(/0+$/, '').replace(/\.$/, ''); return s.replace('-', '−').replace('.', ','); };
  const fix = (v, k = 2) => (Math.abs(v) < 0.5 * 10 ** -k ? 0 : v).toFixed(k).replace('-', '−').replace('.', ',');

  let g = null;
  /** Нарисовать с прозрачностью a (умножается на внешнюю). */
  function fade(a, fn) { if (a <= 0.003) return; const p = g.globalAlpha; g.globalAlpha = p * clamp(a); fn(); g.globalAlpha = p; }
  function line(pts, o = {}) {
    g.beginPath();
    let on = false;
    for (const p of pts) { if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) { on = false; continue; } if (on) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); on = true; }
    g.strokeStyle = o.c || C.ink; g.lineWidth = o.w || 3; g.lineJoin = 'round'; g.lineCap = o.dash ? 'butt' : 'round'; g.setLineDash(o.dash || []);
    g.stroke(); g.setLineDash([]);
  }
  function arrow(a, b, o = {}) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d < 1.5) return;
    const w = o.w || 5, h = Math.min(d * 0.7, o.h || w * 3.2), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], n = [-u[1], u[0]], m = [b[0] - u[0] * h, b[1] - u[1] * h];
    line([a, [b[0] - u[0] * h * 0.8, b[1] - u[1] * h * 0.8]], { c: o.c, w, dash: o.dash });
    g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(m[0] + n[0] * h * 0.5, m[1] + n[1] * h * 0.5); g.lineTo(m[0] - n[0] * h * 0.5, m[1] - n[1] * h * 0.5); g.closePath();
    g.fillStyle = o.c || C.ink; g.fill();
  }
  function dot(p, o = {}) {
    if (!Number.isFinite(p[1])) return;
    const r = o.r || 10, c = o.c || C.ink;
    if (o.halo) fade(0.22, () => { g.beginPath(); g.arc(p[0], p[1], r + o.halo, 0, 7); g.fillStyle = c; g.fill(); });
    g.beginPath(); g.arc(p[0], p[1], r, 0, 7); g.fillStyle = o.open ? C.bg : c; g.fill(); g.lineWidth = 3; g.strokeStyle = o.open ? c : C.bg; g.stroke();
  }
  /** Подпись; o: size, c, al (left|center|right), f (serif|sans|mono), it — курсив, b — жирность, bg — подложка. */
  function text(s, x, y, o = {}) {
    const size = o.size || 22;
    g.font = (o.it ? 'italic ' : '') + (o.b || 500) + ' ' + size + 'px ' + (o.f === 'serif' ? SERIF : o.f === 'mono' ? MONO : SANS);
    g.textAlign = o.al || 'left'; g.textBaseline = 'middle';
    if (o.bg) { const w = g.measureText(s).width, x0 = o.al === 'center' ? x - w / 2 : o.al === 'right' ? x - w : x; fade(0.86, () => { g.fillStyle = C.bg; g.beginPath(); g.roundRect(x0 - 8, y - size * 0.72, w + 16, size * 1.44, 6); g.fill(); }); }
    g.fillStyle = o.c || C.ink; g.fillText(s, x, y);
  }
  function box(x, y, w, h, o = {}) {
    g.beginPath(); g.roundRect(x, y, w, h, o.r == null ? 12 : o.r);
    if (o.fill !== null) { g.fillStyle = o.fill || C.surface; g.fill(); }
    g.lineWidth = o.w || 1.5; g.strokeStyle = o.c || C.line; g.stroke();
  }

  /** График в рамке [x, y, w, h]; xr, yr — пределы. */
  function plot(b, xr, yr) {
    const [x, y, w, h] = b;
    const X = (v) => x + ((v - xr[0]) / (xr[1] - xr[0])) * w, Y = (v) => y + h - ((v - yr[0]) / (yr[1] - yr[0])) * h;
    const P = {
      X, Y, b, xr, yr, at: (a, c) => [X(a), Y(c)],
      clip(fn) { g.save(); g.beginPath(); g.rect(x - 2, y - 2, w + 4, h + 4); g.clip(); fn(); g.restore(); },
      axes(o = {}) {
        const y0 = clamp(Y(0), y, y + h), x0 = clamp(X(0), x, x + w);
        arrow([x - 6, y0], [x + w + 16, y0], { c: C.edge, w: 2, h: 11 });
        if (o.y !== false) arrow([x0, y + h + 6], [x0, y - 14], { c: C.edge, w: 2, h: 11 });
        if (o.xl !== '') text(o.xl || 'x', x + w + 14, y0 + 24, { size: 22, it: 1, f: 'serif', c: C.muted, al: 'center' });
        if (o.yl) text(o.yl, x0 + 14, y - 12, { size: 22, it: 1, f: 'serif', c: C.muted });
        for (const t of o.xt || []) { line([[X(t), y0 - 5], [X(t), y0 + 5]], { c: C.edge, w: 2 }); text(num(t), X(t), y0 + 22, { size: 17, f: 'mono', c: C.muted, al: 'center' }); }
        for (const t of o.yt || []) { line([[x0 - 5, Y(t)], [x0 + 5, Y(t)]], { c: C.edge, w: 2 }); text(num(t), x0 - 12, Y(t), { size: 17, f: 'mono', c: C.muted, al: 'right' }); }
      },
      /** Кривая на [a, b] (доля k — «дорисована»); col(x) — цвет участка. */
      curve(f, o = {}) {
        const a = o.a == null ? xr[0] : o.a, c0 = o.b == null ? xr[1] : o.b, c = mix(a, c0, o.k == null ? 1 : clamp(o.k)), n = o.n || 260;
        if (c - a < 1e-9) return;
        P.clip(() => {
          const pt = (i) => { const t = a + ((c - a) * i) / n, v = f(t); return Number.isFinite(v) ? [X(t), clamp(Y(v), y - 400, y + h + 400)] : null; };
          if (!o.col) { const pts = []; for (let i = 0; i <= n; i++) pts.push(pt(i)); line(pts, o); return; }
          let run = [pt(0)], cc = o.col(a + (c - a) / n / 2);
          for (let i = 1; i <= n; i++) { const q = o.col(a + ((c - a) * (i - 0.5)) / n); if (q !== cc) { line(run, { ...o, c: cc }); run = [pt(i - 1)]; cc = q; } run.push(pt(i)); }
          line(run, { ...o, c: cc });
        });
      },
      /** Отрезок прямой с наклоном k через (a, f), половина длины len в пикселях; r — [−1, 1] какую часть рисовать. */
      slope(a, v, k, len, o = {}) {
        const sx = w / (xr[1] - xr[0]), sy = h / (yr[1] - yr[0]), d = Number.isFinite(k) ? [sx, -k * sy] : [0, -Math.sign(k)], q = Math.hypot(...d), r = o.r || [-1, 1], p = [X(a), Y(v)];
        const e = (s) => [p[0] + (d[0] / q) * len * s, p[1] + (d[1] / q) * len * s];
        if (o.arrow) arrow(e(r[0]), e(r[1]), o); else line([e(r[0]), e(r[1])], o);
      },
      drop(a, v, o = {}) { line([[X(a), Y(v)], [X(a), clamp(Y(0), y, y + h)]], { c: C.muted, w: 2, dash: [6, 6], ...o }); },
      dot(a, v, o) { dot([X(a), Y(v)], o); },
      text(s, a, v, dx = 0, dy = 0, o) { text(s, X(a) + dx, Y(v) + dy, o); },
    };
    return P;
  }

  const fits = new Map();
  /** Поверхность z = f(x, y). b — рамка: поверхность вписана в неё при любом повороте base ± 0,35. xr, yr, zr — пределы;
   * yaw, pitch — углы (рад); pitch0 — наклон, для которого подобран масштаб; zs — высота; n — сетка; disc — над кругом, а не
   * над прямоугольником (нет высоких углов). Возвращает {p — проекция, path, dot, draw}. */
  function surf(b, f, xr, yr, zr, o = {}) {
    const n = o.n || 26, ya = o.yaw == null ? 0.7 : o.yaw, pi = o.pitch == null ? 0.55 : o.pitch, zs = o.zs || 0.75;
    const u = (x) => (x - xr[0]) / (xr[1] - xr[0]) - 0.5, v = (y) => (y - yr[0]) / (yr[1] - yr[0]) - 0.5, w = (z) => ((clamp(z, zr[0], zr[1]) - zr[0]) / (zr[1] - zr[0]) - 0.5) * zs;
    /** Узел сетки (i, j ∈ [0, 1]) → точка плоскости. */
    const at = (i, j) => (o.disc ? [mix(xr[0], xr[1], 0.5 + i * 0.5 * Math.cos(j * 2 * Math.PI)), mix(yr[0], yr[1], 0.5 + i * 0.5 * Math.sin(j * 2 * Math.PI))] : [mix(xr[0], xr[1], i), mix(yr[0], yr[1], j)]);
    const unit = (x, y, z, cs, sn, cp, sp) => { const a = u(x), c = v(y), e = w(z), dd = a * sn + c * cs; return [a * cs - c * sn, -(e * cp + dd * sp), dd * cp - e * sp]; };
    const p0 = o.pitch0 == null ? pi : o.pitch0, y0 = o.base == null ? ya : o.base, key = [f(xr[0], yr[0]), f(xr[1], yr[0]), f(xr[1], 0), f(0, yr[1]), ...b, ...xr, ...zr, p0, y0, zs].join();
    if (!fits.has(key)) {
      const B = [Infinity, Infinity, -Infinity, -Infinity];
      for (let t = -0.35; t <= 0.351; t += 0.175) for (let i = 0; i <= 12; i++) for (let j = 0; j <= 24; j++) { const [x, y] = at(i / 12, j / 24), r = unit(x, y, f(x, y), Math.cos(y0 + t), Math.sin(y0 + t), Math.cos(p0), Math.sin(p0)); B[0] = Math.min(B[0], r[0]); B[1] = Math.min(B[1], r[1]); B[2] = Math.max(B[2], r[0]); B[3] = Math.max(B[3], r[1]); }
      const S = Math.min(b[2] / (B[2] - B[0]), b[3] / (B[3] - B[1])) * 0.98;
      fits.set(key, [S, b[0] + b[2] / 2 - ((B[0] + B[2]) / 2) * S, b[1] + b[3] / 2 - ((B[1] + B[3]) / 2) * S]);
    }
    const [S, cx, cy] = fits.get(key), T = [Math.cos(ya), Math.sin(ya), Math.cos(pi), Math.sin(pi)];
    const pr = (x, y, z) => { const r = unit(x, y, z, ...T); return [cx + r[0] * S, cy + r[1] * S, r[2]]; };
    const q = [], m2 = o.disc ? n * 2 : n;
    const V = []; for (let i = 0; i <= n; i++) { V.push([]); for (let j = 0; j <= m2; j++) { const [x, y] = at(i / n, j / m2), z = f(x, y); V[i].push({ x, y, p: pr(x, y, z), z }); } }
    const lo = [36, 62, 110], md = [92, 112, 214], hi = [242, 176, 94], hx = (xr[1] - xr[0]) / 200, hy = (yr[1] - yr[0]) / 200, kz = (100 * zs) / (zr[1] - zr[0]);
    for (let i = 0; i < n; i++) for (let j = 0; j < m2; j++) {
      const c = [V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]], z = (c[0].z + c[1].z + c[2].z + c[3].z) / 4, mx = (c[0].x + c[2].x) / 2, my = (c[0].y + c[2].y) / 2;
      const t = clamp((z - zr[0]) / (zr[1] - zr[0])), [A, B, s] = t < 0.5 ? [lo, md, t * 2] : [md, hi, t * 2 - 1];
      const nx = (f(mx + hx, my) - f(mx - hx, my)) * kz, ny = (f(mx, my + hy) - f(mx, my - hy)) * kz;
      const L = (0.35 * nx + 0.45 * ny + 0.9) / Math.hypot(nx, ny, 1), sh = clamp(0.62 + 0.42 * L, 0.45, 1.05);
      q.push({ d: (c[0].p[2] + c[1].p[2] + c[2].p[2] + c[3].p[2]) / 4, draw() {
        g.beginPath(); c.forEach((k, m) => (m ? g.lineTo(k.p[0], k.p[1]) : g.moveTo(k.p[0], k.p[1]))); g.closePath();
        const col = 'rgb(' + [0, 1, 2].map((m) => Math.round(clamp(mix(A[m], B[m], s) * sh, 0, 255))).join() + ')';
        g.fillStyle = col; g.fill(); g.strokeStyle = 'rgba(11,17,28,.28)'; g.lineWidth = 0.8; g.stroke();
      } });
    }
    /** Кривая на поверхности: функция параметра t ∈ [0, 1] → [x, y] или [x, y, z]; o.k — доля. */
    const M = { p: pr,
      path(fn, a = {}) { const m = a.n || 60, k = a.k == null ? 1 : clamp(a.k); for (let i = 0; i < m; i++) { if (i / m >= k) break; const s1 = fn(i / m), s2 = fn(Math.min(k, (i + 1) / m)), z = (s) => (s.length > 2 ? s[2] : f(s[0], s[1])); const p1 = pr(s1[0], s1[1], z(s1)), p2 = pr(s2[0], s2[1], z(s2)); q.push({ d: (p1[2] + p2[2]) / 2 - 0.035, a: a.al, draw() { line([p1, p2], { c: a.c, w: a.w || 5 }); } }); } return M; },
      dot(x, y, a = {}) { const p = pr(x, y, f(x, y)); q.push({ d: p[2] - 0.09, a: a.al, draw() { dot(p, a); } }); return M; },
      draw() { q.sort((a, c) => c.d - a.d); for (const e of q) if (e.a == null) e.draw(); else fade(e.a, e.draw); return M; } };
    return M;
  }

  const cache = new Map();
  /** Линии уровня в координатах графика P; key — ключ кэша отрезков. */
  function levels(P, f, lv, key, o = {}) {
    if (!cache.has(key)) {
      const n = 90, [x0, x1] = P.xr, [y0, y1] = P.yr, out = lv.map(() => []);
      const vx = (i) => mix(x0, x1, i / n), vy = (j) => mix(y0, y1, j / n);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const c = [[vx(i), vy(j)], [vx(i + 1), vy(j)], [vx(i + 1), vy(j + 1)], [vx(i), vy(j + 1)]], z = c.map((p) => f(p[0], p[1]));
        lv.forEach((l, m) => {
          const e = [];
          for (let k = 0; k < 4; k++) { const a = z[k] - l, b = z[(k + 1) % 4] - l; if (a > 0 !== b > 0) { const t = a / (a - b), p = c[k], r = c[(k + 1) % 4]; e.push([mix(p[0], r[0], t), mix(p[1], r[1], t)]); } }
          for (let k = 0; k + 1 < e.length; k += 2) out[m].push([e[k], e[k + 1]]);
        });
      }
      cache.set(key, out);
    }
    const S = cache.get(key), lo = Math.min(...lv), hi = Math.max(...lv);
    S.forEach((segs, m) => {
      const t = hi > lo ? (lv[m] - lo) / (hi - lo) : 0.5;
      g.beginPath(); for (const [a, b] of segs) { g.moveTo(P.X(a[0]), P.Y(a[1])); g.lineTo(P.X(b[0]), P.Y(b[1])); }
      g.strokeStyle = o.c || 'rgb(' + [mix(72, 242, t), mix(96, 176, t), mix(170, 94, t)].map(Math.round).join() + ')'; g.lineWidth = o.w || 2; g.globalAlpha *= o.al || 0.8; g.stroke(); g.globalAlpha /= o.al || 0.8;
    });
  }

  root.PD = { C, SERIF, SANS, MONO, clamp, ease, mix, num, fix, fade, line, arrow, dot, text, box, plot, surf, levels, use(ctx) { g = ctx; } };
})(typeof window !== 'undefined' ? window : globalThis);
