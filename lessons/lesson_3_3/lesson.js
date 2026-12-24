/* Урок 3.3 «Умножение матриц»: два преобразования подряд и порядок (mul-compose), четыре взгляда
 * на произведение по схеме Фалька (mul-views), цена порядка скобок (mul-cost).
 * Чистые вычисления рисунков — MC.mulLesson; их проверяет tests/js/lessons_vectors.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;

  /* ------------------------------------- вычисления ------------------------------------- */
  /** Произведение матриц: A — m × n, B — n × p; null, если размеры не подходят. */
  const mul = (A, B) => (A[0].length !== B.length ? null : A.map((row) => B[0].map((_, j) => row.reduce((s, v, k) => s + v * B[k][j], 0))));
  const apply = (A, x) => A.map((row) => row.reduce((s, v, k) => s + v * x[k], 0));
  const transpose = (A) => A[0].map((_, j) => A.map((row) => row[j]));
  const same = (A, B) => A.every((row, i) => row.every((v, j) => Math.abs(v - B[i][j]) < 1e-9));
  /** Преобразования рисунка 1. */
  const MAPS = {
    rot: [[0, -1], [1, 0]],
    shear: [[1, 1], [0, 1]],
    stretch: [[2, 0], [0, 0.5]],
    refl: [[0, 1], [1, 0]],
    proj: [[1, 0], [0, 0]],
  };
  /** Промежуточный кадр: поворот идёт по дуге, остальные — по прямой от I к матрице. u от 0 до 1. */
  const partial = (key, u) => {
    if (key === 'rot') {
      const f = (Math.PI / 2) * u;
      return [[Math.cos(f), -Math.sin(f)], [Math.sin(f), Math.cos(f)]];
    }
    const M = MAPS[key];
    return [[1 + u * (M[0][0] - 1), u * M[0][1]], [u * M[1][0], 1 + u * (M[1][1] - 1)]];
  };
  /** Пример 2 × 3 на 3 × 2 — рисунок 2 и текст урока. */
  const EX = { A: [[1, 2, 0], [3, -1, 2]], B: [[2, 1], [0, 3], [1, -1]] };
  /** Слой k произведения: k-й столбец A на k-ю строку B. */
  const layer = (A, B, k) => A.map((row) => B[k].map((v) => row[k] * v));
  /** Число умножений для A (m × n), B (n × p), C (p × q) при двух расстановках скобок. */
  const cost = (m, n, p, q) => ({ left: [m * n * p, m * p * q], right: [n * p * q, m * n * q] });
  MC.mulLesson = { mul, apply, transpose, same, MAPS, partial, EX, layer, cost };
  if (!MC.widget || !MC.Plot) return;

  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;
  const S = MC.svg;
  const R = String.raw;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      c: {
        kicker: 'Рисунок 1', title: 'Два преобразования подряд', aria: 'Фигура после двух преобразований, выполненных по очереди',
        first: 'Сначала $B$', second: 'Потом $A$', swap: 'Поменять местами',
        maps: { rot: 'Поворот 90°', shear: 'Сдвиг', stretch: 'Растяжение', refl: 'Отражение', proj: 'Проекция' },
        firstAria: 'Первое преобразование, матрица B', secondAria: 'Второе преобразование, матрица A',
        st1: (n) => '$B$: ' + n, st2: (n) => '$A$: ' + n,
        d1: 'Стрелки $\\mathbf{e}_1$ и $\\mathbf{e}_2$ переходят в столбцы матрицы $B$.',
        d2: 'Вторая матрица действует на то, что получилось после первой. Стрелки приходят в столбцы матрицы $AB$.',
        diff: 'Бирюзовый контур — те же действия в другом порядке, BA. Фигуры не совпали: AB ≠ BA.',
        eq: 'Другой порядок дал ту же фигуру: для этой пары AB = BA.',
        run: 'Идёт преобразование: бледный контур — исходная буква F.',
      },
      v: {
        kicker: 'Рисунок 2', title: 'Одно произведение, четыре взгляда', aria: 'Матрицы A, B и произведение AB: участвующие клетки выделены',
        modes: { cell: 'Клетка', col: 'Столбец', row: 'Строка', layer: 'Слой' }, modeAria: 'Взгляд на произведение',
        prev: 'Назад', next: 'Дальше', of: (i, n) => i + ' из ' + n,
        cell: 'Строка матрицы A встречается со столбцом матрицы B: попарные произведения складываются в одно число.',
        col: 'Столбец AB — комбинация столбцов A; коэффициенты стоят в столбце B.',
        row: 'Строка AB — комбинация строк B; коэффициенты стоят в строке A.',
        layer: 'Столбец A на строку B — это целая таблица. Таких слоёв три: столько столбцов у A и строк у B. В клетках AB — сумма слоёв, взятых до сих пор.',
        layerEnd: 'Все три слоя сложены: в клетках стоит произведение AB.',
        pick: (i, j) => 'Элемент AB: строка ' + i + ', столбец ' + j,
      },
      k: {
        kicker: 'Рисунок 3', title: 'Скобки меняют цену, а не ответ', aria: 'Число умножений при двух расстановках скобок',
        presets: { vec: 'Вектор справа', narrow: 'Узкое место', same: 'Все размеры равны' }, presetAria: 'Готовые размеры',
        sizes: (m, n, p, q) => 'A: ' + m + '×' + n + '   B: ' + n + '×' + p + '   C: ' + p + '×' + q,
        one: '1-е умножение', two: '2-е умножение', ratio: 'во сколько раз дешевле',
        l: '$(AB)C$, умножений', r: '$A(BC)$, умножений',
        left: (k, w) => 'Выгоднее сначала AB: в ' + k + ' ' + w + ' меньше умножений. Ответ одинаковый.',
        right: (k, w) => 'Выгоднее сначала BC: в ' + k + ' ' + w + ' меньше умножений. Ответ одинаковый.',
        eq: 'Обе расстановки стоят одинаково.', times: (k) => k + '×',
      },
    },
    en: {
      c: {
        kicker: 'Figure 1', title: 'Two transformations in a row', aria: 'A shape after two transformations performed one after the other',
        first: 'First $B$', second: 'Then $A$', swap: 'Swap them',
        maps: { rot: 'Rotation 90°', shear: 'Shear', stretch: 'Stretch', refl: 'Reflection', proj: 'Projection' },
        firstAria: 'The first transformation, matrix B', secondAria: 'The second transformation, matrix A',
        st1: (n) => '$B$: ' + n.toLowerCase(), st2: (n) => '$A$: ' + n.toLowerCase(),
        d1: 'The arrows $\\mathbf{e}_1$ and $\\mathbf{e}_2$ move to the columns of the matrix $B$.',
        d2: 'The second matrix acts on what the first one produced. The arrows arrive at the columns of the matrix $AB$.',
        diff: 'The teal outline is the same two steps in the other order, BA. The shapes differ: AB ≠ BA.',
        eq: 'The other order gives the same shape: for this pair AB = BA.',
        run: 'The transformation is running: the pale outline is the original letter F.',
      },
      v: {
        kicker: 'Figure 2', title: 'One product, four views', aria: 'Matrices A, B and the product AB with the participating cells highlighted',
        modes: { cell: 'Cell', col: 'Column', row: 'Row', layer: 'Layer' }, modeAria: 'View of the product',
        prev: 'Back', next: 'Next', of: (i, n) => i + ' of ' + n,
        cell: 'A row of A meets a column of B: the pairwise products add up to one number.',
        col: 'A column of AB is a combination of the columns of A; the coefficients are in the column of B.',
        row: 'A row of AB is a combination of the rows of B; the coefficients are in the row of A.',
        layer: 'A column of A times a row of B is a whole table. There are three such layers, as many as A has columns and B has rows. The cells of AB hold the sum of the layers taken so far.',
        layerEnd: 'All three layers are added: the cells hold the product AB.',
        pick: (i, j) => 'Entry of AB: row ' + i + ', column ' + j,
      },
      k: {
        kicker: 'Figure 3', title: 'Brackets change the cost, not the answer', aria: 'The number of multiplications for two placements of brackets',
        presets: { vec: 'Vector on the right', narrow: 'Bottleneck', same: 'All sizes equal' }, presetAria: 'Preset sizes',
        sizes: (m, n, p, q) => 'A: ' + m + '×' + n + '   B: ' + n + '×' + p + '   C: ' + p + '×' + q,
        one: '1st product', two: '2nd product', ratio: 'times cheaper',
        l: '$(AB)C$, multiplications', r: '$A(BC)$, multiplications',
        left: (k) => 'It is cheaper to compute AB first: ' + k + ' times fewer multiplications. The answer is the same.',
        right: (k) => 'It is cheaper to compute BC first: ' + k + ' times fewer multiplications. The answer is the same.',
        eq: 'Both placements cost the same.', times: (k) => k + '×',
      },
    },
    uz: {
      c: {
        kicker: '1-rasm', title: 'Ketma-ket ikki almashtirish', aria: 'Navbat bilan bajarilgan ikki almashtirishdan keyingi shakl',
        first: 'Avval $B$', second: 'Keyin $A$', swap: 'O‘rnini almashtirish',
        maps: { rot: '90° burish', shear: 'Siljitish', stretch: 'Cho‘zish', refl: 'Aks ettirish', proj: 'Proyeksiya' },
        firstAria: 'Birinchi almashtirish, B matritsa', secondAria: 'Ikkinchi almashtirish, A matritsa',
        st1: (n) => '$B$: ' + n, st2: (n) => '$A$: ' + n,
        d1: '$\\mathbf{e}_1$ va $\\mathbf{e}_2$ strelkalar $B$ matritsaning ustunlariga o‘tadi.',
        d2: 'Ikkinchi matritsa birinchisidan keyin hosil bo‘lgan narsaga ta’sir qiladi. Strelkalar $AB$ matritsaning ustunlariga keladi.',
        diff: 'Firuza kontur — o‘sha amallar boshqa tartibda, BA. Shakllar mos kelmadi: AB ≠ BA.',
        eq: 'Boshqa tartib o‘sha shaklni berdi: bu juft uchun AB = BA.',
        run: 'Almashtirish ketmoqda: xira kontur — dastlabki F harfi.',
      },
      v: {
        kicker: '2-rasm', title: 'Bitta ko‘paytma, to‘rt nigoh', aria: 'A, B matritsalar va AB ko‘paytma: qatnashayotgan kataklar ajratilgan',
        modes: { cell: 'Katak', col: 'Ustun', row: 'Satr', layer: 'Qatlam' }, modeAria: 'Ko‘paytmaga nigoh',
        prev: 'Orqaga', next: 'Keyingi', of: (i, n) => i + ' / ' + n,
        cell: 'A ning satri B ning ustuni bilan uchrashadi: juft ko‘paytmalar qo‘shilib, bitta son beradi.',
        col: 'AB ning ustuni — A ustunlarining kombinatsiyasi; koeffitsiyentlar B ning ustunida turadi.',
        row: 'AB ning satri — B satrlarining kombinatsiyasi; koeffitsiyentlar A ning satrida turadi.',
        layer: 'A ning ustunini B ning satriga ko‘paytirsak, butun jadval chiqadi. Bunday qatlam uchta: A ning ustunlari va B ning satrlari shuncha. AB kataklarida — shu paytgacha olingan qatlamlar yig‘indisi.',
        layerEnd: 'Uchala qatlam qo‘shildi: kataklarda AB ko‘paytma turibdi.',
        pick: (i, j) => 'AB elementi: ' + i + '-satr, ' + j + '-ustun',
      },
      k: {
        kicker: '3-rasm', title: 'Qavslar narxni o‘zgartiradi, javobni emas', aria: 'Qavslarning ikki xil qo‘yilishida ko‘paytirishlar soni',
        presets: { vec: 'O‘ngda vektor', narrow: 'Tor joy', same: 'O‘lchamlar teng' }, presetAria: 'Tayyor o‘lchamlar',
        sizes: (m, n, p, q) => 'A: ' + m + '×' + n + '   B: ' + n + '×' + p + '   C: ' + p + '×' + q,
        one: '1-ko‘paytirish', two: '2-ko‘paytirish', ratio: 'necha marta arzon',
        l: '$(AB)C$, ko‘paytirish', r: '$A(BC)$, ko‘paytirish',
        left: (k) => 'Avval AB ni hisoblash foydaliroq: ko‘paytirishlar ' + k + ' marta kam. Javob bir xil.',
        right: (k) => 'Avval BC ni hisoblash foydaliroq: ko‘paytirishlar ' + k + ' marta kam. Javob bir xil.',
        eq: 'Ikkala qo‘yilish bir xil turadi.', times: (k) => k + '×',
      },
    },
  });

  /* ------------------------------------- общие части ------------------------------------- */
  const widthOf = (fig) => U.clamp(Math.round(fig.plot.clientWidth || 720), 320, 720);
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  const num = (v) => String(Number(v.toFixed(2))).replace('.', MC.lang === 'en' ? '.' : '{,}');
  const matTex = (M) => R`\begin{pmatrix}` + M.map((r) => r.map(num).join(' & ')).join(R` \\ `) + R`\end{pmatrix}`;
  /** Строка формул под рисунком; перерисовывается, только если формула изменилась. */
  function texLine(fig) {
    const box = H('div', { class: 'fig-tex' });
    box.style.cssText = 'position:relative;overflow-x:auto;overflow-y:hidden;padding:4px 0;color:var(--fg);font-size:' + (widthOf(fig) < 520 ? '.86em' : '1em');
    fig.readout.before(box);
    let last = null;
    return (lines) => {
      const key = lines.join('|');
      if (key === last) return;
      last = key;
      box.replaceChildren(...lines.map((s) => {
        const d = H('div', null, F.rich('$' + s + '$'));
        d.style.cssText = 'padding:4px 0;white-space:nowrap';
        return d;
      }));
    };
  }

  /* ==================== рисунок 1: композиция и порядок ==================== */
  MC.widget('mul-compose', (el) => {
    const t = T.c;
    const fig = F.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig);
    const plot = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.58 : 0.5)), x: [-5, 5], y: [-2.1, 2.9], equal: true, label: t.aria, margin: { l: 8, r: 8, t: 8, b: 8 } });
    plot.axes({ labels: false });
    const FLAG = [[0, 0], [0, 1.5], [0.9, 1.5], [0.9, 1.2], [0.3, 1.2], [0.3, 0.9], [0.7, 0.9], [0.7, 0.6], [0.3, 0.6], [0.3, 0]];
    let first = 'rot';
    let second = 'shear';
    let frame = null;
    const opts = Object.keys(MAPS).map((k) => ({ value: k, label: t.maps[k] }));
    const s1 = F.seg(opts, first, (k) => { first = k; restart(); }, t.firstAria);
    const s2 = F.seg(opts, second, (k) => { second = k; restart(); }, t.secondAria);
    const swap = F.button(null, t.swap, () => {
      [first, second] = [second, first];
      s1.set(first);
      s2.set(second);
      restart();
    });
    const line = (label, seg) => {
      const d = H('div', { class: 'row' }, H('span', null, F.rich(label)), seg.el);
      d.style.cssText = 'flex:1 1 100%;display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;font-size:14px;color:var(--fg2)';
      return d;
    };
    const stages = () => [
      { key: 'b', label: t.st1(t.maps[first]), dur: 1.8, detail: t.d1 },
      { key: 'a', label: t.st2(t.maps[second]), dur: 1.8, detail: t.d2 },
    ];
    const tl = MC.anim.timeline({ host: el, stages: stages(), paint: (s) => { frame = s; draw(); } });
    fig.controls.append(line(t.first, s1), line(t.second, s2), swap, tl.el);
    const tex = texLine(fig);
    fig.readout.remove();
    function restart() {
      tl.setStages(stages());
      tl.playFrom('b');
      if (!frame || frame.done) tl.paint();
    }
    function draw() {
      const s = frame;
      const A = MAPS[second];
      const B = MAPS[first];
      const u = s.done ? 1 : s.e;
      const M = s.done || s.key === 'a' ? mul(partial(second, u), B) : partial(first, u);
      const at = (K, p) => apply(K, p);
      plot.clear('main');
      plot.polygon(FLAG, 'poly faint', 'main');
      const ab = mul(A, B);
      const ba = mul(B, A);
      if (s.done && !same(ab, ba)) plot.path(FLAG.concat([FLAG[0]]).map((p) => at(ba, p)), 'curve teal dash thin');
      plot.polygon(FLAG.map((p) => at(M, p)), 'poly', 'main');
      const E1 = at(M, [1, 0]);
      const E2 = at(M, [0, 1]);
      const name = (P, str, cls) => plot.text(P[0], P[1], str, 'lbl ' + cls, { dx: P[0] < -0.01 ? -9 : 9, dy: P[1] < -0.01 ? 17 : -8, anchor: P[0] < -0.01 ? 'end' : 'start', layer: 'main' });
      if (Math.hypot(...E1) > 0.06) {
        plot.arrow(0, 0, E1[0], E1[1], 'accent', 'main');
        name(E1, 'e₁', 'accent');
      }
      if (Math.hypot(...E2) > 0.06) {
        plot.arrow(0, 0, E2[0], E2[1], 'warm', 'main');
        if (Math.hypot(E1[0] - E2[0], E1[1] - E2[1]) > 0.35) name(E2, 'e₂', 'warm');
      }
      tex([R`AB = ` + matTex(A) + matTex(B) + ' = ' + matTex(ab), R`BA = ` + matTex(B) + matTex(A) + ' = ' + matTex(ba)]);
      if (!s.done) setNote(fig, t.run);
      else if (same(ab, ba)) setNote(fig, t.eq, 'ok');
      else setNote(fig, t.diff);
    }
    tl.paint();
  });

  /* ==================== рисунок 2: четыре взгляда ==================== */
  MC.widget('mul-views', (el) => {
    const t = T.v;
    const fig = F.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig);
    const { A, B } = EX;
    const C = mul(A, B);
    const c = Math.min(54, Math.floor((W - 90) / 5));
    const g = 38;
    const x0 = Math.round((W - (5 * c + g + 30)) / 2) + 4;
    const y0 = 6;
    const xb = x0 + 3 * c + g;
    const ya = y0 + 3 * c + g;
    const Ht = ya + 2 * c + 8;
    const svg = S('svg', { class: 'pl', viewBox: '0 0 ' + W + ' ' + Ht, role: 'group', 'aria-label': t.aria });
    fig.plot.append(svg);
    let mode = 'cell';
    let i = 0;
    const N = { cell: 4, col: 2, row: 2, layer: 3 };
    const seg = F.seg(Object.keys(N).map((k) => ({ value: k, label: t.modes[k] })), mode, (k) => { mode = k; i = 0; draw(); }, t.modeAria);
    const go = (d) => { i = U.clamp(i + d, 0, N[mode] - 1); draw(); };
    const back = F.button(null, t.prev, () => go(-1));
    const next = F.button(null, t.next, () => go(1));
    const where = H('span', { 'aria-live': 'polite' });
    where.style.cssText = 'font-size:13px;color:var(--fg4);font-variant-numeric:tabular-nums';
    const steps = H('div', null, back, next, where);
    steps.style.cssText = 'display:flex;align-items:center;gap:8px 12px';
    fig.controls.append(seg.el, steps);
    const tex = texLine(fig);
    fig.readout.remove();
    el.addEventListener('keydown', (e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      e.preventDefault();
      go(e.key === 'ArrowRight' ? 1 : -1);
    });

    /** Матрица со скобками; cls(i, j) — класс заливки клетки, val(i, j) — текст, click — выбор клетки. */
    function matrix(M, x, y, cls, val, click) {
      const h = M.length * c;
      const w = M[0].length * c;
      const G = S('g', null);
      M.forEach((row, r) => row.forEach((v, j) => {
        const k = cls(r, j);
        const cell = S('g', click ? { class: 'cell-g', role: 'button', tabindex: '0', 'aria-label': t.pick(r + 1, j + 1) } : null,
          S('rect', { class: 'cell', x: x + j * c + 2, y: y + r * c + 2, width: c - 4, height: c - 4, rx: 3 }),
          k ? S('rect', { class: 'area ' + k, x: x + j * c + 2, y: y + r * c + 2, width: c - 4, height: c - 4, rx: 3 }) : null,
          S('text', { class: 'cv', x: x + (j + 0.5) * c, y: y + (r + 0.5) * c }, val ? val(r, j) : U.fmt(v, 2)));
        if (k) cell.querySelector('.area').style.pointerEvents = 'none';
        if (click) {
          const act = () => { click(r, j); };
          cell.addEventListener('click', act);
          cell.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
        }
        G.append(cell);
      }));
      G.append(S('path', { class: 'leg', d: `M${x + 5} ${y - 2}H${x - 4}V${y + h + 2}H${x + 5}M${x + w - 5} ${y - 2}H${x + w + 4}V${y + h + 2}H${x + w - 5}` }));
      svg.append(G);
    }
    const label = (x, y, s) => svg.append(S('text', { class: 'lbl ink', x, y, 'text-anchor': 'middle' }, s));
    function draw() {
      const focus = svg.contains(root.document.activeElement);
      svg.replaceChildren();
      const r = mode === 'cell' ? i >> 1 : i;
      const j = mode === 'cell' ? i % 2 : i;
      const hitA = { cell: (a) => a === r, col: () => true, row: (a) => a === r, layer: (a, b) => b === i }[mode];
      const hitB = { cell: (a, b) => b === j, col: (a, b) => b === j, row: () => true, layer: (a) => a === i }[mode];
      const hitC = { cell: (a, b) => a === r && b === j, col: (a, b) => b === j, row: (a) => a === r, layer: () => true }[mode];
      const known = { cell: (a, b) => 2 * a + b <= i, col: (a, b) => b <= j, row: (a) => a <= r, layer: () => true }[mode];
      const acc = C.map((row, a) => row.map((_, b) => { let s = 0; for (let k = 0; k <= i; k++) s += A[a][k] * B[k][b]; return s; }));
      matrix(B, xb, y0, (a, b) => (hitB(a, b) ? 'warm' : ''));
      matrix(A, x0, ya, (a, b) => (hitA(a, b) ? 'accent' : ''));
      matrix(C, xb, ya, (a, b) => (hitC(a, b) ? 'teal' : ''), (a, b) => (mode === 'layer' ? U.fmt(acc[a][b], 2) : known(a, b) ? U.fmt(C[a][b], 2) : '·'), (a, b) => {
        mode = 'cell';
        seg.set('cell');
        i = 2 * a + b;
        draw();
        svg.querySelectorAll('.cell-g')[i].focus();
      });
      label(x0 + 1.5 * c, ya - 14, 'A');
      label(xb - 20, y0 + 1.5 * c + 5, 'B');
      label(xb + 2 * c + 20, ya + c + 5, 'AB');
      if (focus && !svg.contains(root.document.activeElement)) svg.querySelectorAll('.cell-g')[mode === 'cell' ? i : 0].focus();
      const par = (v) => (v < 0 ? '(' + v + ')' : String(v));
      const plus = (list) => list.join(' + ');
      const col = (M, k) => matTex(M.map((row) => [row[k]]));
      if (mode === 'cell') tex([`(AB)_{${r + 1}${j + 1}} = ` + plus(A[r].map((v, k) => par(v) + R` \cdot ` + par(B[k][j]))) + ' = ' + C[r][j]]);
      else if (mode === 'col') tex([plus(A[0].map((_, k) => par(B[k][j]) + col(A, k))) + ' = ' + col(C, j)]);
      else if (mode === 'row') tex([plus(A[r].map((v, k) => par(v) + matTex([B[k]]))) + ' = ' + matTex([C[r]])]);
      else tex([col(A, i) + matTex([B[i]]) + ' = ' + matTex(layer(A, B, i))]);
      where.textContent = t.of(i + 1, N[mode]);
      back.disabled = i === 0;
      next.disabled = i === N[mode] - 1;
      setNote(fig, mode === 'layer' && i === 2 ? t.layerEnd : t[mode]);
    }
    draw();
  });

  /* ==================== рисунок 3: цена порядка скобок ==================== */
  MC.widget('mul-cost', (el) => {
    const t = T.k;
    const fig = F.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig);
    const SZ = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
    const PRE = { vec: [1000, 1000, 1000, 1], narrow: [10, 1000, 10, 1000], same: [100, 100, 100, 100] };
    let d = PRE.vec.slice();
    const big = (v) => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, MC.lang === 'en' ? ',' : '\u202f');
    const seg = F.seg(Object.keys(PRE).map((k) => ({ value: k, label: t.presets[k] })), 'vec', (k) => {
      d = PRE[k].slice();
      ctl.forEach((s, n) => s.set(SZ.indexOf(d[n])));
      draw();
    }, t.presetAria);
    const ctl = ['m', 'n', 'p', 'q'].map((name, n) =>
      F.slider({ label: '$' + name + '$', min: 0, max: SZ.length - 1, step: 1, value: SZ.indexOf(d[n]), map: (v) => SZ[Math.round(v)], fmt: big, oninput: (v) => {
        d[n] = v;
        seg.set(null);
        draw();
      } }));
    const grid = H('div', null, ctl.map((s) => s.el));
    grid.style.cssText = 'flex:1 1 100%;display:grid;gap:8px 28px;grid-template-columns:repeat(' + (W < 520 ? 1 : 2) + ',minmax(0,1fr))';
    fig.controls.append(seg.el, grid);
    const Ht = 176;
    const svg = S('svg', { class: 'pl', viewBox: '0 0 ' + W + ' ' + Ht, role: 'img', 'aria-label': t.aria });
    fig.plot.append(svg);
    const ro = F.readout(fig.readout, [{ key: 'l', label: t.l }, { key: 'r', label: t.r }, { key: 'k', label: t.ratio }]);
    if (W < 520) {
      fig.readout.style.gridTemplateColumns = '1fr 1fr';
      fig.readout.lastElementChild.style.gridColumn = '1 / -1';
    }
    else fig.readout.style.gridTemplateColumns = 'repeat(3, 1fr)';
    function draw() {
      const [m, n, p, q] = d;
      const k = cost(m, n, p, q);
      const L = k.left[0] + k.left[1];
      const Rr = k.right[0] + k.right[1];
      const max = Math.max(L, Rr);
      svg.replaceChildren();
      const add = (tag, a, s) => svg.append(S(tag, a, s));
      add('text', { class: 'bar-lbl', x: 0, y: 14, style: 'white-space:pre' }, t.sizes(big(m), big(n), big(p), big(q)));
      const row = (y, name, parts, prod) => {
        add('text', { class: 'lbl ink', x: 0, y }, name);
        add('text', { class: 'bar-val', x: 64, y }, prod);
        let x = 0;
        parts.forEach((v, z) => {
          const w = (v / max) * W;
          if (w > 0.3) add('path', { class: 'bar ' + (z ? 'warm' : 'accent'), d: `M${x.toFixed(2)} ${y + 18}H${(x + w).toFixed(2)}` });
          x += w;
        });
      };
      const f = (a, b, c1) => big(a) + '·' + big(b) + '·' + big(c1);
      row(50, '(AB)C', k.left, f(m, n, p) + ' + ' + f(m, p, q));
      row(104, 'A(BC)', k.right, f(n, p, q) + ' + ' + f(m, n, q));
      add('path', { class: 'bar accent', d: 'M0 160H14', style: 'stroke-width:10' });
      add('text', { class: 'bar-lbl', x: 20, y: 164 }, t.one);
      add('path', { class: 'bar warm', d: 'M140 160H154', style: 'stroke-width:10' });
      add('text', { class: 'bar-lbl', x: 160, y: 164 }, t.two);
      ro.set('l', big(L), L <= Rr ? 'teal' : '');
      ro.set('r', big(Rr), Rr <= L ? 'teal' : '');
      const ratio = max / Math.min(L, Rr);
      const shown = ratio >= 100 ? big(Math.round(ratio)) : U.fmt(ratio, ratio >= 10 ? 1 : 2);
      ro.set('k', t.times(shown));
      if (L === Rr) setNote(fig, t.eq);
      else setNote(fig, (L < Rr ? t.left : t.right)(shown, /[.,]|(^|[^1])[234]$/.test(shown) ? 'раза' : 'раз'));
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
