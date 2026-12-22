/* =====================================================================================
 * Тренажёр «Трансформер» — матричный движок лаборатории (MC.miniTransformer). Работает и в браузере, и в Node.
 *
 * Net — маленький трансформер с предсказанием следующего символа: таблица E (и позиции P), L блоков
 *   A = X + MHA(RMS(X))·W^O,  Y = A + SiLU(RMS(A)W¹ + b¹)W² + b²,  выход O = RMS(Y)U + b.
 * Градиенты — вручную, матрицами (тест сверяет каждый параметр с разностной производной). Настройки cfg отключают части:
 *   pos: learned | none, res, ffn, causal, L, h; off — множество выключенных голов «слой.голова».
 * step(id, cache) — порождение с кэшем ключей и значений: те же числа, что у прохода целиком; mul — счётчик умножений.
 * TextLab — обучение на тексте (Adam, пачка кусков); Race — варианты сети на одних и тех же примерах;
 * attend — одно внимание на своих матрицах; scaleRun — роль √d_k; cost — умножения с кэшем и без.
 * Все случайные числа — Mulberry32.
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
  const gauss = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const F = (n) => new Float64Array(n);
  let muls = 0; // умножения матричных произведений — для сравнения с формулой cost

  // ---- матрицы по строкам: X (n×k), B (k×m)
  function mm(X, B, n, k, m) {
    const R = F(n * m);
    for (let i = 0; i < n; i++) for (let q = 0; q < k; q++) {
      const v = X[i * k + q];
      if (v) for (let j = 0, a = i * m, b = q * m; j < m; j++) R[a + j] += v * B[b + j];
    }
    muls += n * k * m;
    return R;
  }
  /** G += Xᵀ D: X (n×k), D (n×m). */
  function addTD(G, X, D, n, k, m) {
    for (let i = 0; i < n; i++) for (let q = 0; q < k; q++) {
      const v = X[i * k + q];
      if (v) for (let j = 0, a = q * m, b = i * m; j < m; j++) G[a + j] += v * D[b + j];
    }
  }
  /** D Bᵀ: D (n×m), B (k×m). */
  function mBt(D, B, n, k, m) {
    const R = F(n * k);
    for (let i = 0; i < n; i++) for (let q = 0; q < k; q++) {
      let s = 0;
      for (let j = 0, a = i * m, b = q * m; j < m; j++) s += D[a + j] * B[b + j];
      R[i * k + q] = s;
    }
    return R;
  }
  function softmax(v, temp = 1) {
    let mx = -Infinity;
    for (const x of v) mx = Math.max(mx, x);
    let s = 0;
    const p = Array.from(v, (x) => { const e = Math.exp((x - mx) / temp); s += e; return e; });
    return p.map((x) => x / s);
  }
  const EPS = 1e-6;
  function rms(X, n, d) {
    const Y = F(n * d);
    const r = F(n);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = 0; j < d; j++) s += X[i * d + j] ** 2;
      r[i] = Math.sqrt(s / d + EPS);
      for (let j = 0; j < d; j++) Y[i * d + j] = X[i * d + j] / r[i];
    }
    return { Y, r };
  }
  function rmsBack(q, D, n, d) {
    const G = F(n * d);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = 0; j < d; j++) s += q.Y[i * d + j] * D[i * d + j];
      for (let j = 0; j < d; j++) G[i * d + j] = (D[i * d + j] - (q.Y[i * d + j] * s) / d) / q.r[i];
    }
    return G;
  }
  const add = (A, B) => { const R = F(A.length); for (let i = 0; i < R.length; i++) R[i] = A[i] + B[i]; return R; };

  class Net {
    constructor(cfg) {
      const c = Object.assign({ V: 8, d: 16, h: 2, L: 1, ff: 0, ctx: 16, pos: 'learned', res: true, ffn: true, causal: true, seed: 1 }, cfg);
      c.ff = c.ff || 2 * c.d;
      this.c = c;
      const r = mulberry32(c.seed);
      const M = (n, s) => { const a = F(n); for (let i = 0; i < n; i++) a[i] = gauss(r) * s; return a; };
      const p = (this.p = {});
      const s = 1 / Math.sqrt(c.d);
      p.E = M(c.V * c.d, 0.5);
      if (c.pos === 'learned') p.P = M(c.ctx * c.d, 0.5);
      for (let l = 0; l < c.L; l++) {
        ['Q', 'K', 'V'].forEach((q) => { p[q + l] = M(c.d * c.d, s); });
        p['O' + l] = M(c.d * c.d, s / Math.sqrt(c.L));
        if (c.ffn) { p['A' + l] = M(c.d * c.ff, s); p['a' + l] = F(c.ff); p['B' + l] = M(c.ff * c.d, 1 / Math.sqrt(c.ff * c.L)); p['b' + l] = F(c.d); }
      }
      p.U = M(c.d * c.V, 0.1 * s); // малый выход: сначала все символы почти равновероятны
      p.u = F(c.V);
      this.size = Object.values(p).reduce((q, a) => q + a.length, 0);
    }
    zeros() { return Object.fromEntries(Object.entries(this.p).map(([k, a]) => [k, F(a.length)])); }
    /** Проход целиком: ids → {O (T×V), layers: [{al: [головы][T×T]}]…}. off — выключенные головы. */
    forward(ids, off) {
      const { c, p } = this;
      const { d, h } = c;
      const dk = d / h;
      const T = ids.length;
      let X = F(T * d);
      for (let t = 0; t < T; t++) for (let j = 0; j < d; j++) X[t * d + j] = p.E[ids[t] * d + j] + (p.P ? p.P[t * d + j] : 0);
      const layers = [];
      for (let l = 0; l < c.L; l++) {
        const n1 = rms(X, T, d);
        const Q = mm(n1.Y, p['Q' + l], T, d, d);
        const K = mm(n1.Y, p['K' + l], T, d, d);
        const V = mm(n1.Y, p['V' + l], T, d, d);
        const H = F(T * d);
        const al = [];
        for (let e = 0; e < h; e++) {
          const a = F(T * T);
          al.push(a);
          const dead = off && off.has(l + '.' + e);
          for (let i = 0; i < T; i++) {
            const m = c.causal ? i + 1 : T;
            let mx = -Infinity;
            for (let j = 0; j < m; j++) {
              let s = 0;
              for (let k = e * dk; k < (e + 1) * dk; k++) s += Q[i * d + k] * K[j * d + k];
              a[i * T + j] = s / Math.sqrt(dk);
              mx = Math.max(mx, a[i * T + j]);
            }
            let s = 0;
            for (let j = 0; j < m; j++) s += a[i * T + j] = Math.exp(a[i * T + j] - mx);
            for (let j = 0; j < m; j++) {
              const w = (a[i * T + j] /= s);
              if (!dead) for (let k = e * dk; k < (e + 1) * dk; k++) H[i * d + k] += w * V[j * d + k];
            }
            muls += 2 * m * dk;
          }
        }
        const Mo = mm(H, p['O' + l], T, d, d);
        const A1 = c.res ? add(X, Mo) : Mo;
        const q = { X, n1, Q, K, V, H, al, A1, off };
        let Y = A1;
        if (c.ffn) {
          const n2 = rms(A1, T, d);
          const Z = mm(n2.Y, p['A' + l], T, d, c.ff);
          const S = F(Z.length);
          const act = F(Z.length);
          for (let i = 0; i < T; i++) for (let j = 0; j < c.ff; j++) {
            const z = Z[i * c.ff + j] + p['a' + l][j];
            const g = 1 / (1 + Math.exp(-z));
            act[i * c.ff + j] = z * g;
            S[i * c.ff + j] = g + z * g * (1 - g);
          }
          const W = mm(act, p['B' + l], T, c.ff, d);
          for (let i = 0; i < T; i++) for (let j = 0; j < d; j++) W[i * d + j] += p['b' + l][j];
          Object.assign(q, { n2, act, S });
          Y = c.res ? add(A1, W) : W;
        }
        layers.push(q);
        X = Y;
      }
      const nf = rms(X, T, d);
      const O = mm(nf.Y, p.U, T, d, c.V);
      for (let i = 0; i < T; i++) for (let j = 0; j < c.V; j++) O[i * c.V + j] += p.u[j];
      return { ids, T, layers, nf, O };
    }
    /** dO (T×V) → G += градиенты всех параметров. */
    backward(run, dO, G) {
      const { c, p } = this;
      const { d, h } = c;
      const dk = d / h;
      const { T, ids } = run;
      addTD(G.U, run.nf.Y, dO, T, d, c.V);
      for (let i = 0; i < T; i++) for (let j = 0; j < c.V; j++) G.u[j] += dO[i * c.V + j];
      let D = rmsBack(run.nf, mBt(dO, p.U, T, d, c.V), T, d);
      for (let l = c.L - 1; l >= 0; l--) {
        const q = run.layers[l];
        if (c.ffn) {
          addTD(G['B' + l], q.act, D, T, c.ff, d);
          for (let i = 0; i < T; i++) for (let j = 0; j < d; j++) G['b' + l][j] += D[i * d + j];
          const Z = mBt(D, p['B' + l], T, c.ff, d);
          for (let i = 0; i < Z.length; i++) Z[i] *= q.S[i];
          addTD(G['A' + l], q.n2.Y, Z, T, d, c.ff);
          for (let i = 0; i < T; i++) for (let j = 0; j < c.ff; j++) G['a' + l][j] += Z[i * c.ff + j];
          const back = rmsBack(q.n2, mBt(Z, p['A' + l], T, d, c.ff), T, d);
          D = c.res ? add(D, back) : back;
        }
        addTD(G['O' + l], q.H, D, T, d, d);
        const dH = mBt(D, p['O' + l], T, d, d);
        const dQ = F(T * d);
        const dK = F(T * d);
        const dV = F(T * d);
        const sc = 1 / Math.sqrt(dk);
        for (let e = 0; e < h; e++) {
          if (q.off && q.off.has(l + '.' + e)) continue;
          const a = q.al[e];
          const g = F(T);
          for (let i = 0; i < T; i++) {
            const m = c.causal ? i + 1 : T;
            let mean = 0;
            for (let j = 0; j < m; j++) {
              let s = 0;
              for (let k = e * dk; k < (e + 1) * dk; k++) {
                s += dH[i * d + k] * q.V[j * d + k];
                dV[j * d + k] += a[i * T + j] * dH[i * d + k];
              }
              g[j] = s;
              mean += a[i * T + j] * s;
            }
            for (let j = 0; j < m; j++) {
              const w = a[i * T + j] * (g[j] - mean) * sc;
              for (let k = e * dk; k < (e + 1) * dk; k++) {
                dQ[i * d + k] += w * q.K[j * d + k];
                dK[j * d + k] += w * q.Q[i * d + k];
              }
            }
          }
        }
        let dX = F(T * d);
        [['Q', dQ], ['K', dK], ['V', dV]].forEach(([s, dq]) => {
          addTD(G[s + l], q.n1.Y, dq, T, d, d);
          dX = add(dX, mBt(dq, p[s + l], T, d, d));
        });
        const back = rmsBack(q.n1, dX, T, d);
        D = c.res ? add(D, back) : back;
      }
      for (let t = 0; t < T; t++) for (let j = 0; j < d; j++) {
        G.E[ids[t] * d + j] += D[t * d + j];
        if (G.P) G.P[t * d + j] += D[t * d + j];
      }
      return G;
    }
    /** Один новый символ с кэшем ключей и значений: cache = {t, K: [слой], V: [слой]}. Возвращает строку O. */
    step(id, cache) {
      const { c, p } = this;
      const { d, h } = c;
      const dk = d / h;
      const t = cache.t || 0;
      cache.K = cache.K || Array.from({ length: c.L }, () => []);
      cache.V = cache.V || Array.from({ length: c.L }, () => []);
      let x = F(d);
      for (let j = 0; j < d; j++) x[j] = p.E[id * d + j] + (p.P ? p.P[t * d + j] : 0);
      for (let l = 0; l < c.L; l++) {
        const n = rms(x, 1, d).Y;
        const q = mm(n, p['Q' + l], 1, d, d);
        cache.K[l].push(mm(n, p['K' + l], 1, d, d));
        cache.V[l].push(mm(n, p['V' + l], 1, d, d));
        const H = F(d);
        for (let e = 0; e < h; e++) {
          const s = cache.K[l].map((k) => { let v = 0; for (let j = e * dk; j < (e + 1) * dk; j++) v += q[j] * k[j]; return v / Math.sqrt(dk); });
          softmax(s).forEach((w, i) => { for (let j = e * dk; j < (e + 1) * dk; j++) H[j] += w * cache.V[l][i][j]; });
          muls += 2 * (t + 1) * dk;
        }
        const M = mm(H, p['O' + l], 1, d, d);
        x = c.res ? add(x, M) : M;
        if (c.ffn) {
          const z = mm(rms(x, 1, d).Y, p['A' + l], 1, d, c.ff).map((v, j) => { const q2 = v + p['a' + l][j]; return q2 / (1 + Math.exp(-q2)); });
          const W = mm(z, p['B' + l], 1, c.ff, d).map((v, j) => v + p['b' + l][j]);
          x = c.res ? add(x, W) : W;
        }
      }
      cache.t = t + 1;
      return mm(rms(x, 1, d).Y, p.U, 1, d, c.V).map((v, j) => v + p.u[j]);
    }
  }

  /** Перекрёстная энтропия по строкам: ys[t] — верный символ или null. scale — на что делится сумма. */
  function ceGrad(run, V, ys, scale) {
    const dO = F(run.T * V);
    let L = 0;
    ys.forEach((y, t) => {
      if (y == null) return;
      const q = softmax(run.O.subarray(t * V, (t + 1) * V));
      L -= Math.log(Math.max(1e-300, q[y]));
      q.forEach((v, j) => { dO[t * V + j] = (v - (j === y ? 1 : 0)) / scale; });
    });
    return { L, dO };
  }
  class Adam {
    constructor(net, lr) { Object.assign(this, { net, lr, t: 0, m: net.zeros(), v: net.zeros() }); }
    step(G, clip) {
      let s = 0;
      for (const a of Object.values(G)) for (const v of a) s += v * v;
      const gn = Math.sqrt(s);
      const k = clip > 0 && gn > clip ? clip / gn : 1;
      this.t++;
      const c1 = 1 - 0.9 ** this.t;
      const c2 = 1 - 0.99 ** this.t;
      for (const q in G) {
        const [g, m, v, p] = [G[q], this.m[q], this.v[q], this.net.p[q]];
        for (let i = 0; i < g.length; i++) {
          const x = g[i] * k;
          m[i] = 0.9 * m[i] + 0.1 * x;
          v[i] = 0.99 * v[i] + 0.01 * x * x;
          p[i] -= (this.lr * m[i]) / c1 / (Math.sqrt(v[i] / c2) + 1e-8);
        }
      }
      return gn;
    }
  }

  // ---- обучение на тексте
  const TEXT_MAX = 400;
  const VOCAB_MAX = 48;
  function prepText(raw) {
    let s = [...String(raw || '').replace(/\s+/g, ' ').trim()];
    const cut = s.length > TEXT_MAX;
    s = s.slice(0, TEXT_MAX);
    const vocab = [...new Set(s)].sort();
    const err = s.length < 12 ? 'short' : vocab.length > VOCAB_MAX ? 'vocab' : vocab.length < 2 ? 'same' : null;
    return { text: s.join(''), vocab, ids: s.map((q) => vocab.indexOf(q)), cut, err };
  }
  class TextLab {
    constructor(prep, { d = 32, h = 2, L = 2, ctx = 24, pos = 'learned', lr = 0.005, batch = 4, clip = 1, seed = 7 } = {}) {
      const V = prep.vocab.length;
      Object.assign(this, { prep, k: Math.min(ctx, prep.ids.length - 1), batch, clip, it: 0, hist: [], last: null, bad: false, smooth: null, base: Math.log(V) });
      this.net = new Net({ V, d, h, L, ctx: this.k, pos, seed });
      this.opt = new Adam(this.net, lr);
      this.rnd = mulberry32(seed + 1000);
    }
    step() {
      if (this.bad) return null;
      const { ids } = this.prep;
      const G = this.net.zeros();
      const n = this.k * this.batch;
      let L = 0;
      for (let b = 0; b < this.batch; b++) {
        const s = Math.floor(this.rnd() * (ids.length - this.k));
        const run = this.net.forward(ids.slice(s, s + this.k));
        const q = ceGrad(run, this.net.c.V, ids.slice(s + 1, s + this.k + 1), n);
        L += q.L / n;
        this.net.backward(run, q.dO, G);
      }
      const gn = this.opt.step(G, this.clip);
      if (!Number.isFinite(L) || !Number.isFinite(gn)) { this.bad = true; return null; }
      this.it++;
      this.smooth = this.smooth == null ? L : 0.95 * this.smooth + 0.05 * L;
      this.last = { L, gn };
      if (this.hist.length < 60 || this.it % 5 === 0) this.hist.push([this.it, this.smooth]);
      return this.last;
    }
    /** Кусок текста с места s: внимание всех голов и вероятности следующего символа. */
    read(s = 0, off) {
      const { ids } = this.prep;
      const x = ids.slice(s, s + this.k);
      const run = this.net.forward(x, off);
      const V = this.net.c.V;
      return { s, ids: x, T: x.length, al: run.layers.map((q) => q.al), p: x.map((_, t) => softmax(run.O.subarray(t * V, (t + 1) * V))), next: x.map((_, t) => ids[s + t + 1]) };
    }
    /** Потери и доля угаданных символов на всём тексте (куски подряд). */
    evalAll(off) {
      const { ids } = this.prep;
      let L = 0;
      let ok = 0;
      let n = 0;
      for (let s = 0; s + 1 < ids.length; s += this.k) {
        const r = this.read(s, off);
        r.p.forEach((p, t) => {
          const y = r.next[t];
          if (y == null) return;
          L -= Math.log(Math.max(1e-300, p[y]));
          ok += p.indexOf(Math.max(...p)) === y ? 1 : 0;
          n++;
        });
      }
      return { L: L / n, acc: ok / n };
    }
    /** Дописать текст: пока помещается — с кэшем, дальше окно сдвигается и считается заново. */
    sample(n, temp = 0.7, prime = '', seed = 1) {
      const { vocab, ids: all } = this.prep;
      const rnd = mulberry32(seed);
      const ids = [...prime].map((q) => vocab.indexOf(q)).filter((q) => q >= 0).slice(0, this.k);
      if (!ids.length) ids.push(all[0]);
      const cache = {};
      let o;
      ids.forEach((q) => { o = this.net.step(q, cache); });
      for (let i = 0; i < n; i++) {
        const p = softmax(o, temp > 0 ? temp : 1);
        let id = p.indexOf(Math.max(...p));
        if (temp > 0) {
          let r = rnd();
          for (id = 0; id < p.length - 1 && (r -= p[id]) > 0; id++);
        }
        ids.push(id);
        if (cache.t < this.k) o = this.net.step(id, cache);
        else {
          const run = this.net.forward(ids.slice(-this.k));
          o = run.O.subarray((run.T - 1) * this.net.c.V);
        }
      }
      return ids.map((q) => vocab[q]).join('');
    }
    /** Чем занята каждая голова: средний вес на себя, на предыдущий символ, на символ после прошлого такого же; потери без неё. */
    heads(base) {
      const { L, h } = this.net.c;
      const n = this.prep.ids.length;
      const st = [];
      for (let l = 0; l < L; l++) for (let e = 0; e < h; e++) {
        const q = { l, e, self: 0, prev: 0, ind: 0, max: 0 };
        let [m, mi, mp] = [0, 0, 0];
        for (let s = 0; s + 1 < n; s += this.k) {
          const r = this.read(s);
          const a = r.al[l][e];
          for (let i = 1; i < r.T; i++) {
            m++;
            q.self += a[i * r.T + i];
            mp++;
            q.prev += a[i * r.T + i - 1];
            const j = r.ids.lastIndexOf(r.ids[i], i - 1);
            if (j >= 0 && j + 1 < i) { mi++; q.ind += a[i * r.T + j + 1]; }
            q.max += Math.max(...a.subarray(i * r.T, i * r.T + i + 1));
          }
        }
        q.self /= m; q.prev /= mp; q.max /= m; q.ind = mi ? q.ind / mi : 0;
        q.dL = this.evalAll(new Set([l + '.' + e])).L - base;
        st.push(q);
      }
      return st;
    }
  }

  // ---- «Что будет, если убрать»: варианты сети на одних примерах
  const SYM = 4; // разных символов в задачах
  const TASKS = {
    // первый символ строки
    first: (T, r) => { const x = Array.from({ length: T }, () => Math.floor(r() * SYM)); return { x, y: x[0] }; },
    // какого символа больше: один встречается чаще всех
    major: (T, r) => {
      for (;;) {
        const x = Array.from({ length: T }, () => Math.floor(r() * SYM));
        const n = Array.from({ length: SYM }, (_, s) => x.filter((v) => v === s).length);
        const m = Math.max(...n);
        if (n.filter((v) => v === m).length === 1) return { x, y: n.indexOf(m) };
      }
    },
    // последний символ уже встречался один раз: что стояло сразу после него
    after: (T, r) => {
      const key = Math.floor(r() * SYM);
      const rest = () => { const v = Math.floor(r() * (SYM - 1)); return v >= key ? v + 1 : v; };
      const x = Array.from({ length: T }, rest);
      const j = Math.floor(r() * (T - 2));
      x[j] = key;
      x[T - 1] = key;
      return { x, y: x[j + 1] };
    },
  };
  const VARS = { full: {}, nopos: { pos: 'none' }, one: { L: 1 }, nores: { res: false } };
  const TEST_N = 200;
  class Race {
    constructor({ task = 'first', T = 8, seed = 5, d = 16, h = 2, lr = 0.005, batch = 16 } = {}) {
      Object.assign(this, { task, T, batch, it: 0 });
      this.rnd = mulberry32(seed);
      const t = mulberry32(seed + 99);
      this.test = Array.from({ length: TEST_N }, () => TASKS[task](T, t));
      this.runs = Object.entries(VARS).map(([id, v]) => {
        const net = new Net(Object.assign({ V: SYM, d, h, L: 2, ctx: T, causal: false, seed: 3 }, v));
        return { id, net, opt: new Adam(net, lr), hist: [], acc: 0, done: null };
      });
      this.measure();
    }
    step() {
      const xs = Array.from({ length: this.batch }, () => TASKS[this.task](this.T, this.rnd));
      this.it++;
      this.runs.forEach((r) => {
        const G = r.net.zeros();
        xs.forEach((q) => {
          const run = r.net.forward(q.x);
          r.net.backward(run, ceGrad(run, SYM, q.x.map((_, t) => (t === this.T - 1 ? q.y : null)), this.batch).dO, G);
        });
        r.opt.step(G, 1);
      });
    }
    /** Доля верных на отложенных примерах; «научилась» — 95 % на трёх замерах подряд. */
    measure() {
      this.runs.forEach((r) => {
        let ok = 0;
        this.test.forEach((q) => {
          const run = r.net.forward(q.x);
          const o = Array.from(run.O.subarray((this.T - 1) * SYM));
          ok += o.indexOf(Math.max(...o)) === q.y ? 1 : 0;
        });
        r.acc = ok / this.test.length;
        r.hist.push([this.it, r.acc]);
        const h3 = r.hist.slice(-3);
        if (r.done == null && h3.length === 3 && h3.every((q) => q[1] >= 0.95)) r.done = h3[0][0];
      });
    }
  }

  /** Одно внимание на своих матрицах (массивы строк): α и H. Строка — токен. */
  function attend({ x, pos, Q, K, V, mask = 'none', scale = true }) {
    const mul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
    const X = x.map((r, t) => r.map((v, j) => v + (pos ? pos[t][j] : 0)));
    const [q, k, v] = [mul(X, Q), mul(X, K), mul(X, V)];
    const dk = Q[0].length;
    const al = q.map((r, i) => {
      const m = mask === 'causal' ? i + 1 : X.length;
      const s = softmax(k.slice(0, m).map((u) => u.reduce((a, w, j) => a + w * r[j], 0) / (scale ? Math.sqrt(dk) : 1)));
      return X.map((_, j) => (j < m ? s[j] : 0));
    });
    return { X, q, k, v, al, H: al.map((a) => v[0].map((_, j) => a.reduce((s, w, t) => s + w * v[t][j], 0))) };
  }

  /** Роль √d_k: запросы и ключи — случайные числа с дисперсией 1; средний наибольший вес и Σα(1 − α) у n ключей. */
  function scaleRun({ n = 8, reps = 200, seed = 1, dks = [1, 2, 4, 8, 16, 32, 64, 128, 256] } = {}) {
    const r = mulberry32(seed);
    return dks.map((dk) => {
      const o = { dk, std: 0, raw: { max: 0, g: 0 }, sc: { max: 0, g: 0 } };
      let sq = 0;
      for (let i = 0; i < reps; i++) {
        const q = Array.from({ length: dk }, () => gauss(r));
        const s = Array.from({ length: n }, () => q.reduce((a, v) => a + v * gauss(r), 0));
        s.forEach((v) => { sq += v * v; });
        [['raw', 1], ['sc', Math.sqrt(dk)]].forEach(([k, z]) => {
          const p = softmax(s.map((v) => v / z));
          o[k].max += Math.max(...p) / reps;
          o[k].g += p.reduce((a, v) => a + v * (1 - v), 0) / reps;
        });
      }
      o.std = Math.sqrt(sq / (reps * n));
      return o;
    });
  }

  /** Умножения в матричных произведениях блоков (без выхода): шаг порождения t с кэшем и без него; FFN шириной ff. */
  function cost({ T, d, L, ff = 4 * d }) {
    const one = 4 * d * d + 2 * d * ff; // Q, K, V, W^O и FFN на один токен
    const cached = Array.from({ length: T }, (_, i) => L * (one + 2 * (i + 1) * d));
    const full = Array.from({ length: T }, (_, i) => { const t = i + 1; return L * (t * one + t * (t + 1) * d); });
    const sum = (a) => a.reduce((s, v) => s + v, 0);
    return { cached, full, sumC: sum(cached), sumF: sum(full), kv: 2 * L * T * d, att: T * (T + 1) * d * L, rest: T * one * L, cross: one / d - 1 };
  }

  MC.miniTransformer = { mulberry32, gauss, softmax, Net, Adam, ceGrad, prepText, TextLab, TEXT_MAX, VOCAB_MAX, SYM, TASKS, VARS, TEST_N, Race, attend, scaleRun, cost, countMul: (fn) => { const a = muls; fn(); return muls - a; } };
})(typeof window !== 'undefined' ? window : globalThis);
