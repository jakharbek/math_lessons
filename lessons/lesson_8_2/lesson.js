/* Урок 8.2 «Якобианы и векторное цепное правило»: якобиан как местное линейное отображение
 * (jac-map: вперёд J·h, назад Jᵀ·ȳ) и обратный проход линейного слоя (outer-grad: W̄ = z̄ xᵀ, x̄ = Wᵀz̄).
 * Числа слоя и пример урока проверяет tests/js/backprop.test.js (MC.jacLesson). */
(function (root) {
  'use strict';
  const MC = root.MC;

  /* ------------------------------ слой tanh(Wu + c) ------------------------------ */
  const LAYER = { W: [[1.4, -0.8], [0.6, 1.2]], c: [0.1, -0.2] };
  function F(u) {
    const z = [0, 1].map((i) => LAYER.W[i][0] * u[0] + LAYER.W[i][1] * u[1] + LAYER.c[i]);
    return z.map(Math.tanh);
  }
  /** Якобиан: J = diag(1 − a²) · W. */
  function J(u) {
    const a = F(u);
    return [0, 1].map((i) => [0, 1].map((j) => (1 - a[i] * a[i]) * LAYER.W[i][j]));
  }
  /** Линейный слой урока: W 3×2, x = (2; 1), z̄ = (1; −1; 2). */
  const LIN = { W: [[1, -1], [2, 0], [0, 1]], x: [2, 1], zbar: [1, -1, 2] };
  MC.jacLesson = { LAYER, F, J, LIN };
  if (!MC.widget || !root.document) return;

  const U = MC.util;
  const H = MC.h;
  const B = MC.bpui;
  const fmt = (v, d = 3) => U.fmt(Math.abs(v) < 5e-13 ? 0 : v, d);

  const T = MC.i18n.pick({
    ru: {
      j: {
        kicker: 'Рисунок 1', title: 'Якобиан — линейное приближение слоя', aria1: 'Плоскость входов u', aria2: 'Плоскость выходов F(u)',
        cap1: 'вход $u$', cap2: 'выход $F(u) = \\tanh(Wu + c)$', mode: 'Направление', modes: ['Вперёд: $J h$', 'Назад: $J^{\\mathsf T}\\bar y$'],
        det: 'det J', err: 'ошибка приближения', dual: '$\\bar y \\cdot Jh$ и $\\bar x \\cdot h$',
        fwd: (e, r) => 'Синяя стрелка J·h почти совпадает с настоящим сдвигом выхода (оранжевая точка). Ошибка ' + e + ' при |h| = ' + r + ' — второго порядка малости: уменьшите h вдвое, ошибка уменьшится примерно вчетверо.',
        back: (a, b) => 'Обратный ход: тяните ȳ на правой плоскости. Слева — x̄ = Jᵀȳ. Для любого h выполнено ȳ·(Jh) = x̄·h: ' + a + ' = ' + b + '. Именно поэтому x̄ = Jᵀȳ — градиент по входу.',
        hint: 'Тяните точку u и конец стрелки h слева.',
      },
      o: {
        kicker: 'Рисунок 2', title: 'Обратный проход линейного слоя $z = Wx + b$',
        x: 'вход $x$', zb: 'сопряжённое выхода $\\bar z$', pick: 'Нажмите клетку матрицы $\\bar W$ — покажу, из чего она собрана.',
        cell: (i, j, zi, xj, v) => 'W̄' + i + j + ' = z̄' + i + ' · x' + j + ' = ' + zi + ' · ' + xj + ' = ' + v + '. Вес Wᵢⱼ связывает вход j с выходом i, поэтому его градиент — произведение «ошибки» выхода i на вход j.',
        rank: 'Матрица W̄ = z̄ xᵀ — внешнее произведение: все её строки пропорциональны xᵀ, все столбцы — z̄ (ранг 1).',
      },
    },
    en: {
      j: {
        kicker: 'Figure 1', title: 'The Jacobian — the linear approximation of a layer', aria1: 'Plane of inputs u', aria2: 'Plane of outputs F(u)',
        cap1: 'input $u$', cap2: 'output $F(u) = \\tanh(Wu + c)$', mode: 'Direction', modes: ['Forward: $J h$', 'Backward: $J^{\\mathsf T}\\bar y$'],
        det: 'det J', err: 'approximation error', dual: '$\\bar y \\cdot Jh$ and $\\bar x \\cdot h$',
        fwd: (e, r) => 'The blue arrow J·h almost coincides with the true shift of the output (the orange dot). The error ' + e + ' at |h| = ' + r + ' is of second order: halve h and the error drops about fourfold.',
        back: (a, b) => 'The backward direction: drag ȳ on the right plane. On the left is x̄ = Jᵀȳ. For every h, ȳ·(Jh) = x̄·h: ' + a + ' = ' + b + '. This is exactly why x̄ = Jᵀȳ is the gradient with respect to the input.',
        hint: 'Drag the point u and the tip of the arrow h on the left.',
      },
      o: {
        kicker: 'Figure 2', title: 'The backward pass of a linear layer $z = Wx + b$',
        x: 'input $x$', zb: 'output adjoint $\\bar z$', pick: 'Click a cell of the matrix $\\bar W$ — I will show what it is made of.',
        cell: (i, j, zi, xj, v) => 'W̄' + i + j + ' = z̄' + i + ' · x' + j + ' = ' + zi + ' · ' + xj + ' = ' + v + '. The weight Wᵢⱼ links input j to output i, so its gradient is the “error” of output i times input j.',
        rank: 'The matrix W̄ = z̄ xᵀ is an outer product: all its rows are proportional to xᵀ, all its columns to z̄ (rank 1).',
      },
    },
    uz: {
      j: {
        kicker: '1-rasm', title: 'Yakobian — qatlamning chiziqli yaqinlashuvi', aria1: 'u kirishlar tekisligi', aria2: 'F(u) chiqishlar tekisligi',
        cap1: 'kirish $u$', cap2: 'chiqish $F(u) = \\tanh(Wu + c)$', mode: 'Yo‘nalish', modes: ['Oldinga: $J h$', 'Orqaga: $J^{\\mathsf T}\\bar y$'],
        det: 'det J', err: 'yaqinlashish xatosi', dual: '$\\bar y \\cdot Jh$ va $\\bar x \\cdot h$',
        fwd: (e, r) => 'Ko‘k J·h strelkasi chiqishning haqiqiy siljishi (to‘q sariq nuqta) bilan deyarli ustma-ust tushadi. |h| = ' + r + ' da xato ' + e + ' — ikkinchi tartibli kichik: h ni ikki marta kamaytiring, xato taxminan to‘rt marta kamayadi.',
        back: (a, b) => 'Orqaga yo‘nalish: o‘ng tekislikda ȳ ni torting. Chapda — x̄ = Jᵀȳ. Har qanday h uchun ȳ·(Jh) = x̄·h: ' + a + ' = ' + b + '. Aynan shuning uchun x̄ = Jᵀȳ — kirish bo‘yicha gradiyent.',
        hint: 'Chapda u nuqtani va h strelka uchini torting.',
      },
      o: {
        kicker: '2-rasm', title: '$z = Wx + b$ chiziqli qatlamning teskari o‘tishi',
        x: 'kirish $x$', zb: 'chiqish qo‘shmasi $\\bar z$', pick: '$\\bar W$ matritsa katagini bosing — u nimadan yig‘ilganini ko‘rsataman.',
        cell: (i, j, zi, xj, v) => 'W̄' + i + j + ' = z̄' + i + ' · x' + j + ' = ' + zi + ' · ' + xj + ' = ' + v + '. Wᵢⱼ vazn j kirishni i chiqish bilan bog‘laydi, shuning uchun uning gradiyenti — i chiqish «xatosi» va j kirish ko‘paytmasi.',
        rank: 'W̄ = z̄ xᵀ matritsa — tashqi ko‘paytma: uning barcha satrlari xᵀ ga, barcha ustunlari z̄ ga proporsional (rangi 1).',
      },
    },
  });

  /* ==================== рисунок 1: якобиан слоя (jac-map) ==================== */
  MC.widget('jac-map', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.j.kicker, title: T.j.title });
    const W = B.widthOf(fig.plot);
    const two = W >= 600;
    const cw = two ? Math.floor((W - 20) / 2) : W;
    const grid = H('div', { class: 'p3-side' + (two ? ' two' : '') });
    const c1 = H('div', { class: 'p3-cell' });
    const c2 = H('div', { class: 'p3-cell' });
    grid.append(c1, c2);
    fig.plot.appendChild(grid);
    c1.appendChild(H('div', { class: 'p3-cap' }, MC.fig.rich(T.j.cap1)));
    const pin = new MC.Plot(c1, { width: cw, height: cw, x: [-2, 2], y: [-2, 2], equal: true, label: T.j.aria1, margin: { l: 30, r: 10, t: 10, b: 26 } });
    c2.appendChild(H('div', { class: 'p3-cap' }, MC.fig.rich(T.j.cap2)));
    const pout = new MC.Plot(c2, { width: cw, height: cw, x: [-1.08, 1.08], y: [-1.08, 1.08], equal: true, label: T.j.aria2, margin: { l: 30, r: 10, t: 10, b: 26 } });
    pin.axes({ xLabel: 'u₁', yLabel: 'u₂' });
    pout.axes({ xLabel: 'y₁', yLabel: 'y₂' });
    // образ сетки: линии u₁ = const и u₂ = const после слоя
    const lines = [];
    for (let k = -2; k <= 2.001; k += 0.5) {
      lines.push(Array.from({ length: 81 }, (_, i) => [k, -2 + (4 * i) / 80]));
      lines.push(Array.from({ length: 81 }, (_, i) => [-2 + (4 * i) / 80, k]));
    }
    for (const L of lines) {
      pin.path(L, 'tgrid', 'back');
      pout.path(L.map(F), 'tgrid', 'back');
    }
    let mode = 'fwd';
    let P = [0.3, 0.2];
    let h = [0.22, 0.14];
    let yb = [0.6, 0.3];
    const ro = MC.fig.readout(fig.readout, [{ key: 'J', label: 'J' }, { key: 'det', label: T.j.det }, { key: 'err', label: T.j.err }]);
    const seg = MC.fig.seg([{ value: 'fwd', label: T.j.modes[0] }, { value: 'back', label: T.j.modes[1] }], mode, (m) => {
      mode = m;
      hb.el.style.display = m === 'back' ? '' : 'none';
      draw();
    }, T.j.mode);
    fig.controls.append(seg.el);
    const hp = pin.handle(P[0], P[1], (q) => {
      P = [U.clamp(q.x, -1.9, 1.9), U.clamp(q.y, -1.9, 1.9)];
      draw();
    });
    const hh = pin.handle(P[0] + h[0], P[1] + h[1], (q) => {
      h = [U.clamp(q.x - P[0], -1.2, 1.2), U.clamp(q.y - P[1], -1.2, 1.2)];
      draw();
    }, 'warm');
    const hb = pout.handle(0, 0, (q) => {
      const y0 = F(P);
      yb = [U.clamp(q.x - y0[0], -1, 1), U.clamp(q.y - y0[1], -1, 1)];
      draw();
    }, 'warm');
    hb.el.style.display = 'none';
    function draw() {
      pin.clear('main');
      pout.clear('main');
      const y0 = F(P);
      const j = J(P);
      const Jh = [j[0][0] * h[0] + j[0][1] * h[1], j[1][0] * h[0] + j[1][1] * h[1]];
      const y1 = F([P[0] + h[0], P[1] + h[1]]);
      const r = Math.hypot(h[0], h[1]);
      // окружность радиуса |h| и её образы: точный (кривая) и линейный (эллипс)
      const circ = Array.from({ length: 73 }, (_, i) => [P[0] + r * Math.cos((i * Math.PI) / 36), P[1] + r * Math.sin((i * Math.PI) / 36)]);
      pin.path(circ, 'curve faint dash');
      pout.path(circ.map(F), 'curve warm thin');
      pout.path(circ.map((q) => {
        const d = [q[0] - P[0], q[1] - P[1]];
        return [y0[0] + j[0][0] * d[0] + j[0][1] * d[1], y0[1] + j[1][0] * d[0] + j[1][1] * d[1]];
      }), 'curve accent dash thin');
      pin.arrow(P[0], P[1], P[0] + h[0], P[1] + h[1], 'warm', 'main');
      pin.text(P[0] + h[0], P[1] + h[1], 'h', 'lbl warm', { dx: 8, dy: -6, layer: 'main' });
      pout.arrow(y0[0], y0[1], y0[0] + Jh[0], y0[1] + Jh[1], 'accent', 'main');
      pout.text(y0[0] + Jh[0], y0[1] + Jh[1], 'Jh', 'lbl accent', { dx: 8, dy: 14, layer: 'main' });
      pout.dot(y1[0], y1[1], 'warm', 4.5, 'main');
      pout.dot(y0[0], y0[1], '', 4.5, 'main');
      hp.place(P[0], P[1]);
      hh.place(P[0] + h[0], P[1] + h[1]);
      const e = Math.hypot(y1[0] - y0[0] - Jh[0], y1[1] - y0[1] - Jh[1]);
      ro.set('J', '(' + fmt(j[0][0], 2) + ' ' + fmt(j[0][1], 2) + ' | ' + fmt(j[1][0], 2) + ' ' + fmt(j[1][1], 2) + ')');
      ro.set('det', fmt(j[0][0] * j[1][1] - j[0][1] * j[1][0], 3));
      ro.set('err', fmt(e, 4));
      if (mode === 'back') {
        const xb = [j[0][0] * yb[0] + j[1][0] * yb[1], j[0][1] * yb[0] + j[1][1] * yb[1]];
        pout.arrow(y0[0], y0[1], y0[0] + yb[0], y0[1] + yb[1], 'teal', 'main');
        pout.text(y0[0] + yb[0], y0[1] + yb[1], 'ȳ', 'lbl teal', { dx: 8, dy: -6, layer: 'main' });
        hb.place(y0[0] + yb[0], y0[1] + yb[1]);
        pin.arrow(P[0], P[1], P[0] + xb[0], P[1] + xb[1], 'teal', 'main');
        pin.text(P[0] + xb[0], P[1] + xb[1], 'x̄ = Jᵀȳ', 'lbl teal', { dx: 8, dy: 14, layer: 'main' });
        const a = yb[0] * Jh[0] + yb[1] * Jh[1];
        const b = xb[0] * h[0] + xb[1] * h[1];
        B.setNote(fig, T.j.back(fmt(a, 4), fmt(b, 4)));
      } else B.setNote(fig, T.j.fwd(fmt(e, 4), fmt(r, 3)));
    }
    draw();
  });

  /* ==================== рисунок 2: линейный слой (outer-grad) ==================== */
  MC.widget('outer-grad', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.o.kicker, title: T.o.title });
    const x = LIN.x.slice();
    const zb = LIN.zbar.slice();
    const Wm = LIN.W;
    let pick = null;
    const box = H('div', { class: 'mx-box' });
    fig.plot.appendChild(box);
    const sl = (label, arr, i, lo, hi) => MC.fig.slider({ label, min: lo, max: hi, step: 0.5, value: arr[i], fmt: (v) => fmt(v, 2), oninput: (v) => {
      arr[i] = v;
      draw();
    } });
    const grp = (title, items) => H('div', { class: 'bp-sliders' }, H('div', { class: 'bp-bh' }, MC.fig.rich(title)), ...items);
    fig.controls.append(
      grp(T.o.x, [sl('x₁', x, 0, -3, 3).el, sl('x₂', x, 1, -3, 3).el]),
      grp(T.o.zb, [sl('z̄₁', zb, 0, -3, 3).el, sl('z̄₂', zb, 1, -3, 3).el, sl('z̄₃', zb, 2, -3, 3).el])
    );
    const cell = (v, max, o = {}) => {
      const s = H('span', Object.assign({ class: (v > 1e-12 ? 'pos' : v < -1e-12 ? 'neg' : '') + (o.hl ? ' hl' : '') }, o.attrs || {}), fmt(v, 2));
      s.style.setProperty('--m', String(Math.min(1, Math.abs(v) / (max || 1))));
      return s;
    };
    const mx = (cols, cells) => {
      const m = H('span', { class: 'mx' }, cells);
      m.style.gridTemplateColumns = 'repeat(' + cols + ', auto)';
      return m;
    };
    const tex = (s) => MC.math.tex(s, false);
    function draw() {
      const Wb = zb.map((zi) => x.map((xj) => zi * xj));
      const xb = [0, 1].map((j) => Wm.reduce((s, row, i) => s + row[j] * zb[i], 0));
      const max = Math.max(1e-9, ...Wb.flat().map(Math.abs));
      const cells = [];
      Wb.forEach((row, i) => row.forEach((v, j) => {
        const c = cell(v, max, { hl: pick && pick[0] === i && pick[1] === j, attrs: { tabindex: '0', role: 'button' } });
        const go = () => {
          pick = [i, j];
          draw();
        };
        c.addEventListener('click', go);
        c.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            go();
          }
        });
        cells.push(c);
      }));
      const zcol = mx(1, zb.map((v, i) => cell(v, 3, { hl: pick && pick[0] === i })));
      const xrow = mx(2, x.map((v, j) => cell(v, 3, { hl: pick && pick[1] === j })));
      const wT = mx(3, [0, 1].map((j) => Wm.map((row) => cell(row[j], 2))).flat());
      box.replaceChildren(
        H('div', { class: 'mx-row' }, tex('\\bar W ='), mx(2, cells), tex('= \\bar z\\, x^{\\mathsf T} ='), zcol, xrow),
        H('div', { class: 'mx-row' }, tex('\\bar x = W^{\\mathsf T}\\bar z ='), wT, mx(1, zb.map((v) => cell(v, 3))), tex('='), mx(1, xb.map((v) => cell(v, Math.max(1e-9, ...xb.map(Math.abs)))))),
        H('div', { class: 'mx-row' }, tex('\\bar b = \\bar z ='), mx(1, zb.map((v) => cell(v, 3))))
      );
      if (pick) B.setNote(fig, T.o.cell(pick[0] + 1, pick[1] + 1, B.par(zb[pick[0]], 2), B.par(x[pick[1]], 2), fmt(Wb[pick[0]][pick[1]], 2)) + ' ' + T.o.rank);
      else B.setNote(fig, '');
      if (!pick) {
        fig.note.replaceChildren(MC.fig.rich(T.o.pick));
      }
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
