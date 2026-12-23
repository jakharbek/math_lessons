/* =====================================================================================
 * Тренажёр «Токенизатор»: величины (MC.tokQ) — кликабельные обозначения в формулах и карточка каждой величины.
 *
 *   graph(p)            — {list, at: имя → величина, deps: имя → [имена], uses: имя → [имена]}: что из чего считается;
 *   mark(tex, ctx)      — обернуть в формуле каждую известную величину (\htmlData{nn=имя}{…});
 *   info(p, имя, lang, K) — карточка: что это, значение, откуда берётся, из чего складывается, где используется.
 * Подключается к MC.nnSym (trainers/neural-net/symbols.js) через ADAPT[kind]; «Что от чего зависит» (dep.js) и
 * рисунки (views.js, net3d.js) берут связи отсюда же.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const TK = MC.tok;
  const T = MC.tokTexts;
  const ix = T.ix;
  const LG = ['ru', 'en', 'uz'];
  const core = () => MC.tokenizerTrainer._pure;

  /* ------------------------------------ связи ------------------------------------ */
  const CACHE = new WeakMap();
  function graph(p) {
    const D = TK.dataOf(p);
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
      if (S.startsWith('^{\\,\\prime}', i + t.length)) continue; // та же буква другого слова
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
    c: [['Частота слова', 'Сколько раз слово встретилось в корпусе. Любой счёт по тексту берёт слово столько раз.'], ['Word frequency', 'How many times the word occurs in the corpus. Every count over the text takes the word that many times.'], ['So‘z chastotasi', 'So‘z korpusda necha marta uchragan. Matn bo‘yicha har bir sanoq so‘zni shuncha marta oladi.']],
    A: [['Размер алфавита', 'Сколько отдельных символов в словаре. Их номера идут первыми, номера слияний — после.'], ['Alphabet size', 'How many single symbols the vocabulary has. Their ids go first, the ids of merges after them.'], ['Alifbo hajmi', 'Lug‘atda nechta alohida belgi bor. Ularning raqamlari birinchi, birlashtirishlarniki keyin turadi.']],
    w: [['Длина слова', 'Сколько букв в слове. Кусок не может быть длиннее остатка слова.'], ['Word length', 'How many letters the word has. A piece cannot be longer than the rest of the word.'], ['So‘z uzunligi', 'So‘zda nechta harf bor. Bo‘lak so‘z qoldig‘idan uzun bo‘la olmaydi.']],
    n: [['Частота токена', 'Сколько раз токен встретился при прошлом разборе корпуса. Из частот получаются вероятности.'], ['Token count', 'How many times the token occurred in the previous pass over the corpus. Probabilities come from the counts.'], ['Token chastotasi', 'Token korpusning oldingi tahlilida necha marta uchragan. Ehtimolliklar chastotalardan olinadi.']],
    U: [['Номер символа в Юникоде', 'Целое число, которым Юникод обозначает этот символ.'], ['Unicode number of the character', 'The integer Unicode uses for this character.'], ['Belgining Unicode raqami', 'Unicode bu belgini ifodalaydigan butun son.']],
  };
  const INIT = ['Дано в условии.', 'Given in the statement.', 'Shartda berilgan.'];
  const TAG = { v0: 'V', n0: 'N', nt: 'N', vt: 'V' };
  const plain = (s) => String(s).replace(/\s*\$[^$]*\$/g, '').trim();
  const helpOf = (f, lang) => T.FHELP[lang] ? T.FHELP[lang][f.help] || {} : T.tables.FHELP[lang][f.help] || {};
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
    const line = MC.tokSheet.linesOf(p, q.step, lang).find((l) => l.name === name);
    if (line) {
      const short = q.tex + ' = ' + out.value;
      if (line.tex !== short) out.from.push(line.tex);
      line.more.filter((m) => m.tex).slice(0, 8).forEach((m) => { if (!out.from.includes(m.tex)) out.from.push(m.tex); });
      out.concepts = line.c.slice();
    }
    if (h.err) out.notes.push(h.err);
    out.tag = TAG[f.help] || 'x';
    return out;
  }
  const nameTex = (p, name) => { const q = graph(p).at.get(name); return q ? q.tex : name; };

  const ADAPT = { mark, ctxOf, info, nameTex, kindOf };
  if (MC.nnSym) TK.KINDS.forEach((k) => { MC.nnSym.ADAPT[k] = ADAPT; });
  MC.tokQ = { graph, reach, mark, ctxOf, info, nameTex, kindOf, ADAPT };
})(typeof window !== 'undefined' ? window : globalThis);
