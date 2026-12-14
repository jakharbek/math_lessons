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

  function netSvg(p, t, phase, o = {}) {
    const A = archOf(p);
    const G = coreOf();
    const lang = o.lang || MC.lang || 'ru';
    const g = A.graph(p, t, phase, G.KIT, lang);
    const known = o.known || (() => true);
    const hl = o.hl || null;
    const W = Math.max(300, Math.min(960, o.width || 720));
    const vert = W < 520;
    const nc = g.cols.length;
    const rows = Math.max(...g.cols.map((c) => c.length));
    const R = vert ? 20 : 24;
    const pos = [];
    let Wg;
    let Hg;
    if (vert) {
      const pitch = 150;
      Wg = W;
      Hg = 70 + pitch * (nc - 1) + 60;
      g.cols.forEach((c, ci) => {
        const slot = (W - 20) / c.length;
        pos.push(c.map((_, i) => ({ x: 10 + (i + 0.5) * slot, y: 46 + ci * pitch })));
      });
    } else {
      const pitch = 118;
      Hg = 56 + pitch * rows + 10;
      const gap = Math.max(190, (W - 180) / Math.max(1, nc - 1));
      Wg = Math.round(180 + gap * (nc - 1));
      g.cols.forEach((c, ci) => pos.push(c.map((_, i) => ({ x: 90 + ci * gap, y: 40 + (Hg - 40) * (i + 0.5) / c.length }))));
    }
    const svg = SV('svg', { class: 'nn-net' + (vert ? ' vert' : '') + ' ph-' + phase, viewBox: '0 0 ' + Wg + ' ' + Hg, role: 'img', 'aria-label': TX(lang).aria(TX(lang).phase[phase]) });
    if (!vert) svg.style.minWidth = Math.min(Wg, 520) + 'px';
    const r1 = (x) => Math.round(x * 10) / 10;
    const isHl = (l, i) => hl && hl.layer === l && (!hl.node || hl.node === i);
    const edgeHl = (e) => {
      if (!hl || !hl.edges) return false;
      if (hl.edges === 'in') return e.l === hl.layer && (!hl.node || hl.node === e.i);
      return e.l === hl.layer + 1 && (!hl.node || hl.node === e.j);
    };
    const dim = !!(hl && hl.layer != null);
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
      const on = edgeHl(e);
      svg.appendChild(SV('path', { class: 'nn-edge' + (e.zero ? ' zero' : '') + (phase === 'bw' ? ' back' : '') + (on ? ' hl' : dim ? ' dim' : ''), d: 'M' + r1(A0[0]) + ' ' + r1(A0[1]) + 'L' + r1(B0[0]) + ' ' + r1(B0[1]) }));
      const k = keyOf(phase, 'edge', e.l, t, g.Ln);
      const txt = known(k) ? e.text : '?';
      // подпись — ближе к нейрону-приёмнику; входы одного нейрона расходятся по длине ребра
      const nIn = g.cols[e.l - 1].length;
      let f = vert ? 0.62 : 0.68 - 0.3 * ((e.j - 1) / Math.max(1, nIn - 1)) * (nIn > 1 ? 1 : 0);
      if (nIn === 1) f = 0.55;
      let x = A0[0] + (B0[0] - A0[0]) * f;
      let y = A0[1] + (B0[1] - A0[1]) * f;
      const wd = 6.6 * txt.length + 8;
      const box = () => ({ x0: x - wd / 2, x1: x + wd / 2, y0: y - 9, y1: y + 6 });
      const hit = (q) => { const b0 = box(); return b0.x0 < q.x1 && b0.x1 > q.x0 && b0.y0 < q.y1 && b0.y1 > q.y0; };
      for (let s = 0; s < 10 && placed.some(hit); s++) {
        f = Math.max(0.2, Math.min(0.85, f + (s % 2 ? -0.08 : 0.08) * (s + 1)));
        x = A0[0] + (B0[0] - A0[0]) * f;
        y = A0[1] + (B0[1] - A0[1]) * f;
      }
      placed.push(box());
      labels.push(SV('text', { class: 'nn-elabel' + (phase === 'bw' ? ' back' : phase === 'up' ? ' up' : '') + (txt === '?' ? ' unk' : '') + (on ? ' hl' : dim ? ' dim' : ''), x: r1(x), y: r1(y + 4), 'text-anchor': 'middle' }, txt));
    }
    // нейроны
    g.cols.forEach((c, l) => c.forEach((nd, i0) => {
      const { x, y } = pos[l][i0];
      const on = isHl(l, i0 + 1);
      const gg = SV('g', { class: 'nn-node ' + nd.kind + (on ? ' hl' : dim ? ' dim' : '') });
      gg.appendChild(SV('circle', { cx: r1(x), cy: r1(y), r: R }));
      gg.appendChild(SV('text', { class: 'nn-name', x: r1(x), y: r1(y + 4.5), 'text-anchor': 'middle' }, nd.name));
      const k = keyOf(phase, 'node', l, t, g.Ln);
      const kv = known(k);
      const val = kv ? nd.value : '?';
      const below = [phase === 'bw' && l > 0 ? '= ' + val : '= ' + val];
      if (nd.sub && phase !== 'bw') below.push(kv ? nd.sub : 'z = ?');
      below.forEach((s, k2) => gg.appendChild(SV('text', { class: 'nn-val' + (k2 ? ' sub' : '') + (phase === 'bw' && l > 0 ? ' back' : '') + (s.includes('?') ? ' unk' : ''), x: r1(x), y: r1(y + R + 15 + 13 * k2), 'text-anchor': 'middle' }, s)));
      if (nd.bias && phase !== 'bw') {
        const kb = keyOf(phase, 'bias', l, t, g.Ln);
        const bs = known(kb) ? nd.bias : 'b = ?';
        gg.appendChild(SV('text', { class: 'nn-bias' + (phase === 'up' ? ' up' : ''), x: r1(x), y: r1(y - R - 7), 'text-anchor': 'middle' }, bs));
      }
      if (nd.note) gg.appendChild(SV('text', { class: 'nn-note', x: r1(vert ? x : l === 0 ? x - R - 8 : x + R + 8), y: r1(vert ? y - R - 20 : y + 4), 'text-anchor': vert ? 'middle' : l === 0 ? 'end' : 'start' }, nd.note));
      svg.appendChild(gg);
    }));
    labels.forEach((x) => svg.appendChild(x));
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
    const seg = H('div', { class: 'tr-seg nn-phase', role: 'radiogroup', 'aria-label': X.title }, PHASES.map((k) => {
      const b = H('button', { type: 'button', role: 'radio', 'data-ph': k, 'aria-checked': String(k === phase) }, X.phase[k]);
      b.addEventListener('click', () => { phase = k; MC.storage.set('nn-view', { phase }); draw(); });
      return b;
    }));
    const iterBox = H('div', { class: 'tr-seg nn-iter', role: 'radiogroup', 'aria-label': X.iter });
    const note = fig.note;
    const wrap = H('div', { class: 'nn-net-wrap' });
    fig.plot.append(wrap);
    fig.controls.append(H('div', { class: 'nn-fig-ctl' }, seg, iterBox));
    function draw() {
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
      wrap.replaceChildren(netSvg(p, t, phase, { lang, known, width: wrap.clientWidth || host.clientWidth || 720 }));
      note.replaceChildren(MC.fig.rich(X.phaseHint[phase] + ' ' + X.unknown));
      MC.math.render(note);
    }
    draw();
    let ro = null;
    let lastW = 0;
    if (root.ResizeObserver) {
      ro = new root.ResizeObserver(() => {
        const w = wrap.clientWidth;
        if (Math.abs(w - lastW) > 40) { lastW = w; draw(); }
      });
      ro.observe(wrap);
    }
    return {
      update(key) {
        const q = phaseOfKey(key, U());
        if (q) { phase = q.phase; t = Math.min(q.t, U() - 1); }
        draw();
      },
      destroy() { if (ro) ro.disconnect(); },
    };
  }

  MC.nnViews = { mount, netSvg, keyOf, knownFn, phaseOfKey, PHASES, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
