/* Урок 2.5 «Градиент»: рельеф и карта линий уровня (relief), поле градиента (grad-field).
 * Рисунки 2 и 4 (срез и частная производная, производная по направлению) — общие с уроком 6.1:
 * lessons/lesson_6_1/partial.js, номер рисунка — data-config {"n": …}.
 * Каталог функций FN (значение и градиент) проверяет tests/js/lessons_grad.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;
  const H = MC.h;

  /* ------------------------------------- функции ------------------------------------- */
  const E = (x, y) => Math.exp(-x * x - y * y);
  const sq = (k) => Array.from({ length: k }, (_, i) => (0.5 * (i + 1)) ** 2);
  const FN = {
    loss1: {
      f: (w, b) => (3 * w + b - 2) ** 2,
      g: (w, b) => [6 * (3 * w + b - 2), 2 * (3 * w + b - 2)],
      x: [0, 2], y: [0, 2], z: [0, 36], p: [1, 1], vars: ['w', 'b'], name: 'L',
      levels: sq(11), tex: 'L(w, b) = (3w + b - 2)^2',
    },
    loss2: {
      f: (w, b) => (3 * w + b - 2) ** 2 + (w + b - 1) ** 2,
      g: (w, b) => [6 * (3 * w + b - 2) + 2 * (w + b - 1), 2 * (3 * w + b - 2) + 2 * (w + b - 1)],
      x: [-0.5, 2], y: [-0.5, 2], z: [0, 45], p: [1, 1], vars: ['w', 'b'], name: 'L',
      levels: Array.from({ length: 14 }, (_, i) => 0.25 * (i + 1) ** 2), tex: 'L(w, b) = (3w + b - 2)^2 + (w + b - 1)^2',
    },
    hill: {
      f: (x, y) => x * E(x, y),
      g: (x, y) => [(1 - 2 * x * x) * E(x, y), -2 * x * y * E(x, y)],
      x: [-2, 2], y: [-2, 2], z: [-0.45, 0.45], p: [0.5, -0.45], vars: ['x', 'y'], name: 'f',
      levels: [-0.4, -0.32, -0.24, -0.16, -0.08, -0.02, 0.02, 0.08, 0.16, 0.24, 0.32, 0.4], tex: 'f(x, y) = x\\,e^{-x^2-y^2}',
    },
    saddle: {
      f: (x, y) => x * x - y * y,
      g: (x, y) => [2 * x, -2 * y],
      x: [-2, 2], y: [-2, 2], z: [-4, 4], p: [-0.8, -1.1], vars: ['x', 'y'], name: 'f',
      levels: [-3.5, -3, -2.5, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3, 3.5], tex: 'f(x, y) = x^2 - y^2',
    },
  };
  MC.gradLesson = { FN };
  if (!MC.widget || !MC.Plot3D) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      fn: 'Функция', point: 'точка', value: 'значение', level: 'линия уровня',
      names: { loss1: 'Один объект', loss2: 'Два объекта', hill: 'Холм', saddle: 'Седло' },
      rotate: 'Поверните рельеф мышью или пальцем; двойной щелчок — исходный вид.',
      r: {
        kicker: 'Рисунок 1', title: 'Рельеф и карта линий уровня', aria3: 'Поверхность z = f(x, y)', aria2: 'Карта линий уровня',
        cap3: 'рельеф', cap2: 'карта: линии уровня',
        note: (n, v, c) => 'Высота ' + n + ' = ' + v + '. Бирюзовая линия — уровень ' + c + ': на рельефе это горизонтальный разрез на этой высоте, на карте — его тень.',
        valley: 'Точка на дне желоба: модель отвечает точно, L = 0. Вся прямая 3w + b = 2 — такие точки.',
        min: 'Точка минимума: обе ошибки нулевые, L = 0.',
      },
      g: {
        kicker: 'Рисунок 3', title: 'Поле градиента', aria: 'Линии уровня и стрелки градиента',
        field: 'поле стрелок', parts: 'составляющие', grad: 'градиент', norm: 'длина $|\\nabla f|$', angle: 'угол с линией уровня',
        note: (gx, gy, n) => '∇f = (' + gx + '; ' + gy + '), |∇f| = ' + n + '. Стрелка перпендикулярна бирюзовой линии уровня и смотрит туда, где функция растёт.',
        flat: 'Здесь градиент нулевой: точка плоская — дно, вершина или седло. Линии уровня через неё нет в обычном смысле.',
      },
    },
    en: {
      fn: 'Function', point: 'point', value: 'value', level: 'level curve',
      names: { loss1: 'One object', loss2: 'Two objects', hill: 'Hill', saddle: 'Saddle' },
      rotate: 'Rotate the landscape with the mouse or a finger; double-click resets the view.',
      r: {
        kicker: 'Figure 1', title: 'The landscape and the contour map', aria3: 'The surface z = f(x, y)', aria2: 'Contour map',
        cap3: 'landscape', cap2: 'map: level curves',
        note: (n, v, c) => 'Height ' + n + ' = ' + v + '. The teal curve is the level ' + c + ': on the landscape it is a horizontal cut at this height, on the map its shadow.',
        valley: 'The point is at the bottom of the trough: the model answers exactly, L = 0. The whole line 3w + b = 2 consists of such points.',
        min: 'The minimum point: both errors are zero, L = 0.',
      },
      g: {
        kicker: 'Figure 3', title: 'The gradient field', aria: 'Level curves and gradient arrows',
        field: 'arrow field', parts: 'components', grad: 'gradient', norm: 'length $|\\nabla f|$', angle: 'angle with the level curve',
        note: (gx, gy, n) => '∇f = (' + gx + ', ' + gy + '), |∇f| = ' + n + '. The arrow is perpendicular to the teal level curve and points where the function grows.',
        flat: 'The gradient is zero here: the point is flat — a bottom, a top or a saddle. There is no level curve through it in the usual sense.',
      },
    },
    uz: {
      fn: 'Funksiya', point: 'nuqta', value: 'qiymat', level: 'sath chizig‘i',
      names: { loss1: 'Bitta obyekt', loss2: 'Ikki obyekt', hill: 'Tepalik', saddle: 'Egar' },
      rotate: 'Relyefni sichqoncha yoki barmoq bilan aylantiring; ikki marta bosish — boshlang‘ich ko‘rinish.',
      r: {
        kicker: '1-rasm', title: 'Relyef va sath chiziqlari xaritasi', aria3: 'z = f(x, y) sirt', aria2: 'Sath chiziqlari xaritasi',
        cap3: 'relyef', cap2: 'xarita: sath chiziqlari',
        note: (n, v, c) => 'Balandlik ' + n + ' = ' + v + '. Firuza chiziq — ' + c + ' sathi: relyefda bu shu balandlikdagi gorizontal kesim, xaritada — uning soyasi.',
        valley: 'Nuqta nov tubida: model aniq javob beradi, L = 0. Butun 3w + b = 2 to‘g‘ri chizig‘i shunday nuqtalardan iborat.',
        min: 'Minimum nuqtasi: ikkala xato ham nol, L = 0.',
      },
      g: {
        kicker: '3-rasm', title: 'Gradiyent maydoni', aria: 'Sath chiziqlari va gradiyent strelkalari',
        field: 'strelkalar maydoni', parts: 'tashkil etuvchilar', grad: 'gradiyent', norm: 'uzunlik $|\\nabla f|$', angle: 'sath chizig‘i bilan burchak',
        note: (gx, gy, n) => '∇f = (' + gx + '; ' + gy + '), |∇f| = ' + n + '. Strelka firuza sath chizig‘iga perpendikulyar va funksiya o‘sadigan tomonga qaragan.',
        flat: 'Bu yerda gradiyent nol: nuqta tekis — tub, cho‘qqi yoki egar. Undan odatiy ma’noda sath chizig‘i o‘tmaydi.',
      },
    },
  });

  const P3 = MC.Plot3D;
  const fmt = (v, d = 3) => U.fmt(v, d);
  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  function fnSeg(keys, value, onchange) {
    return MC.fig.seg(keys.map((k) => ({ value: k, label: T.names[k] })), value, onchange, T.fn);
  }
  const ptStr = (p) => U.pt(p[0], p[1], 2);
  /** Карта: оси с подписями переменных и линии уровня функции. */
  function mapBack(plot, fn) {
    plot.setDomain(fn.x, fn.y);
    plot.back.replaceChildren();
    plot.axes({ grid: false, xLabel: fn.vars[0], yLabel: fn.vars[1] });
    plot.contours(fn.f, fn.levels, { nx: 120, major: (c, i) => i % 3 === 1 });
  }

  /* ==================== рисунок 1: рельеф и карта ==================== */
  MC.widget('relief', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.r.kicker, title: T.r.title });
    const W = widthOf(fig.plot);
    const two = W >= 600;
    const cw = two ? Math.floor((W - 20) / 2) : W;
    const grid = H('div', { class: 'p3-side' + (two ? ' two' : '') });
    const c1 = H('div', { class: 'p3-cell' });
    const c2 = H('div', { class: 'p3-cell' });
    grid.append(c1, c2);
    fig.plot.appendChild(grid);
    let key = 'loss1';
    let fn = FN[key];
    let p = fn.p.slice();
    c1.appendChild(H('div', { class: 'p3-cap' }, T.r.cap3));
    const v = new P3(c1, { width: cw, height: Math.round(cw * 0.86), x: fn.x, y: fn.y, z: fn.z, label: T.r.aria3, labels: { x: 'w', y: 'b', z: 'L' }, onview: () => draw() });
    c1.appendChild(H('p', { class: 'p3-hint' }, T.rotate));
    c2.appendChild(H('div', { class: 'p3-cap' }, T.r.cap2));
    const Hm = Math.round(cw * 0.86);
    const map = new MC.Plot(c2, { width: cw, height: Hm, x: fn.x, y: fn.y, equal: true, label: T.r.aria2, margin: { l: 34, r: 12, t: 12, b: 28 } });
    const formula = H('div', { class: 'p3-formula' });
    const choose = fnSeg(['loss1', 'loss2', 'hill'], key, (k) => {
      key = k;
      fn = FN[k];
      p = fn.p.slice();
      setup();
    });
    fig.controls.append(choose.el, formula);
    const ro = MC.fig.readout(fig.readout, [
      { key: 'p', label: T.point },
      { key: 'f', label: T.value },
    ]);
    let floor = [];
    let hd = null;

    function setup() {
      v.labels = { x: fn.vars[0], y: fn.vars[1], z: fn.name };
      v.setDomain(fn.x, fn.y, fn.z);
      v.setSurface(fn.f, { n: 30 });
      floor = P3.isolines(fn.f, fn.x, fn.y, fn.levels, 56);
      mapBack(map, fn);
      map.clear();
      hd = map.handle(p[0], p[1], (pt) => {
        p = [U.clamp(pt.x, fn.x[0], fn.x[1]), U.clamp(pt.y, fn.y[0], fn.y[1])];
        draw();
      }, 'ink');
      formula.replaceChildren(MC.fig.rich('$' + fn.tex + '$'));
      draw();
    }
    function draw() {
      const c = fn.f(p[0], p[1]);
      const lvl = c > 1e-6 || key === 'hill' ? P3.isolines(fn.f, fn.x, fn.y, [c], 90)[0].segs : [];
      v.begin();
      floor.forEach((lv) => v.floorPath(lv.segs, 'p3-contour'));
      lvl.forEach((s) => v.line3([[s[0][0], s[0][1], c], [s[1][0], s[1][1], c]], 'curve thick teal', { bias: 0.06 }));
      v.floorPath(lvl, 'curve teal thin');
      v.dot3(p[0], p[1], c, 'ink', 5.5, { bias: 0.1 });
      v.line3([[p[0], p[1], c], [p[0], p[1], fn.z[0]]], 'drop', { bias: 0 });
      v.floorDot(p[0], p[1], 'ink', 3);
      v.render();

      map.clear('main');
      if (lvl.length) {
        const g = map.contours(fn.f, [c], { nx: 160, layer: 'main' });
        g.setAttribute('class', 'lvl');
      }
      hd.place(p[0], p[1]);
      ro.set('p', ptStr(p), 'accent');
      ro.set('f', fmt(c, 3));
      if (c < 1e-3 && key !== 'hill') setNote(fig, key === 'loss1' ? T.r.valley : T.r.min, 'ok');
      else setNote(fig, T.r.note(fn.name, fmt(c, 3), fmt(c, 3)));
    }
    setup();
  });

  /* ==================== рисунок 3: поле градиента ==================== */
  MC.widget('grad-field', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.g.kicker, title: T.g.title });
    const W = widthOf(fig.plot);
    const Hh = Math.round(W * (W < 520 ? 0.9 : 0.66));
    let key = 'loss1';
    let fn = FN[key];
    let p = fn.p.slice();
    const show = { field: true, parts: true };
    const map = new MC.Plot(fig.plot, { width: W, height: Hh, x: fn.x, y: fn.y, equal: true, label: T.g.aria, margin: { l: 34, r: 12, t: 12, b: 28 } });
    const formula = H('div', { class: 'p3-formula' });
    const choose = fnSeg(['loss1', 'loss2', 'hill', 'saddle'], key, (k) => {
      key = k;
      fn = FN[k];
      p = fn.p.slice();
      setup();
    });
    const cField = MC.fig.check(T.g.field, true, (on) => {
      show.field = on;
      draw();
    });
    const cParts = MC.fig.check(T.g.parts, true, (on) => {
      show.parts = on;
      draw();
    });
    fig.controls.append(choose.el, H('div', { class: 'row p3-checks' }, cField.el, cParts.el), formula);
    const ro = MC.fig.readout(fig.readout, [
      { key: 'p', label: T.point },
      { key: 'gx', label: '$\\partial f / \\partial x$' },
      { key: 'gy', label: '$\\partial f / \\partial y$' },
      { key: 'n', label: T.g.norm },
    ]);
    let gmax = 1;
    let hd = null;

    function setup() {
      mapBack(map, fn);
      gmax = 0;
      for (let i = 0; i <= 16; i++) {
        for (let j = 0; j <= 16; j++) {
          const x = fn.x[0] + ((fn.x[1] - fn.x[0]) * i) / 16;
          const y = fn.y[0] + ((fn.y[1] - fn.y[0]) * j) / 16;
          gmax = Math.max(gmax, Math.hypot(...fn.g(x, y)));
        }
      }
      formula.replaceChildren(MC.fig.rich('$' + fn.tex + '$'));
      map.clear();
      hd = map.handle(p[0], p[1], (pt) => {
        p = [U.clamp(pt.x, fn.x[0], fn.x[1]), U.clamp(pt.y, fn.y[0], fn.y[1])];
        draw();
      }, 'ink');
      draw();
    }
    function draw() {
      map.clear('main');
      const span = fn.x[1] - fn.x[0];
      if (show.field) {
        const xd = map.xd;
        const yd = map.yd;
        const n = W < 520 ? 9 : 14;
        const cell = (xd[1] - xd[0]) / n;
        const rows = Math.round((yd[1] - yd[0]) / cell);
        const y0 = yd[0] + ((yd[1] - yd[0]) - rows * cell) / 2;
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < rows; j++) {
            const x = xd[0] + cell * (i + 0.5);
            const y = y0 + cell * (j + 0.5);
            const [gx, gy] = fn.g(x, y);
            const gn = Math.hypot(gx, gy);
            if (gn < 1e-9) continue;
            // длина стрелки растёт с |∇f|, но не больше клетки — поле читается
            const L = cell * (0.25 + 0.5 * Math.sqrt(gn / gmax));
            map.arrow(x - ((gx / gn) * L) / 2, y - ((gy / gn) * L) / 2, x + ((gx / gn) * L) / 2, y + ((gy / gn) * L) / 2, 'faint', 'main', 6);
          }
        }
      }
      const [gx, gy] = fn.g(p[0], p[1]);
      const gn = Math.hypot(gx, gy);
      const c = fn.f(p[0], p[1]);
      if (gn > 1e-6) {
        const g = map.contours(fn.f, [c], { nx: 170, layer: 'main' });
        g.setAttribute('class', 'lvl');
        const k = (0.3 * span) / gmax + (0.12 * span) / gn; // длина: заметная и для малого градиента
        const ex = p[0] + gx * k;
        const ey = p[1] + gy * k;
        if (show.parts) {
          map.arrow(p[0], p[1], ex, p[1], 'accent', 'main');
          map.arrow(ex, p[1], ex, ey, 'warm', 'main');
        }
        map.arrow(p[0], p[1], ex, ey, 'ink', 'main');
        map.text(ex, ey, '∇f', 'lbl ink', { dx: 6, dy: -6, layer: 'main' });
        // прямой угол между градиентом и касательной к линии уровня
        const ux = gx / gn;
        const uy = gy / gn;
        const s = 0.045 * span;
        map.path([[p[0] - uy * s, p[1] + ux * s], [p[0] - uy * s + ux * s, p[1] + ux * s + uy * s], [p[0] + ux * s, p[1] + uy * s]], 'curve thin teal');
      }
      hd.place(p[0], p[1]);
      ro.set('p', ptStr(p), 'accent');
      ro.set('gx', fmt(gx, 3), 'accent');
      ro.set('gy', fmt(gy, 3), 'warm');
      ro.set('n', fmt(gn, 3));
      if (gn < 1e-3) setNote(fig, T.g.flat, 'ok');
      else setNote(fig, T.g.note(fmt(gx, 3), fmt(gy, 3), fmt(gn, 3)));
    }
    setup();
  });
})(typeof window !== 'undefined' ? window : globalThis);
