/* Урок 7.52 «Нормальные делители и фактор-группы» (Куликов, гл. 10, § 4).
 * Рисунок 1 — правые и левые смежные классы, проверка нормальности и таблица фактор-группы.
 * Рисунок 2 — гомоморфизм и его ядро: слои f⁻¹(y) — смежные классы по ядру, G/Ker f ≅ f(G). */
(function () {
  'use strict';
  const F = MC.fig;
  const H = MC.h;
  const S = MC.svg;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      title1: 'Смежные классы $Hg$ и $gH$: когда подгруппа нормальна',
      title2: 'Гомоморфизм и его ядро: слои — смежные классы',
      group: 'Группа',
      sub: 'Подгруппа $H$',
      hom: 'Гомоморфизм $f$',
      right: 'Правые смежные классы $Hg$',
      left: 'Левые смежные классы $gH$',
      quot: 'Таблица фактор-группы $G/H$',
      cayley: 'Таблица Кэли группы $G$: строки и столбцы сгруппированы по классам $Hg$, клетка окрашена классом произведения',
      cayleyAria: 'Таблица Кэли, окрашенная по смежным классам',
      order: 'порядок $|G|$',
      sizeH: '$|H|$',
      index: 'число классов',
      normal: 'нормальный делитель',
      yes: 'да',
      no: 'нет',
      kernel: '$|\\mathrm{Ker}\\,f|$',
      image: '$|f(G)|$',
      lagr: '$|G| = |\\mathrm{Ker}\\,f| \\cdot |f(G)|$',
      notHit: 'не достигается',
      mapAria: 'Слои гомоморфизма и их образы',
      isNormal: (n, k) => 'Подгруппа нормальна: каждый правый смежный класс совпадает с левым (Hg = gH для всех ' + n + ' элементов g). Классов ' + k + ', их произведение не зависит от выбора представителей — получается таблица фактор-группы. ',
      notNormal: (g, h, c) => 'Подгруппа не нормальна: при g = ' + g + ', h = ' + h + ' получаем g⁻¹hg = ' + c + ' ∉ H. ',
      badProd: (a, b, n, k) => 'Поэтому умножение классов «по представителям» не определено: произведение множеств ' + a + ' · ' + b + ' содержит ' + n + ' элемента, а смежный класс — ' + k + '. ',
      hint1: 'Нажмите на элемент — сравню Hg и gH.',
      pick1: (g, r, l, eq) => 'g = ' + g + ': Hg = ' + r + ', gH = ' + l + (eq ? ' — совпадают.' : ' — не совпадают.'),
      homOk: (n) => 'Равенство f(ab) = f(a)f(b) проверено для всех ' + n + ' пар. ',
      onto: 'Отображение «на»: каждый элемент G′ достигается, поэтому G/Ker f ≅ G′ (теорема 4.5). ',
      into: (k) => 'Отображение не «на»: из элементов G′ достигаются только ' + k + '; теорема 4.5 применима к f как к гомоморфизму на подгруппу f(G), и G/Ker f ≅ f(G). ',
      rows: 'Каждая строка — элементы с одним и тем же образом; это смежный класс по ядру (первая строка, синяя, — само ядро). ',
      hint2: 'Нажмите на элемент — покажу его класс.',
      pick2: (a, c, y) => 'a = ' + a + ': класс (Ker f)a = ' + c + ', и все его элементы переходят в f(a) = ' + y + '.',
      set: (xs) => '{' + xs.join(', ') + '}',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      title1: 'Cosets $Hg$ and $gH$: when a subgroup is normal',
      title2: 'A homomorphism and its kernel: fibres are cosets',
      group: 'Group',
      sub: 'Subgroup $H$',
      hom: 'Homomorphism $f$',
      right: 'Right cosets $Hg$',
      left: 'Left cosets $gH$',
      quot: 'Table of the quotient group $G/H$',
      cayley: 'Cayley table of $G$: rows and columns grouped by cosets $Hg$, each cell coloured by the coset of the product',
      cayleyAria: 'Cayley table coloured by cosets',
      order: 'order $|G|$',
      sizeH: '$|H|$',
      index: 'number of cosets',
      normal: 'normal subgroup',
      yes: 'yes',
      no: 'no',
      kernel: '$|\\mathrm{Ker}\\,f|$',
      image: '$|f(G)|$',
      lagr: '$|G| = |\\mathrm{Ker}\\,f| \\cdot |f(G)|$',
      notHit: 'not attained',
      mapAria: 'Fibres of the homomorphism and their images',
      isNormal: (n, k) => 'The subgroup is normal: every right coset equals the left one (Hg = gH for all ' + n + ' elements g). There are ' + k + ' cosets; their product does not depend on representatives, which gives the table of the quotient group. ',
      notNormal: (g, h, c) => 'The subgroup is not normal: for g = ' + g + ', h = ' + h + ' we get g⁻¹hg = ' + c + ' ∉ H. ',
      badProd: (a, b, n, k) => 'So multiplying cosets “by representatives” is not defined: the product of sets ' + a + ' · ' + b + ' has ' + n + ' elements, while a coset has ' + k + '. ',
      hint1: 'Click an element to compare Hg and gH.',
      pick1: (g, r, l, eq) => 'g = ' + g + ': Hg = ' + r + ', gH = ' + l + (eq ? ' — equal.' : ' — different.'),
      homOk: (n) => 'f(ab) = f(a)f(b) checked for all ' + n + ' pairs. ',
      onto: 'The map is onto: every element of G′ is attained, so G/Ker f ≅ G′ (Theorem 4.5). ',
      into: (k) => 'The map is not onto: ' + k + ' elements of G′ are attained; Theorem 4.5 applies to f as a homomorphism onto the subgroup f(G), and G/Ker f ≅ f(G). ',
      rows: 'Each row holds the elements with the same image; it is a coset of the kernel (the first, blue row is the kernel itself). ',
      hint2: 'Click an element to show its coset.',
      pick2: (a, c, y) => 'a = ' + a + ': the coset (Ker f)a = ' + c + ', and all its elements go to f(a) = ' + y + '.',
      set: (xs) => '{' + xs.join(', ') + '}',
    },
    uz: {
      fig: (n) => n + '-rasm',
      title1: '$Hg$ va $gH$ qo‘shni sinflar: qism gruppa qachon normal',
      title2: 'Gomomorfizm va uning yadrosi: qatlamlar — qo‘shni sinflar',
      group: 'Gruppa',
      sub: '$H$ qism gruppa',
      hom: '$f$ gomomorfizm',
      right: 'O‘ng qo‘shni sinflar $Hg$',
      left: 'Chap qo‘shni sinflar $gH$',
      quot: '$G/H$ faktor-gruppa jadvali',
      cayley: '$G$ gruppaning Keli jadvali: satr va ustunlar $Hg$ sinflar bo‘yicha guruhlangan, katak ko‘paytma sinfi rangida',
      cayleyAria: 'Qo‘shni sinflar bo‘yicha bo‘yalgan Keli jadvali',
      order: 'tartib $|G|$',
      sizeH: '$|H|$',
      index: 'sinflar soni',
      normal: 'normal bo‘luvchi',
      yes: 'ha',
      no: 'yo‘q',
      kernel: '$|\\mathrm{Ker}\\,f|$',
      image: '$|f(G)|$',
      lagr: '$|G| = |\\mathrm{Ker}\\,f| \\cdot |f(G)|$',
      notHit: 'erishilmaydi',
      mapAria: 'Gomomorfizm qatlamlari va obrazlari',
      isNormal: (n, k) => 'Qism gruppa normal: har bir o‘ng qo‘shni sinf chap sinf bilan ustma-ust tushadi (barcha ' + n + ' ta g uchun Hg = gH). Sinflar ' + k + ' ta, ularning ko‘paytmasi vakillarning tanlanishiga bog‘liq emas — faktor-gruppa jadvali hosil bo‘ladi. ',
      notNormal: (g, h, c) => 'Qism gruppa normal emas: g = ' + g + ', h = ' + h + ' da g⁻¹hg = ' + c + ' ∉ H. ',
      badProd: (a, b, n, k) => 'Shuning uchun sinflarni «vakillar bo‘yicha» ko‘paytirib bo‘lmaydi: ' + a + ' · ' + b + ' to‘plamlar ko‘paytmasida ' + n + ' ta element bor, qo‘shni sinfda esa ' + k + ' ta. ',
      hint1: 'Elementni bosing — Hg va gH ni solishtiraman.',
      pick1: (g, r, l, eq) => 'g = ' + g + ': Hg = ' + r + ', gH = ' + l + (eq ? ' — ustma-ust tushadi.' : ' — ustma-ust tushmaydi.'),
      homOk: (n) => 'f(ab) = f(a)f(b) tenglik barcha ' + n + ' ta juftlik uchun tekshirildi. ',
      onto: 'Akslantirish «ustiga»: G′ ning har bir elementiga erishiladi, shuning uchun G/Ker f ≅ G′ (4.5-teorema). ',
      into: (k) => 'Akslantirish «ustiga» emas: G′ ning faqat ' + k + ' ta elementiga erishiladi; 4.5-teorema f ga f(G) qism gruppa ustiga gomomorfizm sifatida qo‘llanadi va G/Ker f ≅ f(G). ',
      rows: 'Har bir qatorda obrazi bir xil elementlar; bu yadro bo‘yicha qo‘shni sinf (birinchi, ko‘k qator — yadroning o‘zi). ',
      hint2: 'Elementni bosing — uning sinfini ko‘rsataman.',
      pick2: (a, c, y) => 'a = ' + a + ': (Ker f)a = ' + c + ' sinf, uning barcha elementlari f(a) = ' + y + ' ga o‘tadi.',
      set: (xs) => '{' + xs.join(', ') + '}',
    },
  });

  /* ---------------- Группы: элементы — индексы 0…n−1, op(i, j), имена. ---------------- */
  // Подстановки: (fg)(x) = f(g(x)) — сначала g, потом f (как у Куликова, урок 7.31).
  const compose = (f, g) => g.map((x) => f[x]);
  const key = (p) => p.join('');
  function permGroup(list, names) {
    const idx = new Map(list.map((p, i) => [key(p), i]));
    return {
      n: list.length,
      op: (i, j) => idx.get(key(compose(list[i], list[j]))),
      name: (i) => names[i],
      add: false,
    };
  }
  // S₃: e, (12), (13), (23), (123), (132); цикл (123): 1 → 2 → 3 → 1.
  const S3 = permGroup(
    [[0, 1, 2], [1, 0, 2], [2, 1, 0], [0, 2, 1], [1, 2, 0], [2, 0, 1]],
    ['e', '(12)', '(13)', '(23)', '(123)', '(132)'],
  );
  // D₄ — симметрии квадрата с вершинами 0, 1, 2, 3: r — поворот на 90°, s — отражение; элементы r^k s^j.
  const r = [1, 2, 3, 0];
  const s = [0, 3, 2, 1];
  const D4list = [];
  const D4names = [];
  for (let j = 0; j < 2; j++) {
    for (let k = 0; k < 4; k++) {
      let p = [0, 1, 2, 3];
      for (let t = 0; t < k; t++) p = compose(r, p);
      if (j) p = compose(p, s);
      D4list.push(p);
      D4names.push((k === 0 ? (j ? '' : 'e') : k === 1 ? 'r' : 'r' + ['', '', '²', '³'][k]) + (j ? 's' : ''));
    }
  }
  const D4 = permGroup(D4list, D4names);
  const Zn = (n) => ({ n, op: (i, j) => (i + j) % n, name: (i) => String(i), add: true });
  const Z12 = Zn(12);
  const GROUPS = {
    S3: { label: '$S_3$', G: S3, subs: [
      { label: '$\\{e\\}$', H: [0] },
      { label: '$\\langle(12)\\rangle$', H: [0, 1] },
      { label: '$\\langle(13)\\rangle$', H: [0, 2] },
      { label: '$\\langle(23)\\rangle$', H: [0, 3] },
      { label: '$A_3$', H: [0, 4, 5] },
      { label: '$S_3$', H: [0, 1, 2, 3, 4, 5] },
    ] },
    D4: { label: '$D_4$', G: D4, subs: [
      { label: '$\\langle r^2\\rangle$', H: [0, 2] },
      { label: '$\\langle s\\rangle$', H: [0, 4] },
      { label: '$\\langle rs\\rangle$', H: [0, 5] },
      { label: '$\\langle r\\rangle$', H: [0, 1, 2, 3] },
      { label: '$\\{e, r^2, s, r^2s\\}$', H: [0, 2, 4, 6] },
    ] },
    Z12: { label: '$\\mathbf{Z}_{12}$', G: Z12, subs: [
      { label: '$\\langle 2\\rangle$', H: [0, 2, 4, 6, 8, 10] },
      { label: '$\\langle 3\\rangle$', H: [0, 3, 6, 9] },
      { label: '$\\langle 4\\rangle$', H: [0, 4, 8] },
      { label: '$\\langle 6\\rangle$', H: [0, 6] },
    ] },
  };

  const inverse = (G, a) => {
    for (let b = 0; b < G.n; b++) if (G.op(a, b) === 0) return b;
    return -1;
  };

  /** Правые и левые смежные классы, нормальность, таблица G/H (для проверок в node — без DOM). */
  function analyse(G, Hs) {
    const inH = new Set(Hs);
    const all = [...Array(G.n).keys()];
    const rightOf = (g) => Hs.map((h) => G.op(h, g)).sort((a, b) => a - b);
    const leftOf = (g) => Hs.map((h) => G.op(g, h)).sort((a, b) => a - b);
    const classes = (f) => {
      const seen = new Set();
      const out = [];
      for (const g of all) {
        const c = f(g);
        const k = c.join(',');
        if (!seen.has(k)) {
          seen.add(k);
          out.push({ rep: g, els: c });
        }
      }
      return out;
    };
    const R = classes(rightOf);
    const L = classes(leftOf);
    const cls = new Array(G.n);
    R.forEach((c, i) => c.els.forEach((x) => (cls[x] = i)));
    let witness = null;
    for (const g of all) {
      for (const h of Hs) {
        const c = G.op(G.op(inverse(G, g), h), g);
        if (!inH.has(c)) {
          witness = [g, h, c];
          break;
        }
      }
      if (witness) break;
    }
    let table = null;
    let bad = null;
    if (!witness) table = R.map((A) => R.map((B) => cls[G.op(A.rep, B.rep)]));
    else {
      // произведение множеств двух правых классов, которое не является классом
      for (const A of R) {
        for (const B of R) {
          const P = new Set();
          A.els.forEach((a) => B.els.forEach((b) => P.add(G.op(a, b))));
          if (P.size !== Hs.length) {
            bad = [A, B, P.size];
            break;
          }
        }
        if (bad) break;
      }
    }
    return { R, L, cls, witness, table, bad, rightOf, leftOf };
  }

  const TINT = ['var(--accent)', 'var(--warm)', 'var(--teal)', 'var(--fg3)', 'var(--accent)', 'var(--warm)'];
  const chip = (text, i, o = {}) => H('button', {
    type: 'button',
    class: 'c751-chip',
    style: {
      minWidth: '34px', height: '30px', padding: '0 7px', margin: '2px', border: '1.5px ' + (i >= 4 ? 'dashed ' : 'solid ') + (i === null ? 'var(--line2)' : TINT[i % 6]),
      borderRadius: '4px', background: o.on ? 'var(--accent-soft)' : 'var(--card)', color: 'var(--fg)', fontFamily: 'var(--math)', fontSize: '16px', cursor: 'pointer',
      outline: o.on ? '2px solid var(--accent)' : 'none', outlineOffset: '1px',
    },
    onclick: o.onclick,
    'aria-pressed': o.on ? 'true' : 'false',
  }, text);
  const box = (children, tinted) => H('div', {
    style: { display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', padding: '3px', margin: '3px 6px 3px 0', borderRadius: '6px', background: tinted ? 'var(--accent-soft)' : 'var(--bg2)', maxWidth: '100%' },
  }, children);
  const rowTitle = (text) => H('p', { style: { margin: '10px 0 2px', fontSize: '13px', color: 'var(--fg3)' } }, F.rich(text));

  /** Таблица Кэли группы: строки и столбцы упорядочены по правым классам, клетка окрашена классом произведения. */
  function cayleySvg(G, A) {
    const order = [].concat(...A.R.map((c) => c.els));
    const w = Math.max(260, Math.min(560, (body751.clientWidth || 560) - 8));
    const C = Math.min(46, Math.floor(w / (G.n + 1)));
    const size = C * (G.n + 1);
    const fs = Math.max(10, Math.min(16, Math.floor(C * 0.42)));
    const svg = S('svg', { class: 'pl cayley', viewBox: '0 0 ' + size + ' ' + size, width: size, height: size, role: 'img', 'aria-label': T.cayleyAria });
    const fill = (k) => 'color-mix(in srgb, ' + TINT[k % 6] + ' ' + (k >= 4 ? 10 : 22) + '%, transparent)';
    const txt = (x, y, s, color) => {
      const t = S('text', { class: 'cv', x: x + C / 2, y: y + C / 2 }, s);
      t.style.fontSize = fs + 'px';
      if (color) t.style.fill = color;
      svg.appendChild(t);
    };
    txt(0, 0, G.add ? '+' : '·', 'var(--fg3)');
    order.forEach((g, i) => {
      txt(C * (i + 1), 0, G.name(g), 'var(--fg3)');
      txt(0, C * (i + 1), G.name(g), 'var(--fg3)');
    });
    order.forEach((a, i) => order.forEach((b, j) => {
      const v = G.op(a, b);
      svg.appendChild(S('rect', { x: C * (j + 1) + 1, y: C * (i + 1) + 1, width: C - 2, height: C - 2, rx: 2, style: 'fill: ' + fill(A.cls[v]) }));
      txt(C * (j + 1), C * (i + 1), G.name(v));
    }));
    // границы блоков «класс × класс»
    let at = 1;
    A.R.forEach((c, k) => {
      if (k) {
        svg.appendChild(S('line', { x1: C * at, y1: C, x2: C * at, y2: size, style: 'stroke: var(--fg3); stroke-width: 1.5' }));
        svg.appendChild(S('line', { x1: C, y1: C * at, x2: size, y2: C * at, style: 'stroke: var(--fg3); stroke-width: 1.5' }));
      }
      at += c.els.length;
    });
    return svg;
  }
  let body751 = null;

  const cosetName = (G, rep) => (rep === 0 ? 'H' : G.add ? 'H+' + G.name(rep) : 'H' + G.name(rep));

  MC.widget('normal-cosets', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.title1 });
    const st = { g: cfg.group || 'S3', s: cfg.sub === undefined ? 1 : cfg.sub, sel: null };
    const subWrap = H('div');
    const gSeg = F.seg(Object.keys(GROUPS).map((k) => ({ value: k, label: GROUPS[k].label })), st.g, (v) => {
      st.g = v;
      st.s = 0;
      st.sel = null;
      makeSubSeg();
      draw();
    }, T.group);
    function makeSubSeg() {
      const subs = GROUPS[st.g].subs;
      const seg = F.seg(subs.map((x, i) => ({ value: i, label: x.label })), st.s, (v) => {
        st.s = v;
        st.sel = null;
        draw();
      }, T.sub.replace(/\$/g, ''));
      subWrap.replaceChildren(seg.el);
    }
    fig.controls.append(gSeg.el, subWrap);
    const ro = F.readout(fig.readout, [
      { key: 'n', label: T.order },
      { key: 'h', label: T.sizeH },
      { key: 'k', label: T.index },
      { key: 'nrm', label: T.normal },
    ]);
    const body = H('div', { style: { padding: '4px 2px 8px', maxWidth: '100%', overflowX: 'auto' } });
    fig.plot.appendChild(body);
    let lastW = 0;
    window.addEventListener('resize', () => {
      if (Math.abs(body.clientWidth - lastW) > 8) draw();
    });

    function draw() {
      body751 = body;
      lastW = body.clientWidth;
      const { G, subs } = GROUPS[st.g];
      const Hs = subs[st.s].H;
      const A = analyse(G, Hs);
      const pick = (g) => () => {
        st.sel = st.sel === g ? null : g;
        draw();
      };
      const selR = st.sel === null ? null : new Set(A.rightOf(st.sel));
      const selL = st.sel === null ? null : new Set(A.leftOf(st.sel));
      const line = (list, selSet) => H('div', null, list.map((c) => box(c.els.map((x) => chip(G.name(x), A.cls[x], { on: selSet && selSet.has(x), onclick: pick(x) })))));
      const parts = [rowTitle(T.right), line(A.R, selR), rowTitle(T.left), line(A.L, selL), rowTitle(T.cayley), cayleySvg(G, A)];
      if (A.table) {
        const names = A.R.map((c) => cosetName(G, c.rep));
        const tbl = H('table', { class: 'optable', style: { marginTop: '6px' } },
          H('tr', null, H('th', null, G.add ? '+' : '·'), names.map((nm) => H('th', null, nm))),
          A.table.map((row, i) => H('tr', null, H('th', null, names[i]), row.map((k) => H('td', { class: k === 0 ? 'z' : null, style: { fontSize: '14px', width: 'auto', padding: '0 6px' } }, names[k])))));
        parts.push(rowTitle(T.quot), H('div', { class: 'table-wrap' }, tbl));
      }
      body.replaceChildren(...parts);
      ro.set('n', String(G.n));
      ro.set('h', String(Hs.length));
      ro.set('k', String(A.R.length));
      ro.set('nrm', A.witness ? T.no : T.yes, A.witness ? 'warm' : 'accent');
      let note = '';
      if (A.witness) {
        const [g, h, c] = A.witness;
        note += T.notNormal(G.name(g), G.name(h), G.name(c));
        if (A.bad) {
          const [P, Q, n] = A.bad;
          note += T.badProd(T.set(P.els.map(G.name)), T.set(Q.els.map(G.name)), n, Hs.length);
        }
      } else note += T.isNormal(G.n, A.R.length);
      if (st.sel === null) note += T.hint1;
      else {
        const rr = A.rightOf(st.sel);
        const ll = A.leftOf(st.sel);
        note += T.pick1(G.name(st.sel), T.set(rr.map(G.name)), T.set(ll.map(G.name)), rr.join() === ll.join());
      }
      fig.note.textContent = note;
    }
    makeSubSeg();
    draw();
  });

  /* ---------------- Рисунок 2: гомоморфизмы конечных групп. ---------------- */
  const PM = { n: 2, op: (i, j) => (i === j ? 0 : 1), name: (i) => (i ? '−1' : '1'), add: false }; // {1, −1}
  const parity = (p) => {
    let c = 0;
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) c++;
    return c % 2;
  };
  const S3list = [[0, 1, 2], [1, 0, 2], [2, 1, 0], [0, 2, 1], [1, 2, 0], [2, 0, 1]];
  const HOMS = {
    mod4: { label: '$k \\bmod 4$', G: Z12, G2: Zn(4), f: (k) => k % 4 },
    mul3: { label: '$k \\mapsto 3k$', G: Z12, G2: Z12, f: (k) => (3 * k) % 12 },
    sgn: { label: '$\\operatorname{sgn}$', G: S3, G2: PM, f: (i) => parity(S3list[i]) },
    det: { label: '$D_4 \\to \\{\\pm1\\}$', G: D4, G2: PM, f: (i) => (i >= 4 ? 1 : 0) },
    id: { label: '$\\mathrm{id}_{S_3}$', G: S3, G2: S3, f: (i) => i },
  };

  function homCheck(h) {
    const { G, G2, f } = h;
    for (let a = 0; a < G.n; a++) for (let b = 0; b < G.n; b++) if (f(G.op(a, b)) !== G2.op(f(a), f(b))) return false;
    return true;
  }

  MC.widget('kernel-map', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.title2 });
    const st = { h: cfg.hom || 'mod4', sel: null };
    const seg = F.seg(Object.keys(HOMS).map((k) => ({ value: k, label: HOMS[k].label })), st.h, (v) => {
      st.h = v;
      st.sel = null;
      draw();
    }, T.hom.replace(/\$/g, ''));
    fig.controls.append(seg.el);
    const ro = F.readout(fig.readout, [
      { key: 'n', label: T.order },
      { key: 'k', label: T.kernel },
      { key: 'i', label: T.image },
      { key: 'l', label: T.lagr },
    ]);
    const body = H('div', { style: { padding: '4px 2px 8px', maxWidth: '100%', overflowX: 'auto' } });
    fig.plot.appendChild(body);
    let lastW = 0;
    window.addEventListener('resize', () => {
      if (Math.abs(body.clientWidth - lastW) > 8) draw();
    });

    function draw() {
      lastW = body.clientWidth;
      const h = HOMS[st.h];
      const { G, G2, f } = h;
      const fibres = [...Array(G2.n).keys()].map((y) => [...Array(G.n).keys()].filter((a) => f(a) === y));
      const ker = fibres[0];
      const img = fibres.filter((x) => x.length).length;
      const selFib = st.sel === null ? null : new Set(fibres[f(st.sel)]);
      const W = Math.max(280, Math.min(620, (body.clientWidth || 620) - 4));
      const RH = 40;
      const maxLen = Math.max(...[...Array(G.n).keys()].map((a) => G.name(a).length));
      const CW = 14 + 9 * maxLen;
      const xr = W - 46;
      const height = RH * G2.n + 4;
      const svg = S('svg', { class: 'pl', viewBox: '0 0 ' + W + ' ' + height, width: W, height, role: 'img', 'aria-label': T.mapAria });
      fibres.forEach((els, y) => {
        const top = 2 + RH * y;
        const cy = top + RH / 2;
        if (y === 0) svg.appendChild(S('rect', { x: 0, y: top + 2, width: W, height: RH - 4, rx: 4, style: 'fill: var(--accent-soft)' }));
        else svg.appendChild(S('line', { x1: 0, y1: top, x2: W, y2: top, style: 'stroke: var(--line); stroke-width: 1' }));
        let x = 6;
        if (els.length) {
          els.forEach((a) => {
            const on = selFib && selFib.has(a);
            const g = S('g', { class: 'cell-g', tabindex: '0', role: 'button', 'aria-label': G.name(a) });
            g.appendChild(S('rect', { x, y: cy - 14, width: CW, height: 28, rx: 4, style: 'fill: var(--card); stroke: ' + (on ? 'var(--accent)' : y === 0 ? 'var(--accent-line)' : 'var(--line2)') + '; stroke-width: ' + (on ? 2 : 1.2) }));
            const t = S('text', { class: 'cv', x: x + CW / 2, y: cy }, G.name(a));
            t.style.fontSize = '15px';
            g.appendChild(t);
            const pick = () => {
              st.sel = st.sel === a ? null : a;
              draw();
            };
            g.addEventListener('click', pick);
            g.addEventListener('keydown', (ev) => {
              if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                pick();
              }
            });
            svg.appendChild(g);
            x += CW + 6;
          });
        } else {
          const t = S('text', { x: 8, y: cy, style: 'font-size: 13px; fill: var(--fg4); dominant-baseline: central' }, T.notHit);
          svg.appendChild(t);
          x = 8 + 7.2 * T.notHit.length;
        }
        const x1 = Math.min(x + 6, xr - 30);
        svg.appendChild(S('line', { x1, y1: cy, x2: xr - 12, y2: cy, style: 'stroke: ' + (els.length ? 'var(--fg3)' : 'var(--line2)') + '; stroke-width: 1.3' + (els.length ? '' : '; stroke-dasharray: 3 3') }));
        svg.appendChild(S('path', { d: 'M' + (xr - 12) + ' ' + (cy - 4) + ' L' + (xr - 5) + ' ' + cy + ' L' + (xr - 12) + ' ' + (cy + 4) + ' Z', style: 'fill: ' + (els.length ? 'var(--fg3)' : 'var(--line2)') }));
        const lab = S('text', { class: 'cv', x: xr + 20, y: cy }, G2.name(y));
        lab.style.fontSize = '17px';
        lab.style.fill = els.length ? (y === 0 ? 'var(--accent)' : 'var(--fg)') : 'var(--fg4)';
        svg.appendChild(lab);
      });
      body.replaceChildren(svg);
      ro.set('n', String(G.n));
      ro.set('k', String(ker.length), 'accent');
      ro.set('i', String(img));
      ro.set('l', G.n + ' = ' + ker.length + ' · ' + img);
      let note = (homCheck(h) ? T.homOk(G.n * G.n) : '') + T.rows + (img === G2.n ? T.onto : T.into(img));
      if (st.sel === null) note += T.hint2;
      else note += T.pick2(G.name(st.sel), T.set(fibres[f(st.sel)].map(G.name)), G2.name(f(st.sel)));
      fig.note.textContent = note;
    }
    draw();
  });

  if (typeof module !== 'undefined') module.exports = { analyse, GROUPS, HOMS, homCheck, S3, D4, Z12 };
})();
