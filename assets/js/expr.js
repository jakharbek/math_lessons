/* =====================================================================================
 * MC.expr — формулы, которые вводит ученик (и которые присылает ИИ), без eval.
 *
 *   const c = MC.expr.compile('6x cos(3x^2)', ['x']);
 *   c.ok → true; c.eval({ x: 1 }) → число; c.tex → '6x\\cos\\left(3x^{2}\\right)'
 *
 * Синтаксис — как пишут от руки на клавиатуре:
 *   + − * / ^ (или **), скобки (), [] и |…| (модуль); умножение можно не писать: 2x, 3(x+1), x sin x;
 *   функции: sin cos tan/tg cot/ctg sec csc, arcsin/asin arccos/acos arctan/atan/arctg arccot/arcctg,
 *   sinh cosh tanh, exp, ln, log (тоже натуральный), lg (десятичный), log2, sqrt/√, cbrt, abs,
 *   sigma/sigmoid/σ (логистическая), softplus; степень функции: sin^2(x) = (sin x)^2;
 *   без скобок аргумент функции — ближайший множитель: sin 2x = sin(2x), sin x cos x = sin(x)·cos(x);
 *   константы pi/π и e; десятичная точка или запятая (0,5); ² ³, ·, ×, −.
 * Переменные — только объявленные (одна или несколько букв): xy при переменных x и y — это x·y.
 *
 * Проверка ответа — численная: два выражения равны, если совпадают во многих случайных точках
 * области (equivalent); производная проверяется разностной схемой с экстраполяцией Ричардсона (derivative).
 * Случайность — детерминированная (Mulberry32), чтобы проверка была воспроизводимой.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});

  /* --------------------------------- функции ------------------------------------- */
  const sigmoid = (z) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));
  const FN = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan,
    cot: (x) => Math.cos(x) / Math.sin(x),
    sec: (x) => 1 / Math.cos(x),
    csc: (x) => 1 / Math.sin(x),
    arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan,
    arccot: (x) => Math.PI / 2 - Math.atan(x),
    sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
    exp: Math.exp, ln: Math.log, lg: Math.log10, log2: Math.log2,
    sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
    sigma: sigmoid,
    softplus: (z) => (z > 30 ? z : Math.log1p(Math.exp(z))),
  };
  const ALIAS = { tg: 'tan', ctg: 'cot', cotan: 'cot', cosec: 'csc', asin: 'arcsin', acos: 'arccos', atan: 'arctan', arctg: 'arctan', acot: 'arccot', arcctg: 'arccot', log: 'ln', sigmoid: 'sigma', 'σ': 'sigma', 'sh': 'sinh', 'ch': 'cosh', 'th': 'tanh' };
  const CONST = { pi: Math.PI, 'π': Math.PI, e: Math.E };
  // греческие буквы-переменные в TeX: θ → \theta, Ω → \Omega (у заглавных, совпадающих с латинскими, — латинская буква)
  const GREEK_TEX = (() => {
    const lo = 'alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu nu xi o pi rho sigma tau upsilon phi chi psi omega'.split(' ');
    const up = 'A B \\Gamma \\Delta E Z H \\Theta I K \\Lambda M N \\Xi O \\Pi P \\Sigma T \\Upsilon \\Phi X \\Psi \\Omega'.split(' ');
    const m = {};
    'αβγδεζηθικλμνξοπρστυφχψω'.split('').forEach((c, i) => (m[c] = lo[i] === 'o' ? 'o' : '\\' + lo[i]));
    'ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩ'.split('').forEach((c, i) => (m[c] = up[i]));
    return m;
  })();
  // TeX функций: стандартные — командой, остальные — \operatorname
  const TEX_FN = {
    sin: '\\sin', cos: '\\cos', tan: '\\tan', cot: '\\cot', sec: '\\sec', csc: '\\csc',
    arcsin: '\\arcsin', arccos: '\\arccos', arctan: '\\arctan', arccot: '\\operatorname{arccot}',
    sinh: '\\sinh', cosh: '\\cosh', tanh: '\\tanh', ln: '\\ln', lg: '\\lg', log2: '\\log_2',
    sigma: '\\sigma', softplus: '\\operatorname{softplus}',
  };
  const fnName = (s) => (FN[s] ? s : ALIAS[s] && FN[ALIAS[s]] ? ALIAS[s] : null);
  const NAMES = Object.keys(FN).concat(Object.keys(ALIAS)).sort((a, b) => b.length - a.length);

  /* --------------------------------- лексер -------------------------------------- */
  /** Привести «рукописный» ввод к ASCII: −, ·, ×, ², ³, √, ** и т. п. Позиции символов сохраняются по возможности. */
  /** Группа в фигурных скобках с позиции i (s[i] === '{'): [содержимое, позиция после '}'] или null. */
  function braceGroup(s, i) {
    if (s[i] !== '{') return null;
    let depth = 0;
    for (let j = i; j < s.length; j++) {
      if (s[j] === '{') depth++;
      else if (s[j] === '}' && --depth === 0) return [s.slice(i + 1, j), j + 1];
    }
    return null;
  }

  /**
   * Запись TeX → обычная запись формулы (то, что ученик скопировал из ответа наставника или решения):
   * \frac{a}{b} → ((a)/(b)), \sqrt{a} → sqrt(a), \sqrt[n]{a} → (a)^(1/(n)), \cdot → *, \sin → sin, \left( → (, {…} → (…).
   */
  function fromTeX(src) {
    let s = String(src);
    if (!/[\\{}]/.test(s)) return s;
    s = s.replace(/\\(?:left|right|big|Big|bigg|Bigg)\s*([()[\]|.])/g, (m, c) => (c === '.' ? '' : c === '[' ? '(' : c === ']' ? ')' : c))
      .replace(/\\operatorname\s*\{\s*([a-zA-Z]+)\s*\}/g, '$1')
      .replace(/\\(?:mathrm|text)\s*\{\s*([^{}]*)\}/g, '$1')
      .replace(/\\(?:cdot|times|ast)/g, '*')
      .replace(/\\div/g, '/')
      .replace(/\\(?:,|;|:|!|quad|qquad)/g, ' ')
      .replace(/\\(?:displaystyle|textstyle)/g, '');
    // \frac и \sqrt — по скобкам, изнутри наружу
    for (let guard = 0; guard < 50; guard++) {
      const m = /\\(d|t)?frac\s*\{|\\sqrt\s*(\[[^\]]*\])?\s*\{/.exec(s);
      if (!m) break;
      const open = m.index + m[0].length - 1;
      const a = braceGroup(s, open);
      if (!a) break;
      if (m[0].includes('frac')) {
        let k = a[1];
        while (s[k] === ' ') k++;
        const b = braceGroup(s, k);
        if (!b) break;
        s = s.slice(0, m.index) + '((' + a[0] + ')/(' + b[0] + '))' + s.slice(b[1]);
      } else {
        const n = m[2] ? m[2].slice(1, -1).trim() : '';
        s = s.slice(0, m.index) + (n ? '((' + a[0] + ')^(1/(' + n + ')))' : 'sqrt(' + a[0] + ')') + s.slice(a[1]);
      }
    }
    return s.replace(/\\([a-zA-Z]+)/g, ' $1 ').replace(/\{/g, '(').replace(/\}/g, ')');
  }

  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const VULGAR = { '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4', '⅕': '1/5', '⅙': '1/6', '⅛': '1/8' };
  /** Надстрочные знаки → степень. Пробел после неё нужен: cos²5x — это cos²(5x), а не cos в степени 25. */
  const supToPow = (m) => { const d = [...m].map((c) => (c === '⁻' ? '-' : c === '⁺' ? '' : SUP.indexOf(c))).join(''); return /^\d+$/.test(d) ? '^' + d + ' ' : '^(' + d + ') '; };

  function normalize(src) {
    return fromTeX(String(src || ''))
      .replace(/[−–—]/g, '-')
      .replace(/[·×∙⋅]/g, '*')
      .replace(/÷/g, '/')
      .replace(/\*\*/g, '^')
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, supToPow)
      .replace(/(\d?)([½⅓⅔¼¾⅕⅙⅛])/g, (m, d, c) => (d ? m : '(' + VULGAR[c] + ')'))
      .replace(/√/g, 'sqrt')
      .replace(/(\d),(\d)/g, '$1.$2') // десятичная запятая
      .replace(/\s+/g, ' ')
      .trim();
  }

  function err(code, pos, extra) {
    return Object.assign(new Error(code), { code, pos, extra });
  }

  /**
   * Токены: {k: 'num'|'id'|'op'|'(' |')'|'|', v, pos}. Идентификатор из нескольких букв, который не функция и не
   * константа, разбивается на объявленные переменные и константы: «wx» → w, x; «xe» → x, e.
   */
  function tokenize(src, vars) {
    const out = [];
    let i = 0;
    const s = src;
    const varSet = new Set(vars);
    const longVars = vars.filter((v) => v.length > 1).sort((a, b) => b.length - a.length);
    while (i < s.length) {
      const c = s[i];
      if (c === ' ') {
        i++;
        continue;
      }
      if (/[0-9.]/.test(c)) {
        const m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i));
        if (!m) throw err('number', i);
        // «2e» — это 2·e, а не начало экспоненты: показатель берём только с цифрами
        out.push({ k: 'num', v: parseFloat(m[0]), pos: i, raw: m[0] });
        i += m[0].length;
        continue;
      }
      if (/[a-zA-Zα-ωΑ-Ωπσ_]/.test(c)) {
        const m = /^[a-zA-Zα-ωΑ-Ωπσ_][a-zA-Zα-ωΑ-Ωπσ_0-9]*/.exec(s.slice(i));
        const start = i;
        i += m[0].length;
        splitWord(m[0], start);
        continue;
      }
      if ('+-*/^'.includes(c)) {
        out.push({ k: 'op', v: c, pos: i });
        i++;
        continue;
      }
      if (c === '(' || c === '[' || c === '{') {
        out.push({ k: '(', v: c, pos: i });
        i++;
        continue;
      }
      if (c === ')' || c === ']' || c === '}') {
        out.push({ k: ')', v: c, pos: i });
        i++;
        continue;
      }
      if (c === '|') {
        out.push({ k: '|', v: c, pos: i });
        i++;
        continue;
      }
      throw err('char', i, c);
    }
    return out;

    function splitWord(word, pos) {
      let w = word;
      let p = pos;
      while (w.length) {
        // переменная из нескольких букв (если объявлена) — раньше функций: так «e1» не спутать
        const lv = longVars.find((v) => w.startsWith(v));
        if (lv && !NAMES.some((n) => n.length > lv.length && w.startsWith(n))) {
          out.push({ k: 'id', v: lv, pos: p, type: 'var' });
          w = w.slice(lv.length);
          p += lv.length;
          continue;
        }
        // в нижний регистр — только латиницу: заглавная Σ — буква, а не σ (логистическая функция)
        const lower = w.replace(/[A-Z]+/g, (c) => c.toLowerCase());
        const fn = NAMES.find((n) => lower.startsWith(n));
        if (fn) {
          out.push({ k: 'id', v: fnName(fn), pos: p, type: 'fn', raw: w.slice(0, fn.length) });
          w = w.slice(fn.length);
          p += fn.length;
          continue;
        }
        if (lower.startsWith('pi')) {
          out.push({ k: 'id', v: 'pi', pos: p, type: 'const' });
          w = w.slice(2);
          p += 2;
          continue;
        }
        const ch = w[0];
        if (varSet.has(ch)) out.push({ k: 'id', v: ch, pos: p, type: 'var' });
        else if (ch === 'e' || ch === 'π') out.push({ k: 'id', v: ch === 'e' ? 'e' : 'pi', pos: p, type: 'const' });
        else if (/[0-9]/.test(ch)) {
          const m = /^\d+/.exec(w);
          out.push({ k: 'num', v: parseFloat(m[0]), pos: p, raw: m[0] });
          w = w.slice(m[0].length);
          p += m[0].length;
          continue;
        } else throw err('unknown', p, w.length > 1 && /^[a-z]+$/i.test(w) ? w : ch);
        w = w.slice(1);
        p += 1;
      }
    }
  }

  /* --------------------------------- парсер -------------------------------------- *
   * sum   := term (('+'|'-') term)*
   * term  := unary (('*'|'/') unary | неявное умножение)*
   * unary := ('-'|'+') unary | power
   * power := atom ('^' unary)?                 — правоассоциативно: 2^3^2 = 2^(3^2); −x^2 = −(x^2)
   * atom  := num | var | const | fn [ '^' unary ] ( '(' sum ')' | factorChain ) | '(' sum ')' | '|' sum '|'
   * ------------------------------------------------------------------------------- */
  function parse(tokens, srcLen) {
    let i = 0;
    const peek = () => tokens[i];
    const next = () => tokens[i++];
    const endPos = () => (peek() ? peek().pos : srcLen);
    const startsAtom = (t) => !!t && (t.k === 'num' || t.k === 'id' || t.k === '(' || (t.k === '|' && absDepth === 0));
    let absDepth = 0;

    function sum() {
      let a = term();
      while (peek() && peek().k === 'op' && (peek().v === '+' || peek().v === '-')) {
        const op = next().v;
        const b = term();
        a = { t: op === '+' ? 'add' : 'sub', a, b };
      }
      return a;
    }
    function term() {
      let a = unary();
      for (;;) {
        const t = peek();
        if (t && t.k === 'op' && (t.v === '*' || t.v === '/')) {
          next();
          const b = unary();
          a = { t: t.v === '*' ? 'mul' : 'div', a, b };
        } else if (startsAtom(t)) {
          a = { t: 'mul', a, b: power(), implicit: true };
        } else return a;
      }
    }
    function unary() {
      const t = peek();
      if (t && t.k === 'op' && (t.v === '-' || t.v === '+')) {
        next();
        const a = unary();
        return t.v === '-' ? { t: 'neg', a } : a;
      }
      return power();
    }
    function power() {
      const base = atom();
      const t = peek();
      if (t && t.k === 'op' && t.v === '^') {
        next();
        return { t: 'pow', a: base, b: unary() };
      }
      return base;
    }
    function closeParen(open) {
      const t = next();
      if (!t || t.k !== ')') throw err('paren', t ? t.pos : srcLen, open.pos);
    }
    /** Аргумент функции без скобок: произведение чисел, переменных, констант и скобок (без новых функций). */
    function bareArg() {
      const factors = [];
      for (;;) {
        const t = peek();
        if (!t) break;
        if (t.k === '|' && absDepth === 0 && !factors.length) {
          // ln|x| — модуль сразу за функцией
          factors.push(atom());
        } else if (t.k === 'num' || (t.k === 'id' && t.type !== 'fn') || t.k === '(') {
          let f = simpleAtom();
          if (peek() && peek().k === 'op' && peek().v === '^') {
            next();
            f = { t: 'pow', a: f, b: unary() };
          }
          factors.push(f);
        } else break;
      }
      if (!factors.length) throw err('arg', endPos());
      return factors.reduce((a, b) => ({ t: 'mul', a, b, implicit: true }));
    }
    function simpleAtom() {
      const t = next();
      if (t.k === 'num') return { t: 'num', v: t.v, raw: t.raw };
      if (t.k === 'id' && t.type === 'var') return { t: 'var', n: t.v };
      if (t.k === 'id' && t.type === 'const') return { t: 'const', n: t.v };
      if (t.k === '(') {
        const a = sum();
        closeParen(t);
        return { t: 'paren', a };
      }
      throw err('unexpected', t.pos, t.v);
    }
    function atom() {
      const t = peek();
      if (!t) throw err('end', srcLen);
      if (t.k === 'id' && t.type === 'fn') {
        next();
        // степень функции: sin^2(x) = (sin x)^2
        let exp = null;
        if (peek() && peek().k === 'op' && peek().v === '^') {
          next();
          exp = unary();
        }
        let arg;
        if (peek() && peek().k === '(') {
          const open = next();
          arg = sum();
          closeParen(open);
        } else arg = bareArg();
        const node = { t: 'fn', f: t.v, a: arg };
        return exp ? { t: 'pow', a: node, b: exp } : node;
      }
      if (t.k === '|') {
        next();
        absDepth++;
        const a = sum();
        absDepth--;
        const c = next();
        if (!c || c.k !== '|') throw err('abs', c ? c.pos : srcLen, t.pos);
        return { t: 'fn', f: 'abs', a };
      }
      if (t.k === 'op') throw err('operator', t.pos, t.v);
      if (t.k === ')') throw err('unexpected', t.pos, t.v);
      return simpleAtom();
    }

    if (!tokens.length) throw err('empty', 0);
    const ast = sum();
    if (i < tokens.length) {
      const t = tokens[i];
      throw err(t.k === ')' ? 'extraParen' : 'unexpected', t.pos, t.v);
    }
    return ast;
  }

  /* --------------------------------- вычисление ---------------------------------- */
  function evaluate(n, scope) {
    switch (n.t) {
      case 'num': return n.v;
      case 'var': return scope[n.n];
      case 'const': return CONST[n.n];
      case 'paren': return evaluate(n.a, scope);
      case 'neg': return -evaluate(n.a, scope);
      case 'add': return evaluate(n.a, scope) + evaluate(n.b, scope);
      case 'sub': return evaluate(n.a, scope) - evaluate(n.b, scope);
      case 'mul': return evaluate(n.a, scope) * evaluate(n.b, scope);
      case 'div': return evaluate(n.a, scope) / evaluate(n.b, scope);
      case 'pow': {
        const a = evaluate(n.a, scope);
        const b = evaluate(n.b, scope);
        // отрицательное основание и «дробный» показатель с нечётным знаменателем: (−8)^(1/3) = −2
        if (a < 0 && !Number.isInteger(b)) {
          for (const q of [3, 5, 7]) {
            const p = b * q;
            if (Math.abs(p - Math.round(p)) < 1e-9) {
              const r = Math.pow(-a, b);
              return Math.round(p) % 2 === 0 ? r : -r;
            }
          }
        }
        return Math.pow(a, b);
      }
      case 'fn': return FN[n.f](evaluate(n.a, scope));
      default: return NaN;
    }
  }

  /** Какие переменные встречаются в выражении. */
  function varsOf(n, set = new Set()) {
    if (!n) return set;
    if (n.t === 'var') set.add(n.n);
    if (n.a) varsOf(n.a, set);
    if (n.b) varsOf(n.b, set);
    return set;
  }

  /* --------------------------------- TeX ----------------------------------------- */
  const PREC = { add: 1, sub: 1, neg: 2, mul: 3, div: 3, pow: 5, fn: 6, num: 7, var: 7, const: 7, paren: 7 };
  const texNum = (n) => {
    let s = n.raw || String(n.v);
    if (/e/i.test(s)) return String(n.v);
    return s;
  };
  /**
   * o — необязательно: names — свой TeX переменных ({eta: '\\eta', x0: 'x_{0}'}); dot — «·» между множителями, если
   * хотя бы один из них число (подстановка чисел: 0,25 · (−6), а не 0,25(−6)).
   */
  const numLike = (x) => x.t === 'num' || (x.t === 'neg' && numLike(x.a)) || (x.t === 'paren' && numLike(x.a));
  function toTeX(n, decimal = '.', o) {
    const T = (x) => toTeX(x, decimal, o);
    const UP = (x) => T(x).replace(/\\dfrac/g, '\\frac'); // дробь в показателе — мелкая: крупная раздвигает строку
    const wrap = (x, need) => (need ? '\\left(' + T(x) + '\\right)' : T(x));
    switch (n.t) {
      case 'num': return decimal === ',' ? texNum(n).replace('.', '{,}') : texNum(n);
      case 'var': if (o && o.names && o.names[n.n]) return o.names[n.n];
        return n.n.length > 1 ? n.n.replace(/^([a-z])(\d+)$/i, '$1_{$2}') : GREEK_TEX[n.n] || n.n;
      case 'const': return n.n === 'pi' ? '\\pi' : 'e';
      // дробь видна и без скобок: ((4)/(1)) из записи \\frac{4}{1} — просто \\dfrac{4}{1}
      case 'paren': return n.a.t === 'div' ? T(n.a) : '\\left(' + T(n.a) + '\\right)';
      case 'neg': return '-' + wrap(n.a, PREC[n.a.t] <= 2 && n.a.t !== 'paren');
      case 'add': return T(n.a) + ' + ' + T(n.b);
      case 'sub': return T(n.a) + ' - ' + wrap(n.b, PREC[n.b.t] <= 1 || n.b.t === 'neg');
      case 'mul': {
        const left = wrap(n.a, PREC[n.a.t] < 2);
        const right = wrap(n.b, PREC[n.b.t] < 3);
        // точка — перед числом справа; иначе, как от руки, без знака: 2x, x\sin x, (x+1)(x-1)
        return left + (/^[0-9]/.test(right) || (o && o.dot && (numLike(n.a) || numLike(n.b))) ? ' \\cdot ' : ' ') + right;
      }
      case 'div': return '\\dfrac{' + T(n.a.t === 'paren' ? n.a.a : n.a) + '}{' + T(n.b.t === 'paren' ? n.b.a : n.b) + '}';
      case 'pow': {
        const b = n.b.t === 'paren' ? n.b.a : n.b;
        if (n.a.t === 'const' && n.a.n === 'e') return 'e^{' + UP(b) + '}';
        if (n.a.t === 'fn' && TEX_FN[n.a.f] && !['log2'].includes(n.a.f)) return TEX_FN[n.a.f] + '^{' + UP(b) + '}\\left(' + T(n.a.a) + '\\right)';
        const base = n.a.t === 'paren' ? '\\left(' + T(n.a.a) + '\\right)' : wrap(n.a, PREC[n.a.t] <= 5 || n.a.t === 'fn');
        return base + '^{' + UP(b) + '}';
      }
      case 'fn': {
        const a = n.a.t === 'paren' ? n.a.a : n.a;
        if (n.f === 'sqrt') return '\\sqrt{' + T(a) + '}';
        if (n.f === 'cbrt') return '\\sqrt[3]{' + T(a) + '}';
        if (n.f === 'abs') return '\\left|' + T(a) + '\\right|';
        if (n.f === 'exp') return 'e^{' + UP(a) + '}';
        return TEX_FN[n.f] + '\\left(' + T(a) + '\\right)';
      }
      default: return '';
    }
  }

  /* --------------------------------- текст и подстановка -------------------------- */
  /**
   * Выражение обратно в строку, которую понимает compile: 5(3x+1)^4 · 3, sin(x^2), e^(-2x).
   * Скобки — только нужные; умножение — «·» (compile читает его как «*»), перед скобкой или буквой после числа — без знака.
   */
  function toText(n) {
    const P = (x) => PREC[x.t] || 7;
    const W = (x, need) => (need ? '(' + toText(x) + ')' : toText(x));
    switch (n.t) {
      case 'num': return n.raw || String(n.v);
      case 'var': return n.n;
      case 'const': return n.n;
      case 'paren': return ['num', 'var', 'const', 'fn', 'paren'].includes(n.a.t) ? toText(n.a) : '(' + toText(n.a) + ')';
      // −a·b и −a/b читаются так же, как −(a·b) и −(a/b): скобки только для суммы и второго минуса
      case 'neg': return '-' + W(n.a, P(n.a) <= 2 && n.a.t !== 'paren');
      case 'add': return toText(n.a) + ' + ' + toText(n.b);
      case 'sub': return toText(n.a) + ' - ' + W(n.b, (P(n.b) <= 2 && n.b.t !== 'paren'));
      case 'mul': {
        const a = W(n.a, P(n.a) < 2 && n.a.t !== 'paren');
        const b = W(n.b, P(n.b) < 3 && n.b.t !== 'paren');
        const num = n.a.t === 'num' || (n.a.t === 'neg' && n.a.a.t === 'num');
        const tight = num && /^[a-zπ(]/i.test(b) && !/^e(\^|$)/.test(b);
        return a + (tight ? '' : ' · ') + b;
      }
      case 'div': return W(n.a, P(n.a) < 3 && n.a.t !== 'paren') + '/' + W(n.b, P(n.b) < 5 && n.b.t !== 'paren');
      case 'pow': {
        const base = n.a.t === 'paren' ? n.a.a : n.a;
        const a = ['num', 'var', 'const'].includes(base.t) && !(base.t === 'num' && base.v < 0) ? toText(base) : '(' + toText(base) + ')';
        const b = n.b.t === 'paren' ? toText(n.b) : W(n.b, P(n.b) < 7 || (n.b.t === 'num' && n.b.v < 0));
        return a + '^' + b;
      }
      case 'fn': return n.f + '(' + toText(n.a.t === 'paren' ? n.a.a : n.a) + ')';
      default: return '';
    }
  }

  /** Подставить вместо переменных выражения: map — {u: ast, …}; подставленное берётся в скобки, где нужно. */
  function substitute(n, map) {
    if (!n) return n;
    if (n.t === 'var' && map[n.n]) {
      const r = map[n.n];
      return r.t === 'num' || r.t === 'var' || r.t === 'const' || r.t === 'fn' || r.t === 'paren' ? r : { t: 'paren', a: r };
    }
    const out = Object.assign({}, n);
    if (n.a) out.a = substitute(n.a, map);
    if (n.b) out.b = substitute(n.b, map);
    return out;
  }

  /* --------------------------- символьная производная ----------------------------- */
  // Для подсказок тренажёра: ответ звена цепочки показывается и подставляется формулой, а не числом.
  // Упрощение — только надёжные правила (числа, 0 и 1, знак, числовой множитель вперёд); результат всегда
  // сверяется численно тем, кто его использует.
  const num = (v) => {
    v = Math.round(v * 1e9) / 1e9;
    return v < 0 ? { t: 'neg', a: { t: 'num', v: -v } } : { t: 'num', v: v === 0 ? 0 : v };
  };
  const nice = (v) => Number.isFinite(v) && Math.abs(v) < 1e6 && Math.abs(v * 1e6 - Math.round(v * 1e6)) < 1e-6;
  /** Число со знаком, если узел — число (с минусами и скобками), иначе null. */
  function numOf(n) {
    if (n.t === 'paren') return numOf(n.a);
    if (n.t === 'num') return n.v;
    if (n.t === 'neg') {
      const v = numOf(n.a);
      return v == null ? null : -v;
    }
    return null;
  }
  /** Числовой множитель и остальное: −3·u² → [−3, u²]; число → [c, null]. */
  function split(n) {
    if (n.t === 'paren') return split(n.a);
    const v = numOf(n);
    if (v != null) return [v, null];
    if (n.t === 'neg') {
      const [c, r] = split(n.a);
      return [-c, r];
    }
    if (n.t === 'mul') {
      const [ca, ra] = split(n.a);
      const [cb, rb] = split(n.b);
      if (nice(ca * cb)) return [ca * cb, ra && rb ? { t: 'mul', a: ra, b: rb } : ra || rb];
    }
    return [1, n];
  }
  function scale(c, r) {
    if (!r || c === 0) return num(r ? 0 : c);
    if (c === 1) return r;
    if (c === -1) return { t: 'neg', a: r };
    return { t: 'mul', a: num(c), b: r };
  }

  const same = (a, b) => toText(a) === toText(b);
  /** Произведение без числовых множителей: u·u → u², u·u³ → u⁴, a·(1/b) → a/b. */
  function joinMul(a, b) {
    const base = (x) => (x.t === 'pow' && numOf(x.b) != null ? [x.a, numOf(x.b)] : [x, 1]);
    const [ba, ka] = base(a);
    const [bb, kb] = base(b);
    if (same(ba, bb) && nice(ka + kb)) return simplify({ t: 'pow', a: ba, b: num(ka + kb) });
    if (b.t === 'div' && numOf(b.a) === 1) return { t: 'div', a, b: b.b };
    if (a.t === 'div' && numOf(a.a) === 1) return { t: 'div', a: b, b: a.b };
    return { t: 'mul', a, b };
  }

  /** Упростить выражение (скобки уходят: toText и toTeX ставят их сами, где нужно). */
  function simplify(n) {
    const S = simplify;
    switch (n.t) {
      case 'num': case 'var': case 'const': return n;
      case 'paren': return S(n.a);
      case 'neg': {
        const [c, r] = split(S(n.a));
        return scale(-c, r);
      }
      case 'add': case 'sub': {
        const a = S(n.a);
        let b = S(n.b);
        const va = numOf(a);
        const vb = numOf(b);
        if (va != null && vb != null && nice(n.t === 'add' ? va + vb : va - vb)) return num(n.t === 'add' ? va + vb : va - vb);
        if (vb === 0) return a;
        if (va === 0) return n.t === 'add' ? b : S({ t: 'neg', a: b });
        let op = n.t;
        const [cb, rb] = split(b);
        if (cb < 0) {
          op = op === 'add' ? 'sub' : 'add';
          b = scale(-cb, rb);
        }
        return { t: op, a, b };
      }
      case 'mul': {
        const a = S(n.a);
        const b = S(n.b);
        const [ca, ra] = split(a);
        const [cb, rb] = split(b);
        if (ca * cb === 0) return num(0);
        if (!nice(ca * cb)) return { t: 'mul', a, b };
        return scale(ca * cb, ra && rb ? joinMul(ra, rb) : ra || rb);
      }
      case 'div': {
        const a = S(n.a);
        const b = S(n.b);
        const va = numOf(a);
        const vb = numOf(b);
        if (va === 0) return num(0);
        if (vb === 1) return a;
        const [ca, ra] = split(a);
        if (vb != null && nice(ca / vb)) return scale(ca / vb, ra);
        const [cb, rb] = split(b);
        let sign = 1;
        let A = a;
        let B = b;
        if (ca < 0) {
          sign = -sign;
          A = scale(-ca, ra);
        }
        if (cb < 0) {
          sign = -sign;
          B = scale(-cb, rb);
        }
        const q = { t: 'div', a: A, b: B };
        return sign < 0 ? { t: 'neg', a: q } : q;
      }
      case 'pow': {
        const a = S(n.a);
        const b = S(n.b);
        const vb = numOf(b);
        if (vb === 0) return num(1);
        if (vb === 1) return a;
        const va = numOf(a);
        if (va != null && vb != null && Number.isInteger(vb) && nice(Math.pow(va, vb))) return num(Math.pow(va, vb));
        return { t: 'pow', a, b };
      }
      case 'fn': return { t: 'fn', f: n.f, a: S(n.a) };
      default: return n;
    }
  }

  const F1 = (f, a) => ({ t: 'fn', f, a });
  const M = (a, b) => ({ t: 'mul', a, b });
  const Dv = (a, b) => ({ t: 'div', a, b });
  const P2 = (a) => ({ t: 'pow', a, b: num(2) });
  const NEG = (a) => ({ t: 'neg', a });
  const ONE = { t: 'num', v: 1 };
  /** Производная внешней функции f в точке a (как в таблице производных); null — функции нет в таблице. */
  const OUTER = {
    sin: (a) => F1('cos', a),
    cos: (a) => NEG(F1('sin', a)),
    tan: (a) => Dv(ONE, P2(F1('cos', a))),
    cot: (a) => NEG(Dv(ONE, P2(F1('sin', a)))),
    sec: (a) => M(F1('sec', a), F1('tan', a)),
    csc: (a) => NEG(M(F1('csc', a), F1('cot', a))),
    arcsin: (a) => Dv(ONE, F1('sqrt', { t: 'sub', a: ONE, b: P2(a) })),
    arccos: (a) => NEG(Dv(ONE, F1('sqrt', { t: 'sub', a: ONE, b: P2(a) }))),
    arctan: (a) => Dv(ONE, { t: 'add', a: ONE, b: P2(a) }),
    arccot: (a) => NEG(Dv(ONE, { t: 'add', a: ONE, b: P2(a) })),
    sinh: (a) => F1('cosh', a),
    cosh: (a) => F1('sinh', a),
    tanh: (a) => Dv(ONE, P2(F1('cosh', a))),
    exp: (a) => F1('exp', a),
    ln: (a) => Dv(ONE, a),
    lg: (a) => Dv(ONE, M(a, F1('ln', num(10)))),
    log2: (a) => Dv(ONE, M(a, F1('ln', num(2)))),
    sqrt: (a) => Dv(ONE, M(num(2), F1('sqrt', a))),
    cbrt: (a) => Dv(ONE, M(num(3), P2(F1('cbrt', a)))),
    abs: (a) => Dv(a, F1('abs', a)),
    sigma: (a) => M(F1('sigma', a), { t: 'sub', a: ONE, b: F1('sigma', a) }),
    softplus: (a) => F1('sigma', a),
  };

  /** Производная выражения по переменной v (остальные переменные — постоянные), упрощённая; null — не умеем. */
  function diff(n, v) {
    const dep = (x) => varsOf(x).has(v);
    function d(x) {
      if (!dep(x)) return num(0);
      switch (x.t) {
        case 'var': return num(1);
        case 'paren': return d(x.a);
        case 'neg': return NEG(d(x.a));
        case 'add': case 'sub': return { t: x.t, a: d(x.a), b: d(x.b) };
        case 'mul':
          if (!dep(x.a)) return M(x.a, d(x.b));
          if (!dep(x.b)) return M(d(x.a), x.b);
          return { t: 'add', a: M(d(x.a), x.b), b: M(x.a, d(x.b)) };
        case 'div':
          if (!dep(x.b)) return Dv(d(x.a), x.b);
          // c/Bᵏ: −k·c·B′/Bᵏ⁺¹ — короче, чем по правилу частного
          if (!dep(x.a) && x.b.t === 'pow' && !dep(x.b.b)) return NEG(Dv(M(M(x.a, x.b.b), d(x.b.a)), { t: 'pow', a: x.b.a, b: { t: 'add', a: x.b.b, b: ONE } }));
          if (!dep(x.a)) return NEG(Dv(M(x.a, d(x.b)), P2(x.b)));
          return Dv({ t: 'sub', a: M(d(x.a), x.b), b: M(x.a, d(x.b)) }, P2(x.b));
        case 'pow': {
          const A = x.a;
          const B = x.b;
          if (!dep(B)) return M(d(A), M(B, { t: 'pow', a: A, b: { t: 'sub', a: B, b: ONE } }));
          if (A.t === 'const' && A.n === 'e') return M(d(B), x);
          if (!dep(A)) return M(d(B), M(x, F1('ln', A)));
          return M(x, { t: 'add', a: M(d(B), F1('ln', A)), b: Dv(M(B, d(A)), A) });
        }
        case 'fn': {
          if (!OUTER[x.f]) throw new Error('no-rule');
          return M(d(x.a), OUTER[x.f](x.a));
        }
        default: return num(0);
      }
    }
    try {
      return simplify(d(n));
    } catch (e) {
      return null;
    }
  }

  /* --------------------------------- компиляция ---------------------------------- */
  /**
   * Разобрать выражение. vars — допустимые переменные. Ответ:
   * {ok: true, ast, vars: [...использованные], eval(scope), tex(decimal)} или
   * {ok: false, error: {code, pos, extra}} — коды: empty, char, number, unknown, paren, extraParen, abs, arg,
   * operator, unexpected, end.
   */
  function compile(src, vars = ['x']) {
    const text = normalize(src);
    try {
      const ast = parse(tokenize(text, vars), text.length);
      return {
        ok: true,
        src: text,
        ast,
        vars: Array.from(varsOf(ast)),
        eval: (scope) => evaluate(ast, scope || {}),
        tex: (decimal, o) => toTeX(ast, decimal, o),
      };
    } catch (e) {
      if (!e.code) throw e;
      return { ok: false, src: text, error: { code: e.code, pos: e.pos, extra: e.extra } };
    }
  }

  /* --------------------------------- случайные точки ----------------------------- */
  /** Mulberry32 — тот же генератор, что в курсе бустинга: одинаковый seed → одинаковые точки. */
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  /** Хеш строки → seed (FNV-1a). */
  function seedOf(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /** n точек: ranges — {x: [min, max], …}. Точки не совпадают с границами (часто там особенность). */
  function samplePoints(ranges, n, seed = 1) {
    const r = rng(seed);
    const names = Object.keys(ranges);
    const pts = [];
    for (let k = 0; k < n; k++) {
      const p = {};
      for (const v of names) {
        const [lo, hi] = ranges[v];
        p[v] = lo + (hi - lo) * (0.03 + 0.94 * r());
      }
      pts.push(p);
    }
    return pts;
  }

  const finite = (x) => typeof x === 'number' && Number.isFinite(x);
  const close = (a, b, tol) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

  /**
   * Численная производная f по переменной v в точке p: центральная разность с экстраполяцией Ричардсона
   * (порядок h⁴); шаг — относительный. NaN, если рядом с точкой функция не определена.
   */
  function derivative(f, p, v) {
    const x = p[v];
    const at = (h) => {
      const a = Object.assign({}, p, { [v]: x + h });
      const b = Object.assign({}, p, { [v]: x - h });
      return (f(a) - f(b)) / (2 * h);
    };
    const est = (h) => {
      const d1 = at(h);
      const d2 = at(h / 2);
      const d = (4 * d2 - d1) / 3;
      // контроль: с шагом вдвое меньше оценка должна сойтись
      const d3 = at(h / 4);
      const dd = (4 * d3 - d2) / 3;
      if (!finite(d) || !finite(dd)) return NaN;
      return close(d, dd, 1e-5) ? dd : NaN;
    };
    const r = est(1e-3 * Math.max(1, Math.abs(x)));
    // переменная звена цепочки бывает очень малой (u ≈ 10⁻⁵): шаг 10⁻³ перескакивает особую точку — шаг по величине x
    if (!finite(r) && x !== 0 && Math.abs(x) < 1) return est(1e-3 * Math.abs(x));
    return r;
  }

  /**
   * Совпадают ли два выражения (функции от scope) в точках области: {ok, tested, at?: {point, a, b}}.
   * Точки, где хотя бы одно из выражений не определено, пропускаются; нужно minValid годных точек.
   */
  function equivalent(fa, fb, ranges, opts = {}) {
    const n = opts.n || 12;
    const tol = opts.tol || 1e-6;
    const minValid = opts.minValid || 4;
    // точек — с запасом: на узкой области определения (√ln 2x при x ∈ [0,2; 0,6]) первых 3n не хватает;
    // генератор последовательный, поэтому первые 3n точек — те же, что раньше
    const pts = samplePoints(ranges, n * 30, opts.seed || 7);
    let tested = 0;
    for (const p of pts) {
      const a = fa(p);
      const b = fb(p);
      if (!finite(a) || !finite(b)) continue;
      tested++;
      if (!close(a, b, tol)) return { ok: false, tested, at: { point: p, a, b } };
      if (tested >= n) break;
    }
    if (tested < minValid) return { ok: false, tested, undefinedDomain: true };
    return { ok: true, tested };
  }

  /** Проверка формулы производной: d(f)/d(v) = g в точках области. */
  function checkDerivative(f, g, v, ranges, opts = {}) {
    const n = opts.n || 10;
    const pts = samplePoints(ranges, n * 30, opts.seed || 11); // с запасом — см. equivalent
    let tested = 0;
    for (const p of pts) {
      const num = derivative(f, p, v);
      const b = g(p);
      if (!finite(num) || !finite(b)) continue;
      tested++;
      if (!close(num, b, opts.tol || 2e-5)) return { ok: false, tested, at: { point: p, numeric: num, given: b } };
      if (tested >= n) break;
    }
    if (tested < (opts.minValid || 4)) return { ok: false, tested, undefinedDomain: true };
    return { ok: true, tested };
  }

  MC.expr = { compile, normalize, fromTeX, evaluate, toTeX, toText, substitute, varsOf, simplify, diff, derivative, equivalent, checkDerivative, samplePoints, rng, seedOf, finite, close, FN: Object.keys(FN) };
})(typeof window !== 'undefined' ? window : globalThis);
