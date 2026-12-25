/* Урок 7.49 «Полугруппы и моноиды» (Куликов, гл. 10, § 1):
 * рисунок 1 «Таблица Кэли» — операция на маленьком множестве; проверка ассоциативности, коммутативности,
 * нейтрального элемента и вывод: моноид, полугруппа без нейтрального или не полугруппа;
 * рисунок 2 «Расстановки скобок» — все C_{n−1} расстановок скобок в a₁ * … * aₙ и их значения
 * (обобщённый закон ассоциативности, теорема 1.1). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const S = MC.svg;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Таблица Кэли: полугруппа, моноид или ни то, ни другое?',
      t2: 'Расстановки скобок в $a_1 * a_2 * \\ldots * a_n$',
      op: 'Операция', size: 'элементов $n$', len: 'длина $n$',
      tableAria: 'Таблица Кэли операции', cellAria: (a, b) => 'Клетка ' + a + ', ' + b,
      assoc: 'ассоциативна', comm: 'коммутативна', neutral: 'нейтральный', verdict: 'вывод',
      yes: 'да', no: 'нет', none: 'нет',
      monoid: 'моноид', semi: 'полугруппа', notSemi: 'не полугруппа',
      avg: 'среднее',
      assocYes: (n) => 'Ассоциативна: проверены все тройки (a, b, c), их ' + n + '. ',
      assocNo: (a, b, c, l, r) => 'Не ассоциативна: ' + a + ' * (' + b + ' * ' + c + ') = ' + l + ', а (' + a + ' * ' + b + ') * ' + c + ' = ' + r + '. ',
      commYes: 'Коммутативна: таблица симметрична относительно диагонали. ',
      commNo: (a, b, ab, ba) => 'Не коммутативна: ' + a + ' * ' + b + ' = ' + ab + ', а ' + b + ' * ' + a + ' = ' + ba + '. ',
      eYes: (e) => 'Нейтральный элемент ' + e + ': его строка и столбец повторяют заголовки. ',
      eNo: 'Нейтрального элемента нет. ',
      vMon: (e) => 'Вывод: моноид с нейтральным элементом ' + e + '. ',
      vSemi: 'Вывод: полугруппа без нейтрального элемента — не моноид. ',
      vNot: 'Вывод: не полугруппа (и тем более не моноид). ',
      hint: 'Нажмите на клетку.',
      cell: (a, b, v, bad, tot) => 'Клетка: ' + a + ' * ' + b + ' = ' + v + '. Тройки (' + a + ', ' + b + ', c): ' + (bad ? 'ассоциативность нарушена, число таких c — ' + bad + ' (всего ' + tot + ').' : 'для всех c (их ' + tot + ') выполнено ' + a + ' * (' + b + ' * c) = (' + a + ' * ' + b + ') * c.'),
      pConcat: 'склейка строк', pMul: 'умножение', pSub: 'вычитание', pAvg: 'среднее',
      count: 'расстановок', distinct: 'различных значений', left: 'левая свёртка',
      listAria: 'Список расстановок скобок',
      noteAssoc: (c) => 'Операция ассоциативна: все расстановки скобок (их ' + c + ') дают одно значение — это теорема 1.1.',
      noteNot: (c, d) => 'Операция неассоциативна: расстановок скобок — ' + c + ', различных значений среди них — ' + d + '; результат зависит от скобок.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Cayley table: a semigroup, a monoid or neither?',
      t2: 'Bracketings of $a_1 * a_2 * \\ldots * a_n$',
      op: 'Operation', size: 'elements $n$', len: 'length $n$',
      tableAria: 'Cayley table of the operation', cellAria: (a, b) => 'Cell ' + a + ', ' + b,
      assoc: 'associative', comm: 'commutative', neutral: 'identity', verdict: 'verdict',
      yes: 'yes', no: 'no', none: 'none',
      monoid: 'monoid', semi: 'semigroup', notSemi: 'not a semigroup',
      avg: 'mean',
      assocYes: (n) => 'Associative: all ' + n + ' triples (a, b, c) checked. ',
      assocNo: (a, b, c, l, r) => 'Not associative: ' + a + ' * (' + b + ' * ' + c + ') = ' + l + ', but (' + a + ' * ' + b + ') * ' + c + ' = ' + r + '. ',
      commYes: 'Commutative: the table is symmetric about the diagonal. ',
      commNo: (a, b, ab, ba) => 'Not commutative: ' + a + ' * ' + b + ' = ' + ab + ', but ' + b + ' * ' + a + ' = ' + ba + '. ',
      eYes: (e) => 'Identity element ' + e + ': its row and column repeat the headers. ',
      eNo: 'No identity element. ',
      vMon: (e) => 'Verdict: a monoid with identity ' + e + '. ',
      vSemi: 'Verdict: a semigroup without identity — not a monoid. ',
      vNot: 'Verdict: not a semigroup (and not a monoid). ',
      hint: 'Click a cell.',
      cell: (a, b, v, bad, tot) => 'Cell: ' + a + ' * ' + b + ' = ' + v + '. Triples (' + a + ', ' + b + ', c): ' + (bad ? 'associativity fails for ' + bad + ' of ' + tot + '.' : 'for all ' + tot + ' values of c, ' + a + ' * (' + b + ' * c) = (' + a + ' * ' + b + ') * c.'),
      pConcat: 'string concatenation', pMul: 'multiplication', pSub: 'subtraction', pAvg: 'mean',
      count: 'bracketings', distinct: 'distinct values', left: 'left fold',
      listAria: 'List of bracketings',
      noteAssoc: (c) => 'The operation is associative: all ' + c + ' bracketings give one value — this is Theorem 1.1.',
      noteNot: (c, d) => 'The operation is not associative: ' + c + ' bracketings give ' + d + ' distinct values; the result depends on brackets.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Keli jadvali: yarimgruppa, monoid yoki hech biri emasmi?',
      t2: '$a_1 * a_2 * \\ldots * a_n$ ifodada qavslarning joylashuvi',
      op: 'Amal', size: 'elementlar soni $n$', len: 'uzunlik $n$',
      tableAria: 'Amalning Keli jadvali', cellAria: (a, b) => a + ', ' + b + ' katagi',
      assoc: 'assotsiativ', comm: 'kommutativ', neutral: 'neytral', verdict: 'xulosa',
      yes: 'ha', no: 'yo‘q', none: 'yo‘q',
      monoid: 'monoid', semi: 'yarimgruppa', notSemi: 'yarimgruppa emas',
      avg: 'o‘rtacha',
      assocYes: (n) => 'Assotsiativ: barcha ' + n + ' ta (a, b, c) uchlik tekshirildi. ',
      assocNo: (a, b, c, l, r) => 'Assotsiativ emas: ' + a + ' * (' + b + ' * ' + c + ') = ' + l + ', lekin (' + a + ' * ' + b + ') * ' + c + ' = ' + r + '. ',
      commYes: 'Kommutativ: jadval diagonalga nisbatan simmetrik. ',
      commNo: (a, b, ab, ba) => 'Kommutativ emas: ' + a + ' * ' + b + ' = ' + ab + ', lekin ' + b + ' * ' + a + ' = ' + ba + '. ',
      eYes: (e) => 'Neytral element — ' + e + ': uning satri va ustuni sarlavhalarni takrorlaydi. ',
      eNo: 'Neytral element yo‘q. ',
      vMon: (e) => 'Xulosa: neytral elementi ' + e + ' bo‘lgan monoid. ',
      vSemi: 'Xulosa: neytral elementsiz yarimgruppa — monoid emas. ',
      vNot: 'Xulosa: yarimgruppa emas (monoid esa undan ham emas). ',
      hint: 'Katakni bosing.',
      cell: (a, b, v, bad, tot) => 'Katak: ' + a + ' * ' + b + ' = ' + v + '. (' + a + ', ' + b + ', c) uchliklar: ' + (bad ? 'assotsiativlik ' + tot + ' tadan ' + bad + ' tasida buziladi.' : 'barcha ' + tot + ' ta c uchun ' + a + ' * (' + b + ' * c) = (' + a + ' * ' + b + ') * c.'),
      pConcat: 'satrlarni ulash', pMul: 'ko‘paytirish', pSub: 'ayirish', pAvg: 'o‘rtacha',
      count: 'joylashuvlar soni', distinct: 'turli qiymatlar soni', left: 'chapdan yig‘ish',
      listAria: 'Qavslar joylashuvlari ro‘yxati',
      noteAssoc: (c) => 'Amal assotsiativ: qavslarning barcha ' + c + ' ta joylashuvi bitta qiymat beradi — bu 1.1-teorema.',
      noteNot: (c, d) => 'Amal assotsiativ emas: qavslarning ' + c + ' ta joylashuvi ' + d + ' ta turli qiymat beradi; natija qavslarga bog‘liq.',
    },
  });

  /* ---------- Рисунок 1: таблица Кэли ---------- */
  const mod = (a, n) => ((a % n) + n) % n;
  // T₂: отображения {1, 2} → {1, 2}, запись (f(1), f(2)); (f ∘ g)(x) = f(g(x))
  const T2 = [[1, 2], [2, 1], [1, 1], [2, 2]];
  const t2c = (i, j) => {
    const f = T2[i];
    const g = T2[j];
    const h = [f[g[0] - 1], f[g[1] - 1]];
    return T2.findIndex((m) => m[0] === h[0] && m[1] === h[1]);
  };
  const PRESETS = {
    add: { label: '$+_n$', num: true, f: (a, b, n) => mod(a + b, n) },
    mul: { label: '$\\cdot_n$', num: true, f: (a, b, n) => mod(a * b, n) },
    sub: { label: '$-_n$', num: true, f: (a, b, n) => mod(a - b, n) },
    max: { label: '$\\max$', num: true, f: (a, b) => Math.max(a, b) },
    proj: { label: '$a * b = a$', num: true, f: (a) => a },
    avg: { label: () => T.avg, size: 4, f: (a, b) => Math.floor((a + b) / 2) },
    t2: { label: '$T_2$', size: 4, name: (i) => '(' + T2[i].join(', ') + ')', f: t2c },
  };

  function analyse(N, op) {
    const t = [];
    for (let i = 0; i < N; i++) {
      t.push([]);
      for (let j = 0; j < N; j++) t[i].push(op(i, j));
    }
    let assocFail = null;
    for (let a = 0; a < N && !assocFail; a++)
      for (let b = 0; b < N && !assocFail; b++)
        for (let c = 0; c < N && !assocFail; c++) if (t[a][t[b][c]] !== t[t[a][b]][c]) assocFail = [a, b, c];
    let commFail = null;
    for (let i = 0; i < N && !commFail; i++) for (let j = i + 1; j < N && !commFail; j++) if (t[i][j] !== t[j][i]) commFail = [i, j];
    let e = null;
    for (let x = 0; x < N && e === null; x++) {
      let ok = true;
      for (let a = 0; a < N; a++) if (t[x][a] !== a || t[a][x] !== a) ok = false;
      if (ok) e = x;
    }
    return { t, assocFail, commFail, e };
  }

  MC.widget('semigroup-table', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    const st = { op: cfg.preset || 'sub', n: cfg.n || 4, sel: null };
    const keys = Object.keys(PRESETS);
    const opSeg = F.seg(keys.map((k) => ({ value: k, label: typeof PRESETS[k].label === 'function' ? PRESETS[k].label() : PRESETS[k].label })), st.op, (v) => {
      st.op = v;
      st.sel = null;
      nS.el.style.display = PRESETS[v].num ? '' : 'none';
      build();
    }, T.op);
    const nS = F.slider({ label: T.size, min: 2, max: 6, step: 1, value: st.n, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      st.n = Math.round(v);
      st.sel = null;
      build();
    } });
    nS.el.style.display = PRESETS[st.op].num ? '' : 'none';
    fig.controls.append(opSeg.el, nS.el);
    const ro = F.readout(fig.readout, [
      { key: 'assoc', label: T.assoc },
      { key: 'comm', label: T.comm },
      { key: 'e', label: T.neutral },
      { key: 'v', label: T.verdict },
    ]);

    let svg = null;
    let P = null;
    let N = 0;
    let res = null;
    const name = (i) => (P.name ? P.name(i) : String(i));

    function build() {
      P = PRESETS[st.op];
      N = P.num ? st.n : P.size;
      res = analyse(N, (a, b) => P.f(a, b, N));
      const { t, e } = res;
      const long = !!P.name;
      const C = long ? 70 : 56;
      const size = C * (N + 1);
      if (svg) svg.remove();
      svg = S('svg', { class: 'pl cayley', viewBox: '0 0 ' + size + ' ' + size, role: 'img', 'aria-label': T.tableAria });
      svg.style.maxWidth = Math.max(size, 280) + 'px';
      svg.style.width = '100%';
      const fs = long ? '14px' : null;
      const txt = (x, y, s, cls, accent) => {
        const node = S('text', { class: cls, x: x + C / 2, y: y + C / 2 }, s);
        if (fs) node.style.fontSize = fs;
        if (accent) node.style.fill = 'var(--accent)';
        svg.appendChild(node);
      };
      svg.appendChild(S('text', { class: 'cv corner', x: C / 2, y: C / 2 }, '*'));
      for (let i = 0; i < N; i++) {
        txt(C * (i + 1), 0, name(i), 'cv ch', e === i);
        txt(0, C * (i + 1), name(i), 'cv ch', e === i);
      }
      const af = res.assocFail;
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const x = C * (j + 1);
          const y = C * (i + 1);
          const on = st.sel && st.sel[0] === i && st.sel[1] === j;
          const inLine = st.sel && (st.sel[0] === i || st.sel[1] === j) && !on;
          const g = S('g', { class: 'cell-g', tabindex: '0', role: 'button', 'aria-label': T.cellAria(name(i), name(j)) });
          const r = S('rect', { class: 'cell' + (on ? ' on' : ''), x: x + 2, y: y + 2, width: C - 4, height: C - 4, rx: 4 });
          if (inLine) r.style.fill = 'var(--accent-soft)';
          // клетки первой нарушающей тройки: (a*b) и (b*c)
          if (!st.sel && af && ((i === af[0] && j === af[1]) || (i === af[1] && j === af[2]))) r.style.fill = 'var(--warm-soft)';
          g.appendChild(r);
          const node = S('text', { class: 'cv', x: x + C / 2, y: y + C / 2 }, name(t[i][j]));
          if (fs) node.style.fontSize = fs;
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
      report();
    }

    function report() {
      const { t, assocFail, commFail, e } = res;
      ro.set('assoc', assocFail ? T.no : T.yes, assocFail ? 'warm' : 'accent');
      ro.set('comm', commFail ? T.no : T.yes, commFail ? 'warm' : 'accent');
      ro.set('e', e !== null ? name(e) : T.none, e !== null ? 'accent' : 'warm');
      ro.set('v', assocFail ? T.notSemi : e !== null ? T.monoid : T.semi, assocFail ? 'warm' : 'accent');
      let s = '';
      if (assocFail) {
        const [a, b, c] = assocFail;
        s += T.assocNo(name(a), name(b), name(c), name(t[a][t[b][c]]), name(t[t[a][b]][c]));
      } else s += T.assocYes(N * N * N);
      if (commFail) {
        const [a, b] = commFail;
        s += T.commNo(name(a), name(b), name(t[a][b]), name(t[b][a]));
      } else s += T.commYes;
      s += e !== null ? T.eYes(name(e)) : T.eNo;
      s += assocFail ? T.vNot : e !== null ? T.vMon(name(e)) : T.vSemi;
      if (st.sel) {
        const [a, b] = st.sel;
        let bad = 0;
        for (let c = 0; c < N; c++) if (t[a][t[b][c]] !== t[t[a][b]][c]) bad++;
        s += T.cell(name(a), name(b), name(t[a][b]), bad, N);
      } else s += T.hint;
      fig.note.textContent = s;
    }

    build();
  });

  /* ---------- Рисунок 2: расстановки скобок ---------- */
  const SUB = ['₁', '₂', '₃', '₄', '₅', '₆', '₇'];
  // значения: строки — буквы, числа — как в разборах урока
  const BR = {
    concat: { label: () => T.pConcat, val: (i) => 'abcdefg'[i], op: (x, y) => x + y, show: (v) => v, eq: (x, y) => x === y },
    mul: { label: () => T.pMul, val: (i) => [2, -1, 3, 5, 2, -2, 1][i], op: (x, y) => x * y, show: (v) => U.fmt(v), eq: (x, y) => x === y },
    sub: { label: () => T.pSub, val: (i, n) => 2 ** (n - 1 - i), op: (x, y) => x - y, show: (v) => U.fmt(v), eq: (x, y) => x === y },
    avg: { label: () => T.pAvg, val: (i) => i + 1, op: (x, y) => (x + y) / 2, show: (v) => U.fmt(v, 5), eq: (x, y) => Math.abs(x - y) < 1e-12 },
  };

  /** Все расстановки скобок для элементов с номерами lo…hi: [{s, v}]; первая — левая свёртка. */
  function bracketings(lo, hi, P, n) {
    if (lo === hi) return [{ s: 'a' + SUB[lo], v: P.val(lo, n) }];
    const out = [];
    for (let k = hi - 1; k >= lo; k--) {
      const L = bracketings(lo, k, P, n);
      const R = bracketings(k + 1, hi, P, n);
      for (const l of L) for (const r of R) {
        const ls = l.s.length > 2 ? '(' + l.s + ')' : l.s;
        const rs = r.s.length > 2 ? '(' + r.s + ')' : r.s;
        out.push({ s: ls + ' * ' + rs, v: P.op(l.v, r.v) });
      }
    }
    return out;
  }

  MC.widget('brackets', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    const st = { op: cfg.preset || 'sub', n: cfg.n || 4 };
    const seg = F.seg(Object.keys(BR).map((k) => ({ value: k, label: BR[k].label() })), st.op, (v) => {
      st.op = v;
      draw();
    }, T.op);
    const nS = F.slider({ label: T.len, min: 2, max: 6, step: 1, value: st.n, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      st.n = Math.round(v);
      draw();
    } });
    fig.controls.append(seg.el, nS.el);
    const ro = F.readout(fig.readout, [
      { key: 'c', label: T.count },
      { key: 'd', label: T.distinct },
      { key: 'l', label: T.left },
    ]);
    const lineBox = H('div');
    fig.plot.appendChild(lineBox);
    const box = H('div', { role: 'list', 'aria-label': T.listAria, style: { maxHeight: '340px', overflowY: 'auto', fontFamily: 'var(--math)', fontSize: '16px', lineHeight: '1.5', padding: '4px 0' } });
    fig.plot.appendChild(box);

    function draw() {
      const P = BR[st.op];
      const n = st.n;
      const list = bracketings(0, n - 1, P, n);
      const vals = [];
      for (const it of list) if (!vals.some((v) => P.eq(v, it.v))) vals.push(it.v);
      const left = list[0].v;
      box.replaceChildren(...list.map((it, i) => {
        const same = P.eq(it.v, left);
        const row = H('div', { role: 'listitem', style: { display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '2px 8px', borderRadius: '4px', background: i === 0 ? 'var(--accent-soft)' : same ? '' : 'var(--warm-soft)' } },
          H('span', { style: { overflowWrap: 'anywhere' } }, it.s),
          H('b', { style: { whiteSpace: 'nowrap', color: i === 0 ? 'var(--accent)' : same ? 'var(--fg)' : 'var(--warm)' } }, '= ' + P.show(it.v)));
        return row;
      }));
      line(P, list, vals, left);
      ro.set('c', String(list.length));
      ro.set('d', String(vals.length), vals.length === 1 ? 'accent' : 'warm');
      ro.set('l', P.show(left), 'accent');
      fig.note.textContent = vals.length === 1 ? T.noteAssoc(list.length) : T.noteNot(list.length, vals.length);
    }

    /** Числовая ось: точка на каждое различное значение; синяя — левая свёртка, оранжевые — остальные. */
    function line(P, list, vals, left) {
      const W = Math.max(320, Math.min(720, fig.plot.clientWidth || 640));
      const Hh = 64;
      const pad = 40;
      const svg = S('svg', { class: 'pl', viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': T.distinct + ': ' + vals.length });
      svg.style.width = '100%';
      svg.style.maxWidth = W + 'px';
      const y = 26;
      svg.appendChild(S('line', { class: 'axis', x1: pad / 2, y1: y, x2: W - pad / 2, y2: y }));
      const num = typeof left === 'number';
      const lo = num ? Math.min(...vals) : 0;
      const hi = num ? Math.max(...vals) : 0;
      const X = (v) => (!num || hi === lo ? W / 2 : pad + ((v - lo) / (hi - lo)) * (W - 2 * pad));
      const ends = num && hi !== lo ? [lo, hi] : [left];
      for (const v of ends) {
        const t = S('text', { x: X(v), y: y + 26, 'text-anchor': 'middle', class: 'tick-label' }, P.show(v));
        svg.appendChild(t);
      }
      for (const v of vals) {
        const isLeft = P.eq(v, left);
        const c = S('circle', { cx: X(v), cy: y, r: isLeft ? 7 : 5, class: 'dot' });
        c.style.fill = isLeft ? 'var(--accent)' : 'var(--warm)';
        svg.appendChild(c);
      }
      lineBox.replaceChildren(svg);
    }

    window.addEventListener('resize', U.rafThrottle(draw));
    draw();
  });

  if (typeof module !== 'undefined') module.exports = { analyse, PRESETS, bracketings, BR };
})();
