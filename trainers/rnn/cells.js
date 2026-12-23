/* =====================================================================================
 * Тренажёр «Рекуррентная сеть» — движок лаборатории «Тест RNN» (MC.rnnCells). Чистый, работает в Node.
 *
 * Сеть: один рекуррентный слой (rnn — tanh, relu, gru, lstm) и линейный выход o = V h + c.
 *   new Net({type, I, H, O, seed}) → параметры P (Float64Array): U [G·H × I], W [G·H × H], b [G·H], V [O × H], c [O];
 *   G — число «вентилей» с одинаковыми формами: rnn 1, gru 3 (z, r, g), lstm 4 (f, i, o, g).
 *   net.forward(xs, s0) → шаги; вход — номер символа (one-hot) или массив чисел; s0 = {h, c} — начальное состояние;
 *   net.backward(run, dO) → {G: градиенты, dh, dc: ∂L/∂h_t и ∂L/∂c_t}; dO[t] = ∂L/∂o_t (или null), dhT — добавка в конце.
 *
 * Обучение: Adam с обрезкой нормы градиента; текст — TextLab (усечённый BPTT: кусок из k букв, состояние переходит дальше,
 * градиент — нет); соревнование ячеек — Race; затухание градиента — gradFlow; своя последовательность — rollout.
 * Все случайные числа — Mulberry32 с зерном: опыт повторяется в точности.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});

  function mulberry32(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const gauss = (rnd) => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
  const sig = (v) => 1 / (1 + Math.exp(-v));
  const TYPES = ['rnn', 'relu', 'gru', 'lstm'];
  const GATES = { rnn: 1, relu: 1, gru: 3, lstm: 4 };
  const NAMES = ['U', 'W', 'b', 'V', 'c'];
  const norm = (a) => {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += a[i] * a[i];
    return Math.sqrt(s);
  };

  class Net {
    constructor({ type = 'rnn', I, H, O, seed = 1, scale = 1, forget = 1 }) {
      Object.assign(this, { type, I, H, O, G: GATES[type] });
      const rnd = mulberry32(seed);
      const R = this.G * H;
      const fill = (n, s) => Float64Array.from({ length: n }, () => gauss(rnd) * s);
      this.P = {
        U: fill(R * I, 1 / Math.sqrt(Math.max(2, Math.min(I, H)))),
        W: fill(R * H, scale / Math.sqrt(H)),
        b: new Float64Array(R),
        V: fill(O * H, 1 / Math.sqrt(H)),
        c: new Float64Array(O),
      };
      // начальный сдвиг «помнить»: у LSTM — вентиль забывания (+), у GRU — вентиль обновления (−): ячейка сначала скорее хранит
      if (type === 'lstm') for (let i = 0; i < H; i++) this.P.b[i] = forget;
      if (type === 'gru') for (let i = 0; i < H; i++) this.P.b[i] = -forget;
    }
    get size() {
      return NAMES.reduce((q, k) => q + this.P[k].length, 0);
    }
    zero() {
      return { h: new Float64Array(this.H), c: new Float64Array(this.H) };
    }
    /** a = U x + W h + b для строк от r0 до r1. */
    _lin(x, h, r0, r1, out) {
      const { U, W, b } = this.P;
      const { I, H } = this;
      for (let r = r0; r < r1; r++) {
        let s = b[r];
        if (typeof x === 'number') s += U[r * I + x];
        else for (let j = 0; j < I; j++) s += U[r * I + j] * x[j];
        const q = r * H;
        for (let j = 0; j < H; j++) s += W[q + j] * h[j];
        out[r] = s;
      }
    }
    step(x, s) {
      const { H, G, O, type } = this;
      const a = new Float64Array(G * H); // после активации вентилей
      const h = new Float64Array(H);
      let c = s.c;
      let rh = null;
      if (type === 'rnn' || type === 'relu') {
        this._lin(x, s.h, 0, H, a);
        for (let i = 0; i < H; i++) h[i] = a[i] = type === 'rnn' ? Math.tanh(a[i]) : Math.max(0, a[i]);
      } else if (type === 'gru') {
        this._lin(x, s.h, 0, 2 * H, a);
        rh = new Float64Array(H);
        for (let i = 0; i < 2 * H; i++) a[i] = sig(a[i]);
        for (let i = 0; i < H; i++) rh[i] = a[H + i] * s.h[i];
        this._lin(x, rh, 2 * H, 3 * H, a);
        for (let i = 0; i < H; i++) {
          a[2 * H + i] = Math.tanh(a[2 * H + i]);
          h[i] = (1 - a[i]) * s.h[i] + a[i] * a[2 * H + i];
        }
      } else {
        this._lin(x, s.h, 0, 4 * H, a);
        c = new Float64Array(H);
        for (let i = 0; i < 3 * H; i++) a[i] = sig(a[i]);
        for (let i = 0; i < H; i++) {
          a[3 * H + i] = Math.tanh(a[3 * H + i]);
          c[i] = a[i] * s.c[i] + a[H + i] * a[3 * H + i];
          h[i] = a[2 * H + i] * Math.tanh(c[i]);
        }
      }
      const { V, c: cc } = this.P;
      const o = new Float64Array(O);
      for (let i = 0; i < O; i++) {
        let q = cc[i];
        for (let j = 0; j < H; j++) q += V[i * H + j] * h[j];
        o[i] = q;
      }
      return { x, ph: s.h, pc: s.c, a, rh, h, c, o };
    }
    forward(xs, s0) {
      let s = s0 || this.zero();
      const run = [];
      for (const x of xs) {
        const q = this.step(x, s);
        run.push(q);
        s = q;
      }
      return run;
    }
    grads() {
      return Object.fromEntries(NAMES.map((k) => [k, new Float64Array(this.P[k].length)]));
    }
    /** Обратный проход во времени. dO[t] — ∂L/∂o_t или null; o.dhT — ∂L/∂h_T помимо выхода; o.into — куда прибавлять. */
    backward(run, dO, o = {}) {
      const { H, I, O, G, type } = this;
      const { W, V } = this.P;
      const g = o.into || this.grads();
      const dh = [];
      const dc = [];
      let nh = o.dhT ? Float64Array.from(o.dhT) : new Float64Array(H);
      let nc = new Float64Array(H);
      const d = new Float64Array(G * H);
      const push = (r0, r1, x, h) => {
        for (let r = r0; r < r1; r++) {
          const e = d[r];
          if (!e) continue;
          g.b[r] += e;
          if (typeof x === 'number') g.U[r * I + x] += e;
          else for (let j = 0; j < I; j++) g.U[r * I + j] += e * x[j];
          for (let j = 0; j < H; j++) g.W[r * H + j] += e * h[j];
        }
      };
      const back = (r0, r1, out) => {
        for (let r = r0; r < r1; r++) for (let j = 0; j < H; j++) out[j] += W[r * H + j] * d[r];
      };
      for (let t = run.length - 1; t >= 0; t--) {
        const q = run[t];
        const e = dO && dO[t];
        if (e) {
          for (let i = 0; i < O; i++) {
            g.c[i] += e[i];
            for (let j = 0; j < H; j++) {
              g.V[i * H + j] += e[i] * q.h[j];
              nh[j] += V[i * H + j] * e[i];
            }
          }
        }
        dh[t] = nh;
        const ph = new Float64Array(H);
        const pc = new Float64Array(H);
        const a = q.a;
        if (type === 'rnn' || type === 'relu') {
          for (let i = 0; i < H; i++) d[i] = nh[i] * (type === 'rnn' ? 1 - a[i] * a[i] : a[i] > 0 ? 1 : 0);
          push(0, H, q.x, q.ph);
          back(0, H, ph);
        } else if (type === 'gru') {
          for (let i = 0; i < H; i++) {
            const z = a[i];
            const m = a[2 * H + i];
            d[i] = nh[i] * (m - q.ph[i]) * z * (1 - z);
            d[2 * H + i] = nh[i] * z * (1 - m * m);
            ph[i] = nh[i] * (1 - z);
          }
          const vr = new Float64Array(H); // ∂L/∂(r ⊙ h)
          back(2 * H, 3 * H, vr);
          for (let i = 0; i < H; i++) {
            const r = a[H + i];
            d[H + i] = vr[i] * q.ph[i] * r * (1 - r);
            ph[i] += vr[i] * r;
          }
          push(0, 2 * H, q.x, q.ph);
          push(2 * H, 3 * H, q.x, q.rh);
          back(0, 2 * H, ph);
        } else {
          for (let i = 0; i < H; i++) {
            const [f, n, u, m] = [a[i], a[H + i], a[2 * H + i], a[3 * H + i]];
            const th = Math.tanh(q.c[i]);
            nc[i] += nh[i] * u * (1 - th * th);
            d[i] = nc[i] * q.pc[i] * f * (1 - f);
            d[H + i] = nc[i] * m * n * (1 - n);
            d[2 * H + i] = nh[i] * th * u * (1 - u);
            d[3 * H + i] = nc[i] * n * (1 - m * m);
            pc[i] = nc[i] * f;
          }
          push(0, 4 * H, q.x, q.ph);
          back(0, 4 * H, ph);
        }
        dc[t] = nc;
        nh = ph;
        nc = pc;
      }
      return { G: g, dh, dc, dh0: nh, dc0: nc };
    }
  }

  const totalNorm = (g) => Math.sqrt(NAMES.reduce((q, k) => q + norm(g[k]) ** 2, 0));
  function scaleGrads(g, k) {
    for (const q of NAMES) for (let i = 0; i < g[q].length; i++) g[q][i] *= k;
  }
  class Adam {
    constructor(net, lr) {
      Object.assign(this, { net, lr, t: 0, m: net.grads(), v: net.grads() });
    }
    /** Обрезает норму до clip (0 — не обрезать) и делает шаг; возвращает норму до обрезки. */
    step(g, clip) {
      const n = totalNorm(g);
      if (!Number.isFinite(n)) return n;
      if (clip > 0 && n > clip) scaleGrads(g, clip / n);
      this.t++;
      const a = (this.lr * Math.sqrt(1 - 0.999 ** this.t)) / (1 - 0.9 ** this.t);
      for (const k of NAMES) {
        const [p, q, m, v] = [this.net.P[k], g[k], this.m[k], this.v[k]];
        for (let i = 0; i < p.length; i++) {
          m[i] = 0.9 * m[i] + 0.1 * q[i];
          v[i] = 0.999 * v[i] + 0.001 * q[i] * q[i];
          p[i] -= (a * m[i]) / (Math.sqrt(v[i]) + 1e-8);
        }
      }
      return n;
    }
  }
  function softmax(o, temp = 1) {
    let mx = -Infinity;
    for (const v of o) mx = Math.max(mx, v);
    const p = Float64Array.from(o, (v) => Math.exp((v - mx) / temp));
    const s = p.reduce((a, v) => a + v, 0);
    return p.map((v) => v / s);
  }

  /* ------------------------------------------------------------------ обучение на тексте */
  const TEXT_MAX = 400;
  const VOCAB_MAX = 48;
  /** Готовит текст: пробелы — одиночные, длина и словарь ограничены. {text, vocab, ids, cut, err} */
  function prepText(raw) {
    let s = [...String(raw || '').replace(/\s+/g, ' ').trim()];
    const cut = s.length > TEXT_MAX;
    s = s.slice(0, TEXT_MAX);
    const vocab = [...new Set(s)].sort();
    const err = s.length < 12 ? 'short' : vocab.length > VOCAB_MAX ? 'vocab' : vocab.length < 2 ? 'same' : null;
    return { text: s.join(''), vocab, ids: s.map((q) => vocab.indexOf(q)), cut, err };
  }
  class TextLab {
    constructor(prep, { type = 'lstm', H = 32, k = 24, lr = 0.01, clip = 5, seed = 7, forget = 1 } = {}) {
      const V = prep.vocab.length;
      Object.assign(this, { prep, k: Math.min(k, prep.ids.length - 1), clip, it: 0, pos: 0, epoch: 0, hist: [], last: null, bad: false });
      this.net = new Net({ type, I: V, H, O: V, seed, forget });
      this.opt = new Adam(this.net, lr);
      this.state = this.net.zero();
      this.base = Math.log(V); // потери угадывания наугад
      this.smooth = null;
      this.rnd = mulberry32(seed + 1000);
    }
    /** Один шаг: кусок из k букв, прямой проход, усечённый BPTT, Adam. */
    step() {
      const { ids } = this.prep;
      if (this.bad) return null;
      if (this.pos + 1 >= ids.length) {
        this.pos = 0;
        this.epoch++;
        this.state = this.net.zero();
      }
      const xs = ids.slice(this.pos, Math.min(this.pos + this.k, ids.length - 1));
      const run = this.net.forward(xs, this.state);
      let L = 0;
      const dO = run.map((q, t) => {
        const p = softmax(q.o);
        const y = ids[this.pos + t + 1];
        L -= Math.log(Math.max(1e-300, p[y]));
        p[y] -= 1;
        return p.map((v) => v / xs.length);
      });
      L /= xs.length;
      const gn = this.opt.step(this.net.backward(run, dO).G, this.clip);
      if (!Number.isFinite(L) || !Number.isFinite(gn)) {
        this.bad = true;
        return null;
      }
      const end = run[run.length - 1];
      this.state = { h: end.h, c: end.c };
      this.pos += xs.length;
      this.it++;
      this.smooth = this.smooth == null ? L : 0.95 * this.smooth + 0.05 * L;
      this.last = { L, gn, clipped: this.clip > 0 && gn > this.clip };
      if (this.hist.length < 60 || this.it % 5 === 0) this.hist.push([this.it, this.smooth]);
      return this.last;
    }
    /** Прочитать текст целиком: по каждой букве — состояние, вероятности следующей, верная следующая. */
    read(ids = this.prep.ids) {
      return this.net.forward(ids).map((q, t) => ({ id: ids[t], h: q.h, c: q.c, p: softmax(q.o), next: ids[t + 1] }));
    }
    accuracy() {
      const r = this.read().slice(0, -1);
      return r.filter((q) => q.p.indexOf(Math.max(...q.p)) === q.next).length / r.length;
    }
    /** Дописать текст: n букв, выбор — по вероятностям с температурой (0 — самая вероятная). */
    sample(n, temp = 0.7, prime = '', seed = 1) {
      const { vocab } = this.prep;
      const rnd = mulberry32(seed);
      const ids = [...prime].map((q) => vocab.indexOf(q)).filter((q) => q >= 0);
      if (!ids.length) ids.push(this.prep.ids[0]);
      let s = this.net.forward(ids).pop();
      let out = ids.map((q) => vocab[q]).join('');
      for (let i = 0; i < n; i++) {
        const p = softmax(s.o, temp > 0 ? temp : 1);
        let id = p.indexOf(Math.max(...p));
        if (temp > 0) {
          let r = rnd();
          for (id = 0; id < p.length - 1 && (r -= p[id]) > 0; id++);
        }
        out += vocab[id];
        s = this.net.step(id, s);
      }
      return out;
    }
  }

  /* ------------------------------------------------------------------ путь градиента в прошлое */
  /**
   * Случайные ячейки (H нейронов, случайные входы, runs штук): по выходу последнего шага — ‖∂L/∂s_t‖, где s — память ячейки
   * (h у RNN и GRU, c у LSTM), делённая на норму на последнем шаге; среднее геометрическое по ячейкам. ratio[t], t = 0 … T−1.
   * g — норма градиента параметров (первая ячейка), gc — она же после обрезки, per — множитель за один шаг назад.
   */
  function gradFlow({ type = 'rnn', T = 30, H = 16, scale = 1, forget = 1, input = 0.3, seed = 3, clip = 0, runs = 5 }) {
    const lg = new Float64Array(T);
    let g = 0;
    for (let k = 0; k < runs; k++) {
      const rnd = mulberry32(seed + 17 + 31 * k);
      const net = new Net({ type, I: 2, H, O: 1, seed: seed + 31 * k, scale, forget });
      const xs = Array.from({ length: T }, () => [gauss(rnd) * input, gauss(rnd) * input]);
      const dO = Array(T).fill(null);
      dO[T - 1] = [1];
      const bw = net.backward(net.forward(xs), dO);
      const n = (type === 'lstm' ? bw.dc : bw.dh).map(norm);
      for (let t = 0; t < T; t++) lg[t] += Math.log(Math.max(1e-300, n[t]) / Math.max(1e-300, n[T - 1])) / runs;
      if (!k) g = totalNorm(bw.G);
    }
    const ratio = Array.from(lg, Math.exp);
    return { type, ratio, g, gc: clip > 0 && g > clip ? clip : g, per: T > 1 ? ratio[0] ** (1 / (T - 1)) : 1 };
  }

  /* ------------------------------------------------------------------ кто дольше помнит */
  const TASKS = ['first', 'major'];
  /** Пример: first — первый символ A или B, дальше шум из c, d, ответ — первый символ; major — каких символов больше. */
  function example(task, T, rnd) {
    if (task === 'first') {
      const y = rnd() < 0.5 ? 0 : 1;
      return { x: [y].concat(Array.from({ length: T - 1 }, () => (rnd() < 0.5 ? 2 : 3))), y };
    }
    // нечётная длина — ничьих нет
    const n = T % 2 ? T : T + 1;
    const x = Array.from({ length: n }, () => (rnd() < 0.5 ? 0 : 1));
    return { x, y: x.reduce((a, v) => a + v, 0) * 2 > n ? 1 : 0 };
  }
  class Race {
    constructor({ task = 'first', T = 20, H = 12, lr = 0.01, clip = 1, batch = 16, seed = 5, forget = 1, types = ['rnn', 'gru', 'lstm'] } = {}) {
      Object.assign(this, { task, T, clip, batch, it: 0 });
      this.rnd = mulberry32(seed);
      const tr = mulberry32(seed + 99);
      this.test = Array.from({ length: 100 }, () => example(task, T, tr));
      this.runs = types.map((type) => {
        const net = new Net({ type, I: 4, H, O: 1, seed, forget });
        return { type, net, opt: new Adam(net, lr), hist: [], done: null };
      });
      this.measure();
    }
    /** Одно обновление у каждой ячейки — на одной и той же пачке примеров. */
    step() {
      const B = Array.from({ length: this.batch }, () => example(this.task, this.T, this.rnd));
      for (const r of this.runs) {
        const g = r.net.grads();
        for (const e of B) {
          const run = r.net.forward(e.x);
          const dO = Array(run.length).fill(null);
          dO[run.length - 1] = [(sig(run[run.length - 1].o[0]) - e.y) / B.length];
          r.net.backward(run, dO, { into: g });
        }
        r.opt.step(g, this.clip);
      }
      this.it++;
    }
    measure() {
      for (const r of this.runs) {
        const ok = this.test.filter((e) => (r.net.forward(e.x).pop().o[0] > 0 ? 1 : 0) === e.y).length;
        const acc = ok / this.test.length;
        r.hist.push([this.it, acc]);
        r.acc = acc;
        // «научилась»: 95 % на трёх замерах подряд
        const tail = r.hist.slice(-3);
        if (r.done == null && tail.length === 3 && tail.every((q) => q[1] >= 0.95)) r.done = tail[0][0];
      }
    }
  }

  /* ------------------------------------------------------------------ своя последовательность */
  /**
   * Последовательность xs (T × nI) через ячейку s = {h0, U, W, b, act}: z, h по шагам и влияние каждого входа на
   * последнее состояние J[t] = ∂h_T/∂x_t (матрица nH × nI), infl[t] — её норма; K[t] — ‖∂h_T/∂h_t‖.
   */
  function rollout(s, xs) {
    if (s.gates) return gatedRollout(s, xs);
    const A = { tanh: [Math.tanh, (v, a) => 1 - a * a], sig: [sig, (v, a) => a * (1 - a)], relu: [(v) => Math.max(0, v), (v) => (v > 0 ? 1 : 0)] }[s.act];
    const nH = s.W.length;
    const nI = s.U[0].length;
    const h = [s.h0.slice()];
    const z = [null];
    xs.forEach((x) => {
      const p = h[h.length - 1];
      const q = s.b.map((b, i) => {
        let v = 0;
        for (let j = 0; j < nI; j++) v += s.U[i][j] * x[j];
        for (let j = 0; j < nH; j++) v += s.W[i][j] * p[j];
        return v + b;
      });
      z.push(q);
      h.push(q.map((v) => A[0](v)));
    });
    const T = xs.length;
    let M = Array.from({ length: nH }, (_, i) => Array.from({ length: nH }, (__, j) => (i === j ? 1 : 0))); // ∂h_T/∂h_t
    const fro = (m) => Math.sqrt(m.reduce((a, r) => a + r.reduce((q, v) => q + v * v, 0), 0));
    const J = [];
    const K = [];
    for (let t = T; t >= 1; t--) {
      K[t] = fro(M);
      const D = M.map((r) => r.map((v, k) => v * A[1](z[t][k], h[t][k])));
      const mul = (B, n) => D.map((r) => Array.from({ length: n }, (_, j) => r.reduce((a, v, k) => a + v * B[k][j], 0)));
      J[t] = mul(s.U, nI);
      M = mul(s.W, nH);
    }
    K[0] = fro(M);
    return { T, h, z, J, K, infl: J.map((m) => (m ? fro(m) : null)) };
  }

  /**
   * То же для ячейки с вентилями из задачи (LSTM: gates f, i, o, c; GRU: z, r, h): h, память c и доли вентилей по шагам.
   * Производные — прямым дифференцированием шага: ∂(h_t, c_t) по каждой входной координате, затем цепочка от последнего шага назад.
   */
  function gatedRollout(s, xs) {
    const lstm = !!s.gates.f;
    const nH = s.h0.length;
    const nI = s.gates[lstm ? 'c' : 'h'].U[0].length;
    const names = lstm ? ['f', 'i', 'o'] : ['z', 'r'];
    const nS = lstm ? 2 * nH : nH;
    const lin = (q, x, h, b) => q.b.map((v, i) => q.U[i].reduce((a, u, j) => a + u * x[j], 0) + q.W[i].reduce((a, w, j) => a + w * h[j], 0) + (b ? v : 0));
    const h = [s.h0.slice()];
    const c = lstm ? [(s.c0 || s.h0.map(() => 0)).slice()] : null;
    const g = Object.fromEntries(names.map((k) => [k, [null]]));
    const jac = [null]; // jac[t] = {S: ∂s_t/∂s_{t−1}, X: ∂s_t/∂x_t} столбцами
    xs.forEach((x) => {
      const p = h[h.length - 1];
      const pc = lstm ? c[c.length - 1] : null;
      const v = {};
      names.forEach((k) => { v[k] = lin(s.gates[k], x, p, true).map(sig); g[k].push(v[k]); });
      const m = lstm ? p : p.map((q, i) => v.r[i] * q);
      const k = lin(s.gates[lstm ? 'c' : 'h'], x, m, true).map(Math.tanh);
      const nc = lstm ? pc.map((q, i) => v.f[i] * q + v.i[i] * k[i]) : null;
      const nh = lstm ? nc.map((q, i) => v.o[i] * Math.tanh(q)) : p.map((q, i) => (1 - v.z[i]) * q + v.z[i] * k[i]);
      const dir = (dx, dh, dc) => {
        const d = {};
        names.forEach((q) => { d[q] = lin(s.gates[q], dx, dh, false).map((a, i) => a * v[q][i] * (1 - v[q][i])); });
        const dm = lstm ? dh : dh.map((a, i) => d.r[i] * p[i] + v.r[i] * a);
        const dk = lin(s.gates[lstm ? 'c' : 'h'], dx, dm, false).map((a, i) => a * (1 - k[i] * k[i]));
        if (!lstm) return dh.map((a, i) => d.z[i] * (k[i] - p[i]) + (1 - v.z[i]) * a + v.z[i] * dk[i]);
        const dn = dc.map((a, i) => d.f[i] * pc[i] + v.f[i] * a + d.i[i] * k[i] + v.i[i] * dk[i]);
        return dn.map((a, i) => d.o[i] * Math.tanh(nc[i]) + v.o[i] * (1 - Math.tanh(nc[i]) ** 2) * a).concat(dn);
      };
      const unit = (n, j) => Array.from({ length: n }, (_, i) => (i === j ? 1 : 0));
      const zI = Array(nI).fill(0);
      const zH = Array(nH).fill(0);
      jac.push({
        S: Array.from({ length: nS }, (_, j) => (j < nH ? dir(zI, unit(nH, j), zH) : dir(zI, zH, unit(nH, j - nH)))),
        X: Array.from({ length: nI }, (_, j) => dir(unit(nI, j), zH, zH)),
      });
      h.push(nh);
      if (lstm) c.push(nc);
    });
    const T = xs.length;
    const fro = (q) => Math.sqrt(q.reduce((a, r) => a + r.reduce((b, v) => b + v * v, 0), 0));
    let M = Array.from({ length: nH }, (_, i) => Array.from({ length: nS }, (__, j) => (i === j ? 1 : 0))); // ∂h_T/∂s_t
    const mul = (cols) => M.map((r) => cols.map((col) => r.reduce((a, v, i) => a + v * col[i], 0)));
    const J = [];
    const K = [];
    for (let t = T; t >= 1; t--) {
      K[t] = fro(M);
      J[t] = mul(jac[t].X);
      M = mul(jac[t].S);
    }
    K[0] = fro(M);
    return { T, h, c, g, J, K, infl: J.map((m) => (m ? fro(m) : null)) };
  }

  MC.rnnCells = { mulberry32, gauss, TYPES, GATES, NAMES, Net, Adam, softmax, totalNorm, prepText, TextLab, TEXT_MAX, VOCAB_MAX, gradFlow, TASKS, example, Race, rollout };
})(typeof window !== 'undefined' ? window : globalThis);
