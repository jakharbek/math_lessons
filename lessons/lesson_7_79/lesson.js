/* Урок 7.79 «Целые и рациональные корни полинома. Критерий неприводимости» (Куликов, гл. 17, § 1):
 * рисунок 1 «Поиск рациональных корней» — кандидаты m/q (m | a₀, q | aₙ, НОД(m, q) = 1, q > 0, теорема 1.1)
 *   проверяются по одному схемой Горнера в точных дробях; кнопки «Шаг» и «Заново»;
 * рисунок 2 «Критерий Эйзенштейна и сдвиг x ↦ x + a» — коэффициенты f(x + a), их делимость на простое p,
 *   делимость свободного члена на p² и вывод по теореме 1.5 (с переносом на f — упражнение 9).
 * Корни и сдвиги проверены sympy (roots(..., filter='Q'), expand(f.subs(x, x + a))). */
(function () {
  'use strict';
  const F = MC.fig;
  const H = MC.h;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      aria1: 'График полинома и кандидаты в рациональные корни на оси x',
      aria2: 'Показатели степени p в коэффициентах: точка (k, v), где p^v — наибольшая степень p, делящая коэффициент при x^k',
      t1: 'Поиск рациональных корней',
      t2: 'Критерий Эйзенштейна и сдвиг $x \\mapsto x + a$',
      poly: 'полином', step: 'Шаг', reset: 'Заново', prime: 'простое $p$', shift: 'сдвиг $a$',
      cand: 'кандидатов', checked: 'проверено', found: 'корни',
      thC: 'кандидат $m/q$', thH: 'схема Горнера', thV: 'значение', thR: 'итог',
      root: 'корень', notRoot: 'не корень',
      s0: (n) => 'По теореме 1.1 рациональный корень $m/q$ (несократимый, $q > 0$) обязан иметь $m \\mid a_0$ и $q \\mid a_n$. Таких кандидатов ' + n + '. Нажмите «Шаг» — проверим следующий.',
      sk: (c, ok) => 'Кандидат $' + c + '$: последнее число строки Горнера — значение полинома в этой точке; ' + (ok ? 'оно равно $0$ — это корень.' : 'оно не равно $0$ — не корень.'),
      done: (r) => 'Все кандидаты проверены. ' + (r ? 'Рациональные корни: $' + r + '$; других нет — по теореме 1.1 их не бывает вне списка.' : 'Рациональных корней нет: ни один кандидат не подошёл, а вне списка их не бывает.'),
      thK: 'степень', thCoef: 'коэффициент', thP: 'делится на $p$?', yes: 'да', no: 'нет', lead: 'старший',
      okE: (p) => 'Условия выполнены: все коэффициенты, кроме старшего, делятся на $' + p + '$, старший не делится, свободный член не делится на $' + p + '^2$. По теореме 1.5 полином неприводим над $\\mathbf{Q}$.',
      okShift: (p, a) => 'Условия выполнены для $g(x) = f(x ' + a + ')$ и $p = ' + p + '$: $g$ неприводим по теореме 1.5, значит, неприводим и $f$ (упражнение 9: замена $x \\mapsto x ' + a + '$ сохраняет степени множителей).',
      bad: (why) => 'Критерий не применим: ' + why + '. Это не доказывает приводимость — попробуйте другое $p$ или сдвиг.',
      wLead: (p) => 'старший коэффициент делится на $' + p + '$',
      wMid: (p) => 'не все младшие коэффициенты делятся на $' + p + '$',
      wSq: (p) => 'свободный член делится на $' + p + '^2$',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      aria1: 'Graph of the polynomial and the candidates for rational roots on the x axis',
      aria2: 'Exponents of p in the coefficients: the point (k, v), where p^v is the largest power of p dividing the coefficient of x^k',
      t1: 'Searching for rational roots',
      t2: 'Eisenstein’s criterion and the shift $x \\mapsto x + a$',
      poly: 'polynomial', step: 'Step', reset: 'Reset', prime: 'prime $p$', shift: 'shift $a$',
      cand: 'candidates', checked: 'checked', found: 'roots',
      thC: 'candidate $m/q$', thH: 'Horner’s scheme', thV: 'value', thR: 'result',
      root: 'root', notRoot: 'not a root',
      s0: (n) => 'By Theorem 1.1 a rational root $m/q$ (in lowest terms, $q > 0$) must have $m \\mid a_0$ and $q \\mid a_n$. There are ' + n + ' such candidates. Press “Step” to check the next one.',
      sk: (c, ok) => 'Candidate $' + c + '$: the last number of the Horner row is the value of the polynomial at this point; ' + (ok ? 'it equals $0$ — a root.' : 'it is not $0$ — not a root.'),
      done: (r) => 'All candidates are checked. ' + (r ? 'Rational roots: $' + r + '$; there are no others — by Theorem 1.1 none lie outside the list.' : 'There are no rational roots: no candidate works, and none lie outside the list.'),
      thK: 'degree', thCoef: 'coefficient', thP: 'divisible by $p$?', yes: 'yes', no: 'no', lead: 'leading',
      okE: (p) => 'The conditions hold: all coefficients except the leading one are divisible by $' + p + '$, the leading one is not, the constant term is not divisible by $' + p + '^2$. By Theorem 1.5 the polynomial is irreducible over $\\mathbf{Q}$.',
      okShift: (p, a) => 'The conditions hold for $g(x) = f(x ' + a + ')$ and $p = ' + p + '$: $g$ is irreducible by Theorem 1.5, hence so is $f$ (Exercise 9: the substitution $x \\mapsto x ' + a + '$ preserves the degrees of factors).',
      bad: (why) => 'The criterion does not apply: ' + why + '. This does not prove reducibility — try another $p$ or shift.',
      wLead: (p) => 'the leading coefficient is divisible by $' + p + '$',
      wMid: (p) => 'not all lower coefficients are divisible by $' + p + '$',
      wSq: (p) => 'the constant term is divisible by $' + p + '^2$',
    },
    uz: {
      fig: (n) => n + '-rasm',
      aria1: 'Polinom grafigi va x o‘qidagi ratsional ildiz nomzodlari',
      aria2: 'Koeffitsiyentlardagi p darajalarining ko‘rsatkichlari: (k, v) nuqta, bu yerda p^v — p ning x^k oldidagi koeffitsiyentni bo‘ladigan eng katta darajasi',
      t1: 'Ratsional ildizlarni izlash',
      t2: 'Eyzenshteyn mezoni va $x \\mapsto x + a$ siljitish',
      poly: 'polinom', step: 'Qadam', reset: 'Qaytadan', prime: '$p$ tub son', shift: '$a$ siljitish',
      cand: 'nomzodlar', checked: 'tekshirildi', found: 'ildizlar',
      thC: '$m/q$ nomzod', thH: 'Gorner sxemasi', thV: 'qiymat', thR: 'natija',
      root: 'ildiz', notRoot: 'ildiz emas',
      s0: (n) => '1.1-teoremaga ko‘ra $m/q$ ratsional ildiz (qisqarmas, $q > 0$) uchun $m \\mid a_0$ va $q \\mid a_n$ bo‘lishi shart. Bunday nomzodlar ' + n + ' ta. «Qadam» tugmasini bosing — navbatdagisini tekshiramiz.',
      sk: (c, ok) => '$' + c + '$ nomzod: Gorner satrining oxirgi soni — polinomning shu nuqtadagi qiymati; ' + (ok ? 'u $0$ ga teng — bu ildiz.' : 'u $0$ emas — ildiz emas.'),
      done: (r) => 'Barcha nomzodlar tekshirildi. ' + (r ? 'Ratsional ildizlar: $' + r + '$; boshqasi yo‘q — 1.1-teoremaga ko‘ra ular ro‘yxatdan tashqarida bo‘lmaydi.' : 'Ratsional ildiz yo‘q: birorta nomzod mos kelmadi, ro‘yxatdan tashqarida esa ular bo‘lmaydi.'),
      thK: 'daraja', thCoef: 'koeffitsiyent', thP: '$p$ ga bo‘linadimi?', yes: 'ha', no: 'yo‘q', lead: 'bosh',
      okE: (p) => 'Shartlar bajarildi: bosh koeffitsiyentdan boshqa barcha koeffitsiyentlar $' + p + '$ ga bo‘linadi, bosh koeffitsiyent bo‘linmaydi, ozod had $' + p + '^2$ ga bo‘linmaydi. 1.5-teoremaga ko‘ra polinom $\\mathbf{Q}$ ustida keltirilmaydigan.',
      okShift: (p, a) => '$g(x) = f(x ' + a + ')$ va $p = ' + p + '$ uchun shartlar bajarildi: 1.5-teoremaga ko‘ra $g$ keltirilmaydigan, demak, $f$ ham (9-mashq: $x \\mapsto x ' + a + '$ almashtirish ko‘paytuvchilar darajalarini saqlaydi).',
      bad: (why) => 'Mezonni qo‘llab bo‘lmaydi: ' + why + '. Bu keltiriluvchanlikni isbotlamaydi — boshqa $p$ yoki siljitishni sinang.',
      wLead: (p) => 'bosh koeffitsiyent $' + p + '$ ga bo‘linadi',
      wMid: (p) => 'kichik koeffitsiyentlar orasida $' + p + '$ ga bo‘linmaydigani bor',
      wSq: (p) => 'ozod had $' + p + '^2$ ga bo‘linadi',
    },
  });

  const setNote = (el, str) => el.replaceChildren(F.rich(str));
  const gcd = (a, b) => {
    a = Math.abs(a);
    b = Math.abs(b);
    while (b) [a, b] = [b, a % b];
    return a;
  };
  /** Дробь n/d в несократимом виде, d > 0. */
  const fr = (n, d = 1) => {
    if (d < 0) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d) || 1;
    return { n: n / g, d: d / g };
  };
  const add = (a, b) => fr(a.n * b.d + b.n * a.d, a.d * b.d);
  const mul = (a, b) => fr(a.n * b.n, a.d * b.d);
  const tex = (f) => {
    const s = f.n < 0 ? '-' : '';
    return f.d === 1 ? String(f.n) : s + '\\frac{' + Math.abs(f.n) + '}{' + f.d + '}';
  };
  /** Полином по убывающим степеням в TeX. */
  function polyTex(co) {
    const n = co.length - 1;
    let out = '';
    co.forEach((a, i) => {
      if (a === 0) return;
      const e = n - i;
      const abs = Math.abs(a);
      const coef = abs === 1 && e > 0 ? '' : String(abs);
      const pw = e === 0 ? '' : e === 1 ? 'x' : 'x^{' + e + '}';
      out += (a < 0 ? (out ? ' - ' : '-') : out ? ' + ' : '') + coef + pw;
    });
    return out || '0';
  }
  const divisors = (n) => {
    const out = [];
    for (let d = 1; d <= Math.abs(n); d++) if (n % d === 0) out.push(d);
    return out;
  };
  const width = (fig) => MC.util.clamp(Math.round(fig.plot.clientWidth || 720), 300, 720);
  function onResize(fn) {
    let rt = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(fn, 120);
    });
  }
  const cell = (tag, str) => {
    const c = H(tag);
    c.appendChild(F.rich(str));
    return c;
  };

  /* ------------------- Рисунок 1: рациональные корни ------------------- */
  // коэффициенты по убывающим степеням; свободный член ≠ 0
  const RPOLYS = [
    [2, -3, -3, 2],     // (x − 2)(x + 1)(2x − 1)
    [6, -11, 6, -1],    // (x − 1)(2x − 1)(3x − 1)
    [3, 1, 1, -2],      // (3x − 2)(x² + x + 1)
    [1, 0, -1, -1],     // x³ − x − 1: рациональных корней нет
    [1, 0, 1, -2],      // упражнение 2 (e): (x − 1)(x² + x + 2)
  ];
  function candidates(co) {
    const a0 = co[co.length - 1];
    const an = co[0];
    const seen = new Set();
    const out = [];
    for (const m of divisors(a0)) for (const q of divisors(an)) for (const s of [1, -1]) {
      if (gcd(m, q) !== 1) continue;
      const key = s * m + '/' + q;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(fr(s * m, q));
    }
    return out.sort((a, b) => a.n / a.d - b.n / b.d);
  }
  /** Строка схемы Горнера: b_n = a_n, b_k = b_{k+1}·c + a_k; последнее число — f(c). */
  function horner(co, c) {
    const row = [fr(co[0])];
    for (let i = 1; i < co.length; i++) row.push(add(mul(row[i - 1], c), fr(co[i])));
    return row;
  }

  MC.widget('ratroots', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    let pi = cfg.poly || 0;
    let k = 0; // проверено кандидатов
    const seg = F.seg(RPOLYS.map((co, i) => ({ value: i, label: '$' + polyTex(co) + '$' })), pi, (v) => {
      pi = v;
      k = 0;
      draw();
    }, T.poly);
    const bStep = F.button('step', T.step, () => {
      k++;
      draw();
    });
    const bReset = F.button('reset', T.reset, () => {
      k = 0;
      draw();
    });
    fig.controls.append(seg.el, H('div', { class: 'ctl' }, bStep, bReset));
    const ro = F.readout(fig.readout, [
      { key: 'c', label: T.cand },
      { key: 'k', label: T.checked },
      { key: 'r', label: T.found },
    ]);

    function draw() {
      const co = RPOLYS[pi];
      const C = candidates(co);
      k = Math.min(k, C.length);
      const head = H('tr', null, cell('th', T.thC), cell('th', T.thH), cell('th', T.thV), cell('th', T.thR));
      const roots = [];
      const rows = C.map((c, i) => {
        if (i >= k) return H('tr', null, cell('td', '$' + tex(c) + '$'), H('td'), H('td'), H('td'));
        const row = horner(co, c);
        const v = row[row.length - 1];
        const ok = v.n === 0;
        if (ok) roots.push(tex(c));
        const hr = H('td');
        hr.appendChild(F.rich('$' + row.map(tex).join(',\\ ') + '$'));
        hr.style.whiteSpace = 'nowrap';
        const res = H('td', null, ok ? T.root : T.notRoot);
        if (ok) {
          res.style.color = 'var(--accent)';
          res.style.fontWeight = '600';
        } else res.style.color = 'var(--fg3)';
        const tr = H('tr', null, cell('td', '$' + tex(c) + '$'), hr, cell('td', '$' + tex(v) + '$'), res);
        if (i === k - 1) tr.style.background = 'var(--bg2)';
        return tr;
      });
      const title = H('p', { class: 'fig-note' });
      title.style.overflowX = 'auto';
      title.style.position = 'relative';
      title.appendChild(F.rich('$f = ' + polyTex(co) + '$'));
      const table = H('table', { class: 'data' }, H('thead', null, head), H('tbody', null, ...rows));
      const box = H('div');
      fig.plot.replaceChildren(title, box, H('div', { class: 'table-wrap' }, table));
      // график f и кандидаты на оси x
      const ev = (t) => co.reduce((v, a) => v * t + a, 0);
      const X = Math.max(...C.map((c) => Math.abs(c.n / c.d))) + 0.6;
      let lo = 0;
      let hi = 0;
      for (let i = 0; i <= 200; i++) {
        const v = ev(-X + (2 * X * i) / 200);
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
      const pad = (hi - lo) * 0.08 || 1;
      const W = width(fig);
      const P = new MC.Plot(box, { width: W, height: Math.round(Math.min(W * 0.5, 280)), x: [-X, X], y: [lo - pad, hi + pad], label: T.aria1 });
      P.axes({ xLabel: 'x', yLabel: 'f' });
      P.fn(ev, 'curve');
      C.forEach((c, i) => {
        const v = c.n / c.d;
        if (i >= k) P.dot(v, 0, 'hollow small', 4);
        else P.dot(v, 0, horner(co, c).slice(-1)[0].n === 0 ? 'accent' : 'warm', i === k - 1 ? 7 : 5);
      });
      const allRoots = C.filter((c) => horner(co, c).slice(-1)[0].n === 0).map(tex);
      ro.set('c', String(C.length));
      ro.set('k', String(k));
      ro.set('r', k === C.length ? (allRoots.length ? allRoots.join('; ').replace(/\\frac\{(\d+)\}\{(\d+)\}/g, '$1/$2').replace(/-/g, '−') : '—') : '…');
      bStep.disabled = k >= C.length;
      if (k === 0) setNote(fig.note, T.s0(C.length));
      else if (k < C.length) {
        const c = C[k - 1];
        setNote(fig.note, T.sk(tex(c), horner(co, c).slice(-1)[0].n === 0));
      } else setNote(fig.note, T.done(allRoots.join(',\\ ')));
    }
    draw();
    onResize(draw);
  });

  /* ------------------- Рисунок 2: критерий Эйзенштейна ------------------- */
  const EPOLYS = [
    [1, 1, 1, 1, 1],         // x⁴ + x³ + x² + x + 1 (упражнение 3, p = 5): Эйзенштейн после сдвига a = 1
    [1, 1, 1],               // x² + x + 1: p = 3, a = 1
    [1, 0, 0, 0, 1],         // x⁴ + 1: p = 2, a = 1
    [2, 6, 0, -9, 0, 12],    // упражнение 2 (a): p = 3, a = 0
    [1, 0, 0, -12],          // упражнение 2 (d): p = 3, a = 0
  ];
  const PRIMES = [2, 3, 5, 7];
  const SHIFTS = [0, 1, -1, 2];
  /** Коэффициенты f(x + a) по убывающим степеням (схема Горнера, повторённая n раз). */
  function shift(co, a) {
    const c = co.slice();
    const n = c.length - 1;
    for (let i = 0; i < n; i++) for (let j = 1; j <= n - i; j++) c[j] += a * c[j - 1];
    return c;
  }

  MC.widget('eisenstein', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    let pi = cfg.poly || 0;
    let p = cfg.p || 5;
    let a = cfg.a || 0;
    const sPoly = F.seg(EPOLYS.map((co, i) => ({ value: i, label: '$' + polyTex(co) + '$' })), pi, (v) => {
      pi = v;
      draw();
    }, T.poly);
    const sP = F.seg(PRIMES.map((v) => ({ value: v, label: '$p = ' + v + '$' })), p, (v) => {
      p = v;
      draw();
    }, T.prime);
    const sA = F.seg(SHIFTS.map((v) => ({ value: v, label: '$a = ' + (v < 0 ? '-' + -v : v) + '$' })), a, (v) => {
      a = v;
      draw();
    }, T.shift);
    fig.controls.append(sPoly.el, sP.el, sA.el);

    function draw() {
      const co = EPOLYS[pi];
      const g = shift(co, a);
      const n = g.length - 1;
      const aT = a === 0 ? '' : a > 0 ? '+ ' + a : '- ' + -a;
      const title = H('p', { class: 'fig-note' });
      title.style.overflowX = 'auto';
      title.style.position = 'relative';
      title.appendChild(F.rich(a === 0 ? '$f = ' + polyTex(co) + '$' : '$g(x) = f(x ' + aT + ') = ' + polyTex(g) + '$'));
      const hk = H('tr', null, cell('th', T.thK));
      const hc = H('tr', null, cell('th', T.thCoef));
      const hp = H('tr', null, cell('th', T.thP));
      // столбцы по возрастанию степеней, как c_0, c_1, …, c_n у Куликова
      const c0 = g[n];
      const sq = H('tr', null, cell('th', '$c_0$ : $p^2$?'));
      for (let e = 0; e <= n; e++) {
        const c = g[n - e];
        hk.appendChild(cell('td', '$' + e + '$'));
        hc.appendChild(cell('td', '$' + (c < 0 ? '-' + -c : c) + '$'));
        const dv = c % p === 0;
        const want = e === n ? !dv : dv;
        const td = H('td', null, (dv ? T.yes : T.no) + (e === n ? ' (' + T.lead + ')' : ''));
        td.style.color = want ? 'var(--accent)' : 'var(--warm)';
        td.style.fontWeight = '600';
        td.style.whiteSpace = 'nowrap';
        hp.appendChild(td);
        if (e === 0) {
          const tdq = H('td', null, c0 % (p * p) === 0 ? T.yes : T.no);
          tdq.style.color = c0 % (p * p) === 0 ? 'var(--warm)' : 'var(--accent)';
          tdq.style.fontWeight = '600';
          sq.appendChild(tdq);
        } else sq.appendChild(H('td'));
      }
      const table = H('table', { class: 'data' }, H('tbody', null, hk, hc, hp, sq));
      table.style.textAlign = 'center';
      const box = H('div');
      fig.plot.replaceChildren(title, box, H('div', { class: 'table-wrap' }, table));
      // показатель v: c_k делится на p^v и не делится на p^(v+1); нулевой коэффициент — полая точка на высоте 3
      const val = (c) => {
        if (c === 0) return Infinity;
        let v = 0;
        while (c % p === 0) {
          c /= p;
          v++;
        }
        return v;
      };
      const W = width(fig);
      const P = new MC.Plot(box, { width: W, height: Math.round(Math.min(W * 0.42, 220)), x: [-0.6, n + 0.6], y: [-0.5, 3.6], label: T.aria2 });
      P.axes({ xLabel: 'k', yLabel: 'v', xTicks: Array.from({ length: n + 1 }, (_, i) => i), yTicks: [0, 1, 2, 3], zero: true });
      P.seg(0, 1, n, 0, 'curve accent dash');
      for (let e = 0; e <= n; e++) {
        const c = g[n - e];
        const v = val(c);
        const ok = e === 0 ? v === 1 : e === n ? v === 0 : v >= 1;
        if (v === Infinity) P.dot(e, 3, 'hollow', 5);
        else P.dot(e, Math.min(v, 3), ok ? 'accent' : 'warm', 6);
      }
      const why = [];
      if (g[0] % p === 0) why.push(T.wLead(p));
      if (g.slice(1).some((c) => c % p !== 0)) why.push(T.wMid(p));
      if (c0 % (p * p) === 0) why.push(T.wSq(p));
      if (why.length) setNote(fig.note, T.bad(why.join('; ')));
      else setNote(fig.note, a === 0 ? T.okE(p) : T.okShift(p, aT));
    }
    draw();
    onResize(draw);
  });
})();
