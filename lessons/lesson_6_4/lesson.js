/* Урок 6.4 «Стохастический спуск»: пути полного и стохастического спуска (sgd-path), распределение градиента
 * пакета (sgd-batch), постоянный и убывающий шаг (sgd-ball).
 * Чистое ядро MC.sgdLesson (данные, точные распределения, рекурсии, спуск по зерну) проверяет tests/js/lessons_optimization.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;

  /* ------------------------------------- ядро ------------------------------------- */
  /** Mulberry32: равномерные числа на [0, 1) по зерну. */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const normal = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  function shuffle(n, r) {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* сквозной пример: восемь ответов, модель — одно число w, f(w) = среднее ½(w − yᵢ)² */
  const Y = [1, 1, 2, 3, 3, 4, 5, 5];
  const MEAN = 3;
  const VAR = 2.25;

  /** Точное распределение градиента пакета из B объектов в точке w: [{g, p}].
   *  repl — выбор с возвращением, иначе — B разных объектов. */
  function batchDist(B, repl, w = 0) {
    // cnt[k].get(s) — число способов набрать k объектов с суммой ответов s
    let cnt = Array.from({ length: B + 1 }, () => new Map());
    cnt[0].set(0, 1);
    if (repl) {
      for (let k = 0; k < B; k++) for (const [s, c] of cnt[k]) for (const y of Y) cnt[k + 1].set(s + y, (cnt[k + 1].get(s + y) || 0) + c);
    } else {
      for (const y of Y) for (let k = B - 1; k >= 0; k--) for (const [s, c] of [...cnt[k]]) cnt[k + 1].set(s + y, (cnt[k + 1].get(s + y) || 0) + c);
    }
    const all = [...cnt[B].values()].reduce((a, b) => a + b, 0);
    return [...cnt[B]].map(([s, c]) => ({ g: w - s / B, p: c / all })).sort((a, b) => a.g - b.g);
  }
  const batchVar = (B, repl, n = Y.length, v = VAR) => (repl ? v / B : (v / B) * ((n - B) / (n - 1)));

  /** Расписания шага для рисунка 3: t — номер шага с нуля, T — всего шагов. */
  const SCHED = {
    const: (eta) => () => eta,
    drop: (eta, T) => (t) => (t < T / 2 ? eta : eta / 10),
    inv: () => (t) => 2 / (t + 2),
  };
  /** E(w_t − 3)² точно: e ← (1 − η)² e + η² σ²/B. */
  function expected(sched, T, B, w0) {
    const out = [(w0 - MEAN) ** 2];
    for (let t = 0; t < T; t++) out.push((1 - sched(t)) ** 2 * out[t] + (sched(t) ** 2 * VAR) / B);
    return out;
  }
  /** Один запуск: пакет с возвращением, случайность по зерну. Возвращает w_0 … w_T. */
  function run(sched, T, B, w0, seed) {
    const r = rng(seed);
    const w = [w0];
    for (let t = 0; t < T; t++) {
      let s = 0;
      for (let i = 0; i < B; i++) s += Y[Math.floor(r() * Y.length)];
      w.push(w[t] - sched(t) * (w[t] - s / B));
    }
    return w;
  }
  const floorOf = (eta, B) => (eta * VAR) / (B * (2 - eta));

  /* рисунок 1: линейная регрессия на 64 объектах, потери — среднее ½(wx + b − y)² */
  const DATA = (() => {
    const r = rng(7);
    return Array.from({ length: 64 }, () => {
      const x = -1 + 3 * r();
      return [x, 2 * x + 1 + 0.8 * normal(r)];
    });
  })();
  const M = DATA.reduce((m, [x, y]) => [m[0] + x / 64, m[1] + y / 64, m[2] + (x * x) / 64, m[3] + (x * y) / 64, m[4] + (y * y) / 64], [0, 0, 0, 0, 0]);
  const reg = {
    f: (w, b) => (w * w * M[2] + b * b + M[4]) / 2 + w * b * M[0] - w * M[3] - b * M[1],
    g: (w, b) => [w * M[2] + b * M[0] - M[3], w * M[0] + b - M[1]],
  };
  {
    const w = (M[3] - M[0] * M[1]) / (M[2] - M[0] ** 2);
    const h = Math.sqrt((M[2] - 1) ** 2 + 4 * M[0] ** 2);
    Object.assign(reg, { w, b: M[1] - w * M[0], mu: (M[2] + 1 - h) / 2, L: (M[2] + 1 + h) / 2 });
    reg.min = reg.f(reg.w, reg.b);
  }
  /** Путь спуска за epochs эпох пакетами по B (объекты заново перемешиваются в каждой эпохе). B = 64 — полный спуск. */
  function descend({ B, eta, epochs, seed, start }) {
    const r = rng(seed);
    let [w, b] = start;
    const pts = [[w, b]];
    for (let e = 0; e < epochs; e++) {
      const order = shuffle(DATA.length, r);
      for (let i = 0; i < order.length; i += B) {
        let gw = 0;
        let gb = 0;
        for (let j = i; j < i + B; j++) {
          const [x, y] = DATA[order[j]];
          const d = w * x + b - y;
          gw += (d * x) / B;
          gb += d / B;
        }
        w -= eta * gw;
        b -= eta * gb;
        pts.push([w, b]);
      }
    }
    return pts;
  }
  MC.sgdLesson = { rng, normal, shuffle, Y, MEAN, VAR, batchDist, batchVar, SCHED, expected, run, floorOf, DATA, reg, descend };
  if (!MC.widget) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      again: 'Другой запуск',
      a: {
        kicker: 'Рисунок 1', title: 'Один бюджет, два пути', aria: 'Линии уровня потерь и пути полного и стохастического спуска',
        B: 'Размер пакета $B$', e: 'Эпохи', eta: 'Шаг $\\eta$', sg: 'шагов SGD', gd: 'шагов полного спуска', fs: 'SGD: $f - f^*$', fg: 'полный: $f - f^*$',
        full: 'Пакет — все 64 объекта: это и есть полный спуск, пути совпали.',
        ahead: 'Объектов просмотрено поровну, а SGD ближе к минимуму: он успел сделать больше шагов.',
        behind: 'Полный спуск уже ближе: шум не даёт SGD подойти вплотную. Уменьшите шаг или увеличьте пакет.',
      },
      b: {
        kicker: 'Рисунок 2', title: 'Все возможные градиенты пакета', aria: 'Распределение градиента пакета: столбики — вероятности значений',
        repl: { yes: 'с возвращением', no: 'без возвращения' }, how: 'Как набран пакет', B: 'Размер пакета $B$', w: 'Точка $w$',
        m: 'среднее', sd: 'разброс $\\sqrt{\\mathrm{Var}}$', wrong: 'не туда или ни с места', full: 'полный градиент',
        ok: 'Среднее распределения совпадает с полным градиентом (линия). Полоса — одно стандартное отклонение в обе стороны.',
        min: 'Точка почти в минимуме: полный градиент близок к нулю, и направление шага решает случай.',
        all: 'В пакете все восемь объектов, каждый по разу: случайности не осталось.',
      },
      c: {
        kicker: 'Рисунок 3', title: 'Шаг и шум у минимума', aria: 'Квадрат расстояния до минимума по шагам, логарифмическая шкала',
        sched: 'Расписание шага', names: { const: 'постоянный', drop: 'в 10 раз меньше с середины', inv: '$\\frac{2}{t + 2}$' },
        eta: 'Шаг $\\eta$', B: 'Пакет $B$', one: 'этот запуск, шаг 400', mean: 'в среднем, шаг 400', floor: 'уровень шума',
        x: 'шаг t', none: 'нет',
        const: (v) => 'Среднее падает и выходит на уровень ' + v + '. Ниже постоянный шаг не пускает, сколько ни ждать.',
        drop: 'После уменьшения шага в 10 раз уровень шума падает примерно в 10 раз.',
        inv: 'Убывающий шаг: уровня нет, среднее падает примерно как 1/t.',
      },
    },
    en: {
      again: 'Another run',
      a: {
        kicker: 'Figure 1', title: 'One budget, two paths', aria: 'Level curves of the loss and the paths of full and stochastic descent',
        B: 'Batch size $B$', e: 'Epochs', eta: 'Step $\\eta$', sg: 'SGD steps', gd: 'full descent steps', fs: 'SGD: $f - f^*$', fg: 'full: $f - f^*$',
        full: 'The batch is all 64 objects: this is full descent itself, the paths coincide.',
        ahead: 'Both have looked at the same number of objects, and SGD is closer to the minimum: it has made more steps.',
        behind: 'Full descent is closer now: noise keeps SGD from coming right up to the minimum. Decrease the step or enlarge the batch.',
      },
      b: {
        kicker: 'Figure 2', title: 'All possible batch gradients', aria: 'Distribution of the batch gradient: bars are the probabilities of the values',
        repl: { yes: 'with replacement', no: 'without replacement' }, how: 'How the batch is drawn', B: 'Batch size $B$', w: 'Point $w$',
        m: 'mean', sd: 'spread $\\sqrt{\\mathrm{Var}}$', wrong: 'wrong way or no move', full: 'full gradient',
        ok: 'The mean of the distribution equals the full gradient (the line). The band is one standard deviation each way.',
        min: 'The point is almost at the minimum: the full gradient is close to zero, and chance decides the direction of the step.',
        all: 'The batch contains all eight objects, each exactly once: no randomness is left.',
      },
      c: {
        kicker: 'Figure 3', title: 'The step and the noise near the minimum', aria: 'Squared distance to the minimum by step, logarithmic scale',
        sched: 'Step schedule', names: { const: 'constant', drop: '10 times smaller from halfway', inv: '$\\frac{2}{t + 2}$' },
        eta: 'Step $\\eta$', B: 'Batch $B$', one: 'this run, step 400', mean: 'on average, step 400', floor: 'noise level',
        x: 'step t', none: 'none',
        const: (v) => 'The average falls and settles at the level ' + v + '. A constant step does not let it go lower, however long you wait.',
        drop: 'After the step is made 10 times smaller, the noise level falls about 10 times.',
        inv: 'A decreasing step: there is no level, the average falls roughly like 1/t.',
      },
    },
    uz: {
      again: 'Boshqa yugurish',
      a: {
        kicker: '1-rasm', title: 'Bitta byudjet, ikki yo‘l', aria: 'Yo‘qotishning sath chiziqlari, to‘liq va stoxastik tushish yo‘llari',
        B: 'To‘plamcha hajmi $B$', e: 'Epoxalar', eta: 'Qadam $\\eta$', sg: 'SGD qadamlari', gd: 'to‘liq tushish qadamlari', fs: 'SGD: $f - f^*$', fg: 'to‘liq: $f - f^*$',
        full: 'To‘plamchada hamma 64 obyekt: bu to‘liq tushishning o‘zi, yo‘llar ustma-ust.',
        ahead: 'Ko‘rilgan obyektlar soni teng, SGD esa minimumga yaqinroq: u ko‘proq qadam qo‘yishga ulgurdi.',
        behind: 'Endi to‘liq tushish yaqinroq: shovqin SGD ga juda yaqin borishga imkon bermaydi. Qadamni kichraytiring yoki to‘plamchani kattalashtiring.',
      },
      b: {
        kicker: '2-rasm', title: 'To‘plamchaning barcha mumkin gradiyentlari', aria: 'To‘plamcha gradiyentining taqsimoti: ustunlar — qiymatlar ehtimollari',
        repl: { yes: 'qaytarib', no: 'qaytarmasdan' }, how: 'To‘plamcha qanday tanlangan', B: 'To‘plamcha hajmi $B$', w: '$w$ nuqta',
        m: 'o‘rtacha', sd: 'tarqoqlik $\\sqrt{\\mathrm{Var}}$', wrong: 'teskari tomonga yoki joyida', full: 'to‘liq gradiyent',
        ok: 'Taqsimot o‘rtachasi to‘liq gradiyentga (chiziq) teng. Yo‘lak — har ikki tomonga bitta standart chetlanish.',
        min: 'Nuqta deyarli minimumda: to‘liq gradiyent nolga yaqin, qadam yo‘nalishini tasodif hal qiladi.',
        all: 'To‘plamchada sakkizta obyektning hammasi bir martadan bor: tasodifiylik qolmadi.',
      },
      c: {
        kicker: '3-rasm', title: 'Minimum yonidagi qadam va shovqin', aria: 'Minimumgacha masofa kvadrati qadamlar bo‘yicha, logarifmik shkala',
        sched: 'Qadam jadvali', names: { const: 'o‘zgarmas', drop: 'yarmidan 10 marta kichik', inv: '$\\frac{2}{t + 2}$' },
        eta: 'Qadam $\\eta$', B: 'To‘plamcha $B$', one: 'shu yugurish, 400-qadam', mean: 'o‘rtacha, 400-qadam', floor: 'shovqin sathi',
        x: 'qadam t', none: 'yo‘q',
        const: (v) => 'O‘rtacha kamayib, ' + v + ' sathiga chiqadi. Qancha kutmang, o‘zgarmas qadam bundan pastga tushirmaydi.',
        drop: 'Qadam 10 marta kichraytirilgach, shovqin sathi taxminan 10 marta pasayadi.',
        inv: 'Kamayuvchi qadam: sath yo‘q, o‘rtacha taxminan 1/t kabi kamayadi.',
      },
    },
  });

  const U = MC.util;
  const F = MC.fig;
  const fmt = (v, d = 3) => U.fmt(v, d);
  /** Малые числа — с тремя значащими цифрами. */
  const small = (v) => (v > 0 && v < 1e-5 ? '< ' + MC.util.fixed(1e-5, 5) : Math.abs(v) >= 0.01 ? fmt(v, 3) : v === 0 ? '0' : fmt(v, Math.min(9, 2 - Math.floor(Math.log10(Math.abs(v))))));
  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  const setNote = (fig, text, cls) => {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  };
  const wide = (s) => {
    s.el.style.flexBasis = '100%';
    return s.el;
  };
  const labeled = (label, sg) => MC.h('div', { class: 'ctl', style: { flexBasis: '100%', flexWrap: 'wrap' } }, F.rich(label), sg.el);

  /* ==================== рисунок 1: два пути ==================== */
  MC.widget('sgd-path', (el) => {
    const fig = F.shell(el, { kicker: T.a.kicker, title: T.a.title });
    const W = widthOf(fig.plot);
    const st = { B: 4, epochs: 3, eta: 0.2, seed: 7 };
    const start = [-0.6, 3.2];
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.9 : 0.62)), x: W < 500 ? [-1.1, 3.3] : [-1.8, 4.2], y: [-0.8, 3.7], label: T.a.aria });
    const bS = F.seg([1, 4, 16, 64].map((v) => ({ value: v, label: String(v) })), st.B, (v) => {
      st.B = v;
      draw();
    }, T.a.B.replace(/\$/g, ''));
    const eS = F.slider({ label: T.a.e, min: 1, max: 12, step: 1, value: st.epochs, oninput: (v) => {
      st.epochs = v;
      draw();
    } });
    const sS = F.slider({ label: T.a.eta, min: 0.02, max: 0.5, step: 0.02, value: st.eta, oninput: (v) => {
      st.eta = v;
      draw();
    } });
    fig.controls.append(labeled(T.a.B, bS), wide(eS), wide(sS), F.button('reset', T.again, () => {
      st.seed += 1;
      draw();
    }));
    const ro = F.readout(fig.readout, [
      { key: 'sg', label: T.a.sg },
      { key: 'fs', label: T.a.fs },
      { key: 'gd', label: T.a.gd },
      { key: 'fg', label: T.a.fg },
    ]);
    p.axes({ grid: false, xLabel: 'w', yLabel: 'b' });
    p.contours(reg.f, [0.02, 0.08, 0.2, 0.4, 0.7, 1.1, 1.7, 2.5, 3.6, 5, 7].map((v) => reg.min + v), { nx: 120, major: (c, i) => i % 3 === 0 });
    function draw() {
      const s = descend({ B: st.B, eta: st.eta, epochs: st.epochs, seed: st.seed, start });
      const g = descend({ B: 64, eta: st.eta, epochs: st.epochs, seed: 1, start });
      p.clear('main');
      p.clear('front');
      p.path(s, 'curve accent' + (s.length > 60 ? ' thin' : ''));
      p.path(g, 'curve warm');
      g.forEach((q) => p.dot(q[0], q[1], 'warm', 3.5));
      if (s.length <= 60) s.forEach((q) => p.dot(q[0], q[1], 'accent', 2));
      const e = s[s.length - 1];
      p.dot(e[0], e[1], 'accent', 5.5);
      p.dot(reg.w, reg.b, 'ink', 3.5);
      p.dot(start[0], start[1], 'ink', 4);
      const fs = reg.f(e[0], e[1]) - reg.min;
      const ge = g[g.length - 1];
      const fg = reg.f(ge[0], ge[1]) - reg.min;
      ro.set('sg', String(s.length - 1), 'accent');
      ro.set('gd', String(g.length - 1), 'warm');
      ro.set('fs', small(fs), 'accent');
      ro.set('fg', small(fg), 'warm');
      setNote(fig, st.B === 64 ? T.a.full : fs < fg ? T.a.ahead : T.a.behind, st.B !== 64 && fs < fg ? 'ok' : '');
    }
    draw();
  });

  /* ==================== рисунок 2: распределение градиента пакета ==================== */
  MC.widget('sgd-batch', (el) => {
    const fig = F.shell(el, { kicker: T.b.kicker, title: T.b.title });
    const W = widthOf(fig.plot);
    const st = { B: 2, w: 1.5, how: 'yes' };
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.72 : 0.46)), x: [-5, 5], y: [0, 0.5], label: T.b.aria });
    const how = F.seg(['yes', 'no'].map((k) => ({ value: k, label: T.b.repl[k] })), st.how, (k) => {
      st.how = k;
      draw();
    }, T.b.how);
    const bS = F.slider({ label: T.b.B, min: 1, max: 8, step: 1, value: st.B, oninput: (v) => {
      st.B = v;
      draw();
    } });
    const wS = F.slider({ label: T.b.w, min: 0, max: 6, step: 0.1, value: st.w, oninput: (v) => {
      st.w = v;
      draw();
    } });
    fig.controls.append(how.el, wide(bS), wide(wS));
    const ro = F.readout(fig.readout, [
      { key: 'g', label: T.b.full },
      { key: 'm', label: T.b.m },
      { key: 's', label: T.b.sd },
      { key: 'x', label: T.b.wrong },
    ]);
    function draw() {
      const D = batchDist(st.B, st.how === 'yes', st.w);
      const g = st.w - MEAN;
      const m = D.reduce((s, d) => s + d.g * d.p, 0);
      const sd = Math.sqrt(D.reduce((s, d) => s + (d.g - m) ** 2 * d.p, 0));
      const hi = Math.max(...D.map((d) => d.p));
      const lo = Math.min(-0.5, D[0].g - 0.4);
      const up = Math.max(0.5, D[D.length - 1].g + 0.4);
      p.setDomain([Math.min(-3, lo), Math.max(3, up)], [0, hi * 1.18]);
      p.axes({ xLabel: 'g', yCount: 4 });
      p.clear();
      const top = hi * 1.18;
      if (sd > 1e-9) p.polygon([[m - sd, 0], [m + sd, 0], [m + sd, top], [m - sd, top]], 'band');
      p.seg(g, 0, g, top, 'curve accent');
      const wrong = (d) => (Math.abs(g) < 1e-9 ? false : d.g * Math.sign(g) <= 1e-9);
      const bw = 0.32 / st.B;
      D.forEach((d) => p.polygon([[d.g - bw, 0], [d.g + bw, 0], [d.g + bw, d.p], [d.g - bw, d.p]], 'barr' + (wrong(d) ? ' warm' : '')));
      ro.set('g', fmt(Math.abs(g) < 1e-9 ? 0 : g), 'accent');
      ro.set('m', fmt(Math.abs(m) < 1e-9 ? 0 : m));
      ro.set('s', fmt(sd < 1e-9 ? 0 : sd));
      ro.set('x', Math.abs(g) < 1e-9 ? '—' : fmt(100 * D.reduce((s, d) => s + (wrong(d) ? d.p : 0), 0), 1) + (MC.lang === 'en' ? '%' : ' %'), 'warm');
      setNote(fig, sd < 1e-9 ? T.b.all : Math.abs(g) < 0.35 ? T.b.min : T.b.ok);
    }
    draw();
  });

  /* ==================== рисунок 3: уровень шума ==================== */
  MC.widget('sgd-ball', (el) => {
    const fig = F.shell(el, { kicker: T.c.kicker, title: T.c.title });
    const W = widthOf(fig.plot);
    const N = 400;
    const st = { sched: 'const', eta: 0.1, B: 1, seed: 1 };
    const LO = -5;
    const HI = 1.3;
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.8 : 0.54)), x: [0, N], y: [LO, HI], label: T.c.aria, margin: { l: 58, r: 14, t: 24, b: 40 } });
    const sch = F.seg(['const', 'drop', 'inv'].map((k) => ({ value: k, label: T.c.names[k] })), st.sched, (k) => {
      st.sched = k;
      eS.el.hidden = k === 'inv';
      eS.input.disabled = k === 'inv';
      draw();
    }, T.c.sched);
    const eS = F.slider({ label: T.c.eta, min: -2, max: 0, step: 0.05, value: -1, map: (v) => 10 ** v, oninput: (v) => {
      st.eta = v;
      draw();
    } });
    const bS = F.seg([1, 4, 16].map((v) => ({ value: v, label: String(v) })), st.B, (v) => {
      st.B = v;
      draw();
    }, T.c.B.replace(/\$/g, ''));
    fig.controls.append(sch.el, wide(eS), labeled(T.c.B, bS), F.button('reset', T.again, () => {
      st.seed += 1;
      draw();
    }));
    const ro = F.readout(fig.readout, [
      { key: 'm', label: T.c.mean },
      { key: 'f', label: T.c.floor },
      { key: 'o', label: T.c.one },
    ]);
    p.axes({ xLabel: T.c.x, yLabel: 'lg (w − 3)²', yTicks: [-4, -3, -2, -1, 0, 1], zero: true });
    const lg = (v) => U.clamp(Math.log10(Math.max(v, 1e-12)), LO, HI);
    function draw() {
      const s = SCHED[st.sched](st.eta, N);
      const ex = expected(s, N, st.B, 0);
      const one = run(s, N, st.B, 0, st.seed).map((w) => (w - MEAN) ** 2);
      const fl = st.sched === 'inv' ? 0 : floorOf(s(N), st.B);
      p.clear();
      p.path(one.map((v, i) => [i, lg(v)]), 'curve faint');
      if (fl) p.seg(0, lg(fl), N, lg(fl), 'curve teal dash');
      p.path(ex.map((v, i) => [i, lg(v)]), 'curve accent thick');
      ro.set('m', small(ex[N]), 'accent');
      ro.set('f', fl ? small(fl) : T.c.none, 'teal');
      ro.set('o', small(one[N]));
      setNote(fig, st.sched === 'const' ? T.c.const(small(fl)) : T.c[st.sched]);
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
