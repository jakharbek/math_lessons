/* =====================================================================================
 * Тренажёр «Функции потерь»: «Что если» (MC.lossDep) — блок карточки задачи.
 *
 *   knobs(p) → [{id, tex, group, get(spec), set(spec, v), min, max, step}] — числа условия, которые можно менять;
 *   outcome(p, spec) → {list: [{id, tex, v}], main, M} или {error} — итоги задачи с такими данными (чистая);
 *   curve(p, knob, spec, n) → [[x, y]] — главный итог как функция одного числа: потери, потери после шага (для η), KL, отношение сигналов;
 *   insight(p, knob, base, spec, lang) → [строки] — вывод из посчитанных чисел: сторона роста, прогноз по производной и факт.
 * Итоги — это ответы задачи, поэтому блок открывается, когда все шаги решены или показаны.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const LS = MC.loss;
  const { ix, split } = MC.lossTexts;
  const H = (...a) => MC.h(...a);
  const SV = (t, a, x) => { const e = MC.svg(t, a); if (x != null) e.textContent = x; return e; };
  const LG = ['ru', 'en', 'uz'];
  const G = () => MC.lossTrainer._pure;
  const TXT = split({
    title: ['Что если', 'What if', 'Agar… bo‘lsa'], sub: ['измените одно число и сравните итоги', 'change one number and compare the results', 'bitta sonni o‘zgartirib, natijalarni solishtiring'],
    form: ['Общий вид потерь', 'The general form of the loss', 'Yo‘qotishning umumiy ko‘rinishi'],
    hint: ['Выберите число условия и двигайте ползунок. Всё остальное пересчитывается сразу.', 'Choose a number of the statement and move the slider. Everything else is recomputed at once.', 'Shartdagi sonni tanlang va surgichni suring. Qolgan hammasi darhol qayta hisoblanadi.'],
    closed: ['Блок сравнивает итоги, то есть ответы задачи. Он откроется, когда вы решите все шаги.', 'This block compares results, that is, the answers of the problem. It opens when you have solved all the steps.', 'Bu blok natijalarni, ya’ni masala javoblarini solishtiradi. U barcha qadamlarni yechganingizda ochiladi.'],
    show: ['Открыть сейчас', 'Open now', 'Hozir ochish'], warn: ['Нерешённые шаги будут показаны (минус звезда).', 'Unsolved steps will be shown (minus a star).', 'Yechilmagan qadamlar ko‘rsatiladi (minus yulduz).'],
    was: ['Было', 'Before', 'Oldin'], now: ['Стало', 'After', 'Keyin'], what: ['Величина', 'Quantity', 'Kattalik'], reset: ['Вернуть данные задачи', 'Restore the problem data', 'Masala ma’lumotlarini qaytarish'],
    none: ['Итоги не изменились.', 'The results have not changed.', 'Natijalar o‘zgarmadi.'], diff: [(n, m) => 'Изменилось итогов: ' + n + ' из ' + m + '.', (n, m) => 'Results changed: ' + n + ' of ' + m + '.', (n, m) => 'O‘zgargan natijalar: ' + m + ' tadan ' + n + ' ta.'],
    bad: ['С таким числом счёт не получается.', 'The computation fails with this number.', 'Bunday son bilan hisoblab bo‘lmaydi.'], start: ['Сдвиньте ползунок — здесь появится вывод.', 'Move the slider and a conclusion will appear here.', 'Surgichni suring — bu yerda xulosa paydo bo‘ladi.'],
    value: ['Значение', 'Value', 'Qiymat'], params: ['Параметры и данные', 'Parameters and data', 'Parametrlar va ma’lumotlar'], hyper: ['Настройки', 'Settings', 'Sozlamalar'],
    curveL: [(x) => 'Потери $L$ при разных ' + x + '. Прямая — прогноз по производной в исходной точке.', (x) => 'The loss $L$ for different ' + x + '. The line is the forecast by the derivative at the original point.', (x) => 'Turli ' + x + ' uchun $L$ yo‘qotish. To‘g‘ri chiziq — boshlang‘ich nuqtadagi hosila bo‘yicha bashorat.'],
    curveE: ['Потери после одного шага при разных $\\eta$. Пунктир — потери до шага.', 'The loss after one step for different $\\eta$. The dashed line is the loss before the step.', 'Turli $\\eta$ uchun bir qadamdan keyingi yo‘qotish. Punktir — qadamdan oldingi yo‘qotish.'],
    curveR: ['Во сколько раз сигнал BCE сильнее сигнала MSE при разных $z$.', 'How many times the signal of BCE is stronger than that of MSE for different $z$.', 'Turli $z$ da BCE signali MSE signalidan necha baravar kuchli.'], curveK: ['Как расхождение $\\mathrm{KL}(p\\,\\|\\,q)$ зависит от этого числа. Ноль — только там, где $q = p$.', 'How the divergence $\\mathrm{KL}(p\\,\\|\\,q)$ depends on this number. It is zero only where $q = p$.', '$\\mathrm{KL}(p\\,\\|\\,q)$ farqi bu songa qanday bog‘liq. Nol — faqat $q = p$ bo‘lganda.'],
    alt: ['График зависимости', 'The dependence graph', 'Bog‘liqlik grafigi'],
    side: [(up, w) => up ? 'Сдвинули $' + w + '$ в сторону роста: потери выросли.' : 'Сдвинули $' + w + '$ в сторону падения: потери упали.', (up, w) => up ? '$' + w + '$ was moved to the side of growth: the loss went up.' : '$' + w + '$ was moved to the side of the fall: the loss went down.', (up, w) => up ? '$' + w + '$ o‘sish tomoniga surildi: yo‘qotish oshdi.' : '$' + w + '$ kamayish tomoniga surildi: yo‘qotish kamaydi.'],
    over: [(w) => 'Первый кусочек пути в эту сторону вёл иначе, но $' + w + '$ ушёл далеко и перевалил через минимум или излом: знак производной верен только рядом с точкой.', (w) => 'The first bit of the way led the other way, but $' + w + '$ went far and passed the minimum or a kink: the sign of the derivative is right only near the point.', (w) => 'Yo‘lning birinchi bo‘lagi boshqacha edi, lekin $' + w + '$ uzoqqa ketib, minimum yoki sinishdan o‘tib ketdi: hosila ishorasi faqat nuqta yaqinida to‘g‘ri.'],
    hyp: [(w, a, b) => 'Это число меняет сами потери, а не модель. При новом $' + w + '$ потери $' + b + '$ вместо $' + a + '$. Сравнивать их как «лучше» или «хуже» нельзя: мерка другая.', (w, a, b) => 'This number changes the loss itself, not the model. With the new $' + w + '$ the loss is $' + b + '$ instead of $' + a + '$. They cannot be compared as “better” or “worse”: the yardstick is different.', (w, a, b) => 'Bu son modelni emas, yo‘qotishning o‘zini o‘zgartiradi. Yangi $' + w + '$ da yo‘qotish $' + a + '$ o‘rniga $' + b + '$. Ularni «yaxshi» yoki «yomon» deb solishtirib bo‘lmaydi: o‘lchov boshqa.'],
    grd: [(w, a, b) => 'Градиент по $' + w + '$ стал $' + b + '$, был $' + a + '$.', (w, a, b) => 'The gradient with respect to $' + w + '$ is now $' + b + '$, it was $' + a + '$.', (w, a, b) => '$' + w + '$ bo‘yicha gradiyent $' + b + '$ bo‘ldi, $' + a + '$ edi.'],
    dShift: ['Число $d$ поднимает всю чашу целиком: потери другие, а наклон, шаг и минимум — прежние.', 'The number $d$ lifts the whole bowl: the loss differs, while the slope, the step and the minimum stay the same.', '$d$ soni butun kosani ko‘taradi: yo‘qotish boshqa, qiyalik, qadam va minimum esa o‘sha.'],
    ratio: [(r, a) => 'BCE сигналит в $' + r + '$ ' + LS.raz(r) + ' сильнее MSE. Модель даёт классу 1 вероятность $' + a + '$.', (r, a) => 'BCE signals $' + r + '$ times stronger than MSE. The model gives class 1 the probability $' + a + '$.', (r, a) => 'BCE signali MSE dan $' + r + '$ baravar kuchli. Model 1-sinfga $' + a + '$ ehtimollik beradi.'],
    klZ: ['Распределения совпали: лишней неожиданности нет, осталась только энтропия данных.', 'The distributions coincide: there is no extra surprise, only the entropy of the data is left.', 'Taqsimotlar mos keldi: ortiqcha kutilmaganlik yo‘q, faqat ma’lumot entropiyasi qoldi.'],
    klD: [(a, b, H) => 'KL был $' + a + '$, стал $' + b + '$. Энтропия $H = ' + H + '$ от $q$ не зависит, поэтому перекрёстная энтропия изменилась ровно на столько же.', (a, b, H) => 'KL was $' + a + '$ and is now $' + b + '$. The entropy $H = ' + H + '$ does not depend on $q$, so the cross-entropy changed by exactly the same amount.', (a, b, H) => 'KL $' + a + '$ edi, $' + b + '$ bo‘ldi. $H = ' + H + '$ entropiya $q$ ga bog‘liq emas, shuning uchun kross-entropiya ham aynan shunchaga o‘zgardi.'],
    lin: [(d, g, f, r) => 'Число изменилось на $' + d + '$, производная здесь $' + g + '$. Прогноз: потери изменятся на $' + f + '$, на деле — на $' + r + '$.', (d, g, f, r) => 'The number changed by $' + d + '$, the derivative here is $' + g + '$. The forecast is that the loss changes by $' + f + '$, in fact it changed by $' + r + '$.', (d, g, f, r) => 'Son $' + d + '$ ga o‘zgardi, bu yerda hosila $' + g + '$. Bashorat: yo‘qotish $' + f + '$ ga o‘zgaradi, amalda — $' + r + '$ ga.'],
    linOk: ['Прогноз близок: сдвиг мал, и кривая почти совпадает с касательной.', 'The forecast is close: the change is small and the curve almost coincides with the tangent.', 'Bashorat yaqin: siljish kichik, egri chiziq urinma bilan deyarli ustma-ust.'],
    linBad: ['Прогноз заметно отличается: на таком расстоянии кривая уже отошла от касательной. Поэтому шаг обучения делают небольшим.', 'The forecast is noticeably off: at this distance the curve has left the tangent. That is why the learning step is kept small.', 'Bashorat sezilarli farq qiladi: bunday masofada egri chiziq urinmadan uzoqlashgan. Shuning uchun o‘qitish qadami kichik olinadi.'],
    etaGood: ['Потери до шага от $\\eta$ не зависят. После шага они ниже: шаг удачный.', 'The loss before the step does not depend on $\\eta$. After the step it is lower: a good step.', 'Qadamgacha yo‘qotish $\\eta$ ga bog‘liq emas. Qadamdan keyin u pastroq: qadam muvaffaqiyatli.'],
    etaBad: ['После такого шага потери выросли: он перескочил через низкое место.', 'After such a step the loss has grown: it jumped over the low place.', 'Bunday qadamdan keyin yo‘qotish oshdi: u past joydan sakrab o‘tdi.'],
    same: ['Ответ не изменился: это число на него сейчас не влияет.', 'The answer did not change: this number does not affect it now.', 'Javob o‘zgarmadi: bu son hozir unga ta’sir qilmaydi.'],
  });
  const TX = (lang) => TXT[LG[ix(lang)]];
  const R = String.raw;
  const copy = (p, s) => ({ kind: p.kind, id: 'what-if', [p.kind]: s });
  const spec = (p) => LS.clone(p[p.kind]);
  /** Число, по которому можно двигаться: ±span вокруг исходного. */
  const near = (v, span, step) => ({ min: +(Math.floor((v - span) / step) * step).toFixed(6), max: +(Math.ceil((v + span) / step) * step).toFixed(6), step });

  function knobs(p) {
    const M = LS.modelOf(p, 0);
    const s = p[p.kind];
    const out = [];
    const put = (group, id, tex, get, set, o) => out.push(Object.assign({ id, tex, group, get, set }, o));
    const arr = (key, tex, o) => s[key].forEach((v, i) => put('data', key + (i + 1), tex + '_{' + (i + 1) + '}', (q) => q[key][i], (q, z) => { q[key][i] = z; }, o ? o(v) : near(v, 2, 0.05)));
    const num = (key, tex, o) => { if (s[key] != null) put('hyper', key, tex, (q) => q[key], (q, v) => { q[key] = v; }, o); };
    if (p.kind === 'versus') { put('data', 'z', 'z', (q) => q.z, (q, v) => { q.z = v; }, { min: -8, max: 8, step: 0.1 }); num('eta', R`\eta`, { min: 0, max: 5, step: 0.05 }); return out; }
    if (p.kind === 'dist') {
      // сдвигаем одну вероятность модели, остальные делят остаток в прежней пропорции
      s.q.forEach((v, i) => put('data', 'q' + (i + 1), 'q_{' + (i + 1) + '}', (q) => q.q[i], (q, z) => { const rest = 1 - q.q[i]; q.q = q.q.map((u, j) => (j === i ? z : (u * (1 - z)) / rest)); }, { min: 0.01, max: 0.99, step: 0.01 }));
      return out;
    }
    if (LS.trainable(p.kind)) {
      num('eta', R`\eta`, { min: 0, max: +(Math.max(s.eta * 5, 0.2)).toFixed(3), step: s.eta < 0.2 ? 0.005 : 0.05 });
      num('kappa', R`\kappa`, { min: 0.05, max: 10, step: 0.05 });
      num('tau', R`\tau`, { min: 0.01, max: 0.99, step: 0.01 });
      if (p.kind === 'bin') num('omega', R`\omega`, { min: 0.5, max: 100, step: 0.5 });
      if (p.kind === 'multi' && s.omega) s.omega.forEach((v, i) => put('hyper', 'omega' + (i + 1), R`\omega_{` + (i + 1) + '}', (q) => q.omega[i], (q, z) => { q.omega[i] = z; }, { min: 0.1, max: Math.max(10, v * 2), step: 0.1 }));
      num('alpha', R`\alpha`, { min: 0.05, max: 2, step: 0.05 });
      num('gamma', R`\gamma`, { min: 1, max: 5, step: 0.1 });
      num('eps', R`\varepsilon`, p.kind === 'dice' ? { min: 0.05, max: 2, step: 0.05 } : { min: 0.01, max: 0.49, step: 0.01 });
      if (p.kind === 'triplet') num('m', 'm', { min: 0.1, max: 10, step: 0.1 });
      const V = MC.lossViews;
      V.paramsOf(p).forEach((id) => put('data', id, M.X(id), (q) => LS.slot(p.kind, V.netOf(p.kind, q), id).get(), (q, v) => LS.slot(p.kind, V.netOf(p.kind, q), id).set(v), Object.assign({ param: true }, near(M.g[id], 3, 0.05))));
      if (p.kind === 'grow') {
        num('d', 'd', near(s.d, 3, 0.1));
        ['a', 'c'].forEach((k) => s[k].forEach((v, i) => put('hyper', k + (i + 1), s[k].length > 1 ? k + '_{' + (i + 1) + '}' : k, (q) => q[k][i], (q, z) => { q[k][i] = z; }, k === 'a' ? { min: 0.1, max: Math.max(4, v * 2), step: 0.1 } : s.f === 'well' ? { min: 0.1, max: Math.max(6, v * 2), step: 0.1 } : near(v, 3, 0.1))));
      } else if (s.x) arr('x', 'x');
      if (p.kind === 'reg') arr('y', 'y');
    }
    return out;
  }

  function outcome(p, s) {
    const q = copy(p, LS.clone(s));
    let it;
    try { it = LS.runOf(q, LS.trainable(p.kind) ? 1 : 0); } catch (e) { return { error: true }; }
    const M = it[0];
    const list = [];
    const put = (id, tex, v) => list.push({ id, tex, v });
    if (LS.trainable(p.kind)) {
      (M.outs || []).filter((id) => M.BY[id]).forEach((id) => put(id, M.X(id), M.g[id]));
      put('L', 'L', M.g.L);
      MC.lossViews.paramsOf(p).slice(0, 4).forEach((id) => put('g' + id, M.gName(id)[1], M.bar[id]));
      put('L1', 'L^{(1)}', it[1].g.L);
    } else (p.kind === 'versus' ? ['a', 'Lm', 'Lb', 'gzm', 'gzb', 'r'] : ['H', 'C', 'K', 'R']).forEach((id) => put(id, M.X(id), M.g[id]));
    if (list.some((r) => !Number.isFinite(r.v))) return { error: true };
    return { list, M, main: p.kind === 'versus' ? M.g.r : p.kind === 'dist' ? M.g.K : M.g.L };
  }
  const val = (o, id) => o.list.find((r) => r.id === id).v;
  function curve(p, k, s, n = 60) {
    const q = LS.clone(s);
    const out = [];
    const m = k.int ? Math.min(n, k.max - k.min) : n;
    for (let i = 0; i <= m; i++) {
      const x = k.min + ((k.max - k.min) * i) / m;
      k.set(q, k.int ? Math.round(x) : x);
      const o = outcome(p, q);
      out.push([k.int ? Math.round(x) : x, o.error ? NaN : k.id === 'eta' ? val(o, 'L1') : o.main]);
    }
    return out;
  }
  function insight(p, k, base, s, lang) {
    const X = TX(lang);
    const K = G().KIT;
    const nt = (v) => K.ntex(v, lang, 3);
    const o = outcome(p, s);
    if (o.error) return [X.bad];
    const s0 = p[p.kind];
    const d = k.get(s) - k.get(s0);
    if (Math.abs(d) < 1e-12) return [X.start];
    if (o.list.every((r) => Math.abs(r.v - val(base, r.id)) < 1e-12)) return [X.same];
    if (p.kind === 'versus') return [k.id === 'eta' ? X.same : X.ratio(nt(o.main), nt(o.M.g.a))];
    if (p.kind === 'dist') return [o.main < 1e-9 ? X.klZ : X.klD(nt(base.main), nt(o.main), nt(o.M.g.H))];
    if (k.id === 'eta') return [val(o, 'L1') <= o.main ? X.etaGood : X.etaBad];
    // прогноз — от той же точки с прежним значением этого числа: остальные числа могли измениться раньше
    const q0 = LS.clone(s);
    k.set(q0, k.get(s0));
    const from = outcome(p, q0);
    if (from.error) return [];
    if (!k.param) {
      if (p.kind === 'grow' && k.id === 'd') return [X.dShift];
      const id = MC.lossViews.paramsOf(p)[0];
      const gr = X.grd(o.M.X(id), nt(from.M.bar[id]), nt(o.M.bar[id]));
      return k.group === 'hyper' ? [X.hyp(k.tex, nt(from.main), nt(o.main)), gr] : [gr];
    }
    const g = from.M.bar[k.id];
    const f = g * d;
    const r = o.main - from.main;
    const same = Math.abs(r) < 1e-12 || Math.sign(r) === Math.sign(f);
    return [same && Math.abs(r) > 1e-12 ? X.side(r > 0, k.tex) : same ? X.same : X.over(k.tex), X.lin(nt(d), nt(g), nt(f), nt(r)), Math.abs(f - r) <= 0.15 * Math.max(Math.abs(r), Math.abs(f), 1e-6) ? X.linOk : X.linBad];
  }

  function plot(p, k, s0, s, base, lang, width) {
    const X = TX(lang);
    const nf = (v, d) => MC.lossViews.nf(v, lang, d);
    const pts = curve(p, k, s).filter((q) => Number.isFinite(q[1]));
    const W = Math.max(270, Math.min(560, width || 480));
    const Hh = 210;
    const now = outcome(p, s);
    const yNow = now.error ? null : k.id === 'eta' ? val(now, 'L1') : now.main;
    let lo = Math.min(...pts.map((q) => q[1]));
    let hi = Math.max(...pts.map((q) => q[1]));
    if (k.id === 'eta') { lo = Math.min(lo, base.main); hi = Math.max(hi, base.main); }
    if (hi - lo < 1e-6) { lo -= 0.5; hi += 0.5; }
    const pad = (hi - lo) * 0.1;
    const sx = (x) => 52 + ((x - k.min) / (k.max - k.min)) * (W - 66);
    const sy = (y) => 12 + ((hi + pad - y) / (hi - lo + 2 * pad)) * (Hh - 44);
    const svg = MC.svg('svg', { viewBox: '0 0 ' + W + ' ' + Hh, width: W, height: Hh, class: 'em-plane', role: 'img', 'aria-label': X.alt });
    [lo, (lo + hi) / 2, hi].forEach((y) => svg.append(SV('line', { x1: 52, x2: W - 14, y1: sy(y), y2: sy(y), class: 'gl' }), SV('text', { x: 47, y: sy(y) + 4, class: 'tk', 'text-anchor': 'end' }, nf(Math.abs(y) < (hi - lo) * 1e-3 ? 0 : y, 2))));
    [k.min, (k.min + k.max) / 2, k.max].forEach((x, i) => svg.append(SV('text', { x: sx(x), y: Hh - 14, class: 'tk', 'text-anchor': ['start', 'middle', 'end'][i] }, nf(x, 3))));
    const clip = SV('clipPath', { id: 'ls-dep-c' });
    clip.append(SV('rect', { x: 52, y: 8, width: W - 66, height: Hh - 36 }));
    svg.append(clip);
    if (k.id === 'eta') svg.append(SV('line', { x1: 52, x2: W - 14, y1: sy(now.error ? base.main : now.main), y2: sy(now.error ? base.main : now.main), class: 'dsh' }));
    else if (k.param) {
      // касательная — в исходной точке той же кривой (остальные числа — как сейчас)
      const q = LS.clone(s);
      k.set(q, k.get(s0));
      const o = outcome(p, q);
      if (!o.error) { const g = o.M.bar[k.id] || 0; const f = (x) => sy(o.main + g * (x - k.get(s0))); svg.append(SV('line', { x1: sx(k.min), x2: sx(k.max), y1: f(k.min), y2: f(k.max), class: 'tan', 'clip-path': 'url(#ls-dep-c)' }), SV('circle', { cx: sx(k.get(s0)), cy: sy(o.main), r: 4, class: 'was' })); }
    }
    svg.append(SV('path', { d: 'M' + pts.map((q) => sx(q[0]).toFixed(1) + ' ' + sy(q[1]).toFixed(1)).join('L'), class: 'curve' }));
    if (yNow != null) svg.append(SV('circle', { cx: sx(Math.max(k.min, Math.min(k.max, k.get(s)))), cy: sy(Math.max(lo - pad, Math.min(hi + pad, yNow))), r: 5.5, class: 'me' }));
    return svg;
  }

  function mount(p, o = {}) {
    if (!LS.KINDS.includes(p.kind) || o.exam || !root.document) return null;
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const V = MC.lossViews;
    const known = V.knownFn(p);
    const pref = Object.assign({ open: false }, MC.storage.get('ls-dep', {}) || {});
    const el = H('details', { class: 'nn-sheet tk-dep em-dep' });
    if (pref.open) el.open = true;
    const box = H('div', { class: 'nn-sheet-in' });
    el.append(H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, X.title), H('span', { class: 'tr-note-small' }, ' — ' + X.sub)), box);
    el.addEventListener('toggle', () => { MC.storage.set('ls-dep', { open: el.open }); if (el.open) render(); });
    const KN = knobs(p);
    const ui = { s: spec(p), k: null };
    const M0 = LS.modelOf(p, 0);
    ui.k = KN.find((k) => k.id === (M0.defBot || 'z')) || KN.find((k) => k.group === 'data') || KN[0];
    let base = null;
    const res = H('div', { class: 'em-dep-res', 'aria-live': 'polite' });
    const rich = (cls, t) => { const e = MC.fig.rich(t); return H('p', { class: cls || null }, e); };
    const table = (now) => {
      const eq = (a, b) => +a.toPrecision(9) === +b.toPrecision(9) || Math.abs(a - b) < 1e-12;
      const rows = now.list.map((r) => ({ r, b: base.list.find((q) => q.id === r.id), ch: !eq(r.v, base.list.find((q) => q.id === r.id).v) }));
      const n = rows.filter((r) => r.ch).length;
      const total = rows.length;
      return [H('p', { class: n ? 'tk-diff' : 'tk-fine' }, n ? X.diff(n, total) : X.none), H('div', { class: 'tk-scroll' }, H('table', { class: 'tk-tab wide' }, H('thead', {}, H('tr', {}, [X.what, X.was, X.now].map((t) => H('th', {}, t)))),
        H('tbody', {}, rows.map(({ r, b, ch }) => H('tr', { class: ch ? 'hot' : '' }, H('td', {}, MC.math.tex(r.tex, false)), H('td', {}, V.nf(b.v, lang, 4)), H('td', {}, V.nf(r.v, lang, 4)))))))];
    };
    function result() {
      const now = outcome(p, ui.s);
      if (now.error) return res.replaceChildren(H('p', { class: 'tr-msg bad' }, X.bad));
      const cap = ui.k.id === 'eta' ? X.curveE : LS.trainable(p.kind) ? X.curveL('$' + ui.k.tex + '$') : p.kind === 'versus' ? X.curveR : X.curveK;
      return res.replaceChildren(H('div', { class: 'em-dep-g' }, H('div', {}, plot(p, ui.k, p[p.kind], ui.s, base, lang, Math.min(520, box.clientWidth - 8)), rich('tr-note-small', cap)), H('div', {}, table(now), ...insight(p, ui.k, base, ui.s, lang).map((t) => rich('em-ins', t)))));
    }
    function chips(group) {
      return KN.filter((k) => k.group === group).map((k) => {
        const b = H('button', { type: 'button', class: 'tk-dq mini' + '' + (Math.abs(k.get(ui.s) - k.get(p[p.kind])) > 1e-12 ? ' des near' : ''), 'data-k': k.id, 'aria-pressed': String(k === ui.k) }, MC.math.tex(k.tex, false));
        b.addEventListener('click', () => { ui.k = k; render(); const f = box.querySelector('[data-k="' + k.id + '"]'); if (f) f.focus({ preventScroll: true }); });
        return b;
      });
    }
    function render() {
      if (!el.open) return;
      const shut = V.keysOf(p).filter((k) => !known(k));
      if (shut.length) {
        const b = MC.ui.button(X.show, { small: true, icon: 'eye' });
        b.addEventListener('click', () => { if (o.reveal) o.reveal(shut); render(); });
        box.replaceChildren(H('div', { class: 'nn-wbw-shut' }, H('p', { class: 'wbw-kind' }, X.closed), o.reveal ? H('div', { class: 'nn-wbw-shut-b' }, b, H('span', { class: 'tr-note-small' }, X.warn)) : null));
        return;
      }
      base = base || outcome(p, p[p.kind]);
      const back = MC.ui.button(X.reset, { small: true, icon: 'reset' });
      back.addEventListener('click', () => { ui.s = spec(p); render(); });
      const kids = [];
      const k = ui.k;
      const v = k.get(ui.s);
      const inp = H('input', { type: 'text', inputmode: 'decimal', class: 'nn-num', size: '7', value: V.nf(v, lang, 4).replace(/\s/g, ''), 'aria-label': X.value });
      const sl = MC.fig.slider({ label: '$' + k.tex + '$', min: k.min, max: k.max, step: k.step, value: Math.max(k.min, Math.min(k.max, v)), fmt: () => '', oninput: (x) => { k.set(ui.s, +(+x).toFixed(6)); inp.value = V.nf(k.get(ui.s), lang, 4).replace(/\s/g, ''); inp.classList.remove('bad'); result(); } });
      inp.addEventListener('input', () => { const x = Number(inp.value.trim().replace(',', '.').replace('−', '-')); const ok = inp.value.trim() !== '' && Number.isFinite(x) && x >= k.min && x <= k.max && (!k.int || Number.isInteger(x)); inp.classList.toggle('bad', !ok); if (ok) { k.set(ui.s, x); sl.set(x); result(); } });
      const form = p.kind === 'grow' && { quad: R`L=a(w-c)^2+d`, well: R`L=a(w^2-c)^2+d`, quad2: R`L=a_1(w_1-c_1)^2+a_2(w_2-c_2)^2+d` }[ui.s.f];
      const hint = rich('nn-sheet-hint tr-note-small', X.hint + (form ? ' ' + X.form + ': $' + form + '$.' : ''));
      kids.push(hint, H('div', { class: 'tk-dl em-dep-k' }, H('span', { class: 'tr-label' }, X.hyper), chips('hyper')), H('div', { class: 'tk-dl em-dep-k' }, H('span', { class: 'tr-label' }, X.params), chips('data')), H('div', { class: 'em-dep-row' }, sl.el, inp, back), res);
      if (!KN.some((q) => q.group === 'hyper')) kids.splice(1, 1);
      box.replaceChildren(...kids);
      result();
    }
    if (el.open) root.setTimeout(() => { if (el.isConnected) render(); }, 0);
    let sig = '';
    return { el, update() { const st = G().stOf(p); const s = JSON.stringify([Object.keys(st.ok || {}), Object.keys(st.seen || {})]); if (s !== sig) { sig = s; render(); } }, destroy() {} };
  }
  MC.lossDep = { mount, knobs, outcome, curve, insight, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
