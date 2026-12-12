/* =====================================================================================
 * Часть VIII «Обратное распространение ошибки»: общий движок (MC.backprop) и рисунки урока 8.1.
 *
 * Движок без DOM (его проверяет tests/js/backprop.test.js):
 *   rng(seed)                     — генератор Mulberry32 (одинаковые примеры при одинаковом зерне)
 *   OPS, GRAPHS, run(spec, vals)  — граф вычислений: прямой проход, местные производные, обратный
 *                                   проход (adj = ∂f/∂узел) и прямой режим (dot = ∂узел/∂вход)
 *   drillGraph(seed)              — случайный граф с целыми числами для тренажёра
 *   mlp.*                         — многослойный перцептрон: прямой и обратный проход, softmax,
 *                                   перекрёстная энтропия, пример сети 2–2–2 из урока 8.3,
 *                                   наборы точек на плоскости, обучение, нормы градиента по слоям
 * Рисунки (уроки 8.1 и 8.3): bp-graph — граф с анимацией прямого и обратного прохода;
 * bp-drill — тренажёр обратного прохода (data-config {"mode": "graph" | "mlp"}).
 * Остальные рисунки части — в lesson.js уроков 8.2–8.4; общие помощники — MC.bpui.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});

  /* ------------------------------- случайные числа ------------------------------- */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const gauss = (r) => {
    let u = 0;
    while (u === 0) u = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
  };
  const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));

  /* ------------------------------- граф вычислений ------------------------------- */
  const sig = (u) => 1 / (1 + Math.exp(-u));
  /** f — значение, d — местные производные по входам, show — запись узла, dt — запись местных производных. */
  const OPS = {
    add: { f: (a, b) => a + b, d: () => [1, 1], show: (a, b) => a + ' + ' + b, dt: () => ['1', '1'] },
    sub: { f: (a, b) => a - b, d: () => [1, -1], show: (a, b) => a + ' − ' + b, dt: () => ['1', '−1'] },
    mul: { f: (a, b) => a * b, d: (a, b) => [b, a], show: (a, b) => a + ' · ' + b, dt: (a, b) => [b, a] },
    sq: { f: (a) => a * a, d: (a) => [2 * a], show: (a) => a + '²', dt: (a) => ['2' + a] },
    hsd: { f: (a, b) => 0.5 * (a - b) ** 2, d: (a, b) => [a - b, b - a], show: (a, b) => '½(' + a + ' − ' + b + ')²', dt: (a, b) => [a + ' − ' + b, b + ' − ' + a] },
    halfsq: { f: (a) => 0.5 * a * a, d: (a) => [a], show: (a) => '½' + a + '²', dt: (a) => [a] },
    sig: { f: sig, d: (a) => [sig(a) * (1 - sig(a))], show: (a) => 'σ(' + a + ')', dt: () => ['σ(1 − σ)'] },
    tanh: { f: Math.tanh, d: (a) => [1 - Math.tanh(a) ** 2], show: (a) => 'tanh ' + a, dt: () => ['1 − tanh²'] },
    relu: { f: (a) => Math.max(0, a), d: (a) => [a > 0 ? 1 : 0], show: (a) => 'max(0, ' + a + ')', dt: (a) => ['[' + a + ' > 0]'] },
    max: { f: (a, b) => Math.max(a, b), d: (a, b) => (a >= b ? [1, 0] : [0, 1]), show: (a, b) => 'max(' + a + ', ' + b + ')', dt: (a, b) => ['[' + a + ' ≥ ' + b + ']', '[' + b + ' > ' + a + ']'] },
    exp: { f: Math.exp, d: (a) => [Math.exp(a)], show: (a) => 'e^' + a, dt: (a) => ['e^' + a] },
    sin: { f: Math.sin, d: (a) => [Math.cos(a)], show: (a) => 'sin ' + a, dt: (a) => ['cos ' + a] },
    // для тренажёра обратного распространения (trainers/backprop): деление, логарифм, косинус, логистические потери
    cos: { f: Math.cos, d: (a) => [-Math.sin(a)], show: (a) => 'cos ' + a, dt: (a) => ['−sin ' + a] },
    div: { f: (a, b) => a / b, d: (a, b) => [1 / b, -a / (b * b)], show: (a, b) => a + ' / ' + b, dt: (a, b) => ['1/' + b, '−' + a + '/' + b + '²'] },
    ln: { f: Math.log, d: (a) => [1 / a], show: (a) => 'ln ' + a, dt: (a) => ['1/' + a] },
    bce: {
      f: (a, y) => -(y * Math.log(a) + (1 - y) * Math.log(1 - a)), d: (a, y) => [(a - y) / (a * (1 - a)), Math.log((1 - a) / a)],
      show: (a, y) => 'BCE(' + a + ', ' + y + ')', dt: (a, y) => ['(' + a + ' − ' + y + ')/(' + a + '(1 − ' + a + '))', 'ln((1 − ' + a + ')/' + a + ')'],
    },
  };
  /** Примеры урока 8.1: входы (значение и диапазон ползунка) и узлы [имя, действие, входы] в порядке вычисления. */
  const GRAPHS = {
    simple: { inputs: [['x', 1, -3, 3], ['y', 2, -3, 3], ['z', -3, -3, 3]], nodes: [['q', 'add', ['x', 'y']], ['f', 'mul', ['q', 'z']]] },
    fork: { inputs: [['x', 2, -3, 3], ['y', 3, -3, 3]], nodes: [['a', 'mul', ['x', 'y']], ['b', 'sq', ['x']], ['f', 'add', ['a', 'b']]] },
    neuron: {
      inputs: [['w', 1, -3, 3], ['x', 2, -3, 3], ['b', -2, -3, 3], ['y', 1, 0, 1]],
      nodes: [['m', 'mul', ['w', 'x']], ['z', 'add', ['m', 'b']], ['a', 'sig', ['z']], ['L', 'hsd', ['a', 'y']]],
    },
    gates: { inputs: [['x', 3, -3, 3], ['y', 1, -3, 3], ['z', 2, -3, 3], ['w', -1, -3, 3]], nodes: [['p', 'mul', ['x', 'y']], ['m', 'max', ['p', 'z']], ['f', 'add', ['m', 'w']]] },
  };

  /**
   * Прямой проход, местные производные и обратный проход.
   * vals — значения входов {имя: число}; wrt — вход для прямого режима (необязательно).
   * Узел: {id, input, op, in, val, local[], adj, dot, col, order, out}. Последний узел — выход.
   */
  function run(spec, vals, wrt) {
    const nodes = [];
    const by = {};
    for (const [id, v] of spec.inputs) {
      const n = { id, input: true, in: [], val: vals && vals[id] !== undefined ? vals[id] : v, col: 0, show: id };
      nodes.push(n);
      by[id] = n;
    }
    let order = 0;
    for (const [id, op, ins] of spec.nodes) {
      const src = ins.map((i) => by[i]);
      const xs = src.map((s) => s.val);
      const n = {
        id, op, in: ins, val: OPS[op].f(...xs), local: OPS[op].d(...xs), localText: OPS[op].dt(...ins),
        show: OPS[op].show(...ins), col: 1 + Math.max(...src.map((s) => s.col)), order: order++,
      };
      nodes.push(n);
      by[id] = n;
    }
    const out = nodes[nodes.length - 1];
    // обратный проход: узлы в обратном порядке, вклад n̄ · ∂n/∂v прибавляется к каждому входу v
    nodes.forEach((n) => {
      n.adj = 0;
      n.terms = [];
    });
    out.adj = 1;
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      if (n.input) continue;
      n.in.forEach((id, k) => {
        by[id].adj += n.adj * n.local[k];
        by[id].terms.push({ from: n.id, k, adj: n.adj, local: n.local[k], localText: n.localText[k] });
      });
    }
    // прямой режим: dot = ∂узел/∂wrt
    if (wrt) {
      for (const n of nodes) n.dot = n.input ? (n.id === wrt ? 1 : 0) : n.in.reduce((s, id, k) => s + n.local[k] * by[id].dot, 0);
    }
    nodes.forEach((n) => (n.out = nodes.filter((m) => m.in.includes(n.id)).length));
    // вход рисуем в колонке прямо перед первым своим потребителем — так рёбра короче
    for (const n of nodes) if (n.input && n.out) n.col = Math.max(0, Math.min(...nodes.filter((m) => m.in.includes(n.id)).map((m) => m.col)) - 1);
    return { nodes, by, out, cols: out.col + 1, inputs: nodes.filter((n) => n.input), ops: nodes.filter((n) => !n.input) };
  }
  /** Значение выхода при данных входах (для разностной проверки). */
  const evalOut = (spec, vals) => run(spec, vals).out.val;
  /** Центральная разность ∂f/∂v. */
  function numPartial(spec, vals, v, h = 1e-5) {
    const a = Object.assign({}, vals, { [v]: vals[v] + h });
    const b = Object.assign({}, vals, { [v]: vals[v] - h });
    return (evalOut(spec, a) - evalOut(spec, b)) / (2 * h);
  }
  const defaults = (spec) => Object.fromEntries(spec.inputs.map((i) => [i[0], i[1]]));

  /* ------------------------- тренажёр: случайный граф с целыми числами ------------------------- */
  const DRILL_BIN = ['add', 'sub', 'mul', 'mul', 'max'];
  const DRILL_UN = ['sq', 'relu'];
  /** Граф 2–3 входов и 3–5 действий; все значения и сопряжённые — целые, без «ничьих» в max и нулей в ReLU. */
  function drillGraph(seed) {
    const r = rng(seed);
    for (let attempt = 0; attempt < 500; attempt++) {
      const nin = r() < 0.5 ? 2 : 3;
      const names = ['x', 'y', 'z'].slice(0, nin);
      const inputs = names.map((n) => {
        let v = 0;
        while (v === 0) v = ri(r, -3, 3);
        return [n, v, -3, 3];
      });
      const nops = ri(r, 3, nin === 2 ? 4 : 5);
      const ids = ['a', 'b', 'c', 'd', 'e'];
      const pending = names.slice();
      const avail = names.slice();
      const nodes = [];
      for (let k = 0; k < nops; k++) {
        const last = k === nops - 1;
        const id = last ? 'f' : ids[k];
        const pick = (list) => list.splice(Math.floor(r() * list.length), 1)[0];
        let op;
        let ins;
        // R — сколько действий осталось вместе с этим; в конце «хвост» должен быть один — сам f.
        // Действие «два хвоста → один» уменьшает их число на 1, унарное или развилка (второй вход — уже использованный узел) — нет.
        const R = nops - k;
        const P = pending.length;
        if (P >= 2 && (P > R || r() < 0.55)) {
          op = DRILL_BIN[Math.floor(r() * DRILL_BIN.length)];
          const a = pick(pending);
          const b = pick(pending);
          ins = [a, b];
        } else if (!last && r() < 0.4) {
          op = DRILL_UN[Math.floor(r() * DRILL_UN.length)];
          ins = [pick(pending)];
        } else {
          op = DRILL_BIN[Math.floor(r() * DRILL_BIN.length)];
          const a = pick(pending);
          const others = avail.filter((v) => v !== a);
          const b = others[Math.floor(r() * others.length)];
          ins = r() < 0.5 ? [a, b] : [b, a];
        }
        nodes.push([id, op, ins]);
        pending.push(id);
        avail.push(id);
        if (last && pending.length !== 1) break;
      }
      if (nodes.length !== nops || nodes[nodes.length - 1][0] !== 'f') continue;
      const spec = { inputs, nodes };
      const G = run(spec);
      if (G.ops.some((n) => !(n.out > 0 || n === G.out))) continue;
      if (G.inputs.some((n) => n.out === 0)) continue;
      const bad = G.ops.some((n) => {
        const xs = n.in.map((i) => G.by[i].val);
        return (n.op === 'max' && xs[0] === xs[1]) || (n.op === 'relu' && xs[0] === 0) || Math.abs(n.val) > 60;
      });
      if (bad || G.nodes.some((n) => Math.abs(n.adj) > 99)) continue;
      // нулевые сопряжённые (max или ReLU отсекли ветвь) — не больше одного: иначе пример скучный
      if (G.nodes.filter((n) => n.adj === 0).length > 1) continue;
      // хотя бы одна развилка (узел с двумя потребителями) — ради «суммы по путям»; иначе — через раз
      if (!G.nodes.some((n) => n.out > 1) && r() < 0.6) continue;
      return spec;
    }
    return GRAPHS.simple;
  }

  /* ----------------------------------- сеть (MLP) ----------------------------------- */
  const ACT = {
    relu: { f: (z) => (z > 0 ? z : 0), d: (z) => (z > 0 ? 1 : 0) },
    tanh: { f: Math.tanh, d: (z) => 1 - Math.tanh(z) ** 2 },
    sigmoid: { f: sig, d: (z) => sig(z) * (1 - sig(z)) },
  };
  const matVec = (W, x) => W.map((row) => row.reduce((s, w, j) => s + w * x[j], 0));
  const matTVec = (W, d) => W[0].map((_, j) => W.reduce((s, row, i) => s + row[j] * d[i], 0));
  const outer = (a, b) => a.map((ai) => b.map((bj) => ai * bj));
  function softmax(z) {
    const m = Math.max(...z);
    const e = z.map((v) => Math.exp(v - m));
    const s = e.reduce((a, b) => a + b, 0);
    return e.map((v) => v / s);
  }
  function logSumExp(z) {
    const m = Math.max(...z);
    return m + Math.log(z.reduce((s, v) => s + Math.exp(v - m), 0));
  }
  /**
   * Прямой проход: net = {W: [W¹, …], b: [b¹, …], act, out: 'softmax' | 'linear'}.
   * Возвращает {a: [a⁰ = x, a¹, …], z: [null, z¹, …], p} — p: вероятности (softmax) или выход (linear).
   */
  function forward(net, x) {
    const a = [x.slice()];
    const z = [null];
    const K = net.W.length;
    for (let l = 1; l <= K; l++) {
      const zl = matVec(net.W[l - 1], a[l - 1]).map((v, i) => v + net.b[l - 1][i]);
      z.push(zl);
      a.push(l < K ? zl.map(ACT[net.act].f) : zl.slice());
    }
    const zK = z[K];
    const p = net.out === 'softmax' ? softmax(zK) : zK.slice();
    return { a, z, p };
  }
  /** Потери: перекрёстная энтропия −Σ y log p (через log-sum-exp) или ½‖z − y‖². */
  function loss(net, fw, y) {
    const zK = fw.z[fw.z.length - 1];
    if (net.out === 'softmax') return logSumExp(zK) - zK.reduce((s, v, i) => s + v * y[i], 0);
    return 0.5 * zK.reduce((s, v, i) => s + (v - y[i]) ** 2, 0);
  }
  /** Обратный проход: δᴷ = p − y; δˡ = (Wˡ⁺¹)ᵀδˡ⁺¹ ⊙ φ′(zˡ); ∂L/∂Wˡ = δˡ(aˡ⁻¹)ᵀ; ∂L/∂bˡ = δˡ. bug — для урока 8.4. */
  function backward(net, fw, y, bug) {
    const K = net.W.length;
    const delta = new Array(K + 1).fill(null);
    const dW = new Array(K);
    const db = new Array(K);
    delta[K] = bug === 'noY' ? fw.p.slice() : fw.p.map((p, i) => p - y[i]);
    for (let l = K; l >= 1; l--) {
      dW[l - 1] = outer(delta[l], fw.a[l - 1]);
      db[l - 1] = delta[l].slice();
      if (l > 1) {
        const back = matTVec(net.W[l - 1], delta[l]);
        const d = ACT[net.act].d;
        if (bug === 'noPhi') delta[l - 1] = back;
        else if (bug === 'phiOfA') delta[l - 1] = back.map((v, i) => v * d(fw.a[l - 1][i]));
        else if (bug === 'sign') delta[l - 1] = back.map((v, i) => -v * d(fw.z[l - 1][i]));
        else delta[l - 1] = back.map((v, i) => v * d(fw.z[l - 1][i]));
      }
    }
    return { delta, dW, db };
  }
  const clone = (net) => ({ act: net.act, out: net.out, W: net.W.map((M) => M.map((r) => r.slice())), b: net.b.map((v) => v.slice()) });
  /** Сеть 2–2–2 урока 8.3 (ReLU, softmax): x = (1; 2), верный класс — первый. */
  const EXAMPLE = {
    net: { act: 'relu', out: 'softmax', W: [[[1, -1], [0.5, 1]], [[1, -1], [-1, 2]]], b: [[2, -1], [0, 0]] },
    x: [1, 2],
    y: [1, 0],
  };
  /** Случайная сеть заданных размеров: веса N(0, scale²/nᵢₙ). */
  function randomNet(sizes, act, out, seed, scale = 1) {
    const r = rng(seed);
    const W = [];
    const b = [];
    for (let l = 1; l < sizes.length; l++) {
      const s = scale / Math.sqrt(sizes[l - 1]);
      W.push(Array.from({ length: sizes[l] }, () => Array.from({ length: sizes[l - 1] }, () => gauss(r) * s)));
      b.push(Array.from({ length: sizes[l] }, () => 0));
    }
    return { act, out, W, b };
  }
  /** Все параметры одним списком ссылок: [{g: 'W'|'b', l, i, j}] — для проверки градиента. */
  function params(net) {
    const list = [];
    net.W.forEach((M, l) => {
      M.forEach((row, i) => row.forEach((_, j) => list.push({ g: 'W', l, i, j })));
      net.b[l].forEach((_, i) => list.push({ g: 'b', l, i }));
    });
    return list;
  }
  const getP = (net, q) => (q.g === 'W' ? net.W[q.l][q.i][q.j] : net.b[q.l][q.i]);
  const setP = (net, q, v) => (q.g === 'W' ? (net.W[q.l][q.i][q.j] = v) : (net.b[q.l][q.i] = v));
  const gradOf = (bw, q) => (q.g === 'W' ? bw.dW[q.l][q.i][q.j] : bw.db[q.l][q.i]);
  /** Центральная разность по одному параметру. */
  function numGrad(net, x, y, q, h = 1e-5) {
    const v = getP(net, q);
    setP(net, q, v + h);
    const lp = loss(net, forward(net, x), y);
    setP(net, q, v - h);
    const lm = loss(net, forward(net, x), y);
    setP(net, q, v);
    return (lp - lm) / (2 * h);
  }
  /** Относительная ошибка |a − n| / max(|a|, |n|, 1e-12). */
  const relErr = (a, n) => Math.abs(a - n) / Math.max(Math.abs(a), Math.abs(n), 1e-12);

  /* --------------------------- наборы точек на плоскости --------------------------- */
  function dataset(kind, seed, n = 120) {
    const r = rng(seed);
    const X = [];
    const Y = [];
    for (let i = 0; i < n; i++) {
      const c = i % 2;
      let x;
      let y;
      if (kind === 'moons') {
        const t = Math.PI * r();
        x = c ? 1 - Math.cos(t) : Math.cos(t);
        y = c ? 0.5 - Math.sin(t) : Math.sin(t);
        x = (x - 0.5) * 1.1 + gauss(r) * 0.09;
        y = (y - 0.25) * 1.3 + gauss(r) * 0.09;
      } else if (kind === 'circles') {
        const t = 2 * Math.PI * r();
        const rad = (c ? 1.25 : 0.55) + gauss(r) * 0.1;
        x = rad * Math.cos(t);
        y = rad * Math.sin(t);
      } else if (kind === 'xor') {
        x = (r() * 2 - 1) * 1.4;
        y = (r() * 2 - 1) * 1.4;
        if (Math.abs(x) < 0.12 || Math.abs(y) < 0.12) {
          i--;
          continue;
        }
        Y.push(x * y > 0 ? 0 : 1);
        X.push([x, y]);
        continue;
      } else {
        // две спирали
        const t = 0.25 + 2.6 * Math.PI * (Math.floor(i / 2) / (n / 2));
        const rad = 0.12 + (t / (2.9 * Math.PI)) * 1.35;
        const s = c ? Math.PI : 0;
        x = rad * Math.cos(t + s) + gauss(r) * 0.04;
        y = rad * Math.sin(t + s) + gauss(r) * 0.04;
      }
      X.push([x, y]);
      Y.push(c);
    }
    return { X, Y };
  }
  /** Средние потери и доля верных ответов на наборе. */
  function evaluate(net, data) {
    let L = 0;
    let ok = 0;
    data.X.forEach((x, i) => {
      const fw = forward(net, x);
      const y = data.Y[i] ? [0, 1] : [1, 0];
      L += loss(net, fw, y);
      if ((fw.p[1] > fw.p[0] ? 1 : 0) === data.Y[i]) ok++;
    });
    return { loss: L / data.X.length, acc: ok / data.X.length };
  }
  /** Один шаг полного градиентного спуска: градиент — среднее по объектам. */
  function trainStep(net, data, lr) {
    const K = net.W.length;
    const gW = net.W.map((M) => M.map((r) => r.map(() => 0)));
    const gb = net.b.map((v) => v.map(() => 0));
    const n = data.X.length;
    data.X.forEach((x, k) => {
      const fw = forward(net, x);
      const bw = backward(net, fw, data.Y[k] ? [0, 1] : [1, 0]);
      for (let l = 0; l < K; l++) {
        bw.dW[l].forEach((row, i) => row.forEach((v, j) => (gW[l][i][j] += v / n)));
        bw.db[l].forEach((v, i) => (gb[l][i] += v / n));
      }
    });
    for (let l = 0; l < K; l++) {
      net.W[l].forEach((row, i) => row.forEach((_, j) => (row[j] -= lr * gW[l][i][j])));
      net.b[l].forEach((_, i) => (net.b[l][i] -= lr * gb[l][i]));
    }
  }

  /** Глубокая сеть: среднее ‖δˡ‖ и разброс активаций по слоям (урок 8.4, затухание и взрыв). */
  function depthProfile({ depth = 16, width = 32, act = 'tanh', scale = 1, seed = 7, samples = 8 }) {
    const sizes = Array.from({ length: depth + 1 }, () => width);
    const net = randomNet(sizes, act, 'linear', seed, scale);
    const r = rng(seed + 101);
    const grad = new Array(depth).fill(0);
    const spread = new Array(depth).fill(0);
    for (let s = 0; s < samples; s++) {
      const x = Array.from({ length: width }, () => gauss(r));
      // все слои, кроме последнего, с активацией: последний слой считаем «скрытым» тоже
      const a = [x];
      const z = [null];
      for (let l = 1; l <= depth; l++) {
        const zl = matVec(net.W[l - 1], a[l - 1]);
        z.push(zl);
        a.push(zl.map(ACT[act].f));
      }
      // на выходе — случайное направление единичной длины (как будто ∂L/∂aᴷ = g)
      let g = Array.from({ length: width }, () => gauss(r));
      const ng = Math.hypot(...g);
      g = g.map((v) => v / ng);
      let d = g.map((v, i) => v * ACT[act].d(z[depth][i]));
      for (let l = depth; l >= 1; l--) {
        grad[l - 1] += Math.hypot(...d) / samples;
        const m = a[l].reduce((q, v) => q + v, 0) / width;
        spread[l - 1] += Math.sqrt(a[l].reduce((q, v) => q + (v - m) ** 2, 0) / width) / samples;
        if (l > 1) d = matTVec(net.W[l - 1], d).map((v, i) => v * ACT[act].d(z[l - 1][i]));
      }
    }
    return { grad, spread };
  }

  /** Тренажёр для урока 8.3: сеть 2–2–2 с целыми весами, ReLU и потерями ½‖z² − y‖² — все ответы целые. */
  function drillNet(seed) {
    const r = rng(seed);
    for (let k = 0; k < 500; k++) {
      const m = (a, b) => [[ri(r, a, b), ri(r, a, b)], [ri(r, a, b), ri(r, a, b)]];
      const net = { act: 'relu', out: 'linear', W: [m(-2, 2), m(-2, 2)], b: [[ri(r, -1, 1), ri(r, -1, 1)], [ri(r, -1, 1), ri(r, -1, 1)]] };
      let x = [ri(r, -2, 2), ri(r, -2, 2)];
      if (x[0] === 0 && x[1] === 0) continue;
      const y = [ri(r, -2, 2), ri(r, -2, 2)];
      const fw = forward(net, x);
      if (fw.z[1].some((v) => v === 0) || fw.z[1].every((v) => v < 0)) continue;
      const bw = backward(net, fw, y);
      if (bw.delta[2].every((v) => v === 0)) continue;
      if (bw.delta[1].every((v) => v === 0) && r() < 0.8) continue;
      const big = [...fw.z[1], ...fw.z[2], ...bw.delta[1], ...bw.delta[2]].some((v) => Math.abs(v) > 12);
      if (big) continue;
      x = x.slice();
      return { net, x, y, fw, bw };
    }
    return null;
  }

  MC.backprop = {
    rng, gauss, OPS, GRAPHS, run, evalOut, numPartial, defaults, drillGraph, drillNet,
    mlp: { ACT, forward, loss, backward, softmax, logSumExp, matVec, matTVec, outer, clone, EXAMPLE, randomNet, params, getP, setP, gradOf, numGrad, relErr, dataset, evaluate, trainStep, depthProfile },
  };
  if (!MC.widget || !root.document) return;

  /* ===================================== рисунки ===================================== */
  const H = MC.h;
  const S = MC.svg;
  const U = MC.util;
  const fmt = (v, d = 3) => U.fmt(Math.abs(v) < 5e-13 ? 0 : v, d);
  const par = (v, d = 3) => (v < 0 ? '(' + fmt(v, d) + ')' : fmt(v, d));
  const r2 = (v) => Math.round(v * 10) / 10;
  const widthOf = (el) => U.clamp(Math.round(el.clientWidth || 720), 300, 760);
  const bar = (id) => id + '\u0304';
  const dotted = (id) => id + '\u0307';
  function setNote(fig, text, cls) {
    fig.note.className = 'fig-note' + (cls ? ' ' + cls : '');
    fig.note.textContent = text;
  }

  const T = MC.i18n.pick({
    ru: {
      ex: { simple: '(x + y)·z', fork: 'xy + x²', neuron: 'нейрон', gates: 'вентили' },
      exAria: 'Пример', mode: 'Режим', modes: ['Обратный', 'Прямой'], wrt: 'по',
      input: 'вход', stages: { fwd: 'Прямой проход', bwd: 'Обратный проход', res: 'Итог', tan: 'Прямой режим' },
      det: {
        fwd: 'Узлы считаются слева направо: каждому нужны только значения его входов. Заодно запоминаем местные производные — числа на рёбрах.',
        bwd: 'Назад: выход получает $\\bar f = 1$. Каждый узел, когда его сопряжённое уже известно, отдаёт каждому входу вклад «сопряжённое × местная производная». Вклады в один узел складываются.',
        res: 'Сопряжённые входов — это частные производные выхода по входам. Справа их сверяет центральная разность.',
        tan: 'Прямой режим несёт вперёд вместе со значениями производные по одному выбранному входу. Один проход — одна частная производная.',
      },
      kicker: 'Рисунок', title: 'Граф вычислений: прямой и обратный проход',
      aria: 'Граф вычислений с значениями узлов и сопряжёнными',
      log: 'Журнал вычислений', seed: (o) => bar(o) + ' = 1 — затравка: ∂' + o + '/∂' + o + ' = 1',
      check: (v, a, n) => '∂f/∂' + v + ': обратный проход ' + a + ', центральная разность ' + n,
      checkHead: 'Проверка разностью (h = 10⁻⁵)',
      notes: {
        fwd: 'Прямой проход: значения узлов слева направо.',
        bwd: 'Обратный проход: сопряжённые справа налево. Оранжевые числа — ∂(выход)/∂(узел).',
        res: (s) => 'Все частные производные получены за один обратный проход: ' + s + '.',
        tan: (v, d, n) => 'Прямой режим по ' + v + ': за один проход получили только ∂f/∂' + v + ' = ' + d + '. Для всех ' + n + ' входов нужно ' + n + ' проходов, обратному режиму хватает одного.',
        fork: ' На развилке вклады путей сложились.',
        dead: ' Ветвь, которую max или ReLU «не пропустили», получает ноль.',
      },
      table: { node: 'узел', val: 'значение', adj: 'сопряжённое' },
    },
    en: {
      ex: { simple: '(x + y)·z', fork: 'xy + x²', neuron: 'neuron', gates: 'gates' },
      exAria: 'Example', mode: 'Mode', modes: ['Reverse', 'Forward'], wrt: 'w.r.t.',
      input: 'input', stages: { fwd: 'Forward pass', bwd: 'Backward pass', res: 'Result', tan: 'Forward mode' },
      det: {
        fwd: 'Nodes are computed left to right: each needs only the values of its inputs. Along the way we store the local derivatives — the numbers on the edges.',
        bwd: 'Backwards: the output gets $\\bar f = 1$. Once a node’s adjoint is known, it sends each input the contribution “adjoint × local derivative”. Contributions to one node add up.',
        res: 'The adjoints of the inputs are the partial derivatives of the output with respect to the inputs. The central difference checks them below.',
        tan: 'Forward mode carries, together with the values, the derivatives with respect to one chosen input. One pass gives one partial derivative.',
      },
      kicker: 'Figure', title: 'The computational graph: forward and backward pass',
      aria: 'Computational graph with node values and adjoints',
      log: 'Computation log', seed: (o) => bar(o) + ' = 1 — the seed: ∂' + o + '/∂' + o + ' = 1',
      check: (v, a, n) => '∂f/∂' + v + ': backward pass ' + a + ', central difference ' + n,
      checkHead: 'Difference check (h = 10⁻⁵)',
      notes: {
        fwd: 'Forward pass: node values from left to right.',
        bwd: 'Backward pass: adjoints from right to left. Orange numbers are ∂(output)/∂(node).',
        res: (s) => 'All partial derivatives were obtained in one backward pass: ' + s + '.',
        tan: (v, d, n) => 'Forward mode w.r.t. ' + v + ': one pass gave only ∂f/∂' + v + ' = ' + d + '. All ' + n + ' inputs need ' + n + ' passes; reverse mode needs one.',
        fork: ' At the fork the contributions of the paths added up.',
        dead: ' A branch that max or ReLU “did not let through” gets zero.',
      },
      table: { node: 'node', val: 'value', adj: 'adjoint' },
    },
    uz: {
      ex: { simple: '(x + y)·z', fork: 'xy + x²', neuron: 'neyron', gates: 'ventillar' },
      exAria: 'Misol', mode: 'Rejim', modes: ['Teskari', 'To‘g‘ri'], wrt: 'bo‘yicha',
      input: 'kirish', stages: { fwd: 'To‘g‘ri o‘tish', bwd: 'Teskari o‘tish', res: 'Natija', tan: 'To‘g‘ri rejim' },
      det: {
        fwd: 'Tugunlar chapdan o‘ngga hisoblanadi: har biriga faqat kirishlarining qiymatlari kerak. Yo‘l-yo‘lakay mahalliy hosilalarni — qirralardagi sonlarni eslab qolamiz.',
        bwd: 'Orqaga: chiqish $\\bar f = 1$ ni oladi. Tugunning qo‘shmasi ma’lum bo‘lgach, u har bir kirishga «qo‘shma × mahalliy hosila» hissasini beradi. Bitta tugunga hissalar qo‘shiladi.',
        res: 'Kirishlarning qo‘shmalari — chiqishning kirishlar bo‘yicha xususiy hosilalari. Pastda ularni markaziy ayirma tekshiradi.',
        tan: 'To‘g‘ri rejim qiymatlar bilan birga bitta tanlangan kirish bo‘yicha hosilalarni oldinga olib boradi. Bitta o‘tish — bitta xususiy hosila.',
      },
      kicker: 'Rasm', title: 'Hisoblash grafi: to‘g‘ri va teskari o‘tish',
      aria: 'Tugun qiymatlari va qo‘shmalari ko‘rsatilgan hisoblash grafi',
      log: 'Hisoblashlar jurnali', seed: (o) => bar(o) + ' = 1 — boshlang‘ich qiymat: ∂' + o + '/∂' + o + ' = 1',
      check: (v, a, n) => '∂f/∂' + v + ': teskari o‘tish ' + a + ', markaziy ayirma ' + n,
      checkHead: 'Ayirma bilan tekshirish (h = 10⁻⁵)',
      notes: {
        fwd: 'To‘g‘ri o‘tish: tugun qiymatlari chapdan o‘ngga.',
        bwd: 'Teskari o‘tish: qo‘shmalar o‘ngdan chapga. To‘q sariq sonlar — ∂(chiqish)/∂(tugun).',
        res: (s) => 'Barcha xususiy hosilalar bitta teskari o‘tishda olindi: ' + s + '.',
        tan: (v, d, n) => v + ' bo‘yicha to‘g‘ri rejim: bitta o‘tish faqat ∂f/∂' + v + ' = ' + d + ' ni berdi. Barcha ' + n + ' kirish uchun ' + n + ' o‘tish kerak, teskari rejimga bittasi yetadi.',
        fork: ' Tarmoqlanishda yo‘llar hissasi qo‘shildi.',
        dead: ' max yoki ReLU «o‘tkazmagan» shoxcha nol oladi.',
      },
      table: { node: 'tugun', val: 'qiymat', adj: 'qo‘shma' },
    },
  });

  /* ------------------------------ рисунок графа (SVG) ------------------------------ */
  /**
   * Граф вычислений в SVG. Узел — прямоугольник: имя, запись, значение, сопряжённое (или dot в прямом режиме).
   * st = {val(n), adj(n), edge(n, k) → 'back' | 'fwd' | '', active, mode, unknown(n)}.
   * На узком экране (W < 520) граф идёт сверху вниз.
   */
  function graphPicture(parent, aria) {
    const svg = S('svg', { class: 'pl gr bp-gr', role: 'img', 'aria-label': aria, preserveAspectRatio: 'xMidYMid meet' });
    const wrap = H('div', { class: 'p3-graph' }, svg);
    parent.appendChild(wrap);
    function place(G, W) {
      const vert = W < 520;
      const cols = G.cols;
      let rows = 1;
      for (let c = 0; c < cols; c++) rows = Math.max(rows, G.nodes.filter((n) => n.col === c).length);
      const m = 10;
      const nh = 74;
      let Wg;
      let Hg;
      if (vert) {
        const pitch = nh + 66;
        Wg = W;
        Hg = 2 * m + nh + pitch * (cols - 1);
        for (let c = 0; c < cols; c++) {
          const list = G.nodes.filter((n) => n.col === c);
          const slot = (W - 2 * m) / list.length;
          const nw = Math.min(112, slot - 10);
          list.forEach((n, i) => Object.assign(n, { X: m + (i + 0.5) * slot - nw / 2, Y: m + c * pitch, W: nw, H: nh }));
        }
      } else {
        const nw = 92;
        Hg = 40 + rows * 110;
        const gap = cols > 1 ? Math.max(150, (W - 2 * m - nw) / (cols - 1)) : 0;
        Wg = Math.round(2 * m + nw + gap * (cols - 1));
        for (let c = 0; c < cols; c++) {
          const list = G.nodes.filter((n) => n.col === c);
          list.forEach((n, i) => Object.assign(n, { X: m + c * gap, Y: ((i + 1) * Hg) / (list.length + 1) - nh / 2, W: nw, H: nh }));
        }
      }
      svg.setAttribute('viewBox', '0 0 ' + Wg + ' ' + Hg);
      svg.style.minWidth = vert ? '' : Math.min(Wg, 560) + 'px';
      return vert;
    }
    function draw(G, W, st) {
      const vert = place(G, W);
      svg.replaceChildren();
      const labels = [];
      const placed = [];
      const VW = +String(svg.getAttribute('viewBox') || '').split(' ')[2] || W; // ширина рисунка в единицах viewBox
      for (const n of G.nodes) placed.push({ x0: n.X - 2, x1: n.X + n.W + 2, y0: n.Y - 2, y1: n.Y + n.H + 2 }); // подпись не ложится на узел
      for (const n of G.nodes) {
        n.in.forEach((id, k) => {
          const a = G.by[id];
          const far = n.col - a.col > 1;
          let A;
          let B;
          let c1;
          let c2;
          if (vert) {
            A = [a.X + a.W / 2, a.Y + a.H];
            B = [n.X + n.W / 2, n.Y];
            const side = A[0] < W / 2 ? 6 : W - 6;
            c1 = far ? [side, A[1] + 50] : [A[0], (A[1] + B[1]) / 2];
            c2 = far ? [side, B[1] - 50] : [B[0], (A[1] + B[1]) / 2];
          } else {
            A = [a.X + a.W, a.Y + a.H / 2];
            B = [n.X, n.Y + n.H / 2];
            c1 = far ? [A[0] + 40, Math.min(A[1], B[1]) - 60] : [(A[0] + B[0]) / 2, A[1]];
            c2 = far ? [B[0] - 40, Math.min(A[1], B[1]) - 60] : [(A[0] + B[0]) / 2, B[1]];
          }
          const head = vert
            ? 'M' + r2(B[0] - 4.5) + ' ' + r2(B[1] - 8) + 'L' + r2(B[0]) + ' ' + r2(B[1]) + 'L' + r2(B[0] + 4.5) + ' ' + r2(B[1] - 8)
            : 'M' + r2(B[0] - 8) + ' ' + r2(B[1] - 4.5) + 'L' + r2(B[0]) + ' ' + r2(B[1]) + 'L' + r2(B[0] - 8) + ' ' + r2(B[1] + 4.5);
          const kind = st.edge(n, k);
          const d = 'M' + r2(A[0]) + ' ' + r2(A[1]) + 'C' + r2(c1[0]) + ' ' + r2(c1[1]) + ' ' + r2(c2[0]) + ' ' + r2(c2[1]) + ' ' + r2(B[0]) + ' ' + r2(B[1]) + head;
          svg.appendChild(S('path', { class: 'gedge' + (st.val(n) ? ' on' : '') + (kind === 'back' ? ' back' : kind === 'fwd' ? ' fwdm' : '') + (kind === 'zero' ? ' zero' : ''), d }));
          if (kind === 'back' || kind === 'fwd' || kind === 'zero') labels.push(() => {
            // точка на кривой Безье: на узком экране — ближе к началу ребра (подписи соседних рёбер не слипаются)
            const tt = vert ? 0.34 : 0.5;
            const bz = (i) => (1 - tt) ** 3 * A[i] + 3 * (1 - tt) ** 2 * tt * c1[i] + 3 * (1 - tt) * tt * tt * c2[i] + tt ** 3 * B[i];
            const mx = bz(0);
            const my = bz(1);
            const l1 = '∂' + n.id + '/∂' + a.id;
            const lt = n.localText[k];
            const num = fmt(n.local[k], 3);
            // символьная запись — только короткая («= x = 2»); полная формула есть в журнале под графом
            const l2 = '= ' + (lt === num || lt.length > 2 ? num : lt + ' = ' + num);
            let left = vert && mx < n.X + n.W / 2 - 4;
            // подписи пересекающихся рёбер не должны ложиться друг на друга: пробуем другую сторону ребра и сдвиги по
            // высоте; если свободного места нет — первое место в пределах рисунка
            const lc = l1 + ' = ' + num; // в одну строку — когда двум строкам не хватает места (рёбра пересекаются)
            const wdOf = (one) => 6.4 * (one ? lc.length : Math.max(l1.length, l2.length));
            const box = (x, y, lf, one) => {
              const wd = wdOf(one);
              const x0 = vert ? (lf ? x - wd : x) : x - wd / 2;
              return { x0: x0 - 6, x1: x0 + wd + 6, y0: y - (one ? 12 : 14), y1: y + (one ? 5 : 19) };
            };
            const free = (q) => !placed.some((b) => q.x0 < b.x1 && q.x1 > b.x0 && q.y0 < b.y1 && q.y1 > b.y0);
            const inside = (q) => q.x0 >= -2 && q.x1 <= VW + 2;
            const base = vert ? my - 4 : my - 22;
            const cands = [];
            for (const one of [false, true]) {
              for (const dy of one ? [0, 8, -8, 16, -16, 24, -24, 32, -32, 40, -40] : [0, -17, 17, -34, 34, -51, 51]) {
                if (vert) for (const lf of [left, !left]) cands.push([lf ? mx - 6 : mx + 6, base + dy, lf, one]);
                else for (const dx of [0, wdOf(one) * 0.5 + 8, -(wdOf(one) * 0.5 + 8)]) cands.push([mx + dx, base + dy + (one ? 8 : 0), false, one]);
              }
            }
            const ok = (c) => inside(box(...c));
            const pick = cands.find((c) => ok(c) && free(box(...c))) || cands.find(ok) || cands[0];
            const [lx, ly, lf, one] = pick;
            left = lf;
            placed.push(box(lx, ly, lf, one));
            const t = S('text', { class: 'glabel' + (kind === 'fwd' ? ' acc' : ''), x: r2(lx), y: r2(ly) });
            t.style.textAnchor = vert ? (left ? 'end' : 'start') : 'middle';
            if (one) t.append(S('tspan', { x: r2(lx), dy: 0 }, lc));
            else t.append(S('tspan', { x: r2(lx), dy: 0 }, l1), S('tspan', { x: r2(lx), dy: 13 }, l2));
            svg.appendChild(t);
          });
        });
      }
      for (const n of G.nodes) {
        const g = S('g', { class: 'gnode' + (st.val(n) ? ' on' : '') + (n === G.out ? ' f' : '') + (st.active === n.id ? ' act' : '') + (st.unknown && st.unknown(n) ? ' ask' : '') });
        g.appendChild(S('rect', { x: r2(n.X), y: r2(n.Y), width: r2(n.W), height: n.H, rx: 4 }));
        const cx = n.X + n.W / 2;
        const line = (dy, cls, str) => g.appendChild(S('text', { class: cls, x: r2(cx), y: r2(n.Y + dy) }, str));
        line(14, 'gname', n.input ? T.input : n.id + ' =');
        line(33, 'gshow', n.input ? n.id : n.show);
        line(50, 'gval', st.val(n) ? '= ' + fmt(n.val, 3) : '…');
        const extra = st.adj(n);
        if (extra) line(66, extra.cls || 'gadj', extra.text);
        svg.appendChild(g);
      }
      labels.forEach((f) => f());
    }
    return { svg, wrap, draw };
  }

  /** Строка журнала: прямой шаг узла. */
  function fwdLine(G, n) {
    const xs = n.in.map((id) => par(G.by[id].val));
    return n.id + ' = ' + n.show + ' = ' + OPS[n.op].show(...xs) + ' = ' + fmt(n.val);
  }
  /** Строка журнала: сопряжённое узла как сумма вкладов его потребителей. */
  function bwdLine(G, n) {
    const t = n.terms;
    const sym = t.map((q) => bar(q.from) + ' · ∂' + q.from + '/∂' + n.id).join(' + ');
    const num = t.map((q) => par(q.adj) + ' · ' + par(q.local)).join(' + ');
    return bar(n.id) + ' = ' + sym + ' = ' + num + ' = ' + fmt(n.adj);
  }
  function dotLine(G, n) {
    const sym = n.in.map((id) => '∂' + n.id + '/∂' + id + ' · ' + dotted(id)).join(' + ');
    const num = n.in.map((id, k) => par(n.local[k]) + ' · ' + par(G.by[id].dot)).join(' + ');
    return dotted(n.id) + ' = ' + sym + ' = ' + num + ' = ' + fmt(n.dot);
  }

  /* ==================== рисунок: граф вычислений (bp-graph) ==================== */
  MC.widget('bp-graph', (el, cfg = {}) => {
    const fig = MC.fig.shell(el, { kicker: T.kicker + ' ' + (cfg.n || 1), title: T.title });
    const keys = cfg.examples || ['simple', 'fork', 'neuron', 'gates'];
    let key = cfg.ex || keys[0];
    let mode = 'rev';
    let wrt = null;
    let vals = defaults(GRAPHS[key]);
    let G = null;
    let stage = null;
    const pic = graphPicture(fig.plot, T.aria);
    const logBox = H('div', { class: 'bp-log' });
    const checkBox = H('div', { class: 'bp-check' });
    fig.plot.append(logBox, checkBox);
    const sliders = H('div', { class: 'bp-sliders' });
    const exSeg = MC.fig.seg(keys.map((k) => ({ value: k, label: T.ex[k] })), key, (k) => {
      key = k;
      vals = defaults(GRAPHS[k]);
      wrt = null;
      build();
      restart();
    }, T.exAria);
    const modeSeg = MC.fig.seg([{ value: 'rev', label: T.modes[0] }, { value: 'fwd', label: T.modes[1] }], mode, (m) => {
      mode = m;
      build();
      restart();
    }, T.mode);
    const wrtBox = H('div', { class: 'bp-wrt' });
    const tl = MC.anim.timeline({ host: el, stages: [], paint: (s) => { stage = s; paint(); } });
    fig.controls.append(exSeg.el, modeSeg.el, wrtBox, sliders, tl.el);
    if (keys.length < 2) exSeg.el.hidden = true;

    function stagesFor() {
      const k = G.ops.length;
      if (mode === 'fwd') return [{ key: 'tan', label: T.stages.tan, dur: 0.9 * k + 0.4, detail: T.det.tan }, { key: 'res', label: T.stages.res, dur: 1.2, detail: T.det.res }];
      return [
        { key: 'fwd', label: T.stages.fwd, dur: 0.8 * k + 0.4, detail: T.det.fwd },
        { key: 'bwd', label: T.stages.bwd, dur: 1.0 * G.nodes.length + 0.4, detail: T.det.bwd },
        { key: 'res', label: T.stages.res, dur: 1.2, detail: T.det.res },
      ];
    }
    function build() {
      const spec = GRAPHS[key];
      if (mode === 'fwd' && !wrt) wrt = spec.inputs[0][0];
      G = run(spec, vals, mode === 'fwd' ? wrt : null);
      sliders.replaceChildren(...spec.inputs.map(([id, , lo, hi]) => MC.fig.slider({
        label: id, min: lo, max: hi, step: key === 'neuron' && id === 'y' ? 1 : 0.5, value: vals[id], fmt: (v) => fmt(v, 2),
        oninput: (v) => {
          vals[id] = v;
          G = run(GRAPHS[key], vals, mode === 'fwd' ? wrt : null);
          tl.toEnd();
          paint();
        },
      }).el));
      wrtBox.replaceChildren();
      wrtBox.hidden = mode !== 'fwd';
      if (mode === 'fwd') {
        const s = MC.fig.seg(spec.inputs.map(([id]) => ({ value: id, label: '∂/∂' + id })), wrt, (v) => {
          wrt = v;
          G = run(GRAPHS[key], vals, wrt);
          restart();
        }, T.wrt);
        wrtBox.append(s.el);
      }
      tl.setStages(stagesFor());
    }
    function restart() {
      tl.seek(0);
      tl.play();
    }
    function paint() {
      if (!G) return;
      const s = stage;
      const k = s && !s.done ? s.key : 'end';
      const ops = G.ops;
      const nB = G.nodes.length;
      // сколько узлов уже посчитано вперёд и назад
      let nf = ops.length;
      let nb = mode === 'rev' ? nB : 0;
      if (k === 'fwd' || k === 'tan') {
        nf = Math.min(ops.length, Math.floor(s.u * (ops.length + 0.6)));
        nb = 0;
      } else if (k === 'bwd') nb = Math.min(nB, Math.floor(s.u * (nB + 0.6)));
      const revOrder = G.nodes.slice().reverse(); // выход первым
      const fwdDone = (n) => n.input || n.order < nf;
      const bwdDone = (n) => revOrder.indexOf(n) < nb;
      const active = k === 'fwd' || k === 'tan' ? (ops[nf] ? ops[nf].id : null) : k === 'bwd' ? (revOrder[nb] ? revOrder[nb].id : null) : null;
      pic.draw(G, widthOf(fig.plot), {
        val: fwdDone,
        active,
        adj: (n) => {
          if (mode === 'fwd') return fwdDone(n) ? { text: dotted(n.id) + ' = ' + fmt(n.dot, 3), cls: 'gdot' } : null;
          return bwdDone(n) ? { text: bar(n.id) + ' = ' + fmt(n.adj, 3) } : null;
        },
        edge: (n, kk) => {
          if (mode === 'fwd') return fwdDone(n) ? 'fwd' : '';
          if (!bwdDone(n)) return '';
          return n.local[kk] === 0 && (n.op === 'max' || n.op === 'relu') ? 'zero' : 'back';
        },
      });
      // журнал
      const lines = [];
      for (const n of ops) if (fwdDone(n)) lines.push({ t: mode === 'fwd' ? fwdLine(G, n) + ';   ' + dotLine(G, n) : fwdLine(G, n), c: 'f' });
      if (mode === 'rev') {
        revOrder.forEach((n, i) => {
          if (i >= nb) return;
          lines.push({ t: n === G.out ? T.seed(n.id) : bwdLine(G, n), c: 'b' + (n.terms.length > 1 ? ' sum' : '') });
        });
      }
      logBox.replaceChildren(H('div', { class: 'bp-log-h' }, T.log), H('ol', null, lines.map((l) => H('li', { class: l.c }, l.t))));
      // проверка и подсказка
      const done = k === 'res' || k === 'end';
      checkBox.hidden = !done;
      if (done) {
        const ins = mode === 'fwd' ? [G.by[wrt]] : G.inputs;
        checkBox.replaceChildren(H('div', { class: 'bp-log-h' }, T.checkHead), ...ins.map((n) => H('div', null, T.check(n.id, fmt(mode === 'fwd' ? G.out.dot : n.adj, 6), fmt(numPartial(GRAPHS[key], Object.assign(defaults(GRAPHS[key]), vals), n.id), 6)))));
      }
      if (k === 'fwd' || k === 'tan') setNote(fig, mode === 'fwd' ? T.notes.tan(wrt, '…', G.inputs.length) : T.notes.fwd);
      else if (k === 'bwd') setNote(fig, T.notes.bwd);
      else if (mode === 'fwd') setNote(fig, T.notes.tan(wrt, fmt(G.out.dot, 4), G.inputs.length));
      else {
        let note = T.notes.res(G.inputs.map((n) => '∂' + G.out.id + '/∂' + n.id + ' = ' + fmt(n.adj, 4)).join(', '));
        if (G.nodes.some((n) => n.terms.length > 1)) note += T.notes.fork;
        if (G.ops.some((n) => (n.op === 'max' || n.op === 'relu') && n.local.includes(0))) note += T.notes.dead;
        setNote(fig, note);
      }
    }
    build();
    paint();
    let lastW = widthOf(fig.plot);
    if (root.ResizeObserver) new root.ResizeObserver(() => {
      const w = widthOf(fig.plot);
      if (Math.abs(w - lastW) > 20) {
        lastW = w;
        paint();
      }
    }).observe(fig.plot);
  });

  /* ==================== тренажёр обратного прохода (bp-drill) ==================== */
  const D = MC.i18n.pick({
    ru: {
      kicker: 'Тренажёр', titleG: 'Обратный проход по графу', titleM: 'Обратный проход в сети 2–2–2',
      taskG: 'Значения узлов уже посчитаны прямым проходом. Найдите сопряжённые $\\bar v = \\partial f/\\partial v$ всех узлов, начиная с $\\bar f = 1$. Все ответы — целые числа.',
      taskM: 'Сеть: $z^1 = W^1 x + b^1$, $a^1 = \\operatorname{ReLU}(z^1)$, $z^2 = W^2 a^1 + b^2$, потери $L = \\tfrac12 \\lVert z^2 - y\\rVert^2$ (выход линейный). Найдите $\\delta^2$, $\\partial L/\\partial W^2$, $\\delta^1$ и $\\partial L/\\partial W^1$. Все ответы — целые.',
      check: 'Проверить', hint: 'Подсказка', show: 'Показать решение', next: 'Новый пример',
      ok: 'Верно', bad: 'Неверно', empty: 'Заполните все поля',
      allOk: (n) => 'Всё верно! Решено примеров: ' + n + '.',
      some: (k, n) => 'Верно ' + k + ' из ' + n + '. Неверные поля отмечены.',
      onePath: (v) => 'В ' + v + ' сходятся несколько путей: вклады всех потребителей нужно сложить.',
      forgot: (v) => 'Для ' + v + ' взята только местная производная — умножьте её на сопряжённое узла выше.',
      hintG: (v, s) => bar(v) + ' = ' + s,
      hintsDone: 'Подсказки закончились — проверьте ответы или откройте решение.',
      solved: 'Решено', given: 'дано',
      hintM: ['δ² = z² − y (производная ½‖z² − y‖² по z²).', '∂L/∂W² = δ² (a¹)ᵀ: элемент (i, j) равен δ²ᵢ · a¹ⱼ.', 'δ¹ = (W²)ᵀδ² ⊙ ReLU′(z¹): где z¹ < 0, δ¹ = 0.', '∂L/∂W¹ = δ¹ xᵀ: элемент (i, j) равен δ¹ᵢ · xⱼ.'],
      blocks: { d2: '$\\delta^2 = \\partial L/\\partial z^2$', W2: '$\\partial L/\\partial W^2$', d1: '$\\delta^1 = \\partial L/\\partial z^1$', W1: '$\\partial L/\\partial W^1$' },
      fwdM: 'Прямой проход (дан):',
    },
    en: {
      kicker: 'Practice', titleG: 'The backward pass on a graph', titleM: 'The backward pass in a 2–2–2 network',
      taskG: 'The node values are already computed by the forward pass. Find the adjoints $\\bar v = \\partial f/\\partial v$ of all nodes, starting from $\\bar f = 1$. All answers are integers.',
      taskM: 'Network: $z^1 = W^1 x + b^1$, $a^1 = \\operatorname{ReLU}(z^1)$, $z^2 = W^2 a^1 + b^2$, loss $L = \\tfrac12 \\lVert z^2 - y\\rVert^2$ (linear output). Find $\\delta^2$, $\\partial L/\\partial W^2$, $\\delta^1$ and $\\partial L/\\partial W^1$. All answers are integers.',
      check: 'Check', hint: 'Hint', show: 'Show solution', next: 'New problem',
      ok: 'Correct', bad: 'Wrong', empty: 'Fill in all fields',
      allOk: (n) => 'All correct! Problems solved: ' + n + '.',
      some: (k, n) => k + ' of ' + n + ' correct. Wrong fields are marked.',
      onePath: (v) => 'Several paths meet at ' + v + ': add up the contributions of all consumers.',
      forgot: (v) => 'For ' + v + ' you took only the local derivative — multiply it by the adjoint of the node above.',
      hintG: (v, s) => bar(v) + ' = ' + s,
      hintsDone: 'No more hints — check your answers or open the solution.',
      solved: 'Solved', given: 'given',
      hintM: ['δ² = z² − y (the derivative of ½‖z² − y‖² with respect to z²).', '∂L/∂W² = δ² (a¹)ᵀ: entry (i, j) is δ²ᵢ · a¹ⱼ.', 'δ¹ = (W²)ᵀδ² ⊙ ReLU′(z¹): where z¹ < 0, δ¹ = 0.', '∂L/∂W¹ = δ¹ xᵀ: entry (i, j) is δ¹ᵢ · xⱼ.'],
      blocks: { d2: '$\\delta^2 = \\partial L/\\partial z^2$', W2: '$\\partial L/\\partial W^2$', d1: '$\\delta^1 = \\partial L/\\partial z^1$', W1: '$\\partial L/\\partial W^1$' },
      fwdM: 'Forward pass (given):',
    },
    uz: {
      kicker: 'Mashq', titleG: 'Graf bo‘yicha teskari o‘tish', titleM: '2–2–2 tarmoqda teskari o‘tish',
      taskG: 'Tugun qiymatlari to‘g‘ri o‘tishda hisoblangan. $\\bar f = 1$ dan boshlab barcha tugunlarning qo‘shmalarini $\\bar v = \\partial f/\\partial v$ toping. Barcha javoblar — butun sonlar.',
      taskM: 'Tarmoq: $z^1 = W^1 x + b^1$, $a^1 = \\operatorname{ReLU}(z^1)$, $z^2 = W^2 a^1 + b^2$, yo‘qotish $L = \\tfrac12 \\lVert z^2 - y\\rVert^2$ (chiqish chiziqli). $\\delta^2$, $\\partial L/\\partial W^2$, $\\delta^1$ va $\\partial L/\\partial W^1$ ni toping. Barcha javoblar — butun.',
      check: 'Tekshirish', hint: 'Maslahat', show: 'Yechimni ko‘rsatish', next: 'Yangi misol',
      ok: 'To‘g‘ri', bad: 'Noto‘g‘ri', empty: 'Barcha maydonlarni to‘ldiring',
      allOk: (n) => 'Hammasi to‘g‘ri! Yechilgan misollar: ' + n + '.',
      some: (k, n) => n + ' tadan ' + k + ' tasi to‘g‘ri. Noto‘g‘ri maydonlar belgilangan.',
      onePath: (v) => v + ' da bir necha yo‘l uchrashadi: barcha iste’molchilar hissasini qo‘shing.',
      forgot: (v) => v + ' uchun faqat mahalliy hosila olingan — uni yuqoridagi tugunning qo‘shmasiga ko‘paytiring.',
      hintG: (v, s) => bar(v) + ' = ' + s,
      hintsDone: 'Maslahatlar tugadi — javoblarni tekshiring yoki yechimni oching.',
      solved: 'Yechildi', given: 'berilgan',
      hintM: ['δ² = z² − y (½‖z² − y‖² ning z² bo‘yicha hosilasi).', '∂L/∂W² = δ² (a¹)ᵀ: (i, j) elementi δ²ᵢ · a¹ⱼ ga teng.', 'δ¹ = (W²)ᵀδ² ⊙ ReLU′(z¹): z¹ < 0 bo‘lgan joyda δ¹ = 0.', '∂L/∂W¹ = δ¹ xᵀ: (i, j) elementi δ¹ᵢ · xⱼ ga teng.'],
      blocks: { d2: '$\\delta^2 = \\partial L/\\partial z^2$', W2: '$\\partial L/\\partial W^2$', d1: '$\\delta^1 = \\partial L/\\partial z^1$', W1: '$\\partial L/\\partial W^1$' },
      fwdM: 'To‘g‘ri o‘tish (berilgan):',
    },
  });
  const texNum = (v) => (v < 0 ? '-' + U.fmt(-v, 3) : U.fmt(v, 3)).replace(',', '{,}');
  const texVec = (v) => '\\begin{pmatrix}' + v.map(texNum).join('\\\\') + '\\end{pmatrix}';
  const texMat = (M) => '\\begin{pmatrix}' + M.map((r) => r.map(texNum).join('&')).join('\\\\') + '\\end{pmatrix}';
  /** Разбор ответа ученика: «−3», «-3», «3,0». */
  const parseNum = (s) => {
    const t = String(s).trim().replace(/−/g, '-').replace(',', '.');
    if (!/^[-+]?\d+(\.\d+)?$/.test(t)) return null;
    return Number(t);
  };

  MC.widget('bp-drill', (el, cfg = {}) => {
    const mode = cfg.mode === 'mlp' ? 'mlp' : 'graph';
    const fig = MC.fig.shell(el, { kicker: D.kicker, title: mode === 'mlp' ? D.titleM : D.titleG });
    const store = 'bp-drill-' + mode;
    let solved = Number(MC.storage ? MC.storage.get(store, 0) : 0) || 0;
    let seed = (Date.now() % 100000) + 1;
    let prob = null;
    let fields = [];
    let hintN = 0;
    let won = false;
    const task = H('p', { class: 'bp-task' }, MC.fig.rich(mode === 'mlp' ? D.taskM : D.taskG));
    const stmt = H('div', { class: 'bp-stmt' });
    const form = H('div', { class: 'bp-form' });
    const hints = H('ol', { class: 'bp-hints' });
    const sol = H('div', { class: 'bp-sol' });
    fig.plot.append(task, stmt, form, hints, sol);
    const counter = H('span', { class: 'bp-count' });
    const bCheck = H('button', { type: 'button', class: 'b1 small' }, MC.ui.icon('check'), D.check);
    const bHint = MC.fig.button('bulb', D.hint, hint);
    const bShow = MC.fig.button(null, D.show, () => showSolution());
    const bNext = MC.fig.button('reset', D.next, () => {
      seed += 7919;
      newProblem();
    });
    bCheck.addEventListener('click', check);
    fig.controls.append(H('div', { class: 'bp-btns' }, bCheck, bHint, bShow, bNext, counter));
    const pic = mode === 'graph' ? graphPicture(stmt, T.aria) : null;
    const showCount = () => (counter.textContent = D.solved + ': ' + solved);

    function field(label, answer, meta) {
      const inp = H('input', { type: 'text', inputmode: 'numeric', class: 'bp-in', autocomplete: 'off', 'aria-label': label.replace(/\$/g, '') });
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') check();
      });
      inp.addEventListener('input', () => inp.classList.remove('ok', 'bad'));
      const f = { inp, answer, meta, label };
      fields.push(f);
      return inp;
    }
    function newProblem() {
      fields = [];
      hintN = 0;
      won = false;
      hints.replaceChildren();
      sol.replaceChildren();
      sol.hidden = true;
      setNote(fig, '');
      if (mode === 'graph') {
        const spec = drillGraph(seed);
        const G = run(spec);
        prob = { spec, G };
        drawStmt();
        const order = G.nodes.slice().reverse().filter((n) => n !== G.out);
        form.replaceChildren(H('div', { class: 'bp-row given' }, H('span', { class: 'lab' }, bar(G.out.id) + ' ='), H('b', null, '1'), H('small', null, D.given)),
          ...order.map((n) => H('label', { class: 'bp-row' }, H('span', { class: 'lab' }, bar(n.id) + ' ='), field(bar(n.id), n.adj, n))));
      } else {
        prob = drillNet(seed);
        if (!prob) return;
        const { net, x, y, fw, bw } = prob;
        stmt.replaceChildren(H('div', { class: 'bp-eqs' },
          MC.math.tex('x = ' + texVec(x) + ',\\; W^1 = ' + texMat(net.W[0]) + ',\\; b^1 = ' + texVec(net.b[0]) + ',', true),
          MC.math.tex('W^2 = ' + texMat(net.W[1]) + ',\\; b^2 = ' + texVec(net.b[1]) + ',\\; y = ' + texVec(y) + '.', true),
          H('p', null, D.fwdM),
          MC.math.tex('z^1 = ' + texVec(fw.z[1]) + ',\\; a^1 = ' + texVec(fw.a[1]) + ',\\; z^2 = ' + texVec(fw.z[2]) + '.', true)));
        const vecRow = (key, v, name) => H('div', { class: 'bp-block' }, H('div', { class: 'bp-bh' }, MC.fig.rich(D.blocks[key])),
          H('div', { class: 'bp-vec' }, v.map((a, i) => field(name + '_' + (i + 1), a, { key, i }))));
        const matRow = (key, M, name) => H('div', { class: 'bp-block' }, H('div', { class: 'bp-bh' }, MC.fig.rich(D.blocks[key])),
          H('div', { class: 'bp-mat' }, M.map((r, i) => r.map((a, j) => field(name + '_' + (i + 1) + (j + 1), a, { key, i, j }))).flat()));
        form.replaceChildren(H('div', { class: 'bp-grid' }, vecRow('d2', bw.delta[2], 'δ²'), matRow('W2', bw.dW[1], '∂L/∂W²'), vecRow('d1', bw.delta[1], 'δ¹'), matRow('W1', bw.dW[0], '∂L/∂W¹')));
      }
      showCount();
    }
    function drawStmt(reveal) {
      const G = prob.G;
      pic.draw(G, widthOf(fig.plot), {
        val: () => true,
        adj: (n) => (n === G.out ? { text: bar(n.id) + ' = 1' } : reveal ? { text: bar(n.id) + ' = ' + fmt(n.adj) } : { text: bar(n.id) + ' = ?', cls: 'gask' }),
        edge: () => (reveal ? 'back' : ''),
      });
    }
    function check() {
      if (!prob) return;
      let ok = 0;
      let empty = 0;
      let advice = '';
      for (const f of fields) {
        const v = parseNum(f.inp.value);
        f.inp.classList.remove('ok', 'bad');
        if (v === null) {
          empty++;
          continue;
        }
        const good = Math.abs(v - f.answer) < 1e-9;
        f.inp.classList.add(good ? 'ok' : 'bad');
        if (good) ok++;
        else if (!advice && mode === 'graph') {
          const n = f.meta;
          if (n.terms.length > 1 && n.terms.some((q) => Math.abs(q.adj * q.local - v) < 1e-9)) advice = D.onePath(bar(n.id));
          else if (n.terms.some((q) => Math.abs(q.local - v) < 1e-9 && Math.abs(q.adj) !== 1)) advice = D.forgot(bar(n.id));
        }
      }
      if (ok === fields.length) {
        if (!won) {
          won = true;
          solved++;
          if (MC.storage) MC.storage.set(store, solved);
        }
        showCount();
        if (mode === 'graph') drawStmt(true);
        return setNote(fig, D.allOk(solved), 'ok');
      }
      if (empty === fields.length) return setNote(fig, D.empty, 'warn');
      setNote(fig, D.some(ok, fields.length) + (advice ? ' ' + advice : ''), 'warn');
    }
    function hint() {
      if (!prob) return;
      if (mode === 'graph') {
        const order = prob.G.nodes.slice().reverse().filter((n) => n !== prob.G.out);
        const n = order[hintN];
        if (!n) return setNote(fig, D.hintsDone);
        hints.appendChild(H('li', null, D.hintG(n.id, n.terms.map((q) => bar(q.from) + ' · ∂' + q.from + '/∂' + n.id + ' (∂' + q.from + '/∂' + n.id + ' = ' + (q.localText === fmt(q.local) ? fmt(q.local) : q.localText + ' = ' + fmt(q.local)) + ')').join(' + '))));
      } else {
        const t = D.hintM[hintN];
        if (!t) return setNote(fig, D.hintsDone);
        hints.appendChild(H('li', null, t));
      }
      hintN++;
    }
    function showSolution() {
      if (!prob) return;
      sol.hidden = false;
      if (mode === 'graph') {
        const G = prob.G;
        sol.replaceChildren(H('ol', null, G.nodes.slice().reverse().map((n) => H('li', null, n === G.out ? T.seed(n.id) : bwdLine(G, n)))));
        drawStmt(true);
      } else {
        const { fw, bw, net } = prob;
        sol.replaceChildren(H('div', { class: 'bp-eqs' },
          MC.math.tex('\\delta^2 = z^2 - y = ' + texVec(bw.delta[2]) + ',\\quad \\frac{\\partial L}{\\partial W^2} = \\delta^2 (a^1)^{\\mathsf T} = ' + texMat(bw.dW[1]), true),
          MC.math.tex('(W^2)^{\\mathsf T}\\delta^2 = ' + texVec(mlp.matTVec(net.W[1], bw.delta[2])) + ',\\quad \\operatorname{ReLU}\'(z^1) = ' + texVec(fw.z[1].map((v) => (v > 0 ? 1 : 0))) + ',\\quad \\delta^1 = ' + texVec(bw.delta[1]), true),
          MC.math.tex('\\frac{\\partial L}{\\partial W^1} = \\delta^1 x^{\\mathsf T} = ' + texMat(bw.dW[0]), true)));
      }
      fields.forEach((f) => {
        f.inp.value = fmt(f.answer);
        f.inp.classList.remove('bad');
        f.inp.classList.add('ok');
      });
    }
    const mlp = MC.backprop.mlp;
    newProblem();
  });

  MC.bpui = { T, fmt, par, widthOf, setNote, graphPicture, texVec, texMat, texNum, bar };
})(typeof window !== 'undefined' ? window : globalThis);
