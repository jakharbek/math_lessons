/* Урок 7.52 «Разложение целых чисел на простые множители» (Куликов, гл. 11, § 1):
 * рисунок 1 — делители числа по каноническому разложению, τ(n) и σ(n) (предложения 1.7–1.9);
 * рисунок 2 — решето Эратосфена по шагам (предложения 1.11–1.12). */
(function () {
  'use strict';
  const F = MC.fig;
  const S = MC.svg;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      title1: 'Делители числа $n = p_1^{\\alpha_1} \\ldots p_s^{\\alpha_s}$',
      title2: 'Решето Эратосфена',
      n: 'Число $n$',
      canon: 'разложение',
      tau: '$\\tau(n)$',
      sigma: '$\\sigma(n)$',
      proper: '$\\sigma(n) - n$',
      aria1: 'Таблица делителей числа',
      rowHead: (p) => p + '^δ',
      note1: (n, canon, tauF, tau, sigF, sig, kind) => 'Каноническое разложение: $' + n + ' = ' + canon + '$. Число делителей $\\tau(' + n + ') = ' + tauF + ' = ' + tau + '$, сумма делителей $\\sigma(' + n + ') = ' + sigF + ' = ' + sig + '$. ' + kind,
      prime: 'Число простое: делители только $1$ и $n$.',
      perfect: 'Сумма собственных делителей равна $n$ — число совершенное.',
      abundant: 'Сумма собственных делителей больше $n$ — число избыточное.',
      deficient: 'Сумма собственных делителей меньше $n$ — число недостаточное.',
      a: 'Граница $a$',
      step: 'Шаг',
      reset: 'Заново',
      p: 'текущее $p$',
      now: 'вычеркнуто на шаге',
      total: 'вычеркнуто всего',
      primes: 'найдено простых',
      aria2: 'Таблица чисел решета Эратосфена',
      note2start: (a) => 'Выписаны числа от $2$ до $' + a + '$. Нажмите «Шаг»: первое невычеркнутое число — простое $2$, вычеркнем его кратные.',
      note2step: (p, list, more) => 'Простое $p = ' + p + '$: вычеркнуты кратные ' + list + (more ? ' и ещё ' + more : '') + '. Первое новое вычеркнутое число — $p^2 = ' + p * p + '$: меньшие кратные $' + p + '$ уже вычеркнуты раньше.',
      note2none: (p) => 'Простое $p = ' + p + '$: новых кратных нет — все кратные $' + p + '$ уже вычеркнуты.',
      note2done: (p, a, cnt) => 'Следующее невычеркнутое число $' + p + '$ и $' + p + '^2 > ' + a + '$: по предложению 1.12 все оставшиеся числа простые. Простых чисел до $' + a + '$: ' + cnt + '.',
      note2over: (a, cnt) => 'Решето закончено: все невычеркнутые числа до $' + a + '$ простые, их ' + cnt + '.',
      dash: '—',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      title1: 'Divisors of $n = p_1^{\\alpha_1} \\ldots p_s^{\\alpha_s}$',
      title2: 'The sieve of Eratosthenes',
      n: 'Number $n$',
      canon: 'factorization',
      tau: '$\\tau(n)$',
      sigma: '$\\sigma(n)$',
      proper: '$\\sigma(n) - n$',
      aria1: 'Table of the divisors of a number',
      rowHead: (p) => p + '^δ',
      note1: (n, canon, tauF, tau, sigF, sig, kind) => 'Canonical factorization: $' + n + ' = ' + canon + '$. Number of divisors $\\tau(' + n + ') = ' + tauF + ' = ' + tau + '$, sum of divisors $\\sigma(' + n + ') = ' + sigF + ' = ' + sig + '$. ' + kind,
      prime: 'The number is prime: its only divisors are $1$ and $n$.',
      perfect: 'The proper divisors add up to $n$ — the number is perfect.',
      abundant: 'The proper divisors add up to more than $n$ — the number is abundant.',
      deficient: 'The proper divisors add up to less than $n$ — the number is deficient.',
      a: 'Bound $a$',
      step: 'Step',
      reset: 'Restart',
      p: 'current $p$',
      now: 'crossed out at this step',
      total: 'crossed out in total',
      primes: 'primes found',
      aria2: 'Number table of the sieve of Eratosthenes',
      note2start: (a) => 'The numbers from $2$ to $' + a + '$ are written out. Press “Step”: the first number not crossed out is the prime $2$; we cross out its multiples.',
      note2step: (p, list, more) => 'Prime $p = ' + p + '$: crossed out the multiples ' + list + (more ? ' and ' + more + ' more' : '') + '. The first newly crossed-out number is $p^2 = ' + p * p + '$: the smaller multiples of $' + p + '$ were crossed out earlier.',
      note2none: (p) => 'Prime $p = ' + p + '$: no new multiples — all multiples of $' + p + '$ are already crossed out.',
      note2done: (p, a, cnt) => 'The next number not crossed out is $' + p + '$ and $' + p + '^2 > ' + a + '$: by Proposition 1.12 all remaining numbers are prime. Primes up to $' + a + '$: ' + cnt + '.',
      note2over: (a, cnt) => 'The sieve is finished: all numbers up to $' + a + '$ not crossed out are prime; there are ' + cnt + ' of them.',
      dash: '—',
    },
    uz: {
      fig: (n) => n + '-rasm',
      title1: '$n = p_1^{\\alpha_1} \\ldots p_s^{\\alpha_s}$ sonining bo‘luvchilari',
      title2: 'Eratosfen g‘alviri',
      n: '$n$ soni',
      canon: 'yoyilma',
      tau: '$\\tau(n)$',
      sigma: '$\\sigma(n)$',
      proper: '$\\sigma(n) - n$',
      aria1: 'Son bo‘luvchilari jadvali',
      rowHead: (p) => p + '^δ',
      note1: (n, canon, tauF, tau, sigF, sig, kind) => 'Kanonik yoyilma: $' + n + ' = ' + canon + '$. Bo‘luvchilar soni $\\tau(' + n + ') = ' + tauF + ' = ' + tau + '$, bo‘luvchilar yig‘indisi $\\sigma(' + n + ') = ' + sigF + ' = ' + sig + '$. ' + kind,
      prime: 'Son tub: bo‘luvchilari faqat $1$ va $n$.',
      perfect: 'Xos bo‘luvchilar yig‘indisi $n$ ga teng — son mukammal.',
      abundant: 'Xos bo‘luvchilar yig‘indisi $n$ dan katta — son ortiqcha.',
      deficient: 'Xos bo‘luvchilar yig‘indisi $n$ dan kichik — son yetishmaydigan.',
      a: '$a$ chegara',
      step: 'Qadam',
      reset: 'Qaytadan',
      p: 'joriy $p$',
      now: 'qadamda o‘chirildi',
      total: 'jami o‘chirildi',
      primes: 'topilgan tub sonlar',
      aria2: 'Eratosfen g‘alviri sonlar jadvali',
      note2start: (a) => '$2$ dan $' + a + '$ gacha sonlar yozildi. «Qadam» ni bosing: birinchi o‘chirilmagan son — tub son $2$, uning karralilarini o‘chiramiz.',
      note2step: (p, list, more) => 'Tub son $p = ' + p + '$: karralilar o‘chirildi: ' + list + (more ? ' va yana ' + more + ' ta' : '') + '. Birinchi yangi o‘chirilgan son — $p^2 = ' + p * p + '$: $' + p + '$ ning kichikroq karralilari avvalroq o‘chirilgan.',
      note2none: (p) => 'Tub son $p = ' + p + '$: yangi karralilar yo‘q — $' + p + '$ ning barcha karralilari allaqachon o‘chirilgan.',
      note2done: (p, a, cnt) => 'Keyingi o‘chirilmagan son $' + p + '$ va $' + p + '^2 > ' + a + '$: 1.12-taklifga ko‘ra qolgan barcha sonlar tub. $' + a + '$ gacha tub sonlar: ' + cnt + ' ta.',
      note2over: (a, cnt) => 'G‘alvir tugadi: $' + a + '$ gacha o‘chirilmagan barcha sonlar tub, ular ' + cnt + ' ta.',
      dash: '—',
    },
  });

  /* ---------- Арифметика ---------- */
  /** Каноническое разложение: [[p, α], …] по возрастанию p. */
  function factor(n) {
    const out = [];
    let m = n;
    for (let p = 2; p * p <= m; p++) {
      if (m % p) continue;
      let a = 0;
      while (m % p === 0) {
        m /= p;
        a++;
      }
      out.push([p, a]);
    }
    if (m > 1) out.push([m, 1]);
    return out;
  }
  const texPow = (p, a) => (a === 1 ? String(p) : p + '^{' + a + '}');
  const canonTex = (f) => f.map(([p, a]) => texPow(p, a)).join(' \\cdot ');
  /** Делители числа по разложению (все наборы показателей). */
  function divisorsOf(f) {
    let ds = [1];
    for (const [p, a] of f) {
      const next = [];
      for (const d of ds) {
        let q = 1;
        for (let k = 0; k <= a; k++) {
          next.push(d * q);
          q *= p;
        }
      }
      ds = next;
    }
    return ds.sort((x, y) => x - y);
  }
  const sup = (a) => String(a).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
  const canonText = (f) => f.map(([p, a]) => (a === 1 ? String(p) : p + sup(a))).join('·');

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
  function text(svg, x, y, s, cls, size) {
    const node = S('text', { class: 'lbl ' + (cls || 'ink'), x, y, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, s);
    node.style.fontStyle = 'normal';
    node.style.fontSize = (size || 14) + 'px';
    svg.appendChild(node);
    return node;
  }

  /* ---------- Рисунок 1: делители по разложению ---------- */
  MC.widget('divisor-grid', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.title1 });
    const st = { n: cfg.n || 60 };
    let svg = null;
    const sl = F.slider({ label: T.n, min: 2, max: 400, step: 1, value: st.n, fmt: (v) => String(Math.round(v)), oninput: (v) => { st.n = Math.round(v); draw(); } });
    fig.controls.append(sl.el);
    const ro = F.readout(fig.readout, [
      { key: 'canon', label: T.canon },
      { key: 'tau', label: T.tau },
      { key: 'sigma', label: T.sigma },
      { key: 'proper', label: T.proper },
    ]);

    function draw() {
      const n = st.n;
      const f = factor(n);
      const [p1, a1] = f[0];
      const rest = f.slice(1);
      const cols = divisorsOf(rest); // делители n / p1^α1
      const W = width(fig.plot);
      const headW = Math.min(58, W * 0.16);
      const cell = Math.min(64, (W - headW - 4) / cols.length);
      const rowH = 34;
      const topH = 26;
      const H = topH + rowH * (a1 + 1) + 4;
      const Wt = headW + cell * cols.length + 4;
      if (svg) svg.remove();
      svg = S('svg', { class: 'pl', viewBox: '0 0 ' + Wt + ' ' + H, width: Wt, height: H, role: 'img', 'aria-label': T.aria1 });
      svg.style.maxWidth = '100%';
      svg.style.height = 'auto';
      const fs = (s) => (cell < 40 && s.length > 2 ? 11 : cell < 48 && s.length > 3 ? 12 : 14);
      // заголовки столбцов — делители m оставшейся части
      cols.forEach((m, j) => text(svg, headW + cell * (j + 0.5), topH / 2, String(m), 'faint', fs(String(m))));
      for (let k = 0; k <= a1; k++) {
        const y = topH + rowH * k;
        text(svg, headW / 2, y + rowH / 2, p1 + sup(k), 'faint', 13);
        cols.forEach((m, j) => {
          const d = m * Math.pow(p1, k);
          const x = headW + cell * j;
          const hi = d === n || d === 1;
          svg.appendChild(S('rect', { class: hi ? 'poly' : 'poly faint', x: x + 2, y: y + 2, width: cell - 4, height: rowH - 4, rx: 4 }));
          text(svg, x + cell / 2, y + rowH / 2, String(d), hi ? 'accent' : 'ink', fs(String(d)));
        });
      }
      fig.plot.appendChild(svg);

      const tau = f.reduce((s, [, a]) => s * (a + 1), 1);
      const sig = f.reduce((s, [p, a]) => s * (Math.pow(p, a + 1) - 1) / (p - 1), 1);
      ro.set('canon', canonText(f), 'accent');
      ro.set('tau', String(tau));
      ro.set('sigma', String(sig));
      ro.set('proper', String(sig - n));
      const tauF = f.map(([, a]) => '(' + a + ' + 1)').join('');
      const sigF = f.map(([p, a]) => '\\frac{' + p + '^{' + (a + 1) + '} - 1}{' + p + ' - 1}').join(' \\cdot ');
      const kind = tau === 2 ? T.prime : sig - n === n ? T.perfect : sig - n > n ? T.abundant : T.deficient;
      fig.note.replaceChildren(F.rich(T.note1(n, canonTex(f), tauF, tau, sigF, sig, kind)));
    }

    draw();
    onResize(fig.plot, draw);
  });

  /* ---------- Рисунок 2: решето Эратосфена ---------- */
  MC.widget('sieve', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.title2 });
    const st = { a: cfg.n || 50 };
    let svg = null;
    // состояние решета: crossed[x] — номер шага, на котором x вычеркнуто (0 — нет); prime[x] — шаг, когда x признано простым
    let crossed;
    let prime;
    let stepNo;
    let lastP;
    let finished;
    let note;

    const sl = F.slider({ label: T.a, min: 10, max: 150, step: 1, value: st.a, fmt: (v) => String(Math.round(v)), oninput: (v) => { st.a = Math.round(v); reset(); } });
    const bStep = F.button('step', T.step, () => step());
    const bReset = F.button('reset', T.reset, () => reset());
    const btns = MC.h('div', { class: 'ctl' }, bStep, bReset);
    btns.style.gap = '8px';
    fig.controls.append(sl.el, btns);
    const ro = F.readout(fig.readout, [
      { key: 'p', label: T.p },
      { key: 'now', label: T.now },
      { key: 'total', label: T.total },
      { key: 'primes', label: T.primes },
    ]);

    function reset() {
      crossed = new Array(st.a + 1).fill(0);
      prime = new Array(st.a + 1).fill(0);
      stepNo = 0;
      lastP = 0;
      finished = false;
      note = T.note2start(st.a);
      bStep.disabled = false;
      draw();
    }

    function nextCandidate() {
      for (let x = Math.max(2, lastP + 1); x <= st.a; x++) if (!crossed[x] && !prime[x]) return x;
      return 0;
    }

    function step() {
      if (finished) return;
      const p = nextCandidate();
      stepNo++;
      if (!p) {
        finished = true;
        note = T.note2over(st.a, prime.filter(Boolean).length);
      } else if (p * p > st.a) {
        // все оставшиеся — простые (предложение 1.12)
        for (let x = p; x <= st.a; x++) if (!crossed[x]) prime[x] = stepNo;
        lastP = st.a;
        finished = true;
        note = T.note2done(p, st.a, prime.filter(Boolean).length);
      } else {
        prime[p] = stepNo;
        lastP = p;
        const fresh = [];
        for (let x = 2 * p; x <= st.a; x += p) {
          if (!crossed[x]) {
            crossed[x] = stepNo;
            fresh.push(x);
          }
        }
        const shown = fresh.slice(0, 6).map((x) => '$' + x + '$').join(', ');
        note = fresh.length ? T.note2step(p, shown, Math.max(0, fresh.length - 6)) : T.note2none(p);
      }
      if (finished) bStep.disabled = true;
      draw();
    }

    function draw() {
      const a = st.a;
      const W = width(fig.plot);
      const perRow = W < 420 ? 10 : W < 600 ? 12 : 15;
      const cell = Math.min(46, (W - 4) / perRow);
      const rowH = Math.min(36, cell * 0.85 + 6);
      const count = a - 1;
      const rows = Math.ceil(count / perRow);
      const Wt = cell * perRow + 4;
      const H = rows * rowH + 4;
      if (svg) svg.remove();
      svg = S('svg', { class: 'pl', viewBox: '0 0 ' + Wt + ' ' + H, width: Wt, height: H, role: 'img', 'aria-label': T.aria2 });
      svg.style.maxWidth = '100%';
      svg.style.height = 'auto';
      const fs = cell < 30 ? 11 : cell < 38 ? 13 : 15;
      for (let x = 2; x <= a; x++) {
        const i = x - 2;
        const cx = 2 + cell * (i % perRow);
        const cy = 2 + rowH * Math.floor(i / perRow);
        const isNew = crossed[x] && crossed[x] === stepNo;
        const isOld = crossed[x] && !isNew;
        const isPrime = !!prime[x];
        let rectCls = 'poly faint';
        if (isPrime) rectCls = 'poly';
        else if (isNew) rectCls = 'area warm';
        if (!isOld) svg.appendChild(S('rect', { class: rectCls, x: cx + 2, y: cy + 2, width: cell - 4, height: rowH - 4, rx: 4 }));
        const t = text(svg, cx + cell / 2, cy + rowH / 2, String(x), isPrime ? 'accent' : isNew ? 'warm' : isOld ? 'faint' : 'ink', fs);
        if (isPrime) t.style.fontWeight = '600';
        if (isOld || isNew) svg.appendChild(S('line', { class: isNew ? 'curve warm thin' : 'curve faint', x1: cx + cell * 0.22, y1: cy + rowH * 0.72, x2: cx + cell * 0.78, y2: cy + rowH * 0.28 }));
      }
      fig.plot.appendChild(svg);
      const nowCnt = crossed.filter((s) => s && s === stepNo).length;
      ro.set('p', lastP && lastP <= a && prime[lastP] && !finished ? String(lastP) : T.dash, 'accent');
      ro.set('now', String(nowCnt), nowCnt ? 'warm' : '');
      ro.set('total', String(crossed.filter(Boolean).length));
      ro.set('primes', String(prime.filter(Boolean).length));
      fig.note.replaceChildren(F.rich(note));
    }

    reset();
    onResize(fig.plot, draw);
  });
})();
