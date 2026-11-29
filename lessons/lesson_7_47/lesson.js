/* Урок 7.47 «Симплекс-метод» (Куликов, гл. 9, § 3):
 * рисунок 1 «Осевое преобразование» — таблица книги со с. 343; щелчок по клетке делает её ведущей, рядом —
 * таблица после преобразования и проверка правила выбора ведущего элемента (α), (β);
 * рисунок 2 «Симплекс-метод по шагам» — таблица Куликова и многоугольник допустимых векторов (y₁, y₂):
 * кнопка «Шаг» делает одно осевое преобразование по правилу, текущая вершина и путь метода отмечены.
 * Все вычисления — в точных дробях. */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const S = MC.svg;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Осевое преобразование и правило выбора ведущего элемента',
      t2: 'Симплекс-метод по шагам: таблица и вершина многоугольника',
      aria1: 'Симплекс-таблица: щелчок по клетке выбирает ведущий элемент',
      aria2: 'Многоугольник допустимых векторов, линия уровня формы v и путь симплекс-метода',
      before: 'до', after: 'после',
      apply: 'Применить', reset: 'Заново', step: 'Шаг',
      problem: 'задача',
      pA: 'пример 1', pB: 'пример 2', pC: 'неограниченная',
      v: 'значение $v$', alpha: 'условие (α)', beta: 'условие (β)', feas: 'допустимость по строкам',
      stepN: 'шаг', vertex: 'вершина $(y_1, y_2)$',
      yes: 'да', no: 'нет', dash: '—',
      pick: 'Нажмите на клетку таблицы (не в строке «1» и не в столбце «1»): она станет ведущим элементом.',
      zero: 'Ведущий элемент не может быть нулём: на него нельзя делить.',
      good: (v) => 'Выбор по правилу: новая таблица допустима по строкам, v = ' + v + '.',
      badA: 'Нарушено (α): нужен столбец с γₛ < 0 и положительный ведущий элемент — иначе v может вырасти, а допустимость пропасть.',
      badB: 'Нарушено (β): в этом столбце есть строка с бо́льшим отношением βᵢ/αᵢₛ — оранжевые свободные члены стали положительными.',
      opt: 'Нижняя строка неотрицательна: таблица допустима и по строкам, и по столбцам — оптимум найден.',
      start: 'Исходная таблица: свободные переменные y₁ = y₂ = 0, вершина (0; 0). Нажмите «Шаг».',
      did: (p, v) => 'Ведущий элемент ' + p + '; новое значение v = ' + v + '.',
      optS: (v) => 'Оптимум: нижняя строка неотрицательна, минимум v = ' + v + ' (максимум u тот же).',
      unb: 'Отрицательный столбец: над чертой нет положительных чисел — задача К* недопустима, форма v не ограничена снизу.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Pivoting and the rule for choosing the pivot',
      t2: 'The simplex method step by step: the tableau and a vertex of the polygon',
      aria1: 'A simplex tableau: clicking a cell makes it the pivot',
      aria2: 'The polygon of feasible vectors, a level line of the form v and the path of the simplex method',
      before: 'before', after: 'after',
      apply: 'Apply', reset: 'Reset', step: 'Step',
      problem: 'problem',
      pA: 'example 1', pB: 'example 2', pC: 'unbounded',
      v: 'value of $v$', alpha: 'condition (α)', beta: 'condition (β)', feas: 'row feasibility',
      stepN: 'step', vertex: 'vertex $(y_1, y_2)$',
      yes: 'yes', no: 'no', dash: '—',
      pick: 'Click a cell of the tableau (not in row “1” and not in column “1”): it becomes the pivot.',
      zero: 'The pivot cannot be zero: we cannot divide by it.',
      good: (v) => 'A choice by the rule: the new tableau is row feasible, v = ' + v + '.',
      badA: 'Condition (α) fails: we need a column with γₛ < 0 and a positive pivot — otherwise v may grow and feasibility may be lost.',
      badB: 'Condition (β) fails: this column has a row with a larger ratio βᵢ/αᵢₛ — the orange free terms became positive.',
      opt: 'The bottom row is nonnegative: the tableau is feasible by rows and by columns — the optimum is found.',
      start: 'The initial tableau: free variables y₁ = y₂ = 0, vertex (0, 0). Press “Step”.',
      did: (p, v) => 'Pivot ' + p + '; the new value v = ' + v + '.',
      optS: (v) => 'Optimum: the bottom row is nonnegative, min v = ' + v + ' (max u is the same).',
      unb: 'A negative column: no positive numbers above the line — problem K* is infeasible, the form v is unbounded below.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'O‘q almashtirish va yetakchi elementni tanlash qoidasi',
      t2: 'Simpleks usul qadamma-qadam: jadval va ko‘pburchak uchi',
      aria1: 'Simpleks jadval: katakni bosish uni yetakchi element qiladi',
      aria2: 'Joiz vektorlar ko‘pburchagi, v forma sath chizig‘i va simpleks usul yo‘li',
      before: 'oldin', after: 'keyin',
      apply: 'Qo‘llash', reset: 'Qaytadan', step: 'Qadam',
      problem: 'masala',
      pA: '1-misol', pB: '2-misol', pC: 'chegaralanmagan',
      v: '$v$ qiymati', alpha: '(α) shart', beta: '(β) shart', feas: 'satrlar bo‘yicha joizlik',
      stepN: 'qadam', vertex: '$(y_1, y_2)$ uch',
      yes: 'ha', no: 'yo‘q', dash: '—',
      pick: 'Jadval katagini bosing («1» satri va «1» ustunidan tashqari): u yetakchi element bo‘ladi.',
      zero: 'Yetakchi element nol bo‘lishi mumkin emas: unga bo‘lib bo‘lmaydi.',
      good: (v) => 'Qoida bo‘yicha tanlov: yangi jadval satrlar bo‘yicha joiz, v = ' + v + '.',
      badA: '(α) buzilgan: γₛ < 0 bo‘lgan ustun va musbat yetakchi element kerak — aks holda v oshishi, joizlik yo‘qolishi mumkin.',
      badB: '(β) buzilgan: bu ustunda βᵢ/αᵢₛ nisbati kattaroq satr bor — to‘q sariq ozod hadlar musbat bo‘lib qoldi.',
      opt: 'Pastki satr manfiymas: jadval satrlar va ustunlar bo‘yicha joiz — optimum topildi.',
      start: 'Boshlang‘ich jadval: erkin o‘zgaruvchilar y₁ = y₂ = 0, uch (0; 0). «Qadam»ni bosing.',
      did: (p, v) => 'Yetakchi element ' + p + '; v ning yangi qiymati ' + v + '.',
      optS: (v) => 'Optimum: pastki satr manfiymas, min v = ' + v + ' (max u ham shunday).',
      unb: 'Manfiy ustun: chiziq ustida musbat son yo‘q — K* masala joiz emas, v forma quyidan chegaralanmagan.',
    },
  });

  /* ---------- точные дроби ---------- */
  const gcd = (a, b) => {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) [a, b] = [b, a % b];
    return a || 1;
  };
  function fr(n, d = 1) {
    if (d < 0) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d);
    return { n: n / g, d: d / g };
  }
  const add = (a, b) => fr(a.n * b.d + b.n * a.d, a.d * b.d);
  const sub = (a, b) => fr(a.n * b.d - b.n * a.d, a.d * b.d);
  const mul = (a, b) => fr(a.n * b.n, a.d * b.d);
  const div = (a, b) => fr(a.n * b.d, a.d * b.n);
  const neg = (a) => fr(-a.n, a.d);
  const sgn = (a) => Math.sign(a.n);
  const cmp = (a, b) => sgn(sub(a, b));
  const val = (a) => a.n / a.d;
  const str = (a) => (a.n < 0 ? '−' : '') + Math.abs(a.n) + (a.d === 1 ? '' : '/' + a.d);

  /** Таблица Куликова: a — (m+1)×(n+1) дробей; подписи сверху, слева, справа, снизу. */
  function tab(top, left, right, bottom, rows) {
    return { top: top.slice(), left: left.slice(), right: right.slice(), bottom: bottom.slice(), a: rows.map((r) => r.map((x) => (typeof x === 'number' ? fr(x) : fr(x[0], x[1])))) };
  }
  const clone = (t) => ({ top: t.top.slice(), left: t.left.slice(), right: t.right.slice(), bottom: t.bottom.slice(), a: t.a.map((r) => r.slice()) });

  /** Осевое преобразование с ведущим элементом (r, s). */
  function pivot(t0, r, s) {
    const t = clone(t0);
    const a = t0.a;
    const p = a[r][s];
    t.a = a.map((row, i) => row.map((x, j) => {
      if (i === r && j === s) return div(fr(1), p);
      if (i === r) return div(x, p);
      if (j === s) return neg(div(a[i][s], p));
      return sub(x, div(mul(a[i][s], a[r][j]), p));
    }));
    const tp = t.top[s];
    t.top[s] = t.right[r].replace(/^=\s*−\s*/, '');
    t.right[r] = '= −' + tp;
    const lf = t.left[r];
    t.left[r] = t.bottom[s];
    t.bottom[s] = lf;
    return t;
  }

  /** Правило выбора ведущего элемента; {r, s} | {unbounded: s} | null (оптимум). */
  function rule(t) {
    const m = t.a.length - 1;
    const n = t.a[0].length - 1;
    for (let s = 0; s < n; s++) {
      if (sgn(t.a[m][s]) >= 0) continue;
      let best = -1;
      for (let i = 0; i < m; i++) {
        if (sgn(t.a[i][s]) <= 0) continue;
        if (best < 0 || cmp(div(t.a[i][n], t.a[i][s]), div(t.a[best][n], t.a[best][s])) > 0) best = i;
      }
      return best < 0 ? { unbounded: s } : { r: best, s };
    }
    return null;
  }

  /** Рисует таблицу в SVG: рамка только вокруг клеток, как в книге. */
  function drawTab(t, o = {}) {
    const m1 = t.a.length;
    const n1 = t.a[0].length;
    const CW = o.cw || 58;
    const CH = 34;
    const LW = 34;
    const RW = 52;
    const W = LW + CW * n1 + RW;
    const Hh = CH * (m1 + 2);
    const svg = S('svg', { class: 'pl cayley', viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': o.aria || '' });
    svg.style.maxWidth = W + 'px';
    svg.style.width = '100%';
    const txt = (x, y, s, cls, color) => {
      const e = S('text', { class: 'cv' + (cls ? ' ' + cls : ''), x, y }, s);
      e.style.fontSize = '15px';
      if (color) e.style.fill = color;
      svg.appendChild(e);
    };
    const x0 = LW;
    const y0 = CH;
    t.top.forEach((s, j) => txt(x0 + CW * j + CW / 2, CH / 2, s, 'ch'));
    t.bottom.forEach((s, j) => txt(x0 + CW * j + CW / 2, y0 + CH * m1 + CH / 2, s, 'ch'));
    t.left.forEach((s, i) => txt(LW / 2, y0 + CH * i + CH / 2, s, 'ch'));
    t.right.forEach((s, i) => {
      const e = S('text', { class: 'cv ch', x: x0 + CW * n1 + 6, y: y0 + CH * i + CH / 2 }, s);
      e.style.fontSize = '15px';
      e.style.textAnchor = 'start';
      svg.appendChild(e);
    });
    for (let i = 0; i < m1; i++) {
      for (let j = 0; j < n1; j++) {
        const x = x0 + CW * j;
        const y = y0 + CH * i;
        const on = o.sel && o.sel[0] === i && o.sel[1] === j;
        const line = o.sel && (o.sel[0] === i || o.sel[1] === j) && !on;
        const clickable = o.onpick && i < m1 - 1 && j < n1 - 1;
        const g = S('g', clickable ? { class: 'cell-g', tabindex: '0', role: 'button', 'aria-label': str(t.a[i][j]) } : {});
        const rc = S('rect', { class: 'cell' + (on ? ' on' : ''), x: x + 2, y: y + 2, width: CW - 4, height: CH - 4, rx: 3 });
        if (line) rc.style.fill = 'var(--bg3)';
        else if (!clickable) rc.style.fill = 'transparent';
        if (o.warn && o.warn(i, j)) rc.style.fill = 'var(--warm-soft)';
        g.appendChild(rc);
        const e = S('text', { class: 'cv', x: x + CW / 2, y: y + CH / 2 }, str(t.a[i][j]));
        e.style.fontSize = '15px';
        if (on) e.style.fill = 'var(--accent)';
        g.appendChild(e);
        if (clickable) {
          const go = () => o.onpick(i, j);
          g.addEventListener('click', go);
          g.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              go();
            }
          });
        }
        svg.appendChild(g);
      }
    }
    const L = (xa, ya, xb, yb) => svg.appendChild(S('line', { x1: xa, y1: ya, x2: xb, y2: yb, style: 'stroke: var(--fg); stroke-width: 1.25' }));
    const xR = x0 + CW * n1;
    const yB = y0 + CH * m1;
    L(x0, y0, xR, y0);
    L(x0, yB, xR, yB);
    L(x0, y0, x0, yB);
    L(xR, y0, xR, yB);
    L(xR - CW, y0, xR - CW, yB);
    L(x0, yB - CH, xR, yB - CH);
    return svg;
  }

  /* ------------------- Рисунок 1: осевое преобразование ------------------- */
  const BOOK = () => tab(['y₂', 'y₃', 'y₄', '1'], ['x₁', 'x₅', '1'], ['= −y₁', '= −y₅', '= v'], ['x₂', 'x₃', 'x₄', '= u'],
    [[[-3, 4], 2, [-1, 4], -3], [[-1, 4], 3, [-3, 4], -5], [8, -24, 5, 28]]);

  MC.widget('pivot-rule', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    const st = { t: BOOK(), sel: null };
    const wrap = H('div', { class: 'tab-pair' });
    wrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:12px 28px;justify-content:center;align-items:flex-start';
    fig.plot.appendChild(wrap);
    const bApply = F.button('check', T.apply, () => {
      if (!st.sel || sgn(st.t.a[st.sel[0]][st.sel[1]]) === 0) return;
      st.t = pivot(st.t, st.sel[0], st.sel[1]);
      st.sel = null;
      draw();
    });
    const bReset = F.button('reset', T.reset, () => {
      st.t = BOOK();
      st.sel = null;
      draw();
    });
    fig.controls.append(bApply, bReset);
    const ro = F.readout(fig.readout, [
      { key: 'v', label: T.v },
      { key: 'a', label: T.alpha },
      { key: 'b', label: T.beta },
      { key: 'f', label: T.feas },
    ]);

    function draw() {
      const t = st.t;
      const m = t.a.length - 1;
      const n = t.a[0].length - 1;
      wrap.replaceChildren();
      const cap = (s) => {
        const p = H('div', null);
        p.style.cssText = 'font-size:13px;color:var(--fg3);text-align:center;margin-bottom:2px';
        p.textContent = s;
        return p;
      };
      const left = H('div', null, cap(T.before));
      left.style.cssText = 'flex:1 1 300px;max-width:340px';
      left.appendChild(drawTab(t, { sel: st.sel, aria: T.aria1, onpick: (i, j) => {
        st.sel = [i, j];
        draw();
      } }));
      wrap.appendChild(left);
      ro.set('v', str(t.a[m][n]));
      if (!st.sel) {
        ro.set('a', T.dash);
        ro.set('b', T.dash);
        ro.set('f', T.dash);
        const opt = t.a[m].slice(0, n).every((x) => sgn(x) >= 0) && t.a.slice(0, m).every((r) => sgn(r[n]) <= 0);
        fig.note.className = 'fig-note' + (opt ? ' ok' : '');
        fig.note.textContent = opt ? T.opt : T.pick;
        return;
      }
      const [r, s] = st.sel;
      if (sgn(t.a[r][s]) === 0) {
        ro.set('a', T.no, 'warm');
        ro.set('b', T.dash);
        ro.set('f', T.dash);
        fig.note.className = 'fig-note bad';
        fig.note.textContent = T.zero;
        return;
      }
      const nt = pivot(t, r, s);
      const okA = sgn(t.a[m][s]) < 0 && sgn(t.a[r][s]) > 0;
      let okB = true;
      for (let i = 0; i < m; i++) {
        if (i !== r && sgn(t.a[i][s]) > 0 && cmp(div(t.a[i][n], t.a[i][s]), div(t.a[r][n], t.a[r][s])) > 0) okB = false;
      }
      const feas = nt.a.slice(0, m).every((row) => sgn(row[n]) <= 0);
      const right = H('div', null, cap(T.after));
      right.style.cssText = 'flex:1 1 300px;max-width:340px';
      right.appendChild(drawTab(nt, { aria: T.aria1, warn: (i, j) => j === n && i < m && sgn(nt.a[i][n]) > 0 }));
      wrap.appendChild(right);
      ro.set('v', str(t.a[m][n]) + ' → ' + str(nt.a[m][n]), cmp(nt.a[m][n], t.a[m][n]) > 0 ? 'warm' : 'accent');
      ro.set('a', okA ? T.yes : T.no, okA ? 'accent' : 'warm');
      ro.set('b', sgn(t.a[r][s]) > 0 ? (okB ? T.yes : T.no) : T.dash, okB ? 'accent' : 'warm');
      ro.set('f', feas ? T.yes : T.no, feas ? 'accent' : 'warm');
      let msg;
      let cls = '';
      if (okA && okB && feas) {
        msg = T.good(str(nt.a[m][n]));
        cls = ' ok';
      } else if (!okA) msg = T.badA;
      else msg = T.badB;
      fig.note.className = 'fig-note' + cls;
      fig.note.textContent = msg;
    }
    draw();
  });

  /* ------------------- Рисунок 2: симплекс-метод по шагам ------------------- */
  // задача: минимум v = c·y при A y ≤ b, y ≥ 0 (b ≥ 0); дополнительные y₃, y₄, … по одному на ограничение
  const PROBS = {
    A: { c: [-1, -2], A: [[1, 1], [1, 3], [1, 0]], b: [4, 6, 3], box: [-0.6, 5.2, -0.6, 3.4] },
    B: { c: [-3, -2], A: [[2, 1], [1, 2], [0, 1]], b: [8, 7, 3], box: [-0.6, 5.2, -0.6, 4.6] },
    C: { c: [-1, -1], A: [[-1, 1], [1, -2]], b: [2, 2], box: [-0.6, 7.5, -0.6, 5.6] },
  };
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const sub1 = (k) => String(k).split('').map((d) => SUB[+d]).join('');

  function initTab(P) {
    const m = P.A.length;
    const rows = P.A.map((r, i) => [r[0], r[1], -P.b[i]]);
    rows.push([P.c[0], P.c[1], 0]);
    const left = [];
    const right = [];
    for (let i = 0; i < m; i++) {
      left.push('x' + sub1(i + 3));
      right.push('= −y' + sub1(i + 3));
    }
    left.push('1');
    right.push('= v');
    return tab(['y₁', 'y₂', '1'], left, right, ['x₁', 'x₂', '= u'], rows);
  }
  /** Значения y₁, y₂ в базисном решении таблицы. */
  function point(t) {
    const n = t.a[0].length - 1;
    const res = [0, 0];
    t.right.forEach((s, i) => {
      if (s === '= −y₁') res[0] = -val(t.a[i][n]);
      if (s === '= −y₂') res[1] = -val(t.a[i][n]);
    });
    return res;
  }
  function polygon(P) {
    const lines = P.A.map((r, i) => [r[0], r[1], P.b[i]]).concat([[-1, 0, 0], [0, -1, 0]]);
    const pts = [];
    for (let i = 0; i < lines.length; i++) {
      for (let j = i + 1; j < lines.length; j++) {
        const [a1, b1, c1] = lines[i];
        const [a2, b2, c2] = lines[j];
        const d = a1 * b2 - a2 * b1;
        if (Math.abs(d) < 1e-12) continue;
        const x = (c1 * b2 - c2 * b1) / d;
        const y = (a1 * c2 - a2 * c1) / d;
        if (lines.every(([a, b, c]) => a * x + b * y <= c + 1e-9)) pts.push([x, y]);
      }
    }
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
    const cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
    pts.sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx));
    return pts;
  }

  MC.widget('simplex-steps', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    const st = { key: 'A', hist: [], done: false, msg: '' };
    const tabBox = H('div', null);
    tabBox.style.cssText = 'max-width:300px;margin:0 auto 8px';
    const plotBox = H('div', null);
    fig.plot.append(tabBox, plotBox);
    const seg = F.seg([{ value: 'A', label: T.pA }, { value: 'B', label: T.pB }, { value: 'C', label: T.pC }], st.key, (v) => {
      st.key = v;
      restart();
    }, T.problem);
    const bStep = F.button('step', T.step, () => doStep());
    const bReset = F.button('reset', T.reset, () => restart());
    fig.controls.append(H('div', { class: 'ctl' }, H('span', null, T.problem), seg.el), bStep, bReset);
    const ro = F.readout(fig.readout, [
      { key: 'k', label: T.stepN },
      { key: 'p', label: T.vertex },
      { key: 'v', label: T.v },
    ]);
    let plt = null;
    let pw = 0;
    let pk = '';

    function restart() {
      st.hist = [initTab(PROBS[st.key])];
      st.done = false;
      st.msg = T.start;
      st.cls = '';
      draw();
    }
    function doStep() {
      if (st.done) return;
      const t = st.hist[st.hist.length - 1];
      const c = rule(t);
      if (!c) {
        st.done = true;
        st.msg = T.optS(str(t.a[t.a.length - 1][t.a[0].length - 1]));
        st.cls = ' ok';
      } else if (c.unbounded !== undefined) {
        st.done = true;
        st.msg = T.unb;
        st.cls = ' bad';
        st.unb = c.unbounded;
      } else {
        const nt = pivot(t, c.r, c.s);
        st.lastSel = [c.r, c.s];
        st.hist.push(nt);
        st.msg = T.did(str(t.a[c.r][c.s]), str(nt.a[nt.a.length - 1][nt.a[0].length - 1]));
        st.cls = '';
        if (!rule(nt)) {
          st.done = true;
          st.msg += ' ' + T.optS(str(nt.a[nt.a.length - 1][nt.a[0].length - 1]));
          st.cls = ' ok';
        }
      }
      draw();
    }
    function draw() {
      const P = PROBS[st.key];
      const t = st.hist[st.hist.length - 1];
      tabBox.replaceChildren(drawTab(t, { aria: T.aria1, cw: 54 }));
      const W = U.clamp(Math.round(plotBox.clientWidth || fig.plot.clientWidth || 640), 300, 640);
      if (!plt || W !== pw || st.key !== pk) {
        pw = W;
        pk = st.key;
        plotBox.replaceChildren();
        const [x0, x1, y0, y1] = P.box;
        plt = new MC.Plot(plotBox, { width: W, height: Math.round(W * 0.62), x: [x0, x1], y: [y0, y1], equal: true, label: T.aria2 });
      }
      const [x0, x1, y0, y1] = P.box;
      plt.clear();
      plt.axes({ xLabel: 'y₁', yLabel: 'y₂' });
      const poly = polygon(P);
      if (st.key === 'C') {
        // неограниченная область: обрезаем большим квадратом
        const big = { c: P.c, A: P.A.concat([[1, 0], [0, 1]]), b: P.b.concat([x1 + 5, y1 + 5]) };
        plt.polygon(polygon(big), 'poly', 'main');
      } else plt.polygon(poly, 'poly', 'main');
      const pts = st.hist.map(point);
      const cur = pts[pts.length - 1];
      const v = P.c[0] * cur[0] + P.c[1] * cur[1];
      // линия уровня c·y = v
      const [c1, c2] = P.c;
      if (Math.abs(c2) > 1e-12) plt.seg(x0 - 5, (v - c1 * (x0 - 5)) / c2, x1 + 5, (v - c1 * (x1 + 5)) / c2, 'curve warm dash', 'main');
      if (pts.length > 1) plt.path(pts, 'path-line', 'main');
      pts.slice(0, -1).forEach((p) => plt.dot(p[0], p[1], 'hollow small', 4));
      plt.dot(cur[0], cur[1], 'accent', 6);
      ro.set('k', String(st.hist.length - 1));
      ro.set('p', U.pt(cur[0], cur[1], 2), 'accent');
      ro.set('v', U.fmt(v, 3), 'warm');
      fig.note.className = 'fig-note' + (st.cls || '');
      fig.note.textContent = st.msg;
    }
    restart();
    window.addEventListener('resize', () => {
      const W = U.clamp(Math.round(plotBox.clientWidth || 640), 300, 640);
      if (W !== pw) draw();
    });
  });
})();
