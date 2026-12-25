/* Урок 7.64 «Идеалы кольца. Фактор-кольцо» (Куликов, гл. 13, § 1):
 * рисунок 1 «Идеал nZ и классы вычетов» — числовая прямая с точками идеала nZ (синие) и класса a + nZ (оранжевые),
 *   таблицы сложения и умножения фактор-кольца Z/(n); делители нуля отмечены оранжевым;
 * рисунок 2 «Характеристика и наименьшее подкольцо» — путь e, 2e, 3e, … в выбранном кольце до нуля;
 *   число шагов — характеристика, пройденные элементы — наименьшее подкольцо (теорема 1.9). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Идеал $n\\mathbf{Z}$, классы вычетов $a + n\\mathbf{Z}$ и фактор-кольцо $\\mathfrak{Z}/(n)$',
      t2: 'Характеристика: путь $e, 2e, 3e, \\ldots$ до нуля и наименьшее подкольцо',
      aria1: 'Числовая прямая: точки идеала nZ и точки выбранного класса вычетов a + nZ',
      aria2: 'Элементы кольца по кругу; стрелки ведут от каждого кратного единицы к следующему',
      n: 'модуль $n$', a: 'класс $a$', zd: 'Делители нуля',
      add: 'Сложение', mul: 'Умножение',
      cls: 'класс $\\bar{a}$', inv: 'обратим?', zdq: 'делитель нуля?', field: '$\\mathfrak{Z}/(n)$ — поле?',
      yes: 'да', no: 'нет',
      step: 'Шаг', reset: 'Заново', all: 'Весь путь',
      ch: '$\\mathrm{ch}$', sizeE: '$|E|$', sizeK: '$|K|$', dom: 'делители нуля',
      ring: 'кольцо',
      note1: (n, a, inv, z, f) => 'Идеал $' + n + '\\mathbf{Z}$ — синие точки, класс $\\bar{' + a + '} = ' + a + ' + ' + n + '\\mathbf{Z}$ — оранжевые. ' +
        (a === 0 ? 'Класс $\\bar{0}$ — сам идеал: нуль фактор-кольца. ' : inv ? 'Класс $\\bar{' + a + '}$ обратим: $\\bar{' + a + '} \\cdot \\bar{' + inv + '} = \\bar{1}$. ' : z ? 'Класс $\\bar{' + a + '}$ — делитель нуля: $\\bar{' + a + '} \\cdot \\bar{' + z + '} = \\bar{0}$. ' : '') +
        (f ? 'Модуль $' + n + '$ простой — $\\mathfrak{Z}/(' + n + ')$ является полем (теорема 1.8).' : 'Модуль $' + n + '$ составной — в $\\mathfrak{Z}/(' + n + ')$ есть делители нуля, это не поле.'),
      start: (name) => 'Кольцо $' + name + '$. Начало пути: $1 \\cdot e = e$. Нажмите «Шаг» — к элементу прибавится единица.',
      went: (k, lab) => '$' + k + 'e = ' + lab + '$. Нуль ещё не достигнут.',
      back: (m, name, dom, prime) => 'Путь вернулся к нулю: $' + m + 'e = 0$, характеристика $' + m + '$. Пройденные элементы — наименьшее подкольцо $\\mathscr{E} \\cong \\mathfrak{Z}/(' + m + ')$. ' +
        (dom ? 'Кольцо $' + name + '$ — область целостности, и характеристика простая (теорема 1.7), а $\\mathscr{E}$ — поле (следствие 1.10).' : 'В кольце $' + name + '$ есть делители нуля' + (prime ? '.' : ', поэтому составная характеристика не противоречит теореме 1.7.')),
      inf: (k) => 'В $\\mathfrak{Z}$ кратные $ne = n$ никогда не равны нулю: после ' + k + ' шагов путь всё ещё уходит вправо. Характеристика $0$, $\\mathscr{E} = \\mathfrak{Z}$.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'The ideal $n\\mathbf{Z}$, residue classes $a + n\\mathbf{Z}$ and the quotient ring $\\mathfrak{Z}/(n)$',
      t2: 'Characteristic: the path $e, 2e, 3e, \\ldots$ to zero and the smallest subring',
      aria1: 'Number line: the points of the ideal nZ and of the chosen residue class a + nZ',
      aria2: 'Ring elements on a circle; arrows lead from each multiple of the identity to the next one',
      n: 'modulus $n$', a: 'class $a$', zd: 'Zero divisors',
      add: 'Addition', mul: 'Multiplication',
      cls: 'class $\\bar{a}$', inv: 'invertible?', zdq: 'zero divisor?', field: 'is $\\mathfrak{Z}/(n)$ a field?',
      yes: 'yes', no: 'no',
      step: 'Step', reset: 'Reset', all: 'Whole path',
      ch: '$\\mathrm{ch}$', sizeE: '$|E|$', sizeK: '$|K|$', dom: 'zero divisors',
      ring: 'ring',
      note1: (n, a, inv, z, f) => 'The ideal $' + n + '\\mathbf{Z}$ is shown in blue, the class $\\bar{' + a + '} = ' + a + ' + ' + n + '\\mathbf{Z}$ in orange. ' +
        (a === 0 ? 'The class $\\bar{0}$ is the ideal itself, the zero of the quotient ring. ' : inv ? 'The class $\\bar{' + a + '}$ is invertible: $\\bar{' + a + '} \\cdot \\bar{' + inv + '} = \\bar{1}$. ' : z ? 'The class $\\bar{' + a + '}$ is a zero divisor: $\\bar{' + a + '} \\cdot \\bar{' + z + '} = \\bar{0}$. ' : '') +
        (f ? 'The modulus $' + n + '$ is prime, so $\\mathfrak{Z}/(' + n + ')$ is a field (Theorem 1.8).' : 'The modulus $' + n + '$ is composite, so $\\mathfrak{Z}/(' + n + ')$ has zero divisors and is not a field.'),
      start: (name) => 'The ring $' + name + '$. The path starts at $1 \\cdot e = e$. Press “Step” to add the identity once more.',
      went: (k, lab) => '$' + k + 'e = ' + lab + '$. Zero is not reached yet.',
      back: (m, name, dom, prime) => 'The path is back at zero: $' + m + 'e = 0$, the characteristic is $' + m + '$. The visited elements form the smallest subring $\\mathscr{E} \\cong \\mathfrak{Z}/(' + m + ')$. ' +
        (dom ? 'The ring $' + name + '$ is an integral domain, so the characteristic is prime (Theorem 1.7) and $\\mathscr{E}$ is a field (Corollary 1.10).' : 'The ring $' + name + '$ has zero divisors' + (prime ? '.' : ', so a composite characteristic does not contradict Theorem 1.7.')),
      inf: (k) => 'In $\\mathfrak{Z}$ the multiples $ne = n$ are never zero: after ' + k + ' steps the path still goes to the right. The characteristic is $0$ and $\\mathscr{E} = \\mathfrak{Z}$.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: '$n\\mathbf{Z}$ ideal, $a + n\\mathbf{Z}$ chegirmalar sinflari va $\\mathfrak{Z}/(n)$ faktor-halqa',
      t2: 'Xarakteristika: $e, 2e, 3e, \\ldots$ yo‘li nolgacha va eng kichik qism halqa',
      aria1: 'Sonlar o‘qi: nZ ideal nuqtalari va tanlangan a + nZ chegirmalar sinfi nuqtalari',
      aria2: 'Halqa elementlari doira bo‘ylab; strelkalar birlikning har bir karralisidan keyingisiga olib boradi',
      n: '$n$ modul', a: '$a$ sinf', zd: 'Nolning bo‘luvchilari',
      add: 'Qo‘shish', mul: 'Ko‘paytirish',
      cls: '$\\bar{a}$ sinf', inv: 'teskarilanuvchimi?', zdq: 'nolning bo‘luvchisimi?', field: '$\\mathfrak{Z}/(n)$ maydonmi?',
      yes: 'ha', no: 'yo‘q',
      step: 'Qadam', reset: 'Qaytadan', all: 'Butun yo‘l',
      ch: '$\\mathrm{ch}$', sizeE: '$|E|$', sizeK: '$|K|$', dom: 'nolning bo‘luvchilari',
      ring: 'halqa',
      note1: (n, a, inv, z, f) => '$' + n + '\\mathbf{Z}$ ideal — ko‘k nuqtalar, $\\bar{' + a + '} = ' + a + ' + ' + n + '\\mathbf{Z}$ sinf — to‘q sariq. ' +
        (a === 0 ? '$\\bar{0}$ sinf — idealning o‘zi, faktor-halqaning noli. ' : inv ? '$\\bar{' + a + '}$ sinf teskarilanuvchi: $\\bar{' + a + '} \\cdot \\bar{' + inv + '} = \\bar{1}$. ' : z ? '$\\bar{' + a + '}$ sinf — nolning bo‘luvchisi: $\\bar{' + a + '} \\cdot \\bar{' + z + '} = \\bar{0}$. ' : '') +
        (f ? '$' + n + '$ modul tub — $\\mathfrak{Z}/(' + n + ')$ maydon (1.8-teorema).' : '$' + n + '$ modul murakkab — $\\mathfrak{Z}/(' + n + ')$ da nolning bo‘luvchilari bor, u maydon emas.'),
      start: (name) => '$' + name + '$ halqa. Yo‘l boshi: $1 \\cdot e = e$. «Qadam» tugmasini bosing — elementga birlik qo‘shiladi.',
      went: (k, lab) => '$' + k + 'e = ' + lab + '$. Nolga hali yetilmadi.',
      back: (m, name, dom, prime) => 'Yo‘l nolga qaytdi: $' + m + 'e = 0$, xarakteristika $' + m + '$. O‘tilgan elementlar — eng kichik qism halqa $\\mathscr{E} \\cong \\mathfrak{Z}/(' + m + ')$. ' +
        (dom ? '$' + name + '$ halqa — butunlik sohasi, xarakteristika tub (1.7-teorema), $\\mathscr{E}$ esa maydon (1.10-natija).' : '$' + name + '$ halqada nolning bo‘luvchilari bor' + (prime ? '.' : ', shuning uchun murakkab xarakteristika 1.7-teoremaga zid emas.')),
      inf: (k) => '$\\mathfrak{Z}$ da $ne = n$ karralilar hech qachon nolga teng emas: ' + k + ' qadamdan keyin ham yo‘l o‘ngga ketmoqda. Xarakteristika $0$, $\\mathscr{E} = \\mathfrak{Z}$.',
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str));
  const mod = (x, n) => ((x % n) + n) % n;
  const isPrime = (n) => {
    if (n < 2) return false;
    for (let d = 2; d * d <= n; d++) if (n % d === 0) return false;
    return true;
  };
  const onResize = (fn) => {
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(fn, 120);
    });
  };

  /* ------------------- Рисунок 1: идеал nZ и фактор-кольцо Z/(n) ------------------- */
  MC.widget('ideal-classes', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let n = U.clamp(cfg.n || 6, 2, 12);
    let a = 1;
    let showZd = true;

    const sBox = H('div', { class: 'ctl-wrap' });
    const sN = F.slider({ label: T.n, min: 2, max: 12, step: 1, value: n, fmt: (v) => String(Math.round(v)), oninput: (v) => {
      n = Math.round(v);
      a = Math.min(a, n - 1);
      rebuildA();
      draw();
    } });
    let sA = null;
    const aBox = H('div', { class: 'ctl-wrap' });
    function rebuildA() {
      sA = F.slider({ label: T.a, min: 0, max: n - 1, step: 1, value: a, fmt: (v) => String(Math.round(v)), oninput: (v) => {
        a = Math.round(v);
        draw();
      } });
      aBox.replaceChildren(sA.el);
    }
    rebuildA();
    sBox.append(sN.el);
    const bZd = F.button(null, T.zd, () => {
      showZd = !showZd;
      bZd.setAttribute('aria-pressed', String(showZd));
      draw();
    });
    bZd.setAttribute('aria-pressed', 'true');
    fig.controls.append(sBox, aBox, H('div', { class: 'ctl' }, bZd));
    const ro = F.readout(fig.readout, [
      { key: 'cls', label: T.cls },
      { key: 'inv', label: T.inv },
      { key: 'zd', label: T.zdq },
      { key: 'f', label: T.field },
    ]);

    const lineBox = H('div');
    const tables = H('div', { class: 'optables', style: { marginTop: '14px' } });
    fig.plot.append(lineBox, tables);
    let plot = null;
    let key = '';
    function build() {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 640), 300, 720);
      if (String(W) === key && plot) return plot;
      key = String(W);
      lineBox.replaceChildren();
      plot = new MC.Plot(lineBox, { width: W, height: 96, x: [0, 1], y: [-1, 1], label: T.aria1, margin: { l: 8, r: 8, t: 6, b: 6 } });
      return plot;
    }

    function table(op, title) {
      const blue = { background: 'var(--accent-soft)', color: 'var(--accent)', fontWeight: '600' };
      const orange = { background: 'var(--warm-soft)', color: 'var(--warm)', fontWeight: '600' };
      const base = { width: 'auto', minWidth: '28px', padding: '0 4px', fontSize: '15px', height: '30px' };
      const rows = [];
      const head = [H('th', { style: base }, op === 'add' ? '+' : '·')];
      for (let j = 0; j < n; j++) head.push(H('th', { style: Object.assign({}, base, j === a ? blue : {}) }, String(j)));
      rows.push(H('tr', null, head));
      for (let i = 0; i < n; i++) {
        const cells = [H('th', { style: Object.assign({}, base, i === a ? blue : {}) }, String(i))];
        for (let j = 0; j < n; j++) {
          const v = op === 'add' ? (i + j) % n : (i * j) % n;
          let st = null;
          if (op === 'mul' && showZd && i !== 0 && j !== 0 && v === 0) st = orange;
          else if (i === a || j === a) st = { background: 'var(--accent-soft)' };
          cells.push(H('td', { style: Object.assign({}, base, st || {}) }, String(v)));
        }
        rows.push(H('tr', null, cells));
      }
      return H('div', null, H('p', { class: 'fig-note', style: { margin: '0 0 6px' } }, title), H('div', { class: 'table-wrap' }, H('table', { class: 'optable' }, rows)));
    }

    function draw() {
      const P = build();
      P.clear();
      const W = P.W;
      const count = U.clamp(Math.floor(W / 24), 13, 31);
      const lo = -Math.floor(count / 3);
      const hi = lo + count - 1;
      P.setDomain([lo - 0.7, hi + 0.7], [-1, 1]);
      P.seg(lo - 0.6, 0.15, hi + 0.6, 0.15, 'curve faint');
      const step = W / count;
      for (let x = lo; x <= hi; x++) {
        const inI = mod(x, n) === 0;
        const inA = a !== 0 && mod(x, n) === a;
        const r = step < 20 ? 4 : 5;
        if (inA) P.dot(x, 0.15, 'warm', r + 1);
        else P.dot(x, 0.15, inI ? 'accent' : 'hollow', inI ? r + 1 : r - 1);
        if (inI || inA || step >= 22) P.text(x, -0.55, String(x).replace('-', '−'), 'lbl' + (inI ? ' accent' : inA ? ' warm' : ''), { anchor: 'middle', dy: 4 });
      }
      P.text(lo - 0.5, 0.75, '…', 'lbl', { anchor: 'start' });
      P.text(hi + 0.5, 0.75, '…', 'lbl', { anchor: 'end' });
      tables.replaceChildren(table('add', T.add), table('mul', T.mul));
      let inv = 0;
      let z = 0;
      for (let j = 1; j < n; j++) {
        if (!inv && (a * j) % n === 1) inv = j;
        if (!z && a !== 0 && (a * j) % n === 0) z = j;
      }
      const elems = [];
      for (let k = -1; k <= 1; k++) elems.push(String(a + k * n).replace('-', '−'));
      ro.set('cls', '{…, ' + elems.join(', ') + ', …}', a === 0 ? 'accent' : 'warm');
      ro.set('inv', inv ? T.yes : T.no, inv ? 'accent' : '');
      ro.set('zd', z ? T.yes : T.no, z ? 'warm' : '');
      ro.set('f', isPrime(n) ? T.yes : T.no, isPrime(n) ? 'accent' : 'warm');
      setNote(fig.note, T.note1(n, a, inv, z, isPrime(n)));
    }
    draw();
    onResize(draw);
  });

  /* ------------------- Рисунок 2: характеристика и наименьшее подкольцо ------------------- */
  // Конечные кольца: элементы — целые коды 0 … size−1, add/mul — по кодам, lab — подпись.
  function zn(n) {
    return { name: '\\mathfrak{Z}_{' + n + '}', size: n, one: 1, add: (x, y) => (x + y) % n, mul: (x, y) => (x * y) % n, lab: (x) => String(x) };
  }
  function prod(p, q) {
    const enc = (x, y) => x * q + y;
    return {
      name: '\\mathfrak{Z}_{' + p + '} \\times \\mathfrak{Z}_{' + q + '}', size: p * q, one: enc(1, 1),
      add: (u, v) => enc((Math.floor(u / q) + Math.floor(v / q)) % p, ((u % q) + (v % q)) % q),
      mul: (u, v) => enc((Math.floor(u / q) * Math.floor(v / q)) % p, ((u % q) * (v % q)) % q),
      lab: (u) => '(' + Math.floor(u / q) + ',' + (u % q) + ')',
    };
  }
  const GF4MUL = [[0, 0, 0, 0], [0, 1, 2, 3], [0, 2, 3, 1], [0, 3, 1, 2]]; // 2 = α, 3 = α + 1, α² = α + 1
  const gf4 = { name: '\\mathbf{GF}(4)', size: 4, one: 1, add: (x, y) => x ^ y, mul: (x, y) => GF4MUL[x][y], lab: (x) => ['0', '1', 'α', 'α+1'][x] };
  const RINGS = [zn(6), zn(7), prod(2, 4), prod(2, 3), gf4, null];
  const hasZd = (R) => {
    for (let x = 1; x < R.size; x++) for (let y = 1; y < R.size; y++) if (R.mul(x, y) === 0) return true;
    return false;
  };

  MC.widget('char-path', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let ri = U.clamp(cfg.ring || 0, 0, RINGS.length - 1);
    let shown = 1;
    const INF = 10;
    const ringName = (i) => (RINGS[i] ? RINGS[i].name : '\\mathfrak{Z}');
    const seg = F.seg(RINGS.map((R, i) => ({ value: i, label: '$' + ringName(i) + '$' })), ri, (v) => {
      ri = v;
      shown = 1;
      draw();
    }, T.ring);
    const path = () => {
      const R = RINGS[ri];
      const seq = [];
      let x = R.one;
      seq.push(x);
      while (x !== 0) {
        x = R.add(x, R.one);
        seq.push(x);
      }
      return seq; // seq[k−1] = k·e, последний — 0
    };
    const total = () => (RINGS[ri] ? path().length : INF);
    const bStep = F.button(null, T.step, () => {
      if (shown < total()) shown++;
      draw();
    });
    const bReset = F.button(null, T.reset, () => {
      shown = 1;
      draw();
    });
    const bAll = F.button(null, T.all, () => {
      shown = total();
      draw();
    });
    fig.controls.append(H('div', { class: 'ctl' }, seg.el), H('div', { class: 'ctl' }, bStep, bReset, bAll));
    const ro = F.readout(fig.readout, [
      { key: 'ch', label: T.ch },
      { key: 'e', label: T.sizeE },
      { key: 'k', label: T.sizeK },
      { key: 'zd', label: T.dom },
    ]);

    let plot = null;
    let key = '';
    function build(round) {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 480), 280, round ? 480 : 720);
      const k = W + (round ? 'r' : 'l');
      if (k === key && plot) return plot;
      key = k;
      fig.plot.replaceChildren();
      plot = round
        ? new MC.Plot(fig.plot, { width: W, height: W, x: [-1.4, 1.4], y: [-1.4, 1.4], equal: true, label: T.aria2, margin: { l: 6, r: 6, t: 6, b: 6 } })
        : new MC.Plot(fig.plot, { width: W, height: 120, x: [-0.8, INF + 0.8], y: [-1, 1], label: T.aria2, margin: { l: 8, r: 8, t: 6, b: 6 } });
      return plot;
    }

    function drawFinite(R) {
      const P = build(true);
      P.clear();
      const W = P.W;
      const seq = path();
      const m = seq.length;
      const vis = seq.slice(0, shown);
      const visited = new Set(vis);
      // элементы по кругу: сначала кратные единицы по порядку (0, e, 2e, …), затем остальные
      const order = [0].concat(seq.slice(0, m - 1));
      for (let x = 0; x < R.size; x++) if (!order.includes(x)) order.push(x);
      const pos = {};
      order.forEach((x, i) => {
        const t = Math.PI / 2 - (2 * Math.PI * i) / R.size;
        pos[x] = [Math.cos(t), Math.sin(t)];
      });
      const circ = [];
      for (let i = 0; i <= 120; i++) circ.push([Math.cos((2 * Math.PI * i) / 120), Math.sin((2 * Math.PI * i) / 120)]);
      P.path(circ, 'curve faint');
      const shrink = 0.13;
      const chain = [0].concat(vis);
      for (let i = 0; i + 1 < chain.length; i++) {
        const [x1, y1] = pos[chain[i]];
        const [x2, y2] = pos[chain[i + 1]];
        const len = Math.hypot(x2 - x1, y2 - y1);
        if (len < 1e-9) continue;
        const ux = (x2 - x1) / len;
        const uy = (y2 - y1) / len;
        P.arrow(x1 + ux * shrink, y1 + uy * shrink, x2 - ux * shrink, y2 - uy * shrink, 'accent', 'main', W < 360 ? 7 : 9);
      }
      const rDot = W < 360 ? 5 : 6;
      const cur = vis[vis.length - 1];
      for (const x of order) {
        const [px, py] = pos[x];
        if (x === cur) P.dot(px, py, 'warm', rDot + 5);
        P.dot(px, py, visited.has(x) || x === 0 ? 'accent' : 'hollow', rDot);
        P.text(1.22 * px, 1.22 * py, R.lab(x), 'lbl' + (visited.has(x) ? ' accent' : ''), { anchor: 'middle', dy: 5 });
      }
      const done = shown === m;
      const dom = !hasZd(R);
      ro.set('ch', done ? String(m) : '?', done ? (isPrime(m) ? 'accent' : 'warm') : '');
      ro.set('e', done ? String(m) : '?');
      ro.set('k', String(R.size));
      ro.set('zd', dom ? T.no : T.yes, dom ? 'accent' : 'warm');
      if (shown === 1) setNote(fig.note, T.start(R.name));
      else if (done) setNote(fig.note, T.back(m, R.name, dom, isPrime(m)));
      else setNote(fig.note, T.went(shown, R.lab(cur)));
      bStep.disabled = done;
      bAll.disabled = done;
    }

    function drawZ() {
      const P = build(false);
      P.clear();
      P.seg(-0.6, 0.1, INF + 0.6, 0.1, 'curve faint');
      for (let k = 0; k < shown; k++) P.arrow(k + 0.15, 0.45, k + 0.85, 0.45, 'accent', 'main', 7);
      for (let x = 0; x <= INF; x++) {
        const cur = x === shown;
        if (cur) P.dot(x, 0.1, 'warm', 10);
        P.dot(x, 0.1, x <= shown ? 'accent' : 'hollow', 5);
        P.text(x, -0.6, String(x), 'lbl' + (x <= shown ? ' accent' : ''), { anchor: 'middle', dy: 4 });
      }
      P.text(INF + 0.6, 0.75, '…', 'lbl', { anchor: 'end' });
      const done = shown === INF;
      ro.set('ch', done ? '0' : '?', done ? 'accent' : '');
      ro.set('e', '∞');
      ro.set('k', '∞');
      ro.set('zd', T.no, 'accent');
      if (shown === 1) setNote(fig.note, T.start('\\mathfrak{Z}'));
      else if (done) setNote(fig.note, T.inf(shown));
      else setNote(fig.note, T.went(shown, String(shown)));
      bStep.disabled = done;
      bAll.disabled = done;
    }

    function draw() {
      if (RINGS[ri]) drawFinite(RINGS[ri]);
      else drawZ();
    }
    draw();
    onResize(draw);
  });
})();
