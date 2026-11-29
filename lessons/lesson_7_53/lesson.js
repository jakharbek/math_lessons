/* Урок 7.53 «Наибольший общий делитель и наименьшее общее кратное» (Куликов, гл. 11, § 2):
 * рисунок 1 «Разложения, НОД и НОК» — столбики показателей простых множителей a и b:
 *   min(α_p, β_p) даёт нод (предложение 2.3), max(α_p, β_p) — [a, b] (предложение 2.15), нод · [a, b] = ab (2.20);
 * рисунок 2 «Идеал (a, b) на числовой оси» — точки идеала (a, b) = (d), текущая комбинация ka + lb
 *   и кнопка, подставляющая коэффициенты расширенного алгоритма Евклида (теоремы 2.4, 2.5). */
(function () {
  'use strict';
  const F = MC.fig;
  const S = MC.svg;

  const T = MC.i18n.pick({
    ru: {
      fig: (n) => 'Рисунок ' + n,
      t1: 'Разложения, НОД и НОК',
      t2: 'Идеал $(a, b)$ на числовой оси',
      aria1: 'Столбики показателей простых множителей чисел a и b; общая часть даёт НОД, верхняя граница — НОК',
      aria2: 'Числовая ось: точки идеала (a, b), числа a и b и текущая линейная комбинация ka + lb',
      gcd: 'нод$(a, b)$',
      lcm: '$[a, b]$',
      ab: '$ab$',
      prod: 'нод $\\cdot\\, [a, b]$',
      one: 'У $a = 1$ и $b = 1$ нет простых делителей: нод$(1, 1) = [1, 1] = 1$.',
      note1: (g, l) => 'Синие клетки — общая часть показателей: нод = ' + g + '. Синие вместе с оранжевыми — наибольший показатель каждого простого: [a, b] = ' + l + '.',
      coprime: ' Общих простых делителей нет — числа взаимно простые, нод = 1 и [a, b] = ab (предложение 2.19).',
      comb: '$ka + lb$',
      dval: 'нод$(a, b)$',
      inI: 'кратно нод',
      yes: 'да',
      bez: 'Найти $k$, $l$',
      note2: (v, d) => 'Значение ka + lb = ' + v + ' делится на ' + d + ': все линейные комбинации лежат в идеале (' + d + '), точки которого отмечены на оси.',
      hit: (d) => ' Получен сам нод: ' + d + ' = ka + lb — его линейное представление (теорема 2.5).',
      out: ' Точка вышла за пределы оси — уменьшите |k| или |l|.',
    },
    en: {
      fig: (n) => 'Figure ' + n,
      t1: 'Factorizations, gcd and lcm',
      t2: 'The ideal $(a, b)$ on the number line',
      aria1: 'Columns of prime exponents of a and b; the common part gives the gcd, the upper boundary gives the lcm',
      aria2: 'Number line: points of the ideal (a, b), the numbers a and b and the current linear combination ka + lb',
      gcd: '$\\gcd(a, b)$',
      lcm: '$[a, b]$',
      ab: '$ab$',
      prod: '$\\gcd \\cdot\\, [a, b]$',
      one: 'For $a = 1$ and $b = 1$ there are no prime divisors: $\\gcd(1, 1) = [1, 1] = 1$.',
      note1: (g, l) => 'Blue cells are the common part of the exponents: gcd = ' + g + '. Blue together with orange is the largest exponent of every prime: [a, b] = ' + l + '.',
      coprime: ' There are no common prime divisors — the numbers are coprime, gcd = 1 and [a, b] = ab (Proposition 2.19).',
      comb: '$ka + lb$',
      dval: '$\\gcd(a, b)$',
      inI: 'multiple of gcd',
      yes: 'yes',
      bez: 'Find $k$, $l$',
      note2: (v, d) => 'The value ka + lb = ' + v + ' is divisible by ' + d + ': all linear combinations lie in the ideal (' + d + '), whose points are marked on the line.',
      hit: (d) => ' The gcd itself is reached: ' + d + ' = ka + lb — its linear representation (Theorem 2.5).',
      out: ' The point left the visible line — decrease |k| or |l|.',
    },
    uz: {
      fig: (n) => n + '-rasm',
      t1: 'Yoyilmalar, EKUB va EKUK',
      t2: '$(a, b)$ ideal son o‘qida',
      aria1: 'a va b sonlarining tub ko‘paytuvchilari ko‘rsatkichlari ustunlari; umumiy qism EKUB ni, yuqori chegara EKUK ni beradi',
      aria2: 'Son o‘qi: (a, b) ideal nuqtalari, a va b sonlari hamda joriy ka + lb chiziqli kombinatsiya',
      gcd: 'EKUB$(a, b)$',
      lcm: '$[a, b]$',
      ab: '$ab$',
      prod: 'EKUB $\\cdot\\, [a, b]$',
      one: '$a = 1$ va $b = 1$ da tub bo‘luvchilar yo‘q: EKUB$(1, 1) = [1, 1] = 1$.',
      note1: (g, l) => 'Ko‘k kataklar — ko‘rsatkichlarning umumiy qismi: EKUB = ' + g + '. Ko‘k va to‘q sariq birgalikda — har bir tub sonning eng katta ko‘rsatkichi: [a, b] = ' + l + '.',
      coprime: ' Umumiy tub bo‘luvchilar yo‘q — sonlar o‘zaro tub, EKUB = 1 va [a, b] = ab (2.19-taklif).',
      comb: '$ka + lb$',
      dval: 'EKUB$(a, b)$',
      inI: 'EKUB ga karrali',
      yes: 'ha',
      bez: '$k$, $l$ ni topish',
      note2: (v, d) => 'ka + lb = ' + v + ' qiymati ' + d + ' ga bo‘linadi: barcha chiziqli kombinatsiyalar (' + d + ') idealda yotadi, uning nuqtalari o‘qda belgilangan.',
      hit: (d) => ' EKUB ning o‘zi hosil bo‘ldi: ' + d + ' = ka + lb — uning chiziqli ifodasi (2.5-teorema).',
      out: ' Nuqta o‘qdan chiqib ketdi — |k| yoki |l| ni kamaytiring.',
    },
  });

  /* ---------- Арифметика ---------- */
  const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
  /** Расширенный алгоритм Евклида: [d, x, y], d = ax + by. */
  function egcd(a, b) {
    if (b === 0) return [a, 1, 0];
    const [d, x, y] = egcd(b, a % b);
    return [d, y, x - Math.floor(a / b) * y];
  }
  /** Каноническое разложение: Map p → показатель. */
  function factor(n) {
    const f = new Map();
    let p = 2;
    while (p * p <= n) {
      while (n % p === 0) {
        f.set(p, (f.get(p) || 0) + 1);
        n /= p;
      }
      p++;
    }
    if (n > 1) f.set(n, (f.get(n) || 0) + 1);
    return f;
  }
  const num = (x) => (x < 0 ? '−' + -x : String(x));
  const sup = (k) => String(k).replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
  /** Запись произведения степеней: 2³·3·5 (пустое произведение — 1). */
  function powers(list) {
    const parts = list.filter(([, e]) => e > 0).map(([p, e]) => p + (e > 1 ? sup(e) : ''));
    return parts.length ? parts.join('·') : '1';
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
  function txt(svg, x, y, s, cls, o = {}) {
    const t = S('text', { class: cls || '', x, y, 'text-anchor': o.anchor || 'middle', 'dominant-baseline': 'central' }, s);
    if (o.size) t.style.fontSize = o.size + 'px';
    if (o.fill) t.style.fill = o.fill;
    if (o.normal) t.style.fontStyle = 'normal';
    svg.appendChild(t);
    return t;
  }

  /* ---------- Рисунок 1: столбики показателей ---------- */
  MC.widget('gcd-lcm-bars', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    const st = { a: cfg.a || 360, b: cfg.b || 84 };
    let svg = null;
    const sa = F.slider({ label: '$a$', min: 1, max: 400, step: 1, value: st.a, fmt: (v) => String(Math.round(v)), oninput: (v) => { st.a = Math.round(v); draw(); } });
    const sb = F.slider({ label: '$b$', min: 1, max: 400, step: 1, value: st.b, fmt: (v) => String(Math.round(v)), oninput: (v) => { st.b = Math.round(v); draw(); } });
    fig.controls.append(sa.el, sb.el);
    const ro = F.readout(fig.readout, [
      { key: 'g', label: T.gcd },
      { key: 'l', label: T.lcm },
      { key: 'ab', label: T.ab },
      { key: 'p', label: T.prod },
    ]);

    function draw() {
      const { a, b } = st;
      const fa = factor(a);
      const fb = factor(b);
      const primes = [...new Set([...fa.keys(), ...fb.keys()])].sort((x, y) => x - y);
      const W = width(fig.plot);
      const maxE = Math.max(1, ...primes.map((p) => Math.max(fa.get(p) || 0, fb.get(p) || 0)));
      const cell = Math.min(30, Math.max(14, 150 / maxE));
      const top = 30;
      const Hh = top + maxE * cell + 46;
      if (svg) svg.remove();
      svg = S('svg', { class: 'pl', viewBox: '0 0 ' + W + ' ' + Hh, width: W, height: Hh, role: 'img', 'aria-label': T.aria1 });
      svg.style.maxWidth = '100%';
      svg.style.height = 'auto';
      const n = Math.max(1, primes.length);
      const colW = Math.min(150, W / n);
      const x0 = (W - colW * n) / 2;
      const barW = Math.min(40, colW * 0.32);
      const base = top + maxE * cell;
      primes.forEach((p, i) => {
        const al = fa.get(p) || 0;
        const be = fb.get(p) || 0;
        const lo = Math.min(al, be);
        const cx = x0 + colW * (i + 0.5);
        [[al, cx - barW - 3, 'a'], [be, cx + 3, 'b']].forEach(([e, x, who]) => {
          for (let k = 0; k < e; k++) {
            const r = S('rect', { class: 'cell', x, y: base - (k + 1) * cell + 1.5, width: barW, height: cell - 3, rx: 3 });
            const common = k < lo;
            r.style.fill = common ? 'var(--accent-soft)' : 'var(--warm-soft)';
            r.style.stroke = common ? 'var(--accent)' : 'var(--warm)';
            r.style.strokeWidth = '1.25';
            svg.appendChild(r);
          }
          txt(svg, x + barW / 2, base + 13, who, 'lbl ink', { size: 14 });
          txt(svg, x + barW / 2, base - e * cell - 11, String(e), '', { size: 12, normal: true });
        });
        txt(svg, cx, base + 34, 'p = ' + p, 'lbl ink', { size: 14 });
      });
      svg.appendChild(S('line', { class: 'axis', x1: 8, y1: base + 0.5, x2: W - 8, y2: base + 0.5 }));
      if (!primes.length) txt(svg, W / 2, top + 20, '1', 'lbl ink', { size: 16 });
      fig.plot.appendChild(svg);
      const g = gcd(a, b);
      const l = (a / g) * b;
      const gList = primes.map((p) => [p, Math.min(fa.get(p) || 0, fb.get(p) || 0)]);
      const lList = primes.map((p) => [p, Math.max(fa.get(p) || 0, fb.get(p) || 0)]);
      ro.set('g', String(g), 'accent');
      ro.set('l', String(l), 'warm');
      ro.set('ab', String(a * b));
      ro.set('p', String(g * l), g * l === a * b ? 'accent' : 'warm');
      if (!primes.length) fig.note.replaceChildren(F.rich(T.one));
      else fig.note.textContent = T.note1(powers(gList) + ' = ' + g, powers(lList) + ' = ' + l) + (g === 1 ? T.coprime : '');
    }

    draw();
    onResize(fig.plot, draw);
  });

  /* ---------- Рисунок 2: идеал (a, b) на числовой оси ---------- */
  MC.widget('ideal-line', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    const st = { a: cfg.a || 12, b: cfg.b || 18, k: 1, l: 0 };
    let svg = null;
    const mk = (label, min, max, key) => F.slider({ label, min, max, step: 1, value: st[key], fmt: (v) => num(Math.round(v)), oninput: (v) => { st[key] = Math.round(v); draw(); } });
    const sa = mk('$a$', 1, 40, 'a');
    const sb = mk('$b$', 1, 40, 'b');
    const sk = mk('$k$', -20, 20, 'k');
    const sl = mk('$l$', -20, 20, 'l');
    const btn = F.button(null, '', () => {
      const [, x, y] = egcd(st.a, st.b);
      st.k = Math.max(-20, Math.min(20, x));
      st.l = Math.max(-20, Math.min(20, y));
      sk.set(st.k);
      sl.set(st.l);
      draw();
    });
    btn.replaceChildren(F.rich(T.bez));
    fig.controls.append(sa.el, sb.el, sk.el, sl.el, btn);
    const ro = F.readout(fig.readout, [
      { key: 'v', label: T.comb },
      { key: 'd', label: T.dval },
      { key: 'in', label: T.inI },
    ]);

    function draw() {
      const { a, b, k, l } = st;
      const d = gcd(a, b);
      const v = k * a + l * b;
      const W = width(fig.plot);
      const L = 2 * Math.max(a, b);
      const pad = 22;
      const X = (x) => pad + ((x + L) / (2 * L)) * (W - 2 * pad);
      const y = 70;
      const Hh = 130;
      if (svg) svg.remove();
      svg = S('svg', { class: 'pl', viewBox: '0 0 ' + W + ' ' + Hh, width: W, height: Hh, role: 'img', 'aria-label': T.aria2 });
      svg.style.maxWidth = '100%';
      svg.style.height = 'auto';
      svg.appendChild(S('line', { class: 'axis', x1: pad - 8, y1: y, x2: W - pad + 8, y2: y }));
      const step = (W - 2 * pad) / (2 * L);
      for (let x = -Math.floor(L / d) * d; x <= L; x += d) {
        if (step * d < 5) svg.appendChild(S('line', { class: 'leg', x1: X(x), y1: y - 6, x2: X(x), y2: y + 6 }));
        else svg.appendChild(S('circle', { class: 'dot small', cx: X(x), cy: y, r: 3.2 }));
      }
      txt(svg, X(0), y + 20, '0', '', { size: 12, normal: true });
      // a и b — над осью, d — под осью
      const mark = (x, label, cls, dy) => {
        svg.appendChild(S('line', { class: 'guide', x1: X(x), y1: y, x2: X(x), y2: y + dy * 0.6 }));
        txt(svg, X(x), y + dy, label, 'lbl ' + cls, { size: 14 });
      };
      mark(a, 'a', 'ink', -40);
      if (b !== a) mark(b, 'b', 'ink', -40);
      if (d !== a && d !== b) mark(d, 'd', 'accent', 40);
      else txt(svg, X(d), y + 40, 'd', 'lbl accent', { size: 14 });
      const inside = Math.abs(v) <= L;
      if (inside) {
        svg.appendChild(S('circle', { class: 'dot accent', cx: X(v), cy: y, r: 7 }));
      } else {
        const sx = v > 0 ? W - pad + 6 : pad - 6;
        const dir = v > 0 ? 1 : -1;
        svg.appendChild(S('path', { class: 'arrow accent', d: 'M' + (sx - 12 * dir) + ',' + (y - 8) + ' L' + sx + ',' + y + ' L' + (sx - 12 * dir) + ',' + (y + 8) }));
      }
      fig.plot.appendChild(svg);
      ro.set('v', num(v), v === d ? 'accent' : '');
      ro.set('d', String(d), 'accent');
      ro.set('in', T.yes);
      fig.note.textContent = T.note2(num(v), d) + (v === d ? T.hit(d) : '') + (inside ? '' : T.out);
    }

    draw();
    onResize(fig.plot, draw);
  });

  if (typeof module !== 'undefined') module.exports = { gcd, egcd, factor };
})();
