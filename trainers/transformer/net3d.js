/* =====================================================================================
 * Тренажёр «Трансформер» — 3D-модель блока (MC.transformer3D).
 *
 * Сцена SVG с перспективой (камера — MC.cam3d): каждая матрица — пластина, строка — позиция, столбец — номер числа. Этажи
 * сверху вниз: вход, головы внимания (каждая на своём этаже и глубже предыдущей), остальной блок, ответ, полка параметров.
 * Число выступает из пластины столбиком: высота — его величина (у весов внимания — сама доля), поэтому карта внимания видна
 * рельефом. Слева от входа — дуги «кто на кого смотрит» толщиной в вес. Остаточные связи — дороги над этажом. Уже 560 px
 * этажи короче и их больше. Уровни: весь блок → этаж → величина (её путь) → слагаемые; «позиция» оставляет след одной строки.
 * Числа — модель величин MC.transformerQ, нерешённое — «?», столбик плоский; разбор — MC.transformerViews.inspector.
 *
 * Чистая часть (работает в Node, tests/js/transformertrainer.test.js):
 *   scene(p, n, vert) → {M, cells: [{id, t, pos, w, h, plate}], POS, plates: [{key, role, h, zone, box, name}], zones, roads};
 *   path(M, id) → {back, fwd}; terms(M, id, grad) → слагаемые, их сумма равна числу; passStages(p, n, phase, lang).
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const C3 = MC.cam3d;
  const A = MC.nnArch.transformer;
  const { HN, tr3, L3 } = A;
  const H = (...a) => MC.h(...a);
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);
  const CW = 2.1;
  const CH = 1.2;
  const PX = 2.5; // шаг столбцов
  const PY = 1.65; // шаг строк
  const GAP = 2.1; // между пластинами
  const FLOOR = 2.7; // между этажами
  const BASE = 0.12;
  const TALL = 0.85; // самый высокий столбик
  const FOV = 0.34;
  const YAW = { d3: 0.42, front: 0 };
  const PITCH = { d3: 0.3, front: 0 };
  const X3 = tr3({
    title: ['3D-модель блока', '3D model of the block', 'Blokning 3D modeli'], sub: ['матрицы — рельефом: карта внимания, путь величины, градиенты', 'matrices as relief: the attention map, the path of a quantity, gradients', 'matritsalar relyefda: diqqat xaritasi, kattalik yo‘li, gradiyentlar'],
    phase: { fw: ['Прямой проход', 'Forward pass', 'To‘g‘ri o‘tish'], bw: ['Обратный проход', 'Backward pass', 'Teskari o‘tish'], re: ['После обновления', 'After the update', 'Yangilashdan keyin'] },
    iterN: [(n) => 'n = ' + n, (n) => 'n = ' + n, (n) => 'n = ' + n], iter: ['Шаг обучения', 'Training step', 'O‘qitish qadami'], root: ['Весь блок', 'The whole block', 'Butun blok'], level: ['Уровень', 'Level', 'Daraja'],
    levels: { root: ['весь блок', 'the whole block', 'butun blok'], zone: ['этаж', 'a floor', 'qavat'], sel: ['величина и её путь', 'a quantity and its path', 'kattalik va uning yo‘li'] },
    zone: { in: ['Вход', 'Input', 'Kirish'], h: [(a) => (a ? 'Голова ' + a : 'Внимание'), (a) => (a ? 'Head ' + a : 'Attention'), (a) => (a ? a + ' bosh' : 'Diqqat')], blk: ['Остаток и FFN', 'Residual and FFN', 'Qoldiq va FFN'], out: ['Ответ', 'Answer', 'Javob'], par: ['Параметры', 'Parameters', 'Parametrlar'] },
    zoneP: {
      in: ['Строка — токен. Дуги слева показывают, кто на кого смотрит: чем толще дуга, тем больше вес внимания.', 'A row is a token. The arcs on the left show who looks at whom: the thicker the arc, the bigger the attention weight.', 'Satr — token. Chapdagi yoylar kim kimga qarashini ko‘rsatadi: yoy qancha qalin bo‘lsa, diqqat vazni shuncha katta.'],
      h: ['Запросы $Q$ сравниваются с ключами $K$ — получаются оценки $S$, softmax превращает их в доли $\\alpha$. Высота столбика в $\\alpha$ — доля внимания: столбики одной строки складываются в $1$. Затем с этими долями усредняются значения $V$.', 'The queries $Q$ are compared with the keys $K$, giving the scores $S$, and softmax turns them into the shares $\\alpha$. The height of a bar in $\\alpha$ is a share of attention: the bars of one row add up to $1$. Then the values $V$ are averaged with these shares.', '$Q$ so‘rovlar $K$ kalitlar bilan solishtiriladi — $S$ baholar chiqadi, softmax ularni $\\alpha$ ulushlarga aylantiradi. $\\alpha$ dagi ustuncha balandligi — diqqat ulushi: bitta satr ustunchalari yig‘indisi $1$. Keyin $V$ qiymatlar shu ulushlar bilan o‘rtachalanadi.'],
      blk: ['Здесь позиции больше не общаются: каждая строка идёт сама. Дорога над пластинами — остаточная связь: по ней вход проходит мимо подслоя.', 'Here the positions no longer communicate: every row goes on its own. The road above the plates is the residual connection: along it the input goes past the sublayer.', 'Bu yerda pozitsiyalar endi muloqot qilmaydi: har bir satr o‘zi boradi. Plastinalar ustidagi yo‘l — qoldiq bog‘lanish: u orqali kirish qatlamcha yonidan o‘tadi.'],
      out: ['Последняя строка (или все, или их среднее) превращается в ответ и сравнивается с правильным.', 'The last row (or all of them, or their mean) becomes the answer and is compared with the correct one.', 'Oxirgi satr (yoki hammasi, yoki ularning o‘rtachasi) javobga aylanadi va to‘g‘risi bilan solishtiriladi.'],
      par: ['Матрицы одни на все позиции. Щёлкните вес — загорятся все места, где он работал.', 'The matrices are the same for all positions. Click a weight and all the places where it worked light up.', 'Matritsalar barcha pozitsiyalarga bitta. Vaznni bosing — u ishlagan barcha joylar yonadi.'],
    },
    pos: [(t) => 'позиция ' + t, (t) => 'position ' + t, (t) => t + '-pozitsiya'], posL: ['След позиции', 'Trace of a position', 'Pozitsiya izi'],
    pass: ['Проход по блоку', 'Walk through the block', 'Blok bo‘ylab yurish'], path: ['Весь путь', 'The whole path', 'Butun yo‘l'], near: ['Крупнее', 'Closer', 'Yaqinroq'], views: { d3: ['3D', '3D', '3D'], front: ['Спереди', 'Front', 'Old tomondan'] },
    plus: ['Приблизить', 'Zoom in', 'Yaqinlashtirish'], minus: ['Отдалить', 'Zoom out', 'Uzoqlashtirish'], home: ['Вписать весь блок', 'Fit the whole block', 'Butun blokni sig‘dirish'],
    keys: ['Тянуть — вращать, Shift + тянуть — сдвигать, Ctrl + колесо или щипок — приближать; ← → ↑ ↓ — поворот, + − — масштаб, 0 — весь блок, Esc — на уровень выше.', 'Drag to rotate, Shift + drag to move, Ctrl + wheel or pinch to zoom; ← → ↑ ↓ rotate, + − zoom, 0 — the whole block, Esc — one level up.', 'Torting — aylanadi, Shift + torting — siljiydi, Ctrl + g‘ildirak yoki ikki barmoq — yaqinlashadi; ← → ↑ ↓ — burish, + − — masshtab, 0 — butun blok, Esc — bir daraja yuqoriga.'],
    about: [(T, n) => 'Позиций ' + T + ', параметров ' + n + '. Добавьте токен — появится новая строка в каждой пластине и новая строка и столбец в карте внимания, а параметров останется столько же.', (T, n) => 'Positions: ' + T + ', parameters: ' + n + '. Add a token and every plate gets a new row, the attention map gets a new row and a new column, but the number of parameters stays the same.', (T, n) => 'Pozitsiyalar ' + T + ' ta, parametrlar ' + n + ' ta. Token qo‘shilsa, har bir plastinada yangi satr, diqqat xaritasida yangi satr va ustun paydo bo‘ladi, parametrlar soni esa o‘zgarmaydi.'],
    how: ['Щёлкните число: загорится всё, от чего оно зависит, и всё, на что влияет. Щёлкните название этажа — он откроется крупно.', 'Click a number: everything it depends on and everything it affects lights up. Click the name of a floor to open it close up.', 'Sonni bosing: u bog‘liq bo‘lgan va u ta’sir qiladigan hammasi yonadi. Qavat nomini bosing — u yirik ochiladi.'],
    dep: [(n) => 'Зависит от величин: ' + n, (n) => 'Depends on quantities: ' + n, (n) => 'Bog‘liq bo‘lgan kattaliklar: ' + n], inf: [(n) => 'Влияет на величин: ' + n, (n) => 'Affects quantities: ' + n, (n) => 'Ta’sir qiladigan kattaliklar: ' + n],
    sum: ['Слагаемые', 'The terms', 'Qo‘shiluvchilar'], sumHint: ['Нажмите слагаемое — на модели загорятся его множители. «Сложить по одному» показывает, как набирается число.', 'Press a term — its factors light up on the model. “Add one by one” shows how the number builds up.', 'Qo‘shiluvchini bosing — modelda uning ko‘paytuvchilari yonadi. «Bittalab qo‘shish» son qanday yig‘ilishini ko‘rsatadi.'], add: ['Сложить по одному', 'Add one by one', 'Bittalab qo‘shish'],
    run: [(k, n, v) => 'Сумма первых ' + k + ' из ' + n + ': ' + v, (k, n, v) => 'Sum of the first ' + k + ' of ' + n + ': ' + v, (k, n, v) => 'Dastlabki ' + k + ' / ' + n + ' yig‘indisi: ' + v], th: { a: ['Слагаемое', 'Term', 'Qo‘shiluvchi'], b: ['Числа', 'Numbers', 'Sonlar'], c: ['Вклад', 'Contribution', 'Hissa'] },
    drag: ['Щёлкните модель, чтобы приближать колесом', 'Click the model to zoom with the wheel', 'G‘ildirak bilan yaqinlashtirish uchun modelni bosing'], lg: ['цвет и высота — число в своей матрице', 'colour and height — the number within its matrix', 'rang va balandlik — o‘z matritsasidagi son'],
    look: [(i) => 'Позиция ' + i + ' смотрит', (i) => 'Position ' + i + ' looks', (i) => i + '-pozitsiya qaraydi'], lookT: ['Её запрос встречается с ключами видимых позиций, softmax раздаёт доли, и позиция забирает среднее значений.', 'Its query meets the keys of the visible positions, softmax hands out the shares, and the position takes the mean of the values.', 'Uning so‘rovi ko‘rinadigan pozitsiyalar kalitlari bilan uchrashadi, softmax ulushlarni taqsimlaydi va pozitsiya qiymatlar o‘rtachasini oladi.'],
    lookB: ['Ошибка выхода головы раздаётся значениям по долям внимания, а через softmax — оценкам, запросу и ключам.', 'The error of the head output is handed to the values by the shares of attention and through the softmax — to the scores, the query and the keys.', 'Bosh chiqishi xatosi diqqat ulushlari bo‘yicha qiymatlarga, softmax orqali esa — baholar, so‘rov va kalitlarga taqsimlanadi.'],
  });
  const TX = (lang) => X3[L3(lang)];
  const TXT = X3;
  const Q = () => MC.transformerQ;
  const NAME = { e: 'E', p: 'P', x: 'X', c: 'C', xn: 'X̃', q: 'Q', k: 'K', v: 'V', s: 'S', a: 'α', h: 'H', m: 'M', r: 'R', rn: 'R̃', z: 'Z', u: 'U', f: 'F', rr: 'R′', rrn: 'R̃′', mp: '⟨R⟩', o: 'O', yh: 'Ŷ', y: 'Y', Lt: 'Lₜ', L: 'L', mux: 'μ, σ', mua: 'μ, σ', mub: 'μ, σ' };
  const PNAME = (k) => ({ O: ['W', 'O'], W1: ['W', '1'], b1: ['b', '1'], W2: ['W', '2'], b2: ['b', '2'], U: ['W', 'U'], bU: ['b', 'U'] }[k] || ['W', k]);

  /* ------------------------------------------------------------------ сцена */
  function scene(p, n = 0, vert = false) {
    const M = Q().model(p, n);
    const d = M.dm;
    const plate = (role, h) => {
      const b = A.block(M, role, h);
      return b && { key: role + (h == null ? '' : HN[h]), role, h, ids: b.ids, ts: b.ts, name: NAME[role] };
    };
    const stat = (mu, sd) => {
      const ts = M.nodes.filter((x) => x.role === sd).map((x) => x.t);
      return ts.length ? { key: mu, role: mu, h: null, ts, ids: ts.map((t) => [mu, sd].filter((r) => M.BY[r + '.' + t]).map((r) => r + '.' + t)), name: M.BY[mu + '.' + ts[0]] ? 'μ, σ' : 'σ' } : null;
    };
    const single = (role, list) => (list.length ? { key: role, role, h: null, ts: list.map((id) => M.BY[id].t || null), ids: list.map((id) => [id]), name: NAME[role] } : null);
    const zones = [{ key: 'in', plates: [p.transformer.pos && plate('e'), p.transformer.pos && plate('p'), plate('x'), stat('mux', 'sdx'), plate('xn'), plate('c')] }]
      .concat(d.heads.map((a, h) => ({ key: 'h', h, plates: ['q', 'k', 's', 'a', 'v', 'h'].map((r) => plate(r, h)) })))
      .concat([{ key: 'blk', plates: [plate('m'), plate('r'), stat('mua', 'sda'), plate('rn'), plate('z'), plate('u'), plate('f'), plate('rr'), stat('mub', 'sdb'), plate('rrn')] },
        { key: 'out', plates: [plate('mp'), M.lin ? null : plate('o'), plate('yh'), plate('y'), d.all ? single('Lt', M.nodes.filter((x) => x.role === 'Lt').map((x) => x.id)) : null, single('L', ['L'])] },
        { key: 'par', plates: Object.keys(M.net).filter((k) => M.net[k]).map((k) => ({ key: 'par.' + k, role: 'par', h: null, ids: A.parBlock(M, k), ts: [], name: PNAME(k)[0], sup: d.nH === 1 ? PNAME(k)[1].replace(/^([QKV])A$/, '$1') : PNAME(k)[1] })) }])
      .map((z) => Object.assign(z, { plates: z.plates.filter(Boolean) })).filter((z) => z.plates.length);
    // раскладок несколько, берётся та, где блок в кадре крупнее: параметры снизу или справа (cols — вычисления одним столбцом)
    const layout = ({ maxW, side, cols }) => {
      const cells = [];
      const plates = [];
      let y = 0;
      const wide = (z) => z.plates.reduce((a, q) => a + q.ids[0].length * PX + GAP, 0);
      const wIn = Math.max(...zones.filter((z) => z.key === 'in' || z.key === 'h').map(wide));
      const order = side ? ['in', 'h', 'par', 'blk', 'out'].flatMap((k) => zones.filter((z) => z.key === k)) : zones;
      order.forEach((z) => {
        const aside = side && z.key === 'par';
        const x00 = aside ? (cols || wIn) + 4 : 0;
        const yKeep = y;
        if (aside) y = 0;
        z.id = z.key + (z.h == null ? '' : HN[z.h]);
        const depth = z.key === 'h' ? -2.6 * (d.nH - 1 - z.h) * (vert ? 0.4 : 1) : 0;
        const rows = [[]];
        let w = 0;
        z.plates.forEach((q) => {
          const pw = q.ids[0].length * PX + GAP;
          if (w && w + pw > (aside ? Math.max(12, maxW - x00) : cols || maxW)) { rows.push([]); w = 0; }
          rows[rows.length - 1].push(q);
          w += pw;
        });
        z.y1 = y;
        rows.forEach((row) => {
          const hMax = Math.max(...row.map((q) => q.ids.length));
          let x = x00;
          row.forEach((q) => {
            const y0 = y - (q.ids.length === 1 && hMax > 1 ? ((hMax - 1) * PY) / 2 : 0);
            q.ids.forEach((r, i) => r.forEach((id, j) => {
              const pos = [x + j * PX, y0 - i * PY, depth];
              if (id) cells.push({ id, t: q.ts[i] || null, pos, w: CW, h: CH, plate: q.key, zone: z.id });
            }));
            const box = { x0: x - PX / 2, x1: x + (q.ids[0].length - 0.5) * PX, y0: y0 - (q.ids.length - 0.5) * PY, y1: y0 + PY / 2, z: depth };
            plates.push(Object.assign(q, { zone: z.id, zkey: z.key, box, masks: q.ids.flatMap((r, i) => r.map((id, j) => (id ? null : [x + j * PX, y0 - i * PY, depth])).filter(Boolean)) }));
            x += q.ids[0].length * PX + GAP;
          });
          y -= hMax * PY + FLOOR;
        });
        z.y0 = y + FLOOR;
        if (aside) y = cols ? yKeep : Math.min(y, yKeep);
        z.aside = aside;
        z.x0 = Math.min(...z.plates.map((q) => q.box.x0));
        z.x1 = Math.max(...z.plates.map((q) => q.box.x1));
        z.z = depth;
      });
      const bx = (k, f) => f(...plates.map((q) => q.box[k]));
      const [w, h] = [bx('x1', Math.max) - bx('x0', Math.min), bx('y1', Math.max) - bx('y0', Math.min)];
      return { cells, plates, k: vert ? Math.min(330 / (w + 2), 500 / (h + 3)) : Math.min(684 / (w + 9), 460 / (h + 3)) };
    };
    const opts = vert ? [17, 24, 32].map((maxW) => ({ maxW })) : [30, 40, 50, 64].flatMap((maxW) => [{ maxW }, { maxW, side: true }, { maxW, side: true, cols: maxW * 0.6 }]);
    const best = opts.map((q) => ({ q, k: layout(q).k })).reduce((a, b) => (b.k > a.k + 1e-9 ? b : a)).q;
    const { cells, plates } = layout(best); // последняя раскладка записывает места этажей в zones
    const POS = Object.fromEntries(cells.map((c) => [c.id, c]));
    const PL = Object.fromEntries(plates.map((q) => [q.key, q]));
    // остаточные дороги: откуда и куда (пластины)
    const roads = [];
    if (PL.r) roads.push(['x', 'r']);
    if (PL.rr) roads.push([p.transformer.norm !== 'none' && p.transformer.place === 'post' ? 'rn' : 'r', 'rr']);
    return { M, cells, POS, plates, PL, zones, roads: roads.filter(([a, b]) => PL[a] && PL[b]), vert };
  }
  /** Прошлое и будущее величины: всё, от чего зависит id, и всё, на что влияет. */
  function path(M, id) {
    const walk = (next) => {
      const seen = new Set();
      const q = [id];
      while (q.length) for (const x of next(q.pop())) if (!seen.has(x)) { seen.add(x); q.push(x); }
      return seen;
    };
    return { back: walk((x) => M.BY[x].in || []), fwd: walk((x) => M.uses[x] || []) };
  }
  /** Слагаемые числа или производной: [{ids, tex, va, vb, dv, v, key}]; пусто, если число — не сумма. */
  function terms(M, id, grad) {
    const x = M.BY[id];
    const g = M.g;
    if (grad) {
      return (M.uses[id] ? A.gradTerms(M, id) : []).filter((q) => q.src).map((q) => {
        const one = q.src === M.gName(q.c)[0];
        return { ids: [q.c], tex: q.tex, va: M.bar[q.c], vb: one ? null : M.BY[q.c].d[id](g), v: q.v, key: M.BY[q.c].bar };
      });
    }
    const T = (l) => l.map(([a, b]) => ({ ids: [a, b], tex: M.BY[a].tex + '\\,' + M.BY[b].tex, va: g[a], vb: g[b], v: g[a] * g[b], key: M.BY[a].fw || M.BY[b].fw }));
    if (x.pairs) return T(x.pairs.map(([w, a]) => [a, w])).concat(x.bias ? [{ ids: [x.bias], tex: M.BY[x.bias].tex, va: g[x.bias], vb: null, v: g[x.bias], key: null }] : []);
    if (x.prs) {
      const k = x.role === 's' && M.dm.dk > 1 ? M.dm.dk : 0;
      return T(x.prs).map((q) => (k ? Object.assign(q, { tex: '\\tfrac{' + q.tex + '}{\\sqrt{' + k + '}}', dv: k, v: q.v / Math.sqrt(k) }) : q));
    }
    if (['x', 'r', 'rr', 'L'].includes(x.role) && x.in && x.in.length > 1 && !x.yh) return x.in.map((a) => ({ ids: [a], tex: M.BY[a].tex, va: g[a], vb: null, v: g[a], key: M.BY[a].fw }));
    if (x.role === 'mp') return x.in.map((a) => ({ ids: [a], tex: '\\tfrac{1}{' + x.in.length + '}\\,' + M.BY[a].tex, va: g[a], vb: 1 / x.in.length, v: g[a] / x.in.length, key: M.BY[a].fw }));
    return [];
  }
  const ROLES = { x: ['e', 'p', 'x', 'mux', 'sdx', 'xn', 'c'], m: ['m'], r: ['r'], rn: ['mua', 'sda', 'rn'], u: ['z', 'u'], f: ['f'], rr: ['rr'], rrn: ['mub', 'sdb', 'rrn'], o: ['mp', 'o', 'yh'], L: ['Lt', 'L'] };
  function passStages(p, n, phase, lang) {
    const X = TX(lang);
    const V = MC.transformerViews;
    const M = Q().model(p, phase === 're' ? n + 1 : n);
    const d = M.dm;
    const cap = V.TXT[L3(lang)].cap;
    const out = [];
    const up = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const nodes = (f) => M.nodes.filter(f).map((x) => x.id);
    const st = V.TXT[L3(lang)].stage;
    const hd = (h) => (d.nH > 1 ? X.zone.h(HN[h]) + ': ' : '');
    V.stagesOf(M, phase).forEach(({ stage, h }) => {
      if (stage === 's' || (stage === 'h' && phase === 'bw') || (stage === 'a' && phase !== 'bw') || stage === 'h' || stage === 'a') {
        if (stage !== 'a') return;
        (phase === 'bw' ? d.rows.slice().reverse() : d.rows).forEach((i) => {
          const js = d.sees(i);
          out.push({ key: 'a' + h + '.' + i, label: hd(h) + X.look(i), detail: phase === 'bw' ? X.lookB : X.lookT, dur: 2.2, time: i, ids: nodes((x) => x.h === h && ((['q', 'h'].includes(x.role) && x.t === i) || (['s', 'a'].includes(x.role) && x.i === i) || (['k', 'v'].includes(x.role) && js.includes(x.t)))) });
        });
        return;
      }
      if (stage === 'qkv') out.push({ key: 'qkv' + h, label: up(hd(h) + [cap.q, cap.k, cap.v].join(', ')), detail: st.qkv, dur: 1.8, time: null, ids: nodes((x) => x.h === h && ['q', 'k', 'v'].includes(x.role)) });
      else if (stage === 'par') out.push({ key: 'par', label: X.zone.par, detail: st.par, dur: 2, time: null, ids: nodes((x) => x.kind === 'param') });
      else {
        const rs = ROLES[stage];
        const main = { u: 'u', o: 'yh', rn: 'rn', rrn: 'rrn', x: 'x' }[stage] || stage;
        out.push({ key: stage, label: up(cap[main]), detail: st[stage], dur: 1.6, time: null, ids: nodes((x) => rs.includes(x.role)) });
      }
    });
    return out;
  }
  /** Углы клеток — для вписывания в кадр. */
  const corners = (list) => list.flatMap((c) => [-1, 1].flatMap((sx) => [-1, 1].map((sy) => [c.pos[0] + (sx * c.w) / 2, c.pos[1] + (sy * c.h) / 2, c.pos[2]])));

  /* ------------------------------------------------------------------ блок в карточке */
  function mount(p, o = {}) {
    if (!p || p.kind !== 'transformer' || o.exam || !root.document) return null;
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = o.G || MC.transformerTrainer._pure;
    const V = MC.transformerViews;
    const d = A.dims(p.transformer);
    const lbx = ((p.transformer.labels || {}).x || []).length ? p.transformer.labels.x : null; // слова токенов, если они есть в задаче
    const pref = Object.assign({ open: false, view: 'd3' }, MC.storage.get('transformer-3d', {}) || {});
    if (!(pref.view in YAW)) pref.view = 'd3';
    const save = () => MC.storage.set('transformer-3d', pref);
    const st = { phase: 'fw', n: 0, zone: null, time: null, sel: null, term: null, pass: null, wide: true };
    const U = () => Math.max(1, G.updatesOf(p));
    const fmt = (v) => G.num(v, lang, Math.abs(v) >= 100 ? 1 : v && Math.abs(v) < 0.001 ? 5 : 3);
    const reduce = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const S = (tag, a, ...ch) => MC.svg(tag, a, ...ch);

    const el = H('details', { class: 'nn-sheet cn-3d rn-3d tf-3d' });
    if (pref.open) el.open = true;
    el.append(H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, X.title), H('span', { class: 'tr-note-small' }, ' — ' + X.sub)));
    const seg = (label, list, cur, on) => H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': label }, list.map(([k, t]) => {
      const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(k === cur) }, t);
      b.addEventListener('click', () => on(k));
      return b;
    }));
    const segBox = H('div', { class: 'nn-fig-ctl c3-bar' });
    const crumbs = H('nav', { class: 'c3-crumbs', 'aria-label': X.level });
    const chips = H('div', { class: 'c3-chips', role: 'group', 'aria-label': X.level });
    const svg = S('svg', { class: 'c3-svg', tabindex: '0', role: 'group', 'aria-label': X.title + '. ' + X.keys });
    const lvl = H('span', { class: 'c3-lvl' });
    const tip = H('div', { class: 'c3-tip', hidden: '' });
    const hint = H('div', { class: 'c3-hint', hidden: '' }, X.drag);
    const ib = (icon, t, fn) => {
      const b = H('button', { type: 'button', class: 'icon-btn c3-ib', title: t, 'aria-label': t }, MC.ui.icon(icon));
      b.addEventListener('click', fn);
      return b;
    };
    const zoom = H('div', { class: 'c3-zoom' }, ib('plus', X.plus, () => dolly(0.8)), ib('minus', X.minus, () => dolly(1.25)), ib('reset', X.home, () => { st.time = null; goto(null, null); }));
    const views = H('div', { class: 'c3-views', role: 'radiogroup' }, Object.entries(X.views).map(([k, t]) => {
      const b = H('button', { type: 'button', role: 'radio', 'data-v': k, 'aria-checked': String(pref.view === k) }, t);
      b.addEventListener('click', () => {
        pref.view = k;
        save();
        views.querySelectorAll('button').forEach((x) => x.setAttribute('aria-checked', String(x.dataset.v === k)));
        fly(home());
      });
      return b;
    }));
    const legend = H('div', { class: 'c3-legend', 'aria-hidden': 'true' }, H('span', { class: 'c3-lg-bar' }), H('span', { class: 'c3-lg-t' }, H('span', null, '−'), H('span', null, '0'), H('span', null, '+')), H('span', { class: 'c3-lg-u' }, X.lg));
    const stage = H('div', { class: 'c3-stage' }, svg, lvl, zoom, views, legend, tip, hint);
    const passBox = H('div', { class: 'c3-pass', hidden: '' });
    const panel = H('div', { class: 'c3-panel', 'aria-live': 'polite' });
    const box = H('div', { class: 'c3-box nn-sheet-in' }, segBox, crumbs, chips, stage, passBox, panel, H('p', { class: 'c3-keys' }, X.keys));
    el.append(box);
    const insp = V.inspector(p, o);
    const fs = MC.anim && MC.anim.fullscreen ? MC.anim.fullscreen(box, { onchange: () => { size(); build(); fly(home(), true); } }) : null;
    if (fs) zoom.append(fs.button);

    let SC = null;
    let W = 720;
    let Hh = 540;
    let cam = { tx: 0, ty: 0, tz: 0, yaw: 0.4, pitch: 0.3, dist: 120, fov: FOV };
    let anim = null;
    let known = () => true;
    let PT = null; // путь выбранной величины
    let tl = null;
    const netN = () => (st.phase === 're' ? st.n + 1 : st.n);
    const grad = () => st.phase === 'bw';
    /** Производной данных и входа задача не спрашивает: у них всегда значение. */
    const isG = (x) => grad() && !x.data && x.kind !== 'input' && x.id !== 'L' && x.role !== 'yh' ? true : grad() && x.role === 'yh' && SC.M.lin;
    const zoneOf = (id) => SC.zones.find((z) => z.id === id);
    const zoneName = (z) => (z.key === 'h' ? X.zone.h(d.nH > 1 ? HN[z.h] : '') : X.zone[z.key]);
    function size() {
      W = stage.clientWidth || 720;
      Hh = stage.clientHeight || 540;
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh);
    }
    function build() {
      known = V.knownFn(p, o.mode, lang);
      SC = scene(p, netN(), W < 560);
      PT = st.sel ? path(SC.M, st.sel) : null;
      if (st.zone && !zoneOf(st.zone)) st.zone = null;
    }
    /** Камера уровня: весь блок, этаж или соседи выбранной величины (весь путь — st.wide). */
    function home() {
      let list = SC.cells;
      if (st.sel) {
        const near = new Set([st.sel, ...(SC.M.BY[st.sel].in || []), ...(SC.M.uses[st.sel] || [])]);
        list = st.wide ? SC.cells : SC.cells.filter((c) => near.has(c.id));
      } else if (st.zone) list = SC.cells.filter((c) => c.zone === st.zone);
      const pts = corners(list);
      const xs = pts.map((q) => q[0]);
      const ys = pts.map((q) => q[1]);
      const z = pts[0][2];
      // место для подписей слева и сверху
      pts.push([Math.min(...xs) - (list === SC.cells && !SC.vert ? 9 : 3), Math.max(...ys) + 1.6, z], [Math.max(...xs) + 0.5, Math.min(...ys) - (list === SC.cells && SC.vert ? 6 : 0.4), z]);
      return C3.fitCam(pts, YAW[pref.view] * (SC.vert ? 0.6 : 1), PITCH[pref.view], W, Hh, FOV);
    }
    function fly(to, now) {
      if (anim) root.cancelAnimationFrame(anim);
      anim = null;
      if (now || reduce) {
        cam = to;
        paint();
        return;
      }
      const from = Object.assign({}, cam);
      const t0 = root.performance.now();
      const tick = (t) => {
        const e0 = Math.max(0, Math.min(1, (t - t0) / 520));
        const e = 1 - (1 - e0) ** 3;
        for (const k of Object.keys(to)) cam[k] = k === 'dist' ? from.dist * (to.dist / from.dist) ** e : from[k] + (to[k] - from[k]) * e;
        paint();
        anim = e0 < 1 && el.isConnected ? root.requestAnimationFrame(tick) : null;
      };
      anim = root.requestAnimationFrame(tick);
    }
    function dolly(k) {
      if (anim) root.cancelAnimationFrame(anim);
      cam.dist = Math.max(12, Math.min(1500, cam.dist * k));
      paint();
    }
    const fx = (v) => v.toFixed(1);
    const poly = (pts) => pts.map((q) => fx(q.x) + ',' + fx(q.y)).join(' ');
    /** Дуга между точками с выносом mid: ломаная из 12 отрезков. */
    const curve = (P, a, m, b) => {
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const t = i / 12;
        pts.push(P([0, 1, 2].map((k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * m[k] + t * t * b[k])));
      }
      return pts;
    };
    function paint() {
      const P = C3.projector(cam, W, Hh);
      const M = SC.M;
      const g = grad();
      const out = [];
      const active = st.term ? new Set(st.term.ids.concat(st.sel)) : st.pass ? new Set(st.pass.ids) : null;
      const near = st.sel ? new Set([st.sel, ...PT.back, ...PT.fwd]) : null;
      const byRow = (c) => st.time != null && c.t != null && c.t !== st.time && !(c.zone[0] === 'h' && /^[kv]/.test(c.plate)) && c.plate !== 'c';
      const dimmed = (c) => (active ? !active.has(c.id) : near ? !near.has(c.id) : (st.zone && c.zone !== st.zone) || byRow(c));
      const val = (c) => V.valueOf(M, c.id, isG(M.BY[c.id]));
      const scale = {};
      SC.cells.forEach((c) => { scale[c.plate] = Math.max(scale[c.plate] || 1e-9, Math.abs(val(c).v)); });
      SC.cells.forEach((c) => { if (/^a[A-Z]$/.test(c.plate) && !g) scale[c.plate] = 1; });
      const alone = (z) => !st.zone || st.zone === z;
      // плиты и подписи матриц
      SC.plates.forEach((q) => {
        const b = q.box;
        const f = [[b.x0, b.y0, b.z], [b.x1, b.y0, b.z], [b.x1, b.y1, b.z], [b.x0, b.y1, b.z]].map(P);
        if (f.some((v) => v.z < 0.4)) return;
        const dim = !alone(q.zone) || ((near || active) && !SC.cells.some((c) => c.plate === q.key && !dimmed(c)));
        out.push(S('polygon', { class: 'tf3-pl' + (dim ? ' dim' : ''), points: poly(f) }));
        q.masks.forEach((c) => {
          const F = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]) => P([c[0] + (sx * CW) / 2, c[1] + (sy * CH) / 2, c[2]]));
          out.push(S('polygon', { class: 'tf3-mask' + (dim ? ' dim' : ''), points: poly(F) }));
        });
        const T = P([(b.x0 + b.x1) / 2, b.y1 + 0.25, b.z]);
        const fz = Math.max(8, Math.min(16, T.s * 0.95));
        if (T.s * 0.95 > 5) out.push(S('text', { class: 'c3-ldim tf3-nm' + (dim ? ' dim' : ''), x: fx(T.x), y: fx(T.y - 2), 'font-size': fx(fz) }, (g && !['e', 'p', 'x', 'c', 'xn', 'y', 'mux', 'L', 'Lt'].includes(q.role) && !(q.role === 'yh' && !M.lin) ? '∂' : '') + q.name, q.sup ? S('tspan', { dy: fx(-fz * 0.32), 'font-size': fx(fz * 0.72) }, q.sup) : ''));
      });
      // названия этажей и токены строк
      SC.zones.forEach((z) => {
        // вход — над дугами внимания, параметры справа — над матрицами, остальные — слева от своей строки
        const top = z.key === 'in' || z.aside;
        const a = P([z.aside ? z.x0 : z.x0 - (top ? 0.9 : 1.2), top ? z.y1 + PY * 0.5 + (z.aside ? 1.9 : 0.6) : z.y1 - 0.4, z.z]);
        if (!alone(z.id) || a.z < 0.4) return;
        const T = S('text', { class: 'c3-ltitle tf3-z' + (st.zone === z.id ? ' on' : ''), x: fx(Math.max(6, a.x)), y: fx(a.y), 'data-z': z.id, style: 'text-anchor:' + (z.aside ? 'start' : 'end') }, zoneName(z));
        if (!SC.vert || st.zone) out.push(T);
      });
      const xp = SC.PL.e || SC.PL.x;
      if (alone(xp.zone)) {
        xp.ts.forEach((t, i) => { // строк может быть меньше, чем токенов: ненужные ответу не считаются
          const a = P([xp.box.x0 - 0.9, xp.box.y1 - PY * (i + 0.5), xp.box.z]);
          const fz = Math.min(13, a.s * 0.75);
          if (fz >= 6) out.push(S('text', { class: 'c3-ldim tf3-tok' + (st.time === t ? ' on' : ''), x: fx(a.x), y: fx(a.y), 'font-size': fx(fz), 'data-t': String(t) }, lbx ? String(lbx[t - 1]) : String(t)));
        });
        // дуги внимания: толщина — вес (самовнимание)
        if (!d.cross && !g) {
          d.heads.forEach((a1, h) => d.rows.forEach((i) => d.sees(i).forEach((j) => {
            const id = 'a' + a1 + '.' + i + '.' + j;
            if (i === j || !known(M.BY[id].fw) || (st.time != null && st.time !== i) || (active && !active.has(id))) return;
            const y = (t) => xp.box.y1 - PY * (t - 0.5);
            const x0 = xp.box.x0 - 2.6;
            const pts = curve(P, [x0, y(i), 0], [x0 - 1.4 * Math.abs(i - j) - h * 0.8, (y(i) + y(j)) / 2, 1.5], [x0, y(j), 0]);
            out.push(S('polyline', { class: 'tf3-arc h' + h, points: poly(pts), style: 'stroke-width:' + fx(0.6 + 5 * M.g[id]) }));
          })));
        }
      }
      // остаточные дороги
      SC.roads.forEach(([a, b]) => {
        const [q, r] = [SC.PL[a].box, SC.PL[b].box];
        if (st.zone && SC.PL[a].zone !== st.zone && SC.PL[b].zone !== st.zone) return;
        const A0 = [(q.x0 + q.x1) / 2, a === 'x' ? q.y0 : q.y1, q.z];
        const B0 = [(r.x0 + r.x1) / 2, r.y1, r.z];
        const pts = a === 'x' ? curve(P, A0, [q.x0 - 3, (q.y0 + r.y1) / 2, -4], [B0[0], B0[1] + 1.2, r.z]) : curve(P, [A0[0], A0[1] + 1.2, q.z], [(A0[0] + B0[0]) / 2, Math.max(A0[1], B0[1]) + 3, 0], [B0[0], B0[1] + 1.2, r.z]);
        if (pts.every((v) => v.z > 0.4)) out.push(S('polyline', { class: 'tf3-road' + (near || active ? ' dim' : ''), points: poly(pts) }));
      });
      // связи: у выбранной величины и у шага прохода
      const focus = st.sel || active;
      if (focus) {
        const set = active || near;
        M.nodes.forEach((x) => (x.in || []).forEach((a) => {
          if (!set.has(a) || !set.has(x.id)) return;
          const direct = st.sel && (x.id === st.sel || a === st.sel);
          if (!direct && !st.pass && M.BY[a].kind === 'param') return;
          if (st.pass && M.BY[a].kind === 'param') return;
          const A1 = P(SC.POS[a].pos);
          const B1 = P(SC.POS[x.id].pos);
          if (A1.z < 0.4 || B1.z < 0.4) return;
          const [f, t] = g ? [B1, A1] : [A1, B1];
          const w = x.role === 'h' && M.BY[a].role === 'v' ? 0.6 + 4 * M.g['a' + HN[x.h] + '.' + x.t + '.' + M.BY[a].t] : 1.4;
          const ok = x.role !== 'h' || known(M.BY['a' + HN[x.h] + '.' + x.t + '.' + (M.BY[a].t || M.BY[a].j)].fw);
          out.push(S('line', { class: 'c3-ray' + (M.BY[a].kind === 'param' ? ' param' : g ? ' bw' : ' pass'), x1: fx(f.x), y1: fx(f.y), x2: fx(t.x), y2: fx(t.y), style: 'stroke-width:' + fx(ok ? w : 1.4) + (direct || st.pass ? '' : ';opacity:.22') }));
        }));
      }
      // клетки-столбики: дальние раньше ближних
      const eye = C3.eyeOf(cam);
      const order = SC.cells.map((c) => ({ c, z: (c.pos[0] - eye[0]) ** 2 + (c.pos[1] - eye[1]) ** 2 + (c.pos[2] - eye[2]) ** 2 })).sort((a, b) => b.z - a.z);
      for (const { c } of order) {
        const [x, y, z] = c.pos;
        const q = val(c);
        const show = known(q.key);
        const a = show ? Math.min(1, Math.abs(q.v) / scale[c.plate]) : 0;
        const zf = z + BASE + TALL * a;
        const f = [[x - c.w / 2, y - c.h / 2], [x + c.w / 2, y - c.h / 2], [x + c.w / 2, y + c.h / 2], [x - c.w / 2, y + c.h / 2]];
        const F = f.map((v) => P([v[0], v[1], zf]));
        if (F.some((v) => v.z < 0.4)) continue;
        const Bk = f.map((v) => P([v[0], v[1], z]));
        const cls = ['c3-cell', !show ? 'unk' : /^a[A-Z]$/.test(c.plate) && !g ? 'att' : q.v > 0 ? 'pos' : q.v < 0 ? 'neg' : ''];
        if (c.id === st.sel) cls.push('sel');
        else if (active ? active.has(c.id) : near && near.has(c.id)) cls.push('rel');
        const grp = S('g', { class: 'c3-sl' + (dimmed(c) ? ' dim' : '') });
        const side = (i, j, v) => S('polygon', { class: 'c3-side' + (v ? ' v' : ''), points: poly([F[i], F[j], Bk[j], Bk[i]]) });
        if (eye[1] > y + c.h / 2) grp.append(side(3, 2));
        if (eye[1] < y - c.h / 2) grp.append(side(0, 1));
        if (eye[0] > x + c.w / 2) grp.append(side(1, 2, true));
        if (eye[0] < x - c.w / 2) grp.append(side(0, 3, true));
        grp.append(S('polygon', { class: cls.filter(Boolean).join(' '), points: poly(F), 'data-id': c.id, style: '--a:' + a.toFixed(3) }));
        const mid = P([x, y, zf]);
        const wpx = Math.abs(F[1].x - F[0].x);
        const fit = (t) => Math.min(mid.s * 0.62, (wpx / Math.max(4, t.length)) * 1.5);
        let text = show ? fmt(q.v) : '?';
        // тесная клетка — на знак короче, чем совсем без числа
        if (show && fit(text) < 6.5 && Math.abs(q.v) >= 0.01) text = G.num(q.v, lang, 2);
        if (show && fit(text) < 5.2 && fit('0000') >= 5.2) text = Math.abs(q.v) < 0.05 ? '≈0' : G.num(q.v, lang, 1);
        const fz = fit(text);
        if (fz >= 5.2) grp.append(S('text', { class: 'c3-num' + (show ? '' : ' unk'), x: fx(mid.x), y: fx(mid.y), 'font-size': fx(fz) }, text));
        out.push(grp);
      }
      svg.replaceChildren(...out);
      lvl.textContent = X.level + ': ' + X.levels[st.sel ? 'sel' : st.zone ? 'zone' : 'root'];
    }

    const nmText = (x) => x.nm.b + (x.nm.sup ? '^' + x.nm.sup : '') + (x.nm.sub ? ' ' + x.nm.sub : '');
    function drawBars() {
      segBox.replaceChildren(seg(X.title, ['fw', 'bw', 're'].map((k) => [k, X.phase[k]]), st.phase, (k) => { stopPass(); st.phase = k; st.term = null; draw(); }));
      if (U() > 1) segBox.append(seg(X.iter, J(U()).map((k) => [k - 1, X.iterN(k - 1)]), st.n, (k) => { stopPass(); st.n = k; draw(); }));
      if (d.T > 1) segBox.append(H('span', { class: 'tr-label' }, X.posL), seg(X.posL, [[0, '—']].concat(J(d.T).map((t) => [t, lbx ? String(lbx[t - 1]) : String(t)])), st.time || 0, (t) => { stopPass(); st.time = t || null; draw(true); }));
      const b = H('button', { type: 'button', class: 'c3-tog', 'aria-pressed': String(!passBox.hidden) }, MC.ui.icon('play'), X.pass);
      b.addEventListener('click', () => (passBox.hidden ? startPass() : (stopPass(), draw())));
      segBox.append(H('div', { class: 'c3-togs' }, b));
      const crumb = (label, on, cur) => {
        const c = H('button', { type: 'button', class: 'c3-crumb' + (cur ? ' cur' : ''), 'aria-current': cur ? 'step' : null }, label);
        if (!cur) c.addEventListener('click', on);
        return c;
      };
      const items = [crumb(X.root, () => goto(null, null), !st.zone && !st.sel)];
      if (st.zone) items.push(crumb(zoneName(zoneOf(st.zone)), () => goto(st.zone, null), !st.sel));
      if (st.sel) items.push(crumb((isG(SC.M.BY[st.sel]) ? '∂L/∂' : '') + nmText(SC.M.BY[st.sel]), () => {}, true));
      crumbs.replaceChildren(...items.flatMap((x, i) => (i ? [H('span', { class: 'c3-sep', 'aria-hidden': 'true' }, '›'), x] : [x])));
      chips.replaceChildren(...SC.zones.map((z) => {
        const c = H('button', { type: 'button', class: 'c3-chip', 'aria-pressed': String(st.zone === z.id) }, zoneName(z));
        c.addEventListener('click', () => goto(st.zone === z.id && !st.sel ? null : z.id, null));
        return c;
      }));
    }
    function drawPanel() {
      const parts = [];
      if (!st.sel) {
        if (!st.zone) parts.push(H('p', null, X.about(d.T, d.nPar)), H('p', null, X.how));
        else {
          const z = zoneOf(st.zone);
          parts.push(H('h4', null, zoneName(z)), H('p', null, MC.fig.rich(X.zoneP[z.key])));
        }
      } else {
        const gr = isG(SC.M.BY[st.sel]);
        const tm = terms(SC.M, st.sel, gr);
        const acts = H('div', { class: 'c3-acts' });
        const w = MC.ui.button(st.wide ? X.near : X.path, { small: true, icon: 'links' });
        w.addEventListener('click', () => { st.wide = !st.wide; drawPanel(); fly(home()); });
        acts.append(w);
        parts.push(H('p', { class: 'c3-chain' }, X.dep(PT.back.size) + ' · ' + X.inf(PT.fwd.size)), acts);
        if (tm.length > 1) {
          const ok = tm.every((x) => known(x.key)) && known(V.valueOf(SC.M, st.sel, gr).key);
          parts.push(H('h4', null, X.sum), H('p', { class: 'c3-muted' }, X.sumHint));
          const par = (v) => (v < 0 ? '(' + fmt(v) + ')' : fmt(v));
          parts.push(H('div', { class: 'table-wrap' }, H('table', { class: 'data c3-tab' }, H('thead', null, H('tr', null, Object.values(X.th).map((h) => H('th', null, h)))),
            H('tbody', null, tm.map((x, i) => {
              const b = H('button', { type: 'button', class: 'c3-link', 'aria-pressed': String(!!st.term && st.term.i === i) }, MC.fig.rich('$' + x.tex + '$'));
              b.addEventListener('click', () => setTerm(tm, st.term && st.term.i === i ? null : i));
              return H('tr', null, H('td', null, b), H('td', null, ok ? fmt(x.va) + (x.vb == null ? '' : ' · ' + par(x.vb)) + (x.dv ? ' : √' + x.dv : '') : '?'), H('td', null, ok ? fmt(x.v) : '?'));
            })))));
          if (st.term) parts.push(H('p', { class: 'c3-term c3-run' }, X.run(st.term.i + 1, tm.length, ok ? fmt(tm.slice(0, st.term.i + 1).reduce((a, x) => a + x.v, 0)) : '?')));
          const nx = MC.ui.button(X.add, { small: true, icon: 'step' });
          nx.addEventListener('click', () => setTerm(tm, st.term && st.term.i < tm.length - 1 ? st.term.i + 1 : 0));
          acts.append(nx);
        }
        insp.render(st.sel, st.n, st.phase, (id) => (id ? select(id) : goto(st.zone, null)));
        parts.push(insp.el);
      }
      panel.replaceChildren(...parts);
    }
    function setTerm(tm, i) {
      st.term = i == null ? null : { i, ids: tm[i].ids };
      drawPanel();
      paint();
    }
    function draw(keepCam) {
      if (!el.open) return;
      st.n = Math.min(st.n, U() - 1);
      size();
      build();
      drawBars();
      drawPanel();
      if (keepCam) paint();
      else fly(home());
    }
    function goto(zone, sel) {
      stopPass();
      st.zone = zone;
      st.sel = sel;
      st.term = null;
      st.wide = true;
      if (sel) st.time = null;
      draw();
    }
    function select(id) {
      const c = SC.POS[id];
      goto(c ? c.zone : null, id);
    }
    function up() {
      if (st.sel) goto(null, null);
      else if (st.zone) goto(null, null);
      else if (st.time != null) { st.time = null; draw(true); }
    }
    // ---- проход по блоку
    function startPass() {
      Object.assign(st, { sel: null, zone: null, time: null, term: null });
      passBox.hidden = false;
      const stages = passStages(p, st.n, st.phase, lang);
      if (tl) tl.pause();
      tl = MC.anim.timeline({
        host: passBox, keyHost: passBox, autoplay: false, stages,
        paint: (sx) => {
          const x = stages[sx.index];
          if (!x || passBox.hidden || (st.pass && st.pass.key === x.key)) return;
          st.pass = x;
          paint();
        },
      });
      passBox.replaceChildren(tl.el);
      draw();
      if (reduce) tl.seek(0);
      else tl.play(true);
    }
    function stopPass() {
      if (tl) tl.pause();
      passBox.hidden = true;
      st.pass = null;
    }
    // ---- мышь, палец, клавиши
    const ptr = new Map();
    let moved = 0;
    let armed = false;
    const pan = (dx, dy) => {
      const { r, u } = C3.basis(cam);
      const k = (cam.dist * Math.tan(FOV / 2) * 2) / Hh;
      ['tx', 'ty', 'tz'].forEach((a, i) => { cam[a] += (-dx * r[i] + dy * u[i]) * k; });
    };
    const hit = (e) => {
      const q = e.target && e.target.getAttribute ? e.target : null;
      if (!q) return null;
      const [id, z, t] = ['data-id', 'data-z', 'data-t'].map((k) => q.getAttribute(k));
      return id ? { id } : z ? { z } : t ? { t: +t } : null;
    };
    svg.addEventListener('contextmenu', (e) => e.preventDefault());
    let pressed = null;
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
        const q0 = hit(e);
        if (!q0 || !q0.id) { tip.hidden = true; return; }
        const x = SC.M.BY[q0.id];
        const q = V.valueOf(SC.M, q0.id, isG(x));
        const r = stage.getBoundingClientRect();
        tip.replaceChildren(H('b', null, (isG(x) ? '∂L/∂' : '') + nmText(x) + ' = ' + (known(q.key) ? fmt(q.v) : '?')));
        tip.hidden = false;
        tip.style.left = Math.min(e.clientX - r.left + 12, W - 150) + 'px';
        tip.style.top = Math.max(4, e.clientY - r.top - 34) + 'px';
        return;
      }
      const dx = e.clientX - was.x;
      const dy = e.clientY - was.y;
      if (ptr.size === 2) {
        const other = [...ptr].find(([k]) => k !== e.pointerId)[1];
        const d0 = Math.hypot(was.x - other.x, was.y - other.y);
        const d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        if (d0 > 0 && d1 > 0) cam.dist = Math.max(12, Math.min(1500, cam.dist * (d0 / d1)));
        pan(dx / 2, dy / 2);
        moved += 10;
      }
      ptr.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptr.size === 1) {
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved < 5) return;
        if (anim) root.cancelAnimationFrame(anim);
        if (e.shiftKey || e.buttons === 2 || e.buttons === 4) pan(dx, dy);
        else {
          cam.yaw -= dx * 0.008;
          cam.pitch = Math.max(-1.3, Math.min(1.3, cam.pitch + dy * 0.008));
        }
      }
      tip.hidden = true;
      paint();
    });
    const release = (e) => {
      if (!ptr.delete(e.pointerId) || ptr.size) return;
      if (moved >= 5 || e.type !== 'pointerup') return;
      if (!pressed) up();
      else if (pressed.z) goto(pressed.z, null);
      else if (pressed.t) { stopPass(); st.time = st.time === pressed.t ? null : pressed.t; draw(true); } else if (pressed.id === st.sel) up();
      else select(pressed.id);
    };
    svg.addEventListener('pointerup', release);
    svg.addEventListener('pointercancel', release);
    svg.addEventListener('pointerleave', () => { tip.hidden = true; });
    stage.addEventListener('mouseleave', () => { armed = false; });
    svg.addEventListener('wheel', (e) => {
      if (!e.ctrlKey && !e.metaKey && !armed) {
        hint.hidden = false;
        root.clearTimeout(hint._t);
        hint._t = root.setTimeout(() => { hint.hidden = true; }, 1400);
        return;
      }
      e.preventDefault();
      dolly(Math.exp(e.deltaY * 0.0014));
    }, { passive: false });
    svg.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const k = e.key;
      const rot = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[k];
      if (rot) {
        cam.yaw += rot[0];
        cam.pitch = Math.max(-1.3, Math.min(1.3, cam.pitch + rot[1]));
        paint();
      } else if (k === '+' || k === '=') dolly(0.85);
      else if (k === '-') dolly(1.18);
      else if (k === '0') { st.time = null; goto(null, null); } else if (k === 'Escape' && (st.sel || st.zone || st.time != null)) up();
      else if (/^[fа]$/i.test(k) && fs) fs.toggle();
      else return;
      e.preventDefault();
    });
    el.addEventListener('toggle', () => {
      pref.open = el.open;
      save();
      if (el.open) {
        size();
        build();
        cam = home();
        draw(true);
      } else stopPass();
    });
    let ro = null;
    let lw = 0;
    if (root.ResizeObserver) {
      ro = new root.ResizeObserver(() => {
        const w = stage.clientWidth;
        if (!el.open || Math.abs(w - lw) < 4) return;
        lw = w;
        size();
        build();
        fly(home(), true);
      });
      ro.observe(stage);
    }
    return {
      el,
      update: (key) => {
        const q = V.phaseOfKey(key, U());
        if (q && q.phase !== 'up' && !st.sel) { st.phase = q.phase; st.n = Math.min(q.t, U() - 1); }
        if (el.open) draw(true);
      },
      destroy: () => { stopPass(); if (ro) ro.disconnect(); if (anim) root.cancelAnimationFrame(anim); },
    };
  }

  MC.transformer3D = { CAM: { FOV, YAW, PITCH }, scene, path, terms, passStages, corners, mount, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
