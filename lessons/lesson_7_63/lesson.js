/* Урок 7.63 «Обращение обыкновенной дроби в систематическую и определение длины периода» (Куликов, гл. 12, § 6):
 * рисунок 1 «Деление уголком» — дробь r/n в системе с основанием m по шагам: остаток ρ → mρ = цифра·n + новый остаток;
 *   когда остаток повторяется, найдены предпериод (оранжевый) и период (синий); длина периода = 𝒪(m mod n′);
 * рисунок 2 «Остатки на круге» — вычеты 0…n−1 на окружности и путь x_{j+1} = m·x_j mod n из точки r:
 *   при (m, n) = 1 это цикл длины 𝒪(m mod n), иначе — «хвост» (предпериод) и цикл. */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Деление «уголком»: дробь $r/n$ в системе с основанием $m$',
      t2: 'Остатки $x_{j+1} = m\\,x_j \\bmod n$ на круге вычетов',
      aria1: 'Остатки деления уголком по шагам',
      aria2: 'Вычеты по модулю n на окружности и стрелки от остатка к следующему остатку',
      num: 'числитель $r$', den: 'знаменатель $n$', base: 'основание $m$',
      step: 'Шаг', reset: 'Заново',
      colStep: 'шаг', colRho: 'остаток $\\rho$', colMrho: '$m\\rho$', colDig: 'цифра', colNew: 'новый остаток',
      rec: 'запись', lens: 'предпериод / период', ord: "$\\mathscr{O}(m \\bmod n')$",
      seq: 'остатки', tail: 'хвост', cyc: 'цикл',
      start: (r, n, m, ip) => 'Исходные данные: $\\frac{' + r + '}{' + n + '}$, основание $' + m + '$. Целая часть $' + ip + '$, первый остаток $' + (r % n) + '$. Нажмите «Шаг».',
      did: (rho, m, mrho, d, nr) => 'Остаток $' + rho + '$: $' + m + ' \\cdot ' + rho + ' = ' + mrho + '$, цифра $' + d + '$, новый остаток $' + nr + '$.',
      fin: 'Остаток $0$: дробь конечна (период $\\overline{0}$; знаменатель несократимой дроби делится только на простые делители основания).',
      rep: (nr, j, k, ord) => 'Остаток $' + nr + '$ уже был на шаге ' + j + ': дальше цифры повторяются. Длина периода $' + k + '$, и $\\mathscr{O}(m \\bmod n\') = ' + ord + '$ — как в теореме 6.6.',
      none: '—',
      coprime: (m, n, k) => '$(' + m + ', ' + n + ') = 1$: путь сразу замкнут в цикл длины $' + k + ' = \\mathscr{O}(' + m + ' \\bmod ' + n + ')$ — это длина периода дроби (теорема 6.6).',
      zero: (m, n) => 'Путь приходит в $0$: дробь конечна в системе с основанием $' + m + '$ (все простые делители знаменателя делят $' + m + '$).',
      tailed: (t, k, np, ord) => 'Знаменатель не взаимно прост с основанием: сначала хвост из ' + t + ' шаг(ов) — предпериод, затем цикл длины $' + k + '$; $n\' = ' + np + '$, $\\mathscr{O}(m \\bmod n\') = ' + ord + '$.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Long division: the fraction $r/n$ in base $m$',
      t2: 'Remainders $x_{j+1} = m\\,x_j \\bmod n$ on the residue circle',
      aria1: 'Remainders of long division step by step',
      aria2: 'Residues modulo n on a circle and arrows from each remainder to the next one',
      num: 'numerator $r$', den: 'denominator $n$', base: 'base $m$',
      step: 'Step', reset: 'Reset',
      colStep: 'step', colRho: 'remainder $\\rho$', colMrho: '$m\\rho$', colDig: 'digit', colNew: 'new remainder',
      rec: 'expansion', lens: 'pre-period / period', ord: "$\\mathscr{O}(m \\bmod n')$",
      seq: 'remainders', tail: 'tail', cyc: 'cycle',
      start: (r, n, m, ip) => 'Initial data: $\\frac{' + r + '}{' + n + '}$, base $' + m + '$. Integer part $' + ip + '$, first remainder $' + (r % n) + '$. Press “Step”.',
      did: (rho, m, mrho, d, nr) => 'Remainder $' + rho + '$: $' + m + ' \\cdot ' + rho + ' = ' + mrho + '$, digit $' + d + '$, new remainder $' + nr + '$.',
      fin: 'Remainder $0$: the expansion terminates (period $\\overline{0}$; the reduced denominator has only prime factors of the base).',
      rep: (nr, j, k, ord) => 'Remainder $' + nr + '$ already occurred at step ' + j + ', so the digits repeat from there. Period length $' + k + '$, and $\\mathscr{O}(m \\bmod n\') = ' + ord + '$, as in Theorem 6.6.',
      none: '—',
      coprime: (m, n, k) => '$\\gcd(' + m + ', ' + n + ') = 1$: the path is a closed cycle of length $' + k + ' = \\mathscr{O}(' + m + ' \\bmod ' + n + ')$, the period length of the fraction (Theorem 6.6).',
      zero: (m, n) => 'The path reaches $0$: the fraction terminates in base $' + m + '$ (every prime factor of the denominator divides $' + m + '$).',
      tailed: (t, k, np, ord) => 'The denominator is not coprime to the base: first a tail of ' + t + ' step(s), the pre-period, then a cycle of length $' + k + '$; $n\' = ' + np + '$, $\\mathscr{O}(m \\bmod n\') = ' + ord + '$.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: '«Burchak» usulida bo‘lish: $m$ asosli sanoq sistemasida $r/n$ kasr',
      t2: 'Chegirmalar doirasida $x_{j+1} = m\\,x_j \\bmod n$ qoldiqlar',
      aria1: 'Burchak usulida bo‘lish qoldiqlari qadamlar bo‘yicha',
      aria2: 'Aylanadagi n modul bo‘yicha chegirmalar va har bir qoldiqdan keyingisiga strelkalar',
      num: '$r$ surat', den: '$n$ maxraj', base: '$m$ asos',
      step: 'Qadam', reset: 'Qaytadan',
      colStep: 'qadam', colRho: '$\\rho$ qoldiq', colMrho: '$m\\rho$', colDig: 'raqam', colNew: 'yangi qoldiq',
      rec: 'yozuv', lens: 'davrdan oldingi qism / davr', ord: "$\\mathscr{O}(m \\bmod n')$",
      seq: 'qoldiqlar', tail: 'dum', cyc: 'sikl',
      start: (r, n, m, ip) => 'Boshlang‘ich ma’lumotlar: $\\frac{' + r + '}{' + n + '}$, asos $' + m + '$. Butun qismi $' + ip + '$, birinchi qoldiq $' + (r % n) + '$. «Qadam» tugmasini bosing.',
      did: (rho, m, mrho, d, nr) => 'Qoldiq $' + rho + '$: $' + m + ' \\cdot ' + rho + ' = ' + mrho + '$, raqam $' + d + '$, yangi qoldiq $' + nr + '$.',
      fin: 'Qoldiq $0$: kasr chekli (davr $\\overline{0}$; qisqarmas kasr maxraji faqat asosning tub bo‘luvchilariga bo‘linadi).',
      rep: (nr, j, k, ord) => '$' + nr + '$ qoldiq ' + j + '-qadamda bo‘lgan edi: raqamlar takrorlanadi. Davr uzunligi $' + k + '$, $\\mathscr{O}(m \\bmod n\') = ' + ord + '$ — 6.6-teoremadagidek.',
      none: '—',
      coprime: (m, n, k) => '$(' + m + ', ' + n + ') = 1$: yo‘l darhol uzunligi $' + k + ' = \\mathscr{O}(' + m + ' \\bmod ' + n + ')$ bo‘lgan siklga yopiladi — bu kasr davrining uzunligi (6.6-teorema).',
      zero: (m, n) => 'Yo‘l $0$ ga keladi: kasr $' + m + '$ asosda chekli (maxrajning barcha tub bo‘luvchilari $' + m + '$ ni bo‘ladi).',
      tailed: (t, k, np, ord) => 'Maxraj asos bilan o‘zaro tub emas: avval ' + t + ' qadamli dum — davrdan oldingi qism, keyin uzunligi $' + k + '$ bo‘lgan sikl; $n\' = ' + np + '$, $\\mathscr{O}(m \\bmod n\') = ' + ord + '$.',
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str));
  // длинная строка табло (запись дроби, последовательность остатков) — во всю ширину и с переносом, без многоточия
  function wideCell(readoutEl, i) {
    const cell = readoutEl.children[i];
    if (!cell) return;
    cell.style.gridColumn = '1 / -1';
    const b = cell.querySelector('b');
    if (b) Object.assign(b.style, { whiteSpace: 'normal', overflowWrap: 'anywhere', textOverflow: 'clip' });
  }
  const BASES = [2, 3, 10, 12, 16];
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const dig = (d) => (d < 10 ? String(d) : String.fromCharCode(87 + d)); // 10 → a, 11 → b, …
  const comma = () => (MC.lang === 'en' ? '.' : ',');
  function toBase(x, m) {
    if (x === 0) return '0';
    let s = '';
    while (x > 0) {
      s = dig(x % m) + s;
      x = Math.floor(x / m);
    }
    return s;
  }
  /** Наибольший делитель n, взаимно простой с m. */
  function coprimePart(n, m) {
    let g = gcd(n, m);
    while (g > 1) {
      n /= g;
      g = gcd(n, m);
    }
    return n;
  }
  /** Порядок m по модулю n (при (m, n) = 1). */
  function order(m, n) {
    if (n === 1) return 1;
    let k = 1;
    let x = m % n;
    while (x !== 1) {
      x = (x * m) % n;
      k++;
    }
    return k;
  }
  /** Деление «уголком»: шаги {rho, mrho, d, nr}; start — номер шага, с которого начинается период (или −1, если остаток 0). */
  function longDivision(r, n, m) {
    const steps = [];
    const seen = new Map();
    let rho = r % n;
    while (true) {
      if (rho === 0) return { steps, start: -1, rep: 0 };
      if (seen.has(rho)) return { steps, start: seen.get(rho), rep: rho };
      seen.set(rho, steps.length);
      const mrho = m * rho;
      const d = Math.floor(mrho / n);
      const nr = mrho % n;
      steps.push({ rho, mrho, d, nr });
      rho = nr;
    }
  }

  /* ------------------- Рисунок 1: деление «уголком» ------------------- */
  MC.widget('long-division', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let r = cfg.r || 7;
    let n = cfg.n || 12;
    let m = cfg.m || 10;
    let shown = 0;
    const sR = F.slider({ label: T.num, min: 1, max: 99, step: 1, value: r, fmt: (v) => String(Math.round(v)), oninput: (v) => { r = Math.round(v); shown = 0; draw(); } });
    const sN = F.slider({ label: T.den, min: 2, max: 60, step: 1, value: n, fmt: (v) => String(Math.round(v)), oninput: (v) => { n = Math.round(v); shown = 0; draw(); } });
    const seg = F.seg(BASES.map((b) => ({ value: b, label: '$' + b + '$' })), m, (v) => { m = v; shown = 0; draw(); }, T.base.replace(/\$/g, ''));
    const bStep = F.button(null, T.step, () => { shown++; draw(); });
    const bReset = F.button(null, T.reset, () => { shown = 0; draw(); });
    fig.controls.append(sR.el, sN.el, H('div', { class: 'ctl' }, F.rich(T.base), seg.el), H('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'rec', label: T.rec },
      { key: 'len', label: T.lens },
      { key: 'ord', label: T.ord },
    ]);
    wideCell(fig.readout, 0);
    const svgHost = H('div');
    const wrap = H('div', { class: 'table-wrap', style: { maxHeight: '380px', overflowY: 'auto' } });
    fig.plot.append(svgHost, wrap);
    let plot = null;
    let key = '';
    function build(nSteps) {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 720), 280, 720);
      const xs = Math.max(nSteps, 6);
      const k = W + ':' + xs + ':' + n;
      if (k === key && plot) return plot;
      key = k;
      svgHost.replaceChildren();
      plot = new MC.Plot(svgHost, { width: W, height: W < 500 ? 200 : 230, x: [0.4, xs + 0.6], y: [-0.5, n - 0.5], label: T.aria1, margin: { l: 36, r: 10, t: 10, b: 28 } });
      return plot;
    }

    function draw() {
      const ip = Math.floor(r / n);
      const res = longDivision(r, n, m);
      const total = res.steps.length;
      if (shown > total) shown = total;
      const done = shown === total;
      const g = gcd(r, n);
      const np = coprimePart(n / g, m);
      const ord = order(m, np);
      const head = H('tr', null, ...[T.colStep, T.colRho, T.colMrho, T.colDig, T.colNew].map((c) => H('th', null, F.rich(c))));
      const rows = res.steps.slice(0, shown).map((s, i) => {
        let color = null;
        if (done && res.start >= 0) color = i >= res.start ? 'var(--accent)' : 'var(--warm)';
        const st = color ? { color } : null;
        return H('tr', null,
          H('td', { style: st }, String(i + 1)),
          H('td', { style: st }, String(s.rho)),
          H('td', { style: st }, String(s.mrho)),
          H('td', { style: st }, dig(s.d)),
          H('td', { style: st }, String(s.nr)));
      });
      // график остатков ρ по шагам
      const p = build(total);
      p.clear();
      const xs = Math.max(total, 6);
      const xt = xs <= 12 ? Array.from({ length: xs }, (_, i) => i + 1) : F.ticks(1, xs, 6).filter((v) => v >= 1 && Number.isInteger(v));
      p.axes({ xTicks: xt, yTicks: F.ticks(0, n - 1, 4).filter((v) => Number.isInteger(v)), xLabel: T.colStep, yLabel: 'ρ' });
      if (done && res.start >= 0) p.seg(0.4, res.rep, xs + 0.6, res.rep, 'guide');
      const pts = res.steps.slice(0, shown).map((s, i) => [i + 1, s.rho]);
      if (pts.length > 1) p.path(pts, 'curve faint thin');
      pts.forEach(([x, y], i) => {
        let cls = 'hollow small';
        if (done && res.start >= 0) cls = i >= res.start ? 'accent' : 'warm';
        p.dot(x, y, cls, 5);
      });
      const tbl = H('table', { class: 'data', style: { minWidth: '0' } }, head, ...rows);
      wrap.replaceChildren(tbl);
      const digits = res.steps.slice(0, shown).map((s) => dig(s.d)).join('');
      const ipStr = toBase(ip, m);
      if (done) {
        let rec;
        if (res.start < 0) rec = ipStr + (digits ? comma() + digits : '') + ' (0)';
        else rec = ipStr + comma() + digits.slice(0, res.start) + '(' + digits.slice(res.start) + ')';
        ro.set('rec', rec);
        ro.set('len', res.start < 0 ? total + ' / 1' : res.start + ' / ' + (total - res.start));
      } else {
        ro.set('rec', ipStr + comma() + digits + '…');
        ro.set('len', T.none);
      }
      ro.set('ord', np === 1 ? '1' : String(ord));
      if (shown === 0) setNote(fig.note, T.start(r, n, m, ip));
      else if (done && res.start < 0) setNote(fig.note, T.fin);
      else if (done) setNote(fig.note, T.rep(res.rep, res.start + 1, total - res.start, np === 1 ? 1 : ord));
      else {
        const s = res.steps[shown - 1];
        setNote(fig.note, T.did(s.rho, m, s.mrho, s.d, s.nr));
      }
      bStep.disabled = done;
    }
    draw();
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(draw, 120);
    });
  });

  /* ------------------- Рисунок 2: остатки на круге ------------------- */
  MC.widget('residue-circle', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let n = cfg.n || 7;
    let m = cfg.m || 10;
    let r = cfg.r || 1;
    const rBox = H('div', { class: 'ctl-wrap' });
    function rebuildR() {
      if (r > n - 1) r = n - 1;
      const sR = F.slider({ label: T.num, min: 1, max: n - 1, step: 1, value: r, fmt: (v) => String(Math.round(v)), oninput: (v) => { r = Math.round(v); draw(); } });
      rBox.replaceChildren(sR.el);
    }
    const sN = F.slider({ label: T.den, min: 3, max: 40, step: 1, value: n, fmt: (v) => String(Math.round(v)), oninput: (v) => { n = Math.round(v); rebuildR(); draw(); } });
    const seg = F.seg(BASES.map((b) => ({ value: b, label: '$' + b + '$' })), m, (v) => { m = v; draw(); }, T.base.replace(/\$/g, ''));
    rebuildR();
    fig.controls.append(sN.el, rBox, H('div', { class: 'ctl' }, F.rich(T.base), seg.el));
    const ro = F.readout(fig.readout, [
      { key: 'seq', label: T.seq },
      { key: 'len', label: T.tail + ' / ' + T.cyc },
      { key: 'ord', label: T.ord },
    ]);
    wideCell(fig.readout, 0);

    let plot = null;
    let key = '';
    function build() {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 720), 280, 720);
      const k = String(W);
      if (k === key && plot) return plot;
      key = k;
      fig.plot.replaceChildren();
      const Hh = Math.round(U.clamp(W * 0.72, 280, 460));
      plot = new MC.Plot(fig.plot, { width: W, height: Hh, x: [-1.3, 1.3], y: [-1.3, 1.3], equal: true, label: T.aria2, margin: { l: 8, r: 8, t: 8, b: 8 } });
      return plot;
    }
    const pos = (i) => {
      const a = Math.PI / 2 - (2 * Math.PI * i) / n;
      return [Math.cos(a), Math.sin(a)];
    };

    function draw() {
      const p = build();
      p.clear();
      // орбита остатков
      const seen = new Map();
      const orbit = [];
      let x = r % n;
      while (!seen.has(x)) {
        seen.set(x, orbit.length);
        orbit.push(x);
        x = (x * m) % n;
      }
      const start = seen.get(x);
      const tail = orbit.slice(0, start);
      const cyc = orbit.slice(start);
      const inCyc = new Set(cyc);
      const inTail = new Set(tail);
      // окружность
      const circ = [];
      for (let t = 0; t <= 96; t++) circ.push([Math.cos((2 * Math.PI * t) / 96), Math.sin((2 * Math.PI * t) / 96)]);
      p.path(circ, 'curve faint thin');
      const W = p.W;
      const showAll = n <= (W < 480 ? 20 : 40);
      for (let i = 0; i < n; i++) {
        const [cx, cy] = pos(i);
        const cls = inCyc.has(i) ? 'accent' : inTail.has(i) ? 'warm' : 'hollow small';
        p.dot(cx, cy, cls, inCyc.has(i) || inTail.has(i) ? 6 : 3.5);
        if (showAll || inCyc.has(i) || inTail.has(i) || i === 0) {
          const lc = inCyc.has(i) ? 'lbl accent' : inTail.has(i) ? 'lbl warm' : 'lbl';
          p.text(cx * 1.17, cy * 1.17, String(i), lc, { anchor: 'middle', dy: 5 });
        }
      }
      // стрелки
      const shrink = (a, b) => {
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const L = Math.hypot(dx, dy);
        const e = Math.min(0.07, L * 0.3);
        return [a[0] + (dx * e) / L, a[1] + (dy * e) / L, b[0] - (dx * e) / L, b[1] - (dy * e) / L];
      };
      for (let j = 0; j < orbit.length; j++) {
        const a = orbit[j];
        const b = j + 1 < orbit.length ? orbit[j + 1] : x;
        if (a === b) continue;
        const [x1, y1, x2, y2] = shrink(pos(a), pos(b));
        p.arrow(x1, y1, x2, y2, j < start ? 'warm' : 'accent', 'main', 8);
      }
      const seqStr = orbit.join(', ') + ' → ' + x; // n ≤ 40: вся последовательность, строка переносится
      ro.set('seq', seqStr);
      ro.set('len', tail.length + ' / ' + cyc.length);
      const g = gcd(r, n);
      const np = coprimePart(n / g, m);
      ro.set('ord', String(order(m, np)));
      if (cyc.length === 1 && cyc[0] === 0) setNote(fig.note, T.zero(m, n));
      else if (gcd(m, n) === 1) setNote(fig.note, T.coprime(m, n / g, cyc.length));
      else setNote(fig.note, T.tailed(tail.length, cyc.length, np, order(m, np)));
    }
    draw();
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(draw, 120);
    });
  });
})();
