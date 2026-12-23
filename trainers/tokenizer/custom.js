/* =====================================================================================
 * Тренажёр «Токенизатор» — «Своя задача» (MC.tokenizerCustom) и настройка общего интерфейса (MC.trainerConf).
 *
 * Интерфейс страницы — trainers/backprop/app.js; здесь — ядро MC.tokenizerTrainer._pure, рисунок MC.tokViews, ключ хранения
 * mc:tokenizer-trainer[:язык], разделы #tk-order и #tk-solve и блоки под шагами задачи (3D-модель, ссылка на лабораторию, разбор
 * по шагам, полная расшифровка, «Что от чего зависит»).
 *
 * «Своя задача»: формат и его данные обычным текстом — «hug:10 pug:5», правила «u g, h ug», словарь «[UNK] hug ##s». Разбор записи
 * — parse(kind, s) → данные задачи; «Готовый пример» — PRESETS, «Случайные данные» — randomGood: слова семейства FAMILY и
 * случайные частоты, пока задачу не примет validate. «Добавить задачу» проверяет её так же, как задачу от ИИ.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const H = (...a) => MC.h(...a);
  const TK = MC.tok;
  const E = MC.tokEngine;
  const ix = MC.tokTexts.ix;
  const LIM = TK.LIM;
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);
  const STR = [
    {
      title: 'Своя задача', sub: 'Впишите свои слова и частоты — тренажёр сделает из них задачу со всеми шагами и полной расшифровкой.', kind: 'Формат',
      ready: 'Готовый пример:', random: 'Случайные данные', add: 'Добавить задачу', added: 'Задача добавлена в список.', bad: 'Данные не подходят:', noRand: 'Не получилось подобрать данные — попробуйте ещё раз.',
      f: { words: 'Слова и частоты', K: 'Слияний', end: 'Знак конца слова «_»', base: 'Алфавит', merges: 'Правила по порядку', enc: 'Что кодировать', vocab: 'Словарь', toks: 'Токены и их числа', word: 'Слово', em: 'Шаг EM', text: 'Символы' },
      h: { words: 'до ' + LIM.words + ' слов, у каждого через двоеточие — сколько раз оно встретилось', base: 'отдельные символы через пробел', merges: 'пары токенов через запятую: «u g, h ug»', enc: 'одно или два слова через пробел', vocab: 'токены через пробел: первый — [UNK], продолжения слова начинаются с ##', toks: 'среди токенов нужна каждая буква слова', text: 'до ' + LIM.chars + ' символов любых письменностей, можно эмодзи' },
      badPair: (s) => 'не разобрать «' + s + '»: нужна запись «слово:число»',
      pre: { bpe: ['hug, pug, pun', 'окончания', 'повтор в слове'], bpeenc: ['hugs', 'lowest'], wptrain: ['hug, pug, pun'], wpenc: ['hugging', 'неизвестное слово'], unigram: ['unhug', 'с шагом EM'], utf8: ['буква и эмодзи', 'четыре письменности'] },
      name: 'Своя задача: ', story: 'Данные задали вы.',
      wishesPh: 'Например: слова о погоде, три слияния, на втором шаге — ничья…', chips: ['слова из одной темы', 'равные частоты', 'повтор пары в слове', 'неизвестное слово', 'узбекские окончания', 'эмодзи и разные алфавиты'], backupBad: 'Это не файл тренажёра токенизатора.', docTitle: 'Тренажёр «Токенизатор»',
      memo: [
        'BPE, обучение: слова разбиты на буквы. Частота пары — сумма по словам: сколько раз пара стоит в слове × частота слова. Склеиваем самую частую пару, записываем правило, считаем заново. При равенстве — пара, которая встретилась раньше.',
        'BPE, кодирование: правила применяют в порядке обучения — каждый раз правило с наименьшим номером среди возможных, — пока подходит хоть одно. WordPiece: слева направо самый длинный кусок из словаря; куска нет — всё слово [UNK].',
        String.raw`WordPiece, обучение: $\text{оценка}(a, b) = \dfrac{f(ab)}{f(a)\,f(b)}$. Unigram: $p(t) = \dfrac{f(t)}{\sum f}$, лучшее разбиение — с наибольшей суммой логарифмов: $V_j = \max\,(V_i + \ln p(t))$.`,
        'UTF-8: до 127 — один байт 0xxxxxxx; до 2047 — два: 110xxxxx 10xxxxxx; до 65535 — три: 1110xxxx и два по 10xxxxxx; дальше — четыре: 11110xxx и три по 10xxxxxx.',
      ],
    },
    {
      title: 'Your own problem', sub: 'Type your own words and counts — the trainer turns them into a problem with all the steps and the full decoding.', kind: 'Format',
      ready: 'A ready example:', random: 'Random data', add: 'Add the problem', added: 'The problem is added to the list.', bad: 'The data do not fit:', noRand: 'No suitable data were found — try again.',
      f: { words: 'Words and counts', K: 'Merges', end: 'End-of-word mark “_”', base: 'Alphabet', merges: 'Rules in order', enc: 'What to encode', vocab: 'Vocabulary', toks: 'Tokens and their counts', word: 'Word', em: 'An EM step', text: 'Characters' },
      h: { words: 'up to ' + LIM.words + ' words, each with a colon and how many times it occurred', base: 'single characters separated by spaces', merges: 'pairs of tokens separated by commas: “u g, h ug”', enc: 'one or two words separated by a space', vocab: 'tokens separated by spaces: [UNK] first, continuations start with ##', toks: 'every letter of the word must be among the tokens', text: 'up to ' + LIM.chars + ' characters of any script, emoji allowed' },
      badPair: (s) => 'cannot read “' + s + '”: the form “word:number” is needed',
      pre: { bpe: ['hug, pug, pun', 'endings', 'a repetition in a word'], bpeenc: ['hugs', 'lowest'], wptrain: ['hug, pug, pun'], wpenc: ['hugging', 'an unknown word'], unigram: ['unhug', 'with an EM step'], utf8: ['a letter and an emoji', 'four scripts'] },
      name: 'Your problem: ', story: 'You chose the data.',
      wishesPh: 'For example: words about the weather, three merges, a tie at the second step…', chips: ['words of one topic', 'equal counts', 'a repeated pair in a word', 'an unknown word', 'Uzbek endings', 'emoji and different scripts'], backupBad: 'This is not a tokenizer practice file.', docTitle: 'Practice “Tokenizer”',
      memo: [
        'BPE training: the words are split into letters. The count of a pair is a sum over the words: how many times the pair stands in the word × the word frequency. Merge the most frequent pair, write the rule down, count again. On a tie take the pair that occurred earlier.',
        'BPE encoding: the rules are applied in the order of training — each time the possible rule with the smallest number — while at least one fits. WordPiece: from left to right, the longest piece from the vocabulary; no piece — the whole word is [UNK].',
        String.raw`WordPiece training: $\text{score}(a, b) = \dfrac{f(ab)}{f(a)\,f(b)}$. Unigram: $p(t) = \dfrac{f(t)}{\sum f}$, the best segmentation has the largest sum of logarithms: $V_j = \max\,(V_i + \ln p(t))$.`,
        'UTF-8: up to 127 — one byte 0xxxxxxx; up to 2047 — two: 110xxxxx 10xxxxxx; up to 65535 — three: 1110xxxx and two 10xxxxxx; beyond — four: 11110xxx and three 10xxxxxx.',
      ],
    },
    {
      title: 'O‘z masalangiz', sub: 'O‘z so‘zlaringiz va chastotalarni yozing — mashq ulardan barcha qadamlari va to‘liq ochib berilishi bilan masala yasaydi.', kind: 'Format',
      ready: 'Tayyor misol:', random: 'Tasodifiy ma’lumotlar', add: 'Masalani qo‘shish', added: 'Masala ro‘yxatga qo‘shildi.', bad: 'Ma’lumotlar mos emas:', noRand: 'Mos ma’lumot topilmadi — yana urinib ko‘ring.',
      f: { words: 'So‘zlar va chastotalar', K: 'Birlashtirishlar', end: 'So‘z oxiri belgisi «_»', base: 'Alifbo', merges: 'Qoidalar tartib bilan', enc: 'Nimani kodlash', vocab: 'Lug‘at', toks: 'Tokenlar va ularning sonlari', word: 'So‘z', em: 'EM qadami', text: 'Belgilar' },
      h: { words: LIM.words + ' tagacha so‘z, har birida ikki nuqtadan keyin — necha marta uchragani', base: 'bittadan belgilar, orasida bo‘sh joy', merges: 'token juftliklari vergul bilan: «u g, h ug»', enc: 'bir yoki ikki so‘z, orasida bo‘sh joy', vocab: 'tokenlar bo‘sh joy bilan: birinchisi [UNK], so‘z davomlari ## bilan boshlanadi', toks: 'tokenlar orasida so‘zning har bir harfi bo‘lishi kerak', text: 'istalgan yozuvdagi ' + LIM.chars + ' tagacha belgi, emoji ham mumkin' },
      badPair: (s) => '«' + s + '» ni o‘qib bo‘lmadi: «so‘z:son» yozuvi kerak',
      pre: { bpe: ['hug, pug, pun', 'qo‘shimchalar', 'so‘z ichida takror'], bpeenc: ['hugs', 'lowest'], wptrain: ['hug, pug, pun'], wpenc: ['hugging', 'notanish so‘z'], unigram: ['unhug', 'EM qadami bilan'], utf8: ['harf va emoji', 'to‘rtta yozuv'] },
      name: 'O‘z masalangiz: ', story: 'Ma’lumotlarni siz berdingiz.',
      wishesPh: 'Masalan: ob-havo haqidagi so‘zlar, uchta birlashtirish, ikkinchi qadamda durang…', chips: ['bir mavzudagi so‘zlar', 'teng chastotalar', 'so‘zda takrorlangan juftlik', 'notanish so‘z', 'o‘zbekcha qo‘shimchalar', 'emoji va turli alifbolar'], backupBad: 'Bu tokenizator mashqining fayli emas.', docTitle: '«Tokenizator» mashqi',
      memo: [
        'BPE ni o‘qitish: so‘zlar harflarga bo‘lingan. Juftlik chastotasi — so‘zlar bo‘yicha yig‘indi: juftlik so‘zda necha marta turgani × so‘z chastotasi. Eng ko‘p uchragan juftlikni birlashtiramiz, qoidani yozamiz, qaytadan sanaymiz. Tenglikda — oldinroq uchragan juftlik.',
        'BPE bilan kodlash: qoidalar o‘qitish tartibida qo‘llanadi — har safar mumkin bo‘lganlardan eng kichik raqamlisi, — hech bo‘lmasa bittasi mos kelguncha. WordPiece: chapdan o‘ngga lug‘atdagi eng uzun bo‘lak; bo‘lak bo‘lmasa — butun so‘z [UNK].',
        String.raw`WordPiece ni o‘qitish: $\text{baho}(a, b) = \dfrac{f(ab)}{f(a)\,f(b)}$. Unigram: $p(t) = \dfrac{f(t)}{\sum f}$, eng yaxshi bo‘linish — logarifmlar yig‘indisi eng kattasi: $V_j = \max\,(V_i + \ln p(t))$.`,
        'UTF-8: 127 gacha — bitta bayt 0xxxxxxx; 2047 gacha — ikkita: 110xxxxx 10xxxxxx; 65535 gacha — uchta: 1110xxxx va ikkita 10xxxxxx; undan keyin — to‘rtta: 11110xxx va uchta 10xxxxxx.',
      ],
    },
  ];
  /** Готовые примеры: данные текстом, как в полях. */
  const PRESETS = {
    bpe: [{ words: 'hug:10 pug:5 pun:12 bun:4 hugs:5', K: 3, end: false }, { words: 'low:5 lower:2 newest:6 widest:3', K: 4, end: true }, { words: 'banana:5 panama:3', K: 2, end: false }],
    wptrain: [{ words: 'hug:10 pug:5 pun:12 bun:4 hugs:5', K: 2 }],
    bpeenc: [{ base: 'b g h n p s u', merges: 'u g, u n, h ug', enc: 'hugs bug', end: false }, { base: 'e l n o r s t w _', merges: 'e s, es t, est _, l o, lo w, e r', enc: 'lowest', end: true }],
    wpenc: [{ vocab: '[UNK] h ##u ##g ##s hug ##ging ##ing', enc: 'hugging hugs' }, { vocab: '[UNK] b h ##u ##g ##n hu bu', enc: 'hug bus' }],
    unigram: [{ toks: 'h:15 u:36 g:20 n:16 ug:20 un:16 hug:15', word: 'unhug', em: false }, { toks: 'h:15 u:36 g:20 hu:15 ug:20 hug:15', word: 'hug', em: true }],
    utf8: [{ text: 'Я😀' }, { text: 'aЖ中😀' }],
  };
  /** Семейства слов для «Случайных данных»: общие основы и окончания, чтобы было что склеивать. */
  const FAMILY = [
    ['кот кота коту рот рота', 'дом дома домик том тома', 'лес леса лист листы', 'мир мира пир пиры', 'сон сны сын сына', 'мама папа лама рама'],
    ['hug hugs pug pugs bug', 'low lower slow slower', 'cat cats hat hats that', 'run runs sun fun gun', 'new newer few fewer', 'play plays day days'],
    ['bola bolam ona onam', 'kitob kitobi maktab', 'non nonni son sonni', 'uy uyda soy soyda', 'gul guli kul kuli', 'olma olmani olmos'],
  ];
  const CHARS = ['a', 'Z', 'é', 'ñ', 'Я', 'ж', 'Ў', 'ß', 'Ω', '€', '中', '語', 'अ', '√', '‘', '😀', '🚀', '🐱'];

  /* ---- запись ↔ данные ---- */
  const list = (s) => String(s || '').trim().split(/\s+/).filter(Boolean);
  function counts(s, key, S, errs) {
    return String(s || '').trim().split(/[\s,;]+/).filter(Boolean).map((x) => {
      const m = /^(.+?)[:=×*](\d+)$/u.exec(x);
      if (!m) { errs.push(S.badPair(x)); return null; }
      return { [key]: m[1], n: Number(m[2]) };
    }).filter(Boolean);
  }
  function parse(kind, s, S, errs) {
    if (kind === 'bpe') return { words: counts(s.words, 'w', S, errs), K: +s.K, end: !!s.end };
    if (kind === 'wptrain') return { words: counts(s.words, 'w', S, errs), K: +s.K };
    if (kind === 'bpeenc') return { base: list(s.base), merges: String(s.merges || '').split(/[,;\n]+/).map((x) => list(x)).filter((x) => x.length), words: list(s.enc), end: !!s.end };
    if (kind === 'wpenc') return { vocab: list(s.vocab), words: list(s.enc) };
    if (kind === 'unigram') return { toks: counts(s.toks, 't', S, errs), word: String(s.word || '').trim(), em: !!s.em };
    return { text: String(s.text || '').replace(/\s+/g, '') };
  }
  const shortOf = (kind, s) => ({ bpe: s.words, wptrain: s.words, bpeenc: s.enc, wpenc: s.enc, unigram: s.word, utf8: s.text })[kind].replace(/:\d+/g, '').trim().split(/\s+/).join(', ').slice(0, 40);
  function problemOf(kind, s, lang) {
    const S = STR[ix(lang)];
    const errs = [];
    const spec = parse(kind, s, S, errs);
    if (errs.length) return { ok: false, errors: errs };
    const kt = MC.tokenizerTrainer._pure.STR[lang].kindsDesc[kind];
    return MC.tokenizerTrainer._pure.validate({ kind, level: 2, title: S.name + shortOf(kind, s), story: S.story, idea: kt, [kind]: spec }, lang, { source: 'custom' });
  }
  /* ---- случайные данные ---- */
  const rnd = (n) => Math.floor(Math.random() * n);
  const pick = (v) => v[rnd(v.length)];
  const some = (v, n) => { const a = v.slice(); while (a.length > n) a.splice(rnd(a.length), 1); return a; };
  function randomize(kind, lang) {
    const fam = pick(FAMILY[ix(lang)]).split(' ');
    const ws = (n) => some(fam, n).map((w) => ({ w, n: 2 + rnd(14) }));
    const str = (v, k) => v.map((x) => x[k] + ':' + x.n).join(' ');
    if (kind === 'bpe') return { words: str(ws(3 + rnd(2)), 'w'), K: 1 + rnd(3), end: rnd(3) === 0 };
    if (kind === 'wptrain') return { words: str(ws(3 + rnd(2)), 'w'), K: 1 + rnd(2) };
    if (kind === 'bpeenc') {
      const words = ws(4);
      const T = E.train(words, 3, { how: 'bpe', end: false }) || [];
      const base = [...new Set(words.flatMap((x) => E.chars(x.w)))].sort();
      return { base: base.join(' '), merges: T.slice(0, 3).map((x) => x.best.a + ' ' + x.best.b).join(', '), enc: some(fam, 1 + rnd(2)).join(' '), end: false };
    }
    if (kind === 'wpenc') {
      const w2 = some(fam, 2);
      const v = new Set(['[UNK]']);
      w2.forEach((w) => {
        const c = E.chars(w);
        c.forEach((x, i) => { if (rnd(12)) v.add((i ? '##' : '') + x); });
        const a = 1 + rnd(Math.max(1, c.length - 1));
        v.add(c.slice(0, a + 1).join(''));
        if (a < c.length) v.add('##' + c.slice(a).join(''));
      });
      return { vocab: [...v].slice(0, LIM.vocab).join(' '), enc: w2.join(' ') };
    }
    if (kind === 'unigram') {
      const word = pick(fam.filter((w) => E.chars(w).length >= 3 && E.chars(w).length <= LIM.uniLen)) || fam[0];
      const c = E.chars(word);
      const sub = new Set(c);
      const long = [];
      for (let i = 0; i < c.length; i++) for (let l = 2; l <= 3 && i + l <= c.length; l++) long.push(c.slice(i, i + l).join(''));
      some(long, 3 + rnd(2)).forEach((t) => sub.add(t));
      return { toks: [...sub].map((t) => t + ':' + (3 + rnd(E.chars(t).length > 1 ? 25 : 40))).join(' '), word, em: rnd(3) === 0 };
    }
    return { text: some(CHARS, 1 + rnd(3)).join('') };
  }
  function randomGood(kind, lang) {
    for (let k = 0; k < 60; k++) { const s = randomize(kind, lang); if (problemOf(kind, s, lang).ok) return s; }
    return null;
  }

  function panel(ctx) {
    const lang = ctx.lang || MC.lang || 'ru';
    const S = STR[ix(lang)];
    const KN = MC.tokenizerTrainer._pure.STR[lang].kinds;
    const KEYC = 'tokenizer-custom';
    const st = Object.assign({ kind: 'bpe', d: {} }, MC.storage.get(KEYC, null) || {});
    if (!TK.KINDS.includes(st.kind)) st.kind = 'bpe';
    const data = () => (st.d[st.kind] = st.d[st.kind] || Object.assign({}, PRESETS[st.kind][0]));
    const keep = () => MC.storage.set(KEYC, st);
    const el = H('details', { class: 'nn-custom tr-card cn-custom tk-custom' });
    const body = H('div', { class: 'nn-custom-in' });
    el.append(H('summary', { class: 'nn-custom-sum' }, H('b', null, S.title), H('span', { class: 'tr-note-small' }, ' — ' + S.sub)), body);
    const msg = H('div', { class: 'nn-custom-msg', 'aria-live': 'polite' });
    const say = (cls, ...ch) => { msg.className = 'nn-custom-msg tr-msg ' + cls; msg.replaceChildren(...ch); };
    const fail = (errs) => say('bad', H('b', null, S.bad), H('ul', null, errs.map((e) => H('li', null, MC.fig.rich(e)))));
    const select = (opts, cur, on, label) => {
      const e = H('select', { class: 'nn-select', 'aria-label': label }, opts.map(([v, t]) => H('option', { value: String(v), selected: String(v) === String(cur) ? '' : null }, t)));
      e.addEventListener('change', () => on(e.value));
      return e;
    };
    function render() {
      const s = data();
      const line = (k, wide) => {
        const i = H('input', { class: 'tk-txt', type: 'text', value: s[k] || '', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', translate: 'no', 'aria-label': S.f[k] });
        i.addEventListener('input', () => { s[k] = i.value; keep(); });
        i.addEventListener('keydown', (e) => { if (e.key === 'Enter') submit(); });
        return H('label', { class: 'tk-cf' + (wide ? ' wide' : '') }, H('span', { class: 'tr-label' }, S.f[k]), i, S.h[k] ? H('small', null, S.h[k]) : null);
      };
      const check = (k) => MC.fig.check(S.f[k], !!s[k], (v) => { s[k] = v; keep(); }).el;
      const many = (n) => H('label', { class: 'cn-cf' }, H('span', { class: 'tr-label' }, S.f.K), select(J(n).map((k) => [k, String(k)]), s.K, (v) => { s.K = +v; keep(); }, S.f.K));
      const F = {
        bpe: () => [line('words', true), many(LIM.K), check('end')], wptrain: () => [line('words', true), many(2)],
        bpeenc: () => [line('base'), line('merges', true), line('enc'), check('end')], wpenc: () => [line('vocab', true), line('enc')],
        unigram: () => [line('toks', true), line('word'), check('em')], utf8: () => [line('text')],
      }[st.kind]();
      const kind = H('label', { class: 'cn-cf' }, H('span', { class: 'tr-label' }, S.kind), select(TK.KINDS.map((k) => [k, KN[k]]), st.kind, (v) => { st.kind = v; msg.replaceChildren(); keep(); render(); }, S.kind));
      const ready = H('div', { class: 'nn-custom-btns' }, H('span', { class: 'tr-label' }, S.ready), S.pre[st.kind].map((t, i) => MC.ui.button(t, { small: true, onclick: () => { st.d[st.kind] = Object.assign({}, PRESETS[st.kind][i]); msg.replaceChildren(); keep(); render(); } })));
      const rand = MC.ui.button(S.random, { small: true, icon: 'reset', onclick: () => { const r = randomGood(st.kind, lang); if (!r) return say('bad', S.noRand); st.d[st.kind] = r; msg.replaceChildren(); keep(); return render(); } });
      const add = MC.ui.button(S.add, { kind: 'primary', icon: 'plus', onclick: submit });
      body.replaceChildren(kind, ready, H('div', { class: 'tk-cfs' }, F), H('div', { class: 'nn-custom-btns' }, rand, add), msg);
    }
    function submit() {
      const r = problemOf(st.kind, data(), lang);
      if (!r.ok) return fail(r.errors);
      say('ok', H('span', null, S.added));
      return ctx.add([r.problem]);
    }
    el.addEventListener('toggle', () => { if (el.open && !body.childNodes.length) render(); });
    return el;
  }
  MC.tokenizerCustom = { panel, STR, PRESETS, parse, problemOf, randomize, randomGood };

  const UI = {};
  ['ru', 'en', 'uz'].forEach((l) => { const S = STR[ix(l)]; UI[l] = { wishesPh: S.wishesPh, wishChips: S.chips, backupBad: S.backupBad, pr: { docTitle: S.docTitle, memo: S.memo, space: [['Решение', 'Ответ'], ['Solution', 'Answer'], ['Yechim', 'Javob']][ix(l)] } }; });
  MC.trainerConf = {
    core: MC.tokenizerTrainer._pure, views: MC.tokViews, store: 'tokenizer-trainer', host: 'tk', lessons: ['8.1', '8.3'], file: 'tokenizer-', ui: UI,
    // под шагами: 3D-модель, ссылка на лабораторию, разбор по шагам, полная расшифровка, «Что от чего зависит»
    cardExtra: (p, ctx) => {
      const parts = [
        MC.tok3D && MC.tok3D.mount(p, ctx),
        MC.tokenizerLab && MC.tokenizerLab.cardLink(p, ctx),
        MC.nnWalkP && MC.nnWalkP.mount(p, ctx),
        MC.nnSheet && MC.nnSheet.mount(p, Object.assign({}, ctx, { views: MC.tokViews })),
        MC.tokDep && MC.tokDep.mount(p, ctx),
      ].filter(Boolean);
      if (parts.length < 2) return parts[0] || null;
      return {
        el: H('div', { class: 'nn-extra' }, parts.map((x) => x.el)),
        update: (key) => parts.forEach((x) => x.update && x.update(key)),
        destroy: () => parts.forEach((x) => x.destroy && x.destroy()),
      };
    },
    orderExtra: (ctx) => panel(ctx),
  };
})(typeof window !== 'undefined' ? window : globalThis);
