/* Урок 6.1: рисунки о частных производных на поверхности z = f(x, y) (движок — assets/js/plot3d.js).
 *   partial-slice — срез плоскостью, секущая → касательная, наклон вдоль среза (по x или по y);
 *   tangent-plane — две касательные, касательная плоскость, градиент из двух частных производных;
 *   directional  — производная по направлению: оборот направления и график |∇f|·cos(φ − θ).
 * Каталог функций SURF (значение и обе частные производные) проверяет tests/js/partial.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const U = MC.util;
  const H = MC.h;

  /* ------------------------------------- функции ------------------------------------- */
  const E = (x, y) => Math.exp(-x * x - y * y);
  const SURF = {
    bowl: { f: (x, y) => x * x + y * y, fx: (x) => 2 * x, fy: (x, y) => 2 * y, x: [-2, 2], y: [-2, 2], z: [0, 8], p: [1, 0.6], c: [0, 0],
      tex: 'x^2 + y^2', fxTex: '2x', fyTex: '2y' },
    ravine: { f: (x, y) => x * x + 5 * y * y, fx: (x) => 2 * x, fy: (x, y) => 10 * y, x: [-2, 2], y: [-2, 2], z: [0, 24], p: [1, 0.5], c: [0, 0],
      tex: 'x^2 + 5y^2', fxTex: '2x', fyTex: '10y' },
    saddle: { f: (x, y) => x * x - y * y, fx: (x) => 2 * x, fy: (x, y) => -2 * y, x: [-2, 2], y: [-2, 2], z: [-4, 4], p: [-0.8, -1.1], c: [0, 0],
      tex: 'x^2 - y^2', fxTex: '2x', fyTex: '-2y' },
    wave: { f: (x, y) => Math.sin(x) * Math.cos(y), fx: (x, y) => Math.cos(x) * Math.cos(y), fy: (x, y) => -Math.sin(x) * Math.sin(y), x: [-3, 3], y: [-3, 3], z: [-1, 1], p: [1.3, -0.6], c: [0, 0],
      tex: '\\sin x\\,\\cos y', fxTex: '\\cos x\\,\\cos y', fyTex: '-\\sin x\\,\\sin y' },
    hill: { f: (x, y) => x * E(x, y), fx: (x, y) => (1 - 2 * x * x) * E(x, y), fy: (x, y) => -2 * x * y * E(x, y), x: [-2, 2], y: [-2, 2], z: [-0.45, 0.45], p: [0.5, -0.45], c: [0, 0],
      tex: 'x\\,e^{-x^2-y^2}', fxTex: '(1 - 2x^2)\\,e^{-x^2-y^2}', fyTex: '-2xy\\,e^{-x^2-y^2}' },
  };
  const ORDER = ['bowl', 'ravine', 'saddle', 'wave', 'hill'];

  /** Уровни для линий уровня: n равных шагов внутри диапазона z. */
  function levelsOf(fn, n = 11) {
    const [a, b] = fn.z;
    return Array.from({ length: n }, (_, k) => a + ((b - a) * (k + 1)) / (n + 1));
  }
  /** Наибольший модуль градиента в центральной части области — масштаб стрелок. */
  function gradScale(fn) {
    let m = 0;
    for (let i = 0; i <= 20; i++) {
      for (let j = 0; j <= 20; j++) {
        const x = fn.x[0] + ((fn.x[1] - fn.x[0]) * (0.2 + (0.6 * i) / 20));
        const y = fn.y[0] + ((fn.y[1] - fn.y[0]) * (0.2 + (0.6 * j) / 20));
        m = Math.max(m, Math.hypot(fn.fx(x, y), fn.fy(x, y)));
      }
    }
    return m || 1;
  }
  /** Срез по переменной wrt через точку p: функция одной переменной и её производная. */
  function sliceOf(fn, wrt, p) {
    return wrt === 'x'
      ? { g: (s) => fn.f(s, p[1]), dg: (s) => fn.fx(s, p[1]), at: (s) => [s, p[1], fn.f(s, p[1])], dom: fn.x, s0: p[0], c: p[1], other: 'y' }
      : { g: (s) => fn.f(p[0], s), dg: (s) => fn.fy(p[0], s), at: (s) => [p[0], s, fn.f(p[0], s)], dom: fn.y, s0: p[1], c: p[0], other: 'x' };
  }
  function rangeOf(g, dom, n = 160) {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i <= n; i++) {
      const v = g(dom[0] + ((dom[1] - dom[0]) * i) / n);
      if (Number.isFinite(v)) {
        lo = Math.min(lo, v);
        hi = Math.max(hi, v);
      }
    }
    if (hi - lo < 1e-9) {
      lo -= 1;
      hi += 1;
    }
    const pad = (hi - lo) * 0.12;
    return [lo - pad, hi + pad];
  }
  /** Отрезок прямой p + t·d (t ∈ [t0, t1]), обрезанный по коробке области и диапазона z. */
  function clipLine(fn, p, d, t0, t1) {
    const box = [fn.x, fn.y, fn.z];
    for (let k = 0; k < 3; k++) {
      if (Math.abs(d[k]) < 1e-12) continue;
      let a = (box[k][0] - p[k]) / d[k];
      let b = (box[k][1] - p[k]) / d[k];
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, b);
    }
    return t1 > t0 ? [t0, t1] : null;
  }
  function linePts(p, d, tt, n = 14) {
    if (!tt) return [];
    return Array.from({ length: n + 1 }, (_, i) => {
      const t = tt[0] + ((tt[1] - tt[0]) * i) / n;
      return [p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t];
    });
  }
  function curvePts(at, a, b, n = 90) {
    return Array.from({ length: n + 1 }, (_, i) => at(a + ((b - a) * i) / n));
  }
  /** Направление u под углом φ: отрезок прямой через p внутри области. */
  function dirRange(fn, p, u) {
    let t0 = -Infinity;
    let t1 = Infinity;
    [fn.x, fn.y].forEach((dom, k) => {
      if (Math.abs(u[k]) < 1e-12) return;
      let a = (dom[0] - p[k]) / u[k];
      let b = (dom[1] - p[k]) / u[k];
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a);
      t1 = Math.min(t1, b);
    });
    return [t0, t1];
  }

  MC.partial61 = { SURF, ORDER, sliceOf, clipLine, dirRange, levelsOf, gradScale, rangeOf };
  if (!MC.widget || !MC.Plot3D) return;

  /* ------------------------------- строки рисунков: ru / en / uz ------------------------------- */
  const T = MC.i18n.pick({
    ru: {
      play: 'Пуск', pause: 'Пауза', restart: 'Сначала', progress: 'Ход анимации', fn: 'Функция', wrt: 'Переменная',
      names: { bowl: 'Чаша', ravine: 'Овраг', saddle: 'Седло', wave: 'Волна', hill: 'Холм и яма' },
      rotate: 'Поверхность вращается: тяните мышью или пальцем, стрелки клавиатуры; двойной щелчок — исходный вид.',
      aria3: 'Поверхность z = f(x, y) в пространстве',
      point: '$(x_0; y_0)$', value: '$f(x_0, y_0)$', zero: 'градиент равен нулю',
      a: {
        kicker: 'Рисунок 2', title: 'Частная производная — наклон среза',
        byX: 'по $x$', byY: 'по $y$',
        stages: ['Поверхность', 'Разрез плоскостью', 'Кривая среза', 'Секущая, $h \\to 0$', 'Касательная', 'Наклон вдоль среза'],
        capSlice: (v, o, c) => 'Срез при ' + o + ' = ' + c + ': z = f(' + (v === 'x' ? 'x' + U.sep() + c : c + U.sep() + 'y') + ')',
        capD: (v, o, c) => 'Наклон касательной: ∂f/∂' + v + ' при ' + o + ' = ' + c,
        q: '$\\Delta f / h$',
        surface: 'Поверхность z = f(x, y): над каждой точкой (x; y) плоскости — высота f(x, y).',
        fix: (v, o, c) => 'Фиксируем ' + o + ' = ' + c + ': вертикальная плоскость ' + o + ' = ' + c + ' разрезает поверхность. Меняется только ' + v + '.',
        slice: (v, o, c) => 'Линия разреза — график обычной функции одной переменной ' + v + ' ↦ f при ' + o + ' = ' + c + '. У неё есть обычная производная.',
        secant: (h, q) => 'Секущая через две точки среза: h = ' + h + ', наклон Δf/h = ' + q + '. Уменьшаем h…',
        tangent: (v, pt, d) => 'При h → 0 секущая становится касательной. Её наклон — частная производная ∂f/∂' + v + pt + ' = ' + d + '.',
        sweep: (v, o, c) => 'Точка скользит по срезу, касательная поворачивается, а внизу рисуется её наклон — функция ∂f/∂' + v + ' при ' + o + ' = ' + c + '.',
        final: (v, pt, d) => '∂f/∂' + v + pt + ' = ' + d + ': сдвиг по ' + v + ' на малое Δ' + v + ' меняет высоту примерно на ' + d + '·Δ' + v + '. Тяните точку по срезу, меняйте ползунки, вращайте поверхность.',
      },
      b: {
        kicker: 'Рисунок 3', title: 'Касательная плоскость и градиент',
        stages: ['Касательная по $x$', 'Касательная по $y$', 'Касательная плоскость', 'Градиент', 'Прогулка по поверхности'],
        show: ['срезы и касательные', 'касательная плоскость', 'градиент', 'линии уровня'],
        capMap: 'Карта линий уровня: ∇f = (∂f/∂x; ∂f/∂y)',
        xline: (fx) => 'Срез плоскостью y = y₀ и касательная к нему: наклон по x равен ∂f/∂x = ' + fx + '.',
        yline: (fy) => 'Срез плоскостью x = x₀ и касательная: наклон по y равен ∂f/∂y = ' + fy + '.',
        plane: 'Две касательные прямые задают плоскость — касательную плоскость. Вблизи точки поверхность почти совпадает с ней.',
        grad: (fx, fy) => 'На карте: шаг ∂f/∂x = ' + fx + ' вдоль x, затем ∂f/∂y = ' + fy + ' вдоль y — вместе это вектор ∇f. Он перпендикулярен линии уровня.',
        tour: 'Точка обходит круг: плоскость наклоняется, градиент поворачивается и всё время перпендикулярен линиям уровня.',
        final: (eq) => 'Касательная плоскость: ' + eq + '. Перетащите точку на карте; где ∇f = 0, плоскость горизонтальна.',
        flat: 'Здесь ∇f = 0: обе касательные горизонтальны, и касательная плоскость тоже.',
      },
      c: {
        kicker: 'Рисунок 4', title: 'Производная по направлению',
        stages: ['Оборот направления', 'Самый крутой подъём'],
        phi: 'Угол $\\varphi$',
        capMap: 'Направление u, градиент и проекция ∇f на u',
        capPlot: 'Наклон D_u f при разных φ: |∇f|·cos(φ − θ)',
        u: '$\\mathbf{u}$', d: '$D_{\\mathbf{u}} f$', g: '$|\\nabla f|$', ang: '$\\varphi$',
        turn: (phi, d) => 'Направление u = (cos φ; sin φ) поворачивается: φ = ' + phi + '°, наклон D_u f = ∇f·u = ' + d + '. Справа рисуется его график.',
        max: (g) => 'Наибольший наклон — по направлению градиента: D_u f = |∇f| = ' + g + '. Против градиента −|∇f|, поперёк — ноль: это направление линии уровня.',
        final: (phi, d) => 'φ = ' + phi + '°: D_u f = ' + d + '. Тяните конец стрелки u или точку на карте.',
        isX: ' При φ = 0° это частная производная ∂f/∂x.',
        isY: ' При φ = 90° это частная производная ∂f/∂y.',
        isMax: ' Это направление градиента — наклон наибольший.',
        isLevel: ' Направление вдоль линии уровня — наклон ноль.',
      },
    },
    en: {
      play: 'Run', pause: 'Pause', restart: 'Restart', progress: 'Animation progress', fn: 'Function', wrt: 'Variable',
      names: { bowl: 'Bowl', ravine: 'Ravine', saddle: 'Saddle', wave: 'Wave', hill: 'Hill and pit' },
      rotate: 'The surface rotates: drag with the mouse or a finger, or use the arrow keys; double-click restores the view.',
      aria3: 'The surface z = f(x, y) in space',
      point: '$(x_0, y_0)$', value: '$f(x_0, y_0)$', zero: 'the gradient is zero',
      a: {
        kicker: 'Figure 2', title: 'A partial derivative is the slope of a slice',
        byX: 'in $x$', byY: 'in $y$',
        stages: ['Surface', 'Cut by a plane', 'Slice curve', 'Secant, $h \\to 0$', 'Tangent', 'Slope along the slice'],
        capSlice: (v, o, c) => 'Slice at ' + o + ' = ' + c + ': z = f(' + (v === 'x' ? 'x' + U.sep() + c : c + U.sep() + 'y') + ')',
        capD: (v, o, c) => 'Slope of the tangent: ∂f/∂' + v + ' at ' + o + ' = ' + c,
        q: '$\\Delta f / h$',
        surface: 'The surface z = f(x, y): above each point (x, y) of the plane is the height f(x, y).',
        fix: (v, o, c) => 'Fix ' + o + ' = ' + c + ': the vertical plane ' + o + ' = ' + c + ' cuts the surface. Only ' + v + ' changes.',
        slice: (v, o, c) => 'The cut is the graph of an ordinary function of one variable ' + v + ' ↦ f with ' + o + ' = ' + c + '. It has an ordinary derivative.',
        secant: (h, q) => 'A secant through two points of the slice: h = ' + h + ', slope Δf/h = ' + q + '. Shrinking h…',
        tangent: (v, pt, d) => 'As h → 0, the secant becomes the tangent. Its slope is the partial derivative ∂f/∂' + v + pt + ' = ' + d + '.',
        sweep: (v, o, c) => 'The point slides along the slice, the tangent turns, and below we draw its slope — the function ∂f/∂' + v + ' at ' + o + ' = ' + c + '.',
        final: (v, pt, d) => '∂f/∂' + v + pt + ' = ' + d + ': a small shift Δ' + v + ' in ' + v + ' changes the height by about ' + d + '·Δ' + v + '. Drag the point along the slice, move the sliders, rotate the surface.',
      },
      b: {
        kicker: 'Figure 3', title: 'The tangent plane and the gradient',
        stages: ['Tangent in $x$', 'Tangent in $y$', 'Tangent plane', 'Gradient', 'A walk on the surface'],
        show: ['slices and tangents', 'tangent plane', 'gradient', 'level curves'],
        capMap: 'Contour map: ∇f = (∂f/∂x, ∂f/∂y)',
        xline: (fx) => 'The slice by the plane y = y₀ and its tangent: the slope in x is ∂f/∂x = ' + fx + '.',
        yline: (fy) => 'The slice by the plane x = x₀ and its tangent: the slope in y is ∂f/∂y = ' + fy + '.',
        plane: 'Two tangent lines span a plane — the tangent plane. Near the point, the surface almost coincides with it.',
        grad: (fx, fy) => 'On the map: a step ∂f/∂x = ' + fx + ' along x, then ∂f/∂y = ' + fy + ' along y — together they make the vector ∇f. It is perpendicular to the level curve.',
        tour: 'The point goes around a circle: the plane tilts, the gradient turns and stays perpendicular to the level curves all the time.',
        final: (eq) => 'Tangent plane: ' + eq + '. Drag the point on the map; where ∇f = 0, the plane is horizontal.',
        flat: 'Here ∇f = 0: both tangents are horizontal, and so is the tangent plane.',
      },
      c: {
        kicker: 'Figure 4', title: 'The directional derivative',
        stages: ['Turning the direction', 'Steepest ascent'],
        phi: 'Angle $\\varphi$',
        capMap: 'Direction u, the gradient and the projection of ∇f onto u',
        capPlot: 'Slope D_u f for different φ: |∇f|·cos(φ − θ)',
        u: '$\\mathbf{u}$', d: '$D_{\\mathbf{u}} f$', g: '$|\\nabla f|$', ang: '$\\varphi$',
        turn: (phi, d) => 'The direction u = (cos φ, sin φ) turns: φ = ' + phi + '°, slope D_u f = ∇f·u = ' + d + '. Its graph is drawn on the right.',
        max: (g) => 'The largest slope is in the direction of the gradient: D_u f = |∇f| = ' + g + '. Against the gradient it is −|∇f|, across it is zero: that is the direction of the level curve.',
        final: (phi, d) => 'φ = ' + phi + '°: D_u f = ' + d + '. Drag the tip of the arrow u or the point on the map.',
        isX: ' At φ = 0° this is the partial derivative ∂f/∂x.',
        isY: ' At φ = 90° this is the partial derivative ∂f/∂y.',
        isMax: ' This is the direction of the gradient — the slope is the largest.',
        isLevel: ' The direction is along the level curve — the slope is zero.',
      },
    },
    uz: {
      play: 'Boshlash', pause: 'Pauza', restart: 'Boshidan', progress: 'Animatsiya borishi', fn: 'Funksiya', wrt: 'O‘zgaruvchi',
      names: { bowl: 'Kosa', ravine: 'Jarlik', saddle: 'Egar', wave: 'To‘lqin', hill: 'Tepalik va chuqur' },
      rotate: 'Sirtni aylantirish mumkin: sichqoncha yoki barmoq bilan torting, klaviatura strelkalari; ikki marta bosish — dastlabki ko‘rinish.',
      aria3: 'Fazodagi z = f(x, y) sirt',
      point: '$(x_0; y_0)$', value: '$f(x_0, y_0)$', zero: 'gradiyent nolga teng',
      a: {
        kicker: '2-rasm', title: 'Xususiy hosila — kesim qiyaligi',
        byX: '$x$ bo‘yicha', byY: '$y$ bo‘yicha',
        stages: ['Sirt', 'Tekislik bilan kesish', 'Kesim egri chizig‘i', 'Kesuvchi, $h \\to 0$', 'Urinma', 'Kesim bo‘ylab qiyalik'],
        capSlice: (v, o, c) => o + ' = ' + c + ' dagi kesim: z = f(' + (v === 'x' ? 'x' + U.sep() + c : c + U.sep() + 'y') + ')',
        capD: (v, o, c) => 'Urinma qiyaligi: ' + o + ' = ' + c + ' da ∂f/∂' + v,
        q: '$\\Delta f / h$',
        surface: 'z = f(x, y) sirt: tekislikning har bir (x; y) nuqtasi ustida — f(x, y) balandlik.',
        fix: (v, o, c) => o + ' = ' + c + ' ni qayd etamiz: ' + o + ' = ' + c + ' vertikal tekislik sirtni kesadi. Faqat ' + v + ' o‘zgaradi.',
        slice: (v, o, c) => 'Kesim chizig‘i — ' + o + ' = ' + c + ' dagi oddiy bir o‘zgaruvchili ' + v + ' ↦ f funksiyaning grafigi. Uning oddiy hosilasi bor.',
        secant: (h, q) => 'Kesimning ikki nuqtasi orqali kesuvchi: h = ' + h + ', qiyalik Δf/h = ' + q + '. h ni kamaytiramiz…',
        tangent: (v, pt, d) => 'h → 0 da kesuvchi urinmaga aylanadi. Uning qiyaligi — ∂f/∂' + v + pt + ' = ' + d + ' xususiy hosila.',
        sweep: (v, o, c) => 'Nuqta kesim bo‘ylab sirpanadi, urinma buriladi, pastda esa uning qiyaligi — ' + o + ' = ' + c + ' dagi ∂f/∂' + v + ' funksiya chiziladi.',
        final: (v, pt, d) => '∂f/∂' + v + pt + ' = ' + d + ': ' + v + ' bo‘yicha kichik Δ' + v + ' siljish balandlikni taxminan ' + d + '·Δ' + v + ' ga o‘zgartiradi. Nuqtani kesim bo‘ylab torting, slayderlarni suring, sirtni aylantiring.',
      },
      b: {
        kicker: '3-rasm', title: 'Urinma tekislik va gradiyent',
        stages: ['$x$ bo‘yicha urinma', '$y$ bo‘yicha urinma', 'Urinma tekislik', 'Gradiyent', 'Sirt bo‘ylab sayr'],
        show: ['kesimlar va urinmalar', 'urinma tekislik', 'gradiyent', 'sath chiziqlari'],
        capMap: 'Sath chiziqlari xaritasi: ∇f = (∂f/∂x; ∂f/∂y)',
        xline: (fx) => 'y = y₀ tekislik bo‘yicha kesim va unga urinma: x bo‘yicha qiyalik ∂f/∂x = ' + fx + '.',
        yline: (fy) => 'x = x₀ tekislik bo‘yicha kesim va urinma: y bo‘yicha qiyalik ∂f/∂y = ' + fy + '.',
        plane: 'Ikki urinma to‘g‘ri chiziq tekislikni aniqlaydi — urinma tekislikni. Nuqta yaqinida sirt u bilan deyarli ustma-ust tushadi.',
        grad: (fx, fy) => 'Xaritada: x bo‘ylab ∂f/∂x = ' + fx + ' qadam, so‘ng y bo‘ylab ∂f/∂y = ' + fy + ' — birgalikda bu ∇f vektor. U sath chizig‘iga perpendikular.',
        tour: 'Nuqta aylana bo‘ylab yuradi: tekislik egiladi, gradiyent buriladi va doim sath chiziqlariga perpendikular qoladi.',
        final: (eq) => 'Urinma tekislik: ' + eq + '. Xaritadagi nuqtani torting; ∇f = 0 bo‘lgan joyda tekislik gorizontal.',
        flat: 'Bu yerda ∇f = 0: ikkala urinma ham gorizontal, urinma tekislik ham.',
      },
      c: {
        kicker: '4-rasm', title: 'Yo‘nalish bo‘yicha hosila',
        stages: ['Yo‘nalishni aylantirish', 'Eng tik ko‘tarilish'],
        phi: '$\\varphi$ burchak',
        capMap: 'u yo‘nalish, gradiyent va ∇f ning u ga proyeksiyasi',
        capPlot: 'Turli φ da D_u f qiyalik: |∇f|·cos(φ − θ)',
        u: '$\\mathbf{u}$', d: '$D_{\\mathbf{u}} f$', g: '$|\\nabla f|$', ang: '$\\varphi$',
        turn: (phi, d) => 'u = (cos φ; sin φ) yo‘nalish buriladi: φ = ' + phi + '°, qiyalik D_u f = ∇f·u = ' + d + '. O‘ngda uning grafigi chiziladi.',
        max: (g) => 'Eng katta qiyalik — gradiyent yo‘nalishida: D_u f = |∇f| = ' + g + '. Gradiyentga qarshi −|∇f|, ko‘ndalangiga — nol: bu sath chizig‘i yo‘nalishi.',
        final: (phi, d) => 'φ = ' + phi + '°: D_u f = ' + d + '. u strelkasining uchini yoki xaritadagi nuqtani torting.',
        isX: ' φ = 0° da bu ∂f/∂x xususiy hosila.',
        isY: ' φ = 90° da bu ∂f/∂y xususiy hosila.',
        isMax: ' Bu gradiyent yo‘nalishi — qiyalik eng katta.',
        isLevel: ' Yo‘nalish sath chizig‘i bo‘ylab — qiyalik nol.',
      },
    },
  });

  const P3 = MC.Plot3D;
  const lerp = (a, b, u) => a + (b - a) * u;
  const tlText = { play: T.play, pause: T.pause, restart: T.restart, progress: T.progress };
  const fmt = (v, d = 3) => U.fmt(v, d);

  /** 3D во всю ширину, под ним графики: в две колонки (cols = 2) или один по центру. */
  function layout(fig, cols = 2) {
    const W = Math.max(320, Math.round(fig.plot.clientWidth || 720));
    const two = cols === 2 && W >= 560;
    const grid = H('div', { class: 'p3-grid' });
    const left = H('div', { class: 'p3-main' });
    const right = H('div', { class: 'p3-side' + (two ? ' two' : '') });
    grid.append(left, right);
    fig.plot.appendChild(grid);
    const W3 = W;
    const H3 = Math.round(W3 * (W < 560 ? 0.86 : 0.66));
    const W2 = two ? Math.floor((W - 20) / 2) : cols === 1 ? Math.min(W, 460) : W;
    return { left, right, W3, H3, W2, two };
  }
  /** Колонка «подпись + график». */
  function cell(parent) {
    const box = H('div', { class: 'p3-cell' });
    parent.appendChild(box);
    return box;
  }
  function caption(parent) {
    const el = H('div', { class: 'p3-cap' });
    parent.appendChild(el);
    return el;
  }
  function formulaLine(parent) {
    const el = H('div', { class: 'p3-formula' });
    parent.appendChild(el);
    return {
      set(tex) {
        el.replaceChildren(MC.fig.rich(tex));
      },
    };
  }
  function hint(parent) {
    parent.appendChild(H('p', { class: 'p3-hint' }, T.rotate));
  }
  function fnSeg(value, onchange) {
    return MC.fig.seg(ORDER.map((k) => ({ value: k, label: T.names[k] })), value, onchange, T.fn);
  }
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }
  const ptStr = (p) => U.pt(p[0], p[1], 2);

  /* ==================== рисунок 2: частная производная — наклон среза ==================== */
  MC.widget('partial-slice', (el, cfg) => {
    const fig = MC.fig.shell(el, { kicker: T.a.kicker, title: T.a.title });
    const L = layout(fig, 2);
    let key = (cfg && cfg.fn) || 'bowl';
    let fn = SURF[key];
    let wrt = 'x';
    let p = fn.p.slice();
    let scene = null; // null — итоговый кадр
    const v = new P3(L.left, { width: L.W3, height: L.H3, x: fn.x, y: fn.y, z: fn.z, label: T.aria3, onview: () => draw() });
    hint(L.left);
    const H2 = Math.round(L.W2 * (L.two ? 0.72 : 0.56));
    const c1 = cell(L.right);
    const c2 = cell(L.right);
    const cap1 = caption(c1);
    const ps = new MC.Plot(c1, { width: L.W2, height: H2, x: fn.x, y: fn.z, margin: { l: 40, r: 12, t: 10, b: 28 } });
    const cap2 = caption(c2);
    const pd = new MC.Plot(c2, { width: L.W2, height: H2, x: fn.x, y: [-1, 1], margin: { l: 40, r: 12, t: 10, b: 28 } });
    const formula = formulaLine(fig.controls);

    const choose = fnSeg(key, (k) => {
      key = k;
      fn = SURF[k];
      p = fn.p.slice();
      setup();
      tl.playFrom('fix');
    });
    const varSeg = MC.fig.seg([{ value: 'x', label: T.a.byX }, { value: 'y', label: T.a.byY }], 'x', (w) => {
      wrt = w;
      setup();
      tl.playFrom('fix');
    }, T.wrt);
    const sx = MC.fig.slider({ label: '$x_0$', min: fn.x[0], max: fn.x[1], step: 0.01, value: p[0], fmt: (x) => fmt(x, 2), oninput: (x) => {
      p[0] = x;
      tl.toEnd();
      setup(true);
    } });
    const sy = MC.fig.slider({ label: '$y_0$', min: fn.y[0], max: fn.y[1], step: 0.01, value: p[1], fmt: (x) => fmt(x, 2), oninput: (y) => {
      p[1] = y;
      tl.toEnd();
      setup(true);
    } });
    const tl = P3.timeline({
      host: el, text: tlText,
      stages: [
        { key: 'surface', label: T.a.stages[0], dur: 1.8 },
        { key: 'fix', label: T.a.stages[1], dur: 2.4 },
        { key: 'slice', label: T.a.stages[2], dur: 2.2 },
        { key: 'secant', label: T.a.stages[3], dur: 3.4 },
        { key: 'tangent', label: T.a.stages[4], dur: 1.4 },
        { key: 'sweep', label: T.a.stages[5], dur: 6 },
      ],
      paint: (s) => {
        scene = s.done ? null : s;
        draw();
      },
    });
    fig.controls.append(choose.el, varSeg.el, sx.el, sy.el, tl.el);
    let ro = null;
    let sl = null;
    let dRange = [-1, 1];

    function setup(keepAxes) {
      sx.input.min = fn.x[0];
      sx.input.max = fn.x[1];
      sy.input.min = fn.y[0];
      sy.input.max = fn.y[1];
      sx.set(p[0]);
      sy.set(p[1]);
      sl = sliceOf(fn, wrt, p);
      if (!keepAxes) {
        v.setDomain(fn.x, fn.y, fn.z);
        v.setSurface(fn.f);
      }
      ps.setDomain(sl.dom, rangeOf(sl.g, sl.dom));
      ps.axes({ xLabel: wrt, yLabel: 'z' });
      dRange = rangeOf(sl.dg, sl.dom);
      if (dRange[0] > 0) dRange[0] = -0.08 * dRange[1];
      if (dRange[1] < 0) dRange[1] = -0.08 * dRange[0];
      pd.setDomain(sl.dom, dRange);
      pd.axes({ xLabel: wrt, yLabel: '∂f/∂' + wrt });
      const c = fmt(sl.c, 2);
      cap1.textContent = T.a.capSlice(wrt, sl.other, c);
      cap2.textContent = T.a.capD(wrt, sl.other, c);
      formula.set('$f(x, y) = ' + fn.tex + '$,   $\\dfrac{\\partial f}{\\partial ' + wrt + '} = ' + (wrt === 'x' ? fn.fxTex : fn.fyTex) + '$');
      fig.readout.replaceChildren();
      ro = MC.fig.readout(fig.readout, [
        { key: 'p', label: T.point },
        { key: 'f', label: T.value },
        { key: 'd', label: '$\\partial f / \\partial ' + wrt + '$' },
        { key: 'q', label: T.a.q },
      ]);
      draw();
    }

    function draw() {
      if (!sl) return;
      const s = scene;
      const cls = wrt === 'x' ? 'accent' : 'warm';
      const [a, b] = sl.dom;
      const st = s ? s.key : 'end';
      const order = ['surface', 'fix', 'slice', 'secant', 'tangent', 'sweep', 'end'];
      const at = (k) => order.indexOf(st) >= order.indexOf(k);
      const span = b - a;
      // что показать в этом кадре
      let cut = sl.c; // положение секущей плоскости
      let traced = 1; // доля нарисованного среза
      let cur = sl.s0; // текущая точка на срезе
      let h = null;
      let tanLen = 1;
      let dTo = at('sweep') ? 1 : 0;
      if (st === 'surface') v.setView(v.az0 - 0.9 * (1 - s.e), v.el0 + 0.15 * (1 - s.e));
      else if (s && s.key === 'fix' && s.u === 0) v.resetView();
      if (st === 'fix') {
        const otherDom = wrt === 'x' ? fn.y : fn.x;
        cut = lerp(otherDom[1], sl.c, s.e);
        traced = 0;
      }
      if (st === 'slice') traced = s.e;
      if (st === 'secant') {
        const h0 = span * 0.25 * (sl.s0 + span * 0.25 <= b + 1e-9 ? 1 : -1);
        h = h0 * (1 - s.e) + h0 * 0.004;
        tanLen = 0;
      }
      if (st === 'tangent') tanLen = s.e;
      if (st === 'surface' || st === 'fix' || st === 'slice') tanLen = 0;
      if (st === 'sweep') {
        if (s.u < 0.12) {
          cur = lerp(sl.s0, a, P3.ease(s.u / 0.12));
          dTo = 0;
        } else if (s.u < 0.86) {
          const w = (s.u - 0.12) / 0.74;
          cur = lerp(a, b, w);
          dTo = w;
        } else cur = lerp(b, sl.s0, P3.ease((s.u - 0.86) / 0.14));
      }
      v.main.style.opacity = st === 'surface' ? String(0.15 + 0.85 * s.e) : '';
      const P0 = sl.at(cur);
      const k = sl.dg(cur);

      /* ---- пространство ---- */
      v.begin();
      if (at('fix')) {
        const o3 = (t, w) => (wrt === 'x' ? [lerp(fn.x[0], fn.x[1], t), cut, lerp(fn.z[0], fn.z[1], w)] : [cut, lerp(fn.y[0], fn.y[1], t), lerp(fn.z[0], fn.z[1], w)]);
        v.patch3(o3, 24, 5, 'p3-plane ' + cls, { outline: 'p3-edge ' + cls });
        const cutAt = wrt === 'x' ? (t) => [t, cut, fn.f(t, cut)] : (t) => [cut, t, fn.f(cut, t)];
        if (st === 'fix') v.line3(curvePts(cutAt, a, b), 'curve thin ' + cls, { bias: 0.04 });
        v.floorPath([[wrt === 'x' ? [fn.x[0], cut] : [cut, fn.y[0]], wrt === 'x' ? [fn.x[1], cut] : [cut, fn.y[1]]]], 'curve thin dash ' + cls);
      }
      if (at('slice') && traced > 0) v.line3(curvePts(sl.at, a, a + span * traced), 'curve thick ' + cls, { bias: 0.05 });
      if (at('slice')) {
        v.dot3(P0[0], P0[1], P0[2], 'ink', 5.5);
        v.line3([P0, [P0[0], P0[1], fn.z[0]]], 'drop', { bias: 0 });
        v.floorDot(P0[0], P0[1], 'ink', 3);
      }
      const dir = wrt === 'x' ? [1, 0, k] : [0, 1, k];
      if (h !== null) {
        const Q = sl.at(sl.s0 + h);
        const ds = (Q[2] - P0[2]) / h;
        const sd = wrt === 'x' ? [1, 0, ds] : [0, 1, ds];
        v.line3(linePts(P0, sd, clipLine(fn, P0, sd, -span, span)), 'curve teal', { bias: 0.06 });
        v.dot3(Q[0], Q[1], Q[2], 'teal', 4.5);
      }
      if (tanLen > 0) {
        const half = span * 0.3 * tanLen;
        v.line3(linePts(P0, dir, clipLine(fn, P0, dir, -half, half)), 'curve ink', { bias: 0.07 });
      }
      v.render();

      /* ---- срез на плоскости ---- */
      ps.clear();
      if (at('slice')) {
        if (traced < 1) ps.fn(sl.g, 'curve faint', { from: a, to: b });
        ps.fn(sl.g, 'curve ' + cls, { from: a, to: a + span * Math.max(traced, 1e-3) });
        if (h !== null) {
          const q = (sl.g(sl.s0 + h) - sl.g(sl.s0)) / h;
          ps.lineSlope(sl.s0, sl.g(sl.s0), q, 'curve teal');
          ps.dot(sl.s0 + h, sl.g(sl.s0 + h), 'teal', 4.5);
          ps.seg(sl.s0 + h, ps.yd[0], sl.s0 + h, sl.g(sl.s0 + h), 'guide');
        }
        if (tanLen > 0) {
          const half = span * 0.5 * tanLen;
          ps.seg(cur - half, P0[2] - k * half, cur + half, P0[2] + k * half, 'curve thin');
          if (!s) {
            // треугольник наклона: шаг 1 по переменной, подъём ∂f/∂·1
            const run = Math.min(1, span / 5) * (cur + Math.min(1, span / 5) <= b ? 1 : -1);
            ps.seg(cur, P0[2], cur + run, P0[2], 'leg');
            ps.seg(cur + run, P0[2], cur + run, P0[2] + k * run, 'leg');
            ps.text(cur + run / 2, P0[2], fmt(Math.abs(run), 2), 'tick-label', { dy: k * run > 0 ? 14 : -6, anchor: 'middle' });
            ps.text(cur + run, P0[2] + (k * run) / 2, fmt(k * run, 2), 'tick-label', { dx: run > 0 ? 6 : -6, anchor: run > 0 ? 'start' : 'end' });
          }
        }
        if (!s) {
          ps.handle(cur, P0[2], (pt) => {
            const nv = U.clamp(pt.x, a, b);
            if (wrt === 'x') p[0] = nv;
            else p[1] = nv;
            setup(true);
          }, 'ink');
        } else ps.dot(cur, P0[2], 'ink', 5.5);
      }

      /* ---- наклон вдоль среза ---- */
      pd.clear();
      if (dTo > 0) pd.fn(sl.dg, 'curve ' + cls, { from: a, to: a + span * Math.max(dTo, 1e-3) });
      if (dTo > 0 && dTo < 1) pd.fn(sl.dg, 'curve faint', { from: a + span * dTo, to: b });
      if (at('tangent') && tanLen > 0) {
        pd.seg(cur, 0, cur, k, 'guide');
        pd.dot(cur, k, 'ink', 5);
      }

      /* ---- табло и подсказка ---- */
      ro.set('p', ptStr(wrt === 'x' ? [cur, sl.c] : [sl.c, cur]), 'accent');
      ro.set('f', fmt(P0[2], 3));
      ro.set('d', at('tangent') ? fmt(k, 3) : '—', cls);
      if (h !== null) ro.set('q', fmt((sl.g(sl.s0 + h) - sl.g(sl.s0)) / h, 3), 'teal');
      else ro.set('q', '—');
      const c = fmt(sl.c, 2);
      const ptx = ptStr(wrt === 'x' ? [cur, sl.c] : [sl.c, cur]);
      if (st === 'surface') setNote(fig, T.a.surface);
      else if (st === 'fix') setNote(fig, T.a.fix(wrt, sl.other, c));
      else if (st === 'slice') setNote(fig, T.a.slice(wrt, sl.other, c));
      else if (st === 'secant') setNote(fig, T.a.secant(fmt(h, 3), fmt((sl.g(sl.s0 + h) - sl.g(sl.s0)) / h, 3)));
      else if (st === 'tangent') setNote(fig, T.a.tangent(wrt, ptx, fmt(k, 3)));
      else if (st === 'sweep') setNote(fig, T.a.sweep(wrt, sl.other, c));
      else setNote(fig, T.a.final(wrt, ptx, fmt(k, 3)));
    }
    setup();
  });

  /* ==================== рисунок 3: касательная плоскость и градиент ==================== */
  MC.widget('tangent-plane', (el, cfg) => {
    const fig = MC.fig.shell(el, { kicker: T.b.kicker, title: T.b.title });
    const L = layout(fig, 1);
    let key = (cfg && cfg.fn) || 'hill';
    let fn = SURF[key];
    let p = fn.p.slice();
    let gmax = gradScale(fn);
    let scene = null;
    const show = [true, true, true, true];
    const v = new P3(L.left, { width: L.W3, height: L.H3, x: fn.x, y: fn.y, z: fn.z, label: T.aria3, onview: () => draw() });
    hint(L.left);
    const cm = cell(L.right);
    const capMap = caption(cm);
    capMap.textContent = T.b.capMap;
    const map = new MC.Plot(cm, { width: L.W2, height: Math.round(L.W2 * 0.86), x: fn.x, y: fn.y, equal: true, margin: { l: 30, r: 10, t: 10, b: 26 } });
    const formula = formulaLine(fig.controls);
    const choose = fnSeg(key, (k) => {
      key = k;
      fn = SURF[k];
      p = fn.p.slice();
      setup();
      tl.playFrom('xline');
    });
    const checks = T.b.show.map((label, i) => MC.fig.check(label, true, (on) => {
      show[i] = on;
      if (i === 3) mapBack();
      draw();
    }));
    const tl = P3.timeline({
      host: el, text: tlText,
      stages: [
        { key: 'xline', label: T.b.stages[0], dur: 2.2 },
        { key: 'yline', label: T.b.stages[1], dur: 2.2 },
        { key: 'plane', label: T.b.stages[2], dur: 2.2 },
        { key: 'grad', label: T.b.stages[3], dur: 3 },
        { key: 'tour', label: T.b.stages[4], dur: 7 },
      ],
      paint: (s) => {
        scene = s.done ? null : s;
        draw();
      },
    });
    fig.controls.append(choose.el, H('div', { class: 'row p3-checks' }, ...checks.map((c) => c.el)), tl.el);
    const ro = MC.fig.readout(fig.readout, [
      { key: 'p', label: T.point },
      { key: 'f', label: T.value },
      { key: 'fx', label: '$\\partial f / \\partial x$' },
      { key: 'fy', label: '$\\partial f / \\partial y$' },
      { key: 'g', label: '$|\\nabla f|$' },
    ]);
    let iso = [];

    function mapBack() {
      map.back.replaceChildren();
      map.axes({ grid: false, xLabel: 'x', yLabel: 'y' });
      if (show[3]) map.contours(fn.f, levelsOf(fn, 13), { nx: 110, major: (c, i) => i % 3 === 1 });
    }
    function setup() {
      gmax = gradScale(fn);
      v.setDomain(fn.x, fn.y, fn.z);
      v.setSurface(fn.f);
      map.setDomain(fn.x, fn.y);
      mapBack();
      iso = P3.isolines(fn.f, fn.x, fn.y, levelsOf(fn, 9), 48);
      formula.set('$f(x, y) = ' + fn.tex + '$,   $\\dfrac{\\partial f}{\\partial x} = ' + fn.fxTex + '$,   $\\dfrac{\\partial f}{\\partial y} = ' + fn.fyTex + '$');
      draw();
    }
    /** Обход по окружности вокруг центра функции, начиная и заканчивая в выбранной точке. */
    function tourPoint(u) {
      const c = fn.c;
      let r = Math.hypot(p[0] - c[0], p[1] - c[1]);
      let a0 = Math.atan2(p[1] - c[1], p[0] - c[0]);
      if (r < 0.15 * (fn.x[1] - fn.x[0])) {
        r = 0.15 * (fn.x[1] - fn.x[0]);
        a0 = 0;
      }
      const a = a0 + 2 * Math.PI * u;
      return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
    }

    function draw() {
      const s = scene;
      const st = s ? s.key : 'end';
      const order = ['xline', 'yline', 'plane', 'grad', 'tour', 'end'];
      const at = (k) => order.indexOf(st) >= order.indexOf(k);
      const q = st === 'tour' ? tourPoint(s.e) : p;
      const z0 = fn.f(q[0], q[1]);
      const fx = fn.fx(q[0], q[1]);
      const fy = fn.fy(q[0], q[1]);
      const g = Math.hypot(fx, fy);
      const P0 = [q[0], q[1], z0];
      const sx = fn.x[1] - fn.x[0];
      const xGrow = st === 'xline' ? s.e : 1;
      const yGrow = st === 'yline' ? s.e : at('yline') ? 1 : 0;
      const pGrow = st === 'plane' ? s.e : at('plane') ? 1 : 0;
      const gGrow = st === 'grad' ? s.e : at('grad') ? 1 : 0;
      const L0 = (1.15 * g) / gmax; // длина стрелки градиента на карте и на дне, в единицах x

      v.begin();
      if (show[3]) iso.forEach((lv) => v.floorPath(lv.segs, 'p3-contour'));
      if (show[0]) {
        const xs = (t) => [t, q[1], fn.f(t, q[1])];
        const ys = (t) => [q[0], t, fn.f(q[0], t)];
        v.line3(curvePts(xs, fn.x[0], lerp(fn.x[0], fn.x[1], xGrow)), 'curve thick accent', { bias: 0.05 });
        if (yGrow > 0) v.line3(curvePts(ys, fn.y[0], lerp(fn.y[0], fn.y[1], yGrow)), 'curve thick warm', { bias: 0.05 });
        const hx = sx * 0.3 * xGrow;
        if (xGrow > 0) v.line3(linePts(P0, [1, 0, fx], clipLine(fn, P0, [1, 0, fx], -hx, hx)), 'curve accent', { bias: 0.08 });
        const hy = sx * 0.3 * yGrow;
        if (yGrow > 0) v.line3(linePts(P0, [0, 1, fy], clipLine(fn, P0, [0, 1, fy], -hy, hy)), 'curve warm', { bias: 0.08 });
      }
      if (show[1] && pGrow > 0) {
        const zs = fn.z[1] - fn.z[0];
        // плоскость не обрезаем по коробке, но и не даём ей выйти за неё больше чем на четверть высоты
        const room = Math.min(fn.z[1] - z0, z0 - fn.z[0]) + 0.25 * zs;
        const r = Math.min(sx * 0.24, room / (Math.abs(fx) + Math.abs(fy) + 1e-9)) * pGrow;
        v.patch3((a, b) => {
          const dx = (2 * a - 1) * r;
          const dy = (2 * b - 1) * r;
          return [q[0] + dx, q[1] + dy, z0 + fx * dx + fy * dy];
        }, 16, 16, 'p3-tplane', { bias: 0.035, outline: 'p3-edge teal', ghost: 'p3-edge teal ghost' });
      }
      v.dot3(P0[0], P0[1], P0[2], 'ink', 5.5, { bias: 0.1 });
      v.line3([P0, [q[0], q[1], fn.z[0]]], 'drop', { bias: 0 });
      v.floorDot(q[0], q[1], 'ink', 3);
      if (show[2] && gGrow > 0 && g > 1e-6) {
        const k = (L0 / g) * gGrow;
        v.floorArrow(q[0], q[1], q[0] + fx * k, q[1] + fy * k, 'ink');
        // на касательной плоскости: подъём по направлению ∇f
        const len = Math.min(0.22 * sx, L0) * gGrow;
        const ux = fx / g;
        const uy = fy / g;
        v.arrow3(P0, [q[0] + ux * len, q[1] + uy * len, U.clamp(z0 + g * len, fn.z[0], fn.z[1])], 'ink', { sorted: true, bias: 0.12 });
      }
      v.render();

      /* ---- карта ---- */
      map.clear();
      if (show[3]) {
        const lv = map.contours(fn.f, [z0], { nx: 110, layer: 'main' });
        lv.setAttribute('class', 'lvl');
      }
      if (show[0]) {
        map.seg(fn.x[0], q[1], lerp(fn.x[0], fn.x[1], xGrow), q[1], 'curve thin dash accent');
        if (yGrow > 0) map.seg(q[0], fn.y[0], q[0], lerp(fn.y[0], fn.y[1], yGrow), 'curve thin dash warm');
      }
      if (show[2] && gGrow > 0 && g > 1e-6) {
        const k = L0 / g;
        const ex = q[0] + fx * k * Math.min(1, gGrow * 3);
        map.arrow(q[0], q[1], ex, q[1], 'accent');
        if (gGrow > 0.33) map.arrow(ex, q[1], ex, q[1] + fy * k * Math.min(1, (gGrow - 0.33) * 3), 'warm');
        if (gGrow > 0.66) {
          const w = Math.min(1, (gGrow - 0.66) * 3);
          map.arrow(q[0], q[1], q[0] + fx * k * w, q[1] + fy * k * w, 'ink');
          if (w > 0.9) map.text(q[0] + fx * k, q[1] + fy * k, '∇f', 'lbl ink', { dx: 6, dy: -6 });
        }
      }
      if (!s) {
        map.handle(q[0], q[1], (pt) => {
          p = [U.clamp(pt.x, fn.x[0] + 0.05, fn.x[1] - 0.05), U.clamp(pt.y, fn.y[0] + 0.05, fn.y[1] - 0.05)];
          draw();
        }, 'ink');
      } else map.dot(q[0], q[1], 'ink', 5.5);

      ro.set('p', ptStr(q), 'accent');
      ro.set('f', fmt(z0, 3));
      ro.set('fx', fmt(fx, 3), 'accent');
      ro.set('fy', fmt(fy, 3), 'warm');
      ro.set('g', fmt(g, 3));
      const eq = 'z = ' + fmt(z0, 3) + ' ' + sgn(fx) + ' ' + fmt(Math.abs(fx), 3) + '·(x ' + sgn(-q[0]) + ' ' + fmt(Math.abs(q[0]), 2) + ') ' + sgn(fy) + ' ' + fmt(Math.abs(fy), 3) + '·(y ' + sgn(-q[1]) + ' ' + fmt(Math.abs(q[1]), 2) + ')';
      if (st === 'xline') setNote(fig, T.b.xline(fmt(fx, 3)));
      else if (st === 'yline') setNote(fig, T.b.yline(fmt(fy, 3)));
      else if (st === 'plane') setNote(fig, T.b.plane);
      else if (st === 'grad') setNote(fig, T.b.grad(fmt(fx, 3), fmt(fy, 3)));
      else if (st === 'tour') setNote(fig, T.b.tour);
      else if (g < 1e-3) setNote(fig, T.b.flat, 'ok');
      else setNote(fig, T.b.final(eq));
    }
    const sgn = (x) => (x < 0 ? '−' : '+');
    setup();
  });

  /* ==================== рисунок 4: производная по направлению ==================== */
  MC.widget('directional', (el, cfg) => {
    const fig = MC.fig.shell(el, { kicker: T.c.kicker, title: T.c.title });
    const L = layout(fig, 2);
    let key = (cfg && cfg.fn) || 'bowl';
    let fn = SURF[key];
    let p = fn.p.slice();
    let phi = 0;
    let scene = null;
    const v = new P3(L.left, { width: L.W3, height: L.H3, x: fn.x, y: fn.y, z: fn.z, label: T.aria3, onview: () => draw() });
    hint(L.left);
    const H2 = Math.round(L.W2 * (L.two ? 0.86 : 0.7));
    const cm = cell(L.right);
    const cc = cell(L.right);
    const capMap = caption(cm);
    capMap.textContent = T.c.capMap;
    const map = new MC.Plot(cm, { width: L.W2, height: H2, x: fn.x, y: fn.y, equal: true, margin: { l: 30, r: 10, t: 8, b: 24 } });
    const capPlot = caption(cc);
    capPlot.textContent = T.c.capPlot;
    const cp = new MC.Plot(cc, { width: L.W2, height: H2, x: [0, 360], y: [-1, 1], margin: { l: 40, r: 12, t: 16, b: 26 } });
    const formula = formulaLine(fig.controls);
    const choose = fnSeg(key, (k) => {
      key = k;
      fn = SURF[k];
      p = fn.p.slice();
      setup();
      tl.playFrom('turn');
    });
    const ang = MC.fig.slider({ label: T.c.phi, min: 0, max: 360, step: 1, value: 0, fmt: (x) => Math.round(x) + '°', oninput: (x) => {
      phi = (x * Math.PI) / 180;
      tl.toEnd();
      draw();
    } });
    const tl = P3.timeline({
      host: el, text: tlText,
      stages: [
        { key: 'turn', label: T.c.stages[0], dur: 7 },
        { key: 'max', label: T.c.stages[1], dur: 2.2 },
      ],
      paint: (s) => {
        scene = s.done ? null : s;
        if (s.done) phi = theta();
        draw();
      },
    });
    fig.controls.append(choose.el, ang.el, tl.el);
    const ro = MC.fig.readout(fig.readout, [
      { key: 'phi', label: T.c.ang },
      { key: 'u', label: T.c.u },
      { key: 'd', label: T.c.d },
      { key: 'g', label: T.c.g },
    ]);
    const theta = () => {
      const t = Math.atan2(fn.fy(p[0], p[1]), fn.fx(p[0], p[1]));
      return t < 0 ? t + 2 * Math.PI : t;
    };
    const deg = (r) => {
      const d = Math.round((r * 180) / Math.PI) % 360;
      return d < 0 ? d + 360 : d;
    };

    function setup() {
      v.setDomain(fn.x, fn.y, fn.z);
      v.setSurface(fn.f);
      map.setDomain(fn.x, fn.y);
      map.back.replaceChildren();
      map.axes({ grid: false, xLabel: 'x', yLabel: 'y' });
      map.contours(fn.f, levelsOf(fn, 13), { nx: 110, major: (c, i) => i % 3 === 1 });
      formula.set('$f(x, y) = ' + fn.tex + '$,   $D_{\\mathbf{u}} f = \\dfrac{\\partial f}{\\partial x}\\cos\\varphi + \\dfrac{\\partial f}{\\partial y}\\sin\\varphi$');
      phi = theta();
      cpAxes();
      draw();
    }
    function cpAxes() {
      const g = Math.hypot(fn.fx(p[0], p[1]), fn.fy(p[0], p[1])) || 1;
      cp.setDomain([0, 360], [-1.25 * g, 1.25 * g]);
      cp.axes({ xTicks: [0, 90, 180, 270, 360], xLabel: 'φ°' });
    }

    function draw() {
      const s = scene;
      const st = s ? s.key : 'end';
      let ph = phi;
      let traced = 1;
      if (st === 'turn') {
        ph = 2 * Math.PI * s.e;
        traced = s.e;
      } else if (st === 'max') {
        const th = theta();
        ph = lerp(0, th, s.e);
      }
      if (s) ang.set(deg(ph));
      const fx = fn.fx(p[0], p[1]);
      const fy = fn.fy(p[0], p[1]);
      const g = Math.hypot(fx, fy);
      const u = [Math.cos(ph), Math.sin(ph)];
      const D = fx * u[0] + fy * u[1];
      const z0 = fn.f(p[0], p[1]);
      const P0 = [p[0], p[1], z0];
      const tt = dirRange(fn, p, u);

      v.begin();
      v.patch3((a, w) => {
        const t = lerp(tt[0], tt[1], a);
        return [p[0] + u[0] * t, p[1] + u[1] * t, lerp(fn.z[0], fn.z[1], w)];
      }, 22, 5, 'p3-plane teal', { outline: 'p3-edge teal' });
      v.line3(curvePts((t) => [p[0] + u[0] * t, p[1] + u[1] * t, fn.f(p[0] + u[0] * t, p[1] + u[1] * t)], tt[0], tt[1]), 'curve thick teal', { bias: 0.05 });
      const dir = [u[0], u[1], D];
      const half = (fn.x[1] - fn.x[0]) * 0.3;
      v.line3(linePts(P0, dir, clipLine(fn, P0, dir, -half, half)), 'curve ink', { bias: 0.08 });
      v.dot3(P0[0], P0[1], P0[2], 'ink', 5.5, { bias: 0.1 });
      v.line3([P0, [p[0], p[1], fn.z[0]]], 'drop', { bias: 0 });
      const ul = (fn.x[1] - fn.x[0]) * 0.22;
      v.floorArrow(p[0], p[1], p[0] + u[0] * ul, p[1] + u[1] * ul, 'teal');
      if (g > 1e-6) v.floorArrow(p[0], p[1], p[0] + (fx / g) * ul, p[1] + (fy / g) * ul, 'ink');
      v.render();

      /* ---- карта: u, градиент и проекция ---- */
      map.clear();
      const ulen = (fn.x[1] - fn.x[0]) * 0.25;
      const tip = [p[0] + u[0] * ulen, p[1] + u[1] * ulen];
      if (g > 1e-6) {
        const gx = p[0] + (fx / g) * ulen;
        const gy = p[1] + (fy / g) * ulen;
        map.arrow(p[0], p[1], gx, gy, 'ink');
        map.text(gx, gy, '∇f', 'lbl ink', { dx: -12 * (fy / g) - 4, dy: -12 * (fx / g) + 5, anchor: 'middle' });
        const pr = (D / g) * ulen; // проекция ∇f/|∇f|·ulen на u
        map.seg(gx, gy, p[0] + u[0] * pr, p[1] + u[1] * pr, 'guide');
        map.path([[p[0], p[1]], [p[0] + u[0] * pr, p[1] + u[1] * pr]], 'curve thick teal ghost');
      }
      map.arrow(p[0], p[1], tip[0], tip[1], 'teal');
      map.text(tip[0], tip[1], 'u', 'lbl', { dx: 12 * u[1] + 4, dy: 12 * u[0] + 5, anchor: 'middle' });
      if (!s) {
        map.handle(tip[0], tip[1], (pt) => {
          const a = Math.atan2(pt.y - p[1], pt.x - p[0]);
          phi = a < 0 ? a + 2 * Math.PI : a;
          ang.set(deg(phi));
          draw();
        }, 'teal');
        map.handle(p[0], p[1], (pt) => {
          p = [U.clamp(pt.x, fn.x[0] + 0.05, fn.x[1] - 0.05), U.clamp(pt.y, fn.y[0] + 0.05, fn.y[1] - 0.05)];
          cpAxes();
          draw();
        }, 'ink');
      } else map.dot(p[0], p[1], 'ink', 5.5);

      /* ---- график D_u f(φ) ---- */
      cp.clear();
      const curve = (d) => fx * Math.cos((d * Math.PI) / 180) + fy * Math.sin((d * Math.PI) / 180);
      if (traced < 1) cp.fn(curve, 'curve faint');
      cp.fn(curve, 'curve teal', { from: 0, to: Math.max(1, 360 * traced) });
      if (st !== 'turn' && g > 1e-6) {
        const th = (theta() * 180) / Math.PI;
        cp.seg(th, 0, th, g, 'guide');
        cp.dot(th, g, 'ink', 4.5);
        cp.text(th, g, '|∇f|', 'lbl ink', { dx: 8, dy: -6 });
      }
      cp.dot(0, fx, 'accent', 4.5);
      cp.text(0, fx, '∂f/∂x', 'lbl accent', { dx: 8, dy: fy > 0 ? 18 : -8 });
      cp.dot(90, fy, 'warm', 4.5);
      cp.text(90, fy, '∂f/∂y', 'lbl warm', { dx: 8, dy: -fx > 0 ? 18 : -8 });
      const dph = (((ph * 180) / Math.PI) % 360 + 360) % 360;
      cp.seg(dph, cp.yd[0], dph, cp.yd[1], 'guide');
      cp.dot(dph, D, 'teal', 6);

      ro.set('phi', deg(ph) + '°');
      ro.set('u', U.pt(u[0], u[1], 2), 'accent');
      ro.set('d', fmt(D, 3));
      ro.set('g', fmt(g, 3));
      if (st === 'turn') setNote(fig, T.c.turn(deg(ph), fmt(D, 3)));
      else if (st === 'max') setNote(fig, T.c.max(fmt(g, 3)));
      else if (g < 1e-3) setNote(fig, T.zero);
      else {
        const dd = deg(ph);
        const th = deg(theta());
        const near = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b)) <= 1;
        let extra = '';
        if (dd === 0) extra = T.c.isX;
        else if (dd === 90) extra = T.c.isY;
        if (near(dd, th)) extra += T.c.isMax;
        else if (near(dd, (th + 90) % 360) || near(dd, (th + 270) % 360)) extra += T.c.isLevel;
        setNote(fig, T.c.final(dd, fmt(D, 3)) + extra, near(dd, th) ? 'ok' : '');
      }
    }
    setup();
  });
})(typeof window !== 'undefined' ? window : globalThis);
