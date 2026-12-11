/* Урок 8.3 «Обратное распространение в нейросети»: сеть 2–2–2 с анимацией прямого и обратного прохода
 * (mlp-pass), поверхность потерь по двум весам с путём спуска (mlp-surface, MC.Plot3D) и обучение
 * сети на плоскости (mlp-train). Движок — MC.backprop.mlp (lessons/lesson_8_1/backprop.js);
 * числа примера урока проверяет tests/js/backprop.test.js. */
(function (root) {
  'use strict';
  const MC = root.MC;
  if (!MC.widget || !root.document || !MC.backprop) return;
  const M = MC.backprop.mlp;
  const U = MC.util;
  const H = MC.h;
  const S = MC.svg;
  const B = MC.bpui;
  const fmt = (v, d = 3) => U.fmt(Math.abs(v) < 5e-13 ? 0 : v, d);
  const vec = (v, d = 3) => '(' + v.map((x) => fmt(x, d)).join(U.sep()) + ')';
  const mat = (A, d = 3) => '(' + A.map((r) => r.map((x) => fmt(x, d)).join(' ')).join(U.sep()) + ')';
  const sub = (n) => String(n).replace(/\d/g, (c) => '₀₁₂₃₄₅₆₇₈₉'[c]);
  const sup = (n) => String(n).replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);

  const T = MC.i18n.pick({
    ru: {
      p: {
        kicker: 'Рисунок 1', title: 'Сеть 2–2–2: прямой и обратный проход', aria: 'Схема сети с значениями нейронов и градиентами весов',
        cls: 'Верный класс', act: 'Активация', other: 'Другие веса', example: 'Веса из урока',
        layers: ['вход x', 'скрытый слой', 'логиты z²', 'softmax p', 'потери'],
        st: { h: 'Скрытый слой', o: 'Логиты', p: 'Softmax и потери', d2: 'δ² = p − y', g2: '∂L/∂W²', d1: 'δ¹', g1: '∂L/∂W¹', step: 'Шаг спуска' },
        det: {
          h: 'Каждый скрытый нейрон: $z^1 = W^1 x + b^1$, затем активация $a^1 = \\varphi(z^1)$.',
          o: 'Выходной слой линейный: $z^2 = W^2 a^1 + b^2$ — логиты, «сырые» оценки классов.',
          p: 'Softmax превращает логиты в вероятности, потери — минус логарифм вероятности верного класса.',
          d2: 'Обратный проход начинается с ошибки выхода: для softmax с перекрёстной энтропией $\\delta^2 = p - y$.',
          g2: 'Градиент веса — «ошибка выхода × вход связи»: $\\partial L/\\partial W^2 = \\delta^2 (a^1)^{\\mathsf T}$.',
          d1: 'Ошибка уходит назад по тем же весам, транспонированным, и умножается на $\\varphi\'(z^1)$: $\\delta^1 = (W^2)^{\\mathsf T}\\delta^2 \\odot \\varphi\'(z^1)$.',
          g1: 'Градиенты первого слоя: $\\partial L/\\partial W^1 = \\delta^1 x^{\\mathsf T}$.',
          step: 'Шаг градиентного спуска $W \\leftarrow W - \\eta\\, \\partial L/\\partial W$ с $\\eta = 0{,}1$ для всех весов и сдвигов сразу.',
        },
        log: 'Журнал вычислений', stepRes: (a, b) => 'Шаг η = 0,1 по всем параметрам: L = ' + a + ' → ' + b,
        note: (L, p) => 'Потери L = ' + L + ', вероятность верного класса p = ' + p + '. Оранжевые подписи — градиенты весов, толщина связи — их величина.',
      },
      s: {
        kicker: 'Рисунок 2', title: 'Поверхность потерь по двум весам', aria: 'Поверхность функции потерь по двум весам сети',
        pair: 'Веса', pairs: { out: 'W²₁₁ и W²₂₁', hid: 'W¹₁₁ и W¹₂₂' }, step: 'Шаг спуска', reset: 'Сначала',
        L: 'потери $L$', g: 'градиент (обратный проход)', n: 'центральная разность',
        note: 'Остальные веса заморожены. Оранжевая стрелка — антиградиент −∇L, найденный обратным проходом (шаг по касательной плоскости); синяя линия — путь градиентного спуска с η = 0,1 по поверхности.',
        rot: 'Поверните поверхность мышью или пальцем.',
      },
      t: {
        kicker: 'Рисунок 3', title: 'Обучение сети обратным распространением', aria: 'Точки двух классов и вероятность класса, которую выдаёт сеть', aria2: 'Кривая потерь по эпохам',
        data: 'Данные', datas: { moons: 'луны', circles: 'кольца', xor: 'XOR', spiral: 'спирали' },
        arch: 'Сеть', archs: { a: '1 слой × 8', b: '2 слоя × 8', c: '2 слоя × 16' }, act: 'Активация', lr: 'Темп $\\eta$',
        play: 'Учить', pause: 'Пауза', reset: 'Заново', epoch: 'эпоха', loss: 'потери', acc: 'точность',
        note: (e, l, a) => 'Эпоха ' + e + ': средние потери ' + l + ', верно ' + a + ' точек. Каждая эпоха — прямой проход по всем точкам, обратный проход и шаг спуска.',
        curve: 'потери по эпохам',
      },
    },
    en: {
      p: {
        kicker: 'Figure 1', title: 'A 2–2–2 network: forward and backward pass', aria: 'Network diagram with neuron values and weight gradients',
        cls: 'True class', act: 'Activation', other: 'Other weights', example: 'Weights from the lesson',
        layers: ['input x', 'hidden layer', 'logits z²', 'softmax p', 'loss'],
        st: { h: 'Hidden layer', o: 'Logits', p: 'Softmax and loss', d2: 'δ² = p − y', g2: '∂L/∂W²', d1: 'δ¹', g1: '∂L/∂W¹', step: 'Descent step' },
        det: {
          h: 'Each hidden neuron: $z^1 = W^1 x + b^1$, then the activation $a^1 = \\varphi(z^1)$.',
          o: 'The output layer is linear: $z^2 = W^2 a^1 + b^2$ — the logits, “raw” class scores.',
          p: 'Softmax turns logits into probabilities; the loss is minus the log-probability of the true class.',
          d2: 'The backward pass starts with the output error: for softmax with cross-entropy $\\delta^2 = p - y$.',
          g2: 'A weight’s gradient is “output error × the connection’s input”: $\\partial L/\\partial W^2 = \\delta^2 (a^1)^{\\mathsf T}$.',
          d1: 'The error flows back through the same weights, transposed, and is multiplied by $\\varphi\'(z^1)$: $\\delta^1 = (W^2)^{\\mathsf T}\\delta^2 \\odot \\varphi\'(z^1)$.',
          g1: 'Gradients of the first layer: $\\partial L/\\partial W^1 = \\delta^1 x^{\\mathsf T}$.',
          step: 'A gradient-descent step $W \\leftarrow W - \\eta\\, \\partial L/\\partial W$ with $\\eta = 0.1$ for all weights and biases at once.',
        },
        log: 'Computation log', stepRes: (a, b) => 'Step η = 0.1 over all parameters: L = ' + a + ' → ' + b,
        note: (L, p) => 'Loss L = ' + L + ', probability of the true class p = ' + p + '. Orange labels are weight gradients; a connection’s thickness is their size.',
      },
      s: {
        kicker: 'Figure 2', title: 'The loss surface over two weights', aria: 'Surface of the loss function over two weights of the network',
        pair: 'Weights', pairs: { out: 'W²₁₁ and W²₂₁', hid: 'W¹₁₁ and W¹₂₂' }, step: 'Descent step', reset: 'Restart',
        L: 'loss $L$', g: 'gradient (backward pass)', n: 'central difference',
        note: 'The other weights are frozen. The orange arrow is the antigradient −∇L found by the backward pass (a step along the tangent plane); the blue line is the gradient-descent path with η = 0.1 along the surface.',
        rot: 'Rotate the surface with the mouse or a finger.',
      },
      t: {
        kicker: 'Figure 3', title: 'Training a network by backpropagation', aria: 'Points of two classes and the class probability the network outputs', aria2: 'Loss curve over epochs',
        data: 'Data', datas: { moons: 'moons', circles: 'rings', xor: 'XOR', spiral: 'spirals' },
        arch: 'Network', archs: { a: '1 layer × 8', b: '2 layers × 8', c: '2 layers × 16' }, act: 'Activation', lr: 'Rate $\\eta$',
        play: 'Train', pause: 'Pause', reset: 'Restart', epoch: 'epoch', loss: 'loss', acc: 'accuracy',
        note: (e, l, a) => 'Epoch ' + e + ': mean loss ' + l + ', ' + a + ' of the points correct. Each epoch is a forward pass over all points, a backward pass and a descent step.',
        curve: 'loss over epochs',
      },
    },
    uz: {
      p: {
        kicker: '1-rasm', title: '2–2–2 tarmoq: to‘g‘ri va teskari o‘tish', aria: 'Neyron qiymatlari va vazn gradiyentlari ko‘rsatilgan tarmoq sxemasi',
        cls: 'To‘g‘ri sinf', act: 'Aktivatsiya', other: 'Boshqa vaznlar', example: 'Darsdagi vaznlar',
        layers: ['kirish x', 'yashirin qatlam', 'logitlar z²', 'softmax p', 'yo‘qotish'],
        st: { h: 'Yashirin qatlam', o: 'Logitlar', p: 'Softmax va yo‘qotish', d2: 'δ² = p − y', g2: '∂L/∂W²', d1: 'δ¹', g1: '∂L/∂W¹', step: 'Tushish qadami' },
        det: {
          h: 'Har bir yashirin neyron: $z^1 = W^1 x + b^1$, so‘ng aktivatsiya $a^1 = \\varphi(z^1)$.',
          o: 'Chiqish qatlami chiziqli: $z^2 = W^2 a^1 + b^2$ — logitlar, sinflarning «xom» baholari.',
          p: 'Softmax logitlarni ehtimolliklarga aylantiradi, yo‘qotish — to‘g‘ri sinf ehtimolligi logarifmining minusi.',
          d2: 'Teskari o‘tish chiqish xatosidan boshlanadi: kross-entropiyali softmax uchun $\\delta^2 = p - y$.',
          g2: 'Vazn gradiyenti — «chiqish xatosi × bog‘lanish kirishi»: $\\partial L/\\partial W^2 = \\delta^2 (a^1)^{\\mathsf T}$.',
          d1: 'Xato o‘sha vaznlar bo‘ylab, transponirlangan holda, orqaga ketadi va $\\varphi\'(z^1)$ ga ko‘paytiriladi: $\\delta^1 = (W^2)^{\\mathsf T}\\delta^2 \\odot \\varphi\'(z^1)$.',
          g1: 'Birinchi qatlam gradiyentlari: $\\partial L/\\partial W^1 = \\delta^1 x^{\\mathsf T}$.',
          step: 'Barcha vazn va siljishlar uchun birdaniga $\\eta = 0{,}1$ bilan gradiyent tushish qadami $W \\leftarrow W - \\eta\\, \\partial L/\\partial W$.',
        },
        log: 'Hisoblashlar jurnali', stepRes: (a, b) => 'Barcha parametrlar bo‘yicha η = 0,1 qadam: L = ' + a + ' → ' + b,
        note: (L, p) => 'Yo‘qotish L = ' + L + ', to‘g‘ri sinf ehtimolligi p = ' + p + '. To‘q sariq yozuvlar — vazn gradiyentlari, bog‘lanish qalinligi — ularning kattaligi.',
      },
      s: {
        kicker: '2-rasm', title: 'Ikki vazn bo‘yicha yo‘qotish sirti', aria: 'Tarmoqning ikki vazni bo‘yicha yo‘qotish funksiyasi sirti',
        pair: 'Vaznlar', pairs: { out: 'W²₁₁ va W²₂₁', hid: 'W¹₁₁ va W¹₂₂' }, step: 'Tushish qadami', reset: 'Boshidan',
        L: 'yo‘qotish $L$', g: 'gradiyent (teskari o‘tish)', n: 'markaziy ayirma',
        note: 'Qolgan vaznlar muzlatilgan. To‘q sariq strelka — teskari o‘tishda topilgan antigradiyent −∇L (urinma tekislik bo‘ylab qadam); ko‘k chiziq — sirt bo‘ylab η = 0,1 bilan gradiyent tushish yo‘li.',
        rot: 'Sirtni sichqoncha yoki barmoq bilan aylantiring.',
      },
      t: {
        kicker: '3-rasm', title: 'Tarmoqni xatoni teskari tarqatish bilan o‘qitish', aria: 'Ikki sinf nuqtalari va tarmoq beradigan sinf ehtimolligi', aria2: 'Davrlar bo‘yicha yo‘qotish egri chizig‘i',
        data: 'Ma’lumot', datas: { moons: 'oylar', circles: 'halqalar', xor: 'XOR', spiral: 'spirallar' },
        arch: 'Tarmoq', archs: { a: '1 qatlam × 8', b: '2 qatlam × 8', c: '2 qatlam × 16' }, act: 'Aktivatsiya', lr: 'Tezlik $\\eta$',
        play: 'O‘qitish', pause: 'To‘xtatish', reset: 'Qaytadan', epoch: 'davr', loss: 'yo‘qotish', acc: 'aniqlik',
        note: (e, l, a) => e + '-davr: o‘rtacha yo‘qotish ' + l + ', nuqtalarning ' + a + ' qismi to‘g‘ri. Har bir davr — barcha nuqtalar bo‘yicha to‘g‘ri o‘tish, teskari o‘tish va tushish qadami.',
        curve: 'davrlar bo‘yicha yo‘qotish',
      },
    },
  });

  const ACTS = [{ value: 'relu', label: 'ReLU' }, { value: 'tanh', label: 'tanh' }, { value: 'sigmoid', label: 'σ' }];
  const ACTNAME = { relu: 'ReLU', tanh: 'tanh', sigmoid: 'σ' };

  /* ==================== рисунок 1: сеть 2–2–2 (mlp-pass) ==================== */
  MC.widget('mlp-pass', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.p.kicker, title: T.p.title });
    let net = M.clone(M.EXAMPLE.net);
    const x = M.EXAMPLE.x.slice();
    let y = M.EXAMPLE.y.slice();
    let seed = 1;
    let fw;
    let bw;
    let stage = null;
    const svg = S('svg', { class: 'pl nn', role: 'img', 'aria-label': T.p.aria, preserveAspectRatio: 'xMidYMid meet' });
    const wrap = H('div', { class: 'p3-graph' }, svg);
    const logBox = H('div', { class: 'bp-log wrap' });
    fig.plot.append(wrap, logBox);
    const clsSeg = MC.fig.seg([{ value: 0, label: '1' }, { value: 1, label: '2' }], 0, (c) => {
      y = c ? [0, 1] : [1, 0];
      compute();
      restart();
    }, T.p.cls);
    const actSeg = MC.fig.seg(ACTS, 'relu', (a) => {
      net.act = a;
      compute();
      restart();
    }, T.p.act);
    const bOther = MC.fig.button('reset', T.p.other, () => {
      const r = MC.backprop.rng(seed++ * 977);
      const q = () => Math.round((r() * 4 - 2) * 2) / 2;
      net = { act: net.act, out: 'softmax', W: [[[q(), q()], [q(), q()]], [[q(), q()], [q(), q()]]], b: [[q(), q()], [0, 0]] };
      compute();
      restart();
    });
    const bEx = MC.fig.button(null, T.p.example, () => {
      net = M.clone(M.EXAMPLE.net);
      actSeg.set('relu');
      clsSeg.set(0);
      y = M.EXAMPLE.y.slice();
      compute();
      restart();
    });
    const keys = ['h', 'o', 'p', 'd2', 'g2', 'd1', 'g1', 'step'];
    const tl = MC.anim.timeline({ host: el, stages: keys.map((k) => ({ key: k, label: T.p.st[k], dur: k === 'step' ? 1.6 : 1.9, detail: T.p.det[k] })), paint: (s) => { stage = s; paint(); } });
    fig.controls.append(clsSeg.el, actSeg.el, H('div', { class: 'row' }, bOther, bEx), tl.el);
    function compute() {
      fw = M.forward(net, x);
      bw = M.backward(net, fw, y);
    }
    function restart() {
      tl.seek(0);
      tl.play();
    }
    function lossAfterStep() {
      const n2 = M.clone(net);
      n2.W.forEach((Wl, l) => Wl.forEach((row, i) => row.forEach((_, j) => (row[j] -= 0.1 * bw.dW[l][i][j]))));
      n2.b.forEach((bl, l) => bl.forEach((_, i) => (bl[i] -= 0.1 * bw.db[l][i])));
      return M.loss(n2, M.forward(n2, x), y);
    }
    function paint() {
      const k = stage && !stage.done ? stage.key : 'end';
      const at = (key) => k === 'end' || keys.indexOf(k) >= keys.indexOf(key);
      const Wd = B.widthOf(fig.plot);
      const vert = Wd < 520;
      const L = M.loss(net, fw, y);
      // раскладка: 5 «слоёв» вдоль оси глубины
      const sizes = [2, 2, 2, 2, 1];
      const depth = vert ? 5 : 5;
      const Wg = vert ? Wd : Math.max(Wd, 620);
      const Hg = vert ? 560 : 320;
      svg.setAttribute('viewBox', '0 0 ' + Wg + ' ' + Hg);
      svg.style.minWidth = vert ? '' : '600px';
      const pos = (layer, i) => {
        const n = sizes[layer];
        if (vert) return [((i + 1) * Wg) / (n + 1), 50 + (layer * (Hg - 90)) / (depth - 1)];
        return [60 + (layer * (Wg - 120)) / (depth - 1), 40 + ((i + 1) * (Hg - 80)) / (n + 1)];
      };
      svg.replaceChildren();
      const g = (...c) => svg.append(...c);
      // заголовки слоёв
      T.p.layers.forEach((t, l) => {
        const p = pos(l, 0);
        const q = pos(l, sizes[l] - 1);
        if (vert) g(S('text', { class: 'layer-h', x: 8, y: p[1] - 30, style: 'text-anchor:start' }, t));
        else g(S('text', { class: 'layer-h', x: p[0], y: 22 }, t));
        void q;
      });
      const maxG = Math.max(1e-9, ...bw.dW.flat(2).map(Math.abs));
      const edge = (A, Bp, w, gr, showG, lblT) => {
        const cls = 'edge ' + (showG ? 'grad' : w > 0 ? 'pos' : w < 0 ? 'neg' : '');
        const sw = showG ? 1 + 5 * Math.abs(gr) / maxG : 1 + 2.2 * Math.min(1, Math.abs(w) / 2);
        g(S('line', { class: cls, x1: A[0], y1: A[1], x2: Bp[0], y2: Bp[1], 'stroke-width': sw.toFixed(2) }));
        const t = 0.3;
        const lx = A[0] + (Bp[0] - A[0]) * t;
        const ly = A[1] + (Bp[1] - A[1]) * t - 4;
        g(S('text', { class: 'wlab' + (showG ? ' g' : ''), x: lx.toFixed(1), y: ly.toFixed(1) }, lblT));
      };
      const R = 21;
      const shorten = (A, Bp) => {
        const dx = Bp[0] - A[0];
        const dy = Bp[1] - A[1];
        const d = Math.hypot(dx, dy);
        return [[A[0] + (dx * R) / d, A[1] + (dy * R) / d], [Bp[0] - (dx * R) / d, Bp[1] - (dy * R) / d]];
      };
      // связи W¹ и W²
      for (let l = 0; l < 2; l++) {
        for (let i = 0; i < 2; i++) {
          for (let j = 0; j < 2; j++) {
            const [A, Bp] = shorten(pos(l, j), pos(l + 1, i));
            const showG = at(l === 1 ? 'g2' : 'g1');
            edge(A, Bp, net.W[l][i][j], bw.dW[l][i][j], showG, showG ? fmt(bw.dW[l][i][j], 2) : fmt(net.W[l][i][j], 2));
          }
        }
      }
      // softmax: каждый логит влияет на каждую вероятность
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        const [A, Bp] = shorten(pos(2, j), pos(3, i));
        g(S('line', { class: 'edge dim', x1: A[0], y1: A[1], x2: Bp[0], y2: Bp[1], 'stroke-dasharray': '3 4' }));
      }
      for (let i = 0; i < 2; i++) {
        const [A, Bp] = shorten(pos(3, i), pos(4, 0));
        g(S('line', { class: 'edge' + (y[i] ? '' : ' dim'), x1: A[0], y1: A[1], x2: Bp[0], y2: Bp[1] }));
      }
      // нейроны
      const neuron = (l, i, name, val, show, d, extra) => {
        const [cx, cy] = pos(l, i);
        const cls = 'neuron' + (show ? ' on' : '') + (extra || '');
        g(S('circle', { class: cls, cx, cy, r: R }));
        g(S('text', { class: 'nname', x: cx, y: cy - R - 6 }, name));
        g(S('text', { class: 'nval', x: cx, y: cy + 4 }, show ? fmt(val, 2) : '…'));
        if (d === null || d === undefined) return;
        if (!vert) g(S('text', { class: 'nd', x: cx, y: cy + R + 14 }, d));
        else {
          const right = i > 0 || sizes[l] === 1;
          g(S('text', { class: 'nd', x: cx + (right ? R + 6 : -R - 6), y: cy + 4, style: 'text-anchor:' + (right ? 'start' : 'end') }, d));
        }
      };
      for (let i = 0; i < 2; i++) neuron(0, i, 'x' + sub(i + 1), x[i], true, null);
      for (let i = 0; i < 2; i++) {
        const dead = net.act === 'relu' && fw.z[1][i] <= 0;
        neuron(1, i, 'a' + sup(1) + sub(i + 1), fw.a[1][i], at('h'), at('d1') ? 'δ¹' + sub(i + 1) + ' = ' + fmt(bw.delta[1][i], 2) : at('h') ? 'z = ' + fmt(fw.z[1][i], 2) : null, (dead && at('h') ? ' dead' : '') + (k === 'd1' ? ' act' : ''));
      }
      for (let i = 0; i < 2; i++) neuron(2, i, 'z' + sup(2) + sub(i + 1), fw.z[2][i], at('o'), at('d2') ? 'δ²' + sub(i + 1) + ' = ' + fmt(bw.delta[2][i], 2) : null, k === 'd2' ? ' act' : '');
      for (let i = 0; i < 2; i++) neuron(3, i, 'p' + sub(i + 1), fw.p[i], at('p'), at('p') ? 'y' + sub(i + 1) + ' = ' + y[i] : null, y[i] ? ' out' : '');
      neuron(4, 0, 'L', L, at('p'), null, '');
      // журнал
      const lines = [];
      const A = ACTNAME[net.act];
      if (at('h')) lines.push(['f', 'z¹ = W¹x + b¹ = ' + vec(fw.z[1]) + ',  a¹ = ' + A + '(z¹) = ' + vec(fw.a[1])]);
      if (at('o')) lines.push(['f', 'z² = W²a¹ + b² = ' + vec(fw.z[2])]);
      if (at('p')) lines.push(['f', 'p = softmax(z²) = ' + vec(fw.p, 4) + ',  L = −ln p' + sub(y[0] ? 1 : 2) + ' = ' + fmt(L, 4)]);
      if (at('d2')) lines.push(['b', 'δ² = p − y = ' + vec(bw.delta[2], 4)]);
      if (at('g2')) lines.push(['b', '∂L/∂W² = δ²(a¹)ᵀ = ' + mat(bw.dW[1]) + ',  ∂L/∂b² = δ²']);
      if (at('d1')) lines.push(['b', '(W²)ᵀδ² = ' + vec(M.matTVec(net.W[1], bw.delta[2]), 4) + ',  ' + A + '′(z¹) = ' + vec(fw.z[1].map(M.ACT[net.act].d), 3) + ',  δ¹ = ' + vec(bw.delta[1], 4)]);
      if (at('g1')) lines.push(['b', '∂L/∂W¹ = δ¹xᵀ = ' + mat(bw.dW[0]) + ',  ∂L/∂b¹ = δ¹']);
      if (at('step')) lines.push(['b sum', T.p.stepRes(fmt(L, 4), fmt(lossAfterStep(), 4))]);
      logBox.replaceChildren(H('div', { class: 'bp-log-h' }, T.p.log), H('ol', null, lines.map(([c, t]) => H('li', { class: c }, t))));
      B.setNote(fig, T.p.note(fmt(L, 4), fmt(fw.p[y[0] ? 0 : 1], 4)));
    }
    compute();
    paint();
  });

  /* ==================== рисунок 2: поверхность потерь (mlp-surface) ==================== */
  const PAIRS = {
    out: [{ l: 1, i: 0, j: 0, name: 'W²₁₁' }, { l: 1, i: 1, j: 0, name: 'W²₂₁' }],
    hid: [{ l: 0, i: 0, j: 0, name: 'W¹₁₁' }, { l: 0, i: 1, j: 1, name: 'W¹₂₂' }],
  };
  MC.widget('mlp-surface', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.s.kicker, title: T.s.title });
    const E = M.EXAMPLE;
    let pair = 'out';
    let net = M.clone(E.net);
    let path = [];
    const W = U.clamp(B.widthOf(fig.plot), 300, 640);
    const cell = H('div', { class: 'p3-cell' });
    fig.plot.appendChild(cell);
    let P3 = null;
    let dom = null;
    const Lof = (a, b) => {
      const n = M.clone(net);
      const [p, q] = PAIRS[pair];
      n.W[p.l][p.i][p.j] = a;
      n.W[q.l][q.i][q.j] = b;
      return M.loss(n, M.forward(n, E.x), E.y);
    };
    const cur = () => PAIRS[pair].map((p) => net.W[p.l][p.i][p.j]);
    const gradAt = (a, b) => {
      const n = M.clone(net);
      const [p, q] = PAIRS[pair];
      n.W[p.l][p.i][p.j] = a;
      n.W[q.l][q.i][q.j] = b;
      const bw = M.backward(n, M.forward(n, E.x), E.y);
      return [bw.dW[p.l][p.i][p.j], bw.dW[q.l][q.i][q.j]];
    };
    const ro = MC.fig.readout(fig.readout, [{ key: 'L', label: T.s.L }, { key: 'g', label: T.s.g }, { key: 'n', label: T.s.n }]);
    const pairSeg = MC.fig.seg(Object.keys(PAIRS).map((k) => ({ value: k, label: T.s.pairs[k] })), pair, (k) => {
      pair = k;
      net = M.clone(E.net);
      build();
    }, T.s.pair);
    const bStep = MC.fig.button('next', T.s.step, () => {
      const [a, b] = cur();
      const g = gradAt(a, b);
      setPair(a - 0.1 * g[0], b - 0.1 * g[1]);
      draw();
    });
    const bReset = MC.fig.button('reset', T.s.reset, () => {
      net = M.clone(E.net);
      draw();
    });
    fig.controls.append(pairSeg.el, H('div', { class: 'row' }, bStep, bReset));
    function setPair(a, b) {
      const [p, q] = PAIRS[pair];
      net.W[p.l][p.i][p.j] = U.clamp(a, dom.x[0], dom.x[1]);
      net.W[q.l][q.i][q.j] = U.clamp(b, dom.y[0], dom.y[1]);
    }
    function build() {
      cell.replaceChildren();
      const [a0, b0] = PAIRS[pair].map((p) => E.net.W[p.l][p.i][p.j]);
      dom = { x: [a0 - 3, a0 + 3], y: [b0 - 3, b0 + 3] };
      let zmax = 0;
      for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) zmax = Math.max(zmax, Lof(dom.x[0] + (6 * i) / 20, dom.y[0] + (6 * j) / 20));
      dom.z = [0, Math.min(zmax, 12)];
      const names = PAIRS[pair].map((p) => p.name);
      P3 = new MC.Plot3D(cell, { width: W, height: Math.round(W * 0.82), x: dom.x, y: dom.y, z: dom.z, label: T.s.aria, labels: { x: names[0], y: names[1], z: 'L' }, onview: () => draw() });
      P3.setSurface(Lof, { n: 30 });
      cell.appendChild(H('p', { class: 'p3-hint' }, T.s.rot));
      draw();
    }
    function draw() {
      const [a, b] = cur();
      // путь спуска из текущей точки
      path = [[a, b]];
      let q = [a, b];
      for (let s = 0; s < 40; s++) {
        const g = gradAt(q[0], q[1]);
        q = [U.clamp(q[0] - 0.1 * g[0], dom.x[0], dom.x[1]), U.clamp(q[1] - 0.1 * g[1], dom.y[0], dom.y[1])];
        path.push(q);
      }
      const g = gradAt(a, b);
      const L = Lof(a, b);
      P3.begin();
      P3.line3(path.map((p) => [p[0], p[1], Math.min(Lof(p[0], p[1]), dom.z[1])]), 'curve accent', { bias: 0.06 });
      const len = Math.hypot(g[0], g[1]) || 1;
      const sc = Math.min(1.2, 0.6 * len) / len;
      // антиградиент: шаг по касательной плоскости, поверх поверхности
      const zt = Math.max(dom.z[0], Math.min(L, dom.z[1]) - (g[0] * g[0] + g[1] * g[1]) * sc);
      P3.arrow3([a, b, Math.min(L, dom.z[1])], [a - g[0] * sc, b - g[1] * sc, zt], 'warm');
      P3.dot3(a, b, Math.min(L, dom.z[1]), 'warm');
      P3.render();
      const h = 1e-5;
      const n = [(Lof(a + h, b) - Lof(a - h, b)) / (2 * h), (Lof(a, b + h) - Lof(a, b - h)) / (2 * h)];
      ro.set('L', fmt(L, 4));
      ro.set('g', U.pt(g[0], g[1], 4), 'warm');
      ro.set('n', U.pt(n[0], n[1], 4));
      B.setNote(fig, T.s.note);
    }
    build();
  });

  /* ==================== рисунок 3: обучение на плоскости (mlp-train) ==================== */
  const ARCH = { a: [2, 8, 2], b: [2, 8, 8, 2], c: [2, 16, 16, 2] };
  MC.widget('mlp-train', (el) => {
    const fig = MC.fig.shell(el, { kicker: T.t.kicker, title: T.t.title });
    let kind = 'moons';
    let arch = 'a';
    let act = 'tanh';
    let lr = 0.5;
    let data;
    let net;
    let epoch = 0;
    let hist = [];
    let playing = false;
    let raf = 0;
    const W = U.clamp(B.widthOf(fig.plot), 300, 560);
    const box = H('div', { class: 'p3-side' });
    fig.plot.appendChild(box);
    const c1 = H('div', { class: 'p3-cell' });
    box.appendChild(c1);
    const R = 1.75;
    const plot = new MC.Plot(c1, { width: W, height: W, x: [-R, R], y: [-R, R], equal: true, label: T.t.aria, margin: { l: 26, r: 8, t: 8, b: 22 } });
    plot.axes({ grid: false });
    const c2 = H('div', { class: 'p3-cell' });
    box.appendChild(c2);
    c2.appendChild(H('div', { class: 'p3-cap' }, T.t.curve));
    const lp = new MC.Plot(c2, { width: W, height: 130, x: [0, 300], y: [0, 1], label: T.t.aria2, margin: { l: 34, r: 10, t: 8, b: 22 } });
    // клетки тепловой карты создаём один раз; цвет — класс и прозрачность
    const N = 34;
    const cells = [];
    const g = S('g', null);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x0 = -R + (2 * R * i) / N;
      const y0 = -R + (2 * R * j) / N;
      const rct = S('rect', { x: plot.sx(x0).toFixed(2), y: plot.sy(y0 + (2 * R) / N).toFixed(2), width: (plot.sx(x0 + (2 * R) / N) - plot.sx(x0)).toFixed(2), height: (plot.sy(y0) - plot.sy(y0 + (2 * R) / N)).toFixed(2), 'shape-rendering': 'crispEdges' });
      g.appendChild(rct);
      cells.push({ rct, x: x0 + R / N, y: y0 + R / N });
    }
    plot.main.appendChild(g);
    const ptsG = S('g', null);
    plot.front.appendChild(ptsG);
    const ro = MC.fig.readout(fig.readout, [{ key: 'e', label: T.t.epoch }, { key: 'l', label: T.t.loss }, { key: 'a', label: T.t.acc }]);
    const dSeg = MC.fig.seg(Object.keys(T.t.datas).map((k) => ({ value: k, label: T.t.datas[k] })), kind, (k) => {
      kind = k;
      reset();
    }, T.t.data);
    const aSeg = MC.fig.seg(Object.keys(ARCH).map((k) => ({ value: k, label: T.t.archs[k] })), arch, (k) => {
      arch = k;
      reset();
    }, T.t.arch);
    const actSeg = MC.fig.seg(ACTS.slice(0, 2), act, (a) => {
      act = a;
      reset();
    }, T.t.act);
    const lrS = MC.fig.slider({ label: T.t.lr, min: 0.05, max: 1.5, step: 0.05, value: lr, fmt: (v) => fmt(v, 2), oninput: (v) => (lr = v) });
    const bPlay = H('button', { type: 'button', class: 'b1 small' }, MC.ui.icon('play'), T.t.play);
    bPlay.addEventListener('click', () => (playing ? stop() : start()));
    const bReset = MC.fig.button('reset', T.t.reset, () => reset());
    fig.controls.append(dSeg.el, aSeg.el, actSeg.el, lrS.el, H('div', { class: 'row' }, bPlay, bReset));
    function setBtn() {
      bPlay.replaceChildren(MC.ui.icon(playing ? 'pause' : 'play'), playing ? T.t.pause : T.t.play);
    }
    function reset() {
      stop();
      data = M.dataset(kind, 3);
      net = M.randomNet(ARCH[arch], act, 'softmax', 11, act === 'relu' ? Math.SQRT2 : 1);
      epoch = 0;
      hist = [M.evaluate(net, data).loss];
      ptsG.replaceChildren(...data.X.map((p, i) => S('circle', { class: 'dot ' + (data.Y[i] ? 'c1' : 'c0'), cx: plot.sx(p[0]).toFixed(1), cy: plot.sy(p[1]).toFixed(1), r: 4 })));
      draw();
    }
    function draw() {
      for (const c of cells) {
        const p = M.forward(net, [c.x, c.y]).p[1];
        c.rct.setAttribute('class', p > 0.5 ? 'hm1' : 'hm0');
        c.rct.setAttribute('fill-opacity', (0.06 + 0.42 * Math.abs(p - 0.5) * 2).toFixed(3));
      }
      const ev = M.evaluate(net, data);
      const xmax = Math.max(300, Math.ceil(epoch / 300) * 300);
      lp.setDomain([0, xmax], [0, Math.max(0.8, hist[0] * 1.05)]);
      lp.axes({ xCount: 4, yCount: 3 });
      lp.clear('main');
      const stride = Math.max(1, Math.floor(hist.length / 400));
      lp.path(hist.filter((_, i) => i % stride === 0 || i === hist.length - 1).map((v, i, arr) => [i === arr.length - 1 ? hist.length - 1 : i * stride, v]), 'curve accent');
      ro.set('e', String(epoch));
      ro.set('l', fmt(ev.loss, 4));
      ro.set('a', Math.round(ev.acc * 100) + ' %');
      B.setNote(fig, T.t.note(epoch, fmt(ev.loss, 4), Math.round(ev.acc * 100) + ' %'));
    }
    function frame() {
      if (!playing) return;
      for (let k = 0; k < 4; k++) {
        M.trainStep(net, data, lr);
        epoch++;
        hist.push(M.evaluate(net, data).loss);
      }
      draw();
      if (epoch >= 3000) return stop();
      raf = root.requestAnimationFrame(frame);
    }
    function start() {
      playing = true;
      setBtn();
      raf = root.requestAnimationFrame(frame);
    }
    function stop() {
      playing = false;
      root.cancelAnimationFrame(raf);
      setBtn();
    }
    if (root.IntersectionObserver) new root.IntersectionObserver((es) => es.forEach((e) => !e.isIntersecting && playing && stop())).observe(el);
    reset();
  });
})(typeof window !== 'undefined' ? window : globalThis);
