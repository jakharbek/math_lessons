/* Урок 3.4 «Определитель и обратная матрица»: ориентированная площадь (signed-area), туда и обратно (undo),
 * две прямые (two-lines), метод Гаусса — Жордана в прямых (gauss-lines).
 * Чистая математика — MC.detLesson; её проверяет tests/js/lessons_matrices.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;

  /* ------------------------------------- математика ------------------------------------- */
  // матрица 2×2 — [a, b, c, d] по строкам
  const det = (m) => m[0] * m[3] - m[1] * m[2];
  const inv = (m) => {
    const D = det(m);
    return Math.abs(D) < 1e-12 ? null : [m[3] / D, -m[1] / D, -m[2] / D, m[0] / D];
  };
  const mul = (m, v) => [m[0] * v[0] + m[1] * v[1], m[2] * v[0] + m[3] * v[1]];
  const MATS = {
    ex: [4, 1, 2, 3],
    rot: [0, -1, 1, 0],
    shear: [1, 1, 0, 1],
    near: [2, 1, 1, 0.6],
    sing: [2, 1, 1, 0.5],
  };
  const NOISE = [0, 0.1];
  /** Точка буквы на пути: t ∈ [0; 1] — x → Ax + e, t ∈ [1; 2] — Ax + e → A⁻¹(Ax + e). */
  function along(m, x, t, e) {
    const y = mul(m, x);
    const im = [y[0] + e[0], y[1] + e[1]];
    if (t <= 1) return [U.lerp(x[0], im[0], t), U.lerp(x[1], im[1], t)];
    const back = mul(inv(m), im);
    return [U.lerp(im[0], back[0], t - 1), U.lerp(im[1], back[1], t - 1)];
  }
  /** Система 4x + y = 6, 2x + d·y = b: {det, kind: one | none | many, x, y}. */
  function lines(d, b) {
    const D = 4 * d - 2;
    if (Math.abs(D) < 1e-9) return { det: 0, kind: Math.abs(b - 3) < 1e-9 ? 'many' : 'none' };
    return { det: D, kind: 'one', x: (6 * d - b) / D, y: (4 * b - 12) / D };
  }
  /** Расширенная матрица после «шага» s ∈ [0; 4]: R2 − ½R1; R2 : 2,5; R1 − R2; R1 : 4. */
  function gauss(s) {
    const r1 = [4, 1, 6];
    const r2 = [2, 3, 8];
    const k = (i) => U.clamp(s - i, 0, 1);
    for (let j = 0; j < 3; j++) r2[j] -= 0.5 * k(0) * r1[j];
    const c2 = U.lerp(1, 1 / 2.5, k(1));
    for (let j = 0; j < 3; j++) r2[j] *= c2;
    for (let j = 0; j < 3; j++) r1[j] -= k(2) * r2[j];
    const c1 = U.lerp(1, 1 / 4, k(3));
    for (let j = 0; j < 3; j++) r1[j] *= c1;
    return [r1, r2];
  }
  MC.detLesson = { det, inv, mul, MATS, NOISE, along, lines, gauss };
  if (!MC.widget || !MC.Plot) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      s: {
        kicker: 'Рисунок 1', title: 'Площадь со знаком', aria: 'Параллелограмм на двух векторах',
        angle: 'поворот от $\\mathbf{p}$ к $\\mathbf{q}$', len: 'основание × высота', reset: 'Вернуть пример',
        pos: (s) => 'Поворот от p к q против часовой стрелки: площадь ' + s + ' берётся со знаком «плюс».',
        neg: (s) => 'Поворот от p к q по часовой стрелке: площадь ' + s + ' берётся со знаком «минус».',
        zero: 'Векторы на одной прямой: параллелограмм сложился, определитель равен нулю.',
        shear: (k, d) => ' Прибавили ' + k + '·p ко второму столбцу: определитель по-прежнему ' + d + '.',
      },
      u: {
        kicker: 'Рисунок 2', title: 'Туда и обратно', aria: 'Буква F до преобразования, после него и после обратного', mat: 'Матрица',
        names: { ex: 'Пример', rot: 'Поворот 90°', shear: 'Сдвиг', near: 'Почти вырожденная', sing: 'Вырожденная' },
        t: 'ход', go: 'Пройти путь', noise: 'ошибка 0,1 в образе', back: 'отклонение после возврата',
        none: 'обратной нет',
        start: 'Исходное положение. Двигайте «ход» или нажмите «Пройти путь».',
        there: 'Первая половина пути: действует A.',
        image: 'Буква стоит в образе: A подействовала целиком.',
        backing: 'Вторая половина пути: действует обратная матрица.',
        home: 'Обратная матрица вернула каждую точку на своё место.',
        homeErr: (r) => 'Образ был сдвинут на 0,1, а после возврата буква промахнулась на ' + r + '.',
        stuck: 'Точки P и Q пришли в одно место, буква сложилась в отрезок. Обратного хода нет: по образу не узнать, откуда пришла точка.',
      },
      l: {
        kicker: 'Рисунок 3', title: 'Две прямые — система двух уравнений', aria: 'Прямые двух уравнений и их пересечение',
        sol: 'решение', main: 'Пример', par: 'Параллельны', same: 'Совпадают',
        one: (p) => 'Прямые пересекаются в одной точке ' + p + ': решение единственное.',
        far: (p) => 'Определитель близок к нулю: прямые почти параллельны, и решение ' + p + ' резко меняется от малого сдвига ползунков.',
        none: 'Определитель равен нулю, прямые параллельны и не имеют общих точек: решений нет.',
        many: 'Второе уравнение — половина первого: прямые совпали, решение — любая точка прямой.',
        noneS: 'нет', manyS: 'бесконечно много', out: ' Точка пересечения — за краем рисунка.',
      },
      g: {
        kicker: 'Рисунок 4', title: 'Что метод Гаусса делает с прямыми', aria: 'Прямые системы на каждом шаге метода Гаусса',
        step: 'шаг', next: 'Следующий шаг', prev: 'Назад', again: 'Сначала', point: 'общая точка', m: 'расширенная матрица',
        ops: [
          'Исходная система. Обе прямые наклонены, ответ по уравнениям не виден.',
          'R₂ − ½R₁: из второго уравнения исчез x, оранжевая прямая стала горизонтальной. Синяя на месте.',
          'R₂ : 2,5. Прямая не сдвинулась — изменилась только запись: теперь видно y = 2.',
          'R₁ − R₂: из первого уравнения исчез y, синяя прямая стала вертикальной.',
          'R₁ : 4. Запись читается как ответ: x = 1, y = 2.',
        ],
        mid: ['Прибавляем к второй строке первую, умноженную на −½: прямая поворачивается вокруг общей точки.', 'Делим вторую строку на 2,5: числа меняются, прямая стоит.', 'Вычитаем из первой строки вторую: прямая поворачивается вокруг общей точки.', 'Делим первую строку на 4: числа меняются, прямая стоит.'],
      },
    },
    en: {
      s: {
        kicker: 'Figure 1', title: 'Area with a sign', aria: 'The parallelogram on two vectors',
        angle: 'turn from $\\mathbf{p}$ to $\\mathbf{q}$', len: 'base × height', reset: 'Reset the example',
        pos: (s) => 'The turn from p to q is counterclockwise: the area ' + s + ' is taken with a plus sign.',
        neg: (s) => 'The turn from p to q is clockwise: the area ' + s + ' is taken with a minus sign.',
        zero: 'The vectors lie on one line: the parallelogram has collapsed and the determinant is zero.',
        shear: (k, d) => ' We added ' + k + '·p to the second column: the determinant is still ' + d + '.',
      },
      u: {
        kicker: 'Figure 2', title: 'There and back', aria: 'The letter F before the transformation, after it and after the inverse', mat: 'Matrix',
        names: { ex: 'Example', rot: 'Rotation 90°', shear: 'Shear', near: 'Nearly singular', sing: 'Singular' },
        t: 'progress', go: 'Play the trip', noise: 'error 0.1 in the image', back: 'miss after the return',
        none: 'no inverse',
        start: 'The starting position. Move “progress” or press “Play the trip”.',
        there: 'The first half of the trip: A is acting.',
        image: 'The letter is in its image: A has acted in full.',
        backing: 'The second half of the trip: the inverse matrix is acting.',
        home: 'The inverse matrix has returned every point to its place.',
        homeErr: (r) => 'The image was shifted by 0.1, and after the return the letter misses its place by ' + r + '.',
        stuck: 'The points P and Q came to the same place and the letter collapsed into a segment. There is no way back: the image does not tell where a point came from.',
      },
      l: {
        kicker: 'Figure 3', title: 'Two lines — a system of two equations', aria: 'The lines of two equations and their intersection',
        sol: 'solution', main: 'Example', par: 'Parallel', same: 'Coincide',
        one: (p) => 'The lines meet at one point ' + p + ': the solution is unique.',
        far: (p) => 'The determinant is close to zero: the lines are almost parallel, and the solution ' + p + ' changes sharply when a slider moves a little.',
        none: 'The determinant is zero, the lines are parallel and have no common points: there are no solutions.',
        many: 'The second equation is half of the first: the lines coincide, and every point of the line is a solution.',
        noneS: 'none', manyS: 'infinitely many', out: ' The intersection point is off the figure.',
      },
      g: {
        kicker: 'Figure 4', title: 'What Gaussian elimination does to the lines', aria: 'The lines of the system at each step of Gaussian elimination',
        step: 'step', next: 'Next step', prev: 'Back', again: 'Start over', point: 'common point', m: 'augmented matrix',
        ops: [
          'The original system. Both lines are slanted, and the equations do not show the answer.',
          'R₂ − ½R₁: x has disappeared from the second equation, and the orange line is horizontal. The blue one has not moved.',
          'R₂ : 2.5. The line has not moved, only its record has changed: now we see y = 2.',
          'R₁ − R₂: y has disappeared from the first equation, and the blue line is vertical.',
          'R₁ : 4. The record reads as the answer: x = 1, y = 2.',
        ],
        mid: ['Adding the first row times −½ to the second: the line turns around the common point.', 'Dividing the second row by 2.5: the numbers change, the line stays.', 'Subtracting the second row from the first: the line turns around the common point.', 'Dividing the first row by 4: the numbers change, the line stays.'],
      },
    },
    uz: {
      s: {
        kicker: '1-rasm', title: 'Ishorali yuz', aria: 'Ikki vektorga qurilgan parallelogramm',
        angle: '$\\mathbf{p}$ dan $\\mathbf{q}$ ga burilish', len: 'asos × balandlik', reset: 'Misolga qaytish',
        pos: (s) => 'p dan q ga burilish soat miliga teskari: ' + s + ' yuz «plyus» ishora bilan olinadi.',
        neg: (s) => 'p dan q ga burilish soat mili bo‘ylab: ' + s + ' yuz «minus» ishora bilan olinadi.',
        zero: 'Vektorlar bitta to‘g‘ri chiziqda: parallelogramm yassilandi, determinant nolga teng.',
        shear: (k, d) => ' Ikkinchi ustunga ' + k + '·p qo‘shdik: determinant avvalgidek ' + d + '.',
      },
      u: {
        kicker: '2-rasm', title: 'Borish va qaytish', aria: 'F harfi almashtirishdan oldin, undan keyin va teskarisidan keyin', mat: 'Matritsa',
        names: { ex: 'Misol', rot: 'Burish 90°', shear: 'Siljish', near: 'Deyarli aynigan', sing: 'Aynigan' },
        t: 'yo‘l', go: 'Yo‘lni bosib o‘tish', noise: 'obrazda 0,1 xato', back: 'qaytgandan keyingi og‘ish',
        none: 'teskarisi yo‘q',
        start: 'Boshlang‘ich holat. «Yo‘l» slayderini suring yoki «Yo‘lni bosib o‘tish» ni bosing.',
        there: 'Yo‘lning birinchi yarmi: A ta’sir qilmoqda.',
        image: 'Harf obrazda turibdi: A to‘liq ta’sir qildi.',
        backing: 'Yo‘lning ikkinchi yarmi: teskari matritsa ta’sir qilmoqda.',
        home: 'Teskari matritsa har bir nuqtani joyiga qaytardi.',
        homeErr: (r) => 'Obraz 0,1 ga siljitilgan edi, qaytgandan keyin esa harf joyidan ' + r + ' ga adashdi.',
        stuck: 'P va Q nuqtalar bir joyga keldi, harf kesmaga yassilandi. Orqaga yo‘l yo‘q: obrazga qarab nuqta qayerdan kelganini bilib bo‘lmaydi.',
      },
      l: {
        kicker: '3-rasm', title: 'Ikki to‘g‘ri chiziq — ikki tenglamali sistema', aria: 'Ikki tenglamaning to‘g‘ri chiziqlari va ularning kesishishi',
        sol: 'yechim', main: 'Misol', par: 'Parallel', same: 'Ustma-ust',
        one: (p) => 'To‘g‘ri chiziqlar bitta ' + p + ' nuqtada kesishadi: yechim yagona.',
        far: (p) => 'Determinant nolga yaqin: to‘g‘ri chiziqlar deyarli parallel, ' + p + ' yechim esa slayder ozgina surilsa ham keskin o‘zgaradi.',
        none: 'Determinant nolga teng, to‘g‘ri chiziqlar parallel va umumiy nuqtasi yo‘q: yechim yo‘q.',
        many: 'Ikkinchi tenglama — birinchisining yarmi: to‘g‘ri chiziqlar ustma-ust tushdi, chiziqning istalgan nuqtasi yechim.',
        noneS: 'yo‘q', manyS: 'cheksiz ko‘p', out: ' Kesishish nuqtasi rasm chetidan tashqarida.',
      },
      g: {
        kicker: '4-rasm', title: 'Gauss usuli to‘g‘ri chiziqlarni nima qiladi', aria: 'Gauss usulining har bir qadamida sistemaning to‘g‘ri chiziqlari',
        step: 'qadam', next: 'Keyingi qadam', prev: 'Orqaga', again: 'Boshidan', point: 'umumiy nuqta', m: 'kengaytirilgan matritsa',
        ops: [
          'Boshlang‘ich sistema. Ikkala to‘g‘ri chiziq qiya, javob tenglamalardan ko‘rinmaydi.',
          'R₂ − ½R₁: ikkinchi tenglamadan x yo‘qoldi, to‘q sariq to‘g‘ri chiziq gorizontal bo‘ldi. Ko‘k chiziq joyida.',
          'R₂ : 2,5. To‘g‘ri chiziq siljimadi, faqat yozuvi o‘zgardi: endi y = 2 ko‘rinib turibdi.',
          'R₁ − R₂: birinchi tenglamadan y yo‘qoldi, ko‘k to‘g‘ri chiziq vertikal bo‘ldi.',
          'R₁ : 4. Yozuv javobning o‘zi: x = 1, y = 2.',
        ],
        mid: ['Ikkinchi satrga −½ ga ko‘paytirilgan birinchisini qo‘shamiz: chiziq umumiy nuqta atrofida buriladi.', 'Ikkinchi satrni 2,5 ga bo‘lamiz: sonlar o‘zgaradi, chiziq joyida.', 'Birinchi satrdan ikkinchisini ayiramiz: chiziq umumiy nuqta atrofida buriladi.', 'Birinchi satrni 4 ga bo‘lamiz: sonlar o‘zgaradi, chiziq joyida.'],
      },
    },
  });

  const F = MC.fig;
  const H = MC.h;
  const fmt = (v, d = 2) => U.fmt(v, d);
  const widthOf = (fig) => U.clamp(Math.round(fig.plot.clientWidth || 720), 320, 720);
  const still = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  /** Перетаскиваемая точка, которую можно двигать и стрелками. */
  function handle(p, get, set, cls, label) {
    const h = p.handle(...get(), (q) => set([q.x, q.y]), cls);
    h.el.setAttribute('aria-label', label);
    h.el.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!d) return;
      e.preventDefault();
      const s = e.shiftKey ? 0.5 : 0.1;
      const v = get();
      set([v[0] + d[0] * s, v[1] + d[1] * s]);
    });
    return h;
  }
  /** Плавное изменение числа: run(от, до, мс, кадр). */
  function tween() {
    let raf = 0;
    return (a, b, ms, frame) => {
      cancelAnimationFrame(raf);
      if (still()) return frame(b);
      const t0 = performance.now();
      const step = (now) => {
        const k = U.clamp((now - t0) / ms, 0, 1);
        frame(U.lerp(a, b, k < 0.5 ? 2 * k * k : 1 - Math.pow(2 - 2 * k, 2) / 2));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
  }
  /** Подпись у конца стрелки — по ту сторону, куда она смотрит. */
  function tip(p, v, s, cls) {
    const n = Math.hypot(v[0], v[1]) || 1;
    const inside = v[0] > p.xd[0] && v[0] < p.xd[1] && v[1] > p.yd[0] && v[1] < p.yd[1];
    if (inside) p.text(v[0], v[1], s, 'lbl ' + cls, { dx: (21 * v[0]) / n, dy: (-21 * v[1]) / n + 5, anchor: 'middle' });
  }

  /* ==================== рисунок 1: ориентированная площадь ==================== */
  MC.widget('signed-area', (el) => {
    const fig = F.shell(el, { kicker: T.s.kicker, title: T.s.title });
    const W = widthOf(fig);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.95 : 0.6)), x: [-4, 8], y: [-3.4, 5.4], equal: true, label: T.s.aria, margin: { l: 28, r: 12, t: 12, b: 26 } });
    p.axes({ xLabel: 'x', yLabel: 'y' });
    const st = { p: [4, 2], q: [1, 3], k: 0 };
    const fit = (v) => [Math.round(U.clamp(v[0], p.xd[0] + 0.4, p.xd[1] - 0.4) * 10) / 10, Math.round(U.clamp(v[1], p.yd[0] + 0.4, p.yd[1] - 0.4) * 10) / 10];
    const k = F.slider({ label: '$k$', min: -1, max: 1, step: 0.05, value: 0, oninput: (v) => {
      st.k = v;
      draw();
    } });
    const reset = F.button('reset', T.s.reset, () => {
      st.p = [4, 2];
      st.q = [1, 3];
      k.set((st.k = 0));
      draw();
    });
    fig.controls.append(k.el, reset);
    const ro = F.readout(fig.readout, [
      { key: 'd', label: '$\\det(\\mathbf{p},\\, \\mathbf{q} + k\\mathbf{p})$' },
      { key: 'l', label: T.s.len },
      { key: 'a', label: T.s.angle },
    ]);
    const hq = handle(p, () => st.q, (v) => {
      st.q = fit(v);
      draw();
    }, 'warm', 'q');
    const hp = handle(p, () => st.p, (v) => {
      st.p = fit(v);
      draw();
    }, 'accent', 'p');
    function draw() {
      const [a, b] = [st.p, st.q];
      const q = [b[0] + st.k * a[0], b[1] + st.k * a[1]];
      const D = a[0] * b[1] - a[1] * b[0];
      p.clear('main');
      p.front.replaceChildren();
      const on = Math.abs(st.k) > 1e-9;
      if (on) {
        p.polygon([[0, 0], a, [a[0] + b[0], a[1] + b[1]], b], 'poly faint');
        p.seg(b[0] - 9 * a[0], b[1] - 9 * a[1], b[0] + 9 * a[0], b[1] + 9 * a[1], 'guide');
      }
      p.polygon([[0, 0], a, [a[0] + q[0], a[1] + q[1]], q], D < 0 ? 'area warm' : 'area');
      p.polygon([[0, 0], a, [a[0] + q[0], a[1] + q[1]], q], 'poly faint');
      p.arrow(0, 0, a[0], a[1], 'accent', 'main');
      p.arrow(0, 0, q[0], q[1], 'warm', 'main');
      const La = Math.hypot(...a);
      const h = La > 0 ? Math.abs(D) / La : 0;
      // дуга поворота от p к q
      if (Math.abs(D) > 0.02) {
        const t0 = Math.atan2(a[1], a[0]);
        let dt = Math.atan2(q[1], q[0]) - t0;
        if (dt > Math.PI) dt -= 2 * Math.PI;
        if (dt < -Math.PI) dt += 2 * Math.PI;
        p.path(Array.from({ length: 41 }, (_, i) => [0.8 * Math.cos(t0 + (dt * i) / 40), 0.8 * Math.sin(t0 + (dt * i) / 40)]), 'curve thin');
      }
      p.front.append(hq.el, hp.el);
      hp.place(...a);
      hq.place(...b);
      tip(p, a, 'p', 'accent');
      if (on) tip(p, q, 'q + kp', 'warm');
      else tip(p, b, 'q', 'warm');
      let ang = (Math.atan2(q[1], q[0]) - Math.atan2(a[1], a[0])) * (180 / Math.PI);
      if (ang > 180) ang -= 360;
      if (ang <= -180) ang += 360;
      ro.set('d', fmt(D), Math.abs(D) < 0.005 ? '' : D > 0 ? 'accent' : 'warm');
      ro.set('l', fmt(La) + ' × ' + fmt(h));
      ro.set('a', La && Math.hypot(...q) ? fmt(ang, 0) + '°' : '—');
      const zero = Math.abs(D) < 0.005;
      setNote(fig, (zero ? T.s.zero : D > 0 ? T.s.pos(fmt(D)) : T.s.neg(fmt(-D))) + (on ? T.s.shear(fmt(st.k), fmt(D)) : ''), zero ? 'warn' : '');
    }
    draw();
  });

  /* ==================== рисунок 2: туда и обратно ==================== */
  const LETTER = [[0.15, 0], [0.15, 0.8], [0.65, 0.8], [0.65, 0.62], [0.33, 0.62], [0.33, 0.48], [0.55, 0.48], [0.55, 0.3], [0.33, 0.3], [0.33, 0]];
  // для вырожденной матрицы (2 1; 1 0,5): разность P − Q = (−0,5; 1) переходит в ноль
  const PQ = [[0.15, 0.8], [0.4, 0.3]];
  MC.detLesson.PQ = PQ;
  MC.widget('undo', (el) => {
    const fig = F.shell(el, { kicker: T.u.kicker, title: T.u.title });
    const W = widthOf(fig);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.95 : 0.62)), x: [-1.4, 4], y: [-0.8, 4], equal: true, label: T.u.aria, margin: { l: 28, r: 12, t: 12, b: 26 } });
    p.axes({ xLabel: 'x', yLabel: 'y' });
    const st = { key: 'ex', t: 1, err: false };
    const run = tween();
    const top = () => (inv(MATS[st.key]) ? 2 : 1);
    const pick = F.seg(Object.keys(MATS).map((k) => ({ value: k, label: T.u.names[k] })), st.key, (k) => {
      st.key = k;
      setT(Math.min(st.t, top()));
    }, T.u.mat);
    const s = F.slider({ label: T.u.t, min: 0, max: 2, step: 0.01, value: st.t, fmt: (v) => fmt(v), oninput: (v) => {
      run(0, 0, 0, () => {});
      setT(Math.min(v, top()));
    } });
    const go = F.button('play', T.u.go, () => run(0, top(), 1700 * top(), setT));
    const c = F.check(T.u.noise, false, (on) => {
      st.err = on;
      draw();
    });
    const formula = H('div', { class: 'p3-formula' });
    fig.controls.append(pick.el, formula, s.el, H('div', { class: 'row' }, go, c.el));
    const ro = F.readout(fig.readout, [
      { key: 'd', label: '$\\det A$' },
      { key: 'i', label: '$\\det A^{-1}$' },
      { key: 'r', label: T.u.back },
    ]);
    function setT(t) {
      st.t = t;
      s.set(t);
      draw();
    }
    const cell = (v) => fmt(v).replace(',', '{,}').replace('−', '-');
    const tex = (m) => '\\begin{pmatrix} ' + cell(m[0]) + ' & ' + cell(m[1]) + ' \\\\ ' + cell(m[2]) + ' & ' + cell(m[3]) + ' \\end{pmatrix}';
    let shown = '';
    function draw() {
      const m = MATS[st.key];
      const im = inv(m);
      const e = st.err ? NOISE : [0, 0];
      if (shown !== st.key) {
        shown = st.key;
        formula.replaceChildren(F.rich('$A = ' + tex(m) + (im ? ',\\quad A^{-1} = ' + tex(im) : '') + '$'));
      }
      const at = (x, t) => along(m, x, t, e);
      p.clear();
      p.polygon(LETTER, 'poly faint');
      // промежуточный образ остаётся бледным контуром на обратном пути
      if (st.t > 1) p.polygon(LETTER.map((x) => at(x, 1)), 'poly faint');
      const back = st.t > 1;
      p.polygon(LETTER.map((x) => at(x, st.t)), back ? 'area teal' : 'poly');
      if (back) {
        const pts = LETTER.map((x) => at(x, st.t));
        p.path(pts.concat([pts[0]]), 'curve teal thin');
      }
      const ends = PQ.map((x) => at(x, st.t));
      ends.forEach((v, i) => {
        p.dot(v[0], v[1], i ? 'warm' : 'accent', 5);
      });
      const met = Math.hypot(ends[0][0] - ends[1][0], ends[0][1] - ends[1][1]) < 0.05;
      if (met) p.text(ends[0][0], ends[0][1], 'P = Q', 'lbl ink', { dx: 9, dy: 18 });
      else ends.forEach((v, i) => p.text(v[0], v[1], i ? 'Q' : 'P', 'lbl ' + (i ? 'warm' : 'accent'), i ? { dx: 9, dy: 14 } : { dx: -9, dy: -7, anchor: 'end' }));
      const miss = im ? Math.hypot(...mul(im, e)) : 0;
      ro.set('d', fmt(det(m)), im ? '' : 'warm');
      ro.set('i', im ? fmt(1 / det(m)) : T.u.none, im ? '' : 'warm');
      ro.set('r', im ? fmt(miss, 3) : '—', miss > 0.3 ? 'warm' : '');
      const t = st.t;
      if (!im && t > 0.995) setNote(fig, T.u.stuck, 'warn');
      else if (t < 0.005) setNote(fig, T.u.start);
      else if (t < 0.995) setNote(fig, T.u.there);
      else if (t <= 1.005) setNote(fig, T.u.image);
      else if (t < 1.995) setNote(fig, T.u.backing);
      else if (st.err) setNote(fig, T.u.homeErr(fmt(miss, 3)), miss > 0.3 ? 'warn' : '');
      else setNote(fig, T.u.home, 'ok');
    }
    draw();
  });

  /** Оси, у которых «y» стоит слева: справа вверху проходит синяя прямая. */
  function axes(p) {
    p.axes({ xLabel: 'x' });
    p.text(0, p.yd[1], 'y', 'lbl', { dx: -8, dy: 14, anchor: 'end', layer: 'back' });
  }

  /* прямая a·x + b·y = c через весь рисунок */
  function line(p, [a, b, c], cls) {
    if (Math.abs(b) > Math.abs(a)) {
      const y = (x) => (c - a * x) / b;
      p.seg(p.xd[0], y(p.xd[0]), p.xd[1], y(p.xd[1]), cls);
    } else {
      const x = (y) => (c - b * y) / a;
      p.seg(x(p.yd[0]), p.yd[0], x(p.yd[1]), p.yd[1], cls);
    }
  }

  /* ==================== рисунок 3: две прямые ==================== */
  MC.widget('two-lines', (el) => {
    const fig = F.shell(el, { kicker: T.l.kicker, title: T.l.title });
    const W = widthOf(fig);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.86 : 0.56)), x: [-3.5, 6], y: [-2, 6], equal: true, label: T.l.aria, margin: { l: 28, r: 12, t: 12, b: 26 } });
    axes(p);
    const st = { d: 3, b: 8 };
    const sd = F.slider({ label: '$d$', min: -1, max: 4, step: 0.05, value: 3, oninput: (v) => {
      st.d = Math.round(v * 100) / 100;
      draw();
    } });
    const sb = F.slider({ label: '$b_2$', min: 0, max: 10, step: 0.1, value: 8, oninput: (v) => {
      st.b = Math.round(v * 100) / 100;
      draw();
    } });
    const to = (d, b) => () => {
      st.d = d;
      st.b = b;
      sd.set(d);
      sb.set(b);
      draw();
    };
    fig.controls.append(sd.el, sb.el, H('div', { class: 'row' }, F.button('reset', T.l.main, to(3, 8)), F.button(null, T.l.par, to(0.5, 8)), F.button(null, T.l.same, to(0.5, 3))));
    const ro = F.readout(fig.readout, [
      { key: 'd', label: '$\\det A = 4d - 2$' },
      { key: 's', label: T.l.sol },
    ]);
    function draw() {
      const r = lines(st.d, st.b);
      p.clear();
      line(p, [4, 1, 6], r.kind === 'many' ? 'curve accent thick' : 'curve accent');
      line(p, [2, st.d, st.b], r.kind === 'many' ? 'curve warm dash' : 'curve warm');
      ro.set('d', fmt(4 * st.d - 2), r.kind === 'one' ? '' : 'warm');
      if (r.kind !== 'one') {
        ro.set('s', r.kind === 'none' ? T.l.noneS : T.l.manyS, 'warm');
        return setNote(fig, T.l[r.kind], 'warn');
      }
      const s = U.pt(r.x, r.y, 2);
      ro.set('s', s);
      const seen = r.x > p.xd[0] && r.x < p.xd[1] && r.y > p.yd[0] && r.y < p.yd[1];
      if (seen) {
        p.seg(r.x, 0, r.x, r.y, 'guide');
        p.seg(0, r.y, r.x, r.y, 'guide');
        p.dot(r.x, r.y, '', 6);
        p.text(r.x, r.y, s, 'lbl ink', r.x > 3 ? { dx: -10, dy: -12, anchor: 'end' } : { dx: 11, dy: -9 });
      }
      const off = seen ? '' : T.l.out;
      if (Math.abs(r.det) < 1.01) setNote(fig, T.l.far(s) + off, 'warn');
      else setNote(fig, T.l.one(s) + off);
    }
    draw();
  });

  /* ==================== рисунок 4: метод Гаусса — Жордана в прямых ==================== */
  MC.widget('gauss-lines', (el) => {
    const fig = F.shell(el, { kicker: T.g.kicker, title: T.g.title });
    const W = widthOf(fig);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.86 : 0.56)), x: [-3, 5], y: [-1, 5], equal: true, label: T.g.aria, margin: { l: 28, r: 12, t: 12, b: 26 } });
    axes(p);
    let s = 0;
    const run = tween();
    const sl = F.slider({ label: T.g.step, min: 0, max: 4, step: 0.02, value: 0, fmt: (v) => fmt(v), oninput: (v) => {
      run(0, 0, 0, () => {});
      s = v;
      draw();
    } });
    const set = (v) => {
      s = v;
      sl.set(v);
      draw();
    };
    const goto = (v) => run(s, v, 900, set);
    const prev = F.button(null, T.g.prev, () => goto(Math.max(0, Math.ceil(s - 1e-6) - 1)));
    const next = F.button(null, T.g.next, () => (s >= 4 - 1e-6 ? goto(0) : goto(Math.min(4, Math.floor(s + 1e-6) + 1))));
    const m = H('div', { class: 'p3-formula' });
    fig.controls.append(m, sl.el, H('div', { class: 'row' }, prev, next));
    const ro = F.readout(fig.readout, [
      { key: 'e1', label: '$R_1$' },
      { key: 'e2', label: '$R_2$' },
      { key: 'p', label: T.g.point },
    ]);
    const cell = (v) => fmt(v).replace(',', '{,}').replace('−', '-');
    const eqn = ([a, b, c]) => {
      const t = [];
      const add = (k, v) => {
        if (Math.abs(k) < 0.005) return;
        const n = Math.abs(Math.abs(k) - 1) < 0.005 ? '' : fmt(Math.abs(k));
        t.push((t.length ? (k < 0 ? ' − ' : ' + ') : k < 0 ? '−' : '') + n + v);
      };
      add(a, 'x');
      add(b, 'y');
      return t.join('') + ' = ' + fmt(c);
    };
    let last = '';
    function draw() {
      const [r1, r2] = gauss(s);
      p.clear();
      line(p, r1, 'curve accent');
      line(p, r2, 'curve warm');
      p.dot(1, 2, '', 6);
      p.text(1, 2, U.pt(1, 2), 'lbl ink', { dx: 11, dy: -10 });
      ro.set('e1', eqn(r1), 'accent');
      ro.set('e2', eqn(r2), 'warm');
      ro.set('p', U.pt(1, 2));
      const tex = '$\\left(\\begin{array}{rr|r} ' + r1.map(cell).join(' & ') + ' \\\\ ' + r2.map(cell).join(' & ') + ' \\end{array}\\right)$';
      if (tex !== last) m.replaceChildren(F.rich((last = tex)));
      const i = Math.round(s);
      const at = Math.abs(s - i) < 0.005;
      next.lastChild.textContent = s >= 4 - 1e-6 ? T.g.again : T.g.next;
      prev.disabled = s < 1e-6;
      setNote(fig, at ? T.g.ops[i] : T.g.mid[Math.floor(s)], at && i === 4 ? 'ok' : '');
    }
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
