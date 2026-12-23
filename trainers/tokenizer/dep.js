/* =====================================================================================
 * Тренажёр «Токенизатор»: «Что от чего зависит» (MC.tokDep) — блок карточки задачи.
 *
 * Два режима:
 *   «Связи» — карта всех величин задачи по шагам. Выбранная величина, её предки (из чего считается: сразу и через другие) и
 *     потомки (на что влияет). Связи — из MC.tokQ.graph.
 *   «Что если» — поменять данные задачи (частоту слова, порядок правил, словарь, частоту токена, строку) и сравнить итог
 *     «было → стало». Итог — это ответы задачи, поэтому режим открыт, когда шаги решены или показаны.
 *   outcome(kind, spec) — итог для любых данных: [{id, label: [ru, en, uz], v}] (v — число, строка или разбиение-массив); чистая.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const E = MC.tokEngine;
  const Q = MC.tokQ;
  const TK = MC.tok;
  const ix = MC.tokTexts.ix;
  const H = (...a) => MC.h(...a);
  const TXT = [
    {
      title: 'Что от чего зависит', hint: 'Каждое число задачи считается из других. Выберите величину: синим отмечено, из чего она получается, оранжевым — на что влияет.',
      modes: { map: 'Связи', what: 'Что если' }, mode: 'Режим', given: 'Дано', direct: 'Считается прямо из', up: 'Всего в основе', down: 'Влияет на', none: 'ни на что: это итог', leaf: 'Это условие задачи: оно ни из чего не считается.', all: (a, b) => a + ' из ' + b, card: 'Карточка величины',
      lead: { sel: 'выбрано', anc: 'из чего считается', des: 'на что влияет' },
      closed: 'Режим сравнивает итоги, то есть ответы задачи. Он откроется, когда вы решите все шаги.', show: 'Открыть сейчас', warn: 'Нерешённые шаги будут показаны (минус звезда).',
      was: 'Было', now: 'Стало', what: 'Величина', same: 'Итог не изменился.', diff: (n) => 'Изменилось величин: ' + n + '.', reset: 'Вернуть данные задачи', fail: 'С такими данными решить задачу нельзя: ', noPairs: 'пары закончились раньше, чем слияния', noPath: 'слово не собирается из токенов словаря', empty: 'строка пуста',
      ask: { bpe: 'Измените частоты слов. Порядок слияний держится на разности частот, и небольшая правка может поменять весь словарь.', wptrain: 'Измените частоты слов. В оценке частоты стоят и сверху, и снизу, поэтому итог меняется не так, как у BPE.', bpeenc: 'Поменяйте порядок правил или уберите правило. Слова те же, а токены другие.', wpenc: 'Выключите токены словаря. Уберите букву продолжения — и слово может целиком стать [UNK].', unigram: 'Измените частоты токенов: вероятности делят одну единицу, поэтому рост одного токена удешевляет его и удорожает остальные.', utf8: 'Впишите другую строку (до 8 символов) и сравните число байтов.' },
      up1: 'Выше', dn1: 'Ниже', off: 'Убрать', on: 'Вернуть', freq: 'частота', text: 'Строка', end: 'Метка конца слова «_»', less: 'меньше', more: 'больше',
    },
    {
      title: 'What depends on what', hint: 'Every number of the problem is computed from others. Choose a quantity: blue marks what it is computed from, orange marks what it affects.',
      modes: { map: 'Links', what: 'What if' }, mode: 'Mode', given: 'Given', direct: 'Computed directly from', up: 'Everything it rests on', down: 'Affects', none: 'nothing: it is a result', leaf: 'This is given in the statement: it is not computed from anything.', all: (a, b) => a + ' of ' + b, card: 'Card of the quantity',
      lead: { sel: 'chosen', anc: 'what it is computed from', des: 'what it affects' },
      closed: 'This mode compares results, that is, the answers of the problem. It opens when you have solved all the steps.', show: 'Open now', warn: 'Unsolved steps will be shown (minus a star).',
      was: 'Before', now: 'After', what: 'Quantity', same: 'The result has not changed.', diff: (n) => 'Quantities changed: ' + n + '.', reset: 'Restore the problem data', fail: 'The problem cannot be solved with these data: ', noPairs: 'the pairs ran out before the merges', noPath: 'the word cannot be built from the tokens', empty: 'the string is empty',
      ask: { bpe: 'Change the word frequencies. The order of merges rests on differences of counts, and a small edit may change the whole vocabulary.', wptrain: 'Change the word frequencies. In the score the counts stand both above and below, so the result changes in another way than in BPE.', bpeenc: 'Change the order of the rules or remove a rule. The words are the same, but the tokens differ.', wpenc: 'Turn off vocabulary tokens. Remove a continuation letter — and the whole word may become [UNK].', unigram: 'Change the token counts: the probabilities share a single one, so the growth of one token makes it cheaper and the others more expensive.', utf8: 'Type another string (up to 8 characters) and compare the number of bytes.' },
      up1: 'Up', dn1: 'Down', off: 'Remove', on: 'Restore', freq: 'count', text: 'String', end: 'End-of-word mark “_”', less: 'less', more: 'more',
    },
    {
      title: 'Nima nimaga bog‘liq', hint: 'Masalaning har bir soni boshqalaridan hisoblanadi. Kattalikni tanlang: ko‘k — u nimadan olinadi, to‘q sariq — nimaga ta’sir qiladi.',
      modes: { map: 'Bog‘lanishlar', what: 'Agar… bo‘lsa' }, mode: 'Rejim', given: 'Berilgan', direct: 'Bevosita hisoblanadi', up: 'Asosida jami', down: 'Ta’sir qiladi', none: 'hech narsaga: bu natija', leaf: 'Bu masala sharti: u hech narsadan hisoblanmaydi.', all: (a, b) => b + ' tadan ' + a, card: 'Kattalik kartochkasi',
      lead: { sel: 'tanlangan', anc: 'nimadan hisoblanadi', des: 'nimaga ta’sir qiladi' },
      closed: 'Bu rejim natijalarni, ya’ni masala javoblarini solishtiradi. U barcha qadamlarni yechganingizda ochiladi.', show: 'Hozir ochish', warn: 'Yechilmagan qadamlar ko‘rsatiladi (minus yulduz).',
      was: 'Oldin', now: 'Keyin', what: 'Kattalik', same: 'Natija o‘zgarmadi.', diff: (n) => 'O‘zgargan kattaliklar: ' + n + '.', reset: 'Masala ma’lumotlarini qaytarish', fail: 'Bunday ma’lumotlar bilan masalani yechib bo‘lmaydi: ', noPairs: 'juftliklar birlashtirishlardan oldin tugadi', noPath: 'so‘z lug‘at tokenlaridan yig‘ilmaydi', empty: 'satr bo‘sh',
      ask: { bpe: 'So‘zlar chastotasini o‘zgartiring. Birlashtirishlar tartibi chastotalar farqiga tayanadi, kichik tuzatish butun lug‘atni o‘zgartirishi mumkin.', wptrain: 'So‘zlar chastotasini o‘zgartiring. Bahoda chastotalar ham yuqorida, ham pastda turadi, shuning uchun natija BPE dagidan boshqacha o‘zgaradi.', bpeenc: 'Qoidalar tartibini o‘zgartiring yoki qoidani olib tashlang. So‘zlar o‘sha, tokenlar esa boshqa.', wpenc: 'Lug‘at tokenlarini o‘chiring. Davom harfini olib tashlang — butun so‘z [UNK] bo‘lib qolishi mumkin.', unigram: 'Tokenlar chastotasini o‘zgartiring: ehtimolliklar bitta birni bo‘lishadi, shuning uchun bitta tokenning o‘sishi uni arzonlashtiradi, qolganlarini qimmatlashtiradi.', utf8: 'Boshqa satr yozing (8 belgigacha) va baytlar sonini solishtiring.' },
      up1: 'Yuqoriga', dn1: 'Pastga', off: 'Olib tashlash', on: 'Qaytarish', freq: 'chastota', text: 'Satr', end: 'So‘z oxiri belgisi «_»', less: 'kamroq', more: 'ko‘proq',
    },
  ];
  const TX = (lang) => TXT[ix(lang)];
  const t3 = (a, b, c) => [a, b, c];

  function outcome(kind, s) {
    const out = [];
    const put = (id, label, v) => out.push({ id, label, v });
    if (kind === 'bpe' || kind === 'wptrain') {
      const T = E.train(s.words, s.K, { how: kind === 'bpe' ? 'bpe' : 'wp', end: s.end });
      if (!T) return { error: 'noPairs' };
      for (let t = 1; t <= s.K; t++) put('m' + t, t3('Слияние ' + t, 'Merge ' + t, t + '-birlashtirish'), [T[t - 1].best.a, T[t - 1].best.b]);
      s.words.forEach((w, j) => put('w' + j, t3('«' + w.w + '»', '“' + w.w + '”', '«' + w.w + '»'), T[s.K].segs[j]));
      const all = s.words.reduce((a, w) => a + w.n, 0);
      put('N0', t3('Длина до слияний', 'Length before the merges', 'Birlashtirishlargacha uzunlik'), T[0].N);
      put('N', t3('Длина после слияний', 'Length after the merges', 'Birlashtirishlardan keyingi uzunlik'), T[s.K].N);
      put('A', t3('Токенов на слово', 'Tokens per word', 'So‘zga tokenlar'), T[s.K].N / all);
      put('r', t3('Сжатие', 'Compression', 'Siqish'), T[0].N / T[s.K].N);
    } else if (kind === 'bpeenc') {
      const r = s.words.map((w) => E.encodeBpe(w, s.merges, s.end));
      s.words.forEach((w, j) => put('w' + j, t3('«' + w + '»', '“' + w + '”', '«' + w + '»'), r[j].out));
      s.words.forEach((w, j) => put('n' + j, t3('Слияний в «' + w + '»', 'Merges in “' + w + '”', '«' + w + '» dagi birlashtirishlar'), r[j].steps.length));
      put('T', t3('Всего токенов', 'Tokens in total', 'Jami tokenlar'), r.reduce((a, x) => a + x.out.length, 0));
    } else if (kind === 'wpenc') {
      const r = s.words.map((w) => E.encodeWp(w, s.vocab));
      s.words.forEach((w, j) => put('w' + j, t3('«' + w + '»', '“' + w + '”', '«' + w + '»'), r[j].out));
      put('T', t3('Всего токенов', 'Tokens in total', 'Jami tokenlar'), r.reduce((a, x) => a + x.out.length, 0));
      put('u', t3('Слов потеряно', 'Words lost', 'Yo‘qolgan so‘zlar'), r.filter((x) => x.unk).length);
    } else if (kind === 'unigram') {
      const lat = E.lattice(s.word, s.toks);
      const Z = s.toks.reduce((a, q) => a + q.n, 0);
      const p = s.toks.map((q) => q.n / Z);
      const V = E.viterbi(lat, p.map(Math.log));
      if (!V.path.length) return { error: 'noPath' };
      put('S', t3('Лучшее разбиение', 'Best segmentation', 'Eng yaxshi bo‘linish'), V.path.map((a) => a.t));
      put('b', t3('Сумма логарифмов', 'Sum of logarithms', 'Logarifmlar yig‘indisi'), V.best[lat.L]);
      put('P', t3('Его вероятность', 'Its probability', 'Uning ehtimolligi'), Math.exp(V.best[lat.L]));
      put('W', t3('Вероятность слова по всем разбиениям', 'Word probability over all segmentations', 'So‘zning barcha bo‘linishlar bo‘yicha ehtimolligi'), E.forwardBackward(lat, p).Z);
    } else {
      const c = E.chars(s.text);
      if (!c.length) return { error: 'empty' };
      const u = c.map((x) => E.utf8(x.codePointAt(0)));
      put('x', t3('Байты', 'Bytes', 'Baytlar'), u.map((x) => x.hex));
      put('n', t3('Символов', 'Characters', 'Belgilar'), c.length);
      put('T', t3('Всего байтов', 'Bytes in total', 'Jami baytlar'), u.reduce((a, x) => a + x.n, 0));
      put('d', t3('Байтов на символ', 'Bytes per character', 'Belgiga baytlar'), u.reduce((a, x) => a + x.n, 0) / c.length);
    }
    return { list: out };
  }

  function mount(p, o = {}) {
    if (!TK.KINDS.includes(p.kind) || o.exam || !root.document) return null;
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = o.G || MC.tokenizerTrainer._pure;
    const V = MC.tokViews;
    const g = Q.graph(p);
    const D = g.D;
    const pref = Object.assign({ open: false }, MC.storage.get('tk-dep', {}) || {});
    const st = () => G.stOf(p);
    const known = V.knownFn(p);
    const plan = new Map(G.plan(p, 'guided', lang).map((s) => [s.key, s]));
    const last = D.steps[D.steps.length - 1];
    const ui = { mode: 'map', sel: last.fields[0].name, spec: null, base: null };
    const el = H('details', { class: 'nn-sheet tk-dep' });
    if (pref.open) el.open = true;
    const box = H('div', { class: 'nn-sheet-in' });
    el.append(H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, X.title)), box);
    el.addEventListener('toggle', () => { pref.open = el.open; MC.storage.set('tk-dep', { open: el.open }); if (el.open) render(); });
    const rich = (tag, cls, t) => { const e = H(tag, { class: cls || null }, t); MC.math.render(e); return e; };
    const sym = () => ({ p, t: 0, lang, K: G.KIT, isOpen: known, reveal: o.reveal ? (ks) => { o.reveal(ks); render(); } : null, stepTitle: (k) => (plan.get(k) || {}).title || k, ask: o.ask });

    /* ---- связи ---- */
    function chipQ(name, cls) {
      const q = g.at.get(name);
      const b = H('button', { type: 'button', class: 'tk-dq ' + (cls || ''), 'data-n': name, 'aria-pressed': String(name === ui.sel), title: Q.kindOf(name, lang, p) }, MC.math.tex(q.tex, false));
      b.addEventListener('click', () => { ui.sel = name; render(); const f = box.querySelector('[data-n="' + name + '"]'); if (f) f.focus({ preventScroll: true }); });
      return b;
    }
    function mapView() {
      const s = ui.sel;
      const q = g.at.get(s);
      const anc = Q.reach(g, s, false);
      const des = Q.reach(g, s, true);
      const near = new Set(g.deps.get(s));
      const next = new Set(g.uses.get(s));
      const cls = (n) => (n === s ? 'sel' : near.has(n) ? 'anc near' : anc.has(n) ? 'anc' : next.has(n) ? 'des near' : des.has(n) ? 'des' : 'far');
      const rows = [[X.given, D.given.map((x) => x.name)]].concat(D.steps.map((x) => [(plan.get(x.key) || {}).title || x.key, x.fields.map((f) => f.name)])).filter((r) => r[1].length);
      const list = (set) => H('span', { class: 'tk-dl' }, [...set].map((n) => chipQ(n, 'mini')));
      const open = !q.step || known(q.step);
      const cb = MC.ui.button(X.card, { small: true, icon: 'plus' });
      cb.addEventListener('click', () => MC.nnSym.open(s, sym(), cb));
      const i = Q.info(p, s, lang, G.KIT);
      const formula = i.from.find((t) => t.includes('=') && t.startsWith(q.tex)) || null;
      return [
        H('p', { class: 'tk-legend dep' }, H('i', { class: 'sel' }), X.lead.sel, H('i', { class: 'anc' }), X.lead.anc, H('i', { class: 'des' }), X.lead.des),
        H('div', { class: 'tk-map', role: 'group', 'aria-label': X.title }, rows.map(([t, names]) => H('div', { class: 'tk-mr' }, rich('span', 'tk-mt', t), H('div', { class: 'tk-dl' }, names.map((n) => chipQ(n, cls(n))))))),
        H('div', { class: 'tk-di', 'aria-live': 'polite' },
          H('p', { class: 'tk-dh' }, MC.math.tex(open ? (formula || q.tex + ' = ' + i.value) : q.tex + ' = \\,?', false), H('span', {}, i.kind)),
          rich('p', null, i.what),
          q.given ? H('p', { class: 'tk-fine' }, X.leaf) : H('p', {}, H('b', {}, X.direct + ': '), list(near)),
          q.given ? null : H('p', {}, H('b', {}, X.up + ': '), X.all(anc.size, g.list.length - 1)),
          H('p', {}, H('b', {}, X.down + ': '), next.size ? [list(next), des.size > next.size ? H('span', { class: 'tk-fine' }, ' (' + X.all(des.size, g.list.length - 1) + ')') : null] : X.none),
          H('p', {}, cb)),
      ];
    }

    /* ---- что если ---- */
    const clone = (x) => JSON.parse(JSON.stringify(x));
    const specOf = () => clone(p[p.kind]);
    const showV = (v) => (Array.isArray(v) ? H('span', { class: 'tk-seg' }, v.map((t) => V.chip(t, t === '[UNK]' ? 'unk' : V.multi(t) ? 'old' : ''))) : typeof v === 'number' ? V.nf(v, lang) : String(v));
    function stepper(get, set, min, max, label) {
      const i = H('input', { type: 'text', inputmode: 'numeric', class: 'nn-num', size: '5', value: String(get()), 'aria-label': label });
      const put = (v) => { const x = Math.min(max, Math.max(min, Math.round(v))); if (!Number.isFinite(x)) return; set(x); i.value = String(x); result(); };
      i.addEventListener('input', () => { const v = Number(i.value); const ok = /^\d+$/.test(i.value.trim()) && v >= min && v <= max; i.classList.toggle('bad', !ok); if (ok) { set(v); result(); } });
      i.addEventListener('blur', () => { i.value = String(get()); i.classList.remove('bad'); });
      const b = (t, d, l) => { const x = H('button', { type: 'button', class: 'tk-pm', 'aria-label': label + ': ' + l }, t); x.addEventListener('click', () => put(get() + d)); return x; };
      return H('span', { class: 'tk-step' }, b('−', -1, X.less), i, b('+', 1, X.more));
    }
    let resBox = null;
    function result() {
      const a = outcome(p.kind, ui.spec);
      const base = ui.base;
      if (a.error) return resBox.replaceChildren(H('p', { class: 'tr-msg bad' }, X.fail + X[a.error] + '.'));
      const old = new Map(base.list.map((r) => [r.id, r]));
      const eq = (x, y) => JSON.stringify(typeof x === 'number' ? +x.toPrecision(10) : x) === JSON.stringify(typeof y === 'number' ? +y.toPrecision(10) : y);
      const rows = a.list.map((r) => ({ r, b: old.get(r.id), ch: !old.get(r.id) || !eq(old.get(r.id).v, r.v) }));
      const n = rows.filter((r) => r.ch).length;
      return resBox.replaceChildren(H('p', { class: n ? 'tk-diff' : 'tk-fine' }, n ? X.diff(n) : X.same),
        H('div', { class: 'tk-scroll' }, H('table', { class: 'tk-tab wide' }, H('thead', {}, H('tr', {}, [X.what, X.was, X.now].map((t) => H('th', {}, t)))),
          H('tbody', {}, rows.map(({ r, b, ch }) => H('tr', { class: ch ? 'hot' : '' }, H('td', {}, r.label[ix(lang)]), H('td', {}, b ? showV(b.v) : '—'), H('td', {}, showV(r.v))))))));
    }
    function inputs() {
      const s = ui.spec;
      const k = p.kind;
      if (k === 'bpe' || k === 'wptrain') {
        const e = k === 'bpe' ? MC.fig.check(X.end, !!s.end, (v) => { s.end = v; result(); }) : null;
        return [H('div', { class: 'tk-ins' }, s.words.map((w) => H('span', { class: 'tk-in1' }, H('b', { translate: 'no' }, w.w), stepper(() => w.n, (v) => { w.n = v; }, 1, 999, w.w)))), e ? e.el : null];
      }
      if (k === 'unigram') return [H('div', { class: 'tk-ins' }, s.toks.map((w) => H('span', { class: 'tk-in1' }, V.chip(w.t), stepper(() => w.n, (v) => { w.n = v; }, 1, 9999, w.t))))];
      if (k === 'wpenc') {
        const all = p.wpenc.vocab;
        return [H('div', { class: 'tk-ins' }, all.filter((t) => t !== '[UNK]').map((t) => {
          const on = s.vocab.includes(t);
          const b = H('button', { type: 'button', class: 'tk-tg', 'aria-pressed': String(on), title: on ? X.off : X.on }, V.chip(t, on ? 'old' : 'ghost'));
          b.addEventListener('click', () => { s.vocab = all.filter((x) => (x === t ? !on : s.vocab.includes(x))); render(); });
          return b;
        }))];
      }
      if (k === 'bpeenc') {
        const mv = (i, d) => { const m = s.merges; [m[i], m[i + d]] = [m[i + d], m[i]]; render(); };
        const btn = (t, l, on, dis) => { const b = H('button', { type: 'button', class: 'tk-pm', 'aria-label': l, title: l, disabled: dis ? '' : null }, t); b.addEventListener('click', on); return b; };
        return [H('ol', { class: 'tk-rules edit' }, s.merges.map(([a, b], i) => H('li', {}, H('span', { class: 'tk-rk' }, String(i)), H('span', { class: 'tk-pair' }, V.chip(a), H('i', {}, '+'), V.chip(b)),
          H('span', { class: 'tk-ed' }, btn('↑', X.up1, () => mv(i, -1), i === 0), btn('↓', X.dn1, () => mv(i, 1), i === s.merges.length - 1), btn('×', X.off, () => { s.merges.splice(i, 1); render(); })))))];
      }
      const i = H('input', { type: 'text', class: 'nn-num tk-text', value: s.text, maxlength: '16', 'aria-label': X.text });
      i.addEventListener('input', () => { s.text = E.chars(i.value).slice(0, 8).join(''); result(); });
      return [H('label', { class: 'tk-in1' }, H('b', {}, X.text), i)];
    }
    function whatView() {
      const shut = D.steps.map((s) => s.key).filter((k) => !known(k));
      if (shut.length) {
        const b = MC.ui.button(X.show, { small: true, icon: 'eye' });
        b.addEventListener('click', () => { if (o.reveal) o.reveal(shut); render(); });
        return [H('div', { class: 'nn-wbw-shut' }, H('p', { class: 'wbw-kind' }, X.closed), o.reveal ? H('div', { class: 'nn-wbw-shut-b' }, b, H('span', { class: 'tr-note-small' }, X.warn)) : null)];
      }
      if (!ui.spec) { ui.spec = specOf(); ui.base = outcome(p.kind, ui.spec); }
      const r = MC.ui.button(X.reset, { small: true, icon: 'reset' });
      r.addEventListener('click', () => { ui.spec = specOf(); render(); });
      resBox = H('div', { class: 'tk-res2', 'aria-live': 'polite' });
      const out = [H('p', {}, X.ask[p.kind]), ...inputs().filter(Boolean), H('p', {}, r), resBox];
      result();
      return out;
    }
    function render() {
      if (!el.open) return;
      const seg = H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': X.mode }, Object.entries(X.modes).map(([k, t]) => {
        const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(k === ui.mode) }, t);
        b.addEventListener('click', () => { ui.mode = k; render(); });
        return b;
      }));
      box.replaceChildren(...[ui.mode === 'map' ? H('p', { class: 'nn-sheet-hint tr-note-small' }, X.hint) : null, H('div', { class: 'nn-sheet-bar' }, seg), ...(ui.mode === 'map' ? mapView() : whatView())].filter(Boolean));
    }
    if (el.open) render();
    let sig = '';
    return { el, update() { const s = JSON.stringify([Object.keys(st().ok || {}), st().seen || 0]); if (s !== sig) { sig = s; render(); } }, destroy() {} };
  }
  MC.tokDep = { mount, outcome, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
