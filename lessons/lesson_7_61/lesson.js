/* Урок 7.61 «Сравнения первой степени. Сравнения высших степеней по простому модулю» (Куликов, гл. 12, § 4):
 * рисунок 1 «Решение ax ≡ b (mod m) по шагам» — перебор полной системы вычетов 0, 1, …, m − 1:
 *   под каждым x — остаток ax mod m; решения (ax ≡ b) подсвечены; d = (a, m), решений d или 0 (теоремы 4.1, 4.2);
 * рисунок 2 «Корни сравнения x^d − 1 ≡ 0 (mod p)» — вычеты 1, …, p − 1 по кругу, корни подсвечены;
 *   при d | p − 1 корней ровно d (теорема 4.6), в общем случае — (d, p − 1) ≤ d (теорема 4.3). */
(function () {
  'use strict';
  const U = MC.util;
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Решение сравнения $ax \\equiv b \\pmod{m}$ перебором полной системы вычетов',
      t2: 'Корни сравнения $x^d - 1 \\equiv 0 \\pmod{p}$ среди вычетов $1, 2, \\ldots, p - 1$',
      aria1: 'Точки (x; ax mod m) для проверенных чисел x и горизонтальная линия на высоте b',
      aria2: 'Ненулевые вычеты по простому модулю, расставленные по кругу; корни сравнения выделены',
      eqn: 'сравнение', step: 'Шаг', all: 'Все', reset: 'Заново',
      rowX: '$x$', rowR: '$ax \\bmod m$',
      d: '$d = (a, m)$', div: '$d \\mid b$?', sol: 'решения', yes: 'да', no: 'нет',
      start: (a, b, m) => 'Проверяем числа $0, 1, \\ldots, ' + (m - 1) + '$ — полную систему вычетов по модулю $' + m + '$. Нажмите «Шаг»: под числом $x$ появится остаток от деления $' + a + 'x$ на $' + m + '$.',
      did: (a, b, m, x, r) => '$' + a + ' \\cdot ' + x + ' = ' + a * x + ' \\equiv ' + r + ' \\pmod{' + m + '}$' + (r === b ? ' — это $b = ' + b + '$, число $x = ' + x + '$ — решение.' : ', а нужно $' + b + '$.'),
      none: (a, b, m, d) => 'Решений нет: $d = (' + a + ', ' + m + ') = ' + d + '$ не делит $b = ' + b + '$ (теорема 4.2). Все остатки $' + a + 'x \\bmod ' + m + '$ делятся на $' + d + '$.',
      one: (a, b, m, x) => 'Ровно одно решение $x \\equiv ' + x + ' \\pmod{' + m + '}$: $(' + a + ', ' + m + ') = 1$ (теорема 4.1).',
      many: (m, d, xs, m1) => 'Ровно $d = ' + d + '$ решений по модулю $' + m + '$: $' + xs.join(', ') + '$. Соседние отличаются на $m/d = ' + m1 + '$ — вместе они образуют один класс вычетов по модулю $' + m1 + '$ (теорема 4.2).',
      prime: 'модуль $p$', deg: 'степень $d$',
      roots: 'корней', gcd: '$(d, p - 1)$', divides: '$d \\mid p - 1$?',
      noteDiv: (p, d, n) => '$d = ' + d + '$ делит $p - 1 = ' + (p - 1) + '$: корней ровно $' + n + ' = d$ (теорема 4.6).',
      noteNot: (p, d, n, g) => '$d = ' + d + '$ не делит $p - 1 = ' + (p - 1) + '$: корней $' + n + '$ — столько же, сколько у $x^{' + g + '} - 1$, где $' + g + ' = (d, p - 1)$; меньше $d$, как и разрешает теорема 4.3.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Solving $ax \\equiv b \\pmod{m}$ by running through a complete residue system',
      t2: 'Roots of $x^d - 1 \\equiv 0 \\pmod{p}$ among the residues $1, 2, \\ldots, p - 1$',
      aria1: 'Points (x, ax mod m) for the tested numbers x and a horizontal line at height b',
      aria2: 'Nonzero residues modulo a prime arranged in a circle; the roots of the congruence are highlighted',
      eqn: 'congruence', step: 'Step', all: 'All', reset: 'Reset',
      rowX: '$x$', rowR: '$ax \\bmod m$',
      d: '$d = (a, m)$', div: '$d \\mid b$?', sol: 'solutions', yes: 'yes', no: 'no',
      start: (a, b, m) => 'We test $0, 1, \\ldots, ' + (m - 1) + '$, a complete residue system modulo $' + m + '$. Press “Step”: the remainder of $' + a + 'x$ divided by $' + m + '$ appears under $x$.',
      did: (a, b, m, x, r) => '$' + a + ' \\cdot ' + x + ' = ' + a * x + ' \\equiv ' + r + ' \\pmod{' + m + '}$' + (r === b ? ', which is $b = ' + b + '$, so $x = ' + x + '$ is a solution.' : ', but we need $' + b + '$.'),
      none: (a, b, m, d) => 'No solutions: $d = (' + a + ', ' + m + ') = ' + d + '$ does not divide $b = ' + b + '$ (Theorem 4.2). All remainders $' + a + 'x \\bmod ' + m + '$ are multiples of $' + d + '$.',
      one: (a, b, m, x) => 'Exactly one solution $x \\equiv ' + x + ' \\pmod{' + m + '}$: $(' + a + ', ' + m + ') = 1$ (Theorem 4.1).',
      many: (m, d, xs, m1) => 'Exactly $d = ' + d + '$ solutions modulo $' + m + '$: $' + xs.join(', ') + '$. Neighbours differ by $m/d = ' + m1 + '$; together they form one residue class modulo $' + m1 + '$ (Theorem 4.2).',
      prime: 'modulus $p$', deg: 'degree $d$',
      roots: 'roots', gcd: '$(d, p - 1)$', divides: '$d \\mid p - 1$?',
      noteDiv: (p, d, n) => '$d = ' + d + '$ divides $p - 1 = ' + (p - 1) + '$: exactly $' + n + ' = d$ roots (Theorem 4.6).',
      noteNot: (p, d, n, g) => '$d = ' + d + '$ does not divide $p - 1 = ' + (p - 1) + '$: there are $' + n + '$ roots, as many as for $x^{' + g + '} - 1$ with $' + g + ' = (d, p - 1)$; fewer than $d$, as Theorem 4.3 allows.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: '$ax \\equiv b \\pmod{m}$ taqqoslamani chegirmalarning to‘la sistemasini sinab yechish',
      t2: '$x^d - 1 \\equiv 0 \\pmod{p}$ taqqoslamaning $1, 2, \\ldots, p - 1$ chegirmalar orasidagi ildizlari',
      aria1: 'Tekshirilgan x sonlar uchun (x; ax mod m) nuqtalar va b balandlikdagi gorizontal chiziq',
      aria2: 'Tub modul bo‘yicha noldan farqli chegirmalar aylana bo‘ylab joylashgan; taqqoslama ildizlari ajratilgan',
      eqn: 'taqqoslama', step: 'Qadam', all: 'Hammasi', reset: 'Qaytadan',
      rowX: '$x$', rowR: '$ax \\bmod m$',
      d: '$d = (a, m)$', div: '$d \\mid b$?', sol: 'yechimlar', yes: 'ha', no: 'yo‘q',
      start: (a, b, m) => '$' + m + '$ modul bo‘yicha chegirmalarning to‘la sistemasi $0, 1, \\ldots, ' + (m - 1) + '$ ni tekshiramiz. «Qadam» tugmasini bosing: $x$ ostida $' + a + 'x$ ni $' + m + '$ ga bo‘lgandagi qoldiq paydo bo‘ladi.',
      did: (a, b, m, x, r) => '$' + a + ' \\cdot ' + x + ' = ' + a * x + ' \\equiv ' + r + ' \\pmod{' + m + '}$' + (r === b ? ' — bu $b = ' + b + '$, demak $x = ' + x + '$ yechim.' : ', kerakli qiymat esa $' + b + '$.'),
      none: (a, b, m, d) => 'Yechim yo‘q: $d = (' + a + ', ' + m + ') = ' + d + '$ soni $b = ' + b + '$ ni bo‘lmaydi (4.2-teorema). Barcha $' + a + 'x \\bmod ' + m + '$ qoldiqlar $' + d + '$ ga karrali.',
      one: (a, b, m, x) => 'Faqat bitta yechim $x \\equiv ' + x + ' \\pmod{' + m + '}$: $(' + a + ', ' + m + ') = 1$ (4.1-teorema).',
      many: (m, d, xs, m1) => '$' + m + '$ modul bo‘yicha roppa-rosa $d = ' + d + '$ ta yechim: $' + xs.join(', ') + '$. Qo‘shnilari $m/d = ' + m1 + '$ ga farq qiladi — birgalikda ular $' + m1 + '$ modul bo‘yicha bitta chegirmalar sinfini tashkil etadi (4.2-teorema).',
      prime: '$p$ modul', deg: '$d$ daraja',
      roots: 'ildizlar', gcd: '$(d, p - 1)$', divides: '$d \\mid p - 1$?',
      noteDiv: (p, d, n) => '$d = ' + d + '$ soni $p - 1 = ' + (p - 1) + '$ ni bo‘ladi: ildizlar roppa-rosa $' + n + ' = d$ ta (4.6-teorema).',
      noteNot: (p, d, n, g) => '$d = ' + d + '$ soni $p - 1 = ' + (p - 1) + '$ ni bo‘lmaydi: ildizlar $' + n + '$ ta — $x^{' + g + '} - 1$ niki kabi, bu yerda $' + g + ' = (d, p - 1)$; 4.3-teorema ruxsat berganidek, $d$ dan kam.',
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str));
  const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  function powmod(x, e, m) {
    let r = 1 % m;
    let b = x % m;
    while (e > 0) {
      if (e & 1) r = (r * b) % m;
      b = (b * b) % m;
      e >>= 1;
    }
    return r;
  }

  /* ------------------- Рисунок 1: ax ≡ b (mod m) по шагам ------------------- */
  const EQS = [[3, 5, 7], [6, 9, 15], [6, 10, 15], [12, 18, 30]];

  MC.widget('linear-congruence', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let idx = Math.max(0, EQS.findIndex((e) => e[0] === cfg.a && e[1] === cfg.b && e[2] === cfg.m));
    let shown = 0; // сколько чисел x уже проверено
    const seg = F.seg(EQS.map((e, i) => ({ value: i, label: '$' + e[0] + 'x \\equiv ' + e[1] + ' \\pmod{' + e[2] + '}$' })), idx, (v) => {
      idx = v;
      shown = 0;
      draw();
    }, T.eqn);
    const bStep = F.button(null, T.step, () => {
      if (shown < EQS[idx][2]) shown++;
      draw();
    });
    const bAll = F.button(null, T.all, () => {
      shown = EQS[idx][2];
      draw();
    });
    const bReset = F.button(null, T.reset, () => {
      shown = 0;
      draw();
    });
    fig.controls.append(H('div', { class: 'ctl' }, F.rich(T.eqn), seg.el), H('div', { class: 'ctl' }, bStep, bAll, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'd', label: T.d },
      { key: 'div', label: T.div },
      { key: 's', label: T.sol },
    ]);
    const svgHost = H('div');
    const wrap = H('div', { class: 'table-wrap' });
    fig.plot.append(svgHost, wrap);
    let plot = null;
    let key = '';
    function build(m) {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 720), 280, 720);
      const k = W + ':' + m;
      if (k === key && plot) return plot;
      key = k;
      svgHost.replaceChildren();
      plot = new MC.Plot(svgHost, { width: W, height: W < 500 ? 220 : 260, x: [-0.8, m - 0.2], y: [-1, m], label: T.aria1, margin: { l: 34, r: 10, t: 10, b: 26 } });
      return plot;
    }

    function draw() {
      const [a, b, m] = EQS[idx];
      const d = gcd(a, m);
      const hit = { background: 'var(--accent-soft)', color: 'var(--accent)', fontWeight: '600' };
      const cellX = [];
      const cellR = [];
      const found = [];
      for (let x = 0; x < m; x++) {
        const r = (a * x) % m;
        const open = x < shown;
        const ok = open && r === b;
        if (ok) found.push(x);
        const cur = x === shown - 1 ? { boxShadow: 'inset 0 -2px 0 var(--warm)' } : {};
        cellX.push(H('td', { style: Object.assign({ textAlign: 'center' }, ok ? hit : {}, cur) }, String(x)));
        cellR.push(H('td', { style: Object.assign({ textAlign: 'center' }, ok ? hit : {}, open ? {} : { color: 'var(--fg4)' }) }, open ? String(r) : '·'));
      }
      const tbl = H('table', { class: 'data', style: { minWidth: '0' } },
        H('tbody', null,
          H('tr', null, H('th', null, F.rich(T.rowX)), ...cellX),
          H('tr', null, H('th', null, F.rich(T.rowR)), ...cellR)));
      wrap.replaceChildren(tbl);
      const P = build(m);
      P.clear();
      const step = m > 15 ? 5 : P.W < 500 && m > 10 ? 2 : 1;
      const xt = [];
      for (let x = 0; x < m; x += step) xt.push(x);
      const yt = [];
      for (let y = 0; y < m; y += d) yt.push(y);
      P.axes({ xTicks: xt, yTicks: yt.length <= 12 ? yt : yt.filter((_, i) => i % 2 === 0), zero: true });
      P.seg(-0.8, b, m - 0.2, b, 'curve warm dash thin');
      P.text(m - 0.3, b, 'b = ' + b, 'lbl warm', { anchor: 'end', dy: -12 });
      for (let x = 0; x < shown; x++) {
        const r = (a * x) % m;
        P.dot(x, r, r === b ? 'accent' : 'hollow', r === b ? 7 : 4);
      }
      ro.set('d', String(d));
      ro.set('div', b % d === 0 ? T.yes : T.no);
      ro.set('s', found.length ? found.join(', ') : '—');
      if (shown === 0) setNote(fig.note, T.start(a, b, m));
      else if (shown < m) setNote(fig.note, T.did(a, b, m, shown - 1, (a * (shown - 1)) % m));
      else if (!found.length) setNote(fig.note, T.none(a, b, m, d));
      else if (found.length === 1) setNote(fig.note, T.one(a, b, m, found[0]));
      else setNote(fig.note, T.many(m, d, found, m / d));
      bStep.disabled = shown >= m;
      bAll.disabled = shown >= m;
    }
    draw();
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(draw, 120);
    });
  });

  /* ------------------- Рисунок 2: корни x^d − 1 по простому модулю ------------------- */
  const PRIMES = [7, 11, 13, 17];

  MC.widget('roots-xd', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let p = PRIMES.includes(cfg.p) ? cfg.p : 13;
    let d = cfg.d || 4;
    const seg = F.seg(PRIMES.map((q) => ({ value: q, label: '$' + q + '$' })), p, (v) => {
      p = v;
      d = Math.min(d, p - 1);
      rebuildSlider();
      draw();
    }, T.prime.replace(/\$/g, ''));
    const sBox = H('div', { class: 'ctl-wrap' });
    function rebuildSlider() {
      const s = F.slider({ label: T.deg, min: 1, max: p - 1, step: 1, value: d, fmt: (v) => String(Math.round(v)), oninput: (v) => {
        d = Math.round(v);
        draw();
      } });
      sBox.replaceChildren(s.el);
    }
    rebuildSlider();
    fig.controls.append(H('div', { class: 'ctl' }, F.rich(T.prime), seg.el), sBox);
    const ro = F.readout(fig.readout, [
      { key: 'n', label: T.roots },
      { key: 'g', label: T.gcd },
      { key: 'q', label: T.divides },
    ]);

    let plot = null;
    let key = '';
    function build() {
      const W = U.clamp(Math.round(fig.plot.clientWidth || 520), 280, 520);
      const k = String(W);
      if (k === key && plot) return plot;
      key = k;
      fig.plot.replaceChildren();
      plot = new MC.Plot(fig.plot, { width: W, height: W, x: [-1.3, 1.3], y: [-1.3, 1.3], equal: true, label: T.aria2, margin: { l: 6, r: 6, t: 6, b: 6 } });
      return plot;
    }

    function draw() {
      const P = build();
      P.clear();
      P.back.replaceChildren();
      const n = p - 1;
      const pos = (x) => {
        const t = Math.PI / 2 - (2 * Math.PI * (x - 1)) / n;
        return [Math.cos(t), Math.sin(t)];
      };
      const ring = [];
      for (let i = 0; i <= 120; i++) ring.push([Math.cos((2 * Math.PI * i) / 120), Math.sin((2 * Math.PI * i) / 120)]);
      P.path(ring, 'curve faint');
      const roots = [];
      for (let x = 1; x <= n; x++) if (powmod(x, d, p) === 1) roots.push(x);
      for (let x = 1; x <= n; x++) {
        const [cx, cy] = pos(x);
        const isRoot = roots.includes(x);
        P.dot(cx, cy, isRoot ? 'accent' : 'hollow', isRoot ? 9 : 6);
        P.text(cx * 1.17, cy * 1.17, String(x), isRoot ? 'lbl accent' : 'lbl', { anchor: 'middle', dy: 5 });
      }
      const g = gcd(d, p - 1);
      P.text(0, 0.06, 'x' + String(d).split('').map((c) => SUP[c]).join('') + ' − 1 ≡ 0', 'lbl ink', { anchor: 'middle' });
      P.text(0, -0.16, '(mod ' + p + ')', 'lbl', { anchor: 'middle' });
      ro.set('n', String(roots.length) + ': ' + roots.join(', '));
      ro.set('g', String(g));
      ro.set('q', (p - 1) % d === 0 ? T.yes : T.no);
      if ((p - 1) % d === 0) setNote(fig.note, T.noteDiv(p, d, roots.length));
      else setNote(fig.note, T.noteNot(p, d, roots.length, g));
    }
    draw();
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(draw, 120);
    });
  });
})();
