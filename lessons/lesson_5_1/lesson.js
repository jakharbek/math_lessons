/* Урок 5.1 «Вероятность»: частота и вероятность (freq), квадрат вероятностей и формула Байеса (bayes-square),
 * Монти Холл (monty), наивный байесовский фильтр спама (naive-bayes).
 * Случайность — Mulberry32 по зерну: при том же зерне серия та же. Чистая математика — MC.probLesson,
 * её проверяет tests/js/lessons_probability.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;

  /* ------------------------------------- вычисления ------------------------------------- */
  /** Генератор Mulberry32: зерно → функция, которая выдаёт числа из [0; 1). */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** Число успехов после 0, 1, …, n испытаний с вероятностью успеха p. */
  function successes(seed, p, n) {
    const r = rng(seed);
    const k = new Int32Array(n + 1);
    for (let i = 1; i <= n; i++) k[i] = k[i - 1] + (r() < p ? 1 : 0);
    return k;
  }
  /** Две гипотезы: prior = P(H), s = P(E|H), f = P(E|не H) → P(E) и P(H|E). */
  function bayes(prior, s, f) {
    const he = prior * s;
    const ne = (1 - prior) * f;
    const e = he + ne;
    return { he, ne, e, post: e > 0 ? he / e : NaN };
  }
  /** n игр Монти Холла. knows — ведущий знает, где приз; иначе открывает наугад, и игры с открытым призом не засчитываются. */
  function monty(seed, n, knows) {
    const r = rng(seed);
    const out = { games: 0, void: 0, stay: [0], change: [0] };
    for (let i = 0; i < n; i++) {
      const g = game(r, knows);
      if (g.opened === g.car) {
        out.void++;
        continue;
      }
      out.games++;
      const s = out.stay[out.stay.length - 1];
      const c = out.change[out.change.length - 1];
      out.stay.push(s + (g.pick === g.car ? 1 : 0));
      out.change.push(c + (g.pick === g.car ? 0 : 1));
    }
    return out;
  }
  function game(r, knows, pick) {
    const car = Math.floor(r() * 3);
    const first = Math.floor(r() * 3);
    const p = pick === undefined ? first : pick;
    const rest = [0, 1, 2].filter((d) => d !== p && (!knows || d !== car));
    return { car, pick: p, opened: rest[Math.floor(r() * rest.length)] };
  }
  /** Слова фильтра: доля писем со словом среди спама (s) и среди обычных писем (h). */
  const WORDS = [{ id: 'prize', s: 0.6, h: 0.05 }, { id: 'free', s: 0.4, h: 0.1 }, { id: 'meeting', s: 0.04, h: 0.2 }];
  const PRIOR = 0.2;
  /** state[i]: 'yes' | 'no' | 'skip' → вклады в логарифм шансов, сумма z и P(спам | слова) = σ(z). */
  function naive(state) {
    const start = Math.log(PRIOR / (1 - PRIOR));
    const parts = WORDS.map((w, i) => (state[i] === 'yes' ? Math.log(w.s / w.h) : state[i] === 'no' ? Math.log((1 - w.s) / (1 - w.h)) : 0));
    const z = parts.reduce((a, b) => a + b, start);
    return { start, parts, z, p: 1 / (1 + Math.exp(-z)) };
  }
  MC.probLesson = { rng, successes, bayes, monty, game, WORDS, PRIOR, naive };
  if (!MC.widget || !MC.Plot) return;

  const U = MC.util;
  const H = MC.h;
  const S = MC.svg;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      f: {
        kicker: 'Рисунок 1', title: 'Частота в длинной серии', aria: 'Частота успехов в зависимости от числа испытаний, шкала испытаний логарифмическая',
        exp: 'Опыт', coin: 'монета, 1/2', die: 'шестёрка, 1/6', spam: 'спам, 0,2', n: 'испытаний $n$', again: 'Новые серии',
        k: 'успехов $k$', np: 'ожидалось $np$', fr: 'частота $k/n$', dev: '$k/n - p$', x: 'n', y: 'частота',
        small: (d) => 'Испытаний мало: частота отличается от p на ' + d + '. По такой серии вероятность почти не угадать. Увеличьте n.',
        big: (a, d) => 'Счёт отличается от ожидаемого на ' + a + ', а частота от вероятности — всего на ' + d + ': отклонение делится на большое n.',
      },
      b: {
        kicker: 'Рисунок 2', title: 'Квадрат вероятностей', aria: 'Единичный квадрат: ширина столбца — вероятность гипотезы, высота закраски — условная вероятность события E',
        ariaBar: 'Доля гипотезы H до и после события E', set: 'Пример', spam: 'Спам и слово', med: 'Медицинский тест',
        prior: '$P(H)$', s: '$P(E \\mid H)$', f: '$P(E \\mid \\overline{H})$', e: '$P(E)$', post: '$P(H \\mid E)$',
        before: 'до: весь квадрат', after: 'после: только закрашенное', h: 'H', nh: 'не H',
        note: (a, b, c, d) => 'Из 10 000 случаев H верна в ' + a + ', и в ' + b + ' из них произошло E. Ещё ' + c + ' раз E произошло без H. Доля H среди случаев с E: ' + d + '.',
        equal: 'Высоты закраски равны: E одинаково часто бывает при H и без H. Наблюдение ничего не сообщает о H, вероятность не изменилась — события независимы.',
      },
      m: {
        kicker: 'Рисунок 3', title: 'Монти Холл: остаться или сменить дверь', aria: 'Три двери: выберите одну', ariaPlot: 'Доля выигрышей двух стратегий по ходу серии',
        host: 'Ведущий', knows: 'знает, где приз', blind: 'открывает наугад', stay: 'Остаться', change: 'Сменить дверь', fresh: 'Новая игра', many: 'Сыграть 1000 раз',
        door: (i) => 'Дверь ' + i, prize: 'приз', empty: 'пусто', yours: 'ваш выбор', ws: 'выигрыш, если остаться', wc: 'выигрыш, если сменить', games: 'засчитано игр', x: 'номер игры', y: 'доля выигрышей',
        lStay: 'остаться', lChange: 'сменить',
        pick: 'Выберите дверь: щёлкните по ней или нажмите Enter, когда она выделена.',
        opened: (a, b) => 'Ведущий открыл дверь ' + a + ': там пусто. Остаться у двери ' + b + ' или сменить её?',
        spoiled: (a) => 'Ведущий наугад открыл дверь ' + a + ', а там приз. Такая игра не засчитывается: в задаче за открытой дверью пусто.',
        win: 'Приз ваш. Одна игра ничего не доказывает — сыграйте серию.', lose: 'За вашей дверью пусто. Одна игра ничего не доказывает — сыграйте серию.',
        runK: 'Стратегия «сменить» выигрывает примерно в 2/3 игр: она проигрывает, только если первый выбор был верным.',
        runB: (v) => 'Обе стратегии выигрывают примерно поровну. Не засчитано игр, где ведущий случайно открыл приз: ' + v + '.',
      },
      n: {
        kicker: 'Рисунок 4', title: 'Наивный байесовский фильтр', aria: 'Вклады слов в логарифм шансов спама',
        words: { prize: 'приз', free: 'бесплатно', meeting: 'встреча' }, yes: 'есть', no: 'нет', skip: 'не смотрели',
        start: 'до слов', sum: 'сумма z', z: 'сумма $z$', odds: 'шансы $e^z$', p: '$P(S \\mid \\text{слова})$', x: 'z', ham: '← обычное', spam: 'спам →',
        note: (p) => 'Вероятность спама ' + p + '. ', isSpam: 'Сумма больше нуля: спам вероятнее.', isHam: 'Сумма меньше нуля: обычное письмо вероятнее.',
        none: 'Слова не просмотрены: остаётся доля спама среди всех писем.',
      },
    },
    en: {
      f: {
        kicker: 'Figure 1', title: 'Frequency in a long run', aria: 'Frequency of successes against the number of trials, logarithmic scale of trials',
        exp: 'Experiment', coin: 'coin, 1/2', die: 'a six, 1/6', spam: 'spam, 0.2', n: 'trials $n$', again: 'New runs',
        k: 'successes $k$', np: 'expected $np$', fr: 'frequency $k/n$', dev: '$k/n - p$', x: 'n', y: 'frequency',
        small: (d) => 'Few trials: the frequency differs from p by ' + d + '. A run this short says little about the probability. Increase n.',
        big: (a, d) => 'The count is off the expected one by ' + a + ', but the frequency is off the probability by only ' + d + ': the deviation is divided by a large n.',
      },
      b: {
        kicker: 'Figure 2', title: 'The square of probabilities', aria: 'Unit square: the width of a column is the probability of a hypothesis, the shaded height is the conditional probability of the event E',
        ariaBar: 'The share of the hypothesis H before and after the event E', set: 'Example', spam: 'Spam and a word', med: 'Medical test',
        prior: '$P(H)$', s: '$P(E \\mid H)$', f: '$P(E \\mid \\overline{H})$', e: '$P(E)$', post: '$P(H \\mid E)$',
        before: 'before: the whole square', after: 'after: only the shaded part', h: 'H', nh: 'not H',
        note: (a, b, c, d) => 'Out of 10,000 cases H holds in ' + a + ', and E happened in ' + b + ' of them. E also happened ' + c + ' times without H. The share of H among the cases with E: ' + d + '.',
        equal: 'The shaded heights are equal: E is just as frequent with H as without it. The observation says nothing about H, the probability has not changed — the events are independent.',
      },
      m: {
        kicker: 'Figure 3', title: 'Monty Hall: stay or switch', aria: 'Three doors: pick one', ariaPlot: 'Share of wins of the two strategies as the run goes on',
        host: 'The host', knows: 'knows where the prize is', blind: 'opens at random', stay: 'Stay', change: 'Switch', fresh: 'New game', many: 'Play 1000 times',
        door: (i) => 'Door ' + i, prize: 'prize', empty: 'empty', yours: 'your pick', ws: 'wins if you stay', wc: 'wins if you switch', games: 'games counted', x: 'game number', y: 'share of wins',
        lStay: 'stay', lChange: 'switch',
        pick: 'Pick a door: click it, or press Enter when it is focused.',
        opened: (a, b) => 'The host opened door ' + a + ': it is empty. Stay with door ' + b + ' or switch?',
        spoiled: (a) => 'The host opened door ' + a + ' at random, and the prize was there. Such a game does not count: in the problem the open door is empty.',
        win: 'The prize is yours. One game proves nothing — play a run.', lose: 'Your door is empty. One game proves nothing — play a run.',
        runK: 'Switching wins about 2/3 of the games: it loses only when the first pick was right.',
        runB: (v) => 'Both strategies win about equally often. Games not counted because the host happened to open the prize: ' + v + '.',
      },
      n: {
        kicker: 'Figure 4', title: 'The naive Bayes filter', aria: 'Contributions of the words to the log-odds of spam',
        words: { prize: 'prize', free: 'free', meeting: 'meeting' }, yes: 'present', no: 'absent', skip: 'not checked',
        start: 'before words', sum: 'sum z', z: 'sum $z$', odds: 'odds $e^z$', p: '$P(S \\mid \\text{words})$', x: 'z', ham: '← ham', spam: 'spam →',
        note: (p) => 'The probability of spam is ' + p + '. ', isSpam: 'The sum is above zero: spam is more likely.', isHam: 'The sum is below zero: an ordinary message is more likely.',
        none: 'No words checked: what remains is the share of spam among all messages.',
      },
    },
    uz: {
      f: {
        kicker: '1-rasm', title: 'Uzun seriyadagi chastota', aria: 'Muvaffaqiyatlar chastotasi sinovlar soniga bog‘liq, sinovlar shkalasi logarifmik',
        exp: 'Tajriba', coin: 'tanga, 1/2', die: 'oltilik, 1/6', spam: 'spam, 0,2', n: 'sinovlar $n$', again: 'Yangi seriyalar',
        k: 'muvaffaqiyatlar $k$', np: 'kutilgani $np$', fr: 'chastota $k/n$', dev: '$k/n - p$', x: 'n', y: 'chastota',
        small: (d) => 'Sinovlar kam: chastota p dan ' + d + ' ga farq qiladi. Bunday seriyadan ehtimollikni deyarli bilib bo‘lmaydi. n ni oshiring.',
        big: (a, d) => 'Son kutilganidan ' + a + ' ga, chastota esa ehtimollikdan bor-yo‘g‘i ' + d + ' ga farq qiladi: chetlanish katta n ga bo‘linadi.',
      },
      b: {
        kicker: '2-rasm', title: 'Ehtimolliklar kvadrati', aria: 'Birlik kvadrat: ustun eni — gipoteza ehtimolligi, bo‘yalgan balandlik — E hodisaning shartli ehtimolligi',
        ariaBar: 'H gipotezaning E hodisadan oldingi va keyingi ulushi', set: 'Misol', spam: 'Spam va so‘z', med: 'Tibbiy test',
        prior: '$P(H)$', s: '$P(E \\mid H)$', f: '$P(E \\mid \\overline{H})$', e: '$P(E)$', post: '$P(H \\mid E)$',
        before: 'oldin: butun kvadrat', after: 'keyin: faqat bo‘yalgan qism', h: 'H', nh: 'H emas',
        note: (a, b, c, d) => '10 000 holatdan ' + a + ' tasida H o‘rinli, ulardan ' + b + ' tasida E ro‘y berdi. Yana ' + c + ' marta E hodisa H siz ro‘y berdi. E li holatlar orasida H ulushi: ' + d + '.',
        equal: 'Bo‘yalgan balandliklar teng: E hodisa H bo‘lganda ham, bo‘lmaganda ham bir xil tez-tez uchraydi. Kuzatuv H haqida hech narsa bildirmaydi, ehtimollik o‘zgarmadi — hodisalar bog‘liqsiz.',
      },
      m: {
        kicker: '3-rasm', title: 'Monti Xoll: qolish yoki eshikni almashtirish', aria: 'Uchta eshik: birini tanlang', ariaPlot: 'Seriya davomida ikki strategiyaning yutuqlar ulushi',
        host: 'Boshlovchi', knows: 'sovrin qayerdaligini biladi', blind: 'tavakkal ochadi', stay: 'Qolish', change: 'Almashtirish', fresh: 'Yangi o‘yin', many: '1000 marta o‘ynash',
        door: (i) => i + '-eshik', prize: 'sovrin', empty: 'bo‘sh', yours: 'tanlovingiz', ws: 'qolinsa, yutuq', wc: 'almashtirilsa, yutuq', games: 'hisobga olingan o‘yinlar', x: 'o‘yin raqami', y: 'yutuqlar ulushi',
        lStay: 'qolish', lChange: 'almashtirish',
        pick: 'Eshikni tanlang: ustiga bosing yoki u ajratilganda Enter tugmasini bosing.',
        opened: (a, b) => 'Boshlovchi ' + a + '-eshikni ochdi: u yer bo‘sh. ' + b + '-eshikda qolasizmi yoki almashtirasizmi?',
        spoiled: (a) => 'Boshlovchi tavakkal ' + a + '-eshikni ochdi, u yerda esa sovrin bor ekan. Bunday o‘yin hisobga olinmaydi: masalada ochilgan eshik orqasi bo‘sh.',
        win: 'Sovrin sizniki. Bitta o‘yin hech narsani isbotlamaydi — seriya o‘ynang.', lose: 'Eshigingiz orqasi bo‘sh. Bitta o‘yin hech narsani isbotlamaydi — seriya o‘ynang.',
        runK: '«Almashtirish» strategiyasi o‘yinlarning taxminan 2/3 qismida yutadi: u faqat birinchi tanlov to‘g‘ri bo‘lgandagina yutqazadi.',
        runB: (v) => 'Ikkala strategiya taxminan teng yutadi. Boshlovchi tasodifan sovrinni ochib qo‘ygani uchun hisobga olinmagan o‘yinlar: ' + v + '.',
      },
      n: {
        kicker: '4-rasm', title: 'Sodda Bayes filtri', aria: 'So‘zlarning spam imkoniyatlari logarifmiga hissasi',
        words: { prize: 'sovrin', free: 'bepul', meeting: 'uchrashuv' }, yes: 'bor', no: 'yo‘q', skip: 'qaralmagan',
        start: 'so‘zlargacha', sum: 'yig‘indi z', z: 'yig‘indi $z$', odds: 'imkoniyatlar $e^z$', p: '$P(S \\mid \\text{so‘zlar})$', x: 'z', ham: '← oddiy', spam: 'spam →',
        note: (p) => 'Spam ehtimolligi ' + p + '. ', isSpam: 'Yig‘indi noldan katta: spam ehtimolliroq.', isHam: 'Yig‘indi noldan kichik: oddiy xat ehtimolliroq.',
        none: 'So‘zlar qaralmagan: barcha xatlar orasidagi spam ulushi qoladi.',
      },
    },
  });
  const fmt = (v, d = 3) => U.fmt(v, d);
  const signed = (v, d = 3) => (v > 0 ? '+' : '') + U.fmt(v, d);
  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  const int = (v) => (Math.abs(v) < 9999.5 ? String(Math.round(v)) : String(Math.round(v)).replace(/\B(?=(\d{3})+$)/g, MC.lang === 'en' ? ',' : '\u00a0'));
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  /** Стрелки на клавиатуре для перетаскиваемой точки. */
  function keys(handle, fn, label) {
    if (label) handle.el.setAttribute('aria-label', label);
    handle.el.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
      if (!d) return;
      e.preventDefault();
      fn(d * (e.shiftKey ? 5 : 1));
    });
  }

  /* ==================== рисунок 1: частота и вероятность ==================== */
  MC.widget('freq', (el) => {
    const t = T.f;
    const fig = MC.fig.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig.plot);
    const NMAX = 10000;
    const RUNS = 5;
    const P = { coin: 0.5, die: 1 / 6, spam: 0.2 };
    let kind = 'coin';
    let seed = 11;
    let n = 100;
    let runs = [];
    const plot = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.78 : 0.5)), x: [0, 4], y: [0, 1], label: t.aria, margin: { l: 42, r: 14, t: 28, b: 32 } });
    const choose = MC.fig.seg(['coin', 'die', 'spam'].map((v) => ({ value: v, label: t[v] })), kind, (v) => {
      kind = v;
      deal();
    }, t.exp);
    const sl = MC.fig.slider({ label: t.n, min: 0.7, max: 4, step: 0.01, value: 2, map: (v) => Math.round(10 ** v), fmt: int, oninput: (v) => {
      n = v;
      draw();
    } });
    const again = MC.fig.button('reset', t.again, () => {
      seed += RUNS;
      deal();
    });
    fig.controls.append(choose.el, sl.el, again);
    const ro = MC.fig.readout(fig.readout, [{ key: 'k', label: t.k }, { key: 'np', label: t.np }, { key: 'f', label: t.fr }, { key: 'd', label: t.dev }]);
    // точки кривой равномерны в логарифмической шкале — частота первых испытаний видна целиком
    const grid = Array.from(new Set(Array.from({ length: 361 }, (_, i) => Math.round(10 ** ((4 * i) / 360)))));

    function deal() {
      runs = Array.from({ length: RUNS }, (_, i) => successes(seed + i, P[kind], NMAX));
      plot.axes({ xTicks: [0, 1, 2, 3, 4], yTicks: [0, 0.2, 0.4, 0.6, 0.8, 1], labels: false });
      plot.text(0, 1, t.y, 'lbl', { dy: -10, layer: 'back' });
      for (let v = 0; v <= 4; v++) plot.text(v, 0, int(10 ** v), 'tick-label', { dy: 20, anchor: v === 4 ? 'end' : 'middle', dx: v === 4 ? 6 : 0, layer: 'back' });
      for (const v of [0, 0.2, 0.4, 0.6, 0.8, 1]) plot.text(0, v, fmt(v, 1), 'tick-label', { dx: -8, dy: 4, anchor: 'end', layer: 'back' });
      plot.text(4, 0, t.x, 'lbl', { dx: -4, dy: -8, anchor: 'end', layer: 'back' });
      draw();
    }
    function draw() {
      const p = P[kind];
      plot.clear();
      const half = (m) => 2 * Math.sqrt((p * (1 - p)) / m);
      const lo = grid.map((m) => [Math.log10(m), Math.max(0, p - half(m))]);
      const hi = grid.map((m) => [Math.log10(m), Math.min(1, p + half(m))]);
      plot.polygon(hi.concat(lo.slice().reverse()), 'area teal');
      plot.seg(0, p, 4, p, 'curve teal thin');
      runs.forEach((k, i) => {
        const pts = grid.filter((m) => m <= n).map((m) => [Math.log10(m), k[m] / m]);
        if (i) plot.path(pts, 'curve faint');
      });
      const k = runs[0];
      plot.path(grid.filter((m) => m < n).concat(n).map((m) => [Math.log10(m), k[m] / m]), 'curve accent');
      plot.dot(Math.log10(n), k[n] / n, 'accent', 5);
      const d = k[n] / n - p;
      ro.set('k', int(k[n]));
      ro.set('np', fmt(n * p, 1));
      ro.set('f', fmt(k[n] / n, 4), 'accent');
      ro.set('d', signed(d, 4));
      if (n < 50) setNote(fig, t.small(fmt(Math.abs(d), 3)));
      else setNote(fig, t.big(fmt(Math.abs(k[n] - n * p), 1), fmt(Math.abs(d), 4)), n >= 1000 ? 'ok' : '');
    }
    deal();
  });

  /* ==================== рисунок 2: квадрат вероятностей ==================== */
  MC.widget('bayes-square', (el) => {
    const t = T.b;
    const fig = MC.fig.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig.plot);
    const two = W >= 600;
    const cw = two ? Math.floor((W - 20) / 2) : W;
    const box = H('div', { class: 'p3-side' + (two ? ' two' : '') });
    const c1 = H('div', { class: 'p3-cell' });
    const c2 = H('div', { class: 'p3-cell' });
    box.append(c1, c2);
    fig.plot.appendChild(box);
    const side = Math.min(cw, 420);
    const sq = new MC.Plot(c1, { width: side, height: side, x: [0, 1], y: [0, 1], label: t.aria, margin: { l: 38, r: 14, t: 26, b: 30 } });
    const bh = two ? 220 : 190;
    const bar = new MC.Plot(c2, { width: cw, height: bh, x: [0, 1], y: [0, 2], label: t.ariaBar, margin: { l: 10, r: 14, t: 6, b: 26 } });
    const SETS = { spam: [0.2, 0.6, 0.05], med: [0.01, 0.95, 0.05] };
    let v = SETS.spam.slice();
    const choose = MC.fig.seg([{ value: 'spam', label: t.spam }, { value: 'med', label: t.med }], 'spam', (k) => {
      v = SETS[k].slice();
      draw(true);
    }, t.set);
    const mk = (i, label, lo, hi) => MC.fig.slider({ label, min: lo, max: hi, step: 0.01, value: v[i], fmt: (x) => fmt(x, 2), oninput: (x) => {
      v[i] = x;
      choose.set(null);
      draw();
    } });
    const S3 = [mk(0, t.prior, 0.01, 0.99), mk(1, t.s, 0, 1), mk(2, t.f, 0, 1)];
    fig.controls.append(choose.el, ...S3.map((s) => s.el));
    const ro = MC.fig.readout(fig.readout, [{ key: 'pr', label: t.prior }, { key: 'e', label: t.e }, { key: 'po', label: t.post }]);
    sq.axes({ xTicks: [0, 0.5, 1], yTicks: [0, 0.5, 1], zero: true });
    bar.axes({ xTicks: [0, 0.25, 0.5, 0.75, 1], yTicks: [], zero: true });
    const LIM = [[0.01, 0.99], [0, 1], [0, 1]];
    const put = (i, x) => {
      v[i] = Math.round(U.clamp(x, ...LIM[i]) * 100) / 100;
      choose.set(null);
      draw(true);
    };
    sq.clear();
    const hs = [
      sq.handle(v[0], 0, (pt) => put(0, pt.x), 'ink'),
      sq.handle(0, v[1], (pt) => put(1, pt.y), 'accent'),
      sq.handle(1, v[2], (pt) => put(2, pt.y), 'warm'),
    ];
    ['P(H)', 'P(E | H)', 'P(E | ' + t.nh + ')'].forEach((lab, i) => keys(hs[i], (d) => put(i, v[i] + d * 0.01), lab));
    function draw(sync) {
      if (sync) S3.forEach((s, i) => s.set(v[i]));
      const [p, s, f] = v;
      const r = bayes(p, s, f);
      sq.clear('main');
      sq.polygon([[0, 0], [p, 0], [p, s], [0, s]], 'poly');
      sq.polygon([[p, 0], [1, 0], [1, f], [p, f]], 'area warm');
      sq.path([[p, f], [1, f]], 'curve warm');
      sq.path([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], 'leg');
      sq.seg(p, 0, p, 1, 'curve thin');
      sq.back.querySelectorAll('.cap').forEach((x) => x.remove());
      if (p > 0.06) sq.text(p / 2, 1, t.h, 'lbl accent cap', { dy: -8, anchor: 'middle', layer: 'back' });
      else sq.text(0, 1, t.h, 'lbl accent cap', { dx: 0, dy: -8, anchor: 'middle', layer: 'back' });
      if (p < 0.9) sq.text((1 + p) / 2, 1, t.nh, 'lbl warm cap', { dy: -8, anchor: 'middle', layer: 'back' });
      hs[0].place(p, 0);
      hs[1].place(0, s);
      hs[2].place(1, f);
      bar.clear();
      const row = (y, q, cap) => {
        bar.text(0, y + 0.52, cap, 'bar-lbl', { dy: -6, layer: 'main' });
        if (!Number.isFinite(q)) return;
        bar.polygon([[0, y], [q, y], [q, y + 0.5], [0, y + 0.5]], 'poly');
        bar.polygon([[q, y], [1, y], [1, y + 0.5], [q, y + 0.5]], 'area warm');
        const inside = q > 0.24;
        bar.text(inside ? q : q, y + 0.25, fmt(q, 3), 'lbl accent', { dx: inside ? -8 : 8, dy: 5, anchor: inside ? 'end' : 'start', layer: 'main' });
      };
      row(1.12, p, t.before);
      row(0.1, r.post, t.after);
      ro.set('pr', fmt(p, 2));
      ro.set('e', fmt(r.e, 4));
      ro.set('po', fmt(r.post, 3), 'accent');
      if (Math.abs(s - f) < 1e-9 && s > 0) setNote(fig, t.equal, 'ok');
      else setNote(fig, t.note(int(1e4 * p), int(1e4 * r.he), int(1e4 * r.ne), fmt(r.post, 3)));
    }
    draw(true);
  });

  /* ==================== рисунок 3: Монти Холл ==================== */
  MC.widget('monty', (el) => {
    const t = T.m;
    const fig = MC.fig.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig.plot);
    const dh = W < 520 ? 132 : 170;
    const doors = new MC.Plot(fig.plot, { width: W, height: dh, x: [0, 3], y: [0, 1], label: t.aria, margin: { l: 4, r: 4, t: 4, b: 4 } });
    doors.svg.setAttribute('role', 'group');
    const plot = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.62 : 0.4)), x: [0, 1000], y: [0, 1], label: t.ariaPlot, margin: { l: 42, r: 14, t: 28, b: 32 } });
    let knows = true;
    let seed = 5;
    let r = rng(seed);
    let g = null; // {car, pick, opened}
    let done = false;
    let res = null;
    let mine = null;
    const host = MC.fig.seg([{ value: true, label: t.knows }, { value: false, label: t.blind }], true, (v) => {
      knows = v;
      res = null;
      fresh();
      chart();
    }, t.host);
    const bStay = MC.fig.button(null, t.stay, () => finish(false));
    const bChange = MC.fig.button(null, t.change, () => finish(true));
    const bNew = MC.fig.button('reset', t.fresh, () => fresh());
    const bMany = MC.fig.button('play', t.many, () => {
      seed += 1;
      res = monty(seed, 1000, knows);
      chart();
      setNote(fig, knows ? t.runK : t.runB(int(res.void)), 'ok');
    });
    fig.controls.append(H('div', { class: 'row' }, H('span', null, t.host), host.el), H('div', { class: 'row' }, bStay, bChange, bNew, bMany));
    const ro = MC.fig.readout(fig.readout, [{ key: 's', label: t.ws }, { key: 'c', label: t.wc }, { key: 'n', label: t.games }]);
    plot.axes({ xTicks: [0, 250, 500, 750, 1000], yTicks: [0, 1 / 3, 2 / 3, 1], labels: false, xLabel: t.x });
    plot.text(0, 1, t.y, 'lbl', { dy: -10, layer: 'back' });
    for (const v of [0, 250, 500, 750, 1000]) plot.text(v, 0, String(v), 'tick-label', { dy: 20, dx: v === 1000 ? 6 : 0, anchor: v === 1000 ? 'end' : 'middle', layer: 'back' });
    [[0, '0'], [1 / 3, '1/3'], [2 / 3, '2/3'], [1, '1']].forEach(([v, s]) => plot.text(0, v, s, 'tick-label', { dx: -8, dy: 4, anchor: 'end', layer: 'back' }));

    function fresh() {
      g = null;
      mine = null;
      done = false;
      paint();
      setNote(fig, t.pick);
    }
    function choose(i) {
      if (g) return;
      g = game(r, knows, i);
      if (g.opened === g.car) {
        done = true;
        setNote(fig, t.spoiled(g.opened + 1), 'warn');
      } else setNote(fig, t.opened(g.opened + 1, i + 1));
      mine = i;
      paint();
      if (!done) bChange.focus({ preventScroll: true });
    }
    function finish(change) {
      if (!g || done) return;
      if (change) mine = 3 - g.pick - g.opened;
      done = true;
      paint();
      setNote(fig, mine === g.car ? t.win : t.lose, mine === g.car ? 'ok' : '');
    }
    function paint() {
      doors.clear();
      for (let i = 0; i < 3; i++) {
        const shown = g && (done || g.opened === i);
        const x0 = doors.sx(i) + 6;
        const w = doors.sx(1) - doors.sx(0) - 12;
        const box = S('g', { class: 'cell-g', tabindex: g ? '-1' : '0', role: 'button', 'aria-label': t.door(i + 1) + (shown ? ': ' + (g.car === i ? t.prize : t.empty) : '') },
          S('rect', { class: 'cell' + (mine === i ? ' on' : ''), x: x0, y: 8, width: w, height: dh - 16, rx: 4 }));
        box.addEventListener('click', () => choose(i));
        box.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            choose(i);
          }
        });
        doors.front.appendChild(box);
        const cx = x0 + w / 2;
        const say = (y, s, cls) => box.appendChild(S('text', { class: cls, x: cx, y, 'text-anchor': 'middle', 'pointer-events': 'none' }, s));
        say(30, t.door(i + 1), 'bar-lbl');
        if (shown) say(dh / 2 + 8, g.car === i ? t.prize : t.empty, g.car === i ? 'lbl accent' : 'lbl');
        else say(dh / 2 + 8, '?', 'lbl');
        if (mine === i) say(dh - 20, t.yours, 'bar-lbl accent-t');
      }
      bStay.disabled = bChange.disabled = !g || done;
      bNew.disabled = !g;
      for (const b of [bStay, bChange, bNew]) b.style.opacity = b.disabled ? '0.45' : '';
    }
    function chart() {
      plot.clear();
      const flat = knows ? [1 / 3, 2 / 3] : [0.5, 0.5];
      if (res) {
        const line = (a) => a.map((k, i) => (i ? [i, k / i] : null)).slice(1);
        plot.path(line(res.change), 'curve accent');
        plot.path(line(res.stay), 'curve warm');
        const n = res.games;
        const c = res.change[n] / n;
        const s = res.stay[n] / n;
        const up = c >= s;
        plot.text(n, c, t.lChange, 'lbl accent', { dx: -4, dy: up ? -10 : 20, anchor: 'end' });
        plot.text(n, s, t.lStay, 'lbl warm', { dx: -4, dy: up ? 20 : -10, anchor: 'end' });
        ro.set('s', fmt(s, 3), 'warm');
        ro.set('c', fmt(c, 3), 'accent');
        ro.set('n', int(n));
      } else {
        ro.set('s', '—');
        ro.set('c', '—');
        ro.set('n', '0');
      }
      flat.forEach((v) => plot.seg(0, v, 1000, v, 'guide'));
    }
    fresh();
    chart();
  });

  /* ==================== рисунок 4: наивный Байес ==================== */
  MC.widget('naive-bayes', (el) => {
    const t = T.n;
    const fig = MC.fig.shell(el, { kicker: t.kicker, title: t.title });
    const W = widthOf(fig.plot);
    const state = ['yes', 'yes', 'no'];
    const rows = 5;
    const plot = new MC.Plot(fig.plot, { width: W, height: 268, x: [-5, 4], y: [0, rows], label: t.aria, margin: { l: W < 520 ? 84 : 110, r: 14, t: 26, b: 30 } });
    plot.axes({ xTicks: [-4, -2, 0, 2, 4], yTicks: [], zero: true });
    plot.text(-5, rows, t.ham, 'bar-lbl', { dy: -10, layer: 'back' });
    plot.text(4, rows, t.spam, 'bar-lbl', { dy: -10, anchor: 'end', layer: 'back' });
    const names = [t.start].concat(WORDS.map((w) => t.words[w.id]), t.sum);
    names.forEach((s, i) => plot.text(-5, rows - i - 0.5, s, i === rows - 1 ? 'bar-val' : 'bar-lbl', { dx: -8, dy: 4, anchor: 'end', layer: 'back' }));
    WORDS.forEach((w, i) => {
      const sg = MC.fig.seg(['yes', 'no', 'skip'].map((v) => ({ value: v, label: t[v] })), state[i], (v) => {
        state[i] = v;
        draw();
      }, t.words[w.id]);
      fig.controls.append(H('div', { class: 'row' }, H('span', null, '«' + t.words[w.id] + '»'), sg.el));
    });
    const ro = MC.fig.readout(fig.readout, [{ key: 'z', label: t.z }, { key: 'o', label: t.odds }, { key: 'p', label: t.p }]);
    function draw() {
      const r = naive(state);
      plot.clear();
      let at = 0;
      [r.start].concat(r.parts).forEach((d, i) => {
        const y = rows - i - 0.5;
        const to = at + d;
        if (d) {
          plot.arrow(at, y, to, y, d > 0 ? 'accent' : 'warm', 'main');
          // у короткой стрелки число стоит за остриём, чтобы не лечь на пунктир
          if (Math.abs(d) < 1) plot.text(to, y, signed(d, 2), 'bar-val', { dx: d > 0 ? 8 : -8, dy: 4, anchor: d > 0 ? 'start' : 'end', layer: 'front' });
          else plot.text((at + to) / 2, y, signed(d, 2), 'bar-val', { dy: -8, anchor: 'middle', layer: 'main' });
        } else plot.dot(at, y, 'hollow small', 3.5, 'main');
        plot.seg(to, y, to, y - 1, 'guide');
        at = to;
      });
      plot.dot(r.z, 0.5, r.z > 0 ? 'accent' : 'warm', 6, 'main');
      plot.text(r.z, 0.5, signed(r.z, 2), 'bar-val', { dx: r.z > 2.6 ? -12 : 12, dy: 4, anchor: r.z > 2.6 ? 'end' : 'start', layer: 'main' });
      ro.set('z', signed(r.z, 3));
      ro.set('o', fmt(Math.exp(r.z), 3));
      ro.set('p', fmt(r.p, 3), r.z > 0 ? 'accent' : 'warm');
      setNote(fig, t.note(fmt(r.p, 3)) + (state.every((s) => s === 'skip') ? t.none : r.z > 0 ? t.isSpam : t.isHam), r.z > 0 ? '' : 'ok');
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
