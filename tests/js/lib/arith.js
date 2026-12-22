// Помощник тестов тренажёров: арифметика TeX-строк (nntrainer.test.js, rnntrainer.test.js, transformertrainer.test.js).
'use strict';

/** Арифметика TeX-строки: «a = b = c» — соседние части, которые считаются числом, должны совпасть. */
function arith(tex) {
  const brace = (s, i) => { let d = 0; for (let k = i; k < s.length; k++) { if (s[k] === '{') d++; else if (s[k] === '}') { d--; if (!d) return k; } } return -1; };
  const conv = (s0) => {
    let s = s0.replace(/\{,\}/g, '.').replace(/\\(?:left|right|bigl|bigr|Bigl|Bigr|,|;|!|quad)/g, ' ').replace(/\\ /g, ' ').replace(/−/g, '-');
    for (let g = 0; g < 20 && /\\t?frac/.test(s); g++) {
      const m = /\\t?frac/.exec(s);
      const i = m.index + m[0].length;
      if (s[i] !== '{') { s = s.slice(0, m.index) + '(' + s[i] + '/' + s[i + 1] + ')' + s.slice(i + 2); continue; }
      const e1 = brace(s, i);
      const e2 = brace(s, e1 + 1);
      if (e1 < 0 || e2 < 0) return null;
      s = s.slice(0, m.index) + '((' + s.slice(i + 1, e1) + ')/(' + s.slice(e1 + 2, e2) + '))' + s.slice(e2 + 1);
    }
    for (let g = 0; g < 10 && /\\sqrt\{/.test(s); g++) { const i = s.indexOf('\\sqrt{'); const e = brace(s, i + 5); s = s.slice(0, i) + 'Math.sqrt(' + s.slice(i + 6, e) + ')' + s.slice(e + 1); }
    s = s.replace(/(\d)\s*\\cdot\s*10\^\{(-?\d+)\}/g, '$1e$2');
    for (let g = 0; g < 10 && /e\^\{/.test(s); g++) { const i = s.indexOf('e^{'); const e = brace(s, i + 2); s = s.slice(0, i) + 'Math.exp(' + s.slice(i + 3, e) + ')' + s.slice(e + 1); }
    for (let g = 0; g < 10 && /\^\{/.test(s); g++) { const i = s.indexOf('^{'); const e = brace(s, i + 1); s = s.slice(0, i) + '**(' + s.slice(i + 2, e) + ')' + s.slice(e + 1); }
    s = s.replace(/\\cdot/g, '*').replace(/\\max/g, 'Math.max').replace(/\\sigma/g, 'SIG').replace(/\\tanh/g, 'Math.tanh').replace(/\\ln/g, 'Math.log').replace(/Math\.log\s+([\d.]+)/g, 'Math.log($1)').trim();
    if (!s || !/\d/.test(s) || /[a-zA-Z\\]/.test(s.replace(/Math\.(exp|sqrt|max|tanh|log)|SIG|e-?\d/g, ''))) return null;
    try { const v = Function('SIG', 'return (' + s + ')')((x) => 1 / (1 + Math.exp(-x))); return Number.isFinite(v) ? v : null; } catch (e) { return null; }
  };
  if (!tex || /bmatrix|\\to|:\\/.test(tex)) return { checked: 0, bad: null };
  const vals = tex.split(/=(?![^{]*\})/).map((x) => conv(x.trim())).filter((v) => v != null);
  let checked = 0;
  for (let k = 1; k < vals.length; k++) {
    checked++;
    const a = vals[k - 1];
    const b = vals[k];
    if (Math.abs(a - b) > Math.max(5e-3 * Math.max(Math.abs(a), Math.abs(b)), 2e-4)) return { checked, bad: a + ' ≠ ' + b };
  }
  return { checked, bad: null };
}

module.exports = { arith };
