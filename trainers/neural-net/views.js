/* =====================================================================================
 * Тренажёр «Нейронная сеть» — рисунок сети (MC.nnViews). Числа берёт из плагина архитектуры (MC.nnArch.dense.graph),
 * показывает только то, что ученик уже нашёл: значение шага, который ещё не решён, — «?».
 *
 *   netSvg(p, t, phase, o) — SVG сети одной итерации: нейроны — кружки по слоям, на рёбрах — веса (fw, re),
 *                            градиенты ∂L/∂W (bw) или новые веса (up); o.known(key) — решён ли шаг ленты,
 *                            o.hl — что выделить ({phase, layer, node?, edges?: in|out}), o.width — ширина места.
 *                            Уже 520 px — слои идут сверху вниз. Подписи рёбер не ложатся друг на друга.
 *   mount(host, p, o)      — рисунок карточки задачи: вкладки «Прямой | Обратный | Обновление | Проверка»,
 *                            итерация, легенда; update(key) — шаг решён, рисунок переходит к его фазе.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const H = (...a) => MC.h(...a);
  const NS = 'http://www.w3.org/2000/svg';
  const SV = (tag, attrs, text) => {
    const e = root.document.createElementNS(NS, tag);
    for (const k in attrs || {}) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  };
  const PHASES = ['fw', 'bw', 'up', 're'];
  const TXT = {
    ru: {
      kicker: 'Рисунок', title: 'Сеть в числах', phase: { fw: 'Прямой проход', bw: 'Обратный проход', up: 'Обновление', re: 'Проверка' },
      phaseHint: {
        fw: 'На рёбрах — веса $w$, у нейронов — $a$ (и $z$, если активация не линейная), сверху — сдвиг $b$.',
        bw: 'У нейронов — ошибки $\\delta = \\partial L/\\partial z$, на рёбрах — градиенты $\\partial L/\\partial w$. Пунктир — нулевой градиент.',
        up: 'На рёбрах — новые веса $w + (-\\eta\\,\\partial L/\\partial w)$, сверху — новые сдвиги.',
        re: 'Тот же пример, новые веса: прямой проход заново. Сравните выход с прежним.',
      },
      iter: 'Шаг обучения', iterN: (t) => 't = ' + t, unknown: '«?» — величина шага, который вы ещё не решили.',
      aria: (ph) => 'Схема сети: ' + ph,
      pick: 'Разобрать', pickHint: 'Щёлкните на рисунке группу слоя, нейрон, связь, значок активации $\\varphi$ или потери $L$ — ниже откроется подробный разбор с формулами и числами этой задачи.',
      pickN: { input: 'Вход', layer: (l, out) => (out ? 'Выходной слой' : 'Скрытый слой ' + l), act: (l, n) => 'Активация' + (n > 1 ? ' ' + l : ''), loss: 'Потери' },
      close: 'Закрыть разбор', ask: 'Спросить наставника', askText: (k, ttl) => 'Объясни подробно элемент сети «' + k + '» (' + ttl + '): что он делает, откуда каждое число и как он влияет на обучение.',
      closed: (s) => 'Откроется, когда вы решите шаг «' + s + '».', openOne: 'Показать', openAll: (n) => 'Показать всё (' + n + ')',
      openWarn: 'Показанный раздел выдаёт ответ шага: шаг будет отмечен как подсмотренный (минус звезда).',
      iterOf: (t) => 'шаг обучения t = ' + t, prevEl: 'Предыдущий элемент', nextEl: 'Следующий элемент', legend: ['$\\varphi(z)$', "$\\varphi'(z)$", 'нейроны'],
    },
    en: {
      kicker: 'Figure', title: 'The network in numbers', phase: { fw: 'Forward pass', bw: 'Backward pass', up: 'Update', re: 'Check' },
      phaseHint: {
        fw: 'Edges carry the weights $w$, neurons show $a$ (and $z$ when the activation is not linear), above is the bias $b$.',
        bw: 'Neurons show the errors $\\delta = \\partial L/\\partial z$, edges carry the gradients $\\partial L/\\partial w$. Dashed — a zero gradient.',
        up: 'Edges carry the new weights $w + (-\\eta\\,\\partial L/\\partial w)$, above are the new biases.',
        re: 'The same example, the new weights: a forward pass again. Compare the output with the old one.',
      },
      iter: 'Training step', iterN: (t) => 't = ' + t, unknown: '“?” — a quantity of a step you have not solved yet.',
      aria: (ph) => 'Network diagram: ' + ph,
      pick: 'Inspect', pickHint: 'Click a layer group, a neuron, a connection, an activation badge $\\varphi$ or the loss $L$ in the figure — a detailed breakdown with the formulas and numbers of this problem opens below.',
      pickN: { input: 'Input', layer: (l, out) => (out ? 'Output layer' : 'Hidden layer ' + l), act: (l, n) => 'Activation' + (n > 1 ? ' ' + l : ''), loss: 'Loss' },
      close: 'Close the breakdown', ask: 'Ask the tutor', askText: (k, ttl) => 'Explain in detail the network element “' + k + '” (' + ttl + '): what it does, where every number comes from and how it affects training.',
      closed: (s) => 'Opens when you solve the step “' + s + '”.', openOne: 'Show', openAll: (n) => 'Show everything (' + n + ')',
      openWarn: 'A shown section gives away the answer of its step: the step will be marked as peeked (one star less).',
      iterOf: (t) => 'training step t = ' + t, prevEl: 'Previous element', nextEl: 'Next element', legend: ['$\\varphi(z)$', "$\\varphi'(z)$", 'neurons'],
    },
    uz: {
      kicker: 'Rasm', title: 'Tarmoq sonlarda', phase: { fw: 'To‘g‘ri o‘tish', bw: 'Teskari o‘tish', up: 'Yangilash', re: 'Tekshiruv' },
      phaseHint: {
        fw: 'Qirralarda — $w$ vaznlar, neyronlarda — $a$ (aktivatsiya chiziqli bo‘lmasa, $z$ ham), tepada — $b$ siljish.',
        bw: 'Neyronlarda — $\\delta = \\partial L/\\partial z$ xatolar, qirralarda — $\\partial L/\\partial w$ gradiyentlar. Punktir — nol gradiyent.',
        up: 'Qirralarda — yangi vaznlar $w + (-\\eta\\,\\partial L/\\partial w)$, tepada — yangi siljishlar.',
        re: 'Xuddi shu namuna, yangi vaznlar: qayta to‘g‘ri o‘tish. Chiqishni avvalgisi bilan solishtiring.',
      },
      iter: 'O‘qitish qadami', iterN: (t) => 't = ' + t, unknown: '«?» — siz hali yechmagan qadam qiymati.',
      aria: (ph) => 'Tarmoq sxemasi: ' + ph,
      pick: 'Tahlil', pickHint: 'Rasmda qatlam guruhini, neyronni, bog‘lanishni, $\\varphi$ aktivatsiya belgisini yoki $L$ yo‘qotishni bosing — pastda shu masala formulalari va sonlari bilan batafsil tahlil ochiladi.',
      pickN: { input: 'Kirish', layer: (l, out) => (out ? 'Chiqish qatlami' : l + '-yashirin qatlam'), act: (l, n) => 'Aktivatsiya' + (n > 1 ? ' ' + l : ''), loss: 'Yo‘qotish' },
      close: 'Tahlilni yopish', ask: 'Ustozdan so‘rash', askText: (k, ttl) => 'Tarmoqning «' + k + '» elementini (' + ttl + ') batafsil tushuntir: u nima qiladi, har bir son qayerdan va o‘qitishga qanday ta’sir qiladi.',
      closed: (s) => '«' + s + '» qadamini yechsangiz ochiladi.', openOne: 'Ko‘rsatish', openAll: (n) => 'Hammasini ko‘rsatish (' + n + ')',
      openWarn: 'Ko‘rsatilgan bo‘lim qadam javobini ochadi: qadam ko‘rib olingan deb belgilanadi (bitta yulduz kam).',
      iterOf: (t) => 'o‘qitish qadami t = ' + t, prevEl: 'Oldingi element', nextEl: 'Keyingi element', legend: ['$\\varphi(z)$', "$\\varphi'(z)$", 'neyronlar'],
    },
  };
  const TX = (lang) => TXT[lang] || TXT.ru;
  const archOf = (p) => (MC.nnArch || {})[p.kind];
  const coreOf = () => (MC.nnTrainer && MC.nnTrainer._pure) || MC.bpTrainer._pure;

  /** Ключ шага ленты, который даёт величину рисунка (null — дано в условии, видно всегда). */
  function keyOf(phase, what, l, t, Ln) {
    if (what === 'node') {
      if (l === 0) return null;
      if (phase === 'bw') return l === Ln ? 'o_' + t : 'd' + l + '_' + t;
      if (phase === 're') return 'f' + l + '_' + (t + 1);
      return 'f' + l + '_' + t;
    }
    if (what === 'edge') {
      if (phase === 'bw') return 'g' + l + '_' + t;
      if (phase === 'up' || phase === 're') return 'u' + l + '_' + t;
      return t > 0 ? 'u' + l + '_' + (t - 1) : null;
    }
    // сдвиг
    if (phase === 'up' || phase === 're') return 'u' + l + '_' + t;
    if (phase === 'bw') return 'g' + l + '_' + t;
    return t > 0 ? 'u' + l + '_' + (t - 1) : null;
  }

  /** Решён ли шаг: ключ не из ленты задачи (проверка вне условия) — виден. */
  function knownFn(p, mode, lang) {
    const G = coreOf();
    const st = G.stOf(p);
    const keys = new Set(G.plan(p, mode || 'guided', lang).map((s) => s.key));
    return (key) => !key || !keys.has(key) || !!st.ok[key] || !!(st.seen && st.seen[key] && st.ok[key]);
  }

  /** Подписи элементов рисунка: заголовки групп, значки активации и потерь. */
  const GROUP = {
    ru: { in: 'Вход', hid: (l) => 'Скрытый слой ' + l, out: 'Выход', loss: 'Потери', lossOf: { mse: 'MSE', bce: 'BCE', ce: 'CE' } },
    en: { in: 'Input', hid: (l) => 'Hidden layer ' + l, out: 'Output', loss: 'Loss', lossOf: { mse: 'MSE', bce: 'BCE', ce: 'CE' } },
    uz: { in: 'Kirish', hid: (l) => l + '-yashirin qatlam', out: 'Chiqish', loss: 'Yo‘qotish', lossOf: { mse: 'MSE', bce: 'BCE', ce: 'CE' } },
  };
  const selKey = (q) => (q ? [q.type, q.l, q.i, q.j].filter((v) => v != null).join(':') : '');

  /**
   * o.sel — выбранный элемент ({type: input | layer | neuron | edge | act | loss, l, i, j}); o.onSelect — щелчок по
   * элементу (группа слоя, нейрон, связь, значок активации, узел потерь), с клавиатуры — Enter и пробел.
   */
  function netSvg(p, t, phase, o = {}) {
    const A = archOf(p);
    const G = coreOf();
    const lang = o.lang || MC.lang || 'ru';
    const GR = GROUP[lang] || GROUP.ru;
    const g = A.graph(p, t, phase, G.KIT, lang);
    const known = o.known || (() => true);
    const hl = o.hl || null;
    const sel = o.sel || null;
    const live = typeof o.onSelect === 'function';
    const W = Math.max(300, Math.min(960, o.width || 720));
    const vert = W < 520;
    const nc = g.cols.length;
    const Ln = nc - 1;
    const rows = Math.max(...g.cols.map((c) => c.length));
    const R = vert ? 20 : 24;
    const pos = [];
    let Wg;
    let Hg;
    let lossAt;
    const bands = [];
    const badgeAt = [];
    if (vert) {
      const pitch = 180;
      Wg = W;
      g.cols.forEach((c, ci) => {
        const slot = (W - 20) / c.length;
        const y = 74 + ci * pitch;
        pos.push(c.map((_, i) => ({ x: 10 + (i + 0.5) * slot, y })));
        bands.push({ x: 4, y: y - R - 44, w: W - 8, h: 2 * R + 92, hx: 12, hy: y - R - 28, anchor: 'start' });
        badgeAt.push({ x: W - 12, y: y - R - 32, anchor: 'end' });
      });
      const yL = 74 + Ln * pitch + R + 48 + 70;
      lossAt = { x: W / 2, y: yL };
      bands.push({ x: 4, y: yL - 50, w: W - 8, h: 104, hx: 12, hy: yL - 34, anchor: 'start' });
      badgeAt.push({ x: W - 12, y: yL - 38, anchor: 'end' });
      Hg = yL + 62;
    } else {
      const pitch = 118;
      const TP = 26;
      const H0 = 56 + pitch * rows + 10;
      Hg = TP + H0 + 34;
      const gap = Math.max(190, (W - 330) / Math.max(1, nc - 1));
      const LG = 160;
      Wg = Math.round(90 + gap * (nc - 1) + LG + 80);
      g.cols.forEach((c, ci) => {
        const x = 90 + ci * gap;
        pos.push(c.map((_, i) => ({ x, y: TP + 40 + (H0 - 40) * (i + 0.5) / c.length })));
        bands.push({ x: x - R - 20, y: 6, w: 2 * R + 40, h: Hg - 12, hx: x, hy: 22, anchor: 'middle' });
        badgeAt.push({ x, y: Hg - 22, anchor: 'middle' });
      });
      const xL = 90 + gap * (nc - 1) + LG;
      lossAt = { x: xL, y: TP + 40 + (H0 - 40) / 2 };
      bands.push({ x: xL - 52, y: 6, w: 104, h: Hg - 12, hx: xL, hy: 22, anchor: 'middle' });
      badgeAt.push({ x: xL, y: Hg - 22, anchor: 'middle' });
    }
    const svg = SV('svg', { class: 'nn-net' + (vert ? ' vert' : '') + ' ph-' + phase + (live ? ' live' : '') + (sel ? ' has-sel' : ''), viewBox: '0 0 ' + Wg + ' ' + Hg, role: live ? 'group' : 'img', 'aria-label': TX(lang).aria(TX(lang).phase[phase]) });
    if (!vert) svg.style.minWidth = Math.min(Wg, 560) + 'px';
    const r1 = (x) => Math.round(x * 10) / 10;
    const isHl = (l, i) => hl && hl.layer === l && (!hl.node || hl.node === i);
    const edgeHl = (e) => {
      if (!hl || !hl.edges) return false;
      if (hl.edges === 'in') return e.l === hl.layer && (!hl.node || hl.node === e.i);
      return e.l === hl.layer + 1 && (!hl.node || hl.node === e.j);
    };
    const dim = !!(hl && hl.layer != null);
    // выбранный элемент: что подсветить вместе с ним
    const S = sel || {};
    const selNode = (l, i) => {
      if (!sel) return false;
      if (S.type === 'input') return l === 0;
      if (S.type === 'layer' || S.type === 'act') return l === S.l;
      if (S.type === 'neuron') return l === S.l && i === S.i;
      if (S.type === 'edge') return (l === S.l && i === S.i) || (l === S.l - 1 && i === S.j);
      if (S.type === 'loss') return l === Ln;
      return false;
    };
    const selEdge = (e) => {
      if (!sel) return false;
      if (S.type === 'layer') return e.l === S.l;
      if (S.type === 'input') return e.l === 1;
      if (S.type === 'neuron') return (e.l === S.l && e.i === S.i) || (e.l === S.l + 1 && e.j === S.i);
      if (S.type === 'edge') return e.l === S.l && e.i === S.i && e.j === S.j;
      return false;
    };
    const fade = !!(sel && (S.type === 'neuron' || S.type === 'edge'));
    const hit = (el, q, label, focus = true) => {
      if (!live) return el;
      el.setAttribute('data-sel', JSON.stringify(q));
      el.classList.add('nn-hit');
      if (selKey(q) === selKey(sel)) el.classList.add('sel');
      if (focus) {
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', label);
        el.setAttribute('aria-pressed', String(selKey(q) === selKey(sel)));
      }
      return el;
    };
    // группы слоёв: рамка и заголовок
    bands.forEach((b, ci) => {
      const isLoss = ci === nc;
      const kind = isLoss ? 'loss' : ci === 0 ? 'in' : ci === Ln ? 'out' : 'hid';
      const name = isLoss ? GR.loss : kind === 'in' ? GR.in : kind === 'out' ? GR.out : GR.hid(ci);
      const q = isLoss ? { type: 'loss' } : ci === 0 ? { type: 'input' } : { type: 'layer', l: ci };
      const gg = SV('g', { class: 'nn-band ' + kind + (sel && ((S.type === 'layer' && S.l === ci) || (S.type === 'input' && ci === 0) || (S.type === 'loss' && isLoss)) ? ' on' : '') });
      gg.appendChild(SV('rect', { x: r1(b.x), y: r1(b.y), width: r1(b.w), height: r1(b.h), rx: 4 }));
      gg.appendChild(SV('text', { class: 'nn-band-h', x: r1(b.hx), y: r1(b.hy), 'text-anchor': b.anchor }, name + (isLoss || ci === 0 ? '' : ' · ' + g.cols[ci].length)));
      svg.appendChild(hit(gg, q, name));
    });
    // рёбра
    const placed = [];
    const labels = [];
    for (const e of g.edges) {
      const a = pos[e.l - 1][e.j - 1];
      const b = pos[e.l][e.i - 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const ux = (b.x - a.x) / len;
      const uy = (b.y - a.y) / len;
      const A0 = [a.x + ux * R, a.y + uy * R];
      const B0 = [b.x - ux * R, b.y - uy * R];
      const on = edgeHl(e) || selEdge(e);
      const d = 'M' + r1(A0[0]) + ' ' + r1(A0[1]) + 'L' + r1(B0[0]) + ' ' + r1(B0[1]);
      svg.appendChild(SV('path', { class: 'nn-edge' + (e.zero ? ' zero' : '') + (phase === 'bw' ? ' back' : '') + (on ? ' hl' : dim || fade ? ' dim' : ''), d }));
      if (live) svg.appendChild(hit(SV('path', { class: 'nn-ehit', d }), { type: 'edge', l: e.l, i: e.i, j: e.j }, '', false));
      const k = keyOf(phase, 'edge', e.l, t, g.Ln);
      const txt = known(k) ? e.text : '?';
      // подпись — ближе к нейрону-приёмнику; входы одного нейрона расходятся по длине ребра
      const nIn = g.cols[e.l - 1].length;
      // на узком — середина промежутка между рамками слоёв (там нет заголовков и значков)
      let f = vert ? 0.5 : 0.68 - 0.3 * ((e.j - 1) / Math.max(1, nIn - 1)) * (nIn > 1 ? 1 : 0);
      if (nIn === 1) f = 0.55;
      let x = A0[0] + (B0[0] - A0[0]) * f;
      let y = A0[1] + (B0[1] - A0[1]) * f;
      const wd = 6.6 * txt.length + 8;
      const box = () => ({ x0: x - wd / 2, x1: x + wd / 2, y0: y - 9, y1: y + 6 });
      const hitBox = (q) => { const b0 = box(); return b0.x0 < q.x1 && b0.x1 > q.x0 && b0.y0 < q.y1 && b0.y1 > q.y0; };
      for (let s = 0; s < 10 && placed.some(hitBox); s++) {
        f = vert ? Math.max(0.36, Math.min(0.64, f + (s % 2 ? -0.07 : 0.07) * (s + 1))) : Math.max(0.2, Math.min(0.85, f + (s % 2 ? -0.08 : 0.08) * (s + 1)));
        x = A0[0] + (B0[0] - A0[0]) * f;
        y = A0[1] + (B0[1] - A0[1]) * f;
      }
      placed.push(box());
      labels.push(SV('text', { class: 'nn-elabel' + (phase === 'bw' ? ' back' : phase === 'up' ? ' up' : '') + (txt === '?' ? ' unk' : '') + (on ? ' hl' : dim || fade ? ' dim' : ''), x: r1(x), y: r1(y + 4), 'text-anchor': 'middle' }, txt));
    }
    // связи выходов с потерями
    const lossOn = !!(sel && S.type === 'loss');
    pos[Ln].forEach((a) => {
      const y0 = vert ? a.y + R + 46 : a.y;
      const x0 = vert ? a.x : a.x + R;
      const x1 = vert ? lossAt.x : lossAt.x - 30;
      const y1 = vert ? lossAt.y - 18 : lossAt.y;
      svg.appendChild(SV('path', { class: 'nn-ledge' + (lossOn ? ' hl' : fade ? ' dim' : ''), d: 'M' + r1(x0) + ' ' + r1(y0) + 'L' + r1(x1) + ' ' + r1(y1) }));
    });
    // нейроны
    g.cols.forEach((c, l) => c.forEach((nd, i0) => {
      const { x, y } = pos[l][i0];
      const on = isHl(l, i0 + 1) || selNode(l, i0 + 1);
      const gg = SV('g', { class: 'nn-node ' + nd.kind + (on ? ' hl' : dim || fade ? ' dim' : '') });
      gg.appendChild(SV('circle', { cx: r1(x), cy: r1(y), r: R }));
      gg.appendChild(SV('text', { class: 'nn-name', x: r1(x), y: r1(y + 4.5), 'text-anchor': 'middle' }, nd.name));
      const k = keyOf(phase, 'node', l, t, g.Ln);
      const kv = known(k);
      const val = kv ? nd.value : '?';
      const below = ['= ' + val];
      if (nd.sub && phase !== 'bw') below.push(kv ? nd.sub : 'z = ?');
      below.forEach((s, k2) => gg.appendChild(SV('text', { class: 'nn-val' + (k2 ? ' sub' : '') + (phase === 'bw' && l > 0 ? ' back' : '') + (s.includes('?') ? ' unk' : ''), x: r1(x), y: r1(y + R + 15 + 13 * k2), 'text-anchor': 'middle' }, s)));
      if (nd.bias && phase !== 'bw') {
        const kb = keyOf(phase, 'bias', l, t, g.Ln);
        const bs = known(kb) ? nd.bias : 'b = ?';
        gg.appendChild(SV('text', { class: 'nn-bias' + (phase === 'up' ? ' up' : ''), x: r1(x), y: r1(y - R - 7), 'text-anchor': 'middle' }, bs));
      }
      if (nd.note) {
        // вход — слева (сверху на узком), выход — под числами: справа идут связи к потерям
        const outN = l === Ln;
        const ny = outN ? y + R + 15 + 13 * below.length : vert ? y - R - 20 : y + 4;
        gg.appendChild(SV('text', { class: 'nn-note', x: r1(outN || vert ? x : x - R - 8), y: r1(ny), 'text-anchor': outN || vert ? 'middle' : 'end' }, nd.note));
      }
      const q = l === 0 ? { type: 'input' } : { type: 'neuron', l, i: i0 + 1 };
      svg.appendChild(hit(gg, q, nd.name + ' ' + (kv ? nd.value : ''), l > 0));
    }));
    // узел потерь
    {
      const kv = known(g.loss.key);
      const gg = SV('g', { class: 'nn-loss' + (lossOn ? ' hl' : fade ? ' dim' : '') });
      gg.appendChild(SV('rect', { x: r1(lossAt.x - 30), y: r1(lossAt.y - 18), width: 60, height: 36, rx: 4 }));
      gg.appendChild(SV('text', { class: 'nn-name', x: r1(lossAt.x), y: r1(lossAt.y + 5), 'text-anchor': 'middle' }, phase === 're' ? 'L⁺' : 'L'));
      gg.appendChild(SV('text', { class: 'nn-val' + (kv ? '' : ' unk'), x: r1(lossAt.x), y: r1(lossAt.y + 18 + 15), 'text-anchor': 'middle' }, '= ' + (kv ? g.loss.value : '?')));
      svg.appendChild(hit(gg, { type: 'loss' }, GR.loss + ' L = ' + (kv ? g.loss.value : '?')));
    }
    // значки активаций слоёв и потерь
    const pill = (at, text, q, cls, label) => {
      const w = 7 * text.length + 18;
      const x0 = at.anchor === 'middle' ? at.x - w / 2 : at.anchor === 'end' ? at.x - w : at.x;
      const gg = SV('g', { class: 'nn-badge ' + cls + (sel && selKey(q) === selKey(sel) ? ' on' : '') });
      gg.appendChild(SV('rect', { x: r1(x0), y: r1(at.y - 10), width: r1(w), height: 20, rx: 10 }));
      gg.appendChild(SV('text', { x: r1(x0 + w / 2), y: r1(at.y + 4), 'text-anchor': 'middle' }, text));
      svg.appendChild(hit(gg, q, label));
    };
    const AN = (A.ACT_NAME && (A.ACT_NAME[lang] || A.ACT_NAME.ru)) || {};
    for (let l = 1; l <= Ln; l++) {
      const nm = AN[g.acts[l - 1]] || g.acts[l - 1];
      pill(badgeAt[l], 'φ' + (Ln > 1 ? String(l).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('') : '') + ' = ' + nm, { type: 'act', l }, 'act', 'φ ' + nm);
    }
    pill(badgeAt[nc], GR.lossOf[g.loss.kind] || g.loss.kind, { type: 'loss' }, 'loss', GR.loss);
    labels.forEach((x) => svg.appendChild(x));
    if (live) {
      const pick = (ev) => {
        const tg = ev.target.closest && ev.target.closest('[data-sel]');
        if (!tg) return;
        ev.preventDefault();
        o.onSelect(JSON.parse(tg.getAttribute('data-sel')));
      };
      svg.addEventListener('click', pick);
      svg.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') pick(ev); });
    }
    return svg;
  }

  /** Фаза и итерация по ключу шага ленты. */
  function phaseOfKey(key, U) {
    const m = /^([a-z]+)(\d*)_(\d+)$/.exec(String(key || ''));
    if (!m) return null;
    const t = +m[3];
    if (m[1] === 'u') return { phase: 'up', t };
    if (m[1] === 'g' || m[1] === 'd' || m[1] === 'o') return { phase: 'bw', t };
    if (t > 0 && t >= U) return { phase: 're', t: t - 1 };
    return { phase: 'fw', t };
  }

  /* =================================================================================
   * Разбор элемента: панель под рисунком (данные — MC.nnInspect.details)
   * ================================================================================= */
  /** График активации: φ и φ′ на отрезке и точки нейронов слоя (z; φ(z)), (z; φ′(z)). */
  function actPlot(host, d, X) {
    const W = Math.max(280, Math.min(560, host.clientWidth || 520));
    const ys = d.f.concat(d.d, [0]);
    let lo = Math.min(...ys);
    let hi = Math.max(...ys);
    const pad = (hi - lo || 1) * 0.08;
    lo -= pad;
    hi += pad;
    const box = H('div', { class: 'nn-iplot' });
    host.append(box);
    const pl = new MC.Plot(box, { width: W, height: 210, x: [d.xs[0], d.xs[d.xs.length - 1]], y: [lo, hi], margin: { l: 44, r: 12, t: 10, b: 26 } });
    const big = Math.max(Math.abs(d.xs[0]), Math.abs(d.xs[d.xs.length - 1])) >= 1000;
    pl.axes({ xLabel: 'z', xCount: big ? Math.max(2, Math.round(W / 140)) : undefined, yCount: Math.abs(hi) >= 1000 || Math.abs(lo) >= 1000 ? 3 : undefined });
    pl.path(d.xs.map((x, k) => [x, d.f[k]]), 'curve accent');
    pl.path(d.xs.map((x, k) => [x, d.d[k]]), 'curve warm dash');
    for (const q of d.pts) {
      pl.seg(q.z, 0, q.z, q.a, 'guide');
      pl.dot(q.z, q.a, 'accent');
      pl.dot(q.z, q.d, 'warm', 4);
      pl.text(q.z, q.a, String(q.i), 'lbl', { dx: 6, dy: -6 });
    }
    const leg = H('div', { class: 'nn-ileg' },
      H('span', { class: 'nn-sw accent' }), MC.fig.rich(d.legend[0]),
      H('span', { class: 'nn-sw warm dash' }), MC.fig.rich(d.legend[1]),
      H('span', { class: 'nn-sw dot' }), MC.fig.rich(d.legend[2]));
    box.append(leg);
    MC.math.render(leg);
  }

  function inspector(p, o) {
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = coreOf();
    const I = MC.nnInspect;
    const el = H('section', { class: 'nn-insp', 'aria-live': 'polite', hidden: '' });
    const openIds = {};
    let last = null;
    const rich = (tag, cls, text) => {
      const e = H(tag, { class: cls }, text);
      MC.math.render(e);
      return e;
    };
    const tex = (src) => {
      const d = H('div', { class: 'nn-eq' });
      MC.math.set(d, src, true);
      return d;
    };
    function render(sel, t, onClose) {
      last = { sel, t, onClose };
      if (!sel || !I) {
        el.hidden = true;
        el.replaceChildren();
        return;
      }
      const D = I.details(p, t, sel, lang, G.KIT);
      if (!D) {
        el.hidden = true;
        return;
      }
      const plan = new Map();
      G.plan(p, o.mode || 'guided', lang).forEach((s0) => plan.set(s0.key, s0));
      const st = G.stOf(p);
      const open = (k) => !plan.has(k) || !!st.ok[k] || !!(st.seen && st.seen[k]);
      // величины в формулах кликабельны: карточка «что это, откуда, из чего, где дальше» (MC.nnSym)
      const sym = MC.nnSym ? {
        p, t, lang, K: G.KIT, isOpen: open,
        reveal: o.reveal ? (keys) => { o.reveal(keys); render(sel, t, onClose); } : null,
        stepTitle: (k) => (plan.get(k) || {}).title || k,
        ask: o.ask,
      } : null;
      const sTex = (src) => (sym ? MC.nnSym.tex(src, true, sym) : tex(src));
      const sRich = (tag, cls, text) => (sym ? MC.nnSym.rich(tag, cls, text, sym) : rich(tag, cls, text));
      const shutAll = [];
      const secs = D.sections.map((sc) => {
        const shut = sc.steps.filter((k) => !open(k));
        shut.forEach((k) => { if (!shutAll.includes(k)) shutAll.push(k); });
        return { sc, shut };
      });
      const close = MC.ui.button('', { small: true, icon: 'close', title: X.close });
      close.classList.add('nn-insp-x');
      close.setAttribute('aria-label', X.close);
      close.addEventListener('click', () => onClose && onClose());
      const head = H('div', { class: 'nn-insp-h' },
        H('div', { class: 'nn-insp-ht' }, H('span', { class: 'nn-insp-k' }, D.kicker + ' · ' + X.iterOf(t)), rich('h4', 'nn-insp-title', D.title)),
        close);
      const chips = H('div', { class: 'nn-insp-chips' }, D.chips.map(([lb, tx]) => {
        const c = H('span', { class: 'nn-chip' }, H('span', { class: 'nn-chip-l' }, lb), H('span', { class: 'nn-chip-v' }));
        if (sym) MC.nnSym.renderInto(c.lastChild, tx, false, sym);
        else MC.math.set(c.lastChild, tx, false);
        return c;
      }));
      const ask = MC.ui.button(X.ask, { small: true, icon: 'chat' });
      ask.addEventListener('click', () => o.ask && o.ask(X.askText(D.kicker, D.title)));
      const tools = H('div', { class: 'nn-insp-tools' }, o.ask ? ask : null, MC.nnBase ? MC.nnBase.indexButton(lang, { ask: o.ask }) : null);
      if (shutAll.length && o.reveal) {
        const all = MC.ui.button(X.openAll(shutAll.length), { small: true, icon: 'eye', title: X.openWarn });
        all.addEventListener('click', () => { o.reveal(shutAll.slice()); render(sel, t, onClose); });
        tools.append(all);
      }
      const body = H('div', { class: 'nn-insp-b' });
      for (const { sc, shut } of secs) {
        const det = H('details', { class: 'nn-isec' + (shut.length ? ' shut' : ''), 'data-id': sc.id });
        det.open = openIds[sc.id] !== false;
        det.addEventListener('toggle', () => { openIds[sc.id] = det.open; });
        det.append(rich('summary', 'nn-isec-h', sc.h));
        const inner = H('div', { class: 'nn-isec-b' });
        if (shut.length) {
          const ttl = (plan.get(shut[0]) || {}).title || shut[0];
          const b = MC.ui.button(X.openOne, { small: true, icon: 'eye', title: X.openWarn });
          b.addEventListener('click', () => { if (o.reveal) o.reveal(shut); render(sel, t, onClose); });
          inner.append(H('div', { class: 'nn-item-shut' }, rich('span', null, X.closed(ttl)), o.reveal ? b : null));
        } else {
          for (const l of sc.lines) {
            if (l.tex || l.text) {
              const e0 = l.tex ? sTex(l.tex) : sRich('p', 'nn-item-txt', l.text);
              inner.append(e0);
              // «Подробнее»: поэлементные выкладки, обозначения и понятия — с раскрытием вглубь (MC.nnBase)
              if (MC.nnBase) MC.nnBase.attach(e0, l, { lang, ask: o.ask, sym });
            }
            else if (l.note) inner.append(sRich('div', 'nn-inote', l.note));
            else if (l.table) {
              const tb = H('table', { class: 'data nn-itab' },
                H('thead', null, H('tr', null, l.table.head.map((h0) => H('th', null, h0)))),
                H('tbody', null, l.table.rows.map((rw) => H('tr', null, rw.map((c) => (sym ? sRich('td', null, c) : H('td', null, c)))))));
              const wrap = H('div', { class: 'table-wrap' }, tb);
              if (!sym) MC.math.render(wrap);
              else wrap.querySelectorAll('thead').forEach((x) => MC.math.render(x));
              inner.append(wrap);
            } else if (l.plot) {
              l.plot.legend = X.legend;
              det.addEventListener('toggle', () => { if (det.open && !inner.querySelector('.nn-iplot')) actPlot(inner, l.plot, X); });
              if (det.open) root.requestAnimationFrame ? root.requestAnimationFrame(() => { if (!inner.querySelector('.nn-iplot')) actPlot(inner, l.plot, X); }) : actPlot(inner, l.plot, X);
            }
          }
        }
        det.append(inner);
        body.append(det);
      }
      el.replaceChildren(head, chips, tools, sym ? H('p', { class: 'nn-sym-hint' }, (MC.nnSym.TXT[lang] || MC.nnSym.TXT.ru).hint) : '', body);
      el.hidden = false;
    }
    return { el, render, refresh() { if (last) render(last.sel, last.t, last.onClose); } };
  }

  function mount(host, p, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = coreOf();
    const el = H('div', { class: 'nn-fig' });
    host.replaceChildren(el);
    const fig = MC.fig.shell(el, { kicker: X.kicker, title: X.title });
    const U = () => Math.max(1, G.updatesOf(p));
    const pref = MC.storage.get('nn-view', {}) || {};
    let phase = PHASES.includes(pref.phase) ? pref.phase : 'fw';
    let t = 0;
    let sel = null;
    const seg = H('div', { class: 'tr-seg nn-phase', role: 'radiogroup', 'aria-label': X.title }, PHASES.map((k) => {
      const b = H('button', { type: 'button', role: 'radio', 'data-ph': k, 'aria-checked': String(k === phase) }, X.phase[k]);
      b.addEventListener('click', () => { phase = k; MC.storage.set('nn-view', { phase }); draw(); });
      return b;
    }));
    const iterBox = H('div', { class: 'tr-seg nn-iter', role: 'radiogroup', 'aria-label': X.iter });
    const note = fig.note;
    const wrap = H('div', { class: 'nn-net-wrap' });
    const insp = MC.nnInspect ? inspector(p, o) : null;
    // быстрый выбор: группы слоёв, активации, потери
    const pickBar = H('div', { class: 'nn-pick', role: 'toolbar', 'aria-label': X.pick });
    const s = p.dense || {};
    const Ln = (s.sizes || [0]).length - 1;
    const picks = [{ type: 'input' }];
    for (let l = 1; l <= Ln; l++) picks.push({ type: 'layer', l });
    for (let l = 1; l <= Ln; l++) picks.push({ type: 'act', l });
    picks.push({ type: 'loss' });
    const pickName = (q) => (q.type === 'input' ? X.pickN.input : q.type === 'layer' ? X.pickN.layer(q.l, q.l === Ln) : q.type === 'act' ? X.pickN.act(q.l, Ln) : X.pickN.loss);
    const all = MC.nnInspect ? MC.nnInspect.targets(p) : [];
    const go = (d) => {
      if (!all.length) return;
      const k = all.findIndex((q) => selKey(q) === selKey(sel));
      choose(all[(k + d + all.length) % all.length], true);
    };
    function choose(q, keep) {
      sel = !keep && sel && selKey(sel) === selKey(q) ? null : q;
      draw();
      if (sel && insp && !keep) {
        const top = insp.el.getBoundingClientRect ? insp.el.getBoundingClientRect().top : 0;
        if (top > (root.innerHeight || 800) - 80 && insp.el.scrollIntoView) insp.el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
    fig.plot.append(wrap);
    fig.controls.append(H('div', { class: 'nn-fig-ctl' }, seg, iterBox));
    if (insp) {
      fig.controls.append(pickBar);
      el.append(insp.el);
      insp.el.addEventListener('keydown', (ev) => {
        if (ev.key === 'Escape') { sel = null; draw(); }
      });
    }
    function drawPick() {
      if (!insp) return;
      const prev = MC.ui.button('', { small: true, icon: 'back', title: X.prevEl });
      prev.setAttribute('aria-label', X.prevEl);
      prev.addEventListener('click', () => go(-1));
      const next = MC.ui.button('', { small: true, icon: 'arrow', title: X.nextEl });
      next.setAttribute('aria-label', X.nextEl);
      next.addEventListener('click', () => go(1));
      pickBar.replaceChildren(H('span', { class: 'tr-label' }, X.pick),
        ...picks.map((q) => {
          const b = H('button', { type: 'button', class: 'nn-pick-b' + (q.type === 'act' ? ' act' : q.type === 'loss' ? ' loss' : ''), 'aria-pressed': String(selKey(q) === selKey(sel)) }, pickName(q));
          b.addEventListener('click', () => choose(q));
          return b;
        }), prev, next);
    }
    function draw(netOnly) {
      const n = U();
      if (t > n - 1) t = n - 1;
      seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.ph === phase)));
      iterBox.hidden = n < 2;
      iterBox.replaceChildren(...Array.from({ length: n }, (_, k) => {
        const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(k === t) }, X.iterN(k));
        b.addEventListener('click', () => { t = k; draw(); });
        return b;
      }));
      const known = knownFn(p, o.mode, lang);
      const focused = root.document && root.document.activeElement && root.document.activeElement.getAttribute && root.document.activeElement.getAttribute('data-sel');
      wrap.replaceChildren(netSvg(p, t, phase, { lang, known, width: wrap.clientWidth || host.clientWidth || 720, sel, onSelect: insp ? (q) => choose(q) : null }));
      if (focused) {
        const f = wrap.querySelector('[data-sel=\'' + focused + '\']');
        if (f && f.focus) f.focus();
      }
      note.replaceChildren(MC.fig.rich(X.phaseHint[phase] + ' ' + X.unknown + (insp ? ' ' + X.pickHint : '')));
      MC.math.render(note);
      drawPick();
      if (insp && !netOnly) insp.render(sel, t, () => { sel = null; draw(); });
    }
    draw();
    let ro = null;
    let lastW = 0;
    if (root.ResizeObserver) {
      ro = new root.ResizeObserver(() => {
        const w = wrap.clientWidth;
        if (Math.abs(w - lastW) > 40) { lastW = w; draw(true); } // только рисунок: раскрытое в разборе остаётся
      });
      ro.observe(wrap);
    }
    return {
      update(key) {
        const q = phaseOfKey(key, U());
        if (q) { phase = q.phase; t = Math.min(q.t, U() - 1); }
        draw();
      },
      select(q) { choose(q, true); },
      destroy() { if (ro) ro.disconnect(); },
    };
  }

  MC.nnViews = { mount, netSvg, keyOf, knownFn, phaseOfKey, selKey, PHASES, TXT, GROUP };
})(typeof window !== 'undefined' ? window : globalThis);
