/* Урок 7.47 «Стандартные и канонические задачи линейного программирования. Теоремы двойственности»
 * (Куликов, гл. 9, § 2):
 * рисунок 1 «Задача линейного программирования на плоскости» — допустимая область стандартной задачи на минимум
 * с двумя неизвестными, линия уровня целевой формы и оптимальная вершина (рацион, упражнение 3, неограниченная и
 * недопустимая задачи);
 * рисунок 2 «Пара двойственных задач» — задача о рационе и двойственная к ней рядом; при любых ценах γ₁, γ₂ значения
 * равны (теорема 2.7), а произведения x_k·y_k равны нулю (теорема равновесия). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Задача линейного программирования на плоскости: $\\min {}^t\\boldsymbol{c}\\boldsymbol{y}$',
      t2: 'Пара двойственных задач: $\\min {}^t\\boldsymbol{c}\\boldsymbol{y} = \\max {}^t\\boldsymbol{b}\\boldsymbol{z}$',
      aria1: 'Допустимая область стандартной задачи на минимум, линия уровня целевой формы и оптимальная вершина',
      aria2p: 'Допустимая область задачи о рационе и оптимальный вектор y',
      aria2d: 'Допустимая область двойственной задачи и оптимальный вектор z',
      task: 'задача', level: 'уровень $t$', g1: 'цена $\\gamma_1$', g2: 'цена $\\gamma_2$',
      pDiet: 'рацион', pEx3: 'упражнение 3', pUnb: 'нет минимума', pInf: 'недопустимая',
      form: 'целевая форма', t: '$t$', opt: 'значение задачи', vert: 'оптимальный $\\boldsymbol{y}$',
      pv: '$\\min {}^t\\boldsymbol{c}\\boldsymbol{y}$', dv: '$\\max {}^t\\boldsymbol{b}\\boldsymbol{z}$',
      y: '$\\boldsymbol{y}$', z: '$\\boldsymbol{z}$', x: '$(x_1; x_2)$', xy: '$x_1y_1,\\ x_2y_2$',
      prim: 'задача С (рацион)', dual: 'задача С*',
      none: 'нет', segm: 'отрезок',
      inside: (t) => 'Прямая уровня t = ' + t + ' пересекает допустимую область: есть допустимые векторы с таким значением формы. Уменьшайте t.',
      outside: (t) => 'Прямая уровня t = ' + t + ' не пересекает допустимую область: значение ' + t + ' недостижимо.',
      atOpt: (t) => 'Прямая касается области в оптимальной вершине: t = ' + t + ' — значение задачи.',
      atSeg: (t) => 'Прямая уровня t = ' + t + ' идёт вдоль стороны области: все точки отрезка оптимальны (упражнение 3).',
      unb: 'Форма неограничена снизу: прямая уровня при любом t пересекает область. Задача допустима, но решения нет; двойственная задача недопустима (теорема 2.7).',
      inf: 'Полуплоскости не пересекаются: задача недопустима. Двойственная к ней тоже недопустима (упражнение 2).',
      eq: (v) => 'Значения равны: min = max = ' + v + ' (теорема 2.7). Произведения xₖ·yₖ равны нулю (теорема равновесия).',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'A linear programming problem in the plane: $\\min {}^t\\boldsymbol{c}\\boldsymbol{y}$',
      t2: 'A pair of dual problems: $\\min {}^t\\boldsymbol{c}\\boldsymbol{y} = \\max {}^t\\boldsymbol{b}\\boldsymbol{z}$',
      aria1: 'The feasible region of a standard minimum problem, a level line of the objective form and the optimal vertex',
      aria2p: 'The feasible region of the diet problem and the optimal vector y',
      aria2d: 'The feasible region of the dual problem and the optimal vector z',
      task: 'problem', level: 'level $t$', g1: 'price $\\gamma_1$', g2: 'price $\\gamma_2$',
      pDiet: 'diet', pEx3: 'exercise 3', pUnb: 'no minimum', pInf: 'infeasible',
      form: 'objective form', t: '$t$', opt: 'value of the problem', vert: 'optimal $\\boldsymbol{y}$',
      pv: '$\\min {}^t\\boldsymbol{c}\\boldsymbol{y}$', dv: '$\\max {}^t\\boldsymbol{b}\\boldsymbol{z}$',
      y: '$\\boldsymbol{y}$', z: '$\\boldsymbol{z}$', x: '$(x_1, x_2)$', xy: '$x_1y_1,\\ x_2y_2$',
      prim: 'problem C (diet)', dual: 'problem C*',
      none: 'none', segm: 'segment',
      inside: (t) => 'The level line t = ' + t + ' meets the feasible region: some feasible vectors give this value. Decrease t.',
      outside: (t) => 'The level line t = ' + t + ' misses the feasible region: the value ' + t + ' cannot be reached.',
      atOpt: (t) => 'The line touches the region at the optimal vertex: t = ' + t + ' is the value of the problem.',
      atSeg: (t) => 'The level line t = ' + t + ' runs along a side of the region: every point of the segment is optimal (exercise 3).',
      unb: 'The form is unbounded below: the level line meets the region for every t. The problem is feasible but has no solution; the dual problem is infeasible (theorem 2.7).',
      inf: 'The half-planes do not intersect: the problem is infeasible. Its dual is infeasible as well (exercise 2).',
      eq: (v) => 'The values are equal: min = max = ' + v + ' (theorem 2.7). The products xₖ·yₖ are zero (equilibrium theorem).',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Tekislikdagi chiziqli dasturlash masalasi: $\\min {}^t\\boldsymbol{c}\\boldsymbol{y}$',
      t2: 'O‘zaro ikkilanma masalalar jufti: $\\min {}^t\\boldsymbol{c}\\boldsymbol{y} = \\max {}^t\\boldsymbol{b}\\boldsymbol{z}$',
      aria1: 'Standart minimum masalasining joiz sohasi, maqsad formasining sath chizig‘i va optimal uch',
      aria2p: 'Ratsion masalasining joiz sohasi va optimal y vektor',
      aria2d: 'Ikkilanma masalaning joiz sohasi va optimal z vektor',
      task: 'masala', level: '$t$ sath', g1: '$\\gamma_1$ narx', g2: '$\\gamma_2$ narx',
      pDiet: 'ratsion', pEx3: '3-mashq', pUnb: 'minimum yo‘q', pInf: 'joiz emas',
      form: 'maqsad formasi', t: '$t$', opt: 'masala qiymati', vert: 'optimal $\\boldsymbol{y}$',
      pv: '$\\min {}^t\\boldsymbol{c}\\boldsymbol{y}$', dv: '$\\max {}^t\\boldsymbol{b}\\boldsymbol{z}$',
      y: '$\\boldsymbol{y}$', z: '$\\boldsymbol{z}$', x: '$(x_1; x_2)$', xy: '$x_1y_1,\\ x_2y_2$',
      prim: 'C masala (ratsion)', dual: 'C* masala',
      none: 'yo‘q', segm: 'kesma',
      inside: (t) => 't = ' + t + ' sath to‘g‘ri chizig‘i joiz sohani kesadi: formaning shunday qiymatli joiz vektorlari bor. t ni kamaytiring.',
      outside: (t) => 't = ' + t + ' sath to‘g‘ri chizig‘i joiz sohani kesmaydi: ' + t + ' qiymatiga erishib bo‘lmaydi.',
      atOpt: (t) => 'To‘g‘ri chiziq sohaga optimal uchda tegadi: t = ' + t + ' — masala qiymati.',
      atSeg: (t) => 't = ' + t + ' sath to‘g‘ri chizig‘i soha tomoni bo‘ylab o‘tadi: kesmaning barcha nuqtalari optimal (3-mashq).',
      unb: 'Forma quyidan chegaralanmagan: sath chizig‘i har qanday t da sohani kesadi. Masala joiz, lekin yechimi yo‘q; ikkilanma masala joiz emas (2.7-teorema).',
      inf: 'Yarim tekisliklar kesishmaydi: masala joiz emas. Unga ikkilanma masala ham joiz emas (2-mashq).',
      eq: (v) => 'Qiymatlar teng: min = max = ' + v + ' (2.7-teorema). xₖ·yₖ ko‘paytmalar nolga teng (muvozanat teoremasi).',
    },
  });

  const EPS = 1e-9;
  const cl = (x) => (Math.abs(x) < 1e-9 ? 0 : x);
  const f2 = (x) => U.fmt(cl(x), 2);

  /** Отсечение многоугольника полуплоскостью a1·x + a2·y + b ≤ 0 (Сазерленд — Ходжмен). */
  function clip(poly, c) {
    const out = [];
    const val = (p) => c[0] * p[0] + c[1] * p[1] + c[2];
    for (let i = 0; i < poly.length; i++) {
      const P = poly[i];
      const Q = poly[(i + 1) % poly.length];
      const vp = val(P);
      const vq = val(Q);
      if (vp <= EPS) out.push(P);
      if ((vp < -EPS && vq > EPS) || (vp > EPS && vq < -EPS)) {
        const t = vp / (vp - vq);
        out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]);
      }
    }
    return out;
  }

  /** Ограничения задачи С (Ay + b ≤ 0, y ≥ 0) в виде [a1, a2, β]: a1·y1 + a2·y2 + β ≤ 0. */
  function cons(A, b) {
    return A.map((r, i) => [r[0], r[1], b[i]]).concat([[-1, 0, 0], [0, -1, 0]]);
  }
  const ok = (C, p) => C.every((c) => c[0] * p[0] + c[1] * p[1] + c[2] <= 1e-7);

  /** Минимум формы w·p при ограничениях C (перебор вершин); {status: 'opt'|'unb'|'inf', val, pts}. */
  function solve(C, w) {
    const V = [];
    for (let i = 0; i < C.length; i++) {
      for (let j = i + 1; j < C.length; j++) {
        const d = C[i][0] * C[j][1] - C[i][1] * C[j][0];
        if (Math.abs(d) < 1e-12) continue;
        const x = (-C[i][2] * C[j][1] + C[j][2] * C[i][1]) / d;
        const y = (-C[i][0] * C[j][2] + C[j][0] * C[i][2]) / d;
        if (ok(C, [x, y])) V.push([x, y]);
      }
    }
    if (!V.length) return { status: 'inf' };
    // неограниченность: крайние лучи конуса рецессии лежат на граничных прямых
    const dirs = [[1, 0], [0, 1]];
    C.forEach((c) => dirs.push([-c[1], c[0]], [c[1], -c[0]]));
    for (const d of dirs) {
      if (C.every((c) => c[0] * d[0] + c[1] * d[1] <= 1e-12) && w[0] * d[0] + w[1] * d[1] < -1e-12) return { status: 'unb' };
    }
    let best = Infinity;
    V.forEach((p) => (best = Math.min(best, w[0] * p[0] + w[1] * p[1])));
    const pts = [];
    V.forEach((p) => {
      if (Math.abs(w[0] * p[0] + w[1] * p[1] - best) < 1e-7 && !pts.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-7)) pts.push(p);
    });
    return { status: 'opt', val: best, pts };
  }

  function makePlot(host, label, box) {
    const st = { p: null, w: 0 };
    st.build = () => {
      const W = U.clamp(Math.round(host.clientWidth || 720), 280, 720);
      if (W === st.w && st.p) return false;
      st.w = W;
      host.replaceChildren();
      st.p = new MC.Plot(host, { width: W, height: Math.round(W * (W < 500 ? 0.82 : box.k || 0.6)), x: box.x, y: box.y, label });
      st.p.axes({ xLabel: box.xl, yLabel: box.yl });
      return true;
    };
    return st;
  }

  /** Прямая a1·x + a2·y + β = 0 в пределах области графика. */
  function line(p, c, cls, layer) {
    const [x0, x1] = p.xd;
    const [y0, y1] = p.yd;
    if (Math.abs(c[1]) > 1e-12) p.seg(x0, -(c[0] * x0 + c[2]) / c[1], x1, -(c[0] * x1 + c[2]) / c[1], cls, layer);
    else if (Math.abs(c[0]) > 1e-12) p.seg(-c[2] / c[0], y0, -c[2] / c[0], y1, cls, layer);
  }

  function region(p, C) {
    const [x0, x1] = p.xd;
    const [y0, y1] = p.yd;
    let poly = [[x0 - 1, y0 - 1], [x1 + 1, y0 - 1], [x1 + 1, y1 + 1], [x0 - 1, y1 + 1]];
    C.forEach((c) => {
      if (poly.length) poly = clip(poly, c);
    });
    if (poly.length > 2) p.polygon(poly, 'poly', 'main');
    return poly;
  }

  /* ------------------- Рисунок 1: задача на плоскости ------------------- */
  const PRE = {
    diet: { A: [[-1, -1], [-1, -3]], b: [4, 6], c: [2, 3], x: [-0.4, 8], y: [-0.4, 6], t: 9 },
    ex3: { A: [[-1, -1]], b: [1], c: [1, 1], x: [-0.2, 3], y: [-0.2, 2.4], t: 1.6 },
    unb: { A: [[1, -1]], b: [-1], c: [-1, 0], x: [-0.4, 7], y: [-0.4, 5.4], t: -2 },
    inf: { A: [[1, -1], [-1, 1]], b: [1, 1], c: [-1, -1], x: [-0.4, 6], y: [-0.4, 4.6], t: -3 },
  };

  MC.widget('lp-plane', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    const st = { key: 'diet', t: PRE.diet.t };
    let sLev = null;
    const range = () => {
      const P = PRE[st.key];
      const vals = [];
      [P.x[0], P.x[1]].forEach((x) => [P.y[0], P.y[1]].forEach((y) => vals.push(P.c[0] * x + P.c[1] * y)));
      return [Math.floor(Math.min(...vals)), Math.ceil(Math.max(...vals))];
    };
    const sSeg = F.seg([
      { value: 'diet', label: T.pDiet }, { value: 'ex3', label: T.pEx3 }, { value: 'unb', label: T.pUnb }, { value: 'inf', label: T.pInf },
    ], st.key, (v) => {
      st.key = v;
      const r = range();
      sLev.input.min = r[0];
      sLev.input.max = r[1];
      st.t = PRE[v].t;
      sLev.set(st.t);
      P.w = 0;
      draw();
    }, T.task);
    const r0 = range();
    sLev = F.slider({ label: T.level, min: r0[0], max: r0[1], step: 0.1, value: st.t, fmt: (v) => U.fmt(v, 1), oninput: (v) => {
      st.t = v;
      draw();
    } });
    fig.controls.append(MC.h('div', { class: 'ctl' }, MC.h('span', null, T.task), sSeg.el), sLev.el);
    const ro = F.readout(fig.readout, [
      { key: 'form', label: T.form },
      { key: 't', label: T.t },
      { key: 'opt', label: T.opt },
      { key: 'vert', label: T.vert },
    ]);
    const P = makePlot(fig.plot, T.aria1, { x: PRE.diet.x, y: PRE.diet.y, xl: 'y₁', yl: 'y₂' });

    function draw() {
      const Q = PRE[st.key];
      P.build();
      const p = P.p;
      p.setDomain(Q.x, Q.y);
      p.axes({ xLabel: 'y₁', yLabel: 'y₂' });
      p.clear('main');
      const C = cons(Q.A, Q.b);
      region(p, C);
      Q.A.forEach((r, i) => line(p, [r[0], r[1], Q.b[i]], 'curve faint thin', 'main'));
      const res = solve(C, Q.c);
      line(p, [Q.c[0], Q.c[1], -st.t], 'curve accent', 'main');
      // стрелка убывания формы — против вектора c
      const nc = Math.hypot(Q.c[0], Q.c[1]);
      const mid = [(Q.x[0] + Q.x[1]) * 0.62, (Q.y[0] + Q.y[1]) * 0.62];
      const sc = (Q.x[1] - Q.x[0]) * 0.09;
      p.arrow(mid[0], mid[1], mid[0] - (Q.c[0] / nc) * sc, mid[1] - (Q.c[1] / nc) * sc, 'accent', 'main');
      const fs = (Q.c[0] ? U.fmt(Q.c[0], 0) + 'y₁' : '') + (Q.c[1] ? (Q.c[1] > 0 ? (Q.c[0] ? ' + ' : '') : ' − ') + (Math.abs(Q.c[1]) === 1 ? '' : U.fmt(Math.abs(Q.c[1]), 0)) + 'y₂' : '');
      ro.set('form', fs.replace(/^1y/, 'y').replace(/^−1y/, '−y'));
      ro.set('t', U.fmt(st.t, 1), 'accent');
      let msg;
      let good = false;
      if (res.status === 'inf') {
        ro.set('opt', T.none);
        ro.set('vert', '—');
        msg = T.inf;
      } else if (res.status === 'unb') {
        ro.set('opt', '−∞');
        ro.set('vert', T.none);
        msg = T.unb;
      } else {
        if (res.pts.length > 1) p.seg(res.pts[0][0], res.pts[0][1], res.pts[1][0], res.pts[1][1], 'curve warm', 'main');
        res.pts.forEach((q) => p.dot(q[0], q[1], 'warm'));
        ro.set('opt', f2(res.val), 'warm');
        ro.set('vert', res.pts.length > 1 ? T.segm + ' ' + U.pt(cl(res.pts[0][0]), cl(res.pts[0][1]), 2) + '–' + U.pt(cl(res.pts[1][0]), cl(res.pts[1][1]), 2) : U.pt(cl(res.pts[0][0]), cl(res.pts[0][1]), 2), 'warm');
        const tt = U.fmt(st.t, 1);
        if (Math.abs(st.t - res.val) < 0.05) {
          msg = res.pts.length > 1 ? T.atSeg(tt) : T.atOpt(tt);
          good = true;
        } else msg = st.t > res.val ? T.inside(tt) : T.outside(tt);
      }
      fig.note.className = 'fig-note' + (good ? ' ok' : '');
      fig.note.textContent = msg;
    }
    draw();
    window.addEventListener('resize', () => {
      if (U.clamp(Math.round(fig.plot.clientWidth || 720), 280, 720) !== P.w) draw();
    });
  });

  /* ------------------- Рисунок 2: пара двойственных задач ------------------- */
  const DA = [[-1, -1], [-1, -3]];
  const DB = [4, 6];

  MC.widget('lp-dual', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    const st = { g: [2, 3] };
    const s1 = F.slider({ label: T.g1, min: 0.5, max: 6, step: 0.5, value: 2, fmt: (v) => U.fmt(v, 1), oninput: (v) => {
      st.g[0] = v;
      draw();
    } });
    const s2 = F.slider({ label: T.g2, min: 0.5, max: 6, step: 0.5, value: 3, fmt: (v) => U.fmt(v, 1), oninput: (v) => {
      st.g[1] = v;
      draw();
    } });
    fig.controls.append(s1.el, s2.el);
    const ro = F.readout(fig.readout, [
      { key: 'pv', label: T.pv },
      { key: 'dv', label: T.dv },
      { key: 'y', label: T.y },
      { key: 'z', label: T.z },
      { key: 'x', label: T.x },
      { key: 'xy', label: T.xy },
    ]);
    const grid = MC.h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px' });
    const hostP = MC.h('div', { style: 'min-width:0' });
    const hostD = MC.h('div', { style: 'min-width:0' });
    grid.append(
      MC.h('div', { style: 'min-width:0' }, MC.h('p', { class: 'fig-note', style: 'margin:0 0 4px' }, T.prim), hostP),
      MC.h('div', { style: 'min-width:0' }, MC.h('p', { class: 'fig-note', style: 'margin:0 0 4px' }, T.dual), hostD),
    );
    fig.plot.appendChild(grid);
    const PP = makePlot(hostP, T.aria2p, { x: [-0.3, 7], y: [-0.3, 5.5], xl: 'y₁', yl: 'y₂', k: 0.8 });
    const PD = makePlot(hostD, T.aria2d, { x: [-0.2, 6.5], y: [-0.15, 3], xl: 'z₁', yl: 'z₂', k: 0.8 });

    function draw() {
      PP.build();
      PD.build();
      const g = st.g;
      // прямая задача С: Ay + b ≤ 0, y ≥ 0, min g·y
      const p = PP.p;
      p.clear('main');
      const CP = cons(DA, DB);
      region(p, CP);
      DA.forEach((r, i) => line(p, [r[0], r[1], DB[i]], 'curve faint thin', 'main'));
      const rp = solve(CP, g);
      // двойственная С*: tA z + c ≥ 0, z ≥ 0, max b·z  ⇔  min (−b)·z при −tA z − c ≤ 0
      const q = PD.p;
      q.clear('main');
      const CD = [[-DA[0][0], -DA[1][0], -g[0]], [-DA[0][1], -DA[1][1], -g[1]], [-1, 0, 0], [0, -1, 0]];
      region(q, CD);
      CD.slice(0, 2).forEach((c) => line(q, c, 'curve faint thin', 'main'));
      const rd = solve(CD, [-DB[0], -DB[1]]);
      const y = rp.pts[0];
      const z = rd.pts[0];
      const pv = rp.val;
      const dv = -rd.val;
      line(p, [g[0], g[1], -pv], 'curve accent', 'main');
      line(q, [DB[0], DB[1], -dv], 'curve accent', 'main');
      p.dot(y[0], y[1], 'warm');
      q.dot(z[0], z[1], 'warm');
      const x = [DA[0][0] * z[0] + DA[1][0] * z[1] + g[0], DA[0][1] * z[0] + DA[1][1] * z[1] + g[1]];
      ro.set('pv', f2(pv), 'accent');
      ro.set('dv', f2(dv), 'accent');
      ro.set('y', U.pt(cl(y[0]), cl(y[1]), 2), 'warm');
      ro.set('z', U.pt(cl(z[0]), cl(z[1]), 2), 'warm');
      ro.set('x', U.pt(cl(x[0]), cl(x[1]), 2));
      ro.set('xy', f2(x[0] * y[0]) + U.sep() + ' ' + f2(x[1] * y[1]));
      fig.note.className = 'fig-note ok';
      fig.note.textContent = T.eq(f2(pv));
    }
    draw();
    window.addEventListener('resize', () => {
      const w1 = U.clamp(Math.round(hostP.clientWidth || 720), 280, 720);
      if (w1 !== PP.w) draw();
    });
  });
})();
