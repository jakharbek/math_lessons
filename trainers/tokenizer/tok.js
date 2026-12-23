/* =====================================================================================
 * Тренажёр «Токенизатор» — плагин ядра MC.bpTrainer.make: шесть форматов задач (MC.nnArch.<kind>).
 *
 *   bpe     — обучение BPE:        {words: [{w, n}], K, end}             считаем пары, сливаем самую частую
 *   bpeenc  — кодирование BPE:     {base: [символы], merges: [[a, b]], words: [слова], end}
 *   wptrain — обучение WordPiece:  {words: [{w, n}], K}                  оценка f(ab) / (f(a)·f(b))
 *   wpenc   — кодирование WordPiece: {vocab: ['[UNK]', …, '##…'], words: [слова]}
 *   unigram — Unigram:             {toks: [{t, n}], word, em}            Витерби; em — ожидаемые числа и новый словарь
 *   utf8    — байты UTF-8:         {text}
 *
 * build(p, D, U, KIT) кладёт в D.given и D.steps величины задачи, а в D.tok — модель для рисунков (views.js, net3d.js).
 * У величин есть deps — имена, от которых ответ зависит (для текста и выбора; у чисел — ещё и имена из src): по ним
 * строятся карточки величин (quant.js) и «Что от чего зависит» (dep.js). Тексты — texts.js, лист — sheet.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const E = MC.tokEngine;
  const R = String.raw;
  const KINDS = ['bpe', 'bpeenc', 'wptrain', 'wpenc', 'unigram', 'utf8'];
  const LIM = { words: 5, len: 8, K: 4, more: 3, freq: 999, pairs: 14, wpPairs: 10, merges: 12, base: 14, vocab: 16, toks: 14, fit: 10, uniLen: 6, count: 9999, chars: 4 };

  /* ------------------------------------ запись токенов ------------------------------------ */
  const ESC = { _: '\\_', '#': '\\#', '%': '\\%', '&': '\\&', $: '\\$', '{': '\\{', '}': '\\}', '~': '\\sim', '^': '\\hat{}', '\\': '\\backslash', '␣': '\\_' };
  /** Токен в TeX. */
  const tt = (t) => '\\texttt{' + E.chars(t).map((c) => ESC[c] || c).join('') + '}';
  /** Разбиение в TeX: h | ug. */
  const segTex = (s) => s.map(tt).join(R`\,|\,`);
  const segTxt = (s) => s.join(' ');
  /** Ввод ученика → токены: разделители — пробел, |, +, запятая; </w> и ▁ читаются как «_». */
  const readSeg = (src) => String(src || '').replace(/<\/?w>/gi, '_').replace(/▁/g, '_').replace(/[|+,;·/]+/g, ' ').trim().split(/\s+/).filter(Boolean).map((x) => (/^\[?unk\]?$/i.test(x) ? '[UNK]' : x));
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const glued = (s) => s.map((t) => (t === '[UNK]' ? t : E.bare(t))).join('');
  const preview = (src) => { const s = readSeg(src); return s.length && s.length < 24 ? segTex(s) : null; };

  /* ------------------------------------ величины ------------------------------------ */
  function kit(D, KIT) {
    const num = (name, lhs, value, o) => { D.lhs[name] = lhs; const q = Object.assign(KIT.Q(name, lhs, value, o), { deps: (o && o.deps) || [] });
      q.wrongs = q.wrongs.filter((x) => Math.abs(x.v - value) > 1e-9 * Math.max(1, Math.abs(value))); // «ошибка», совпавшая с ответом, — не ошибка
      return q;
    };
    /** Поле-запись токенов: seg — верный ответ; codes(ввод) → ключ WRONG или ''. */
    const text = (name, lhs, seg, o) => ({
      key: name, name, lhs, type: 'text', value: segTxt(seg), show: segTex(seg), seg, role: o.role || 'seg', help: o.help, deps: o.deps || [], tex: o.tex, preview, ph: o.ph, guided: o.guided, wrongs: [],
      match: (src) => {
        const s = readSeg(src);
        if (same(s, seg)) return true;
        if (o.codes) { const c = o.codes(s); if (c) return c; }
        return glued(s) !== glued(seg) ? 'letters' : '';
      },
    });
    const choice = (name, lhs, value, options, o) => ({ key: name, name, lhs, type: 'choice', value, options, labels: o.labels, role: o.role || 'pick', help: o.help, deps: o.deps || [], wrongs: o.wrongs || [], show: o.show, guided: o.guided });
    const step = (key, type, block, title, fields, o) => D.steps.push(Object.assign({ key, type, t: 0, block, title, fields, tk: {} }, o));
    return { num, text, choice, step };
  }
  /** Сумма частот слов: src «c1 + 2*c3» и TeX; m — сколько раз в каждом слове. */
  const sumOf = (m, words) => {
    const q = m.map((k, j) => [k, j]).filter(([k]) => k);
    if (!q.length) return { src: '0', tex: '0' };
    return { src: q.map(([k, j]) => (k > 1 ? k + '*' : '') + 'c' + (j + 1)).join(' + '), tex: q.map(([k, j]) => (k > 1 ? k + R`\,` : '') + cTex(words[j].w)).join(' + ') };
  };
  const cTex = (w) => 'c_{' + tt(w) + '}';
  const pairTxt = (q) => q.a + ' + ' + q.b;

  /* ================================= обучение BPE и WordPiece ================================= */
  function buildTrain(p, D, U, KIT) {
    const wp = p.kind === 'wptrain';
    const s = p[p.kind];
    const { num, text, choice, step } = kit(D, KIT);
    const W = s.words;
    const T = E.train(W, U, { how: wp ? 'wp' : 'bpe', end: s.end });
    const freq = W.map((x) => x.n);
    W.forEach((x, j) => D.given.push(KIT.giv('c' + (j + 1), cTex(x.w), x.n)));
    const B = 'A';
    const segName = W.map(() => null); // имя величины с текущим разбиением слова
    const pairName = new Map(); // пара → имя её последнего счёта
    const symName = new Map(); // символ → имя его последней частоты
    const pid = new Map(); // пара → постоянный номер
    const sid = new Map();
    const idP = (q) => { const k = E.keyOf(q.a, q.b); if (!pid.has(k)) pid.set(k, pid.size + 1); return pid.get(k); };
    const idS = (t) => { if (!sid.has(t)) sid.set(t, sid.size + 1); return sid.get(t); };
    const M = { kind: p.kind, wp, words: W, stages: T, end: s.end, K: s.K, U, cnt: [], score: [], best: [], seg: [], sym: [], keyP: [], keyM: [] };
    D.tok = M;
    const segDeps = (m) => m.map((k, j) => (k ? segName[j] : null)).filter(Boolean);
    const sTex = (t, w) => 'S_{' + t + '}(' + tt(w) + ')';
    // ---- начало
    const f0 = [];
    /** Слова, от разбиений которых зависит счёт: где пара или символ стоят сейчас и где стояли до слияния (там их стало меньше). */
    const both = (now, was) => now.map((k, j) => k || (was ? was.in[j] : 0));
    const symField = (t, x, was) => {
      const nm = 'g' + t + '_' + idS(x.t);
      const u = sumOf(x.in, W);
      symName.set(x.t, nm);
      return num(nm, 'f_{' + t + '}(' + tt(x.t) + ')', x.n, { role: 'sf', help: 'sf', src: u.src, tex: u.tex, deps: segDeps(both(x.in, was)), wrongs: [{ v: x.in.reduce((a, k) => a + k, 0), why: 'noFreq' }, { v: x.in.reduce((a, k, j) => a + (k ? freq[j] : 0), 0), why: 'oncePer' }] });
    };
    if (!wp) {
      const lens = T[0].segs.map((q) => q.length);
      f0.push(num('V0', 'V_{0}', T[0].V, { help: 'v0', src: null, tex: null, wrongs: [{ v: lens.reduce((a, b) => a + b, 0), why: 'notUnique' }] }));
      f0.push(num('N0', 'N_{0}', T[0].N, { help: 'n0', src: lens.map((l, j) => l + '*c' + (j + 1)).join(' + '), tex: lens.map((l, j) => l + R`\,` + cTex(W[j].w)).join(' + '), wrongs: [{ v: lens.reduce((a, b) => a + b, 0), why: 'noFreq' }].concat(s.end ? [{ v: T[0].N - freq.reduce((a, b) => a + b, 0), why: 'noEnd' }] : []) }));
    } else T[0].syms.forEach((x) => f0.push(symField(0, x)));
    step('s', wp ? 'wpt.s' : 'bpe.s', B, (L) => L.tk.t[wp ? 'wpS' : 'bpeS'], f0);
    // ---- слияния
    for (let t = 1; t <= U; t++) {
      const S = T[t - 1];
      const N = T[t];
      const extra = t > s.K;
      const o = { extra, t: t - 1, block: 'B' + t };
      const prev = t > 1 ? T[t - 2] : null;
      const cntOld = (q) => prev && prev.pairs.find((x) => x.a === q.a && x.b === q.b);
      const symOld = (x) => prev && prev.syms.find((y) => y.t === x);
      const cN = {};
      const zN = {};
      const fields = [];
      S.pairs.forEach((q) => {
        const k = E.keyOf(q.a, q.b);
        const i = idP(q);
        const was = cntOld(q);
        const inn = tt(q.a) + ',' + tt(q.b);
        const cntSame = was && was.n === q.n;
        const scSame = cntSame && (!wp || (symOld(q.a) && symOld(q.b) && Math.abs(was.score - q.score) < 1e-15));
        if (scSame) { cN[k] = pairName.get(k)[0]; zN[k] = pairName.get(k)[1]; return; }
        const u = sumOf(q.in, W);
        const nm = 'f' + t + '_' + i;
        const base = { help: 'cnt', role: 'cnt', src: u.src, tex: u.tex, deps: segDeps(both(q.in, was)), wrongs: [{ v: q.in.reduce((a, x) => a + x, 0), why: 'noFreq' }, { v: q.in.reduce((a, x, j) => a + (x ? freq[j] : 0), 0), why: 'oncePer' }].concat(was && was.n !== q.n ? [{ v: was.n, why: 'stale' }] : []) };
        if (wp) base.guided = true;
        const Fq = num(nm, 'f_{' + t + '}(' + inn + ')', q.n, base);
        fields.push(Fq);
        cN[k] = nm;
        if (wp) {
          const [ga, gb] = [symName.get(q.a), symName.get(q.b)];
          const zn = 'z' + t + '_' + i;
          const [xa, xb] = [S.syms.find((x) => x.t === q.a).n, S.syms.find((x) => x.t === q.b).n];
          fields.push(num(zn, 's_{' + t + '}(' + inn + ')', q.score, {
            help: 'score', role: 'score', src: nm + '/(' + ga + '*' + gb + ')', srcFree: '(' + u.src + ')/(' + ga + '*' + gb + ')', deps: [ga, gb],
            tex: R`\frac{` + Fq.lhs + '}{' + D.lhs[ga] + R`\cdot ` + D.lhs[gb] + '}', texFree: R`\frac{` + u.tex + '}{' + D.lhs[ga] + R`\cdot ` + D.lhs[gb] + '}',
            wrongs: [{ v: q.n / (xa + xb), why: 'sumDen' }, { v: q.n / xa, why: 'oneDen' }, { v: q.n / xb, why: 'oneDen' }, { v: q.n, why: 'noDen' }],
          }));
          zN[k] = zn;
        }
        pairName.set(k, [nm, zN[k]]);
      });
      M.cnt[t] = cN;
      M.score[t] = zN;
      M.keyP[t] = fields.length ? 'p' + t : 'm' + t;
      if (fields.length) step('p' + t, wp ? 'wpt.p' : 'bpe.p', o.block, (L) => L.tk.t.pairs(t, wp), fields, o);
      const b = S.best;
      const freqTop = S.pairs.reduce((a, q) => (q.n > a.n ? q : a));
      let opts = S.pairs.slice().sort((x, y) => y.score - x.score).slice(0, 5);
      if (wp && !opts.includes(freqTop)) opts[opts.length - 1] = freqTop;
      opts = S.pairs.filter((q) => opts.includes(q) || q === b);
      const allNames = S.pairs.map((q) => (wp ? zN : cN)[E.keyOf(q.a, q.b)]);
      const mf = [];
      if (opts.length > 1) {
        mf.push(choice('b' + t, 'm_{' + t + '}', pairTxt(b), opts.map(pairTxt), {
          help: wp ? 'bestS' : 'best', deps: allNames, show: '(' + tt(b.a) + ',' + tt(b.b) + ')',
          wrongs: opts.filter((q) => q !== b).map((q) => ({ v: pairTxt(q), why: Math.abs(q.score - b.score) <= 1e-12 * b.score ? 'tie' : wp && q === freqTop ? 'maxFreq' : wp ? 'notMaxS' : 'notMax' })),
        }));
      }
      const touched = [];
      N.segs.forEach((sg, j) => {
        const old = S.segs[j];
        if (sg.length === old.length) return;
        touched.push(j);
        const nm = 'S' + t + '_' + (j + 1);
        mf.push(text(nm, sTex(t, W[j].w), sg, {
          help: wp ? 'segw' : 'seg', deps: [opts.length > 1 ? 'b' + t : null, segName[j]].filter(Boolean), ph: segTxt(old),
          codes: (x) => (same(x, old) ? 'segOld' : wp && glued(x) === glued(sg) && same(x.map(E.bare), sg.map(E.bare)) ? 'hashes' : glued(x) === glued(sg) && x.length < sg.length ? 'segMore' : ''),
        }));
        segName[j] = nm;
      });
      M.seg[t] = segName.slice();
      M.best[t] = opts.length > 1 ? 'b' + t : null;
      if (!wp) {
        const rep = S.N - N.N;
        const bn = cN[E.keyOf(b.a, b.b)];
        const lens = N.segs.map((q) => q.length);
        const direct = { src: lens.map((l, j) => l + '*c' + (j + 1)).join(' + '), tex: lens.map((l, j) => l + R`\,` + cTex(W[j].w)).join(' + ') };
        mf.push(num('N' + t, 'N_{' + t + '}', N.N, Object.assign({ help: 'nt', deps: touched.map((j) => segName[j]), wrongs: [{ v: S.N - 2 * rep, why: 'twoGone' }, { v: S.N + rep, why: 'grow' }, { v: S.N - 1, why: 'minusOne' }] },
          rep === b.n ? { src: 'N' + (t - 1) + ' - ' + bn, tex: 'N_{' + (t - 1) + '} - ' + D.lhs[bn] } : direct)));
        mf.push(num('V' + t, 'V_{' + t + '}', N.V, { help: 'vt', guided: true, src: 'V' + (t - 1) + ' + 1', tex: 'V_{' + (t - 1) + '} + 1', wrongs: [{ v: S.V - 1, why: 'vDrop' }, { v: S.V, why: 'vSame' }] }));
      } else {
        N.syms.forEach((x) => { if (!S.syms.some((y) => y.t === x.t && y.n === x.n)) mf.push(symField(t, x, S.syms.find((y) => y.t === x.t))); });
      }
      M.keyM[t] = 'm' + t;
      step('m' + t, wp ? 'wpt.m' : 'bpe.m', o.block, (L) => L.tk.t.merge(t), mf, o);
    }
    // ---- итог
    if (!wp) {
      const K = s.K;
      const c = W.map((_, j) => 'c' + (j + 1)).join(' + ');
      const cs = freq.reduce((a, b) => a + b, 0);
      step('e', 'bpe.e', 'C', (L) => L.tk.t.bpeE, [
        num('A', R`\bar n`, T[K].N / cs, { help: 'avg', src: 'N' + K + '/(' + c + ')', tex: R`\frac{N_{` + K + '}}{' + W.map((x) => cTex(x.w)).join(' + ') + '}', wrongs: [{ v: T[K].N / W.length, why: 'perType' }] }),
        num('r', R`\rho`, T[0].N / T[K].N, { help: 'rho', src: 'N0/N' + K, tex: R`\frac{N_{0}}{N_{` + K + '}}', wrongs: [{ v: T[K].N / T[0].N, why: 'flip' }] })]);
    }
  }

  /* ================================= кодирование BPE ================================= */
  function buildEnc(p, D, U, KIT) {
    const s = p.bpeenc;
    const { num, text, step } = kit(D, KIT);
    const A = s.base.length;
    D.given.push(KIT.giv('A', 'A', A));
    const M = { kind: p.kind, words: s.words, merges: s.merges, base: s.base, end: s.end, runs: [], names: [] };
    D.tok = M;
    const ids = [];
    s.words.forEach((w, j) => {
      const run = E.encodeBpe(w, s.merges, s.end);
      M.runs.push(run);
      const nm = [];
      let prev = null;
      run.steps.forEach((x, i) => {
        const k = (j + 1) + '_' + (i + 1);
        const rn = 'r' + k;
        const sn = 'S' + k;
        const m = s.merges[x.r];
        step('e' + k, 'enc.r', 'A' + (j + 1), (L) => L.tk.t.enc(i + 1, w, s.words.length), [
          num(rn, 'r_{' + (i + 1) + '}' + (j ? R`^{\,\prime}` : ''), x.r, { help: 'rank', deps: [prev].filter(Boolean), tex: x.here.length > 1 ? R`\min\{` + x.here.join(R`,\ `) + R`\}` : null, src: null, wrongs: x.here.slice(1).map((v) => ({ v, why: 'notMin' })).concat([{ v: x.r + 1, why: 'fromOne' }]) }),
          text(sn, 'S_{' + (i + 1) + '}(' + tt(w) + ')', x.to, { help: 'segenc', deps: [rn, prev].filter(Boolean), ph: segTxt(x.from), codes: (y) => (same(y, x.from) ? 'segOld' : glued(y) === glued(x.to) && y.length < x.to.length ? 'segMore' : '') })],
        { tk: { j, i } });
        nm.push([rn, sn, 'e' + k]);
        prev = sn;
      });
      M.names.push(nm);
      run.out.forEach((t) => ids.push({ t, dep: prev, j }));
    });
    const f = ids.map((x, i) => {
      const r = s.merges.findIndex((m) => m[0] + m[1] === x.t);
      const v = r < 0 ? s.base.indexOf(x.t) : A + r;
      return num('id' + (i + 1), R`\mathrm{id}_{` + (i + 1) + '}(' + tt(x.t) + ')', v, { help: 'id', deps: [x.dep].filter(Boolean), src: r < 0 ? null : r ? 'A + ' + r : 'A', tex: r < 0 ? null : 'A + ' + r, wrongs: r < 0 ? [{ v: v + 1, why: 'fromOne' }] : [{ v: r, why: 'noBase' }, { v: A + r + 1, why: 'fromOne' }] });
    });
    const C = s.words.reduce((a, w) => a + E.chars(w).length, 0);
    M.ids = ids.map((x, i) => ({ t: x.t, v: f[i].value, name: f[i].name, j: x.j }));
    f.push(num('T', 'T', ids.length, { help: 'ntok', deps: [...new Set(ids.map((x) => x.dep).filter(Boolean))], src: null, wrongs: [{ v: C, why: 'charsNot' }] }));
    f.push(num('q', 'q', C / ids.length, { help: 'cpt', src: C + '/T', tex: R`\frac{` + C + '}{T}', wrongs: [{ v: ids.length / C, why: 'flip' }] }));
    step('d', 'enc.d', 'B', (L) => L.tk.t.ids, f);
  }

  /* ================================= кодирование WordPiece ================================= */
  function buildWpEnc(p, D, U, KIT) {
    const s = p.wpenc;
    const { num, text, step } = kit(D, KIT);
    const M = { kind: p.kind, words: s.words, vocab: s.vocab, runs: [], names: [] };
    D.tok = M;
    s.words.forEach((w, j) => D.given.push(KIT.giv('w' + (j + 1), R`|` + tt(w) + '|', E.chars(w).length)));
    const ids = [];
    s.words.forEach((w, j) => {
      const run = E.encodeWp(w, s.vocab);
      M.runs.push(run);
      const nm = [];
      let pos = null;
      const pr = j ? R`^{\,\prime}` : '';
      run.steps.forEach((x, i) => {
        const k = (j + 1) + '_' + (i + 1);
        const [ln, tn, pn] = ['l' + k, 't' + k, 'i' + k];
        const shorter = x.tried.filter((q) => q.ok && q.l < x.l).map((q) => ({ v: q.l, why: 'short' }));
        const fields = [num(ln, R`\ell_{` + (i + 1) + '}' + pr, x.l, { help: 'mlen', deps: [pos].filter(Boolean), src: null, wrongs: shorter.concat(x.i && x.l ? [{ v: x.l + 2, why: 'hashLen' }] : []) }),
          text(tn, 't_{' + (i + 1) + '}' + pr, [x.t], { help: 'piece', deps: [ln, pos].filter(Boolean), ph: x.i ? '##…' : null, codes: (y) => (x.l && y.length === 1 && E.bare(y[0]) === E.bare(x.t) ? (x.i ? 'noHash' : 'badHash') : !x.l ? 'needUnk' : y.length === 1 && s.vocab.includes(y[0]) && E.bare(x.t).startsWith(E.bare(y[0])) ? 'short' : '') })];
        if (x.l) fields.push(num(pn, 'i_{' + (i + 1) + '}' + pr, x.i + x.l, { help: 'pos', src: pos ? pos + ' + ' + ln : ln, tex: pos ? 'i_{' + i + '}' + pr + R` + \ell_{` + (i + 1) + '}' + pr : R`\ell_{` + (i + 1) + '}' + pr, wrongs: x.i ? [{ v: x.l, why: 'noStart' }, { v: x.i + x.l + 2, why: 'hashLen' }] : [] }));
        step('w' + k, 'wpe.w', 'A' + (j + 1), (L) => L.tk.t.wpw(i + 1, w), fields, { tk: { j, i } });
        nm.push([ln, tn, x.l ? pn : null, 'w' + k]);
        pos = pn;
      });
      M.names.push(nm);
      run.out.forEach((t, i) => ids.push({ t, dep: run.unk ? nm[nm.length - 1][1] : nm[i][1], j }));
    });
    const f = s.words.map((w, j) => text('S' + (j + 1), 'S(' + tt(w) + ')', M.runs[j].out, {
      help: 'segwp', deps: M.names[j].map((q) => q[1]), codes: (y) => (M.runs[j].unk && y.length > 1 ? 'unkAll' : same(y.map(E.bare), M.runs[j].out.map(E.bare)) ? 'hashes' : ''),
    }));
    ids.forEach((x, i) => f.push(num('id' + (i + 1), R`\mathrm{id}_{` + (i + 1) + '}(' + tt(x.t) + ')', s.vocab.indexOf(x.t), { help: 'idv', deps: ['S' + (x.j + 1)], src: null, wrongs: [{ v: s.vocab.indexOf(x.t) + 1, why: 'fromOne' }] })));
    f.push(num('T', 'T', ids.length, { help: 'ntok', deps: s.words.map((_, j) => 'S' + (j + 1)), src: null }));
    M.ids = ids.map((x, i) => ({ t: x.t, v: s.vocab.indexOf(x.t), name: 'id' + (i + 1), j: x.j }));
    step('d', 'wpe.d', 'B', (L) => L.tk.t.wpd, f);
  }

  /* ================================= Unigram ================================= */
  function buildUni(p, D, U, KIT) {
    const s = p.unigram;
    const { num, text, choice, step } = kit(D, KIT);
    const Z = s.toks.reduce((a, q) => a + q.n, 0);
    const lat = E.lattice(s.word, s.toks);
    const pr = s.toks.map((q) => q.n / Z);
    const lp = pr.map(Math.log);
    const V = E.viterbi(lat, lp);
    const FB = E.forwardBackward(lat, pr);
    const L0 = lat.L;
    s.toks.forEach((q, k) => D.given.push(KIT.giv('n' + (k + 1), 'n_{' + tt(q.t) + '}', q.n)));
    const used = [...new Set(lat.arcs.map((a) => a.k))].sort((a, b) => a - b);
    const M = { kind: p.kind, word: s.word, toks: s.toks, lat, p: pr, lp, V, FB, Z, used, em: s.em };
    D.tok = M;
    const pT = (k) => 'p(' + tt(s.toks[k].t) + ')';
    const qT = (k) => R`\ln p(` + tt(s.toks[k].t) + ')';
    const f = [num('Z', 'Z', Z, { help: 'Z', src: s.toks.map((_, k) => 'n' + (k + 1)).join(' + '), tex: s.toks.map((q) => 'n_{' + tt(q.t) + '}').join(' + '), wrongs: [{ v: used.reduce((a, k) => a + s.toks[k].n, 0), why: 'onlyUsed' }] })];
    used.forEach((k) => {
      const nT = 'n_{' + tt(s.toks[k].t) + '}';
      f.push(num('p' + (k + 1), pT(k), pr[k], { help: 'p', guided: !s.em, src: 'n' + (k + 1) + '/Z', tex: R`\frac{` + nT + '}{Z}', wrongs: [{ v: 1 / pr[k], why: 'flip' }] }));
      f.push(num('q' + (k + 1), qT(k), lp[k], { help: 'lnp', src: 'ln(p' + (k + 1) + ')', srcFree: 'ln(n' + (k + 1) + '/Z)', tex: R`\ln\bigl(` + pT(k) + R`\bigr)`, texFree: R`\ln\frac{` + nT + '}{Z}', wrongs: [{ v: -lp[k], why: 'sign' }, { v: lp[k] / Math.LN10, why: 'log10' }, { v: lp[k] / Math.LN2, why: 'log2' }] }));
    });
    step('z', 'uni.z', 'A', (L) => L.tk.t.uniZ, f);
    // ---- Витерби
    M.names = [null];
    for (let j = 1; j <= L0; j++) {
      const arcs = lat.arcs.filter((a) => a.j === j && V.best[a.i] > -Infinity);
      const ff = [];
      const cand = [];
      const bT = (i) => 'b_{' + i + '}';
      arcs.forEach((a) => {
        const src = a.i ? 'b' + a.i + ' + q' + (a.k + 1) : 'q' + (a.k + 1);
        const tex = a.i ? bT(a.i) + ' + ' + qT(a.k) : qT(a.k);
        const un = 'u' + j + '_' + a.i;
        cand.push({ a, src, tex, name: un, v: V.best[a.i] + lp[a.k] });
        if (arcs.length > 1) ff.push(num(un, 'u_{' + a.i + R`\to ` + j + '}', V.best[a.i] + lp[a.k], { help: 'cand', guided: true, src, tex, wrongs: a.i ? [{ v: lp[a.k], why: 'noPrev' }] : [] }));
      });
      const w = V.back[j];
      const win = cand.find((c) => c.a === w);
      if (arcs.length > 1) {
        ff.push(choice('k' + j, 't_{' + j + '}', w.t, arcs.map((a) => a.t), { help: 'last', deps: cand.map((c) => c.name).concat(cand.flatMap((c) => c.src.split(' + '))), show: tt(w.t), wrongs: arcs.filter((a) => a !== w).map((a) => ({ v: a.t, why: 'notMaxP' })) }));
      }
      ff.push(num('b' + j, bT(j), V.best[j], { help: 'bestj', src: arcs.length > 1 ? win.name : win.src, srcFree: win.src, tex: arcs.length > 1 ? R`\max\{` + cand.map((c) => 'u_{' + c.a.i + R`\to ` + j + '}').join(R`,\ `) + R`\}` : win.tex, texFree: arcs.length > 1 ? R`\max\{` + cand.map((c) => c.tex).join(R`,\ `) + R`\}` : win.tex, deps: arcs.length > 1 ? cand.map((c) => c.name) : [], wrongs: cand.filter((c) => c !== win).map((c) => ({ v: c.v, why: 'notMaxP' })) }));
      M.names[j] = { cand, best: 'b' + j, pick: arcs.length > 1 ? 'k' + j : null, key: 'v' + j };
      step('v' + j, 'uni.v', 'B', (L) => L.tk.t.uniV(j, E.chars(s.word).slice(0, j).join('')), ff, { tk: { j } });
    }
    const seg = V.path.map((a) => a.t);
    const picks = V.path.map((a) => (M.names[a.j].pick ? 'k' + a.j : 'b' + a.j));
    step('b', 'uni.b', 'C', (L) => L.tk.t.uniB, [
      text('S', 'S(' + tt(s.word) + ')', seg, { help: 'segu', deps: picks }),
      num('P', 'P(S)', Math.exp(V.best[L0]), { help: 'P', src: 'exp(b' + L0 + ')', tex: 'e^{b_{' + L0 + '}}', wrongs: [{ v: V.best[L0], why: 'isLog' }] })]);
    if (!s.em) return;
    // ---- все разбиения: суммы слева, справа, ожидаемые числа
    const aT = (i) => R`\alpha_{` + i + '}';
    const hT = (i) => R`\beta_{` + i + '}';
    const fa = [];
    for (let j = 1; j <= L0; j++) {
      const q = lat.arcs.filter((a) => a.j === j);
      fa.push(num('a' + j, aT(j), FB.al[j], { help: 'alpha', src: q.map((a) => (a.i ? 'a' + a.i + '*' : '') + 'p' + (a.k + 1)).join(' + '), tex: q.map((a) => (a.i ? aT(a.i) + R`\,` : '') + pT(a.k)).join(' + '), wrongs: q.length > 1 ? [{ v: Math.max(...q.map((a) => FB.al[a.i] * pr[a.k])), why: 'maxNotSum' }] : [] }));
    }
    step('f', 'uni.f', 'D', (L) => L.tk.t.uniF, fa);
    const fb = [];
    for (let i = L0 - 1; i >= 1; i--) {
      const q = lat.arcs.filter((a) => a.i === i);
      fb.push(num('h' + i, hT(i), FB.be[i], { help: 'beta', src: q.map((a) => 'p' + (a.k + 1) + (a.j < L0 ? '*h' + a.j : '')).join(' + '), tex: q.map((a) => pT(a.k) + (a.j < L0 ? R`\,` + hT(a.j) : '')).join(' + ') }));
    }
    if (fb.length) step('g', 'uni.g', 'D', (L) => L.tk.t.uniG, fb);
    const eT = (k) => R`\bar c(` + tt(s.toks[k].t) + ')';
    const fc = used.map((k) => {
      const q = lat.arcs.filter((a) => a.k === k);
      const one = (a, S) => [a.i ? S.a(a.i) : null, S.p(k), a.j < L0 ? S.h(a.j) : null].filter(Boolean);
      const src = q.map((a) => one(a, { a: (i) => 'a' + i, p: (x) => 'p' + (x + 1), h: (i) => 'h' + i }).join('*')).join(' + ');
      const tex = q.map((a) => one(a, { a: aT, p: pT, h: hT }).join(R`\,`)).join(' + ');
      return num('e' + (k + 1), eT(k), FB.e[k], { help: 'ecount', src: (q.length > 1 ? '(' + src + ')' : src) + '/a' + L0, tex: R`\frac{` + tex + '}{' + aT(L0) + '}', wrongs: [{ v: FB.e[k] * FB.Z, why: 'noZ' }] });
    });
    const Es = used.reduce((a, k) => a + FB.e[k], 0);
    fc.push(num('X', 'E', Es, { help: 'esum', src: used.map((k) => 'e' + (k + 1)).join(' + '), tex: used.map(eT).join(' + ') }));
    step('c', 'uni.c', 'D', (L) => L.tk.t.uniC, fc);
    step('n', 'uni.n', 'D', (L) => L.tk.t.uniN, used.map((k) => num('y' + (k + 1), "p'(" + tt(s.toks[k].t) + ')', FB.e[k] / Es, { help: 'newp', src: 'e' + (k + 1) + '/X', tex: R`\frac{` + eT(k) + '}{E}', wrongs: [{ v: FB.e[k], why: 'noNorm' }] })));
  }

  /* ================================= UTF-8 ================================= */
  function buildU8(p, D, U, KIT) {
    const { num, text, step } = kit(D, KIT);
    const ch = E.chars(p.utf8.text);
    const M = { kind: p.kind, chars: ch.map((c, k) => ({ c, U: c.codePointAt(0), u: E.utf8(c.codePointAt(0)), k })) };
    D.tok = M;
    const one = ch.length === 1;
    const ix = (k) => (one ? '' : (k + 1));
    M.chars.forEach((x, k) => {
      const i = k + 1;
      const Ut = one ? 'U' : 'U_{' + i + '}';
      D.given.push(KIT.giv('U' + i, Ut, x.U));
      const { n, parts, bytes, lead, hex } = x.u;
      const sub = (l) => '_{' + (one ? l : i + (l ? ',' + l : '')) + '}';
      const f = [num('m' + i, 'n' + (one ? '' : '_{' + i + '}'), n, { help: 'nb', deps: ['U' + i], src: null, wrongs: [{ v: 1, why: 'oneByte' }] })];
      // деление на 64: частное и остаток, от младших бит к старшим
      const qn = [];
      let cur = x.U;
      let cn = Ut;
      let cs = 'U' + i;
      for (let l = n; l >= 2; l--) {
        const q = Math.floor(cur / 64);
        const nm = 'q' + i + '_' + (l - 1);
        const lh = 'q' + sub(l - 1);
        f.push(num(nm, lh, q, { help: 'quot', guided: true, deps: [cs], src: null, tex: R`\left\lfloor ` + cn + R`/64\right\rfloor`, wrongs: [{ v: cur / 64, why: 'noFloor' }, { v: cur % 64, why: 'remNot' }] }));
        qn[l] = { nm, lh, cn, cs, r: cur % 64 };
        cur = q;
        cn = lh;
        cs = nm;
      }
      for (let l = 1; l <= n; l++) {
        const nm = 'B' + i + '_' + l;
        const lh = 'B' + sub(l);
        if (n === 1) f.push(num(nm, lh, bytes[0], { help: 'ascii', src: 'U' + i, tex: Ut }));
        else if (l === 1) f.push(num(nm, lh, bytes[0], { help: 'lead', src: lead + ' + ' + qn[2].nm, srcFree: null, tex: lead + ' + ' + qn[2].lh, texFree: lead + R` + \left\lfloor ` + Ut + '/64' + (n > 2 ? '^{' + (n - 1) + '}' : '') + R`\right\rfloor`, deps: ['U' + i, 'm' + i], wrongs: [{ v: parts[0], why: 'noPrefix' }, { v: 128 + parts[0], why: 'contPrefix' }] }));
        else f.push(num(nm, lh, bytes[l - 1], { help: 'cont', src: '128 + ' + qn[l].cs + ' - 64*' + qn[l].nm, srcFree: null, tex: '128 + (' + qn[l].cn + ' - 64' + R`\,` + qn[l].lh + ')', texFree: l === n ? '128 + (' + Ut + R` \bmod 64)` : R`128 + \bigl(\left\lfloor ` + Ut + '/64' + (n - l > 1 ? '^{' + (n - l) + '}' : '') + R`\right\rfloor \bmod 64\bigr)`, deps: ['U' + i], wrongs: [{ v: parts[l - 1], why: 'noPrefix' }, { v: lead + parts[l - 1], why: 'leadPrefix' }] }));
      }
      f.push(Object.assign(text('x' + i, 'H' + (one ? '' : '_{' + i + '}'), hex.split(' '), { help: 'hex', deps: bytes.map((_, l) => 'B' + i + '_' + (l + 1)), ph: n > 1 ? 'C3 A9' : '41', codes: (y) => (same(y.map((z) => z.replace(/^0x/i, '')), bytes.map(String)) ? 'decNot' : '') }), {
        match(src) {
          const y = readSeg(src).map((z) => z.replace(/^0x/i, '').toUpperCase());
          const all = y.join('').match(/../g) || [];
          if (all.join(' ') === hex && y.join('').length === 2 * n) return true;
          if (same(y, bytes.map(String))) return 'decNot';
          return same(all.slice().reverse(), hex.split(' ')) && n > 1 ? 'orderB' : '';
        },
      }));
      step('c' + i, 'u8.c', 'A' + i, (L) => L.tk.t.u8(x.c, x.U), f, { tk: { k } });
    });
    const S = M.chars.reduce((a, x) => a + x.u.n, 0);
    step('e', 'u8.e', 'B', (L) => L.tk.t.u8e, [
      num('T', 'T', S, { help: 'btot', src: M.chars.map((_, k) => 'm' + (k + 1)).join(' + '), tex: M.chars.map((_, k) => 'n' + (one ? '' : '_{' + (k + 1) + '}')).join(' + '), wrongs: one ? [] : [{ v: ch.length, why: 'charsNot' }] }),
      num('d', R`\bar n`, S / ch.length, { help: 'bpc', src: 'T/' + ch.length, tex: R`\frac{T}{` + ch.length + '}', wrongs: S === ch.length ? [] : [{ v: ch.length / S, why: 'flip' }] })]);
  }

  /* ================================= общий плагин ================================= */
  const BUILD = { bpe: buildTrain, wptrain: buildTrain, bpeenc: buildEnc, wpenc: buildWpEnc, unigram: buildUni, utf8: buildU8 };
  function build(p, D, U, KIT) {
    D.lhs = {}; // имя величины → её обозначение: формулы следующих шагов ссылаются на прежние
    BUILD[p.kind](p, D, U, KIT);
    const names = new Set(D.given.map((g) => g.name));
    D.steps.forEach((s) => s.fields.forEach((f) => names.add(f.name)));
    D.steps.forEach((s) => s.fields.forEach((f) => { f.deps = [...new Set((f.deps || []).filter((x) => names.has(x)))]; }));
  }

  /* ------------------------------------ проверка задачи ------------------------------------ */
  const LETTER = /^[\p{L}\p{N}‘’'ʻʼ-]+$/u;
  const int = (v, a, b) => { const x = Math.round(Number(v)); return Number.isFinite(x) && x >= a && x <= b ? x : null; };
  const wordOk = (w, n) => typeof w === 'string' && LETTER.test(w) && E.chars(w).length <= n;
  function validate(r, p, errors, lang, KIT) {
    const k = p.kind;
    const V = MC.tokTexts.V[lang] || MC.tokTexts.V.ru;
    const q0 = r[k] || r.tok || {};
    const q = q0.ru ? q0[lang] || q0.ru : q0; // во встроенном наборе слова могут быть свои у каждого языка
    const wordOf = (x) => String(x && typeof x === 'object' ? x.w : x).trim().normalize('NFC');
    const bad = (m) => { if (!errors.includes(m)) errors.push(m); };
    if (k === 'bpe' || k === 'wptrain') {
      const words = (Array.isArray(q.words) ? q.words : []).map((x) => ({ w: String((x || {}).w || '').trim().normalize('NFC'), n: int((x || {}).n, 1, LIM.freq) }));
      const K = int(q.K, 1, k === 'bpe' ? LIM.K : 2);
      if (!words.length || words.length > LIM.words || words.some((x) => !wordOk(x.w, LIM.len) || x.n === null) || new Set(words.map((x) => x.w)).size < words.length) bad(V.words(LIM.words, LIM.len));
      if (K === null) bad(V.K(k === 'bpe' ? LIM.K : 2));
      if (errors.length) return;
      const o = k === 'bpe' ? { words, K, end: !!q.end } : { words, K };
      const T = E.train(words, K, { how: k === 'bpe' ? 'bpe' : 'wp', end: o.end });
      const lim = k === 'bpe' ? LIM.pairs : LIM.wpPairs;
      if (!T || T.slice(0, K).some((s) => s.best.n < 1)) bad(V.noPairs);
      else if (T[0].pairs.length > lim) bad(V.pairs(lim));
      else if (T[0].pairs.length < 2) bad(V.few);
      else p[k] = o;
    } else if (k === 'bpeenc') {
      const base = (Array.isArray(q.base) ? q.base : []).map((x) => String(x));
      const merges = (Array.isArray(q.merges) ? q.merges : []).map((m) => (Array.isArray(m) ? m : String(m).trim().split(/\s+/)).map(String));
      const words = (Array.isArray(q.words) ? q.words : []).map(wordOf);
      const end = !!q.end;
      if (!base.length || base.length > LIM.base || base.some((c) => E.chars(c).length !== 1 || !(LETTER.test(c) || c === '_')) || new Set(base).size < base.length || (end && !base.includes('_')) || (!end && base.includes('_'))) bad(V.base(LIM.base));
      if (!merges.length || merges.length > LIM.merges || merges.some((m) => m.length !== 2)) bad(V.merges(LIM.merges));
      if (!words.length || words.length > 2 || words.some((w) => !wordOk(w, 10))) bad(V.wordsE(10));
      if (errors.length) return;
      const have = new Set(base);
      merges.forEach(([a, b]) => { if (!have.has(a) || !have.has(b) || have.has(a + b)) bad(V.mergeBad(a + ' ' + b)); have.add(a + b); });
      words.forEach((w) => E.chars(w).forEach((c) => { if (!base.includes(c)) bad(V.unkChar(c)); }));
      if (errors.length) return;
      const n = words.map((w) => E.encodeBpe(w, merges, end).steps.length);
      if (n.some((x) => !x) || n.reduce((a, b) => a + b, 0) > 9) bad(V.encSteps);
      else p[k] = { base, merges, words, end };
    } else if (k === 'wpenc') {
      const vocab = (Array.isArray(q.vocab) ? q.vocab : []).map((x) => String(x).trim());
      const words = (Array.isArray(q.words) ? q.words : []).map(wordOf);
      if (vocab.length < 3 || vocab.length > LIM.vocab || !vocab.includes('[UNK]') || vocab.some((t) => t !== '[UNK]' && !wordOk(E.bare(t), 10)) || new Set(vocab).size < vocab.length) bad(V.vocab(LIM.vocab));
      if (!words.length || words.length > 2 || words.some((w) => !wordOk(w, 12))) bad(V.wordsE(12));
      if (errors.length) return;
      if (words.reduce((a, w) => a + E.encodeWp(w, vocab).steps.length, 0) > 8) bad(V.encSteps);
      else p[k] = { vocab, words };
    } else if (k === 'unigram') {
      const toks = (Array.isArray(q.toks) ? q.toks : []).map((x) => ({ t: String((x || {}).t || '').trim().normalize('NFC'), n: int((x || {}).n, 1, LIM.count) }));
      const word = String(q.word || '').trim().normalize('NFC');
      if (toks.length < 2 || toks.length > LIM.toks || toks.some((x) => !wordOk(x.t, LIM.uniLen) || x.n === null) || new Set(toks.map((x) => x.t)).size < toks.length) bad(V.toks(LIM.toks));
      if (!wordOk(word, LIM.uniLen) || E.chars(word).length < 2) bad(V.uword(LIM.uniLen));
      if (errors.length) return;
      E.chars(word).forEach((c) => { if (!toks.some((x) => x.t === c)) bad(V.single(c)); });
      if (errors.length) return;
      const lat = E.lattice(word, toks);
      const Z = toks.reduce((a, x) => a + x.n, 0);
      const lp = toks.map((x) => Math.log(x.n / Z));
      const vt = E.viterbi(lat, lp);
      const tie = vt.best.some((b, j) => j && lat.arcs.filter((a) => a.j === j && Math.abs(vt.best[a.i] + lp[a.k] - b) < 1e-3).length > 1);
      if (new Set(lat.arcs.map((a) => a.k)).size > LIM.fit) bad(V.fit(LIM.fit));
      else if (lat.arcs.length <= lat.L) bad(V.noChoice);
      else if (tie) bad(V.tie);
      else p[k] = { toks, word, em: !!q.em };
    } else {
      const t = String(q.text || '').normalize('NFC');
      const c = E.chars(t);
      if (!c.length || c.length > LIM.chars || c.some((x) => /[\s\p{C}\p{M}]/u.test(x))) bad(V.text(LIM.chars));
      else p[k] = { text: t };
    }
  }
  /** Ответы модели, которые сверяет validate ядра: out — главное число, grad — список. */
  function answers(D) {
    const M = D.tok;
    if (M.kind === 'bpe') return [['out', M.stages[M.K].N], ['grad', M.stages.slice(1, M.K + 1).map((s) => s.N)]];
    if (M.kind === 'wptrain') return [['out', M.stages[0].best.score], ['grad', M.stages.slice(0, M.K).map((s) => s.best.score)]];
    if (M.kind === 'bpeenc' || M.kind === 'wpenc') return [['out', M.ids.length], ['grad', M.ids.map((x) => x.v)]];
    if (M.kind === 'unigram') return [['out', M.V.best[M.lat.L]], ['grad', M.V.best.slice(1)]];
    return [['out', M.chars.reduce((a, x) => a + x.u.n, 0)], ['grad', M.chars.flatMap((x) => x.u.bytes)]];
  }
  const trainable = (k) => k === 'bpe' || k === 'wptrain';
  const more = {
    max: () => LIM.more,
    steps: (p) => p[p.kind].K,
    can: (p, U) => {
      const T = E.train(p[p.kind].words, U, { how: p.kind === 'bpe' ? 'bpe' : 'wp', end: p[p.kind].end });
      return !!T && T[U - 1].best.n >= 2;
    },
  };
  const X = () => MC.tokTexts;
  const plugin = (k) => {
    const o = {
      kind: k, single: true, build, validate, answers,
      statement: (p, lang, KIT) => X().statement(p, lang, KIT), explain: (p, s, lang, KIT) => X().explain(p, s, lang, KIT), howto: (p, lang) => X().howto(p, lang),
      summary: (p, lang, KIT) => X().summary(p, lang, KIT), sheet: (p, lang) => MC.tokSheet.sheet(p, lang),
    };
    if (trainable(k)) Object.assign(o, { more, moreNote: (p, lang) => X().moreNote(p, lang) });
    return o;
  };
  MC.nnArch = MC.nnArch || {};
  KINDS.forEach((k) => { MC.nnArch[k] = plugin(k); });
  MC.tok = { KINDS, LIM, tt, segTex, segTxt, readSeg, cTex, pairTxt, trainable, dataOf: (p) => MC.tokenizerTrainer._pure.data(p) };
})(typeof window !== 'undefined' ? window : globalThis);
