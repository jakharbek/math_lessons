/* Урок 7.59 «Полная система вычетов» (Куликов, гл. 12, § 2):
 * рисунок 1 «affine-residues» — классы вычетов по модулю m на циферблате; x пробегает полную систему
 *   (0, 1, …, m − 1 или абсолютно наименьшие вычеты), стрелка ведёт из класса x в класс ax + b;
 *   при (a, m) = 1 задет каждый класс ровно один раз (предложение 2.2), при (a, m) = d > 1 — только m/d классов;
 * рисунок 2 «zm-table» — таблицы сложения и умножения Z/mZ; клетка показывает, что результат не зависит от
 *   выбора представителей (a + m, b − m дают тот же класс), строки-перестановки и делители нуля. */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const S = MC.svg;

  const gcd = (a, b) => {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) [a, b] = [b, a % b];
    return a;
  };
  const md = (x, m) => ((x % m) + m) % m;
  const num = (v) => (v < 0 ? '-' + -v : String(v));

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Если $x$ пробегает полную систему вычетов, куда попадает $ax + b$?',
      t2: 'Сложение и умножение классов вычетов: таблицы $\\mathbf{Z}/m\\mathbf{Z}$',
      aria1: 'Циферблат с m классами вычетов и стрелками из класса x в класс ax + b',
      aria2: 'Таблица операции на классах вычетов по модулю m',
      sys: 'система $x$', least: '$0, 1, \\ldots, m - 1$', abs: 'абсолютно наименьшие',
      op: 'операция', add: 'Сложение', mul: 'Умножение',
      gcdL: '$(a,\\ m)$', hit: 'задето классов', full: 'полная система',
      neutral: 'нейтральный класс', perm: 'строк без повторов',
      yes: 'да', no: 'нет',
      values: (xs, vs, rs) => '$x$: ' + xs + '. Значения $ax + b$: ' + vs + '. Их классы: ' + rs + '. ',
      ok: (m) => 'Каждый из ' + m + ' классов задет ровно один раз: числа $ax + b$ образуют полную систему вычетов (предложение 2.2).',
      bad: (d, k, m, b) => '$(a,\\ m) = ' + d + ' > 1$: задето только ' + k + ' из ' + m + ' классов (те, что сравнимы с $' + b + '$ по модулю $' + d + '$), каждый — ' + d + ' раза; оранжевые точки — классы, задетые больше одного раза, пустые кружки — не задетые. Полной системы нет.',
      cellAria: (a, b) => 'Клетка ' + a + ', ' + b,
      hint: 'Нажмите на клетку: строка — класс $a \\bmod m$, столбец — класс $b \\bmod m$.',
      sumNote: (a, b, m, r, a2, b2, s2) => '$' + a + ' \\bmod ' + m + ' + ' + b + ' \\bmod ' + m + ' = ' + (a + b) + ' \\bmod ' + m + ' = ' + r + ' \\bmod ' + m + '$. Другие представители тех же классов: $' + num(a2) + '$ и $' + num(b2) + '$; их сумма $' + num(s2) + '$ тоже даёт остаток $' + r + '$ — класс суммы не зависит от выбора представителей.',
      mulNote: (a, b, m, r, a2, b2, s2) => '$(' + a + ' \\bmod ' + m + ') \\cdot (' + b + ' \\bmod ' + m + ') = ' + a * b + ' \\bmod ' + m + ' = ' + r + ' \\bmod ' + m + '$. Другие представители: $' + num(a2) + '$ и $' + num(b2) + '$; их произведение $' + num(s2) + '$ тоже даёт остаток $' + r + '$.',
      negNote: (a, m, r) => ' Противоположный к $' + a + ' \\bmod ' + m + '$ — класс $' + r + ' \\bmod ' + m + '$ (синие нули в строке).',
      zdNote: ' Оба множителя — ненулевые классы, а произведение — нулевой класс: это делители нуля, $m$ составное.',
      unitNote: (a, x, m) => ' Класс $' + a + ' \\bmod ' + m + '$ обратим: $' + a + ' \\cdot ' + x + ' \\equiv 1$.',
      sumAll: (m) => 'Сложение: в каждой строке все ' + m + ' классов по одному разу — у каждого класса есть противоположный, $\\langle \\mathbf{Z}/m\\mathbf{Z}, +, -\\rangle$ — группа (теорема 2.3). ',
      mulAll: (m, k, list) => 'Умножение: без повторов только ' + k + ' строк из ' + m + ' (классы ' + list + ' — те, что взаимно просты с $m$). Нули вне нулевой строки и столбца закрашены — делители нуля. ',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'If $x$ runs over a complete residue system, where does $ax + b$ land?',
      t2: 'Adding and multiplying residue classes: tables of $\\mathbf{Z}/m\\mathbf{Z}$',
      aria1: 'A clock face with m residue classes and arrows from class x to class ax + b',
      aria2: 'Operation table of residue classes modulo m',
      sys: 'system $x$', least: '$0, 1, \\ldots, m - 1$', abs: 'absolutely least',
      op: 'operation', add: 'Addition', mul: 'Multiplication',
      gcdL: '$\\gcd(a, m)$', hit: 'classes hit', full: 'complete system',
      neutral: 'neutral class', perm: 'rows without repeats',
      yes: 'yes', no: 'no',
      values: (xs, vs, rs) => '$x$: ' + xs + '. Values $ax + b$: ' + vs + '. Their classes: ' + rs + '. ',
      ok: (m) => 'Each of the ' + m + ' classes is hit exactly once: the numbers $ax + b$ form a complete residue system (Proposition 2.2).',
      bad: (d, k, m, b) => '$\\gcd(a, m) = ' + d + ' > 1$: only ' + k + ' of ' + m + ' classes are hit (those congruent to $' + b + '$ modulo $' + d + '$), each ' + d + ' times; orange dots are classes hit more than once, hollow circles are missed. Not a complete system.',
      cellAria: (a, b) => 'Cell ' + a + ', ' + b,
      hint: 'Click a cell: the row is the class $a \\bmod m$, the column is the class $b \\bmod m$.',
      sumNote: (a, b, m, r, a2, b2, s2) => '$' + a + ' \\bmod ' + m + ' + ' + b + ' \\bmod ' + m + ' = ' + (a + b) + ' \\bmod ' + m + ' = ' + r + ' \\bmod ' + m + '$. Other representatives of the same classes: $' + num(a2) + '$ and $' + num(b2) + '$; their sum $' + num(s2) + '$ also leaves remainder $' + r + '$, so the class of the sum does not depend on the representatives.',
      mulNote: (a, b, m, r, a2, b2, s2) => '$(' + a + ' \\bmod ' + m + ') \\cdot (' + b + ' \\bmod ' + m + ') = ' + a * b + ' \\bmod ' + m + ' = ' + r + ' \\bmod ' + m + '$. Other representatives: $' + num(a2) + '$ and $' + num(b2) + '$; their product $' + num(s2) + '$ also leaves remainder $' + r + '$.',
      negNote: (a, m, r) => ' The opposite of $' + a + ' \\bmod ' + m + '$ is the class $' + r + ' \\bmod ' + m + '$ (blue zeros in the row).',
      zdNote: ' Both factors are nonzero classes and the product is the zero class: these are zero divisors, $m$ is composite.',
      unitNote: (a, x, m) => ' The class $' + a + ' \\bmod ' + m + '$ is invertible: $' + a + ' \\cdot ' + x + ' \\equiv 1$.',
      sumAll: (m) => 'Addition: every row contains all ' + m + ' classes once, every class has an opposite, $\\langle \\mathbf{Z}/m\\mathbf{Z}, +, -\\rangle$ is a group (Theorem 2.3). ',
      mulAll: (m, k, list) => 'Multiplication: only ' + k + ' of ' + m + ' rows have no repeats (classes ' + list + ', those coprime to $m$). Zeros outside the zero row and column are shaded: zero divisors. ',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: '$x$ chegirmalarning to‘la sistemasidagi barcha qiymatlarni qabul qilsa, $ax + b$ qayerga tushadi?',
      t2: 'Chegirmalar sinflarini qo‘shish va ko‘paytirish: $\\mathbf{Z}/m\\mathbf{Z}$ jadvallari',
      aria1: 'm ta chegirmalar sinfi va x sinfdan ax + b sinfga boradigan strelkalar tasvirlangan siferblat',
      aria2: 'm modul bo‘yicha chegirmalar sinflari ustidagi amal jadvali',
      sys: '$x$ sistemasi', least: '$0, 1, \\ldots, m - 1$', abs: 'absolyut eng kichik',
      op: 'amal', add: 'Qo‘shish', mul: 'Ko‘paytirish',
      gcdL: '$(a,\\ m)$', hit: 'tushilgan sinflar', full: 'to‘la sistema',
      neutral: 'neytral sinf', perm: 'takrorsiz satrlar',
      yes: 'ha', no: 'yo‘q',
      values: (xs, vs, rs) => '$x$: ' + xs + '. $ax + b$ qiymatlari: ' + vs + '. Ularning sinflari: ' + rs + '. ',
      ok: (m) => m + ' ta sinfning har biriga roppa-rosa bir marta tushildi: $ax + b$ sonlari chegirmalarning to‘la sistemasini tashkil etadi (2.2-tasdiq).',
      bad: (d, k, m, b) => '$(a,\\ m) = ' + d + ' > 1$: ' + m + ' ta sinfdan faqat ' + k + ' tasiga tushildi ($' + d + '$ modul bo‘yicha $' + b + '$ bilan taqqoslanadiganlari), har biriga ' + d + ' martadan; to‘q sariq nuqtalar — bir martadan ko‘p tushilgan sinflar, bo‘sh doirachalar — tushilmaganlari. To‘la sistema yo‘q.',
      cellAria: (a, b) => 'Katak ' + a + ', ' + b,
      hint: 'Katakni bosing: satr — $a \\bmod m$ sinf, ustun — $b \\bmod m$ sinf.',
      sumNote: (a, b, m, r, a2, b2, s2) => '$' + a + ' \\bmod ' + m + ' + ' + b + ' \\bmod ' + m + ' = ' + (a + b) + ' \\bmod ' + m + ' = ' + r + ' \\bmod ' + m + '$. Shu sinflarning boshqa vakillari: $' + num(a2) + '$ va $' + num(b2) + '$; ularning yig‘indisi $' + num(s2) + '$ ham $' + r + '$ qoldiq beradi — yig‘indining sinfi vakillarning tanlanishiga bog‘liq emas.',
      mulNote: (a, b, m, r, a2, b2, s2) => '$(' + a + ' \\bmod ' + m + ') \\cdot (' + b + ' \\bmod ' + m + ') = ' + a * b + ' \\bmod ' + m + ' = ' + r + ' \\bmod ' + m + '$. Boshqa vakillar: $' + num(a2) + '$ va $' + num(b2) + '$; ularning ko‘paytmasi $' + num(s2) + '$ ham $' + r + '$ qoldiq beradi.',
      negNote: (a, m, r) => ' $' + a + ' \\bmod ' + m + '$ ga qarama-qarshi sinf — $' + r + ' \\bmod ' + m + '$ (satrdagi ko‘k nollar).',
      zdNote: ' Ikkala ko‘paytuvchi — noldan farqli sinflar, ko‘paytma esa — nol sinf: bular nolning bo‘luvchilari, $m$ murakkab.',
      unitNote: (a, x, m) => ' $' + a + ' \\bmod ' + m + '$ sinf teskarilanuvchi: $' + a + ' \\cdot ' + x + ' \\equiv 1$.',
      sumAll: (m) => 'Qo‘shish: har bir satrda ' + m + ' ta sinfning hammasi bir martadan — har bir sinfning qarama-qarshisi bor, $\\langle \\mathbf{Z}/m\\mathbf{Z}, +, -\\rangle$ — gruppa (2.3-teorema). ',
      mulAll: (m, k, list) => 'Ko‘paytirish: ' + m + ' ta satrdan faqat ' + k + ' tasi takrorsiz (' + list + ' sinflar — $m$ bilan o‘zaro tublari). Nol satr va ustundan tashqaridagi nollar bo‘yalgan — nolning bo‘luvchilari. ',
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str));

  /* ------------------- Рисунок 1: ax + b на циферблате ------------------- */
  MC.widget('affine-residues', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    const st = { m: cfg.m || 7, a: cfg.a === undefined ? 3 : cfg.a, b: cfg.b === undefined ? 2 : cfg.b, sys: 'least' };
    const int = (v) => String(Math.round(v));
    const mS = F.slider({ label: '$m$', min: 2, max: 12, step: 1, value: st.m, fmt: int, oninput: (v) => {
      st.m = Math.round(v);
      draw();
    } });
    const aS = F.slider({ label: '$a$', min: 0, max: 12, step: 1, value: st.a, fmt: int, oninput: (v) => {
      st.a = Math.round(v);
      draw();
    } });
    const bS = F.slider({ label: '$b$', min: 0, max: 11, step: 1, value: st.b, fmt: int, oninput: (v) => {
      st.b = Math.round(v);
      draw();
    } });
    const sys = F.seg([{ value: 'least', label: T.least }, { value: 'abs', label: T.abs }], st.sys, (v) => {
      st.sys = v;
      draw();
    }, T.sys.replace(/\$/g, ''));
    fig.controls.append(mS.el, aS.el, bS.el, MC.h('div', { class: 'ctl' }, F.rich(T.sys), sys.el));
    const ro = F.readout(fig.readout, [
      { key: 'g', label: T.gcdL },
      { key: 'hit', label: T.hit },
      { key: 'full', label: T.full },
    ]);

    let plot = null;
    let key = '';
    function build() {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 720), 280, 720);
      const H = Math.min(W, 380);
      const k = W + ':' + H;
      if (k === key && plot) return plot;
      key = k;
      fig.plot.replaceChildren();
      plot = new MC.Plot(fig.plot, { width: W, height: H, x: [-1.4, 1.4], y: [-1.4, 1.4], equal: true, label: T.aria1, margin: { l: 6, r: 6, t: 6, b: 6 } });
      return plot;
    }

    function draw() {
      const { m, a, b } = st;
      const p = build();
      p.clear();
      const ang = (k) => Math.PI / 2 - (2 * Math.PI * k) / m;
      const pos = (k, r = 1) => [r * Math.cos(ang(k)), r * Math.sin(ang(k))];
      const circ = [];
      for (let i = 0; i <= 120; i++) circ.push([Math.cos((2 * Math.PI * i) / 120), Math.sin((2 * Math.PI * i) / 120)]);
      p.path(circ, 'curve faint', 'back');
      const lo = st.sys === 'least' ? 0 : -Math.floor((m - 1) / 2);
      const xs = [];
      for (let i = 0; i < m; i++) xs.push(lo + i);
      const cnt = new Array(m).fill(0);
      const vals = [];
      const res = [];
      for (const x of xs) {
        const v = a * x + b;
        const r = md(v, m);
        cnt[r]++;
        vals.push(num(v));
        res.push(String(r));
      }
      xs.forEach((x, i) => {
        const from = md(x, m);
        const r = Number(res[i]);
        if (from === r) return;
        const [x1, y1] = pos(from, 0.9);
        const [x2, y2] = pos(r, 0.9);
        p.arrow(x1, y1, x2, y2, cnt[r] > 1 ? 'warm' : 'accent', 'main', 8);
      });
      for (let k = 0; k < m; k++) {
        const [x, y] = pos(k);
        const c = cnt[k];
        p.dot(x, y, c === 0 ? 'hollow' : c === 1 ? 'accent' : 'warm', 7);
        const [tx, ty] = pos(k, 1.22);
        p.text(tx, ty, String(k), 'lbl ink', { anchor: 'middle', dy: 5 });
        if (c > 1) {
          const [cx, cy] = pos(k, 0.74);
          p.text(cx, cy, '×' + c, 'lbl warm', { anchor: 'middle', dy: 5 });
        }
      }
      const d = gcd(a, m);
      const hit = cnt.filter((c) => c > 0).length;
      ro.set('g', String(d), d === 1 ? 'accent' : 'warm');
      ro.set('hit', hit + ' / ' + m);
      ro.set('full', hit === m ? T.yes : T.no, hit === m ? 'accent' : 'warm');
      setNote(fig.note, T.values(xs.map(num).join(', '), vals.join(', '), res.join(', ')) + (hit === m ? T.ok(m) : T.bad(d, hit, m, md(b, d))));
    }

    draw();
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(draw, 120);
    });
  });

  /* ------------------- Рисунок 2: таблицы Z/mZ ------------------- */
  MC.widget('zm-table', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    const st = { m: cfg.m || 6, op: cfg.op || 'add', sel: null };
    const mS = F.slider({ label: '$m$', min: 2, max: 12, step: 1, value: st.m, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      st.m = Math.round(v);
      st.sel = null;
      build();
    } });
    const opS = F.seg([{ value: 'add', label: T.add }, { value: 'mul', label: T.mul }], st.op, (v) => {
      st.op = v;
      st.sel = null;
      build();
    }, T.op);
    fig.controls.append(mS.el, MC.h('div', { class: 'ctl' }, F.rich(T.op), opS.el));
    const ro = F.readout(fig.readout, [
      { key: 'n', label: T.neutral },
      { key: 'perm', label: T.perm },
    ]);
    let svg = null;
    const f = (i, j) => (st.op === 'add' ? (i + j) % st.m : (i * j) % st.m);

    function build() {
      const m = st.m;
      const C = m > 9 ? 36 : m > 7 ? 42 : 50;
      const size = C * (m + 1);
      if (svg) svg.remove();
      svg = S('svg', { class: 'pl cayley', viewBox: '0 0 ' + size + ' ' + size, role: 'img', 'aria-label': T.aria2 });
      svg.style.maxWidth = Math.max(size, 300) + 'px';
      const fs = (C > 44 ? 17 : C > 38 ? 15 : 13) + 'px';
      const txt = (x, y, s, cls) => {
        const node = S('text', { class: cls, x: x + C / 2, y: y + C / 2 }, s);
        node.style.fontSize = fs;
        svg.appendChild(node);
        return node;
      };
      txt(0, 0, st.op === 'add' ? '+' : '·', 'cv corner');
      for (let i = 0; i < m; i++) {
        txt(C * (i + 1), 0, String(i), 'cv ch');
        txt(0, C * (i + 1), String(i), 'cv ch');
      }
      for (let i = 0; i < m; i++) {
        for (let j = 0; j < m; j++) {
          const r = f(i, j);
          const x = C * (j + 1);
          const y = C * (i + 1);
          const bad = st.op === 'mul' && r === 0 && i !== 0 && j !== 0;
          const on = st.sel && st.sel[0] === i && st.sel[1] === j;
          const g = S('g', { class: 'cell-g', tabindex: '0', role: 'button', 'aria-label': T.cellAria(i, j) });
          g.appendChild(S('rect', { class: 'cell' + (bad ? ' bad' : '') + (on ? ' on' : ''), x: x + 2, y: y + 2, width: C - 4, height: C - 4, rx: 4 }));
          const node = S('text', { class: 'cv' + (bad ? ' bad' : ''), x: x + C / 2, y: y + C / 2 }, String(r));
          node.style.fontSize = fs;
          const unit = st.op === 'add' ? 0 : 1 % m;
          if (r === unit && !bad) node.style.fill = 'var(--accent)';
          g.appendChild(node);
          const pick = () => {
            st.sel = [i, j];
            build();
          };
          g.addEventListener('click', pick);
          g.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              pick();
            }
          });
          svg.appendChild(g);
        }
      }
      fig.plot.appendChild(svg);
      explain();
    }

    function explain() {
      const m = st.m;
      const rows = [];
      for (let i = 0; i < m; i++) {
        const seen = new Set();
        for (let j = 0; j < m; j++) seen.add(f(i, j));
        if (seen.size === m) rows.push(i);
      }
      ro.set('n', (st.op === 'add' ? '0' : '1') + ' mod ' + m, 'accent');
      ro.set('perm', rows.length + ' / ' + m, rows.length === m ? 'accent' : 'warm');
      let s = st.op === 'add' ? T.sumAll(m) : T.mulAll(m, rows.length, rows.join(', '));
      if (!st.sel) {
        setNote(fig.note, s + T.hint);
        return;
      }
      const [a, b] = st.sel;
      const a2 = a + m;
      const b2 = b - m;
      const r = f(a, b);
      if (st.op === 'add') {
        s = T.sumNote(a, b, m, r, a2, b2, a2 + b2) + T.negNote(a, m, md(-a, m));
      } else {
        s = T.mulNote(a, b, m, r, a2, b2, a2 * b2);
        if (r === 0 && a !== 0 && b !== 0) s += T.zdNote;
        else if (gcd(a, m) === 1 && m > 1) {
          let inv = 0;
          for (let x = 0; x < m; x++) if ((a * x) % m === 1 % m) inv = x;
          s += T.unitNote(a, inv, m);
        }
      }
      setNote(fig.note, s);
    }

    build();
  });
})();
