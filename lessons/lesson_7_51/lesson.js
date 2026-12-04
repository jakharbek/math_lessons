/* Урок 7.51 «Циклические группы» (Куликов, гл. 10, § 3):
 * рисунок 1 «Кратные элемента на окружности» — элементы Z_n по кругу, кратные k̄ до первого возвращения в 0̄,
 *   порядок O(k̄) = n/gcd(n, k) и признак образующего (теорема 3.1, следствие 3.4, пример 3);
 * рисунок 2 «Подгруппы циклической группы» — схема делителей n (подгруппа порядка d = ⟨(n/d)‾⟩) и элементы
 *   выбранной подгруппы на окружности (теорема 3.7, упражнения 2 и 3). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Кратные элемента $\\bar{k}$ в группе $\\mathfrak{Z}_n$ и его порядок',
      t2: 'Подгруппы циклической группы $\\mathfrak{Z}_n$: по одной на каждый делитель $n$',
      aria1: 'Элементы группы Z_n на окружности и кратные выбранного элемента до возвращения в нуль',
      aria2: 'Схема делителей n и элементы выбранной подгруппы на окружности',
      n: 'порядок группы $n$', k: 'элемент $\\bar{k}$', nSeg: '$n$', dSeg: 'порядок $d$',
      step: 'Шаг', all: 'Все кратные',
      ord: '$\\mathscr{O}(\\bar{k})$', gcd: '$\\gcd(n, k)$', mult: 'кратные', gen: 'образующий?',
      yes: 'да', no: 'нет',
      sd: 'порядок $d$', sg: 'образующие', se: 'элементы', sc: 'подгрупп в $\\mathfrak{Z}_n$',
      noteOrbit: (k, n, g, m) => 'Кратные $\\bar{' + k + '}$ возвращаются в $\\bar{0}$ впервые на шаге ' + m + ': $\\mathscr{O}(\\bar{' + k + '}) = ' + n + '/\\gcd(' + n + ', ' + k + ') = ' + n + '/' + g + ' = ' + m + '$. ' + (m === n ? 'Пройдены все точки — $\\bar{' + k + '}$ образующий элемент $\\mathfrak{Z}_{' + n + '}$.' : 'Пройдены точки: ' + m + ' из ' + n + ', поэтому $\\bar{' + k + '}$ не образующий; его кратные — подгруппа порядка ' + m + '.'),
      noteZero: 'Элемент $\\bar{0}$ — нейтральный: $1 \\cdot \\bar{0} = \\bar{0}$, его порядок $1$.',
      notePart: (j, m) => 'Показано кратных: ' + j + ' из ' + m + '. Нажимайте «Шаг».',
      noteSub: (d, n, s, divs) => 'Подгруппа порядка ' + d + ' — это $\\langle \\overline{' + s + '} \\rangle$, кратные $\\overline{' + s + '}$ ($' + s + ' = ' + n + '/' + d + '$). Её подгруппы — подгруппы порядков ' + divs + ' (делители ' + d + '), они выделены на схеме.',
      more: (c) => ' и ещё ' + c,
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Multiples of an element $\\bar{k}$ of the group $\\mathfrak{Z}_n$ and its order',
      t2: 'Subgroups of the cyclic group $\\mathfrak{Z}_n$: one for each divisor of $n$',
      aria1: 'Elements of the group Z_n on a circle and the multiples of the chosen element until the return to zero',
      aria2: 'Divisor diagram of n and the elements of the chosen subgroup on a circle',
      n: 'group order $n$', k: 'element $\\bar{k}$', nSeg: '$n$', dSeg: 'order $d$',
      step: 'Step', all: 'All multiples',
      ord: '$\\mathscr{O}(\\bar{k})$', gcd: '$\\gcd(n, k)$', mult: 'multiples', gen: 'generator?',
      yes: 'yes', no: 'no',
      sd: 'order $d$', sg: 'generators', se: 'elements', sc: 'subgroups of $\\mathfrak{Z}_n$',
      noteOrbit: (k, n, g, m) => 'The multiples of $\\bar{' + k + '}$ first return to $\\bar{0}$ at step ' + m + ': $\\mathscr{O}(\\bar{' + k + '}) = ' + n + '/\\gcd(' + n + ', ' + k + ') = ' + n + '/' + g + ' = ' + m + '$. ' + (m === n ? 'All points are visited — $\\bar{' + k + '}$ generates $\\mathfrak{Z}_{' + n + '}$.' : 'Visited points: ' + m + ' of ' + n + ', so $\\bar{' + k + '}$ is not a generator; its multiples form a subgroup of order ' + m + '.'),
      noteZero: 'The element $\\bar{0}$ is neutral: $1 \\cdot \\bar{0} = \\bar{0}$, its order is $1$.',
      notePart: (j, m) => 'Multiples shown: ' + j + ' of ' + m + '. Press “Step”.',
      noteSub: (d, n, s, divs) => 'The subgroup of order ' + d + ' is $\\langle \\overline{' + s + '} \\rangle$, the multiples of $\\overline{' + s + '}$ ($' + s + ' = ' + n + '/' + d + '$). Its subgroups have orders ' + divs + ' (the divisors of ' + d + '); they are highlighted in the diagram.',
      more: (c) => ' and ' + c + ' more',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: '$\\mathfrak{Z}_n$ gruppadagi $\\bar{k}$ elementning karralilari va tartibi',
      t2: '$\\mathfrak{Z}_n$ siklik gruppaning qism gruppalari: $n$ ning har bir bo‘luvchisiga bittadan',
      aria1: 'Z_n gruppa elementlari aylanada va tanlangan elementning nolga qaytguncha karralilari',
      aria2: 'n bo‘luvchilari sxemasi va tanlangan qism gruppa elementlari aylanada',
      n: 'gruppa tartibi $n$', k: '$\\bar{k}$ element', nSeg: '$n$', dSeg: '$d$ tartib',
      step: 'Qadam', all: 'Barcha karralilar',
      ord: '$\\mathscr{O}(\\bar{k})$', gcd: '$\\gcd(n, k)$', mult: 'karralilar', gen: 'yasovchimi?',
      yes: 'ha', no: 'yo‘q',
      sd: '$d$ tartib', sg: 'yasovchilar', se: 'elementlar', sc: '$\\mathfrak{Z}_n$ dagi qism gruppalar',
      noteOrbit: (k, n, g, m) => '$\\bar{' + k + '}$ ning karralilari $\\bar{0}$ ga birinchi marta ' + m + '-qadamda qaytadi: $\\mathscr{O}(\\bar{' + k + '}) = ' + n + '/\\gcd(' + n + ', ' + k + ') = ' + n + '/' + g + ' = ' + m + '$. ' + (m === n ? 'Barcha nuqtalar o‘tildi — $\\bar{' + k + '}$ element $\\mathfrak{Z}_{' + n + '}$ ni yasaydi.' : 'O‘tilgan nuqtalar: ' + n + ' tadan ' + m + ' ta, shuning uchun $\\bar{' + k + '}$ yasovchi emas; uning karralilari ' + m + '-tartibli qism gruppa.'),
      noteZero: '$\\bar{0}$ element neytral: $1 \\cdot \\bar{0} = \\bar{0}$, uning tartibi $1$.',
      notePart: (j, m) => 'Ko‘rsatilgan karralilar: ' + m + ' tadan ' + j + ' ta. «Qadam» tugmasini bosing.',
      noteSub: (d, n, s, divs) => d + '-tartibli qism gruppa — $\\langle \\overline{' + s + '} \\rangle$, $\\overline{' + s + '}$ ning karralilari ($' + s + ' = ' + n + '/' + d + '$). Uning qism gruppalari tartiblari ' + divs + ' (' + d + ' ning bo‘luvchilari), ular sxemada ajratilgan.',
      more: (c) => ' va yana ' + c + ' ta',
    },
  });

  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const divisors = (n) => {
    const out = [];
    for (let d = 1; d <= n; d++) if (n % d === 0) out.push(d);
    return out;
  };
  const omega = (n) => {
    let c = 0;
    for (let p = 2; n > 1; p++) while (n % p === 0) { n /= p; c++; }
    return c;
  };
  const ang = (j, n) => Math.PI / 2 - (2 * Math.PI * j) / n; // 0̄ сверху, по часовой стрелке
  const setNote = (el, str) => el.replaceChildren(F.rich(str));
  const listStr = (arr, lim) => {
    return arr.slice(0, lim).join(', ') + (arr.length > lim ? T.more(arr.length - lim) : '');
  };

  /** Окружность с n точками; centre (cx, cy), радиус r; on — множество выделенных индексов. */
  function ring(p, n, cx, cy, r, on, opt = {}) {
    const pts = [];
    for (let i = 0; i <= 160; i++) {
      const t = (2 * Math.PI * i) / 160;
      pts.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
    }
    p.path(pts, 'curve faint thin', 'main');
    const lr = r + (opt.lab || 0.16);
    const small = n > 16;
    for (let j = 0; j < n; j++) {
      const a = ang(j, n);
      const x = cx + r * Math.cos(a);
      const y = cy + r * Math.sin(a);
      p.dot(x, y, on.has(j) ? 'accent' : 'hollow', small ? 3.5 : 5);
      if (!small || j % 2 === 0 || on.has(j)) p.text(cx + lr * Math.cos(a), cy + lr * Math.sin(a), String(j), on.has(j) ? 'lbl accent' : 'lbl', { anchor: 'middle', dy: 5 });
    }
  }

  function makePlot(host, label) {
    const st = { p: null, w: 0 };
    st.build = (box) => {
      const W = U.clamp(Math.round(host.clientWidth || 720), 280, 720);
      const key = W + ':' + box.key;
      if (key === st.w && st.p) return false;
      st.w = key;
      host.replaceChildren();
      st.p = new MC.Plot(host, { width: W, height: Math.round(W * box.k(W)), x: box.x(W), y: box.y(W), equal: true, label, margin: { l: 8, r: 8, t: 8, b: 8 } });
      return true;
    };
    return st;
  }

  /* ------------------- Рисунок 1: кратные элемента ------------------- */
  MC.widget('cyclic-orbit', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    const st = { n: cfg.n || 12, k: cfg.k === undefined ? 4 : cfg.k, shown: null };
    const sK = F.slider({ label: T.k, min: 0, max: st.n - 1, step: 1, value: st.k, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      st.k = Math.round(v);
      st.shown = null;
      draw();
    } });
    const sN = F.slider({ label: T.n, min: 1, max: 24, step: 1, value: st.n, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      st.n = Math.round(v);
      sK.input.max = st.n - 1;
      if (st.k > st.n - 1) st.k = st.n - 1;
      sK.set(st.k);
      st.shown = null;
      draw();
    } });
    const bStep = F.button(null, T.step, () => {
      const m = st.n / gcd(st.n, st.k);
      st.shown = st.shown === null || st.shown >= m ? 1 : st.shown + 1;
      draw();
    });
    const bAll = F.button(null, T.all, () => {
      st.shown = null;
      draw();
    });
    fig.controls.append(sN.el, sK.el, MC.h('div', { class: 'ctl' }, bStep, bAll));
    const ro = F.readout(fig.readout, [
      { key: 'g', label: T.gcd },
      { key: 'o', label: T.ord },
      { key: 'm', label: T.mult },
      { key: 'gen', label: T.gen },
    ]);
    const P = makePlot(fig.plot, T.aria1);
    const box = { key: 'o', k: (W) => (W < 500 ? 0.92 : 0.6), x: () => [-1.4, 1.4], y: () => [-1.4, 1.4] };

    function draw() {
      P.build(box);
      const p = P.p;
      p.clear();
      const { n, k } = st;
      const g = gcd(n, k);
      const m = n / g; // порядок k̄
      const shown = st.shown === null ? m : st.shown;
      const mult = [];
      for (let j = 1; j <= m; j++) mult.push((j * k) % n);
      const on = new Set([0]);
      mult.slice(0, shown).forEach((x) => on.add(x));
      // ломаная 0 → k → 2k → …
      const path = [[Math.cos(ang(0, n)), Math.sin(ang(0, n))]];
      mult.slice(0, shown).forEach((x) => path.push([Math.cos(ang(x, n)), Math.sin(ang(x, n))]));
      ring(p, n, 0, 0, 1, on);
      if (k !== 0 && n > 1) {
        p.path(path, 'curve accent', 'main');
        const a = path[path.length - 2];
        const b = path[path.length - 1];
        p.arrow(a[0] + (b[0] - a[0]) * 0.55, a[1] + (b[1] - a[1]) * 0.55, a[0] + (b[0] - a[0]) * 0.62, a[1] + (b[1] - a[1]) * 0.62, 'accent', 'front', 10);
      }
      const last = shown >= 1 ? mult[shown - 1] : 0;
      p.dot(Math.cos(ang(last, n)), Math.sin(ang(last, n)), 'accent', 7.5);
      ro.set('g', String(g));
      ro.set('o', String(m));
      ro.set('m', listStr(mult.slice(0, shown), 12));
      ro.set('gen', m === n ? T.yes : T.no);
      if (k === 0) setNote(fig.note, T.noteZero);
      else if (shown < m) setNote(fig.note, T.notePart(shown, m));
      else setNote(fig.note, T.noteOrbit(k, n, g, m));
    }
    draw();
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(draw, 120);
    });
  });

  /* ------------------- Рисунок 2: подгруппы Z_n ------------------- */
  MC.widget('cyclic-subgroups', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    const NS = [6, 12, 15, 24, 30, 36];
    const st = { n: cfg.n || 12, d: cfg.d || 4 };
    const dBox = MC.h('div', { class: 'ctl' });
    let sD = null;
    const buildD = () => {
      sD = F.seg(divisors(st.n).map((d) => ({ value: d, label: String(d) })), st.d, (v) => {
        st.d = v;
        draw();
      }, T.dSeg);
      dBox.replaceChildren(MC.h('span', null, F.rich(T.dSeg)), sD.el);
    };
    const sN = F.seg(NS.map((n) => ({ value: n, label: String(n) })), st.n, (v) => {
      st.n = v;
      st.d = Math.round(v / (v % 2 === 0 ? 2 : 3));
      buildD();
      draw();
    }, T.nSeg);
    buildD();
    fig.controls.append(MC.h('div', { class: 'ctl' }, MC.h('span', null, F.rich(T.nSeg)), sN.el), dBox);
    const ro = F.readout(fig.readout, [
      { key: 'd', label: T.sd },
      { key: 'g', label: T.sg },
      { key: 'e', label: T.se },
      { key: 'c', label: T.sc },
    ]);
    const P = makePlot(fig.plot, T.aria2);
    const narrow = (W) => W < 500;
    const box = {
      key: 's',
      k: (W) => (narrow(W) ? 1.75 : 0.56),
      x: (W) => (narrow(W) ? [-0.1, 1.1] : [-0.08, 2.12]),
      y: (W) => (narrow(W) ? [-0.1, 2.0] : [-0.1, 1.1]),
    };

    function draw() {
      P.build(box);
      const p = P.p;
      p.clear();
      const { n, d } = st;
      const W = U.clamp(Math.round(fig.plot.clientWidth || 720), 280, 720);
      const nar = narrow(W);
      // схема делителей
      const D = divisors(n);
      const L = Math.max(1, omega(n));
      const levels = {};
      D.forEach((x) => (levels[omega(x)] = levels[omega(x)] || []).push(x));
      const pos = {};
      const y0 = nar ? 1.0 : 0.02;
      const h = nar ? 0.86 : 0.98;
      Object.keys(levels).forEach((l) => {
        const row = levels[l];
        row.forEach((x, i) => {
          pos[x] = [0.08 + (0.84 * (i + 0.5)) / row.length, y0 + (h * l) / L];
        });
      });
      const sub = new Set(divisors(d));
      D.forEach((a) => D.forEach((b) => {
        if (b > a && b % a === 0 && omega(b) === omega(a) + 1) {
          const inside = sub.has(a) && sub.has(b);
          p.seg(pos[a][0], pos[a][1], pos[b][0], pos[b][1], inside ? 'curve accent thin' : 'curve faint thin', 'main');
        }
      }));
      D.forEach((x) => {
        p.dot(pos[x][0], pos[x][1], x === d ? 'accent' : sub.has(x) ? 'accent small' : 'hollow', x === d ? 8 : 5.5);
        p.text(pos[x][0], pos[x][1], String(x), sub.has(x) ? 'lbl accent' : 'lbl', { anchor: 'end', dx: -11, dy: 5 });
      });
      // окружность с элементами подгруппы
      const s = n / d;
      const el = [];
      for (let j = 0; j < d; j++) el.push(j * s);
      const on = new Set(el);
      const c = nar ? [0.5, 0.42] : [1.62, 0.5];
      const r = nar ? 0.36 : 0.37;
      ring(p, n, c[0], c[1], r, on, { lab: 0.075 });
      if (d >= 3) p.polygon(el.map((x) => [c[0] + r * Math.cos(ang(x, n)), c[1] + r * Math.sin(ang(x, n))]), 'poly', 'main');
      else if (d === 2) p.seg(c[0] + r * Math.cos(ang(0, n)), c[1] + r * Math.sin(ang(0, n)), c[0] + r * Math.cos(ang(s, n)), c[1] + r * Math.sin(ang(s, n)), 'curve accent', 'main');
      const gens = [];
      for (let j = 0; j < d; j++) if (gcd(j, d) === 1) gens.push(j * s);
      ro.set('d', String(d));
      ro.set('g', listStr(gens, 6));
      ro.set('e', listStr(el, 8));
      ro.set('c', String(D.length));
      setNote(fig.note, T.noteSub(d, n, s, divisors(d).join(', ')));
    }
    draw();
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(draw, 120);
    });
  });
})();
