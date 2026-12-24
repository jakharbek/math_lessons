/* Урок 4.2 «Формула Ньютона — Лейбница»: функция верхнего предела и её наклон (accum), полоска между m·h и M·h (strip),
 * замена переменной как растяжение полосок (subst), сходимость хвоста ∫₁^B x^{-p} dx (tail).
 * Чистая математика рисунков — MC.ftcLesson; её проверяет tests/js/lessons_integral.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;
  const H = MC.h;

  /* ------------------------------------- математика ------------------------------------- */
  const sigmoid = (x) => 1 / (1 + Math.exp(-x));
  const softplus = (x) => (x > 0 ? x + Math.log1p(Math.exp(-x)) : Math.log1p(Math.exp(x)));
  // f — подынтегральная функция, Phi — площадь от нижнего предела до x (у сигмоиды нижний предел −∞)
  const FN = {
    sq: { f: (x) => x * x, Phi: (x) => (x * x * x) / 3, x: [0, 1.5], y: [0, 2.4], Y: [0, 1.25], at: 1, low: 0 },
    speed: { f: (x) => x * x - 4 * x + 3, Phi: (x) => (x * x * x) / 3 - 2 * x * x + 3 * x, x: [0, 4], y: [-1.5, 3.3], Y: [-0.4, 1.7], at: 1, low: 0, zeros: [1, 3] },
    sigm: { f: sigmoid, Phi: softplus, x: [-6, 6], y: [0, 1.15], Y: [0, 6.4], at: 0, low: -Infinity },
    step: { f: (x) => (x >= 0 ? 1 : 0), Phi: (x) => Math.max(0, x), x: [-2, 2], y: [-0.1, 1.3], Y: [-0.2, 2.2], at: 0, low: -2, jump: 0 },
  };
  // функции рисунка 2: точка x0, первообразная F, наименьшее и наибольшее значение на полоске
  const ST = {
    wave: { f: (x) => 0.6 + 0.3 * Math.sin(5 * x), F: (x) => 0.6 * x - 0.06 * Math.cos(5 * x), x0: 0.7, y: [0, 1.05] },
    jump: { f: (x) => (x >= 0.7 ? 0.8 : 0.3), F: (x) => (x >= 0.7 ? 0.8 * (x - 0.7) : 0.3 * (x - 0.7)), x0: 0.7, y: [0, 1.05], jump: 0.7 },
  };
  function strip(fn, h) {
    const a = Math.min(fn.x0, fn.x0 + h);
    const b = Math.max(fn.x0, fn.x0 + h);
    let m = Infinity;
    let M = -Infinity;
    const N = 400;
    for (let i = 0; i <= N; i++) {
      const v = fn.f(a + ((b - a) * i) / N);
      m = Math.min(m, v);
      M = Math.max(M, v);
    }
    return { a, b, m, M, q: (fn.F(b) - fn.F(a)) / (b - a) };
  }
  /** Замена u = x² в ∫ 2x·e^{−x²} dx по [0; 1,5]: k-я из n полосок слева и её образ справа. */
  const SUB = { a: 0, b: 1.5, g: (x) => 2 * x * Math.exp(-x * x), phi: (x) => x * x, dphi: (x) => 2 * x, f: (u) => Math.exp(-u) };
  function image(n, k) {
    const h = (SUB.b - SUB.a) / n;
    const x0 = SUB.a + k * h;
    const x1 = SUB.a + (k + 1) * h;
    const u0 = SUB.phi(x0);
    const u1 = SUB.phi(x1);
    return { x0, x1, u0, u1, dx: x1 - x0, du: u1 - u0, area: Math.exp(-u0) - Math.exp(-u1) };
  }
  /** ∫₁^B x^{−p} dx. */
  const tail = (p, B) => (Math.abs(p - 1) < 1e-9 ? Math.log(B) : (Math.pow(B, 1 - p) - 1) / (1 - p));
  MC.ftcLesson = { FN, ST, strip, SUB, image, tail, sigmoid, softplus };
  if (!MC.widget || !MC.Plot) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      fn: 'Функция',
      a: {
        kicker: 'Рисунок 1', title: 'Площадь растёт со скоростью f(x)', ariaF: 'График f и площадь под ним до точки x', ariaP: 'График накопленной площади Φ и касательная',
        names: { sq: '$x^2$', speed: '$x^2 - 4x + 3$', sigm: 'сигмоида', step: 'ступенька' }, x: 'Верхний предел $x$', cf: 'подынтегральная функция f', cp: 'накопленная площадь Φ',
        up: (f) => 'f(x) = ' + f + ' > 0: новая полоска прибавляет площадь, Φ растёт. Наклон Φ в этой точке тоже ' + f + '.',
        down: (f) => 'f(x) = ' + f + ' < 0: новая полоска лежит под осью и вычитается, Φ убывает. Наклон Φ в этой точке тоже ' + f + '.',
        zero: 'f(x) = 0 и меняет знак: площадь перестала расти или убывать. У Φ здесь горизонтальная касательная — максимум или минимум.',
        flat: 'f(x) = 0: прибавлять нечего, наклон Φ равен нулю.',
        corner: 'В точке скачка у Φ излом: слева наклон 0, справа 1. Площадь меняется непрерывно, но производной в этой точке нет.',
      },
      s: {
        kicker: 'Рисунок 2', title: 'Полоска шириной h', aria: 'Полоска под графиком между прямоугольниками высоты m и M',
        names: { wave: 'непрерывная', jump: 'со скачком' }, side: 'Сторона', right: '$h > 0$', left: '$h < 0$', h: 'Ширина $|h|$',
        m: 'наименьшее $m$', q: 'площадь : $h$', M: 'наибольшее $M$', f: '$f(x)$',
        note: (m, q, M) => 'Средняя высота полоски ' + q + ' зажата между ' + m + ' и ' + M + '. Уменьшайте h: коридор сужается к f(x).',
        ok: (q, f) => 'Полоска узкая, и её средняя высота ' + q + ' уже почти не отличается от f(x) = ' + f + '.',
        jr: 'Справа от скачка средняя высота равна 0,8 при любом h. Переключите сторону.',
        jl: 'Слева от скачка средняя высота равна 0,3 при любом h, а справа — 0,8. Общего предела нет, и производной Φ здесь нет.',
      },
      c: {
        kicker: 'Рисунок 3', title: 'Замена переменной: полоска растягивается, площадь та же', a1: 'График 2x·e^{−x²} и полоски равной ширины', a2: 'График e^{−u} и образы этих полосок',
        c1: 'по $x$: высота $2x\\,e^{-x^2}$', c2: 'по $u = x^2$: высота $e^{-u}$', n: 'Полосок', k: 'Номер полоски',
        dx: 'ширина $\\Delta x$', du: 'ширина $\\Delta u$', r: '$\\Delta u / \\Delta x$', s: 'площадь обеих',
        note: (r, big) => (big ? 'На оси u полоска шире в ' + r + ' раза и во столько же раз ниже (в среднем).' : 'На оси u ширина полоски умножена на ' + r + ': полоска стала уже, но во столько же раз выше (в среднем).') + ' Площади равны, поэтому равны и суммы.',
      },
      t: {
        kicker: 'Рисунок 4', title: 'Хвост: накопится ли конечная площадь', aria: 'Площадь под x^(−p) от 1 до B в зависимости от B', p: 'Показатель $p$', b: 'Граница $B$',
        I: 'площадь до $B$', lim: 'предел', x: 'граница B', no: 'нет (∞)', lb: 'предел',
        conv: (l, d) => 'p > 1: площадь выходит на уровень ' + l + '. До предела осталось ' + d + '.',
        one: (I) => 'p = 1: площадь равна ln B = ' + I + '. На логарифмической шкале это прямая: рост медленный, но без остановки.',
        div: (I) => 'p < 1: площадь ' + I + ' и растёт всё быстрее. Конечного предела нет, хотя сама функция стремится к нулю.',
      },
    },
    en: {
      fn: 'Function',
      a: {
        kicker: 'Figure 1', title: 'The area grows at the rate f(x)', ariaF: 'The graph of f and the area under it up to x', ariaP: 'The graph of the accumulated area Φ and its tangent',
        names: { sq: '$x^2$', speed: '$x^2 - 4x + 3$', sigm: 'sigmoid', step: 'step' }, x: 'Upper limit $x$', cf: 'the integrand f', cp: 'the accumulated area Φ',
        up: (f) => 'f(x) = ' + f + ' > 0: a new strip adds area, Φ grows. The slope of Φ at this point is also ' + f + '.',
        down: (f) => 'f(x) = ' + f + ' < 0: a new strip lies below the axis and is subtracted, Φ decreases. The slope of Φ at this point is also ' + f + '.',
        zero: 'f(x) = 0 and changes sign: the area has stopped growing or shrinking. Φ has a horizontal tangent here — a maximum or a minimum.',
        flat: 'f(x) = 0: there is nothing to add, the slope of Φ is zero.',
        corner: 'At the jump Φ has a corner: slope 0 on the left, 1 on the right. The area changes continuously, but there is no derivative at this point.',
      },
      s: {
        kicker: 'Figure 2', title: 'A strip of width h', aria: 'A strip under the graph between rectangles of heights m and M',
        names: { wave: 'continuous', jump: 'with a jump' }, side: 'Side', right: '$h > 0$', left: '$h < 0$', h: 'Width $|h|$',
        m: 'smallest $m$', q: 'area : $h$', M: 'largest $M$', f: '$f(x)$',
        note: (m, q, M) => 'The mean height of the strip ' + q + ' is squeezed between ' + m + ' and ' + M + '. Decrease h: the corridor narrows to f(x).',
        ok: (q, f) => 'The strip is narrow, and its mean height ' + q + ' hardly differs from f(x) = ' + f + '.',
        jr: 'To the right of the jump the mean height is 0.8 for every h. Switch the side.',
        jl: 'To the left of the jump the mean height is 0.3 for every h, and to the right it is 0.8. There is no common limit, so Φ has no derivative here.',
      },
      c: {
        kicker: 'Figure 3', title: 'Substitution: the strip stretches, the area stays', a1: 'The graph of 2x·e^{−x²} and strips of equal width', a2: 'The graph of e^{−u} and the images of these strips',
        c1: 'in $x$: height $2x\\,e^{-x^2}$', c2: 'in $u = x^2$: height $e^{-u}$', n: 'Strips', k: 'Strip number',
        dx: 'width $\\Delta x$', du: 'width $\\Delta u$', r: '$\\Delta u / \\Delta x$', s: 'area of both',
        note: (r, big) => (big ? 'On the u axis the strip is ' + r + ' times wider and as many times lower (on average).' : 'On the u axis the width of the strip is multiplied by ' + r + ': it became narrower, but as many times higher (on average).') + ' The areas are equal, so the sums are equal too.',
      },
      t: {
        kicker: 'Figure 4', title: 'The tail: will a finite area accumulate', aria: 'The area under x^(−p) from 1 to B against B', p: 'Exponent $p$', b: 'Bound $B$',
        I: 'area up to $B$', lim: 'limit', x: 'bound B', no: 'none (∞)', lb: 'limit',
        conv: (l, d) => 'p > 1: the area levels off at ' + l + '. The distance to the limit is ' + d + '.',
        one: (I) => 'p = 1: the area equals ln B = ' + I + '. On a logarithmic scale it is a straight line: the growth is slow but never stops.',
        div: (I) => 'p < 1: the area is ' + I + ' and grows faster and faster. There is no finite limit, although the function itself tends to zero.',
      },
    },
    uz: {
      fn: 'Funksiya',
      a: {
        kicker: '1-rasm', title: 'Yuza f(x) tezlik bilan o‘sadi', ariaF: 'f grafigi va x nuqtagacha uning ostidagi yuza', ariaP: 'To‘plangan yuza Φ grafigi va urinma',
        names: { sq: '$x^2$', speed: '$x^2 - 4x + 3$', sigm: 'sigmoida', step: 'zinapoya' }, x: 'Yuqori chegara $x$', cf: 'integral ostidagi funksiya f', cp: 'to‘plangan yuza Φ',
        up: (f) => 'f(x) = ' + f + ' > 0: yangi yo‘lak yuza qo‘shadi, Φ o‘sadi. Φ ning bu nuqtadagi qiyaligi ham ' + f + '.',
        down: (f) => 'f(x) = ' + f + ' < 0: yangi yo‘lak o‘q ostida yotadi va ayriladi, Φ kamayadi. Φ ning bu nuqtadagi qiyaligi ham ' + f + '.',
        zero: 'f(x) = 0 va ishorasini almashtiradi: yuza o‘sishdan yoki kamayishdan to‘xtadi. Bu yerda Φ ning urinmasi gorizontal — maksimum yoki minimum.',
        flat: 'f(x) = 0: qo‘shadigan narsa yo‘q, Φ ning qiyaligi nolga teng.',
        corner: 'Sakrash nuqtasida Φ sinadi: chapda qiyalik 0, o‘ngda 1. Yuza uzluksiz o‘zgaradi, lekin bu nuqtada hosila yo‘q.',
      },
      s: {
        kicker: '2-rasm', title: 'Eni h bo‘lgan yo‘lak', aria: 'Grafik ostidagi yo‘lak m va M balandlikdagi to‘rtburchaklar orasida',
        names: { wave: 'uzluksiz', jump: 'sakrashli' }, side: 'Tomon', right: '$h > 0$', left: '$h < 0$', h: 'En $|h|$',
        m: 'eng kichik $m$', q: 'yuza : $h$', M: 'eng katta $M$', f: '$f(x)$',
        note: (m, q, M) => 'Yo‘lakning o‘rtacha balandligi ' + q + ' ' + m + ' va ' + M + ' orasida qisilgan. h ni kamaytiring: yo‘lakcha f(x) ga torayadi.',
        ok: (q, f) => 'Yo‘lak tor, uning o‘rtacha balandligi ' + q + ' endi f(x) = ' + f + ' dan deyarli farq qilmaydi.',
        jr: 'Sakrashdan o‘ngda o‘rtacha balandlik har qanday h da 0,8 ga teng. Tomonni almashtiring.',
        jl: 'Sakrashdan chapda o‘rtacha balandlik har qanday h da 0,3 ga, o‘ngda esa 0,8 ga teng. Umumiy limit yo‘q, bu yerda Φ ning hosilasi ham yo‘q.',
      },
      c: {
        kicker: '3-rasm', title: 'O‘zgaruvchini almashtirish: yo‘lak cho‘ziladi, yuza o‘sha', a1: '2x·e^{−x²} grafigi va eni teng yo‘laklar', a2: 'e^{−u} grafigi va shu yo‘laklarning aksi',
        c1: '$x$ bo‘yicha: balandlik $2x\\,e^{-x^2}$', c2: '$u = x^2$ bo‘yicha: balandlik $e^{-u}$', n: 'Yo‘laklar', k: 'Yo‘lak raqami',
        dx: 'en $\\Delta x$', du: 'en $\\Delta u$', r: '$\\Delta u / \\Delta x$', s: 'ikkalasining yuzasi',
        note: (r, big) => (big ? 'u o‘qida yo‘lak ' + r + ' marta keng va (o‘rtacha) shuncha marta past.' : 'u o‘qida yo‘lak eni ' + r + ' ga ko‘paytirilgan: u toraygan, lekin (o‘rtacha) shuncha marta baland.') + ' Yuzalar teng, shuning uchun yig‘indilar ham teng.',
      },
      t: {
        kicker: '4-rasm', title: 'Dum: chekli yuza to‘planadimi', aria: '1 dan B gacha x^(−p) ostidagi yuzaning B ga bog‘liqligi', p: 'Ko‘rsatkich $p$', b: 'Chegara $B$',
        I: '$B$ gacha yuza', lim: 'limit', x: 'chegara B', no: 'yo‘q (∞)', lb: 'limit',
        conv: (l, d) => 'p > 1: yuza ' + l + ' sathiga chiqadi. Limitgacha ' + d + ' qoldi.',
        one: (I) => 'p = 1: yuza ln B = ' + I + ' ga teng. Logarifmik shkalada bu to‘g‘ri chiziq: o‘sish sekin, lekin to‘xtamaydi.',
        div: (I) => 'p < 1: yuza ' + I + ' ga teng va tobora tez o‘sadi. Funksiyaning o‘zi nolga intilsa ham, chekli limit yo‘q.',
      },
    },
  });

  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 320, 720);
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  const box = (p, x0, y0, x1, y1, cls) => p.polygon([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], cls, 'main');
  function arrows(hd, step) {
    hd.el.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      step(d);
    });
  }
  /** Площадь между графиком и осью на [a; b]: выше оси — синяя, ниже — оранжевая. */
  function fill(p, f, a, b) {
    if (b - a < 1e-9) return;
    const N = 200;
    for (const s of [1, -1]) {
      const pts = [[a, 0]];
      for (let i = 0; i <= N; i++) {
        const x = a + ((b - a) * i) / N;
        pts.push([x, s > 0 ? Math.max(0, f(x)) : Math.min(0, f(x))]);
      }
      pts.push([b, 0]);
      p.polygon(pts, s > 0 ? 'area' : 'area warm', 'main');
    }
  }
  /** Кривая функции со скачком: две ветви и кружки. */
  function jumpCurve(p, f, at, x) {
    p.path([[x[0], f(x[0])], [at, f(at - 1e-9)]], 'curve');
    p.path([[at, f(at)], [x[1], f(x[1])]], 'curve');
    p.dot(at, f(at - 1e-9), 'hollow small', 4, 'main');
    p.dot(at, f(at), 'small', 4, 'main');
  }

  /* ==================== рисунок 1: функция верхнего предела ==================== */
  MC.widget('accum', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.a.kicker, title: T.a.title });
    const W = widthOf(fig.plot);
    const hh = Math.round(W * (W < 520 ? 0.52 : 0.33));
    const m = { l: 40, r: 16, t: 14, b: 26 };
    fig.plot.appendChild(H('div', { class: 'p3-cap' }, T.a.cf));
    const p = new MC.Plot(fig.plot, { width: W, height: hh, margin: m, label: T.a.ariaF });
    fig.plot.appendChild(H('div', { class: 'p3-cap' }, T.a.cp));
    const q = new MC.Plot(fig.plot, { width: W, height: hh, margin: m, label: T.a.ariaP });
    let key = 'sq';
    let fn = FN.sq;
    let x = fn.at;
    let hd = null;
    const cf = MC.fig.seg(['sq', 'speed', 'sigm', 'step'].map((k) => ({ value: k, label: T.a.names[k] })), key, (k) => {
      key = k;
      fn = FN[k];
      setup();
    }, T.fn);
    const unit = (v) => (v - fn.x[0]) / (fn.x[1] - fn.x[0]);
    const sx = MC.fig.slider({ label: T.a.x, min: 0, max: 1, step: 0.005, value: 0, map: (v) => fn.x[0] + (fn.x[1] - fn.x[0]) * v, fmt: (v) => U.fixed(v, 2), oninput: (v) => {
      x = snap(v);
      draw();
    } });
    fig.controls.append(cf.el, sx.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'x', label: '$x$' }, { key: 'P', label: '$\\Phi(x)$' }, { key: 'f', label: '$f(x)$' }, { key: 'd', label: '$\\Phi\'(x)$' }]);
    /** Рядом с нулём f и со скачком точка «прилипает»: иначе в них не попасть ползунком. */
    function snap(v) {
      const w = (fn.x[1] - fn.x[0]) * 0.006;
      for (const z of (fn.zeros || []).concat(fn.jump === undefined ? [] : [fn.jump])) if (Math.abs(v - z) < w) return z;
      return v;
    }
    function move(v) {
      x = snap(U.clamp(v, fn.x[0], fn.x[1]));
      sx.set(unit(x));
      draw();
    }
    function setup() {
      x = fn.at;
      const w = fn.x[1] - fn.x[0];
      const dom = [fn.x[0] - 0.02 * w, fn.x[1] + 0.05 * w];
      p.setDomain(dom, fn.y);
      q.setDomain(dom, fn.Y);
      p.axes({ xLabel: 'x', yLabel: 'f' });
      q.axes({ xLabel: 'x', yLabel: 'Φ' });
      p.clear();
      q.clear();
      hd = p.handle(x, 0, (e) => move(e.x), 'accent');
      arrows(hd, (d) => {
        // шаг больше зоны «прилипания», иначе из нуля не выйти
        move(x + d * 0.01 * w);
      });
      sx.set(unit(x));
      draw();
    }
    function draw() {
      p.clear('main');
      q.clear();
      const f = fn.f(x);
      const P = fn.Phi(x);
      const corner = fn.jump !== undefined && x === fn.jump;
      if (fn.jump !== undefined) {
        if (x > 0) box(p, 0, 0, x, 1, 'area');
        jumpCurve(p, fn.f, fn.jump, p.xd);
      } else {
        fill(p, fn.f, fn.low === -Infinity ? p.xd[0] : fn.low, x);
        p.fn(fn.f, 'curve', { from: fn.low === 0 ? 0 : undefined });
      }
      p.seg(x, 0, x, f, 'curve warm', 'main');
      p.dot(x, f, 'warm', 4.5, 'main');
      hd.place(x, 0);
      const w = q.xd[1] - q.xd[0];
      q.fn(fn.Phi, 'curve faint', { from: fn.x[0], to: fn.x[1] });
      q.fn(fn.Phi, 'curve accent', { from: fn.x[0], to: x });
      const L = 0.16 * w;
      if (corner) {
        q.seg(x - L, 0, x, 0, 'curve warm', 'main');
        q.seg(x, 0, x + L, L, 'curve warm', 'main');
      } else q.seg(x - L, P - f * L, x + L, P + f * L, 'curve warm', 'main');
      q.dot(x, P, 'accent', 5);
      ro.set('x', U.fmt(x, 3));
      ro.set('P', U.fmt(P, 4), 'accent');
      ro.set('f', U.fmt(f, 4), 'warm');
      ro.set('d', corner ? '—' : U.fmt(f, 4), 'warm');
      if (corner) setNote(fig, T.a.corner, 'bad');
      else if (fn.zeros && fn.zeros.includes(x)) setNote(fig, T.a.zero, 'ok');
      else setNote(fig, Math.abs(f) < 5e-4 ? T.a.flat : f > 0 ? T.a.up(U.fmt(f, 3)) : T.a.down(U.fmt(f, 3)));
    }
    setup();
  });

  /* ==================== рисунок 2: полоска между m·h и M·h ==================== */
  MC.widget('strip', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.s.kicker, title: T.s.title });
    const W = widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.75 : 0.48)), x: [0, 1.4], y: [0, 1.05], label: T.s.aria });
    let key = 'wave';
    let side = 1;
    let h = 0.5;
    const cf = MC.fig.seg(['wave', 'jump'].map((k) => ({ value: k, label: T.s.names[k] })), key, (k) => {
      key = k;
      draw();
    }, T.fn);
    const cs = MC.fig.seg([{ value: 1, label: T.s.right }, { value: -1, label: T.s.left }], 1, (v) => {
      side = v;
      draw();
    }, T.s.side);
    const sh = MC.fig.slider({ label: T.s.h, min: -3, max: Math.log10(0.6), step: 0.01, value: Math.log10(0.5), map: (v) => 10 ** v, fmt: (v) => U.fmt(v, v < 0.01 ? 4 : 3), oninput: (v) => {
      h = v;
      draw();
    } });
    fig.controls.append(cf.el, cs.el, sh.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'm', label: T.s.m }, { key: 'q', label: T.s.q }, { key: 'M', label: T.s.M }, { key: 'f', label: T.s.f }]);
    p.axes({ xTicks: [], yTicks: [0.2, 0.4, 0.6, 0.8, 1], yLabel: 'f' });
    function draw() {
      p.clear();
      const fn = ST[key];
      const s = strip(fn, side * h);
      const x0 = fn.x0;
      box(p, s.a, 0, s.b, s.M, 'poly faint');
      const N = 120;
      const pts = [[s.a, 0]];
      for (let i = 0; i <= N; i++) pts.push([s.a + ((s.b - s.a) * i) / N, fn.f(Math.min(s.a + ((s.b - s.a) * i) / N, side < 0 ? x0 - 1e-9 : 9))]);
      pts.push([s.b, 0]);
      p.polygon(pts, 'area', 'main');
      if (fn.jump) jumpCurve(p, fn.f, fn.jump, p.xd);
      else p.fn(fn.f, 'curve');
      p.seg(0, s.m, 1.4, s.m, 'guide', 'main');
      p.seg(0, s.M, 1.4, s.M, 'guide', 'main');
      p.seg(s.a, s.q, s.b, s.q, 'curve teal', 'main');
      p.seg(x0, 0, x0, fn.f(x0), 'curve warm thin', 'main');
      p.dot(x0, fn.f(x0), 'warm', 5, 'main');
      const t = (x, str, cls, o) => p.text(x, 0, str, cls, Object.assign({ dy: 20, anchor: 'middle' }, o));
      t(x0, 'x', 'lbl warm');
      if (h > 0.11) t(x0 + side * h, side > 0 ? 'x + h' : 'x − |h|', 'lbl accent');
      const close = s.M - s.m < 0.09;
      p.text(1.38, s.M, 'M', 'lbl', { dy: -5, anchor: 'end' });
      if (s.M - s.m > 1e-4 || !close) p.text(1.38, s.m, 'm', 'lbl', { dy: 14, anchor: 'end' });
      ro.set('m', U.fixed(s.m, 4));
      ro.set('q', U.fixed(s.q, 4), 'teal');
      ro.set('M', U.fixed(s.M, 4));
      ro.set('f', U.fixed(fn.f(x0), 4), 'warm');
      if (key === 'jump') setNote(fig, side > 0 ? T.s.jr : T.s.jl, side > 0 ? '' : 'bad');
      else if (h < 0.01) setNote(fig, T.s.ok(U.fmt(s.q, 4), U.fmt(fn.f(x0), 4)), 'ok');
      else setNote(fig, T.s.note(U.fmt(s.m, 3), U.fmt(s.q, 3), U.fmt(s.M, 3)));
    }
    draw();
  });

  /* ==================== рисунок 3: замена переменной ==================== */
  MC.widget('subst', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.c.kicker, title: T.c.title });
    const W = widthOf(fig.plot);
    const two = W >= 600;
    const cw = two ? Math.floor((W - 20) / 2) : W;
    const hh = Math.round(cw * (two ? 0.8 : 0.58));
    const grid = H('div', { class: 'p3-side' + (two ? ' two' : '') });
    const c1 = H('div', { class: 'p3-cell' }, H('div', { class: 'p3-cap' }, MC.fig.rich(T.c.c1)));
    const c2 = H('div', { class: 'p3-cell' }, H('div', { class: 'p3-cap' }, MC.fig.rich(T.c.c2)));
    grid.append(c1, c2);
    fig.plot.appendChild(grid);
    const m = { l: 34, r: 10, t: 12, b: 28 };
    // одинаковый масштаб: единица по горизонтали и по вертикали на обоих графиках одна и та же — площади можно сравнивать глазом
    const p = new MC.Plot(c1, { width: cw, height: hh, x: [0, 2.4], y: [0, 1.08], label: T.c.a1, margin: m });
    const q = new MC.Plot(c2, { width: cw, height: hh, x: [0, 2.4], y: [0, 1.08], label: T.c.a2, margin: m });
    p.axes({ xTicks: [0.5, 1, 1.5, 2], xLabel: 'x' });
    q.axes({ xTicks: [0.5, 1, 1.5, 2], xLabel: 'u' });
    let n = 6;
    let k = 3;
    const sn = MC.fig.slider({ label: T.c.n, min: 2, max: 20, step: 1, value: n, fmt: (v) => String(v), oninput: (v) => {
      n = v;
      sk.input.max = n;
      if (k >= n) k = n - 1;
      sk.set(k + 1);
      draw();
    } });
    const sk = MC.fig.slider({ label: T.c.k, min: 1, max: n, step: 1, value: k + 1, fmt: (v) => String(v), oninput: (v) => {
      k = v - 1;
      draw();
    } });
    fig.controls.append(sn.el, sk.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'x', label: T.c.dx }, { key: 'u', label: T.c.du }, { key: 'r', label: T.c.r }, { key: 's', label: T.c.s }]);
    function under(pl, f, a, b, cls) {
      const pts = [[a, 0]];
      for (let i = 0; i <= 30; i++) pts.push([a + ((b - a) * i) / 30, f(a + ((b - a) * i) / 30)]);
      pts.push([b, 0]);
      pl.polygon(pts, cls, 'main');
    }
    function draw() {
      p.clear();
      q.clear();
      for (let i = 0; i < n; i++) {
        const s = image(n, i);
        const on = i === k;
        under(p, SUB.g, s.x0, s.x1, on ? 'area warm' : 'area');
        under(q, SUB.f, s.u0, s.u1, on ? 'area warm' : 'area');
        for (const [pl, f, a, b] of [[p, SUB.g, s.x0, s.x1], [q, SUB.f, s.u0, s.u1]]) {
          pl.seg(b, 0, b, f(b), 'curve accent thin', 'main');
          if (on) pl.path([[a, f(a)], [a, 0], [b, 0], [b, f(b)]], 'curve warm');
        }
      }
      if (k + 1 < n) {
        // граница выделенной полоски поверх соседней
        const s = image(n, k);
        p.seg(s.x1, 0, s.x1, SUB.g(s.x1), 'curve warm', 'main');
        q.seg(s.u1, 0, s.u1, SUB.f(s.u1), 'curve warm', 'main');
      }
      p.fn(SUB.g, 'curve', { from: 0, to: 1.5 });
      q.fn(SUB.f, 'curve', { from: 0, to: 2.25 });
      const s = image(n, k);
      ro.set('x', U.fmt(s.dx, 4));
      ro.set('u', U.fmt(s.du, 4));
      ro.set('r', U.fmt(s.du / s.dx, 3), 'accent');
      ro.set('s', U.fmt(s.area, 4), 'warm');
      const r = s.du / s.dx;
      setNote(fig, T.c.note(U.fmt(r, 2), r >= 1));
    }
    draw();
  });

  /* ==================== рисунок 4: хвост ==================== */
  MC.widget('tail', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.t.kicker, title: T.t.title });
    const W = widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 520 ? 0.78 : 0.48)), x: [0, 4], y: [0, 10.5], label: T.t.aria, margin: { l: 34, r: 16, t: 14, b: 48 } });
    p.axes({ xTicks: [0, 1, 2, 3, 4], yTicks: [0, 2, 4, 6, 8, 10], labels: false });
    [0, 1, 2, 3, 4].forEach((v) => p.back.appendChild(MC.svg('text', { class: 'tick-label', x: p.sx(v), y: p.py[0] + 18, 'text-anchor': v === 4 ? 'end' : 'middle' }, String(10 ** v))));
    [0, 2, 4, 6, 8, 10].forEach((v) => p.back.appendChild(MC.svg('text', { class: 'tick-label', x: p.px[0] - 8, y: p.sy(v) + 4, 'text-anchor': 'end' }, String(v))));
    p.back.appendChild(MC.svg('text', { class: 'tick-label', x: (p.px[0] + p.px[1]) / 2, y: p.py[0] + 38, 'text-anchor': 'middle' }, T.t.x));
    let e = 1.5;
    let lg = 2;
    const se = MC.fig.slider({ label: T.t.p, min: 0.5, max: 3, step: 0.05, value: e, fmt: (v) => U.fmt(v, 2), oninput: (v) => {
      e = v;
      draw();
    } });
    const sb = MC.fig.slider({ label: T.t.b, min: 0, max: 4, step: 0.05, value: lg, map: (v) => 10 ** v, fmt: (v) => U.fmt(v, v < 100 ? 1 : 0), oninput: (v) => {
      lg = Math.log10(v);
      draw();
    } });
    fig.controls.append(se.el, sb.el);
    const ro = MC.fig.readout(fig.readout, [{ key: 'I', label: T.t.I }, { key: 'l', label: T.t.lim }]);
    function draw() {
      p.clear();
      const one = Math.abs(e - 1) < 1e-6;
      p.path([[0, 0], [4, tail(1, 1e4)]], 'curve faint dash');
      if (!one) p.text(e > 1 ? 2.9 : 3.25, tail(1, 10 ** (e > 1 ? 2.9 : 3.25)), 'p = 1', 'lbl', e > 1 ? { anchor: 'end', dy: -10 } : { dy: 24 });
      p.fn((v) => tail(e, 10 ** v), 'curve accent', { from: 0, to: 4 });
      const I = tail(e, 10 ** lg);
      const lim = e > 1 && !one ? 1 / (e - 1) : Infinity;
      if (lim < 10) {
        p.seg(0, lim, 4, lim, 'curve teal dash thin', 'main');
        p.text(0.06, lim, T.t.lb, 'lbl teal', { dy: -6 });
      }
      p.seg(lg, 0, lg, Math.min(I, 10.5), 'guide', 'main');
      if (I <= 10.5) p.dot(lg, I, 'accent', 5.5);
      ro.set('I', U.fmt(I, I < 100 ? 4 : 1), 'accent');
      ro.set('l', Number.isFinite(lim) ? U.fmt(lim, 4) : T.t.no, Number.isFinite(lim) ? 'teal' : 'warm');
      setNote(fig, one ? T.t.one(U.fmt(I, 3)) : e > 1 ? T.t.conv(U.fmt(lim, 3), lim - I < 1e-4 ? '< ' + U.fmt(1e-4, 4) : U.fmt(lim - I, 4)) : T.t.div(U.fmt(I, 2)), e > 1 && !one ? 'ok' : '');
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
