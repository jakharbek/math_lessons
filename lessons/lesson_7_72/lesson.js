/* Урок 7.72 «Кольцо полиномов от нескольких переменных» (Куликов, гл. 15, § 1):
 * рисунок 1 «Члены полинома на решётке показателей» — член a·xⁱyʲ как точка (i, j); диагональ i + j = k —
 *   множество S_k, нормальное представление группирует члены по диагоналям, степень — номер самой дальней
 *   диагонали с ненулевым членом (теорема 1.6, определения степени и однородного полинома);
 * рисунок 2 «Степень произведения» — f, g и fg над Z, Z₄, Z₆: deg(fg) = deg f + deg g над областью
 *   целостности и может быть меньше (или fg = 0), когда в кольце коэффициентов есть делители нуля (теорема 1.7). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Члены полинома на решётке показателей',
      t2: 'Степень произведения: $\\deg(fg)$ и $\\deg f + \\deg g$',
      aria1: 'Решётка показателей: член a·x в степени i·y в степени j — точка (i, j); диагонали i + j = k',
      aria2: 'Решётка показателей полиномов f, g и их произведения fg',
      poly: 'полином', k: 'диагональ $S_k$, $k$', ring: 'кольцо коэффициентов', pair: 'пара $f$, $g$',
      reset: 'Заново',
      deg: '$\\deg f$', terms: 'членов', homog: 'однородный',
      yes: 'да', no: 'нет', zero: 'нулевой полином',
      sk: (k) => 'члены из $S_{' + k + '}$',
      degf: '$\\deg f$', degg: '$\\deg g$', degfg: '$\\deg(fg)$',
      none: 'нет',
      hint1: (k, list, nf, d) => 'Диагональ $S_{' + k + '}$: $i + j = ' + k + '$. ' + (list ? 'Её члены: $' + list + '$. ' : 'Членов на ней нет. ') + (nf ? 'Нормальное представление (по диагоналям): $f = ' + nf + '$; степень $' + d + '$ — номер самой дальней диагонали с ненулевым членом.' : 'Все коэффициенты нулевые — степень не определена.') + ' Щёлкните по узлу решётки, чтобы изменить коэффициент: $0 \\to 1 \\to -1 \\to 2 \\to 0$.',
      hint2: (eq, lost) => '$' + eq + '$. ' + lost,
      lostNone: 'Старшие члены не пропали: $\\deg(fg) = \\deg f + \\deg g$ (теорема 1.7 (3) — кольцо коэффициентов не имеет делителей нуля, либо старшие коэффициенты дают ненулевое произведение).',
      lostSome: (n) => 'Пустые кружки — члены, коэффициент которых стал $0$ по модулю $' + n + '$: $\\deg(fg) < \\deg f + \\deg g$. Это возможно, потому что $\\mathbf{Z}_{' + n + '}$ не область целостности (теорема 1.7 (2) даёт только неравенство).',
      lostAll: (n) => 'Все члены произведения обратились в нуль по модулю $' + n + '$: $fg = 0$, степень произведения не определена — условие «$f \\cdot g$ — ненулевой полином» в теореме 1.7 (2) существенно.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Terms of a polynomial on the lattice of exponents',
      t2: 'Degree of a product: $\\deg(fg)$ and $\\deg f + \\deg g$',
      aria1: 'Lattice of exponents: the term a·x to the i·y to the j is the point (i, j); diagonals i + j = k',
      aria2: 'Lattice of exponents of the polynomials f, g and their product fg',
      poly: 'polynomial', k: 'diagonal $S_k$, $k$', ring: 'ring of coefficients', pair: 'pair $f$, $g$',
      reset: 'Reset',
      deg: '$\\deg f$', terms: 'terms', homog: 'homogeneous',
      yes: 'yes', no: 'no', zero: 'zero polynomial',
      sk: (k) => 'terms in $S_{' + k + '}$',
      degf: '$\\deg f$', degg: '$\\deg g$', degfg: '$\\deg(fg)$',
      none: 'none',
      hint1: (k, list, nf, d) => 'Diagonal $S_{' + k + '}$: $i + j = ' + k + '$. ' + (list ? 'Its terms: $' + list + '$. ' : 'It has no terms. ') + (nf ? 'Normal representation (by diagonals): $f = ' + nf + '$; the degree $' + d + '$ is the number of the farthest diagonal with a nonzero term.' : 'All coefficients are zero, the degree is not defined.') + ' Click a node of the lattice to change its coefficient: $0 \\to 1 \\to -1 \\to 2 \\to 0$.',
      hint2: (eq, lost) => '$' + eq + '$. ' + lost,
      lostNone: 'No leading terms are lost: $\\deg(fg) = \\deg f + \\deg g$ (Theorem 1.7 (3): the ring of coefficients has no zero divisors, or the leading coefficients have a nonzero product).',
      lostSome: (n) => 'Hollow circles are terms whose coefficient became $0$ modulo $' + n + '$: $\\deg(fg) < \\deg f + \\deg g$. This is possible because $\\mathbf{Z}_{' + n + '}$ is not an integral domain (Theorem 1.7 (2) gives only an inequality).',
      lostAll: (n) => 'All terms of the product vanished modulo $' + n + '$: $fg = 0$ and its degree is not defined; the condition “$f \\cdot g$ is a nonzero polynomial” in Theorem 1.7 (2) matters.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Polinom hadlari ko‘rsatkichlar panjarasida',
      t2: 'Ko‘paytmaning darajasi: $\\deg(fg)$ va $\\deg f + \\deg g$',
      aria1: 'Ko‘rsatkichlar panjarasi: a·x ning i-darajasi·y ning j-darajasi hadi — (i, j) nuqta; i + j = k diagonallar',
      aria2: 'f, g polinomlar va ularning fg ko‘paytmasi ko‘rsatkichlar panjarasida',
      poly: 'polinom', k: '$S_k$ diagonal, $k$', ring: 'koeffitsiyentlar halqasi', pair: '$f$, $g$ juftligi',
      reset: 'Qaytadan',
      deg: '$\\deg f$', terms: 'hadlar', homog: 'bir jinsli',
      yes: 'ha', no: 'yo‘q', zero: 'nol polinom',
      sk: (k) => '$S_{' + k + '}$ dagi hadlar',
      degf: '$\\deg f$', degg: '$\\deg g$', degfg: '$\\deg(fg)$',
      none: 'yo‘q',
      hint1: (k, list, nf, d) => '$S_{' + k + '}$ diagonal: $i + j = ' + k + '$. ' + (list ? 'Uning hadlari: $' + list + '$. ' : 'Unda hadlar yo‘q. ') + (nf ? 'Normal tasvir (diagonallar bo‘yicha): $f = ' + nf + '$; daraja $' + d + '$ — nolmas hadi bor eng uzoq diagonal raqami.' : 'Barcha koeffitsiyentlar nol — daraja aniqlanmagan.') + ' Koeffitsiyentni o‘zgartirish uchun panjara tuguniga bosing: $0 \\to 1 \\to -1 \\to 2 \\to 0$.',
      hint2: (eq, lost) => '$' + eq + '$. ' + lost,
      lostNone: 'Yuqori hadlar yo‘qolmadi: $\\deg(fg) = \\deg f + \\deg g$ (1.7-teorema (3): koeffitsiyentlar halqasida nolning bo‘luvchilari yo‘q yoki bosh koeffitsiyentlar ko‘paytmasi nolmas).',
      lostSome: (n) => 'Bo‘sh doirachalar — koeffitsiyenti $' + n + '$ modul bo‘yicha $0$ bo‘lib qolgan hadlar: $\\deg(fg) < \\deg f + \\deg g$. Bu mumkin, chunki $\\mathbf{Z}_{' + n + '}$ butunlik sohasi emas (1.7-teorema (2) faqat tengsizlik beradi).',
      lostAll: (n) => 'Ko‘paytmaning barcha hadlari $' + n + '$ modul bo‘yicha nolga aylandi: $fg = 0$, ko‘paytma darajasi aniqlanmagan — 1.7-teorema (2) dagi «$f \\cdot g$ — nolmas polinom» sharti muhim.',
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str));
  const width = (fig) => U.clamp(Math.round(fig.plot.clientWidth || 720), 300, 720);
  function onResize(fn) {
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(fn, 120);
    });
  }

  /* Полином от x, y — объект {'i,j': коэффициент}. */
  const keyOf = (i, j) => i + ',' + j;
  const parse = (k) => k.split(',').map(Number);
  function terms(P) {
    return Object.keys(P).filter((k) => P[k] !== 0).map((k) => {
      const [i, j] = parse(k);
      return { i, j, c: P[k] };
    }).sort((a, b) => (b.i + b.j) - (a.i + a.j) || b.i - a.i);
  }
  function monoTex(i, j) {
    const p = (v, e) => (e === 0 ? '' : e === 1 ? v : v + '^{' + e + '}');
    return p('x', i) + p('y', j);
  }
  /** Сумма членов в TeX (члены уже упорядочены). */
  function sumTex(list) {
    let out = '';
    for (const t of list) {
      const m = monoTex(t.i, t.j);
      const abs = Math.abs(t.c);
      const coef = abs === 1 && m ? '' : String(abs);
      out += (t.c < 0 ? (out ? ' - ' : '-') : out ? ' + ' : '') + coef + m;
    }
    return out || '0';
  }
  const degOf = (P) => terms(P).reduce((d, t) => Math.max(d, t.i + t.j), -1);
  /** Нормальное представление: скобки по диагоналям от k = 0 до deg. */
  function normalTex(P) {
    const d = degOf(P);
    if (d < 0) return '';
    const parts = [];
    for (let k = 0; k <= d; k++) {
      const list = terms(P).filter((t) => t.i + t.j === k);
      if (list.length) parts.push(list.length > 1 ? '(' + sumTex(list) + ')' : sumTex(list));
    }
    return parts.join(' + ').replace(/\+ -/g, '- ');
  }

  /* ------------------- Рисунок 1: решётка показателей ------------------- */
  const P1 = [
    { '2,1': 3, '1,1': -1, '1,0': 5, '0,1': 2, '0,0': -7 },
    { '2,0': 1, '1,1': 2, '0,2': 1 },
    { '3,0': 1, '1,1': -3, '0,3': 1, '0,0': 1 },
    { '1,0': 1, '0,1': 1 },
  ];
  const N1 = 5;
  const CYCLE = { 0: 1, 1: -1, '-1': 2, 2: 0 };

  MC.widget('exp-lattice', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let pi = cfg.preset || 0;
    let P = Object.assign({}, P1[pi]);
    let k = degOf(P);
    const seg = F.seg(P1.map((Q, i) => ({ value: i, label: '$' + sumTex(terms(Q)) + '$' })), pi, (v) => {
      pi = v;
      P = Object.assign({}, P1[pi]);
      k = Math.max(0, degOf(P));
      sl.set(k);
      draw();
    }, T.poly);
    const sl = F.slider({ label: T.k, min: 0, max: 2 * N1, step: 1, value: k, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      k = Math.round(v);
      draw();
    } });
    const bReset = F.button(null, T.reset, () => {
      P = Object.assign({}, P1[pi]);
      k = Math.max(0, degOf(P));
      sl.set(k);
      draw();
    });
    fig.controls.append(seg.el, sl.el, H('div', { class: 'ctl' }, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'd', label: T.deg },
      { key: 'n', label: T.terms },
      { key: 'h', label: T.homog },
    ]);

    let plot = null;
    let wkey = 0;
    function build() {
      const W = width(fig);
      if (plot && W === wkey) return plot;
      wkey = W;
      fig.plot.replaceChildren();
      const Hh = Math.round(Math.min(W * 0.8, 430));
      plot = new MC.Plot(fig.plot, { width: W, height: Hh, x: [-0.6, N1 + 0.8], y: [-0.6, N1 + 0.6], equal: true, label: T.aria1 });
      plot.svg.style.cursor = 'pointer';
      plot.svg.addEventListener('click', (e) => {
        const p = plot.toData(e);
        const i = Math.round(p.x);
        const j = Math.round(p.y);
        if (i < 0 || j < 0 || i > N1 || j > N1 || Math.hypot(p.x - i, p.y - j) > 0.4) return;
        const kk = keyOf(i, j);
        P[kk] = CYCLE[String(P[kk] || 0)];
        draw();
      });
      return plot;
    }

    function draw() {
      const p = build();
      p.axes({ xLabel: 'i', yLabel: 'j', xTicks: [0, 1, 2, 3, 4, 5], yTicks: [0, 1, 2, 3, 4, 5], zero: true });
      p.clear();
      const d = degOf(P);
      // диагонали i + j = s
      for (let s = 1; s <= 2 * N1; s++) {
        const a = Math.max(0, s - N1);
        const b = Math.min(s, N1);
        const cls = s === k ? 'curve accent' : s === d ? 'curve warm dash thin' : 'guide';
        p.seg(a - 0.25, s - a + 0.25, b + 0.25, s - b - 0.25, cls);
      }
      if (k === 0) p.dot(0, 0, 'hollow', 10);
      const small = width(fig) < 460;
      for (let i = 0; i <= N1; i++) for (let j = 0; j <= N1; j++) {
        const c = P[keyOf(i, j)] || 0;
        if (c === 0) {
          p.dot(i, j, 'hollow small', 2.5);
          continue;
        }
        p.dot(i, j, i + j === k ? 'accent' : '', small ? 5 : 6);
        p.text(i, j, (c < 0 ? '−' : '') + Math.abs(c), 'lbl ink', { dx: 7, dy: -7 });
      }
      const all = terms(P);
      const onK = all.filter((t) => t.i + t.j === k);
      ro.set('d', d < 0 ? T.zero : String(d));
      ro.set('n', String(all.length));
      const hom = d >= 0 && all.every((t) => t.i + t.j === d);
      ro.set('h', d < 0 ? '—' : hom ? T.yes : T.no);
      setNote(fig.note, T.hint1(k, onK.length ? sumTex(onK) : '', normalTex(P), d));
    }
    draw();
    onResize(draw);
  });

  /* ------------------- Рисунок 2: степень произведения ------------------- */
  const PAIRS = [
    { f: { '1,1': 2, '0,0': 1 }, g: { '1,0': 3, '0,0': 1 } },
    { f: { '2,0': 1, '0,1': 1 }, g: { '1,0': 1, '0,1': -1 } },
    { f: { '1,0': 2, '0,0': 1 }, g: { '0,1': 2, '0,0': 1 } },
    { f: { '2,0': 2 }, g: { '0,1': 2 } },
  ];
  const RINGS = [0, 4, 6];
  const ringTex = (n) => (n ? '\\mathbf{Z}_{' + n + '}' : '\\mathbf{Z}');
  function mul(A, B) {
    const C = {};
    for (const a of terms(A)) for (const b of terms(B)) {
      const kk = keyOf(a.i + b.i, a.j + b.j);
      C[kk] = (C[kk] || 0) + a.c * b.c;
    }
    return C;
  }
  function reduce(A, n) {
    if (!n) return Object.assign({}, A);
    const C = {};
    for (const kk of Object.keys(A)) C[kk] = ((A[kk] % n) + n) % n;
    return C;
  }

  MC.widget('product-degree', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let pi = cfg.pair || 0;
    let ri = cfg.ring !== undefined ? cfg.ring : 2;
    const segP = F.seg(PAIRS.map((Q, i) => ({ value: i, label: '$(' + sumTex(terms(Q.f)) + ')(' + sumTex(terms(Q.g)) + ')$' })), pi, (v) => {
      pi = v;
      draw();
    }, T.pair);
    const segR = F.seg(RINGS.map((n, i) => ({ value: i, label: '$' + ringTex(n) + '$' })), ri, (v) => {
      ri = v;
      draw();
    }, T.ring);
    fig.controls.append(segP.el, segR.el);
    const ro = F.readout(fig.readout, [
      { key: 'f', label: T.degf },
      { key: 'g', label: T.degg },
      { key: 'fg', label: T.degfg },
    ]);
    fig.readout.querySelectorAll('b').forEach((b) => {
      b.style.whiteSpace = 'normal';
      b.style.overflow = 'visible';
    });

    let plot = null;
    let wkey = 0;
    function build() {
      const W = width(fig);
      if (plot && W === wkey) return plot;
      wkey = W;
      fig.plot.replaceChildren();
      const Hh = Math.round(Math.min(W * 0.62, 340));
      plot = new MC.Plot(fig.plot, { width: W, height: Hh, x: [-0.6, 4.6], y: [-0.6, 3.6], equal: true, label: T.aria2 });
      return plot;
    }

    function draw() {
      const n = RINGS[ri];
      const Q = PAIRS[pi];
      const f = reduce(Q.f, n);
      const g = reduce(Q.g, n);
      const raw = mul(f, g);
      const fg = reduce(raw, n);
      const p = build();
      p.axes({ xLabel: 'i', yLabel: 'j', xTicks: [0, 1, 2, 3, 4], yTicks: [0, 1, 2, 3], zero: true });
      p.clear();
      const df = degOf(f);
      const dg = degOf(g);
      const dfg = degOf(fg);
      const s = df + dg;
      p.seg(Math.max(0, s - 3.4), Math.min(s, 3.4), Math.min(s, 4.4), Math.max(0, s - 4.4), 'curve warm dash thin');
      const small = width(fig) < 460;
      const r = small ? 4.5 : 5.5;
      for (const t of terms(f)) p.dot(t.i - 0.12, t.j + 0.12, 'accent', r);
      for (const t of terms(g)) p.dot(t.i + 0.12, t.j + 0.12, 'warm', r);
      for (const kk of Object.keys(raw)) {
        if (raw[kk] === 0) continue;
        const [i, j] = parse(kk);
        const c = fg[kk];
        if (c === 0) p.dot(i, j - 0.14, 'hollow', r);
        else {
          p.dot(i, j - 0.14, '', r);
          p.text(i, j - 0.14, String(c < 0 ? '−' + -c : c), 'lbl ink', { dx: 7, dy: 12 });
        }
      }
      ro.set('f', String(df));
      ro.set('g', String(dg));
      ro.set('fg', dfg < 0 ? T.none + ' (fg = 0)' : String(dfg) + (dfg < s ? ' < ' + s : ' = ' + s));
      const eq = (n ? '\\text{в } ' : '') + '(' + sumTex(terms(f)) + ')(' + sumTex(terms(g)) + ') = ' + sumTex(terms(fg)) + (n ? '\\ (' + ringTex(n) + ')' : '');
      const lost = dfg < 0 ? T.lostAll(n) : dfg < s ? T.lostSome(n) : T.lostNone;
      setNote(fig.note, T.hint2(eq.replace('\\text{в } ', ''), lost));
    }
    draw();
    onResize(() => {
      wkey = 0;
      draw();
    });
  });
})();
