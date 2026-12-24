/* =====================================================================================
 * Тренажёр «Предел»: величины (MC.limitQ) — кликабельные обозначения в формулах и карточка каждой величины.
 *
 *   graph(p)            — {list, at: имя → величина, deps: имя → [имена], uses: имя → [имена]}: что из чего считается;
 *   mark(tex, ctx)      — обернуть в формуле каждую известную величину (\htmlData{nn=имя}{…});
 *   info(p, имя, lang, K) — карточка: что это, значение, откуда берётся, из чего складывается, где используется.
 * Подключается к MC.nnSym (trainers/neural-net/symbols.js) через ADAPT[kind]; разбор (walk.js) и
 * рисунок (views.js) берут связи отсюда же.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const E = MC.limit;
  const T = MC.limitTexts;
  const ix = T.ix;
  const LG = ['ru', 'en', 'uz'];
  const core = () => MC.limitTrainer._pure;

  /* ------------------------------------ связи ------------------------------------ */
  const CACHE = new WeakMap();
  function graph(p) {
    const D = E.dataOf(p);
    if (CACHE.has(D)) return CACHE.get(D);
    const at = new Map();
    D.given.forEach((g) => at.set(g.name, { name: g.name, tex: g.tex, value: g.value, given: true, step: null, f: null }));
    D.steps.forEach((s) => s.fields.forEach((f) => at.set(f.name, { name: f.name, tex: f.lhs, value: f.value, given: false, step: s.key, type: f.type, f })));
    const deps = new Map();
    const uses = new Map([...at.keys()].map((k) => [k, []]));
    at.forEach((q, k) => {
      const src = q.f ? String(q.f.src || '').match(/[A-Za-z]+\d*(?:_\d+)?/g) || [] : [];
      const d = [...new Set((q.f ? q.f.deps : []).concat(src.filter((x) => at.has(x))))].filter((x) => x !== k);
      deps.set(k, d);
      d.forEach((x) => uses.get(x).push(k));
    });
    const G = { D, list: [...at.values()], at, deps, uses };
    CACHE.set(D, G);
    return G;
  }
  /** Все величины, от которых зависит name (up = true — которые зависят от неё). */
  function reach(G, name, up) {
    const out = new Set();
    const go = (k) => (up ? G.uses : G.deps).get(k).forEach((x) => { if (!out.has(x)) { out.add(x); go(x); } });
    go(name);
    return out;
  }

  /* ------------------------------------ разметка формул ------------------------------------ */
  const DICT = new WeakMap();
  function dict(p) {
    const G = graph(p);
    if (!DICT.has(G)) DICT.set(G, G.list.filter((q) => q.tex).map((q) => [q.tex, q.name]).sort((a, b) => b[0].length - a[0].length));
    return DICT.get(G);
  }
  const isL = (c) => /[A-Za-z]/.test(c || '');
  const close = (s, i) => { // индекс парной скобки к s[i] === '{'
    let d = 0;
    for (let k = i; k < s.length; k++) {
      if (s[k] === '\\') { k++; continue; }
      if (s[k] === '{') d++;
      else if (s[k] === '}' && !--d) return k;
    }
    return -1;
  };
  function hitAt(S, i, list) {
    for (const [t, name] of list) {
      if (!S.startsWith(t, i)) continue;
      const nx = S[i + t.length];
      if (isL(t[0]) && (isL(S[i - 1]) || S[i - 1] === '\\')) continue;
      if (isL(t[t.length - 1]) && (isL(nx) || nx === '_' || nx === '(' || nx === "'")) continue;
      if (/^[a-z]$/i.test(t) && /[\^_]\{?$/.test(S.slice(0, i))) continue; // буква в индексе — часть чужого имени
      return [t, name];
    }
    return null;
  }
  function mark(src, c) {
    const S = String(src || '');
    const list = dict(c.p);
    let out = '';
    let i = 0;
    while (i < S.length) {
      const h = hitAt(S, i, list);
      if (h) {
        const w = '\\htmlData{nn=' + h[1] + '}{' + h[0] + '}';
        out += /(\\[A-Za-z]+|[\^_])\s*$/.test(out) && !/\\(?:ln|cdot|quad|to|in|notin|bigl|bigr|left|right|,)\s*$/.test(out) ? '{' + w + '}' : w;
        i += h[0].length;
        continue;
      }
      const m = /^\\(?:text[a-z]*|mathrm|operatorname)\{/.exec(S.slice(i, i + 20));
      const e = m ? close(S, i + m[0].length - 1) : -1;
      if (e > 0) { out += S.slice(i, e + 1); i = e + 1; continue; }
      const cmd = /^\\(?:[A-Za-z]+|.)/.exec(S.slice(i, i + 24));
      if (cmd) { out += cmd[0]; i += cmd[0].length; continue; }
      out += S[i++];
    }
    return out;
  }
  const ctxOf = (p, t) => ({ ad: ADAPT, p, t: t || 0 });

  /* ------------------------------------ карточка ------------------------------------ */
  const GIV = {
    a: [['Точка', 'К этому числу приближается аргумент. Сам он ей не равен.'], ['The point', 'The argument approaches this number. It is never equal to it.'], ['Nuqta', 'Argument shu songa yaqinlashadi. Uning o‘zi bu songa teng emas.']],
    h: [['Шаг', 'Насколько аргумент отстоит от точки. Чем меньше шаг, тем ближе к пределу.'], ['The shift', 'How far the argument is from the point. The smaller the shift, the closer to the limit.'], ['Siljish', 'Argument nuqtadan qancha uzoqda. Siljish qancha kichik bo‘lsa, limitga shuncha yaqin.']],
    eps: [['Точность', 'Насколько значениям позволено отличаться от предела. Её выбираем не мы.'], ['The accuracy', 'How much the values may differ from the limit. It is not we who choose it.'], ['Aniqlik', 'Qiymatlar limitdan qancha farq qilishi mumkin. Uni biz tanlamaymiz.']],
  };
  const INIT = ['Дано в условии.', 'Given in the statement.', 'Shartda berilgan.'];
  const plain = (s) => String(s).replace(/\s*\$[^$]*\$/g, '').trim();
  const helpOf = (f, lang) => T.FHELP[lang][f.help] || {};
  function kindOf(name, lang, p) {
    const q = graph(p).at.get(name);
    if (!q) return name;
    return q.given ? GIV[name.replace(/\d+$/, '')][ix(lang)][0] : plain(helpOf(q.f, LG[ix(lang)]).t || name);
  }
  function info(p, name, lang, K) {
    const G = graph(p);
    const q = G.at.get(name);
    if (!q) return null;
    const lg = LG[ix(lang)];
    const kit = K || core().KIT;
    const out = { key: name, name: q.tex, kind: kindOf(name, lang, p), what: '', value: null, shape: null, step: q.step, iter: null, from: [], parts: G.deps.get(name), used: G.uses.get(name), concepts: [], notes: [], tag: 'x' };
    if (q.given) {
      out.what = GIV[name.replace(/\d+$/, '')][ix(lang)][1];
      out.value = kit.ntex(q.value, lang, 4);
      out.notes.push(INIT[ix(lang)]);
      return out;
    }
    const f = q.f;
    const h = helpOf(f, lg);
    out.what = h.what || '';
    out.value = f.type === 'num' ? kit.ntex(q.value, lang, 4) : f.show;
    if (h.rule) out.from.push(h.rule);
    const line = MC.limitSheet.linesOf(p, q.step, lang).find((l) => l.name === name);
    if (line) {
      const short = q.tex + ' = ' + out.value;
      if (line.tex !== short) out.from.push(line.tex);
      line.more.filter((m) => m.tex).slice(0, 8).forEach((m) => { if (!out.from.includes(m.tex)) out.from.push(m.tex); });
      out.concepts = line.c.slice();
    }
    if (h.err) out.notes.push(h.err);
    return out;
  }
  const nameTex = (p, name) => { const q = graph(p).at.get(name); return q ? q.tex : name; };

  const ADAPT = { mark, ctxOf, info, nameTex, kindOf };
  if (MC.nnSym) E.KINDS.forEach((k) => { MC.nnSym.ADAPT[k] = ADAPT; });
  MC.limitQ = { graph, reach, mark, ctxOf, info, nameTex, kindOf, ADAPT };
})(typeof window !== 'undefined' ? window : globalThis);
