/* =====================================================================================
 * Тренажёр «Токенизатор»: «Полная расшифровка» (MC.tokSheet) — вся задача на одном листе. Общий вид листа —
 * trainers/neural-net/sheet.js; здесь — содержание: блок на этап алгоритма, пункт на шаг ленты, строка на величину.
 *
 * sheet(p, lang)        — блоки [{key, title, graph, items}] для MC.nnSheet;
 * linesOf(p, key, lang) — строки одного шага: обозначение = формула = подстановка = число (их же берёт walk.js);
 * more(p, f, lang)      — выкладки величины по действиям («Подробнее» у строки, карточка величины в quant.js).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const TK = MC.tok;
  const R = String.raw;
  const { tt, segTex } = TK;
  const ix = MC.tokTexts.ix;
  const core = () => MC.tokenizerTrainer._pure;
  const m$ = (s) => '$' + s + '$';

  /* ------------------------------------ названия блоков ------------------------------------ */
  const TITLE = {
    start: ['Начало: каждый токен — один символ', 'The start: every token is one symbol', 'Boshlanish: har bir token — bitta belgi'],
    merge: [(t) => 'Слияние ' + t, (t) => 'Merge ' + t, (t) => t + '-birlashtirish'],
    result: ['Что дало обучение', 'What the training gave', 'O‘qitish nima berdi'],
    word: [(w) => 'Слово «' + w + '»', (w) => 'The word “' + w + '”', (w) => '«' + w + '» so‘zi'],
    ids: ['Номера токенов', 'Token ids', 'Token raqamlari'],
    prob: ['Вероятности токенов', 'Token probabilities', 'Token ehtimolliklari'],
    vit: ['Алгоритм Витерби: лучшее разбиение каждого начала слова', 'The Viterbi algorithm: the best segmentation of every beginning', 'Viterbi algoritmi: so‘zning har bir boshi uchun eng yaxshi bo‘linish'],
    seg: ['Лучшее разбиение слова', 'The best segmentation of the word', 'So‘zning eng yaxshi bo‘linishi'],
    em: ['Все разбиения сразу: шаг обучения EM', 'All segmentations at once: an EM training step', 'Barcha bo‘linishlar birdan: EM o‘qitish qadami'],
    ch: [(c) => 'Символ «' + c + '»', (c) => 'The character “' + c + '”', (c) => '«' + c + '» belgisi'],
    len: ['Длина строки', 'The length of the string', 'Satr uzunligi'],
  };
  const T = (k, lang, ...a) => { const v = TITLE[k][ix(lang)]; return typeof v === 'function' ? v(...a) : v; };
  function blockTitle(p, key, lang) {
    const M = TK.dataOf(p).tok;
    const n = Number(key.slice(1));
    if (p.kind === 'bpe' || p.kind === 'wptrain') return key === 'A' ? T('start', lang) : key === 'C' ? T('result', lang) : T('merge', lang, n);
    if (p.kind === 'bpeenc' || p.kind === 'wpenc') return key === 'B' ? T('ids', lang) : T('word', lang, M.words[n - 1]);
    if (p.kind === 'unigram') return T({ A: 'prob', B: 'vit', C: 'seg', D: 'em' }[key], lang);
    return key === 'B' ? T('len', lang) : T('ch', lang, M.chars[n - 1].c);
  }

  /* ------------------------------------ выкладки величины ------------------------------------ */
  const W = {
    ru: {
      inWord: (w, k) => 'Слово ' + w + (k > 1 ? ' — ' + k + ' раза' : '') + ':', lenOf: (w) => 'Слово ' + w + ' — длина на частоту:',
      zero: 'Такого места в корпусе не осталось.', num: 'Числитель — частота пары:', den: 'Знаменатель — произведение частот токенов:', div: 'Делим:',
      order: 'Пары шага по убыванию:', tie: 'Первые места равны: берём пару, которая встретилась раньше при чтении слов.',
      was: 'Было и стало:', gone: (n) => 'Пара стояла в тексте ' + n + ' раз. Каждый раз два токена становятся одним, поэтому текст короче на ' + n + '.',
      same: 'Считаем заново по новым разбиениям.', grow: 'К словарю добавился один новый токен; старые остаются.',
      rules: 'Правила, пара которых стоит в слове рядом:', min: 'Действует правило с наименьшим номером.',
      alph: (i) => 'Место символа в алфавите, считая с нуля: ' + i + '.', mrg: (r) => 'Это токен слияния номер ' + r + '; перед слияниями стоят все символы алфавита.',
      tried: 'Проверяем от самого длинного куска к короткому:', none: 'Ни один кусок не найден.', upto: 'До этого места слово уже разобрано.',
      place: (i) => 'Место в словаре, считая с нуля: ' + i + '.', arcs: 'Слагаемые — по одному на каждый токен, который здесь заканчивается:', arcsR: 'Слагаемые — по одному на каждый токен, который здесь начинается:',
      prod: 'То же через произведение вероятностей:', range: 'Число байтов узнают по номеру символа:', split: 'Делим с остатком:', bin: 'В двоичной записи:', pre: (a) => 'Приставка ' + a + ' и биты символа:',
      hex: 'Каждый байт — две шестнадцатеричные цифры:', ln: 'Логарифм вероятности отрицателен: вероятность меньше 1.', cmp: 'Сравниваем кандидатов (больше — тот, что ближе к нулю):', cnt: (n) => 'Токенов в записи: ' + n + '.',
      path: 'Идём с конца слова по пометкам «последний токен»:', back: (a, j) => 'на месте ' + j + ' — ' + a,
    },
    en: {
      inWord: (w, k) => 'The word ' + w + (k > 1 ? ' — ' + k + ' times' : '') + ':', lenOf: (w) => 'The word ' + w + ' — its length times its frequency:',
      zero: 'No such place is left in the corpus.', num: 'The numerator is the count of the pair:', den: 'The denominator is the product of the token counts:', div: 'Divide:',
      order: 'The pairs of the step in descending order:', tie: 'The first places are equal: take the pair met earlier when reading the words.',
      was: 'Before and after:', gone: (n) => 'The pair stood in the text ' + n + ' times. Each time two tokens become one, so the text is shorter by ' + n + '.',
      same: 'Count again using the new segmentations.', grow: 'One new token joined the vocabulary; the old ones stay.',
      rules: 'Rules whose pair stands together in the word:', min: 'The rule with the smallest number acts.',
      alph: (i) => 'The place of the symbol in the alphabet, counting from zero: ' + i + '.', mrg: (r) => 'This is the token of merge number ' + r + '; all symbols of the alphabet stand before the merges.',
      tried: 'Check from the longest piece to the shortest:', none: 'No piece was found.', upto: 'The word is already processed up to this place.',
      place: (i) => 'The place in the vocabulary, counting from zero: ' + i + '.', arcs: 'The terms — one for every token that ends here:', arcsR: 'The terms — one for every token that starts here:',
      prod: 'The same through the product of probabilities:', range: 'The number of bytes follows from the character number:', split: 'Divide with a remainder:', bin: 'In binary:', pre: (a) => 'The prefix ' + a + ' and the bits of the character:',
      hex: 'Every byte is two hexadecimal digits:', ln: 'The logarithm of a probability is negative: a probability is less than 1.', cmp: 'Compare the candidates (the larger one is closer to zero):', cnt: (n) => 'Tokens in the record: ' + n + '.',
      path: 'Go from the end of the word by the “last token” marks:', back: (a, j) => 'at place ' + j + ' — ' + a,
    },
    uz: {
      inWord: (w, k) => w + ' so‘zi' + (k > 1 ? ' — ' + k + ' marta' : '') + ':', lenOf: (w) => w + ' so‘zi — uzunligi chastotaga ko‘paytiriladi:',
      zero: 'Korpusda bunday joy qolmadi.', num: 'Surat — juftlik chastotasi:', den: 'Maxraj — token chastotalari ko‘paytmasi:', div: 'Bo‘lamiz:',
      order: 'Qadam juftliklari kamayish tartibida:', tie: 'Birinchi o‘rinlar teng: so‘zlarni o‘qiganda oldinroq uchragan juftlikni olamiz.',
      was: 'Avval va keyin:', gone: (n) => 'Juftlik matnda ' + n + ' marta turgan edi. Har safar ikki token bittaga aylanadi, shuning uchun matn ' + n + ' ga qisqaradi.',
      same: 'Yangi bo‘linishlar bo‘yicha qayta sanaymiz.', grow: 'Lug‘atga bitta yangi token qo‘shildi; eskilari qoladi.',
      rules: 'Juftligi so‘zda yonma-yon turgan qoidalar:', min: 'Raqami eng kichik qoida ishlaydi.',
      alph: (i) => 'Belgining alifbodagi o‘rni, noldan sanaganda: ' + i + '.', mrg: (r) => 'Bu ' + r + '-raqamli birlashtirish tokeni; birlashtirishlardan oldin alifboning barcha belgilari turadi.',
      tried: 'Eng uzun bo‘lakdan qisqasiga qarab tekshiramiz:', none: 'Birorta ham bo‘lak topilmadi.', upto: 'So‘z shu joygacha ajratib bo‘lingan.',
      place: (i) => 'Lug‘atdagi o‘rni, noldan sanaganda: ' + i + '.', arcs: 'Qo‘shiluvchilar — shu yerda tugaydigan har bir tokenga bittadan:', arcsR: 'Qo‘shiluvchilar — shu yerda boshlanadigan har bir tokenga bittadan:',
      prod: 'Xuddi shu narsa ehtimolliklar ko‘paytmasi orqali:', range: 'Baytlar soni belgi raqamidan bilinadi:', split: 'Qoldiqli bo‘lamiz:', bin: 'Ikkilik yozuvda:', pre: (a) => a + ' old qo‘shimchasi va belgi bitlari:',
      hex: 'Har bir bayt — ikkita o‘n oltilik raqam:', ln: 'Ehtimollik logarifmi manfiy: ehtimollik 1 dan kichik.', cmp: 'Nomzodlarni solishtiramiz (nolga yaqinrog‘i kattaroq):', cnt: (n) => 'Yozuvdagi tokenlar: ' + n + '.',
      path: 'So‘z oxiridan «oxirgi token» belgilari bo‘yicha yuramiz:', back: (a, j) => j + '-joyda — ' + a,
    },
  };
  const bits = (x, n) => x.toString(2).padStart(n, '0');
  const bt = (s) => R`\texttt{` + s + '}';
  function more(p, f, lang) {
    const L = W[lang] || W.ru;
    const G = core();
    const D = TK.dataOf(p);
    const M = D.tok;
    const n = (x) => G.KIT.ntex(x, lang, 4);
    const tex = (s) => ({ tex: s });
    const text = (s) => ({ text: s });
    const v = (nm) => { const q = D.byName[nm] || D.given.find((g) => g.name === nm); return q ? q.value : 0; };
    const lhs = (nm) => D.lhs[nm] || (D.given.find((g) => g.name === nm) || {}).tex;
    const m = /(\d+)(?:_(\d+))?$/.exec(f.name) || [];
    const a = Number(m[1]);
    const b = Number(m[2]);
    const perWord = (say) => {
      const q = [...String(f.src || '').matchAll(/(?:(\d+)\*)?c(\d+)/g)].map((x) => [Number(x[1] || 1), M.words[x[2] - 1]]);
      if (!q.length) return [text(L.zero)];
      const out = q.flatMap(([k, w]) => [text(say(m$(tt(w.w)), k)), tex(k + R`\cdot ` + n(w.n) + ' = ' + n(k * w.n))]);
      if (q.length > 1) out.push(tex(q.map(([k, w]) => n(k * w.n)).join(' + ') + ' = ' + n(f.value)));
      return out;
    };
    switch (f.help) {
      case 'cnt': case 'sf': return perWord(L.inWord);
      case 'n0': return perWord(L.lenOf);
      case 'score': {
        const [x, y, z] = [...String(f.src).matchAll(/[a-z]\d+_\d+/g)].map((q) => q[0]);
        return [text(L.num), tex(lhs(x) + ' = ' + n(v(x))), text(L.den), tex(lhs(y) + R`\cdot ` + lhs(z) + ' = ' + n(v(y)) + R`\cdot ` + n(v(z)) + ' = ' + n(v(y) * v(z))), text(L.div), tex(R`\frac{` + n(v(x)) + '}{' + n(v(y) * v(z)) + '} = ' + n(f.value))];
      }
      case 'best': case 'bestS': {
        const names = f.deps.slice().sort((x, y) => v(y) - v(x));
        const top = names.slice(0, 5);
        const out = [text(L.order)].concat(top.map((x) => tex(lhs(x) + ' = ' + n(v(x)))));
        if (names[1] && Math.abs(v(names[0]) - v(names[1])) <= 1e-12 * v(names[0])) out.push(text(L.tie));
        return out;
      }
      case 'seg': case 'segw': {
        const S = M.stages[a - 1];
        return [text(L.was), tex(segTex(S.segs[b - 1]) + R`\ \to\ ` + segTex(f.seg))];
      }
      case 'nt': { const S = M.stages[a - 1]; const d = S.N - M.stages[a].N; return [text(d === S.best.n ? L.gone(m$(n(d))) : L.same)]; }
      case 'vt': return [text(L.grow)];
      case 'rank': case 'segenc': {
        const s = M.runs[a - 1].steps[b - 1];
        if (f.help === 'segenc') return [text(L.was), tex(segTex(s.from) + R`\ \to\ ` + segTex(s.to))];
        return [text(L.rules)].concat(s.here.map((r) => tex(r + ':\\ ' + tt(M.merges[r][0]) + R`\,+\,` + tt(M.merges[r][1])))).concat(s.here.length > 1 ? [text(L.min)] : []);
      }
      case 'id': { const r = f.value - M.base.length; return [r < 0 ? text(L.alph(m$(String(f.value)))) : text(L.mrg(m$(String(r))))]; }
      case 'mlen': {
        const s = M.runs[a - 1].steps[b - 1];
        const out = [text(L.tried)];
        const hit = s.tried.findIndex((q) => q.ok);
        (hit < 0 ? s.tried : s.tried.slice(0, hit + 1)).forEach((q) => out.push(tex(tt(q.t) + (q.ok ? R`\ \in V` : R`\ \notin V`))));
        if (hit < 0) out.push(text(L.none));
        return out;
      }
      case 'pos': return [text(L.upto)];
      case 'idv': return [text(L.place(m$(String(f.value))))];
      case 'lnp': return [text(L.ln)];
      case 'bestj': case 'last': {
        const c = M.names[a].cand;
        if (c.length < 2) return [];
        return [text(L.cmp)].concat(c.slice().sort((x, y) => y.v - x.v).map((x) => tex(tt(x.a.t) + ':\\ ' + n(x.v))));
      }
      case 'segu': return [text(L.path)].concat(M.V.path.slice().reverse().map((x) => text(L.back(m$(tt(x.t)), m$(String(x.j))))));
      case 'P': return M.V.path.length < 2 ? [] : [text(L.prod), tex(M.V.path.map((x) => 'p(' + tt(x.t) + ')').join(R`\cdot `) + ' = ' + M.V.path.map((x) => n(M.p[x.k])).join(R`\cdot `) + ' = ' + n(f.value))];
      case 'alpha': case 'beta': {
        const arcs = M.lat.arcs.filter((x) => (f.help === 'alpha' ? x.j === a : x.i === a));
        const al = f.help === 'alpha';
        return [text(al ? L.arcs : L.arcsR)].concat(arcs.map((x) => {
          const q = al ? M.FB.al[x.i] : M.FB.be[x.j];
          return tex(tt(x.t) + ':\\ ' + (al ? n(q) + R`\cdot ` + n(M.p[x.k]) : n(M.p[x.k]) + R`\cdot ` + n(q)) + ' = ' + n(q * M.p[x.k]));
        }));
      }
      case 'nb': return [text(L.range), tex(R`U < 128:\ 1,\quad U < 2048:\ 2,\quad U < 65536:\ 3,\quad ` + (lang === 'en' ? R`\text{otherwise } 4` : lang === 'uz' ? R`\text{aks holda } 4` : R`\text{иначе } 4`)), tex('U = ' + v('U' + a) + (f.value < 4 ? ' < ' + [128, 2048, 65536][f.value - 1] : R` \ge 65536`))];
      case 'quot': {
        const from = v(f.deps[0]);
        return [text(L.split), tex(from + R` = 64\cdot ` + f.value + ' + ' + (from % 64)), text(L.bin), tex(bt(bits(from, 6 * Math.ceil(Math.max(1, from.toString(2).length) / 6))) + R`\ \to\ ` + bt(bits(f.value, Math.max(1, f.value.toString(2).length))) + R`\,|\,` + bt(bits(from % 64, 6)))];
      }
      case 'lead': case 'cont': case 'ascii': {
        const u = M.chars[a - 1].u;
        const i = b - 1;
        const w = i ? 6 : [0, 7, 5, 4, 3][u.n];
        const pre = i ? '10' : ['', '0', '110', '1110', '11110'][u.n];
        return [text(L.pre(m$(bt(pre)))), tex(bt(pre) + R`\,|\,` + bt(bits(u.parts[i], w)) + ' = ' + (i ? 128 : u.lead) + ' + ' + u.parts[i] + ' = ' + u.bytes[i])];
      }
      case 'hex': {
        const u = M.chars[(a || 1) - 1].u;
        return [text(L.hex)].concat(u.bytes.map((x, i) => tex(x + ' = ' + (x >> 4) + R`\cdot 16 + ` + (x & 15) + R`\ \to\ ` + tt(u.hex.split(' ')[i]))));
      }
      default: return [];
    }
  }

  /* ------------------------------------ строки и лист ------------------------------------ */
  /** Понятия «Математической базы» по виду величины. */
  const CONC = {
    v0: ['corpus', 'token'], n0: ['corpus', 'length'], cnt: ['paircount'], best: ['merge', 'argmax'], seg: ['merge'], nt: ['length'], vt: ['vocab'], avg: ['length'], rho: ['compress'],
    sf: ['paircount', 'hash'], score: ['wpscore'], bestS: ['wpscore', 'argmax'], segw: ['merge', 'hash'], rank: ['mergeorder'], segenc: ['mergeorder', 'merge'], id: ['tokenid'], ntok: ['length'], cpt: ['compress'],
    mlen: ['greedy'], piece: ['greedy', 'hash'], pos: ['greedy'], segwp: ['greedy', 'unk'], idv: ['tokenid'], Z: ['tokprob'], p: ['tokprob'], lnp: ['logprob'], cand: ['viterbi'], last: ['viterbi', 'argmax'], bestj: ['viterbi'],
    segu: ['viterbi', 'lattice'], P: ['logprob', 'tokprob'], alpha: ['fbsum', 'lattice'], beta: ['fbsum'], ecount: ['em', 'fbsum'], esum: ['em'], newp: ['em', 'tokprob'],
    nb: ['utf8', 'codepoint'], quot: ['bits', 'codepoint'], lead: ['utf8', 'bits'], cont: ['utf8', 'bits'], ascii: ['utf8'], hex: ['hexa'], btot: ['utf8', 'length'], bpc: ['bytecost'],
  };
  function linesOf(p, key, lang) {
    const G = core();
    const D = TK.dataOf(p);
    const s = D.steps.find((q) => q.key === key);
    const sol = new Map((G.solutionSteps(p, lang, 'guided').find((q) => q.key === key) || { lines: [] }).lines.map((l) => [l.key, l]));
    return s.fields.map((f) => {
      const l = sol.get(f.key);
      const line = f.type === 'choice' ? f.lhs + ' = ' + f.show : l ? G.lineTex(l) : f.lhs + ' = ' + (f.show || G.KIT.ntex(f.value, lang, 4));
      return { tex: line, name: f.name, more: more(p, f, lang), c: CONC[f.help] || [] };
    });
  }
  function sheet(p, lang) {
    const G = core();
    const D = TK.dataOf(p);
    const title = new Map(G.plan(p, 'guided', lang).map((s) => [s.key, s.title]));
    const blocks = [];
    D.steps.forEach((s) => {
      let b = blocks[blocks.length - 1];
      if (!b || b.key !== s.block) blocks.push((b = { key: s.block, title: blockTitle(p, s.block, lang), graph: s.key, items: [] }));
      b.graph = s.key;
      b.items.push({ title: title.get(s.key) || s.key, steps: [s.key], hl: { phase: s.key }, lines: linesOf(p, s.key, lang).concat({ text: G.explain(p, s.key, lang) }) });
    });
    return { blocks };
  }
  const sheetTX = {
    ru: { title: 'Полная расшифровка: вся задача на одном листе', hint: 'Каждое число задачи — по формуле, с подставленными числами. «+» у строки раскрывает выкладки по действиям. Пункты шагов, которые вы ещё не решили, закрыты.' },
    en: { title: 'Full decoding: the whole problem on a single sheet', hint: 'Every number of the problem — by a formula, with the numbers substituted. The “+” at a line opens the work step by step. Items of steps you have not solved yet are closed.' },
    uz: { title: 'To‘liq ochib berish: butun masala bitta varaqda', hint: 'Masalaning har bir soni — formula bilan, sonlar qo‘yilgan holda. Satrdagi «+» hisobni amallar bo‘yicha ochadi. Siz hali yechmagan qadamlarning bandlari yopiq.' },
  };
  TK.KINDS.forEach((k) => { MC.nnArch[k].sheetTX = sheetTX; });
  MC.tokSheet = { sheet, linesOf, more, blockTitle, sheetTX, CONC };
})(typeof window !== 'undefined' ? window : globalThis);
