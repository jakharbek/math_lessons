/* Слайды презентации «Рост функции» — по одному на фрагмент озвучки (articles/<часть>/narration.js).
 * Слайд: { t — заголовок, c — фразы диктора, на которых что-то происходит, h — надписи, d(q) — рисунок }.
 *   q(k, сек) — плавный переход 0 → 1 после k-й фразы (k = 0 — начало слайда), q.s(k) — секунды после неё.
 *   it(x, y, w, k, html, {out, cls}) — надпись: появляется на фразе k, исчезает на фразе out; $…$ — формула KaTeX.
 * Рисунок зависит только от времени, поэтому перемотка и миниатюры показывают ровно то же, что показ. */
(function (root) {
  'use strict';
  const D = root.PD, G = root.MC.growth, R = String.raw;
  const { C, fade, line, arrow, dot, text, box, plot, surf, levels, mix, clamp, ease, num, fix } = D;
  const { FN, NET } = G;
  const it = (x, y, w, k, html, o = {}) => ({ x, y, w, k, html, ...o });
  const F = (id, k = 0) => FN[id].d[k];
  const updown = (d) => (x) => (d(x) >= 0 ? C.up : C.down);
  /** Значение по ходу фраз: seg(q, начальное, [[k, значение, сек], …]). */
  const seg = (q, v, list) => { for (const [k, to, s] of list) v = mix(v, to, q(k, s || 1.2)); return v; };
  const spin = (q, a, w = 0.12) => a + Math.sin(Math.max(0, q.s(0)) * w * 2) * 0.35;
  const cub = F('cub'), cub1 = F('cub', 1), par = F('par'), par1 = F('par', 1);
  const WZ = (() => { const r = []; for (let x = -2.4; x < 2.4; x += 0.01) { const [a, b] = [F('wells', 1)(x), F('wells', 1)(x + 0.01)]; if (a * b < 0) { let [l, h] = [x, x + 0.01]; for (let i = 0; i < 50; i++) { const m = (l + h) / 2; if (F('wells', 1)(m) * a > 0) l = m; else h = m; } r.push((l + h) / 2); } } return r; })();
  const bowl = (x) => x * x / 2;
  const mark = (s, x, y, a, c, size = 34) => fade(a, () => text(s, x, y, { size, b: 700, c, al: 'center', bg: 1 }));

  /* =========================================================== часть 1 */
  const growth = [
    { hero: 1, t: 'Куда растёт функция', c: ['если чуть-чуть изменить вес', 'в одно число со знаком', 'именно в знаке', 'Люди видят минус', 'А она растёт', 'Давайте разберёмся'],
      h: [it(64, 250, 520, 0, 'Урок «Рост функции» · 3 части', { cls: 'sub' }),
        it(64, 330, 592, 1, 'Вырастет ошибка или уменьшится?', { cls: 'big' }),
        it(64, 400, 520, 2, R`$L'(w)=-3$`, { cls: 'f xl' }),
        it(64, 490, 520, 4, '«Минус — значит, не растёт»', { cls: 'big bad', out: 5 }),
        it(64, 490, 520, 5, 'Растёт. Только в другую сторону', { cls: 'big up' })],
      d(q) {
        const P = plot([660, 190, 540, 420], [-4.4, 4.4], [-1, 9.6]), f = bowl, s = Math.max(0, q.s(1));
        P.axes({ xl: 'w', yl: 'L' });
        P.curve(f, { c: C.ink, w: 5, k: q(0, 1.6) });
        const w = -3 + (s > 0 ? Math.sin(s * 2.2) * 0.35 * (1 - q(2, 1)) : 0);
        fade(q(5), () => P.curve(f, { a: -4.2, b: -3, c: C.up, w: 9 }));
        fade(q(2), () => P.slope(w, f(w), w, 120, { c: C.accent, w: 4 }));
        fade(q(1) * (1 - q(5)), () => { arrow([P.X(w) - 16, P.Y(-0.5)], [P.X(w) - 74, P.Y(-0.5)], { c: C.muted }); arrow([P.X(w) + 16, P.Y(-0.5)], [P.X(w) + 74, P.Y(-0.5)], { c: C.muted }); text('?', P.X(w), P.Y(-0.5), { al: 'center', size: 28, b: 700 }); });
        fade(q(5), () => arrow([P.X(-3) - 16, P.Y(-0.5)], [P.X(-3) - 100, P.Y(-0.5)], { c: C.up, w: 7 }));
        fade(q(0), () => P.dot(w, f(w), { r: 13, halo: 9, c: q(5) > 0.5 ? C.up : C.accent }));
      } },
    { t: 'Одна точка знает только свою высоту', c: ['Точка на оси', 'Точка на графике', 'А теперь закройте', 'Функция там растёт', 'Сказать нельзя', 'нужны соседи'],
      h: [it(850, 190, 370, 1, '<b>Точка на оси</b><br>место, где мы стоим: $x_0$'), it(850, 300, 370, 2, R`<b>Точка на графике</b><br>место и высота: $(x_0,\ f(x_0))$`), it(850, 420, 370, 4, 'Растёт или убывает?', { cls: 'big', out: 6 }), it(850, 480, 370, 5, 'Через точку проходят любые кривые', { out: 6 }), it(850, 430, 370, 6, 'Росту нужны соседи', { cls: 'big up' })],
      d(q) {
        const P = plot([70, 190, 700, 430], FN.cub.x, FN.cub.y), x = -1.6, y = cub(x);
        P.axes({ yl: 'f(x)' });
        const hid = q(3, 1.2) * (1 - q(6, 1));
        fade(1 - hid, () => P.curve(cub, { w: 5, k: q(0, 1.8) }));
        fade(hid * 0.9, () => { P.clip(() => { for (let i = -10; i < 26; i++) line([[70 + i * 34, 640], [70 + i * 34 + 240, 180]], { c: C.line, w: 7 }); }); });
        fade(q(5) * hid, () => { [0.9, -0.9, 0, 2.4, -2.4].forEach((k, i) => fade(ease(q.s(5) / 0.6 - i * 0.5), () => P.curve((t) => y + k * (t - x) + (i - 2) * 0.35 * (t - x) ** 2, { c: C.muted, w: 3.5, dash: [9, 8], a: x - 0.8, b: x + 0.9 }))); });
        fade(q(4) * (1 - q(5)), () => { P.text('?', x, y, 58, -44, { size: 52, b: 700, c: C.accent }); });
        fade(q(1), () => { P.dot(x, 0, { r: 9, c: C.accent }); P.text('x₀', x, 0, 0, 34, { size: 24, it: 1, f: 'serif', al: 'center', c: C.accent, bg: 1 }); });
        fade(q(2), () => { P.drop(x, y); P.dot(x, y, { r: 13, halo: 8, c: C.ink }); });
        fade(q(6), () => [[-0.3, C.down], [0.3, C.up]].forEach(([d, c]) => { P.drop(x + d, cub(x + d), { c, dash: [4, 6] }); P.dot(x + d, cub(x + d), { r: 10, c }); }));
      } },
    { t: 'Два соседа всё решают', c: ['Слева ниже', 'Сдвинемся дальше', 'А вот место', 'И место, где оба', 'Но соседи должны', 'Если шагнуть', 'и сделать неверный'],
      h: [it(850, 210, 370, 1, 'Слева ниже, справа выше<br><b class="up">растёт вправо →</b>', { cls: 'big2', out: 2 }), it(850, 210, 370, 2, 'Слева выше, справа ниже<br><b class="up">← растёт влево</b>', { cls: 'big2', out: 3 }), it(850, 210, 370, 3, 'Оба соседа ниже<br><b>это вершина</b>', { cls: 'big2', out: 4 }), it(850, 210, 370, 4, 'Оба соседа выше<br><b>это дно</b>', { cls: 'big2', out: 5 }), it(850, 210, 370, 5, 'Соседи должны быть <b>близкими</b>', { cls: 'big2' }), it(850, 330, 370, 7, 'Правый перепрыгнул вершину. Кажется, что мы на ней, а функция растёт вправо', { cls: 'bad' })],
      d(q) {
        const P = plot([70, 190, 700, 430], FN.cub.x, FN.cub.y);
        P.axes({ yl: 'f(x)' }); P.curve(cub, { w: 5, k: q(0, 1) });
        const x = seg(q, -1.6, [[2, 0, 1.6], [3, -1, 1.2], [4, 1, 1.6], [5, -1.6, 1.8]]), dl = seg(q, 0.45, [[6, 1.7, 2]]), y = cub(x);
        fade(q(1), () => { for (const s of [-1, 1]) { const a = x + s * dl, v = cub(a), c = v > y ? C.up : C.down; line([[P.X(x), P.Y(y)], [Math.max(70, P.X(a)), P.Y(y)]], { c: C.edge, w: 2, dash: [6, 6] }); if (P.Y(v) < 640) { arrow([P.X(a), P.Y(y)], [P.X(a), P.Y(v)], { c, w: 5 }); P.dot(a, v, { r: 10, c }); } else { arrow([Math.max(P.X(a), 80), P.Y(y)], [Math.max(P.X(a), 80), 632], { c, w: 5 }); } } });
        P.dot(x, y, { r: 14, halo: 8, c: C.ink });
      } },
    { t: 'Один склон, два имени', c: ['растёт, когда идём вправо', 'у склона два конца', 'Если вправо', 'влево он идёт вверх', 'это одно и то же', 'Просто мы смотрим'],
      h: [it(850, 200, 370, 1, '«Возрастает» — растёт, <b>когда идём вправо</b>'), it(850, 310, 370, 3, 'Вправо — вниз: <b class="down">убывает</b>', { cls: 'big2' }), it(850, 370, 370, 4, 'Влево — вверх: <b class="up">растёт влево</b>', { cls: 'big2' }), it(850, 480, 370, 5, 'убывает = растёт влево', { cls: 'chip' })],
      d(q) {
        const P = plot([70, 190, 700, 430], [-3, 3], [-0.6, 4.6]), f = (x) => 2 - 1.7 * Math.tanh(x * 0.75), up = (x) => 2 + 1.7 * Math.tanh(x * 0.75);
        P.axes({ yl: 'f(x)' });
        fade(1 - q(2), () => P.curve(up, { w: 5, k: q(0, 1.2), c: C.ink }));
        fade(q(1) * (1 - q(2)), () => { const u = (Math.max(0, q.s(1)) * 0.35) % 1, x = -2.4 + 4.8 * u; P.dot(x, up(x), { r: 13, halo: 8, c: C.up }); });
        fade(q(2), () => { P.curve(f, { w: 6 }); fade(1 - q(3), () => { P.dot(-2.6, f(-2.6), { r: 12, c: C.up }); P.dot(2.6, f(2.6), { r: 12, c: C.down }); }); });
        const run = (k, a, b, c) => fade(q(k), () => { const u = ease(q.s(k) / 1.6), x = mix(a, b, u); P.curve(f, { a: Math.min(a, x), b: Math.max(a, x) + 0.001, c, w: 9 }); arrow([P.X(x), P.Y(f(x)) - 40], [P.X(x) + (b > a ? 90 : -90), P.Y(f(x)) - 40], { c, w: 6 }); P.dot(x, f(x), { r: 13, c }); });
        if (q.s(4) < 0) run(3, -2.4, 2.4, C.down); else run(4, 2.4, -2.4, C.up);
      } },
    { t: 'Производная: наклон в одном числе', c: ['Сделаем маленький', 'Это средний наклон', 'Теперь будем уменьшать', 'Предел и есть', 'Для квадрата', 'Минус говорит', 'Шестёрка говорит'],
      h: [it(800, 180, 420, 1, R`$\dfrac{f(x+h)-f(x)}{h}$`, { cls: 'f xl' }), it(800, 290, 420, 2, 'средний наклон на шаге $h$'), it(800, 440, 420, 4, R`$f'(x)=\lim\limits_{h\to0}\dfrac{f(x+h)-f(x)}{h}$`, { cls: 'f', out: 5 }), it(800, 430, 420, 5, R`$f'(-3)=-6$`, { cls: 'f xl' }), it(800, 520, 420, 6, '<b class="up">минус</b> — растёт влево'), it(800, 566, 420, 7, '<b>шесть</b> — и круто')],
      d(q) {
        const P = plot([70, 180, 660, 440], [-4.2, 1.2], [-2, 17]), f = (x) => x * x, x = -3;
        P.axes({ yl: 'x²', xt: [-3] }); P.curve(f, { w: 5, k: q(0, 1.4) });
        const h = mix(2.2, 0.02, q(3, 5)), a = x + h, k = 2 * x + h;
        fade(q(1), () => { line([P.at(x, f(x)), P.at(a, f(x)), P.at(a, f(a))], { c: C.edge, w: 3, dash: [7, 6] }); if (h > 0.5) { P.text('h', x + h / 2, f(x), 0, -20, { it: 1, f: 'serif', al: 'center', c: C.muted }); } P.dot(a, f(a), { r: 9, c: C.down }); });
        fade(q(2), () => P.slope(x, f(x), k, 330, { c: q(4) > 0.5 ? C.accent : C.down, w: 4, r: [-0.25, 1] }));
        fade(q(2), () => { box(800, 340, 420, 70); text('h = ' + fix(h, 2), 824, 376, { f: 'mono', size: 24, c: C.muted }); text('наклон ' + fix(k, 2), 1196, 376, { f: 'mono', size: 26, b: 600, al: 'right' }); });
        P.dot(x, f(x), { r: 13, halo: 8, c: C.ink });
        fade(q(6), () => { const m = P.at(x, f(x)); arrow([m[0] - 10, m[1] - 34], [m[0] - 74, m[1] - 34 - 64], { c: C.up, w: 7 }); });
      } },
    { t: 'Функция растёт и в минус, и в плюс', c: ['наклон умножить на шаг', 'получается четыре случая', 'Плюс на плюс', 'Минус на минус', 'и шагнули влево', 'Вот почему функция', 'Знак производной'],
      h: [it(690, 180, 540, 1, R`$\Delta f\;\approx\;f'(x)\cdot\Delta x$`, { cls: 'f xl' }), it(690, 300, 540, 2, 'Знак прироста = знак наклона × знак шага', { out: 6 }), it(690, 372, 540, 3, '<b>+ на +</b>: функция <b class="up">выросла</b>', { cls: 'big2', out: 6 }), it(690, 424, 540, 4, '<b>− на −</b>: функция <b class="up">тоже выросла</b>', { cls: 'big2', out: 6 }), it(720, 610, 480, 6, 'Потери растут в обе стороны от дна', { out: 7 }), it(720, 610, 480, 7, 'Знак показывает туда, <b class="up">где больше</b>')],
      d(q) {
        const cs = [[1, 1, 3], [-1, -1, 4], [1, -1, 2], [-1, 1, 2]];
        cs.forEach(([k, s, cue], i) => fade(q(2, 0.6), () => {
          const x = 64 + (i % 2) * 292, y = 180 + Math.floor(i / 2) * 246, on = i < 2 ? q(cue) : 0, dimmed = i > 1 ? 1 - 0.55 * q(3) : 1;
          fade(dimmed, () => {
            box(x, y, 272, 226, { c: on > 0.4 ? C.up : C.line, w: on > 0.4 ? 3 : 1.5 });
            const cx = x + 136, cy = y + 88, u = i === 1 ? ease((q.s(5) + 0.2) / 1.2) : i === 0 ? ease(q.s(3) / 1.2) : ease((q.s(2) - 0.4) / 1.2), e = s * 78 * u;
            line([[cx - 104, cy + k * 52], [cx + 104, cy - k * 52]], { c: C.muted, w: 4 });
            const p = [cx + e, cy - k * e * 0.5], res = k * s > 0 ? C.up : C.down;
            line([[cx, cy], p], { c: res, w: 8 }); dot([cx, cy], { r: 8, c: C.ink }); dot(p, { r: 11, c: res });
            text((k > 0 ? '+' : '−') + ' · ' + (s > 0 ? '+' : '−') + '  =  ' + (k * s > 0 ? '+' : '−'), x + 24, y + 176, { f: 'mono', size: 25, b: 600 });
            text(k * s > 0 ? 'выросла' : 'упала', x + 24, y + 204, { size: 18, c: res });
          });
        }));
        const P = plot([720, 290, 480, 290], [-3.4, 3.4], [-0.5, 5.6]);
        fade(q(6), () => {
          P.axes({ xl: 'w', yl: 'L' }); P.curve(bowl, { w: 6, c: C.up }); P.dot(0, 0, { r: 10, c: C.ok });
          const u = ease(q.s(6) / 2.4); for (const s of [-1, 1]) { const x = s * mix(0.2, 2.6, u); arrow(P.at(x - s * 0.15, bowl(x) + 0.75), P.at(x + s * 0.55, bowl(x) + 0.75 + Math.abs(x) * 0.45), { c: C.up, w: 6 }); P.dot(x, bowl(x), { r: 11, c: C.up }); }
          fade(q(7), () => { text('L′ < 0', P.X(-2.2), P.Y(0.7), { f: 'mono', size: 22, al: 'center' }); text('L′ > 0', P.X(2.2), P.Y(0.7), { f: 'mono', size: 22, al: 'center' }); });
        });
      } },
    { t: 'Три знака, которые путают', c: ['Знак икса', 'Знак функции', 'Знак производной', 'икс отрицательный', 'а производная отрицательная', 'А теперь икс', 'Эти три факта'],
      h: [], d(q) {
        const P = plot([70, 190, 640, 430], FN.par.x, FN.par.y), x = seg(q, 3.6, [[4, -2, 1.4], [6, 0.5, 1.6]]), y = par(x), k = par1(x);
        P.axes({ yl: 'f(x)' }); P.curve(par, { w: 5, k: q(0, 1.4) }); P.drop(x, y);
        fade(q(3), () => P.slope(x, y, k, 110, { c: C.accent, w: 5 }));
        P.dot(x, 0, { r: 8, c: C.accent }); P.dot(x, y, { r: 13, halo: 8, c: C.ink });
        fade(q(3), () => { const s = Math.sign(k) || 1; arrow([P.X(x), 654], [P.X(x) + s * 96, 654], { c: C.up, w: 7 }); });
        [['x', 'где стоим', x, 1], ['f(x)', 'на какой высоте', y, 2], ['f′(x)', 'куда подъём', k, 3]].forEach(([n, s, v, c], i) => fade(q(c), () => {
          const Y = 190 + i * 146; box(780, Y, 440, 126, { c: q(7) > 0 ? C.accent : C.line });
          text(n, 804, Y + 44, { f: 'serif', it: 1, size: 32 }); text(s, 804, Y + 88, { size: 20, c: C.muted });
          text(num(v, 2), 1086, Y + 64, { f: 'mono', size: 28, al: 'right', c: C.muted });
          text(Math.abs(v) < 0.005 ? '0' : v > 0 ? '+' : '−', 1160, Y + 62, { size: 74, b: 700, al: 'center', c: v > 0 ? C.up : C.down });
        }));
      } },
    { t: 'Карта роста', c: ['Если производная положительна', 'Пройдём по кривой', 'Пока он над осью', 'Он пересёк ось', 'Снова пересёк', 'Так по одному'],
      h: [], d(q) {
        const P = plot([110, 170, 900, 235], FN.cub.x, [-4.4, 4.4]), Q = plot([110, 455, 900, 150], FN.cub.x, [-4, 12]);
        const x = q.s(2) < 0 ? -2.2 : seg(q, -2.2, [[2, -1.7, q.gap(2, 3)], [3, -1, q.gap(3, 4)], [4, 1, q.gap(4, 5)], [5, 2.2, q.gap(5, 6)]]), col = updown(cub1);
        P.axes({ yl: 'f' }); Q.axes({ yl: 'f ′' });
        P.curve(cub, { c: C.edge, w: 3 }); Q.curve(cub1, { c: C.edge, w: 3 });
        P.curve(cub, { a: -2.4, b: x, col, w: 7 }); Q.curve(cub1, { a: -2.4, b: x, col, w: 5 });
        line([[P.X(x), 160], [P.X(x), 612]], { c: C.muted, w: 2, dash: [5, 6] });
        fade(q(1), () => P.slope(x, cub(x), cub1(x), 80, { c: C.accent, w: 4 }));
        P.dot(x, cub(x), { r: 12, halo: 7, c: col(x) }); Q.dot(x, cub1(x), { r: 9, c: col(x) });
        fade(q(4), () => mark('вершина', P.X(-1), P.Y(2) - 32, 1, C.ink, 20)); fade(q(5), () => mark('дно', P.X(1), P.Y(-2) + 34, 1, C.ink, 20));
        const st = [[-2.4, -1, '+', 'растёт вправо', 2], [-1, 1, '−', 'растёт влево', 4], [1, 2.4, '+', 'растёт вправо', 5]];
        st.forEach(([a, b, s, w, k]) => fade(q(k), () => { const c = s === '+' ? C.up : C.down; box(P.X(a) + 4, 634, P.X(b) - P.X(a) - 8, 44, { c, r: 8 }); text(s + '  ' + w, (P.X(a) + P.X(b)) / 2, 657, { al: 'center', size: 20, c }); }));
        fade(q(1), () => { text('f ′ > 0', 1060, 480, { f: 'serif', it: 1, size: 26, c: C.up }); text('f ′ < 0', 1060, 590, { f: 'serif', it: 1, size: 26, c: C.down }); });
      } },
    { t: 'Скорость роста', c: ['круче, как экспонента', 'всё медленнее', 'За это отвечает', 'Хорошее обучение', 'Наклон отрицательный'],
      h: [it(64, 560, 330, 3, R`$f''>0$: наклон растёт`, { cls: 'f md' }), it(464, 560, 340, 3, R`$f''<0$: наклон убывает`, { cls: 'f md' }), it(864, 560, 360, 5, R`$L'<0,\quad L'\to 0$`, { cls: 'f md' })],
      d(q) {
        const mk = (b, xr, yr, f, d, k, xl, yl, name, a0, a1, back) => fade(q(k), () => {
          const P = plot(b, xr, yr); P.axes({ xl, yl }); P.curve(f, { w: 5, k: ease(q.s(k) / 1.5), c: back ? C.down : C.up });
          const u = 0.5 - 0.5 * Math.cos(Math.min(Math.PI, Math.max(0, q.s(k) - 0.8) * 0.55)), x = mix(a0, a1, u);
          P.slope(x, f(x), d(x), 74, { c: C.accent, w: 5 }); P.dot(x, f(x), { r: 11, c: C.ink });
          text(name, b[0], 184, { size: 24, b: 600 }); text('наклон ' + fix(d(x), 2), b[0], 520, { f: 'mono', size: 20, c: C.accent });
        });
        mk([74, 240, 290, 240], [-2, 2.2], [-0.5, 8.4], Math.exp, Math.exp, 1, 'x', '', 'Экспонента: всё круче', -1.8, 2);
        mk([474, 240, 290, 240], [0, 8], [-2.4, 2.6], (x) => (x > 0.05 ? Math.log(x) : NaN), (x) => 1 / x, 2, 'x', '', 'Логарифм: всё спокойнее', 0.25, 7.4);
        const L = (x) => 0.25 + 3 * Math.exp(-0.75 * x);
        mk([874, 240, 310, 240], [0, 7], [-0.3, 3.6], L, (x) => -2.25 * Math.exp(-0.75 * x), 4, 'шаг', 'L', 'Хорошее обучение', 0.15, 6.4, 1);
      } },
    { t: 'Обучение идёт против роста', c: ['идти против роста', 'к весу прибавляют', 'Производная отрицательна', 'Положительна', 'Никаких', 'А изменение потерь', 'Квадрат не бывает'],
      h: [it(790, 180, 440, 2, R`$w\;\leftarrow\;w+(-\eta\,L'(w))$`, { cls: 'f xl' }), it(790, 280, 440, 3, R`$L'<0$: <b class="down">вес идёт вправо →</b>`, { cls: 'big2' }), it(790, 330, 440, 4, R`$L'>0$: <b class="down">← вес идёт влево</b>`, { cls: 'big2' }), it(790, 392, 440, 5, 'Знак всё делает сам'), it(790, 460, 440, 6, R`$\Delta L\;\approx\;-\eta\,(L'(w))^2$`, { cls: 'f xl' }), it(790, 560, 440, 7, 'Квадрат не отрицателен: маленький шаг <b class="down">ведёт вниз</b>')],
      d(q) {
        const P = plot([70, 180, 640, 440], [-4.2, 4.2], [-0.8, 8.6]); P.axes({ xl: 'w', yl: 'L' }); P.curve(bowl, { w: 5, k: q(0, 1.4) });
        const go = (x0, k) => { const s = q.s(k); let x = x0; const n = Math.max(0, (s - 0.5) / 1.1); for (let i = 0; i < 7; i++) { const u = ease(n - i), nx = x - 0.3 * x; if (n > i) { arrow(P.at(x, bowl(x) + 0.1), P.at(mix(x, nx, u), bowl(mix(x, nx, u)) + 0.1), { c: C.down, w: 4, h: 13 }); P.dot(x, bowl(x), { r: 6, c: C.edge }); } if (n > i) x = mix(x, nx, u); } return x; };
        fade(q(1) * (1 - q(3) * 0), () => { const x = -3.4; arrow(P.at(x + 0.05, bowl(x) + 1.1), P.at(x - 0.6, bowl(x) + 2.6), { c: C.up, w: 6 }); P.text('рост', x, bowl(x), 20, -78, { size: 20, c: C.up }); });
        const a = go(-3.4, 3), b = go(3.4, 4);
        P.dot(a, bowl(a), { r: 13, halo: 8, c: C.ink }); fade(q(4), () => P.dot(b, bowl(b), { r: 13, halo: 8, c: C.ink }));
        fade(q(7), () => P.dot(0, 0, { r: 9, c: C.ok }));
      } },
    { t: 'Главное из первой части', c: ['Рост — это сравнение', 'Знак производной', 'величина — крутизну', 'Место, высота', 'А обучение всегда', 'Остаётся вопрос'],
      h: [it(64, 190, 640, 1, 'Рост — это сравнение <b>с соседями</b>', { cls: 'li' }), it(64, 262, 640, 2, 'Знак $f\'$ — <b class="up">сторона роста</b>', { cls: 'li' }), it(64, 334, 640, 3, 'Величина $|f\'|$ — <b>крутизна</b>', { cls: 'li' }), it(64, 406, 640, 4, 'Место, высота и наклон — три разные вещи', { cls: 'li' }), it(64, 478, 640, 5, 'Обучение идёт <b class="down">против роста</b>', { cls: 'li' }), it(800, 580, 420, 6, 'А если указателя нет?', { cls: 'big' })],
      d(q) {
        const P = plot([800, 200, 400, 340], FN.cub.x, FN.cub.y); P.axes(); P.curve(cub, { col: updown(cub1), w: 5, k: q(0, 2) });
        const x = seg(q, -1.9, [[1, -1.6, 1], [4, 0.2, 3], [5, 0.9, 3], [6, 1, 1]]); P.slope(x, cub(x), cub1(x), 80, { c: C.accent, w: 5 }); P.dot(x, cub(x), { r: 13, halo: 8 + 5 * q(6), c: C.ink });
        fade(q(6), () => { P.dot(-1, 2, { r: 10, c: C.bad }); P.text('f ′ = 0', -1, 2, 0, -38, { f: 'serif', it: 1, size: 24, al: 'center', c: C.bad }); P.text('f ′ = 0', 1, -2, 0, 40, { f: 'serif', it: 1, size: 24, al: 'center', c: C.bad }); });
      } },
  ];

  /* =========================================================== часть 2 */
  const at3 = (q, list, f) => list.forEach((a, i) => f(a, 64 + i * 394, i));
  const lens = (id, z, b, q0) => {
    const A = G.ATLAS[id], s = 10 ** -z, P = plot(b, [-1.3 * s, 1.3 * s], A.span ? A.span : [-1.3 * s, 1.3 * s]);
    return { A, P, s };
  };
  const points = [
    { hero: 1, t: 'Обучение остановилось', c: ['Производная почти ноль', 'Это победа', 'дойти до дна', 'на ровном плато', 'на вершине', 'Во всех трёх', 'придётся снова'],
      h: [it(64, 262, 520, 1, R`$L'(w)\approx 0$`, { cls: 'f xl' }), it(64, 345, 520, 2, 'Это победа?', { cls: 'big' })],
      d(q) {
        const P = plot([660, 130, 540, 210], [0, 10], [-0.2, 3.4]); fade(1, () => { P.axes({ xl: 'шаг', yl: 'L' }); P.curve((x) => 0.9 + 2.2 * Math.exp(-x * 0.9), { c: C.down, w: 5, k: q(0, 3) }); });
        const T = [['дно', (x) => x * x * 0.8, 3, C.ok], ['плато', (x) => Math.max(0, Math.abs(x) - 1) ** 2 * (x < 0 ? 0.9 : -0.9), 4, C.accent], ['вершина', (x) => -x * x * 0.8, 5, C.bad]];
        at3(q, T, ([n, f, k, c], x) => fade(q(k), () => {
          box(x, 410, 364, 250, { c: q(7) > 0.5 ? C.accent : C.line }); const S = plot([x + 30, 440, 304, 150], [-1.7, 1.7], n === 'дно' ? [-0.5, 2.3] : n === 'плато' ? [-0.7, 0.7] : [-2.3, 0.5]);
          S.curve(f, { w: 5 }); fade(q(6), () => S.slope(0, 0, 0, 90, { c: C.accent, w: 4 }));
          let e = 0; if (n === 'вершина') e = Math.max(0, Math.min(1.4, (q.s(5) - 1.8) * 0.5)) * (1 - q(6)); S.dot(e, f(e), { r: 12, c });
          fade(q(7), () => [-0.7, 0.7].forEach((d) => S.dot(d, f(d), { r: 8, c: f(d) > 0.001 ? C.up : f(d) < -0.001 ? C.down : C.muted })));
          text(n, x + 30, 632, { size: 24, b: 600, c }); fade(q(6), () => text('L′ = 0', x + 334, 632, { f: 'mono', size: 20, c: C.accent, al: 'right' }));
        }));
      } },
    { t: 'Минимум и максимум', c: ['Максимум — место', 'Первое', 'а минимум — величина', 'Второе', 'где-то далеко', 'Третье'],
      h: [it(850, 190, 380, 0, '<b class="down">Минимум</b> — рядом нет точек ниже'), it(850, 260, 380, 1, '<b class="up">Максимум</b> — рядом нет точек выше'), it(850, 350, 380, 2, 'Точка $w^*$ — это веса', { cls: 'li' }), it(850, 405, 380, 3, 'Минимум $L(w^*)$ — величина', { cls: 'li' }), it(850, 460, 380, 4, 'Локальный — лучший среди соседей', { cls: 'li' }), it(850, 540, 380, 6, 'Минимум не обязан быть нулём', { cls: 'li' })],
      d(q) {
        const f = (x) => F('wells')(-x) + 2.1, P = plot([70, 190, 700, 430], [-2.4, 2.4], [-0.4, 4]), [a, b, c] = WZ.map((z) => -z).reverse(), w = [a, b, c];
        P.axes({ xl: 'w', yl: 'L' }); P.curve(f, { w: 5, k: q(0, 1.6) });
        const nb = (x, k, c1, s) => fade(q(k), () => { P.curve(f, { a: x - 0.4, b: x + 0.4, c: c1, w: 9 }); P.dot(x, f(x), { r: 13, halo: 8, c: c1 }); });
        nb(w[0], 0, C.down); nb(w[1], 1, C.up);
        fade(q(2), () => { P.drop(w[0], f(w[0])); P.dot(w[0], 0, { r: 9, c: C.accent }); P.text('w*', w[0], 0, 0, 34, { it: 1, f: 'serif', al: 'center', size: 26, c: C.accent }); });
        fade(q(3), () => { line([P.at(w[0], f(w[0])), P.at(0, f(w[0]))], { c: C.ok, w: 3, dash: [7, 6] }); P.dot(0, f(w[0]), { r: 9, c: C.ok }); P.text('L(w*) = ' + fix(f(w[0]), 2), 0, f(w[0]), -14, 22, { f: 'mono', size: 20, c: C.ok, al: 'right' }); });
        fade(q(4), () => P.text('локальный', w[0], f(w[0]), 0, 62, { al: 'center', size: 21, c: C.down, bg: 1 }));
        fade(q(5), () => { P.dot(w[2], f(w[2]), { r: 14, halo: 9, c: C.ok }); P.text('ещё ниже', w[2], f(w[2]), 0, 42, { al: 'center', size: 21, c: C.ok, bg: 1 }); });
      } },
    atlas('Атлас: гладкие точки', ['Вот обычная точка', 'Вот гладкий минимум', 'Увеличиваем', 'А вот максимум', 'горизонтальный перегиб', 'слева ниже', 'растёт дальше'],
      [[0, 'grow', 'обычная точка', 'под лупой наклонная прямая'], [2, 'min', 'гладкий минимум', 'под лупой горизонтальная прямая'], [4, 'max', 'гладкий максимум', 'под лупой та же прямая!'], [5, 'terrace', 'горизонтальный перегиб', R`$f'=0$, но слева ниже, справа выше`]],
      (q) => { const s = q.s(5) >= 0 ? [q.s(5), 1.1] : q.s(4) >= 0 ? [q.s(4) - 1.4, 1.4] : q.s(2) >= 0 ? [q.s(3), 1.4] : [q.s(1) - 0.8, 1.3]; return s[1] * ease(s[0] / 2.6); }),
    atlas('Атлас: острые точки', ['Излом', 'Увеличивайте', 'Плато', 'Скачок', 'И край', 'Наклон справа'],
      [[0, 'kink', 'излом', 'слева −1, справа +1: производной нет, минимум есть'], [3, 'plateau', 'плато', 'вокруг ровно, идти некуда'], [4, 'jump', 'скачок', 'значение прыгает'], [5, 'edge', 'край', 'слева функции нет; наклон 1, а ниже спуститься нельзя']],
      (q) => (q.s(3) < 0 ? 1.8 * ease(q.s(2) / 4) : 0)),
    { t: 'Теорема Ферма: почему там ноль', c: ['Предположим', 'справа есть точки выше', 'а слева', 'Противоречие', 'Остаётся ноль', 'Приговор выносит', 'Минус сменился', 'Плюс сменился', 'Знак не сменился'],
      h: [it(850, 200, 380, 1, R`Пусть $f'(x_0)>0$`, { cls: 'big2', out: 6 }), it(850, 260, 380, 2, '<span class="up">справа выше</span>', { cls: 'big2', out: 6 }), it(850, 310, 380, 3, '<span class="down">слева ниже</span>', { cls: 'big2', out: 6 }), it(850, 380, 380, 4, 'Не минимум и не максимум', { cls: 'big bad', out: 6 }), it(850, 510, 380, 5, R`$f'(x_0)=0$`, { cls: 'f xl', out: 6 }), it(64, 180, 1100, 6, 'Ноль — подозреваемый. Приговор выносит <b>смена знака</b>', { cls: 'big2' })],
      d(q) {
        fade(1 - q(6), () => {
          const P = plot([70, 200, 700, 420], [-2, 2], [-2.2, 2.2]), k = mix(0.9, 0, q(5, 1.4)), f = (x) => k * x + 0.35 * x * x * mix(1, -1.6, q(5, 1.4)); P.axes({ y: false }); P.curve(f, { w: 5, k: q(0, 1.2) });
          fade(q(1), () => P.slope(0, 0, k, 150, { c: C.accent, w: 5 }));
          fade(q(2) * (1 - q(5)), () => { P.curve(f, { a: 0, b: 0.8, c: C.up, w: 9 }); P.dot(0.8, f(0.8), { r: 11, c: C.up }); }); fade(q(3) * (1 - q(5)), () => { P.curve(f, { a: -0.8, b: 0, c: C.down, w: 9 }); P.dot(-0.8, f(-0.8), { r: 11, c: C.down }); });
          P.dot(0, 0, { r: 13, halo: 8, c: C.ink });
        });
        at3(q, [['минимум', (x) => x * x, '−', '+', 7, C.ok, [-0.4, 2.4]], ['максимум', (x) => -x * x, '+', '−', 8, C.up, [-2.4, 0.4]], ['насквозь', (x) => x ** 3, '+', '+', 9, C.muted, [-2.4, 2.4]]], ([n, f, a, b, k, c, yr], x) => fade(q(6) * mix(0.35, 1, q(k)), () => {
          box(x, 250, 364, 400, { c: q(k) > 0.5 ? c : C.line, w: 2 }); const P = plot([x + 32, 290, 300, 190], [-1.6, 1.6], yr), d = (t) => (f(t + 1e-4) - f(t - 1e-4));
          P.curve(f, { col: updown(d), w: 6 }); const u = mix(-1.25, 1.25, ease(q.s(k) / 2.4)); P.slope(u, f(u), d(u) / 2e-4, 60, { c: C.accent, w: 4 }); P.dot(u, f(u), { r: 11, c: C.ink });
          text(a, x + 96, 538, { size: 56, b: 700, al: 'center', c: a === '+' ? C.up : C.down }); arrow([x + 142, 538], [x + 222, 538], { c: C.muted, w: 4 }); text(b, x + 268, 538, { size: 56, b: 700, al: 'center', c: b === '+' ? C.up : C.down }); text(n, x + 182, 610, { size: 26, b: 600, al: 'center', c });
        }));
      } },
    { t: 'Спросить вторую производную', c: ['гладкая функция похожа', 'Вторая производная положительна', 'Отрицательна', 'А если она тоже', 'следующие производные', 'Чётный номер', 'Нечётный'],
      h: [it(850, 190, 380, 1, R`$f(x)\approx f(a)+\tfrac12 f''(a)(x-a)^2$`, { cls: 'f md' }), it(850, 290, 380, 2, R`$f''>0$ — <b class="ok">минимум</b>`, { cls: 'big2' }), it(850, 345, 380, 3, R`$f''<0$ — <b class="up">максимум</b>`, { cls: 'big2' }), it(850, 400, 380, 4, R`$f''=0$ — парабола молчит`, { cls: 'big2' }), it(850, 490, 380, 6, 'первая ненулевая — чётная: экстремум', { cls: 'li' }), it(850, 560, 380, 7, 'нечётная: экстремума нет', { cls: 'li' })],
      d(q) {
        const st = q.s(7) >= 0 ? ['cube', 0, 7, 'x³: первая ненулевая — третья'] : q.s(4) >= 0 ? ['quart', 0, 4, 'x⁴: первая ненулевая — четвёртая'] : q.s(3) >= 0 ? ['cub', -1, 3, ''] : ['cub', 1, 0, ''], [id, a, k, n] = st, f = FN[id].d;
        fade(q(k, 0.5), () => {
          const P = plot([70, 190, 700, 430], FN[id].x, FN[id].y); P.axes({ xt: a ? [a] : [] }); P.curve(f[0], { w: 5, k: k ? 1 : q(0, 1.2) });
          const s = f[2](a), g2 = (x) => f[0](a) + s / 2 * (x - a) ** 2, r = 1.7 * ease((k ? q.s(k) - 0.3 : q.s(1)) / 1.6);
          if (r > 0.01) P.curve(g2, { a: a - r, b: a + r, c: s > 0 ? C.ok : s < 0 ? C.up : C.muted, w: 5, dash: [12, 8] });
          P.dot(a, f[0](a), { r: 13, halo: 8, c: C.ink });
          if (n) text(n, 90, 656, { size: 22, c: C.muted }); else text('f ″ = ' + num(s), P.X(a), P.Y(f[0](a)) + (s > 0 ? 44 : -44), { f: 'serif', it: 1, size: 26, al: 'center', c: s > 0 ? C.ok : C.up });
        });
      } },
    { t: 'Точка перегиба', c: ['была чашей', 'стала куполом', 'Она совсем не обязана', 'У сигмоиды', 'там она растёт быстрее', 'До перегиба', 'после него'],
      h: [it(850, 210, 380, 0, 'Меняется <b>изгиб</b>', { cls: 'big2' }), it(850, 290, 380, 1, R`чаша: $f''>0$`, { cls: 'ok' }), it(850, 340, 380, 2, R`купол: $f''<0$`, { cls: 'up' }), it(850, 420, 380, 3, 'Не обязана быть остановкой'), it(850, 468, 380, 5, R`$\sigma'(0)=0{,}25$ — самый большой наклон`)],
      d(q) {
        const P = plot([70, 180, 700, 240], [-6, 6], [-0.1, 1.15]), S = plot([70, 480, 700, 130], [-6, 6], [-0.02, 0.29]), f = F('sig'), d = F('sig', 1);
        P.axes({ yl: 'σ(x)' }); P.curve(f, { w: 5, k: q(0, 1.4) });
        fade(q(1), () => P.curve(f, { a: -6, b: 0, c: C.ok, w: 7 })); fade(q(2), () => P.curve(f, { a: 0, b: 6, c: C.up, w: 7 }));
        const x = q.s(6) < 0 ? 0 : seg(q, -5, [[6, 0, q.gap(6, 7)], [7, 5, 2.6]]);
        fade(q(4), () => { S.axes({ yl: 'σ′(x)' }); S.curve(d, { w: 4, c: C.accent, k: ease(q.s(4) / 1.6) }); });
        fade(q(3), () => P.slope(x, f(x), d(x), 110, { c: C.accent, w: 5 })); P.dot(x, f(x), { r: 13, halo: 8, c: C.ink }); fade(q(5), () => S.dot(x, d(x), { r: 10, c: C.accent }));
        fade(q(6), () => text(q.s(7) < 0 ? 'рост ускоряется' : 'рост замедляется', 850, 588, { size: 28, b: 600, c: q.s(7) < 0 ? C.ok : C.up }));
      } },
    { t: 'Изломы в нейросетях', c: ['модуль ошибки', 'функция релу', 'порог у потерь', 'Наклон слева', 'нужны только знаки', 'А программа', 'Для релу'],
      h: [it(64, 610, 1150, 5, 'Признаку экстремума хватает знаков по сторонам', { cls: 'big2', out: 6 }), it(64, 610, 1150, 6, 'Программа берёт одно из допустимых чисел', { cls: 'big2', out: 7 }), it(64, 610, 1150, 7, R`$\mathrm{ReLU}'(0)$ обычно считают равной $0$`, { cls: 'big2' })],
      d(q) {
        at3(q, [['|e|', 'модуль ошибки', Math.abs, -1, 1, 1, 0, 'минимум'], ['ReLU(z)', 'активация', (x) => Math.max(0, x), 0, 1, 2, 0, 'не экстремум'], ['max(0, 1 − m)', 'потери с запасом', (x) => Math.max(0, 1 - x), -1, 0, 3, 1, 'не экстремум']], ([n, s, f, l, r, k, x0, v], x, i) => fade(q(k), () => {
          box(x, 180, 364, 400); const P = plot([x + 40, 280, 284, 170], [x0 - 1.6, x0 + 1.6], [-0.3, 1.7]); P.axes({ y: false, xl: ['e', 'z', 'm'][i] }); P.curve(f, { w: 5 });
          text(n, x + 28, 216, { f: 'serif', it: 1, size: 28 }); text(s, x + 28, 250, { size: 19, c: C.muted });
          fade(q(4), () => { P.slope(x0, f(x0), l, 100, { c: l < 0 ? C.down : C.muted, w: 6, r: [-1, 0] }); P.slope(x0, f(x0), r, 100, { c: r > 0 ? C.up : C.muted, w: 6, r: [0, 1] }); text(num(l), x + 90, 508, { f: 'mono', size: 34, b: 600, al: 'center', c: l ? C.down : C.muted }); text(num(r), x + 274, 508, { f: 'mono', size: 34, b: 600, al: 'center', c: r ? C.up : C.muted }); });
          fade(q(5), () => text(v, x + 182, 552, { size: 20, al: 'center', c: v === 'минимум' ? C.ok : C.muted }));
          P.dot(x0, f(x0), { r: 12, c: C.ink });
        }));
      } },
    { t: 'Края отрезка и дно, которого нет', c: ['Среди нулей', 'Вот функция', 'самая высокая', 'А если концы', 'Так бывает', 'Бинарная', 'но не достигает', 'Дна нет'],
      h: [it(850, 190, 380, 1, R`нули $f'$`, { cls: 'li', out: 5 }), it(850, 240, 380, 1, 'изломы', { cls: 'li', out: 5 }), it(850, 290, 380, 1, 'два конца', { cls: 'li', out: 5 }), it(850, 370, 380, 3, R`$f(3)=18$, а $f'(3)=24$`, { cls: 'f', out: 5 }), it(850, 440, 380, 4, 'Без концов наибольшего значения <b>нет</b>', { cls: 'bad', out: 5 }), it(850, 210, 380, 6, R`$L=-\ln\sigma(z)$`, { cls: 'f xl' }), it(850, 300, 380, 7, 'Всё ближе к нулю, но не ноль', { cls: 'big2' }), it(850, 400, 380, 8, 'Веса могут расти без конца', { cls: 'bad big2' })],
      d(q) {
        fade(1 - q(5), () => {
          const P = plot([90, 190, 680, 440], [-2.6, 3.5], [-5, 20]); P.axes({ xt: [3], yl: 'x³ − 3x' }); P.text('−2', -2, 0, 0, -22, { size: 17, f: 'mono', c: C.muted, al: 'center' }); P.curve(cub, { c: C.edge, w: 3 });
          fade(q(2), () => P.curve(cub, { a: -2, b: 3, w: 6, k: ease(q.s(2) / 1.8) }));
          const op = q(4); fade(q(1), () => { [-1, 1].forEach((x) => P.dot(x, cub(x), { r: 11, c: C.accent })); });
          fade(q(2), () => [-2, 3].forEach((x) => P.dot(x, cub(x), { r: 12, c: x === 3 ? C.up : C.down, open: op > 0.5 })));
          fade(q(3), () => { P.slope(3, 18, 24, 60, { c: C.up, w: 4, r: [-1, 0.6] }); P.text(op > 0.5 ? '18 не достигается' : 'наибольшее: 18', 3, 18, -26, -4, { al: 'right', size: 22, b: 600, c: op > 0.5 ? C.bad : C.up }); });
        });
        fade(q(5), () => {
          const P = plot([90, 200, 680, 400], [-4, 9], [-0.3, 4.4]), f = F('bce'); P.axes({ xl: 'z', yl: 'L' }); P.curve(f, { w: 5, c: C.down, k: ease(q.s(5) / 2) });
          const z = Math.min(8.6, -2.6 + Math.max(0, q.s(6)) * 0.95); P.dot(z, f(z), { r: 13, halo: 8, c: C.ink }); fade(q(7), () => { arrow([P.X(z), P.Y(f(z)) - 34], [P.X(z) + 64, P.Y(f(z)) - 34], { c: C.down, w: 6 }); });
          text('L = ' + f(z).toFixed(4).replace('.', ','), 440, 250, { f: 'mono', size: 28, c: C.ink });
        });
      } },
    { t: 'Назовите точку', c: ['Сначала спросите', 'Если есть', 'Если касательная', 'Десять верных'],
      h: [it(700, 600, 520, 4, '<a href="../../articles/critical-points/index.html#practice" target="_blank" rel="noopener">Открыть тренировку в статье →</a>', { cls: 'chip' })],
      d(q) {
        const qs = [['cub', -1.7, 1], ['wells', WZ[1], 0], ['cos', 1.4, 1]], s = Math.max(0, q.s(0)), i = Math.min(2, Math.floor(s / 6.5)), u = s - i * 6.5, [id, x] = qs[i], f = FN[id];
        fade(ease(u / 0.5), () => { const P = plot([70, 200, 540, 400], f.x, f.y); P.axes(); P.curve(f.d[0], { w: 5, k: ease(u / 1.2) }); P.dot(x, f.d[0](x), { r: 14, halo: 9, c: C.accent }); fade(ease((u - 2.6) / 0.6), () => { P.slope(x, f.d[0](x), f.d[1](x), 100, { c: C.accent, w: 4 }); }); fade(ease((u - 3.4) / 0.6), () => text(['растёт вправо', 'максимум', 'растёт влево'][i], 340, 650, { size: 28, b: 600, al: 'center', c: C.ok })); });
        const node = (x0, y, w, t, k, c) => fade(q(k), () => { box(x0, y, w, 74, { c: c || C.line, w: 2 }); text(t, x0 + w / 2, y + 38, { al: 'center', size: 22, b: 600 }); });
        const ln = (a, b, k, t) => fade(q(k), () => { arrow(a, b, { c: C.edge, w: 3 }); if (t) text(t, (a[0] + b[0]) / 2 + 12, (a[1] + b[1]) / 2, { size: 18, c: C.muted, bg: 1 }); });
        node(780, 190, 340, 'Есть ли наклон?', 1, C.accent);
        ln([860, 264], [810, 340], 2, 'да'); node(680, 344, 250, 'Сторона роста', 2, C.up);
        ln([1040, 264], [1090, 340], 3, 'ровная'); node(960, 344, 270, 'Обе стороны', 3, C.accent);
        ln([1095, 418], [1095, 462], 3); fade(q(3), () => { box(960, 466, 270, 74); text('дно · вершина · полка', 1095, 504, { al: 'center', size: 20 }); });
      } },
    { t: 'Главное из второй части', c: ['Отвечают соседи', 'Минимум бывает', 'А иногда дна', 'До сих пор', 'У настоящей', 'И там появляется', 'седлом'],
      h: [it(64, 190, 620, 0, R`$f'=0$ — вопрос, а не ответ`, { cls: 'li' }), it(64, 262, 620, 1, R`Отвечают соседи, смена знака или $f''$`, { cls: 'li' }), it(64, 334, 620, 2, 'Минимум бывает и без производной', { cls: 'li' }), it(64, 406, 620, 3, 'Иногда дна не существует', { cls: 'li' }), it(64, 500, 620, 4, 'Был один вес, <b>а их миллионы</b>', { cls: 'big2' }), it(780, 620, 440, 7, 'Седло', { cls: 'big up mid' })],
      d(q) {
        fade(1 - q(5), () => { const P = plot([790, 230, 390, 300], [-2, 2], [-1, 3.6]); P.axes(); P.curve((x) => x * x, { w: 5, k: q(0, 1.4) }); P.dot(0, 0, { r: 13, halo: 8, c: C.ok }); });
        fade(q(5), () => surf([700, 150, 540, 460], (x, y) => x * x - y * y, [-1.4, 1.4], [-1.4, 1.4], [-2, 2], { yaw: spin(q, 0.3, 0.2), base: 0.3, disc: 1 }).path((t) => [mix(-1.35, 1.35, t), 0], { c: C.up, al: q(6), w: 6 }).path((t) => [0, mix(-1.35, 1.35, t)], { c: C.down, al: q(6), w: 6 }).dot(0, 0, { r: 12, c: C.ink }).draw());
      } },
  ];
  /** Слайд атласа: слева кривая с лупой, справа — то, что видно под увеличением. */
  function atlas(t, c, list, zoom) {
    return { t, c, h: list.map(([k, , n, s], i) => it(700, 600, 520, k, '<b>' + n + '</b>: ' + s, { out: list[i + 1] && list[i + 1][0] })),
      d(q) {
        let cur = list[0]; for (const l of list) if (q.s(l[0]) >= 0) cur = l;
        const [k, id] = cur, A = G.ATLAS[id], z = Math.max(0, zoom(q)), s = 0.9 * 10 ** -z, a = k ? q(k, 0.5) : 1, col = id === 'kink' || id === 'edge' ? C.ok : id === 'min' ? C.ok : id === 'max' ? C.up : id === 'jump' ? C.bad : C.accent;
        const seg2 = (P, w) => { if (A.cut) { P.curve(A.f, { w, a: P.xr[0], b: -1e-6 }); P.curve(A.f, { w, a: 0, b: P.xr[1] }); } else P.curve(A.f, { w, n: 400 }); };
        fade(a, () => {
          const yr = id === 'jump' ? [-1.2, 1.9] : [-1.45, 1.65], P = plot([70, 200, 480, 440], [-1.5, 1.5], yr); P.axes(); seg2(P, 5);
          if (A.dom) fade(0.5, () => { box(70, 200, P.X(0) - 72, 440, { r: 0, c: C.line, fill: '#0E1626' }); text('функции нет', (70 + P.X(0)) / 2, 236, { size: 20, c: C.muted, al: 'center' }); });
          const L = [820, 190, 370, 370], y0 = A.f(0), Q = plot(L, [-s, s], [y0 - s, y0 + s]);
          const rw = Math.max(10, P.X(s) - P.X(0)), rh = Math.max(10, P.Y(0) - P.Y(s)); line([[P.X(0) + rw, P.Y(y0) - rh], [L[0], L[1]]], { c: C.edge, w: 1.5, dash: [5, 6] }); line([[P.X(0) + rw, P.Y(y0) + rh], [L[0], L[1] + L[3]]], { c: C.edge, w: 1.5, dash: [5, 6] });
          box(P.X(0) - rw, P.Y(y0) - rh, rw * 2, rh * 2, { r: 6, fill: null, c: C.accent, w: 2.5 });
          box(...L, { c: C.accent, w: 2.5, r: 14 }); seg2(Q, 7); if (A.cut) { Q.dot(0, 0, { r: 9, c: C.muted, open: 1 }); P.dot(0, 0, { r: 8, c: C.muted, open: 1 }); }
          Q.dot(0, y0, { r: 14, c: col }); P.dot(0, y0, { r: 10, c: col });
          text('× ' + num(10 ** z, z > 0.7 ? 0 : 1), L[0] + L[2] - 16, L[1] + L[3] - 26, { f: 'mono', size: 22, al: 'right', c: C.accent, bg: 1 });
          if (id === 'terrace') { fade(q(6), () => { P.dot(-0.8, A.f(-0.8), { r: 9, c: C.down }); P.dot(0.8, A.f(0.8), { r: 9, c: C.up }); }); fade(q(7), () => arrow(P.at(0.75, 0.75), P.at(1.02, 1.3), { c: C.up, w: 6 })); }
          if (id === 'edge') fade(q(6), () => P.slope(0, 0, 1, 130, { c: C.up, w: 6, r: [0.12, 1], arrow: 1 }));
        });
      } };
  }

  /* =========================================================== часть 3 */
  const rav = G.FXY.ravine, sad = G.FXY.saddle, quad = (a, b, c) => (x, y) => (a * x * x + 2 * b * x * y + c * y * y) / 2;
  const HES = { min: [1.6, 0, 1], max: [-1.6, 0, -1], saddle: [1.6, 0, -1.4], trap: [1, 1.6, 1], valley: [1, 1, 1] };
  const RUN = { near: G.descend(0.1, 0.1, 0.1, 90), ridge: G.descend(1, -1, 0.1, 160), off: G.descend(1, -1.01, 0.1, 160) };
  const NLV = [0.02, 0.1, 0.25, 0.49, 0.8, 1.3, 2.2, 3.6];
  function net(q, run, m, col = C.down) {
    const P = plot([90, 180, 450, 450], [-2, 2], [-2, 2]), n = run.length - 1, i = clamp(m, 0, n), a = Math.floor(i), b = Math.min(n, a + 1), u = i - a, w = [mix(run[a].u, run[b].u, u), mix(run[a].v, run[b].v, u)];
    P.axes({ xl: 'u', yl: 'v' }); levels(P, NET.f, NLV, 'net');
    for (const s of [-1, 1]) P.curve((x) => (x * s > 0.02 ? 1 / x : NaN), { c: C.ok, w: 5 });
    line(run.slice(0, a + 1).map((p) => P.at(p.u, p.v)).concat([P.at(...w)]), { c: col, w: 6 }); P.dot(0, 0, { r: 9, c: C.bad }); P.dot(run[0].u, run[0].v, { r: 7, c: C.muted }); P.dot(...w, { r: 13, halo: 7, c: C.ink });
    const S = plot([680, 220, 520, 300], [0, n], [-0.04, 0.95 > run[0].L ? 0.62 : run[0].L * 1.08]); S.axes({ xl: 'шаг', yl: 'L' });
    line([S.at(0, 0.5), S.at(n, 0.5)], { c: C.bad, w: 2, dash: [6, 7] }); text('высота седла 0,5', S.X(n), S.Y(0.5) - 18, { size: 18, al: 'right', c: C.bad });
    line(run.slice(0, a + 1).map((p, j) => S.at(j, p.L)).concat([S.at(i, NET.f(...w))]), { c: col, w: 5 }); S.dot(i, NET.f(...w), { r: 10, c: C.ink });
    text('шаг ' + Math.round(i) + '   L = ' + fix(NET.f(...w), 3), 1200, 190, { f: 'mono', size: 21, al: 'right', c: C.muted });
    return { P, S };
  }
  const land = [
    { hero: 1, t: 'От кривой к поверхности', c: ['тысячи и миллионы', 'Потери становятся', 'бесконечно многие', 'растёт в каком направлении', 'по одним дорогам', 'по другим'],
      h: [it(64, 260, 500, 1, 'Весов — миллионы', { cls: 'big2', out: 4 }), it(64, 320, 500, 3, 'Дорог из точки — бесконечно много', { out: 4 }), it(64, 280, 500, 4, 'Растёт <b class="up">в каком направлении?</b>', { cls: 'big' }), it(64, 410, 500, 5, '<b class="up">одни дороги</b> — вверх', { cls: 'big2' }), it(64, 460, 500, 6, '<b class="down">другие</b> — вниз', { cls: 'big2' })],
      d(q) {
        const f = (x, y) => Math.sin(x * 1.3) * 0.9 + Math.cos(y * 1.2) * 0.7 + 0.12 * x * x, ya = spin(q, 0.6, 0.12);
        fade(1 - q(2), () => { const P = plot([650, 200, 540, 380], [-2.2, 2.2], [-1.2, 2.6]); P.axes({ xl: 'w', yl: 'L' }); P.curve((x) => f(x, 0), { w: 5, k: q(0, 1.6) }); P.dot(0.3, f(0.3, 0), { r: 13, halo: 8, c: C.ink }); });
        fade(q(2), () => {
          const S = surf([580, 130, 680, 520], f, [-2.2, 2.2], [-2.2, 2.2], [-1.6, 2.2], { yaw: ya, base: 0.6, n: 30 }), g = [1.3 * Math.cos(0.39) * 0.9 + 0.072, -1.2 * Math.sin(0.36) * 0.7];
          for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI, d = Math.cos(a) * g[0] + Math.sin(a) * g[1], c = q.s(5) < 0 ? C.ink : d > 0 ? C.up : C.down, al = q.s(5) < 0 ? 1 : d > 0 ? 1 : mix(0.25, 1, q(6)); S.path((t) => [0.3 + Math.cos(a) * t * 0.85, 0.3 + Math.sin(a) * t * 0.85], { c, w: 5, al: al * ease((q.s(3) - i * 0.08) / 0.5) }); }
          S.dot(0.3, 0.3, { r: 13, c: C.ink }); S.draw();
        });
      } },
    { t: 'Рост по направлению', c: ['Повернём стрелку', 'Вдоль градиента', 'Развернёмся', 'А поперёк', 'Правый график', 'Половина дорог', 'градиент показывает'],
      h: [it(640, 600, 580, 2, R`$D_{\varphi}f=|\nabla f|\cos(\varphi-\varphi_0)$`, { cls: 'f' })],
      d(q) {
        const P = plot([90, 180, 480, 450], [-1.3, 4], [-1.9, 3.1]), p = [2, 1], g = rav.g(...p), a0 = Math.atan2(g[1], g[0]), dg = (a) => (a * Math.PI) / 180, phi = seg(q, 0, [[1, 40, 1.6], [2, 63.43, 1], [3, 243.43, 1.8], [4, 153.43, 1.6]]), a = dg(phi), M = Math.hypot(...g), d = M * Math.cos(a - a0), c = d > 0.05 ? C.up : d < -0.05 ? C.down : C.muted;
        P.axes({ yl: 'y' }); levels(P, rav.f, rav.lv, 'rav'); fade(q(4), () => levels(P, rav.f, [4], 'rav4', { c: C.ink, w: 4, al: 1 }));
        const o = P.at(...p); fade(q(2), () => arrow(o, [o[0] + Math.cos(a0) * 150, o[1] - Math.sin(a0) * 150], { c: C.accent, w: 4 }));
        fade(q(2), () => text('∇f', o[0] + Math.cos(a0) * 150 + 16, o[1] - Math.sin(a0) * 150 - 14, { size: 26, f: 'serif', it: 1, c: C.accent }));
        arrow(o, [o[0] + Math.cos(a) * 112, o[1] - Math.sin(a) * 112], { c, w: 8 }); dot(o, { r: 12, c: C.ink });
        const S = plot([680, 210, 500, 320], [0, 360], [-5.2, 5.2]), f = (t) => M * Math.cos(dg(t) - a0); S.axes({ xl: 'φ', xt: [90, 180, 270] }); S.curve(f, { w: 5, col: (t) => (f(t) > 0 ? C.up : C.down), k: q(0, 1.6) }); S.drop(phi, f(phi)); S.dot(phi, f(phi), { r: 13, halo: 7, c: C.ink });
        fade(q(6), () => { text('вверх', 1150, 250, { size: 22, c: C.up, al: 'right' }); text('вниз', 1150, 520, { size: 22, c: C.down, al: 'right' }); });
        text('рост ' + fix(d, 2), 680, 180, { f: 'mono', size: 22, c });
      } },
    { t: 'Седло', c: ['целое кольцо', 'По одной линии', 'по другой спуск', 'Это седловая', 'Представьте горный', 'а поперёк хребта'],
      h: [it(830, 200, 400, 0, R`$\nabla f=(0;\,0)$`, { cls: 'f xl' }), it(830, 300, 400, 2, 'по одной линии — <b class="up">подъём</b>', { cls: 'big2' }), it(830, 350, 400, 3, 'по другой — <b class="down">спуск</b>', { cls: 'big2' }), it(830, 430, 400, 4, 'седловая точка', { cls: 'chip' }), it(830, 520, 400, 5, 'Перевал: <span class="up">вдоль хребта</span> — самое низкое место'), it(830, 590, 400, 6, '<span class="down">поперёк</span> — самое высокое')],
      d(q) {
        const S = surf([40, 130, 760, 560], (x, y) => x * x - y * y, [-1.4, 1.4], [-1.4, 1.4], [-2, 2], { yaw: spin(q, 0.3, 0.14), base: 0.3, disc: 1, n: 30 });
        S.path((t) => [0.5 * Math.cos(t * 6.283), 0.5 * Math.sin(t * 6.283)], { c: C.ink, w: 4, al: q(1) * (1 - q(4)), k: ease(q.s(1) / 1.4) });
        S.path((t) => [mix(-1.38, 1.38, t), 0], { c: C.up, w: 7, al: q(2) }).path((t) => [0, mix(-1.38, 1.38, t)], { c: C.down, w: 7, al: q(3) });
        if (q.s(5) > 0) { const u = Math.sin(q.s(5) * 1.4) * 0.9 * (q.s(6) < 0 ? 1 : 0), v = q.s(6) > 0 ? Math.sin(q.s(6) * 1.4) * 0.9 : 0; S.dot(u, v, { r: 12, c: q.s(6) < 0 ? C.up : C.down }); }
        S.dot(0, 0, { r: 13, c: C.ink }).draw();
      } },
    { t: 'Кривизна в матрице Гессе', c: ['матрицу Гессе', 'линейная алгебра', 'особые перпендикулярные', 'Все числа положительны', 'Все отрицательны', 'Знаки разные'],
      h: [it(64, 170, 560, 1, R`$H=\begin{pmatrix}f_{xx}&f_{xy}\\f_{xy}&f_{yy}\end{pmatrix}$`, { cls: 'f' }), it(480, 190, 740, 3, R`$H v=\lambda v$: число $\lambda$ — кривизна вдоль $v$`, { cls: 'f' })],
      d(q) {
        at3(q, [['min', 'минимум', 4, C.ok], ['max', 'максимум', 5, C.up], ['saddle', 'седло', 6, C.bad]], ([id, n, k, c], x) => fade(mix(0.4, 1, q(k)) * q(2), () => {
          const [a, b, d] = HES[id], E = G.eig(a, b, d), f = quad(a, b, d); box(x, 290, 364, 380, { c: q(k) > 0.5 ? c : C.line, w: 2 });
          const S = surf([x + 10, 300, 344, 240], f, [-1.4, 1.4], [-1.4, 1.4], id === 'min' ? [-0.2, 2.6] : id === 'max' ? [-2.6, 0.2] : [-1.6, 1.6], { yaw: spin(q, 0.35, 0.1), base: 0.35, disc: 1, pitch: 0.62, n: 20, zs: 0.7 });
          for (const [v, l] of [[E.v1, E.l1], [E.v2, E.l2]]) S.path((t) => [v[0] * mix(-1.3, 1.3, t), v[1] * mix(-1.3, 1.3, t)], { c: l > 0 ? C.up : C.down, w: 6, al: q(3) }); S.dot(0, 0, { r: 9, c: C.ink }).draw();
          text('λ₁ = ' + num(E.l1) + '   λ₂ = ' + num(E.l2), x + 182, 582, { f: 'mono', size: 21, al: 'center' }); fade(q(k), () => text(n, x + 182, 630, { size: 28, b: 600, al: 'center', c }));
        }));
      } },
    { t: 'Ловушка: проверить только оси мало', c: ['По первой', 'По второй', 'Кажется, минимум', 'Но пройдём', 'Нужны собственные', 'А если одно'],
      h: [it(830, 180, 400, 0, R`$H=\begin{pmatrix}1&1{,}6\\1{,}6&1\end{pmatrix}$`, { cls: 'f', out: 6 }), it(830, 290, 400, 1, 'по $x$ — вверх в обе стороны', { cls: 'li', out: 6 }), it(830, 340, 400, 2, 'по $y$ — вверх в обе стороны', { cls: 'li', out: 6 }), it(830, 410, 400, 3, 'Кажется, минимум', { cls: 'big2', out: 4 }), it(830, 410, 400, 4, 'По диагонали — вниз!', { cls: 'big bad', out: 6 }), it(830, 500, 400, 5, R`$\lambda_1=-0{,}6,\quad\lambda_2=2{,}6$`, { cls: 'f', out: 6 }), it(830, 180, 400, 6, R`$H=\begin{pmatrix}1&1\\1&1\end{pmatrix}$`, { cls: 'f' }), it(830, 300, 400, 6, R`$\lambda_1=0,\quad\lambda_2=2$`, { cls: 'f' }), it(830, 390, 400, 6, 'Долина: вдоль неё потери почти не меняются', { cls: 'big2' })],
      d(q) {
        const v = q.s(6) >= 0, f = quad(...HES[v ? 'valley' : 'trap']), e = 1.3;
        fade(v ? q(6) : 1, () => {
          const S = surf([40, 130, 760, 560], f, [-e, e], [-e, e], v ? [-0.1, 1.9] : [-0.6, 2.3], { yaw: spin(q, 0.35, 0.1), base: 0.35, disc: 1, pitch: 0.8, n: 30, zs: 0.65 });
          if (!v) { S.path((t) => [mix(-e, e, t), 0], { c: C.up, w: 6, al: q(1) }).path((t) => [0, mix(-e, e, t)], { c: C.up, w: 6, al: q(2) }).path((t) => [mix(-0.9, 0.9, t), mix(0.9, -0.9, t)], { c: C.down, w: 8, al: q(4) }); const u = ease((q.s(4) - 0.4) / 2.4) * 0.86; S.dot(u, -u, { r: 13, c: C.ink }); } else { S.path((t) => [mix(-0.9, 0.9, t), mix(0.9, -0.9, t)], { c: C.ok, w: 8 }); const u = Math.sin(q.s(6) * 0.9) * 0.8; S.dot(u, -u, { r: 13, c: C.ink }); }
          S.draw();
        });
      } },
    { t: 'Одна лишняя переменная', c: ['На прямой', 'Мы прибавили', 'по новой оси', 'Вершина превратилась', 'Чем больше'],
      h: [it(830, 200, 400, 1, R`$f(x)=x^3-3x$`, { cls: 'f' }), it(830, 260, 400, 1, 'в точке $x=-1$ вершина', { cls: 'up' }), it(830, 340, 400, 2, R`$f(x,y)=x^3-3x+\textcolor{#F2B05E}{y^2}$`, { cls: 'f' }), it(830, 410, 400, 4, 'вершина стала седлом', { cls: 'big bad' }), it(830, 500, 400, 5, 'Для минимума вверх должны вести <b>все</b> дороги')],
      d(q) {
        const f = (x, y) => cub(x) + y * y; const w = q(2, 1.6);
        fade(1 - q(2, 0.8), () => { const P = plot([90, 190, 640, 430], [-2.1, 2.1], [-3, 3]); P.axes(); P.curve(cub, { w: 5, k: q(0, 1.2) }); fade(q(1), () => { P.slope(-1, 2, 0, 90, { c: C.accent, w: 4 }); P.dot(-1, 2, { r: 13, halo: 8, c: C.up }); }); });
        fade(q(2, 0.8), () => surf([40, 140, 760, 550], f, [-1.72, 0.12], [-1.25, 1.25], [-0.4, 3.6], { yaw: mix(0, spin(q, 0.6, 0.12), w), base: 0.6, pitch: mix(0.08, 0.5, w), pitch0: 0.5, n: 28 }).path((t) => [mix(-1.72, 0.12, t), 0], { c: C.down, w: 7 }).path((t) => [-1, mix(-1.25, 1.25, t)], { c: C.up, w: 7, al: q(3), k: ease(q.s(3) / 1.4) }).dot(-1, 0, { r: 13, c: C.ink }).draw());
      } },
    { t: 'Плато: сеть задержалась у седла', c: ['в ней всего два', 'Начнём рядом', 'Сначала почти', 'И вдруг', 'Это был не минимум', 'Поэтому ровная'],
      h: [it(680, 560, 540, 1, R`$\hat y=u\,v\,x,\quad L=\tfrac12(uv-1)^2$`, { cls: 'f md' }), it(680, 615, 540, 5, 'Седло не держит, оно <b>задерживает</b>', { cls: 'big2', out: 6 }), it(680, 615, 540, 6, 'Ровная кривая — ещё не конец обучения', { cls: 'big2' })],
      d(q) { const k = RUN.near.findIndex((p) => p.L < 0.42); net(q, RUN.near, q.s(3) < 0 ? 0 : q.s(4) < 0 ? k * clamp(q.s(3) / q.gap(3, 4)) : k + (RUN.near.length - k) * ease(q.s(4) / 3.2) * 0.98); } },
    { t: 'Гребень и немного случайности', c: ['Спуск придёт', 'Но сдвинем', 'и сеть находит', 'Нельзя начинать', 'А немного'],
      h: [it(680, 560, 540, 1, 'Старт $(1;\\,-1)$: остановка в седле', { cls: 'bad', out: 2 }), it(680, 560, 540, 2, 'Старт $(1;\\,-1{,}01)$: дорога найдена', { cls: 'ok' }), it(680, 600, 540, 4, 'Нулевые веса: $\\nabla L=0$, сеть не сдвинется', { cls: 'li' }), it(680, 645, 540, 5, 'Немного случайности полезно', { cls: 'li' })],
      d(q) { if (q.s(2) < 0) net(q, RUN.ridge, RUN.ridge.length * ease(q.s(0) / 6), C.bad); else net(q, RUN.off, RUN.off.length * clamp(q.s(2) / 6.5), C.down); } },
    { t: 'Почему в больших сетях много сёдел', c: ['При одной переменной', 'При двух', 'При трёх', 'Это не теорема', 'высокие остановки'],
      h: [it(64, 620, 1150, 4, 'Подсказка, а не теорема', { cls: 'muted', out: 5 }), it(64, 620, 1150, 5, 'Высокая остановка — скорее <b class="bad">седло</b>, чем плохая яма', { cls: 'big2' })],
      d(q) {
        at3(q, [['1 переменная', 0.5, '1 из 2', 1], ['2 переменные', (2 - Math.SQRT2) / 4, '≈ 1 из 7', 2], ['3 переменные', (Math.PI - 2 * Math.SQRT2) / (4 * Math.PI), '≈ 1 из 40', 3]], ([n, p, s, k], x, m) => fade(q(k), () => {
          box(x, 180, 364, 410); text(n, x + 28, 220, { size: 24, b: 600 }); const N = 160, hit = Math.round(p * N), r = G.rng(7 + m), ids = [...Array(N).keys()].map((i) => [r(), i]).sort((a, b) => a[0] - b[0]).slice(0, hit).map((a) => a[1]), H = new Set(ids);
          for (let i = 0; i < N; i++) fade(ease((q.s(k) - i * 0.008) / 0.3), () => dot([x + 38 + (i % 16) * 19.2, 266 + Math.floor(i / 16) * 19.2], { r: 7.5, c: H.has(i) ? C.ok : C.edge }));
          text(s, x + 28, 508, { size: 38, b: 700, c: C.ok }); text('минимум: ' + num(p * 100, 1) + ' %', x + 28, 556, { f: 'mono', size: 19, c: C.muted });
        }));
      } },
    { t: 'Выпуклость: ложных ям нет', c: ['то любой локальный', 'Ложных ям', 'Таковы линейная', 'второй слой'],
      h: [it(64, 600, 540, 1, 'Любой локальный минимум — <b class="ok">лучший</b>', { cls: 'big2' }), it(64, 645, 540, 3, 'линейная и логистическая регрессии', { cls: 'muted' }), it(680, 600, 540, 4, 'Второй слой — свойство <b class="bad">пропало</b>', { cls: 'big2' })],
      d(q) {
        const f = (x, y) => (x * x + y * y) * 0.5, S = surf([50, 140, 560, 440], f, [-1.6, 1.6], [-1.6, 1.6], [-0.05, 1.3], { yaw: spin(q, 0.6, 0.12), base: 0.6, disc: 1, pitch: 1.02, zs: 0.6 });
        for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4, u = 1 - ease((q.s(1) - i * 0.25) / 2.2), al = q(0); S.path((t) => [Math.cos(a) * mix(1.5, 1.5 * u, t), Math.sin(a) * mix(1.5, 1.5 * u, t)], { c: C.down, w: 4, al: al * (u < 0.99 ? 1 : 0) }); S.dot(Math.cos(a) * 1.5 * u, Math.sin(a) * 1.5 * u, { r: 10, c: C.ink, a: al }); }
        S.dot(0, 0, { r: 8, c: C.ok }).draw();
        fade(q(4), () => surf([670, 140, 560, 440], NET.f, [-1.9, 1.9], [-1.9, 1.9], [0, 4], { yaw: spin(q, 0.2, 0.12), base: 0.2, disc: 1, pitch: 0.85, n: 32 }).dot(1, 1, { r: 10, c: C.ok }).dot(-1, -1, { r: 10, c: C.ok }).dot(0, 0, { r: 10, c: C.bad }).draw());
      } },
    { t: 'Как читать кривую потерь', c: ['Стоит высоко', 'Скачет вверх', 'Дрожит', 'Нулевой градиент', 'Модель может'],
      h: [it(64, 600, 1150, 4, R`$\nabla L=0$ не означает $L=0$`, { cls: 'f xl' })],
      d(q) {
        const r = [...Array(80)].map((_, i) => G.rng(50 + i)() - 0.5), N = (x) => { const i = Math.min(78, Math.floor(x * 8)), u = x * 8 - i; return mix(r[i], r[i + 1], u); };
        at3(q, [['плато или седло', 'стоит высоко', (x) => 2.6 - 1.9 / (1 + Math.exp(-4 * (x - 8.4))), 1, C.accent], ['шаг слишком велик', 'скачет', (x) => 1.4 + 0.12 * x * Math.sin(x * 5.2) * 0.95 + 0.6 * Math.exp(-x), 2, C.bad], ['излом или шум', 'дрожит у дна', (x) => 0.35 + 2.4 * Math.exp(-x * 0.9) + 0.32 * N(x) * Math.min(1, x / 2), 3, C.up]], ([a, b, f, k, c], x) => fade(q(k), () => {
          box(x, 180, 364, 390); const P = plot([x + 44, 230, 280, 200], [0, 9.6], [0, 3.1]); P.axes({ xl: 'шаг', yl: 'L' }); P.curve(f, { w: 4.5, c, k: ease(q.s(k) / 2.6), n: 320 });
          text(b, x + 28, 498, { size: 20, c: C.muted }); text(a, x + 28, 534, { size: 26, b: 600, c });
        }));
      } },
    { hero: 1, t: 'Итог урока', c: ['Первая производная', 'Вторая рассказывает', 'А в пространстве', 'Обучение — это путь', 'И идёт в другую', 'Теперь откройте', 'Удачи'],
      h: [it(64, 230, 600, 0, 'Точка знает только высоту', { cls: 'li' }), it(64, 296, 600, 1, R`$f'$ — <b class="up">сторона роста</b>`, { cls: 'li' }), it(64, 362, 600, 2, R`$f''$ — <b>форма</b>`, { cls: 'li' }), it(64, 428, 600, 3, 'Много весов — всё решают <b>направления</b>', { cls: 'li' }), it(64, 494, 600, 4, 'Обучение — путь <b class="down">против роста</b>', { cls: 'li' }), it(64, 590, 600, 6, '<a href="../../trainers/loss/index.html" target="_blank" rel="noopener">Открыть тренажёр «Функции потерь» →</a>', { cls: 'chip' })],
      d(q) {
        const f = (x, y) => 0.35 * x * x + 0.8 * y * y + 0.35 * Math.sin(2 * x) * Math.cos(1.5 * y), P = [[-1.8, 1.35]]; for (let i = 0; i < 40; i++) { const [x, y] = P[i], e = 1e-4; P.push([x - 0.16 * (f(x + e, y) - f(x - e, y)) / (2 * e), y - 0.16 * (f(x, y + e) - f(x, y - e)) / (2 * e)]); }
        const m = 40 * ease(q.s(4) / 7), at = (s) => { const i = Math.min(39, Math.floor(s)), u = s - i; return [mix(P[i][0], P[i + 1][0], u), mix(P[i][1], P[i + 1][1], u)]; };
        const S = surf([650, 120, 600, 540], f, [-2, 2], [-1.6, 1.6], [-0.4, 3.2], { yaw: spin(q, 0.55, 0.1), base: 0.55, pitch: 0.95, zs: 0.6, n: 30 }); if (m > 0) S.path((t) => at(t * m), { c: C.ink, w: 5, n: 80 }); const w = at(m); S.dot(w[0], w[1], { r: 14, c: C.ink }).draw();
      } },
  ];

  root.PRES_DECK = [
    { id: 'growth', name: 'Куда растёт функция', scenes: growth },
    { id: 'critical-points', name: 'Что происходит в точке', scenes: points },
    { id: 'loss-landscape', name: 'Много переменных и рельеф loss', scenes: land },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
