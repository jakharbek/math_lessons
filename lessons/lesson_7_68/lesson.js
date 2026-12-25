/* Урок 7.68 «Кольцо полиномов» (Куликов, гл. 14, § 1):
 * рисунок 1 «Умножение полиномов — свёртка» — таблица произведений a_i·b_j; коэффициент c_k произведения —
 *   сумма антидиагонали i + j = k (ползунок «номер k»); кольцо коэффициентов Z, Z_4 или Z_6: в кольце с
 *   делителями нуля старший коэффициент a_m·b_n может обратиться в нуль (предложения 1.6, 1.7);
 * рисунок 2 «Деление на x − c по схеме Горнера» — нижняя строка b_k = a_k + c·b_{k+1} заполняется по шагу
 *   (кнопки «Шаг», «Заново»), последнее число — остаток f(c) (теорема Безу 1.10); график f и точка (c, f(c)). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Умножение полиномов — свёртка последовательностей коэффициентов',
      t2: 'Деление на $x - c$ по схеме Горнера: остаток равен $f(c)$',
      aria1: 'Коэффициенты произведения c_k: высота столбика — значение c_k',
      aria2: 'График полинома f и точка с абсциссой c',
      ring: 'кольцо коэффициентов', pair: 'пара $a$, $b$', k: 'номер $k$', poly: 'полином', c: '$c$',
      step: 'Шаг', reset: 'Заново',
      dega: '$\\deg a$', degb: '$\\deg b$', degab: '$\\deg(ab)$', ck: '$c_k$',
      fc: '$f(c)$', q: 'частное $q$', stepN: 'шаг',
      top: 'коэффициенты $f$', bottom: 'схема Горнера', first: 'старший коэффициент сносится вниз:',
      convNote: (k, terms, ck, prod, mod, dab, sum) => '$c_{' + k + '} = ' + terms + ' = ' + ck + '$' + (mod ? ' (по модулю ' + mod + ')' : '') + '. Произведение: $ab = ' + prod + '$. '
        + (dab === sum ? '$\\deg(ab) = ' + dab + ' = \\deg a + \\deg b$.' : 'Старший коэффициент $a_mb_n$ равен нулю в $\\mathfrak{Z}_{' + mod + '}$: $\\deg(ab) = ' + dab + ' &lt; ' + sum + ' = \\deg a + \\deg b$ — в кольце есть делители нуля (предложение 1.6), а предложение 1.7 требует области целостности.'),
      hStart: (f, c) => 'Делим $f = ' + f + '$ на $' + xc(c) + '$. Верхняя строка — коэффициенты $f$ от старшего к младшему. Нажмите «Шаг».',
      hStep: (k, a, c, prev, b) => 'Новая клетка: ' + (prev === null ? T.first + ' $' + a + '$.' : '$' + a + ' + (' + c + ') \\cdot (' + prev + ') = ' + b + '$.'),
      hDone: (f, c, q, r) => 'Готово: $' + f + ' = (' + xc(c) + ')(' + q + ') + (' + r + ')$, и остаток $' + r + ' = f(' + c + ')$ (теорема Безу). ' + (r === '0' ? 'Остаток нулевой: $' + c + '$ — корень $f$, и $' + xc(c) + '$ делит $f$ (теорема 1.11).' : 'Остаток ненулевой: $' + c + '$ — не корень $f$.'),
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Multiplying polynomials is convolving their coefficient sequences',
      t2: 'Dividing by $x - c$ with Horner’s scheme: the remainder is $f(c)$',
      aria1: 'Coefficients c_k of the product: the bar height is c_k',
      aria2: 'Graph of the polynomial f and the point with abscissa c',
      ring: 'coefficient ring', pair: 'pair $a$, $b$', k: 'index $k$', poly: 'polynomial', c: '$c$',
      step: 'Step', reset: 'Reset',
      dega: '$\\deg a$', degb: '$\\deg b$', degab: '$\\deg(ab)$', ck: '$c_k$',
      fc: '$f(c)$', q: 'quotient $q$', stepN: 'step',
      top: 'coefficients of $f$', bottom: 'Horner’s scheme', first: 'the leading coefficient is carried down:',
      convNote: (k, terms, ck, prod, mod, dab, sum) => '$c_{' + k + '} = ' + terms + ' = ' + ck + '$' + (mod ? ' (mod ' + mod + ')' : '') + '. The product: $ab = ' + prod + '$. '
        + (dab === sum ? '$\\deg(ab) = ' + dab + ' = \\deg a + \\deg b$.' : 'The leading coefficient $a_mb_n$ is zero in $\\mathfrak{Z}_{' + mod + '}$: $\\deg(ab) = ' + dab + ' &lt; ' + sum + ' = \\deg a + \\deg b$ — the ring has zero divisors (Proposition 1.6), and Proposition 1.7 needs an integral domain.'),
      hStart: (f, c) => 'We divide $f = ' + f + '$ by $' + xc(c) + '$. The top row holds the coefficients of $f$ from the highest to the lowest. Press “Step”.',
      hStep: (k, a, c, prev, b) => 'New cell: ' + (prev === null ? T.first + ' $' + a + '$.' : '$' + a + ' + (' + c + ') \\cdot (' + prev + ') = ' + b + '$.'),
      hDone: (f, c, q, r) => 'Done: $' + f + ' = (' + xc(c) + ')(' + q + ') + (' + r + ')$, and the remainder $' + r + ' = f(' + c + ')$ (Bézout’s theorem). ' + (r === '0' ? 'The remainder is zero: $' + c + '$ is a root of $f$, and $' + xc(c) + '$ divides $f$ (Theorem 1.11).' : 'The remainder is nonzero: $' + c + '$ is not a root of $f$.'),
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Polinomlarni ko‘paytirish — koeffitsiyentlar ketma-ketliklarining svyortkasi',
      t2: '$x - c$ ga Gorner sxemasi bo‘yicha bo‘lish: qoldiq $f(c)$ ga teng',
      aria1: 'Ko‘paytma koeffitsiyentlari c_k: ustuncha balandligi — c_k qiymati',
      aria2: 'f polinom grafigi va abssissasi c bo‘lgan nuqta',
      ring: 'koeffitsiyentlar halqasi', pair: '$a$, $b$ jufti', k: '$k$ nomeri', poly: 'polinom', c: '$c$',
      step: 'Qadam', reset: 'Qaytadan',
      dega: '$\\deg a$', degb: '$\\deg b$', degab: '$\\deg(ab)$', ck: '$c_k$',
      fc: '$f(c)$', q: '$q$ bo‘linma', stepN: 'qadam',
      top: '$f$ koeffitsiyentlari', bottom: 'Gorner sxemasi', first: 'bosh koeffitsiyent pastga tushiriladi:',
      convNote: (k, terms, ck, prod, mod, dab, sum) => '$c_{' + k + '} = ' + terms + ' = ' + ck + '$' + (mod ? ' (' + mod + ' modul bo‘yicha)' : '') + '. Ko‘paytma: $ab = ' + prod + '$. '
        + (dab === sum ? '$\\deg(ab) = ' + dab + ' = \\deg a + \\deg b$.' : '$\\mathfrak{Z}_{' + mod + '}$ da $a_mb_n$ bosh koeffitsiyent nolga teng: $\\deg(ab) = ' + dab + ' &lt; ' + sum + ' = \\deg a + \\deg b$ — halqada nolning bo‘luvchilari bor (1.6-tasdiq), 1.7-tasdiq esa butunlik sohasini talab qiladi.'),
      hStart: (f, c) => '$f = ' + f + '$ polinomni $' + xc(c) + '$ ga bo‘lamiz. Yuqori satr — $f$ ning bosh koeffitsiyentdan ozod hadgacha tartibda yozilgan koeffitsiyentlari. «Qadam» tugmasini bosing.',
      hStep: (k, a, c, prev, b) => 'Yangi katak: ' + (prev === null ? T.first + ' $' + a + '$.' : '$' + a + ' + (' + c + ') \\cdot (' + prev + ') = ' + b + '$.'),
      hDone: (f, c, q, r) => 'Tayyor: $' + f + ' = (' + xc(c) + ')(' + q + ') + (' + r + ')$, qoldiq $' + r + ' = f(' + c + ')$ (Bezu teoremasi). ' + (r === '0' ? 'Qoldiq nol: $' + c + '$ — $f$ ning ildizi, $' + xc(c) + '$ ikkihad esa $f$ ni bo‘ladi (1.11-teorema).' : 'Qoldiq nolmas: $' + c + '$ — $f$ ning ildizi emas.'),
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str.replace(/&lt;/g, '<')));
  const mod = (v, n) => (n ? ((v % n) + n) % n : v);
  const width = (fig) => U.clamp(Math.round(fig.plot.clientWidth || 720), 300, 720);
  const num = (v) => String(v).replace('-', '−');
  const xc = (c) => (c === 0 ? 'x' : c > 0 ? 'x - ' + c : 'x + ' + -c);
  function onResize(fn) {
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(fn, 120);
    });
  }
  /** Запись полинома по коэффициентам c[0], c[1], … (младшие первыми) в TeX. */
  function tex(c) {
    let s = '';
    for (let i = c.length - 1; i >= 0; i--) {
      const v = c[i];
      if (!v) continue;
      const mon = i === 0 ? '' : i === 1 ? 'x' : 'x^{' + i + '}';
      const abs = Math.abs(v);
      const body = (abs === 1 && i > 0 ? '' : String(abs)) + mon;
      if (!s) s = (v < 0 ? '-' : '') + body;
      else s += (v < 0 ? ' - ' : ' + ') + body;
    }
    return s || '0';
  }
  const deg = (c) => {
    for (let i = c.length - 1; i >= 0; i--) if (c[i]) return i;
    return -1;
  };

  /* ------------------- Рисунок 1: свёртка ------------------- */
  const PAIRS = [
    { a: [1, 2, 3], b: [4, 5] },
    { a: [1, 2], b: [1, 3] },
    { a: [1, 2], b: [1, 2] },
  ];

  MC.widget('poly-product', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let pi = cfg.pair || 0;
    let n = 0; // 0 — кольцо Z
    let k = 1;
    const segR = F.seg([{ value: 0, label: '$\\mathfrak{Z}$' }, { value: 4, label: '$\\mathfrak{Z}_4$' }, { value: 6, label: '$\\mathfrak{Z}_6$' }], n, (v) => {
      n = v;
      draw();
    }, T.ring);
    const segP = F.seg(PAIRS.map((P, i) => ({ value: i, label: '$(' + tex(P.a) + ')(' + tex(P.b) + ')$' })), pi, (v) => {
      pi = v;
      draw();
    }, T.pair);
    const sK = F.slider({ label: T.k, min: 0, max: 3, step: 1, value: k, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      k = Math.round(v);
      draw();
    } });
    fig.controls.append(segR.el, segP.el, sK.el);
    const ro = F.readout(fig.readout, [
      { key: 'da', label: T.dega },
      { key: 'db', label: T.degb },
      { key: 'dab', label: T.degab },
      { key: 'ck', label: T.ck },
    ]);
    const box = H('div', { class: 'table-wrap' });
    const gbox = H('div');
    fig.plot.append(box, gbox);
    let plot = null;
    let key = '';
    function build(L, top) {
      const W = width(fig);
      const k2 = W + ':' + L + ':' + top;
      if (k2 === key && plot) return plot;
      key = k2;
      gbox.replaceChildren();
      plot = new MC.Plot(gbox, { width: W, height: Math.round(Math.min(W * 0.4, 220)), x: [-0.6, L - 0.4], y: [0, top], label: T.aria1 });
      return plot;
    }

    function draw() {
      const P = PAIRS[pi];
      const a = P.a.map((v) => mod(v, n));
      const b = P.b.map((v) => mod(v, n));
      const L = a.length + b.length - 1;
      sK.input.max = String(L - 1);
      if (k > L - 1) {
        k = L - 1;
        sK.set(k);
      }
      const c = [];
      for (let s = 0; s < L; s++) {
        let t = 0;
        for (let i = 0; i < a.length; i++) {
          const j = s - i;
          if (j >= 0 && j < b.length) t += a[i] * b[j];
        }
        c.push(mod(t, n));
      }
      const blue = { background: 'var(--accent-soft)', color: 'var(--accent)', fontWeight: '600' };
      const orange = { background: 'var(--warm-soft)', color: 'var(--warm)', fontWeight: '600' };
      const base = { width: 'auto', minWidth: '44px', padding: '0 6px' };
      const rows = [];
      const head = [H('th', { style: base }, F.rich('$a_i \\backslash b_j$'))];
      b.forEach((v, j) => head.push(H('th', { style: base }, F.rich('$b_{' + j + '} = ' + v + '$'))));
      rows.push(H('tr', null, head));
      const lastA = a.length - 1;
      const lastB = b.length - 1;
      a.forEach((v, i) => {
        const cells = [H('th', { style: base }, F.rich('$a_{' + i + '} = ' + v + '$'))];
        b.forEach((w, j) => {
          const p = mod(v * w, n);
          let st = {};
          if (i + j === k) st = blue;
          else if (i === lastA && j === lastB && n && p === 0) st = orange;
          cells.push(H('td', { style: Object.assign({}, base, st) }, String(p)));
        });
        rows.push(H('tr', null, cells));
      });
      const cRow = [H('th', { style: base }, F.rich('$c_k$'))];
      c.forEach((v, s) => cRow.push(H('td', { style: Object.assign({}, base, s === k ? blue : {}) }, F.rich('$c_{' + s + '} = ' + v + '$'))));
      box.replaceChildren(H('table', { class: 'optable', 'aria-label': T.t1.replace(/\$/g, '') }, rows), H('table', { class: 'optable', style: { marginTop: '10px' } }, [H('tr', null, cRow)]));
      const top = Math.max(4, Math.ceil(Math.max(...c) * 1.2));
      const p = build(L, top);
      p.clear();
      p.axes({ xTicks: c.map((_, s) => s), yCount: 4, xLabel: 'k', zero: true });
      c.forEach((v, s) => {
        p.seg(s, 0, s, v, s === k ? 'curve accent' : 'curve');
        p.dot(s, v, s === k ? 'accent' : 'hollow', 5);
      });
      const terms = [];
      for (let i = 0; i < a.length; i++) {
        const j = k - i;
        if (j >= 0 && j < b.length) terms.push(a[i] + ' \\cdot ' + b[j]);
      }
      const da = deg(a);
      const db = deg(b);
      const dab = deg(c);
      ro.set('da', String(da));
      ro.set('db', String(db));
      ro.set('dab', dab < 0 ? '—' : String(dab), dab < da + db ? 'warm' : '');
      ro.set('ck', String(c[k]), 'accent');
      setNote(fig.note, T.convNote(k, terms.join(' + '), c[k], tex(c), n, dab, da + db));
    }
    draw();
    onResize(() => {
      key = '';
      draw();
    });
  });

  /* ------------------- Рисунок 2: схема Горнера ------------------- */
  // коэффициенты от старшего к младшему
  const POLYS = [[1, 0, -2, 5], [1, -6, 11, -6], [2, -3, 0, 4]];
  const evalP = (A, x) => A.reduce((s, v) => s * x + v, 0);

  MC.widget('horner', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let pi = cfg.poly || 0;
    let c = cfg.c !== undefined ? cfg.c : 2;
    let shown = 0;
    const low = (A) => A.slice().reverse();
    const segP = F.seg(POLYS.map((A, i) => ({ value: i, label: '$' + tex(low(A)) + '$' })), pi, (v) => {
      pi = v;
      shown = 0;
      draw();
    }, T.poly);
    const sC = F.slider({ label: T.c, min: -3, max: 4, step: 1, value: c, fmt: (v) => num(Math.round(v)), oninput: (v) => {
      c = Math.round(v);
      shown = 0;
      draw();
    } });
    const bStep = F.button(null, T.step, () => {
      shown++;
      draw();
    });
    const bReset = F.button(null, T.reset, () => {
      shown = 0;
      draw();
    });
    fig.controls.append(segP.el, sC.el, H('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 's', label: T.stepN },
      { key: 'q', label: T.q },
      { key: 'r', label: T.fc },
    ]);
    const tbox = H('div', { class: 'table-wrap' });
    const gbox = H('div');
    fig.plot.append(tbox, gbox);
    let plot = null;
    let key = '';
    function build() {
      const W = width(fig);
      const Hh = Math.round(Math.min(W * 0.6, 340));
      if (String(W) === key && plot) return plot;
      key = String(W);
      gbox.replaceChildren();
      plot = new MC.Plot(gbox, { width: W, height: Hh, x: [-3.6, 4.6], y: [-24, 24], label: T.aria2 });
      return plot;
    }

    function draw() {
      const A = POLYS[pi];
      const N = A.length;
      if (shown > N) shown = N;
      const B = [];
      for (let i = 0; i < N; i++) B.push(i === 0 ? A[0] : A[i] + c * B[i - 1]);
      const base = { width: 'auto', minWidth: '44px', padding: '0 6px' };
      const blue = { background: 'var(--accent-soft)', color: 'var(--accent)', fontWeight: '600' };
      const orange = { background: 'var(--warm-soft)', color: 'var(--warm)', fontWeight: '600' };
      const topRow = [H('th', { style: base }, F.rich(T.top))];
      A.forEach((v) => topRow.push(H('td', { style: base }, num(v))));
      const botRow = [H('th', { style: base }, F.rich('$c = ' + c + '$'))];
      for (let i = 0; i < N; i++) {
        const vis = i < shown;
        const st = !vis ? {} : i === N - 1 ? orange : i === shown - 1 ? blue : {};
        botRow.push(H('td', { style: Object.assign({}, base, st) }, vis ? num(B[i]) : ''));
      }
      tbox.replaceChildren(H('table', { class: 'optable', 'aria-label': T.bottom.replace(/\$/g, '') }, [H('tr', null, topRow), H('tr', null, botRow)]));

      const p = build();
      p.clear();
      p.axes({ xLabel: 'x', yLabel: 'y' });
      p.fn((x) => evalP(A, x), 'curve');
      const fc = evalP(A, c);
      if (shown >= N) {
        p.seg(c, 0, c, U.clamp(fc, -24, 24), 'guide');
        if (Math.abs(fc) <= 24) p.dot(c, fc, 'accent', 6);
        p.text(c, U.clamp(fc, -22, 22), '(' + num(c) + '; ' + num(fc) + ')', 'lbl accent', { dx: 8, dy: -8 });
      } else {
        p.dot(c, 0, 'hollow', 5);
      }
      ro.set('s', shown + ' / ' + N);
      const fT = tex(low(A));
      if (shown === 0) {
        ro.set('q', '—');
        ro.set('r', '—');
        setNote(fig.note, T.hStart(fT, c));
      } else if (shown < N) {
        ro.set('q', '—');
        ro.set('r', '—');
        const i = shown - 1;
        setNote(fig.note, T.hStep(i, A[i], c, i === 0 ? null : B[i - 1], B[i]));
      } else {
        const qT = tex(low(B.slice(0, N - 1)));
        ro.set('q', qT.replace(/\^\{(\d)\}/g, (m, d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).replace(/-/g, '−'));
        ro.set('r', num(B[N - 1]), B[N - 1] === 0 ? 'accent' : 'warm');
        setNote(fig.note, T.hStep(N - 1, A[N - 1], c, B[N - 2], B[N - 1]) + ' ' + T.hDone(fT, c, qT, String(B[N - 1])));
      }
      bStep.disabled = shown >= N;
    }
    draw();
    onResize(() => {
      key = '';
      draw();
    });
  });
})();
