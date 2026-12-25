/* Урок 7.60 «Приведенная система вычетов» (Куликов, гл. 12, § 3):
 * рисунок 1 «Приведенная система вычетов» — клетки 1…m, взаимно простые с m подсвечены (их φ(m));
 *   при (a, m) = 1 под каждым синим b подписано ab mod m — снова все синие числа (предложение 3.4);
 * рисунок 2 «Степени a по модулю m» — остатки 0…m−1 на окружности, стрелки a^k → a^{k+1} (кнопки «Шаг», «Заново»);
 *   при (a, m) = 1 путь возвращается в 1 через ord(a) шагов, ord(a) | φ(m) (теорема Эйлера). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Приведенная система вычетов среди чисел $1, \\ldots, m$',
      t2: 'Степени $a^k$ по модулю $m$ на окружности остатков',
      aria1: 'Клетки с числами от 1 до m; числа, взаимно простые с m, выделены',
      aria2: 'Остатки по модулю m на окружности и стрелки между последовательными степенями числа a',
      mod: 'модуль $m$', mul: 'множитель $a$', base: 'основание $a$',
      step: 'Шаг', reset: 'Заново',
      phi: '$\\varphi(m)$', formula: '$m\\prod(1 - 1/p)$', sum: 'сумма / $\\frac{1}{2}m\\varphi(m)$',
      k: 'шаг $k$', val: '$a^k \\bmod m$', ord: 'порядок $d$',
      gridNote: (m, a, g, list) => (g === 1
        ? 'Синие числа — приведенная система вычетов по модулю $' + m + '$. Оранжевые подписи $' + a + 'b \\bmod ' + m + '$: ' + list + ' — те же числа в другом порядке (предложение 3.4).'
        : '$(' + a + ', ' + m + ') = ' + g + ' \\neq 1$: умножение на $' + a + '$ не переставляет приведенную систему, подписи не показаны. Выберите $a$, взаимно простое с $' + m + '$.'),
      cycStart: (a, m) => 'Начало: $a^0 = 1$. Нажмите «Шаг», чтобы умножить на $a = ' + a + '$ по модулю $' + m + '$.',
      cycGo: (a, m, k, v) => '$' + a + '^{' + k + '} \\equiv ' + v + '\\,(\\mathrm{mod}\\,' + m + ')$.',
      cycDone: (a, m, d, f) => 'Вернулись в $1$: $' + a + '^{' + d + '} \\equiv 1\\,(\\mathrm{mod}\\,' + m + ')$. Порядок $d = ' + d + '$ делит $\\varphi(' + m + ') = ' + f + '$, поэтому и $' + a + '^{' + f + '} \\equiv 1$ — теорема Эйлера.',
      cycLoop: (a, m, g, k) => '$(' + a + ', ' + m + ') = ' + g + ' &gt; 1$: степени зациклились (с шага $' + k + '$ значения повторяются), но в $1$ путь не вернётся — каждая степень $a^k$, $k \\geqslant 1$, делится на ' + g + '.',
      none: '—',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'The reduced residue system among $1, \\ldots, m$',
      t2: 'Powers $a^k$ modulo $m$ on the circle of residues',
      aria1: 'Cells with the numbers 1 to m; the numbers coprime to m are highlighted',
      aria2: 'Residues modulo m on a circle with arrows between consecutive powers of a',
      mod: 'modulus $m$', mul: 'multiplier $a$', base: 'base $a$',
      step: 'Step', reset: 'Reset',
      phi: '$\\varphi(m)$', formula: '$m\\prod(1 - 1/p)$', sum: 'sum / $\\frac{1}{2}m\\varphi(m)$',
      k: 'step $k$', val: '$a^k \\bmod m$', ord: 'order $d$',
      gridNote: (m, a, g, list) => (g === 1
        ? 'The blue numbers form the reduced residue system modulo $' + m + '$. Orange labels $' + a + 'b \\bmod ' + m + '$: ' + list + ', the same numbers in another order (Proposition 3.4).'
        : '$(' + a + ', ' + m + ') = ' + g + ' \\neq 1$: multiplying by $' + a + '$ does not permute the reduced system, so no labels are shown. Choose $a$ coprime to $' + m + '$.'),
      cycStart: (a, m) => 'Start: $a^0 = 1$. Press “Step” to multiply by $a = ' + a + '$ modulo $' + m + '$.',
      cycGo: (a, m, k, v) => '$' + a + '^{' + k + '} \\equiv ' + v + '\\pmod{' + m + '}$.',
      cycDone: (a, m, d, f) => 'Back at $1$: $' + a + '^{' + d + '} \\equiv 1\\pmod{' + m + '}$. The order $d = ' + d + '$ divides $\\varphi(' + m + ') = ' + f + '$, hence $' + a + '^{' + f + '} \\equiv 1$ too: Euler’s theorem.',
      cycLoop: (a, m, g, k) => '$(' + a + ', ' + m + ') = ' + g + ' &gt; 1$: the powers have entered a cycle (values repeat from step $' + k + '$), but the path never returns to $1$: every power $a^k$, $k \\geq 1$, is divisible by ' + g + '.',
      none: '—',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: '$1, \\ldots, m$ sonlari orasida chegirmalarning keltirilgan sistemasi',
      t2: '$m$ modul bo‘yicha $a^k$ darajalar qoldiqlar aylanasida',
      aria1: '1 dan m gacha sonli kataklar; m bilan o‘zaro tub sonlar ajratilgan',
      aria2: 'Aylanadagi m modul bo‘yicha qoldiqlar va a ning ketma-ket darajalari orasidagi strelkalar',
      mod: '$m$ modul', mul: '$a$ ko‘paytuvchi', base: '$a$ asos',
      step: 'Qadam', reset: 'Qaytadan',
      phi: '$\\varphi(m)$', formula: '$m\\prod(1 - 1/p)$', sum: 'yig‘indi / $\\frac{1}{2}m\\varphi(m)$',
      k: '$k$-qadam', val: '$a^k \\bmod m$', ord: '$d$ tartib',
      gridNote: (m, a, g, list) => (g === 1
        ? 'Ko‘k sonlar — $' + m + '$ modul bo‘yicha chegirmalarning keltirilgan sistemasi. To‘q sariq yozuvlar $' + a + 'b \\bmod ' + m + '$: ' + list + ' — o‘sha sonlar boshqa tartibda (3.4-tasdiq).'
        : '$(' + a + ', ' + m + ') = ' + g + ' \\neq 1$: $' + a + '$ ga ko‘paytirish keltirilgan sistemaning o‘rinlarini almashtirmaydi, yozuvlar ko‘rsatilmaydi. $' + m + '$ bilan o‘zaro tub $a$ ni tanlang.'),
      cycStart: (a, m) => 'Boshlanishi: $a^0 = 1$. «Qadam» tugmasini bosing: natija $' + m + '$ modul bo‘yicha $a = ' + a + '$ ga ko‘paytiriladi.',
      cycGo: (a, m, k, v) => '$' + a + '^{' + k + '} \\equiv ' + v + '\\,(\\mathrm{mod}\\,' + m + ')$.',
      cycDone: (a, m, d, f) => '$1$ ga qaytdik: $' + a + '^{' + d + '} \\equiv 1\\,(\\mathrm{mod}\\,' + m + ')$. $d = ' + d + '$ tartib $\\varphi(' + m + ') = ' + f + '$ ni bo‘ladi, shuning uchun $' + a + '^{' + f + '} \\equiv 1$ ham — Eyler teoremasi.',
      cycLoop: (a, m, g, k) => '$(' + a + ', ' + m + ') = ' + g + ' &gt; 1$: darajalar siklga tushdi ($' + k + '$-qadamdan qiymatlar takrorlanadi), lekin yo‘l $1$ ga qaytmaydi — har bir $a^k$, $k \\geqslant 1$, darajasi ' + g + ' ga bo‘linadi.',
      none: '—',
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str.replace(/&gt;/g, '>')));
  const gcd = (a, b) => {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) [a, b] = [b, a % b];
    return a;
  };
  const primes = (n) => {
    const out = [];
    for (let p = 2; p * p <= n; p++) {
      if (n % p === 0) {
        out.push(p);
        while (n % p === 0) n /= p;
      }
    }
    if (n > 1) out.push(n);
    return out;
  };
  const phi = (n) => primes(n).reduce((r, p) => (r / p) * (p - 1), n);
  function onResize(fn) {
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(fn, 120);
    });
  }

  /* ------------------- Рисунок 1: приведенная система вычетов ------------------- */
  MC.widget('reduced-grid', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let m = cfg.m || 12;
    let a = cfg.a || 5;
    const sA = F.slider({ label: T.mul, min: 1, max: m - 1, step: 1, value: a, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      a = Math.round(v);
      draw();
    } });
    const sM = F.slider({ label: T.mod, min: 2, max: 40, step: 1, value: m, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      m = Math.round(v);
      sA.input.max = String(m - 1);
      if (a > m - 1) a = m - 1;
      sA.set(a);
      draw();
    } });
    fig.controls.append(sM.el, sA.el);
    const ro = F.readout(fig.readout, [
      { key: 'phi', label: T.phi },
      { key: 'f', label: T.formula },
      { key: 's', label: T.sum },
    ]);

    let plot = null;
    let key = '';
    function build(cols, rows) {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 720), 280, 720);
      const k = W + ':' + cols + ':' + rows;
      if (k === key && plot) return plot;
      key = k;
      fig.plot.replaceChildren();
      const cell = (W - 16) / cols;
      const H = Math.round(cell * rows + 16);
      plot = new MC.Plot(fig.plot, { width: W, height: H, x: [0, cols], y: [0, rows], label: T.aria1, margin: { l: 8, r: 8, t: 8, b: 8 } });
      plot.cellPx = cell;
      return plot;
    }

    function draw() {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 720), 280, 720);
      const cols = Math.min(m, W < 480 ? 6 : 10);
      const rows = Math.ceil(m / cols);
      const p = build(cols, rows);
      p.clear();
      const g = gcd(a, m);
      const big = p.cellPx >= 52;
      let sum = 0;
      const images = [];
      for (let b = 1; b <= m; b++) {
        const i = b - 1;
        const cx = i % cols;
        const cy = rows - 1 - Math.floor(i / cols);
        const pad = 0.06;
        const sq = [[cx + pad, cy + pad], [cx + 1 - pad, cy + pad], [cx + 1 - pad, cy + 1 - pad], [cx + pad, cy + 1 - pad]];
        const co = gcd(b, m) === 1;
        p.polygon(sq, co ? 'poly' : 'poly faint');
        const showImg = co && g === 1;
        p.text(cx + 0.5, cy + (showImg ? 0.58 : 0.5), String(b), 'lbl ' + (co ? 'accent' : ''), { anchor: 'middle', dy: 5 });
        if (co) {
          sum += b;
          if (g === 1) {
            const img = (a * b) % m;
            images.push(img);
            p.text(cx + 0.5, cy + 0.22, (big ? '→ ' : '') + img, 'lbl warm', { anchor: 'middle', dy: 4 });
          }
        }
      }
      const f = phi(m);
      ro.set('phi', String(f));
      const ps = primes(m);
      ro.set('f', 'p: ' + ps.join(', ') + ' → ' + f);
      ro.set('s', sum + ' / ' + U.fmt((m * f) / 2, 1));
      setNote(fig.note, T.gridNote(m, a, g, images.join(', ')));
    }
    draw();
    onResize(draw);
  });

  /* ------------------- Рисунок 2: степени a по модулю m ------------------- */
  MC.widget('power-cycle', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let m = cfg.m || 10;
    let a = cfg.a || 3;
    let shown = 0;
    const sA = F.slider({ label: T.base, min: 1, max: m - 1, step: 1, value: a, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      a = Math.round(v);
      shown = 0;
      draw();
    } });
    const sM = F.slider({ label: T.mod, min: 2, max: 30, step: 1, value: m, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      m = Math.round(v);
      sA.input.max = String(m - 1);
      if (a > m - 1) a = m - 1;
      sA.set(a);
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
    fig.controls.append(sM.el, sA.el, MC.h('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'k', label: T.k },
      { key: 'v', label: T.val },
      { key: 'phi', label: T.phi },
      { key: 'd', label: T.ord },
    ]);

    /** Последовательность 1, a, a², … mod m до первого повтора: {seq, loopAt}. */
    function powers() {
      const seq = [1 % m];
      const seen = new Map([[1 % m, 0]]);
      for (;;) {
        const v = (seq[seq.length - 1] * a) % m;
        if (seen.has(v)) return { seq, back: seen.get(v), next: v };
        seen.set(v, seq.length);
        seq.push(v);
      }
    }

    let plot = null;
    let key = '';
    function build() {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 720), 280, 720);
      const H = Math.min(W, 440);
      const k = W + ':' + H;
      if (k === key && plot) return plot;
      key = k;
      fig.plot.replaceChildren();
      const r = 1.25 * (W / H);
      plot = new MC.Plot(fig.plot, { width: W, height: H, x: [-r, r], y: [-1.25, 1.25], label: T.aria2, margin: { l: 4, r: 4, t: 4, b: 4 } });
      return plot;
    }
    const pos = (j, R) => {
      const t = Math.PI / 2 - (2 * Math.PI * j) / m;
      return [R * Math.cos(t), R * Math.sin(t)];
    };

    function draw() {
      const p = build();
      p.clear();
      const g = gcd(a, m);
      const { seq, back, next } = powers();
      const steps = seq.length; // после steps шагов значение повторяется: a^steps ≡ seq[back]
      if (shown > steps) shown = steps;
      // окружность
      const ring = [];
      for (let t = 0; t <= 96; t++) ring.push([Math.cos((2 * Math.PI * t) / 96), Math.sin((2 * Math.PI * t) / 96)]);
      p.path(ring, 'curve faint thin');
      // стрелки a^k → a^{k+1}
      for (let k = 0; k < shown; k++) {
        const from = seq[k];
        const to = k + 1 < seq.length ? seq[k + 1] : next;
        if (from === to) continue;
        const [x1, y1] = pos(from, 1);
        const [x2, y2] = pos(to, 1);
        const dx = x2 - x1;
        const dy = y2 - y1;
        const L = Math.hypot(dx, dy);
        const s = Math.min(0.09, L / 4);
        p.arrow(x1 + (dx / L) * s, y1 + (dy / L) * s, x2 - (dx / L) * s, y2 - (dy / L) * s, g === 1 ? 'accent' : 'warm');
      }
      // точки и подписи
      const W = U.clamp(Math.round(fig.plot.clientWidth || 720), 280, 720);
      const small = W < 480 && m > 20;
      for (let j = 0; j < m; j++) {
        const [x, y] = pos(j, 1);
        const co = gcd(j, m) === 1;
        p.dot(x, y, co ? 'accent' : 'hollow', small ? 4 : 5);
        const [lx, ly] = pos(j, small ? 1.13 : 1.15);
        p.text(lx, ly, String(j), 'lbl' + (j === seq[Math.min(shown, seq.length - 1)] && shown < steps ? ' ink' : ''), { anchor: 'middle', dy: 5 });
      }
      const cur = shown < seq.length ? seq[shown] : next;
      const [cx, cy] = pos(cur, 1);
      p.dot(cx, cy, 'warm', small ? 6 : 8);
      const f = phi(m);
      ro.set('k', String(shown));
      ro.set('v', String(cur));
      ro.set('phi', String(f));
      const returned = g === 1 && shown === steps;
      ro.set('d', returned ? String(steps) : T.none);
      if (shown === 0) setNote(fig.note, T.cycStart(a, m));
      else if (returned) setNote(fig.note, T.cycDone(a, m, steps, f));
      else if (g !== 1 && shown === steps) setNote(fig.note, T.cycLoop(a, m, g, back));
      else setNote(fig.note, T.cycGo(a, m, shown, cur));
      bStep.disabled = shown >= steps;
    }
    draw();
    onResize(draw);
  });
})();
