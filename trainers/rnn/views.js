/* =====================================================================================
 * Тренажёр «Рекуррентная сеть» — рисунок развёрнутой сети (MC.rnnViews). Числа — из модели величин (MC.rnnQ),
 * нерешённое — «?». Клетки HTML, а не SVG: выделяются, читаются с экрана, ходят по Tab, на узком экране
 * столбцы шагов времени становятся строками.
 *
 *   netSvg(p, n, phase, o) — один шаг обучения n: слева общие параметры U, W, b, V, c (одни на все шаги времени), справа
 *     столбец на шаг времени — снизу вход x_t, выше z_t и h_t, ещё выше ответ и потери; между столбцами — память W.
 *     Фазы: fw — прямой проход, bw — производные потерь (стрелки назад), up — параметры до и после шага, re — проверка с
 *     новыми параметрами. o: {lang, known, hl: {stage, time}, sel: id величины, onSelect, width}.
 *   inspector(p, o)        — разбор выбранной клетки: что это, откуда (формула буквами и числами), в обратном проходе — и
 *     производная; величины в формулах кликабельны (MC.nnSym), «Подробнее» — MC.nnBase.
 *   mount(host, p, o)      — рисунок карточки задачи: фазы, шаг обучения, «Проход по времени» (← ▶ →), разбор.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC || (root.MC = {});
  const H = (...a) => MC.h(...a);
  const PHASES = ['fw', 'bw', 'up', 're'];
  const TXT = {
    ru: {
      kicker: 'Рисунок', title: 'Рекуррентная сеть, развёрнутая по времени', phase: { fw: 'Прямой проход', bw: 'Обратный проход', up: 'Обновление', re: 'Проверка' },
      phaseHint: {
        fw: 'Слева направо — время, снизу вверх — от входа к ответу. Состояние $\\mathbf h_t$ переходит в следующий столбец через $W$. Цвет клетки — знак и величина числа.',
        bw: 'Справа налево: в каждой клетке — производная потерь по ней. Полоска под столбцом — длина ошибки $\\delta_t$: видно, сколько её дошло до ранних шагов.',
        up: 'Новые параметры: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$. Ячейка одна, поэтому и новые $U$, $W$, $\\mathbf b$ одни на все шаги времени.',
        re: 'Та же последовательность, новые параметры: прямой проход заново. Сравните потери с прежними.',
      },
      iter: 'Шаг обучения', iterN: (n) => 'n = ' + n, unknown: '«?» — число шага, который вы ещё не решили.',
      pickHint: 'Щёлкните любую клетку — подсветится всё, что с ней связано, а ниже откроется разбор с формулой.',
      shared: 'Общие параметры', sharedN: (T) => 'одни на все ' + T + ' шага времени', before: 'Было', after: 'Стало', time: (t) => 'шаг ' + t, start: 'начало', mem: 'память',
      rows: { x: 'вход', z: 'сумма', h: 'состояние', o: 'до активации', yh: 'ответ', y: 'верно', L: 'потери', gx: 'данные', d: 'ошибка' }, dlen: (v) => 'длина ошибки: ' + v,
      play: 'Проход по времени', playHint: { fw: 'Состояние переходит от шага к шагу слева направо.', bw: 'Ошибка возвращается от последнего шага к первому.' }, prev: 'Предыдущий шаг времени', next: 'Следующий шаг времени', start2: 'Пустить', pause: 'Пауза',
      close: 'Закрыть разбор', ask: 'Спросить наставника', val: 'Прямой проход', grad: 'Обратный проход', upd: 'Обновление', parts: 'Из чего складывается', used: 'Где используется',
      askText: (what) => 'Объясни подробно величину $' + what + '$ в рекуррентной сети этой задачи: что она значит, откуда берётся и как посчитана.',
      closed: (s) => 'Числа откроются, когда вы решите шаг «' + s + '».', show: 'Показать', showWarn: 'Шаг станет подсмотренным (минус звезда)',
    },
    en: {
      kicker: 'Figure', title: 'The recurrent network unrolled in time', phase: { fw: 'Forward pass', bw: 'Backward pass', up: 'Update', re: 'Check' },
      phaseHint: {
        fw: 'Left to right is time, bottom to top is from the input to the answer. The state $\\mathbf h_t$ goes to the next column through $W$. The cell colour is the sign and size of the number.',
        bw: 'Right to left: every cell holds the derivative of the loss with respect to it. The bar under a column is the length of the error $\\delta_t$: it shows how much of it reached the early steps.',
        up: 'New parameters: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$. There is one cell, so the new $U$, $W$, $\\mathbf b$ are the same for all time steps too.',
        re: 'The same sequence, new parameters: a forward pass again. Compare the loss with the old one.',
      },
      iter: 'Training step', iterN: (n) => 'n = ' + n, unknown: '“?” — a number of a step you have not solved yet.',
      pickHint: 'Click any cell — everything connected to it lights up, and a breakdown with the formula opens below.',
      shared: 'Shared parameters', sharedN: (T) => 'the same for all ' + T + ' time steps', before: 'Before', after: 'After', time: (t) => 'step ' + t, start: 'start', mem: 'memory',
      rows: { x: 'input', z: 'sum', h: 'state', o: 'before activation', yh: 'answer', y: 'correct', L: 'loss', gx: 'data', d: 'error' }, dlen: (v) => 'length of the error: ' + v,
      play: 'Walk through time', playHint: { fw: 'The state goes from step to step, left to right.', bw: 'The error returns from the last step to the first.' }, prev: 'Previous time step', next: 'Next time step', start2: 'Play', pause: 'Pause',
      close: 'Close the breakdown', ask: 'Ask the tutor', val: 'Forward pass', grad: 'Backward pass', upd: 'Update', parts: 'What it is made of', used: 'Where it is used',
      askText: (what) => 'Explain in detail the quantity $' + what + '$ in the recurrent network of this problem: what it means, where it comes from and how it is computed.',
      closed: (s) => 'The numbers open once you solve the step “' + s + '”.', show: 'Show', showWarn: 'The step will be marked as peeked (one star less)',
    },
    uz: {
      kicker: 'Rasm', title: 'Vaqt bo‘yicha yoyilgan rekurrent tarmoq', phase: { fw: 'To‘g‘ri o‘tish', bw: 'Teskari o‘tish', up: 'Yangilash', re: 'Tekshiruv' },
      phaseHint: {
        fw: 'Chapdan o‘ngga — vaqt, pastdan yuqoriga — kirishdan javobga. $\\mathbf h_t$ holat $W$ orqali keyingi ustunga o‘tadi. Katak rangi — sonning ishorasi va kattaligi.',
        bw: 'O‘ngdan chapga: har bir katakda — yo‘qotishning u bo‘yicha hosilasi. Ustun ostidagi chiziq — $\\delta_t$ xato uzunligi: undan qanchasi dastlabki qadamlarga yetgani ko‘rinadi.',
        up: 'Yangi parametrlar: $\\theta + (-\\eta\\,\\partial L/\\partial\\theta)$. Yacheyka bitta, shuning uchun yangi $U$, $W$, $\\mathbf b$ ham barcha vaqt qadamlari uchun bitta.',
        re: 'O‘sha ketma-ketlik, yangi parametrlar: to‘g‘ri o‘tish qaytadan. Yo‘qotishni avvalgisi bilan solishtiring.',
      },
      iter: 'O‘qitish qadami', iterN: (n) => 'n = ' + n, unknown: '«?» — siz hali yechmagan qadam soni.',
      pickHint: 'Istalgan katakni bosing — u bilan bog‘liq hamma narsa yoritiladi, pastda formulali tahlil ochiladi.',
      shared: 'Umumiy parametrlar', sharedN: (T) => 'barcha ' + T + ' vaqt qadami uchun bitta', before: 'Oldin', after: 'Keyin', time: (t) => t + '-qadam', start: 'boshi', mem: 'xotira',
      rows: { x: 'kirish', z: 'yig‘indi', h: 'holat', o: 'aktivatsiyagacha', yh: 'javob', y: 'to‘g‘risi', L: 'yo‘qotish', gx: 'ma’lumot', d: 'xato' }, dlen: (v) => 'xato uzunligi: ' + v,
      play: 'Vaqt bo‘ylab yurish', playHint: { fw: 'Holat qadamdan qadamga chapdan o‘ngga o‘tadi.', bw: 'Xato oxirgi qadamdan birinchisiga qaytadi.' }, prev: 'Oldingi vaqt qadami', next: 'Keyingi vaqt qadami', start2: 'Boshlash', pause: 'Pauza',
      close: 'Tahlilni yopish', ask: 'Ustozdan so‘rash', val: 'To‘g‘ri o‘tish', grad: 'Teskari o‘tish', upd: 'Yangilash', parts: 'Nimalardan tuzilgan', used: 'Qayerda ishlatiladi',
      askText: (what) => 'Shu masaladagi rekurrent tarmoqning $' + what + '$ kattaligini batafsil tushuntir: u nimani anglatadi, qayerdan olinadi va qanday hisoblangan.',
      closed: (s) => 'Sonlar siz «' + s + '» qadamini yechganingizda ochiladi.', show: 'Ko‘rsatish', showWarn: 'Qadam ko‘rib olingan deb belgilanadi (bitta yulduz kam)',
    },
  };
  const TX = (lang) => TXT[lang] || TXT.ru;
  /** Величины задачи: простая ячейка — MC.rnnQ, LSTM и GRU — MC.gatedQ; их рисунок — MC.gatedViews (gviews.js). */
  const Q = (p) => (p.kind === 'rnn' ? MC.rnnQ : MC.gatedQ);
  const GV = (p) => (p.kind === 'rnn' ? null : MC.gatedViews);
  const coreOf = () => (MC.rnnTrainer && MC.rnnTrainer._pure) || MC.bpTrainer._pure;
  const J = (n) => Array.from({ length: n }, (_, k) => k + 1);

  /** Решён ли шаг: ключ не из ленты задачи — виден. Подсмотренный шаг (st.seen) тоже открыт. */
  function knownFn(p, mode, lang) {
    const G = coreOf();
    const st = G.stOf(p);
    const keys = new Set(G.plan(p, mode || 'guided', lang).map((s) => s.key));
    const open = (key) => !!st.ok[key] || !!(st.seen && st.seen[key]);
    return (key) => {
      if (!key || keys.has(key)) return !key || open(key);
      // шага нет в задаче (без обновления): новые параметры выдали бы градиент — они открыты вместе с ним
      const m = /^([a-z]+)\d*_(\d+)$/.exec(key);
      const n = m ? +m[2] - (/^u[a-z]$/.test(m[1]) ? 0 : 1) : -1;
      const grads = GV(p) ? MC.gated.CELL[p.kind].gates.map((g) => 'g' + g) : ['gu'];
      return grads.concat('gv').map((k) => k + '_' + n).every((k) => !keys.has(k) || open(k));
    };
  }
  /** Фаза и шаг обучения рисунка по ключу шага ленты (s2_0, b1_0, gu_0, uh_0, loss_1…; у вентилей — g2_0, e1_0, gf_0, uf_0). */
  function phaseOfKey(key, U) {
    const m = /^([a-z]+)(\d*)_(\d+)$/.exec(String(key || ''));
    if (!m) return null;
    const n = +m[3];
    const time = m[2] ? +m[2] : null;
    if (/^u[a-z]$/.test(m[1])) return { phase: 'up', t: n, time };
    if (['o', 'dy', 'b', 'e', 'cl'].includes(m[1]) || /^g[a-z]$/.test(m[1])) return { phase: 'bw', t: n, time };
    if (n > 0 && n >= U) return { phase: 're', t: n - 1, time };
    return { phase: 'fw', t: n, time };
  }
  /** Величины, связанные с id: входы формулы и те, в чьи формулы она входит. */
  function related(p, id, n = 0) {
    const M = Q(p).modelOf(p, n);
    if (!id || !M.BY[id]) return new Set();
    return new Set([...(M.BY[id].in || []), ...(M.uses[id] || [])]);
  }

  /** Число величины в фазе: {v, key} — значение (fw, re) или производная (bw); key — шаг ленты, который его открывает. */
  function valueOf(M, id, grad) {
    const x = M.BY[id];
    return grad ? { v: M.bar[id], key: x.bar } : { v: M.g[id], key: x.fw };
  }

  function netSvg(p, n, phase, o = {}) {
    if (GV(p)) return GV(p).netSvg(p, n, phase, o);
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = coreOf();
    const known = o.known || (() => true);
    const grad = phase === 'bw';
    const M = Q(p).modelOf(p, phase === 're' ? n + 1 : n);
    const d = M.dm;
    const N = M.N;
    const sel = o.sel && M.BY[o.sel] ? o.sel : null;
    const rel = related(p, sel, n);
    const live = typeof o.onSelect === 'function';
    const fmt = (v) => G.num(v, lang, Math.abs(v) >= 100 ? 1 : v && Math.abs(v) < 0.001 ? 5 : 3);
    const big = (Mx, ids, g) => Math.max(1e-9, ...ids.map((id) => Math.abs(valueOf(Mx, id, g).v)));
    const cell = (Mx, id, g, scale, extra) => {
      const q = valueOf(Mx, id, g);
      const show = known(q.key);
      const cls = ['cn-c'];
      if (!show) cls.push('unk');
      else if (q.v > 0) cls.push('pos');
      else if (q.v < 0) cls.push('neg');
      if (rel.has(id)) cls.push('rel');
      if (id === sel) cls.push('sel');
      if (extra) cls.push(extra);
      const a = { class: cls.join(' '), style: '--a:' + (show ? Math.min(1, Math.abs(q.v) / scale) : 0).toFixed(3), 'data-cid': id };
      if (live) Object.assign(a, { tabindex: '0', role: 'button', 'aria-pressed': String(id === sel), 'aria-label': Mx.BY[id].nm.b + (Mx.BY[id].nm.sub ? ' ' + Mx.BY[id].nm.sub : '') + ' = ' + (show ? fmt(q.v) : '?') });
      const e = H('span', a, show ? fmt(q.v) : '?');
      if (live) {
        e.addEventListener('click', () => o.onSelect(id));
        e.addEventListener('keydown', (ev) => {
          if (ev.key !== 'Enter' && ev.key !== ' ') return;
          ev.preventDefault();
          o.onSelect(id);
        });
      }
      return e;
    };
    const lab = (tx) => H('span', { class: 'cn-gl' }, MC.fig.rich(tx));
    const grid = (Mx, rows, g) => {
      const sc = big(Mx, [].concat(...rows), g);
      return H('div', { class: 'cn-g', style: '--cols:' + rows[0].length }, ...rows.flatMap((r) => r.map((id) => cell(Mx, id, g, sc))));
    };
    const dl = (tx) => (grad ? '\\partial L/\\partial ' + tx : tx);
    const E = (T) => Q(p).elems(d, T);
    /** Панель общих параметров. */
    const params = (Mx, g, title, sub) => {
      const Nx = Mx.N;
      const t0 = Mx.t;
      const hl = o.hl && (o.hl.stage === 'p' || (o.hl.stage === 'o' && phase === 'up'));
      const block = (T, tx) => H('div', { class: 'cn-gb' }, lab('$' + dl(tx) + '$'), grid(Mx, E(T), g));
      return H('div', { class: 'rn-par' + (hl ? ' hl' : '') },
        H('div', { class: 'cn-sh' }, title, sub ? H('span', { class: 'rn-sub' }, sub) : null),
        H('div', { class: 'rn-pb' }, block('U', Nx.UM(t0)), block('W', Nx.WM(t0)), block('B', Nx.bV(t0)), block('V', Nx.VM(t0)), block('C', Nx.cV(t0))));
    };
    const box = H('div', { class: 'rn-net', role: 'group', 'aria-label': X.title + ': ' + X.phase[phase] });
    if (phase === 'up') {
      const M2 = Q(p).modelOf(p, n + 1);
      box.classList.add('up');
      box.append(params(M, false, X.before), H('span', { class: 'cn-arr', 'aria-hidden': 'true' }, '→'), params(M2, false, X.after, X.sharedN(d.T)));
      return box;
    }
    const W = o.width || 720;
    const inCol = (t) => Math.max(d.nI, d.nH, d.outs.includes(t) ? d.nO * (grad ? 1 : 2) : 0) * 48 + 20;
    const need = d.nH * 48 + 20 + J(d.T).reduce((q, t) => q + inCol(t) + 34, 0);
    const vert = need > W;
    const ids = (role, t, k) => J(k).map((i) => role + '.' + t + '.' + i);
    const all = (role, k) => big(M, [].concat(...(role === 'yh' || role === 'o' ? d.outs : J(d.T)).map((t) => ids(role, t, k))), grad && role !== 'x');
    const sc = { x: all('x', d.nI), z: all('z', d.nH), h: Math.max(all('h', d.nH), big(M, ids('h', 0, d.nH), grad)), yh: all('yh', d.nO) };
    const row = (cls, name, tx, cells) => H('div', { class: 'rn-row ' + cls, title: name }, H('span', { class: 'rn-rl' }, MC.fig.rich('$' + tx + '$'), H('i', null, name)), H('div', { class: 'rn-cs' }, ...cells));
    const hlAt = (stage, t) => (o.hl && o.hl.stage === stage && (o.hl.time == null || o.hl.time === t) ? ' hl' : '');
    const norm = (t) => Math.sqrt(ids('z', t, d.nH).reduce((q, id) => q + M.bar[id] ** 2, 0));
    const nMax = Math.max(1e-12, ...J(d.T).map(norm));
    const strip = H('div', { class: 'rn-strip' + (vert ? ' vert' : '') });
    strip.append(H('div', { class: 'rn-t zero' }, H('div', { class: 'cn-sh' }, X.start), row('h', X.rows.h, dl(N.hV(0, M.t)), ids('h', 0, d.nH).map((id) => cell(M, id, grad, sc.h)))));
    J(d.T).forEach((t) => {
      strip.append(H('span', { class: 'rn-arr' + (grad ? ' bw' : '') + hlAt('h', t), 'aria-hidden': 'true' }, H('i', null, MC.fig.rich('$' + N.WM(M.t) + (grad && d.nH > 1 ? '^{\\mathsf T}' : '') + '$')), H('b', null, vert ? (grad ? '↑' : '↓') : grad ? '←' : '→')));
      const rows = [];
      // у входа в обратном проходе — сами данные: их производную задача не спрашивает
      rows.push(row('x' + hlAt('x', t), grad ? X.rows.gx : X.rows.x, N.xV(t), ids('x', t, d.nI).map((id) => cell(M, id, false, sc.x, grad ? 'plain' : ''))));
      rows.push(row('z' + hlAt('h', t), grad ? X.rows.d : X.rows.z, grad ? N.dV(t, M.t) : N.zV(t, M.t), ids('z', t, d.nH).map((id) => cell(M, id, grad, sc.z))));
      rows.push(row('h' + hlAt('h', t), X.rows.h, dl(N.hV(t, M.t)), ids('h', t, d.nH).map((id) => cell(M, id, grad, sc.h))));
      if (d.outs.includes(t)) {
        const o1 = M.lin ? 'yh' : 'o';
        if (grad) rows.push(row('o' + hlAt('o', t), X.rows.d, N.dOV(t, M.t), ids(o1, t, d.nO).map((id) => cell(M, id, true, big(M, ids(o1, t, d.nO), true)))));
        else {
          if (!M.lin) rows.push(row('o' + hlAt('o', t), X.rows.o, N.oV(t, M.t), ids('o', t, d.nO).map((id) => cell(M, id, false, big(M, ids('o', t, d.nO), false)))));
          rows.push(row('yh' + hlAt('o', t), X.rows.yh, N.yhV(t, M.t), ids('yh', t, d.nO).map((id) => cell(M, id, false, sc.yh))));
          rows.push(row('y', X.rows.y, N.yV(t), ids('y', t, d.nO).map((id) => cell(M, id, false, sc.yh, 'plain'))));
          const L = d.all ? 'Lt.' + t : 'L';
          rows.push(row('L' + hlAt('L', t), X.rows.L, M.BY[L].tex, [cell(M, L, false, 1e9, 'loss')]));
        }
      }
      const col = H('div', { class: 'rn-t' + (o.time === t ? ' now' : '') + (o.hl && o.hl.time === t ? ' hl' : ''), 'data-t': String(t) }, H('div', { class: 'cn-sh' }, X.time(t)), ...rows);
      if (grad) {
        const ok = ids('z', t, d.nH).every((id) => known(M.BY[id].bar)) && J(d.T).every((q) => known('b' + q + '_' + M.t));
        col.append(H('div', { class: 'rn-bar' + (ok ? '' : ' unk'), title: X.dlen(ok ? fmt(norm(t)) : '?') }, H('i', { style: '--w:' + (ok ? (norm(t) / nMax).toFixed(4) : 0) })));
      }
      strip.append(col);
    });
    const parts = [params(M, grad, X.shared, X.sharedN(d.T)), strip];
    if (d.all && !grad) parts.push(H('div', { class: 'rn-sum' + (o.hl && o.hl.stage === 'L' && o.hl.time == null ? ' hl' : '') }, lab('$' + N.LT(M.t) + ' = ' + d.outs.map((t) => N.LtT(t, M.t)).join(' + ') + '$'), cell(M, 'L', false, 1e9, 'loss')));
    box.append(...parts);
    return box;
  }

  /* =================================================================================
   * Разбор клетки
   * ================================================================================= */
  function inspector(p, o) {
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = coreOf();
    const el = H('section', { class: 'nn-insp', 'aria-live': 'polite', hidden: '', tabindex: '-1' });
    function render(id, n, phase, pick) {
      const M = id && Q(p).modelOf(p, phase === 're' ? n + 1 : n);
      if (!id || !M.BY[id]) {
        el.hidden = true;
        el.replaceChildren();
        return;
      }
      const nn = M.t;
      const plan = new Map(G.plan(p, o.mode || 'guided', lang).map((s) => [s.key, s]));
      const st = G.stOf(p);
      const open = (k) => !k || !plan.has(k) || !!st.ok[k] || !!(st.seen && st.seen[k]);
      const again = () => render(id, n, phase, pick);
      const sym = { p, t: nn, lang, K: G.KIT, isOpen: open, reveal: o.reveal ? (keys) => { o.reveal(keys); again(); } : null, stepTitle: (k) => (plan.get(k) || {}).title || k, ask: o.ask };
      const keys = [[id + '@' + nn, X.val]];
      if (phase === 'bw' && id !== 'L') keys.push(['g.' + id + '@' + nn, X.grad]);
      if (phase === 'up' && M.BY[id].kind === 'param') keys.push(['g.' + id + '@' + nn, X.grad], [id + '@' + (nn + 1), X.upd]);
      const infos = keys.map(([k, h]) => [Q(p).info(p, k, lang, G.KIT), h]).filter(([D]) => D);
      const D0 = infos[0][0];
      const lastD = phase === 'bw' && infos[1] ? infos[1][0] : D0;
      const close = MC.ui.button('', { small: true, icon: 'close', title: X.close });
      close.classList.add('nn-insp-x');
      close.setAttribute('aria-label', X.close);
      close.addEventListener('click', () => pick(null));
      const title = MC.nnSym.renderInto(H('h4', { class: 'nn-insp-title' }), lastD.name + (open(lastD.step) ? ' = ' + lastD.value : ''), false, sym);
      const head = H('div', { class: 'nn-insp-h' }, H('div', { class: 'nn-insp-ht' }, H('span', { class: 'nn-insp-k' }, lastD.kind + ' · ' + X.iter + ' ' + X.iterN(nn)), title), close);
      const tools = H('div', { class: 'nn-insp-tools' });
      if (o.ask) {
        const b = MC.ui.button(X.ask, { small: true, icon: 'chat' });
        b.addEventListener('click', () => o.ask(X.askText(lastD.name)));
        tools.append(b);
      }
      if (MC.nnBase) tools.append(MC.nnBase.indexButton(lang, { ask: o.ask }));
      const body = H('div', { class: 'nn-insp-b' });
      infos.forEach(([D, h], k) => {
        const det = H('details', { class: 'nn-isec', open: '' }, H('summary', { class: 'nn-isec-h' }, infos.length > 1 ? h : D.kind));
        const inn = H('div', { class: 'nn-isec-b' });
        inn.append(MC.nnSym.rich('p', 'nn-item-txt', D.what, sym));
        const shut = !open(D.step);
        D.from.forEach((f, i) => {
          if (shut && i > 0) return;
          const e = MC.nnSym.tex(shut ? f.replace(/ = [^=]*\\cdot.*$/, '') : f, true, sym);
          inn.append(e);
          if (MC.nnBase) MC.nnBase.attach(e, { tex: f, c: i ? [] : D.concepts }, { lang, ask: o.ask, sym });
        });
        D.notes.forEach((t) => inn.append(MC.nnSym.rich('p', 'nn-item-txt', t, sym)));
        if (shut) {
          const ttl = (plan.get(D.step) || {}).title || D.step;
          const b = o.reveal ? MC.ui.button(X.show, { small: true, icon: 'eye', title: X.showWarn }) : null;
          if (b) b.addEventListener('click', () => { o.reveal([D.step]); again(); });
          inn.append(H('div', { class: 'nn-item-shut' }, MC.fig.rich(X.closed(ttl)), b));
        }
        // связанные клетки: щелчок выбирает их на рисунке
        const chips = (label, list) => {
          const ks = list.map((q) => Q(p).parse(q)).filter((q) => q.n === nn && M.BY[q.id] && q.id !== id);
          const uniq = [...new Set(ks.map((q) => q.id))];
          if (!uniq.length) return null;
          return H('div', { class: 'nn-sym-sec' }, H('span', { class: 'tr-label' }, label), H('div', { class: 'nn-sym-chips' }, uniq.map((q) => {
            const b = H('button', { type: 'button', class: 'nn-sym-chip' });
            b.append(MC.nnSym.renderInto(H('span'), M.BY[q].tex, false, null));
            b.addEventListener('click', () => pick(q));
            return b;
          })));
        };
        if (k === 0) [chips(X.parts, D.parts), chips(X.used, D.used)].forEach((c) => c && inn.append(c));
        det.append(inn);
        body.append(det);
      });
      el.replaceChildren(head, tools, H('p', { class: 'nn-sym-hint' }, (MC.nnSym.TXT[lang] || MC.nnSym.TXT.ru).hint), body);
      el.hidden = false;
    }
    return { el, render };
  }

  /* =================================================================================
   * Рисунок карточки
   * ================================================================================= */
  function mount(host, p, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const X = TX(lang);
    const G = coreOf();
    const gt = GV(p);
    const d = gt ? MC.gated.dims(p[p.kind]) : MC.nnArch.rnn.dims(p.rnn);
    const gx = gt ? gt.TXT[MC.gated.L3(lang)] : null;
    const el = H('div', { class: 'nn-fig cn-fig' });
    host.replaceChildren(el);
    const fig = MC.fig.shell(el, { kicker: X.kicker, title: gx ? gx.title[p.kind] : X.title });
    const U = () => Math.max(1, G.updatesOf(p));
    const pref = MC.storage.get('rnn-view', {}) || {};
    let phase = PHASES.includes(pref.phase) ? pref.phase : 'fw';
    let n = 0;
    let sel = null;
    let time = null;
    let timer = null;
    const seg = H('div', { class: 'tr-seg nn-phase', role: 'radiogroup', 'aria-label': X.title }, PHASES.map((k) => {
      const b = H('button', { type: 'button', role: 'radio', 'data-ph': k, 'aria-checked': String(k === phase) }, X.phase[k]);
      b.addEventListener('click', () => { phase = k; time = null; stop(); MC.storage.set('rnn-view', { phase }); draw(); });
      return b;
    }));
    const iterBox = H('div', { class: 'tr-seg nn-iter', role: 'radiogroup', 'aria-label': X.iter });
    const wrap = H('div', { class: 'nn-net-wrap rn-net-wrap' });
    const insp = inspector(p, o);
    const btn = (icon, title, on) => {
      const b = MC.ui.button('', { small: true, icon, title });
      b.setAttribute('aria-label', title);
      b.addEventListener('click', on);
      return b;
    };
    /** Проход по времени: в прямом — t растёт, в обратном — убывает; выбранной становится первая клетка шага. */
    function walk(dd) {
      if (phase === 'up') phase = 'fw';
      const back = phase === 'bw';
      const dir = back ? -dd : dd;
      time = time == null ? (dir > 0 ? 1 : d.T) : ((time - 1 + dir + d.T) % d.T) + 1;
      sel = (back && !gt ? 'z.' : 'h.') + time + '.1';
      draw();
    }
    const last = () => time === (phase === 'bw' ? 1 : d.T);
    function stop() {
      if (timer) root.clearInterval(timer);
      timer = null;
      playB.replaceChildren(MC.ui.icon('play'));
      playB.setAttribute('aria-label', X.start2);
      playB.title = X.start2;
    }
    const prevB = btn('back', X.prev, () => { stop(); walk(-1); });
    const nextB = btn('arrow', X.next, () => { stop(); walk(1); });
    const playB = btn('play', X.start2, () => {
      if (timer) return stop();
      if (last()) time = null;
      walk(1);
      if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
      timer = root.setInterval(() => (!el.isConnected || last() ? stop() : walk(1)), 1500);
      playB.replaceChildren(MC.ui.icon('pause'));
      playB.setAttribute('aria-label', X.pause);
      playB.title = X.pause;
      return undefined;
    });
    const hint = H('span', { class: 'cn-win-h' });
    const bar = H('div', { class: 'cn-win', role: 'toolbar', 'aria-label': X.play }, H('span', { class: 'tr-label' }, X.play), prevB, playB, nextB, hint);
    fig.plot.append(wrap);
    fig.controls.append(H('div', { class: 'nn-fig-ctl' }, seg, iterBox), bar);
    el.append(insp.el);
    insp.el.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') choose(null); });
    function choose(id) {
      stop();
      sel = id === sel ? null : id;
      const m = /^[a-zA-Z]+\.(\d+)\.\d+$/.exec(sel || '');
      if (gt) time = m && +m[1] ? +m[1] : time; // у вентилей открытый момент остаётся на месте
      else time = m && /^(x|z|h|o|yh|y)\./.test(sel) && +m[1] ? +m[1] : null;
      draw();
    }
    function draw(netOnly) {
      n = Math.min(n, U() - 1);
      seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.ph === phase)));
      iterBox.hidden = U() < 2;
      iterBox.replaceChildren(...J(U()).map((k) => {
        const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(k - 1 === n) }, X.iterN(k - 1));
        b.addEventListener('click', () => { n = k - 1; draw(); });
        return b;
      }));
      const ae = root.document.activeElement;
      const focused = ae && ae.getAttribute && wrap.contains(ae) ? ae.getAttribute('data-cid') : null;
      wrap.replaceChildren(netSvg(p, n, phase, { lang, known: knownFn(p, o.mode, lang), width: wrap.clientWidth || host.clientWidth || 720, sel, time, onSelect: choose, onTime: (t) => { stop(); time = t; draw(); } }));
      if (focused) {
        const f = wrap.querySelector('[data-cid="' + focused + '"]');
        if (f) f.focus({ preventScroll: true });
      }
      fig.note.replaceChildren(MC.fig.rich((gx ? gx.hint[phase][p.kind] || gx.hint[phase] : X.phaseHint[phase]) + ' ' + X.unknown + ' ' + X.pickHint));
      bar.hidden = phase === 'up';
      hint.textContent = X.playHint[phase === 'bw' ? 'bw' : 'fw'];
      if (!netOnly) insp.render(sel, n, phase, choose);
    }
    draw();
    let ro = null;
    let lastW = 0;
    if (root.ResizeObserver) {
      ro = new root.ResizeObserver(() => {
        const w = wrap.clientWidth;
        if (Math.abs(w - lastW) > 40) {
          lastW = w;
          draw(true);
        }
      });
      ro.observe(wrap);
    }
    return {
      update(key) {
        const q = phaseOfKey(key, U());
        if (q) {
          phase = q.phase;
          n = Math.min(q.t, U() - 1);
          time = q.time;
        }
        draw();
      },
      select(id) { sel = id; draw(); },
      destroy() {
        stop();
        if (ro) ro.disconnect();
      },
    };
  }

  MC.rnnViews = { mount, netSvg, inspector, knownFn, phaseOfKey, related, valueOf, PHASES, TXT };
})(typeof window !== 'undefined' ? window : globalThis);
