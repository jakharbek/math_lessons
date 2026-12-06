/* Урок 2.6 «Полный дифференциал»: ценник и чек (receipt), ΔL и dL на поверхности и касательной плоскости
 * (dl-plane, MC.Plot3D + пошаговая анимация), ошибка второго порядка малости (remainder),
 * шаг градиентного спуска (gd-step). Функции LOSS и числа главной таблицы урока проверяет
 * tests/js/lessons_grad.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;
  const H = MC.h;

  /* ------------------------------------- функции ------------------------------------- */
  const LOSS = {
    one: {
      f: (w, b) => (3 * w + b - 2) ** 2,
      g: (w, b) => [6 * (3 * w + b - 2), 2 * (3 * w + b - 2)],
      tex: 'L(w, b) = (3w + b - 2)^2',
    },
    two: {
      f: (w, b) => (3 * w + b - 2) ** 2 + (w + b - 1) ** 2,
      g: (w, b) => [6 * (3 * w + b - 2) + 2 * (w + b - 1), 2 * (3 * w + b - 2) + 2 * (w + b - 1)],
      tex: 'L(w, b) = (3w + b - 2)^2 + (w + b - 1)^2',
    },
  };
  const P0 = [1, 1];
  /** Шаги главной таблицы урока: t · (−0,72; 0,51). */
  const BASE = [-0.72, 0.51];
  const ROWS = [1, 0.5, 0.25, 0.1, 1 / 30];
  /** Приращение и дифференциал при шаге (dw, db) из точки p. */
  function delta(fn, p, dw, db) {
    const [gw, gb] = fn.g(p[0], p[1]);
    const dL = gw * dw + gb * db;
    const DL = fn.f(p[0] + dw, p[1] + db) - fn.f(p[0], p[1]);
    return { dL, DL, gap: DL - dL, gw, gb };
  }
  MC.diffLesson = { LOSS, P0, BASE, ROWS, delta };
  if (!MC.widget || !MC.Plot3D) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      row: 'Строка таблицы', step: 'шаг', fn: 'Функция', one: 'Один объект', two: 'Два объекта',
      rotate: 'Поверните рисунок мышью или пальцем; двойной щелчок — исходный вид.',
      rc: {
        kicker: 'Рисунок 1', title: 'Ценник и чек: $dL = \\nabla L \\cdot (dw, db)$',
        head: ['позиция', 'цена', 'количество', 'сумма'], posW: 'сдвиг $w$', posB: 'сдвиг $b$', total: 'чек $dL$',
        bars: { w: 'вклад w', b: 'вклад b', dL: 'чек dL', DL: 'на деле ΔL' }, aria: 'Вклады в дифференциал и настоящее изменение',
        exact: 'на деле $\\Delta L$', gap: '$\\Delta L - dL$', rho: 'длина шага $\\rho$',
        zero: 'Чек нулевой: шаг идёт вдоль линии уровня 3w + b = 4, перпендикулярно ценнику (12; 4). На деле ΔL тоже 0 — ошибка модели не изменилась.',
        note: (dl, DL, pct) => 'Чек dL = ' + dl + ', на деле ΔL = ' + DL + '. Прогноз ошибается на ' + pct + ' % от |dL| — чем короче шаг, тем меньше.',
        returns: ' Обе позиции — возвраты: шаг против ценника, ошибка уменьшается.',
      },
      pl: {
        kicker: 'Рисунок 2', title: '$dL$ — по касательной плоскости, $\\Delta L$ — по поверхности', aria: 'Поверхность L, касательная плоскость и шаг',
        dir: 'Направление', dirs: { table: 'как в таблице', down: '$-\\nabla L$', up: '$+\\nabla L$', level: 'вдоль линии уровня' },
        t: 'Длина шага, $\\rho$', side: 'ΔL (синяя) и dL (бирюзовая) для всех длин шага в этом направлении', aria2: 'ΔL и dL в зависимости от длины шага',
        stages: ['Точка', 'Шаг', 'Плоскость', 'dL', 'ΔL', 'Короче'],
        det: {
          point: 'Точка $P_0 = (1; 1)$ на поверхности $L = (3w + b - 2)^2$: высота $L(P_0) = 4$, наклоны $\\frac{\\partial L}{\\partial w} = 12$, $\\frac{\\partial L}{\\partial b} = 4$.',
          step: 'Шаг $(dw, db)$ на плоскости параметров — стрелка на дне. Мы выбираем его сами.',
          plane: 'Касательная плоскость $z = 4 + 12(w - 1) + 4(b - 1)$: у неё всюду те же наклоны, что у поверхности в $P_0$.',
          dl: 'Подъём по плоскости до новой точки — $dL = 12\\,dw + 4\\,db$. На плоскости вклады $w$ и $b$ складываются без поправок.',
          delta: 'Подъём по самой поверхности — $\\Delta L$. Оранжевый зазор $\\Delta L - dL$ — насколько поверхность отошла от плоскости.',
          shrink: 'Укорачиваем шаг в 10 раз: $dL$ уменьшается в 10 раз, а зазор — в 100. Он второго порядка малости.',
        },
        note: (dl, DL, gap) => 'dL = ' + dl + ' (по плоскости), ΔL = ' + DL + ' (по поверхности), зазор ΔL − dL = ' + gap + '.',
      },
      rm: {
        kicker: 'Рисунок 3', title: 'Ошибка прогноза — второго порядка малости', aria: 'Логарифмический график ошибки прогноза от длины шага',
        div: '÷3', mul: '×3', rho: 'длина шага $\\rho$', dl: '$|dL|$', gap: '$|\\Delta L - dL|$', rel: 'отношение $|\\Delta L - dL| / |dL|$',
        lineDl: '|dL| — наклон 1', lineGap: '|ΔL − dL| — наклон 2', rowsLbl: 'строки таблицы',
        note: (k, a, b) => 'Шаг изменился в ' + k + ' раза: |dL| — в ' + a + ' раза, ошибка прогноза — в ' + b + ' раза. Это и есть второй порядок малости.',
        start: 'Нажмите «÷3» или «×3» и сравните, во сколько раз меняются |dL| и ошибка прогноза.',
      },
      gd: {
        kicker: 'Рисунок 4', title: 'Шаг градиентного спуска: прогноз $dL$ и настоящее $\\Delta L$', aria: 'ΔL и dL в зависимости от темпа обучения',
        eta: 'Темп $\\eta$', stepLbl: 'шаг $-\\eta\\nabla L$', newL: 'новое $L$', best: 'дно', zero: 'ΔL = 0',
        small: (dl, DL) => 'Малый шаг: прогноз dL = ' + dl + ', на деле ΔL = ' + DL + '. Ошибка уменьшается, прогноз почти точен.',
        mid: (dl, DL) => 'Прогноз dL = ' + dl + ' обещает больше, чем получится: ΔL = ' + DL + '. Ошибка всё ещё падает, но мы уже за дном или почти у него.',
        bad: (dl, DL) => 'Перелёт: dL = ' + dl + ' по-прежнему отрицателен, а ΔL = ' + DL + ' > 0 — ошибка выросла. Касательная плоскость здесь уже не похожа на поверхность.',
        bottom: 'Вершина параболы: при этом темпе ΔL наименьшее.',
      },
    },
    en: {
      row: 'Table row', step: 'step', fn: 'Function', one: 'One object', two: 'Two objects',
      rotate: 'Rotate the picture with the mouse or a finger; double-click resets the view.',
      rc: {
        kicker: 'Figure 1', title: 'Price tag and receipt: $dL = \\nabla L \\cdot (dw, db)$',
        head: ['item', 'price', 'quantity', 'amount'], posW: 'shift of $w$', posB: 'shift of $b$', total: 'receipt $dL$',
        bars: { w: 'w part', b: 'b part', dL: 'receipt dL', DL: 'actual ΔL' }, aria: 'Contributions to the differential and the actual change',
        exact: 'actual $\\Delta L$', gap: '$\\Delta L - dL$', rho: 'step length $\\rho$',
        zero: 'The receipt is zero: the step goes along the level line 3w + b = 4, perpendicular to the price tag (12, 4). The actual ΔL is 0 too — the model error did not change.',
        note: (dl, DL, pct) => 'Receipt dL = ' + dl + ', actual ΔL = ' + DL + '. The forecast is off by ' + pct + ' % of |dL| — the shorter the step, the smaller.',
        returns: ' Both items are returns: the step goes against the price tag and the error decreases.',
      },
      pl: {
        kicker: 'Figure 2', title: '$dL$ along the tangent plane, $\\Delta L$ along the surface', aria: 'The surface L, the tangent plane and the step',
        dir: 'Direction', dirs: { table: 'as in the table', down: '$-\\nabla L$', up: '$+\\nabla L$', level: 'along the level line' },
        t: 'Step length, $\\rho$', side: 'ΔL (blue) and dL (teal) for every step length in this direction', aria2: 'ΔL and dL versus step length',
        stages: ['Point', 'Step', 'Plane', 'dL', 'ΔL', 'Shorter'],
        det: {
          point: 'The point $P_0 = (1, 1)$ on the surface $L = (3w + b - 2)^2$: height $L(P_0) = 4$, slopes $\\frac{\\partial L}{\\partial w} = 12$, $\\frac{\\partial L}{\\partial b} = 4$.',
          step: 'The step $(dw, db)$ in the parameter plane is the arrow on the floor. We choose it ourselves.',
          plane: 'The tangent plane $z = 4 + 12(w - 1) + 4(b - 1)$ has the same slopes everywhere as the surface has at $P_0$.',
          dl: 'The rise along the plane to the new point is $dL = 12\\,dw + 4\\,db$. On a plane the contributions of $w$ and $b$ add up without corrections.',
          delta: 'The rise along the surface itself is $\\Delta L$. The orange gap $\\Delta L - dL$ is how far the surface has moved away from the plane.',
          shrink: 'We shorten the step tenfold: $dL$ shrinks 10 times, the gap 100 times. It is of second order of smallness.',
        },
        note: (dl, DL, gap) => 'dL = ' + dl + ' (along the plane), ΔL = ' + DL + ' (along the surface), gap ΔL − dL = ' + gap + '.',
      },
      rm: {
        kicker: 'Figure 3', title: 'The forecast error is of second order of smallness', aria: 'Log-log plot of the forecast error versus step length',
        div: '÷3', mul: '×3', rho: 'step length $\\rho$', dl: '$|dL|$', gap: '$|\\Delta L - dL|$', rel: 'ratio $|\\Delta L - dL| / |dL|$',
        lineDl: '|dL| — slope 1', lineGap: '|ΔL − dL| — slope 2', rowsLbl: 'table rows',
        note: (k, a, b) => 'The step changed ' + k + ' times: |dL| changed ' + a + ' times, the forecast error ' + b + ' times. That is the second order of smallness.',
        start: 'Press “÷3” or “×3” and compare how many times |dL| and the forecast error change.',
      },
      gd: {
        kicker: 'Figure 4', title: 'A gradient-descent step: the forecast $dL$ and the actual $\\Delta L$', aria: 'ΔL and dL versus the learning rate',
        eta: 'Rate $\\eta$', stepLbl: 'step $-\\eta\\nabla L$', newL: 'new $L$', best: 'bottom', zero: 'ΔL = 0',
        small: (dl, DL) => 'A small step: the forecast dL = ' + dl + ', the actual ΔL = ' + DL + '. The error decreases and the forecast is almost exact.',
        mid: (dl, DL) => 'The forecast dL = ' + dl + ' promises more than we get: ΔL = ' + DL + '. The error still falls, but we are already past the bottom or close to it.',
        bad: (dl, DL) => 'Overshoot: dL = ' + dl + ' is still negative, but ΔL = ' + DL + ' > 0 — the error has grown. The tangent plane no longer resembles the surface here.',
        bottom: 'The vertex of the parabola: at this rate ΔL is the smallest.',
      },
    },
    uz: {
      row: 'Jadval satri', step: 'qadam', fn: 'Funksiya', one: 'Bitta obyekt', two: 'Ikki obyekt',
      rotate: 'Rasmni sichqoncha yoki barmoq bilan aylantiring; ikki marta bosish — boshlang‘ich ko‘rinish.',
      rc: {
        kicker: '1-rasm', title: 'Narx yorlig‘i va chek: $dL = \\nabla L \\cdot (dw, db)$',
        head: ['pozitsiya', 'narx', 'miqdor', 'summa'], posW: '$w$ siljishi', posB: '$b$ siljishi', total: 'chek $dL$',
        bars: { w: 'w ulushi', b: 'b ulushi', dL: 'chek dL', DL: 'aslida ΔL' }, aria: 'Differensialga qo‘shilgan ulushlar va haqiqiy o‘zgarish',
        exact: 'aslida $\\Delta L$', gap: '$\\Delta L - dL$', rho: 'qadam uzunligi $\\rho$',
        zero: 'Chek nol: qadam 3w + b = 4 sath chizig‘i bo‘ylab, (12; 4) narx yorlig‘iga perpendikulyar ketadi. Aslida ham ΔL = 0 — model xatosi o‘zgarmadi.',
        note: (dl, DL, pct) => 'Chek dL = ' + dl + ', aslida ΔL = ' + DL + '. Bashorat |dL| ning ' + pct + ' % iga adashadi — qadam qanchalik qisqa bo‘lsa, shuncha kam.',
        returns: ' Ikkala pozitsiya ham qaytarish: qadam narx yorlig‘iga qarshi, xato kamayadi.',
      },
      pl: {
        kicker: '2-rasm', title: '$dL$ — urinma tekislik bo‘yicha, $\\Delta L$ — sirt bo‘yicha', aria: 'L sirt, urinma tekislik va qadam',
        dir: 'Yo‘nalish', dirs: { table: 'jadvaldagidek', down: '$-\\nabla L$', up: '$+\\nabla L$', level: 'sath chizig‘i bo‘ylab' },
        t: 'Qadam uzunligi, $\\rho$', side: 'Shu yo‘nalishdagi barcha qadam uzunliklari uchun ΔL (ko‘k) va dL (firuza)', aria2: 'ΔL va dL ning qadam uzunligiga bog‘liqligi',
        stages: ['Nuqta', 'Qadam', 'Tekislik', 'dL', 'ΔL', 'Qisqaroq'],
        det: {
          point: '$L = (3w + b - 2)^2$ sirtdagi $P_0 = (1; 1)$ nuqta: balandlik $L(P_0) = 4$, qiyaliklar $\\frac{\\partial L}{\\partial w} = 12$, $\\frac{\\partial L}{\\partial b} = 4$.',
          step: 'Parametrlar tekisligidagi $(dw, db)$ qadam — tubdagi strelka. Uni o‘zimiz tanlaymiz.',
          plane: '$z = 4 + 12(w - 1) + 4(b - 1)$ urinma tekislik: uning hamma joyida qiyaliklari sirtning $P_0$ dagi qiyaliklari bilan bir xil.',
          dl: 'Tekislik bo‘yicha yangi nuqtagacha ko‘tarilish — $dL = 12\\,dw + 4\\,db$. Tekislikda $w$ va $b$ ulushlari tuzatishsiz qo‘shiladi.',
          delta: 'Sirtning o‘zi bo‘yicha ko‘tarilish — $\\Delta L$. To‘q sariq oraliq $\\Delta L - dL$ — sirt tekislikdan qanchalik uzoqlashgani.',
          shrink: 'Qadamni 10 marta qisqartiramiz: $dL$ 10 marta, oraliq esa 100 marta kamayadi. U ikkinchi tartibli kichik miqdor.',
        },
        note: (dl, DL, gap) => 'dL = ' + dl + ' (tekislik bo‘yicha), ΔL = ' + DL + ' (sirt bo‘yicha), oraliq ΔL − dL = ' + gap + '.',
      },
      rm: {
        kicker: '3-rasm', title: 'Bashorat xatosi — ikkinchi tartibli kichik miqdor', aria: 'Bashorat xatosining qadam uzunligiga bog‘liqligi, logarifmik shkala',
        div: '÷3', mul: '×3', rho: 'qadam uzunligi $\\rho$', dl: '$|dL|$', gap: '$|\\Delta L - dL|$', rel: 'nisbat $|\\Delta L - dL| / |dL|$',
        lineDl: '|dL| — qiyalik 1', lineGap: '|ΔL − dL| — qiyalik 2', rowsLbl: 'jadval satrlari',
        note: (k, a, b) => 'Qadam ' + k + ' marta o‘zgardi: |dL| — ' + a + ' marta, bashorat xatosi — ' + b + ' marta. Bu ikkinchi tartibli kichiklikning o‘zi.',
        start: '«÷3» yoki «×3» ni bosing va |dL| hamda bashorat xatosi necha marta o‘zgarishini solishtiring.',
      },
      gd: {
        kicker: '4-rasm', title: 'Gradiyent tushish qadami: bashorat $dL$ va haqiqiy $\\Delta L$', aria: 'ΔL va dL ning o‘rganish tezligiga bog‘liqligi',
        eta: 'Tezlik $\\eta$', stepLbl: 'qadam $-\\eta\\nabla L$', newL: 'yangi $L$', best: 'tub', zero: 'ΔL = 0',
        small: (dl, DL) => 'Kichik qadam: bashorat dL = ' + dl + ', aslida ΔL = ' + DL + '. Xato kamayadi, bashorat deyarli aniq.',
        mid: (dl, DL) => 'Bashorat dL = ' + dl + ' amalda bo‘ladigandan ko‘proq va’da qiladi: ΔL = ' + DL + '. Xato hali kamaymoqda, lekin biz tubdan o‘tib ketdik yoki unga yaqinmiz.',
        bad: (dl, DL) => 'Oshib ketish: dL = ' + dl + ' hali ham manfiy, lekin ΔL = ' + DL + ' > 0 — xato o‘sdi. Bu yerda urinma tekislik endi sirtga o‘xshamaydi.',
        bottom: 'Parabola uchi: bu tezlikda ΔL eng kichik.',
      },
    },
  });

  const P3 = MC.Plot3D;
  const fmt = (v, d = 4) => U.fmt(v, d);
  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  const lerp = (a, b, u) => a + (b - a) * u;
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  const rich = (s) => MC.fig.rich(s);
  const rowSeg = (value, onchange) => MC.fig.seg(ROWS.map((t, i) => ({ value: String(i), label: String(i + 1) })), value, (v) => onchange(Number(v)), T.row);
  /** Подписи слева у горизонтальных полосок и сами полоски. */
  function bar(p, y, v, cls) {
    p.seg(0, y, v, y, 'bar ' + cls);
  }

  /* ==================== рисунок 1: ценник и чек ==================== */
  MC.widget('receipt', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.rc.kicker, title: T.rc.title });
    const W = widthOf(fig.plot);
    const fn = LOSS.one;
    const [pw, pb] = fn.g(P0[0], P0[1]);
    const st = { dw: BASE[0], db: BASE[1] };
    // чек — таблица
    const cell = (x, cls = 'num') => H('td', { class: cls || null }, x);
    const tbl = H('table', { class: 'data rcpt' });
    const head = H('tr', null, ...T.rc.head.map((h, i) => H('th', { class: i ? 'num' : null }, h)));
    const vals = { qw: H('span'), qb: H('span'), sw: H('span'), sb: H('span'), tot: H('span') };
    const rowW = H('tr', null, cell(rich(T.rc.posW), ''), cell(fmt(pw)), cell(vals.qw), cell(vals.sw));
    const rowB = H('tr', null, cell(rich(T.rc.posB), ''), cell(fmt(pb)), cell(vals.qb), cell(vals.sb));
    const rowT = H('tr', { class: 'hl' }, cell(rich(T.rc.total), ''), cell(''), cell(''), cell(vals.tot));
    tbl.append(H('thead', null, head), H('tbody', null, rowW, rowB, rowT));
    fig.plot.appendChild(H('div', { class: 'table-wrap rcpt-wrap' }, tbl));
    // полоски
    const p = new MC.Plot(fig.plot, { width: W, height: 178, x: [-8, 8], y: [0, 4.6], label: T.rc.aria, margin: { l: 92, r: 16, t: 8, b: 26 } });
    const sw = MC.fig.slider({ label: '$dw$', min: -1, max: 1, step: 0.01, value: st.dw, fmt: (v) => fmt(v, 3), oninput: (v) => {
      st.dw = v;
      rows.set('-1');
      draw();
    } });
    const sb = MC.fig.slider({ label: '$db$', min: -1, max: 1, step: 0.01, value: st.db, fmt: (v) => fmt(v, 3), oninput: (v) => {
      st.db = v;
      rows.set('-1');
      draw();
    } });
    const rows = rowSeg('0', (i) => {
      st.dw = BASE[0] * ROWS[i];
      st.db = BASE[1] * ROWS[i];
      sw.set(st.dw);
      sb.set(st.db);
      draw();
    });
    fig.controls.append(sw.el, sb.el, rows.el);
    const ro = MC.fig.readout(fig.readout, [
      { key: 'DL', label: T.rc.exact },
      { key: 'gap', label: T.rc.gap },
      { key: 'rho', label: T.rc.rho },
    ]);
    function draw() {
      const { dL, DL, gap } = delta(fn, P0, st.dw, st.db);
      const cw = pw * st.dw;
      const cb = pb * st.db;
      vals.qw.textContent = fmt(st.dw, 4);
      vals.qb.textContent = fmt(st.db, 4);
      vals.sw.textContent = fmt(cw, 4);
      vals.sb.textContent = fmt(cb, 4);
      vals.tot.textContent = fmt(dL, 4);
      const M = Math.max(2, Math.abs(cw), Math.abs(cb), Math.abs(dL), Math.abs(DL)) * (W < 500 ? 1.5 : 1.2);
      p.setDomain([-M, M], [0, 4.6]);
      p.axes({ grid: true, yTicks: [], xCount: W < 500 ? 5 : 8 });
      p.clear();
      const ys = [3.9, 2.9, 1.9, 0.9];
      [[T.rc.bars.w, cw, 'accent'], [T.rc.bars.b, cb, 'warm'], [T.rc.bars.dL, dL, 'teal'], [T.rc.bars.DL, DL, 'ink']].forEach(([lbl, v, cls], i) => {
        bar(p, ys[i], v, cls);
        p.text(-M, ys[i], lbl, 'bar-lbl', { dx: -8, dy: 4, anchor: 'end' });
        p.text(v, ys[i], fmt(v, 3), 'bar-val', { dx: v < 0 ? -6 : 6, dy: 4, anchor: v < 0 ? 'end' : 'start', layer: 'front' });
      });
      // сумма вкладов: пунктиром от конца вклада w до конца чека
      p.seg(cw, ys[0] - 0.42, cw, ys[1] + 0.42, 'guide');
      p.seg(cw, ys[1], cw + cb, ys[1], 'curve thin dash warm');
      ro.set('DL', fmt(DL, 4), 'accent');
      ro.set('gap', fmt(gap, 4), 'warm');
      ro.set('rho', fmt(Math.hypot(st.dw, st.db), 3));
      if (Math.abs(dL) < 0.02) setNote(fig, T.rc.zero, 'ok');
      else setNote(fig, T.rc.note(fmt(dL, 4), fmt(DL, 4), fmt((100 * Math.abs(gap)) / Math.abs(dL), 1)) + (cw < 0 && cb < 0 ? T.rc.returns : ''));
    }
    draw();
  });

  /* ==================== рисунок 2: касательная плоскость, dL и ΔL ==================== */
  MC.widget('dl-plane', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.pl.kicker, title: T.pl.title });
    const fn = LOSS.one;
    const W = widthOf(fig.plot);
    const H3 = Math.round(W * (W < 560 ? 0.9 : 0.62));
    const DOM = { x: [0.1, 1.9], y: [0.1, 1.9], z: [-8, 22] };
    const R = Math.hypot(BASE[0], BASE[1]);
    const g0 = fn.g(P0[0], P0[1]);
    const gn = Math.hypot(g0[0], g0[1]);
    const DIRS = {
      table: [BASE[0] / R, BASE[1] / R],
      down: [-g0[0] / gn, -g0[1] / gn],
      up: [g0[0] / gn, g0[1] / gn],
      level: [1 / Math.sqrt(10), -3 / Math.sqrt(10)],
    };
    const st = { dir: 'table', t: 1 };
    let scene = null;
    const main = H('div', { class: 'p3-main' });
    fig.plot.appendChild(main);
    const v = new P3(main, { width: W, height: H3, x: DOM.x, y: DOM.y, z: DOM.z, label: T.pl.aria, labels: { x: 'w', y: 'b', z: 'L' }, el: 0.3, onview: () => draw() });
    main.appendChild(H('p', { class: 'p3-hint' }, T.rotate));
    const side = H('div', { class: 'p3-cell' });
    side.appendChild(H('div', { class: 'p3-cap' }, T.pl.side));
    fig.plot.appendChild(side);
    const W2 = Math.min(W, 560);
    const ps = new MC.Plot(side, { width: W2, height: Math.round(W2 * 0.5), x: [0, R], y: [-8, 8], label: T.pl.aria2, margin: { l: 40, r: 14, t: 10, b: 28 } });
    ps.svg.style.maxWidth = W2 + 'px';

    const dirSeg = MC.fig.seg(Object.keys(DIRS).map((k) => ({ value: k, label: T.pl.dirs[k] })), 'table', (k) => {
      st.dir = k;
      sideBack();
      tl.toEnd();
      draw();
    }, T.pl.dir);
    const sT = MC.fig.slider({ label: T.pl.t, min: 0.01, max: R, step: 0.001, value: R, fmt: (x) => fmt(x, 3), oninput: (x) => {
      st.t = x / R;
      rows.set('-1');
      tl.toEnd();
      draw();
    } });
    const rows = rowSeg('0', (i) => {
      st.t = ROWS[i];
      sT.set(st.t * R);
      tl.toEnd();
      draw();
    });
    const tl = P3.timeline({
      host: el,
      stages: [
        { key: 'point', label: T.pl.stages[0], dur: 1.6, detail: T.pl.det.point },
        { key: 'step', label: T.pl.stages[1], dur: 1.8, detail: T.pl.det.step },
        { key: 'plane', label: T.pl.stages[2], dur: 2, detail: T.pl.det.plane },
        { key: 'dl', label: T.pl.stages[3], dur: 2, detail: T.pl.det.dl },
        { key: 'delta', label: T.pl.stages[4], dur: 2.2, detail: T.pl.det.delta },
        { key: 'shrink', label: T.pl.stages[5], dur: 4, detail: T.pl.det.shrink },
      ],
      paint: (s) => {
        scene = s.done ? null : s;
        draw();
      },
    });
    fig.controls.append(dirSeg.el, sT.el, rows.el, tl.el);
    const ro = MC.fig.readout(fig.readout, [
      { key: 'dw', label: '$dw$' },
      { key: 'db', label: '$db$' },
      { key: 'dl', label: '$dL$' },
      { key: 'DL', label: '$\\Delta L$' },
      { key: 'gap', label: '$\\Delta L - dL$' },
    ]);
    let floor = [];
    function setup() {
      v.setSurface(fn.f, { n: 30 });
      floor = P3.isolines(fn.f, DOM.x, DOM.y, [1, 4, 9, 16, 25], 50);
      sideBack();
      draw();
    }
    function sideBack() {
      const d = DIRS[st.dir];
      let lo = 0;
      let hi = 0;
      for (let i = 0; i <= 60; i++) {
        const r = (R * i) / 60;
        const e = delta(fn, P0, d[0] * r, d[1] * r);
        lo = Math.min(lo, e.dL, e.DL);
        hi = Math.max(hi, e.dL, e.DL);
      }
      const pad = Math.max(0.6, 0.12 * (hi - lo));
      ps.setDomain([0, R], [lo - pad, hi + pad]);
      ps.axes({ xLabel: 'ρ', grid: true });
    }
    function draw() {
      const s = scene;
      const k = s ? s.key : 'end';
      const order = ['point', 'step', 'plane', 'dl', 'delta', 'shrink', 'end'];
      const at = (x) => order.indexOf(k) >= order.indexOf(x);
      const grow = (x) => (k === x ? s.e : at(x) ? 1 : 0);
      const t = k === 'shrink' ? st.t * (1 - 0.9 * s.e) : st.t;
      const d = DIRS[st.dir];
      const r = t * R;
      const dw = d[0] * r * grow('step');
      const db = d[1] * r * grow('step');
      const e = delta(fn, P0, dw, db);
      const L0 = fn.f(P0[0], P0[1]);
      const P1 = [P0[0] + dw, P0[1] + db];

      v.begin();
      floor.forEach((lv) => v.floorPath(lv.segs, 'p3-contour'));
      v.dot3(P0[0], P0[1], L0, 'ink', 5.5, { bias: 0.1 });
      v.line3([[P0[0], P0[1], L0], [P0[0], P0[1], DOM.z[0]]], 'drop', { bias: 0 });
      v.floorDot(P0[0], P0[1], 'ink', 3);
      if (at('step') && r * grow('step') > 1e-4) v.floorArrow(P0[0], P0[1], P1[0], P1[1], 'ink');
      const pg = grow('plane');
      if (pg > 0) {
        const half = Math.min(0.85, Math.max(0.3, 1.1 * st.t * R)) * pg;
        v.patch3((a, b) => {
          const x = P0[0] + (2 * a - 1) * half;
          const y = P0[1] + (2 * b - 1) * half;
          return [x, y, L0 + g0[0] * (x - P0[0]) + g0[1] * (y - P0[1])];
        }, 8, 8, 'p3-tplane', { bias: 0.035, outline: 'p3-edge teal', ghost: 'p3-edge teal ghost' });
      }
      if (at('step')) {
        // горизонталь уровня L(P0) до новой точки — от неё отсчитываются dL и ΔL
        v.line3([[P0[0], P0[1], L0], [P1[0], P1[1], L0]], 'curve thin dash', { bias: 0.2 });
        v.line3([[P1[0], P1[1], L0 + e.DL], [P1[0], P1[1], DOM.z[0]]], 'drop', { bias: 0 });
      }
      const off = [-d[1] * 0.035, d[0] * 0.035];
      if (at('dl')) {
        const z = L0 + e.dL * grow('dl');
        v.line3([[P1[0] + off[0], P1[1] + off[1], L0], [P1[0] + off[0], P1[1] + off[1], z]], 'curve thick teal', { bias: 0.3 });
        v.dot3(P1[0] + off[0], P1[1] + off[1], z, 'teal', 4.5, { bias: 0.32 });
        if (grow('dl') > 0.9) v.text3(P1[0] + off[0], P1[1] + off[1], z, 'dL', 'lbl teal', { dx: 8, dy: 4 });
      }
      if (at('delta')) {
        const z = L0 + e.DL * grow('delta');
        v.line3([[P1[0] - off[0], P1[1] - off[1], L0], [P1[0] - off[0], P1[1] - off[1], z]], 'curve thick accent', { bias: 0.3 });
        v.dot3(P1[0], P1[1], L0 + e.DL, 'accent', 5, { bias: 0.34 });
        if (grow('delta') > 0.9) {
          v.line3([[P1[0], P1[1], L0 + e.dL], [P1[0], P1[1], L0 + e.DL]], 'curve thick warm', { bias: 0.36 });
          v.text3(P1[0] - off[0], P1[1] - off[1], z, 'ΔL', 'lbl accent', { dx: -8, dy: 4, anchor: 'end' });
        }
      }
      v.render();

      // график сбоку: ΔL(ρ) и dL(ρ) в выбранном направлении
      ps.clear();
      const N = 80;
      const up = [];
      const dn = [];
      const ptsD = [];
      const ptsd = [];
      for (let i = 0; i <= N; i++) {
        const rr = (R * i) / N;
        const q = delta(fn, P0, d[0] * rr, d[1] * rr);
        ptsD.push([rr, q.DL]);
        ptsd.push([rr, q.dL]);
        up.push([rr, q.DL]);
        dn.push([rr, q.dL]);
      }
      ps.polygon(up.concat(dn.reverse()), 'area warm');
      ps.path(ptsd, 'curve teal');
      ps.path(ptsD, 'curve accent');
      ps.seg(r, ps.yd[0], r, ps.yd[1], 'guide');
      if (at('dl')) ps.dot(r, e.dL, 'teal', 4.5);
      if (at('delta')) ps.dot(r, e.DL, 'accent', 4.5);

      ro.set('dw', fmt(dw, 4));
      ro.set('db', fmt(db, 4));
      ro.set('dl', at('dl') ? fmt(e.dL, 4) : '—', 'teal');
      ro.set('DL', at('delta') ? fmt(e.DL, 4) : '—', 'accent');
      ro.set('gap', at('delta') ? fmt(e.gap, 4) : '—', 'warm');
      if (!s) setNote(fig, T.pl.note(fmt(e.dL, 4), fmt(e.DL, 4), fmt(e.gap, 4)));
      else setNote(fig, '');
    }
    setup();
  });

  /* ==================== рисунок 3: второй порядок малости ==================== */
  MC.widget('remainder', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.rm.kicker, title: T.rm.title });
    const fn = LOSS.one;
    const W = widthOf(fig.plot);
    const R = Math.hypot(BASE[0], BASE[1]);
    const d = [BASE[0] / R, BASE[1] / R];
    const X = [-2.6, 0.3];
    const Y = [-6.5, 1.5];
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.85 : 0.56)), x: X, y: Y, label: T.rm.aria, margin: { l: 52, r: 14, t: 12, b: 32 } });
    const sup = (k) => (k === 0 ? '1' : k === 1 ? '10' : '10' + String(k).replace('-', '⁻').replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]));
    p.axes({ xTicks: [-2, -1, 0], yTicks: [-6, -5, -4, -3, -2, -1, 0, 1], labels: false });
    for (const k of [-2, -1, 0]) p.back.appendChild(MC.svg('text', { class: 'tick-label', x: p.sx(k).toFixed(1), y: p.py[0] + 20, 'text-anchor': 'middle' }, sup(k)));
    for (const k of [-6, -5, -4, -3, -2, -1, 0, 1]) p.back.appendChild(MC.svg('text', { class: 'tick-label', x: p.px[0] - 8, y: (p.sy(k) + 4).toFixed(1), 'text-anchor': 'end' }, sup(k)));
    p.back.appendChild(MC.svg('text', { class: 'lbl', x: p.px[1] - 4, y: p.py[0] - 8, 'text-anchor': 'end' }, 'ρ'));
    const at = (rho) => delta(fn, P0, d[0] * rho, d[1] * rho);
    const lg = Math.log10;
    let rho = R / 10;
    let prev = null;
    const bDiv = MC.fig.button(null, T.rm.div, () => move(1 / 3));
    const bMul = MC.fig.button(null, T.rm.mul, () => move(3));
    fig.controls.append(H('div', { class: 'row' }, bDiv, bMul));
    const ro = MC.fig.readout(fig.readout, [
      { key: 'rho', label: T.rm.rho },
      { key: 'dl', label: T.rm.dl },
      { key: 'gap', label: T.rm.gap },
      { key: 'rel', label: T.rm.rel },
    ]);
    function move(k) {
      const nr = rho * k;
      if (lg(nr) < X[0] + 0.05 || lg(nr) > X[1] - 0.02) return;
      prev = { rho, e: at(rho), k };
      rho = nr;
      draw();
    }
    function draw() {
      p.clear();
      const lineOf = (key) => {
        const pts = [];
        for (let i = 0; i <= 60; i++) {
          const lr = X[0] + ((X[1] - X[0]) * i) / 60;
          const v = Math.abs(at(10 ** lr)[key]);
          pts.push([lr, lg(v)]);
        }
        return pts;
      };
      p.path(lineOf('dL'), 'curve teal dash');
      p.path(lineOf('gap'), 'curve accent');
      p.text(-2.5, lg(Math.abs(at(10 ** -2.5).dL)), T.rm.lineDl, 'bar-lbl teal-t', { dx: 4, dy: -12, layer: 'main' });
      p.text(-1.15, lg(Math.abs(at(10 ** -1.15).gap)), T.rm.lineGap, 'bar-lbl accent-t', { dx: 10, dy: 14, layer: 'main' });
      ROWS.forEach((t) => {
        const e = at(t * R);
        p.dot(lg(t * R), lg(Math.abs(e.gap)), 'warm small', 4, 'main');
      });
      const e = at(rho);
      const x = lg(rho);
      p.seg(x, Y[0], x, lg(Math.abs(e.dL)), 'guide');
      p.dot(x, lg(Math.abs(e.dL)), 'teal', 5);
      p.dot(x, lg(Math.abs(e.gap)), 'accent', 6);
      if (prev) {
        const xp = lg(prev.rho);
        p.dot(xp, lg(Math.abs(prev.e.gap)), 'hollow', 5, 'main');
        p.dot(xp, lg(Math.abs(prev.e.dL)), 'hollow', 4, 'main');
      }
      ro.set('rho', fmt(rho, 4));
      ro.set('dl', fmt(Math.abs(e.dL), 5), 'teal');
      ro.set('gap', fmt(Math.abs(e.gap), 6), 'accent');
      ro.set('rel', fmt((100 * Math.abs(e.gap)) / Math.abs(e.dL), 2) + ' %');
      if (prev) {
        const a = Math.abs(prev.e.dL / e.dL);
        const b = Math.abs(prev.e.gap / e.gap);
        const big = a < 1;
        setNote(fig, T.rm.note(fmt(big ? 1 / a : a, 2), fmt(big ? 1 / a : a, 2), fmt(big ? 1 / b : b, 2)));
      } else setNote(fig, T.rm.start);
    }
    draw();
  });

  /* ==================== рисунок 4: шаг градиентного спуска ==================== */
  MC.widget('gd-step', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.gd.kicker, title: T.gd.title });
    const W = widthOf(fig.plot);
    const EMAX = 0.12;
    let key = 'one';
    let fn = LOSS[key];
    let eta = 0.01;
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.8 : 0.5)), x: [0, EMAX], y: [-20, 6], label: T.gd.aria, margin: { l: 44, r: 14, t: 12, b: 30 } });
    const formula = H('div', { class: 'p3-formula' });
    const choose = MC.fig.seg([{ value: 'one', label: T.one }, { value: 'two', label: T.two }], key, (k) => {
      key = k;
      fn = LOSS[k];
      setup();
    }, T.fn);
    const sE = MC.fig.slider({ label: T.gd.eta, min: 0, max: EMAX, step: 0.001, value: eta, fmt: (x) => fmt(x, 3), oninput: (x) => {
      eta = x;
      draw();
    } });
    fig.controls.append(choose.el, sE.el, formula);
    const ro = MC.fig.readout(fig.readout, [
      { key: 'st', label: T.gd.stepLbl },
      { key: 'L', label: T.gd.newL },
      { key: 'dl', label: '$dL$' },
      { key: 'DL', label: '$\\Delta L$' },
    ]);
    const g = () => fn.g(P0[0], P0[1]);
    const at = (h) => {
      const [gw, gb] = g();
      return delta(fn, P0, -h * gw, -h * gb);
    };
    let etaBest = 0;
    let etaZero = 0;
    function setup() {
      // ΔL(η) — парабола a·η² − |∇L|²·η: вершина и второй ноль
      const [gw, gb] = g();
      const n2 = gw * gw + gb * gb;
      const a = (at(0.1).DL + n2 * 0.1) / 0.01;
      etaBest = n2 / (2 * a);
      etaZero = n2 / a;
      let lo = 0;
      let hi = 0;
      for (let i = 0; i <= 60; i++) {
        const e = at((EMAX * i) / 60);
        lo = Math.min(lo, e.dL, e.DL);
        hi = Math.max(hi, e.DL);
      }
      p.setDomain([0, EMAX], [lo * 1.05, Math.max(2, hi * 1.1)]);
      p.axes({ xLabel: 'η', grid: true });
      formula.replaceChildren(rich('$' + fn.tex + '$,  $\\nabla L(P_0) = (' + fmt(gw, 3) + '; ' + fmt(gb, 3) + ')$,  $|\\nabla L|^2 = ' + fmt(n2, 3) + '$'));
      draw();
    }
    function draw() {
      p.clear();
      const up = [];
      const dn = [];
      for (let i = 0; i <= 80; i++) {
        const h = (EMAX * i) / 80;
        const e = at(h);
        up.push([h, e.DL]);
        dn.push([h, e.dL]);
      }
      p.polygon(up.concat(dn.slice().reverse()), 'area warm');
      p.path(dn, 'curve teal');
      p.path(up, 'curve accent');
      p.seg(etaBest, p.yd[0], etaBest, at(etaBest).DL, 'guide');
      p.text(etaBest, at(etaBest).DL, T.gd.best, 'bar-lbl', { dx: 4, dy: 16, layer: 'main' });
      if (etaZero < EMAX) {
        p.dot(etaZero, 0, 'hollow', 4, 'main');
        p.text(etaZero, 0, T.gd.zero, 'bar-lbl', { dx: -8, dy: -8, anchor: 'end', layer: 'main' });
      }
      const e = at(eta);
      p.seg(eta, p.yd[0], eta, p.yd[1], 'guide');
      p.dot(eta, e.dL, 'teal', 5);
      p.dot(eta, e.DL, 'accent', 6);
      const [gw, gb] = g();
      ro.set('st', U.pt(-eta * gw, -eta * gb, 3));
      ro.set('L', fmt(fn.f(P0[0] - eta * gw, P0[1] - eta * gb), 4));
      ro.set('dl', fmt(e.dL, 4), 'teal');
      ro.set('DL', fmt(e.DL, 4), 'accent');
      const a = fmt(e.dL, 4);
      const b = fmt(e.DL, 4);
      if (eta === 0) setNote(fig, '');
      else if (Math.abs(eta - etaBest) < 0.0015) setNote(fig, T.gd.bottom + ' ' + T.gd.mid(a, b), 'ok');
      else if (e.DL > 1e-9) setNote(fig, T.gd.bad(a, b), 'bad');
      else if (eta < etaBest * 0.5) setNote(fig, T.gd.small(a, b), 'ok');
      else setNote(fig, T.gd.mid(a, b));
    }
    setup();
  });
})(typeof window !== 'undefined' ? window : globalThis);
