/* Урок 7.58 «Сравнения и их свойства» (Куликов, гл. 12, § 1).
 * Рисунок 1 — «часы по модулю m»: числа a и b на делениях своих остатков, классы a + mZ и b + mZ.
 * Рисунок 2 — таблицы сложения и умножения классов вычетов по модулю m; строка c и «слипания» cx ≡ cy. */
(function () {
  'use strict';
  const F = MC.fig;
  const H = MC.h;
  const S = MC.svg;
  const U = MC.util;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      title1: 'Часы по модулю $m$: сравнимые числа попадают на одно деление',
      title2: 'Таблицы сложения и умножения классов вычетов',
      m: 'модуль $m$',
      a: '$a$',
      b: '$b$',
      c: 'строка $c$',
      op: 'действие',
      ra: '$a \\bmod m$',
      rb: '$b \\bmod m$',
      diff: '$a - b$',
      verdict: 'вывод',
      yes: 'сравнимы',
      no: 'не сравнимы',
      classOf: (name) => 'класс ' + name + ':',
      aria1: 'Окружность с делениями — остатками по модулю m; числа a и b отмечены на делениях своих остатков',
      note1Yes: (a, b, m, d) => a + ' ≡ ' + b + ' (mod ' + m + '): разность ' + d + ' делится на ' + m + ', остатки равны.',
      note1No: (a, b, m, d, ra, rb) => a + ' и ' + b + ' не сравнимы по модулю ' + m + ': разность ' + d + ' не делится на ' + m + ', остатки ' + ra + ' и ' + rb + ' разные.',
      gcd: '$\\text{нод}(c, m)$',
      distinct: 'разных остатков в строке',
      clash: 'пример $cx \\equiv cy$, $x \\not\\equiv y$',
      none: 'нет',
      aria2: 'Таблица операции над классами вычетов по модулю m',
      note2Add: (c, m) => 'Строка ' + c + ' таблицы сложения содержит все остатки 0, …, ' + (m - 1) + ': прибавление числа всегда обратимо — из c + x ≡ c + y следует x ≡ y (вычтите c по свойству 1.4).',
      note2Good: (c, m) => 'нод(' + c + ', ' + m + ') = 1: в строке ' + c + ' все остатки разные, и из ' + c + 'x ≡ ' + c + 'y (mod ' + m + ') следует x ≡ y — сокращать на ' + c + ' можно (свойство 1.6).',
      note2Bad: (c, m, d, x, y, v) => 'нод(' + c + ', ' + m + ') = ' + d + ' > 1: ' + c + '·' + x + ' ≡ ' + c + '·' + y + ' ≡ ' + v + ' (mod ' + m + '), но ' + x + ' и ' + y + ' не сравнимы по модулю ' + m + ' — сокращать на ' + c + ' нельзя. По свойствам 1.7 и 1.6 верно лишь ' + x + ' ≡ ' + y + ' (mod ' + m / d + ').',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      title1: 'A clock modulo $m$: congruent numbers land on the same mark',
      title2: 'Addition and multiplication tables of residue classes',
      m: 'modulus $m$',
      a: '$a$',
      b: '$b$',
      c: 'row $c$',
      op: 'operation',
      ra: '$a \\bmod m$',
      rb: '$b \\bmod m$',
      diff: '$a - b$',
      verdict: 'verdict',
      yes: 'congruent',
      no: 'not congruent',
      classOf: (name) => 'class of ' + name + ':',
      aria1: 'A circle with marks for the residues modulo m; the numbers a and b are placed on the marks of their residues',
      note1Yes: (a, b, m, d) => a + ' ≡ ' + b + ' (mod ' + m + '): the difference ' + d + ' is divisible by ' + m + ', the remainders are equal.',
      note1No: (a, b, m, d, ra, rb) => a + ' and ' + b + ' are not congruent modulo ' + m + ': the difference ' + d + ' is not divisible by ' + m + ', the remainders ' + ra + ' and ' + rb + ' differ.',
      gcd: '$\\gcd(c, m)$',
      distinct: 'distinct residues in the row',
      clash: 'example $cx \\equiv cy$, $x \\not\\equiv y$',
      none: 'none',
      aria2: 'Operation table of residue classes modulo m',
      note2Add: (c, m) => 'Row ' + c + ' of the addition table contains all residues 0, …, ' + (m - 1) + ': adding a number is always reversible — c + x ≡ c + y implies x ≡ y (subtract c by Property 1.4).',
      note2Good: (c, m) => 'gcd(' + c + ', ' + m + ') = 1: all residues in row ' + c + ' are distinct, and ' + c + 'x ≡ ' + c + 'y (mod ' + m + ') implies x ≡ y — we may cancel ' + c + ' (Property 1.6).',
      note2Bad: (c, m, d, x, y, v) => 'gcd(' + c + ', ' + m + ') = ' + d + ' > 1: ' + c + '·' + x + ' ≡ ' + c + '·' + y + ' ≡ ' + v + ' (mod ' + m + '), but ' + x + ' and ' + y + ' are not congruent modulo ' + m + ' — we may not cancel ' + c + '. By Properties 1.7 and 1.6 only ' + x + ' ≡ ' + y + ' (mod ' + m / d + ') follows.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      title1: '$m$ modul bo‘yicha soat: taqqoslanuvchi sonlar bitta bo‘linmaga tushadi',
      title2: 'Chegirmalar sinflarini qo‘shish va ko‘paytirish jadvallari',
      m: '$m$ modul',
      a: '$a$',
      b: '$b$',
      c: '$c$ satr',
      op: 'amal',
      ra: '$a \\bmod m$',
      rb: '$b \\bmod m$',
      diff: '$a - b$',
      verdict: 'xulosa',
      yes: 'taqqoslanadi',
      no: 'taqqoslanmaydi',
      classOf: (name) => name + ' sinfi:',
      aria1: 'Bo‘linmalari m modul bo‘yicha qoldiqlar bo‘lgan aylana; a va b sonlari o‘z qoldiqlarining bo‘linmalarida belgilangan',
      note1Yes: (a, b, m, d) => a + ' ≡ ' + b + ' (mod ' + m + '): ' + d + ' ayirma ' + m + ' ga bo‘linadi, qoldiqlar teng.',
      note1No: (a, b, m, d, ra, rb) => a + ' va ' + b + ' sonlari ' + m + ' modul bo‘yicha taqqoslanmaydi: ' + d + ' ayirma ' + m + ' ga bo‘linmaydi, ' + ra + ' va ' + rb + ' qoldiqlar har xil.',
      gcd: '$\\text{EKUB}(c, m)$',
      distinct: 'satrdagi har xil qoldiqlar soni',
      clash: '$cx \\equiv cy$, $x \\not\\equiv y$ ga misol',
      none: 'yo‘q',
      aria2: 'm modul bo‘yicha chegirmalar sinflari ustidagi amal jadvali',
      note2Add: (c, m) => 'Qo‘shish jadvalining ' + c + '-satrida barcha 0, …, ' + (m - 1) + ' qoldiqlar bor: son qo‘shishni doim ortga qaytarish mumkin — c + x ≡ c + y dan x ≡ y kelib chiqadi (1.4-xossaga ko‘ra c ni ayiring).',
      note2Good: (c, m) => 'EKUB(' + c + ', ' + m + ') = 1: ' + c + '-satrdagi barcha qoldiqlar har xil va ' + c + 'x ≡ ' + c + 'y (mod ' + m + ') dan x ≡ y kelib chiqadi — ' + c + ' ga qisqartirish mumkin (1.6-xossa).',
      note2Bad: (c, m, d, x, y, v) => 'EKUB(' + c + ', ' + m + ') = ' + d + ' > 1: ' + c + '·' + x + ' ≡ ' + c + '·' + y + ' ≡ ' + v + ' (mod ' + m + '), lekin ' + x + ' va ' + y + ' sonlari ' + m + ' modul bo‘yicha taqqoslanmaydi — ' + c + ' ga qisqartirib bo‘lmaydi. 1.7- va 1.6-xossalarga ko‘ra faqat ' + x + ' ≡ ' + y + ' (mod ' + m / d + ') kelib chiqadi.',
    },
  });

  const plotWidth = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  const num = (n) => String(n).replace('-', '−');
  const mod = (a, m) => ((a % m) + m) % m;
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  const TXT = 'font-family: var(--math); text-anchor: middle; dominant-baseline: central; ';

  function onResize(getEl, getW, draw) {
    let tm = null;
    window.addEventListener('resize', () => {
      clearTimeout(tm);
      tm = setTimeout(() => {
        if (plotWidth(getEl()) !== getW()) draw();
      }, 150);
    });
  }
  const intSlider = (label, min, max, value, oninput) =>
    F.slider({ label, min, max, step: 1, value, fmt: (v) => num(Math.round(v)), oninput: (v) => oninput(Math.round(v)) });

  /* ---------------------- Рисунок 1: часы по модулю m ---------------------- */
  MC.widget('mod-clock', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.title1 });
    const st = { m: cfg.m || 12, a: cfg.a == null ? 38 : cfg.a, b: cfg.b == null ? 14 : cfg.b };
    const sm = intSlider(T.m, 1, 12, st.m, (v) => { st.m = v; draw(); });
    const sa = intSlider(T.a, -30, 60, st.a, (v) => { st.a = v; draw(); });
    const sb = intSlider(T.b, -30, 60, st.b, (v) => { st.b = v; draw(); });
    fig.controls.append(sm.el, sa.el, sb.el);
    const ro = F.readout(fig.readout, [
      { key: 'ra', label: T.ra },
      { key: 'rb', label: T.rb },
      { key: 'd', label: T.diff },
      { key: 'v', label: T.verdict },
    ]);
    let W = 0;
    function draw() {
      W = plotWidth(fig.plot);
      const { m, a, b } = st;
      const R = Math.min(150, Math.round(W / 2 - 46));
      const cx = W / 2;
      const cy = R + 40;
      const rowsTop = cy + R + 58;
      const height = rowsTop + 2 * 30 + 6;
      const svg = S('svg', { class: 'pl', viewBox: '0 0 ' + W + ' ' + height, width: W, height, role: 'img', 'aria-label': T.aria1 });
      svg.appendChild(S('circle', { cx, cy, r: R, style: 'fill: none; stroke: var(--line2); stroke-width: 2' }));
      const ang = (r) => -Math.PI / 2 + (2 * Math.PI * r) / m;
      const ra = mod(a, m);
      const rb = mod(b, m);
      for (let r = 0; r < m; r++) {
        const t = ang(r);
        const x1 = cx + (R - 7) * Math.cos(t);
        const y1 = cy + (R - 7) * Math.sin(t);
        const x2 = cx + (R + 7) * Math.cos(t);
        const y2 = cy + (R + 7) * Math.sin(t);
        svg.appendChild(S('line', { x1, y1, x2, y2, style: 'stroke: var(--fg3); stroke-width: 2' }));
        const hit = r === ra || r === rb;
        svg.appendChild(S('text', { x: cx + (R + 24) * Math.cos(t), y: cy + (R + 24) * Math.sin(t), style: TXT + 'font-size: 17px; fill: ' + (hit ? 'var(--fg)' : 'var(--fg3)') + (hit ? '; font-weight: 600' : '') }, String(r)));
      }
      const pos = (r) => [cx + R * Math.cos(ang(r)), cy + R * Math.sin(ang(r))];
      const [bx, by] = pos(rb);
      svg.appendChild(S('circle', { cx: bx, cy: by, r: 13, style: 'fill: none; stroke: var(--warm); stroke-width: 3' }));
      const [ax, ay] = pos(ra);
      svg.appendChild(S('circle', { cx: ax, cy: ay, r: 7, style: 'fill: var(--accent); stroke: var(--bg); stroke-width: 2' }));
      // подписи a и b в центре
      svg.appendChild(S('text', { x: cx, y: cy - 14, style: TXT + 'font-size: 18px; fill: var(--accent)' }, 'a = ' + num(a)));
      svg.appendChild(S('text', { x: cx, y: cy + 14, style: TXT + 'font-size: 18px; fill: var(--warm)' }, 'b = ' + num(b)));
      // строки классов
      const row = (x, y, color, name) => {
        svg.appendChild(S('text', { x: 4, y, style: 'font-size: 14px; fill: var(--fg3); dominant-baseline: central' }, T.classOf(name)));
        const left = 74;
        const step = (W - left - 10) / 5;
        for (let k = -2; k <= 2; k++) {
          const v = x + k * m;
          svg.appendChild(S('text', { x: left + step * (k + 2) + step / 2, y, style: TXT + 'font-size: 16px; fill: ' + (k === 0 ? color : 'var(--fg)') + (k === 0 ? '; font-weight: 600' : '') }, num(v)));
        }
      };
      row(a, rowsTop, 'var(--accent)', 'a');
      row(b, rowsTop + 30, 'var(--warm)', 'b');
      fig.plot.replaceChildren(svg);
      const d = a - b;
      const ok = mod(d, m) === 0;
      ro.set('ra', String(ra), 'accent');
      ro.set('rb', String(rb), 'warm');
      ro.set('d', num(d));
      ro.set('v', ok ? T.yes : T.no, ok ? 'accent' : 'warm');
      fig.note.textContent = ok ? T.note1Yes(num(a), num(b), m, num(d)) : T.note1No(num(a), num(b), m, num(d), ra, rb);
    }
    draw();
    onResize(() => fig.plot, () => W, draw);
  });

  /* --------------- Рисунок 2: таблицы сложения и умножения в Z_m --------------- */
  MC.widget('mod-table', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.title2 });
    const st = { m: cfg.m || 8, op: cfg.op === 'add' ? 'add' : 'mul', c: cfg.c == null ? 2 : cfg.c };
    const seg = F.seg([{ value: 'add', label: '$+$' }, { value: 'mul', label: '$\\cdot$' }], st.op, (v) => { st.op = v; draw(); }, T.op);
    const sc = intSlider(T.c, 0, st.m - 1, st.c, (v) => { st.c = v; draw(); });
    const sm = intSlider(T.m, 2, 12, st.m, (v) => {
      st.m = v;
      sc.input.max = v - 1;
      if (st.c > v - 1) st.c = v - 1;
      sc.set(st.c);
      draw();
    });
    fig.controls.append(H('div', { class: 'ctl' }, H('span', null, F.rich(T.op)), seg.el), sm.el, sc.el);
    const ro = F.readout(fig.readout, [
      { key: 'g', label: T.gcd },
      { key: 'n', label: T.distinct },
      { key: 'x', label: T.clash },
    ]);
    let W = 0;
    function draw() {
      W = plotWidth(fig.plot);
      const { m, c, op } = st;
      const f = (x, y) => (op === 'add' ? (x + y) % m : (x * y) % m);
      const C = Math.min(44, Math.floor(W / (m + 1)));
      const size = C * (m + 1);
      const svg = S('svg', { class: 'pl', viewBox: '0 0 ' + size + ' ' + size, width: size, height: size, role: 'img', 'aria-label': T.aria2 });
      const rowVals = [];
      for (let y = 0; y < m; y++) rowVals.push(f(c, y));
      const cnt = {};
      rowVals.forEach((v) => (cnt[v] = (cnt[v] || 0) + 1));
      svg.appendChild(S('rect', { x: 0, y: C * (c + 1), width: size, height: C, style: 'fill: var(--accent-soft)' }));
      svg.appendChild(S('text', { x: C / 2, y: C / 2, style: TXT + 'font-size: ' + Math.round(C * 0.5) + 'px; fill: var(--fg2)' }, op === 'add' ? '+' : '·'));
      const fs = Math.round(Math.min(17, C * 0.46));
      for (let i = 0; i < m; i++) {
        svg.appendChild(S('text', { x: C * (i + 1) + C / 2, y: C / 2, style: TXT + 'font-size: ' + fs + 'px; fill: var(--fg3)' }, String(i)));
        svg.appendChild(S('text', { x: C / 2, y: C * (i + 1) + C / 2, style: TXT + 'font-size: ' + fs + 'px; fill: ' + (i === c ? 'var(--accent)' : 'var(--fg3)') + (i === c ? '; font-weight: 600' : '') }, String(i)));
      }
      svg.appendChild(S('line', { x1: C, y1: 2, x2: C, y2: size - 2, style: 'stroke: var(--line2); stroke-width: 1.5' }));
      svg.appendChild(S('line', { x1: 2, y1: C, x2: size - 2, y2: C, style: 'stroke: var(--line2); stroke-width: 1.5' }));
      for (let x = 0; x < m; x++) {
        for (let y = 0; y < m; y++) {
          const v = f(x, y);
          const inRow = x === c;
          const rep = inRow && op === 'mul' && cnt[v] > 1;
          if (rep) svg.appendChild(S('rect', { x: C * (y + 1) + 3, y: C * (x + 1) + 3, width: C - 6, height: C - 6, rx: 4, style: 'fill: none; stroke: var(--warm); stroke-width: 2' }));
          svg.appendChild(S('text', { x: C * (y + 1) + C / 2, y: C * (x + 1) + C / 2, style: TXT + 'font-size: ' + fs + 'px; fill: ' + (rep ? 'var(--warm)' : inRow ? 'var(--accent)' : 'var(--fg)') + (inRow ? '; font-weight: 600' : '') }, String(v)));
        }
      }
      fig.plot.replaceChildren(svg);
      const g = gcd(c, m);
      const distinct = Object.keys(cnt).length;
      ro.set('g', String(g), op === 'add' ? '' : g === 1 ? 'accent' : 'warm');
      ro.set('n', distinct + ' / ' + m, distinct === m ? 'accent' : 'warm');
      let pair = null;
      if (op === 'mul') {
        for (let x = 0; x < m && !pair; x++) for (let y = x + 1; y < m && !pair; y++) if (rowVals[x] === rowVals[y]) pair = [x, y];
      }
      if (pair) {
        ro.set('x', c + '·' + pair[0] + ' ≡ ' + c + '·' + pair[1] + ' ≡ ' + rowVals[pair[0]], 'warm');
        fig.note.textContent = T.note2Bad(c, m, g, pair[0], pair[1], rowVals[pair[0]]);
      } else {
        ro.set('x', T.none, 'accent');
        fig.note.textContent = op === 'add' ? T.note2Add(c, m) : T.note2Good(c, m);
      }
    }
    draw();
    onResize(() => fig.plot, () => W, draw);
  });
})();
