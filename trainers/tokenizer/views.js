/* =====================================================================================
 * Тренажёр «Токенизатор»: рисунок к задаче (MC.tokViews).
 *
 *   netSvg(p, t, key, {lang, known, view, onPick}) — состояние алгоритма после шага key (ключ шага ленты: s, p2, m2, e1_3,
 *       w1_2, v3, c1…). known(key) — решён ли шаг: числа и разбиения нерешённых шагов — «?».
 *   mount(host, p, {lang, mode, reveal, ask})      — рисунок с проходом по шагам; клик по числу или разбиению открывает
 *       карточку величины (MC.nnSym).
 * Виды: обучение — «Слова и пары | Дерево | Длина и словарь»; кодирование BPE — «Лестница | Дерево»; Unigram —
 * «Решётка | Таблица»; у WordPiece-кодирования и UTF-8 вид один.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const TK = MC.tok;
  const E = MC.tokEngine;
  const H = (...a) => MC.h(...a);
  const SV = (...a) => MC.svg(...a);
  const G = () => MC.tokenizerTrainer._pure;
  const LG = ['ru', 'en', 'uz'];
  const ixOf = (lang) => Math.max(0, LG.indexOf(lang));

  const TXT = {
    ru: {
      kicker: 'Рисунок', title: 'Что делает алгоритм', step: 'Шаг алгоритма', prev: 'Предыдущий шаг', next: 'Следующий шаг', start: 'Показать все шаги', pause: 'Пауза',
      views: { main: 'Шаги', tree: 'Дерево', curve: 'Длина и словарь', table: 'Таблица' }, view: 'Вид',
      hint: 'Знак «?» — число нерешённого шага. Нажмите на число или разбиение, чтобы увидеть, откуда оно берётся.',
      words: 'Слова корпуса', pairs: 'Пары соседей', score: 'оценка', count: 'частота', vocab: 'Словарь', tokens: 'токенов', N: 'Длина текста', V: 'Размер словаря', avg: 'Токенов на слово', rho: 'Сжатие',
      best: 'сливаем', rules: 'Правила слияния', none: 'подходящих правил нет', rule: 'правило', ids: 'Номера', done: 'готово', from: 'начало',
      tried: 'Проверяем куски', inV: 'есть в словаре', notV: 'нет', unkAll: 'ни один кусок не подошёл — всё слово становится [UNK]', left: 'осталось',
      lattice: 'Решётка разбиений', place: 'место', path: 'лучший путь', tok: 'токен', cnt: 'частота', prob: 'p', lp: 'ln p', np: 'p′ после EM', exp: 'ожидаемое число', last: 'последний токен', viaT: 'через место', val: 'сумма ln p', bestc: 'лучший',
      fw: 'α — слева', bw: 'β — справа', prefix: 'приставка', data: 'биты номера', bytes: 'байтов', dec: 'байт', hex: 'hex', total: 'Всего байтов', per: 'на символ',
      treeNote: 'Снизу буквы, выше — слияния; высота узла — номер слияния.', treeNoteE: 'Снизу буквы, выше — слияния в порядке шагов; у узла — номер правила.', merges: 'слияние', wordsN: 'раз',
      curveNote: 'Каждое слияние добавляет один токен в словарь и убирает из текста столько токенов, какова частота пары.', alt: 'Состояние алгоритма',
    },
    en: {
      kicker: 'Figure', title: 'What the algorithm does', step: 'Algorithm step', prev: 'Previous step', next: 'Next step', start: 'Show all steps', pause: 'Pause',
      views: { main: 'Steps', tree: 'Tree', curve: 'Length and vocabulary', table: 'Table' }, view: 'View',
      hint: 'The sign “?” is a number of an unsolved step. Click a number or a segmentation to see where it comes from.',
      words: 'Corpus words', pairs: 'Neighbouring pairs', score: 'score', count: 'count', vocab: 'Vocabulary', tokens: 'tokens', N: 'Text length', V: 'Vocabulary size', avg: 'Tokens per word', rho: 'Compression',
      best: 'merge', rules: 'Merge rules', none: 'no matching rules', rule: 'rule', ids: 'Ids', done: 'done', from: 'start',
      tried: 'Pieces checked', inV: 'in the vocabulary', notV: 'no', unkAll: 'no piece matches — the whole word becomes [UNK]', left: 'left',
      lattice: 'Lattice of segmentations', place: 'place', path: 'best path', tok: 'token', cnt: 'count', prob: 'p', lp: 'ln p', np: 'p′ after EM', exp: 'expected count', last: 'last token', viaT: 'from place', val: 'sum of ln p', bestc: 'best',
      fw: 'α — from the left', bw: 'β — from the right', prefix: 'prefix', data: 'bits of the number', bytes: 'bytes', dec: 'byte', hex: 'hex', total: 'Bytes in total', per: 'per character',
      treeNote: 'Letters at the bottom, merges above; the height of a node is the number of the merge.', treeNoteE: 'Letters at the bottom, merges above in the order of steps; a node shows the rule number.', merges: 'merge', wordsN: 'times',
      curveNote: 'Every merge adds one token to the vocabulary and removes as many tokens from the text as the pair count.', alt: 'State of the algorithm',
    },
    uz: {
      kicker: 'Rasm', title: 'Algoritm nima qiladi', step: 'Algoritm qadami', prev: 'Oldingi qadam', next: 'Keyingi qadam', start: 'Barcha qadamlarni ko‘rsatish', pause: 'Pauza',
      views: { main: 'Qadamlar', tree: 'Daraxt', curve: 'Uzunlik va lug‘at', table: 'Jadval' }, view: 'Ko‘rinish',
      hint: '«?» belgisi — yechilmagan qadam soni. Son yoki bo‘linish qayerdan kelishini ko‘rish uchun uni bosing.',
      words: 'Korpus so‘zlari', pairs: 'Qo‘shni juftliklar', score: 'baho', count: 'chastota', vocab: 'Lug‘at', tokens: 'token', N: 'Matn uzunligi', V: 'Lug‘at hajmi', avg: 'So‘zga tokenlar', rho: 'Siqish',
      best: 'birlashtiramiz', rules: 'Birlashtirish qoidalari', none: 'mos qoida yo‘q', rule: 'qoida', ids: 'Raqamlar', done: 'tayyor', from: 'boshi',
      tried: 'Bo‘laklarni tekshiramiz', inV: 'lug‘atda bor', notV: 'yo‘q', unkAll: 'hech bir bo‘lak mos kelmadi — butun so‘z [UNK] bo‘ladi', left: 'qoldi',
      lattice: 'Bo‘linishlar panjarasi', place: 'joy', path: 'eng yaxshi yo‘l', tok: 'token', cnt: 'chastota', prob: 'p', lp: 'ln p', np: 'EM dan keyin p′', exp: 'kutilgan son', last: 'oxirgi token', viaT: 'qaysi joydan', val: 'ln p yig‘indisi', bestc: 'eng yaxshi',
      fw: 'α — chapdan', bw: 'β — o‘ngdan', prefix: 'old qo‘shimcha', data: 'raqam bitlari', bytes: 'bayt', dec: 'bayt', hex: 'hex', total: 'Jami baytlar', per: 'belgiga',
      treeNote: 'Pastda harflar, yuqorida birlashtirishlar; tugun balandligi — birlashtirish raqami.', treeNoteE: 'Pastda harflar, yuqorida qadamlar tartibida birlashtirishlar; tugunda qoida raqami.', merges: 'birlashtirish', wordsN: 'marta',
      curveNote: 'Har bir birlashtirish lug‘atga bitta token qo‘shadi va matndan juftlik chastotasicha token olib tashlaydi.', alt: 'Algoritm holati',
    },
  };
  const TX = (lang) => TXT[lang] || TXT.ru;
  const VIEWS = { bpe: ['main', 'tree', 'curve'], wptrain: ['main', 'tree', 'curve'], bpeenc: ['main', 'tree'], wpenc: ['main'], unigram: ['main', 'table'], utf8: ['main'] };
  const viewOf = (p, v) => (VIEWS[p.kind].includes(v) ? v : 'main');

  /** Решён ли шаг: в «Кратко» шаги те же, поэтому хватает отметок хода решения. */
  function knownFn(p) {
    const st = G().stOf(p);
    return (key) => !key || !!st.ok[key] || !!(st.seen && st.seen[key]);
  }
  const keysOf = (p) => TK.dataOf(p).steps.map((s) => s.key);
  /** Номер шага по ключу: чужой ключ — первый шаг. */
  const at = (p, key) => Math.max(0, keysOf(p).indexOf(key));
  /** Что видно после шага key: шаг не позже него и решён. */
  function seen(p, key, known) {
    const ks = keysOf(p);
    const n = at(p, key);
    return (k) => { const i = ks.indexOf(k); return i >= 0 && i <= n && (!known || known(k)); };
  }
  /** Номер слияния, до которого дошёл рисунок, и видно ли его: {t — текущее слияние, after — оно уже выполнено}. */
  function stageAt(p, key) {
    const m = /^([pm])(\d+)$/.exec(String(key));
    if (m) return { t: +m[2], after: m[1] === 'm' };
    return key === 'e' ? { t: TK.dataOf(p).tok.K, after: true } : { t: 0, after: true };
  }

  /* ------------------------------------ мелочи ------------------------------------ */
  const show = (t) => String(t).replace(/ /g, '␣');
  const nf = (v, lang, d = 4) => G().KIT.num(v, lang, d);
  /** Токен: cls — new (только что появился), old (склеен раньше), pair (сейчас сливают), base, unk, ghost. */
  const chip = (t, cls) => H('span', { class: 'tk-t' + (cls ? ' ' + cls : ''), translate: 'no' }, show(t));
  const multi = (t) => E.chars(E.bare(String(t)).replace(/_$/, '')).length > 1;
  /** Кликабельная величина name; без имени — просто текст. */
  function val(cx, name, body, cls) {
    const kids = [].concat(body).filter((x) => x != null);
    if (!name || !cx.onPick) return H('span', { class: 'tk-v' + (cls ? ' ' + cls : '') }, kids);
    const b = H('button', { type: 'button', class: 'tk-v on' + (cls ? ' ' + cls : ''), 'data-q': name, title: MC.tokQ.kindOf(name, cx.lang, cx.p) }, kids);
    b.addEventListener('click', (ev) => { ev.stopPropagation(); cx.onPick(name, b); });
    return b;
  }
  const QM = () => H('span', { class: 'tk-q' }, '?');
  const num = (cx, name, v, ok, d) => val(cx, name, ok ? nf(v, cx.lang, d) : QM(), 'tk-num');
  const box = (cls, ...kids) => H('div', { class: cls }, kids.flat().filter(Boolean));
  const head = (t, extra) => H('p', { class: 'tk-h' }, t, extra ? H('span', {}, extra) : null);
  const stat = (label, el) => H('div', { class: 'tk-stat' }, H('span', {}, label), el);
  const pairEl = (a, b, cls) => H('span', { class: 'tk-pair' }, chip(a, cls), H('i', {}, '+'), chip(b, cls));

  /* ------------------------------------ обучение BPE и WordPiece ------------------------------------ */
  function trainMain(p, key, cx) {
    const T = TK.dataOf(p).tok;
    const X = cx.X;
    const { t, after } = stageAt(p, key);
    const done = after && (t === 0 || cx.ok('m' + t));
    // прошлое слияние не решено — разбиения, пары и новые токены этого шага выдали бы его
    const shut = Array.from({ length: Math.max(0, done ? t : t - 1) }, (_, i) => i + 1).some((k) => !cx.ok('m' + k));
    const s = T.stages[done ? t : Math.max(0, t - 1)]; // разбиения, которые показываем
    const pt = t; // слияние, пары которого в таблице
    const prev = T.stages[Math.max(0, pt - 1)];
    const best = pt ? prev.best : null;
    const pick = best && cx.ok('m' + pt) ? best : null;
    const cut = shut; // разбиение на буквы дано в условии
    const words = T.words.map((w, j) => {
      const seg = s.segs[j];
      const name = done ? (t && T.seg[t] && T.seg[t][j]) || null : T.seg[t - 1] && T.seg[t - 1][j];
      const chips = [];
      for (let i = 0; i < seg.length; i++) {
        const now = done && pick && t === pt && seg[i] === pick.token;
        let c = now ? 'new' : multi(seg[i]) ? 'old' : '';
        if (!done && pick && ((seg[i] === pick.a && seg[i + 1] === pick.b) || (i && seg[i - 1] === pick.a && seg[i] === pick.b))) c = 'pair';
        chips.push(chip(seg[i], c));
      }
      return H('li', {}, H('span', { class: 'tk-w', translate: 'no' }, w.w), H('span', { class: 'tk-n' }, '×', nf(w.n, cx.lang)), val(cx, name || null, cut ? [chip(w.w), QM()] : chips, 'tk-seg'), H('span', { class: 'tk-len' }, cut ? '?' : String(seg.length)));
    });
    const wp = p.kind === 'wptrain';
    const pairs = pt && !shut ? prev.pairs : [];
    const kp = pt ? cx.ok('p' + pt) : false;
    const nameC = (q, i) => { for (let a = i; a >= 1; a--) { const n = T.cnt[a] && T.cnt[a][E.keyOf(q.a, q.b)]; if (n) return n; } return null; };
    const metric = (q) => (wp ? q.score : q.n);
    const max = Math.max(...pairs.map(metric), 1e-9);
    const list = pairs.map((q) => {
      const nm = nameC(q, pt);
      const own = nm && +/^\w(\d+)/.exec(nm)[1];
      const ok = cx.ok('p' + (own || pt)) && (!wp || kp);
      const hot = pick && q === best;
      return { q, el: H('li', { class: hot ? 'hot' : '' }, pairEl(q.a, q.b, hot ? 'pair' : ''),
        H('span', { class: 'tk-bar' }, H('i', { style: '--w:' + (ok ? (100 * metric(q) / max).toFixed(1) : 0) + '%' })),
        num(cx, nm, q.n, ok), wp ? num(cx, T.score[pt] && T.score[pt][E.keyOf(q.a, q.b)], q.score, kp) : null) };
    });
    const vb = T.stages[0].vocab;
    const news = T.stages.slice(1, (done ? t : t - 1) + 1).map((g) => g.vocab[g.vocab.length - 1]);
    const tk = done ? t : t - 1;
    const okN = (i) => (i === 0 ? cx.ok('s') : cx.ok('m' + i));
    const nT = after ? t : t - 1;
    const fin = key === 'e';
    return box('tk-train',
      box('tk-col', head(X.words, X.tokens), H('ol', { class: 'tk-words' }, words)),
      pt ? box('tk-col', head(X.pairs, wp ? X.count + ' · ' + X.score : X.count), H('ol', { class: 'tk-pairs' + (wp ? ' wp' : '') }, shut ? H('li', {}, QM()) : list.map((x) => x.el))) : null,
      box('tk-foot',
        head(X.vocab),
        H('div', { class: 'tk-vocab' }, (key === 's' && !cx.ok('s') ? [QM()] : vb.map((x) => chip(x))), shut ? QM() : news.map((x, i) => chip(x, i === news.length - 1 && i + 1 === tk && done ? 'new' : 'old')), after && t && !done && !shut ? QM() : null),
        H('div', { class: 'tk-stats' },
          stat(X.N, H('span', { class: 'tk-flow' }, Array.from({ length: nT + 1 }, (_, i) => [i ? '→' : null, num(cx, 'N' + i, T.stages[i].N, okN(i))]).flat().filter(Boolean))),
          stat(X.V, H('span', { class: 'tk-flow' }, Array.from({ length: nT + 1 }, (_, i) => [i ? '→' : null, num(cx, 'V' + i, T.stages[i].V, okN(i))]).flat().filter(Boolean))),
          fin ? stat(X.avg, num(cx, 'A', MC.tokQ.graph(p).at.get('A').value, cx.ok('e'))) : null,
          fin ? stat(X.rho, num(cx, 'r', MC.tokQ.graph(p).at.get('r').value, cx.ok('e'))) : null)));
  }

  /* ------------------------------------ дерево слияний ------------------------------------ */
  /** Дерево слова: история — [{seg, lvl, r}] от букв вверх. Узлы {t, x0, x1, y, r, kids}; y — уровень. */
  function treeOf(history) {
    let row = [];
    let x = 0;
    history[0].seg.forEach((t) => { row.push({ t, x0: x, x1: x + 1, y: 0, kids: [], r: null }); x += 1; });
    const nodes = row.slice();
    history.slice(1).forEach((h) => {
      const nx = [];
      let i = 0;
      h.seg.forEach((t) => {
        if (row[i].t === t) { nx.push(row[i]); i += 1; return; }
        const nd = { t, x0: row[i].x0, x1: row[i + 1].x1, y: h.lvl, kids: [row[i], row[i + 1]], r: h.r };
        nodes.push(nd);
        nx.push(nd);
        i += 2;
      });
      row = nx;
    });
    return { nodes, width: x, top: row };
  }
  /** История разбиений слова j к шагу key (только решённые шаги). */
  function historyOf(p, j, key, ok) {
    const T = TK.dataOf(p).tok;
    const out = [];
    if (p.kind === 'bpeenc') {
      const r = T.runs[j];
      out.push({ seg: r.start, lvl: 0, r: null });
      r.steps.forEach((s, i) => { if (ok('e' + (j + 1) + '_' + (i + 1))) out.push({ seg: s.to, lvl: i + 1, r: s.r }); });
      return out;
    }
    const { t, after } = stageAt(p, key);
    for (let k = 0; k <= (after ? t : t - 1); k++) if (!k || ok('m' + k)) out.push({ seg: T.stages[k].segs[j], lvl: k, r: k || null });
    return out;
  }
  const treeWords = (p) => { const T = TK.dataOf(p).tok; return p.kind === 'bpeenc' ? T.words.map((w) => ({ w })) : T.words; };
  function treeView(p, key, cx) {
    const en = p.kind === 'bpeenc';
    const UX = 38;
    const UY = 34;
    const ws = treeWords(p).map((w, j) => {
      const tr = treeOf(historyOf(p, j, key, cx.ok));
      const top = Math.max(...tr.nodes.map((n) => n.y));
      const hgt = (top + 1) * UY + 26;
      const W = tr.width * UX + 12;
      const px = (n) => 6 + (n.x0 + n.x1) / 2 * UX;
      const py = (n) => hgt - 22 - n.y * UY;
      const svg = SV('svg', { viewBox: '0 0 ' + W + ' ' + hgt, width: W, height: hgt, class: 'tk-tree', role: 'img', 'aria-label': (w.w || w) + ': ' + tr.top.map((n) => n.t).join(' | ') });
      tr.nodes.forEach((n) => n.kids.forEach((k) => svg.append(SV('path', { class: 'tk-ln', d: 'M' + px(k) + ' ' + (py(k) - 11) + 'V' + (py(n) + 17) + 'H' + px(n) + 'V' + (py(n) + 11) }))));
      tr.nodes.forEach((n) => {
        const tw = Math.max(24, show(n.t).length * 9 + 12);
        svg.append(SV('rect', { class: 'tk-nd' + (n.kids.length ? ' m' : '') + (tr.top.includes(n) ? ' top' : ''), x: px(n) - tw / 2, y: py(n) - 11, width: tw, height: 22, rx: 4 }), SV('text', { class: 'tk-nt', x: px(n), y: py(n) + 4 }, show(n.t)));
        if (n.r != null) svg.append(SV('text', { class: 'tk-nr', x: px(n) + tw / 2 + 3, y: py(n) - 3 }, String(n.r)));
      });
      return H('figure', { class: 'tk-tw' }, svg, H('figcaption', {}, w.n ? nf(w.n, cx.lang) + ' ' + cx.X.wordsN + ' · ' : '', tr.top.length + ' ' + cx.X.tokens));
    });
    return box('tk-forest', H('div', { class: 'tk-trees' }, ws), H('p', { class: 'tk-note' }, en ? cx.X.treeNoteE : cx.X.treeNote));
  }

  /* ------------------------------------ длина и словарь по слияниям ------------------------------------ */
  function curveView(p, key, cx) {
    const T = TK.dataOf(p).tok;
    const { t, after } = stageAt(p, key);
    const n = after ? t : t - 1;
    const W = Math.max(280, Math.min(640, cx.width || 560));
    const rowH = 30;
    const Hh = (T.K + 1) * rowH + 8;
    const max = T.stages[0].N;
    const left = 92;
    const right = 118;
    const svg = SV('svg', { viewBox: '0 0 ' + W + ' ' + Hh, width: W, height: Hh, class: 'tk-curve', role: 'img', 'aria-label': cx.X.views.curve });
    for (let i = 0; i <= T.K; i++) {
      const ok = i <= n && (i ? cx.ok('m' + i) : cx.ok('s'));
      const y = 4 + i * rowH;
      const w = (W - left - right) * T.stages[i].N / max;
      const m = i ? T.stages[i - 1].best : null;
      svg.append(SV('text', { class: 'tk-cl', x: left - 8, y: y + 17, 'text-anchor': 'end' }, i ? (ok ? '+ ' + show(m.token) : cx.X.merges + ' ' + i) : cx.X.from));
      svg.append(SV('rect', { class: 'tk-cb0', x: left, y: y + 3, width: W - left - right, height: rowH - 10, rx: 3 }));
      if (ok) svg.append(SV('rect', { class: 'tk-cb' + (i === n ? ' now' : ''), x: left, y: y + 3, width: Math.max(2, w), height: rowH - 10, rx: 3 }));
      svg.append(SV('text', { class: 'tk-cv', x: W - right + 8, y: y + 17 }, 'N = ' + (ok ? nf(T.stages[i].N, cx.lang) : '?') + ' · V = ' + (ok ? nf(T.stages[i].V, cx.lang) : '?')));
    }
    return box('tk-forest', H('div', { class: 'tk-scroll' }, svg), H('p', { class: 'tk-note' }, cx.X.curveNote));
  }

  /* ------------------------------------ кодирование BPE ------------------------------------ */
  function encMain(p, key, cx) {
    const T = TK.dataOf(p).tok;
    const X = cx.X;
    const m = /^e(\d+)_(\d+)$/.exec(String(key));
    const cj = m ? +m[1] - 1 : -1;
    const ci = m ? +m[2] - 1 : -1;
    const words = T.words.map((w, j) => {
      if (m && j > cj) return null;
      const r = T.runs[j];
      const rows = [H('li', {}, H('span', { class: 'tk-rn' }, X.from), H('span', { class: 'tk-seg' }, r.start.map((t) => chip(t))))];
      r.steps.forEach((s, i) => {
        if (m && j === cj && i > ci) return;
        const ok = cx.ok('e' + (j + 1) + '_' + (i + 1));
        const nm = T.names[j][i];
        rows.push(H('li', { class: m && j === cj && i === ci ? 'cur' : '' }, H('span', { class: 'tk-rn' }, X.rule + ' ', num(cx, nm[0], s.r, ok)),
          val(cx, nm[1], ok ? s.to.map((t) => chip(t, t === s.here.a + s.here.b ? 'new' : multi(t) ? 'old' : '')) : QM(), 'tk-seg')));
      });
      const all = r.steps.every((s, i) => cx.ok('e' + (j + 1) + '_' + (i + 1)));
      if (all && !(m && j === cj && ci < r.steps.length - 1)) rows.push(H('li', { class: 'end' }, H('span', { class: 'tk-rn' }, X.done), H('span', { class: 'tk-fine' }, X.none)));
      return H('div', { class: 'tk-enc' }, H('p', { class: 'tk-w', translate: 'no' }, w), H('ol', { class: 'tk-rows' }, rows));
    });
    const usedNow = m && cx.ok(key) ? T.runs[cj].steps[ci].r : null;
    const G0 = MC.tokQ.graph(p);
    return box('tk-train enc',
      box('tk-col', words),
      box('tk-col', head(X.rules), H('ol', { class: 'tk-rules' }, T.merges.map(([a, b], i) => H('li', { class: i === usedNow ? 'hot' : '' }, H('span', { class: 'tk-rk' }, String(i)), pairEl(a, b, i === usedNow ? 'pair' : ''), H('i', {}, '→'), chip(a + b, 'old'))))),
      key === 'd' ? idsRow(p, T, cx, G0) : null);
  }
  function idsRow(p, T, cx, g) {
    const ok = cx.ok('d');
    const q = g.at.get('q');
    return box('tk-foot', head(cx.X.ids), H('div', { class: 'tk-ids' }, T.ids.map((x) => H('span', { class: 'tk-id' }, chip(x.t, x.t === '[UNK]' ? 'unk' : 'old'), num(cx, x.name, x.v, ok)))),
      H('div', { class: 'tk-stats' }, stat('T', num(cx, 'T', g.at.get('T').value, ok)), q ? stat('q', num(cx, 'q', q.value, ok)) : null));
  }

  /* ------------------------------------ кодирование WordPiece ------------------------------------ */
  function wpMain(p, key, cx) {
    const T = TK.dataOf(p).tok;
    const X = cx.X;
    const m = /^w(\d+)_(\d+)$/.exec(String(key));
    const cj = m ? +m[1] - 1 : T.words.length - 1;
    const ci = m ? +m[2] - 1 : 99;
    const used = new Set();
    const words = T.words.map((w, j) => {
      if (j > cj) return null;
      const L = E.chars(w);
      const run = T.runs[j];
      const rows = run.steps.map((s, i) => {
        if (j === cj && i > ci) return null;
        const ok = cx.ok('w' + (j + 1) + '_' + (i + 1));
        const cur = m && j === cj && i === ci;
        if (ok && s.l) used.add(s.t);
        const nm = T.names[j][i];
        const at = i === 0 || cx.ok('w' + (j + 1) + '_' + i); // место известно, только когда решён прошлый кусок
        const cells = L.map((c, k) => H('span', { class: 'tk-lt' + (!at ? '' : k < s.i ? ' was' : ok && k < s.i + s.l ? ' in' : cur ? ' look' : '') }, c));
        return H('li', { class: cur ? 'cur' : '' },
          H('span', { class: 'tk-lts', translate: 'no' }, cells),
          H('span', { class: 'tk-tried' }, ok ? E.looked(s).map((q) => H('span', { class: q.ok ? 'yes' : 'no', title: q.ok ? X.inV : X.notV }, show(q.t))) : QM()),
          H('span', { class: 'tk-res' }, ok && !s.l ? H('span', { class: 'tk-fine' }, X.unkAll) : [val(cx, nm[1], ok ? chip(s.t, 'new') : QM()), H('i', {}, 'ℓ ='), num(cx, nm[0], s.l, ok)]));
      }).filter(Boolean);
      const all = run.steps.every((s, i) => cx.ok('w' + (j + 1) + '_' + (i + 1))) && !(m && j === cj && ci < run.steps.length - 1);
      return H('div', { class: 'tk-enc' }, H('p', { class: 'tk-w', translate: 'no' }, w), H('ol', { class: 'tk-wins' }, rows),
        all ? H('p', { class: 'tk-out' }, H('span', { class: 'tk-rn' }, X.done), H('span', { class: 'tk-seg' }, run.out.map((t) => chip(t, t === '[UNK]' ? 'unk' : 'old')))) : null);
    });
    return box('tk-train enc',
      box('tk-col', words),
      box('tk-col', head(X.vocab), H('ol', { class: 'tk-vl' }, T.vocab.map((t, i) => H('li', { class: used.has(t) ? 'hot' : '' }, H('span', { class: 'tk-rk' }, String(i)), chip(t, used.has(t) ? 'new' : multi(t) ? 'old' : ''))))),
      key === 'd' ? idsRow(p, T, cx, MC.tokQ.graph(p)) : null);
  }

  /* ------------------------------------ Unigram: решётка ------------------------------------ */
  /** Дуги по этажам: непересекающиеся — на одном. */
  function lanes(arcs) {
    const rows = [];
    arcs.slice().sort((a, b) => (a.j - a.i) - (b.j - b.i) || a.i - b.i).forEach((a) => {
      let r = 0;
      while ((rows[r] || []).some((b) => !(a.j <= b.i || b.j <= a.i))) r++;
      (rows[r] = rows[r] || []).push(a);
    });
    return rows;
  }
  function uniMain(p, key, cx) {
    const T = TK.dataOf(p).tok;
    const X = cx.X;
    const L = T.lat.L;
    const vm = /^v(\d+)$/.exec(String(key));
    const cur = vm ? +vm[1] : null;
    const gr = MC.tokQ.graph(p).at;
    const W = Math.max(300, Math.min(760, cx.width || 640));
    const pad = 26;
    const step = (W - 2 * pad) / L;
    const rows = lanes(T.lat.arcs);
    const rh = 40;
    const y0 = rows.length * rh + 58;
    const em = ['f', 'g', 'c', 'n'].includes(key);
    const Hh = y0 + (em ? 74 : 54);
    const svg = SV('svg', { viewBox: '0 0 ' + W + ' ' + Hh, width: W, height: Hh, class: 'tk-lat', role: 'img', 'aria-label': X.lattice });
    const x = (i) => pad + i * step;
    const pathOn = cx.ok('b');
    const inPath = (a) => pathOn && T.V.path.some((q) => q.i === a.i && q.j === a.j);
    const pickQ = (name) => (cx.onPick && gr.has(name) ? { 'data-q': name, class: 'tk-sq', tabindex: '0', role: 'button', 'aria-label': MC.tokQ.kindOf(name, cx.lang, p) } : { class: '' });
    T.lat.chars.forEach((c, i) => svg.append(SV('text', { class: 'tk-lc', x: x(i) + step / 2, y: y0 + 5, 'text-anchor': 'middle' }, show(c))));
    svg.append(SV('line', { class: 'tk-axis', x1: x(0), x2: x(L), y1: y0 + 12, y2: y0 + 12 }));
    const lines = SV('g');
    svg.append(lines);
    rows.forEach((r, ri) => r.forEach((a) => {
      const yb = y0 - 46 - ri * rh;
      const past = cur != null && a.j <= cur;
      const into = cur != null && a.j === cur;
      const best = past && cx.ok('v' + a.j) && T.V.back[a.j] && T.V.back[a.j].i === a.i;
      const cls = 'tk-arc' + (inPath(a) ? ' path' : best ? ' best' : into ? ' into' : '');
      const zOk = cx.ok('z');
      const g = SV('g', { class: cls });
      const x1 = x(a.i) + 4;
      const x2 = x(a.j) - 4;
      const line = SV('g', { class: cls });
      line.append(SV('path', { d: 'M' + x1 + ' ' + (y0 + 8) + 'V' + yb + 'H' + x2 + 'V' + (y0 + 8) }));
      lines.append(line); // линии — под всеми подписями
      const lbl = show(a.t);
      const tw = lbl.length * 9 + 14;
      g.append(SV('rect', { x: (x1 + x2) / 2 - tw / 2, y: yb - 12, width: tw, height: 20, rx: 4 }), SV('text', { class: 'tk-nt', x: (x1 + x2) / 2, y: yb + 3 }, lbl));
      const nm = key === 'c' ? 'e' + (a.k + 1) : 'q' + (a.k + 1);
      const sub = key === 'c' ? (cx.ok('c') ? 'c̄ ' + nf(T.FB.e[a.k], cx.lang, 2) : '?') : zOk ? nf(T.lp[a.k], cx.lang, 2) : '?';
      const q = SV('g', pickQ(nm));
      q.append(SV('text', { class: 'tk-lp', x: (x1 + x2) / 2, y: yb + 20, 'text-anchor': 'middle' }, sub));
      g.append(q);
      svg.append(g);
    }));
    for (let i = 0; i <= L; i++) {
      svg.append(SV('circle', { class: 'tk-st' + (cur === i ? ' cur' : ''), cx: x(i), cy: y0 + 12, r: 4.5 }));
      const line = (txt, dy, nm) => { const g = SV('g', pickQ(nm)); g.append(SV('text', { class: 'tk-lb', x: Math.min(W - 22, Math.max(22, x(i))), y: y0 + dy, 'text-anchor': 'middle' }, txt)); svg.append(g); };
      if (em) {
        const oa = i === 0 || cx.ok('f');
        const ob = i === L || cx.ok('g');
        line('α ' + (oa ? nf(T.FB.al[i], cx.lang, 3) : '?'), 32, 'a' + i);
        if (key !== 'f') line('β ' + (ob ? nf(T.FB.be[i], cx.lang, 3) : '?'), 50, 'h' + i);
      } else {
        const show1 = i === 0 || cur == null || i <= cur;
        if (show1 && key !== 'z') line('b ' + (i === 0 ? '0' : cx.ok('v' + i) ? nf(T.V.best[i], cx.lang, 2) : '?'), 34, 'b' + i);
      }
    }
    const foot = key === 'b' ? box('tk-foot', head(X.path), val(cx, 'S', cx.ok('b') ? T.V.path.map((a) => chip(a.t, 'new')) : QM(), 'tk-seg'),
      H('div', { class: 'tk-stats' }, stat('P(S)', num(cx, 'P', gr.get('P') && gr.get('P').value, cx.ok('b'))))) : null;
    svg.addEventListener('click', (ev) => { const q = ev.target.closest('[data-q]'); if (q && cx.onPick) cx.onPick(q.getAttribute('data-q'), q); });
    svg.addEventListener('keydown', (ev) => { const q = ev.target.closest && ev.target.closest('[data-q]'); if (q && cx.onPick && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); cx.onPick(q.getAttribute('data-q'), q); } });
    return box('tk-uni', H('div', { class: 'tk-scroll' }, svg), foot, key === 'n' || key === 'z' || key === 'c' ? probTable(p, key, cx) : null);
  }
  function probTable(p, key, cx) {
    const T = TK.dataOf(p).tok;
    const X = cx.X;
    const pct = (v, m) => H('span', { class: 'tk-bar' }, H('i', { style: '--w:' + (100 * v / m).toFixed(1) + '%' }));
    const mx = Math.max(...T.p, ...(T.em ? T.FB.e.map((e) => e / T.FB.e.reduce((a, b) => a + b, 0)) : [0]));
    const E1 = T.em ? T.FB.e.reduce((a, b) => a + b, 0) : 1;
    const th = [X.tok, X.cnt, X.prob, '', X.lp].concat(T.em && key !== 'z' ? [X.exp].concat(key === 'n' ? [X.np, ''] : []) : []);
    return H('div', { class: 'tk-scroll' }, H('table', { class: 'tk-tab' }, H('thead', {}, H('tr', {}, th.map((h) => H('th', {}, h)))),
      H('tbody', {}, T.toks.map((q, k) => H('tr', {}, [chip(q.t, multi(q.t) ? 'old' : ''), num(cx, 'n' + (k + 1), q.n, true), num(cx, 'p' + (k + 1), T.p[k], cx.ok('z')), cx.ok('z') ? pct(T.p[k], mx) : '', num(cx, 'q' + (k + 1), T.lp[k], cx.ok('z'))]
        .concat(T.em && key !== 'z' ? [num(cx, 'e' + (k + 1), T.FB.e[k], cx.ok('c'))].concat(key === 'n' ? [num(cx, 'y' + (k + 1), T.FB.e[k] / E1, cx.ok('n')), cx.ok('n') ? pct(T.FB.e[k] / E1, mx) : ''] : []) : []).map((c) => H('td', {}, c)))))));
  }
  function uniTable(p, key, cx) {
    const T = TK.dataOf(p).tok;
    const X = cx.X;
    if (['z', 'f', 'g', 'c', 'n'].includes(key)) return box('tk-uni', probTable(p, key, cx));
    const vm = /^v(\d+)$/.exec(String(key));
    const cur = vm ? +vm[1] : T.lat.L;
    const rows = [];
    T.names.forEach((nm, j) => {
      if (!nm || j > cur) return;
      const ok = cx.ok('v' + j);
      nm.cand.forEach((c, i) => {
        const best = ok && T.V.back[j] && T.V.back[j].i === c.a.i;
        rows.push(H('tr', { class: best ? 'hot' : '' }, i ? null : H('td', { rowspan: String(nm.cand.length) }, String(j)), H('td', {}, chip(c.a.t, best ? 'new' : multi(c.a.t) ? 'old' : '')), H('td', {}, String(c.a.i)), H('td', {}, num(cx, c.name, c.v, ok)), i ? null : H('td', { rowspan: String(nm.cand.length) }, num(cx, nm.best, T.V.best[j], ok))));
      });
    });
    return box('tk-uni', H('div', { class: 'tk-scroll' }, H('table', { class: 'tk-tab' }, H('thead', {}, H('tr', {}, [X.place, X.last, X.viaT, X.val, X.bestc].map((h) => H('th', {}, h)))), H('tbody', {}, rows))));
  }

  /* ------------------------------------ UTF-8: биты ------------------------------------ */
  const PRE = [0, 1, 3, 4, 5]; // бит приставки у первого байта при 1–4 байтах
  const bits = (v) => v.toString(2).padStart(8, '0').split('');
  function u8Main(p, key, cx) {
    const T = TK.dataOf(p).tok;
    const X = cx.X;
    const cm = /^c(\d+)$/.exec(String(key));
    const upto = cm ? +cm[1] - 1 : T.chars.length - 1;
    const list = T.chars.map((c, i) => {
      if (i > upto) return null;
      const ok = cx.ok('c' + (i + 1));
      const g = MC.tokQ.graph(p).at;
      const n = i + 1;
      const bytes = (ok ? c.u.bytes : [null]).map((b, l) => H('div', { class: 'tk-byte' },
        H('span', { class: 'tk-bits' }, (b == null ? Array(8).fill('?') : bits(b)).map((x, k) => H('i', { class: b == null ? 'q' : k < (l ? 2 : PRE[c.u.n]) ? 'pre' : 'dat' }, x))),
        H('span', { class: 'tk-bv' }, num(cx, g.has('B' + n + '_' + (l + 1)) ? 'B' + n + '_' + (l + 1) : null, b, b != null), H('b', {}, b == null ? '?' : c.u.hex.split(' ')[l]))));
      return H('li', { class: cm && i === upto ? 'cur' : '' }, H('span', { class: 'tk-glyph', translate: 'no' }, c.c), H('span', { class: 'tk-cp' }, 'U+' + c.U.toString(16).toUpperCase().padStart(4, '0'), num(cx, 'U' + n, c.U, true), H('span', {}, H('span', { class: 'tk-fine' }, X.bytes + ' '), num(cx, 'm' + n, c.u.n, ok))), H('div', { class: 'tk-bytes' }, bytes));
    });
    const g = MC.tokQ.graph(p).at;
    return box('tk-u8', H('ol', { class: 'tk-chars' }, list),
      H('p', { class: 'tk-legend' }, H('i', { class: 'pre' }), X.prefix, H('i', { class: 'dat' }), X.data),
      key === 'e' ? H('div', { class: 'tk-stats' }, stat(X.total, num(cx, 'T', g.get('T').value, cx.ok('e'))), stat(X.bytes + ' ' + X.per, num(cx, 'd', g.get('d') && g.get('d').value, cx.ok('e')))) : null);
  }

  /* ------------------------------------ сборка ------------------------------------ */
  const DRAW = {
    bpe: { main: trainMain, tree: treeView, curve: curveView }, wptrain: { main: trainMain, tree: treeView, curve: curveView },
    bpeenc: { main: encMain, tree: treeView }, wpenc: { main: wpMain }, unigram: { main: uniMain, table: uniTable }, utf8: { main: u8Main },
  };
  function netSvg(p, t, key, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const ks = keysOf(p);
    const k = ks.includes(key) ? key : ks[0];
    const cx = { p, lang, X: TX(lang), ok: seen(p, k, o.known), onPick: o.onPick || null, width: o.width };
    const el = DRAW[p.kind][viewOf(p, o.view)](p, k, cx);
    el.classList.add('tk-pic');
    el.setAttribute('data-step', k);
    return el;
  }

  function mount(host, p, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const el = H('div', { class: 'nn-fig tk-fig' });
    host.replaceChildren(el);
    const fig = MC.fig.shell(el, { kicker: X.kicker, title: X.title });
    const pref = MC.storage.get('tokenizer-view', {}) || {};
    let view = viewOf(p, pref.view);
    const plan = new Map(G().plan(p, 'guided', lang).map((s) => [s.key, s]));
    const keys = keysOf(p);
    let key = keys[0];
    let timer = null;
    const known = knownFn(p);
    const sym = () => ({ p, t: 0, lang, K: G().KIT, isOpen: known, reveal: o.reveal ? (ks) => { o.reveal(ks); draw(); } : null, stepTitle: (k) => (plan.get(k) || {}).title || k, ask: o.ask });
    const seg = H('div', { class: 'tr-seg nn-phase', role: 'radiogroup', 'aria-label': X.view, hidden: VIEWS[p.kind].length < 2 }, VIEWS[p.kind].map((v) => {
      const b = H('button', { type: 'button', role: 'radio', 'data-v': v }, X.views[v]);
      b.addEventListener('click', () => { view = v; MC.storage.set('tokenizer-view', { view }); draw(); });
      return b;
    }));
    const btn = (icon, title, on) => {
      const b = MC.ui.button('', { small: true, icon, title });
      b.setAttribute('aria-label', title);
      b.addEventListener('click', on);
      return b;
    };
    const go = (d) => { key = keys[Math.max(0, Math.min(keys.length - 1, keys.indexOf(key) + d))]; draw(); };
    const last = () => key === keys[keys.length - 1];
    const face = (icon, title) => { playB.replaceChildren(MC.ui.icon(icon)); playB.setAttribute('aria-label', title); playB.title = title; };
    function stop() { if (timer) root.clearInterval(timer); timer = null; face('play', X.start); }
    const prevB = btn('back', X.prev, () => { stop(); go(-1); });
    const nextB = btn('arrow', X.next, () => { stop(); go(1); });
    const playB = btn('play', X.start, () => {
      if (timer) return stop();
      if (last()) { key = keys[0]; draw(); } else go(1);
      if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
      timer = root.setInterval(() => { if (!el.isConnected || last()) stop(); else go(1); }, 1900);
      face('pause', X.pause);
      return undefined;
    });
    const name = H('span', { class: 'cn-win-h', 'aria-live': 'polite' });
    const wrap = H('div', { class: 'nn-net-wrap tk-wrap' });
    fig.plot.append(wrap);
    fig.controls.append(H('div', { class: 'nn-fig-ctl' }, seg), H('div', { class: 'cn-win', role: 'toolbar', 'aria-label': X.step }, prevB, playB, nextB, name));
    fig.note.replaceChildren(MC.fig.rich(X.hint));
    let w0 = 0;
    function draw() {
      seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === view)));
      const ae = root.document.activeElement;
      const f = ae && wrap.contains(ae) ? ae.getAttribute('data-q') : null;
      w0 = wrap.clientWidth;
      wrap.replaceChildren(netSvg(p, 0, key, { lang, known, view, width: (w0 || 620) - 2, onPick: (nm, at0) => MC.nnSym.open(nm, sym(), at0) }));
      if (f) { const q = wrap.querySelector('[data-q="' + f + '"]'); if (q) q.focus({ preventScroll: true }); }
      name.textContent = keys.indexOf(key) + 1 + ' / ' + keys.length + ' · ' + ((plan.get(key) || {}).title || '');
      prevB.disabled = key === keys[0];
      nextB.disabled = last();
    }
    const ro = root.ResizeObserver ? new root.ResizeObserver(() => { if (Math.abs(wrap.clientWidth - w0) > 24) draw(); }) : null;
    if (ro) ro.observe(wrap);
    draw();
    return {
      update(k) { if (k && keys.includes(k)) key = k; else if (k == null && G().progress) { const st = G().stOf(p); if (keys.every((q) => st.ok[q])) key = keys[keys.length - 1]; } draw(); },
      select() { draw(); },
      destroy() { stop(); if (ro) ro.disconnect(); },
    };
  }

  MC.tokViews = { mount, netSvg, knownFn, keysOf, stageAt, treeOf, historyOf, lanes, chip, val, show, nf, multi, VIEWS, TXT, bits, PRE };
})(typeof window !== 'undefined' ? window : globalThis);
