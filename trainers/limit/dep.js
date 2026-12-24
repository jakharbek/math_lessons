/* =====================================================================================
 * Тренажёр «Предел»: «Что если» под решённой задачей (MC.limitDep) — поменять число в условии и увидеть, что стало с пределом.
 *
 *   numbersOf(kind, spec) — числа условия, которые можно менять: {field, i, at, end, v, pow, min, max, step};
 *   withNumber(spec, q, v) — то же условие с другим числом; outcome(p, spec, lang) — {p, list} задача с новыми данными и её
 *   величины, {z} — если решать в этом формате уже нечего, или {error, why} — причины словами;
 *   insight(p, base, now, lang) — что изменилось и чего это не коснулось (строки из посчитанных величин).
 *   mount(p, {lang, reveal, exam}) — блок карточки. До решения закрыт: иначе числа выдали бы ответ.
 * Считает тот же движок, что и ответы (MC.limit); разбор «неправильных» условий — MC.limitSolve.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const E = MC.limit;
  const X = MC.expr;
  const S = MC.limSeries;
  const { ix, split, ruForm, KDESC } = MC.limitTexts;
  const LG = ['ru', 'en', 'uz'];
  const G = () => MC.limitTrainer._pure;
  const times = (k) => k + ' ' + ruForm(k, 'раз', 'раза', 'раз');
  const TXT = split({
    title: ['Что если', 'What if', 'Agar shunday bo‘lsa'], sub: ['поменяйте число в условии и посмотрите, что стало с пределом', 'change a number in the statement and see what happens to the limit', 'shartdagi sonni o‘zgartiring va limit bilan nima bo‘lganini ko‘ring'],
    closed: ['Блок откроется, когда вы решите задачу: иначе числа выдали бы ответ.', 'The block opens when you have solved the problem: otherwise the numbers would give the answer away.', 'Masalani yechganingizda ochiladi: aks holda sonlar javobni aytib qo‘yardi.'],
    show: ['Открыть сейчас', 'Open now', 'Hozir ochish'], warn: ['Шаги будут засчитаны как показанные.', 'The steps will count as shown.', 'Qadamlar ko‘rsatilgan deb hisoblanadi.'],
    hint: ['Числа в записи — кнопки. Выберите одно и двигайте ползунок. Пунктир — прежняя функция.', 'The numbers in the record are buttons. Choose one and move the slider. The dashed line is the old function.', 'Yozuvdagi sonlar — tugmalar. Birini tanlab, surgichni suring. Punktir — avvalgi funksiya.'],
    hint2: ['Числа в записи — кнопки. Выберите одно и двигайте ползунок.', 'The numbers in the record are buttons. Choose one and move the slider.', 'Yozuvdagi sonlar — tugmalar. Birini tanlab, surgichni suring.'],
    value: ['Новое число', 'New number', 'Yangi son'], reset: ['Как в условии', 'As in the statement', 'Shartdagidek'], num: [(v) => 'Изменить число ' + v, (v) => 'Change the number ' + v, (v) => v + ' sonini o‘zgartirish'],
    what: ['Величина', 'Quantity', 'Kattalik'], was: ['Было', 'Before', 'Edi'], now: ['Стало', 'Now', 'Bo‘ldi'],
    diff: [(n, m) => 'Изменилось величин: ' + n + ' из ' + m + '.', (n, m) => 'Quantities changed: ' + n + ' of ' + m + '.', (n, m) => 'O‘zgargan kattaliklar: ' + m + ' tadan ' + n + ' tasi.'], none: ['Пока всё как в условии.', 'Everything is still as in the statement.', 'Hozircha hammasi shartdagidek.'],
    rule: [(t) => 'С таким числом задачи этого формата не получится. Его правило: ' + t, (t) => 'This number does not give a problem of this format. Its rule: ' + t, (t) => 'Bunday son bilan bu formatdagi masala chiqmaydi. Uning qoidasi: ' + t],
    bad: ['С такими числами функция рядом с точкой не определена или предел не находится.', 'With these numbers the function is undefined near the point or the limit cannot be found.', 'Bunday sonlarda funksiya nuqta yaqinida aniqlanmagan yoki limit topilmaydi.'],
    gone: ['С этими числами приём задачи больше не нужен: вот что происходит на самом деле.', 'With these numbers the technique of the problem is no longer needed: this is what really happens.', 'Bu sonlarda masalaning usuli endi kerak emas: aslida mana nima bo‘ladi.'],
    iSame: [(l) => 'Предел не изменился и равен $' + l + '$: на него это число не влияет.', (l) => 'The limit has not changed and equals $' + l + '$: this number does not affect it.', (l) => 'Limit o‘zgarmadi, u $' + l + '$ ga teng: bu son unga ta’sir qilmaydi.'],
    iNum: [(a, b) => 'Предел был $' + a + '$, стал $' + b + '$.', (a, b) => 'The limit was $' + a + '$ and became $' + b + '$.', (a, b) => 'Limit $' + a + '$ edi, $' + b + '$ bo‘ldi.'],
    iLost: [(a, w) => 'Предел был $' + a + '$, а теперь его нет' + (w ? ': ' + w + ' больше не приходят к одному числу.' : '.'), (a, w) => 'The limit was $' + a + '$, and now there is none' + (w ? ': ' + w + ' no longer come to one number.' : '.'), (a, w) => 'Limit $' + a + '$ edi, endi esa yo‘q' + (w ? ': ' + w + ' endi bitta songa kelmaydi.' : '.')],
    wSides: ['стороны', 'the sides', 'tomonlar'], wPath: ['пути', 'the paths', 'yo‘llar'], wSeq: ['чётные и нечётные номера', 'the even and the odd terms', 'juft va toq raqamlar'],
    iFound: [(b) => 'Предела не было, а теперь он есть и равен $' + b + '$.', (b) => 'There was no limit, and now there is one: $' + b + '$.', (b) => 'Limit yo‘q edi, endi bor va $' + b + '$ ga teng.'],
    iNone: ['Предела по-прежнему нет.', 'There is still no limit.', 'Limit hali ham yo‘q.'],
    iForm: [(a, b) => 'Изменился и вид: было $' + a + '$, стало $' + b + '$.', (a, b) => 'The form has changed too: it was $' + a + '$, now it is $' + b + '$.', (a, b) => 'Ko‘rinish ham o‘zgardi: $' + a + '$ edi, $' + b + '$ bo‘ldi.'],
    iGone: [(a) => 'Неопределённость $' + a + '$ исчезла: числитель и знаменатель больше не обращаются в ноль вместе.', (a) => 'The form $' + a + '$ has disappeared: the numerator and the denominator no longer vanish together.', (a) => '$' + a + '$ aniqmaslik yo‘qoldi: surat va maxraj endi birga nolga aylanmaydi.'],
    iDelta: [(k, m) => 'Точность изменилась в ' + times(k) + ', а подходящее окно — в ' + times(m) + '.', (k, m) => 'The accuracy changed by a factor of ' + k + ' and the suitable window by a factor of ' + m + '.', (k, m) => 'Aniqlik ' + k + ' marta, mos oyna esa ' + m + ' marta o‘zgardi.'],
    iEpsL: ['Предел от точности не зависит: $\\varepsilon$ меняет только окно или номер, но не число $L$.', 'The limit does not depend on the accuracy: $\\varepsilon$ changes only the window or the number of the term, never $L$.', 'Limit aniqlikka bog‘liq emas: $\\varepsilon$ faqat oyna yoki raqamni o‘zgartiradi, $L$ ni emas.'],
    iN: [(a, b) => 'Номер, с которого точность соблюдается, был ' + a + ', стал ' + b + '.', (a, b) => 'The number from which the accuracy holds was ' + a + ' and became ' + b + '.', (a, b) => 'Aniqlik bajariladigan raqam ' + a + ' edi, ' + b + ' bo‘ldi.'],
    path: [(i) => 'путь ' + i, (i) => 'path ' + i, (i) => i + '-yo‘l'],
  });
  const TX = (lang) => TXT[LG[ix(lang)]];
  const NAMES = { f: 'f', l: 'f, x < a', r: 'f, x > a', c: 'f(a)', a: 'a', base: 'base', pow: 'pow', eps: 'ε', m: 'm', g: 'g', lo: 'min g', hi: 'max g' };
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function numbersOf(kind, s) {
    const out = [];
    const text = (field, i, str) => {
      const re = /\d+(?:[.,]\d+)?/g;
      for (let m = re.exec(str); m; m = re.exec(str)) {
        const v = Number(m[0].replace(',', '.'));
        const pow = /\^\(?$/.test(str.slice(0, m.index));
        const int = Number.isInteger(v);
        const unary = /\([-]$/.test(str.slice(0, m.index)) || (m.index === 1 && str[0] === '-');
        if (unary && /^\)\^/.test(str.slice(m.index + m[0].length))) continue; // (-1)^n: чередование знака — не число для ползунка
        out.push({ field, i, at: m.index, end: m.index + m[0].length, v, pow, min: pow ? 1 : 0, max: pow ? Math.max(5, v + 2) : Math.max(10, 2 * v), step: int ? 1 : 0.1 });
      }
    };
    E.FIELDS[kind].forEach((n) => {
      if (n === 'paths') s.paths.forEach((t, i) => text(n, i, t));
      else if (n === 'eps') { if (kind === 'eps' || kind === 'seq') out.push({ field: n, i: null, at: 0, end: 0, v: s.eps, whole: true, min: 0.01, max: kind === 'seq' ? 0.5 : Math.max(1, s.eps * 2), step: 0.01 }); }
      else if (n === 'lo' || n === 'hi') return;
      else if (s[n] != null && s[n] !== '' && !/inf/.test(s[n])) text(n, null, String(s[n]));
      return undefined;
    });
    return out;
  }
  function withNumber(spec, q, v) {
    const s = clone(spec);
    if (q.whole) { s[q.field] = v; return s; }
    const put = (t) => t.slice(0, q.at) + String(v) + t.slice(q.end);
    if (q.field === 'paths') s.paths[q.i] = put(s.paths[q.i]); else s[q.field] = put(String(s[q.field]));
    return s;
  }
  function listOf(p, lang) {
    const D = E.dataOf(p);
    return D.steps.flatMap((s) => s.fields.map((f) => ({ name: f.name, tex: f.lhs, show: f.type === 'num' ? G().KIT.ntex(f.value, lang, 4) : f.show })));
  }
  const oneOf = (kind, s) => (kind === 'squeeze' ? '(' + s.m + ')*(' + s.g + ')' : kind === 'expo' ? '(' + s.base + ')^(' + s.pow + ')' : ['sides', 'path', 'dq', 'eps'].includes(kind) ? null : s.f);
  function outcome(p, spec, lang) {
    const lg = LG[ix(lang)];
    const r = G().validate({ kind: p.kind, level: 2, title: p.title, story: '', idea: KDESC[lg][p.kind], [p.kind]: spec }, lg, { source: 'custom' });
    if (r.ok) return { p: r.problem, list: listOf(r.problem, lang), M: E.dataOf(r.problem).lm };
    const f = oneOf(p.kind, spec);
    const z = f ? MC.limitSolve.analyse(f, p.kind === 'trig' ? '0' : p.kind === 'seq' ? 'inf' : spec.a, lang) : null;
    if (z && z.ok && z.L.kind !== 'unknown') return { z };
    // причина отказа — словами проверки условия, без имени формата («path: …»)
    const up = (t) => t[0].toUpperCase() + t.slice(1);
    const why = (r.errors || []).map(String).filter(Boolean).map((e) => {
      const t = e.replace(/^\w+:\s+/, '');
      return t === e || e === MC.limitTexts.V[lg].pathWeak ? up(t) : TX(lang).rule(t); // правило формата — с пояснением, что оно нарушено
    });
    return { error: true, why };
  }
  const formOf = (o, p) => { if (o.z) return o.z.form; const M = o.M; if (!M || !M.f || M.kind === 'path' || M.kind === 'sides' || M.kind === 'dq') return null; try { return S.form(M.f, M.pt, M.v); } catch (e) { return null; } };
  function insight(p, base, now, lang) {
    const T = TX(lang);
    const out = [];
    const [a, b] = [base.M.L, now.z ? now.z.L : now.M.L];
    const t = (r) => E.limTex(r, lang);
    const eps = p.kind === 'eps' || p.kind === 'seq';
    const [ea, eb] = eps && now.M ? [base.p[p.kind].eps, now.p[p.kind].eps] : [0, 0];
    const same = a.kind === b.kind && (a.kind !== 'num' || Math.abs(a.v - b.v) < 1e-9 * Math.max(1, Math.abs(a.v)));
    if (a.kind === 'none' && b.kind === 'none') out.push(T.iNone);
    else if (same) out.push(eps && ea !== eb ? T.iEpsL : T.iSame(t(a)));
    else if (b.kind === 'none') out.push(T.iLost(t(a), p.kind === 'path' ? T.wPath : b.why === 'subseq' ? T.wSeq : b.why === 'sides' ? T.wSides : ''));
    else if (a.kind === 'none') out.push(T.iFound(t(b)));
    else out.push(T.iNum(t(a), t(b)));
    const [fa, fb] = [formOf(base, p), formOf(now, p)];
    if (fa && fb && fa !== fb && E.FORMT[fa] && fa !== 'num') out.push(fa === '0/0' && (fb === 'num' || fb === 'c/0') ? T.iGone(E.FORMT[fa]) : E.FORMT[fb] && fb !== 'num' ? T.iForm(E.FORMT[fa], E.FORMT[fb]) : '');
    if (p.kind === 'eps' && now.M && ea !== eb) {
      const k = (x, y) => G().KIT.num(+(Math.max(x, y) / Math.min(x, y)).toPrecision(3), lang, 2);
      out.push(T.iDelta(k(ea, eb), k(base.M.plan.d, now.M.plan.d)));
    }
    if (p.kind === 'seq' && now.M && base.M.plan.ok && now.M.plan.ok && base.M.plan.N && now.M.plan.N && base.M.plan.N !== now.M.plan.N) out.push(T.iN(base.M.plan.N, now.M.plan.N));
    return out.filter(Boolean).map(MC.limitTexts.tight);
  }

  function mount(p, o = {}) {
    if (!E.KINDS.includes(p.kind) || o.exam || !root.document) return null;
    const H = MC.h;
    const lang = o.lang || MC.lang || 'ru';
    const T = TX(lang);
    const V = MC.limitViews;
    const known = V.knownFn(p);
    const el = H('details', { class: 'nn-sheet tk-dep em-dep lm-dep' });
    if ((MC.storage.get('lm-dep', {}) || {}).open) el.open = true;
    const box = H('div', { class: 'nn-sheet-in' });
    el.append(H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, T.title), H('span', { class: 'tr-note-small' }, ' — ' + T.sub)), box);
    el.addEventListener('toggle', () => { MC.storage.set('lm-dep', { open: el.open }); if (el.open) render(); });
    const start = () => { const n = numbersOf(p.kind, p[p.kind]); return Math.max(0, n.findIndex((q) => (p.kind === 'eps' || p.kind === 'seq' ? q.whole : !q.pow && q.field !== 'a'))); };
    const ui = { s: clone(p[p.kind]), k: start() };
    let base = null;
    const res = H('div', { class: 'em-dep-res', 'aria-live': 'polite' });
    const rich = (cls, t) => H('p', { class: cls || null }, MC.fig.rich(t));
    const tex = (t) => MC.math.tex(t, false);
    function table(now) {
      const rows = base.list.map((b) => ({ b, r: now.list.find((q) => q.name === b.name) }));
      const n = rows.filter((q) => !q.r || q.r.show !== q.b.show).length;
      return [H('p', { class: n ? 'tk-diff' : 'tk-fine' }, n ? T.diff(n, rows.length) : T.none), H('div', { class: 'tk-scroll' }, H('table', { class: 'tk-tab wide' }, H('thead', null, H('tr', null, [T.what, T.was, T.now].map((t) => H('th', null, t)))),
        H('tbody', null, rows.map(({ b, r }) => H('tr', { class: !r || r.show !== b.show ? 'hot' : '' }, H('td', null, tex(b.tex)), H('td', null, tex(b.show)), H('td', null, r ? tex(r.show) : '—'))))))];
    }
    function result() {
      const now = outcome(p, ui.s, lang);
      if (now.error) return res.replaceChildren(H('div', { class: 'tr-msg bad' }, now.why.length ? now.why.map((t) => rich(null, t)) : T.bad));
      const W = Math.min(520, (box.clientWidth || 560) - 8);
      const ins = (JSON.stringify(ui.s) === JSON.stringify(p[p.kind]) ? [] : insight(p, base, now, lang)).map((t) => rich('em-ins', t));
      if (now.z) {
        const old = base.M.fn || base.M.f ? (x) => E.evalAt(base.M, x) : null;
        const R = MC.limitSolve.report(now.z, lang, { width: W, old });
        return res.replaceChildren(H('p', { class: 'tr-note-small' }, T.gone), H('div', { class: 'em-dep-g' }, R.pic, H('div', null, R.head, ...ins, R.say)));
      }
      const oneV = !['path', 'eps', 'seq', 'sides', 'dq'].includes(p.kind);
      let pic = null;
      if (oneV) {
        const f = oneOf(p.kind, now.p[p.kind]);
        const z = MC.limitSolve.analyse(f, p.kind === 'trig' ? '0' : now.p[p.kind].a, lang);
        if (z.ok) pic = MC.limitSolve.report(z, lang, { width: W, old: (x) => E.evalAt(base.M, x), span: p.kind === 'squeeze' && !z.pt.inf ? 0.5 : undefined }).pic;
      }
      if (!pic) pic = V.netSvg(now.p, 0, V.keysOf(now.p).slice(-1)[0], { lang, known: () => true, view: 'plot', width: W, u: 0.35 });
      return res.replaceChildren(H('div', { class: 'em-dep-g' }, H('div', null, pic), H('div', null, table(now), ...ins)));
    }
    /** Запись условия, в которой числа — кнопки. */
    function source(nums) {
      const s = ui.s;
      const dec = (t) => (lang === 'en' ? t : String(t).replace('.', ','));
      const row = (name, field, i, str) => {
        const parts = [];
        let at = 0;
        nums.forEach((q, k) => {
          if (q.field !== field || q.i !== i) return;
          const t = q.whole ? str : str.slice(q.at, q.end);
          if (!q.whole) parts.push(str.slice(at, q.at));
          const b = H('button', { type: 'button', class: 'lm-n', 'data-n': String(k), 'aria-pressed': String(k === ui.k), 'aria-label': T.num(dec(t)) }, dec(t));
          b.addEventListener('click', () => { ui.k = k; render(); const f = box.querySelector('[data-n="' + k + '"]'); if (f) f.focus({ preventScroll: true }); });
          parts.push(b);
          at = q.whole ? str.length : q.end;
        });
        parts.push(str.slice(at));
        return H('div', { class: 'lm-src-r' }, H('span', { class: 'tr-label' }, name), H('code', null, parts.filter((x) => x !== '')));
      };
      const F = E.FIELDS[p.kind].filter((n) => n !== 'lo' && n !== 'hi' && s[n] != null && s[n] !== '' && !(n === 'eps' && p.kind !== 'eps' && p.kind !== 'seq'));
      return H('div', { class: 'lm-src' }, F.flatMap((n) => (n === 'paths' ? s.paths.map((t, i) => row(T.path(i + 1), n, i, t)) : [row(p.kind === 'expo' && n === 'base' ? '1 + u' : p.kind === 'expo' && n === 'pow' ? 'v' : p.kind === 'seq' && n === 'f' ? 'aₙ' : NAMES[n], n, null, String(s[n]))])));
    }
    function render() {
      if (!el.open) return;
      const shut = V.keysOf(p).filter((k) => !known(k));
      if (shut.length) {
        const b = MC.ui.button(T.show, { small: true, icon: 'eye' });
        b.addEventListener('click', () => { if (o.reveal) o.reveal(shut); render(); });
        box.replaceChildren(H('div', { class: 'nn-wbw-shut' }, H('p', { class: 'wbw-kind' }, T.closed), o.reveal ? H('div', { class: 'nn-wbw-shut-b' }, b, H('span', { class: 'tr-note-small' }, T.warn)) : null));
        return;
      }
      base = base || { p, list: listOf(p, lang), M: E.dataOf(p).lm };
      const nums = numbersOf(p.kind, ui.s);
      const q = nums[ui.k] || nums[0];
      const back = MC.ui.button(T.reset, { small: true, icon: 'reset' });
      back.addEventListener('click', () => { ui.s = clone(p[p.kind]); ui.k = start(); render(); });
      const kids = [rich('nn-sheet-hint tr-note-small', ['path', 'eps', 'seq', 'sides', 'dq'].includes(p.kind) ? T.hint2 : T.hint)];
      const src = H('div', null, source(nums));
      kids.push(src);
      if (q) {
        const from = clone(ui.s);
        const sl = MC.fig.slider({ label: T.value, min: q.min, max: q.max, step: q.step, value: Math.max(q.min, Math.min(q.max, q.v)), fmt: (v) => G().KIT.num(+(+v).toFixed(4), lang, 4), oninput: (v) => { ui.s = withNumber(from, q, +(+v).toFixed(4)); src.replaceChildren(source(numbersOf(p.kind, ui.s))); result(); } });
        kids.push(H('div', { class: 'em-dep-row' }, sl.el, back));
      }
      kids.push(res);
      box.replaceChildren(...kids);
      result();
    }
    if (el.open) root.setTimeout(() => { if (el.isConnected) render(); }, 0);
    let sig = '';
    return { el, update() { const st = G().stOf(p); const s = JSON.stringify([Object.keys(st.ok || {}), Object.keys(st.seen || {})]); if (s !== sig) { sig = s; render(); } }, destroy() {} };
  }
  MC.limitDep = { mount, numbersOf, withNumber, outcome, insight, listOf, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
