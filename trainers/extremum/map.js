/* =====================================================================================
 * Тренажёр «Экстремумы»: карта функции двух переменных (MC.extMap) — общая для рисунка задачи, «Что если» и лаборатории.
 *
 *   lines(f, box, z, n)  — линия уровня f = z: ломаные [[x, y], …] (марширующие квадраты, вершины уточнены делением пополам);
 *   levels(f, box, k, need) — k уровней по квантилям значений и уровни через точки need (через седло линия проходит крестом);
 *   along(line)          — длина пути вдоль ломаной: [{x, y, s, i}] с разрывами между кусками;
 *   pic(o) — SVG: заливка и линии уровня, линия условия o.con, точки o.dots, стрелки o.arr = [{x, y, u, v, cls}] (направление
 *            в координатах функции, длина — L пикселей), o.path — ломаные. Оранжевый — выше, синий — ниже. Масштаб осей
 *            одинаковый, если o.eq: тогда градиент на рисунке перпендикулярен линии уровня.
 * Расчёты работают в Node.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  function lines(f, box, z, n = 72) {
    const [x0, x1] = box.x;
    const [y0, y1] = box.y;
    // сдвиг сетки: узел не попадает ровно на линию
    const [hx, hy] = [(x1 - x0) / n, (y1 - y0) / n];
    const X = (i) => x0 + hx * i;
    const Y = (j) => y0 + hy * j;
    const e = 1e-7 * Math.max(1, Math.abs(z));
    const V = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => { const v = f(X(i), Y(j)) - z; return Math.abs(v) < e ? e : v; }));
    const pts = new Map();
    const cross = (i, j, k, l) => {
      const key = i + ',' + j + ',' + k + ',' + l;
      if (!pts.has(key)) {
        let [a, b] = [[X(i), Y(j)], [X(k), Y(l)]];
        const s = Math.sign(V[i][j]);
        for (let q = 0; q < 24; q++) { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (Math.sign(f(m[0], m[1]) - z || e) === s) a = m; else b = m; }
        pts.set(key, { p: a, to: [] });
      }
      return key;
    };
    const join = (a, b) => { pts.get(a).to.push(b); pts.get(b).to.push(a); };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const c = [V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]];
      if (!c.every(Number.isFinite)) continue;
      const s = c.map((v) => v > 0);
      const ed = [[0, 1, () => cross(i, j, i + 1, j)], [1, 2, () => cross(i + 1, j, i + 1, j + 1)], [2, 3, () => cross(i, j + 1, i + 1, j + 1)], [3, 0, () => cross(i, j, i, j + 1)]].filter(([a, b]) => s[a] !== s[b]).map((q) => q[2]());
      if (ed.length === 2) join(ed[0], ed[1]);
      else if (ed.length === 4) { const mid = f(X(i + 0.5), Y(j + 0.5)) - z > 0; if (mid === s[0]) { join(ed[0], ed[1]); join(ed[2], ed[3]); } else { join(ed[0], ed[3]); join(ed[1], ed[2]); } }
    }
    const used = new Set();
    const out = [];
    const walk = (k0) => {
      const r = [];
      let k = k0;
      while (k && !used.has(k)) { used.add(k); r.push(pts.get(k).p); k = pts.get(k).to.find((q) => !used.has(q)); }
      if (r.length > 1) { if (r.length > 2 && pts.get(k0).to.length === 2) r.push(r[0].slice()); out.push(r); }
    };
    pts.forEach((q, k) => { if (q.to.length === 1) walk(k); });
    pts.forEach((q, k) => { if (!used.has(k)) walk(k); });
    return out;
  }
  function sample(f, box, n = 40) {
    const v = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const z = f(box.x[0] + ((box.x[1] - box.x[0]) * (i + 0.5)) / n, box.y[0] + ((box.y[1] - box.y[0]) * (j + 0.5)) / n); if (Number.isFinite(z)) v.push(z); }
    return v.sort((a, b) => a - b);
  }
  function levels(f, box, k = 9, need = []) {
    const v = sample(f, box);
    if (!v.length) return need.slice();
    const q = Array.from({ length: k }, (_, i) => v[Math.round(((i + 0.6) / k) * (v.length - 1))]);
    const w = v[v.length - 1] - v[0];
    return [...new Set(q.filter((z) => !need.some((s) => Math.abs(s - z) < w * 0.012)).concat(need))].sort((a, b) => a - b);
  }
  function along(list) {
    const out = [];
    let s = 0;
    list.forEach((line, i) => {
      if (i) s += 0.4;
      line.forEach((q, j) => { if (j) s += Math.hypot(q[0] - line[j - 1][0], q[1] - line[j - 1][1]); out.push({ x: q[0], y: q[1], s, i }); });
    });
    return out;
  }
  let uid = 0;
  function pic(o) {
    const W = Math.round(Math.max(270, o.W || 560));
    const nf = o.nf || String;
    const [bx, by] = [o.box.x, o.box.y];
    const yt = MC.limitChart.ticks(by[0], by[1], 5);
    const L = Math.min(70, Math.max(30, 12 + Math.max(...yt.map((y) => nf(y).length)) * 6.8));
    const [T, B, Rr] = [12, 36, 12];
    const w = o.eq === false ? W - L - Rr : Math.min(W - L - Rr, 430);
    const h = o.eq === false ? Math.min(330, Math.max(230, w * 0.66)) : (w * (by[1] - by[0])) / (bx[1] - bx[0]);
    const H = Math.round(h + T + B);
    const Wd = Math.round(w + L + Rr);
    const X = (x) => L + ((x - bx[0]) / (bx[1] - bx[0])) * w;
    const Y = (y) => T + ((by[1] - y) / (by[1] - by[0])) * h;
    const SV = (t, at, x) => { const e = MC.svg(t, at); if (x != null) e.textContent = x; return e; };
    const svg = MC.svg('svg', { viewBox: '0 0 ' + Wd + ' ' + H, width: Wd, height: H, class: 'em-plane lm-plane ex-map', role: 'img', 'aria-label': o.alt || '' });
    const add = (t, at, x) => { const e = SV(t, at, x); svg.append(e); return e; };
    const id = 'ex-m' + ++uid;
    add('clipPath', { id }).append(SV('rect', { x: L, y: T, width: w, height: h }));
    const clip = 'url(#' + id + ')';
    const v = sample(o.f, o.box, 28);
    const mid = o.mid != null ? o.mid : v[Math.floor(v.length / 2)];
    const rank = (z) => { let [a, b] = [0, v.length]; while (a < b) { const m = (a + b) >> 1; if (v[m] < z) a = m + 1; else b = m; } return v.length ? a / v.length : 0.5; };
    const n = 28;
    const heat = add('g', { class: 'ex-heat', 'clip-path': clip });
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const z = o.f(bx[0] + ((bx[1] - bx[0]) * (i + 0.5)) / n, by[0] + ((by[1] - by[0]) * (j + 0.5)) / n);
      if (!Number.isFinite(z)) continue;
      const k = rank(z) - rank(mid);
      heat.append(SV('rect', { x: (L + (w * i) / n).toFixed(1), y: (T + h - (h * (j + 1)) / n).toFixed(1), width: (w / n + 0.6).toFixed(1), height: (h / n + 0.6).toFixed(1), class: k > 0 ? 'hp' : 'hn', opacity: (Math.min(1, Math.abs(k) * 1.7) * 0.32).toFixed(3) }));
    }
    yt.forEach((y) => { add('line', { x1: L, x2: L + w, y1: Y(y), y2: Y(y), class: y === 0 ? 'ax' : 'gl' }); add('text', { x: L - 6, y: Y(y) + 4, class: 'tk', 'text-anchor': 'end' }, nf(y)); });
    MC.limitChart.ticks(bx[0], bx[1], W < 420 ? 4 : 6).forEach((x) => { add('line', { x1: X(x), x2: X(x), y1: T, y2: T + h, class: x === 0 ? 'ax' : 'gl' }); add('text', { x: X(x), y: T + h + 16, class: 'tk', 'text-anchor': 'middle' }, nf(x)); });
    add('text', { x: L + 6, y: T + 14, class: 'tk nm' }, 'y');
    add('text', { x: L + w, y: H - 4, class: 'tk nm', 'text-anchor': 'end' }, 'x');
    const poly = (r, cls) => add('path', { d: 'M' + r.map((q) => X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('L'), class: cls, 'clip-path': clip });
    (o.levels || []).forEach((z) => lines(o.f, o.box, z).forEach((r) => poly(r, 'curve ex-lv ' + ((o.hot || []).some((q) => Math.abs(q - z) < 1e-9) ? 'hot' : rank(z) > rank(mid) ? 'up' : 'dn'))));
    (o.con || []).forEach((r) => poly(r, 'curve ex-con'));
    (o.path || []).forEach((q) => poly(q.p, 'curve ' + q.cls));
    (o.arr || []).forEach((a) => {
      const [u, q] = [(a.u * w) / (bx[1] - bx[0]), (-a.v * h) / (by[1] - by[0])];
      const m = Math.hypot(u, q);
      if (!(m > 1e-9)) return;
      const len = a.L || 34;
      const [dx, dy] = [(u / m) * len, (q / m) * len];
      const [px, py] = [X(a.x), Y(a.y)];
      add('line', { x1: px, y1: py, x2: px + dx * 0.86, y2: py + dy * 0.86, class: 'ex-ar ' + a.cls });
      const [ex, ey, nx, ny] = [px + dx, py + dy, -dy / len, dx / len];
      add('path', { d: `M${ex} ${ey}L${ex - (dx / len) * 9 + nx * 4.5} ${ey - (dy / len) * 9 + ny * 4.5}L${ex - (dx / len) * 9 - nx * 4.5} ${ey - (dy / len) * 9 - ny * 4.5}Z`, class: 'ex-ah ' + a.cls });
      if (a.label) add('text', { x: ex + (dx >= 0 ? 5 : -5), y: ey + (dy > 0 ? 12 : -2), class: 'lb ' + a.cls, 'text-anchor': dx >= 0 ? 'start' : 'end' }, a.label);
    });
    (o.dots || []).forEach((d) => {
      if (d.x < bx[0] - 1e-9 || d.x > bx[1] + 1e-9 || d.y < by[0] - 1e-9 || d.y > by[1] + 1e-9) return;
      add('circle', { cx: X(d.x), cy: Y(d.y), r: d.r || 5, class: 'lm-dot ' + (d.cls || '') + (d.open ? ' open' : '') });
      if (d.label) { const r = X(d.x) > L + w * 0.75; add('text', { x: X(d.x) + (r ? -10 : 10), y: Y(d.y) - 8 < T + 10 ? Y(d.y) + 18 : Y(d.y) - 8, class: 'lb ' + (d.cls || ''), 'text-anchor': r ? 'end' : 'start' }, d.label); }
    });
    const back = (e) => { const r = svg.getBoundingClientRect(); const [px, py] = [((e.clientX - r.left) * Wd) / r.width, ((e.clientY - r.top) * H) / r.height]; return [Math.max(bx[0], Math.min(bx[1], bx[0] + ((px - L) / w) * (bx[1] - bx[0]))), Math.max(by[0], Math.min(by[1], by[1] - ((py - T) / h) * (by[1] - by[0])))]; };
    if (o.onxy) { svg.classList.add('pick'); svg.addEventListener('click', (e) => o.onxy(...back(e))); }
    svg.exBack = back;
    return svg;
  }
  MC.extMap = { lines, levels, along, pic };
})(typeof window !== 'undefined' ? window : globalThis);
