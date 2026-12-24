/* =====================================================================================
 * Тренажёр «Предел» — плагин ядра MC.bpTrainer.make: двенадцать форматов задач (MC.nnArch.<kind>).
 *
 *   look    {f, a}            — приблизиться числами: таблица слева и справа, односторонние пределы, предел
 *   algebra {f, a}            — 0/0: разложить на множители или умножить на сопряжённое
 *   sides   {l, r, c, a}      — кусочная функция: пределы слева и справа, тип точки; буква k — найти её из непрерывности
 *   infty   {f, a: ±inf}      — отношение на бесконечности и ∞ − ∞ с корнем: старшие члены
 *   trig    {f}               — x → 0: замечательные пределы и эквивалентные
 *   expo    {base, pow, a}    — 1^∞: предел e^{lim u·v}
 *   lhop    {f, a}            — правило Лопиталя: проверка вида перед каждым шагом
 *   eps     {f, a, eps}       — определение ε–δ для многочлена не выше второй степени
 *   seq     {f, eps}          — последовательность a_n: предел и номер N(ε), подпоследовательности
 *   dq      {f, a}            — производная по определению: предел разностного отношения
 *   path    {f, paths}        — функция двух переменных: пределы вдоль путей
 *   squeeze {m, g, lo, hi, a} — теорема о двух милиционерах
 *
 * Всё, кроме самих данных, выводит движок (series.js): вид неопределённости, множители, главные члены, пределы. build кладёт
 * величины в D.steps, а модель для рисунков — в D.lm. Поле type: 'text' — ответ-предел (число, ∞, «нет») или формула
 * (сверяется в случайных точках). Тексты — steptext.js, help.js, texts.js.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const X = MC.expr;
  const S = MC.limSeries;
  const R = String.raw;
  const LG = ['ru', 'en', 'uz'];
  const KINDS = ['look', 'algebra', 'sides', 'infty', 'trig', 'expo', 'lhop', 'eps', 'seq', 'dq', 'path', 'squeeze'];
  const LIM = { src: 80, rounds: 3, paths: 3, N: 1e5, point: 100, eps: [1e-4, 2] };
  const N = (v) => ({ t: 'num', v });
  const wrap = (n) => (/^(num|var|const|fn|paren)$/.test(n.t) ? n : { t: 'paren', a: n });
  const V1 = (n) => ({ t: 'var', n });
  const bin = (t, a, b) => ({ t, a, b });
  const ev = (ast, v) => X.evaluate(ast, v);
  const peel = S.peel;

  /* ------------------------------------ многочлены: [c₀, c₁, …] ------------------------------------ */
  const trim = (p) => { const q = p.map((c) => (Math.abs(c) < 1e-10 ? 0 : c)); while (q.length > 1 && q[q.length - 1] === 0) q.pop(); return q; };
  const pAdd = (a, b, k = 1) => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => (a[i] || 0) + k * (b[i] || 0)));
  const pMul = (a, b) => { const r = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { r[i + j] += x * y; })); return trim(r); };
  const pVal = (p, x) => p.reduceRight((s, c) => s * x + c, 0);
  /** Деление на (x − a): частное; остаток должен быть нулём. */
  const pDiv = (p, a) => { const q = []; let s = 0; for (let i = p.length - 1; i > 0; i--) { s = s * a + p[i]; q[i - 1] = s; } return trim(q.length ? q : [0]); };
  function pMod(a, b) { // остаток от деления многочленов
    const r = a.slice();
    while (r.length >= b.length && r.some((c) => Math.abs(c) > 1e-9)) {
      const k = r[r.length - 1] / b[b.length - 1];
      const s = r.length - b.length;
      b.forEach((c, i) => { r[i + s] -= k * c; });
      r.pop();
    }
    return trim(r.length ? r.map((c) => (Math.abs(c) < 1e-9 ? 0 : c)) : [0]);
  }
  const pZero = (p) => p.every((c) => c === 0);
  function pQuot(a, b) {
    const r = a.slice();
    const q = new Array(Math.max(1, a.length - b.length + 1)).fill(0);
    for (let s = a.length - b.length; s >= 0; s--) { const k = r[s + b.length - 1] / b[b.length - 1]; q[s] = k; b.forEach((c, i) => { r[i + s] -= k * c; }); }
    return trim(q);
  }
  function reduce(P, Q) {
    let [a, b] = [P, Q];
    while (!pZero(b)) { const m = pMod(a, b); a = b; b = m; }
    if (a.length > 1) { P = pQuot(P, a); Q = pQuot(Q, a); }
    const all = P.concat(Q).filter((c) => c);
    // общий числовой множитель: делаем коэффициенты целыми и взаимно простыми
    for (let d = 1; d <= 60; d++) {
      const l = Q[Q.length - 1] / d;
      if (all.every((c) => Math.abs(c / l - Math.round(c / l)) < 1e-7)) { P = P.map((c) => Math.round(c / l)); Q = Q.map((c) => Math.round(c / l)); break; }
    }
    const g = P.concat(Q).filter((c) => c).reduce((x, y) => { x = Math.abs(x); y = Math.abs(y); while (y > 1e-9) [x, y] = [y, x % y]; return x; }, 0);
    if (g > 1 && Number.isInteger(g)) { P = P.map((c) => c / g); Q = Q.map((c) => c / g); }
    if (Q[Q.length - 1] < 0) { P = P.map((c) => -c); Q = Q.map((c) => -c); }
    return [trim(P), trim(Q)];
  }
  /** AST → [P, Q] — отношение многочленов от v; null, если это не дробно-рациональная функция. */
  function ratOf(n, v) {
    const c = S.constOf(n);
    if (c !== null) return [[c], [1]];
    switch (n.t) {
      case 'var': return n.n === v ? [[0, 1], [1]] : null;
      case 'paren': return ratOf(n.a, v);
      case 'neg': { const a = ratOf(n.a, v); return a && [a[0].map((x) => -x), a[1]]; }
      case 'pow': {
        const k = S.constOf(n.b);
        const a = ratOf(n.a, v);
        if (!a || k === null || !Number.isInteger(k) || Math.abs(k) > 8) return null;
        let r = [[1], [1]];
        for (let i = 0; i < Math.abs(k); i++) r = [pMul(r[0], a[0]), pMul(r[1], a[1])];
        return k < 0 ? [r[1], r[0]] : r;
      }
      case 'add': case 'sub': case 'mul': case 'div': {
        const [a, b] = [ratOf(n.a, v), ratOf(n.b, v)];
        if (!a || !b) return null;
        if (n.t === 'mul') return [pMul(a[0], b[0]), pMul(a[1], b[1])];
        if (n.t === 'div') return pZero(b[0]) ? null : [pMul(a[0], b[1]), pMul(a[1], b[0])];
        return [pAdd(pMul(a[0], b[1]), pMul(b[0], a[1]), n.t === 'sub' ? -1 : 1), pMul(a[1], b[1])];
      }
      default: return null;
    }
  }
  function polyOf(n, v) { const r = ratOf(n, v); return r && r[1].length === 1 ? r[0].map((c) => c / r[1][0]) : null; }
  const numAst = (c) => { const e = S.frac(c, 60); const a = e && e[1] > 1 ? bin('div', N(Math.abs(e[0])), N(e[1])) : N(+Math.abs(c).toPrecision(12)); return a; };
  const sNum = (c) => (c < 0 ? { t: 'neg', a: numAst(c) } : numAst(c)); // число со знаком
  /** Многочлен → AST по убыванию степеней. */
  function pAst(p, v) {
    let out = null;
    for (let i = p.length - 1; i >= 0; i--) {
      const c = p[i];
      if (!c) continue;
      const x = i === 0 ? null : i === 1 ? V1(v) : bin('pow', V1(v), N(i));
      const k = numAst(c);
      const m = !x ? k : Math.abs(c) === 1 ? x : bin('mul', k, x);
      out = out ? bin(c < 0 ? 'sub' : 'add', out, m) : c < 0 ? { t: 'neg', a: m } : m;
    }
    return out || N(0);
  }
  /** Дробь двух многочленов → AST (единичный знаменатель пропускается). */
  const rAst = (P, Q, v) => (Q.length === 1 ? pAst(P.map((c) => c / Q[0]), v) : bin('div', pAst(P, v), pAst(Q, v)));
  const isOne = (p) => p.length === 1 && p[0] === 1;

  /* ------------------------------------ запись ------------------------------------ */
  const DEC = (lg) => (lg === 'en' ? '.' : ',');
  const src = (ast) => X.toText(ast);
  const comp = (s, vars) => X.compile(String(s == null ? '' : s), vars);
  const inp = (s) => String(s == null ? '' : s).trim();
  const own = (s, vars) => comp(S.typed(s), vars);
  const unread = (c) => ({ unread: c.error && /paren/i.test(c.error.code) ? 'exParen' : 'exParse' });
  /** Дельта: число, выражение или min{…; …} — так, как её пишут в определении. */
  function readDelta(s, at) {
    const one = (q) => own(q, ['eps', 'M']);
    const pack = (parts) => ({ ok: true, parts, eval: (q) => Math.min(...parts.map((z) => z.eval(q))) });
    const m = /^min\s*[({](.+)[)}]$/i.exec(inp(s));
    if (!m) { const c = one(s); return c.ok ? pack([c]) : { ok: false, error: c.error }; }
    // запятая бывает и разделителем, и десятичным знаком: берём разбиение, где обе части читаются и положительны
    const cuts = [...m[1]].map((c, i) => (c === ';' || c === ',' ? i : -1)).filter((i) => i > 0).sort((a, b) => (m[1][a] === ';' ? 0 : 1) - (m[1][b] === ';' ? 0 : 1));
    for (const i of cuts) {
      const c = [one(m[1].slice(0, i)), one(m[1].slice(i + 1))];
      if (c.every((q) => q.ok && q.eval(at) > 0)) return pack(c);
    }
    return { ok: false, error: { code: 'char' } };
  }
  const NONE = /^(нет|не существует|не сущ|предела нет|нет предела|limit yo[‘'’ʻ]?q|no limit|none|no|dne|does not exist|yo[‘'’ʻ]?q|mavjud emas|∄)\.?$/i;
  /** Ввод предела: число, выражение, ±∞ или «нет». */
  function readLim(s) {
    const t = inp(s).replace(/^=\s*/, '').replace(/−/g, '-').replace(/^(?:минус|minus)\s+/i, '-').replace(/^(?:плюс|plus)\s+/i, '+').replace(/^(\d+)\s*:\s*(\d+)$/, '$1/$2').replace(/^(ноль|нуль|zero|nol)$/i, '0');
    if (!t) return null;
    if (NONE.test(t)) return { kind: 'none' };
    const m = /^([+-]?)\s*(?:∞|inf(?:inity|ty)?|\\infty|oo|бесконечность|cheksiz(?:lik)?)$/i.exec(t);
    if (m) return { kind: m[1] === '-' ? '-inf' : 'inf' };
    const c = own(t, []);
    if (!c.ok) return null;
    const v = c.eval({});
    return Number.isFinite(v) ? { kind: 'num', v, ast: c.ast } : null;
  }
  const NOT = [R`\text{не существует}`, R`\text{does not exist}`, R`\text{mavjud emas}`];
  const NOTW = ['нет', 'none', 'yo‘q'];
  const li = (lg) => Math.max(0, LG.indexOf(lg));
  /** Предел → TeX: точная запись, если она есть. */
  function limTex(r, lg) {
    if (r.kind === 'inf') return '+\\infty';
    if (r.kind === '-inf') return '-\\infty';
    if (r.kind !== 'num') return NOT[li(lg)];
    const e = S.exact(r.v);
    return e ? e.tex : dec(r.v, lg);
  }
  const dec = (v, lg, d = 4) => { v = +v.toPrecision(10); const s = String(+(Math.abs(v) < 1e-3 && v ? v.toPrecision(3) : v.toFixed(d))); return (/e/.test(s) ? s.replace(/e([+-]?)0*(\d+)/, (_, g, k) => '\\cdot 10^{' + (g === '-' ? '-' : '') + k + '}') : s).replace('.', lg === 'en' ? '.' : '{,}'); };
  const limTxt = (r, lg) => (r.kind === 'inf' ? '+∞' : r.kind === '-inf' ? '-∞' : r.kind !== 'num' ? NOTW[li(lg)] : (S.exact(r.v) || { src: String(+r.v.toPrecision(7)).replace('.', DEC(lg)) }).src);
  /** Верно ли число: точно или с точностью до записанного округления (не меньше трёх значащих цифр). */
  function close(v, w, s) {
    if (Math.abs(v - w) <= 1e-6 * Math.max(1, Math.abs(w))) return true;
    const m = /[.,](\d+)\s*$/.exec(s);
    return !!m && /^[-+]?\d*[.,]\d+$/.test(s.replace(/\s/g, '')) && s.replace(/[^\d]/g, '').replace(/^0+/, '').length >= 3 && Math.abs(v - w) <= 0.51 * 10 ** -m[1].length;
  }
  /** Одна и та же функция? Сравнение в случайных точках отрезков range. */
  function sameFn(fa, fb, vars, range) {
    const rnd = X.rng(11);
    let ok = 0;
    for (let i = 0; i < 160 && ok < 24; i++) {
      const p = {};
      vars.forEach((v) => { const [a, b] = range[v] || range; p[v] = a + (b - a) * rnd(); });
      const [x, y] = [fa(p), fb(p)];
      if (!Number.isFinite(y)) continue;
      if (!Number.isFinite(x) || Math.abs(x - y) > 1e-7 * Math.max(1, Math.abs(y))) return false;
      ok++;
    }
    return ok >= 8;
  }

  /* ------------------------------------ поля ------------------------------------ */
  const FORMS = ['num', '0/0', 'inf/inf', 'c/0', 'inf-inf', '0*inf', '1^inf', '0^0', 'inf^0', 'osc'];
  const t3 = (ru, en, uz) => ({ ru, en, uz });
  const FORML = { num: t3('обычное число', 'an ordinary number', 'oddiy son'), '0/0': t3('0/0', '0/0', '0/0'), 'inf/inf': t3('∞/∞', '∞/∞', '∞/∞'), 'c/0': t3('число/0', 'number/0', 'son/0'), 'inf-inf': t3('∞ − ∞', '∞ − ∞', '∞ − ∞'), '0*inf': t3('0 · ∞', '0 · ∞', '0 · ∞'), '1^inf': t3('1^∞', '1^∞', '1^∞'), '0^0': t3('0^0', '0^0', '0^0'), 'inf^0': t3('∞^0', '∞^0', '∞^0'), osc: t3('колебание', 'oscillation', 'tebranish'), inf: t3('бесконечность', 'infinity', 'cheksizlik') };
  const FORMT = { num: R`\text{№}`, '0/0': R`\tfrac{0}{0}`, 'inf/inf': R`\tfrac{\infty}{\infty}`, 'c/0': R`\tfrac{c}{0}`, 'inf-inf': R`\infty-\infty`, '0*inf': R`0\cdot\infty`, '1^inf': R`1^{\infty}`, '0^0': '0^{0}', 'inf^0': R`\infty^{0}` };
  /** Обозначения полей с выбором — словами: «вид = 0/0» честнее, чем «f(a) = 0/0». */
  const FORMW = { ru: R`\text{вид}`, en: R`\text{form}`, uz: R`\text{ko‘rinish}` };
  const TYPEW = { ru: R`\text{точка}`, en: R`\text{point}`, uz: R`\text{nuqta}` };
  const TYPES = ['cont', 'rem', 'jump', 'second'];
  const TYPEL = {
    cont: t3('непрерывна', 'continuous', 'uzluksiz'), rem: t3('устранимый разрыв', 'removable discontinuity', 'bartaraf etiladigan uzilish'),
    jump: t3('скачок', 'jump', 'sakrash'), second: t3('разрыв второго рода', 'discontinuity of the second kind', 'ikkinchi tur uzilish'),
  };
  const CHIPS = [['+∞', '+∞'], ['−∞', '-∞'], null];

  function kit(p, D, KIT) {
    const lg = p.lg || 'ru';
    const l = li(lg);
    const tx = (ast, names) => X.toTeX(ast, DEC(lg), names ? { names } : undefined);
    const num = (name, lhs, value, o = {}) => {
      const q = Object.assign(KIT.Q(name, lhs, value, o), { deps: o.deps || [] });
      q.unread = (s) => { const z = readLim(s); return z && z.kind !== 'num' ? 'numOnly' : null; };
      // значение рядом с точкой: грубое округление прячет как раз то, ради чего его считают (2,5 вместо 2,49 ядро принимает)
      if (o.fine) q.wrongs = [1, 2].map((d) => +value.toPrecision(d)).filter((v) => v !== 0 && !(/\./.test(v) && String(v).replace(/[^0-9]/g, '').replace(/^0+/, '').length > 1)).map((v) => ({ v, why: 'tooRough' })).concat(q.wrongs || []);
      q.wrongs = (q.wrongs || []).filter((w) => Number.isFinite(w.v) && Math.abs(w.v - value) > 1e-6 * Math.max(1, Math.abs(value)));
      return q;
    };
    /** Ответ-предел. wrongs — [{v: число | 'inf' | '-inf' | 'none', why}]. */
    const lim = (name, lhs, r, o = {}) => ({
      key: name, name, lhs, type: 'text', role: 'lim', value: limTxt(r, lg), show: limTex(r, lg), res: r, help: o.help || 'lim', deps: o.deps || [], tex: o.tex, guided: o.guided, wrongs: [],
      chips: CHIPS.map((c) => c || [NOTW[l], NOTW[l]]), ph: null,
      preview: (s) => { const q = readLim(s); return !q ? null : q.kind === 'num' ? tx(q.ast) + (/^-?[\d.,]+$/.test(inp(s)) || /\{,\}|\d\.\d/.test(tx(q.ast)) ? '' : R` \approx ` + dec(q.v, lg)) : limTex(q, lg); },
      match: (s) => {
        const q = readLim(s);
        if (!q) return { unread: 'limParse' };
        if (q.kind === r.kind && (r.kind !== 'num' || close(q.v, r.v, inp(s)))) return true;
        const w = (o.wrongs || []).find((z) => (typeof z.v === 'string' ? q.kind === z.v : q.kind === 'num' && Math.abs(q.v - z.v) < 1e-6 * Math.max(1, Math.abs(z.v))));
        if (w) return w.why;
        if (r.kind === 'none') return 'limExists';
        if (q.kind === 'none') return r.kind === 'num' ? 'limNone' : 'limIsInf';
        if (r.kind !== 'num') return q.kind === 'num' ? 'limNotInf' : 'limInfSign';
        if (q.kind !== 'num') return 'limInf';
        return r.v !== 0 && close(-q.v, r.v, inp(s)) ? 'sign' : '';
      },
    });
    /** Ответ-формула. at — точка, где упрощённая запись обязана иметь смысл; codes — [{ast, why}]. */
    const expr = (name, lhs, ast, vars, range, o = {}) => {
      const ref = (q) => ev(ast, q);
      return {
        key: name, name, lhs, type: 'text', role: 'expr', value: src(ast), show: tx(ast), ast, help: o.help, deps: o.deps || [], tex: o.tex, guided: o.guided, ph: null, wrongs: [], vars, rel: o.rel,
        preview: (s) => { const c = own(s, vars); return c.ok ? X.toTeX(c.ast, DEC(lg)) : null; },
        match: (s) => {
          const c = own(s, vars);
          if (!c.ok) return unread(c);
          const f = (q) => ev(c.ast, q);
          if (o.also && o.also.some((g) => sameFn(f, (q) => ev(g, q), vars, range))) return true;
          if (sameFn(f, ref, vars, range)) {
            if (o.at != null && !Number.isFinite(f({ [vars[0]]: o.at }))) return 'notCancelled';
            return true;
          }
          const w = (o.codes || []).find((z) => z.ast && sameFn(f, (q) => ev(z.ast, q), vars, range));
          if (w) return w.why;
          if (sameFn(f, (q) => -ref(q), vars, range)) return 'sign';
          if (sameFn(f, (q) => 1 / ref(q), vars, range)) return 'flip';
          return '';
        },
      };
    };
    const choice = (name, lhs, value, options, labels, o = {}) => ({ key: name, name, lhs, type: 'choice', value, options, labels, role: 'pick', help: o.help, deps: o.deps || [], wrongs: options.filter((x) => x !== value).map((v) => ({ v, why: (o.why || {})[v] || (o.why || {}).any })), show: o.show, guided: o.guided });
    /** Что даёт подстановка: верный вид и три-четыре правдоподобных. */
    const formQ = (name, lhs, f, o = {}) => {
      const pool = ['0/0', 'inf/inf', 'num', 'c/0'].concat({ algebra: [], infty: ['inf-inf'], trig: ['0*inf'], expo: ['1^inf'], lhop: ['0*inf'] }[p.kind] || []);
      const opts = [...new Set(pool.concat(f))].sort((a, b) => FORMS.indexOf(a) - FORMS.indexOf(b));
      return choice(name, lhs, f, opts, FORML, Object.assign({ help: 'form', show: f === 'num' ? R`\text{` + FORML.num[lg] + '}' : f === 'osc' || f === 'inf' ? R`\text{` + FORML[f][lg] + '}' : FORMT[f], why: f === 'num' ? { any: 'isNum' } : { num: 'isInd', any: 'formBad' } }, o));
    };
    const step = (key, type, block, fields, o) => D.steps.push(Object.assign({ key, type, t: 0, block, title: (L) => { const v = L.lm.t[type]; return typeof v === 'function' ? v(o || {}) : v; }, fields }, o));
    const given = (name, tex, v) => D.given.push(KIT.giv(name, tex, v));
    return { lg, tx, num, lim, expr, choice, formQ, step, given };
  }
  /** Формула с точкой вместо переменной: запись через имя величины (для подсказки и «Имён»). */
  const subName = (ast, v, name) => src(X.substitute(ast, { [v]: name }));
  const plugAt = (ast, v, node) => X.substitute(ast, { [v]: node });
  const near = (a, w = 2) => [a - w, a + w];
  const limArrow = (pt, v = 'x', side) => R`\lim_{` + v + R` \to ` + pt.tex.replace(/\^\{[+-]\}$/, '') + (side ? (side > 0 ? '^{+}' : '^{-}') : pt.side ? (pt.side > 0 ? '^{+}' : '^{-}') : '') + '}';
  /** Аргумент проверки около точки: a ± h или ±X. */
  const probe = (pt, h) => (pt.inf ? Math.sign(pt.v) * Math.round(1 / h) : pt.v + (pt.side || 1) * h);

  /* ================================= look ================================= */
  const HS = [0.1, 0.01, 0.001];
  function buildLook(p, D, U, KIT) {
    const s = p.look;
    const { tx, num, lim, formQ, step, given } = kit(p, D, KIT);
    const f = comp(s.f, ['x']).ast;
    const pt = S.at(s.a);
    given('a', 'a', pt.v);
    HS.forEach((h, i) => given('h' + (i + 1), 'h_{' + (i + 1) + '}', h));
    const L = S.limit(f, pt);
    const fv = ev(f, { x: pt.v });
    D.lm = { kind: 'look', f, pt, L, v: 'x', final: 'e', tab: { left: 'l', right: 'r' }, fa: Number.isFinite(fv) ? fv : null };
    step('s', 'form', 'A', [formQ('F', FORMW[p.lg], S.form(f, pt))]);
    const side = (k, sgn, t) => HS.map((h, i) => {
      const nm = k + (i + 1);
      const arg = bin(sgn < 0 ? 'sub' : 'add', V1('a'), V1('h' + (i + 1)));
      const v = ev(f, { x: pt.v + sgn * h });
      return num(nm, 'f(a ' + (sgn < 0 ? '-' : '+') + ' h_{' + (i + 1) + '})', v, { help: 'near', fine: true, guided: i === 1, src: subName(f, 'x', wrap(arg)), tex: tx(plugAt(f, 'x', wrap(arg)), { h1: 'h_{1}', h2: 'h_{2}', h3: 'h_{3}' }), wrongs: [{ v: ev(f, { x: pt.v - sgn * h }), why: 'otherSide' }, { v: ev(f, { x: sgn * h }), why: 'noA' }] });
    });
    step('l', 'look.l', 'B', side('l', -1));
    step('r', 'look.r', 'B', side('r', 1));
    const extra = Number.isFinite(fv) ? [{ v: fv, why: 'valueNot' }] : [];
    step('e', 'look.e', 'C', [
      lim('A', limArrow(pt, 'x', -1) + ' f(x)', L.left, { help: 'limL', deps: ['l1', 'l2', 'l3'], wrongs: extra.concat({ v: L.right.kind === 'num' ? L.right.v : L.right.kind, why: 'otherSide' }) }),
      lim('B', limArrow(pt, 'x', 1) + ' f(x)', L.right, { help: 'limR', deps: ['r1', 'r2', 'r3'], wrongs: extra.concat({ v: L.left.kind === 'num' ? L.left.v : L.left.kind, why: 'otherSide' }) }),
      lim('L', limArrow(pt) + ' f(x)', L, { deps: ['A', 'B'], wrongs: extra.concat(L.kind === 'none' && L.left.kind === 'num' && L.right.kind === 'num' ? [{ v: (L.left.v + L.right.v) / 2, why: 'average' }] : []) })]);
  }

  /* ================================= algebra ================================= */
  /** Разбор 0/0: {way, U, V, m, …} или null. */
  function planAlg(f, a) {
    const n = peel(f);
    if (n.t !== 'div') return null;
    const [A, B] = [polyOf(n.a, 'x'), polyOf(n.b, 'x')];
    const root0 = (p) => Math.abs(pVal(p, a)) < 1e-9;
    if (A && B) {
      if (!root0(A) || !root0(B) || pZero(A) || pZero(B)) return null;
      let m = 0;
      let [P, Q] = [A, B];
      while (root0(P) && root0(Q) && m < 4) { P = pDiv(P, a); Q = pDiv(Q, a); m++; }
      return { way: 'factor', A, B, P, Q, m, g: rAst(P, Q, 'x'), num: n.a, den: n.b };
    }
    const up = !A; // корень в числителе
    const rt = peel(up ? n.a : n.b);
    const W = up ? B : A;
    if (!W || !root0(W) || !(rt.t === 'sub' || rt.t === 'add')) return null;
    const sq = (q) => { q = peel(q); if (q.t === 'fn' && q.f === 'sqrt') return polyOf(q.a, 'x'); const r = polyOf(q, 'x'); return r && pMul(r, r); };
    const [u2, v2] = [sq(rt.a), sq(rt.b)];
    if (!u2 || !v2) return null;
    const conj = bin(rt.t === 'sub' ? 'add' : 'sub', rt.a, rt.b);
    const prod = pAdd(u2, v2, -1);
    if (!root0(prod) || pZero(prod) || Math.abs(ev(conj, { x: a })) < 1e-9) return null;
    const P1 = pDiv(prod, a);
    const W1 = pDiv(W, a);
    const [P, Q] = reduce(P1, W1);
    const cj = wrap(conj);
    // up: (prod/W)·1/conj = P/(Q·conj); иначе W·conj/prod = Q·conj/P
    const withC = (q) => (isOne(q) ? cj : q.length === 1 && q[0] === -1 ? { t: 'neg', a: cj } : bin('mul', wrap(pAst(q, 'x')), cj));
    const g = up ? bin('div', wrap(pAst(P, 'x')), withC(Q)) : isOne(P) ? withC(Q) : bin('div', withC(Q), wrap(pAst(P, 'x')));
    return { way: 'conj', up, conj, prod, W, g, num: n.a, den: n.b, m: 1 };
  }
  function buildAlg(p, D, U, KIT) {
    const s = p.algebra;
    const { tx, num, expr, formQ, step, given } = kit(p, D, KIT);
    const f = comp(s.f, ['x']).ast;
    const pt = S.at(s.a);
    const a = pt.v;
    const G = planAlg(f, a);
    const L = S.limit(f, pt);
    given('a', 'a', a);
    D.lm = { kind: 'algebra', f, pt, L, v: 'x', final: 'e', plan: G, g: G.g };
    const pd = (n) => 'P Q'.split(' ')[n];
    step('s', 'form', 'A', [
      num('N0', pd(0) + '(a)', 0, { help: 'zeroTop', guided: true, src: subName(peel(G.num), 'x', V1('a')), tex: tx(plugAt(peel(G.num), 'x', V1('a'))) }),
      num('D0', pd(1) + '(a)', 0, { help: 'zeroBot', guided: true, src: subName(peel(G.den), 'x', V1('a')), tex: tx(plugAt(peel(G.den), 'x', V1('a'))) }),
      formQ('F', FORMW[p.lg], '0/0', { deps: ['N0', 'D0'] })]);
    const rg = near(a);
    const gs = subName(G.g, 'x', V1('a'));
    const gq = (deps) => expr('g', 'g(x)', G.g, ['x'], rg, { help: 'simp', at: a, deps });
    if (G.way === 'factor') {
      const xa = a === 0 ? 'x' : R`\left(` + tx(X.simplify(a < 0 ? bin('add', V1('x'), numAst(-a)) : bin('sub', V1('x'), numAst(a)))) + R`\right)`;
      D.lm.factor = xa + (G.m > 1 ? '^{' + G.m + '}' : '');
      const q = (nm, lhs, poly, whole, i) => expr(nm, lhs, pAst(poly, 'x'), ['x'], rg, { help: 'quot', guided: true, tex: R`\frac{` + tx(peel(i ? G.den : G.num)) + '}{' + D.lm.factor + '}', codes: [{ ast: whole, why: 'notDivided' }].concat(G.m > 1 ? [{ ast: pAst(pDiv(i ? G.B : G.A, a), 'x'), why: 'divideMore' }] : []) });
      step('g', 'alg.q', 'B', [q('n1', 'P_{1}(x)', G.P, G.num, 0), q('d1', 'Q_{1}(x)', G.Q, G.den, 1), gq(['n1', 'd1'])], { way: 'factor' });
    } else {
      step('g', 'alg.c', 'B', [
        expr('c', R`\text{` + ['сопр.', 'conj.', 'qo‘shma'][li(p.lg)] + '}(x)', G.conj, ['x'], rg, { help: 'conj', codes: [{ ast: G.up ? G.num : G.den, why: 'conjSame' }] }),
        expr('w', G.up ? 'P_{1}(x)' : 'Q_{1}(x)', pAst(G.prod, 'x'), ['x'], rg, { help: 'prod', deps: ['c'], tex: R`\bigl(` + tx(peel(G.up ? G.num : G.den)) + R`\bigr)\bigl(` + tx(peel(G.conj)) + R`\bigr)` }), gq(['c', 'w'])], { way: 'conj' });
    }
    const h = 0.01;
    step('e', 'alg.e', 'C', [
      num('L', limArrow(pt) + ' f(x)', L.v, { help: 'gval', deps: ['g'], src: gs, tex: 'g(a) = ' + tx(plugAt(G.g, 'x', V1('a'))), wrongs: [{ v: 0, why: 'zeroOver' }, { v: 1, why: 'oneOver' }, { v: 1 / L.v, why: 'flip' }] }),
      num('C', 'f(a + ' + dec(h, p.lg) + ')', ev(f, { x: a + h }), { help: 'chk', fine: true, guided: true, src: src(plugAt(f, 'x', wrap(bin('add', V1('a'), N(h))))), tex: tx(plugAt(f, 'x', wrap(bin('add', V1('a'), N(h))))) })]);
  }

  /* ================================= sides ================================= */
  function planSides(s) {
    const pt = S.at(s.a);
    const vars = ['x', 'k'];
    const [l, r] = [comp(s.l, vars).ast, comp(s.r, vars).ast];
    const kl = X.varsOf(l).has('k');
    const kr = X.varsOf(r).has('k');
    const o = { l, r, pt, a: pt.v, k: null, inK: kl ? 'l' : kr ? 'r' : null, c: s.c == null || s.c === '' ? null : comp(s.c, []).eval({}) };
    if (o.inK) {
      const [free, bound] = kl ? [r, l] : [l, r];
      const Lf = S.side(free, pt, kl ? 1 : -1);
      const at = X.simplify(plugAt(bound, 'x', wrap(sNum(o.a))));
      const g = (k) => ev(at, { k });
      const [b, m] = [g(0), g(1) - g(0)];
      o.lin = [b, m];
      o.ok = Lf.kind === 'num' && Math.abs(m) > 1e-9 && Math.abs(g(2) - b - 2 * m) < 1e-9;
      o.k = (Lf.v - b) / m;
      o.Lf = Lf;
      o.atK = at;
      const fix = (n) => X.substitute(n, { k: wrap(sNum(o.k)) });
      o.L = fix(l);
      o.R = fix(r);
      o.c = Lf.v;
    } else { o.L = l; o.R = r; }
    o.left = S.side(o.L, pt, -1);
    o.right = S.side(o.R, pt, 1);
    o.lim = S.same(o.left, o.right) && o.left.kind !== 'none' ? o.left : { kind: 'none', v: NaN, why: 'sides' };
    const fin = o.left.kind === 'num' && o.right.kind === 'num';
    o.type = !fin ? 'second' : !S.same(o.left, o.right) ? 'jump' : o.c !== null && Math.abs(o.c - o.left.v) < 1e-9 ? 'cont' : 'rem';
    return o;
  }
  function buildSides(p, D, U, KIT) {
    const s = p.sides;
    const { tx, num, lim, expr, choice, step, given } = kit(p, D, KIT);
    const G = planSides(s);
    const { pt, a } = G;
    given('a', 'a', a);
    const f = (x) => (x < a ? ev(G.L, { x }) : x > a ? ev(G.R, { x }) : G.c === null ? NaN : G.c);
    D.lm = { kind: 'sides', fn: f, pt, L: G.lim, v: 'x', final: 'e', plan: G, jump: [a], fa: G.c };
    const lw = (q) => (q.kind === 'num' ? q.v : q.kind);
    if (G.inK) {
      const kl = G.inK === 'l';
      step('l', 'side.v', 'A', [
        lim('A', limArrow(pt, 'x', kl ? 1 : -1) + ' f(x)', G.Lf, { help: kl ? 'limR' : 'limL' }),
        expr('B', limArrow(pt, 'x', kl ? -1 : 1) + ' f(x)', G.atK, ['k'], [-5, 5], { help: 'withK', tex: tx(plugAt(kl ? G.l : G.r, 'x', V1('a'))) })]);
      const [b, m] = G.lin;
      step('k', 'side.k', 'B', [num('k', 'k', G.k, { help: 'kval', deps: ['A', 'B'], src: null, tex: m === 1 && b === 0 ? null : R`\frac{` + limTex(G.Lf, p.lg) + (b ? (b < 0 ? ' + ' : ' - ') + limTex({ kind: 'num', v: Math.abs(b) }, p.lg) : '') + '}{' + limTex({ kind: 'num', v: m }, p.lg) + '}', wrongs: [{ v: G.Lf.v, why: 'kIsLim' }, { v: (G.Lf.v + b) / m, why: 'moveSign' }] })]);
      step('e', 'side.e', 'C', [lim('L', limArrow(pt) + ' f(x)', G.lim, { deps: ['A', 'k'] }), choice('T', TYPEW[p.lg], 'cont', TYPES, TYPEL, { help: 'type', deps: ['L'], why: { any: 'typeCont' }, show: R`\text{` + TYPEL.cont[p.lg] + '}' })]);
      return;
    }
    step('l', 'side.v', 'A', [
      lim('A', limArrow(pt, 'x', -1) + ' f(x)', G.left, { help: 'limL', wrongs: [{ v: lw(G.right), why: 'otherSide' }, { v: G.c, why: 'valueNot' }] }),
      lim('B', limArrow(pt, 'x', 1) + ' f(x)', G.right, { help: 'limR', wrongs: [{ v: lw(G.left), why: 'otherSide' }, { v: G.c, why: 'valueNot' }] })]);
    step('e', 'side.e', 'B', [
      lim('L', limArrow(pt) + ' f(x)', G.lim, { deps: ['A', 'B'], wrongs: [{ v: G.c, why: 'valueNot' }].concat(G.lim.kind === 'none' && G.left.kind === 'num' && G.right.kind === 'num' ? [{ v: (G.left.v + G.right.v) / 2, why: 'average' }] : []) }),
      lim('V', 'f(a)', G.c === null ? { kind: 'none' } : { kind: 'num', v: G.c }, { help: 'fval', wrongs: G.lim.kind === 'num' && G.lim.v !== G.c ? [{ v: G.lim.v, why: 'limNotVal' }] : [] }),
      choice('T', TYPEW[p.lg], G.type, TYPES, TYPEL, { help: 'type', deps: ['A', 'B', 'V'], why: { any: { cont: 'typeCont', rem: 'typeRem', jump: 'typeJump', second: 'typeSecond' }[G.type] }, show: R`\text{` + TYPEL[G.type][p.lg] + '}' })]);
  }

  /* ================================= infty ================================= */
  /** Главный член при x → ±∞ в виде C·x^d. */
  function atInf(ast, pt) {
    const m = S.lead(ast, pt);
    if (!m || m.E.length || Math.abs(m.q) > 1e-9) return null;
    const d = -m.p;
    if (pt.v < 0 && Math.abs(d - Math.round(d)) > 1e-9) return null;
    return { d, C: pt.v < 0 && Math.round(d) % 2 ? -m.c : m.c };
  }
  const hasRoot = (n) => !!n && ((n.t === 'fn' && /sqrt|cbrt/.test(n.f)) || hasRoot(n.a) || hasRoot(n.b));
  function planInf(f, pt) {
    const n = peel(f);
    if (n.t === 'div') { const [A, B] = [atInf(n.a, pt), atInf(n.b, pt)]; return A && B && S.form(f, pt) === 'inf/inf' ? { way: 'ratio', num: n.a, den: n.b, A, B } : null; }
    if ((n.t !== 'sub' && n.t !== 'add') || S.form(f, pt) !== 'inf-inf' || !hasRoot(n)) return null;
    const sq = (q) => { q = peel(q); if (q.t === 'neg') q = peel(q.a); if (q.t === 'fn' && q.f === 'sqrt') return polyOf(q.a, 'x'); const r = polyOf(q, 'x'); return r && pMul(r, r); };
    const [u2, v2] = [sq(n.a), sq(n.b)];
    if (!u2 || !v2) return null;
    const conj = bin(n.t === 'sub' ? 'add' : 'sub', n.a, n.b);
    const prod = pAdd(u2, v2, -1);
    if (pZero(prod)) return null;
    const top = pAst(prod, 'x');
    const [A, B] = [atInf(top, pt), atInf(conj, pt)];
    return A && B ? { way: 'conj', num: top, den: conj, conj, prod, A, B } : null;
  }
  function buildInf(p, D, U, KIT) {
    const s = p.infty;
    const { tx, num, lim, expr, formQ, step } = kit(p, D, KIT);
    const f = comp(s.f, ['x']).ast;
    const pt = S.at(s.a);
    const G = planInf(f, pt);
    const L = S.limit(f, pt);
    const sg = Math.sign(pt.v);
    D.lm = { kind: 'infty', f, pt, L, v: 'x', final: 'e', plan: G };
    step('s', 'form', 'A', [formQ('F', FORMW[p.lg], G.way === 'ratio' ? 'inf/inf' : 'inf-inf')]);
    if (G.way === 'conj') step('c', 'inf.c', 'B', [expr('n', 'P(x)', G.num, ['x'], sg > 0 ? [3, 40] : [-40, -3], { help: 'prod', tex: R`\bigl(` + tx(peel(f)) + R`\bigr)\bigl(` + tx(peel(G.conj)) + R`\bigr)` })]);
    const lead = (nm, big, ast, q) => [
      num(nm, big === 'P' ? 'p' : 'q', q.d, { help: 'deg', src: null, wrongs: hasRoot(ast) ? [{ v: 2 * q.d, why: 'rootDeg' }] : [] }),
      num(big === 'P' ? 'A' : 'B', big === 'P' ? 'A' : 'B', q.C, { help: 'coef', src: null, wrongs: [{ v: -q.C, why: pt.v < 0 && hasRoot(ast) ? 'rootSign' : 'sign' }].concat(hasRoot(ast) ? [{ v: q.C * q.C, why: 'rootCoef' }] : []) })];
    const T = (q) => tx(q).replace(/^\\left\((.*)\\right\)$/, '$1');
    D.lm.tops = [T(G.num), T(G.den)];
    step('d', 'inf.d', 'B', lead('p', 'P', G.num, G.A).concat(lead('q', 'Q', G.den, G.B)), { way: G.way, top: T(G.num), bot: T(G.den) });
    const X1 = sg * 100;
    const [d, C] = [G.A.d - G.B.d, G.A.C / G.B.C];
    step('e', 'inf.e', 'C', [
      lim('L', limArrow(pt) + ' f(x)', L, { help: 'limInf', deps: ['p', 'q', 'A', 'B'], tex: R`\lim \frac{A}{B}\,x^{p - q}`, wrongs: Math.abs(d) > 1e-9 ? [{ v: C, why: 'degDiffer' }, { v: d > 0 ? 0 : 'inf', why: 'degFlip' }] : [{ v: 1 / C, why: 'flip' }, { v: 0, why: 'degSame' }, { v: 'inf', why: 'degSame' }, { v: -C, why: pt.v < 0 ? 'rootSign' : 'sign' }] }),
      num('C', 'f(' + X1 + ')', ev(f, { x: X1 }), { help: 'chk', fine: true, guided: true, src: src(plugAt(f, 'x', X1 < 0 ? { t: 'paren', a: { t: 'neg', a: N(100) } } : N(100))), tex: tx(plugAt(f, 'x', X1 < 0 ? { t: 'paren', a: { t: 'neg', a: N(100) } } : N(100))) })]);
  }

  /* ================================= trig ================================= */
  /** Множители числителя и знаменателя: [{ast, den}]. */
  function factors(n, den = false, out = []) {
    n = peel(n);
    if (n.t === 'mul') { factors(n.a, den, out); factors(n.b, den, out); }
    else if (n.t === 'div') { factors(n.a, den, out); factors(n.b, !den, out); }
    else if (n.t === 'neg') { out.push({ ast: N(-1), den }); factors(n.a, den, out); }
    else out.push({ ast: n, den });
    return out;
  }
  const monoAst = (c, d) => { // c·x^d, d может быть отрицательным
    const k = S.exact(Math.abs(c));
    const kc = k ? comp(k.src, []).ast : N(+Math.abs(c).toPrecision(10));
    const x = (q) => (q === 1 ? V1('x') : bin('pow', V1('x'), N(q)));
    const up = d > 0 ? (Math.abs(c) === 1 ? x(d) : kc.t === 'div' ? bin('div', peel(kc.a).v === 1 ? x(d) : bin('mul', kc.a, x(d)), kc.b) : bin('mul', wrap(kc), x(d))) : d === 0 ? kc : kc.t === 'div' ? bin('div', kc.a, bin('mul', kc.b, x(-d))) : bin('div', kc, x(-d));
    return c < 0 ? { t: 'neg', a: up } : up;
  };
  const ZERO = S.at('0');
  function planTrig(f) {
    const fs = factors(f);
    const q = [];
    for (const z of fs) {
      if (S.constOf(z.ast) !== null || polyOf(z.ast, 'x') && polyOf(z.ast, 'x').filter((c) => c).length === 1) continue;
      const [m, w] = [S.lead(z.ast, ZERO, 1), S.lead(z.ast, ZERO, -1)];
      if (!m || !w || m.E.length || m.q || Math.abs(m.p - Math.round(m.p)) > 1e-9 || m.p < 0) return null;
      if (Math.abs(w.c - m.c * (Math.round(m.p) % 2 ? -1 : 1)) > 1e-9) return null;
      q.push({ ast: z.ast, den: z.den, c: m.c, d: Math.round(m.p), eq: monoAst(m.c, Math.round(m.p)) });
    }
    const m = S.lead(f, ZERO, 1);
    if (!q.length || q.length > 4 || !m || Math.abs(m.p - Math.round(m.p)) > 1e-9) return null;
    return { q, c: m.c, d: Math.round(m.p), eq: monoAst(m.c, Math.round(m.p)) };
  }
  function buildTrig(p, D, U, KIT) {
    const { tx, num, lim, expr, formQ, step } = kit(p, D, KIT);
    const f = comp(p.trig.f, ['x']).ast;
    const G = planTrig(f);
    const L = S.limit(f, ZERO);
    D.lm = { kind: 'trig', f, pt: ZERO, L, v: 'x', final: 'e', plan: G };
    step('s', 'form', 'A', [formQ('F', FORMW[p.lg], S.form(f, ZERO))]);
    step('q', 'trig.q', 'B', G.q.map((z, i) => expr('q' + (i + 1), tx(z.ast), z.eq, ['x'], [0.2, 2], {
      help: 'eqv', rel: '∼', codes: [{ ast: monoAst(z.c * 2, z.d), why: 'halfLost' }, { ast: monoAst(1, z.d), why: 'eqCoef' }, { ast: monoAst(z.c, 1), why: 'eqPower' }, { ast: monoAst(1, 1), why: 'eqPower' }, { ast: monoAst(z.c ** 2, z.d), why: 'eqCoef' }] })));
    step('m', 'trig.m', 'B', [expr('m', 'f(x)', G.eq, ['x'], [0.2, 2], { help: 'eqAll', rel: '∼', deps: G.q.map((_, i) => 'q' + (i + 1)), codes: [{ ast: monoAst(1 / G.c, G.d), why: 'flip' }, { ast: monoAst(1, G.d), why: 'eqCoef' }] })]);
    step('e', 'trig.e', 'C', [
      lim('L', limArrow(ZERO) + ' f(x)', L, { deps: ['m'], wrongs: [{ v: 1 / G.c, why: 'flip' }].concat(L.kind === 'num' && L.v !== 1 ? [{ v: 1, why: 'eqCoef' }] : []) }),
      num('C', 'f(' + dec(0.01, p.lg) + ')', ev(f, { x: 0.01 }), { help: 'chk', fine: true, guided: true, src: src(plugAt(f, 'x', N(0.01))), tex: tx(plugAt(f, 'x', N(0.01))) })]);
  }

  /* ================================= expo ================================= */
  function planExpo(s) {
    const pt = S.at(s.a);
    const b = comp(s.base, ['x']).ast;
    const w = comp(s.pow, ['x']).ast;
    const f = bin('pow', wrap(b), wrap(w));
    const rb = ratOf(b, 'x');
    const u = rb ? rAst(...reduce(pAdd(rb[0], rb[1], -1), rb[1]), 'x') : X.simplify(bin('sub', b, N(1)));
    const c = S.limit(bin('mul', wrap(u), wrap(w)), pt);
    return { pt, b, w, f, u, c, L: S.limit(f, pt), form: S.form(f, pt) };
  }
  function buildExpo(p, D, U, KIT) {
    const G = planExpo(p.expo);
    const { tx, num, expr, formQ, step } = kit(p, D, KIT);
    const { pt, f } = G;
    D.lm = { kind: 'expo', f, pt, L: G.L, v: 'x', final: 'e', plan: G };
    step('s', 'form', 'A', [num('b0', limArrow(pt) + R`\left(` + tx(G.b) + R`\right)`, 1, { help: 'base1', guided: true, src: null }), formQ('F', FORMW[p.lg], '1^inf', { why: { num: 'oneInf', any: 'formBad' } })]);
    const rg = pt.inf ? (pt.v > 0 ? [3, 40] : [-40, -3]) : [pt.v + 0.05, pt.v + 1];
    step('u', 'expo.u', 'B', [
      expr('u', 'u(x)', G.u, ['x'], rg, { help: 'ux', tex: tx(bin('sub', G.b, N(1))), codes: [{ ast: G.b, why: 'uBase' }] }),
      num('c', limArrow(pt) + R` u(x)\,v(x)`, G.c.v, { help: 'uv', deps: ['u'], src: null, tex: limArrow(pt) + R`\left(` + tx(G.u) + R`\right)\cdot\left(` + tx(G.w) + R`\right)` })]);
    const x1 = pt.inf ? Math.sign(pt.v) * 1000 : pt.v + 0.001;
    const xn = x1 < 0 ? { t: 'paren', a: { t: 'neg', a: N(-x1) } } : N(x1);
    step('e', 'expo.e', 'C', [
      num('L', limArrow(pt) + ' f(x)', G.L.v, { help: 'ec', src: 'exp(c)', tex: 'e^{c}', wrongs: [{ v: 1, why: 'oneInf' }, { v: G.c.v, why: 'noExp' }, { v: Math.E, why: 'justE' }, { v: 1 / G.L.v, why: 'expSign' }] }),
      num('C', 'f(' + dec(x1, p.lg) + ')', ev(f, { x: x1 }), { help: 'chk', fine: true, guided: true, src: src(plugAt(f, 'x', xn)), tex: tx(plugAt(f, 'x', xn)) })]);
  }

  /* ================================= lhop ================================= */
  /** Отношение, равное c·x^p с корнем (p = ±1/2, ±3/2): (1/x)/(1/(2√x)) → [2, √x]. Иначе null. */
  function monoRoot(q, pt) {
    if (!pt.inf && pt.v !== 0) return null;
    const m = S.lead(q, pt);
    if (!m || m.E.length || m.q) return null;
    const d = pt.inf ? -m.p : m.p;
    if (Number.isInteger(d) || !Number.isInteger(2 * d) || Math.abs(d) > 3 || pt.v < 0) return null;
    const rt = { t: 'fn', f: 'sqrt', a: V1('x') };
    const w = Math.abs(d) - 0.5;
    const x = w ? bin('mul', w === 1 ? V1('x') : bin('pow', V1('x'), N(w)), rt) : rt;
    const c = sNum(m.c);
    const r = d < 0 ? [c, x] : [Math.abs(m.c - 1) < 1e-12 ? x : bin('mul', wrap(c), x), N(1)];
    return sameFn((z) => ev(q, z), (z) => ev(bin('div', r[0], wrap(r[1])), z), ['x'], [0.3, 6]) ? r : null;
  }
  function planLhop(f, pt) {
    const n = peel(f);
    if (n.t !== 'div') return null;
    const rounds = [];
    let [A, B] = [n.a, n.b];
    for (let i = 0; i <= LIM.rounds; i++) {
      const q = bin('div', wrap(A), wrap(B));
      const fm = S.form(q, pt);
      if (fm !== '0/0' && fm !== 'inf/inf') return { rounds, last: q, form: fm, A, B };
      if (i === LIM.rounds) return null;
      const d = (z) => X.simplify(X.diff(z, 'x'));
      const [A1, B1] = [d(A), d(B)];
      rounds.push({ A, B, form: fm, A1, B1 });
      // дробно-рациональное отношение сразу сокращаем: иначе ln x/(1/x) не кончится никогда
      const r = ratOf(bin('div', A1, B1), 'x');
      if (r && !pZero(r[1])) { const [P, Q] = reduce(...r); [A, B] = [pAst(P, 'x'), pAst(Q, 'x')]; rounds[i].red = Q.length === 1 && Q[0] === 1 ? pAst(P, 'x') : bin('div', pAst(P, 'x'), pAst(Q, 'x')); }
      else {
        const m = monoRoot(bin('div', wrap(A1), wrap(B1)), pt);
        if (m) { [A, B] = m; rounds[i].red = bin('div', A, B); } else [A, B] = [A1, B1];
      }
    }
    return null;
  }
  function buildLhop(p, D, U, KIT) {
    const f = comp(p.lhop.f, ['x']).ast;
    const pt = S.at(p.lhop.a);
    const G = planLhop(f, pt);
    const { tx, num, lim, expr, formQ, step } = kit(p, D, KIT);
    const L = S.limit(f, pt);
    D.lm = { kind: 'lhop', f, pt, L, v: 'x', final: 'e', plan: G };
    const pr = (i) => "'".repeat(i);
    const rg = pt.inf ? (pt.v > 0 ? [2, 9] : [-9, -2]) : pt.side ? [pt.v + pt.side * 0.05, pt.v + pt.side * 2].sort((a, b) => a - b) : [pt.v - 0.9, pt.v + 0.9];
    let prev = [];
    G.rounds.forEach((r, i) => {
      const k = i + 1;
      const fq = formQ('F' + k, i ? R`\frac{P` + pr(i) + '}{Q' + pr(i) + '}' : R`\frac{P}{Q}`, r.form, { deps: prev });
      const same = i && G.rounds[i - 1].red;
      step('r' + k, 'lh.r', 'A' + k, [fq,
        expr('n' + k, 'P' + pr(k) + '(x)', r.A1, ['x'], rg, { help: 'dTop', deps: ['F' + k].concat(prev), tex: R`\bigl(` + tx(peel(r.A)) + R`\bigr)'`, codes: [{ ast: r.A, why: 'notDiff' }] }),
        expr('d' + k, 'Q' + pr(k) + '(x)', r.B1, ['x'], rg, { help: 'dBot', deps: ['F' + k].concat(prev), tex: R`\bigl(` + tx(peel(r.B)) + R`\bigr)'`, codes: [{ ast: r.B, why: 'notDiff' }] })], { k, red: r.red ? tx(r.red) : null, was: same ? tx(same) : null });
      prev = ['n' + k, 'd' + k];
    });
    const m = G.rounds.length;
    let trap = [];
    if (!m) { const d = (z) => X.simplify(X.diff(z, 'x')); const q = S.limit(bin('div', wrap(d(peel(f).a)), wrap(d(peel(f).b))), pt); trap = [{ v: q.kind === 'num' ? q.v : q.kind, why: 'lhTrap' }]; }
    const x1 = pt.inf ? Math.sign(pt.v) * 100 : probe(pt, 0.01);
    const xn = x1 < 0 ? { t: 'paren', a: { t: 'neg', a: N(-x1) } } : N(+x1.toFixed(6));
    const cv = ev(f, { x: x1 });
    step('e', 'lh.e', 'B', [
      formQ('Fe', m ? R`\frac{P` + pr(m) + '}{Q' + pr(m) + '}' : R`\frac{P}{Q}`, G.form, { deps: prev, why: { '0/0': 'lhStop', 'inf/inf': 'lhStop', any: 'formBad' } }),
      lim('L', limArrow(pt) + ' f(x)', L, { deps: prev.concat('Fe'), wrongs: trap })]
      .concat(Number.isFinite(cv) && Math.abs(cv) < 1e6 && Math.abs(cv) > 1e-6 ? [num('C', 'f(' + dec(+x1.toFixed(6), p.lg) + ')', cv, { help: 'chk', fine: true, guided: true, src: src(plugAt(f, 'x', xn)), tex: tx(plugAt(f, 'x', xn)) })] : []));
  }

  /* ================================= eps ================================= */
  function planEps(s) {
    const pt = S.at(s.a);
    const f = comp(s.f, ['x']).ast;
    const P = polyOf(f, 'x');
    if (!P || P.length < 2 || P.length > 3 || pt.inf || pt.side) return null;
    const a = pt.v;
    const e = Number(s.eps);
    const L = pVal(P, a);
    const g = pDiv(pAdd(P, [L], -1), a);
    const lin = P.length === 2;
    const M = lin ? Math.abs(P[1]) : Math.max(Math.abs(pVal(g, a - 1)), Math.abs(pVal(g, a + 1)));
    // ближайшие слева и справа точки, где |f − L| = ε
    const roots = [e, -e].flatMap((d) => { const c = P[0] - L - d; if (lin) return [-c / P[1]]; const q = P[1] ** 2 - 4 * P[2] * c; return q < 0 ? [] : [(-P[1] - Math.sqrt(q)) / (2 * P[2]), (-P[1] + Math.sqrt(q)) / (2 * P[2])]; });
    const left = Math.max(...roots.filter((x) => x < a - 1e-12));
    const right = Math.min(...roots.filter((x) => x > a + 1e-12));
    return { pt, f, P, a, e, L, g, lin, M, dl: a - left, dr: right - a, x1: left, x2: right, dmax: Math.min(a - left, right - a), d: lin ? e / M : Math.min(1, e / M) };
  }
  function buildEps(p, D, U, KIT) {
    const G = planEps(p.eps);
    const { tx, num, expr, step, given } = kit(p, D, KIT);
    given('a', 'a', G.a);
    given('eps', R`\varepsilon`, G.e);
    D.lm = { kind: 'eps', f: G.f, pt: G.pt, L: { kind: 'num', v: G.L }, v: 'x', final: 'e', plan: G, fa: G.L };
    step('l', 'eps.l', 'A', [
      num('L', 'L', G.L, { help: 'polyLim', src: subName(G.f, 'x', V1('a')), tex: tx(plugAt(G.f, 'x', V1('a'))) }),
      expr('g', 'g(x)', pAst(G.g, 'x'), ['x'], near(G.a, 4), { help: 'gfac', deps: ['L'], tex: R`\frac{f(x) - L}{x - a}`, codes: [{ ast: bin('sub', G.f, numAst(1)), why: 'notDivided' }, { ast: bin('sub', G.f, wrap(sNum(G.L))), why: 'notDivided' }] })]);
    const dtex = G.lin ? R`\frac{\varepsilon}{M}` : R`\min\left\{1,\ \frac{\varepsilon}{M}\right\}`;
    step('d', 'eps.d', 'B', [
      num('M', 'M', G.M, { help: G.lin ? 'Mlin' : 'Mq', deps: ['g'], src: null, tex: null, wrongs: [{ v: Math.abs(pVal(G.g, G.a)), why: 'mCentre' }, { v: Math.min(Math.abs(pVal(G.g, G.a - 1)), Math.abs(pVal(G.g, G.a + 1))), why: 'mSmall' }] }),
      {
        key: 'dl', name: 'dl', lhs: R`\delta`, type: 'text', role: 'delta', value: G.lin ? 'eps/M' : G.e / G.M < 1 ? 'eps/M' : '1', show: dtex + ' = ' + limTex({ kind: 'num', v: G.d }, p.lg), help: 'delta', deps: ['M', 'eps'], tex: dtex, wrongs: [], ph: null, vars: ['eps', 'M'],
        preview: (s) => { const c = readDelta(s, { eps: G.e, M: G.M }); if (!c.ok) return null; const v = c.eval({ eps: G.e, M: G.M }); const t = c.parts.map((q) => X.toTeX(q.ast, DEC(p.lg), { names: { eps: R`\varepsilon` } })); return (t.length > 1 ? R`\min\left\{` + t.join(p.lg === 'en' ? ',\\ ' : ';\\ ') + R`\right\}` : t[0]) + (Number.isFinite(v) && c.parts.some((q) => X.varsOf(q.ast).size) && !/M/.test(s) ? ' = ' + dec(v, p.lg) : ''); },
        match: (s) => { const c = readDelta(s, { eps: G.e, M: G.M }); if (!c.ok) return unread(c); const v = c.eval({ eps: G.e, M: G.M }); if (!(v > 0)) return 'deltaNeg'; return v <= G.dmax * (1 + 1e-9) ? true : Math.abs(v - G.e) < 1e-12 ? 'deltaEps' : 'deltaBig'; },
      }]);
    step('e', 'eps.m', 'C', [
      num('dl1', R`\delta_{1}`, G.dl, { help: 'dside', guided: true, src: null, tex: 'a - x_{1}', wrongs: [{ v: G.x1, why: 'pointNot' }] }),
      num('dr1', R`\delta_{2}`, G.dr, { help: 'dside', guided: true, src: null, tex: 'x_{2} - a', wrongs: [{ v: G.x2, why: 'pointNot' }] }),
      num('dm', R`\delta_{\max}`, G.dmax, { help: 'dmax', deps: ['dl1', 'dr1'], src: null, tex: R`\min\{\delta_{1},\ \delta_{2}\}`, wrongs: [{ v: Math.max(G.dl, G.dr), why: 'maxNotMin' }, { v: G.e, why: 'deltaEps' }, { v: (G.dl + G.dr) / 2, why: 'dMean' }] })]);
  }

  /* ================================= seq ================================= */
  const INFP = S.at('inf');
  /** (−1)^{…} → ±1 на чётных или нечётных n. */
  function parity(n, even) {
    if (!n) return n;
    if (n.t === 'pow' && S.constOf(n.a) === -1 && S.constOf(n.b) === null) { const e = ev(n.b, { n: even ? 2 : 3 }); return Number.isInteger(e) ? (e % 2 ? { t: 'paren', a: { t: 'neg', a: N(1) } } : N(1)) : n; }
    const o = Object.assign({}, n);
    if (n.a) o.a = parity(n.a, even);
    if (n.b) o.b = parity(n.b, even);
    return o;
  }
  function planSeq(s) {
    const f = comp(s.f, ['n']).ast;
    const [E, O] = [parity(f, true), parity(f, false)];
    const alt = src(E) !== src(O);
    const [e, o] = [S.limit(E, INFP, { v: 'n' }), S.limit(O, INFP, { v: 'n' })];
    const L = !alt ? e : S.same(e, o) ? e : { kind: 'none', v: NaN, why: 'subseq' };
    const G = { f, E, O, alt, e, o, L, eps: Number(s.eps), a: (n) => ev(f, { n }), far: 100 };
    if (L.kind === 'num') {
      if (Math.abs(G.a(100) - L.v) < 1e-6) G.far = 10; // быстрая сходимость: сотый член от предела на глаз не отличить
      let last = 0;
      const far = (n) => Math.abs(G.a(n) - L.v) >= G.eps - 1e-12;
      const top = 2 * LIM.N;
      for (let n = 1; n <= top; n++) if (far(n)) last = n;
      G.N = last + 1;
      G.ok = last < LIM.N && [1, 2, 3, 4, 5, 10, 11, 100, 101].every((n) => Number.isFinite(G.a(n)));
    } else G.ok = L.kind !== 'unknown';
    return G;
  }
  function buildSeq(p, D, U, KIT) {
    const G = planSeq(p.seq);
    const { tx, num, lim, step, given } = kit(p, D, KIT);
    if (G.L.kind === 'num') given('eps', R`\varepsilon`, G.eps);
    D.lm = { kind: 'seq', f: G.f, pt: INFP, L: G.L, v: 'n', final: 'e', plan: G };
    const at = (k) => num('t' + k, 'a_{' + k + '}', G.a(k), { help: 'term', fine: true, guided: k === 2, src: src(plugAt(G.f, 'n', N(k))), tex: tx(plugAt(G.f, 'n', N(k))), wrongs: [{ v: G.a(k - 1), why: 'offOne' }, { v: -G.a(k), why: 'sign' }] });
    step('t', 'seq.t', 'A', [1, 2, 3, G.far].map(at));
    if (G.alt) step('s', 'seq.s', 'B', [
      lim('Le', R`\lim_{k \to \infty} a_{2k}`, G.e, { help: 'subl', wrongs: [{ v: G.o.kind === 'num' ? G.o.v : G.o.kind, why: 'otherSub' }] }),
      lim('Lo', R`\lim_{k \to \infty} a_{2k+1}`, G.o, { help: 'subl', wrongs: [{ v: G.e.kind === 'num' ? G.e.v : G.e.kind, why: 'otherSub' }] })]);
    step('l', 'seq.l', 'B', [lim('L', R`\lim_{n \to \infty} a_{n}`, G.L, { help: 'limSeq', deps: G.alt ? ['Le', 'Lo'] : ['t' + G.far], wrongs: G.L.kind === 'none' && G.e.kind === 'num' && G.o.kind === 'num' ? [{ v: (G.e.v + G.o.v) / 2, why: 'average' }, { v: G.e.v, why: 'oneSub' }, { v: G.o.v, why: 'oneSub' }] : [] })]);
    D.lm.final = 'l';
    if (G.L.kind !== 'num') return;
    const ex = S.exact(G.L.v);
    step('n', 'seq.n', 'C', [
      num('d', R`\left|a_{` + G.far + R`} - L\right|`, Math.abs(G.a(G.far) - G.L.v), { help: 'dist', guided: true, deps: ['t' + G.far, 'L'], src: 'abs(t' + G.far + ' - ' + (ex ? '(' + ex.src + ')' : String(G.L.v)) + ')', tex: null }),
      num('N', 'N', G.N, { help: 'Nmin', deps: ['L', 'eps'], src: null, wrongs: [{ v: G.N - 1, why: 'nEqual' }, { v: G.N + 1, why: 'nPlus' }, { v: 1 / G.eps, why: 'nEps' }] })]);
  }

  /* ================================= dq ================================= */
  function planDq(s) {
    const pt = S.at(s.a);
    const f = comp(s.f, ['x']).ast;
    const an = wrap(sNum(pt.v));
    const fh = plugAt(f, 'x', wrap(bin('add', an, V1('h'))));
    const r = ratOf(f, 'x');
    const fa = ev(f, { x: pt.v });
    if (!Number.isFinite(fa) || pt.inf || pt.side) return null;
    let q = null;
    let fs = null;
    const shift = (P) => { const x = [pt.v, 1]; return P.reduceRight((acc, c) => pAdd(pMul(acc, x), [c]), [0]); };
    if (r) {
      const [P, Q] = [shift(r[0]), shift(r[1])];
      fs = rAst(...reduce(P, Q), 'h');
      const top = pAdd(P, Q, -fa);
      if (pZero(top)) return null;
      q = rAst(...reduce(pDiv(top, 0), Q), 'h');
    } else {
      const n = peel(f);
      const u = n.t === 'fn' && n.f === 'sqrt' ? polyOf(n.a, 'x') : null;
      if (!u || fa <= 0) return null;
      const w = shift(u);
      fs = { t: 'fn', f: 'sqrt', a: pAst(w, 'h') };
      const top = pDiv(pAdd(w, [w[0]], -1), 0);
      const fan = S.exact(fa);
      q = bin('div', wrap(pAst(top, 'h')), wrap(bin('add', fs, fan ? comp(fan.src, []).ast : N(fa))));
    }
    const K = ev(q, { h: 0 });
    return { pt, a: pt.v, f, fh, fs, fa, q, K, b: fa - K * pt.v };
  }
  function buildDq(p, D, U, KIT) {
    const G = planDq(p.dq);
    const { tx, num, expr, step, given } = kit(p, D, KIT);
    const HH = [0.1, 0.01, -0.01];
    given('a', 'a', G.a);
    HH.forEach((h, i) => given('h' + (i + 1), 'h_{' + (i + 1) + '}', h));
    D.lm = { kind: 'dq', f: G.f, pt: G.pt, L: { kind: 'num', v: G.K }, v: 'x', final: 'e', plan: G, hs: HH };
    const rg = [-0.45, 0.45];
    const fah = bin('add', V1('a'), V1('h'));
    step('s', 'dq.s', 'A', [
      num('fa', 'f(a)', G.fa, { help: 'fa', src: subName(G.f, 'x', V1('a')), tex: tx(plugAt(G.f, 'x', V1('a'))) }),
      expr('fh', 'f(a + h)', G.fs, ['h'], rg, { help: 'fah', tex: tx(plugAt(G.f, 'x', wrap(fah))), codes: [{ ast: bin('add', wrap(numAst(Math.abs(G.fa))), V1('h')), why: 'fhPlus' }] })]);
    step('q', 'dq.q', 'B', [expr('q', R`\frac{f(a + h) - f(a)}{h}`, G.q, ['h'], rg, { help: 'dquo', at: 0, deps: ['fa', 'fh'], codes: [{ ast: bin('mul', wrap(G.q), V1('h')), why: 'notDivided' }] })]);
    const nm = (i) => R`D(h_{` + (i + 1) + '})';
    step('n', 'dq.n', 'B', HH.map((h, i) => {
      const e = bin('add', V1('a'), V1('h' + (i + 1)));
      return num('w' + (i + 1), nm(i), (ev(G.f, { x: G.a + h }) - G.fa) / h, { help: 'dqn', fine: true, guided: true, src: '((' + src(plugAt(G.f, 'x', wrap(e))) + ') - fa)/h' + (i + 1), tex: R`\frac{f(a + h_{` + (i + 1) + '}) - f(a)}{h_{' + (i + 1) + '}}', deps: ['fa'] });
    }));
    step('e', 'dq.e', 'C', [
      num('K', "f'(a)", G.K, { help: 'deriv', deps: ['q'], src: subName(G.q, 'h', N(0)), tex: R`\lim_{h \to 0} ` + (G.q.t === 'add' || G.q.t === 'sub' ? R`\left(` + tx(G.q) + R`\right)` : tx(G.q)), wrongs: [{ v: 0, why: 'zeroOver' }, { v: G.fa, why: 'valueNot' }, { v: (ev(G.f, { x: G.a + 0.1 }) - G.fa) / 0.1, why: 'secant' }] }),
      num('b', 'b', G.b, { help: 'tanb', src: 'fa - K*a', tex: "f(a) - f'(a)\\,a", wrongs: [{ v: G.fa, why: 'bIsF' }, { v: G.fa + G.K * G.a, why: 'moveSign' }] })]);
  }

  /* ================================= path ================================= */
  function planPath(s) {
    const f = comp(s.f, ['x', 'y']).ast;
    const ps = s.paths.map((z) => {
      const [a, b] = String(z).split(/[;,](?![^(]*\))/).map((q) => comp(q, ['t']));
      if (!a || !b || !a.ok || !b.ok) return null;
      const g0 = X.substitute(f, { x: wrap(a.ast), y: wrap(b.ast) });
      const r = ratOf(g0, 't');
      const g = r ? (pZero(r[0]) ? N(0) : rAst(...reduce(r[0], r[1]), 't')) : X.simplify(g0);
      return { x: a.ast, y: b.ast, g0, g, lim: S.limit(g, ZERO, { v: 't' }), at0: Math.hypot(ev(a.ast, { t: 1e-9 }), ev(b.ast, { t: 1e-9 })) < 1e-3 };
    });
    const F = (x, y) => ev(f, { x, y });
    const dev = (rr, L) => { let m = 0; for (let i = 0; i < 720; i++) { const v = F(rr * Math.cos((i + 0.5) * Math.PI / 360), rr * Math.sin((i + 0.5) * Math.PI / 360)); if (Number.isFinite(v)) m = Math.max(m, Math.abs(v - L)); } return m; };
    const ok = ps.every((q) => q && q.at0 && q.lim.kind !== 'unknown');
    if (!ok) return { ok: false };
    const same = ps.every((q) => S.same(q.lim, ps[0].lim)) && ps[0].lim.kind === 'num';
    const L = same ? ps[0].lim : { kind: 'none', v: NaN, why: 'paths' };
    // совпадение на путях — не доказательство: проверяем и отклонение на малых окружностях, и кривые y = ±x², x = ±y²
    let sure = true;
    const devs = same ? [0.1, 0.01, 0.001].map((r) => dev(r, L.v)) : null;
    if (same) {
      const curves = [0.5, 1, 2, -1].flatMap((k) => [[(t) => t, (t) => k * t * t], [(t) => k * t * t, (t) => t]]);
      const cd = Math.max(...curves.map(([u, v]) => { const z = F(u(1e-3), v(1e-3)); return Number.isFinite(z) ? Math.abs(z - L.v) : 0; }));
      sure = devs[2] < 0.05 && devs[2] < devs[1] && cd < 0.05;
    }
    return { ok: true, f, ps, L, devs, sure, F };
  }
  function buildPath(p, D, U, KIT) {
    const G = planPath(p.path);
    const { tx, lim, expr, step } = kit(p, D, KIT);
    D.lm = { kind: 'path', f: G.f, pt: ZERO, L: G.L, v: 't', final: 'e', plan: G };
    G.ps.forEach((q, i) => {
      const k = i + 1;
      const at = '(' + tx(q.x) + (p.lg === 'en' ? ',\\ ' : ';\\ ') + tx(q.y) + ')';
      q.tex = at;
      step('p' + k, 'path.p', 'A' + k, [
        expr('g' + k, 'f' + at, q.g, ['t'], [0.05, 1.2], { help: 'along', tex: tx(q.g0), guided: false }),
        lim('l' + k, R`\lim_{t \to 0} f` + at, q.lim, { help: 'limPath', deps: ['g' + k] })], { k, at, line: pathName(q, p.lg, tx) });
    });
    step('e', 'path.e', 'B', [lim('L', R`\lim_{\substack{x \to 0\\ y \to 0}} f(x` + (p.lg === 'en' ? ', ' : '; ') + 'y)', G.L, { help: 'limTwo', deps: G.ps.map((_, i) => 'l' + (i + 1)), wrongs: G.L.kind === 'none' ? G.ps.filter((q) => q.lim.kind === 'num').map((q) => ({ v: q.lim.v, why: 'onePath' })) : [] })]);
  }
  /** Линия пути словами-формулой: y = 0, y = x², x = 0. */
  function pathName(q, lg, tx) {
    const X1 = S.peel(q.x);
    const Y1 = S.peel(q.y);
    if (X1.t === 'var') return 'y = ' + tx(X.simplify(X.substitute(q.y, { t: V1('x') })));
    if (Y1.t === 'var') return 'x = ' + tx(X.simplify(X.substitute(q.x, { t: V1('y') })));
    return 'x = ' + tx(q.x) + ',\\ y = ' + tx(q.y);
  }

  /* ================================= squeeze ================================= */
  function planSq(s) {
    const pt = S.at(s.a);
    const m = comp(s.m, ['x']).ast;
    const g = comp(s.g, ['x']).ast;
    const lo = Number(s.lo);
    const hi = Number(s.hi);
    const wm = peel(m).t === 'pow' || peel(m).t === 'mul' ? m : wrap(m);
    const f = bin('mul', wm, wrap(g));
    const f1 = peel(m).t === 'div' && Math.abs(ev(peel(m).a, { x: 1.234 }) - 1) < 1e-12 ? bin('div', g, peel(m).b) : f;
    const sgn = (x) => Math.sign(ev(m, { x }));
    const pts = pt.inf ? [50, 77.7, 300].map((z) => z * Math.sign(pt.v)) : [0.01, 0.003, 0.0007].flatMap((h) => (pt.side ? [pt.v + pt.side * h] : [pt.v - h, pt.v + h]));
    const ss = pts.map(sgn);
    const pos = ss.every((z) => z > 0);
    const absm = pos ? m : X.simplify({ t: 'fn', f: 'abs', a: m });
    const mul = (k) => (k === 0 ? N(0) : Math.abs(k) === 1 ? (k < 0 ? { t: 'neg', a: wrap(absm) } : absm) : bin('mul', k < 0 ? { t: 'neg', a: numAst(k) } : numAst(k), wrap(absm)));
    // границы множителя: проверка по густой сетке у точки
    let [mn, mx] = [Infinity, -Infinity];
    for (let i = 1; i <= 6000; i++) { const x = pt.inf ? Math.sign(pt.v) * (5 + i * 0.0137) : pt.v + (i % 2 && !pt.side ? -1 : pt.side || 1) * (0.3 / (1 + i * 0.013)); const v = ev(g, { x }); if (Number.isFinite(v)) { mn = Math.min(mn, v); mx = Math.max(mx, v); } }
    const lm = S.limit(m, pt);
    return { pt, m, g, f: f1, lo, hi, pos, A: X.simplify(mul(lo)), B: X.simplify(mul(hi)), lm, L: S.limit(f1, pt), ok: (pos || lo === -hi) && lm.kind === 'num' && Math.abs(lm.v) < 1e-12 && mn >= lo - 1e-9 && mx <= hi + 1e-9 && mn < lo + 0.05 * (hi - lo) && mx > hi - 0.05 * (hi - lo), osc: S.limit(g, pt).kind === 'none' };
  }
  function buildSq(p, D, U, KIT) {
    const G = planSq(p.squeeze);
    const { tx, num, lim, expr, step } = kit(p, D, KIT);
    const { pt } = G;
    D.lm = { kind: 'squeeze', f: G.f, pt, L: G.L, v: 'x', final: 'e', plan: G };
    step('b', 'sq.b', 'A', [
      num('lo', R`\min ` + tx(wrap(G.g)), G.lo, { help: 'range', src: null, wrongs: [{ v: G.hi, why: 'otherEnd' }] }),
      num('hi', R`\max ` + tx(wrap(G.g)), G.hi, { help: 'range', src: null, wrongs: [{ v: G.lo, why: 'otherEnd' }] })]);
    const rg = pt.inf ? (pt.v > 0 ? [3, 40] : [-40, -3]) : pt.side ? [pt.v + pt.side * 0.02, pt.v + pt.side * 1.5].sort((x, y) => x - y) : near(pt.v, 1.5);
    const noAbs = (k) => (G.pos ? null : bin('mul', { t: 'paren', a: sNum(k) }, wrap(G.m)));
    step('f', 'sq.f', 'B', [
      expr('l', R`\ell(x)`, G.A, ['x'], rg, { help: 'bound', deps: ['lo'], codes: [{ ast: G.B, why: 'otherEnd' }, { ast: noAbs(G.lo), why: 'noAbs' }] }),
      expr('u', 'u(x)', G.B, ['x'], rg, { help: 'bound', deps: ['hi'], codes: [{ ast: G.A, why: 'otherEnd' }, { ast: noAbs(G.hi), why: 'noAbs' }] })]);
    const x1 = pt.inf ? Math.sign(pt.v) * 100 : pt.v + (pt.side || 1) * 0.01;
    const xn = x1 < 0 ? { t: 'paren', a: { t: 'neg', a: N(-x1) } } : N(+x1.toFixed(6));
    step('e', 'sq.e', 'C', [
      lim('A', limArrow(pt) + R` \ell(x)`, { kind: 'num', v: 0 }, { help: 'limB', deps: ['l'], guided: true }), lim('B', limArrow(pt) + ' u(x)', { kind: 'num', v: 0 }, { help: 'limB', deps: ['u'], guided: true }),
      lim('L', limArrow(pt) + ' f(x)', G.L, { deps: ['l', 'u'], wrongs: [{ v: 'none', why: 'sqNone' }] }),
      num('C', 'f(' + dec(+x1.toFixed(6), p.lg) + ')', ev(G.f, { x: x1 }), { help: 'chk', fine: true, guided: true, src: src(plugAt(G.f, 'x', xn)), tex: tx(plugAt(G.f, 'x', xn)) })]);
  }

  /* ================================= общий плагин ================================= */
  const BUILD = { look: buildLook, algebra: buildAlg, sides: buildSides, infty: buildInf, trig: buildTrig, expo: buildExpo, lhop: buildLhop, eps: buildEps, seq: buildSeq, dq: buildDq, path: buildPath, squeeze: buildSq };
  function build(p, D, U, KIT) {
    BUILD[p.kind](p, D, U, KIT);
    const names = new Set(D.given.map((g) => g.name));
    D.steps.forEach((s) => s.fields.forEach((f) => names.add(f.name)));
    D.steps.forEach((s) => s.fields.forEach((f) => { f.deps = [...new Set((f.deps || []).filter((x) => names.has(x)))]; }));
  }

  /* ------------------------------------ проверка задачи ------------------------------------ */
  const FIELDS = { look: ['f', 'a'], algebra: ['f', 'a'], sides: ['l', 'r', 'c', 'a'], infty: ['f', 'a'], trig: ['f'], expo: ['base', 'pow', 'a'], lhop: ['f', 'a'], eps: ['f', 'a', 'eps'], seq: ['f', 'eps'], dq: ['f', 'a'], path: ['f', 'paths'], squeeze: ['m', 'g', 'lo', 'hi', 'a'] };
  const VARS = { seq: ['n'], path: ['x', 'y'], sides: ['x', 'k'] };
  function validate(r, p, errors, lang) {
    const k = p.kind;
    p.lg = LG.includes(lang) ? lang : 'ru';
    const E = MC.limitTexts.V[p.lg];
    const q = r[k] || r.lim || {};
    const bad = (m) => { if (!errors.includes(m)) errors.push(m); };
    const o = {};
    FIELDS[k].forEach((n) => { o[n] = n === 'paths' ? (Array.isArray(q.paths) ? q.paths.map(String) : []) : ['eps', 'lo', 'hi'].includes(n) ? Number(q[n]) : q[n] == null ? '' : String(q[n]).trim(); });
    const vars = VARS[k] || ['x'];
    ['f', 'l', 'r', 'base', 'pow', 'm', 'g'].filter((n) => n in o).forEach((n) => {
      const c = comp(o[n], vars);
      if (!o[n] || o[n].length > LIM.src || !c.ok) return bad(E.expr(o[n] || '—'));
      o[n] = c.src;
      if (!X.varsOf(c.ast).size && !(k === 'sides')) bad(E.noVar(o[n]));
      return null;
    });
    let pt = null;
    if ('a' in o) {
      pt = S.at(o.a);
      if (!pt || (!pt.inf && Math.abs(pt.v) > LIM.point)) bad(E.point);
      else o.a = pt.src;
      if (pt && k === 'infty' && !pt.inf) bad(E.needInf);
      if (pt && pt.inf && ['look', 'algebra', 'sides', 'eps', 'dq'].includes(k)) bad(E.needFin);
      if (pt && pt.side && ['look', 'algebra', 'sides', 'eps', 'dq'].includes(k)) bad(E.noSide);
    }
    if ('eps' in o && !(o.eps >= LIM.eps[0] && o.eps <= LIM.eps[1])) {
      if (k === 'eps' || Number.isFinite(o.eps)) { if (k === 'seq' && !o.eps) o.eps = 0.01; else bad(E.eps(LIM.eps)); } else o.eps = 0.01;
    }
    if (errors.length) return;
    const f = o.f && comp(o.f, vars).ast;
    const fin = (v) => Number.isFinite(v) && Math.abs(v) < 1.1e6;
    try {
      if (k === 'look') {
        const L = S.limit(f, pt);
        if (![1, -1].every((s) => HS.every((h) => fin(ev(f, { x: pt.v + s * h }))))) bad(E.near);
        else if (L.kind === 'unknown' || L.left.why === 'osc' || L.right.why === 'osc') bad(E.unknown);
      } else if (k === 'algebra') { const G = planAlg(f, pt.v); if (!G) bad(E.algebra); else if (S.limit(f, pt).kind !== 'num') bad(E.finite); }
      else if (k === 'sides') {
        if (o.c === '') o.c = null; else if (o.c != null && !comp(o.c, []).ok) return bad(E.expr(o.c));
        const G = planSides(o);
        if (G.inK && X.varsOf(G.l).has('k') && X.varsOf(G.r).has('k')) bad(E.kBoth);
        else if (G.inK && !G.ok) bad(E.kLin);
        else if ([G.left, G.right].some((z) => z.kind === 'unknown' || z.why === 'domain')) bad(E.unknown);
      } else if (k === 'infty') { if (!planInf(f, pt)) bad(E.infty); else if (!fin(ev(f, { x: Math.sign(pt.v) * 100 }))) bad(E.near); else if (S.limit(f, pt).kind === 'unknown') bad(E.unknown); }
      else if (k === 'trig') { const L = S.limit(f, ZERO); if (!planTrig(f) || !['0/0', '0*inf'].includes(S.form(f, ZERO))) bad(E.trig); else if (!fin(ev(f, { x: 0.01 }))) bad(E.near); else if (L.kind === 'unknown') bad(E.unknown); }
      else if (k === 'expo') {
        const G = planExpo(o);
        const x1 = pt.inf ? Math.sign(pt.v) * 1000 : pt.v + 0.001;
        if (G.form !== '1^inf') bad(E.expo); else if (G.c.kind === 'num' && Math.abs(G.c.v) > 8) bad(E.expBig); else if (G.c.kind !== 'num' || G.L.kind !== 'num') bad(E.finite); else if (!fin(ev(G.f, { x: x1 }))) bad(E.near);
      } else if (k === 'lhop') { const G = planLhop(f, pt); if (!G) bad(E.lhop(LIM.rounds)); else if (['unknown'].includes(S.limit(f, pt).kind) || G.form === 'osc') bad(E.unknown); }
      else if (k === 'eps') { const G = planEps(o); if (!G) bad(E.epsPoly); else if (!fin(G.dl) || !fin(G.dr) || G.dmax > 5 || !(G.M > 0)) bad(E.epsBand); }
      else if (k === 'seq') { const G = planSeq(o); if (!G.ok || G.L.why === 'osc') bad(E.seq(LIM.N)); }
      else if (k === 'dq') { const G = planDq(o); if (!G) bad(E.dq); else if (![0.1, 0.01, -0.01].every((h) => fin(ev(f, { x: pt.v + h })))) bad(E.near); }
      else if (k === 'path') {
        if (o.paths.length < 2 || o.paths.length > LIM.paths) return bad(E.paths(LIM.paths));
        const G = planPath(o);
        if (!G.ok) bad(E.pathBad); else if (!G.sure) bad(E.pathWeak);
      } else if (k === 'squeeze') { const G = planSq(o); if (!(o.lo < o.hi)) bad(E.range); else if (!G.ok) bad(E.squeeze); else if (G.L.kind !== 'num') bad(E.unknown); }
    } catch (e) { bad(E.unknown); }
    if (!errors.length) p[k] = o;
    return null;
  }
  /** Ответ модели, который сверяет validate ядра: out — предел, если он конечен. */
  function answers(D) { const L = D.lm.L; return L.kind === 'num' ? [['out', L.v]] : []; }
  /** Функция задачи для редактора формулы: одна переменная. */
  function calcInfo(p) {
    const D = dataOf(p);
    const M = D && D.lm;
    if (!M || !M.f || M.kind === 'path') return null;
    const x = M.v === 'n' ? 100 : M.pt.inf ? Math.sign(M.pt.v) * 100 : +(M.pt.v + (M.pt.side || 1) * 0.01).toFixed(6);
    return { lhs: M.v === 'n' ? 'a_n' : 'f(x)', expr: src(M.f), vars: [M.v], point: { [M.v]: x } };
  }
  /* ------------------------------------ выражение по действиям ------------------------------------ */
  const isNumA = (n) => !!n && (n.t === 'num' || (n.t === 'paren' && isNumA(n.a)) || (n.t === 'neg' && n.a.t === 'num'));
  const val = (n) => X.evaluate(n, {});
  const numLeaf = (v) => { const r = +v.toPrecision(8); return r < 0 ? { t: 'paren', a: { t: 'neg', a: { t: 'num', v: -r } } } : { t: 'num', v: r }; };
  /** Лишние скобки: вокруг неотрицательного числа и вложенные. */
  function bare(n) {
    if (!n || typeof n !== 'object') return n;
    const o = Object.assign({}, n);
    ['a', 'b'].forEach((k) => { if (n[k]) o[k] = bare(n[k]); });
    if (o.t === 'paren' && (o.a.t === 'paren' || o.a.t === 'num')) return o.a;
    return o;
  }
  /** Посчитать за один ход все действия, у которых аргументы — уже числа. */
  function once(n) {
    if (!n || isNumA(n) || n.t === 'var') return n;
    if (n.t === 'const') return n;
    const kids = ['a', 'b'].filter((k) => n[k]);
    if (kids.length && kids.every((k) => isNumA(n[k]) || n[k].t === 'const')) { const v = val(n); return Number.isFinite(v) && n.t !== 'paren' ? numLeaf(v) : n; }
    const o = Object.assign({}, n);
    kids.forEach((k) => { o[k] = once(n[k]); });
    return o;
  }
  function evalSteps(ast, lang, max = 6) {
    let cur = bare(ast);
    const val = (n) => { const v = X.evaluate(n, {}); return Number.isFinite(v) ? v : 0; };
    const out = [X.toTeX(cur, DEC(lang))];
    const vals = [val(cur)];
    for (let i = 0; i < 12 && !isNumA(cur); i++) {
      const nx = bare(once(cur));
      const t = X.toTeX(nx, DEC(lang));
      if (t !== out[out.length - 1]) { out.push(t); vals.push(val(nx)); } else if (nx === cur || JSON.stringify(nx) === JSON.stringify(cur)) break;
      cur = nx;
    }
    const list0 = out.map((t) => t.replace(/^\\left\((-?[\d.{},]+)\\right\)$/, '$1'));
    const keep = list0.map((_, i) => i).filter((i) => list0.length <= max || i < max - 1 || i === list0.length - 1);
    const list = keep.map((i) => list0[i]);
    // где число округлено — «≈»
    list.rel = keep.map((i, j) => (j && Math.abs(vals[i] - vals[keep[j - 1]]) > 1e-10 * Math.max(1e-3, Math.abs(vals[0])) ? '\\approx ' : '= '));
    return list;
  }
  const chain = (ast, lang) => { const q = evalSteps(ast, lang); return q.length > 1 ? q.slice(1).map((t, i) => (i ? '' : q[0] + ' ') + q.rel[i + 1] + t) : []; };

  const T = () => MC.limitTexts;
  const dataOf = (p) => MC.limitTrainer._pure.data(p);
  MC.nnArch = MC.nnArch || {};
  KINDS.forEach((k) => {
    MC.nnArch[k] = {
      kind: k, single: true, build, validate, answers, calcInfo,
      statement: (p, lang, KIT) => T().statement(p, lang, KIT), explain: (p, s, lang, KIT) => T().explain(p, s, lang, KIT), howto: (p, lang) => T().howto(p, lang),
      summary: (p, lang, KIT) => T().summary(p, lang, KIT), sheet: (p, lang) => MC.limitSheet.sheet(p, lang),
    };
  });
  MC.limit = { kit, evalSteps, chain, KINDS, LIM, FIELDS, VARS, HS, FORML, FORMT, TYPES, TYPEL, dataOf, limTex, limTxt, readLim, dec, close, sameFn, comp, src, ev, limArrow, monoAst, polyOf, ratOf, pMul, pAst, reduce, planSeq, planEps, planPath, planSides, planSq, li, LG, evalAt: (M, x) => (M.fn ? M.fn(x) : ev(M.f, { [M.v]: x })) };
})(typeof window !== 'undefined' ? window : globalThis);
