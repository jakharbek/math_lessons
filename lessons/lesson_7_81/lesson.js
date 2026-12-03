/* Урок 7.81 «Условия разрешимости уравнения третьей степени в квадратных радикалах» (Куликов, гл. 17, § 4):
 * рисунок 1 «Рациональный корень по шагам» — кандидаты ±m/q для кубических уравнений параграфа,
 *   кнопки «Шаг» и «Заново»; вывод по теореме 4.1: есть рациональный корень ⇔ разрешимо в квадратных радикалах;
 * рисунок 2 «Правильные n-угольники» — n от 3 до 30, построимость по теореме Гаусса — Ванцеля
 *   (n = 2^k · различные простые Ферма ⇔ φ(n) — степень двойки).
 * Значения f(m/q), корни и список строимых n проверены sympy. */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Рациональный корень по шагам',
      t2: 'Правильные $n$-угольники',
      eq: 'уравнение', step: 'Шаг', reset: 'Заново',
      checked: 'проверено кандидатов', verdict: 'по теореме 4.1',
      yes: 'разрешимо', no: 'неразрешимо', wait: '—',
      cand: 'кандидат', val: 'значение',
      aria1: 'График кубического полинома, его корни и кандидаты в рациональные корни',
      aria2: 'Правильный многоугольник, вписанный в единичную окружность',
      s0: (list) => 'Кандидаты в рациональные корни: $' + list + '$. Нажмите «Шаг».',
      sNo: (c, v) => 'Значение в $' + c + '$ равно $' + v + ' \\neq 0$ — не корень.',
      sYes: (c) => 'Значение в $' + c + '$ равно $0$ — рациональный корень найден. По теореме 4.1 уравнение разрешимо в квадратных радикалах.',
      sEnd: 'Кандидаты кончились, рационального корня нет. По теореме 4.1 уравнение неразрешимо в квадратных радикалах: его корни не строятся циркулем и линейкой.',
      n: '$n$', fac: 'разложение', phi: '$\\varphi(n)$', res: 'вывод',
      can: 'строится', cannot: 'не строится',
      why: (n, fac, ok, bad) => '$n = ' + n + (fac !== String(n) ? ' = ' + fac : '') + '$. ' + (ok
        ? 'Нечётные простые множители — различные простые Ферма (или их нет), поэтому правильный $' + n + '$⁠‑угольник строится циркулем и линейкой.'
        : 'Мешает ' + bad + ', поэтому правильный $' + n + '$⁠‑угольник не строится циркулем и линейкой.'),
      badRep: (p) => 'повторённый множитель $' + p + '$',
      badNF: (p) => 'простой множитель $' + p + '$, не являющийся простым Ферма',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Rational root step by step',
      t2: 'Regular $n$-gons',
      eq: 'equation', step: 'Step', reset: 'Reset',
      checked: 'candidates checked', verdict: 'by Theorem 4.1',
      yes: 'solvable', no: 'not solvable', wait: '—',
      cand: 'candidate', val: 'value',
      aria1: 'Graph of the cubic polynomial, its roots and the rational root candidates',
      aria2: 'Regular polygon inscribed in the unit circle',
      s0: (list) => 'Rational root candidates: $' + list + '$. Press “Step”.',
      sNo: (c, v) => 'The value at $' + c + '$ is $' + v + ' \\neq 0$ — not a root.',
      sYes: (c) => 'The value at $' + c + '$ is $0$ — a rational root is found. By Theorem 4.1 the equation is solvable by square roots.',
      sEnd: 'No candidates left, there is no rational root. By Theorem 4.1 the equation is not solvable by square roots: its roots cannot be constructed with compass and straightedge.',
      n: '$n$', fac: 'factorization', phi: '$\\varphi(n)$', res: 'verdict',
      can: 'constructible', cannot: 'not constructible',
      why: (n, fac, ok, bad) => '$n = ' + n + (fac !== String(n) ? ' = ' + fac : '') + '$. ' + (ok
        ? 'The odd prime factors are distinct Fermat primes (or there are none), so the regular $' + n + '$⁠‑gon is constructible with compass and straightedge.'
        : 'The obstacle is ' + bad + ', so the regular $' + n + '$⁠‑gon is not constructible with compass and straightedge.'),
      badRep: (p) => 'the repeated factor $' + p + '$',
      badNF: (p) => 'the prime factor $' + p + '$, which is not a Fermat prime',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Ratsional ildiz qadamma-qadam',
      t2: 'Muntazam $n$-burchaklar',
      eq: 'tenglama', step: 'Qadam', reset: 'Qaytadan',
      checked: 'tekshirilgan nomzodlar', verdict: '4.1-teorema bo‘yicha',
      yes: 'yechiladi', no: 'yechilmaydi', wait: '—',
      cand: 'nomzod', val: 'qiymat',
      aria1: 'Kubik ko‘phad grafigi, uning ildizlari va ratsional ildizga nomzodlar',
      aria2: 'Birlik aylanaga ichki chizilgan muntazam ko‘pburchak',
      s0: (list) => 'Ratsional ildizga nomzodlar: $' + list + '$. «Qadam» tugmasini bosing.',
      sNo: (c, v) => '$' + c + '$ dagi qiymat $' + v + ' \\neq 0$ — ildiz emas.',
      sYes: (c) => '$' + c + '$ dagi qiymat $0$ — ratsional ildiz topildi. 4.1-teoremaga ko‘ra tenglama kvadrat radikallarda yechiladi.',
      sEnd: 'Nomzodlar tugadi, ratsional ildiz yo‘q. 4.1-teoremaga ko‘ra tenglama kvadrat radikallarda yechilmaydi: uning ildizlarini sirkul va chizg‘ich bilan yasab bo‘lmaydi.',
      n: '$n$', fac: 'yoyilma', phi: '$\\varphi(n)$', res: 'xulosa',
      can: 'yasaladi', cannot: 'yasalmaydi',
      why: (n, fac, ok, bad) => '$n = ' + n + (fac !== String(n) ? ' = ' + fac : '') + '$. ' + (ok
        ? 'Toq tub ko‘paytuvchilar — har xil Ferma tub sonlari (yoki ular yo‘q), shuning uchun muntazam $' + n + '$⁠‑burchak sirkul va chizg‘ich bilan yasaladi.'
        : 'Bunga ' + bad + ' xalaqit beradi, shuning uchun muntazam $' + n + '$⁠‑burchak sirkul va chizg‘ich bilan yasalmaydi.'),
      badRep: (p) => 'takrorlangan $' + p + '$ ko‘paytuvchi',
      badNF: (p) => 'Ferma tub soni bo‘lmagan $' + p + '$ tub ko‘paytuvchi',
    },
  });

  /* Кубические уравнения параграфа: целые коэффициенты по убывающим степеням, буква переменной, окно графика. */
  const POLYS = [
    { c: [1, 0, 0, -2], v: 'x', x: [-2.6, 2.6], y: [-12, 10] },
    { c: [8, 0, -6, -1], v: 'x', x: [-1.35, 1.35], y: [-5, 5] },
    { c: [1, 1, -2, -1], v: 't', x: [-2.4, 2.4], y: [-5, 5] },
    { c: [4, 0, -3, 0], v: 'x', x: [-1.35, 1.35], y: [-2.5, 2.5] },
    { c: [8, 0, -6, 1], v: 'x', x: [-1.35, 1.35], y: [-5, 5] },
    { c: [1, 0, -7, 6], v: 'x', x: [-6.6, 6.6], y: [-40, 40] },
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
  const gcd = (a, b) => {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) [a, b] = [b, a % b];
    return a;
  };
  const divisors = (n) => {
    n = Math.abs(n);
    const out = [];
    for (let d = 1; d <= n; d++) if (n % d === 0) out.push(d);
    return out;
  };
  const ev = (co, x) => co.reduce((s, a) => s * x + a, 0);
  /** Полином в TeX по убывающим степеням. */
  function polyTex(co, v) {
    const n = co.length - 1;
    let out = '';
    co.forEach((a, i) => {
      if (a === 0) return;
      const e = n - i;
      const abs = Math.abs(a);
      const coef = abs === 1 && e > 0 ? '' : String(abs);
      const pw = e === 0 ? '' : e === 1 ? v : v + '^{' + e + '}';
      out += (a < 0 ? (out ? ' - ' : '-') : out ? ' + ' : '') + coef + pw;
    });
    return out;
  }
  /** Дробь m/q в TeX (знак — впереди). */
  const fracTex = (m, q) => {
    const g = gcd(m, q) || 1;
    m /= g;
    q /= g;
    if (q < 0) {
      m = -m;
      q = -q;
    }
    return q === 1 ? String(m) : (m < 0 ? '-' : '') + '\\frac{' + Math.abs(m) + '}{' + q + '}';
  };
  /** Кандидаты ±m/q (несократимые), по возрастанию модуля; если свободный член 0 — сначала 0. */
  function candidates(co) {
    const a0 = co[co.length - 1];
    if (a0 === 0) return [[0, 1]];
    const seen = new Set();
    const out = [];
    for (const m of divisors(a0)) {
      for (const q of divisors(co[0])) {
        if (gcd(m, q) !== 1) continue;
        for (const s of [1, -1]) {
          const key = s * m + '/' + q;
          if (seen.has(key)) continue;
          seen.add(key);
          out.push([s * m, q]);
        }
      }
    }
    out.sort((A, B) => Math.abs(A[0] / A[1]) - Math.abs(B[0] / B[1]) || B[0] - A[0]);
    return out;
  }
  /** Точное значение f(m/q) = N/q^deg. */
  function valueTex(co, m, q) {
    const n = co.length - 1;
    let N = 0;
    co.forEach((a, i) => {
      N += a * Math.pow(m, n - i) * Math.pow(q, i);
    });
    return { zero: N === 0, tex: fracTex(N, Math.pow(q, n)) };
  }
  /** Действительные корни на окне: смена знака + деление пополам. */
  function roots(co, lo, hi) {
    const out = [];
    const N = 2000;
    let xp = lo;
    let fp = ev(co, lo);
    for (let i = 1; i <= N; i++) {
      const x = lo + ((hi - lo) * i) / N;
      const fx = ev(co, x);
      if (fx === 0) out.push(x);
      else if (fp * fx < 0) {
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

  /* ------------------- Рисунок 1: рациональный корень по шагам ------------------- */
  MC.widget('ratroots', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let pi = cfg.poly || 0;
    let k = 0; // проверено кандидатов
    const seg = F.seg(POLYS.map((P, i) => ({ value: i, label: '$' + polyTex(P.c, P.v) + '$' })), pi, (v) => {
      pi = v;
      k = 0;
      key = '';
      draw();
    }, T.eq);
    const bStep = F.button('step', T.step, () => {
      k++;
      draw();
    });
    const bReset = F.button('reset', T.reset, () => {
      k = 0;
      draw();
    });
    fig.controls.append(seg.el, H('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'k', label: T.checked },
      { key: 'v', label: T.verdict },
    ]);
    const box = H('div');
    const tab = H('div', { class: 'table-wrap' });
    fig.plot.append(box, tab);
    let p = null;
    let key = '';
    function build() {
      const W = width(fig);
      const kk = W + ':' + pi;
      if (kk === key && p) return;
      key = kk;
      const P = POLYS[pi];
      box.replaceChildren();
      p = new MC.Plot(box, { width: W, height: Math.round(Math.min(W * 0.62, 330)), x: P.x, y: P.y, label: T.aria1 });
      p.axes({ xLabel: P.v, yLabel: 'f' });
    }
    function draw() {
      build();
      const P = POLYS[pi];
      const C = candidates(P.c);
      const res = C.map(([m, q]) => valueTex(P.c, m, q));
      const hit = res.findIndex((r) => r.zero);
      const last = hit >= 0 ? hit + 1 : C.length;
      if (k > last) k = last;
      const small = width(fig) < 460;
      p.clear();
      p.fn((x) => ev(P.c, x), 'curve', { n: 600 });
      for (const r of roots(P.c, P.x[0], P.x[1])) p.dot(r, 0, 'accent', small ? 3.5 : 4.5);
      C.forEach(([m, q], i) => {
        const x = m / q;
        if (x < P.x[0] || x > P.x[1]) return;
        const cls = i < k ? (res[i].zero ? 'curve accent' : 'curve warm') : 'curve faint';
        const hgt = (P.y[1] - P.y[0]) * 0.035;
        p.seg(x, -hgt, x, hgt, cls);
        if (i < k && res[i].zero) {
          const d = (P.x[1] - P.x[0]) * 0.018;
          const e = (P.y[1] - P.y[0]) * 0.03;
          p.polygon([[x - d, -e], [x + d, -e], [x + d, e], [x - d, e]], 'poly');
        } else if (i < k) p.dot(x, 0, 'warm small', small ? 3 : 3.5);
      });
      const rows = [];
      for (let i = 0; i < k; i++) {
        const c1 = H('td');
        c1.appendChild(F.rich('$' + fracTex(C[i][0], C[i][1]) + '$'));
        const c2 = H('td');
        c2.appendChild(F.rich('$' + res[i].tex + '$'));
        if (res[i].zero) c2.style.color = 'var(--accent)';
        rows.push(H('tr', null, c1, c2));
      }
      tab.replaceChildren();
      if (k) {
        const h1 = H('th');
        h1.appendChild(F.rich(T.cand + ' $' + P.v + '$'));
        const h2 = H('th');
        h2.appendChild(F.rich(T.val + ' $f(' + P.v + ')$'));
        const table = H('table', { class: 'data' }, H('thead', null, H('tr', null, h1, h2)), H('tbody', null, ...rows));
        tab.appendChild(table);
      }
      ro.set('k', k + ' / ' + C.length);
      if (k < last) ro.set('v', T.wait);
      else ro.set('v', hit >= 0 ? T.yes : T.no, hit >= 0 ? 'accent' : 'warm');
      bStep.disabled = k >= last;
      const list = C.map(([m, q]) => fracTex(m, q)).join(',\\ ');
      if (k === 0) setNote(fig.note, '$f = ' + polyTex(P.c, P.v) + '$. ' + T.s0(list));
      else if (hit === k - 1) setNote(fig.note, T.sYes(fracTex(C[k - 1][0], C[k - 1][1])));
      else if (k === C.length) setNote(fig.note, T.sNo(fracTex(C[k - 1][0], C[k - 1][1]), res[k - 1].tex) + ' ' + T.sEnd);
      else setNote(fig.note, T.sNo(fracTex(C[k - 1][0], C[k - 1][1]), res[k - 1].tex));
    }
    draw();
    onResize(() => {
      key = '';
      draw();
    });
  });

  /* ------------------- Рисунок 2: правильные n-угольники ------------------- */
  const FERMAT = [3, 5, 17, 257, 65537];
  function factor(n) {
    const f = [];
    for (let d = 2; d * d <= n; d++) {
      let e = 0;
      while (n % d === 0) {
        n /= d;
        e++;
      }
      if (e) f.push([d, e]);
    }
    if (n > 1) f.push([n, 1]);
    return f;
  }
  const phi = (n) => factor(n).reduce((s, [p, e]) => s * (p - 1) * Math.pow(p, e - 1), 1);
  /** Гаусс — Ванцель: {ok, bad} — bad: [тип, p] первой помехи. */
  function gw(n) {
    for (const [p, e] of factor(n)) {
      if (p === 2) continue;
      if (!FERMAT.includes(p)) return { ok: false, bad: ['nf', p] };
      if (e > 1) return { ok: false, bad: ['rep', p] };
    }
    return { ok: true };
  }
  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const facText = (n) => factor(n).map(([p, e]) => p + (e > 1 ? String(e).replace(/\d/g, (d) => SUP[d]) : '')).join(' · ');
  const facTex = (n) => factor(n).map(([p, e]) => p + (e > 1 ? '^{' + e + '}' : '')).join(' \\cdot ');

  MC.widget('ngon', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let n = cfg.n || 7;
    const sl = F.slider({ label: T.n, min: 3, max: 30, step: 1, value: n, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      n = Math.round(v);
      draw();
    } });
    fig.controls.append(sl.el);
    const ro = F.readout(fig.readout, [
      { key: 'f', label: T.fac },
      { key: 'p', label: T.phi },
      { key: 'r', label: T.res },
    ]);
    const box = H('div');
    const strip = H('div', { class: 'ngon-strip' });
    strip.style.display = 'grid';
    strip.style.gridTemplateColumns = 'repeat(auto-fill, minmax(2.1em, 1fr))';
    strip.style.gap = '3px';
    strip.style.marginTop = '0.6em';
    const cells = [];
    for (let m = 3; m <= 30; m++) {
      const ok = gw(m).ok;
      const c = H('button', { type: 'button', 'aria-label': m + ' — ' + (ok ? T.can : T.cannot) }, String(m));
      Object.assign(c.style, {
        font: 'inherit', fontSize: '0.85em', padding: '0.25em 0', borderRadius: '4px', cursor: 'pointer',
        border: '2px solid transparent', color: 'var(--fg)',
        background: ok ? 'var(--accent-soft)' : 'var(--warm-soft)',
      });
      c.addEventListener('click', () => {
        n = m;
        sl.set(m);
        draw();
      });
      cells.push(c);
      strip.appendChild(c);
    }
    fig.plot.append(box, strip);
    let p = null;
    let key = '';
    function build() {
      const W = width(fig);
      if (String(W) === key && p) return;
      key = String(W);
      box.replaceChildren();
      const Hh = Math.round(Math.min(W, 340));
      p = new MC.Plot(box, { width: W, height: Hh, x: [-1.3, 1.3], y: [-1.3, 1.3], equal: true, label: T.aria2, margin: { l: 10, r: 10, t: 10, b: 10 } });
      p.axes({ grid: false, labels: false });
    }
    function draw() {
      build();
      const g = gw(n);
      p.clear();
      const circ = [];
      for (let i = 0; i <= 200; i++) circ.push([Math.cos((2 * Math.PI * i) / 200), Math.sin((2 * Math.PI * i) / 200)]);
      p.path(circ, 'curve faint');
      const V = [];
      for (let j = 0; j < n; j++) V.push([Math.cos((2 * Math.PI * j) / n), Math.sin((2 * Math.PI * j) / n)]);
      if (g.ok) p.polygon(V, 'poly');
      else p.path(V.concat([V[0]]), 'curve warm dash');
      const r = width(fig) < 460 ? 3 : 4;
      V.forEach(([x, y]) => p.dot(x, y, g.ok ? 'accent' : 'warm', r));
      p.text(1, 0, '1', 'lbl', { dx: 6, dy: -6 });
      cells.forEach((c, i) => {
        c.style.borderColor = i + 3 === n ? 'var(--fg)' : 'transparent';
        c.setAttribute('aria-pressed', String(i + 3 === n));
      });
      ro.set('f', facText(n));
      ro.set('p', String(phi(n)));
      ro.set('r', g.ok ? T.can : T.cannot, g.ok ? 'accent' : 'warm');
      const bad = g.ok ? '' : g.bad[0] === 'rep' ? T.badRep(g.bad[1]) : T.badNF(g.bad[1]);
      setNote(fig.note, T.why(n, facTex(n), g.ok, bad));
    }
    draw();
    onResize(draw);
  });
})();
