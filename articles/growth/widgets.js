/* =====================================================================================
 * Урок «Рост функции»: рисунки (MC.widget 'gp-…'). Вычисления — core.js (MC.growth), тексты — здесь, на трёх языках.
 *
 *   часть 1: gp-near — соседи точки; gp-signs — три разных знака; gp-map — карта роста по знаку производной;
 *   часть 2: gp-atlas — тринадцать видов точек под лупой; gp-taylor — касательная и парабола; gp-edge — отрезок и его концы;
 *            gp-guess — тренировка «Назовите точку» (она же — раздел #points тренажёра «Функции потерь»);
 *   часть 3: gp-dir — рост по направлению; gp-hess — поверхность и собственные значения; gp-net — потери сети из двух весов.
 *
 * Цвета — как в тренажёре: оранжевый — сторона роста, синий — сторона убывания и шаг. Во время озвучки лекция сама
 * меняет рисунки: MC.growth.fig[имя].set(состояние) вызывает проигрыватель (assets/js/voice.js) по фразам narration.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const G = MC.growth;
  const F = MC.fig;
  const U = MC.util;
  const H = MC.h;
  const R = String.raw;
  const L = Math.max(0, ['ru', 'en', 'uz'].indexOf(MC.lang));
  const t = (a) => (Array.isArray(a) ? a[L] : a);
  const num = (v, d = 2) => (v === Infinity ? '+∞' : v === -Infinity ? '−∞' : U.fmt(Math.abs(v) < 0.5 * 10 ** -d ? 0 : v, d));
  const loc = (tex) => (L === 1 ? tex.replace(/\{,\}/g, '.') : tex);
  const width = (el) => U.clamp(Math.round(el.clientWidth || 720), 300, 720);
  const reg = (G.fig = {});
  const note = (fig, s) => fig.note.replaceChildren(F.rich(loc(s)));
  const row = (...x) => H('div', { class: 'row' }, x);
  const kicker = (n) => t([`Рисунок ${n}`, `Figure ${n}`, `${n}-rasm`]);

  const W = {
    fn: ['Функция', 'Function', 'Funksiya'], pt: ['Точка $x$', 'Point $x$', 'Nuqta $x$'], play: ['Пройти по кривой', 'Walk along the curve', 'Egri chiziq bo‘ylab yurish'], stop: ['Пауза', 'Pause', 'Pauza'],
    wells: ['две ямы', 'two wells', 'ikki chuqur'],
    right: ['растёт вправо', 'grows to the right', 'o‘ngga o‘sadi'], left: ['растёт влево', 'grows to the left', 'chapga o‘sadi'],
    min: ['минимум', 'minimum', 'minimum'], max: ['максимум', 'maximum', 'maksimum'], flat: ['наклона нет', 'no slope', 'qiyalik yo‘q'],
  };
  const opts = (ids) => ids.map((k) => ({ value: k, label: k === 'wells' ? t(W.wells) : '$' + loc(G.FN[k].tex) + '$' }));

  /* ================================================================ часть 1 */
  MC.widget('gp-near', (el, cfg) => {
    const T = {
      title: ['Точка и два её соседа', 'A point and its two neighbours', 'Nuqta va uning ikki qo‘shnisi'],
      dl: ['Расстояние $\\delta$', 'Distance $\\delta$', 'Masofa $\\delta$'], ls: ['сосед слева', 'left neighbour', 'chap qo‘shni'], cs: ['точка', 'point', 'nuqta'], rs: ['сосед справа', 'right neighbour', 'o‘ng qo‘shni'], v: ['что видно', 'what we see', 'nima ko‘rinadi'],
      say: {
        right: ['Слева ниже, справа выше: функция растёт вправо.', 'Lower on the left, higher on the right: the function grows to the right.', 'Chapda past, o‘ngda baland: funksiya o‘ngga o‘sadi.'],
        left: ['Слева выше, справа ниже: функция растёт влево. Вправо она убывает.', 'Higher on the left, lower on the right: the function grows to the left. To the right it decreases.', 'Chapda baland, o‘ngda past: funksiya chapga o‘sadi. O‘ngga esa kamayadi.'],
        min: ['Оба соседа выше: функция растёт в обе стороны.', 'Both neighbours are higher: the function grows both ways.', 'Ikkala qo‘shni baland: funksiya ikki tomonga ham o‘sadi.'],
        max: ['Оба соседа ниже: в обе стороны функция убывает.', 'Both neighbours are lower: the function decreases both ways.', 'Ikkala qo‘shni past: funksiya ikki tomonga ham kamayadi.'],
        flat: ['Соседи на той же высоте.', 'The neighbours are at the same height.', 'Qo‘shnilar xuddi shu balandlikda.'],
      },
      far: ['Но $\\delta$ велико: проба перешагнула изгиб. Уменьшите $\\delta$, и картина изменится.', 'But $\\delta$ is large: the probe stepped over a bend. Decrease $\\delta$ and the picture will change.', 'Lekin $\\delta$ katta: sinov burilishdan hatlab o‘tdi. $\\delta$ ni kichraytiring, manzara o‘zgaradi.'],
    };
    const fig = F.shell(el, { kicker: kicker(cfg.n || 1), title: t(T.title) });
    const fn = G.FN.cub;
    const w = width(fig.plot);
    const p = new MC.Plot(fig.plot, { width: w, height: Math.round(w * 0.56), x: fn.x, y: fn.y, label: t(T.title) });
    p.axes({ xLabel: 'x', yLabel: 'y' });
    const st = { x: -1.6, dl: 0.3 };
    const sx = F.slider({ label: t(W.pt), min: -2.2, max: 2.2, step: 0.01, value: st.x, oninput: (v) => { st.x = v; draw(); } });
    const sd = F.slider({ label: t(T.dl), min: 0.02, max: 1.2, step: 0.01, value: st.dl, oninput: (v) => { st.dl = v; draw(); } });
    fig.controls.append(sx.el, sd.el);
    const ro = F.readout(fig.readout, [{ key: 'l', label: t(T.ls) }, { key: 'c', label: t(T.cs) }, { key: 'r', label: t(T.rs) }, { key: 'v', label: t(T.v) }]);
    let hd = null;
    function draw() {
      const f = fn.d[0];
      const q = G.near(f, st.x, st.dl);
      p.clear();
      p.fn(f, 'curve');
      const base = fn.y[0] + 0.25;
      p.seg(st.x - st.dl, q.C, st.x + st.dl, q.C, 'guide');
      for (const [x, y, s] of [[st.x - st.dl, q.L, q.l], [st.x + st.dl, q.R, q.r]]) {
        p.seg(x, base, x, y, 'drop');
        if (s) p.arrow(x, q.C, x, y, s > 0 ? 'warm' : 'accent', 'main', 7);
        p.dot(x, y, s > 0 ? 'warm' : s < 0 ? 'accent' : 'hollow', 5);
      }
      p.text(st.x, base, 'x', 'lbl ink', { anchor: 'middle', dy: -4 });
      hd = p.handle(st.x, q.C, (d) => { st.x = U.clamp(d.x, -2.2, 2.2); sx.set(st.x); draw2(); }, 'ink');
      put(q);
    }
    // во время перетаскивания ручку не пересоздаём: иначе теряется захват указателя
    function draw2() { const keep = hd; draw(); if (keep && hd !== keep) { hd.el.replaceWith(keep.el); keep.place(st.x, fn.d[0](st.x)); hd = keep; } }
    function put(q) {
      const cl = (s) => (s > 0 ? 'warm' : s < 0 ? 'accent' : '');
      ro.set('l', num(q.L), cl(q.l));
      ro.set('c', num(q.C));
      ro.set('r', num(q.R), cl(q.r));
      ro.set('v', t({ right: ['растёт →', 'grows →', 'o‘sadi →'], left: ['← растёт', '← grows', '← o‘sadi'], min: ['↖ растёт ↗', '↖ grows ↗', '↖ o‘sadi ↗'], max: ['↙ убывает ↘', '↙ falls ↘', '↙ kamayadi ↘'], flat: ['ровно', 'level', 'tekis'] }[q.kind]));
      const true1 = G.sgn(fn.d[1](st.x), 1e-6);
      const seen = q.kind === 'right' ? 1 : q.kind === 'left' ? -1 : 0;
      note(fig, t(T.say[q.kind]) + (true1 !== seen ? ' ' + t(T.far) : ''));
    }
    draw();
    reg.near = { el, set(s) { Object.assign(st, s); sx.set(st.x); sd.set(st.dl); draw(); } };
  });

  MC.widget('gp-signs', (el, cfg) => {
    const T = {
      title: ['Три разных знака в одной точке', 'Three different signs at one point', 'Bitta nuqtada uch xil ishora'],
      x: ['знак $x$: место', 'sign of $x$: place', '$x$ ishorasi: joy'], f: ['знак $f(x)$: высота', 'sign of $f(x)$: height', '$f(x)$ ishorasi: balandlik'], d: ['знак $f\'(x)$: рост', 'sign of $f\'(x)$: growth', '$f\'(x)$ ishorasi: o‘sish'],
      xs: [['левее нуля', 'left of zero', 'noldan chapda'], ['в нуле', 'at zero', 'nolda'], ['правее нуля', 'right of zero', 'noldan o‘ngda']],
      fs: [['график под осью', 'the graph is below the axis', 'grafik o‘qdan pastda'], ['график на оси', 'the graph is on the axis', 'grafik o‘qda'], ['график над осью', 'the graph is above the axis', 'grafik o‘qdan yuqorida']],
      ds: [['функция растёт влево', 'the function grows to the left', 'funksiya chapga o‘sadi'], ['наклона нет', 'there is no slope', 'qiyalik yo‘q'], ['функция растёт вправо', 'the function grows to the right', 'funksiya o‘ngga o‘sadi']],
      up: ['рост', 'growth', 'o‘sish'], dn: ['спад', 'fall', 'pasayish'],
      end: ['Эти три факта не зависят друг от друга.', 'These three facts do not depend on one another.', 'Bu uch fakt bir-biriga bog‘liq emas.'],
    };
    const fig = F.shell(el, { kicker: kicker(cfg.n || 2), title: t(T.title) });
    const w = width(fig.plot);
    let id = 'par';
    const st = { x: 3 };
    const p = new MC.Plot(fig.plot, { width: w, height: Math.round(w * 0.56), x: G.FN.par.x, y: G.FN.par.y, label: t(T.title) });
    const ch = F.seg(opts(['par', 'cub', 'wells']), id, (v) => pick(v), t(W.fn));
    const sx = F.slider({ label: t(W.pt), min: 0, max: 1, step: 0.001, value: 0.5, fmt: () => num(st.x), oninput: (v) => { const d = G.FN[id].x; st.x = d[0] + v * (d[1] - d[0]); draw(); } });
    fig.controls.append(ch.el, sx.el);
    const ro = F.readout(fig.readout, [{ key: 'x', label: t(T.x) }, { key: 'f', label: t(T.f) }, { key: 'd', label: t(T.d) }]);
    let hd = null;
    const sync = () => { const d = G.FN[id].x; sx.set((st.x - d[0]) / (d[1] - d[0])); };
    function pick(v, x) { id = v; ch.set(v); st.x = x !== undefined ? x : { par: 3, cub: -1.6, wells: 0.8 }[v]; p.setDomain(G.FN[v].x, G.FN[v].y); p.axes({ xLabel: 'x', yLabel: 'y' }); hd = null; sync(); draw(); }
    function draw(keep) {
      const fn = G.FN[id];
      const [x, y, d] = [st.x, fn.d[0](st.x), fn.d[1](st.x)];
      const span = fn.x[1] - fn.x[0];
      p.clear();
      p.fn(fn.d[0], 'curve');
      p.lineSlope(x, y, d, 'curve faint dash');
      p.seg(x, 0, x, y, 'drop');
      const s = G.sgn(d, 1e-3);
      if (s) {
        // стрелки вдоль касательной: в сторону роста и в сторону спада
        const k = (span * 0.15) / Math.hypot(1, (d * span) / (fn.y[1] - fn.y[0]));
        p.arrow(x, y, x + s * k, y + s * k * d, 'warm');
        p.arrow(x, y, x - s * k, y - s * k * d, 'accent');
        // подписи — по ту сторону касательной, где нет кривой: под ней у чаши, над ней у купола
        const cup = fn.d[2](x) >= 0;
        const right = cup === s > 0;
        const at = { anchor: right ? 'start' : 'end', dx: right ? 10 : -10, dy: cup ? 14 : -6 };
        p.text(x + s * k, y + s * k * d, t(T.up), 'lbl warm', at);
        p.text(x - s * k, y - s * k * d, t(T.dn), 'lbl accent', at);
      }
      const nh = p.handle(x, y, (q) => { const m = G.FN[id].x; st.x = U.clamp(q.x, m[0], m[1]); sync(); draw(true); }, 'ink');
      if (keep && hd) { nh.el.replaceWith(hd.el); hd.place(x, y); } else hd = nh;
      const signed = (sg, v) => (sg > 0 ? '+' : sg < 0 ? '−' : '') + (sg ? num(Math.abs(v)) : '0');
      const [sx1, sy1] = [G.sgn(x, 5e-3), G.sgn(y, 5e-3)];
      ro.set('x', signed(sx1, x));
      ro.set('f', signed(sy1, y));
      ro.set('d', signed(s, d), s > 0 ? 'warm' : s < 0 ? 'accent' : '');
      const cap = (a) => a.charAt(0).toUpperCase() + a.slice(1);
      note(fig, cap(t(T.xs[sx1 + 1])) + '; ' + t(T.fs[sy1 + 1]) + '; ' + t(T.ds[s + 1]) + '. ' + t(T.end));
    }
    pick('par');
    reg.signs = { el, set(s) { pick(s.id || id, s.x); } };
  });

  MC.widget('gp-map', (el, cfg) => {
    const T = {
      title: ['Карта роста: функция и её производная', 'A map of growth: a function and its derivative', 'O‘sish xaritasi: funksiya va uning hosilasi'],
      v: ['что делает функция', 'what the function does', 'funksiya nima qiladi'],
      say: {
        '1,1': ['Растёт вправо, и подъём становится круче.', 'It grows to the right, and the climb gets steeper.', 'O‘ngga o‘sadi, ko‘tarilish tiklashib boradi.'],
        '1,-1': ['Растёт вправо, но подъём становится положе.', 'It grows to the right, but the climb gets gentler.', 'O‘ngga o‘sadi, lekin ko‘tarilish yotiqlashib boradi.'],
        '-1,1': ['Убывает вправо, и спуск становится положе.', 'It decreases to the right, and the descent gets gentler.', 'O‘ngga kamayadi, tushish yotiqlashib boradi.'],
        '-1,-1': ['Убывает вправо, и спуск становится круче.', 'It decreases to the right, and the descent gets steeper.', 'O‘ngga kamayadi, tushish tiklashib boradi.'],
        '1,0': ['Растёт вправо, здесь крутизна перестаёт меняться: точка перегиба.', 'It grows to the right, and here the steepness stops changing: an inflection point.', 'O‘ngga o‘sadi, bu yerda tiklik o‘zgarishdan to‘xtaydi: egilish nuqtasi.'],
        '-1,0': ['Убывает вправо, здесь крутизна перестаёт меняться: точка перегиба.', 'It decreases to the right, and here the steepness stops changing: an inflection point.', 'O‘ngga kamayadi, bu yerda tiklik o‘zgarishdan to‘xtaydi: egilish nuqtasi.'],
        '0,1': ['Производная ноль и меняет знак с минуса на плюс: минимум.', 'The derivative is zero and changes sign from minus to plus: a minimum.', 'Hosila nol va ishorasini minusdan plyusga o‘zgartiradi: minimum.'],
        '0,-1': ['Производная ноль и меняет знак с плюса на минус: максимум.', 'The derivative is zero and changes sign from plus to minus: a maximum.', 'Hosila nol va ishorasini plyusdan minusga o‘zgartiradi: maksimum.'],
        '0,0': ['Производная ноль, но знак не меняет: функция растёт дальше, это не минимум и не максимум.', 'The derivative is zero but does not change sign: the function keeps growing, this is neither a minimum nor a maximum.', 'Hosila nol, lekin ishorasini o‘zgartirmaydi: funksiya o‘sishda davom etadi, bu minimum ham, maksimum ham emas.'],
      },
      up: ['↗ растёт', '↗ grows', '↗ o‘sadi'], dn: ['↘ убывает', '↘ falls', '↘ kamayadi'], no: ['→ стоит', '→ stands', '→ turadi'],
    };
    const ids = ['cub', 'wells', 'cube', 'sig', 'bce'];
    const fig = F.shell(el, { kicker: kicker(cfg.n || 3), title: t(T.title) });
    const w = width(fig.plot);
    let id = 'cub';
    const st = { x: -2 };
    const a = new MC.Plot(fig.plot, { width: w, height: Math.round(w * 0.42), x: G.FN.cub.x, y: G.FN.cub.y, label: t(T.title), margin: { b: 24 } });
    const b = new MC.Plot(fig.plot, { width: w, height: Math.round(w * 0.3), x: G.FN.cub.x, y: G.FN.cub.dy, label: 'f′', margin: { b: 26 } });
    const ch = F.seg(opts(ids), id, (v) => pick(v), t(W.fn));
    const sx = F.slider({ label: t(W.pt), min: 0, max: 1, step: 0.001, value: 0, fmt: () => num(st.x), oninput: (v) => { pl.pause(); const d = G.FN[id].x; st.x = d[0] + v * (d[1] - d[0]); draw(true); } });
    const pl = F.player(() => { const d = G.FN[id].x; st.x += (d[1] - d[0]) / 160; if (st.x >= d[1]) { st.x = d[1]; sync(); draw(true); return false; } sync(); draw(true); return true; }, { interval: 50, onchange: (on) => btn.replaceChildren(MC.ui.icon(on ? 'pause' : 'play'), t(on ? W.stop : W.play)) });
    const btn = F.button('play', t(W.play), () => { const d = G.FN[id].x; if (!pl.playing() && st.x >= d[1] - 1e-9) st.x = d[0]; pl.toggle(); });
    fig.controls.append(ch.el, sx.el, row(btn));
    const ro = F.readout(fig.readout, [{ key: 'f', label: '$f(x)$' }, { key: 'd', label: "$f'(x)$" }, { key: 's', label: "$f''(x)$" }, { key: 'v', label: t(T.v) }]);
    let hd = null;
    const sync = () => { const d = G.FN[id].x; sx.set((st.x - d[0]) / (d[1] - d[0])); };
    function pick(v, x) {
      id = v; ch.set(v);
      const fn = G.FN[v];
      st.x = x !== undefined ? x : { cub: -1.7, wells: -2, cube: -1.2, sig: -2, bce: -3 }[v];
      a.setDomain(fn.x, fn.y); b.setDomain(fn.x, fn.dy);
      a.axes({ yLabel: 'f' }); b.axes({ xLabel: 'x', yLabel: 'f′', yCount: 4 });
      hd = null; sync(); draw();
    }
    function draw(keep) {
      const fn = G.FN[id];
      const [f, d, s] = fn.d;
      a.clear(); b.clear();
      const n = 480;
      const [x0, x1] = fn.x;
      const run = (P, g, sign, cls) => { const pts = []; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; pts.push(G.sgn(d(x)) * sign >= 0 ? [x, g(x)] : null); } P.path(pts, cls); };
      for (const [sg, cls, ar] of [[1, 'curve warm', 'area warm'], [-1, 'curve accent', 'area']]) {
        const poly = [];
        for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; const v = d(x); poly.push([x, v * sg > 0 ? U.clamp(v, fn.dy[0], fn.dy[1]) : 0]); }
        b.polygon([[x0, 0], ...poly, [x1, 0]], ar);
        run(a, f, sg, cls); run(b, d, sg, cls);
      }
      const x = st.x;
      const e = (x1 - x0) / 200;
      const near = [d(x - e) * d(x + e) < 0, s(x - e) * s(x + e) < 0]; // рядом ли смена знака f′ и f″
      const sd = Math.abs(d(x)) < 1e-9 || near[0] ? 0 : Math.sign(d(x));
      const ss = Math.abs(s(x)) < 1e-9 || near[1] ? 0 : Math.sign(s(x));
      a.seg(x, fn.y[0], x, fn.y[1], 'guide'); b.seg(x, fn.dy[0], x, fn.dy[1], 'guide');
      const k = (x1 - x0) * 0.13;
      a.seg(x - k, f(x) - k * d(x), x + k, f(x) + k * d(x), 'curve thin');
      b.dot(x, d(x), sd > 0 ? 'warm' : sd < 0 ? 'accent' : '', 5);
      const nh = a.handle(x, f(x), (q) => { pl.pause(); st.x = U.clamp(q.x, x0, x1); sync(); draw(true); }, sd > 0 ? 'warm' : sd < 0 ? 'accent' : 'ink');
      if (keep && hd) { nh.el.replaceWith(hd.el); hd.place(x, f(x)); hd.el.lastChild.setAttribute('class', 'dot ' + (sd > 0 ? 'warm' : sd < 0 ? 'accent' : '')); } else hd = nh;
      ro.set('f', num(f(x)));
      ro.set('d', num(d(x)), sd > 0 ? 'warm' : sd < 0 ? 'accent' : '');
      ro.set('s', num(s(x)));
      ro.set('v', t(sd > 0 ? T.up : sd < 0 ? T.dn : T.no));
      note(fig, t(T.say[sd + ',' + ss]));
    }
    pick('cub');
    reg.map = { el, set(s) { pl.pause(); pick(s.id || id, s.x); if (s.play) pl.play(); } };
  });

  /* ================================================================ часть 2 */
  const A = {
    grow: { n: ['Точка роста', 'A point of growth', 'O‘sish nuqtasi'], what: ['Производная $1$, не ноль. Под лупой видна прямая с наклоном: слева ниже, справа выше.', 'The derivative is $1$, not zero. Under the lens you see a sloped line: lower on the left, higher on the right.', 'Hosila $1$, nol emas. Lupa ostida qiya to‘g‘ri chiziq ko‘rinadi: chapda past, o‘ngda baland.'], ml: ['обычное место обучения: градиент есть, шаг уменьшает потери', 'the usual place in training: there is a gradient, a step lowers the loss', 'o‘qitishdagi odatiy joy: gradiyent bor, qadam yo‘qotishni kamaytiradi'] },
    min: { n: ['Гладкий минимум', 'A smooth minimum', 'Silliq minimum'], what: ['Слева функция убывает, справа растёт. Под лупой — горизонтальная прямая.', 'The function falls on the left and grows on the right. Under the lens it is a horizontal line.', 'Funksiya chapda kamayadi, o‘ngda o‘sadi. Lupa ostida — gorizontal chiziq.'], ml: ['цель спуска: MSE у верного ответа', 'the goal of descent: MSE at the right answer', 'tushishning maqsadi: to‘g‘ri javobdagi MSE'] },
    max: { n: ['Гладкий максимум', 'A smooth maximum', 'Silliq maksimum'], what: ['Слева растёт, справа убывает. Производная тоже ноль, как у минимума.', 'It grows on the left and falls on the right. The derivative is zero too, as at a minimum.', 'Chapda o‘sadi, o‘ngda kamayadi. Hosila minimumdagidek nolga teng.'], ml: ['спуск из неё не выйдет сам, но малейший сдвиг уводит прочь', 'descent does not leave it by itself, but the slightest shift leads away', 'tushish undan o‘zi chiqmaydi, lekin eng kichik siljish uzoqlashtiradi'] },
    terrace: { n: ['Горизонтальный перегиб', 'A horizontal inflection', 'Gorizontal egilish'], what: ['Производная ноль, но слева ниже, а справа выше. Функция лишь замерла и растёт дальше.', 'The derivative is zero, yet it is lower on the left and higher on the right. The function only paused and keeps growing.', 'Hosila nol, lekin chapda past, o‘ngda baland. Funksiya faqat to‘xtab oldi va o‘sishda davom etadi.'], ml: ['ложная остановка: градиент ноль, а ниже ещё есть куда', 'a false stop: the gradient is zero, but there is still room below', 'yolg‘on to‘xtash: gradiyent nol, lekin pastda hali joy bor'] },
    infl: { n: ['Точка перегиба', 'An inflection point', 'Egilish nuqtasi'], what: ['Функция спокойно убывает, производная $-1$. Особое здесь другое: выпуклость сменилась, кривая перешла на другую сторону касательной.', 'The function calmly decreases, the derivative is $-1$. What is special is different: the convexity has changed, the curve crossed to the other side of the tangent.', 'Funksiya tinch kamayadi, hosila $-1$. Bu yerda boshqa narsa alohida: qavariqlik almashdi, egri chiziq urinmaning boshqa tomoniga o‘tdi.'], ml: ['сигмоида в нуле: крутизна самая большая', 'the sigmoid at zero: the steepness is the largest', 'sigmoida nolda: tiklik eng katta'] },
    plateau: { n: ['Плато', 'A plateau', 'Plato'], what: ['Вокруг точки функция постоянна. По определению это и нестрогий минимум, и нестрогий максимум сразу.', 'Around the point the function is constant. By definition it is both a non-strict minimum and a non-strict maximum at once.', 'Nuqta atrofida funksiya o‘zgarmas. Ta’rifga ko‘ra bu bir vaqtda ham noqat’iy minimum, ham noqat’iy maksimum.'], ml: ['градиент ноль, вес не учится: мёртвый ReLU', 'the gradient is zero, the weight does not learn: a dead ReLU', 'gradiyent nol, vazn o‘rganmaydi: o‘lik ReLU'] },
    kink: { n: ['Излом-минимум', 'A kink that is a minimum', 'Sinish-minimum'], what: ['Наклон слева $-1$, справа $1$. Производной нет, а минимум есть: функция растёт в обе стороны.', 'The slope is $-1$ on the left and $1$ on the right. There is no derivative, yet there is a minimum: the function grows both ways.', 'Qiyalik chapda $-1$, o‘ngda $1$. Hosila yo‘q, minimum esa bor: funksiya ikki tomonga ham o‘sadi.'], ml: ['MAE, штраф L1', 'MAE, the L1 penalty', 'MAE, L1 jarimasi'] },
    bend: { n: ['Излом без экстремума', 'A kink without an extremum', 'Ekstremumsiz sinish'], what: ['Наклоны слева и справа разные, $0{,}2$ и $1$, но знак один. Функция растёт сквозь излом.', 'The slopes on the left and right differ, $0{,}2$ and $1$, but the sign is the same. The function grows through the kink.', 'Chap va o‘ng qiyaliklar har xil, $0{,}2$ va $1$, lekin ishora bitta. Funksiya sinish orqali o‘sib o‘tadi.'], ml: ['Leaky ReLU в нуле', 'Leaky ReLU at zero', 'Leaky ReLU nolda'] },
    cusp: { n: ['Точка возврата', 'A cusp', 'Qaytish nuqtasi'], what: ['Чем ближе к точке, тем круче: слева $-\\infty$, справа $+\\infty$. Минимум есть, а касательная вертикальна.', 'The closer to the point, the steeper: $-\\infty$ on the left, $+\\infty$ on the right. There is a minimum, but the tangent is vertical.', 'Nuqtaga yaqinlashgan sari tikroq: chapda $-\\infty$, o‘ngda $+\\infty$. Minimum bor, urinma esa vertikal.'], ml: ['такие штрафы избегают: у дна градиент взрывается', 'such penalties are avoided: the gradient explodes near the bottom', 'bunday jarimalardan qochiladi: tub yaqinida gradiyent portlaydi'] },
    vert: { n: ['Вертикальная касательная', 'A vertical tangent', 'Vertikal urinma'], what: ['Функция растёт, но в самой точке бесконечно круто. Конечной производной нет.', 'The function grows, but infinitely steeply at the point itself. There is no finite derivative.', 'Funksiya o‘sadi, lekin nuqtaning o‘zida cheksiz tik. Chekli hosila yo‘q.'], ml: ['шаг $-\\eta g$ был бы огромным, градиент обрезают', 'the step $-\\eta g$ would be huge, so gradients are clipped', '$-\\eta g$ qadami ulkan bo‘lardi, gradiyent qirqiladi'] },
    jump: { n: ['Разрыв-скачок', 'A jump', 'Uzilish-sakrash'], what: ['Значение прыгает на $1$. Функция разрывна, поэтому слева производной нет: прыжок не описать наклоном.', 'The value jumps by $1$. The function is discontinuous, so there is no derivative on the left: a jump cannot be described by a slope.', 'Qiymat $1$ ga sakraydi. Funksiya uzilishli, shuning uchun chapda hosila yo‘q: sakrashni qiyalik bilan ifodalab bo‘lmaydi.'], ml: ['доля верных ответов: меняется прыжками, поэтому обучают BCE', 'accuracy: it changes in jumps, so BCE is trained instead', 'to‘g‘ri javoblar ulushi: sakrab o‘zgaradi, shuning uchun BCE o‘qitiladi'] },
    edge: { n: ['Край области', 'An edge of the domain', 'Soha chegarasi'], what: ['Слева функции нет. Наклон справа $1$, не ноль, и всё же это минимум: ниже спуститься некуда.', 'There is no function on the left. The slope on the right is $1$, not zero, and still it is a minimum: there is nowhere lower to go.', 'Chapda funksiya yo‘q. O‘ngdagi qiyalik $1$, nol emas, shunga qaramay bu minimum: pastga tushadigan joy yo‘q.'], ml: ['вес с ограничением $w \\ge 0$', 'a weight with the constraint $w \\ge 0$', '$w \\ge 0$ cheklovli vazn'] },
    wild: { n: ['Бесконечные колебания', 'Endless oscillation', 'Cheksiz tebranish'], what: ['Производная в нуле равна $0$, но рядом кривая бесконечно много раз то выше, то ниже. Ни минимум, ни максимум, ни перегиб.', 'The derivative at zero is $0$, but nearby the curve is infinitely many times now higher, now lower. Neither a minimum, nor a maximum, nor an inflection.', 'Noldagi hosila $0$, lekin yaqinida egri chiziq cheksiz ko‘p marta goh baland, goh past. Minimum ham, maksimum ham, egilish ham emas.'], ml: ['в обучении не встречается, но показывает: видов больше, чем три', 'does not occur in training, but shows there are more than three kinds', 'o‘qitishda uchramaydi, lekin turlar uchtadan ko‘pligini ko‘rsatadi'] },
  };

  MC.widget('gp-atlas', (el, cfg) => {
    const T = {
      title: ['Атлас точек под лупой', 'An atlas of points under a lens', 'Lupa ostidagi nuqtalar atlasi'], kind: ['Вид точки', 'Kind of point', 'Nuqta turi'], zoom: ['Лупа', 'Lens', 'Lupa'],
      lr: ['соседи слева и справа', 'neighbours left and right', 'chap va o‘ng qo‘shnilar'], dl: ["$f'$ слева", "$f'$ on the left", "chapdagi $f'$"], dr: ["$f'$ справа", "$f'$ on the right", "o‘ngdagi $f'$"], ds: ["$f''(0)$", "$f''(0)$", "$f''(0)$"],
      none: ['нет', 'none', 'yo‘q'], ml: ['В обучении:', 'In training:', 'O‘qitishda:'],
      lrw: { right: ['ниже · выше', 'lower · higher', 'past · baland'], left: ['выше · ниже', 'higher · lower', 'baland · past'], min: ['выше · выше', 'higher · higher', 'baland · baland'], max: ['ниже · ниже', 'lower · lower', 'past · past'], flat: ['ровно · ровно', 'level · level', 'tekis · tekis'], none: ['то выше, то ниже', 'now higher, now lower', 'goh baland, goh past'], edge: ['нет · выше', 'none · higher', 'yo‘q · baland'] },
    };
    const fig = F.shell(el, { kicker: kicker(cfg.n || 1), title: t(T.title) });
    const w = width(fig.plot);
    const st = { id: 'min', z: 0 };
    const chips = H('div', { class: 'gp-chips', role: 'group', 'aria-label': t(T.kind) }, Object.keys(A).map((k) => { const b = H('button', { type: 'button', 'data-k': k, 'aria-pressed': 'false' }, t(A[k].n)); b.addEventListener('click', () => { st.id = k; draw(); }); return b; }));
    fig.plot.before(chips);
    const cap = H('div', { class: 'gp-cap' });
    fig.plot.before(cap);
    const p = new MC.Plot(fig.plot, { width: w, height: Math.round(w * 0.54), x: [-2, 2], y: [-1, 1], label: t(T.title), margin: { l: 52 } });
    const sz = F.slider({ label: t(T.zoom), min: 0, max: 3, step: 0.01, value: 0, fmt: (v) => '×' + num(10 ** v, 10 ** v < 10 ? 1 : 0), oninput: (v) => { st.z = v; draw(); } });
    fig.controls.append(sz.el);
    const ro = F.readout(fig.readout, [{ key: 'lr', label: t(T.lr) }, { key: 'l', label: t(T.dl) }, { key: 'r', label: t(T.dr) }, { key: 's', label: t(T.ds) }]);
    function draw() {
      const q = G.ATLAS[st.id];
      chips.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === st.id)));
      cap.replaceChildren(F.rich('$y = ' + loc(q.tex) + '$'));
      const y0 = q.f(0);
      const hw = 1.9 / 10 ** st.z;
      const hh = (hw * (p.py[0] - p.py[1])) / (p.px[1] - p.px[0]);
      p.setDomain([-hw, hw], [y0 - hh, y0 + hh]);
      const dg = Math.max(1, Math.ceil(st.z) + 1);
      p.axes({ labels: false, xCount: 5, yCount: 4 });
      for (const v of F.ticks(-hw, hw, 4)) if (Math.abs(v) > 1e-12) p.back.appendChild(MC.svg('text', { class: 'tick-label', x: p.sx(v), y: p.py[0] + 18, 'text-anchor': 'middle' }, num(v, dg + 1)));
      p.clear();
      p.seg(-hw, y0, hw, y0, 'guide');
      const n = 1200;
      const part = (sg) => { const pts = []; const cls = []; for (let i = 0; i <= n; i++) { const x = -hw + (2 * hw * i) / n; const y = q.f(x); const up = G.sgn(y - y0, 1e-12); const ok = Number.isFinite(y) && Math.abs(y - y0) < hh * 6 && up === sg && !(q.cut && sg < 0 && x >= 0); pts.push(ok ? [x, y] : null); } p.path(pts, 'curve ' + (sg > 0 ? 'warm' : sg < 0 ? 'accent' : '') + ' thick'); return cls; };
      part(0); part(1); part(-1);
      if (q.cut) p.dot(0, 0, 'hollow', 5);
      p.dot(0, y0, '', 6);
      const v = (x) => (x === null ? t(T.none) : num(x));
      ro.set('lr', t(T.lrw[st.id === 'edge' ? 'edge' : q.kind]));
      ro.set('l', v(q.l)); ro.set('r', v(q.r)); ro.set('s', v(q.s));
      note(fig, t(A[st.id].what) + ' ' + t(T.ml) + ' ' + t(A[st.id].ml) + '.');
    }
    draw();
    reg.atlas = { el, set(s) { Object.assign(st, s); sz.set(st.z); draw(); } };
  });

  MC.widget('gp-taylor', (el, cfg) => {
    const T = {
      title: ['Что видит вторая производная', 'What the second derivative sees', 'Ikkinchi hosila nimani ko‘radi'],
      tan: ['касательная', 'tangent', 'urinma'], par: ['парабола', 'parabola', 'parabola'], ord: ['первая ненулевая', 'first non-zero', 'birinchi noldan farqli'],
      go: ['К точке, где $f\'=0$', 'To a point where $f\'=0$', "$f'=0$ bo‘lgan nuqtaga"],
      say: {
        slope: ["$f'(x_0)=$ {d}, не ноль: решает линейный член, функция просто {w}.", "$f'(x_0)=$ {d}, not zero: the linear term decides, the function simply {w}.", "$f'(x_0)=$ {d}, nol emas: chiziqli had hal qiladi, funksiya shunchaki {w}."],
        min: ["$f'=0$, $f''=$ {s} больше нуля: парабола ветвями вверх, это минимум.", "$f'=0$, $f''=$ {s} is positive: the parabola opens upwards, this is a minimum.", "$f'=0$, $f''=$ {s} musbat: parabola shoxlari yuqoriga, bu minimum."],
        max: ["$f'=0$, $f''=$ {s} меньше нуля: парабола ветвями вниз, это максимум.", "$f'=0$, $f''=$ {s} is negative: the parabola opens downwards, this is a maximum.", "$f'=0$, $f''=$ {s} manfiy: parabola shoxlari pastga, bu maksimum."],
        zero: ["$f'=f''=0$: парабола выродилась в прямую и молчит. Первая ненулевая производная — номер {k}: ", "$f'=f''=0$: the parabola has degenerated into a line and is silent. The first non-zero derivative has number {k}: ", "$f'=f''=0$: parabola to‘g‘ri chiziqqa aylandi va jim. Birinchi noldan farqli hosila raqami {k}: "],
        even: ['чётный, поэтому это минимум.', 'even, so this is a minimum.', 'juft, shuning uchun bu minimum.'], odd: ['нечётный, поэтому экстремума нет.', 'odd, so there is no extremum.', 'toq, shuning uchun ekstremum yo‘q.'],
      },
      jump: { cub: [-1, 0, 1], cos: [0, Math.PI], cube: [0], quart: [0] },
    };
    const fig = F.shell(el, { kicker: kicker(cfg.n || 2), title: t(T.title) });
    const w = width(fig.plot);
    let id = 'cub';
    const st = { x: 1 };
    const p = new MC.Plot(fig.plot, { width: w, height: Math.round(w * 0.56), x: G.FN.cub.x, y: G.FN.cub.y, label: t(T.title) });
    const ch = F.seg(opts(['cub', 'cos', 'cube', 'quart']), id, (v) => pick(v), t(W.fn));
    const sx = F.slider({ label: '$x_0$', min: 0, max: 1, step: 0.001, value: 0, fmt: () => num(st.x), oninput: (v) => { const d = G.FN[id].x; st.x = d[0] + v * (d[1] - d[0]); draw(true); } });
    const jumps = row();
    fig.controls.append(ch.el, sx.el, jumps);
    const ro = F.readout(fig.readout, [{ key: 'd', label: "$f'(x_0)$" }, { key: 's', label: "$f''(x_0)$" }, { key: 'k', label: t(T.ord) }]);
    let hd = null;
    const sync = () => { const d = G.FN[id].x; sx.set((st.x - d[0]) / (d[1] - d[0])); };
    function pick(v, x) {
      id = v; ch.set(v); st.x = x !== undefined ? x : { cub: 1, cos: 0, cube: 0, quart: 0 }[v];
      p.setDomain(G.FN[v].x, G.FN[v].y); p.axes({ xLabel: 'x', yLabel: 'y' });
      jumps.replaceChildren(...T.jump[v].map((q) => F.button(null, F.rich('$x_0=' + (q === Math.PI ? R`\pi` : q) + '$'), () => { st.x = q; sync(); draw(); })));
      hd = null; sync(); draw();
    }
    function draw(keep) {
      const d = G.FN[id].d;
      const x = st.x;
      const [f0, f1, f2] = [d[0](x), d[1](x), d[2](x)];
      p.clear();
      p.fn(d[0], 'curve');
      p.lineSlope(x, f0, f1, 'curve faint dash');
      p.fn((z) => f0 + f1 * (z - x) + (f2 / 2) * (z - x) ** 2, 'curve accent');
      const lx = p.xd[1];
      p.text(lx, p.yd[0], t(T.par), 'lbl accent', { anchor: 'end', dy: -26 });
      p.text(lx, p.yd[0], t(T.tan), 'lbl', { anchor: 'end', dy: -8 });
      const nh = p.handle(x, f0, (q) => { const m = G.FN[id].x; st.x = U.clamp(q.x, m[0], m[1]); for (const j of T.jump[id]) if (Math.abs(st.x - j) < 0.04) st.x = j; sync(); draw(true); }, 'ink');
      if (keep && hd) { nh.el.replaceWith(hd.el); hd.place(x, f0); } else hd = nh;
      const o = G.byOrder(G.FN[id], x, 5e-3);
      ro.set('d', num(f1)); ro.set('s', num(f2), f2 > 5e-3 ? 'warm' : f2 < -5e-3 ? 'accent' : '');
      ro.set('k', o.k ? 'f' + (o.k < 4 ? '′'.repeat(o.k) : '⁽⁴⁾') + ' = ' + num(o.v) : '—');
      const fill = (s) => s.replace('{d}', num(f1)).replace('{s}', num(f2)).replace('{k}', o.k).replace('{w}', t(W[o.kind] || W.flat));
      note(fig, o.k === 1 ? fill(t(T.say.slope)) : o.k === 2 ? fill(t(T.say[o.kind])) : fill(t(T.say.zero)) + t(o.k % 2 ? T.say.odd : T.say.even));
    }
    pick('cub');
    reg.taylor = { el, set(s) { pick(s.id || id, s.x); } };
  });

  MC.widget('gp-edge', (el, cfg) => {
    const T = {
      title: ['Самая высокая и самая низкая точка отрезка', 'The highest and the lowest point of an interval', 'Kesmaning eng baland va eng past nuqtasi'],
      a: ['Левый конец $a$', 'Left end $a$', 'Chap uch $a$'], b: ['Правый конец $b$', 'Right end $b$', 'O‘ng uch $b$'], open: ['концы не входят', 'the ends are excluded', 'uchlar kirmaydi'],
      hi: ['наибольшее', 'largest', 'eng katta'], lo: ['наименьшее', 'smallest', 'eng kichik'], cand: ['кандидатов', 'candidates', 'nomzodlar'], no: ['не достигается', 'not attained', 'erishilmaydi'],
      say: ['Сравниваем значения в кандидатах: ', 'Compare the values at the candidates: ', 'Nomzodlardagi qiymatlarni solishtiramiz: '],
      miss: [' Конец не входит в промежуток, поэтому к этому значению можно подойти сколь угодно близко, но достичь его нельзя.', ' The end does not belong to the interval, so you can get arbitrarily close to this value but never reach it.', ' Uch oraliqqa kirmaydi, shuning uchun bu qiymatga istalgancha yaqinlashish mumkin, lekin unga erishib bo‘lmaydi.'],
      inn: ['внутри', 'inside', 'ichida'], end: ['конец', 'end', 'uch'],
    };
    const fig = F.shell(el, { kicker: kicker(cfg.n || 3), title: t(T.title) });
    const w = width(fig.plot);
    const fn = G.FN.cub;
    const st = { a: -2, b: 2.5, open: false };
    const p = new MC.Plot(fig.plot, { width: w, height: Math.round(w * 0.56), x: [-2.6, 3.2], y: [-9, 19.5], label: t(T.title) });
    p.axes({ xLabel: 'x', yLabel: 'y' });
    const sa = F.slider({ label: t(T.a), min: -2.4, max: 0.9, step: 0.05, value: st.a, oninput: (v) => { st.a = v; draw(); } });
    const sb = F.slider({ label: t(T.b), min: 1, max: 3, step: 0.05, value: st.b, oninput: (v) => { st.b = v; draw(); } });
    const ck = F.check(t(T.open), st.open, (v) => { st.open = v; draw(); });
    fig.controls.append(sa.el, sb.el, ck.el);
    const ro = F.readout(fig.readout, [{ key: 'hi', label: t(T.hi) }, { key: 'lo', label: t(T.lo) }, { key: 'n', label: t(T.cand) }]);
    function draw() {
      const E = G.extremes(fn, st.a, st.b, [-1, 1], st.open);
      p.clear();
      p.fn(fn.d[0], 'curve faint');
      p.fn(fn.d[0], 'curve', { from: st.a, to: st.b });
      for (const x of [st.a, st.b]) p.seg(x, p.yd[0], x, fn.d[0](x), 'drop');
      p.seg(st.a, p.yd[0] + 0.2, st.b, p.yd[0] + 0.2, 'curve thick');
      for (const c of E.list) {
        const hi = E.argHi.includes(c);
        const lo = E.argLo.includes(c);
        p.dot(c.x, c.y, c.end && st.open ? 'hollow' : hi ? 'warm' : lo ? 'accent' : '', hi || lo ? 7 : 5);
      }
      const at = (q) => q.map((c) => num(c.x)).join(' · ');
      ro.set('hi', E.hasHi ? num(E.hi) + ' (x = ' + at(E.argHi.filter((c) => !st.open || !c.end)) + ')' : t(T.no), 'warm');
      ro.set('lo', E.hasLo ? num(E.lo) + ' (x = ' + at(E.argLo.filter((c) => !st.open || !c.end)) + ')' : t(T.no), 'accent');
      ro.set('n', String(E.list.length));
      fig.note.textContent = t(T.say) + E.list.map((c) => 'f(' + num(c.x) + ') = ' + num(c.y)).join('; ') + '.' + (E.hasHi && E.hasLo ? '' : t(T.miss));
    }
    draw();
    reg.edge = { el, set(s) { Object.assign(st, s); sa.set(st.a); sb.set(st.b); ck.input.checked = st.open; draw(); } };
  });

  /** Тренировка «Назовите точку»: рисунок части 2 и раздел тренажёра. */
  function guess(el, cfg) {
    const T = {
      title: ['Тренировка: назовите точку', 'Practice: name the point', 'Mashq: nuqtani ayting'], ask: ['Что происходит с функцией в отмеченной точке?', 'What happens to the function at the marked point?', 'Belgilangan nuqtada funksiya bilan nima sodir bo‘ladi?'],
      next: ['Следующая точка', 'Next point', 'Keyingi nuqta'], ok: ['Верно. ', 'Correct. ', 'To‘g‘ri. '], no: ['Нет, верный ответ: ', 'No, the right answer is: ', 'Yo‘q, to‘g‘ri javob: '], sc: ['Верно', 'Correct', 'To‘g‘ri'], row: ['Подряд', 'In a row', 'Ketma-ket'], best: ['Лучшая серия', 'Best streak', 'Eng yaxshi seriya'],
      opt: { left: ['← растёт влево', '← grows to the left', '← chapga o‘sadi'], right: ['растёт вправо →', 'grows to the right →', 'o‘ngga o‘sadi →'], min: ['минимум', 'minimum', 'minimum'], max: ['максимум', 'maximum', 'maksimum'], flat: ["$f'=0$, но экстремума нет", "$f'=0$, but no extremum", "$f'=0$, lekin ekstremum yo‘q"] },
      why: {
        right: ['Слева от точки кривая ниже, справа выше.', 'To the left of the point the curve is lower, to the right it is higher.', 'Nuqtadan chapda egri chiziq past, o‘ngda baland.'], left: ['Слева от точки кривая выше, справа ниже.', 'To the left of the point the curve is higher, to the right it is lower.', 'Nuqtadan chapda egri chiziq baland, o‘ngda past.'],
        min: ['Соседи с обеих сторон выше.', 'The neighbours on both sides are higher.', 'Ikki tomondagi qo‘shnilar baland.'], max: ['Соседи с обеих сторон ниже.', 'The neighbours on both sides are lower.', 'Ikki tomondagi qo‘shnilar past.'],
        flat: ['Касательная горизонтальна, но кривая проходит точку насквозь: с одной стороны она ниже, с другой выше.', 'The tangent is horizontal, but the curve goes right through the point: lower on one side, higher on the other.', 'Urinma gorizontal, lekin egri chiziq nuqtadan o‘tib ketadi: bir tomonda past, boshqa tomonda baland.'],
      },
      sharp: [' Производной здесь нет, и ответ дают сами соседи.', ' There is no derivative here, and the neighbours themselves give the answer.', ' Bu yerda hosila yo‘q, javobni qo‘shnilarning o‘zi beradi.'], slope: [' Наклон касательной ', ' The slope of the tangent is ', ' Urinma qiyaligi '],
    };
    const fig = F.shell(el, { kicker: cfg.n ? kicker(cfg.n) : t(['Тренировка', 'Practice', 'Mashq']), title: t(cfg.n ? T.title : T.ask) });
    const w = width(fig.plot);
    const p = new MC.Plot(fig.plot, { width: w, height: Math.round(w * 0.46), x: [-1, 1], y: [-1, 1], label: t(T.ask) });
    const r = G.rng(cfg.seed || (Date.now() / 1000) | 0);
    const sc = { ok: 0, all: 0, run: 0, best: MC.storage.get('growth-best', 0) || 0 };
    let q = null;
    let got = null;
    const btns = ['left', 'right', 'min', 'max', 'flat'].map((k) => { const b = H('button', { type: 'button', class: 'b2 small', 'data-k': k }, F.rich(t(T.opt[k]))); b.addEventListener('click', () => answer(k)); return b; });
    const nx = F.button('next', t(T.next), () => next());
    fig.controls.append(H('div', { class: 'row gp-ans', role: 'group', 'aria-label': t(T.ask) }, btns), row(nx));
    const ro = F.readout(fig.readout, [{ key: 'ok', label: t(T.sc) }, { key: 'run', label: t(T.row) }, { key: 'best', label: t(T.best) }]);
    function answer(k) {
      if (got) return;
      got = k;
      sc.all++;
      if (k === q.kind) { sc.ok++; sc.run++; if (sc.run > sc.best) { sc.best = sc.run; MC.storage.set('growth-best', sc.best); } } else sc.run = 0;
      draw();
      nx.focus({ preventScroll: true });
    }
    function next() { let n; do n = G.question(r); while (q && n.id === q.id && n.x === q.x); q = n; got = null; draw(); }
    function draw() {
      const [a, b] = q.xr;
      const ys = [];
      for (let i = 0; i <= 200; i++) ys.push(q.f(a + ((b - a) * i) / 200));
      const [lo, hi] = [Math.min(...ys), Math.max(...ys)];
      const m = (hi - lo) * 0.12 || 1;
      p.setDomain([a, b], [lo - m, hi + m]);
      p.axes({ labels: false });
      p.clear();
      p.fn(q.f, 'curve');
      const y = q.f(q.x);
      if (got) {
        if (q.smooth) p.lineSlope(q.x, y, q.slope, 'curve faint dash');
        const e = (b - a) * 0.075;
        for (const s of [-1, 1]) { const y1 = q.f(q.x + s * e); p.dot(q.x + s * e, y1, y1 > y ? 'warm' : 'accent', 5); }
      }
      p.dot(q.x, y, '', 7);
      btns.forEach((b2) => { const k = b2.dataset.k; b2.disabled = !!got; b2.classList.toggle('good', !!got && k === q.kind); b2.classList.toggle('miss', got === k && k !== q.kind); });
      nx.disabled = !got;
      ro.set('ok', sc.ok + ' / ' + sc.all); ro.set('run', String(sc.run)); ro.set('best', String(sc.best));
      if (!got) return fig.note.replaceChildren(F.rich(t(T.ask)));
      const good = got === q.kind;
      note(fig, (good ? t(T.ok) : t(T.no) + t(T.opt[q.kind]).replace(/[←→]/g, '').trim() + '. ') + t(T.why[q.kind]) + (q.smooth ? t(T.slope) + (L === 2 ? num(q.slope) + ' ga teng.' : num(q.slope) + '.') : t(T.sharp)));
    }
    next();
    return { el, next, answer, get: () => q };
  }
  MC.widget('gp-guess', (el, cfg) => { reg.guess = Object.assign(guess(el, cfg), { set() {} }); });

  /* ================================================================ часть 3 */
  const clip2 = (P, x, y, dx, dy) => { let k = 1; for (const [c, d, r] of [[x, dx, P.xd], [y, dy, P.yd]]) { if (d > 0) k = Math.min(k, (r[1] - c) / d); if (d < 0) k = Math.min(k, (r[0] - c) / d); } return [x + dx * k, y + dy * k]; };

  MC.widget('gp-dir', (el, cfg) => {
    const T = {
      title: ['Рост зависит от направления', 'Growth depends on the direction', 'O‘sish yo‘nalishga bog‘liq'], phi: ['Направление $\\varphi$', 'Direction $\\varphi$', 'Yo‘nalish $\\varphi$'], map: ['Карта функции: стрелка градиента, выбранное направление и сектор роста', 'A map of the function: the gradient arrow, the chosen direction and the sector of growth', 'Funksiya xaritasi: gradiyent strelkasi, tanlangan yo‘nalish va o‘sish sektori'], rate: ['Скорость роста по каждому направлению', 'The rate of growth in every direction', 'Har bir yo‘nalishdagi o‘sish tezligi'],
      grad: ['градиент', 'gradient', 'gradiyent'], len: ['его длина', 'its length', 'uning uzunligi'], d: ['рост по $\\mathbf u$', 'growth along $\\mathbf u$', '$\\mathbf u$ bo‘ylab o‘sish'], v: ['вывод', 'conclusion', 'xulosa'],
      up: ['растёт', 'grows', 'o‘sadi'], dn: ['убывает', 'falls', 'kamayadi'], no: ['не меняется', 'does not change', 'o‘zgarmaydi'],
      b: [['По градиенту', 'Along the gradient', 'Gradiyent bo‘ylab'], ['Против', 'Against it', 'Unga qarshi'], ['Поперёк', 'Across it', 'Ko‘ndalang']],
      say: ['Оранжевый полукруг — направления, в которых функция растёт, синий — в которых убывает. Быстрее всего рост вдоль градиента.', 'The orange half-disc is the directions in which the function grows, the blue one those in which it falls. The growth is fastest along the gradient.', 'To‘q sariq yarim doira — funksiya o‘sadigan yo‘nalishlar, ko‘ki — kamayadigan yo‘nalishlar. Eng tez o‘sish gradiyent bo‘ylab.'],
      zero: ['Градиент ноль: по всем направлениям скорость роста нулевая. Чтобы понять точку, нужна кривизна.', 'The gradient is zero: the rate of growth is zero in every direction. To understand the point, curvature is needed.', 'Gradiyent nol: barcha yo‘nalishlarda o‘sish tezligi nol. Nuqtani tushunish uchun egrilik kerak.'],
    };
    const fig = F.shell(el, { kicker: kicker(cfg.n || 1), title: t(T.title) });
    const two = H('div', { class: 'gp-two' }, H('div'), H('div'));
    fig.plot.append(two);
    const w = Math.min(420, Math.round(two.firstChild.clientWidth || 340));
    const D = [-2.4, 2.4];
    const a = new MC.Plot(two.firstChild, { width: w, height: w, x: D, y: D, equal: true, label: t(T.map), margin: { l: 28, r: 8, t: 10, b: 26 } });
    const b = new MC.Plot(two.lastChild, { width: w, height: w, x: [0, 360], y: [-6, 6], label: t(T.rate), margin: { l: 36, r: 12, t: 10, b: 26 } });
    let id = 'ravine';
    const st = { x: 1.6, y: 0.6, phi: 20 };
    const ch = F.seg(['bowl', 'ravine', 'saddle', 'study'].map((k) => ({ value: k, label: '$' + loc(G.FXY[k].tex) + '$' })), id, (v) => pick(v), t(W.fn));
    const sp = F.slider({ label: t(T.phi), min: 0, max: 360, step: 1, value: st.phi, fmt: (v) => num(v, 0) + '°', oninput: (v) => { st.phi = v; draw(true); } });
    const go = (k) => () => { const g = G.FXY[id].g(st.x, st.y); st.phi = (Math.atan2(g[1], g[0]) * 180 / Math.PI + k + 720) % 360; sp.set(st.phi); draw(); };
    fig.controls.append(ch.el, sp.el, row([0, 180, 90].map((k, i) => F.button(null, t(T.b[i]), go(k)))));
    const ro = F.readout(fig.readout, [{ key: 'g', label: t(T.grad) }, { key: 'n', label: t(T.len) }, { key: 'd', label: t(T.d) }, { key: 'v', label: t(T.v) }]);
    let hd = null;
    function pick(v) { id = v; ch.set(v); a.axes({ xLabel: 'x', yLabel: 'y', grid: false }); a.contours(G.FXY[v].f, G.FXY[v].lv.concat(G.FXY[v].lv.map((q) => q * 2.6))); hd = null; draw(); }
    function draw(keep) {
      const { x, y } = st;
      const g = G.FXY[id].g(x, y);
      const n = Math.hypot(...g);
      const ph = (st.phi * Math.PI) / 180;
      const d = G.dirDer(g, ph);
      a.clear();
      const rr = 0.85;
      const has = n > 1e-3;
      const g0 = Math.atan2(g[1], g[0]);
      if (has) for (const [s, cls] of [[0, 'area warm'], [Math.PI, 'area']]) a.polygon([[x, y], ...Array.from({ length: 41 }, (_, i) => { const q = g0 + s - Math.PI / 2 + (Math.PI * i) / 40; return [x + rr * Math.cos(q), y + rr * Math.sin(q)]; })], cls);
      const ray = (q, len, cls) => { const e = clip2(a, x, y, len * Math.cos(q), len * Math.sin(q)); a.arrow(x, y, e[0], e[1], cls); return e; };
      if (has) { ray(g0, 1.15, 'warm'); ray(g0 + Math.PI, 1.15, 'accent'); }
      const e = ray(ph, 0.85, 'ink');
      a.text(e[0], e[1], 'u', 'lbl ink', { dx: 8 * Math.cos(ph) - 4, dy: -8 * Math.sin(ph) + 4 });
      const nh = a.handle(x, y, (q) => { st.x = U.clamp(q.x, -2.2, 2.2); st.y = U.clamp(q.y, -2.2, 2.2); for (const z of [[0, 0], [1, 0], [-1, 0]]) if (Math.hypot(st.x - z[0], st.y - z[1]) < 0.09 && Math.hypot(...G.FXY[id].g(...z)) < 1e-9) [st.x, st.y] = z; draw(true); }, 'ink');
      if (keep && hd) { nh.el.replaceWith(hd.el); hd.place(x, y); } else hd = nh;
      const m = Math.max(1, n * 1.15);
      b.setDomain(null, [-m, m]);
      b.axes({ xTicks: [0, 90, 180, 270, 360], yCount: 5, zero: false, xLabel: 'φ°' });
      b.clear();
      const cv = (s) => Array.from({ length: 181 }, (_, i) => [2 * i, Math.max(0, s * G.dirDer(g, (i * Math.PI) / 90)) * s]);
      b.polygon([[0, 0], ...cv(1), [360, 0]], 'area warm'); b.polygon([[0, 0], ...cv(-1), [360, 0]], 'area');
      b.fn((q) => G.dirDer(g, (q * Math.PI) / 180), 'curve');
      b.seg(st.phi, -m, st.phi, m, 'guide');
      const s = G.sgn(d, 5e-3);
      b.dot(st.phi, d, s > 0 ? 'warm' : s < 0 ? 'accent' : '', 6);
      ro.set('g', U.pt(+g[0].toFixed(2) || 0, +g[1].toFixed(2) || 0)); ro.set('n', num(n)); ro.set('d', num(d), s > 0 ? 'warm' : s < 0 ? 'accent' : ''); ro.set('v', t(s > 0 ? T.up : s < 0 ? T.dn : T.no));
      note(fig, t(has ? T.say : T.zero));
    }
    pick(id);
    reg.dir = { el, set(s) { Object.assign(st, s); sp.set(st.phi); pick(s.id || id); } };
  });

  MC.widget('gp-hess', (el, cfg) => {
    const T = {
      title: ['Поверхность около точки, где градиент ноль', 'The surface near a point where the gradient is zero', 'Gradiyent nol bo‘lgan nuqta yaqinidagi sirt'],
      pre: ['Готовые точки', 'Ready-made points', 'Tayyor nuqtalar'],
      P: { min: [1.6, 0, 1, ['минимум', 'minimum', 'minimum']], max: [-1.6, 0, -1, ['максимум', 'maximum', 'maksimum']], saddle: [1.6, 0, -1.4, ['седло', 'saddle', 'egar']], trap: [1, 1.6, 1, ['ловушка', 'trap', 'tuzoq']], valley: [1, 1, 1, ['долина', 'valley', 'vodiy']] },
      v: ['вид точки', 'kind of point', 'nuqta turi'], det: ['определитель', 'determinant', 'determinant'],
      k: { min: ['минимум', 'minimum', 'minimum'], max: ['максимум', 'maximum', 'maksimum'], saddle: ['седло', 'saddle', 'egar'], degenerate: ['не решено', 'undecided', 'hal bo‘lmagan'] },
      say: {
        min: ['Оба собственных значения положительны: куда ни пойди, поверхность поднимается.', 'Both eigenvalues are positive: wherever you go, the surface rises.', 'Ikkala xos qiymat musbat: qayerga yurmang, sirt ko‘tariladi.'],
        max: ['Оба собственных значения отрицательны: по всем направлениям спуск.', 'Both eigenvalues are negative: it goes down in every direction.', 'Ikkala xos qiymat manfiy: barcha yo‘nalishlarda pasayish.'],
        saddle: ['Знаки разные: вдоль оранжевой линии поверхность растёт, вдоль синей убывает.', 'The signs differ: along the orange line the surface grows, along the blue one it falls.', 'Ishoralar har xil: to‘q sariq chiziq bo‘ylab sirt o‘sadi, ko‘k chiziq bo‘ylab kamayadi.'],
        degenerate: ['Одно из собственных значений ноль: вдоль этого направления квадратичная часть молчит, нужны следующие члены.', 'One of the eigenvalues is zero: along this direction the quadratic part is silent, and the next terms are needed.', 'Xos qiymatlardan biri nol: bu yo‘nalishda kvadratik qism jim, keyingi hadlar kerak.'],
        trap: [' А по осям $x$ и $y$ (штриховые линии) она растёт. Проверить только оси — мало.', ' Yet along the axes $x$ and $y$ (dashed lines) it grows. Checking only the axes is not enough.', ' $x$ va $y$ o‘qlari bo‘ylab (uzuq chiziqlar) esa o‘sadi. Faqat o‘qlarni tekshirish yetarli emas.'],
      },
    };
    const fig = F.shell(el, { kicker: kicker(cfg.n || 2), title: t(T.title) });
    const w = Math.min(640, width(fig.plot));
    const D = [-1.5, 1.5];
    const st = { a: 1.6, b: 0, c: -1.4 };
    const v = new MC.Plot3D(fig.plot, { width: w, height: Math.round(w * (w < 460 ? 0.95 : 0.7)), x: D, y: D, z: [-3.2, 3.2], label: t(T.title), labels: { x: 'x', y: 'y', z: 'f' }, onview: () => paint() });
    const pr = H('div', { class: 'seg', role: 'group', 'aria-label': t(T.pre) }, Object.keys(T.P).map((k) => { const b = H('button', { type: 'button', 'data-k': k, 'aria-pressed': 'false' }, t(T.P[k][3])); b.addEventListener('click', () => set({ p: k })); return b; }));
    const sl = ['a', 'b', 'c'].map((k, i) => F.slider({ label: ['$a=f_{xx}$', '$b=f_{xy}$', '$c=f_{yy}$'][i], min: -2, max: 2, step: 0.1, value: st[k], oninput: (q) => { st[k] = Math.round(q * 10) / 10; build(); } }));
    fig.controls.append(pr, ...sl.map((s) => s.el));
    const ro = F.readout(fig.readout, [{ key: 'l1', label: '$\\lambda_1$' }, { key: 'l2', label: '$\\lambda_2$' }, { key: 'd', label: t(T.det) }, { key: 'v', label: t(T.v) }]);
    const f = (x, y) => (st.a * x * x + 2 * st.b * x * y + st.c * y * y) / 2;
    function set(s) { if (s.p) [st.a, st.b, st.c] = T.P[s.p]; else Object.assign(st, s); ['a', 'b', 'c'].forEach((k, i) => sl[i].set(st[k])); build(); }
    function build() {
      v.setSurface(f, { n: w < 460 ? 20 : 26, clip: true });
      paint();
      const E = G.eig(st.a, st.b, st.c);
      const k = G.hessKind(E.l1, E.l2, 1e-6);
      const cl = (q) => (q > 1e-6 ? 'warm' : q < -1e-6 ? 'accent' : '');
      ro.set('l1', num(E.l1), cl(E.l1)); ro.set('l2', num(E.l2), cl(E.l2)); ro.set('d', num(E.det)); ro.set('v', t(T.k[k]));
      note(fig, t(T.say[k]) + (k === 'saddle' && st.a > 0 && st.c > 0 ? t(T.say.trap) : ''));
      pr.querySelectorAll('button').forEach((b) => { const q = T.P[b.dataset.k]; b.setAttribute('aria-pressed', String(q[0] === st.a && q[1] === st.b && q[2] === st.c)); });
    }
    function line(dx, dy, cls, o) {
      const m = 1.5 / Math.max(Math.abs(dx), Math.abs(dy));
      const pts = Array.from({ length: 49 }, (_, i) => { const s = m * (i / 24 - 1); const z = f(s * dx, s * dy); return Math.abs(z) <= 3.2 ? [s * dx, s * dy, z] : null; });
      v.line3(pts, cls, o);
    }
    function paint() {
      const E = G.eig(st.a, st.b, st.c);
      v.begin();
      const cl = (q) => (q > 1e-6 ? 'warm' : q < -1e-6 ? 'accent' : 'ink');
      line(1, 0, 'curve thin dash', { bias: 0.12 }); line(0, 1, 'curve thin dash', { bias: 0.12 });
      line(E.v1[0], E.v1[1], 'curve thick ' + cl(E.l1), { bias: 0.2 }); line(E.v2[0], E.v2[1], 'curve thick ' + cl(E.l2), { bias: 0.2 });
      v.dot3(0, 0, 0, '', 6, { bias: 0.4 });
      v.render();
    }
    set({ p: 'saddle' });
    reg.hess = { el, set };
  });

  MC.widget('gp-net', (el, cfg) => {
    const T = {
      title: ['Потери сети из двух весов: $L=\\tfrac12(uv-1)^2$', 'The loss of a network with two weights: $L=\\tfrac12(uv-1)^2$', 'Ikki vaznli tarmoq yo‘qotishi: $L=\\tfrac12(uv-1)^2$'], map: ['Карта потерь: седло в начале координат, две долины минимумов и путь спуска', 'The loss map: a saddle at the origin, two valleys of minima and the path of descent', 'Yo‘qotish xaritasi: koordinatalar boshida egar, ikki minimumlar vodiysi va tushish yo‘li'], lc: ['Потери по шагам', 'The loss step by step', 'Qadamlar bo‘yicha yo‘qotish'],
      eta: ['Темп $\\eta$', 'Rate $\\eta$', 'Tezlik $\\eta$'], stp: ['шаг', 'step', 'qadam'], play: ['Спуск', 'Descend', 'Tushish'], step: ['Шаг', 'Step', 'Qadam'],
      starts: ['Старт', 'Start', 'Boshlanish'], S: { near: [0.1, 0.1, ['у седла', 'near the saddle', 'egar yonida']], far: [2, 0.2, ['далеко', 'far away', 'uzoqda']], ridge: [1, -1, ['на гребне', 'on the ridge', 'tizmada']], off: [1, -1.01, ['чуть сбоку', 'slightly off', 'sal chetda']] },
      L: ['потери', 'loss', 'yo‘qotish'], g: ['длина градиента', 'gradient length', 'gradiyent uzunligi'], n: ['шагов сделано', 'steps made', 'qadamlar soni'], got: ['до $L<0{,}01$', 'until $L<0{,}01$', '$L<0{,}01$ gacha'], never: ['не дойдёт', 'never', 'yetmaydi'],
      say: {
        start: ['Потяните старт или выберите готовый и нажмите «Спуск». Жирная линия — минимумы $uv=1$, точка в центре — седло.', 'Drag the start or choose a ready-made one and press “Descend”. The thick line is the minima $uv=1$, the point in the centre is the saddle.', 'Boshlanish nuqtasini torting yoki tayyorini tanlab, «Tushish»ni bosing. Qalin chiziq — $uv=1$ minimumlari, markazdagi nuqta — egar.'],
        slow: ['Плато: градиент мал, потери почти стоят. Это не минимум, а окрестность седла.', 'A plateau: the gradient is small, the loss almost stands still. This is not a minimum but the neighbourhood of a saddle.', 'Plato: gradiyent kichik, yo‘qotish deyarli turibdi. Bu minimum emas, egar atrofi.'],
        go: ['Склон найден, потери быстро падают.', 'The slope has been found, the loss falls quickly.', 'Qiyalik topildi, yo‘qotish tez tushmoqda.'],
        done: ['Дно долины: $uv\\approx1$. Вдоль жирной линии потери не меняются, минимумов бесконечно много.', 'The bottom of the valley: $uv\\approx1$. Along the thick line the loss does not change, there are infinitely many minima.', 'Vodiy tubi: $uv\\approx1$. Qalin chiziq bo‘ylab yo‘qotish o‘zgarmaydi, minimumlar cheksiz ko‘p.'],
        stuck: ['Спуск пришёл в седло и остановился: $L=0{,}5$. С гребня $u=-v$ он не сворачивает, но сдвиг на $0{,}01$ всё меняет.', 'The descent came to the saddle and stopped: $L=0{,}5$. It does not turn off the ridge $u=-v$, but a shift of $0{,}01$ changes everything.', 'Tushish egarga keldi va to‘xtadi: $L=0{,}5$. U $u=-v$ tizmasidan burilmaydi, lekin $0{,}01$ siljish hammasini o‘zgartiradi.'],
        jump: ['Темп велик: шаги перелетают долину.', 'The rate is large: the steps fly over the valley.', 'Tezlik katta: qadamlar vodiydan oshib ketmoqda.'],
      },
    };
    const N = 100;
    const fig = F.shell(el, { kicker: kicker(cfg.n || 3), title: t(T.title) });
    const two = H('div', { class: 'gp-two' }, H('div'), H('div'));
    fig.plot.append(two);
    const w = Math.min(420, Math.round(two.firstChild.clientWidth || 340));
    const a = new MC.Plot(two.firstChild, { width: w, height: w, x: [-2.4, 2.4], y: [-2.4, 2.4], equal: true, label: t(T.map), margin: { l: 28, r: 8, t: 10, b: 26 } });
    const b = new MC.Plot(two.lastChild, { width: w, height: w, x: [0, N], y: [0, 1], label: t(T.lc), margin: { l: 36, r: 12, t: 10, b: 26 } });
    a.axes({ xLabel: 'u', yLabel: 'v', grid: false });
    a.contours(G.NET.f, [0.02, 0.125, 0.3, 0.5, 0.8, 1.3, 2.2, 4, 7, 11], { major: (c) => c === 0.5 });
    const st = { u: 0.1, v: 0.1, eta: 0.1, n: 0 };
    let path = [];
    const ch = F.seg(Object.keys(T.S).map((k) => ({ value: k, label: t(T.S[k][2]) })), 'near', (k) => { pl.pause(); [st.u, st.v] = T.S[k]; reset(); }, t(T.starts));
    const se = F.slider({ label: t(T.eta), min: 0.02, max: 0.6, step: 0.01, value: st.eta, oninput: (q) => { pl.pause(); st.eta = q; reset(); } });
    const pl = F.player(() => { if (st.n >= path.length - 1) return false; st.n++; draw(true); return true; }, { interval: 60, onchange: (on) => pb.replaceChildren(MC.ui.icon(on ? 'pause' : 'play'), t(on ? W.stop : T.play)) });
    const pb = F.button('play', t(T.play), () => { if (!pl.playing() && st.n >= path.length - 1) st.n = 0; pl.toggle(); });
    const sb = F.button('step', t(T.step), () => { pl.pause(); if (st.n < path.length - 1) st.n++; draw(true); });
    fig.controls.append(ch.el, se.el, row(pb, sb));
    const ro = F.readout(fig.readout, [{ key: 'n', label: t(T.n) }, { key: 'L', label: t(T.L) }, { key: 'g', label: t(T.g) }, { key: 'k', label: loc(t(T.got)) }]);
    let hd = null;
    function reset(keep) { path = G.descend(st.u, st.v, st.eta, N); st.n = 0; const m = Math.max(0.6, Math.min(4, path[0].L * 1.1)); b.setDomain(null, [0, m]); b.axes({ xLabel: t(T.stp), yLabel: 'L', yCount: 5, zero: true }); draw(keep); }
    function draw(keep) {
      const q = path[st.n];
      a.clear(); b.clear();
      for (const s of [1, -1]) a.path(Array.from({ length: 121 }, (_, i) => { const u = 0.41 * (2.45 / 0.41) ** (i / 120); return [s * u, s / u]; }), 'curve');
      a.seg(-2.4, 2.4, 2.4, -2.4, 'guide');
      a.dot(0, 0, 'hollow', 5);
      a.path(path.slice(0, st.n + 1).map((c) => [c.u, c.v]), 'path-line');
      for (let i = 1; i < st.n; i++) a.dot(path[i].u, path[i].v, 'accent small', 2.5, 'main');
      if (st.n) a.dot(q.u, q.v, 'accent', 6);
      const nh = a.handle(st.u, st.v, (c) => { pl.pause(); st.u = U.clamp(c.x, -2.2, 2.2); st.v = U.clamp(c.y, -2.2, 2.2); ch.set(''); reset(true); }, 'ink');
      if (keep && hd) { nh.el.replaceWith(hd.el); hd.place(st.u, st.v); } else hd = nh;
      b.seg(0, 0.5, N, 0.5, 'guide');
      b.path(path.map((c, i) => [i, c.L]), 'curve faint');
      b.path(path.slice(0, st.n + 1).map((c, i) => [i, c.L]), 'curve accent');
      b.dot(st.n, q.L, 'accent', 5);
      const k = G.stepsTo(path, 0.01);
      ro.set('n', String(st.n)); ro.set('L', num(q.L, 4)); ro.set('g', num(q.g, 4)); ro.set('k', k < 0 ? t(T.never) : String(k));
      const up = st.n && q.L > path[st.n - 1].L + 1e-9;
      note(fig, t(T.say[!st.n ? 'start' : up ? 'jump' : q.L < 0.01 ? 'done' : Math.abs(q.L - 0.5) < 0.02 && q.g < 0.05 && k < 0 ? 'stuck' : Math.abs(q.L - 0.5) < 0.1 && q.g < 0.45 ? 'slow' : 'go']));
    }
    reset();
    reg.net = { el, set(s) { pl.pause(); if (s.p) { ch.set(s.p); [st.u, st.v] = T.S[s.p]; } if (s.eta) { st.eta = s.eta; se.set(s.eta); } reset(); if (s.play) pl.play(); } };
  });

  G.atlasText = A;
  /** Раздел #points тренажёра: на странице-приложении виджеты урока сами не запускаются. */
  function autoMount() { const h = root.document.getElementById('gp-points'); if (h && !h.dataset.on) { h.dataset.on = '1'; guess(h, {}); } }
  if (root.document && MC.bus) MC.bus.on('pageready', autoMount);
})(typeof window !== 'undefined' ? window : globalThis);
