/* Урок 7.78 «Отделение действительных корней полинома» (Куликов, гл. 16, § 4):
 * рисунок 1 «Система Штурма по шагам» — f₀ = f, f₁ = f′, затем −(остаток) с положительным множителем;
 *   кнопки «Шаг» и «Заново», в конце — таблица знаков в точках −∞, −3, …, 3, +∞ и строка w(c);
 * рисунок 2 «Отделение корней» — график f, промежуток (a, b) и ступенчатая функция w(c):
 *   w(a) − w(b) = число корней f на (a, b) (теорема Штурма).
 * Системы (коэффициенты по убывающим степеням, члены умножены на положительные числа) проверены sympy.sturm. */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Система Штурма по шагам',
      t2: 'Отделение корней: $w(a) - w(b)$',
      poly: 'полином', ex: 'пример', step: 'Шаг', reset: 'Заново',
      count: 'членов системы', total: '$w(-\\infty) - w(+\\infty)$',
      wa: '$w(a)$', wb: '$w(b)$', diff: '$w(a) - w(b)$', roots: 'корней на $(a, b)$',
      pa: 'точка $a$', pb: 'точка $b$',
      aria1: 'График полинома f, промежуток (a, b) и корни f',
      aria2: 'Ступенчатая функция w(c) — число перемен знака в системе Штурма',
      s0: 'Исходный полином $f_0 = f$. Нажмите «Шаг».',
      s1: '$f_1$ — производная $f\'$ (или её положительное кратное).',
      sk: (k, q, r, c) => 'Делим $f_{' + (k - 2) + '}$ на $f_{' + (k - 1) + '}$: частное $' + q + '$, остаток $' + r + '$. Тогда $f_{' + k + '}$ — остаток с обратным знаком' + (c ? ', умноженный на $' + c + '$' : '') + '.',
      done: (m, n) => 'Остаток от деления $f_{' + (m - 1) + '}$ на $f_{' + m + '}$ равен нулю — система построена. По таблице число действительных корней $w(-\\infty) - w(+\\infty) = ' + n + '$; падение $w$ между соседними точками — число корней между ними.',
      sep: (wa, wb, k) => 'Перемен знака: $w(a) = ' + wa + '$, $w(b) = ' + wb + '$. По теореме Штурма на $(a, b)$ ровно $' + k + '$ ' + (k % 10 === 1 && k !== 11 ? 'корень' : k >= 2 && k <= 4 ? 'корня' : 'корней') + ' — столько же синих точек внутри заливки.',
      sepRoot: 'Конец промежутка попал в корень $f$ — теорема Штурма такие $a$, $b$ не допускает; сдвиньте ползунок.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'The Sturm sequence step by step',
      t2: 'Isolating roots: $w(a) - w(b)$',
      poly: 'polynomial', ex: 'example', step: 'Step', reset: 'Reset',
      count: 'members', total: '$w(-\\infty) - w(+\\infty)$',
      wa: '$w(a)$', wb: '$w(b)$', diff: '$w(a) - w(b)$', roots: 'roots in $(a, b)$',
      pa: 'point $a$', pb: 'point $b$',
      aria1: 'Graph of the polynomial f, the interval (a, b) and the roots of f',
      aria2: 'Step function w(c) — the number of sign changes in the Sturm sequence',
      s0: 'The initial polynomial $f_0 = f$. Press “Step”.',
      s1: '$f_1$ is the derivative $f\'$ (or a positive multiple of it).',
      sk: (k, q, r, c) => 'Divide $f_{' + (k - 2) + '}$ by $f_{' + (k - 1) + '}$: quotient $' + q + '$, remainder $' + r + '$. Then $f_{' + k + '}$ is the remainder with the opposite sign' + (c ? ', multiplied by $' + c + '$' : '') + '.',
      done: (m, n) => 'The remainder of $f_{' + (m - 1) + '}$ divided by $f_{' + m + '}$ is zero — the sequence is complete. From the table: $w(-\\infty) - w(+\\infty) = ' + n + '$ real roots; the drop of $w$ between neighbouring points is the number of roots between them.',
      sep: (wa, wb, k) => 'Sign changes: $w(a) = ' + wa + '$, $w(b) = ' + wb + '$. By Sturm’s theorem there ' + (k === 1 ? 'is exactly $1$ root' : 'are exactly $' + k + '$ roots') + ' in $(a, b)$ — as many blue dots inside the shading.',
      sepRoot: 'An endpoint hits a root of $f$ — Sturm’s theorem excludes such $a$, $b$; move the slider.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Shturm sistemasi qadamma-qadam',
      t2: 'Ildizlarni ajratish: $w(a) - w(b)$',
      poly: 'polinom', ex: 'misol', step: 'Qadam', reset: 'Qaytadan',
      count: 'sistema hadlari', total: '$w(-\\infty) - w(+\\infty)$',
      wa: '$w(a)$', wb: '$w(b)$', diff: '$w(a) - w(b)$', roots: '$(a, b)$ dagi ildizlar',
      pa: '$a$ nuqta', pb: '$b$ nuqta',
      aria1: 'f polinom grafigi, (a, b) oraliq va f ildizlari',
      aria2: 'w(c) pog‘onali funksiya — Shturm sistemasidagi ishora almashinuvlari soni',
      s0: 'Boshlang‘ich polinom $f_0 = f$. «Qadam» tugmasini bosing.',
      s1: '$f_1$ — $f\'$ hosila (yoki uning musbat karralisi).',
      sk: (k, q, r, c) => '$f_{' + (k - 2) + '}$ ni $f_{' + (k - 1) + '}$ ga bo‘lamiz: bo‘linma $' + q + '$, qoldiq $' + r + '$. U holda $f_{' + k + '}$ — teskari ishorali qoldiq' + (c ? ', $' + c + '$ ga ko‘paytirilgan' : '') + '.',
      done: (m, n) => '$f_{' + (m - 1) + '}$ ni $f_{' + m + '}$ ga bo‘lishdagi qoldiq nol — sistema qurildi. Jadvaldan: $w(-\\infty) - w(+\\infty) = ' + n + '$ ta haqiqiy ildiz; qo‘shni nuqtalar orasida $w$ ning kamayishi — ular orasidagi ildizlar soni.',
      sep: (wa, wb, k) => 'Ishora almashinuvlari: $w(a) = ' + wa + '$, $w(b) = ' + wb + '$. Shturm teoremasiga ko‘ra $(a, b)$ da roppa-rosa $' + k + '$ ta ildiz bor — bo‘yalgan sohadagi ko‘k nuqtalar ham shuncha.',
      sepRoot: 'Oraliq uchi $f$ ning ildiziga tushdi — Shturm teoremasi bunday $a$, $b$ ga yo‘l qo‘ymaydi; slayderni suring.',
    },
  });

  /* Системы Штурма: S — члены f₀, …, f_m (по убывающим степеням, положительные множители),
   * steps[k] — частное и остаток (TeX) деления f_{k−2} на f_{k−1} и множитель c > 0. Проверено sympy. */
  const POLYS = [
    {
      label: () => T.ex,
      S: [[1, 0, -4, 1, 1], [4, 0, -8, 1], [8, -3, -4], [87, -28], [1]],
      steps: [null, null, ['\\frac{x}{4}', '-2x^2 + \\frac{3}{4}x + 1', '4'], ['\\frac{x}{2} + \\frac{3}{16}', '\\frac{7}{4} - \\frac{87}{16}x', '16'], ['\\frac{8x}{87} - \\frac{37}{7569}', '-\\frac{31312}{7569}', '\\frac{7569}{31312}']],
      y: [-6, 8],
    },
    {
      label: () => '1 (a)',
      S: [[1, 0, -3, -3], [1, 0, -1], [2, 3], [-1]],
      steps: [null, null, ['x', '-2x - 3', ''], ['\\frac{x}{2} - \\frac{3}{4}', '\\frac{5}{4}', '\\frac{4}{5}']],
      y: [-8, 8],
    },
    {
      label: () => '1 (b)',
      S: [[1, 0, 0, -1, -1], [4, 0, 0, -1], [3, 4], [1]],
      steps: [null, null, ['\\frac{x}{4}', '-\\frac{3}{4}x - 1', '4'], ['\\frac{4}{3}x^2 - \\frac{16}{9}x + \\frac{64}{27}', '-\\frac{283}{27}', '\\frac{27}{283}']],
      y: [-4, 8],
    },
    {
      label: () => '1 (c)',
      S: [[1, -4, 4, 0, -4], [1, -3, 2, 0], [1, -2, 4], [1, -1], [-1]],
      steps: [null, null, ['x - 1', '-x^2 + 2x - 4', ''], ['x - 1', '4 - 4x', '\\frac{1}{4}'], ['x - 1', '3', '\\frac{1}{3}']],
      y: [-6, 8],
    },
    {
      label: () => '1 (d)',
      S: [[1, 0, -4, 0, -1], [1, 0, -2, 0], [2, 0, 1], [1, 0], [-1]],
      steps: [null, null, ['x', '-2x^2 - 1', ''], ['\\frac{x}{2}', '-\\frac{5}{2}x', '\\frac{2}{5}'], ['2x', '1', '']],
      y: [-8, 8],
    },
    {
      label: () => '5',
      S: [[1, 0, -2, 4, -1], [1, 0, -1, 1], [1, -3, 1], [-7, 2], [-1]],
      steps: [null, null, ['x', '-x^2 + 3x - 1', ''], ['x + 3', '7x - 2', ''], ['\\frac{19}{49} - \\frac{x}{7}', '\\frac{11}{49}', '\\frac{49}{11}']],
      y: [-8, 8],
    },
  ];

  const setNote = (el, str) => el.replaceChildren(F.rich(str));
  const width = (fig) => U.clamp(Math.round(fig.plot.clientWidth || 720), 300, 720);
  function onResize(fn) {
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(fn, 120);
    });
  }
  const ev = (co, x) => co.reduce((v, a) => v * x + a, 0);
  const sgn = (v) => (Math.abs(v) < 1e-12 ? 0 : v > 0 ? 1 : -1);
  /** Знак члена при x → ±∞: знак старшего коэффициента, при −∞ ещё (−1)^степень. */
  const sAt = (co, x) => (x === Infinity ? sgn(co[0]) : x === -Infinity ? sgn(co[0]) * ((co.length - 1) % 2 ? -1 : 1) : sgn(ev(co, x)));
  /** w(c): перемены знака в ряду без нулей. */
  function w(S, x) {
    const s = S.map((co) => sAt(co, x)).filter((v) => v !== 0);
    let n = 0;
    for (let i = 1; i < s.length; i++) if (s[i] !== s[i - 1]) n++;
    return n;
  }
  /** Полином по убывающим степеням в TeX. */
  function polyTex(co) {
    const n = co.length - 1;
    let out = '';
    co.forEach((a, i) => {
      if (a === 0) return;
      const e = n - i;
      const abs = Math.abs(a);
      const coef = abs === 1 && e > 0 ? '' : String(abs);
      const pw = e === 0 ? '' : e === 1 ? 'x' : 'x^{' + e + '}';
      out += (a < 0 ? (out ? ' - ' : '-') : out ? ' + ' : '') + coef + pw;
    });
    return out || '0';
  }
  /** Корни f на [lo, hi]: смена знака на сетке + деление пополам (корни систем — простые). */
  function roots(co, lo, hi) {
    const out = [];
    const N = 1400;
    let xp = lo;
    let fp = ev(co, lo);
    for (let i = 1; i <= N; i++) {
      const x = lo + ((hi - lo) * i) / N;
      const fx = ev(co, x);
      if (fp * fx < 0) {
        let a = xp;
        let b = x;
        for (let j = 0; j < 60; j++) {
          const m = (a + b) / 2;
          if (ev(co, a) * ev(co, m) <= 0) b = m;
          else a = m;
        }
        out.push((a + b) / 2);
      }
      xp = x;
      fp = fx;
    }
    return out;
  }

  /* ------------------- Рисунок 1: система Штурма по шагам ------------------- */
  MC.widget('sturmsteps', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let pi = cfg.poly || 0;
    let k = 0; // показаны f_0 … f_k; k = S.length — система построена
    const seg = F.seg(POLYS.map((P, i) => ({ value: i, label: P.label() })), pi, (v) => {
      pi = v;
      k = 0;
      draw();
    }, T.poly);
    const bStep = F.button('step', T.step, () => {
      if (k < POLYS[pi].S.length) k++;
      draw();
    });
    const bReset = F.button('reset', T.reset, () => {
      k = 0;
      draw();
    });
    fig.controls.append(seg.el, H('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'n', label: T.count },
      { key: 'r', label: T.total },
    ]);

    function draw() {
      const P = POLYS[pi];
      const S = P.S;
      const m = S.length - 1;
      const shown = Math.min(k, m);
      const list = H('div', { class: 'sturm-list' });
      for (let i = 0; i <= shown; i++) {
        const p = H('p', { class: 'fig-note' });
        p.style.margin = '0.15em 0';
        p.appendChild(F.rich('$f_{' + i + '} = ' + polyTex(S[i]) + '$'));
        list.appendChild(p);
      }
      const parts = [list];
      if (k > m) {
        const pts = [-Infinity, -3, -2, -1, 0, 1, 2, 3, Infinity];
        const lab = (x) => (x === -Infinity ? '−∞' : x === Infinity ? '+∞' : U.fmt(x, 0));
        const head = H('tr', null, H('th', null, F.rich('$c$')), ...pts.map((x) => H('th', null, lab(x))));
        const rows = S.map((co, i) => {
          const th = H('th');
          th.appendChild(F.rich('$f_{' + i + '}$'));
          return H('tr', null, th, ...pts.map((x) => {
            const s = sAt(co, x);
            const td = H('td', null, s > 0 ? '+' : s < 0 ? '−' : '0');
            if (s === 0) td.style.color = 'var(--fg3)';
            return td;
          }));
        });
        const wRow = H('tr', null, H('th', null, F.rich('$w(c)$')), ...pts.map((x) => {
          const td = H('td', null, String(w(S, x)));
          td.style.fontWeight = '600';
          td.style.color = 'var(--accent)';
          return td;
        }));
        const table = H('table', { class: 'data' }, H('thead', null, head), H('tbody', null, ...rows, wRow));
        table.style.textAlign = 'center';
        parts.push(H('div', { class: 'table-wrap' }, table));
      }
      fig.plot.replaceChildren(...parts);
      ro.set('n', String(shown + 1));
      ro.set('r', k > m ? String(w(S, -Infinity) - w(S, Infinity)) : '—');
      bStep.disabled = k > m;
      if (k === 0) setNote(fig.note, T.s0);
      else if (k === 1) setNote(fig.note, T.s1);
      else if (k <= m) {
        const st = P.steps[k];
        setNote(fig.note, T.sk(k, st[0], st[1], st[2]));
      } else setNote(fig.note, T.done(m, w(S, -Infinity) - w(S, Infinity)));
    }
    draw();
  });

  /* ------------------- Рисунок 2: отделение корней ------------------- */
  MC.widget('separate', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let pi = cfg.poly || 0;
    let a = -3;
    let b = 0;
    const X = [-3.5, 3.5];
    const seg = F.seg(POLYS.map((P, i) => ({ value: i, label: P.label() })), pi, (v) => {
      pi = v;
      key = '';
      draw();
    }, T.poly);
    const fmt = (v) => U.fmt(Math.round(v * 100) / 100, 2);
    const sa = F.slider({ label: T.pa, min: X[0], max: X[1], step: 0.05, value: a, fmt, oninput: (v) => {
      a = Math.min(v, b - 0.05);
      if (a !== v) sa.set(a);
      draw();
    } });
    const sb = F.slider({ label: T.pb, min: X[0], max: X[1], step: 0.05, value: b, fmt, oninput: (v) => {
      b = Math.max(v, a + 0.05);
      if (b !== v) sb.set(b);
      draw();
    } });
    fig.controls.append(seg.el, sa.el, sb.el);
    const ro = F.readout(fig.readout, [
      { key: 'a', label: T.wa },
      { key: 'b', label: T.wb },
      { key: 'd', label: T.diff },
      { key: 'r', label: T.roots },
    ]);

    let p1 = null;
    let p2 = null;
    let key = '';
    function build() {
      const W = width(fig);
      const k = W + ':' + pi;
      if (k === key && p1) return;
      key = k;
      const P = POLYS[pi];
      fig.plot.replaceChildren();
      const box1 = H('div');
      const box2 = H('div');
      fig.plot.append(box1, box2);
      p1 = new MC.Plot(box1, { width: W, height: Math.round(Math.min(W * 0.6, 340)), x: X, y: P.y, label: T.aria1 });
      p1.axes({ xLabel: 'x', yLabel: 'f' });
      const m = P.S.length - 1;
      p2 = new MC.Plot(box2, { width: W, height: Math.round(Math.min(W * 0.32, 170)), x: X, y: [-0.5, m + 0.5], label: T.aria2 });
      p2.axes({ xLabel: 'c', yLabel: 'w(c)', yTicks: Array.from({ length: m + 1 }, (_, i) => i), zero: true });
    }

    function draw() {
      build();
      const P = POLYS[pi];
      const S = P.S;
      const f = S[0];
      const small = width(fig) < 460;
      const R = roots(f, X[0], X[1]);
      p1.clear();
      p1.polygon([[a, P.y[0]], [b, P.y[0]], [b, P.y[1]], [a, P.y[1]]], 'area');
      p1.fn((x) => ev(f, x), 'curve', { n: 500 });
      p1.seg(a, P.y[0], a, P.y[1], 'guide');
      p1.seg(b, P.y[0], b, P.y[1], 'guide');
      for (const r of R) p1.dot(r, 0, 'accent', small ? 3.5 : 4.5);
      p1.text(a, P.y[0], 'a', 'lbl', { dx: 4, dy: -6 });
      p1.text(b, P.y[0], 'b', 'lbl', { dx: 4, dy: -6 });

      p2.clear();
      // ступеньки w(c): между корнями всех членов w постоянна
      const pts = [];
      const N = 700;
      let prev = null;
      for (let i = 0; i <= N; i++) {
        const x = X[0] + ((X[1] - X[0]) * i) / N;
        const v = w(S, x);
        if (prev !== null && v !== prev) pts.push([x, prev], null);
        pts.push([x, v]);
        prev = v;
      }
      p2.path(pts, 'curve accent');
      p2.seg(a, -0.5, a, S.length - 0.5, 'guide');
      p2.seg(b, -0.5, b, S.length - 0.5, 'guide');
      for (const r of R) p2.seg(r, -0.5, r, S.length - 0.5, 'curve faint');
      p2.dot(a, w(S, a), 'hollow', small ? 4 : 5);
      p2.dot(b, w(S, b), 'hollow', small ? 4 : 5);

      const wa = w(S, a);
      const wb = w(S, b);
      const inside = R.filter((r) => r > a && r < b).length;
      ro.set('a', String(wa));
      ro.set('b', String(wb));
      ro.set('d', String(wa - wb));
      ro.set('r', String(inside));
      const onRoot = R.some((r) => Math.abs(r - a) < 1e-9 || Math.abs(r - b) < 1e-9);
      setNote(fig.note, onRoot ? T.sepRoot : T.sep(wa, wb, wa - wb));
    }
    draw();
    onResize(() => {
      key = '';
      draw();
    });
  });
})();
