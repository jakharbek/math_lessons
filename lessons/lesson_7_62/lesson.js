/* Урок 7.62 «Первообразные корни и индексы» (Куликов, гл. 12, § 5):
 * рисунок 1 «Степени числа по кругу» — ненулевые остатки по простому модулю p стоят по кругу,
 *   «Шаг» умножает на a: путь a, a², … возвращается к 1 через O(a mod p) шагов; при O = p − 1 — первообразный корень;
 * рисунок 2 «Таблица индексов» — таблица Куликова (a | ind a) для p = 13, 19, 29 и умножение через сложение индексов
 *   по модулю p − 1 (теорема 5.12). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Степени $a, a^2, a^3, \\ldots$ по модулю $p$ идут по кругу остатков',
      t2: 'Таблица индексов: умножение по модулю $p$ через сложение по модулю $p - 1$',
      aria1: 'Круг из ненулевых остатков по модулю p; стрелки ведут от каждой степени числа a к следующей',
      aria2: 'Кольцо индексов от 0 до p − 2: дуги длиной ind a и ind b ведут к индексу произведения',
      mod: 'модуль $p$', base: 'число $a$', fa: 'множитель $a$', fb: 'множитель $b$',
      step: 'Шаг', reset: 'Заново', all: 'Все степени',
      pw: 'текущая степень', ord: '$\\mathscr{O}(a \\bmod p)$', div: 'делит $p - 1$?',
      ia: '$\\operatorname{ind} a$', ib: '$\\operatorname{ind} b$', sum: 'сумма по модулю $p - 1$', prod: '$ab \\bmod p$',
      rowA: '$a$', rowI: '$\\operatorname{ind} a$',
      yes: 'да', no: 'нет',
      start: (a, p) => 'Начало: $a^1 = ' + a + '$. Нажмите «Шаг»: число умножится на $' + a + '$ по модулю $' + p + '$.',
      went: (a, k, r, p) => '$' + a + '^{' + k + '} \\equiv ' + r + ' \\pmod{' + p + '}$. Пройдено разных остатков: ' + k + '.',
      back: (a, d, p, prim) => 'Путь вернулся к $1$: $' + a + '^{' + d + '} \\equiv 1 \\pmod{' + p + '}$, порядок $' + d + '$ делит $p - 1 = ' + (p - 1) + '$. ' +
        (prim ? 'Пройден весь круг — $' + a + '$ является первообразным корнем по модулю $' + p + '$.' : 'Пройдено ' + d + ' из ' + (p - 1) + ' остатков — $' + a + '$ не первообразный корень.'),
      idx: (a, b, ia, ib, s, r, c, p) => '$\\operatorname{ind} ' + a + ' + \\operatorname{ind} ' + b + ' = ' + ia + ' + ' + ib + ' = ' + (ia + ib) + ' \\equiv ' + r + ' \\pmod{' + (p - 1) + '}$; индексу $' + r + '$ соответствует число $' + c + '$. Проверка: $' + a + ' \\cdot ' + b + ' = ' + (a * b) + ' \\equiv ' + c + ' \\pmod{' + p + '}$.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'The powers $a, a^2, a^3, \\ldots$ modulo $p$ go around the circle of residues',
      t2: 'Table of indices: multiplication modulo $p$ via addition modulo $p - 1$',
      aria1: 'A circle of the nonzero residues modulo p; arrows lead from each power of a to the next one',
      aria2: 'A ring of indices from 0 to p − 2: arcs of length ind a and ind b lead to the index of the product',
      mod: 'modulus $p$', base: 'number $a$', fa: 'factor $a$', fb: 'factor $b$',
      step: 'Step', reset: 'Reset', all: 'All powers',
      pw: 'current power', ord: '$\\mathscr{O}(a \\bmod p)$', div: 'divides $p - 1$?',
      ia: '$\\operatorname{ind} a$', ib: '$\\operatorname{ind} b$', sum: 'sum modulo $p - 1$', prod: '$ab \\bmod p$',
      rowA: '$a$', rowI: '$\\operatorname{ind} a$',
      yes: 'yes', no: 'no',
      start: (a, p) => 'Start: $a^1 = ' + a + '$. Press “Step”: the number will be multiplied by $' + a + '$ modulo $' + p + '$.',
      went: (a, k, r, p) => '$' + a + '^{' + k + '} \\equiv ' + r + ' \\pmod{' + p + '}$. Distinct residues visited: ' + k + '.',
      back: (a, d, p, prim) => 'The path is back at $1$: $' + a + '^{' + d + '} \\equiv 1 \\pmod{' + p + '}$, the order $' + d + '$ divides $p - 1 = ' + (p - 1) + '$. ' +
        (prim ? 'The whole circle is covered, so $' + a + '$ is a primitive root modulo $' + p + '$.' : 'Only ' + d + ' of ' + (p - 1) + ' residues are visited, so $' + a + '$ is not a primitive root.'),
      idx: (a, b, ia, ib, s, r, c, p) => '$\\operatorname{ind} ' + a + ' + \\operatorname{ind} ' + b + ' = ' + ia + ' + ' + ib + ' = ' + (ia + ib) + ' \\equiv ' + r + ' \\pmod{' + (p - 1) + '}$; the number with index $' + r + '$ is $' + c + '$. Check: $' + a + ' \\cdot ' + b + ' = ' + (a * b) + ' \\equiv ' + c + ' \\pmod{' + p + '}$.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: '$a, a^2, a^3, \\ldots$ darajalar $p$ modul bo‘yicha qoldiqlar doirasi bo‘ylab yuradi',
      t2: 'Indekslar jadvali: $p$ modul bo‘yicha ko‘paytirish $p - 1$ modul bo‘yicha qo‘shish orqali',
      aria1: 'p modul bo‘yicha noldan farqli qoldiqlar doirasi; strelkalar a sonining har bir darajasidan keyingisiga olib boradi',
      aria2: '0 dan p − 2 gacha indekslar halqasi: ind a va ind b uzunlikdagi yoylar ko‘paytma indeksiga olib boradi',
      mod: '$p$ modul', base: '$a$ son', fa: '$a$ ko‘paytuvchi', fb: '$b$ ko‘paytuvchi',
      step: 'Qadam', reset: 'Qaytadan', all: 'Barcha darajalar',
      pw: 'joriy daraja', ord: '$\\mathscr{O}(a \\bmod p)$', div: '$p - 1$ ni bo‘ladimi?',
      ia: '$\\operatorname{ind} a$', ib: '$\\operatorname{ind} b$', sum: '$p - 1$ modul bo‘yicha yig‘indi', prod: '$ab \\bmod p$',
      rowA: '$a$', rowI: '$\\operatorname{ind} a$',
      yes: 'ha', no: 'yo‘q',
      start: (a, p) => 'Boshlanish: $a^1 = ' + a + '$. «Qadam» tugmasini bosing: son $' + p + '$ modul bo‘yicha $' + a + '$ ga ko‘paytiriladi.',
      went: (a, k, r, p) => '$' + a + '^{' + k + '} \\equiv ' + r + ' \\pmod{' + p + '}$. O‘tilgan turli qoldiqlar: ' + k + ' ta.',
      back: (a, d, p, prim) => 'Yo‘l $1$ ga qaytdi: $' + a + '^{' + d + '} \\equiv 1 \\pmod{' + p + '}$, tartib $' + d + '$ soni $p - 1 = ' + (p - 1) + '$ ni bo‘ladi. ' +
        (prim ? 'Butun doira o‘tildi — $' + a + '$ soni $' + p + '$ modul bo‘yicha boshlang‘ich ildiz.' : (p - 1) + ' ta qoldiqdan ' + d + ' tasi o‘tildi — $' + a + '$ boshlang‘ich ildiz emas.'),
      idx: (a, b, ia, ib, s, r, c, p) => '$\\operatorname{ind} ' + a + ' + \\operatorname{ind} ' + b + ' = ' + ia + ' + ' + ib + ' = ' + (ia + ib) + ' \\equiv ' + r + ' \\pmod{' + (p - 1) + '}$; $' + r + '$ indeksli son — $' + c + '$. Tekshirish: $' + a + ' \\cdot ' + b + ' = ' + (a * b) + ' \\equiv ' + c + ' \\pmod{' + p + '}$.',
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str));
  const powmod = (a, k, p) => {
    let r = 1;
    for (let i = 0; i < k; i++) r = (r * a) % p;
    return r;
  };
  function order(a, p) {
    let d = 1;
    let y = a % p;
    while (y !== 1) {
      y = (y * a) % p;
      d++;
    }
    return d;
  }

  /* ------------------- Рисунок 1: степени по кругу ------------------- */
  const PRIMES = [7, 11, 13, 17, 19];

  MC.widget('power-cycle', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let p = PRIMES.includes(cfg.p) ? cfg.p : 13;
    let a = U.clamp(cfg.a || 2, 2, p - 1);
    let shown = 1; // показаны степени a^1 … a^shown

    const seg = F.seg(PRIMES.map((q) => ({ value: q, label: '$' + q + '$' })), p, (v) => {
      p = v;
      a = Math.min(a, p - 1);
      rebuildSlider();
      shown = 1;
      draw();
    }, T.mod.replace(/\$/g, ''));
    const sBox = H('div', { class: 'ctl-wrap' });
    let sA = null;
    function rebuildSlider() {
      sA = F.slider({ label: T.base, min: 2, max: p - 1, step: 1, value: a, fmt: (v) => String(Math.round(v)), oninput: (v) => {
        a = Math.round(v);
        shown = 1;
        draw();
      } });
      sBox.replaceChildren(sA.el);
    }
    rebuildSlider();
    const bStep = F.button(null, T.step, () => {
      if (shown < order(a, p)) shown++;
      draw();
    });
    const bReset = F.button(null, T.reset, () => {
      shown = 1;
      draw();
    });
    const bAll = F.button(null, T.all, () => {
      shown = order(a, p);
      draw();
    });
    fig.controls.append(H('div', { class: 'ctl' }, F.rich(T.mod), seg.el), sBox, H('div', { class: 'ctl' }, bStep, bReset, bAll));
    const ro = F.readout(fig.readout, [
      { key: 'pw', label: T.pw },
      { key: 'ord', label: T.ord },
      { key: 'div', label: T.div },
    ]);

    let plot = null;
    let key = '';
    function build() {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 520), 280, 520);
      const k = String(W);
      if (k === key && plot) return plot;
      key = k;
      fig.plot.replaceChildren();
      plot = new MC.Plot(fig.plot, { width: W, height: W, x: [-1.32, 1.32], y: [-1.32, 1.32], equal: true, label: T.aria1, margin: { l: 6, r: 6, t: 6, b: 6 } });
      return plot;
    }
    const pos = (r) => {
      const t = Math.PI / 2 - (2 * Math.PI * (r - 1)) / (p - 1);
      return [Math.cos(t), Math.sin(t)];
    };

    function draw() {
      const P = build();
      P.clear();
      const W = P.W;
      const circ = [];
      for (let i = 0; i <= 120; i++) circ.push([Math.cos((2 * Math.PI * i) / 120), Math.sin((2 * Math.PI * i) / 120)]);
      P.path(circ, 'curve faint');
      const d = order(a, p);
      const seq = [];
      for (let k = 1; k <= shown; k++) seq.push(powmod(a, k, p));
      const visited = new Set(seq);
      // стрелки a^k → a^{k+1}, укороченные, чтобы не заходить на точки
      const shrink = 0.11;
      for (let i = 0; i + 1 < seq.length; i++) {
        const [x1, y1] = pos(seq[i]);
        const [x2, y2] = pos(seq[i + 1]);
        const len = Math.hypot(x2 - x1, y2 - y1);
        if (len < 1e-9) continue;
        const ux = (x2 - x1) / len;
        const uy = (y2 - y1) / len;
        P.arrow(x1 + ux * shrink, y1 + uy * shrink, x2 - ux * shrink, y2 - uy * shrink, 'accent', 'main', W < 360 ? 7 : 9);
      }
      const rDot = W < 360 ? 5 : 6;
      for (let r = 1; r < p; r++) {
        const [x, y] = pos(r);
        const cur = r === seq[seq.length - 1];
        if (cur) P.dot(x, y, 'warm', rDot + 5);
        P.dot(x, y, visited.has(r) ? 'accent' : 'hollow', rDot);
        P.text(1.17 * x, 1.17 * y, String(r), 'lbl' + (visited.has(r) ? ' accent' : ''), { anchor: 'middle', dy: 5 });
      }
      const last = seq[seq.length - 1];
      const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
      ro.set('pw', a + String(shown).split('').map((ch) => SUP[+ch]).join('') + ' ≡ ' + last);
      const done = shown === d;
      ro.set('ord', done ? String(d) : '?', done ? (d === p - 1 ? 'accent' : 'warm') : '');
      ro.set('div', done ? T.yes : '—');
      if (shown === 1) setNote(fig.note, T.start(a, p));
      else if (done) setNote(fig.note, T.back(a, d, p, d === p - 1));
      else setNote(fig.note, T.went(a, shown, last, p));
      bStep.disabled = done;
      bAll.disabled = done;
    }
    draw();
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(draw, 120);
    });
  });

  /* ------------------- Рисунок 2: таблица индексов ------------------- */
  const TABLES = [
    { p: 13, g: 2 },
    { p: 19, g: 2 },
    { p: 29, g: 10 },
  ];

  MC.widget('index-table', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let ti = Math.max(0, TABLES.findIndex((t) => t.p === cfg.p));
    let a = 7;
    let b = 11;

    const seg = F.seg(TABLES.map((t, i) => ({ value: i, label: '$p = ' + t.p + ',\\ g = ' + t.g + '$' })), ti, (v) => {
      ti = v;
      const p = TABLES[ti].p;
      a = Math.min(a, p - 1);
      b = Math.min(b, p - 1);
      rebuildSliders();
      draw();
    }, T.mod.replace(/\$/g, ''));
    const sBox = H('div', { class: 'ctl-wrap' });
    function rebuildSliders() {
      const p = TABLES[ti].p;
      const mk = (label, val, set) => F.slider({ label, min: 1, max: p - 1, step: 1, value: val, fmt: (v) => String(Math.round(v)), oninput: (v) => {
        set(Math.round(v));
        draw();
      } });
      const s1 = mk(T.fa, a, (v) => (a = v));
      const s2 = mk(T.fb, b, (v) => (b = v));
      sBox.replaceChildren(s1.el, s2.el);
    }
    rebuildSliders();
    fig.controls.append(H('div', { class: 'ctl' }, F.rich(T.mod), seg.el), sBox);
    const ro = F.readout(fig.readout, [
      { key: 'ia', label: T.ia },
      { key: 'ib', label: T.ib },
      { key: 's', label: T.sum },
      { key: 'c', label: T.prod },
    ]);

    const wrap = H('div', { class: 'table-wrap' });
    const ring = H('div', { style: { marginTop: '12px' } });
    fig.plot.append(wrap, ring);
    let plot = null;
    let key = '';
    function build() {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 440), 280, 440);
      if (String(W) === key && plot) return plot;
      key = String(W);
      ring.replaceChildren();
      plot = new MC.Plot(ring, { width: W, height: W, x: [-1.36, 1.36], y: [-1.36, 1.36], equal: true, label: T.aria2, margin: { l: 6, r: 6, t: 6, b: 6 } });
      return plot;
    }

    /** Кольцо индексов 0 … p − 2: снаружи — число g^k, внутри — индекс k; дуги ind a и ind b (синие) ведут к индексу произведения (оранжевый). */
    function drawRing(p, g, ia, ib, r) {
      const P = build();
      P.clear();
      const n = p - 1;
      const ang = (k) => Math.PI / 2 - (2 * Math.PI * k) / n;
      const at = (k, rad) => [rad * Math.cos(ang(k)), rad * Math.sin(ang(k))];
      const circ = [];
      for (let i = 0; i <= 120; i++) circ.push(at((n * i) / 120, 1));
      P.path(circ, 'curve faint');
      const arc = (k0, len, rad) => {
        const pts = [];
        const steps = Math.max(2, Math.ceil(len * 6));
        for (let i = 0; i <= steps; i++) pts.push(at(k0 + (len * i) / steps, rad));
        return pts;
      };
      if (ia > 0) P.path(arc(0, ia, 0.84), 'curve accent');
      if (ib > 0) P.path(arc(ia, ib, 0.74), 'curve accent');
      const small = P.W < 360;
      const pw = [];
      let y = 1;
      for (let k = 0; k < n; k++) {
        pw.push(y);
        y = (y * g) % p;
      }
      for (let k = 0; k < n; k++) {
        const [x, yy] = at(k, 1);
        const isR = k === r;
        const isAB = k === ia || k === ib;
        if (isR) P.dot(x, yy, 'warm', small ? 9 : 10);
        P.dot(x, yy, isR ? 'warm' : isAB ? 'accent' : 'hollow', small ? 4 : 5);
        const show = !small || n <= 18 || isR || isAB || k % 2 === 0;
        if (show) {
          const [lx, ly] = at(k, 1.18);
          P.text(lx, ly, String(pw[k]), 'lbl' + (isR ? ' warm' : isAB ? ' accent' : ''), { anchor: 'middle', dy: 5 });
          if (!small || n <= 18) {
            const [ix, iy] = at(k, 0.6);
            P.text(ix, iy, String(k), 'tick-label', { anchor: 'middle', dy: 4 });
          }
        }
      }
    }

    function draw() {
      const { p, g } = TABLES[ti];
      const ind = {};
      let y = 1;
      for (let k = 0; k < p - 1; k++) {
        ind[y] = k;
        y = (y * g) % p;
      }
      const c = (a * b) % p;
      const blue = { background: 'var(--accent-soft)', color: 'var(--accent)', fontWeight: '600' };
      const orange = { background: 'var(--warm-soft)', color: 'var(--warm)', fontWeight: '600' };
      const cell = (n, txt) => {
        const st = n === c ? orange : n === a || n === b ? blue : null;
        return H('td', { style: Object.assign({ width: 'auto', minWidth: '30px', padding: '0 5px', fontSize: '15px' }, st || {}) }, txt);
      };
      const nums = [];
      for (let n = 1; n < p; n++) nums.push(n);
      const tbl = H('table', { class: 'optable' },
        H('tr', null, H('th', { style: { padding: '0 8px' } }, F.rich(T.rowA)), nums.map((n) => cell(n, String(n)))),
        H('tr', null, H('th', { style: { padding: '0 8px' } }, F.rich(T.rowI)), nums.map((n) => cell(n, String(ind[n])))));
      wrap.replaceChildren(tbl);
      const s = ind[a] + ind[b];
      const r = s % (p - 1);
      ro.set('ia', String(ind[a]), 'accent');
      ro.set('ib', String(ind[b]), 'accent');
      ro.set('s', s + ' ≡ ' + r);
      ro.set('c', String(c), 'warm');
      setNote(fig.note, T.idx(a, b, ind[a], ind[b], s, r, c, p));
      drawRing(p, g, ind[a], ind[b], r);
    }
    draw();
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(draw, 120);
    });
  });
})();
