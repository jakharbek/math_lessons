/* =====================================================================================
 * Тренажёр «Рекуррентная сеть»: «Полная расшифровка» одного шага обучения — MC.nnArch.rnn.sheet(p, lang, n, K).
 *
 *   {t: n, blocks: [{key: A…E, title, graph, items: [{title, steps, lines: [{tex, form: 'm'|'e', c, more, text}], hl}]}]}
 *   A — прямой проход по времени, B — ошибка, C — обратный проход во времени (BPTT) и сборка градиентов по шагам,
 *   D — обновление, E — проверка. Пункт знает свои шаги ленты (steps) и что выделить на рисунке (hl: фаза, группа, время).
 *   Интерфейс — общий trainers/neural-net/sheet.js. Числа — из движка (rnn.js), выкладки — MC.nnBase.steps.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const A = MC.nnArch.rnn;
  const R = String.raw;
  const { names, runOf, yOf } = A;
  const SH = {
    ru: {
      A: 'Прямой проход: слева направо по последовательности', B: 'Ошибка: прямой проход закончен', C: 'Обратный проход во времени: справа налево', D: (e) => 'Обновление: все параметры сразу, $\\eta = ' + e + '$', E: 'Проверка: новые параметры на той же последовательности',
      seq: 'Последовательность и начальное состояние', par: 'Параметры — одни на все шаги времени', shared: 'Те же $U$, $W$, $b$ стоят в формуле каждого шага времени: это общие веса рекуррентной сети.',
      cell: (t) => 'Ячейка, $t = ' + t + '$: новый вход и память', h0: 'На первом шаге память — начальное состояние $h_0$ из условия.', mem: (t) => 'Память — состояние $h_{' + (t - 1) + '}$ с предыдущего шага.',
      out: (t, all) => 'Ответ сети' + (all ? ', $t = ' + t + '$' : ' после последнего шага'), err: (t, all) => 'Ошибка' + (all ? ', $t = ' + t + '$' : ''), loss: 'Потери всей последовательности',
      dout: R`Ошибка выхода $\delta^{\circ} = \frac{\partial L}{\partial o}$`, why: { id: R`линейный выход и квадратичные потери: остаётся $\hat y - y$`, bce: R`сигмоида и бинарная перекрёстная энтропия: $\sigma'(o)$ сокращается, остаётся $\hat y - y$`, ce: R`softmax и перекрёстная энтропия: остаётся $\hat{\mathbf y} - \mathbf y$`, gen: R`сигмоида и квадратичные потери: $\delta^{\circ} = (\hat y - y)\,\hat y(1 - \hat y)$` },
      gv: R`Градиенты выходного слоя: $\frac{\partial L}{\partial V} = \sum_t\delta^{\circ}_t h_t^{\mathsf T}$, $\frac{\partial L}{\partial c} = \sum_t\delta^{\circ}_t$`,
      back: (t) => 'Назад во времени, $t = ' + t + '$', both: 'Два пути от состояния к потерям: через ответ этого шага и через следующее состояние. Вклады складываются.', onlyOut: 'Последний шаг: будущего нет, остаётся путь через ответ.', onlyNext: 'На этом шаге ответа нет: остаётся путь через следующее состояние.',
      vanish: (r) => 'Длина ошибки по сравнению со следующим шагом: ' + r + '. Так гаснет (или растёт) градиент по пути в прошлое.',
      gU: R`Градиент весов входа: $\frac{\partial L}{\partial U} = \sum_t\delta_t x_t^{\mathsf T}$`, gW: R`Градиент весов памяти: $\frac{\partial L}{\partial W} = \sum_t\delta_t h_{t-1}^{\mathsf T}$`, gb: R`Градиент сдвига: $\frac{\partial L}{\partial b} = \sum_t\delta_t$`, contrib: (t) => 'вклад шага $t = ' + t + '$',
      clip: 'Обрезка градиента по норме', cut: R`Норма больше порога: все градиенты умножаются на $\kappa$, направление не меняется.`, noCut: 'Норма не больше порога: градиенты остаются как есть.',
      updV: 'Выходной слой', updC: 'Ячейка: $U$, $W$, $b$', re: 'Тот же прямой проход с новыми параметрами (без округления)', cmp: 'Что изменилось', down: (k) => 'потери уменьшились в ' + k + ' раза', up: R`потери выросли: шаг $\eta$ слишком велик`,
    },
    en: {
      A: 'Forward pass: left to right along the sequence', B: 'Error: the forward pass is over', C: 'Backward pass through time: right to left', D: (e) => 'Update: all parameters at once, $\\eta = ' + e + '$', E: 'Check: the new parameters on the same sequence',
      seq: 'The sequence and the initial state', par: 'The parameters — the same for all time steps', shared: 'The same $U$, $W$, $b$ stand in the formula of every time step: these are the shared weights of a recurrent network.',
      cell: (t) => 'The cell, $t = ' + t + '$: the new input and the memory', h0: 'At the first step the memory is the initial state $h_0$ from the problem.', mem: (t) => 'The memory is the state $h_{' + (t - 1) + '}$ of the previous step.',
      out: (t, all) => 'The network’s answer' + (all ? ', $t = ' + t + '$' : ' after the last step'), err: (t, all) => 'The error' + (all ? ', $t = ' + t + '$' : ''), loss: 'The loss of the whole sequence',
      dout: R`The output error $\delta^{\circ} = \frac{\partial L}{\partial o}$`, why: { id: R`linear output and squared loss: what remains is $\hat y - y$`, bce: R`sigmoid and binary cross-entropy: $\sigma'(o)$ cancels, what remains is $\hat y - y$`, ce: R`softmax and cross-entropy: what remains is $\hat{\mathbf y} - \mathbf y$`, gen: R`sigmoid and squared loss: $\delta^{\circ} = (\hat y - y)\,\hat y(1 - \hat y)$` },
      gv: R`Gradients of the output layer: $\frac{\partial L}{\partial V} = \sum_t\delta^{\circ}_t h_t^{\mathsf T}$, $\frac{\partial L}{\partial c} = \sum_t\delta^{\circ}_t$`,
      back: (t) => 'Back in time, $t = ' + t + '$', both: 'Two paths from the state to the loss: through the answer of this step and through the next state. The contributions add up.', onlyOut: 'The last step: there is no future, only the path through the answer remains.', onlyNext: 'There is no answer at this step: only the path through the next state remains.',
      vanish: (r) => 'The length of the error compared with the next step: ' + r + '. This is how the gradient fades (or grows) on its way into the past.',
      gU: R`The gradient of the input weights: $\frac{\partial L}{\partial U} = \sum_t\delta_t x_t^{\mathsf T}$`, gW: R`The gradient of the memory weights: $\frac{\partial L}{\partial W} = \sum_t\delta_t h_{t-1}^{\mathsf T}$`, gb: R`The gradient of the bias: $\frac{\partial L}{\partial b} = \sum_t\delta_t$`, contrib: (t) => 'the contribution of step $t = ' + t + '$',
      clip: 'Gradient clipping by norm', cut: R`The norm exceeds the threshold: all gradients are multiplied by $\kappa$, the direction does not change.`, noCut: 'The norm does not exceed the threshold: the gradients stay as they are.',
      updV: 'The output layer', updC: 'The cell: $U$, $W$, $b$', re: 'The same forward pass with the new parameters (no rounding)', cmp: 'What changed', down: (k) => 'the loss became ' + k + ' times smaller', up: R`the loss went up: the step $\eta$ is too big`,
    },
    uz: {
      A: 'To‘g‘ri o‘tish: ketma-ketlik bo‘ylab chapdan o‘ngga', B: 'Xatolik: to‘g‘ri o‘tish tugadi', C: 'Vaqt bo‘ylab teskari o‘tish: o‘ngdan chapga', D: (e) => 'Yangilash: barcha parametrlar birdaniga, $\\eta = ' + e + '$', E: 'Tekshiruv: xuddi shu ketma-ketlikda yangi parametrlar',
      seq: 'Ketma-ketlik va boshlang‘ich holat', par: 'Parametrlar — barcha vaqt qadamlariga bitta', shared: 'Har bir vaqt qadami formulasida xuddi shu $U$, $W$, $b$ turadi: rekurrent tarmoqning umumiy vaznlari shu.',
      cell: (t) => 'Yacheyka, $t = ' + t + '$: yangi kirish va xotira', h0: 'Birinchi qadamda xotira — shartdagi $h_0$ boshlang‘ich holat.', mem: (t) => 'Xotira — oldingi qadamning $h_{' + (t - 1) + '}$ holati.',
      out: (t, all) => 'Tarmoq javobi' + (all ? ', $t = ' + t + '$' : ' — oxirgi qadamdan keyin'), err: (t, all) => 'Xatolik' + (all ? ', $t = ' + t + '$' : ''), loss: 'Butun ketma-ketlik yo‘qotishi',
      dout: R`Chiqish xatosi $\delta^{\circ} = \frac{\partial L}{\partial o}$`, why: { id: R`chiziqli chiqish va kvadratik yo‘qotish: $\hat y - y$ qoladi`, bce: R`sigmoida va binar kross-entropiya: $\sigma'(o)$ qisqaradi, $\hat y - y$ qoladi`, ce: R`softmax va kross-entropiya: $\hat{\mathbf y} - \mathbf y$ qoladi`, gen: R`sigmoida va kvadratik yo‘qotish: $\delta^{\circ} = (\hat y - y)\,\hat y(1 - \hat y)$` },
      gv: R`Chiqish qatlami gradiyentlari: $\frac{\partial L}{\partial V} = \sum_t\delta^{\circ}_t h_t^{\mathsf T}$, $\frac{\partial L}{\partial c} = \sum_t\delta^{\circ}_t$`,
      back: (t) => 'Vaqt bo‘ylab orqaga, $t = ' + t + '$', both: 'Holatdan yo‘qotishga ikki yo‘l: shu qadam javobi orqali va keyingi holat orqali. Hissalar qo‘shiladi.', onlyOut: 'Oxirgi qadam: kelajak yo‘q, faqat javob orqali yo‘l qoladi.', onlyNext: 'Bu qadamda javob yo‘q: faqat keyingi holat orqali yo‘l qoladi.',
      vanish: (r) => 'Xato uzunligi keyingi qadamga nisbatan: ' + r + '. Gradiyent o‘tmishga yo‘lda shunday so‘nadi (yoki o‘sadi).',
      gU: R`Kirish vaznlari gradiyenti: $\frac{\partial L}{\partial U} = \sum_t\delta_t x_t^{\mathsf T}$`, gW: R`Xotira vaznlari gradiyenti: $\frac{\partial L}{\partial W} = \sum_t\delta_t h_{t-1}^{\mathsf T}$`, gb: R`Siljish gradiyenti: $\frac{\partial L}{\partial b} = \sum_t\delta_t$`, contrib: (t) => '$t = ' + t + '$ qadam hissasi',
      clip: 'Gradiyentni norma bo‘yicha qirqish', cut: R`Norma chegaradan katta: barcha gradiyentlar $\kappa$ ga ko‘paytiriladi, yo‘nalish o‘zgarmaydi.`, noCut: 'Norma chegaradan katta emas: gradiyentlar o‘z holicha qoladi.',
      updV: 'Chiqish qatlami', updC: 'Yacheyka: $U$, $W$, $b$', re: 'Yangi parametrlar bilan xuddi shu to‘g‘ri o‘tish (yaxlitlashsiz)', cmp: 'Nima o‘zgardi', down: (k) => 'yo‘qotish ' + k + ' marta kamaydi', up: R`yo‘qotish oshdi: $\eta$ qadam juda katta`,
    },
  };
  const len = (v) => Math.sqrt(v.reduce((a, x) => a + x * x, 0));

  function sheet(p, lang, n, K) {
    const s = p.rnn;
    const N = names(s);
    const d = N.dm;
    const lg = lang === 'en' || lang === 'uz' ? lang : 'ru';
    const X = A.vecAll(SH[lg], s);
    X.why.gen = SH[lg].why.gen; // поэлементно: обычные буквы
    const it = runOf(s, n + 1);
    const r = it[n];
    const r2 = it[n + 1];
    const { net, bw } = r;
    const dg = (x, dd) => (x && Math.abs(x) < 0.01 ? Math.max(dd, Math.min(10, 3 - Math.floor(Math.log10(Math.abs(x))))) : dd);
    const nt = (x, dd = 4) => K.ntex(x, lang, dg(x, dd));
    const pn = (x, dd = 4) => K.pn(x, lang, dg(x, dd));
    const bm = (rows) => '\\begin{bmatrix}' + rows.join(' \\\\ ') + '\\end{bmatrix}';
    // матрица и столбец; 1×1 — число (в произведении отрицательное — в скобках)
    const M = (G, dd = 4, par = false) => (G.length === 1 && G[0].length === 1 ? (par ? pn : nt)(G[0][0], dd) : bm(G.map((row) => row.map((a) => nt(a, dd)).join(' & '))));
    const V = (v, dd = 4, par = false) => M(v.map((a) => [a]), dd, par);
    const RT = (v, dd = 4) => (v.length === 1 ? pn(v[0], dd) : bm([v.map((a) => nt(a, dd)).join(' & ')]));
    const dot1 = (a, b) => (a && b ? '\\cdot ' : ''); // между числами 1×1 нужен знак умножения
    const mul = (G, v, dd) => M(G, dd, true) + dot1(G.length === 1 && G[0].length === 1, v.length === 1) + V(v, dd, true);
    const outer = (a, b, dd) => V(a, dd, true) + (a.length === 1 || b.length === 1 ? '\\cdot ' : '') + RT(b, dd); // с числом — знак умножения
    const Tr = (G) => G[0].map((_, j) => G.map((row) => row[j]));
    const TT = (tex, one) => (one ? tex : tex + '^{\\mathsf T}');
    const XP = MC.nnBase && MC.nnBase.steps ? MC.nnBase.steps(nt, pn, lang) : null;
    const mo = (line, f) => (XP ? Object.assign(line, { more: f() }) : line);
    const m = (tex, c) => Object.assign({ tex, form: 'm' }, c ? { c } : {});
    const e = (tex, c) => Object.assign({ tex, form: 'e' }, c ? { c } : {});
    const txt = (tex) => ({ tex, form: 'm', text: true });
    const item = (title, steps, lines, hl) => ({ title, steps, lines, hl: hl || null });
    const J = (k) => Array.from({ length: k }, (_, q) => q + 1);
    const one = { U: d.nH * d.nI === 1, W: d.nH === 1, V: d.nO * d.nH === 1 };
    const actT = (z) => (s.act === 'relu' ? '\\operatorname{ReLU}(' + z + ')' : s.act === 'sig' ? '\\sigma(' + z + ')' : '\\tanh(' + z + ')');

    /** Прямой проход итерации Rn (номер k): пункты; full — с поэлементными строками. */
    const fwItems = (Rn, k, full, phase) => {
      const out = [];
      const nw = Rn.net;
      const fw = Rn.fw;
      for (let t = 1; t <= d.T; t++) {
        const lines = [
          m(N.zV(t, k) + ' = ' + N.UM(k) + N.xV(t) + ' + ' + N.WM(k) + N.hV(t - 1, k) + ' + ' + N.bV(k), ['rcell']),
          m('= ' + mul(nw.U, s.x[t - 1]) + ' + ' + mul(nw.W, fw.h[t - 1]) + ' + ' + V(nw.b, 4, true) + ' = ' + V(fw.z[t])),
        ];
        if (full) {
          lines.push(txt(t === 1 ? X.h0 : X.mem(t)));
          J(d.nH).forEach((i) => {
            const ws = nw.U[i - 1].concat(nw.W[i - 1]);
            const as = s.x[t - 1].concat(fw.h[t - 1]);
            lines.push(e(N.zT(t, i, k) + ' = ' + J(d.nI).map((j) => N.uT(i, j, k) + N.xT(t, j)).concat(J(d.nH).map((j) => N.wT(i, j, k) + N.hT(t - 1, j, k)), [N.bT(i, k)]).join(' + ')));
            lines.push(mo(e('= ' + ws.map((w, q) => pn(w) + '\\cdot ' + pn(as[q])).join(' + ') + ' + ' + pn(nw.b[i - 1]) + ' = ' + nt(fw.z[t][i - 1]), ['dot', 'affine']), () => XP.dot(ws, as, nw.b[i - 1], null)));
          });
        }
        lines.push(m(N.hV(t, k) + ' = ' + actT(N.zV(t, k)) + ' = ' + V(fw.h[t]), ['rstate']));
        if (full) {
          J(d.nH).forEach((i) => {
            const zv = fw.z[t][i - 1];
            const hv = fw.h[t][i - 1];
            const f = s.act === 'relu' ? '\\max(0,\\ ' + nt(zv) + ')' : s.act === 'sig' ? '\\sigma(' + nt(zv) + ')' : '\\tanh(' + nt(zv) + ')';
            lines.push(mo(e(N.hT(t, i, k) + ' = ' + f + ' = ' + nt(hv)), () => XP.act(s.act, zv, hv)));
          });
        }
        out.push(item(X.cell(t), ['s' + t + '_' + k], lines, { phase, stage: 'h', time: t }));
      }
      for (const t of d.outs) {
        const lines = [m(N.oV(t, k) + ' = ' + N.VM(k) + N.hV(t, k) + ' + ' + N.cV(k) + ' = ' + mul(nw.V, fw.h[t]) + ' + ' + V(nw.c, 4, true) + ' = ' + V(fw.o[t]))];
        if (full) J(d.nO).forEach((i) => lines.push(mo(e(N.oT(t, i, k) + ' = ' + nw.V[i - 1].map((w, q) => pn(w) + '\\cdot ' + pn(fw.h[t][q])).join(' + ') + ' + ' + pn(nw.c[i - 1]) + ' = ' + nt(fw.o[t][i - 1])), () => XP.dot(nw.V[i - 1], fw.h[t], nw.c[i - 1], null))));
        if (s.out !== 'id') {
          lines.push(m(N.yhV(t, k) + ' = ' + (s.out === 'sig' ? '\\sigma' : '\\operatorname{softmax}') + '(' + N.oV(t, k) + ') = ' + V(fw.yh[t])));
          if (full) J(d.nO).forEach((i) => lines.push(mo(e(N.yhT(t, i, k) + ' = ' + (s.out === 'sig' ? '\\sigma(' + nt(fw.o[t][i - 1]) + ') = ' : '') + nt(fw.yh[t][i - 1])), () => (s.out === 'softmax' ? XP.softmax(fw.o[t], i - 1) : XP.act('sig', fw.o[t][i - 1], fw.yh[t][i - 1])))));
        }
        out.push(item(X.out(t, d.all), ['fo_' + k], lines, { phase, stage: 'o', time: t }));
      }
      return out;
    };

    const blocks = [];
    const fw = r.fw;
    // ---------- A
    const inL = [m(J(d.T).map((t) => N.xV(t) + ' = ' + V(s.x[t - 1])).join(',\\quad '), ['unroll']), m(N.hV(0, n) + ' = ' + V(s.h0))];
    const parL = [m(N.UM(n) + ' = ' + M(net.U) + ',\\quad ' + N.WM(n) + ' = ' + M(net.W) + ',\\quad ' + N.bV(n) + ' = ' + V(net.b), ['sharedw']), m(N.VM(n) + ' = ' + M(net.V) + ',\\quad ' + N.cV(n) + ' = ' + V(net.c)), txt(X.shared)];
    blocks.push({ key: 'A', title: X.A, graph: 'fw', items: [item(X.seq, [], inL, { phase: 'fw', stage: 'x' }), item(X.par, [], parL, { phase: 'fw', stage: 'p' })].concat(fwItems(r, n, true, 'fw')) });
    // ---------- B
    const lk = 'loss_' + n;
    const bI = [];
    for (const t of d.outs) {
      const y = yOf(s, t);
      const yh = fw.yh[t];
      const Lt = r.Lt[t];
      const lhs = d.all ? N.LtT(t, n) : N.LT(n);
      const lines = [];
      if (s.loss === 'mse') {
        const ev = yh.map((v, i) => v - y[i]);
        lines.push(m(N.yhV(t, n) + ' - ' + N.yV(t) + ' = ' + V(yh) + ' - ' + V(y, 4, true) + ' = ' + V(ev)));
        const sq = ev.map((v) => K.sqTex(pn(v))).join(' + ');
        lines.push(mo(m(lhs + ' = \\tfrac12' + (d.nO > 1 ? '\\bigl(' + sq + '\\bigr)' : '\\cdot ' + sq) + ' = ' + nt(Lt, 5), ['mse']), () => yh.map((v, i) => ({ tex: '\\tfrac12(' + nt(v) + ' - ' + pn(y[i]) + ')^{2} = ' + nt((v - y[i]) ** 2 / 2, 5), c: ['mse'], more: XP.mse(v, y[i], 5) }))));
      } else if (s.loss === 'bce') {
        const tm = yh.map((a, i) => (y[i] ? nt(y[i]) + '\\ln ' + nt(a) : '') + (1 - y[i] ? (y[i] ? ' + ' : '') + nt(1 - y[i]) + '\\ln(1 - ' + nt(a) + ')' : '')).join(' + ');
        lines.push(m(lhs + R` = -\bigl(y\ln\hat y + (1 - y)\ln(1 - \hat y)\bigr) = -\bigl(` + tm + '\\bigr) = ' + nt(Lt, 5), ['bce', 'ln']));
      } else {
        const c = y.indexOf(1);
        lines.push(m(lhs + R` = -\sum_i y_i\ln\hat y_i = -\ln ` + nt(yh[c]) + ' = ' + nt(Lt, 5), ['ce', 'ln']));
      }
      bI.push(item(X.err(t, d.all), [lk], lines, { phase: 'fw', stage: 'L', time: t }));
    }
    if (d.all) bI.push(item(X.loss, [lk], [mo(m(N.LT(n) + ' = ' + d.outs.map((t) => N.LtT(t, n)).join(' + ') + ' = ' + d.outs.map((t) => nt(r.Lt[t], 5)).join(' + ') + ' = ' + nt(r.L, 5), ['sum']), () => [XP.sumLine(d.outs.map((t) => r.Lt[t]), r.L, 5)])], { phase: 'fw', stage: 'L' }));
    blocks.push({ key: 'B', title: X.B, graph: null, items: bI });
    // ---------- C
    const cI = [];
    const why = s.out === 'sig' && s.loss === 'mse' ? 'gen' : s.loss === 'ce' ? 'ce' : s.loss === 'bce' ? 'bce' : 'id';
    const dl = [txt(X.why[why])];
    for (const t of d.outs) {
      const y = yOf(s, t);
      fw.yh[t].forEach((a, i) => {
        if (why === 'gen') dl.push(mo(e(N.dOT(t, i + 1, n) + ' = (' + nt(a) + ' - ' + pn(y[i]) + ')\\cdot ' + nt(a) + '\\cdot(1 - ' + nt(a) + ') = ' + nt(bw.dO[t][i])), () => [XP.prod(a - y[i], bw.phiO[t][i])]));
        else dl.push(e(N.dOT(t, i + 1, n) + ' = ' + nt(a) + ' - ' + pn(y[i]) + ' = ' + nt(bw.dO[t][i])));
      });
    }
    cI.push(item(X.dout, ['o_' + n], dl, { phase: 'bw', stage: 'o' }));
    const gvL = [m('\\frac{\\partial L}{\\partial ' + N.VM(0) + '} = ' + d.outs.map((t) => outer(bw.dO[t], fw.h[t])).join(' + ') + ' = ' + M(bw.gV), ['outer']), m('\\frac{\\partial L}{\\partial ' + N.cV(0) + '} = ' + (d.outs.length > 1 ? d.outs.map((t) => V(bw.dO[t], 4, true)).join(' + ') + ' = ' : N.dOV(d.T, n) + ' = ') + V(bw.gc))];
    J(d.nO).forEach((i) => J(d.nH).forEach((j) => {
      const ds = d.outs.map((t) => bw.dO[t][i - 1]);
      const hs = d.outs.map((t) => fw.h[t][j - 1]);
      gvL.push(mo(e(N.dL(N.vT(i, j, 0), n) + ' = ' + ds.map((q, k) => pn(q) + '\\cdot ' + pn(hs[k])).join(' + ') + ' = ' + nt(bw.gV[i - 1][j - 1])), () => XP.dot(ds, hs, null, null)));
    }));
    cI.push(item(X.gv, ['gv_' + n], gvL, { phase: 'bw', stage: 'o' }));
    for (let t = d.T; t >= 1; t--) {
      const hasO = !!bw.fromOut[t];
      const hasN = !!bw.fromNext[t];
      const g = '\\frac{\\partial L}{\\partial ' + N.hV(t, 0) + '}';
      const lines = [txt(hasO && hasN ? X.both : hasO ? X.onlyOut : X.onlyNext)];
      lines.push(m(g + ' = ' + [].concat(hasO ? [TT(N.VM(n), one.V) + N.dOV(t, n)] : [], hasN ? [TT(N.WM(n), one.W) + N.dV(t + 1, n)] : []).join(' + '), ['bptt']));
      lines.push(m('= ' + [].concat(hasO ? [mul(Tr(net.V), bw.dO[t])] : [], hasN ? [mul(Tr(net.W), bw.dz[t + 1])] : []).join(' + ') + ' = ' + (hasO && hasN ? V(bw.fromOut[t]) + ' + ' + V(bw.fromNext[t], 4, true) + ' = ' : '') + V(bw.gh[t])));
      J(d.nH).forEach((j) => {
        const ws = [].concat(hasO ? net.V.map((row) => row[j - 1]) : [], hasN ? net.W.map((row) => row[j - 1]) : []);
        const ds = [].concat(hasO ? bw.dO[t] : [], hasN ? bw.dz[t + 1] : []);
        lines.push(mo(e(N.dL(N.hT(t, j, 0), n) + ' = ' + ws.map((w, q) => pn(w) + '\\cdot ' + pn(ds[q])).join(' + ') + ' = ' + nt(bw.gh[t][j - 1])), () => XP.dot(ws, ds, null, null)));
      });
      lines.push(m("\\varphi'(" + N.zV(t, n) + ') = ' + V(bw.phi[t]), ['dact']));
      lines.push(m(N.dV(t, n) + ' = ' + g + (d.nH > 1 ? '\\odot ' : '\\cdot ') + "\\varphi'(" + N.zV(t, n) + ') = ' + V(bw.gh[t], 4, true) + (d.nH > 1 ? '\\odot ' : '\\cdot ') + V(bw.phi[t], 4, true) + ' = ' + V(bw.dz[t]), d.nH > 1 ? ['hadamard', 'delta'] : ['delta']));
      J(d.nH).forEach((i) => lines.push(mo(e(N.dT(t, i, n) + ' = ' + pn(bw.gh[t][i - 1]) + '\\cdot ' + pn(bw.phi[t][i - 1]) + ' = ' + nt(bw.dz[t][i - 1])), () => XP.dact(s.act, fw.z[t][i - 1], fw.h[t][i - 1], bw.phi[t][i - 1]).concat([XP.prod(bw.gh[t][i - 1], bw.phi[t][i - 1])]))));
      if (hasN && len(bw.dz[t + 1]) > 0) lines.push(txt(X.vanish('$\\|' + N.dV(t, n) + '\\|/\\|' + N.dV(t + 1, n) + '\\| \\approx ' + nt(len(bw.dz[t]) / len(bw.dz[t + 1]), 3) + '$')));
      cI.push(item(X.back(t), ['b' + t + '_' + n], lines, { phase: 'bw', stage: 'h', time: t }));
    }
    const gather = (title, sym, sum, cs, mk, symE, mults, vals) => {
      const lines = [m('\\frac{\\partial L}{\\partial ' + sym + '} = ' + J(d.T).map(mk).join(' + '), ['sharedw', 'bptt'])];
      J(d.T).forEach((t) => lines.push(m('t = ' + t + ':\\quad ' + M(cs[t]))));
      lines.push(m('\\frac{\\partial L}{\\partial ' + sym + '} = ' + M(sum)));
      sum.forEach((row, i) => row.forEach((g, j) => {
        const ds = J(d.T).map((t) => bw.dz[t][i]);
        const as = J(d.T).map((t) => mults(t, j));
        lines.push(mo(e(N.dL(symE(i + 1, j + 1), n) + ' = ' + ds.map((q, k) => pn(q) + (vals ? '\\cdot ' + pn(as[k]) : '')).join(' + ') + ' = ' + nt(g)), () => (vals ? XP.dot(ds, as, null, null) : [XP.sumLine(ds, g)])));
      }));
      cI.push(item(title, ['gu_' + n], lines, { phase: 'bw', stage: 'p' }));
    };
    gather(X.gU, N.UM(0), bw.gU, bw.cU, (t) => outer(bw.dz[t], s.x[t - 1]), (i, j) => N.uT(i, j, 0), (t, j) => s.x[t - 1][j], true);
    gather(X.gW, N.WM(0), bw.gW, bw.cW, (t) => outer(bw.dz[t], fw.h[t - 1]), (i, j) => N.wT(i, j, 0), (t, j) => fw.h[t - 1][j], true);
    gather(X.gb, N.bV(0), bw.gb.map((g) => [g]), bw.cb.map((v) => v && v.map((g) => [g])), (t) => N.dV(t, n), (i) => N.bT(i, 0), () => 1, false);
    if (s.clip > 0) {
      const all = [].concat(...bw.gU, ...bw.gW, bw.gb, ...bw.gV, bw.gc);
      const sq = all.reduce((q, g) => q + g * g, 0);
      cI.push(item(X.clip, ['cl_' + n], [
        m(N.gnT(n) + ' = \\sqrt{' + all.map((g) => K.sqTex(pn(g))).join(' + ') + '}', ['norm', 'clipping']), m('= \\sqrt{' + nt(sq) + '} = ' + nt(bw.norm)),
        m(N.kcT(n) + ' = \\min\\Bigl(1,\\ \\frac{' + nt(s.clip) + '}{' + nt(bw.norm) + '}\\Bigr) = ' + nt(bw.kap), ['clipping']), txt(bw.kap < 1 ? X.cut : X.noCut),
      ], { phase: 'bw', stage: 'p' }));
    }
    blocks.push({ key: 'C', title: X.C, graph: 'bw', items: cI });
    // ---------- D
    const eta = s.eta * bw.kap;
    const et = '(-' + nt(s.eta, 6) + (s.clip > 0 ? '\\cdot ' + nt(bw.kap, 6) : '') + ')';
    const upd = (lines, sym, symE, m0, g, m1) => {
      lines.push(m(sym(n + 1) + ' = ' + M(m0, 6) + ' + ' + et + '\\cdot ' + M(g, 6, true) + ' = ' + M(m1, 6), ['gdstep']));
      m0.forEach((row, i) => row.forEach((w, j) => lines.push(mo(e(symE(i + 1, j + 1) + ' = ' + nt(w, 6) + ' + ' + et + '\\cdot ' + pn(g[i][j], 6) + ' = ' + nt(m1[i][j], 6)), () => XP.step(w, eta, g[i][j], m1[i][j])))));
    };
    const col = (v) => v.map((q) => [q]);
    const uvL = [];
    upd(uvL, N.VM, (i, j) => N.vT(i, j, n + 1), net.V, bw.gV, r2.net.V);
    upd(uvL, N.cV, (i) => N.cT(i, n + 1), col(net.c), col(bw.gc), col(r2.net.c));
    const uhL = [];
    upd(uhL, N.UM, (i, j) => N.uT(i, j, n + 1), net.U, bw.gU, r2.net.U);
    upd(uhL, N.WM, (i, j) => N.wT(i, j, n + 1), net.W, bw.gW, r2.net.W);
    upd(uhL, N.bV, (i) => N.bT(i, n + 1), col(net.b), col(bw.gb), col(r2.net.b));
    blocks.push({ key: 'D', title: X.D(nt(s.eta, 6)), graph: 'up', items: [item(X.updV, ['uv_' + n], uvL, { phase: 'up', stage: 'o' }), item(X.updC, ['uh_' + n], uhL, { phase: 'up', stage: 'p' })] });
    // ---------- E
    const eI = fwItems(r2, n + 1, false, 're');
    const ratio = r2.L > 0 ? r.L / r2.L : Infinity;
    eI.push(item(X.cmp, ['loss_' + (n + 1)], d.outs.map((t) => m(N.yhV(t, 0) + ':\\ ' + V(fw.yh[t]) + '\\ \\to\\ ' + V(r2.fw.yh[t]))).concat([m('L:\\ ' + nt(r.L, 5) + '\\ \\to\\ ' + nt(r2.L, 5)), txt(r2.L < r.L ? X.down('$' + (Number.isFinite(ratio) ? nt(ratio, 2) : '\\infty') + '$') : X.up)]), { phase: 're', stage: 'L' }));
    eI[0].title = X.re + ' · ' + eI[0].title;
    blocks.push({ key: 'E', title: X.E, graph: 're', items: eI });
    return { t: n, blocks };
  }
  Object.assign(A, { SH, sheet });
})(typeof window !== 'undefined' ? window : globalThis);
