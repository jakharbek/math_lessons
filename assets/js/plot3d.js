/* =====================================================================================
 * MC.Plot3D — поверхность z = f(x, y) в SVG без библиотек: ортогональная проекция,
 * освещение граней и алгоритм художника (всё, что ближе, рисуется позже). Поверх поверхности —
 * кривые, точки, полупрозрачные плоскости; они сортируются вместе с гранями, поэтому
 * гора закрывает то, что за ней. Цвета — токены course.css (тема меняется без перерисовки).
 *
 *   const v = new MC.Plot3D(parent, {width: 520, height: 440, x: [-2, 2], y: [-2, 2], z: [0, 8], onview: draw});
 *   v.setSurface((x, y) => x * x + y * y);
 *   function draw() { v.begin(); v.line3(pts, 'curve accent'); v.dot3(1, 1, 2, 'warm'); v.render(); }
 *
 * Вращение — перетаскивание мышью или пальцем, стрелки клавиатуры; двойной щелчок или Home — исходный вид.
 * MC.Plot3D.timeline — движок пошаговой анимации (Пуск/Пауза, Сначала, ползунок, шаги).
 * MC.Plot3D.isolines — линии уровня в координатах данных (для дна коробки).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const S = MC.svg;
  const H = MC.h;
  const f2 = (v) => (Math.round(v * 100) / 100).toString();
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const LIGHT = (() => {
    const l = [-0.45, -0.55, 0.9];
    const n = Math.hypot(...l);
    return l.map((c) => c / n);
  })();

  /** Линии уровня f = c (марширующие квадраты): [{c, segs: [[[x1, y1], [x2, y2]], …]}]. */
  function isolines(f, xd, yd, levels, n = 60) {
    const xs = [];
    const ys = [];
    for (let i = 0; i <= n; i++) xs.push(xd[0] + ((xd[1] - xd[0]) * i) / n);
    for (let j = 0; j <= n; j++) ys.push(yd[0] + ((yd[1] - yd[0]) * j) / n);
    const v = ys.map((y) => xs.map((x) => f(x, y)));
    return levels.map((c) => {
      const segs = [];
      const lerp = (a, b, va, vb) => a + ((c - va) / (vb - va)) * (b - a);
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
          const a = v[j][i];
          const b = v[j][i + 1];
          const cc = v[j + 1][i + 1];
          const dd = v[j + 1][i];
          const k = (a > c ? 1 : 0) | (b > c ? 2 : 0) | (cc > c ? 4 : 0) | (dd > c ? 8 : 0);
          if (k === 0 || k === 15) continue;
          const x0 = xs[i];
          const x1 = xs[i + 1];
          const y0 = ys[j];
          const y1 = ys[j + 1];
          const e = {
            b: () => [lerp(x0, x1, a, b), y0],
            r: () => [x1, lerp(y0, y1, b, cc)],
            t: () => [lerp(x0, x1, dd, cc), y1],
            l: () => [x0, lerp(y0, y1, a, dd)],
          };
          const seg = (p, q) => segs.push([e[p](), e[q]()]);
          switch (k) {
            case 1: case 14: seg('l', 'b'); break;
            case 2: case 13: seg('b', 'r'); break;
            case 3: case 12: seg('l', 'r'); break;
            case 4: case 11: seg('r', 't'); break;
            case 6: case 9: seg('b', 't'); break;
            case 7: case 8: seg('l', 't'); break;
            case 5: seg('l', 't'); seg('b', 'r'); break;
            case 10: seg('l', 'b'); seg('r', 't'); break;
          }
        }
      }
      return { c, segs };
    });
  }

  class Plot3D {
    constructor(parent, o = {}) {
      this.o = o;
      this.W = o.width || 560;
      this.H = o.height || 440;
      this.zh = o.zScale || 0.62;
      this.az0 = o.az !== undefined ? o.az : -0.62;
      this.el0 = o.el !== undefined ? o.el : 0.62;
      this.az = this.az0;
      this.el = this.el0;
      this.setDomain(o.x || [-1, 1], o.y || [-1, 1], o.z || [-1, 1]);
      this.svg = S('svg', { viewBox: '0 0 ' + this.W + ' ' + this.H, class: 'pl pl3', role: 'img', tabindex: '0', 'aria-label': o.label || MC.T.plot, preserveAspectRatio: 'xMidYMid meet' });
      this.back = S('g', { class: 'back' });
      this.floorG = S('g', { class: 'floor-over' });
      this.main = S('g', { class: 'main' });
      this.front = S('g', { class: 'front' });
      this.svg.append(this.back, this.floorG, this.main, this.front);
      parent.appendChild(this.svg);
      this.quads = [];
      this.items = [];
      this.labels = o.labels || { x: 'x', y: 'y', z: 'z' };
      this.dirty = true;
      this._rotation();
    }
    setDomain(x, y, z) {
      this.xd = x.slice();
      this.yd = y.slice();
      this.zd = z.slice();
      this.dirty = true;
    }
    setView(az, el) {
      this.az = az;
      this.el = clamp(el, 0.06, 1.48);
      this.dirty = true;
    }
    resetView() {
      this.setView(this.az0, this.el0);
    }
    /** Координаты данных → нормированный куб [−1, 1] × [−1, 1] × [−zh, zh]. */
    norm(x, y, z) {
      return [
        (2 * (x - this.xd[0])) / (this.xd[1] - this.xd[0]) - 1,
        (2 * (y - this.yd[0])) / (this.yd[1] - this.yd[0]) - 1,
        this.zh * ((2 * (z - this.zd[0])) / (this.zd[1] - this.zd[0]) - 1),
      ];
    }
    _camera() {
      this.ca = Math.cos(this.az);
      this.sa = Math.sin(this.az);
      this.ce = Math.cos(this.el);
      this.se = Math.sin(this.el);
      const m = 18;
      const R = Math.SQRT2;
      this.k = Math.min((this.W - 2 * m) / (2 * R), (this.H - 2 * m) / (2 * (R * this.se + this.zh * this.ce)));
      this.cx = this.W / 2;
      this.cy = this.H / 2;
    }
    /** Нормированные координаты → [экран x, экран y, глубина] (больше глубина — дальше). */
    projN(X, Y, Z) {
      const x1 = X * this.ca - Y * this.sa;
      const y1 = X * this.sa + Y * this.ca;
      return [this.cx + this.k * x1, this.cy - this.k * (y1 * this.se + Z * this.ce), y1 * this.ce - Z * this.se];
    }
    proj(x, y, z) {
      if (this.dirty) this._camera();
      const n = this.norm(x, y, z);
      return this.projN(n[0], n[1], n[2]);
    }
    /** Сетка поверхности n×n граней; цвет грани — высота и освещённость. */
    setSurface(f, o = {}) {
      const n = o.n || 28;
      const nodes = [];
      for (let j = 0; j <= n; j++) {
        const row = [];
        for (let i = 0; i <= n; i++) {
          const x = this.xd[0] + ((this.xd[1] - this.xd[0]) * i) / n;
          const y = this.yd[0] + ((this.yd[1] - this.yd[0]) * j) / n;
          let z = f(x, y);
          if (!Number.isFinite(z)) z = this.zd[0];
          z = clamp(z, this.zd[0], this.zd[1]);
          row.push({ N: this.norm(x, y, z), z });
        }
        nodes.push(row);
      }
      this.nodes = nodes;
      this.quads = [];
      const span = this.zd[1] - this.zd[0];
      for (let j = 0; j < n; j++) {
        for (let i = 0; i < n; i++) {
          const a = nodes[j][i];
          const b = nodes[j][i + 1];
          const c = nodes[j + 1][i + 1];
          const d = nodes[j + 1][i];
          const u = [c.N[0] - a.N[0], c.N[1] - a.N[1], c.N[2] - a.N[2]];
          const w = [d.N[0] - b.N[0], d.N[1] - b.N[1], d.N[2] - b.N[2]];
          const nr = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
          const nl = Math.hypot(nr[0], nr[1], nr[2]) || 1;
          const lam = Math.abs((nr[0] * LIGHT[0] + nr[1] * LIGHT[1] + nr[2] * LIGHT[2]) / nl);
          const t = ((a.z + b.z + c.z + d.z) / 4 - this.zd[0]) / span;
          const p = Math.round(10 + 62 * t);
          const s = Math.round(64 + 36 * lam);
          const el = S('path', { class: 's3' });
          el.style.fill = 'color-mix(in oklab, color-mix(in oklab, var(--accent) ' + p + '%, var(--bg3)) ' + s + '%, #000)';
          this.quads.push({ c: [a, b, c, d], el, depth: 0 });
        }
      }
      this.dirty = true;
    }
    _project() {
      this._camera();
      for (const row of this.nodes || []) for (const nd of row) nd.P = this.projN(nd.N[0], nd.N[1], nd.N[2]);
      for (const q of this.quads) {
        const [a, b, c, d] = q.c;
        q.el.setAttribute('d', 'M' + f2(a.P[0]) + ' ' + f2(a.P[1]) + 'L' + f2(b.P[0]) + ' ' + f2(b.P[1]) + 'L' + f2(c.P[0]) + ' ' + f2(c.P[1]) + 'L' + f2(d.P[0]) + ' ' + f2(d.P[1]) + 'Z');
        q.depth = (a.P[2] + b.P[2] + c.P[2] + d.P[2]) / 4;
      }
      this.quads.sort((p, q) => q.depth - p.depth);
      this._box();
      this.dirty = false;
    }
    /** Дно коробки с сеткой, подписи осей и вертикальная ось z в дальнем углу. */
    _box() {
      const g = this.back;
      g.replaceChildren();
      const [x0, x1] = this.xd;
      const [y0, y1] = this.yd;
      const zl = this.zd[0];
      const P = (x, y, z) => this.proj(x, y, z);
      const pt = (p) => f2(p[0]) + ' ' + f2(p[1]);
      const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => P(x, y, zl));
      g.appendChild(S('path', { class: 'p3-floor', d: 'M' + corners.map(pt).join('L') + 'Z' }));
      const xt = MC.fig.ticks(x0, x1, 4);
      const yt = MC.fig.ticks(y0, y1, 4);
      let d = '';
      for (const v of xt) d += 'M' + pt(P(v, y0, zl)) + 'L' + pt(P(v, y1, zl));
      for (const v of yt) d += 'M' + pt(P(x0, v, zl)) + 'L' + pt(P(x1, v, zl));
      g.appendChild(S('path', { class: 'grid', d }));
      // передние рёбра дна — для подписей делений
      const yEdge = P((x0 + x1) / 2, y0, zl)[2] < P((x0 + x1) / 2, y1, zl)[2] ? y0 : y1;
      const xEdge = P(x0, (y0 + y1) / 2, zl)[2] < P(x1, (y0 + y1) / 2, zl)[2] ? x0 : x1;
      const out = (p, q, k) => [p[0] + (p[0] - q[0]) * k, p[1] + (p[1] - q[1]) * k];
      const ctr = P((x0 + x1) / 2, (y0 + y1) / 2, zl);
      const lab = (p, s, cls) => g.appendChild(S('text', { class: cls, x: f2(p[0]), y: f2(p[1] + 4), 'text-anchor': 'middle' }, s));
      for (const v of xt) {
        const p = P(v, yEdge, zl);
        lab(out(p, P(v, (y0 + y1) / 2, zl), 0.16), MC.util.fmt(v, 2), 'tick-label');
      }
      for (const v of yt) {
        const p = P(xEdge, v, zl);
        lab(out(p, P((x0 + x1) / 2, v, zl), 0.16), MC.util.fmt(v, 2), 'tick-label');
      }
      lab(out(P((x0 + x1) / 2, yEdge, zl), ctr, 0.42), this.labels.x, 'lbl');
      lab(out(P(xEdge, (y0 + y1) / 2, zl), ctr, 0.42), this.labels.y, 'lbl');
      // ось z — в самом дальнем углу дна
      let far = [x0, y0];
      let best = -Infinity;
      for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
        const dd = P(x, y, zl)[2];
        if (dd > best) {
          best = dd;
          far = [x, y];
        }
      }
      const zb = P(far[0], far[1], this.zd[0]);
      const zt = P(far[0], far[1], this.zd[1]);
      g.appendChild(S('line', { class: 'axis', x1: f2(zb[0]), y1: f2(zb[1]), x2: f2(zt[0]), y2: f2(zt[1]) }));
      for (const v of MC.fig.ticks(this.zd[0], this.zd[1], 3)) {
        const p = P(far[0], far[1], v);
        g.appendChild(S('line', { class: 'axis', x1: f2(p[0] - 3), y1: f2(p[1]), x2: f2(p[0] + 3), y2: f2(p[1]) }));
        g.appendChild(S('text', { class: 'tick-label', x: f2(p[0] - 7), y: f2(p[1] + 4), 'text-anchor': 'end' }, MC.util.fmt(v, 2)));
      }
      g.appendChild(S('text', { class: 'lbl', x: f2(zt[0]), y: f2(zt[1] - 8), 'text-anchor': 'middle' }, this.labels.z));
    }
    /** Начать новый кадр: убрать прежние кривые, точки и подписи. */
    begin() {
      if (this.dirty) this._project();
      this.items = [];
      this.floorG.replaceChildren();
      this.front.replaceChildren();
    }
    _item(el, depth) {
      this.items.push({ el, depth });
      return el;
    }
    /** Ломаная в пространстве; каждое звено сортируется отдельно. bias — сдвиг к зрителю (кривая на поверхности). */
    line3(pts, cls = 'curve', o = {}) {
      const bias = o.bias !== undefined ? o.bias : 0.05;
      let prev = null;
      for (const p of pts) {
        if (!p || !p.every(Number.isFinite)) {
          prev = null;
          continue;
        }
        const P = this.proj(p[0], p[1], p[2]);
        if (prev) this._item(S('path', { class: cls, d: 'M' + f2(prev[0]) + ' ' + f2(prev[1]) + 'L' + f2(P[0]) + ' ' + f2(P[1]) }), (prev[2] + P[2]) / 2 - bias);
        prev = P;
      }
    }
    /** Полупрозрачный лоскут (плоскость, касательная плоскость): fn(u, v) → [x, y, z], u, v ∈ [0, 1]. */
    patch3(fn, nu, nv, cls, o = {}) {
      const bias = o.bias || 0;
      const P = [];
      for (let j = 0; j <= nv; j++) {
        const row = [];
        for (let i = 0; i <= nu; i++) {
          const p = fn(i / nu, j / nv);
          row.push(this.proj(p[0], p[1], p[2]));
        }
        P.push(row);
      }
      for (let j = 0; j < nv; j++) {
        for (let i = 0; i < nu; i++) {
          const q = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]];
          this._item(S('path', { class: cls, d: 'M' + q.map((p) => f2(p[0]) + ' ' + f2(p[1])).join('L') + 'Z' }), q.reduce((s, p) => s + p[2], 0) / 4 - bias);
        }
      }
      if (o.outline) {
        const edge = [];
        for (let i = 0; i <= nu; i++) edge.push(P[0][i]);
        for (let j = 1; j <= nv; j++) edge.push(P[j][nu]);
        for (let i = nu - 1; i >= 0; i--) edge.push(P[nv][i]);
        for (let j = nv - 1; j >= 0; j--) edge.push(P[j][0]);
        for (let k = 1; k < edge.length; k++) {
          const a = edge[k - 1];
          const b = edge[k];
          this._item(S('path', { class: o.outline, d: 'M' + f2(a[0]) + ' ' + f2(a[1]) + 'L' + f2(b[0]) + ' ' + f2(b[1]) }), (a[2] + b[2]) / 2 - bias - 0.002);
        }
        // пунктир поверх всего: край лоскута виден, даже когда его закрывает поверхность
        if (o.ghost) this.front.appendChild(S('path', { class: o.ghost, d: 'M' + edge.map((p) => f2(p[0]) + ' ' + f2(p[1])).join('L') + 'Z' }));
      }
    }
    dot3(x, y, z, cls = '', r = 5, o = {}) {
      const P = this.proj(x, y, z);
      return this._item(S('circle', { class: 'dot ' + cls, cx: f2(P[0]), cy: f2(P[1]), r }), P[2] - (o.bias !== undefined ? o.bias : 0.08));
    }
    /** Стрелка поверх всего (не закрывается поверхностью). */
    arrow3(a, b, cls = 'ink', o = {}) {
      const A = this.proj(a[0], a[1], a[2]);
      const B = this.proj(b[0], b[1], b[2]);
      const el = S('path', { class: 'arrow ' + cls, d: arrowPath(A, B, o.head || 9) });
      if (o.sorted) return this._item(el, (A[2] + B[2]) / 2 - (o.bias || 0.06));
      this.front.appendChild(el);
      return el;
    }
    text3(x, y, z, str, cls = 'lbl', o = {}) {
      const P = this.proj(x, y, z);
      const el = S('text', { class: cls, x: f2(P[0] + (o.dx || 0)), y: f2(P[1] + (o.dy || 0)), 'text-anchor': o.anchor || 'start' }, str);
      this.front.appendChild(el);
      return el;
    }
    /** Рисунок на дне коробки (z = нижняя граница): ломаные, стрелки — всегда под поверхностью. */
    floorPath(segs, cls) {
      const zl = this.zd[0];
      let d = '';
      for (const s of segs) {
        s.forEach((p, i) => {
          const P = this.proj(p[0], p[1], zl);
          d += (i ? 'L' : 'M') + f2(P[0]) + ' ' + f2(P[1]);
        });
      }
      const el = S('path', { class: cls, d });
      this.floorG.appendChild(el);
      return el;
    }
    floorArrow(x1, y1, x2, y2, cls = 'ink') {
      const zl = this.zd[0];
      const el = S('path', { class: 'arrow ' + cls, d: arrowPath(this.proj(x1, y1, zl), this.proj(x2, y2, zl), 8) });
      this.floorG.appendChild(el);
      return el;
    }
    floorDot(x, y, cls = '', r = 3.5) {
      const P = this.proj(x, y, this.zd[0]);
      const el = S('circle', { class: 'dot ' + cls, cx: f2(P[0]), cy: f2(P[1]), r });
      this.floorG.appendChild(el);
      return el;
    }
    /** Собрать кадр: грани поверхности и элементы сцены по глубине, от дальних к ближним. */
    render() {
      if (this.dirty) this._project();
      const it = this.items.sort((p, q) => q.depth - p.depth);
      const qs = this.quads;
      const out = new Array(qs.length + it.length);
      let i = 0;
      let j = 0;
      let k = 0;
      while (i < qs.length || j < it.length) {
        if (j >= it.length || (i < qs.length && qs[i].depth >= it[j].depth)) out[k++] = qs[i++].el;
        else out[k++] = it[j++].el;
      }
      this.main.replaceChildren(...out);
    }
    /** Вращение мышью, пальцем (по горизонтали; вертикаль — прокрутка страницы) и клавишами. */
    _rotation() {
      const svg = this.svg;
      let drag = null;
      const changed = () => {
        this.dirty = true;
        if (this.o.onview) this.o.onview();
      };
      svg.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.handle') || e.button > 0) return;
        drag = { x: e.clientX, y: e.clientY, az: this.az, el: this.el, touch: e.pointerType === 'touch' };
        svg.setPointerCapture(e.pointerId);
        svg.classList.add('rot');
      });
      svg.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const r = svg.getBoundingClientRect();
        const kx = (this.W / Math.max(1, r.width)) * 0.0105;
        this.setView(drag.az - (e.clientX - drag.x) * kx, drag.touch ? drag.el : drag.el + (e.clientY - drag.y) * kx * 0.8);
        changed();
        if (this.o.onrotate) this.o.onrotate();
      });
      const stop = () => {
        drag = null;
        svg.classList.remove('rot');
      };
      svg.addEventListener('pointerup', stop);
      svg.addEventListener('pointercancel', stop);
      svg.addEventListener('dblclick', () => {
        this.resetView();
        changed();
      });
      svg.addEventListener('keydown', (e) => {
        const step = 0.12;
        const m = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
        if (m) this.setView(this.az + m[0], this.el + m[1]);
        else if (e.key === 'Home') this.resetView();
        else return;
        e.preventDefault();
        changed();
      });
    }
  }

  function arrowPath(A, B, head) {
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    let d = 'M' + f2(A[0]) + ' ' + f2(A[1]) + 'L' + f2(B[0]) + ' ' + f2(B[1]);
    if (len > 2) {
      const ux = (B[0] - A[0]) / len;
      const uy = (B[1] - A[1]) / len;
      const h = Math.min(head, len * 0.45);
      const w = h * 0.55;
      d += 'M' + f2(B[0] - ux * h - uy * w) + ' ' + f2(B[1] - uy * h + ux * w) + 'L' + f2(B[0]) + ' ' + f2(B[1]) + 'L' + f2(B[0] - ux * h + uy * w) + ' ' + f2(B[1] - uy * h - ux * w);
    }
    return d;
  }

  /* =================================================================================
   * Пошаговая анимация. stages: [{key, label, dur (секунды)}]; paint({key, u, t, done}) рисует кадр,
   * u ∈ [0, 1] — ход внутри шага. Без prefers-reduced-motion — пуск, когда рисунок впервые виден;
   * за пределами экрана — пауза. Возвращает элементы управления и методы.
   * ================================================================================= */
  const ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

  function stageAt(stages, t) {
    let acc = 0;
    for (const s of stages) {
      if (t < acc + s.dur) return { key: s.key, u: (t - acc) / s.dur, start: acc };
      acc += s.dur;
    }
    const last = stages[stages.length - 1];
    return { key: last.key, u: 1, start: acc - last.dur };
  }

  function timeline(o) {
    const stages = o.stages;
    const total = stages.reduce((s, x) => s + x.dur, 0);
    const reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const T = o.text || {};
    let t = total;
    let playing = false;
    let raf = 0;
    let last = 0;
    let seen = false;
    const playBtn = MC.fig.button('play', T.play || 'Play', () => (playing ? pause() : play()));
    const restartBtn = MC.fig.button('reset', T.restart || 'Restart', () => {
      t = 0;
      play();
    });
    const scrub = H('input', { type: 'range', min: 0, max: Math.round(total * 100), step: 1, value: Math.round(total * 100), 'aria-label': T.progress || 'Progress' });
    scrub.addEventListener('input', () => {
      pause();
      t = Number(scrub.value) / 100;
      paint();
    });
    const chips = stages.map((s, i) => {
      const b = H('button', { type: 'button', class: 'tl-chip' }, H('span', { class: 'n' }, String(i + 1)), MC.fig.rich(s.label));
      b.addEventListener('click', () => {
        let acc = 0;
        for (let k = 0; k < i; k++) acc += stages[k].dur;
        t = acc;
        play();
      });
      return b;
    });
    const el = H('div', { class: 'tl' }, H('div', { class: 'tl-row' }, playBtn, restartBtn, scrub), H('div', { class: 'tl-chips' }, ...chips));

    function setBtn() {
      playBtn.replaceChildren(MC.ui.icon(playing ? 'pause' : 'play'), playing ? T.pause || 'Pause' : T.play || 'Play');
    }
    function paint() {
      const s = stageAt(stages, t);
      const done = t >= total - 1e-9;
      scrub.value = String(Math.round(t * 100));
      const idx = stages.findIndex((x) => x.key === s.key);
      chips.forEach((c, i) => {
        c.classList.toggle('on', !done && i === idx);
        c.classList.toggle('past', done || i < idx);
      });
      o.paint({ key: s.key, u: s.u, e: ease(s.u), t, done });
    }
    function frame(ts) {
      const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
      last = ts;
      t = Math.min(total, t + dt);
      paint();
      if (t >= total) {
        playing = false;
        setBtn();
        return;
      }
      if (playing) raf = root.requestAnimationFrame(frame);
    }
    function play() {
      if (reduce) return toEnd();
      if (t >= total - 1e-9) t = 0;
      seen = true;
      if (playing) return;
      playing = true;
      last = 0;
      setBtn();
      raf = root.requestAnimationFrame(frame);
    }
    function pause() {
      if (!playing) return;
      playing = false;
      root.cancelAnimationFrame(raf);
      setBtn();
    }
    function toEnd() {
      pause();
      t = total;
      paint();
    }
    function playFrom(key) {
      let acc = 0;
      for (const s of stages) {
        if (s.key === key) break;
        acc += s.dur;
      }
      t = acc;
      if (reduce) return toEnd();
      play();
    }
    setBtn();
    // первый показ: запуск, когда рисунок виден наполовину; ушёл с экрана — пауза
    if (root.IntersectionObserver && o.host && !reduce) {
      const io = new root.IntersectionObserver((es) => {
        for (const e of es) {
          if (e.isIntersecting && !seen) {
            seen = true;
            t = 0;
            play();
          } else if (!e.isIntersecting) pause();
        }
      }, { threshold: 0.45 });
      io.observe(o.host);
    }
    return { el, play, pause, toEnd, playFrom, paint, playing: () => playing, done: () => t >= total - 1e-9, total };
  }

  Plot3D.timeline = timeline;
  Plot3D.isolines = isolines;
  Plot3D.ease = ease;
  Plot3D.stageAt = stageAt;
  MC.Plot3D = Plot3D;
})(typeof window !== 'undefined' ? window : globalThis);
