/* =====================================================================================
 * Тренажёр «Нейронная сеть» — «Полная расшифровка»: один шаг обучения на листе (MC.nnSheet).
 * Данные — sheet(p, lang, t) плагина архитектуры (MC.nnArch.dense.sheet): блоки A–E, пункты с формулами.
 *
 *   Вид       — «Весь лист» (все блоки подряд, у блока — рисунок сети своей фазы), «По блокам» (вкладки A–E),
 *               «По шагам» (один пункт: ← → или кнопки, рисунок выделяет слой, нейрон и рёбра пункта).
 *   Запись    — «Матрицы и поэлементно» | «Матрицы» | «Поэлементно».
 *   Итерация  — при нескольких шагах обучения: t = 0, 1, …
 *   Закрыто   — пункт, чей шаг ленты ученик ещё не решил: виден заголовок и «Показать пункт». Показ (и «Раскрыть всё»)
 *               помечает шаг подсмотренным (st.seen) — как «Показать ответ», это снимает звезду.
 *   Настройки — mc:nn-sheet {view, form, open}.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const H = (...a) => MC.h(...a);
  const STR = {
    ru: {
      title: 'Полная расшифровка: шаг обучения на одном листе',
      hint: 'Каждое число задачи — формулой, матрицами и поэлементно, с подставленными числами. Пункты шагов, которые вы ещё не решили, закрыты.',
      view: 'Вид', views: { all: 'Весь лист', blocks: 'По блокам', steps: 'По шагам' },
      form: 'Запись', forms: { both: 'Матрицы и поэлементно', m: 'Матрицы', e: 'Поэлементно' },
      iter: 'Шаг обучения', item: (n) => 'Пункт ' + n, of: (k, n) => 'Пункт ' + k + ' из ' + n,
      prev: 'Назад', next: 'Дальше', keys: '← → — соседний пункт',
      closed: (s) => 'Закрыто: откроется, когда вы решите шаг «' + s + '».', openOne: 'Показать пункт', openAll: (n) => 'Раскрыть всё (' + n + ')',
      openWarn: 'Показанный пункт выдаёт ответ шага: шаг будет отмечен как подсмотренный (минус звезда).',
      allOpen: 'Все пункты открыты.', tagM: 'матрицы', tagE: 'поэлементно', ask: 'Спросить наставника о пункте',
      askText: (b, n, ttl) => 'Объясни пункт ' + n + ' («' + ttl + '») блока ' + b + ' полной расшифровки: откуда каждое число и почему так.',
    },
    en: {
      title: 'Full decoding: one training step on a single sheet',
      hint: 'Every number of the problem — by a formula, in matrices and elementwise, with the numbers substituted. Items of steps you have not solved yet are closed.',
      view: 'View', views: { all: 'Whole sheet', blocks: 'By blocks', steps: 'Item by item' },
      form: 'Notation', forms: { both: 'Matrices and elementwise', m: 'Matrices', e: 'Elementwise' },
      iter: 'Training step', item: (n) => 'Item ' + n, of: (k, n) => 'Item ' + k + ' of ' + n,
      prev: 'Back', next: 'Next', keys: '← → — the neighbouring item',
      closed: (s) => 'Closed: it opens when you solve the step “' + s + '”.', openOne: 'Show the item', openAll: (n) => 'Open everything (' + n + ')',
      openWarn: 'A shown item gives away the answer of its step: the step will be marked as peeked (one star less).',
      allOpen: 'All items are open.', tagM: 'matrices', tagE: 'elementwise', ask: 'Ask the tutor about the item',
      askText: (b, n, ttl) => 'Explain item ' + n + ' (“' + ttl + '”) of block ' + b + ' of the full decoding: where every number comes from and why.',
    },
    uz: {
      title: 'To‘liq ochib berish: o‘qitish qadami bitta varaqda',
      hint: 'Masalaning har bir soni — formula bilan, matritsalarda va elementlab, sonlar qo‘yilgan holda. Siz hali yechmagan qadamlarning bandlari yopiq.',
      view: 'Ko‘rinish', views: { all: 'Butun varaq', blocks: 'Bloklar bo‘yicha', steps: 'Qadamma-qadam' },
      form: 'Yozuv', forms: { both: 'Matritsa va elementlab', m: 'Matritsa', e: 'Elementlab' },
      iter: 'O‘qitish qadami', item: (n) => n + '-band', of: (k, n) => n + ' tadan ' + k + '-band',
      prev: 'Orqaga', next: 'Keyingi', keys: '← → — qo‘shni band',
      closed: (s) => 'Yopiq: «' + s + '» qadamini yechsangiz ochiladi.', openOne: 'Bandni ko‘rsatish', openAll: (n) => 'Hammasini ochish (' + n + ')',
      openWarn: 'Ko‘rsatilgan band qadam javobini ochadi: qadam ko‘rib olingan deb belgilanadi (bitta yulduz kam).',
      allOpen: 'Barcha bandlar ochiq.', tagM: 'matritsa', tagE: 'elementlab', ask: 'Band haqida ustozdan so‘rash',
      askText: (b, n, ttl) => 'To‘liq ochib berishning ' + b + ' blokidagi ' + n + '-bandni («' + ttl + '») tushuntir: har bir son qayerdan va nega shunday.',
    },
  };
  const VIEWS = ['all', 'blocks', 'steps'];
  const FORMS = ['both', 'm', 'e'];

  function mount(p, o = {}) {
    const lang = o.lang || MC.lang || 'ru';
    const G = o.G || MC.nnTrainer._pure;
    const A = (MC.nnArch || {})[p.kind];
    if (!A || !A.sheet || o.exam) return null;
    // плагин может назвать лист по-своему (A.sheetTX) и не иметь итераций обучения (A.single)
    const S = Object.assign({}, STR[lang] || STR.ru, A.sheetTX ? A.sheetTX[lang] || A.sheetTX.ru : null);
    const pref = Object.assign({ view: 'all', form: 'both', open: true }, MC.storage.get('nn-sheet', {}) || {});
    if (!VIEWS.includes(pref.view)) pref.view = 'all';
    if (!FORMS.includes(pref.form)) pref.form = 'both';
    const savePref = () => MC.storage.set('nn-sheet', pref);
    const ui = { t: 0, block: 0, step: 0 };
    const el = H('details', { class: 'nn-sheet' });
    if (pref.open) el.open = true;
    const sum = H('summary', { class: 'nn-sheet-sum' }, H('span', { class: 'nn-sheet-t' }, S.title));
    const intro = H('p', { class: 'nn-sheet-hint tr-note-small' }, S.hint);
    const bar = H('div', { class: 'nn-sheet-bar' });
    const body = H('div', { class: 'nn-sheet-body', tabindex: '-1' });
    el.append(sum, H('div', { class: 'nn-sheet-in' }, intro, bar, body));
    el.addEventListener('toggle', () => {
      pref.open = el.open;
      savePref();
      if (el.open) render();
    });

    const U = () => (A.single ? 1 : Math.max(1, G.updatesOf(p)));
    const planOf = () => {
      const m = new Map();
      G.plan(p, o.mode || 'guided', lang).forEach((s) => m.set(s.key, s));
      return m;
    };
    const seg = (label, keys, names, cur, on) => {
      const box = H('div', { class: 'tr-seg', role: 'radiogroup', 'aria-label': label }, keys.map((k) => {
        const b = H('button', { type: 'button', role: 'radio', 'aria-checked': String(k === cur), 'data-k': String(k) }, names[k] != null ? names[k] : String(k));
        b.addEventListener('click', () => on(k));
        return b;
      }));
      return H('div', { class: 'nn-sheet-ctl' }, H('span', { class: 'tr-label' }, label), box);
    };
    const tex = (src) => {
      const d = H('div', { class: 'nn-eq' });
      MC.math.set(d, src, true);
      return d;
    };
    const rich = (tag, cls, text) => {
      const e = H(tag, { class: cls }, text);
      MC.math.render(e);
      return e;
    };

    /** Лист итерации: пункты с номерами, закрыт ли пункт и каким шагом. */
    function model() {
      const sh = A.sheet(p, lang, ui.t, G.KIT);
      const plan = planOf();
      const st = G.stOf(p);
      const open = (k) => !plan.has(k) || !!st.ok[k] || !!(st.seen && st.seen[k]);
      let n = 0;
      const flat = [];
      const hasForms = sh.blocks.some((b) => b.items.some((it) => it.lines.some((l) => l.form)));
      const blocks = sh.blocks.map((b) => {
        const items = [];
        for (const it of b.items) {
          let lines = it.lines;
          if (pref.form !== 'both') {
            lines = it.lines.filter((l) => !l.form || l.form === pref.form);
            if (!lines.length) continue;
          }
          const shut = it.steps.filter((k) => !open(k));
          const forms = new Set(it.lines.map((l) => l.form).filter(Boolean));
          const x = { it, lines, n: ++n, block: b, shut, stepTitle: shut.length ? (plan.get(shut[0]) || {}).title || shut[0] : '', tag: forms.size === 1 ? [...forms][0] : '' };
          items.push(x);
          flat.push(x);
        }
        return { b, items };
      }).filter((x) => x.items.length);
      return { blocks, flat, forms: hasForms };
    }

    function netFor(phase, hl) {
      const V = o.views || MC.nnViews; // рисунок архитектуры: Dense — MC.nnViews, свёрточная — MC.cnnViews
      if (!V) return null;
      const box = H('div', { class: 'nn-net-wrap nn-sheet-net' });
      box.append(V.netSvg(p, ui.t, phase, { lang, known: V.knownFn(p, o.mode, lang), hl, width: Math.min(ui.w, 860) }));
      return box;
    }

    function itemEl(x) {
      const head = H('div', { class: 'nn-item-h' },
        H('span', { class: 'nn-item-n' }, String(x.n)),
        rich('span', 'nn-item-t', x.it.title),
        x.tag && pref.form === 'both' ? H('span', { class: 'tr-tag nn-item-tag' }, x.tag === 'm' ? S.tagM : S.tagE) : null);
      const li = H('li', { class: 'nn-item' + (x.shut.length ? ' shut' : ''), 'data-n': String(x.n) }, head);
      if (x.shut.length) {
        const b = MC.ui.button(S.openOne, { small: true, icon: 'eye' });
        b.title = S.openWarn;
        b.addEventListener('click', () => { if (o.reveal) o.reveal(x.shut); render(); });
        li.append(H('div', { class: 'nn-item-shut' }, rich('span', null, S.closed(x.stepTitle)), b));
        return li;
      }
      const lines = H('div', { class: 'nn-item-l' });
      for (const l of x.lines) {
        // text: true — строка-пояснение со вставками $…$, иначе — выключная формула
        const txt = typeof l.text === 'string' ? l.text : l.tex;
        const e0 = l.text ? (sym ? MC.nnSym.rich('p', 'nn-item-txt', txt, sym) : rich('p', 'nn-item-txt', txt)) : l.tex ? (sym ? MC.nnSym.tex(l.tex, true, sym) : tex(l.tex)) : null;
        if (!e0) continue;
        lines.append(e0);
        // «Подробнее» у каждой строки: выкладки по шагам, обозначения, понятия «Математической базы»
        if (MC.nnBase) MC.nnBase.attach(e0, typeof l.text === 'string' || !l.text ? l : { text: l.tex, c: l.c, more: l.more }, { lang, ask: o.ask, sym });
      }
      li.append(lines);
      if (o.ask) {
        const a = H('button', { type: 'button', class: 'tr-link nn-item-ask' }, MC.ui.icon('chat'), S.ask);
        a.addEventListener('click', () => o.ask(S.askText(x.block.key, x.n, String(x.it.title).replace(/\$/g, ''))));
        li.append(a);
      }
      return li;
    }

    function blockEl(B) {
      const sec = H('section', { class: 'nn-block', 'data-block': B.b.key },
        H('h4', { class: 'nn-block-h' }, H('span', { class: 'nn-block-k' }, B.b.key), rich('span', null, B.b.title)));
      if (B.b.graph) {
        const g = netFor(B.b.graph, null);
        if (g) sec.append(g);
      }
      sec.append(H('ol', { class: 'nn-items' }, B.items.map(itemEl)));
      return sec;
    }

    function renderBar(M) {
      const parts = [
        seg(S.view, VIEWS, S.views, pref.view, (k) => { pref.view = k; savePref(); render(); }),
      ];
      if (M.forms) parts.push(seg(S.form, FORMS, S.forms, pref.form, (k) => { pref.form = k; savePref(); ui.step = 0; render(); }));
      const n = U();
      if (n > 1) parts.push(seg(S.iter, Array.from({ length: n }, (_, k) => k), {}, ui.t, (k) => { ui.t = k; ui.step = 0; render(); }));
      const shut = [...new Set(M.flat.flatMap((x) => x.shut))];
      if (shut.length) {
        const b = MC.ui.button(S.openAll(M.flat.filter((x) => x.shut.length).length), { small: true, icon: 'eye' });
        b.title = S.openWarn;
        b.addEventListener('click', () => { if (o.reveal) o.reveal(shut); render(); });
        parts.push(H('div', { class: 'nn-sheet-ctl' }, b));
      }
      if (MC.nnBase) parts.push(H('div', { class: 'nn-sheet-ctl' }, MC.nnBase.indexButton(lang, { ask: o.ask })));
      if (MC.nnSym) parts.push(H('p', { class: 'nn-sym-hint' }, (MC.nnSym.TXT[lang] || MC.nnSym.TXT.ru).hint));
      bar.replaceChildren(...parts);
    }

    let sym = null;
    let dirty = true; // лист устарел: перерисовать, когда он рядом с экраном
    /** Контекст кликабельных величин (MC.nnSym): задача, итерация листа, что уже открыто. */
    function symOf() {
      if (!MC.nnSym) return null;
      const plan = planOf();
      const st = G.stOf(p);
      return {
        p, t: ui.t, lang, K: G.KIT,
        isOpen: (k) => !plan.has(k) || !!st.ok[k] || !!(st.seen && st.seen[k]),
        reveal: o.reveal ? (keys) => { o.reveal(keys); render(); } : null,
        stepTitle: (k) => (plan.get(k) || {}).title || k,
        ask: o.ask,
      };
    }
    function render() {
      if (!el.open) return;
      dirty = false;
      ui.w = body.clientWidth || el.clientWidth || 720; // один замер на весь лист: каждый заставляет браузер считать раскладку
      if (ui.t > U() - 1) ui.t = U() - 1;
      sym = symOf();
      const M = model();
      renderBar(M);
      if (pref.view === 'all') {
        body.replaceChildren(...M.blocks.map(blockEl));
      } else if (pref.view === 'blocks') {
        if (ui.block > M.blocks.length - 1) ui.block = 0;
        const tabs = H('div', { class: 'nn-tabs', role: 'tablist' }, M.blocks.map((B, k) => {
          const b = H('button', { type: 'button', role: 'tab', class: 'nn-tab', 'aria-selected': String(k === ui.block) }, H('b', null, B.b.key), ' ', rich('span', null, B.b.title));
          b.addEventListener('click', () => { ui.block = k; render(); });
          return b;
        }));
        body.replaceChildren(tabs, blockEl(M.blocks[ui.block]));
      } else {
        const N = M.flat.length;
        if (ui.step > N - 1) ui.step = N - 1;
        if (ui.step < 0) ui.step = 0;
        const x = M.flat[ui.step];
        const prev = MC.ui.button(S.prev, { small: true, icon: 'back' });
        const next = MC.ui.button(S.next, { small: true, icon: 'arrow' });
        prev.disabled = ui.step <= 0;
        next.disabled = ui.step >= N - 1;
        prev.addEventListener('click', () => go(-1));
        next.addEventListener('click', () => go(1));
        const dots = H('div', { class: 'nn-dots', 'aria-hidden': 'true' }, M.flat.map((y, k) => {
          const d = H('button', { type: 'button', tabindex: '-1', class: 'nn-dot' + (k === ui.step ? ' on' : '') + (y.shut.length ? ' shut' : ''), title: S.item(y.n) });
          d.addEventListener('click', () => { ui.step = k; render(); });
          return d;
        }));
        const hl = x.it.hl || null;
        const phase = (hl && hl.phase) || x.block.graph || 'fw';
        body.replaceChildren(
          H('div', { class: 'nn-stepnav' }, prev, H('span', { class: 'nn-of', 'aria-live': 'polite' }, S.of(ui.step + 1, N)), next, H('small', { class: 'tr-note-small' }, S.keys)),
          dots,
          H('h4', { class: 'nn-block-h' }, H('span', { class: 'nn-block-k' }, x.block.key), rich('span', null, x.block.title)),
          netFor(phase, hl) || H('span'),
          H('ol', { class: 'nn-items one' }, itemEl(x)));
      }
    }
    function go(d) {
      ui.step += d;
      render();
      const f = body.querySelector('.nn-stepnav button:not([disabled])');
      if (f) body.focus({ preventScroll: true });
    }
    body.addEventListener('keydown', (e) => {
      if (pref.view !== 'steps' || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    });
    // большой лист рисуется долго, поэтому обновления одного кадра складываются в одно, а лист вдали от экрана ждёт прокрутки
    let near = !root.IntersectionObserver;
    let frame = 0;
    const flush = () => { frame = 0; if (dirty && near && el.isConnected) render(); };
    const soon = () => { if (!frame) frame = root.requestAnimationFrame(flush); };
    let io = null;
    if (root.IntersectionObserver) {
      io = new root.IntersectionObserver((es) => { near = es[es.length - 1].isIntersecting; if (near && dirty) soon(); }, { rootMargin: '800px 0px' });
      io.observe(el);
    }
    soon();
    let ro = null;
    let lastW = 0;
    if (root.ResizeObserver) {
      ro = new root.ResizeObserver(() => {
        const w = body.clientWidth;
        if (w && Math.abs(w - lastW) > 60) {
          const first = !lastW;
          lastW = w;
          if (!first) { dirty = true; soon(); }
        }
      });
      ro.observe(body);
    }
    return {
      el,
      update(key) {
        const m = /_(\d+)$/.exec(String(key || ''));
        if (m && +m[1] < U()) ui.t = +m[1];
        dirty = true;
        soon();
      },
      destroy() { if (ro) ro.disconnect(); if (io) io.disconnect(); if (frame) root.cancelAnimationFrame(frame); },
    };
  }

  MC.nnSheet = { mount, STR };
})(typeof window !== 'undefined' ? window : globalThis);
