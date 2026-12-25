/* Урок 7.75 «Алгебраическая замкнутость поля комплексных чисел» (Куликов, гл. 16, § 1):
 * рисунок 1 «Рост модуля полинома» — линии уровня |f(z)| на плоскости z = x + iy, круг радиуса
 *   r = max{1, 2nb, (2M/|a_n|)^{1/n}} из доказательства теоремы 1.1 и наименьший радиус, вне которого |f| ≥ M;
 * рисунок 2 «Шаг леммы Даламбера» — перетаскиваемая точка a, направление d (d^m = −c₀/c_m), отрезок
 *   a + λd при 0 < λ < min{1, 1/B}, где |f| < |f(a)|; кнопки «Шаг» и «Заново» — спуск к корню. */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Рост модуля полинома: круг из теоремы 1.1',
      t2: 'Шаг леммы Даламбера: спуск по $|f|$',
      aria1: 'Линии уровня модуля полинома на комплексной плоскости, две окружности и корни',
      aria2: 'Линии уровня модуля полинома, точка a, направление d и отрезок спуска',
      poly: 'полином $f$', M: 'уровень $M$',
      b: '$b$', rK: '$r$ Куликова', rT: 'наименьший $r$', minR: '$\\min |f|$ на $|z| = r$',
      fa: '$|f(a)|$', m: '$m$', d: '$d$', B: '$B$', lam: 'граница $\\lambda$', fc: '$|f|$ в лучшей точке',
      step: 'Шаг', reset: 'Заново',
      n1: (M, rk, rt, mn) => 'При $M = ' + M + '$: синяя окружность $|z| = ' + rk + '$ — радиус из доказательства; на ней и вне её $|f(z)| \\geqslant M$ (наименьшее значение на окружности $' + mn + '$). Оранжевая окружность $|z| = ' + rt + '$ — наименьший такой радиус: оценка книги грубее, но для доказательства нужна лишь её верность.',
      n2: (fa, fc, k) => 'Шаг ' + k + ': из $a$ вдоль $d$ модуль уменьшается с $' + fa + '$ до $' + fc + '$ — по лемме Даламбера при $f(a) \\neq 0$ спуститься можно всегда.',
      n2start: (fa) => '$|f(a)| = ' + fa + ' \\neq 0$: жирный отрезок — точки $a + \\lambda d$, где по лемме $|f| < |f(a)|$. Нажмите «Шаг» или перетащите $a$.',
      n2root: (k) => '$|f(a)| \\approx 0$ (шагов: ' + k + '): точка $a$ — корень. Лемма больше не применима: $f(a) = 0$.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Growth of the modulus of a polynomial: the disc from Theorem 1.1',
      t2: 'A step of d’Alembert’s lemma: descent along $|f|$',
      aria1: 'Level curves of the modulus of a polynomial in the complex plane, two circles and the roots',
      aria2: 'Level curves of the modulus of a polynomial, the point a, the direction d and the descent segment',
      poly: 'polynomial $f$', M: 'level $M$',
      b: '$b$', rK: 'Kulikov’s $r$', rT: 'smallest $r$', minR: '$\\min |f|$ on $|z| = r$',
      fa: '$|f(a)|$', m: '$m$', d: '$d$', B: '$B$', lam: 'bound for $\\lambda$', fc: '$|f|$ at the best point',
      step: 'Step', reset: 'Reset',
      n1: (M, rk, rt, mn) => 'For $M = ' + M + '$: the blue circle $|z| = ' + rk + '$ is the radius from the proof; on it and outside it $|f(z)| \\geqslant M$ (the least value on the circle is $' + mn + '$). The orange circle $|z| = ' + rt + '$ is the smallest such radius: the book’s bound is cruder, but the proof only needs it to be valid.',
      n2: (fa, fc, k) => 'Step ' + k + ': from $a$ along $d$ the modulus drops from $' + fa + '$ to $' + fc + '$ — by d’Alembert’s lemma one can always descend while $f(a) \\neq 0$.',
      n2start: (fa) => '$|f(a)| = ' + fa + ' \\neq 0$: the bold segment consists of the points $a + \\lambda d$ where $|f| < |f(a)|$ by the lemma. Press “Step” or drag $a$.',
      n2root: (k) => '$|f(a)| \\approx 0$ (steps: ' + k + '): the point $a$ is a root. The lemma no longer applies: $f(a) = 0$.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Polinom modulining o‘sishi: 1.1-teoremadagi doira',
      t2: 'D’Alamber lemmasining qadami: $|f|$ bo‘yicha tushish',
      aria1: 'Kompleks tekislikda polinom moduli sath chiziqlari, ikki aylana va ildizlar',
      aria2: 'Polinom moduli sath chiziqlari, a nuqta, d yo‘nalish va tushish kesmasi',
      poly: '$f$ polinom', M: '$M$ sath',
      b: '$b$', rK: 'Kulikov $r$ i', rT: 'eng kichik $r$', minR: '$|z| = r$ da $\\min |f|$',
      fa: '$|f(a)|$', m: '$m$', d: '$d$', B: '$B$', lam: '$\\lambda$ chegarasi', fc: 'eng yaxshi nuqtada $|f|$',
      step: 'Qadam', reset: 'Qaytadan',
      n1: (M, rk, rt, mn) => '$M = ' + M + '$ da: ko‘k aylana $|z| = ' + rk + '$ — isbotdagi radius; unda va undan tashqarida $|f(z)| \\geqslant M$ (aylanadagi eng kichik qiymat $' + mn + '$). To‘q sariq aylana $|z| = ' + rt + '$ — shunday radiuslarning eng kichigi: kitob bahosi qo‘polroq, lekin isbot uchun uning to‘g‘riligi yetarli.',
      n2: (fa, fc, k) => k + '-qadam: $a$ dan $d$ bo‘ylab modul $' + fa + '$ dan $' + fc + '$ gacha kamayadi — D’Alamber lemmasiga ko‘ra $f(a) \\neq 0$ bo‘lsa, doim tushish mumkin.',
      n2start: (fa) => '$|f(a)| = ' + fa + ' \\neq 0$: qalin kesma — lemmaga ko‘ra $|f| < |f(a)|$ bo‘lgan $a + \\lambda d$ nuqtalar. «Qadam» tugmasini bosing yoki $a$ ni suring.',
      n2root: (k) => '$|f(a)| \\approx 0$ (qadamlar: ' + k + '): $a$ nuqta — ildiz. Lemma endi qo‘llanmaydi: $f(a) = 0$.',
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

  /* ---------- комплексная арифметика: число — [re, im] ---------- */
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const div = (a, b) => {
    const q = b[0] * b[0] + b[1] * b[1];
    return [(a[0] * b[0] + a[1] * b[1]) / q, (a[1] * b[0] - a[0] * b[1]) / q];
  };
  const abs = (a) => Math.hypot(a[0], a[1]);
  /** Значение полинома (коэффициенты по возрастающим степеням) — схема Горнера. */
  function ev(co, z) {
    let s = [0, 0];
    for (let k = co.length - 1; k >= 0; k--) s = add(mul(s, z), co[k]);
    return s;
  }
  /** Коэффициенты разложения по степеням (x − a): c_k = Σ_j a_j C(j, k) a^{j−k}. */
  function taylor(co, a) {
    let c = co.map((v) => v.slice());
    const n = c.length - 1;
    const out = [];
    for (let k = 0; k <= n; k++) {
      // деление на (x − a) схемой Горнера: остаток — очередной коэффициент
      let r = [0, 0];
      const q = [];
      for (let j = c.length - 1; j >= 0; j--) {
        r = add(mul(r, a), c[j]);
        q.unshift(r);
      }
      out.push(q[0]);
      c = q.slice(1);
    }
    return out;
  }
  /** Главное значение корня m-й степени. */
  function root(w, m) {
    const rho = Math.pow(abs(w), 1 / m);
    const phi = Math.atan2(w[1], w[0]) / m;
    return [rho * Math.cos(phi), rho * Math.sin(phi)];
  }
  /** Комплексное число в TeX/табло: «1,2 − 0,5i». */
  function cfmt(z, tex) {
    const re = Math.abs(z[0]) < 5e-4 ? 0 : z[0];
    const im = Math.abs(z[1]) < 5e-4 ? 0 : z[1];
    const f = (v) => {
      const s = U.fmt(v, 3);
      return tex ? s.replace('−', '-').replace(',', '{,}') : s;
    };
    const minus = tex ? ' - ' : ' − ';
    if (im === 0) return f(re);
    const ai = Math.abs(im) === 1 ? '' : f(Math.abs(im));
    const ip = ai + 'i';
    if (re === 0) return (im < 0 ? (tex ? '-' : '−') : '') + ip;
    return f(re) + (im < 0 ? minus : ' + ') + ip;
  }
  const tnum = (v, d = 3) => U.fmt(v, d).replace('−', '-').replace(',', '{,}');

  // Полиномы по возрастающим степеням; корни проверены sympy.
  const POLYS = [
    { co: [[2, 0], [-2, 0], [0, 0], [1, 0]], label: '$z^3 - 2z + 2$', a0: [-0.3, 1.7] },
    { co: [[1, 0], [0, 0], [1, 0]], label: '$z^2 + 1$', a0: [1.6, -1.1] },
    { co: [[1, 1], [1, 0], [1, 0]], label: '$z^2 + z + 1 + i$', a0: [1.2, 1.2] },
    { co: [[-1, 0], [-1, 0], [0, 0], [1, 0], [1, 0]], label: '$z^4 + z^3 - z - 1$', a0: [0.2, 1.5] },
  ];
  /** Корни — численно (Дюран — Кернер), для отметок на рисунке. */
  function roots(co) {
    const n = co.length - 1;
    const lead = co[n];
    const mon = co.map((c) => div(c, lead));
    let z = Array.from({ length: n }, (_, k) => {
      const t = (2 * Math.PI * k) / n + 0.4;
      return [0.9 * Math.cos(t), 0.9 * Math.sin(t)];
    });
    for (let it = 0; it < 500; it++) {
      z = z.map((zi, i) => {
        let den = [1, 0];
        z.forEach((zj, j) => {
          if (j !== i) den = mul(den, [zi[0] - zj[0], zi[1] - zj[1]]);
        });
        const d = div(ev(mon, zi), den);
        return [zi[0] - d[0], zi[1] - d[1]];
      });
    }
    return z;
  }
  const circle = (r) => Array.from({ length: 241 }, (_, k) => [r * Math.cos((2 * Math.PI * k) / 240), r * Math.sin((2 * Math.PI * k) / 240)]);
  const levels = (top) => {
    const out = [];
    for (let v = 0.125; v <= top; v *= 2) out.push(v);
    return out;
  };

  /* ------------------- Рисунок 1: рост модуля ------------------- */
  MC.widget('modulus', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let pi = cfg.poly || 0;
    let M = 10;
    const seg = F.seg(POLYS.map((P, i) => ({ value: i, label: P.label })), pi, (v) => {
      pi = v;
      draw();
    }, T.poly);
    const sl = F.slider({ label: T.M, min: 1, max: 40, step: 1, value: M, fmt: (v) => U.fmt(v, 0), oninput: (v) => {
      M = v;
      draw();
    } });
    fig.controls.append(seg.el, sl.el);
    const ro = F.readout(fig.readout, [
      { key: 'b', label: T.b },
      { key: 'rk', label: T.rK },
      { key: 'rt', label: T.rT },
      { key: 'mn', label: T.minR },
    ]);

    function draw() {
      const P = POLYS[pi];
      const co = P.co;
      const n = co.length - 1;
      const an = abs(co[n]);
      const b = Math.max(...co.slice(0, n).map((c) => abs(c) / an));
      const rk = Math.max(1, 2 * n * b, Math.pow((2 * M) / an, 1 / n));
      // наименьший радиус: по лучам — последняя точка, где |f| < M (поиск до rk, где заведомо |f| ≥ M)
      let rt = 0;
      for (let k = 0; k < 360; k++) {
        const t = (2 * Math.PI * k) / 360;
        const c = Math.cos(t);
        const s = Math.sin(t);
        for (let j = 800; j >= 0; j--) {
          const rr = (rk * j) / 800;
          if (abs(ev(co, [rr * c, rr * s])) < M) {
            rt = Math.max(rt, (rk * (j + 1)) / 800);
            break;
          }
        }
      }
      let mn = Infinity;
      for (let k = 0; k < 720; k++) {
        const t = (2 * Math.PI * k) / 720;
        mn = Math.min(mn, abs(ev(co, [rk * Math.cos(t), rk * Math.sin(t)])));
      }
      const W = width(fig);
      const R = 1.12 * rk;
      fig.plot.replaceChildren();
      const p = new MC.Plot(fig.plot, { width: W, height: Math.round(Math.min(W * 0.8, 460)), x: [-R, R], y: [-R, R], equal: true, label: T.aria1 });
      p.axes({ xLabel: 'x', yLabel: 'y' });
      const fa = (x, y) => abs(ev(co, [x, y]));
      const top = Math.pow(1.2 * R, n) * an * 2;
      p.contours(fa, levels(top), { nx: W < 460 ? 110 : 160 });
      p.contours(fa, [M], { nx: W < 460 ? 110 : 160, major: () => true });
      p.path(circle(rk), 'curve accent');
      p.path(circle(rt), 'curve warm dash');
      for (const z of roots(co)) p.dot(z[0], z[1], '', 4.5);
      ro.set('b', U.fmt(b, 3));
      ro.set('rk', U.fmt(rk, 3), 'accent');
      ro.set('rt', U.fmt(rt, 2));
      ro.set('mn', U.fmt(mn, 3));
      setNote(fig.note, T.n1(tnum(M, 0), tnum(rk), tnum(rt, 2), tnum(mn)));
    }
    draw();
    onResize(draw);
  });

  /* ------------------- Рисунок 2: шаг леммы Даламбера ------------------- */
  MC.widget('dalembert', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let pi = cfg.poly || 0;
    let a = POLYS[pi].a0.slice();
    let k = 0;
    let lastF = null;
    const seg = F.seg(POLYS.map((P, i) => ({ value: i, label: P.label })), pi, (v) => {
      pi = v;
      a = POLYS[pi].a0.slice();
      k = 0;
      lastF = null;
      built = 0;
      draw();
    }, T.poly);
    const bStep = F.button(null, T.step, () => {
      const s = analyse();
      if (!s.best) return;
      lastF = s.fa;
      a = s.best;
      k++;
      draw();
    });
    const bReset = F.button(null, T.reset, () => {
      a = POLYS[pi].a0.slice();
      k = 0;
      lastF = null;
      draw();
    });
    fig.controls.append(seg.el, bStep, bReset);
    const ro = F.readout(fig.readout, [
      { key: 'fa', label: T.fa },
      { key: 'm', label: T.m },
      { key: 'd', label: T.d },
      { key: 'B', label: T.B },
      { key: 'l', label: T.lam },
      { key: 'fc', label: T.fc },
    ]);
    fig.readout.querySelectorAll('b').forEach((b) => {
      b.style.whiteSpace = 'normal';
      b.style.overflow = 'visible';
    });

    /** Величины из доказательства леммы 1.6 в точке a. */
    function analyse() {
      const co = POLYS[pi].co;
      const n = co.length - 1;
      const c = taylor(co, a);
      const fa = abs(c[0]);
      if (fa < 1e-9) return { fa, root: true };
      let m = 1;
      while (m < n && abs(c[m]) < 1e-12) m++;
      const w = div([-c[0][0], -c[0][1]], c[m]);
      const d = root(w, m);
      let B = 0;
      if (m < n) {
        let s = 0;
        let dp = [1, 0];
        for (let j = 1; j <= n; j++) {
          dp = mul(dp, d);
          if (j > m) s += abs(mul(c[j], dp));
        }
        B = s / fa;
      }
      const lmax = B > 0 ? Math.min(1, 1 / B) : 1;
      let best = null;
      let bf = fa;
      for (let i = 1; i < 400; i++) {
        const l = (lmax * i) / 400;
        const z = [a[0] + l * d[0], a[1] + l * d[1]];
        const v = abs(ev(co, z));
        if (v < bf) {
          bf = v;
          best = z;
        }
      }
      return { fa, m, d, B, lmax, best, bf };
    }

    let plot = null;
    let handle = null;
    let built = 0;
    function build() {
      const W = width(fig);
      if (W === built && plot) return;
      built = W;
      fig.plot.replaceChildren();
      plot = new MC.Plot(fig.plot, { width: W, height: Math.round(Math.min(W * 0.8, 460)), x: [-2.6, 2.6], y: [-2.2, 2.2], equal: true, label: T.aria2 });
      plot.axes({ xLabel: 'x', yLabel: 'y' });
      handle = plot.handle(a[0], a[1], (pt) => {
        a = [U.clamp(pt.x, plot.xd[0], plot.xd[1]), U.clamp(pt.y, plot.yd[0], plot.yd[1])];
        k = 0;
        lastF = null;
        draw();
      });
    }

    function draw() {
      build();
      const co = POLYS[pi].co;
      const W = width(fig);
      const small = W < 460;
      plot.clear('main');
      const fa2 = (x, y) => abs(ev(co, [x, y]));
      plot.contours(fa2, levels(200), { nx: small ? 110 : 160, layer: 'main' });
      for (const z of roots(co)) plot.dot(z[0], z[1], '', small ? 3.5 : 4.5, 'main');
      handle.place(a[0], a[1]);
      const s = analyse();
      ro.set('fa', s.root ? '≈ 0' : U.fmt(s.fa, 4), 'accent');
      if (s.root) {
        ['m', 'd', 'B', 'l', 'fc'].forEach((key) => ro.set(key, '—'));
        setNote(fig.note, T.n2root(k));
        bStep.disabled = true;
        return;
      }
      bStep.disabled = false;
      const end = [a[0] + s.lmax * s.d[0], a[1] + s.lmax * s.d[1]];
      plot.seg(a[0], a[1], end[0], end[1], 'curve accent', 'main').style.strokeWidth = '5';
      plot.arrow(a[0], a[1], a[0] + s.d[0], a[1] + s.d[1], 'warm ghost-arrow', 'main');
      if (s.best) plot.dot(s.best[0], s.best[1], 'hollow', small ? 4 : 5, 'main');
      plot.text(a[0] + s.d[0], a[1] + s.d[1], 'd', 'lbl warm', { dx: 6, dy: -6, layer: 'main' });
      ro.set('m', String(s.m));
      ro.set('d', cfmt(s.d, false));
      ro.set('B', U.fmt(s.B, 3));
      ro.set('l', s.B > 0 ? 'λ < ' + U.fmt(s.lmax, 3) : 'λ < 1');
      ro.set('fc', U.fmt(s.bf, 4));
      if (k > 0 && lastF !== null) setNote(fig.note, T.n2(tnum(lastF, 4), tnum(s.fa, 4), k));
      else setNote(fig.note, T.n2start(tnum(s.fa, 4)));
    }
    draw();
    onResize(() => {
      built = 0;
      draw();
    });
  });
})();
