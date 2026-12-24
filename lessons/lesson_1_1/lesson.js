/* Урок 1.1 «Числа и множества»: остатки при делении и период (period), лупа над √2 (zoom-root),
 * операции над промежутками (set-ops), окрестности двух точек (separate).
 * Чистые функции MC.numbersLesson проверяет tests/js/lessons_functions.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;

  /* ------------------------------------- вычисления ------------------------------------- */
  /** Деление в столбик p : q. rem — остатки r₀, r₁, …; digits — цифры после запятой; pre — длина предпериода,
   *  per — длина периода (0 — дробь конечная); rem[pre] и rem[pre + per] — первый повтор остатка. */
  function longDiv(p, q) {
    const whole = Math.floor(p / q);
    const rem = [p % q];
    const digits = [];
    const seen = new Map([[rem[0], 0]]);
    while (rem[rem.length - 1] !== 0) {
      const t = rem[rem.length - 1] * 10;
      digits.push(Math.floor(t / q));
      const r = t % q;
      rem.push(r);
      if (seen.has(r) && r !== 0) return { whole, rem, digits, pre: seen.get(r), per: rem.length - 1 - seen.get(r) };
      seen.set(r, rem.length - 1);
    }
    return { whole, rem, digits, pre: digits.length, per: 0 };
  }
  /** Запись деления: «0,(142857)», «0,1(6)», «0,25». */
  function decimalText(d, comma) {
    const s = d.digits.join('');
    return d.whole + (s ? comma + s.slice(0, d.pre) + (d.per ? '(' + s.slice(d.pre) + ')' : '') : '');
  }
  /** Целая часть √N для большого целого (метод Ньютона в целых числах). */
  function isqrt(N) {
    if (N < 2n) return N;
    let x = 1n << BigInt(Math.ceil(N.toString(2).length / 2));
    for (;;) {
      const y = (x + N / x) >> 1n;
      if (y >= x) return x;
      x = y;
    }
  }
  /** √2 с n знаками снизу: целое A = ⌊10ⁿ√2⌋, то есть A/10ⁿ < √2 < (A + 1)/10ⁿ. */
  const rootDigits = (n) => isqrt(2n * 10n ** BigInt(2 * n));
  /** Десятичная запись A/10ⁿ строкой, без округлений. */
  function decString(A, n, comma) {
    const s = A.toString().padStart(n + 1, '0');
    return n ? s.slice(0, -n) + comma + s.slice(-n) : s;
  }
  /** Промежуток {a, b, lc, rc}: концы и входят ли они. */
  const inside = (I, x) => (x > I.a || (I.lc && x === I.a)) && (x < I.b || (I.rc && x === I.b));
  /** Операция над двумя промежутками: список кусков-промежутков (точка — a = b, lc = rc = true). */
  const OPS = {
    and: (p, q) => p && q,
    or: (p, q) => p || q,
    minus: (p, q) => p && !q,
    back: (p, q) => q && !p,
  };
  function combine(A, B, op) {
    const f = OPS[op];
    const has = (x) => f(inside(A, x), inside(B, x));
    const pts = Array.from(new Set([A.a, A.b, B.a, B.b])).sort((u, v) => u - v);
    const out = [];
    let cur = null;
    const close = (b, rc) => {
      if (cur && (cur.a < b || (cur.lc && rc))) out.push({ a: cur.a, b, lc: cur.lc, rc });
      cur = null;
    };
    pts.forEach((x, i) => {
      const at = has(x);
      if (cur && !at) close(x, false);
      if (!cur && at) cur = { a: x, lc: true };
      const next = pts[i + 1];
      const mid = next !== undefined && has((x + next) / 2);
      if (cur && !mid) close(x, true);
      if (!cur && mid) cur = { a: x, lc: false };
    });
    return out;
  }
  const length = (pieces) => pieces.reduce((s, I) => s + I.b - I.a, 0);
  /** IoU двух промежутков: длина пересечения, делённая на длину объединения. */
  const iou = (A, B) => length(combine(A, B, 'and')) / length(combine(A, B, 'or'));

  MC.numbersLesson = { longDiv, decimalText, isqrt, rootDigits, decString, inside, combine, length, iou };
  if (!MC.widget || !MC.Plot) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      p: {
        kicker: 'Рисунок 1', title: 'Откуда берётся период', aria: 'Остатки при делении в столбик',
        num: 'Числитель $p$', den: 'Знаменатель $q$', step: 'шаг деления', rem: 'остаток',
        frac: 'дробь', dec: 'запись', diff: 'разных остатков', per: 'длина периода',
        finite: (n) => 'На шаге ' + n + ' остаток стал нулём: деление закончилось, запись конечна.',
        whole: 'Дробь — целое число: остаток сразу ноль.',
        cyc: (r, i, j, per, q) => 'Остаток ' + r + ' встретился дважды — на шагах ' + i + ' и ' + j + '. Дальше цифры повторяются с периодом ' + per + '. Ненулевых остатков при делении на ' + q + ' всего ' + (q - 1) + ', поэтому повтор неизбежен.',
      },
      z: {
        kicker: 'Рисунок 2', title: 'Лупа над числом √2', aria: 'Отрезки, в которых лежит корень из двух',
        n: 'Знаков после запятой', lo: 'снизу $a_n$', hi: 'сверху $b_n$', len: 'длина отрезка', gap: '$2 - a_n^2$',
        note: (d, a) => 'Точка √2 лежит строго внутри бирюзовой десятой части: следующая цифра — ' + d + '. Квадрат конца a = ' + a + ' меньше двух.',
        last: 'Можно увеличивать и дальше: деление никогда не попадёт в √2, а цифры не начнут повторяться по кругу.',
      },
      s: {
        kicker: 'Рисунок 3', title: 'Операции над двумя промежутками', aria: 'Промежутки A и B и результат операции',
        op: 'Операция', ends: (n) => 'концы $' + n + '$ входят', grip: { al: 'Левый конец A', ar: 'Правый конец A', bl: 'Левый конец B', br: 'Правый конец B' },
        res: 'результат', iou: 'IoU',
        and: 'Пересечение: точки, которые лежат и в A, и в B.',
        or: 'Объединение: точки, которые лежат хотя бы в одном из промежутков.',
        minus: 'Разность: точки A, которых нет в B.',
        back: 'Разность: точки B, которых нет в A.',
        empty: 'Результат — пустое множество: подходящих точек нет.',
        point: 'Результат — множество из одной точки: его длина равна нулю, но оно не пусто.',
        two: 'Результат состоит из двух отдельных кусков, одним промежутком его не записать.',
      },
      d: {
        kicker: 'Рисунок 4', title: 'Окрестности двух точек', aria: 'Окрестности точек a и b на числовой прямой',
        eps: 'Радиус $\\varepsilon$', dist: '$|a - b|$', half: '$|a - b|/2$', common: 'общие точки', none: 'нет',
        ga: 'Точка a', gb: 'Точка b',
        ok: 'Окрестности не пересекаются: ε не больше половины расстояния между точками.',
        edge: 'Крайний случай: ε равно половине расстояния. Интервалы касаются в точке, которая не входит ни в один из них.',
        bad: (s) => 'Есть общие точки ' + s + '. Уменьшите ε — раз точки разные, подходящий радиус найдётся.',
        same: 'Точки совпали, расстояние равно нулю: окрестности пересекаются при любом ε.',
      },
    },
    en: {
      p: {
        kicker: 'Figure 1', title: 'Where the period comes from', aria: 'Remainders in long division',
        num: 'Numerator $p$', den: 'Denominator $q$', step: 'division step', rem: 'remainder',
        frac: 'fraction', dec: 'decimal', diff: 'distinct remainders', per: 'period length',
        finite: (n) => 'At step ' + n + ' the remainder became zero: the division is over and the decimal terminates.',
        whole: 'The fraction is an integer: the remainder is zero at once.',
        cyc: (r, i, j, per, q) => 'The remainder ' + r + ' appeared twice — at steps ' + i + ' and ' + j + '. From here the digits repeat with period ' + per + '. There are only ' + (q - 1) + ' non-zero remainders when dividing by ' + q + ', so a repetition is inevitable.',
      },
      z: {
        kicker: 'Figure 2', title: 'A magnifying glass over √2', aria: 'Segments that contain the square root of two',
        n: 'Decimal places', lo: 'below $a_n$', hi: 'above $b_n$', len: 'segment length', gap: '$2 - a_n^2$',
        note: (d, a) => 'The point √2 lies strictly inside the teal tenth: the next digit is ' + d + '. The square of the end a = ' + a + ' is less than two.',
        last: 'You could keep zooming: a tick mark will never hit √2, and the digits will never start going in circles.',
      },
      s: {
        kicker: 'Figure 3', title: 'Operations on two intervals', aria: 'Intervals A and B and the result of the operation',
        op: 'Operation', ends: (n) => 'endpoints of $' + n + '$ included', grip: { al: 'Left end of A', ar: 'Right end of A', bl: 'Left end of B', br: 'Right end of B' },
        res: 'result', iou: 'IoU',
        and: 'Intersection: the points that lie in both A and B.',
        or: 'Union: the points that lie in at least one of the intervals.',
        minus: 'Difference: the points of A that are not in B.',
        back: 'Difference: the points of B that are not in A.',
        empty: 'The result is the empty set: there are no such points.',
        point: 'The result is a set of a single point: its length is zero, yet it is not empty.',
        two: 'The result consists of two separate pieces; a single interval cannot describe it.',
      },
      d: {
        kicker: 'Figure 4', title: 'Neighborhoods of two points', aria: 'Neighborhoods of the points a and b on the number line',
        eps: 'Radius $\\varepsilon$', dist: '$|a - b|$', half: '$|a - b|/2$', common: 'common points', none: 'none',
        ga: 'Point a', gb: 'Point b',
        ok: 'The neighborhoods do not meet: ε is at most half the distance between the points.',
        edge: 'The borderline case: ε equals half the distance. The intervals touch at a point that belongs to neither of them.',
        bad: (s) => 'There are common points ' + s + '. Decrease ε: since the points are different, a suitable radius exists.',
        same: 'The points coincide and the distance is zero: the neighborhoods meet for every ε.',
      },
    },
    uz: {
      p: {
        kicker: '1-rasm', title: 'Davr qayerdan paydo bo‘ladi', aria: 'Ustun shaklida bo‘lishdagi qoldiqlar',
        num: 'Surat $p$', den: 'Maxraj $q$', step: 'bo‘lish qadami', rem: 'qoldiq',
        frac: 'kasr', dec: 'yozuvi', diff: 'turli qoldiqlar', per: 'davr uzunligi',
        finite: (n) => n + '-qadamda qoldiq nol bo‘ldi: bo‘lish tugadi, yozuv chekli.',
        whole: 'Kasr — butun son: qoldiq darhol nol.',
        cyc: (r, i, j, per, q) => r + ' qoldig‘i ikki marta uchradi — ' + i + '- va ' + j + '-qadamlarda. Bundan keyin raqamlar ' + per + ' uzunlikdagi davr bilan takrorlanadi. ' + q + ' ga bo‘lganda nolmas qoldiqlar bor-yo‘g‘i ' + (q - 1) + ' ta, shuning uchun takror muqarrar.',
      },
      z: {
        kicker: '2-rasm', title: '√2 ustidagi lupa', aria: 'Ikkining ildizi yotgan kesmalar',
        n: 'Verguldan keyingi xonalar', lo: 'quyidan $a_n$', hi: 'yuqoridan $b_n$', len: 'kesma uzunligi', gap: '$2 - a_n^2$',
        note: (d, a) => '√2 nuqta firuza o‘ndan bir bo‘lakning qat’iy ichida yotadi: keyingi raqam — ' + d + '. a = ' + a + ' uchining kvadrati ikkidan kichik.',
        last: 'Kattalashtirishni davom ettirish mumkin: bo‘linma hech qachon √2 ga tushmaydi, raqamlar esa aylanib takrorlanmaydi.',
      },
      s: {
        kicker: '3-rasm', title: 'Ikki oraliq ustida amallar', aria: 'A va B oraliqlar hamda amal natijasi',
        op: 'Amal', ends: (n) => '$' + n + '$ ning uchlari kiradi', grip: { al: 'A ning chap uchi', ar: 'A ning o‘ng uchi', bl: 'B ning chap uchi', br: 'B ning o‘ng uchi' },
        res: 'natija', iou: 'IoU',
        and: 'Kesishma: ham A da, ham B da yotgan nuqtalar.',
        or: 'Birlashma: oraliqlarning kamida bittasida yotgan nuqtalar.',
        minus: 'Ayirma: A ning B da yo‘q nuqtalari.',
        back: 'Ayirma: B ning A da yo‘q nuqtalari.',
        empty: 'Natija — bo‘sh to‘plam: mos nuqtalar yo‘q.',
        point: 'Natija — bitta nuqtadan iborat to‘plam: uzunligi nol, lekin u bo‘sh emas.',
        two: 'Natija ikki alohida bo‘lakdan iborat, uni bitta oraliq bilan yozib bo‘lmaydi.',
      },
      d: {
        kicker: '4-rasm', title: 'Ikki nuqtaning atroflari', aria: 'Son o‘qida a va b nuqtalarning atroflari',
        eps: 'Radius $\\varepsilon$', dist: '$|a - b|$', half: '$|a - b|/2$', common: 'umumiy nuqtalar', none: 'yo‘q',
        ga: 'a nuqta', gb: 'b nuqta',
        ok: 'Atroflar kesishmaydi: ε nuqtalar orasidagi masofaning yarmidan oshmaydi.',
        edge: 'Chegaraviy hol: ε masofaning yarmiga teng. Intervallar hech biriga kirmaydigan nuqtada tutashadi.',
        bad: (s) => 'Umumiy nuqtalar bor: ' + s + '. ε ni kamaytiring — nuqtalar har xil ekan, mos radius topiladi.',
        same: 'Nuqtalar ustma-ust tushdi, masofa nol: atroflar istalgan ε da kesishadi.',
      },
    },
  });

  const F = MC.fig;
  const K = MC.lineKit;
  const COMMA = MC.lang === 'en' ? '.' : ',';
  const SUP = (n) => String(n).split('').map((c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c])).join('');
  /** Малое число для табло: 0,0004 или 3,8 · 10⁻⁵. */
  function small(v) {
    if (v >= 1e-3) return U.fmt(v, 4);
    const e = Math.floor(Math.log10(v) + 1e-9);
    const m = U.fmt(v / 10 ** e, 1);
    return (m === '1' ? '' : m + ' · ') + '10' + SUP(e);
  }
  const pieceText = (I) => (I.a === I.b ? '{' + U.fmt(I.a, 2) + '}' : (I.lc ? '[' : '(') + U.fmt(I.a, 2) + U.sep() + U.fmt(I.b, 2) + (I.rc ? ']' : ')'));
  const setText = (ps) => (ps.length ? ps.map(pieceText).join(' ∪ ') : '∅');

  /* ==================== рисунок 1: остатки и период ==================== */
  MC.widget('period', (el) => {
    const fig = F.shell(el, { kicker: T.p.kicker, title: T.p.title });
    const W = K.widthOf(fig.plot);
    const st = { p: 1, q: 7 };
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(Math.max(270, W * 0.46)), x: [0, 8], y: [0, 7], label: T.p.aria, margin: { l: 34, r: 14, t: 26, b: 48 } });
    const sp = F.slider({ label: T.p.num, min: 1, max: 28, step: 1, value: st.p, oninput: (v) => { st.p = v; draw(); } });
    const sq = F.slider({ label: T.p.den, min: 2, max: 29, step: 1, value: st.q, oninput: (v) => { st.q = v; draw(); } });
    fig.controls.append(sp.el, sq.el);
    const ro = F.readout(fig.readout, [
      { key: 'f', label: T.p.frac }, { key: 'd', label: T.p.dec }, { key: 'n', label: T.p.diff }, { key: 'per', label: T.p.per },
    ]);
    function draw() {
      const d = longDiv(st.p, st.q);
      // после первого повтора показываем ещё один оборот (сколько помещается)
      const rem = d.rem.slice();
      const digits = d.digits.slice();
      const end = d.per ? Math.min(d.pre + 2 * d.per, d.pre + d.per + (W < 480 ? 2 : 6)) : d.digits.length;
      for (let i = rem.length; d.per && i <= end; i++) {
        rem.push(rem[i - d.per]);
        digits.push(digits[i - 1 - d.per]);
      }
      const N = Math.max(4, rem.length - 1);
      p.clear();
      p.setDomain([-0.3, N + 0.3], [0, st.q]);
      const every = Math.ceil((N * 18) / (W - 60));
      const xt = Array.from({ length: N + 1 }, (_, i) => i).filter((i) => i % every === 0);
      p.axes({ xTicks: xt, yCount: 5, zero: true, grid: false });
      p.back.querySelectorAll('.axis').forEach((n) => n.remove());
      p.seg(p.xd[0], 0, p.xd[1], 0, 'axis', 'back');
      const cycle = (i) => d.per && i >= d.pre;
      p.path(rem.map((r, i) => [i, r]), 'curve faint');
      if (d.per) {
        const i = d.pre;
        const j = d.pre + d.per;
        p.path(rem.map((r, k) => (k >= i && k <= j ? [k, r] : null)), 'curve accent');
        p.seg(i, rem[i], j, rem[j], 'curve teal dash');
      }
      const small = N > 18;
      rem.forEach((r, i) => p.dot(i, r, d.per && (i === d.pre || i === d.pre + d.per) ? 'teal' : cycle(i) ? 'accent small' : 'small', small ? 3.2 : 4.5));
      // цифры под осью: i-я цифра получается на шаге i
      digits.forEach((c, i) => p.text(i + 0.5, 0, String(c), 'lbl' + (d.per && i >= d.pre ? ' accent' : ' ink'), { dy: 40, anchor: 'middle' }));
      p.text(p.xd[0], st.q, T.p.rem, 'tick-label', { dx: 2, dy: -10 });
      p.text(p.xd[1], st.q, T.p.step + ' →', 'tick-label', { dx: 0, dy: -10, anchor: 'end' });
      const text = decimalText(d, COMMA);
      ro.set('f', st.p + '/' + st.q);
      ro.set('d', text.length > 22 ? text.slice(0, 21) + '…' : text, 'accent');
      ro.set('n', String(new Set(d.rem).size));
      ro.set('per', d.per ? String(d.per) : '—');
      if (d.per) K.note(fig, T.p.cyc(d.rem[d.pre], d.pre, d.pre + d.per, d.per, st.q));
      else K.note(fig, d.digits.length ? T.p.finite(d.digits.length) : T.p.whole, 'ok');
    }
    draw();
  });

  /* ==================== рисунок 2: лупа над √2 ==================== */
  MC.widget('zoom-root', (el) => {
    const fig = F.shell(el, { kicker: T.z.kicker, title: T.z.title });
    const W = K.widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: 212, x: [0, 10], y: [0, 212], label: T.z.aria, margin: { l: 30, r: 30, t: 0, b: 0 } });
    const MAX = 9;
    let n = 1;
    const s = F.slider({ label: T.z.n, min: 0, max: MAX, step: 1, value: n, fmt: (v) => String(v), oninput: (v) => { n = v; draw(); } });
    fig.controls.append(s.el, F.button('play', '× 10', () => {
      n = n >= MAX ? 0 : n + 1;
      s.set(n);
      draw();
    }));
    const ro = F.readout(fig.readout, [
      { key: 'a', label: T.z.lo }, { key: 'b', label: T.z.hi }, { key: 'l', label: T.z.len }, { key: 'g', label: T.z.gap },
    ]);
    function draw() {
      const A = rootDigits(n);
      const next = Number(rootDigits(n + 1) - 10n * A);
      // доля отрезка [a; b], на которой стоит √2 — по двенадцати следующим цифрам
      const frac = (N, k) => Number(rootDigits(k + 12) - N * 10n ** 12n) / 1e12;
      const t = 10 * frac(A, n);
      const y1 = 166;
      const y2 = 46;
      p.clear();
      p.back.replaceChildren();
      const ticks = (from, k, every) => Array.from({ length: 11 }, (_, i) => ({ x: i, anchor: n > 4 ? (i === 0 ? 'start' : i === 10 ? 'end' : 'middle') : 'middle', dx: n > 4 ? (i === 0 ? -26 : 26) : 0, text: i % every === 0 ? decString(from * 10n + BigInt(i), k, COMMA) : '' }));
      // верхняя прямая: отрезок [a_n; b_n], нижняя — его десятая часть, увеличенная в 10 раз
      const wide = W >= 560;
      K.line(p, y1, ticks(A, n + 1, 10));
      const B = 10n * A + BigInt(next);
      K.line(p, y2, ticks(B, n + 2, 10));
      if (wide && n < 6) p.back.appendChild(MC.svg('text', { class: 'tick-label', x: p.sx(5), y: p.sy(y1) + 20, 'text-anchor': 'middle' }, decString(A * 10n + 5n, n + 1, COMMA)));
      p.polygon([[next, y1], [next + 1, y1], [10, y2], [0, y2]], 'area teal');
      p.seg(next, y1, next + 1, y1, 'curve thick teal');
      p.seg(0, y2, 10, y2, 'curve thick teal');
      const t2 = 10 * frac(B, n + 1);
      p.seg(t, y1 - 12, t, y1 + 16, 'curve accent');
      p.seg(t2, y2 - 12, t2, y2 + 16, 'curve accent');
      p.text(t, y1 + 16, '√2', 'lbl accent', { dy: -7, anchor: 'middle' });
      p.text(t2, y2 + 16, '√2', 'lbl accent', { dy: -7, anchor: 'middle' });
      p.text((next + 5.5) / 2, (y1 + y2) / 2, '× 10', 'lbl teal', { anchor: 'middle', dy: 4 });
      const a = decString(A, n, COMMA);
      ro.set('a', a, 'accent');
      ro.set('b', decString(A + 1n, n, COMMA));
      ro.set('l', n ? '10' + SUP(-n) : '1');
      const gap = Number(2n * 10n ** BigInt(2 * n) - A * A) / 10 ** (2 * n);
      ro.set('g', small(gap));
      K.note(fig, n >= MAX ? T.z.last : T.z.note(next, a), n >= MAX ? 'ok' : '');
    }
    draw();
  });

  /* ==================== рисунок 3: операции над промежутками ==================== */
  MC.widget('set-ops', (el) => {
    const fig = F.shell(el, { kicker: T.s.kicker, title: T.s.title });
    const W = K.widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: 220, x: [0, 9], y: [0, 220], label: T.s.aria, margin: { l: 34, r: 16, t: 0, b: 0 } });
    const st = { A: { a: 1, b: 5, lc: true, rc: true }, B: { a: 4, b: 7, lc: false, rc: false }, op: 'and' };
    const Y = { A: 186, B: 126, R: 44 };
    K.line(p, Y.R, Array.from({ length: 10 }, (_, i) => i));
    const opSeg = F.seg([{ value: 'and', label: '$A \\cap B$' }, { value: 'or', label: '$A \\cup B$' }, { value: 'minus', label: '$A \\setminus B$' }, { value: 'back', label: '$B \\setminus A$' }], st.op, (v) => { st.op = v; draw(); }, T.s.op);
    const ends = (k) => F.check(T.s.ends(k), st[k].lc, (on) => { st[k].lc = st[k].rc = on; draw(); });
    fig.controls.append(opSeg.el, ends('A').el, ends('B').el);
    const ro = F.readout(fig.readout, [
      { key: 'A', label: '$A$' }, { key: 'B', label: '$B$' }, { key: 'r', label: T.s.res }, { key: 'i', label: T.s.iou },
    ]);
    const snap = (x) => Math.round(U.clamp(x, 0, 9) * 2) / 2;
    const grips = {};
    const make = (k, end) => {
      const cls = k === 'A' ? 'accent' : 'warm';
      const key = k.toLowerCase() + (end === 'a' ? 'l' : 'r');
      grips[key] = K.grip(p, {
        x: st[k][end], y: Y[k], cls, line: true, step: 0.5, label: T.s.grip[key], text: () => U.fmt(st[k][end], 1),
        onmove(pt) {
          const x = snap(pt.x);
          st[k][end] = end === 'a' ? Math.min(x, st[k].b - 0.5) : Math.max(x, st[k].a + 0.5);
          draw();
        },
      });
    };
    make('A', 'a'); make('A', 'b'); make('B', 'a'); make('B', 'b');
    const mark = (x, y, on, cls) => p.dot(x, y, cls + (on ? '' : ' hollow'), 5);
    function draw() {
      p.clear();
      const R = combine(st.A, st.B, st.op);
      for (const I of R) {
        if (I.a < I.b) p.polygon([[I.a, Y.R], [I.b, Y.R], [I.b, Y.A], [I.a, Y.A]], 'area teal');
        p.seg(I.a, Y.R, I.b, Y.R, 'curve thick teal');
      }
      for (const [k, cls] of [['A', 'accent'], ['B', 'warm']]) {
        const I = st[k];
        p.seg(I.a, Y[k], I.b, Y[k], 'curve thick ' + cls);
        p.seg(I.a, Y[k], I.a, Y.R, 'guide');
        p.seg(I.b, Y[k], I.b, Y.R, 'guide');
        p.text(0, Y[k], k, 'lbl ' + cls, { dx: -24, dy: 5 });
        const g = [grips[k.toLowerCase() + 'l'], grips[k.toLowerCase() + 'r']];
        g[0].place(I.a, Y[k]);
        g[1].place(I.b, Y[k]);
        g.forEach((h) => h.el.querySelector('.dot').setAttribute('class', 'dot ' + (I.lc ? cls : 'hollow')));
      }
      for (const I of R) {
        mark(I.a, Y.R, I.lc, 'teal');
        if (I.b !== I.a) mark(I.b, Y.R, I.rc, 'teal');
      }
      ro.set('A', pieceText(st.A), 'accent');
      ro.set('B', pieceText(st.B), 'warm');
      ro.set('r', setText(R));
      ro.set('i', U.fmt(iou(st.A, st.B), 3));
      const pt = R.length === 1 && R[0].a === R[0].b;
      K.note(fig, T.s[st.op] + ' ' + (!R.length ? T.s.empty : pt ? T.s.point : R.length > 1 ? T.s.two : ''));
    }
    draw();
  });

  /* ==================== рисунок 4: окрестности двух точек ==================== */
  MC.widget('separate', (el) => {
    const fig = F.shell(el, { kicker: T.d.kicker, title: T.d.title });
    const W = K.widthOf(fig.plot);
    const p = new MC.Plot(fig.plot, { width: W, height: 150, x: [-1, 5], y: [0, 150], label: T.d.aria, margin: { l: 16, r: 16, t: 0, b: 0 } });
    const st = { a: 1, b: 3, e: 1.3 };
    const y = 56;
    K.line(p, y, [-1, 0, 1, 2, 3, 4, 5]);
    const s = F.slider({ label: T.d.eps, min: 0.05, max: 2, step: 0.05, value: st.e, oninput: (v) => { st.e = v; draw(); } });
    fig.controls.append(s.el);
    const ro = F.readout(fig.readout, [
      { key: 'd', label: T.d.dist }, { key: 'h', label: T.d.half }, { key: 'e', label: '$\\varepsilon$' }, { key: 'c', label: T.d.common },
    ]);
    const grips = {};
    for (const k of ['a', 'b']) {
      grips[k] = K.grip(p, {
        x: st[k], y, cls: k === 'a' ? 'accent' : 'warm', line: true, step: 0.1, label: T.d['g' + k], text: () => U.fmt(st[k], 1),
        onmove(pt) {
          st[k] = Math.round(U.clamp(pt.x, -1, 5) * 10) / 10;
          draw();
        },
      });
    }
    function draw() {
      p.clear();
      const e = st.e;
      const half = 34;
      for (const [k, cls, up] of [['a', 'accent', 1], ['b', 'warm', 0]]) {
        const x = st[k];
        const top = y + half + up * 14;
        p.polygon([[x - e, y], [x + e, y], [x + e, y + half], [x - e, y + half]], 'area' + (k === 'b' ? ' warm' : ''));
        p.seg(x - e, y, x - e, y + half, 'curve thin ' + cls);
        p.seg(x + e, y, x + e, y + half, 'curve thin ' + cls);
        p.dot(x - e, y, 'hollow', 4);
        p.dot(x + e, y, 'hollow', 4);
        p.seg(x, y, x, top + 4, 'guide');
        p.text(U.clamp(x, -0.55, 4.55), top + 4, 'Uε(' + k + ')', 'lbl ' + cls, { dy: -6, anchor: 'middle' });
        const apart = Math.abs(st.a - st.b) < 0.4 ? ((k === 'a') === (st.a <= st.b) ? -9 : 9) : 0; // подписи не сливаются
        p.text(x, y, k, 'lbl ' + cls, { dx: apart, dy: 40, anchor: 'middle' });
        grips[k].place(x, y);
      }
      const d = Math.abs(st.a - st.b);
      const lo = Math.max(st.a, st.b) - e;
      const hi = Math.min(st.a, st.b) + e;
      const gap = d - 2 * e;
      const meet = gap < -1e-9;
      if (meet) p.seg(lo, y, hi, y, 'curve thick teal');
      ro.set('d', U.fmt(d, 2));
      ro.set('h', U.fmt(d / 2, 2));
      ro.set('e', U.fmt(e, 2), 'accent');
      const seg = '(' + U.fmt(lo, 2) + U.sep() + U.fmt(hi, 2) + ')';
      ro.set('c', meet ? seg : T.d.none);
      if (d < 1e-9) K.note(fig, T.d.same);
      else if (meet) K.note(fig, T.d.bad(seg));
      else K.note(fig, Math.abs(gap) < 1e-9 ? T.d.edge : T.d.ok, 'ok');
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
