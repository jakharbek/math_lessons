/* Урок 3.5 «Собственные векторы»: поиск собственных направлений (eigen-find), степенной метод (power),
 * квадратичная форма и главные оси (quad-form), главные компоненты (pca).
 * Чистая математика — MC.eigenLesson; её проверяет tests/js/lessons_matrices.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;
  const DEG = Math.PI / 180;

  /* ------------------------------------- математика ------------------------------------- */
  // матрица 2×2 — [a, b, c, d] по строкам
  const mul = (m, v) => [m[0] * v[0] + m[1] * v[1], m[2] * v[0] + m[3] * v[1]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const unit = (v) => {
    const n = Math.hypot(v[0], v[1]);
    return [v[0] / n, v[1] / n];
  };
  const at = (deg) => [Math.cos(deg * DEG), Math.sin(deg * DEG)];
  /**
   * Собственные значения (по убыванию) и единичные векторы: {vals, vecs}.
   * vals = [] — действительных нет; vecs = null — собственный любой ненулевой вектор; один вектор — матрица не диагонализируема.
   */
  function eig(m) {
    const [a, b, c, d] = m;
    const D = (a - d) * (a - d) + 4 * b * c;
    if (D < -1e-12) return { vals: [], vecs: [] };
    const r = Math.sqrt(Math.max(D, 0));
    const vals = [(a + d + r) / 2, (a + d - r) / 2];
    if (Math.abs(b) + Math.abs(c) < 1e-12 && r < 1e-9) return { vals: [a], vecs: null };
    const vec = (l) => {
      const v = Math.hypot(a - l, b) >= Math.hypot(c, d - l) ? [-b, a - l] : [d - l, -c];
      const u = unit(v);
      return u[0] < -1e-12 || (Math.abs(u[0]) < 1e-12 && u[1] < 0) ? [-u[0], -u[1]] : u;
    };
    if (r < 1e-9) return { vals: [vals[0]], vecs: [vec(vals[0])] };
    return { vals, vecs: vals.map(vec) };
  }
  const FIND = {
    ex: [4, 1, 2, 3],
    sym: [5, 2, 2, 2],
    rot: [Math.cos(30 * DEG), -Math.sin(30 * DEG), Math.sin(30 * DEG), Math.cos(30 * DEG)],
    shear: [1, 1, 0, 1],
  };
  const POWER = { ex: [4, 1, 2, 3], near: [4.5, 0.5, 0.5, 4.5], neg: [1, 4, 4, 1] };
  /** x₀, x₁, …, x_k степенного метода (единичной длины). */
  function power(m, x0, k) {
    const out = [unit(x0)];
    for (let i = 0; i < k; i++) out.push(unit(mul(m, out[i])));
    return out;
  }
  const rayleigh = (m, x) => dot(x, mul(m, x)) / dot(x, x);
  /** Угол между прямыми векторов, в градусах. */
  const lineAngle = (a, b) => Math.atan2(Math.abs(a[0] * b[1] - a[1] * b[0]), Math.abs(dot(a, b))) / DEG;
  /** Если угол deg ближе tol градусов к собственной прямой, вернуть её точное направление. */
  function snap(m, deg, tol) {
    const v = at(deg);
    for (const e of eig(m).vecs || []) if (lineAngle(v, e) < tol) return dot(v, e) < 0 ? [-e[0], -e[1]] : e;
    return v;
  }
  /** Вид формы ax² + 2bxy + cy² по собственным значениям. */
  function formKind(vals) {
    const [p, q] = vals.length === 1 ? [vals[0], vals[0]] : vals;
    const z = (v) => Math.abs(v) < 1e-9;
    if (z(p) && z(q)) return 'zero';
    if (z(p)) return 'ridge';
    if (z(q)) return 'trough';
    return q > 0 ? 'bowl' : p < 0 ? 'dome' : 'saddle';
  }
  /** Точки линии уровня qf = c в полярных координатах; null — разрыв. */
  function level(a, b, c, lev, R, n) {
    return Array.from({ length: n + 1 }, (_, i) => {
      const u = at((360 * i) / n);
      const q = a * u[0] * u[0] + 2 * b * u[0] * u[1] + c * u[1] * u[1];
      const r = q * lev > 0 ? Math.sqrt(lev / q) : Infinity;
      return r < R ? [r * u[0], r * u[1]] : null;
    });
  }
  function center(P) {
    const m = [0, 1].map((j) => P.reduce((s, p) => s + p[j], 0) / P.length);
    return P.map((p) => [p[0] - m[0], p[1] - m[1]]);
  }
  /** Ковариационная матрица центрированных точек, делитель — число точек. */
  const cov = (Z) => {
    const s = (i, j) => Z.reduce((t, p) => t + p[i] * p[j], 0) / Z.length;
    return [s(0, 0), s(0, 1), s(0, 1), s(1, 1)];
  };
  const variance = (Z, u) => Z.reduce((s, p) => s + dot(p, u) * dot(p, u), 0) / Z.length;
  const POINTS = [[2, 2], [4, 4], [6, 6], [8, 4]];
  /** Облако из n точек: нормальный разброс 1,9 и 0,7 вдоль осей, повёрнутых на 145° (генератор Mulberry32). */
  function cloud(n) {
    let s = 11;
    const rnd = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const g = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
    const [e, f] = [at(145), at(55)];
    return Array.from({ length: n }, () => {
      const [p, q] = [U.clamp(1.9 * g(), -4, 4), 0.7 * g()];
      return [p * e[0] + q * f[0], p * e[1] + q * f[1]];
    });
  }
  MC.eigenLesson = { mul, eig, FIND, POWER, power, rayleigh, lineAngle, snap, formKind, level, center, cov, variance, POINTS, cloud, at };
  if (!MC.widget || !MC.Plot) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      e: {
        kicker: 'Рисунок 1', title: 'Найдите направление, которое не поворачивается', aria: 'Вектор v на единичной окружности и его образ Av', mat: 'Матрица',
        names: { ex: 'Пример', sym: 'Симметричная', rot: 'Поворот 30°', shear: 'Сдвиг' },
        angle: 'угол', lines: 'показать собственные прямые', turn: 'поворот от $\\mathbf{v}$ к $A\\mathbf{v}$', len: '$|A\\mathbf{v}|$ при $|\\mathbf{v}| = 1$',
        hit: (l) => 'Стрелки на одной прямой: v — собственный вектор, λ = ' + l + '.',
        miss: (t, s) => 'Матрица повернула v на ' + t + (s > 0 ? ' против часовой стрелки' : ' по часовой стрелке') + ': это не собственный вектор.',
        never: 'Поворот сдвигает с места каждую прямую: собственных векторов на плоскости нет, сколько ни ищите.',
      },
      p: {
        kicker: 'Рисунок 2', title: 'Степенной метод', aria: 'Последовательные векторы степенного метода на единичной окружности', mat: 'Матрица',
        names: { ex: 'Пример', near: 'Близкие λ', neg: 'Отрицательное λ₂' },
        start: 'старт', step: 'Шаг', again: 'Сначала', k: 'шаг $k$', err: 'угол до главной прямой', ray: 'оценка $\\lambda$',
        s0: 'Начальный вектор. Нажмите «Шаг».',
        go: (r) => 'За этот шаг угол до главной прямой уменьшился в ' + r + ' раза.',
        done: 'Вектор лёг на главную собственную прямую.',
        stuck: 'Старт стоит на второй собственной прямой: главной части у него нет, и вектор с этой прямой не сходит.',
        max: ' Дальше шагать незачем.',
      },
      q: {
        kicker: 'Рисунок 3', title: 'Квадратичная форма и её главные оси', aria: 'Линии уровня квадратичной формы и собственные прямые',
        turn: 'Повернуть оси', back: 'Вернуть оси', reset: 'Пример', kind: 'вид',
        kinds: { bowl: 'чаша', dome: 'перевёрнутая чаша', saddle: 'седло', trough: 'жёлоб', ridge: 'гребень', zero: 'ноль' },
        say: {
          bowl: (k) => 'Оба собственных значения положительны: линии уровня — эллипсы. Отношение λ₁/λ₂ = ' + k + '.',
          dome: () => 'Оба собственных значения отрицательны: форма всюду, кроме нуля, меньше нуля.',
          saddle: () => 'Знаки собственных значений разные: вдоль одной прямой форма растёт, вдоль другой убывает.',
          trough: () => 'Одно собственное значение равно нулю: вдоль его прямой форма не меняется, это дно жёлоба.',
          ridge: () => 'Одно собственное значение равно нулю, другое отрицательно: вдоль одной прямой тянется вершина гребня.',
          zero: () => 'Все коэффициенты нулевые: форма всюду равна нулю.',
        },
        turned: ' Оси повёрнуты: смешанного слагаемого нет.',
      },
      c: {
        kicker: 'Рисунок 4', title: 'Направление с наибольшей дисперсией', aria: 'Точки, прямая и проекции точек на неё', aria2: 'Дисперсия проекций в зависимости от угла прямой', data: 'Данные',
        names: { four: '4 точки примера', cloud: 'Облако' },
        angle: 'угол', best: 'К первой компоненте', v: 'дисперсия $\\mathbf{u}^\\top C\\mathbf{u}$', share: 'доля разброса', vy: 'дисперсия', deg: 'угол',
        max: (l) => 'Первая главная компонента: дисперсия проекций наибольшая, λ₁ = ' + l + '.',
        min: (l) => 'Вторая компонента, перпендикулярная первой: дисперсия наименьшая, λ₂ = ' + l + '.',
        mid: (v, l) => 'Проекции разбросаны с дисперсией ' + v + ', а наибольшая возможная — ' + l + '.',
      },
    },
    en: {
      e: {
        kicker: 'Figure 1', title: 'Find a direction that does not turn', aria: 'The vector v on the unit circle and its image Av', mat: 'Matrix',
        names: { ex: 'Example', sym: 'Symmetric', rot: 'Rotation 30°', shear: 'Shear' },
        angle: 'angle', lines: 'show the eigenlines', turn: 'turn from $\\mathbf{v}$ to $A\\mathbf{v}$', len: '$|A\\mathbf{v}|$ for $|\\mathbf{v}| = 1$',
        hit: (l) => 'The arrows lie on one line: v is an eigenvector, λ = ' + l + '.',
        miss: (t, s) => 'The matrix turned v by ' + t + (s > 0 ? ' counterclockwise' : ' clockwise') + ': this is not an eigenvector.',
        never: 'A rotation moves every line: there are no eigenvectors in the plane, however long you look.',
      },
      p: {
        kicker: 'Figure 2', title: 'The power method', aria: 'Successive vectors of the power method on the unit circle', mat: 'Matrix',
        names: { ex: 'Example', near: 'Close λ', neg: 'Negative λ₂' },
        start: 'start', step: 'Step', again: 'Start over', k: 'step $k$', err: 'angle to the dominant line', ray: 'estimate of $\\lambda$',
        s0: 'The initial vector. Press “Step”.',
        go: (r) => 'In this step the angle to the dominant line decreased by a factor of ' + r + '.',
        done: 'The vector has settled on the dominant eigenline.',
        stuck: 'The start is on the second eigenline: it has no dominant part, and the vector never leaves this line.',
        max: ' There is no need to go further.',
      },
      q: {
        kicker: 'Figure 3', title: 'A quadratic form and its principal axes', aria: 'Level curves of a quadratic form and its eigenlines',
        turn: 'Rotate the axes', back: 'Restore the axes', reset: 'Example', kind: 'shape',
        kinds: { bowl: 'bowl', dome: 'upside-down bowl', saddle: 'saddle', trough: 'trough', ridge: 'ridge', zero: 'zero' },
        say: {
          bowl: (k) => 'Both eigenvalues are positive: the level curves are ellipses. The ratio λ₁/λ₂ = ' + k + '.',
          dome: () => 'Both eigenvalues are negative: the form is below zero everywhere except the origin.',
          saddle: () => 'The eigenvalues have different signs: the form grows along one line and decreases along the other.',
          trough: () => 'One eigenvalue is zero: along its line the form does not change, this is the bottom of a trough.',
          ridge: () => 'One eigenvalue is zero and the other is negative: the top of a ridge runs along one line.',
          zero: () => 'All coefficients are zero: the form is zero everywhere.',
        },
        turned: ' The axes are rotated: there is no mixed term.',
      },
      c: {
        kicker: 'Figure 4', title: 'The direction of largest variance', aria: 'The points, a line and the projections of the points onto it', aria2: 'The variance of the projections as a function of the angle of the line', data: 'Data',
        names: { four: '4 points of the example', cloud: 'Cloud' },
        angle: 'angle', best: 'To the first component', v: 'variance $\\mathbf{u}^\\top C\\mathbf{u}$', share: 'share of the spread', vy: 'variance', deg: 'angle',
        max: (l) => 'The first principal component: the variance of the projections is largest, λ₁ = ' + l + '.',
        min: (l) => 'The second component, perpendicular to the first: the variance is smallest, λ₂ = ' + l + '.',
        mid: (v, l) => 'The variance of the projections is ' + v + ', while the largest possible is ' + l + '.',
      },
    },
    uz: {
      e: {
        kicker: '1-rasm', title: 'Burilmaydigan yo‘nalishni toping', aria: 'Birlik aylanadagi v vektor va uning obrazi Av', mat: 'Matritsa',
        names: { ex: 'Misol', sym: 'Simmetrik', rot: 'Burish 30°', shear: 'Siljish' },
        angle: 'burchak', lines: 'xos to‘g‘ri chiziqlarni ko‘rsatish', turn: '$\\mathbf{v}$ dan $A\\mathbf{v}$ ga burilish', len: '$|\\mathbf{v}| = 1$ da $|A\\mathbf{v}|$',
        hit: (l) => 'Strelkalar bitta to‘g‘ri chiziqda: v — xos vektor, λ = ' + l + '.',
        miss: (t, s) => 'Matritsa v ni ' + (s > 0 ? 'soat miliga teskari ' : 'soat mili bo‘ylab ') + t + ' ga burdi: bu xos vektor emas.',
        never: 'Burish har bir to‘g‘ri chiziqni joyidan siljitadi: qancha izlamang, tekislikda xos vektor yo‘q.',
      },
      p: {
        kicker: '2-rasm', title: 'Darajali usul', aria: 'Darajali usulning birlik aylanadagi ketma-ket vektorlari', mat: 'Matritsa',
        names: { ex: 'Misol', near: 'Yaqin λ', neg: 'Manfiy λ₂' },
        start: 'start', step: 'Qadam', again: 'Boshidan', k: '$k$ qadam', err: 'bosh chiziqqacha burchak', ray: '$\\lambda$ bahosi',
        s0: 'Boshlang‘ich vektor. «Qadam» ni bosing.',
        go: (r) => 'Bu qadamda bosh to‘g‘ri chiziqqacha burchak ' + r + ' marta kamaydi.',
        done: 'Vektor bosh xos to‘g‘ri chiziqqa yotdi.',
        stuck: 'Start ikkinchi xos to‘g‘ri chiziqda turibdi: unda bosh qism yo‘q, va vektor bu chiziqdan chiqmaydi.',
        max: ' Davom ettirishga hojat yo‘q.',
      },
      q: {
        kicker: '3-rasm', title: 'Kvadratik forma va uning bosh o‘qlari', aria: 'Kvadratik formaning sath chiziqlari va xos to‘g‘ri chiziqlari',
        turn: 'O‘qlarni burish', back: 'O‘qlarni qaytarish', reset: 'Misol', kind: 'turi',
        kinds: { bowl: 'kosa', dome: 'to‘ntarilgan kosa', saddle: 'egar', trough: 'tarnov', ridge: 'qirra', zero: 'nol' },
        say: {
          bowl: (k) => 'Ikkala xos qiymat ham musbat: sath chiziqlari — ellipslar. Nisbat λ₁/λ₂ = ' + k + '.',
          dome: () => 'Ikkala xos qiymat ham manfiy: forma noldan boshqa hamma joyda noldan kichik.',
          saddle: () => 'Xos qiymatlarning ishorasi har xil: forma bir chiziq bo‘ylab o‘sadi, ikkinchisi bo‘ylab kamayadi.',
          trough: () => 'Bitta xos qiymat nolga teng: uning chizig‘i bo‘ylab forma o‘zgarmaydi, bu tarnovning tubi.',
          ridge: () => 'Bitta xos qiymat nol, ikkinchisi manfiy: bir chiziq bo‘ylab qirraning uchi cho‘zilgan.',
          zero: () => 'Barcha koeffitsiyentlar nol: forma hamma joyda nolga teng.',
        },
        turned: ' O‘qlar burildi: aralash qo‘shiluvchi yo‘q.',
      },
      c: {
        kicker: '4-rasm', title: 'Dispersiyasi eng katta yo‘nalish', aria: 'Nuqtalar, to‘g‘ri chiziq va nuqtalarning unga proyeksiyalari', aria2: 'Proyeksiyalar dispersiyasining to‘g‘ri chiziq burchagiga bog‘liqligi', data: 'Ma’lumotlar',
        names: { four: 'Misoldagi 4 nuqta', cloud: 'Bulut' },
        angle: 'burchak', best: 'Birinchi komponentaga', v: 'dispersiya $\\mathbf{u}^\\top C\\mathbf{u}$', share: 'tarqoqlik ulushi', vy: 'dispersiya', deg: 'burchak',
        max: (l) => 'Birinchi bosh komponenta: proyeksiyalar dispersiyasi eng katta, λ₁ = ' + l + '.',
        min: (l) => 'Birinchisiga perpendikulyar ikkinchi komponenta: dispersiya eng kichik, λ₂ = ' + l + '.',
        mid: (v, l) => 'Proyeksiyalar dispersiyasi ' + v + ', mumkin bo‘lgan eng kattasi esa ' + l + '.',
      },
    },
  });

  const F = MC.fig;
  const H = MC.h;
  const fmt = (v, d = 2) => U.fmt(v, d);
  const texNum = (v) => fmt(v).replace(',', '{,}').replace('−', '-');
  const texMat = (m) => '\\begin{pmatrix} ' + texNum(m[0]) + ' & ' + texNum(m[1]) + ' \\\\ ' + texNum(m[2]) + ' & ' + texNum(m[3]) + ' \\end{pmatrix}';
  const widthOf = (fig) => U.clamp(Math.round(fig.plot.clientWidth || 720), 320, 720);
  const still = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const MARGIN = { l: 28, r: 12, t: 12, b: 26 };
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  /** Точка на окружности: тянуть мышью или поворачивать стрелками. */
  function dial(p, get, set, label) {
    const h = p.handle(1, 0, (q) => set(Math.atan2(q.y, q.x) / DEG), 'accent');
    h.el.setAttribute('aria-label', label);
    h.el.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      set(get() + d * (e.shiftKey ? 10 : 1));
    });
    return h;
  }
  /** Плавное изменение числа: run(от, до, мс, кадр). */
  function tween() {
    let raf = 0;
    return (a, b, ms, frame) => {
      cancelAnimationFrame(raf);
      if (still() || !ms) return frame(b);
      const t0 = performance.now();
      const step = (now) => {
        const k = U.clamp((now - t0) / ms, 0, 1);
        frame(U.lerp(a, b, k < 0.5 ? 2 * k * k : 1 - Math.pow(2 - 2 * k, 2) / 2));
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
  }
  const RAD = (p) => 2 * Math.max(p.xd[1] - p.xd[0], p.yd[1] - p.yd[0]);
  const ray = (p, v, cls) => {
    const R = RAD(p);
    p.seg(-R * v[0], -R * v[1], R * v[0], R * v[1], cls);
  };
  const CIRCLE = Array.from({ length: 181 }, (_, i) => at(2 * i));
  /** Угол в [0; 360). */
  const norm360 = (d) => ((Math.round(d) % 360) + 360) % 360;
  /** Подпись у конца стрелки: по направлению, а при почти одинаковых стрелках — сбоку. */
  function tip(p, v, s, cls, side) {
    const n = Math.hypot(v[0], v[1]) || 1;
    const [ux, uy] = [v[0] / n, v[1] / n];
    const [dx, dy] = side ? [18 * uy * side, 18 * ux * side] : [17 * ux, -17 * uy];
    p.text(v[0], v[1], s, 'lbl ' + cls, { dx, dy: dy + 5, anchor: 'middle' });
  }

  /* ==================== рисунок 1: поиск собственных направлений ==================== */
  MC.widget('eigen-find', (el) => {
    const fig = F.shell(el, { kicker: T.e.kicker, title: T.e.title });
    const W = widthOf(fig);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 1 : 0.66)), x: [-3, 3], y: [-3, 3], equal: true, label: T.e.aria, margin: MARGIN });
    const st = { key: 'ex', deg: 10, on: false };
    const SPAN = { ex: 5, sym: 6.3, rot: 1.6, shear: 2.1 };
    const pick = F.seg(Object.keys(FIND).map((k) => ({ value: k, label: T.e.names[k] })), st.key, (k) => {
      st.key = k;
      frame();
      draw();
    }, T.e.mat);
    const s = F.slider({ label: T.e.angle, min: 0, max: 360, step: 1, value: st.deg, fmt: (v) => fmt(v, 0) + '°', oninput: (v) => {
      st.deg = v;
      draw();
    } });
    const c = F.check(T.e.lines, false, (on) => {
      st.on = on;
      draw();
    });
    const formula = H('div', { class: 'p3-formula' });
    fig.controls.append(pick.el, formula, s.el, c.el);
    const ro = F.readout(fig.readout, [
      { key: 't', label: T.e.turn },
      { key: 'l', label: T.e.len },
      { key: 'e', label: '$\\lambda$' },
    ]);
    const h = dial(p, () => st.deg, (d) => {
      st.deg = norm360(d);
      s.set(st.deg);
      draw();
    }, 'v');
    function frame() {
      const r = SPAN[st.key];
      p.setDomain([-r, r], [-r, r]);
      p.axes({ xLabel: 'x', yLabel: 'y' });
      formula.replaceChildren(F.rich('$A = ' + (st.key === 'rot' ? '\\begin{pmatrix} \\cos 30^\\circ & -\\sin 30^\\circ \\\\ \\sin 30^\\circ & \\cos 30^\\circ \\end{pmatrix}' : texMat(FIND[st.key])) + '$'));
    }
    function draw() {
      const m = FIND[st.key];
      const E = eig(m);
      const v = snap(m, st.deg, 0.8);
      const w = mul(m, v);
      const turn = Math.atan2(v[0] * w[1] - v[1] * w[0], dot(v, w)) / DEG;
      const hit = lineAngle(v, w) < 1e-6;
      p.clear();
      if (st.on) E.vecs.forEach((e) => ray(p, e, 'curve teal thin dash'));
      p.path(CIRCLE, 'guide');
      p.path(CIRCLE.map((u) => mul(m, u)), 'curve faint');
      if (hit) ray(p, v, 'curve teal');
      p.arrow(0, 0, w[0], w[1], 'warm', 'main');
      p.arrow(0, 0, v[0], v[1], 'accent', 'main');
      p.front.append(h.el);
      h.place(...v);
      const near = Math.hypot(p.sx(v[0]) - p.sx(w[0]), p.sy(v[1]) - p.sy(w[1])) < 34;
      if (Math.hypot(v[0] - w[0], v[1] - w[1]) < 1e-6) tip(p, v, 'v = Av', 'accent', 1.6);
      else {
        tip(p, v, 'v', 'accent', hit || turn > 0 ? 1 : -1);
        tip(p, w, 'Av', 'warm', hit ? (near ? -1.3 : 1) : near ? (turn > 0 ? -1.3 : 1.3) : 0);
      }
      const lam = dot(v, w);
      ro.set('t', hit ? (lam < 0 ? '180°' : '0°') : fmt(turn, 0) + '°', hit ? 'accent' : '');
      ro.set('l', fmt(Math.hypot(...w)));
      ro.set('e', hit ? fmt(lam) : '—', hit ? 'accent' : '');
      if (hit) setNote(fig, T.e.hit(fmt(lam)), 'ok');
      else if (!E.vals.length) setNote(fig, T.e.never);
      else setNote(fig, T.e.miss(fmt(Math.abs(turn), Math.abs(turn) < 1 ? 1 : 0) + '°', turn));
    }
    frame();
    draw();
  });

  /* ==================== рисунок 2: степенной метод ==================== */
  MC.widget('power', (el) => {
    const fig = F.shell(el, { kicker: T.p.kicker, title: T.p.title });
    const W = widthOf(fig);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.95 : 0.6)), x: [-1.25, 1.25], y: [-1.25, 1.25], equal: true, label: T.p.aria, margin: MARGIN });
    p.axes({ xLabel: 'x', yLabel: 'y' });
    const st = { key: 'ex', deg: 0, k: 0 };
    const MAX = 20;
    const run = tween();
    const pick = F.seg(Object.keys(POWER).map((k) => ({ value: k, label: T.p.names[k] })), st.key, (k) => {
      st.key = k;
      restart();
    }, T.p.mat);
    const formula = H('div', { class: 'p3-formula' });
    const s = F.slider({ label: T.p.start, min: -90, max: 90, step: 1, value: 0, fmt: (v) => fmt(v, 0) + '°', oninput: (v) => {
      st.deg = v;
      restart();
    } });
    const step = F.button('step', T.p.step, () => {
      if (st.k >= MAX) return;
      st.k++;
      run(st.k - 1, st.k, 450, draw);
    });
    const again = F.button('reset', T.p.again, restart);
    fig.controls.append(pick.el, formula, s.el, H('div', { class: 'row' }, step, again));
    const ro = F.readout(fig.readout, [
      { key: 'k', label: T.p.k },
      { key: 'e', label: T.p.err },
      { key: 'l', label: T.p.ray },
    ]);
    function restart() {
      st.k = 0;
      run(0, 0, 0, draw);
    }
    let shown = '';
    function draw(t) {
      const m = POWER[st.key];
      const E = eig(m);
      if (shown !== st.key) {
        shown = st.key;
        formula.replaceChildren(F.rich('$A = ' + texMat(m) + ',\\quad \\lambda_1 = ' + texNum(E.vals[0]) + ',\\;\\; \\lambda_2 = ' + texNum(E.vals[1]) + '$'));
      }
      const X = power(m, snap(m, st.deg, 0.6), MAX);
      p.clear();
      p.path(CIRCLE, 'curve faint');
      ray(p, E.vecs[1], 'guide');
      ray(p, E.vecs[0], 'curve teal thin dash');
      const i = Math.floor(t + 1e-9);
      for (let j = Math.max(0, i - 5); j < i; j++) p.arrow(0, 0, X[j][0], X[j][1], 'faint', 'main');
      // промежуточный кадр: по дуге от x_i к x_{i+1}
      const f = t - i;
      const x = f > 1e-6 ? unit([U.lerp(X[i][0], X[i + 1][0], f), U.lerp(X[i][1], X[i + 1][1], f)]) : X[i];
      if (i > 0) p.dot(X[0][0], X[0][1], 'hollow', 4);
      p.arrow(0, 0, x[0], x[1], 'accent', 'main');
      const k = st.k;
      p.text(x[0], x[1], 'x' + String(Math.round(t)).replace(/\d/g, (c) => '₀₁₂₃₄₅₆₇₈₉'[c]), 'lbl accent', { dx: 17 * x[0], dy: -17 * x[1] + 5, anchor: 'middle' });
      const err = (j) => lineAngle(X[j], E.vecs[0]);
      const stuck = err(0) > 89.999 || lineAngle(X[0], E.vecs[1]) < 1e-9;
      ro.set('k', String(k));
      ro.set('e', fmt(err(k), err(k) < 1 ? 3 : 1) + '°', err(k) < 0.05 ? 'accent' : '');
      ro.set('l', fmt(rayleigh(m, X[k]), 3), err(k) < 0.05 ? 'accent' : '');
      step.disabled = k >= MAX;
      if (stuck) setNote(fig, T.p.stuck, 'warn');
      else if (err(k) < 0.05) setNote(fig, T.p.done + (k >= MAX ? T.p.max : ''), 'ok');
      else if (!k) setNote(fig, T.p.s0);
      else setNote(fig, T.p.go(fmt(err(k - 1) / err(k))));
    }
    draw(0);
  });

  /* ==================== рисунок 3: квадратичная форма ==================== */
  MC.widget('quad-form', (el) => {
    const fig = F.shell(el, { kicker: T.q.kicker, title: T.q.title });
    const W = widthOf(fig);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.95 : 0.6)), x: [-3, 3], y: [-3, 3], equal: true, label: T.q.aria, margin: MARGIN });
    const st = { a: 5, b: 2, c: 2, t: 0, on: false };
    const run = tween();
    const mk = (key, min, max) => F.slider({ label: '$' + key + '$', min, max, step: 0.5, value: st[key], oninput: (v) => {
      st[key] = v;
      draw();
    } });
    const S = { a: mk('a', -3, 6), b: mk('b', -4, 4), c: mk('c', -3, 6) };
    const label = H('span', {}, T.q.turn);
    const turn = F.button(null, label, () => {
      st.on = !st.on;
      label.textContent = st.on ? T.q.back : T.q.turn;
      run(st.t, st.on ? 1 : 0, 900, (t) => {
        st.t = t;
        draw();
      });
    });
    const reset = F.button('reset', T.q.reset, () => {
      Object.assign(st, { a: 5, b: 2, c: 2 });
      Object.keys(S).forEach((k) => S[k].set(st[k]));
      draw();
    });
    const formula = H('div', { class: 'p3-formula' });
    fig.controls.append(formula, S.a.el, S.b.el, S.c.el, H('div', { class: 'row' }, turn, reset));
    const ro = F.readout(fig.readout, [
      { key: 'p', label: '$\\lambda_1$' },
      { key: 'q', label: '$\\lambda_2$' },
      { key: 'k', label: T.q.kind },
    ]);
    const sum = (list) => {
      const s = list.filter(([v]) => Math.abs(v) > 1e-9).map(([v, x], i) => (v < 0 ? (i ? ' - ' : '-') : i ? ' + ' : '') + (Math.abs(Math.abs(v) - 1) < 1e-9 ? '' : texNum(Math.abs(v))) + x).join('');
      return s || '0';
    };
    function draw() {
      const { a, b, c } = st;
      const E = eig([a, b, b, c]);
      const [l1, l2] = E.vals.length === 1 ? [E.vals[0], E.vals[0]] : E.vals;
      const e1 = E.vecs ? E.vecs[0] : [1, 0];
      const phi = Math.atan2(e1[1], e1[0]) * st.t;
      const R = ([x, y]) => [x * Math.cos(phi) + y * Math.sin(phi), y * Math.cos(phi) - x * Math.sin(phi)];
      p.axes({ labels: st.t < 0.01 || st.t > 0.99 });
      const full = st.t > 0.99;
      p.text(p.xd[1], 0, full ? 'y₁' : 'x', 'lbl', { dx: -4, dy: -8, anchor: 'end', layer: 'back' });
      p.text(0, p.yd[1], full ? 'y₂' : 'y', 'lbl', { dx: 8, dy: 14, layer: 'back' });
      p.clear();
      const far = RAD(p);
      for (const v of [1, 4, 9, 16, 25, 36]) {
        for (const sg of [1, -1]) {
          const pts = level(a, b, c, sg * v, far, 720).map((q) => q && R(q));
          if (pts.some(Boolean)) p.path(pts, 'curve thin ' + (sg > 0 ? 'accent' : 'warm'));
        }
      }
      if (E.vecs) {
        E.vecs.forEach((e, i) => {
          const u = R(e);
          ray(p, u, 'curve teal thin dash');
          const r = Math.min((p.yd[1] - 0.45) / Math.max(Math.abs(u[1]), 1e-6), (p.xd[1] - 0.6) / Math.max(Math.abs(u[0]), 1e-6));
          const w = (Math.abs(u[0]) > Math.abs(u[1]) ? u[0] : u[1]) < 0 ? [-u[0], -u[1]] : u;
          p.text(r * w[0], r * w[1], i ? 'λ₂' : 'λ₁', 'lbl teal', { dx: 15 * w[1], dy: 15 * w[0] + 5, anchor: 'middle' });
        });
      }
      const form = '$' + sum([[a, 'x^2'], [2 * b, 'xy'], [c, 'y^2']]) + (full ? ' = ' + sum([[l1, 'y_1^2'], [l2, 'y_2^2']]) : '') + '$';
      formula.replaceChildren(F.rich(form));
      const kind = formKind([l1, l2]);
      ro.set('p', fmt(l1), l1 < -1e-9 ? 'warm' : l1 > 1e-9 ? 'accent' : '');
      ro.set('q', fmt(l2), l2 < -1e-9 ? 'warm' : l2 > 1e-9 ? 'accent' : '');
      ro.set('k', T.q.kinds[kind]);
      setNote(fig, T.q.say[kind](fmt(l1 / l2)) + (full && Math.abs(b) > 1e-9 ? T.q.turned : ''));
    }
    draw();
  });

  /* ==================== рисунок 4: главные компоненты ==================== */
  MC.widget('pca', (el) => {
    const fig = F.shell(el, { kicker: T.c.kicker, title: T.c.title });
    const W = widthOf(fig);
    const p = new MC.Plot(fig.plot, { width: W, height: Math.round(W * (W < 500 ? 0.8 : 0.5)), x: [-4, 4], y: [-3, 3], equal: true, label: T.c.aria, margin: MARGIN });
    p.axes({});
    const g = new MC.Plot(fig.plot, { width: W, height: W < 500 ? 170 : 200, x: [0, 180], y: [0, 7], label: T.c.aria2, margin: { l: 28, r: 16, t: 20, b: 28 } });
    const DATA = { four: center(POINTS), cloud: center(cloud(60)) };
    const st = { key: 'four', deg: 0 };
    const run = tween();
    const pick = F.seg(Object.keys(DATA).map((k) => ({ value: k, label: T.c.names[k] })), st.key, (k) => {
      st.key = k;
      frame();
      draw();
    }, T.c.data);
    const s = F.slider({ label: T.c.angle, min: 0, max: 180, step: 1, value: 0, fmt: (v) => fmt(v, 0) + '°', oninput: (v) => {
      run(0, 0, 0, () => {});
      st.deg = v;
      draw();
    } });
    const top = () => {
      const e = eig(cov(DATA[st.key])).vecs[0];
      return (Math.atan2(e[1], e[0]) / DEG + 180) % 180;
    };
    const best = F.button('play', T.c.best, () => run(st.deg, top(), 900, (d) => {
      st.deg = d;
      s.set(d);
      draw();
    }));
    fig.controls.append(pick.el, s.el, H('div', { class: 'row' }, best));
    const ro = F.readout(fig.readout, [
      { key: 'v', label: T.c.v },
      { key: 's', label: T.c.share },
    ]);
    function frame() {
      const l = eig(cov(DATA[st.key])).vals[0];
      g.setDomain([0, 180], [0, l * 1.18]);
      g.axes({ xTicks: [0, 45, 90, 135, 180], zero: true, yCount: 3 });
      g.text(0, g.yd[1], T.c.vy, 'lbl', { dx: 8, dy: 4, layer: 'back' });
      g.text(180, 0, T.c.deg + ', °', 'lbl', { dx: -4, dy: -8, anchor: 'end', layer: 'back' });
    }
    function draw() {
      const Z = DATA[st.key];
      const C = cov(Z);
      const E = eig(C);
      const u = snap(C, st.deg, 0.7);
      const v = variance(Z, u);
      p.clear();
      ray(p, u, 'curve accent');
      for (const z of Z) {
        const t = dot(z, u);
        p.seg(z[0], z[1], t * u[0], t * u[1], 'guide');
      }
      for (const z of Z) {
        const t = dot(z, u);
        p.dot(t * u[0], t * u[1], 'accent small', Z.length > 10 ? 3 : 5);
        p.dot(z[0], z[1], 'small', Z.length > 10 ? 3.5 : 6);
      }
      g.clear();
      g.path(Array.from({ length: 181 }, (_, i) => [i, variance(Z, at(i))]), 'curve');
      g.seg(0, E.vals[0], 180, E.vals[0], 'guide');
      g.seg(st.deg, 0, st.deg, v, 'guide');
      g.dot(st.deg, v, 'accent', 6);
      const [hi, lo] = [Math.abs(v - E.vals[0]) < 1e-9, Math.abs(v - E.vals[1]) < 1e-9];
      ro.set('v', fmt(v), hi ? 'accent' : '');
      ro.set('s', fmt((100 * v) / (C[0] + C[3]), 0) + ' %', hi ? 'accent' : '');
      setNote(fig, hi ? T.c.max(fmt(E.vals[0])) : lo ? T.c.min(fmt(E.vals[1])) : T.c.mid(fmt(v), fmt(E.vals[0])), hi ? 'ok' : '');
    }
    frame();
    draw();
  });
})(typeof window !== 'undefined' ? window : globalThis);
