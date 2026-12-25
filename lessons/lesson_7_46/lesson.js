/* Урок 7.46 «Системы линейных неравенств» (Куликов, гл. 9, § 1):
 * рисунок 1 «Система неравенств на плоскости» — три полуплоскости aᵢx ≤ γᵢ, заданные перетаскиваемыми прямыми,
 * их пересечение (множество решений), пробная точка ξ и сертификат несовместности λ ≥ 0 из теоремы 1.8;
 * рисунок 2 «Теорема Минковского» — конус L⁺(a₁, a₂, a₃), конус решений M системы aᵢx ≤ 0 и вектор b:
 * либо b = Σλᵢaᵢ с λᵢ ≥ 0, либо есть ξ ∈ M с bξ > 0 (теорема 1.7, лемма Фаркаша). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Система неравенств $\\boldsymbol{a}_i\\boldsymbol{x} \\leqslant \\gamma_i$ на плоскости',
      t2: 'Теорема Минковского: $\\boldsymbol{b} \\in L^+(\\boldsymbol{a}_1, \\boldsymbol{a}_2, \\boldsymbol{a}_3)$ или отделяющий $\\xi$',
      aria1: 'Плоскость: три прямые с разрешёнными полуплоскостями, их пересечение и пробная точка',
      aria2: 'Плоскость: векторы a₁, a₂, a₃, b, конус их неотрицательных комбинаций и конус решений системы',
      sys: 'Система', tri: 'треугольник', unb: 'неограниченная', inc: 'несовместная',
      flip: (i) => 'перевернуть ' + i,
      ineq: (i) => 'неравенство ' + i,
      xi: 'точка $\\xi$', verdict: 'система', lam: 'сертификат $\\lambda$',
      cons: 'совместна', incons: 'несовместна',
      xiOk: 'ξ — решение системы: все три неравенства выполнены.',
      xiBad: (list) => 'ξ не решение: нарушено неравенство ' + list + '.',
      incNote: (l, g) => 'Решений нет. Множители λ = ' + l + ' ≥ 0 дают Σλᵢaᵢ = 0 и Σλᵢγᵢ = ' + g + ' < 0 — неравенство 0·x ≤ ' + g + ' (теорема 1.8).',
      third: 'третий вектор $\\boldsymbol{a}_3$',
      inK: '$\\boldsymbol{b} \\in L^+$?', rep: 'коэффициенты $\\lambda_i$', sep: 'вектор $\\xi$', vals: '$\\boldsymbol{a}_i\\xi$', bxi: '$\\boldsymbol{b}\\xi$',
      yes: 'да', no: 'нет',
      kIn: 'b — неотрицательная комбинация aᵢ, поэтому bx ≤ 0 — следствие системы aᵢx ≤ 0 (предложение 1.1).',
      kOut: 'b вне конуса L⁺: вектор ξ — решение системы (все aᵢξ ≤ 0), но bξ > 0, так что bx ≤ 0 не следствие (теорема 1.7).',
      kAll: ' Векторы aᵢ порождают всю плоскость: конус решений M = {0}, и следствием является любое bx ≤ 0.',
      zero: 'Нулевой вектор порождает только {0}; передвиньте ручку.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'A system of inequalities $\\boldsymbol{a}_i\\boldsymbol{x} \\leqslant \\gamma_i$ in the plane',
      t2: 'Minkowski’s theorem: $\\boldsymbol{b} \\in L^+(\\boldsymbol{a}_1, \\boldsymbol{a}_2, \\boldsymbol{a}_3)$ or a separating $\\xi$',
      aria1: 'Plane: three lines with their allowed half-planes, their intersection and a test point',
      aria2: 'Plane: vectors a₁, a₂, a₃, b, the cone of their nonnegative combinations and the solution cone of the system',
      sys: 'System', tri: 'triangle', unb: 'unbounded', inc: 'inconsistent',
      flip: (i) => 'flip ' + i,
      ineq: (i) => 'inequality ' + i,
      xi: 'point $\\xi$', verdict: 'system', lam: 'certificate $\\lambda$',
      cons: 'consistent', incons: 'inconsistent',
      xiOk: 'ξ is a solution: all three inequalities hold.',
      xiBad: (list) => 'ξ is not a solution: inequality ' + list + ' is violated.',
      incNote: (l, g) => 'No solutions. The multipliers λ = ' + l + ' ≥ 0 give Σλᵢaᵢ = 0 and Σλᵢγᵢ = ' + g + ' < 0 — the inequality 0·x ≤ ' + g + ' (Theorem 1.8).',
      third: 'third vector $\\boldsymbol{a}_3$',
      inK: '$\\boldsymbol{b} \\in L^+$?', rep: 'coefficients $\\lambda_i$', sep: 'vector $\\xi$', vals: '$\\boldsymbol{a}_i\\xi$', bxi: '$\\boldsymbol{b}\\xi$',
      yes: 'yes', no: 'no',
      kIn: 'b is a nonnegative combination of the aᵢ, so bx ≤ 0 follows from the system aᵢx ≤ 0 (Proposition 1.1).',
      kOut: 'b is outside the cone L⁺: the vector ξ solves the system (all aᵢξ ≤ 0) but bξ > 0, so bx ≤ 0 does not follow (Theorem 1.7).',
      kAll: ' The vectors aᵢ span the whole plane positively: the solution cone M = {0}, and every bx ≤ 0 follows.',
      zero: 'A zero vector generates only {0}; move the handle.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Tekislikda $\\boldsymbol{a}_i\\boldsymbol{x} \\leqslant \\gamma_i$ tengsizliklar sistemasi',
      t2: 'Minkovskiy teoremasi: $\\boldsymbol{b} \\in L^+(\\boldsymbol{a}_1, \\boldsymbol{a}_2, \\boldsymbol{a}_3)$ yoki ajratuvchi $\\xi$',
      aria1: 'Tekislik: ruxsat etilgan yarim tekisliklari bilan uchta to‘g‘ri chiziq, ularning kesishmasi va sinov nuqtasi',
      aria2: 'Tekislik: a₁, a₂, a₃, b vektorlar, ularning nomanfiy kombinatsiyalari konusi va sistema yechimlari konusi',
      sys: 'Sistema', tri: 'uchburchak', unb: 'chegaralanmagan', inc: 'birgalikda emas',
      flip: (i) => i + ' ni teskarilash',
      ineq: (i) => i + '-tengsizlik',
      xi: '$\\xi$ nuqta', verdict: 'sistema', lam: '$\\lambda$ sertifikat',
      cons: 'birgalikda', incons: 'birgalikda emas',
      xiOk: 'ξ — sistema yechimi: uchala tengsizlik bajariladi.',
      xiBad: (list) => 'ξ yechim emas: ' + list + '-tengsizlik buzilgan.',
      incNote: (l, g) => 'Yechim yo‘q. λ = ' + l + ' ≥ 0 ko‘paytuvchilar Σλᵢaᵢ = 0 va Σλᵢγᵢ = ' + g + ' < 0 ni, ya’ni 0·x ≤ ' + g + ' tengsizlikni beradi (1.8-teorema).',
      third: 'uchinchi $\\boldsymbol{a}_3$ vektor',
      inK: '$\\boldsymbol{b} \\in L^+$?', rep: '$\\lambda_i$ koeffitsiyentlar', sep: '$\\xi$ vektor', vals: '$\\boldsymbol{a}_i\\xi$', bxi: '$\\boldsymbol{b}\\xi$',
      yes: 'ha', no: 'yo‘q',
      kIn: 'b — aᵢ larning nomanfiy kombinatsiyasi, shuning uchun bx ≤ 0 tengsizlik aᵢx ≤ 0 sistemaning natijasi (1.1-tasdiq).',
      kOut: 'b L⁺ konusdan tashqarida: ξ vektor — sistema yechimi (barcha aᵢξ ≤ 0), ammo bξ > 0, demak, bx ≤ 0 natija emas (1.7-teorema).',
      kAll: ' aᵢ vektorlar butun tekislikni yasaydi: yechimlar konusi M = {0} va istalgan bx ≤ 0 natija bo‘ladi.',
      zero: 'Nol vektor faqat {0} ni yasaydi; tutqichni suring.',
    },
  });

  const plotWidth = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  const snap = (v, lo, hi) => Math.round(U.clamp(v, lo, hi) * 2) / 2;
  const num = (v) => U.fmt(Math.abs(v) < 1e-9 ? 0 : v, 2);
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
  const near0 = (x) => Math.abs(x) < 1e-9;
  const SUB = ['₁', '₂', '₃'];

  function onResize(fig, getW, draw) {
    let tm = null;
    window.addEventListener('resize', () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        if (plotWidth(fig.plot) !== getW()) draw();
      }, 150);
    });
  }

  /** Отсечение выпуклого многоугольника полуплоскостью a·x ≤ g (Сазерленд — Ходжмен). */
  function clip(poly, a, g) {
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const P = poly[i];
      const Q = poly[(i + 1) % poly.length];
      const fp = dot(a, P) - g;
      const fq = dot(a, Q) - g;
      if (fp <= 1e-12) out.push(P);
      if ((fp < -1e-12 && fq > 1e-12) || (fp > 1e-12 && fq < -1e-12)) {
        const t = fp / (fp - fq);
        out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]);
      }
    }
    return out;
  }

  /* ------------------- Рисунок 1: система неравенств на плоскости ------------------- */
  // Прямая i задана точками P, Q; разрешено слева от направления P → Q: aᵢ = (d₂, −d₁), γᵢ = aᵢ·P.
  const SYS = {
    tri: [[[0, 2.5], [0, 1]], [[1, 0], [2.5, 0]], [[2, 1], [1, 2]]],
    unb: [[[0, 2.5], [0, 1]], [[1, 0], [2, 1]], [[-2.5, -1], [-1.5, -1]]],
    inc: [[[1, 3], [1, 2]], [[2, 1], [3, 1]], [[2, -1], [0, 1]]],
  };
  const XI0 = { tri: [1, 0.5], unb: [1, 2], inc: [2, 2] };

  function ineqOf(L) {
    const d = [L[1][0] - L[0][0], L[1][1] - L[0][1]];
    const a0 = [d[1], -d[0]];
    const sc = Math.max(Math.abs(a0[0]), Math.abs(a0[1])); // масштаб: наибольший |коэффициент| = 1
    const a = [a0[0] / sc, a0[1] / sc];
    return { a, g: dot(a, L[0]) };
  }

  /** Сертификат несовместности трёх неравенств на плоскости (теорема 1.8): λ ≥ 0, Σλa = 0, Σλγ < 0. */
  function certificate(q) {
    const n = q.length;
    // пары противоположно направленных нормалей
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const ai = q[i].a;
        const aj = q[j].a;
        if (Math.abs(cross(ai, aj)) < 1e-9 && dot(ai, aj) < 0) {
          const t = Math.hypot(aj[0], aj[1]) / Math.hypot(ai[0], ai[1]); // aⱼ = −t·aᵢ
          const lam = [0, 0, 0];
          lam[i] = t;
          lam[j] = 1;
          const s = lam.reduce((acc, l, k) => acc + l * q[k].g, 0);
          if (s < -1e-9) return lam;
        }
      }
    }
    if (n === 3) {
      let lam = [cross(q[1].a, q[2].a), cross(q[2].a, q[0].a), cross(q[0].a, q[1].a)];
      if (lam.every((l) => l <= 1e-12)) lam = lam.map((l) => -l);
      if (lam.every((l) => l >= -1e-12) && lam.some((l) => l > 1e-9)) {
        const s = lam.reduce((acc, l, k) => acc + l * q[k].g, 0);
        if (s < -1e-9) return lam.map((l) => Math.max(l, 0));
      }
    }
    return null;
  }

  MC.widget('ineq-plane', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    const st = { key: 'tri', L: SYS.tri.map((l) => l.map((p) => p.slice())), xi: XI0.tri.slice() };
    const sSeg = F.seg([{ value: 'tri', label: T.tri }, { value: 'unb', label: T.unb }, { value: 'inc', label: T.inc }], st.key, (v) => {
      st.key = v;
      st.L = SYS[v].map((l) => l.map((p) => p.slice()));
      st.xi = XI0[v].slice();
      draw();
    }, T.sys);
    const flips = [0, 1, 2].map((i) => F.button(null, T.flip(i + 1), () => {
      st.L[i] = [st.L[i][1], st.L[i][0]];
      draw();
    }));
    const fb = MC.h('div', { class: 'fig-buttons' }, ...flips);
    fb.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center';
    fig.controls.append(MC.h('div', { class: 'ctl' }, MC.h('span', null, F.rich(T.sys)), sSeg.el), fb);
    const ro = F.readout(fig.readout, [
      { key: 'i1', label: T.ineq(1) },
      { key: 'i2', label: T.ineq(2) },
      { key: 'i3', label: T.ineq(3) },
      { key: 'xi', label: T.xi },
      { key: 'v', label: T.verdict },
      { key: 'lam', label: T.lam },
    ]);

    let p = null;
    let W = 0;
    function build() {
      W = plotWidth(fig.plot);
      fig.plot.replaceChildren();
      p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 1.05 : 0.66)), x: [-3, 4], y: [-2.5, 3.5], equal: true, label: T.aria1 });
    }

    const term = (c, v, first) => {
      if (near0(c)) return '';
      const sgn = c < 0 ? '−' : first ? '' : '+';
      const ac = Math.abs(c);
      const coef = Math.abs(ac - 1) < 1e-9 ? '' : num(ac);
      return (first ? sgn : ' ' + sgn + ' ') + coef + v;
    };
    function ineqText(q) {
      let s = term(q.a[0], 'x₁', true);
      s += term(q.a[1], 'x₂', s === '');
      return s + ' ≤ ' + num(q.g);
    }

    function draw() {
      if (!p || plotWidth(fig.plot) !== W) build();
      p.clear();
      p.axes({ xLabel: 'x₁', yLabel: 'x₂' });
      const q = st.L.map(ineqOf);
      const R = 60;
      let poly = [[-R, -R], [R, -R], [R, R], [-R, R]];
      q.forEach((h) => {
        poly = clip(poly, h.a, h.g);
      });
      const cert = certificate(q);
      if (!cert && poly.length >= 3) p.polygon(poly, 'area', 'main');
      st.L.forEach((Lk, i) => {
        const d = [Lk[1][0] - Lk[0][0], Lk[1][1] - Lk[0][1]];
        const len = Math.hypot(d[0], d[1]);
        const u = [d[0] / len, d[1] / len];
        p.seg(Lk[0][0] - 40 * u[0], Lk[0][1] - 40 * u[1], Lk[0][0] + 40 * u[0], Lk[0][1] + 40 * u[1], 'curve', 'main');
        const M = [(Lk[0][0] + Lk[1][0]) / 2, (Lk[0][1] + Lk[1][1]) / 2];
        const nrm = [u[1], -u[0]]; // направление aᵢ (запрещённая сторона)
        p.arrow(M[0], M[1], M[0] + 0.55 * nrm[0], M[1] + 0.55 * nrm[1], 'warm', 'main', 7);
        p.text(M[0] + 0.75 * nrm[0], M[1] + 0.75 * nrm[1], 'a' + SUB[i], 'lbl warm', { dx: -6, dy: 5, layer: 'main' });
      });
      st.L.forEach((Lk, i) => {
        [0, 1].forEach((k) => {
          p.handle(Lk[k][0], Lk[k][1], (pt) => {
            const np = [snap(pt.x, -2.5, 3.5), snap(pt.y, -2, 3)];
            const other = st.L[i][1 - k];
            if (np[0] === other[0] && np[1] === other[1]) return;
            st.L[i][k] = np;
            draw();
          });
        });
      });
      p.handle(st.xi[0], st.xi[1], (pt) => {
        st.xi = [snap(pt.x, -2.5, 3.5), snap(pt.y, -2, 3)];
        draw();
      }, 'warm');
      p.text(st.xi[0], st.xi[1], 'ξ', 'lbl warm', { dx: 12, dy: -10 });

      const bad = [];
      q.forEach((h, i) => {
        const ok = dot(h.a, st.xi) <= h.g + 1e-9;
        if (!ok) bad.push(i + 1);
        ro.set('i' + (i + 1), ineqText(h), ok ? '' : 'warm');
      });
      ro.set('xi', U.pt(st.xi[0], st.xi[1], 1));
      ro.set('v', cert ? T.incons : T.cons, cert ? 'warm' : 'accent');
      let msg;
      if (cert) {
        const mx = Math.max(...cert);
        const lam = cert.map((l) => l / mx);
        const g = lam.reduce((acc, l, k) => acc + l * q[k].g, 0);
        const ls = '(' + lam.map((l) => num(l)).join(U.sep()) + ')';
        ro.set('lam', ls, 'warm');
        msg = T.incNote(ls, num(g));
      } else {
        ro.set('lam', '—');
        msg = bad.length ? T.xiBad(bad.join(', ')) : T.xiOk;
      }
      fig.note.className = 'fig-note' + (!cert && !bad.length ? ' ok' : '');
      fig.note.textContent = msg;
    }
    draw();
    onResize(fig, () => W, draw);
  });

  /* ------------------- Рисунок 2: теорема Минковского ------------------- */

  /** Представление b = Σλᵢaᵢ с λᵢ ≥ 0 (на плоскости достаточно одного или двух векторов) или null. */
  function represent(A, b) {
    const n = A.length;
    if (near0(b[0]) && near0(b[1])) return new Array(n).fill(0);
    for (let i = 0; i < n; i++) {
      const a = A[i];
      if (near0(a[0]) && near0(a[1])) continue;
      if (Math.abs(cross(a, b)) < 1e-9 && dot(a, b) > 0) {
        const lam = new Array(n).fill(0);
        lam[i] = dot(a, b) / dot(a, a);
        return lam;
      }
    }
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const D = cross(A[i], A[j]);
        if (Math.abs(D) < 1e-9) continue;
        const li = cross(b, A[j]) / D;
        const lj = cross(A[i], b) / D;
        if (li >= -1e-9 && lj >= -1e-9) {
          const lam = new Array(n).fill(0);
          lam[i] = Math.max(li, 0);
          lam[j] = Math.max(lj, 0);
          return lam;
        }
      }
    }
    return null;
  }

  /** Решение ξ системы aᵢξ ≤ 0 с bξ > 0 (существует, если b ∉ L⁺; лемма Фаркаша). */
  function separator(A, b) {
    const cands = [];
    A.forEach((a) => {
      cands.push([-a[1], a[0]], [a[1], -a[0]], [-a[0], -a[1]]);
    });
    cands.push(b.slice());
    let best = null;
    cands.forEach((c) => {
      const r = Math.hypot(c[0], c[1]);
      if (r < 1e-9) return;
      const u = [c[0] / r, c[1] / r];
      if (A.every((a) => dot(a, u) <= 1e-9) && dot(b, u) > 1e-9) {
        if (!best || dot(b, u) > dot(b, best)) best = u;
      }
    });
    return best;
  }

  MC.widget('cone-farkas', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    const st = { a: [[2, 1], [-0.5, 2], [1.5, -1]], b: [2, -1], three: false };
    const ck = F.check(T.third, st.three, (v) => {
      st.three = v;
      draw();
    });
    fig.controls.append(ck.el);
    const ro = F.readout(fig.readout, [
      { key: 'in', label: T.inK },
      { key: 'rep', label: T.rep },
      { key: 'xi', label: T.sep },
      { key: 'vals', label: T.vals },
      { key: 'bxi', label: T.bxi },
    ]);

    let p = null;
    let W = 0;
    function build() {
      W = plotWidth(fig.plot);
      fig.plot.replaceChildren();
      p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.95 : 0.66)), x: [-3.2, 3.2], y: [-2.6, 2.8], equal: true, label: T.aria2 });
    }

    function draw() {
      if (!p || plotWidth(fig.plot) !== W) build();
      p.clear();
      p.axes({ xLabel: 'x₁', yLabel: 'x₂' });
      const A = st.three ? st.a : st.a.slice(0, 2);
      const nz = A.filter((a) => !(near0(a[0]) && near0(a[1])));
      const R = 40;
      // конус решений M = {x : aᵢx ≤ 0}
      let M = [[-R, -R], [R, -R], [R, R], [-R, R]];
      A.forEach((a) => {
        if (!(near0(a[0]) && near0(a[1]))) M = clip(M, a, 0);
      });
      if (M.length >= 3) p.polygon(M, 'area warm', 'main');
      // конус L⁺: на плоскости — сектор (дополнение наибольшего углового промежутка) или вся плоскость
      if (nz.length) {
        const ang = nz.map((a) => Math.atan2(a[1], a[0])).sort((x, y) => x - y);
        let gap = -1;
        let at = 0;
        for (let i = 0; i < ang.length; i++) {
          const nx = i + 1 < ang.length ? ang[i + 1] : ang[0] + 2 * Math.PI;
          if (nx - ang[i] > gap) {
            gap = nx - ang[i];
            at = i;
          }
        }
        if (gap < Math.PI - 1e-9) {
          p.polygon([[-R, -R], [R, -R], [R, R], [-R, R]], 'area', 'main');
        } else if (gap > 2 * Math.PI - 1e-9) {
          const a = nz[0];
          const r = Math.hypot(a[0], a[1]);
          p.seg(0, 0, (R * a[0]) / r, (R * a[1]) / r, 'curve accent', 'main');
        } else {
          const from = at + 1 < ang.length ? ang[at + 1] : ang[0] + 2 * Math.PI;
          const to = ang[at] + 2 * Math.PI;
          const pts = [[0, 0]];
          for (let k = 0; k <= 48; k++) {
            const t = from + ((to - from) * k) / 48;
            pts.push([R * Math.cos(t), R * Math.sin(t)]);
          }
          p.polygon(pts, 'area', 'main');
        }
      }
      const lam = represent(A, st.b);
      const xi = lam ? null : separator(A, st.b);
      if (xi) {
        p.seg(-R * xi[1], R * xi[0], R * xi[1], -R * xi[0], 'curve faint dash', 'main');
        p.arrow(0, 0, 1.6 * xi[0], 1.6 * xi[1], 'teal', 'main');
        p.text(1.6 * xi[0], 1.6 * xi[1], 'ξ', 'lbl', { dx: 8, dy: -8, layer: 'main' });
      }
      A.forEach((a, i) => {
        p.arrow(0, 0, a[0], a[1], 'accent', 'main');
        p.text(a[0], a[1], 'a' + SUB[i], 'lbl accent', { dx: a[0] >= 0 ? 12 : -12, dy: a[1] >= 0 ? -10 : 20, anchor: a[0] >= 0 ? 'start' : 'end', layer: 'main' });
      });
      p.arrow(0, 0, st.b[0], st.b[1], 'warm', 'main');
      p.text(st.b[0], st.b[1], 'b', 'lbl warm', { dx: st.b[0] >= 0 ? 12 : -12, dy: st.b[1] >= 0 ? -10 : 20, anchor: st.b[0] >= 0 ? 'start' : 'end', layer: 'main' });
      A.forEach((a, i) => {
        p.handle(a[0], a[1], (pt) => {
          st.a[i] = [snap(pt.x, -3, 3), snap(pt.y, -2.5, 2.5)];
          draw();
        });
      });
      p.handle(st.b[0], st.b[1], (pt) => {
        st.b = [snap(pt.x, -3, 3), snap(pt.y, -2.5, 2.5)];
        draw();
      }, 'warm');

      let msg;
      if (nz.length < A.length) msg = T.zero;
      if (lam) {
        ro.set('in', T.yes, 'accent');
        ro.set('rep', lam.map((l) => num(l)).join(U.sep()), 'accent');
        ro.set('xi', '—');
        ro.set('vals', '—');
        ro.set('bxi', '—');
        msg = (msg ? msg + ' ' : '') + T.kIn + (M.length < 3 ? T.kAll : '');
      } else {
        ro.set('in', T.no, 'warm');
        ro.set('rep', '—');
        ro.set('xi', xi ? U.pt(xi[0], xi[1], 2) : '—');
        ro.set('vals', xi ? A.map((a) => num(dot(a, xi))).join(U.sep()) : '—');
        ro.set('bxi', xi ? num(dot(st.b, xi)) : '—', 'warm');
        msg = (msg ? msg + ' ' : '') + T.kOut;
      }
      fig.note.className = 'fig-note' + (lam ? ' ok' : '');
      fig.note.textContent = msg;
    }
    draw();
    onResize(fig, () => W, draw);
  });
})();
