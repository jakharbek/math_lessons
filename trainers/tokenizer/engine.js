/* =====================================================================================
 * MC.tokEngine — движок токенизаторов: BPE, WordPiece, Unigram, UTF-8. Чистые функции, работают и в Node (тесты).
 * Им пользуются задачи тренажёра (tok.js) и лаборатория «Тест Tokenizer» (lab.js).
 *
 * Слово — массив символов (по кодовым точкам). «_» в конце — метка конца слова (в статье 2016 года — </w>).
 * У WordPiece кусок не с начала слова пишется с «##». Равные пары: берётся та, что встретилась раньше при обходе
 * слов слева направо, — так устроены и учебные реализации.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const SEP = '\u0001';
  const chars = (w) => Array.from(w);
  const split = (w, end) => chars(w).concat(end ? ['_'] : []);
  const splitWp = (w) => chars(w).map((c, i) => (i ? '##' + c : c));
  const keyOf = (a, b) => a + SEP + b;
  const joinBpe = (a, b) => a + b;
  const joinWp = (a, b) => a + (b.startsWith('##') ? b.slice(2) : b);
  const bare = (t) => (t.startsWith('##') ? t.slice(2) : t);

  /** Соседние пары в порядке первой встречи: [{a, b, n, in: [сколько раз пара стоит в слове j]}]; freq — частоты слов. */
  function pairs(segs, freq) {
    const m = new Map();
    segs.forEach((s, j) => {
      for (let i = 0; i + 1 < s.length; i++) {
        const k = keyOf(s[i], s[i + 1]);
        if (!m.has(k)) m.set(k, { a: s[i], b: s[i + 1], n: 0, in: segs.map(() => 0) });
        const q = m.get(k);
        q.in[j]++;
        q.n += freq[j];
      }
    });
    return [...m.values()];
  }
  /** Частоты символов: [{t, n, in}] в порядке первой встречи. */
  function symbols(segs, freq) {
    const m = new Map();
    segs.forEach((s, j) => s.forEach((t) => {
      if (!m.has(t)) m.set(t, { t, n: 0, in: segs.map(() => 0) });
      const q = m.get(t);
      q.in[j]++;
      q.n += freq[j];
    }));
    return [...m.values()];
  }
  /** Склеить пару (a, b) в слове слева направо, без перекрытий. */
  function merge(s, a, b, join = joinBpe) {
    const out = [];
    for (let i = 0; i < s.length; i++) {
      if (i + 1 < s.length && s[i] === a && s[i + 1] === b) {
        out.push(join(a, b));
        i++;
      } else out.push(s[i]);
    }
    return out;
  }
  const sizeOf = (segs, freq) => segs.reduce((x, s, j) => x + s.length * freq[j], 0);

  /**
   * Обучение на словах words = [{w, n}]: K слияний. how — 'bpe' (самая частая пара) или 'wp' (наибольшая оценка
   * f(ab) / (f(a) f(b))). Состояния [{segs, N, pairs, syms, best, vocab}]: best — пара, которую сливают из этого состояния.
   */
  function train(words, K, o = {}) {
    const wp = o.how === 'wp';
    const join = wp ? joinWp : joinBpe;
    const freq = words.map((x) => x.n);
    let segs = words.map((x) => (wp ? splitWp(x.w) : split(x.w, o.end)));
    const vocab = [];
    symbols(segs, freq).forEach((s) => vocab.push(s.t));
    const out = [];
    for (let t = 0; t <= K; t++) {
      const ps = pairs(segs, freq);
      const sy = symbols(segs, freq);
      const g = new Map(sy.map((s) => [s.t, s.n]));
      ps.forEach((q) => { q.score = wp ? q.n / (g.get(q.a) * g.get(q.b)) : q.n; });
      let best = null;
      ps.forEach((q) => { if (!best || q.score > best.score * (1 + 1e-12)) best = q; });
      const st = { segs, N: sizeOf(segs, freq), V: vocab.length, pairs: ps, syms: sy, best: t < K ? best : null, vocab: vocab.slice() };
      out.push(st);
      if (t === K) { st.next = best; break; }
      if (!best) return null; // пары кончились
      const tok = join(best.a, best.b);
      best.token = tok;
      best.tie = ps.filter((q) => q !== best && Math.abs(q.score - best.score) <= 1e-12 * best.score).length;
      segs = segs.map((s) => merge(s, best.a, best.b, join));
      if (!vocab.includes(tok)) vocab.push(tok);
    }
    return out;
  }

  /** Кодирование слова обученным BPE: на каждом шаге — пара с наименьшим рангом. {segs: [...], rank: [...]} */
  function encodeBpe(w, merges, end) {
    const rank = new Map(merges.map(([a, b], r) => [keyOf(a, b), r]));
    let s = split(w, end);
    const steps = [];
    for (;;) {
      const here = [];
      for (let i = 0; i + 1 < s.length; i++) {
        const r = rank.get(keyOf(s[i], s[i + 1]));
        if (r !== undefined && !here.includes(r)) here.push(r);
      }
      if (!here.length) break;
      const r = Math.min(...here);
      const from = s;
      s = merge(s, merges[r][0], merges[r][1]);
      steps.push({ r, here: here.slice().sort((x, y) => x - y), from, to: s });
    }
    return { start: split(w, end), steps, out: s };
  }

  /** WordPiece: самое длинное совпадение со словарём слева направо; нет ни одного — всё слово [UNK]. */
  function encodeWp(w, vocab) {
    const V = new Set(vocab);
    const c = chars(w);
    const steps = [];
    let i = 0;
    while (i < c.length) {
      const tried = [];
      let hit = 0;
      for (let l = c.length - i; l >= 1; l--) {
        const t = (i ? '##' : '') + c.slice(i, i + l).join('');
        const ok = V.has(t);
        tried.push({ l, t, ok });
        if (ok && !hit) hit = l;
      }
      const t = hit ? (i ? '##' : '') + c.slice(i, i + hit).join('') : '[UNK]';
      steps.push({ i, l: hit, t, tried });
      if (!hit) return { steps, out: ['[UNK]'], unk: true };
      i += hit;
    }
    return { steps, out: steps.map((s) => s.t), unk: false };
  }
  /** Куски, которые успели проверить: от самого длинного до первого найденного. */
  const looked = (s) => { const h = s.tried.findIndex((q) => q.ok); return h < 0 ? s.tried : s.tried.slice(0, h + 1); };

  /** Рёбра решётки слова: каждое вхождение токена — отрезок i → j. toks — [{t, …}]. */
  function lattice(w, toks) {
    const c = chars(w);
    const out = [];
    toks.forEach((q, k) => {
      const m = chars(q.t);
      for (let i = 0; i + m.length <= c.length; i++) if (m.every((x, d) => x === c[i + d])) out.push({ k, t: q.t, i, j: i + m.length });
    });
    return { L: c.length, chars: c, arcs: out.sort((a, b) => a.j - b.j || a.i - b.i) };
  }
  /** Лучшее разбиение (Витерби): lp[k] — ln p токена k. best[j], back[j] — дуга. */
  function viterbi(lat, lp) {
    const best = [0];
    const back = [null];
    for (let j = 1; j <= lat.L; j++) {
      best[j] = -Infinity;
      back[j] = null;
      lat.arcs.forEach((a) => {
        if (a.j !== j) return;
        const v = best[a.i] + lp[a.k];
        if (v > best[j] + 1e-12) { best[j] = v; back[j] = a; }
      });
    }
    const path = [];
    for (let j = lat.L; j > 0 && back[j]; j = back[j].i) path.unshift(back[j]);
    return { best, back, path };
  }
  /** Суммы по всем разбиениям: alpha (слева), beta (справа), Z и ожидаемое число каждого токена. */
  function forwardBackward(lat, p) {
    const al = new Array(lat.L + 1).fill(0);
    const be = new Array(lat.L + 1).fill(0);
    al[0] = 1;
    be[lat.L] = 1;
    for (let j = 1; j <= lat.L; j++) lat.arcs.forEach((a) => { if (a.j === j) al[j] += al[a.i] * p[a.k]; });
    for (let i = lat.L - 1; i >= 0; i--) lat.arcs.forEach((a) => { if (a.i === i) be[i] += p[a.k] * be[a.j]; });
    const Z = al[lat.L];
    const e = p.map(() => 0);
    if (Z > 0) lat.arcs.forEach((a) => { e[a.k] += (al[a.i] * p[a.k] * be[a.j]) / Z; });
    return { al, be, Z, e };
  }

  /** Байты UTF-8 кодовой точки: {n, bytes, parts: [старшие биты … младшие], hex}. */
  function utf8(U) {
    const n = U < 0x80 ? 1 : U < 0x800 ? 2 : U < 0x10000 ? 3 : 4;
    const parts = [];
    let x = U;
    for (let i = 1; i < n; i++) { parts.unshift(x % 64); x = Math.floor(x / 64); }
    parts.unshift(x);
    const lead = [0, 0, 192, 224, 240][n];
    const bytes = parts.map((v, i) => (i ? 128 : lead) + v);
    return { n, bytes, parts, lead, hex: bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ') };
  }

  /* ================= большие тексты: лаборатория ================= */
  const enc = typeof TextEncoder === 'function' ? new TextEncoder() : null;
  const dec = typeof TextDecoder === 'function' ? new TextDecoder('utf-8', { fatal: true }) : null;
  const BYTE0 = 0xe000; // байт b в строке токена — символ U+E000 + b (область частного использования)
  const toBytes = (s) => Array.from(enc.encode(s), (b) => String.fromCharCode(BYTE0 + b));
  /** Токен байтового BPE для показа: текст, если байты складываются в целые символы, иначе ⟨D0⟩⟨9F⟩. */
  function showBytes(t) {
    const b = Uint8Array.from(t, (c) => c.charCodeAt(0) - BYTE0);
    try { return dec.decode(b); } catch (e) { return Array.from(b, (x) => '⟨' + x.toString(16).toUpperCase().padStart(2, '0') + '⟩').join(''); }
  }
  const bytesToText = (ts) => new TextDecoder('utf-8').decode(Uint8Array.from(ts.join(''), (c) => c.charCodeAt(0) - BYTE0));
  /** Предварительное деление, как в GPT-2: пробел уходит в начало следующего слова, ничего не теряется; из нескольких пробелов со словом
   *  остаётся последний. */
  const SPLIT = / ?\p{L}[\p{L}\p{M}‘’'ʻʼ]*| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/gu;
  const preSplit = (text) => String(text).match(SPLIT) || [];
  /** Деление BERT: слова и отдельные знаки, пробелы выбрасываются. */
  const preBert = (text) => String(text).match(/[\p{L}\p{M}\p{N}‘’'ʻʼ]+|[^\s\p{L}\p{N}]/gu) || [];
  const countOf = (list) => {
    const m = new Map();
    list.forEach((w) => m.set(w, (m.get(w) || 0) + 1));
    return m;
  };

  /**
   * Обучение на тексте с пересчётом только затронутых слов. how: 'bpe' (символы) | 'byte' (байты) | 'wp'.
   * Модель: {how, merges, vocab, base, hist: [[размер словаря, токенов в тексте]]}.
   */
  function fit(text, size, how = 'bpe') {
    const wp = how === 'wp';
    const cnt = countOf(wp ? preBert(text) : preSplit(text));
    const words = [...cnt.keys()];
    const n = words.map((w) => cnt.get(w));
    const segs = words.map((w) => (how === 'byte' ? toBytes(w) : wp ? splitWp(w) : chars(w)));
    const join = wp ? joinWp : joinBpe;
    const vocab = how === 'byte' ? Array.from({ length: 256 }, (_, b) => String.fromCharCode(BYTE0 + b)) : (wp ? ['[UNK]'] : []).concat([...new Set(segs.flat())].sort());
    const base = vocab.length;
    const has = new Set(vocab);
    const pc = new Map(); // пара → {a, b, n, words}
    const sc = new Map(); // символ → число
    let N = 0;
    const add = (j, sg) => {
      const s = segs[j];
      const f = sg * n[j];
      N += f * s.length;
      for (let i = 0; i < s.length; i++) {
        if (wp) sc.set(s[i], (sc.get(s[i]) || 0) + f);
        if (i + 1 === s.length) continue;
        const k = keyOf(s[i], s[i + 1]);
        let q = pc.get(k);
        if (!q) pc.set(k, (q = { a: s[i], b: s[i + 1], n: 0, words: new Set() }));
        q.n += f;
        if (sg > 0) q.words.add(j);
      }
    };
    segs.forEach((_, j) => add(j, 1));
    const merges = [];
    const hist = [[vocab.length, N]];
    while (vocab.length < size) {
      let best = null;
      let bs = 0;
      pc.forEach((q) => {
        if (q.n < 2) return;
        const v = wp ? q.n / (sc.get(q.a) * sc.get(q.b)) : q.n;
        if (v > bs * (1 + 1e-12)) { bs = v; best = q; }
      });
      if (!best) break;
      const { a, b, n } = best; // после пересчёта частота пары станет нулевой
      [...best.words].forEach((j) => {
        const to = merge(segs[j], a, b, join);
        if (to.length === segs[j].length) return;
        add(j, -1);
        segs[j] = to;
        add(j, 1);
      });
      pc.delete(keyOf(a, b));
      merges.push([a, b, n]);
      const t = join(a, b);
      if (!has.has(t)) { has.add(t); vocab.push(t); }
      hist.push([vocab.length, N]);
    }
    return { how, merges, vocab, base, hist, rank: new Map(merges.map(([a, b], r) => [keyOf(a, b), r])), set: has };
  }

  /**
   * Unigram: начальный словарь — частые подстроки, затем EM (ожидаемые числа токенов) и отсев самых редких, пока не останется size.
   * Упрощение против SentencePiece: отсев — по ожидаемому числу, а не по росту потерь.
   */
  function fitUnigram(text, size) {
    const cnt = countOf(preSplit(text));
    const words = [...cnt.keys()].filter((w) => chars(w).length <= 24);
    const sub = new Map();
    words.forEach((w) => {
      const c = chars(w);
      for (let i = 0; i < c.length; i++) for (let l = 1; l <= 8 && i + l <= c.length; l++) {
        const t = c.slice(i, i + l).join('');
        sub.set(t, (sub.get(t) || 0) + cnt.get(w));
      }
    });
    const single = [...sub.keys()].filter((t) => chars(t).length === 1).sort();
    let vocab = [...sub.entries()].filter(([t, f]) => chars(t).length > 1 && f >= 2).sort((x, y) => y[1] * chars(y[0]).length - x[1] * chars(x[0]).length || (x[0] < y[0] ? -1 : 1)).slice(0, Math.max(size * 4, 400)).map(([t]) => t);
    vocab = single.concat(vocab);
    size = Math.max(size, single.length);
    let p = new Map();
    const tot = vocab.reduce((a, t) => a + sub.get(t), 0);
    vocab.forEach((t) => p.set(t, sub.get(t) / tot));
    const em = () => {
      const e = new Map(vocab.map((t) => [t, 0]));
      words.forEach((w) => {
        const c = chars(w);
        const L = c.length;
        const arcs = [];
        for (let i = 0; i < L; i++) for (let l = 1; l <= 8 && i + l <= L; l++) {
          const t = c.slice(i, i + l).join('');
          if (p.has(t)) arcs.push([i, i + l, t]);
        }
        const al = new Array(L + 1).fill(0);
        const be = new Array(L + 1).fill(0);
        al[0] = 1;
        be[L] = 1;
        arcs.slice().sort((x, y) => x[1] - y[1]).forEach(([i, j, t]) => { al[j] += al[i] * p.get(t); });
        arcs.slice().sort((x, y) => y[0] - x[0]).forEach(([i, j, t]) => { be[i] += p.get(t) * be[j]; });
        if (!(al[L] > 0)) return;
        const f = cnt.get(w) / al[L];
        arcs.forEach(([i, j, t]) => e.set(t, e.get(t) + f * al[i] * p.get(t) * be[j]));
      });
      let s = 0;
      e.forEach((v, t) => { e.set(t, Math.max(v, 1e-6)); s += e.get(t); });
      p = new Map([...e].map(([t, v]) => [t, v / s]));
    };
    const one = new Set(single);
    for (;;) {
      em();
      em();
      if (vocab.length <= size) break;
      const rest = vocab.filter((t) => !one.has(t)).sort((x, y) => p.get(y) - p.get(x));
      vocab = single.concat(rest.slice(0, Math.max(size, Math.floor(vocab.length * 0.75)) - single.length));
      const s = vocab.reduce((a, t) => a + p.get(t), 0);
      p = new Map(vocab.map((t) => [t, p.get(t) / s]));
    }
    return { how: 'uni', vocab, base: single.length, p, set: new Set(vocab), merges: [] };
  }

  /** Закодировать текст моделью лаборатории: [{t — токен, s — как показать, unk}]. Символ не из словаря: BPE и Unigram — [UNK] на символ. */
  function encode(m, text) {
    const out = [];
    const cache = new Map();
    const word = (w) => {
      if (cache.has(w)) return cache.get(w);
      let r;
      if (m.how === 'wp') {
        r = encodeWp(w, m.set).out.map((t) => ({ t, s: t, unk: t === '[UNK]' }));
        if (r[0].unk) r[0].raw = w;
      } else if (m.how === 'uni') {
        const c = chars(w);
        const best = [0];
        const back = [0];
        for (let j = 1; j <= c.length; j++) {
          best[j] = best[j - 1] - 30; // неизвестный символ
          back[j] = j - 1;
          for (let l = 1; l <= 8 && l <= j; l++) {
            const q = m.p.get(c.slice(j - l, j).join(''));
            if (q && best[j - l] + Math.log(q) > best[j]) { best[j] = best[j - l] + Math.log(q); back[j] = j - l; }
          }
        }
        r = [];
        for (let j = c.length; j > 0; j = back[j]) r.unshift(c.slice(back[j], j).join(''));
        r = r.map((t) => ({ t, s: t, unk: !m.set.has(t) }));
      } else {
        let s = m.how === 'byte' ? toBytes(w) : chars(w);
        for (;;) {
          let r0 = Infinity;
          for (let i = 0; i + 1 < s.length; i++) {
            const q = m.rank.get(keyOf(s[i], s[i + 1]));
            if (q !== undefined && q < r0) r0 = q;
          }
          if (r0 === Infinity) break;
          s = merge(s, m.merges[r0][0], m.merges[r0][1]);
        }
        r = s.map((t) => ({ t, s: m.how === 'byte' ? showBytes(t) : t, unk: !m.set.has(t) }));
      }
      cache.set(w, r);
      return r;
    };
    (m.how === 'wp' ? preBert(text) : preSplit(text)).forEach((w) => out.push(...word(w)));
    return out;
  }
  /** Обратно в текст. WordPiece пробелы не хранит: куски «##» приклеиваются, остальные — через пробел. */
  function decode(m, toks) {
    if (m.how === 'byte') return bytesToText(toks.map((q) => q.t));
    if (m.how === 'wp') return toks.reduce((s, q) => s + (q.t.startsWith('##') ? q.t.slice(2) : (s ? ' ' : '') + q.t), '');
    return toks.map((q) => (q.unk ? '\ufffd' : q.t)).join('');
  }
  const idOf = (m, q) => (q.unk ? (m.how === 'wp' ? 0 : -1) : (m.ids || (m.ids = new Map(m.vocab.map((t, i) => [t, i])))).get(q.t));

  MC.tokEngine = { chars, split, splitWp, keyOf, joinBpe, joinWp, bare, pairs, symbols, merge, sizeOf, train, encodeBpe, encodeWp, looked, lattice, viterbi, forwardBackward, utf8, preSplit, preBert, fit, fitUnigram, encode, decode, idOf, showBytes, toBytes };
})(typeof window !== 'undefined' ? window : globalThis);
