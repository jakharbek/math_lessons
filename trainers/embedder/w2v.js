/* =====================================================================================
 * Тренажёр «Embedder»: движок лаборатории (MC.w2v) — word2vec skip-gram с отрицательными примерами на небольшом тексте.
 * Работает и в Node. Все случайные числа — Mulberry32: тот же seed даёт те же векторы.
 *
 *   corpus(lang, n, seed) → текст из простых предложений; GROUPS(lang), PAIRS(lang) — группы слов и пары для аналогий;
 *   words(text) → слова в нижнем регистре; sents(text) → предложения списками слов;
 *   make(sents, {d, m, K, lr, min, seed, epochs}) → модель: step(мс) обучает, пока есть время, и возвращает true, когда готово;
 *     model.vocab, model.at, model.cnt, model.v(w), model.u(w), model.loss — средние потери по проходам;
 *   near(model, vec, {skip, by, k}) — ближайшие слова: by = 'cos' | 'dot'; analogy(model, a, b, c) — a − b + c без трёх исходных;
 *   purity(model, groups), analogies(model, pairs) — качество; pca(rows) — две главные оси;
 *   tfidf(docs, query), meanVec(model, words) — два способа поиска; sinPos(m, d, base) — вектор позиции.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const ix = (l) => Math.max(0, ['ru', 'en', 'uz'].indexOf(l));
  const w = (s) => s.split(' ');
  function rng(seed) {
    let a = seed >>> 0;
    return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* ------------------------------------ учебный текст ------------------------------------ */
  /** Люди: [он, она, слова рядом]; страны: [страна, столица, слова рядом]; группы: [слова, продолжения]. */
  const DATA = [
    {
      he: (x, c) => 'он ' + x + ' у него ' + c, she: (x, c) => 'она ' + x + ' у неё ' + c,
      people: [['король', 'королева', w('корона дворец трон')], ['брат', 'сестра', w('семья родители детство')], ['дед', 'бабушка', w('внуки пенсия огород')], ['актёр', 'актриса', w('роль сцена театр')], ['учитель', 'учительница', w('класс урок школа')]],
      cap: (x, c) => x + ' это столица там ' + c, land: (x, c) => x + ' это страна там ' + c,
      places: [['франция', 'париж', w('сена багет лувр')], ['италия', 'рим', w('тибр пицца колизей')], ['япония', 'токио', w('суши сакура кимоно')], ['узбекистан', 'ташкент', w('плов хлопок чинара')]],
      groups: [[w('кот пёс конь волк'), ['спит во дворе', 'бежит по траве', 'любит есть мясо', 'боится грозы']], [w('чай кофе сок молоко'), ['пьют утром из чашки', 'налили в стакан', 'подают горячим', 'стоит на столе']], [w('поезд автобус трамвай самолёт'), ['везёт пассажиров в город', 'прибыл по расписанию', 'опоздал на час', 'ждёт пассажиров']]],
    },
    {
      he: (x, c) => x + ': he loves his ' + c, she: (x, c) => x + ': she loves her ' + c,
      people: [['king', 'queen', w('crown palace throne')], ['brother', 'sister', w('family childhood home')], ['grandfather', 'grandmother', w('grandchild pension garden')], ['actor', 'actress', w('role stage theatre')], ['waiter', 'waitress', w('menu tray restaurant')]],
      cap: (x, c) => x + ' is a capital with ' + c, land: (x, c) => x + ' is a country with ' + c,
      places: [['france', 'paris', w('seine baguette louvre')], ['italy', 'rome', w('tiber pizza colosseum')], ['japan', 'tokyo', w('sushi sakura kimono')], ['uzbekistan', 'tashkent', w('pilaf cotton plane-trees')]],
      groups: [[w('cat dog horse wolf'), ['sleeps in the yard', 'runs on the grass', 'likes to eat meat', 'fears the storm']], [w('tea coffee juice milk'), ['was poured into a cup', 'is served hot', 'is drunk in the morning', 'stands on the table']], [w('train bus tram plane'), ['carries passengers to the city', 'arrived on schedule', 'was late by an hour', 'waits for passengers']]],
    },
    {
      he: (x, c) => x + ' erkak kishi unda ' + c + ' bor', she: (x, c) => x + ' ayol kishi unda ' + c + ' bor',
      people: [['qirol', 'qirolicha', w('toj saroy taxt')], ['aka', 'opa', w('oila bolalik uka')], ['bobo', 'buvi', w('nevara pensiya tomorqa')], ['aktyor', 'aktrisa', w('rol sahna teatr')], ['muallim', 'muallima', w('sinf dars maktab')]],
      cap: (x, c) => x + ' poytaxt u yerda ' + c + ' bor', land: (x, c) => x + ' mamlakat u yerda ' + c + ' bor',
      places: [['fransiya', 'parij', w('sena baget luvr')], ['italiya', 'rim', w('tibr pitsa kolizey')], ['yaponiya', 'tokio', w('sushi sakura kimono')], ['o‘zbekiston', 'toshkent', w('palov paxta chinor')]],
      groups: [[w('mushuk it ot bo‘ri'), ['hovlida uxlaydi', 'maysada chopadi', 'go‘shtni yaxshi ko‘radi', 'momaqaldiroqdan qo‘rqadi']], [w('choy qahva sharbat sut'), ['ertalab piyolada ichiladi', 'stakanga quyildi', 'issiq holda beriladi', 'stol ustida turibdi']], [w('poyezd avtobus tramvay samolyot'), ['shaharga yo‘lovchilarni olib boradi', 'jadval bo‘yicha keldi', 'bir soat kechikdi', 'yo‘lovchilarni kutmoqda']]],
    },
  ];
  function corpus(lang, n = 900, seed = 7) {
    const D = DATA[ix(lang)];
    const r = rng(seed);
    const pick = (a) => a[Math.floor(r() * a.length)];
    const out = [];
    for (let i = 0; i < n; i++) {
      const z = r();
      if (z < 0.45) { const q = pick(D.people); out.push(r() < 0.5 ? D.he(q[0], pick(q[2])) : D.she(q[1], pick(q[2]))); } else if (z < 0.75) { const q = pick(D.places); out.push(r() < 0.5 ? D.land(q[0], pick(q[2])) : D.cap(q[1], pick(q[2]))); } else { const g = pick(D.groups); out.push(pick(g[0]) + ' ' + pick(g[1])); }
    }
    return out.join('. ') + '.';
  }
  const PAIRS = (lang) => { const D = DATA[ix(lang)]; return [D.people.map((q) => [q[0], q[1]]), D.places.map((q) => [q[0], q[1]])]; };
  const GROUPS = (lang) => { const D = DATA[ix(lang)]; return [D.people.map((q) => q[0]), D.people.map((q) => q[1]), D.places.map((q) => q[0]), D.places.map((q) => q[1])].concat(D.groups.map((g) => g[0])); };

  const words = (s) => String(s).normalize('NFC').toLowerCase().replace(/[ʻʼ']/g, '’').replace(/([og])’/g, '$1‘').match(/[\p{L}\p{M}\p{N}‘’]+(?:-[\p{L}\p{M}\p{N}‘’]+)*/gu) || [];
  const sents = (s) => String(s).split(/[.!?…;\n]+/).map(words).filter((x) => x.length);

  /* ------------------------------------ обучение ------------------------------------ */
  function make(list, o = {}) {
    const { d = 16, m = 3, K = 5, lr = 0.08, min = 1, seed = 1, epochs = 30 } = o;
    const cnt = new Map();
    list.forEach((s) => s.forEach((x) => cnt.set(x, (cnt.get(x) || 0) + 1)));
    const vocab = [...cnt].filter((q) => q[1] >= min).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map((q) => q[0]);
    const at = new Map(vocab.map((x, i) => [x, i]));
    const N = vocab.length;
    const data = list.map((s) => s.map((x) => at.get(x)).filter((x) => x !== undefined)).filter((s) => s.length > 1);
    const r = rng(seed);
    const V = Float64Array.from({ length: N * d }, () => (r() - 0.5) / d);
    const U = new Float64Array(N * d);
    // шум: доли n^{3/4}, выбор — по накопленной сумме
    const cum = [];
    vocab.reduce((a, x) => { const z = a + cnt.get(x) ** 0.75; cum.push(z); return z; }, 0);
    const noise = () => { const z = r() * cum[N - 1]; let [a, b] = [0, N - 1]; while (a < b) { const c = (a + b) >> 1; if (cum[c] > z) b = c; else a = c + 1; } return a; };
    const tokens = data.reduce((a, s) => a + s.length, 0);
    const total = Math.max(1, tokens * epochs);
    const M = { vocab, at, cnt, d, m, K, N, V, U, tokens, epochs, loss: [], pairs: 0, done: false, ok: N >= 4 && tokens >= 12 };
    const g = new Float64Array(d);
    let [ep, si, seen, sum, cntL] = [0, 0, 0, 0, 0];
    const order = data.map((_, i) => i);
    const shuffle = () => { for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } };
    shuffle();
    function sentence(s) {
      for (let i = 0; i < s.length; i++) {
        const a = lr * Math.max(0.05, 1 - seen / total);
        seen++;
        const win = 1 + Math.floor(r() * m); // как в word2vec: ближние соседи встречаются чаще
        const v = s[i] * d;
        for (let j = Math.max(0, i - win); j <= Math.min(s.length - 1, i + win); j++) {
          if (j === i) continue;
          g.fill(0);
          M.pairs++;
          for (let k = 0; k <= K; k++) {
            let c = s[j];
            if (k) { c = noise(); if (c === s[j]) continue; }
            const u = c * d;
            let z = 0;
            for (let q = 0; q < d; q++) z += V[v + q] * U[u + q];
            const p = 1 / (1 + Math.exp(-z));
            const t = k ? 0 : 1;
            sum -= Math.log(Math.max(1e-12, t ? p : 1 - p));
            const e = a * (t - p);
            for (let q = 0; q < d; q++) { g[q] += e * U[u + q]; U[u + q] += e * V[v + q]; }
          }
          cntL++;
          for (let q = 0; q < d; q++) V[v + q] += g[q];
        }
      }
    }
    M.step = (ms = Infinity) => {
      if (!M.ok) { M.done = true; return true; }
      const now = root.performance && root.performance.now ? () => root.performance.now() : () => Date.now();
      const t0 = now();
      while (ep < epochs) {
        sentence(data[order[si++]]);
        if (si >= data.length) { si = 0; ep++; M.loss.push(sum / Math.max(1, cntL)); sum = 0; cntL = 0; shuffle(); }
        if (now() - t0 > ms) break;
      }
      M.ep = ep;
      M.done = ep >= epochs;
      return M.done;
    };
    M.v = (x) => (at.has(x) ? Array.from(V.subarray(at.get(x) * d, at.get(x) * d + d)) : null);
    M.u = (x) => (at.has(x) ? Array.from(U.subarray(at.get(x) * d, at.get(x) * d + d)) : null);
    return M;
  }
  const fit = (list, o) => { const M = make(list, o); M.step(); return M; };

  /* ------------------------------------ что умеют векторы ------------------------------------ */
  const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
  const len = (a) => Math.sqrt(dot(a, a));
  const cos = (a, b) => { const l = len(a) * len(b); return l ? dot(a, b) / l : 0; };
  const unit = (a) => { const l = len(a) || 1; return a.map((x) => x / l); };
  function near(M, vec, o = {}) {
    const skip = new Set(o.skip || []);
    const f = o.by === 'dot' ? dot : cos;
    return M.vocab.filter((x) => !skip.has(x)).map((x) => ({ w: x, s: f(vec, M.v(x)), n: M.cnt.get(x), len: len(M.v(x)) })).sort((a, b) => b.s - a.s).slice(0, o.k || 8);
  }
  /** a − b + c по единичным векторам; исходные слова из ответа исключены, raw — место ответа вместе с ними. */
  function analogy(M, a, b, c, k = 5) {
    const [x, y, z] = [a, b, c].map((q) => M.v(q));
    if (!x || !y || !z) return null;
    const [X, Y, Z] = [x, y, z].map(unit);
    const t = X.map((q, i) => q - Y[i] + Z[i]);
    return { vec: t, list: near(M, t, { skip: [a, b, c], k }), raw: near(M, t, { k: 1 })[0].w };
  }
  /** Доля верных ответов по всем парам внутри каждого набора: «король − брат-пара…»: a : b = c : ? */
  function analogies(M, sets) {
    let [ok, all, rawOk] = [0, 0, 0];
    sets.forEach((P) => P.forEach(([a1, a2], i) => P.forEach(([b1, b2], j) => {
      if (i === j || ![a1, a2, b1, b2].every((q) => M.at.has(q))) return;
      const r = analogy(M, a2, a1, b1, 1);
      all++;
      if (r.list[0].w === b2) ok++;
      if (r.raw === b2) rawOk++;
    })));
    return { ok, all, rawOk };
  }
  /** Доля слов групп, у которых ближайшее слово из групп — своей группы. */
  function purity(M, groups) {
    const G = groups.map((g) => g.filter((x) => M.at.has(x)));
    const all = G.flatMap((g, i) => g.map((x) => ({ x, i, v: M.v(x) })));
    const ok = all.filter((a) => { const b = all.filter((q) => q !== a).reduce((s, q) => { const z = cos(a.v, q.v); return z > s.z ? { z, q } : s; }, { z: -2 }); return b.q && b.q.i === a.i; }).length;
    return { ok, all: all.length };
  }
  /** Две главные оси (степенной метод), знак — чтобы наибольшая координата оси была положительной. */
  function pca(rows) {
    const n = rows.length;
    const d = rows[0].length;
    const mean = Array.from({ length: d }, (_, i) => rows.reduce((s, r) => s + r[i], 0) / n);
    let X = rows.map((r) => r.map((v, i) => v - mean[i]));
    const tot = X.reduce((s, r) => s + dot(r, r), 0) || 1;
    const out = rows.map(() => []);
    let kept = 0;
    for (let c = 0; c < 2; c++) {
      let a = Array.from({ length: d }, (_, i) => Math.cos(i + 1 + c));
      for (let it = 0; it < 120; it++) {
        const p = X.map((r) => dot(r, a));
        const b = Array.from({ length: d }, (_, i) => X.reduce((s, r, k) => s + r[i] * p[k], 0));
        if (len(b) < 1e-12) break;
        a = unit(b);
      }
      const big = a.reduce((q, v) => (Math.abs(v) > Math.abs(q) ? v : q), 0);
      if (big < 0) a = a.map((v) => -v);
      const p = X.map((r) => dot(r, a));
      kept += p.reduce((s, v) => s + v * v, 0);
      p.forEach((v, i) => out[i].push(v));
      X = X.map((r, k) => r.map((v, i) => v - p[k] * a[i]));
    }
    return { pts: out, share: kept / tot };
  }

  /* ------------------------------------ поиск ------------------------------------ */
  /** Сходство по словам: косинус векторов TF-IDF, idf = ln(N/df) + 1. */
  function tfidf(docs, query) {
    const D = docs.map(words);
    const df = new Map();
    D.forEach((s) => new Set(s).forEach((x) => df.set(x, (df.get(x) || 0) + 1)));
    const vec = (s) => { const m = new Map(); s.forEach((x) => { if (df.has(x)) m.set(x, (m.get(x) || 0) + 1); }); m.forEach((v, x) => m.set(x, v * (Math.log(D.length / df.get(x)) + 1))); return m; };
    const L = (m) => Math.sqrt([...m.values()].reduce((s, v) => s + v * v, 0));
    const q = vec(words(query));
    return D.map((s) => { const v = vec(s); const l = L(q) * L(v); let z = 0; q.forEach((a, x) => { z += a * (v.get(x) || 0); }); return l ? z / l : 0; });
  }
  /** Средний вектор слов текста; незнакомые слова пропускаются. sif — редкие слова весят больше: a/(a + p). */
  function meanVec(M, list, sif = true) {
    const known = list.filter((x) => M.at.has(x));
    if (!known.length) return null;
    const out = new Array(M.d).fill(0);
    known.forEach((x) => { const p = M.cnt.get(x) / M.tokens; const k = sif ? 0.01 / (0.01 + p) : 1; unit(M.v(x)).forEach((v, i) => { out[i] += k * v; }); });
    return out.map((v) => v / known.length);
  }

  /* ------------------------------------ позиции ------------------------------------ */
  const sinPos = (m, d, base = 10000) => Array.from({ length: d }, (_, i) => { const t = m / base ** ((2 * Math.floor(i / 2)) / d); return i % 2 ? Math.cos(t) : Math.sin(t); });

  MC.w2v = { rng, corpus, PAIRS, GROUPS, DATA, words, sents, make, fit, near, analogy, analogies, purity, pca, tfidf, meanVec, sinPos, dot, cos, len, unit };
})(typeof window !== 'undefined' ? window : globalThis);
