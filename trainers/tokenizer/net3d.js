/* =====================================================================================
 * Тренажёр «Токенизатор»: 3D-модель алгоритма (MC.tok3D) — SVG-сцена на камере MC.cam3d.
 *
 *   scene(p, key, ok, lang) → {boxes: [{id, g, x, y, z, w, h, d, cls, label, q, tip}], groups: [{id, name}], labels: [{text, at, g, end}], floor}
 *     — чистая функция (тест проверяет: бруски не пересекаются, все в кадре). x — вправо, y — вверх, z — к зрителю;
 *     x, y, z — середина бруска. q — имя величины (MC.tokQ), карточка которой открывается из панели.
 * Что показано:
 *   обучение         — каждое слово — ряд брусков-токенов, ширина — буквы, высота — частота слова; позади — полка словаря:
 *                      высота бруска — сколько раз токен стоит в тексте. Слияние сращивает два бруска в один;
 *   кодирование BPE  — лестница: ряд за рядом слово после каждого правила;
 *   WordPiece        — на каждом месте стопка кусков, которые примеряли: сверху длинные, синий — нашёлся;
 *   Unigram          — токены над буквами слова, высота — цена −ln p (после шага EM — ожидаемое число), путь — синий;
 *   UTF-8            — биты: высокий кубик — 1, плоский — 0; оранжевые — приставки, синие — номер символа.
 * Числа и разбиения нерешённых шагов не показываются. «Шаги» — общий проигрыватель MC.anim.timeline.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const C3 = MC.cam3d;
  const TK = MC.tok;
  const E = MC.tokEngine;
  const ix = MC.tokTexts.ix;
  const H = (...a) => MC.h(...a);
  const FOV = 0.42;
  const PITCH = 2; // шаг рядов по глубине: дальний ряд виден за ближним
  const VIEW = { d3: { yaw: -0.46, pitch: 0.58 }, front: { yaw: 0, pitch: 0.12 }, top: { yaw: 0, pitch: 1.25 } };
  const GAP = 0.12;
  const TXT = [
    {
      title: '3D-модель', sub: 'слова, токены и словарь брусками', steps: 'Шаги', open: 'Весь рисунок', view: 'Ракурс', views: { d3: '3D', front: 'Спереди', top: 'Сверху' }, plus: 'Приблизить', minus: 'Отдалить', home: 'Вписать всё',
      keys: 'Тянуть — вращать, Shift + тянуть — сдвигать, Ctrl + колесо или щипок — приближать; ← → ↑ ↓ — поворот, + − — масштаб, 0 — вписать, Esc — назад.', drag: 'Щёлкните модель, чтобы приближать колесом', card: 'Карточка величины',
      vocab: 'Словарь', place: (i, n) => 'буква ' + i + ' из ' + n, freq: 'частота', len: 'букв', rule: 'правило', start: 'начало', piece: (n) => 'кусок ' + n, miss: 'нет в словаре', hit: 'есть в словаре', char: 'символ', byte: 'байт', bit: 'бит', pre: 'приставка', dat: 'номер символа', price: 'цена −ln p', exp: 'ожидаемое число', onPath: 'на лучшем пути', word: 'Слово', row: 'Ряд', wait: 'Число нерешённого шага: высота условная.', where: 'Где стоит этот токен', times: 'мест',
      about: {
        bpe: 'Ряд брусков — слово, ширина бруска — буквы токена, высота — частота слова. Полка позади — словарь: чем выше брусок, тем чаще токен в тексте. Слияние сращивает два бруска, и на полке появляется новый.',
        bpeenc: 'Каждый следующий ряд — слово после очередного правила. Синий брусок только что склеен. Чем меньше брусков в последнем ряду, тем короче запись.',
        wpenc: 'Ряд — место в слове. Стопка — куски, которые примеряли к этому месту: сверху самый длинный. Серые в словаре не нашлись, синий нашёлся и сдвигает место вправо.',
        unigram: 'Брусок лежит над буквами, которые закрывает. Высота — цена токена −ln p: лучшее разбиение закрывает слово целиком при наименьшей сумме высот. На шагах EM высота — ожидаемое число токена.',
        utf8: 'Байт — восемь кубиков: высокий — единица, плоский — ноль. Оранжевые занимает приставка, в синих лежит номер символа.',
      },
    },
    {
      title: '3D model', sub: 'words, tokens and the vocabulary as blocks', steps: 'Steps', open: 'The whole figure', view: 'Angle', views: { d3: '3D', front: 'Front', top: 'Top' }, plus: 'Zoom in', minus: 'Zoom out', home: 'Fit everything',
      keys: 'Drag to rotate, Shift + drag to move, Ctrl + wheel or pinch to zoom; ← → ↑ ↓ rotate, + − zoom, 0 fits, Esc goes back.', drag: 'Click the model to zoom with the wheel', card: 'Card of the quantity',
      vocab: 'Vocabulary', place: (i, n) => 'letter ' + i + ' of ' + n, freq: 'count', len: 'letters', rule: 'rule', start: 'start', piece: (n) => 'piece ' + n, miss: 'not in the vocabulary', hit: 'in the vocabulary', char: 'character', byte: 'byte', bit: 'bit', pre: 'prefix', dat: 'character number', price: 'price −ln p', exp: 'expected count', onPath: 'on the best path', word: 'Word', row: 'Row', wait: 'A number of an unsolved step: the height is nominal.', where: 'Where this token stands', times: 'places',
      about: {
        bpe: 'A row of blocks is a word, the width of a block is the letters of the token, the height is the word frequency. The shelf behind is the vocabulary: the higher the block, the more often the token occurs in the text. A merge fuses two blocks, and a new one appears on the shelf.',
        bpeenc: 'Every next row is the word after one more rule. The blue block has just been joined. The fewer blocks in the last row, the shorter the record.',
        wpenc: 'A row is a place in the word. The stack holds the pieces tried at this place, the longest on top. Grey ones are not in the vocabulary, the blue one is and moves the place to the right.',
        unigram: 'A block lies over the letters it covers. The height is the token price −ln p: the best segmentation covers the whole word with the smallest sum of heights. At the EM steps the height is the expected count of the token.',
        utf8: 'A byte is eight cubes: a tall one is one, a flat one is zero. The orange ones are taken by the prefix, the blue ones hold the character number.',
      },
    },
    {
      title: '3D model', sub: 'so‘zlar, tokenlar va lug‘at g‘ishtchalar bilan', steps: 'Qadamlar', open: 'Butun rasm', view: 'Rakurs', views: { d3: '3D', front: 'Oldidan', top: 'Yuqoridan' }, plus: 'Yaqinlashtirish', minus: 'Uzoqlashtirish', home: 'Hammasini sig‘dirish',
      keys: 'Tortish — aylantirish, Shift + tortish — surish, Ctrl + g‘ildirak yoki chimchilash — yaqinlashtirish; ← → ↑ ↓ — burish, + − — masshtab, 0 — sig‘dirish, Esc — orqaga.', drag: 'G‘ildirak bilan yaqinlashtirish uchun modelni bosing', card: 'Kattalik kartochkasi',
      vocab: 'Lug‘at', place: (i, n) => n + ' tadan ' + i + '-harf', freq: 'chastota', len: 'harflar', rule: 'qoida', start: 'boshi', piece: (n) => n + '-bo‘lak', miss: 'lug‘atda yo‘q', hit: 'lug‘atda bor', char: 'belgi', byte: 'bayt', bit: 'bit', pre: 'old qo‘shimcha', dat: 'belgi raqami', price: 'narx −ln p', exp: 'kutilgan son', onPath: 'eng yaxshi yo‘lda', word: 'So‘z', row: 'Qator', wait: 'Yechilmagan qadam soni: balandlik shartli.', where: 'Bu token qayerda turadi', times: 'joy',
      about: {
        bpe: 'G‘ishtchalar qatori — so‘z, g‘ishtcha kengligi — token harflari, balandligi — so‘z chastotasi. Orqadagi tokcha — lug‘at: g‘ishtcha qancha baland bo‘lsa, token matnda shuncha ko‘p. Birlashtirish ikki g‘ishtchani qo‘shib yuboradi va tokchada yangisi paydo bo‘ladi.',
        bpeenc: 'Har keyingi qator — navbatdagi qoidadan keyingi so‘z. Ko‘k g‘ishtcha hozirgina yopishtirildi. Oxirgi qatorda g‘ishtcha qancha kam bo‘lsa, yozuv shuncha qisqa.',
        wpenc: 'Qator — so‘zdagi joy. Taxlam — shu joyga sinab ko‘rilgan bo‘laklar: eng uzuni yuqorida. Kulranglari lug‘atda topilmadi, ko‘gi topildi va joyni o‘ngga suradi.',
        unigram: 'G‘ishtcha o‘zi yopadigan harflar ustida yotadi. Balandligi — token narxi −ln p: eng yaxshi bo‘linish so‘zni balandliklar yig‘indisi eng kichik bo‘lgan holda to‘liq yopadi. EM qadamlarida balandlik — tokenning kutilgan soni.',
        utf8: 'Bayt — sakkizta kubcha: balandi — bir, yassisi — nol. To‘q sariqlarini old qo‘shimcha egallaydi, ko‘klarida belgi raqami yotadi.',
      },
    },
  ];
  TXT.forEach((t) => { t.about.wptrain = t.about.bpe; });
  const TX = (lang) => TXT[ix(lang)];
  const width = (t) => Math.max(1, E.chars(E.bare(t)).length);

  /* ------------------------------------ сцены ------------------------------------ */
  /** Ряд токенов: бруски по порядку букв. fix(t, i) → {cls, h, q}. */
  function rowOf(seg, z, g, fix, x0 = 0) {
    let x = x0;
    return seg.map((t, i) => {
      const w = width(t);
      const o = fix(t, i);
      const b = Object.assign({ id: g + '.' + i, g, x: x + w / 2, y: o.h / 2, z, w: w - GAP, h: o.h, d: 0.8, label: t, tok: t }, o);
      b.y = o.h / 2 + (o.y0 || 0);
      x += w;
      return b;
    });
  }
  const COLS = 9; // букв в ряду полки словаря на узком экране
  const SCENE = {
    bpe(p, key, ok, X, cols) {
      const T = TK.dataOf(p).tok;
      const { t, after } = MC.tokViews.stageAt(p, key);
      const did = after && (t === 0 || ok('m' + t));
      let n = 0; // последнее решённое слияние: дальше показывать нельзя
      while (n < (did ? t : t - 1) && ok('m' + (n + 1))) n++;
      const s = T.stages[n];
      const max = Math.max(...T.words.map((w) => w.n));
      const hot = t && ok('m' + t) && n >= t - 1 ? T.stages[t - 1].best : null;
      const boxes = [];
      const groups = [];
      const labels = [];
      T.words.forEach((w, j) => {
        const g = 'w' + j;
        const z = -j * PITCH;
        groups.push({ id: g, name: w.w });
        boxes.push(...rowOf(s.segs[j], z, g, (x, i) => {
          const seg = s.segs[j];
          const pair = hot && !did && ((seg[i] === hot.a && seg[i + 1] === hot.b) || (i && seg[i - 1] === hot.a && seg[i] === hot.b));
          return { h: 0.35 + 1.5 * w.n / max, cls: did && hot && x === hot.token ? 'new' : pair ? 'pair' : width(x) > 1 ? 'old' : 'base', q: 'c' + (j + 1), tip: x + ' · ' + w.w + ' × ' + w.n, info: [[X.word, w.w], [X.freq, w.n], [X.len, width(x)]] };
        }));
        labels.push({ text: w.w + ' ×' + w.n, at: [-0.5, 0.3, z], g, end: true });
      });
      const zs = -T.words.length * PITCH - 1.4;
      const sy = new Map(s.syms.map((q) => [q.t, q.n]));
      const mx = Math.max(...s.syms.map((q) => q.n));
      groups.push({ id: 'v', name: X.vocab });
      const okS = ok('s');
      let x = 0;
      let zv = zs; // на узком экране полка — в несколько рядов: иначе она вытягивает рисунок, и слова мелкие
      (okS ? s.vocab : []).forEach((tk, i) => {
        const c = sy.get(tk) || 0;
        const w = Math.max(1, width(tk) * 0.72);
        if (cols && x + w > cols + 1e-9) { x = 0; zv -= 2.4; }
        boxes.push({ id: 'v.' + i, g: 'v', x: x + w / 2, z: zv, w: w - GAP, d: 0.8, h: 0.12 + 2.6 * c / mx, y: (0.12 + 2.6 * c / mx) / 2, cls: did && hot && tk === hot.token ? 'new' : width(tk) > 1 ? 'old' : 'base', label: tk, tok: tk, q: null, tip: tk + ' · ' + c, info: [[X.vocab, i], [X.freq, c]] });
        x += w;
      });
      labels.push({ text: X.vocab, at: [-0.5, 0.3, zs], g: 'v', end: true });
      return { boxes, groups, labels };
    },
    bpeenc(p, key, ok, X, cols) {
      const T = TK.dataOf(p).tok;
      const m = /^e(\d+)_(\d+)$/.exec(key);
      const cj = m ? +m[1] - 1 : T.words.length - 1;
      const ci = m ? +m[2] - 1 : 99;
      const boxes = [];
      const groups = [];
      const labels = [];
      let x0 = 0;
      let z0 = 0; // на узком экране второе слово — перед первым, а не рядом
      T.words.forEach((w, j) => {
        if (j > cj) return;
        const r = T.runs[j];
        const g = 'w' + j;
        groups.push({ id: g, name: w });
        const rows = [{ seg: r.start, r: null }].concat(r.steps.filter((s, i) => (j < cj || i <= ci) && ok('e' + (j + 1) + '_' + (i + 1))).map((s) => ({ seg: s.to, r: s.r, hit: T.merges[s.r].join('') })));
        rows.forEach((q, k) => {
          const z = z0 + k * PITCH;
          const y0 = 0;
          const list = rowOf(q.seg, z, g + '.' + k, (t) => ({ h: 0.45 + 0.14 * (width(t) - 1), y0, cls: k && t === q.hit ? 'new' : width(t) > 1 ? 'old' : 'base', q: k ? T.names[j][k - 1][1] : null, tip: t, info: [[X.word, w], [X.row, k ? X.rule + ' ' + q.r : X.start], [X.len, width(t)]] }), x0);
          list.forEach((b) => { b.g = g; });
          boxes.push(...list);
          if (!j || cols) labels.push({ text: k ? X.rule + ' ' + q.r : X.start, at: [x0 - 0.5, 0.3, z], g, end: true });
          else labels.push({ text: k ? '№' + q.r : '', at: [x0 - 0.35, 0.3, z], g, end: true });
        });
        if (cols) z0 += (r.steps.length + 1) * PITCH + 1;
        else x0 += r.start.length + 2.2;
      });
      return { boxes, groups, labels };
    },
    wpenc(p, key, ok, X, cols) {
      const T = TK.dataOf(p).tok;
      const m = /^w(\d+)_(\d+)$/.exec(key);
      const cj = m ? +m[1] - 1 : T.words.length - 1;
      const ci = m ? +m[2] - 1 : 99;
      const boxes = [];
      const groups = [];
      const labels = [];
      let x0 = 0;
      T.words.forEach((w, j) => {
        if (j > cj) return;
        const g = 'w' + j;
        const L = E.chars(w);
        const z0 = cols && j ? T.runs[j].steps.length * PITCH + 1.8 : 0; // на узком экране второе слово — перед первым
        groups.push({ id: g, name: w });
        L.forEach((c, i) => boxes.push({ id: g + '.l' + i, g, x: x0 + i + 0.5, y: 0.2, z: z0, w: 1 - GAP, h: 0.4, d: 0.8, cls: 'base', label: c, tok: c, q: 'w' + (j + 1), tip: c, info: [[X.word, w], ['', X.place(i + 1, L.length)]] }));
        T.runs[j].steps.forEach((s, i) => {
          if ((j === cj && i > ci) || !ok('w' + (j + 1) + '_' + (i + 1))) return;
          const z = z0 - (i + 1) * PITCH;
          const tried = E.looked(s);
          const N = tried.length;
          tried.forEach((q, k) => boxes.push({ id: g + '.' + i + '.' + k, g, x: x0 + s.i + q.l / 2, y: (N - 1 - k) * 0.52 + 0.22, z, w: q.l - GAP, h: 0.44, d: 0.8, cls: q.ok && q.l === s.l ? 'new' : 'miss', label: q.t, tok: q.t, q: T.names[j][i][1], tip: q.t + ' · ' + (q.ok ? X.hit : X.miss), info: [[X.word, w], ['', X.piece(i + 1)], ['', q.ok ? X.hit : X.miss]] }));
          labels.push({ text: j && !cols ? String(i + 1) : X.piece(i + 1), at: [x0 - 0.4, 0.3, z], g, end: true });
        });
        if (!cols) x0 += L.length + 1.8;
      });
      return { boxes, groups, labels };
    },
    unigram(p, key, ok, X) {
      const T = TK.dataOf(p).tok;
      const L = T.lat.L;
      const boxes = [];
      const groups = [{ id: 'l', name: X.word }];
      const labels = [];
      const isE = ['c', 'n'].includes(key) && ok('c');
      const zOk = ok('z');
      const mx = isE ? Math.max(...T.FB.e) : Math.max(...T.lp.map((v) => -v));
      T.lat.chars.forEach((c, i) => boxes.push({ id: 'l.' + i, g: 'l', x: i + 0.5, y: 0.15, z: 0, w: 1 - GAP, h: 0.3, d: 0.8, cls: 'base', label: c, tok: c, q: null, tip: c, info: [['', X.place(i + 1, L)]] }));
      MC.tokViews.lanes(T.lat.arcs).forEach((row, r) => {
        const g = 'r' + r;
        const z = -(r + 1) * PITCH;
        groups.push({ id: g, name: X.row + ' ' + (r + 1) });
        row.forEach((a, k) => {
          const v = isE ? T.FB.e[a.k] : -T.lp[a.k];
          const vis = isE || zOk;
          const h = vis ? 0.15 + 1.5 * v / mx : 0.4;
          const on = ok('b') && T.V.path.some((q) => q.i === a.i && q.j === a.j);
          boxes.push({ id: g + '.' + k, g, x: (a.i + a.j) / 2, y: h / 2, z, w: a.j - a.i - GAP, h, d: 0.8, cls: on ? 'new' : vis ? (a.j - a.i > 1 ? 'old' : 'base') : 'unk', label: a.t, tok: a.t, q: (isE ? 'e' : 'q') + (a.k + 1), tip: a.t + (vis ? ' · ' + (isE ? X.exp : X.price) + ' ' + '%v' : ''), v: vis ? v : null, info: [['', isE ? X.exp : X.price, v, vis], on ? ['', X.onPath] : null].filter(Boolean) });
        });
      });
      return { boxes, groups, labels };
    },
    utf8(p, key, ok, X, cols) {
      const T = TK.dataOf(p).tok;
      const m = /^c(\d+)$/.exec(key);
      const upto = m ? +m[1] - 1 : 99;
      const boxes = [];
      const groups = [];
      const labels = [];
      let row = 0; // на узком экране байты символа стоят друг за другом, а не в одну линию
      T.chars.forEach((c, i) => {
        if (i > upto) return;
        const g = 'c' + i;
        const z = cols ? row : i * 1.7;
        groups.push({ id: g, name: c.c });
        labels.push({ text: c.c, at: [-0.7, 0.4, z], g, end: true, big: true });
        const vis = ok('c' + (i + 1));
        (vis ? c.u.bytes : [0]).forEach((b, l) => {
          const zb = cols ? row : z;
          const x0 = cols ? 0 : l * 9.2;
          if (cols) row += 1.7;
          const bits = MC.tokViews.bits(b);
          bits.forEach((q, k) => {
            const pre = k < (l ? 2 : MC.tokViews.PRE[c.u.n]);
            const h = vis ? (q === '1' ? 1 : 0.14) : 0.3;
            boxes.push({ id: g + '.' + l + '.' + k, g, x: x0 + k + 0.5, y: h / 2, z: zb, w: 1 - GAP, h, d: 1 - GAP, cls: !vis ? 'unk' : pre ? 'pre' : 'dat', label: vis ? q : '?', tok: null, q: vis ? 'B' + (i + 1) + '_' + (l + 1) : 'm' + (i + 1), tip: X.byte + ' ' + (l + 1) + ', ' + X.bit + ' ' + (7 - k), info: [[X.char, c.c], [X.byte, vis ? b : '?'], ['', !vis ? '?' : pre ? X.pre : X.dat]] });
          });
          if (vis) labels.push({ text: c.u.hex.split(' ')[l], at: cols ? [8.4, 0.2, zb] : [x0 + 4, 0, z + 0.75], g, mid: !cols });
        });
      });
      return { boxes, groups, labels };
    },
  };
  SCENE.wptrain = SCENE.bpe;
  function scene(p, key, ok, lang = 'ru', cols = 0) {
    const S = SCENE[p.kind](p, key, ok || (() => true), TX(lang), cols);
    const xs = S.boxes.flatMap((b) => [b.x - b.w / 2, b.x + b.w / 2]);
    const zs = S.boxes.flatMap((b) => [b.z - b.d / 2, b.z + b.d / 2]);
    S.floor = { x0: Math.min(...xs) - 0.4, x1: Math.max(...xs) + 0.4, z0: Math.min(...zs) - 0.4, z1: Math.max(...zs) + 0.4 };
    return S;
  }
  const cornersOf = (list) => list.flatMap((b) => [-1, 1].flatMap((i) => [-1, 1].flatMap((j) => [-1, 1].map((k) => [b.x + (i * b.w) / 2, b.y + (j * b.h) / 2, b.z + (k * b.d) / 2]))));

  /* ------------------------------------ блок карточки ------------------------------------ */
  function mount(p, o = {}) {
    if (!p || !SCENE[p.kind] || o.exam || !root.document || !C3) return null;
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = o.G || MC.tokenizerTrainer._pure;
    const V = MC.tokViews;
    const pref = Object.assign({ open: false, view: 'd3' }, MC.storage.get('tk-3d', {}) || {});
    if (!VIEW[pref.view]) pref.view = 'd3';
    const save = () => MC.storage.set('tk-3d', pref);
    const keys = V.keysOf(p);
    const plan = new Map(G.plan(p, 'guided', lang).map((s) => [s.key, s]));
    const known = V.knownFn(p);
    const okAt = (key) => (k) => { const i = keys.indexOf(k); return i >= 0 && i <= keys.indexOf(key) && known(k); };
    const st = { key: keys[0], g: null, sel: null };
    const reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const S = (...a) => MC.svg(...a);
    const el = H('details', { class: 'nn-sheet cn-3d tk-3d' });
    if (pref.open) el.open = true;
    const svg = S('svg', { class: 'c3-svg', tabindex: '0', role: 'group', 'aria-label': X.title + '. ' + X.keys });
    const tip = H('div', { class: 'c3-tip', hidden: '' });
    const hint = H('div', { class: 'c3-hint', hidden: '' }, X.drag);
    const chips = H('div', { class: 'c3-chips', role: 'group', 'aria-label': X.title });
    const ib = (icon, t, fn) => { const b = H('button', { type: 'button', class: 'icon-btn c3-ib', title: t, 'aria-label': t }, MC.ui.icon(icon)); b.addEventListener('click', fn); return b; };
    const zoom = H('div', { class: 'c3-zoom' }, ib('plus', X.plus, () => dolly(0.8)), ib('minus', X.minus, () => dolly(1.25)), ib('reset', X.home, () => focus(null)));
    const views = H('div', { class: 'c3-views', role: 'radiogroup', 'aria-label': X.view }, Object.entries(X.views).map(([k, t]) => {
      const b = H('button', { type: 'button', role: 'radio', 'data-v': k, 'aria-checked': String(pref.view === k) }, t);
      b.addEventListener('click', () => { pref.view = k; save(); views.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x.dataset.v === k))); fly(home()); });
      return b;
    }));
    const stage = H('div', { class: 'c3-stage' }, svg, zoom, views, tip, hint);
    const passBox = H('div', { class: 'c3-pass' });
    const panel = H('div', { class: 'c3-panel', 'aria-live': 'polite' });
    const box = H('div', { class: 'c3-box nn-sheet-in' }, H('p', { class: 'tk-fine' }, X.about[p.kind]), chips, stage, passBox, panel, H('p', { class: 'c3-keys' }, X.keys));
    el.append(H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, X.title), H('span', { class: 'tr-note-small' }, ' — ' + X.sub)), box);
    const fs = MC.anim && MC.anim.fullscreen ? MC.anim.fullscreen(box, { onchange: () => { size(); build(); fly(home(), true); } }) : null;
    if (fs) zoom.append(fs.button);
    let SC = null;
    let W = 720;
    let Hh = 480;
    let cam = null;
    let anim = null;
    let tl = null;
    const size = () => { W = stage.clientWidth || 720; Hh = stage.clientHeight || 480; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh); };
    const cols = () => (W < 560 ? COLS : 0);
    const build = () => { SC = scene(p, st.key, okAt(st.key), lang, cols()); if (st.sel && !SC.boxes.some((b) => b.id === st.sel)) st.sel = null; if (st.g && !SC.groups.some((g) => g.id === st.g)) st.g = null; };
    const full = () => scene(p, keys[keys.length - 1], known, lang, cols());
    function home() {
      const list = st.g ? SC.boxes.filter((b) => b.g === st.g) : SC.boxes.concat(full().boxes);
      const pts = cornersOf(list);
      // место под подписи рядов: буква подписи — около 0,3 единицы
      SC.labels.forEach((q) => { if (q.end && q.text && (!st.g || q.g === st.g)) pts.push([q.at[0] - 0.3 * E.chars(q.text).length * (q.big ? 2.2 : 1), q.at[1], q.at[2]]); else if (!q.mid && q.text && (!st.g || q.g === st.g)) pts.push([q.at[0] + 0.7, q.at[1], q.at[2]]); });
      return C3.fitCam(pts, VIEW[pref.view].yaw, VIEW[pref.view].pitch, W, Hh, FOV);
    }
    function fly(to, now) {
      if (anim) root.cancelAnimationFrame(anim);
      anim = null;
      if (now || reduce || !cam) { cam = to; paint(); return; }
      const from = Object.assign({}, cam);
      const t0 = root.performance.now();
      const tick = (t) => {
        const e0 = Math.max(0, Math.min(1, (t - t0) / 480));
        const e = 1 - (1 - e0) ** 3;
        Object.keys(to).forEach((k) => { cam[k] = k === 'dist' ? from.dist * (to.dist / from.dist) ** e : from[k] + (to[k] - from[k]) * e; });
        paint();
        anim = e0 < 1 && el.isConnected ? root.requestAnimationFrame(tick) : null;
      };
      anim = root.requestAnimationFrame(tick);
    }
    const dolly = (k) => { if (anim) root.cancelAnimationFrame(anim); cam.dist = Math.max(4, Math.min(400, cam.dist * k)); paint(); };
    const fx = (v) => v.toFixed(1);
    const FACES = [[[1, 0, 0], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], 'v'], [[-1, 0, 0], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], 'v'], [[0, 1, 0], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], 't'], [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], 'f'], [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], 'f']];
    function paint() {
      const P = C3.projector(cam, W, Hh);
      const eye = C3.eyeOf(cam);
      const out = [];
      const f = SC.floor;
      const FL = [[f.x0, 0, f.z0], [f.x1, 0, f.z0], [f.x1, 0, f.z1], [f.x0, 0, f.z1]].map(P);
      if (FL.every((q) => q.z > 0.4)) out.push(S('polygon', { class: 'tk3-floor', points: FL.map((q) => fx(q.x) + ',' + fx(q.y)).join(' ') }));
      const sel = SC.boxes.find((b) => b.id === st.sel);
      const dim = (b) => (st.g ? b.g !== st.g : false) || (sel && b.id !== sel.id && (!sel.tok || b.tok !== sel.tok));
      // ряды не пересекаются по z: сначала дальние ряды, в ряду — дальние по x, затем снизу вверх
      const order = SC.boxes.slice().sort((a, b) => (Math.abs(a.z - b.z) > 0.01 ? Math.abs(b.z - eye[2]) - Math.abs(a.z - eye[2]) : 0) || (Math.abs(a.y - a.h / 2 - b.y + b.h / 2) > 0.01 ? (eye[1] > 0 ? (a.y - a.h / 2) - (b.y - b.h / 2) : (b.y - b.h / 2) - (a.y - a.h / 2)) : 0) || Math.abs(b.x - eye[0]) - Math.abs(a.x - eye[0]));
      order.forEach((b) => {
        const g = S('g', { class: 'tk3-b ' + b.cls + (dim(b) ? ' dim' : '') + (b.id === st.sel ? ' sel' : ''), 'data-id': b.id });
        const at = (c) => P([b.x + (c[0] * b.w) / 2, b.y + (c[1] * b.h) / 2, b.z + (c[2] * b.d) / 2]);
        let bad = false;
        FACES.forEach(([n, cs, k]) => {
          const m = [b.x + (n[0] * b.w) / 2, b.y + (n[1] * b.h) / 2, b.z + (n[2] * b.d) / 2];
          if ((eye[0] - m[0]) * n[0] + (eye[1] - m[1]) * n[1] + (eye[2] - m[2]) * n[2] <= 0) return;
          const pts = cs.map(at);
          if (pts.some((q) => q.z < 0.4)) { bad = true; return; }
          g.append(S('polygon', { class: 'tk3-f ' + k, points: pts.map((q) => fx(q.x) + ',' + fx(q.y)).join(' ') }));
        });
        if (bad) return;
        const top = cam.pitch > 0.75 || b.h < 0.35; // подпись — на верхней грани
        const m = top ? P([b.x, b.y + b.h / 2, b.z]) : P([b.x, b.y + (b.h > 0.9 ? b.h / 2 - 0.42 : 0), b.z + b.d / 2]);
        const a = top ? P([b.x - b.w / 2, b.y + b.h / 2, b.z]) : P([b.x - b.w / 2, b.y, b.z + b.d / 2]);
        const c = top ? P([b.x + b.w / 2, b.y + b.h / 2, b.z]) : P([b.x + b.w / 2, b.y, b.z + b.d / 2]);
        const t = V.show(b.label);
        const fz = Math.min(18, m.s * (top ? 0.6 : Math.min(0.6, b.h * 0.95)), (Math.abs(c.x - a.x) / Math.max(1, t.length)) * 1.5);
        if (fz >= 5.5) g.append(S('text', { class: 'tk3-t', x: fx(m.x), y: fx(m.y), 'font-size': fx(fz) }, t));
        out.push(g);
      });
      SC.labels.forEach((q) => {
        if (!q.text || (st.g && q.g !== st.g)) return;
        const a = P(q.at);
        const fz = Math.min(q.big ? 26 : 14, a.s * (q.big ? 1.1 : 0.5));
        if (a.z < 0.4 || fz < 6) return;
        out.push(S('text', { class: 'tk3-l', x: fx(a.x), y: fx(a.y), 'font-size': fx(fz), style: 'text-anchor:' + (q.end ? 'end' : q.mid ? 'middle' : 'start') }, q.text));
      });
      svg.replaceChildren(...out);
    }
    const numS = (v) => (typeof v === 'number' ? V.nf(v, lang) : String(v));
    function drawPanel() {
      const b = SC.boxes.find((q) => q.id === st.sel);
      if (!b) { panel.replaceChildren(); panel.hidden = true; return; }
      panel.hidden = false;
      const same = b.tok ? SC.boxes.filter((q) => q.tok === b.tok && q.g !== 'v' && q.g !== 'l' && q.cls !== 'miss').length : 0;
      const kids = [H('h4', { translate: 'no' }, V.show(b.label)), H('ul', { class: 'tk3-i' }, b.info.map(([k, v, n, vis]) => H('li', {}, k ? H('span', {}, k + ': ') : null, numS(v), n != null ? ': ' + (vis ? numS(n) : '?') : null)))];
      if (same > 1) kids.push(H('p', { class: 'tk-fine' }, X.where + ': ' + same + ' ' + X.times));
      if (b.cls === 'unk') kids.push(H('p', { class: 'tk-fine' }, X.wait));
      if (b.q && MC.tokQ.graph(p).at.has(b.q)) {
        const c = MC.ui.button(X.card, { small: true, icon: 'plus' });
        c.addEventListener('click', () => MC.nnSym.open(b.q, { p, t: 0, lang, K: G.KIT, isOpen: known, reveal: o.reveal ? (ks) => { o.reveal(ks); draw(true); } : null, stepTitle: (k) => (plan.get(k) || {}).title || k, ask: o.ask }, c));
        kids.push(c);
      }
      panel.replaceChildren(...kids);
    }
    function drawChips() {
      chips.replaceChildren(...[{ id: null, name: X.open }].concat(SC.groups).map((g) => {
        const c = H('button', { type: 'button', class: 'c3-chip', 'aria-pressed': String(st.g === g.id) }, g.name);
        c.addEventListener('click', () => focus(st.g === g.id ? null : g.id));
        return c;
      }));
    }
    function draw(keep) {
      if (!el.open) return;
      size();
      build();
      drawChips();
      drawPanel();
      if (keep && cam) paint();
      else fly(home());
    }
    const focus = (g) => { st.g = g; st.sel = null; draw(); };
    function setupPass() {
      const stages = keys.map((k) => ({ key: k, label: (plan.get(k) || {}).title || k, dur: 1.5, detail: () => (known(k) ? MC.tokTexts.explain(p, { key: k }, lang, G.KIT) : G.stepIntro(p, plan.get(k), lang, 'guided')) }));
      tl = MC.anim.timeline({ host: passBox, keyHost: passBox, autoplay: false, stages, paint: (sx) => { const s = stages[sx.index]; if (!s || s.key === st.key || !el.open) return; st.key = s.key; draw(true); } });
      passBox.replaceChildren(tl.el);
    }
    /* ---- мышь, палец, клавиши ---- */
    const ptr = new Map();
    let moved = 0;
    let armed = false;
    let pressed = null;
    const hit = (e) => { const q = e.target && e.target.closest && e.target.closest('[data-id]'); return q ? q.getAttribute('data-id') : null; };
    const pan = (dx, dy) => { const { r, u } = C3.basis(cam); const k = (cam.dist * Math.tan(FOV / 2) * 2) / Hh; ['tx', 'ty', 'tz'].forEach((a, i) => { cam[a] += (-dx * r[i] + dy * u[i]) * k; }); };
    svg.addEventListener('contextmenu', (e) => e.preventDefault());
    svg.addEventListener('pointerdown', (e) => {
      armed = true;
      hint.hidden = true;
      if (!ptr.size) { moved = 0; pressed = hit(e); }
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (svg.setPointerCapture) svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener('pointermove', (e) => {
      const was = ptr.get(e.pointerId);
      if (!was) {
        const b = SC && SC.boxes.find((q) => q.id === hit(e));
        tip.hidden = !b;
        if (!b) return;
        const r = stage.getBoundingClientRect();
        tip.textContent = V.show(b.tip.replace('%v', b.v == null ? '?' : numS(b.v)));
        tip.style.left = Math.min(e.clientX - r.left + 12, W - 170) + 'px';
        tip.style.top = Math.max(4, e.clientY - r.top - 34) + 'px';
        return;
      }
      const dx = e.clientX - was.x;
      const dy = e.clientY - was.y;
      if (ptr.size === 2) {
        const q = [...ptr].find(([k]) => k !== e.pointerId)[1];
        const d0 = Math.hypot(was.x - q.x, was.y - q.y);
        const d1 = Math.hypot(e.clientX - q.x, e.clientY - q.y);
        if (d0 > 0 && d1 > 0) cam.dist = Math.max(4, Math.min(400, cam.dist * (d0 / d1)));
        pan(dx / 2, dy / 2);
        moved += 10;
      }
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptr.size === 1) {
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved < 5) return;
        if (anim) root.cancelAnimationFrame(anim);
        if (e.shiftKey || e.buttons === 2 || e.buttons === 4) pan(dx, dy);
        else { cam.yaw -= dx * 0.008; cam.pitch = Math.max(0.02, Math.min(1.4, cam.pitch + dy * 0.008)); }
      }
      tip.hidden = true;
      paint();
    });
    const release = (e) => {
      if (!ptr.delete(e.pointerId) || ptr.size) return;
      if (moved >= 5 || e.type !== 'pointerup') return;
      if (!pressed && st.g && !st.sel) { focus(null); return; }
      st.sel = pressed && pressed !== st.sel ? pressed : null;
      drawPanel();
      paint();
    };
    svg.addEventListener('pointerup', release);
    svg.addEventListener('pointercancel', release);
    svg.addEventListener('pointerleave', () => { tip.hidden = true; });
    stage.addEventListener('mouseleave', () => { armed = false; });
    svg.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && !e.metaKey && !armed) { hint.hidden = false; root.clearTimeout(hint._t); hint._t = root.setTimeout(() => { hint.hidden = true; }, 1400); return; }
      e.preventDefault();
      dolly(Math.exp(e.deltaY * 0.0014));
    }, { passive: false });
    svg.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || !cam) return;
      const rot = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
      if (rot) { cam.yaw += rot[0]; cam.pitch = Math.max(0.02, Math.min(1.4, cam.pitch + rot[1])); paint(); }
      else if (e.key === '+' || e.key === '=') dolly(0.85);
      else if (e.key === '-') dolly(1.18);
      else if (e.key === '0') focus(null);
      else if (e.key === 'Escape' && (st.sel || st.g)) { if (st.sel) { st.sel = null; drawPanel(); paint(); } else focus(null); }
      else return;
      e.preventDefault();
    });
    el.addEventListener('toggle', () => {
      pref.open = el.open;
      save();
      if (el.open) start();
      else if (tl) tl.pause();
    });
    let ro = null;
    let lw = 0;
    function start() { if (!tl) setupPass(); draw(); }
    if (root.ResizeObserver) {
      ro = new root.ResizeObserver(() => { const w = stage.clientWidth; if (!el.open || !SC || Math.abs(w - lw) < 4) return; lw = w; size(); build(); fly(home(), true); });
      ro.observe(stage);
    }
    if (el.open) root.setTimeout(() => { if (el.isConnected && !tl) start(); }, 0);
    return {
      el,
      update(key) { const k = key && keys.includes(key) ? key : null; if (k) { st.key = k; if (tl) tl.seek && tl.seek(tlAt(k)); } if (el.open) draw(true); },
      destroy() { if (tl) tl.pause(); if (ro) ro.disconnect(); if (anim) root.cancelAnimationFrame(anim); },
    };
    function tlAt(k) { return (keys.indexOf(k) + 0.02) * 1.5; }
  }
  MC.tok3D = { scene, cornersOf, mount, VIEW, FOV, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
