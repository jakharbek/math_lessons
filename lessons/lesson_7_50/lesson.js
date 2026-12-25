/* Урок 7.50 «Подгруппы и смежные классы» (Куликов, гл. 10, § 2):
 * рисунок 1 — левые трансляции t_a(x) = ax и их композиция (теорема Кэли);
 * рисунок 2 — разбиение группы на правые (левые) смежные классы и |G| = |H|·k (теорема Лагранжа). */
(function () {
  'use strict';
  const F = MC.fig;
  const S = MC.svg;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      title1: 'Левые трансляции $t_a(x) = ax$',
      title2: 'Смежные классы и теорема Лагранжа',
      group: 'Группа',
      elA: 'элемент $a$',
      elB: 'элемент $b$',
      showComp: 'Показать $t_a \\circ t_b$',
      ta: '$t_a(e)$',
      fixed: 'неподвижных точек',
      ab: '$ab$',
      agree: '$t_a \\circ t_b = t_{ab}$',
      yes: 'да',
      no: 'нет',
      dash: '—',
      aria1: 'Схема левой трансляции группы',
      note1: (a, cnt) => 'Стрелки ведут каждый элемент $x$ в $' + a + '\\cdot x$. Каждый элемент нижнего ряда получен ровно один раз — $t_{' + a + '}$ есть подстановка. ' + (cnt ? 'Неподвижных точек нет: $ax = x$ только при $a = e$.' : 'Это тождественная подстановка $t_e = i_G$.'),
      note1c: (a, b, ab) => 'Сначала $t_{' + b + '}$ (верхние стрелки), потом $t_{' + a + '}$ (нижние): $x \\mapsto ' + b + '\\cdot x \\mapsto ' + a + '\\cdot(' + b + '\\cdot x)$. Итог совпадает с $t_{' + ab + '}$, так как $' + a + '\\cdot ' + b + ' = ' + ab + '$ — формула (1) предложения 2.2.',
      sub: 'Подгруппа $H$',
      side: 'Классы',
      right: 'правые $Hg$',
      left: 'левые $gH$',
      ordG: '$|G|$',
      ordH: '$|H|$',
      k: 'классов $k$',
      prod: '$|H| \\cdot k$',
      same: 'левые = правые',
      aria2: 'Разбиение группы на смежные классы',
      note2: (list, n, m, k, same) => 'Классы: ' + list + '. Каждый класс состоит из ' + m + ' элементов, классы не пересекаются и покрывают группу: ' + n + ' = ' + m + ' · ' + k + '. ' + (same ? 'Левые и правые классы по этой подгруппе совпадают.' : 'Левые классы по этой подгруппе отличаются от правых — переключите сторону и сравните.'),
      names: { z5: '$\\mathbf{Z}_5$', z12: '$\\mathbf{Z}_{12}$', u15: '$\\mathbf{Z}_{15}^*$', s3: '$\\mathscr{S}_3$', d4: '$D_4$', a4: '$A_4$' },
    },
    en: {
      fig: (n) => 'Figure ' + n,
      title1: 'Left translations $t_a(x) = ax$',
      title2: 'Cosets and Lagrange’s theorem',
      group: 'Group',
      elA: 'element $a$',
      elB: 'element $b$',
      showComp: 'Show $t_a \\circ t_b$',
      ta: '$t_a(e)$',
      fixed: 'fixed points',
      ab: '$ab$',
      agree: '$t_a \\circ t_b = t_{ab}$',
      yes: 'yes',
      no: 'no',
      dash: '—',
      aria1: 'Diagram of a left translation of a group',
      note1: (a, cnt) => 'The arrows send every element $x$ to $' + a + '\\cdot x$. Every element of the lower row is hit exactly once — $t_{' + a + '}$ is a permutation. ' + (cnt ? 'There are no fixed points: $ax = x$ only for $a = e$.' : 'This is the identity permutation $t_e = i_G$.'),
      note1c: (a, b, ab) => 'First $t_{' + b + '}$ (upper arrows), then $t_{' + a + '}$ (lower arrows): $x \\mapsto ' + b + '\\cdot x \\mapsto ' + a + '\\cdot(' + b + '\\cdot x)$. The result equals $t_{' + ab + '}$ because $' + a + '\\cdot ' + b + ' = ' + ab + '$ — formula (1) of proposition 2.2.',
      sub: 'Subgroup $H$',
      side: 'Cosets',
      right: 'right $Hg$',
      left: 'left $gH$',
      ordG: '$|G|$',
      ordH: '$|H|$',
      k: 'cosets $k$',
      prod: '$|H| \\cdot k$',
      same: 'left = right',
      aria2: 'Partition of a group into cosets',
      note2: (list, n, m, k, same) => 'Cosets: ' + list + '. Each coset has ' + m + ' elements; the cosets are disjoint and cover the group: ' + n + ' = ' + m + ' · ' + k + '. ' + (same ? 'Left and right cosets of this subgroup coincide.' : 'Left cosets of this subgroup differ from the right ones — switch the side and compare.'),
      names: { z5: '$\\mathbf{Z}_5$', z12: '$\\mathbf{Z}_{12}$', u15: '$\\mathbf{Z}_{15}^*$', s3: '$\\mathscr{S}_3$', d4: '$D_4$', a4: '$A_4$' },
    },
    uz: {
      fig: (n) => n + '-rasm',
      title1: 'Chap translatsiyalar $t_a(x) = ax$',
      title2: 'Qo‘shni sinflar va Lagranj teoremasi',
      group: 'Gruppa',
      elA: '$a$ element',
      elB: '$b$ element',
      showComp: '$t_a \\circ t_b$ ni ko‘rsatish',
      ta: '$t_a(e)$',
      fixed: 'qo‘zg‘almas nuqtalar',
      ab: '$ab$',
      agree: '$t_a \\circ t_b = t_{ab}$',
      yes: 'ha',
      no: 'yo‘q',
      dash: '—',
      aria1: 'Gruppaning chap translatsiyasi sxemasi',
      note1: (a, cnt) => 'Strelkalar har bir $x$ elementni $' + a + '\\cdot x$ ga olib boradi. Pastki qatordagi har bir element roppa-rosa bir marta hosil bo‘ladi — $t_{' + a + '}$ o‘rniga qo‘yishdir. ' + (cnt ? 'Qo‘zg‘almas nuqtalar yo‘q: $ax = x$ faqat $a = e$ bo‘lganda bajariladi.' : 'Bu ayniy o‘rniga qo‘yish $t_e = i_G$.'),
      note1c: (a, b, ab) => 'Avval $t_{' + b + '}$ (yuqori strelkalar), so‘ng $t_{' + a + '}$ (pastki strelkalar): $x \\mapsto ' + b + '\\cdot x \\mapsto ' + a + '\\cdot(' + b + '\\cdot x)$. Natija $t_{' + ab + '}$ bilan bir xil, chunki $' + a + '\\cdot ' + b + ' = ' + ab + '$ — 2.2-tasdiqning (1) formulasi.',
      sub: '$H$ qism gruppa',
      side: 'Sinflar',
      right: 'o‘ng $Hg$',
      left: 'chap $gH$',
      ordG: '$|G|$',
      ordH: '$|H|$',
      k: 'sinflar soni $k$',
      prod: '$|H| \\cdot k$',
      same: 'chap = o‘ng',
      aria2: 'Gruppaning qo‘shni sinflarga bo‘laklanishi',
      note2: (list, n, m, k, same) => 'Sinflar: ' + list + '. Har bir sinf ' + m + ' ta elementdan iborat; sinflar kesishmaydi va gruppani qoplaydi: ' + n + ' = ' + m + ' · ' + k + '. ' + (same ? 'Bu qism gruppa bo‘yicha chap va o‘ng sinflar bir xil.' : 'Bu qism gruppa bo‘yicha chap sinflar o‘ngdagilardan farq qiladi — tomonni almashtirib solishtiring.'),
      names: { z5: '$\\mathbf{Z}_5$', z12: '$\\mathbf{Z}_{12}$', u15: '$\\mathbf{Z}_{15}^*$', s3: '$\\mathscr{S}_3$', d4: '$D_4$', a4: '$A_4$' },
    },
  });

  /* ---------- Группы: элементы — индексы 0…N−1, op(i, j) — индекс произведения i·j ---------- */
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  /** Композиция по Куликову: (f∘g)(x) = f(g(x)) — сначала g. */
  const comp = (f, g) => g.map((x) => f[x]);
  /** Запись подстановки независимыми циклами (элементы 1…n); тождественная — e. */
  function cycles(p) {
    const seen = new Set();
    let out = '';
    for (let i = 0; i < p.length; i++) {
      if (seen.has(i) || p[i] === i) continue;
      let c = '';
      let j = i;
      while (!seen.has(j)) {
        seen.add(j);
        c += String(j + 1);
        j = p[j];
      }
      out += '(' + c + ')';
    }
    return out || 'e';
  }
  function fromPerms(perms, names) {
    const key = (p) => p.join(',');
    const pos = new Map(perms.map((p, i) => [key(p), i]));
    return { N: perms.length, name: (i) => (names ? names[i] : cycles(perms[i])), op: (i, j) => pos.get(key(comp(perms[i], perms[j]))) };
  }
  function allPerms(n) {
    if (n === 1) return [[0]];
    const out = [];
    for (const p of allPerms(n - 1)) for (let k = 0; k <= p.length; k++) out.push([...p.slice(0, k), n - 1, ...p.slice(k)]);
    return out;
  }
  const sign = (p) => {
    let s = 1;
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) s = -s;
    return s;
  };
  const rot = (n, k) => [...Array(n).keys()].map((i) => (i + k) % n);
  const byCycles = (list) => list.slice().sort((a, b) => cycles(a).length - cycles(b).length || (cycles(a) < cycles(b) ? -1 : 1));

  const GROUPS = {
    z5: () => ({ N: 5, name: String, op: (i, j) => (i + j) % 5 }),
    z12: () => ({ N: 12, name: String, op: (i, j) => (i + j) % 12 }),
    u15: () => {
      const els = [...Array(15).keys()].filter((k) => k > 0 && gcd(k, 15) === 1);
      return { N: els.length, name: (i) => String(els[i]), op: (i, j) => els.indexOf((els[i] * els[j]) % 15) };
    },
    s3: () => fromPerms(byCycles(allPerms(3))),
    d4: () => fromPerms([rot(4, 0), rot(4, 1), rot(4, 2), rot(4, 3), [0, 3, 2, 1], [2, 1, 0, 3], [3, 2, 1, 0], [1, 0, 3, 2]], ['r₀', 'r₁', 'r₂', 'r₃', 'd₁', 'd₂', 'h', 'v']),
    a4: () => fromPerms(byCycles(allPerms(4).filter((p) => sign(p) === 1))),
  };

  function table(G) {
    const t = [];
    for (let i = 0; i < G.N; i++) {
      t.push([]);
      for (let j = 0; j < G.N; j++) t[i].push(G.op(i, j));
    }
    const range = [...Array(G.N).keys()];
    const e = range.find((x) => range.every((a) => t[a][x] === a));
    return { t, e };
  }

  /** Все подгруппы перебором подмножеств (группы рисунка — не больше 12 элементов). */
  function subgroups(G, t, e) {
    const N = G.N;
    const out = [];
    for (let mask = 1; mask < 1 << N; mask++) {
      if (!(mask & (1 << e))) continue;
      let ok = true;
      for (let i = 0; i < N && ok; i++) {
        if (!(mask & (1 << i))) continue;
        for (let j = 0; j < N && ok; j++) if (mask & (1 << j) && !(mask & (1 << t[i][j]))) ok = false;
      }
      if (ok) out.push([...Array(N).keys()].filter((i) => mask & (1 << i)));
    }
    out.sort((a, b) => a.length - b.length);
    return out;
  }

  /** Подпись подгруппы: {e}, G или ⟨образующие⟩ (одного или двух элементов). */
  function subLabel(G, t, e, H) {
    if (H.length === 1) return '{' + G.name(e) + '}';
    if (H.length === G.N) return 'G';
    const gen = (gs) => {
      const s = new Set([e, ...gs]);
      let grow = true;
      while (grow) {
        grow = false;
        for (const x of [...s]) for (const y of [...s]) if (!s.has(t[x][y])) { s.add(t[x][y]); grow = true; }
      }
      return s.size;
    };
    for (const a of H) if (gen([a]) === H.length) return '⟨' + G.name(a) + '⟩';
    for (const a of H) for (const b of H) if (a < b && gen([a, b]) === H.length) return '⟨' + G.name(a) + ', ' + G.name(b) + '⟩';
    return '{' + H.map(G.name).join(', ') + '}';
  }

  /** Смежные классы: правые Hg = {hg} или левые gH = {gh}; в порядке первого представителя. */
  function cosets(G, t, H, side) {
    const seen = new Set();
    const out = [];
    for (let g = 0; g < G.N; g++) {
      if (seen.has(g)) continue;
      const c = H.map((h) => (side === 'right' ? t[h][g] : t[g][h]));
      c.forEach((x) => seen.add(x));
      out.push({ rep: g, els: c });
    }
    return out;
  }

  const width = (el) => Math.max(300, Math.min(720, el.clientWidth || 640));
  function onResize(el, fn) {
    let last = width(el);
    let timer = null;
    window.addEventListener('resize', () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        const w = width(el);
        if (Math.abs(w - last) > 4) {
          last = w;
          fn();
        }
      }, 120);
    });
  }

  /* ---------- Рисунок 1: левые трансляции ---------- */
  MC.widget('cayley-translations', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.title1 });
    const keys = cfg.groups || ['z5', 's3', 'd4'];
    const st = { g: cfg.group || 's3', a: 1, b: 2, comp: false };
    let G = null;
    let tb = null;
    let svg = null;
    const box = MC.h('div');
    box.style.display = 'flex';
    box.style.flexDirection = 'column';
    box.style.gap = '10px';
    box.style.flex = '1 1 100%';
    const gSeg = F.seg(keys.map((k) => ({ value: k, label: T.names[k] })), st.g, (v) => {
      st.g = v;
      st.a = 1;
      st.b = 2;
      setup();
    }, T.group);
    const aWrap = MC.h('div');
    const bWrap = MC.h('div');
    const cmp = F.check(T.showComp, st.comp, (v) => {
      st.comp = v;
      bWrap.style.display = v ? '' : 'none';
      draw();
    });
    box.append(gSeg.el, aWrap, cmp.el, bWrap);
    fig.controls.append(box);
    const ro = F.readout(fig.readout, [
      { key: 'ta', label: T.ta },
      { key: 'fixed', label: T.fixed },
      { key: 'ab', label: T.ab },
      { key: 'agree', label: T.agree },
    ]);

    function elSeg(label, value, on) {
      const s = F.seg([...Array(G.N).keys()].map((i) => ({ value: i, label: G.name(i) })), value, on, label);
      const wrap = MC.h('div', { class: 'ctl' }, MC.h('span', null, F.rich(label)), s.el);
      wrap.style.flexWrap = 'wrap';
      wrap.style.alignItems = 'center';
      return wrap;
    }

    function setup() {
      G = GROUPS[st.g]();
      tb = table(G);
      st.a = Math.min(st.a, G.N - 1);
      st.b = Math.min(st.b, G.N - 1);
      aWrap.replaceChildren(elSeg(T.elA, st.a, (v) => { st.a = v; draw(); }));
      bWrap.replaceChildren(elSeg(T.elB, st.b, (v) => { st.b = v; draw(); }));
      bWrap.style.display = st.comp ? '' : 'none';
      draw();
    }

    function arrow(x1, y1, x2, y2, cls) {
      svg.appendChild(S('line', { class: 'arrow ' + cls, x1, y1, x2, y2 }));
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const L = 8;
      const p = (s) => [x2 - L * Math.cos(ang + s), y2 - L * Math.sin(ang + s)];
      const [l, r] = [p(0.45), p(-0.45)];
      svg.appendChild(S('path', { class: 'arrow ' + cls, d: 'M' + l.join(',') + ' L' + x2 + ',' + y2 + ' L' + r.join(',') }));
    }

    /** Имя элемента для формулы: индексы ₀…₃ становятся _{0}…_{3}, остальное как есть. */
    const tex = (i) => G.name(i).replace(/[₀-₉]/g, (d) => '_{' + (d.charCodeAt(0) - 8320) + '}');

    function draw() {
      const { t, e } = tb;
      const N = G.N;
      const W = width(fig.plot);
      const step = W / N;
      const rows = st.comp ? 3 : 2;
      const gap = 92;
      const top = 22;
      const H = top * 2 + gap * (rows - 1);
      if (svg) svg.remove();
      svg = S('svg', { class: 'pl', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': T.aria1 });
      svg.style.maxWidth = '100%';
      svg.style.height = 'auto';
      const X = (i) => step * (i + 0.5);
      const Y = (r) => top + gap * r;
      const fs = (s) => (s.length > 4 || step < 44 ? 12 : s.length > 2 ? 14 : 16) + 'px';
      const label = (i, r, cls) => {
        const s = G.name(i);
        const node = S('text', { class: 'lbl ' + cls, x: X(i), y: Y(r), 'text-anchor': 'middle', 'dominant-baseline': 'central' }, s);
        node.style.fontStyle = 'normal';
        node.style.fontSize = fs(s);
        svg.appendChild(node);
      };
      const maps = st.comp ? [(x) => t[st.b][x], (x) => t[st.a][x]] : [(x) => t[st.a][x]];
      const classes = st.comp ? ['warm', 'accent'] : ['accent'];
      // в каждом ряду элементы стоят в одном и том же порядке: стрелка ряда r ведёт x в f(x)
      maps.forEach((f, r) => {
        for (let x = 0; x < N; x++) arrow(X(x), Y(r) + 12, X(f(x)), Y(r + 1) - 13, classes[r]);
      });
      for (let r = 0; r < rows; r++) for (let i = 0; i < N; i++) label(i, r, i === e && r === 0 ? 'accent' : 'ink');
      fig.plot.appendChild(svg);
      const a = st.a;
      const fixedCnt = [...Array(N).keys()].filter((x) => t[a][x] === x).length;
      ro.set('ta', G.name(t[a][e]), 'accent');
      ro.set('fixed', String(fixedCnt));
      if (st.comp) {
        const ab = t[st.a][st.b];
        const ok = [...Array(N).keys()].every((x) => t[st.a][t[st.b][x]] === t[ab][x]);
        ro.set('ab', G.name(ab));
        ro.set('agree', ok ? T.yes : T.no, ok ? 'accent' : 'warm');
        fig.note.replaceChildren(F.rich(T.note1c(tex(st.a), tex(st.b), tex(ab))));
      } else {
        ro.set('ab', T.dash);
        ro.set('agree', T.dash);
        fig.note.replaceChildren(F.rich(T.note1(tex(a), fixedCnt === 0)));
      }
    }

    setup();
    onResize(fig.plot, draw);
  });

  /* ---------- Рисунок 2: смежные классы ---------- */
  MC.widget('coset-split', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.title2 });
    const keys = cfg.groups || ['z12', 'u15', 's3', 'd4', 'a4'];
    const st = { g: cfg.group || 's3', h: 1, side: 'right' };
    let G = null;
    let tb = null;
    let subs = [];
    let svg = null;
    const box = MC.h('div');
    box.style.display = 'flex';
    box.style.flexDirection = 'column';
    box.style.gap = '10px';
    box.style.flex = '1 1 100%';
    const gSeg = F.seg(keys.map((k) => ({ value: k, label: T.names[k] })), st.g, (v) => {
      st.g = v;
      st.h = 1;
      setup();
    }, T.group);
    const hWrap = MC.h('div');
    const sideSeg = F.seg([{ value: 'right', label: T.right }, { value: 'left', label: T.left }], st.side, (v) => {
      st.side = v;
      draw();
    }, T.side);
    box.append(gSeg.el, hWrap, sideSeg.el);
    fig.controls.append(box);
    const ro = F.readout(fig.readout, [
      { key: 'n', label: T.ordG },
      { key: 'm', label: T.ordH },
      { key: 'k', label: T.k },
      { key: 'prod', label: T.prod },
      { key: 'same', label: T.same },
    ]);

    function setup() {
      G = GROUPS[st.g]();
      tb = table(G);
      subs = subgroups(G, tb.t, tb.e);
      if (st.h >= subs.length) st.h = 1;
      const s = F.seg(subs.map((H, i) => ({ value: i, label: subLabel(G, tb.t, tb.e, H) })), st.h, (v) => {
        st.h = v;
        draw();
      }, T.sub);
      const wrap = MC.h('div', { class: 'ctl' }, MC.h('span', null, F.rich(T.sub)), s.el);
      wrap.style.flexWrap = 'wrap';
      wrap.style.alignItems = 'center';
      hWrap.replaceChildren(wrap);
      draw();
    }

    function draw() {
      const { t } = tb;
      const H = subs[st.h];
      const cs = cosets(G, t, H, st.side);
      const other = cosets(G, t, H, st.side === 'right' ? 'left' : 'right');
      const norm = (list) => list.map((c) => c.els.slice().sort((a, b) => a - b).join(',')).sort().join('|');
      const same = norm(cs) === norm(other);
      const W = width(fig.plot);
      const m = H.length;
      const k = cs.length;
      const labW = Math.min(110, W * 0.26);
      const longest = Math.max(...[...Array(G.N).keys()].map((i) => G.name(i).length));
      const minCell = Math.max(30, longest * 8 + 10);
      const perRow = Math.max(1, Math.min(m, Math.floor((W - labW - 8) / minCell)));
      const lines = Math.ceil(m / perRow);
      const cell = Math.min(64, (W - labW - 8) / perRow);
      const lineH = 34;
      const rowH = lineH * lines + 8;
      const Ht = rowH * k + 4;
      if (svg) svg.remove();
      svg = S('svg', { class: 'pl', viewBox: '0 0 ' + W + ' ' + Ht, width: W, height: Ht, role: 'img', 'aria-label': T.aria2 });
      svg.style.maxWidth = '100%';
      svg.style.height = 'auto';
      cs.forEach((c, r) => {
        const y = 4 + r * rowH;
        const isH = c.els.includes(tb.e);
        const repName = G.name(c.rep);
        const lab = isH ? 'H' : st.side === 'right' ? 'H·' + repName : repName + '·H';
        const lt = S('text', { class: 'lbl ' + (isH ? 'accent' : 'ink'), x: labW - 8, y: y + rowH / 2 - 4, 'text-anchor': 'end', 'dominant-baseline': 'central' }, lab);
        lt.style.fontStyle = 'normal';
        lt.style.fontSize = (lab.length > 8 ? 12 : 14) + 'px';
        svg.appendChild(lt);
        c.els.forEach((x, idx) => {
          const j = idx % perRow;
          const ln = Math.floor(idx / perRow);
          const cx = labW + j * cell;
          const cy = y + ln * lineH;
          const rect = S('rect', { class: 'cell', x: cx + 2, y: cy + 2, width: cell - 4, height: lineH - 6, rx: 4 });
          if (isH) rect.style.fill = 'var(--accent-soft)';
          else if (r % 2) rect.style.fill = 'var(--warm-soft)';
          svg.appendChild(rect);
          const s = G.name(x);
          const tx = S('text', { class: 'cv', x: cx + cell / 2, y: cy + lineH / 2 - 1 }, s);
          tx.style.fontSize = (s.length > 4 || cell < 40 ? 12 : s.length > 2 ? 14 : 16) + 'px';
          if (isH) tx.style.fill = 'var(--accent)';
          svg.appendChild(tx);
        });
      });
      fig.plot.appendChild(svg);
      ro.set('n', String(G.N));
      ro.set('m', String(m));
      ro.set('k', String(k));
      ro.set('prod', String(m * k), m * k === G.N ? 'accent' : 'warm');
      ro.set('same', same ? T.yes : T.no, same ? 'accent' : 'warm');
      const list = cs.map((c) => '{' + c.els.map(G.name).join(', ') + '}').join(', ');
      fig.note.textContent = T.note2(list, G.N, m, k, same);
    }

    setup();
    onResize(fig.plot, draw);
  });

  if (typeof module !== 'undefined') module.exports = { GROUPS, table, subgroups, cosets, cycles };
})();
