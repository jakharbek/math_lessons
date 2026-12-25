/* =====================================================================================
 * MC.home — главная страница: шапка, фон-анимация (синус и его многочлены Тейлора),
 * «карта формулы» градиентного спуска, программа курса с поиском, фильтром и прогрессом.
 * Программа строится из MC.course — отдельно её нигде править не нужно.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const H = MC.h;
  const S = MC.svg;
  const doc = root.document;

  const plural = MC.util.plural;
  const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е');

  /* --------------------------------- фон: Тейлор ---------------------------------- */
  /** sin x и многочлены Тейлора T₁, T₃, …, T₂₅: каждый следующий дольше держится за синус. */
  function taylorArt(svg) {
    const W = 1200;
    const Hh = 560;
    const X = 11.5;
    const Y = 3.3;
    const sx = (x) => ((x + X) / (2 * X)) * W;
    const sy = (y) => Hh / 2 - (y / Y) * (Hh / 2);
    const poly = (n) => (x) => {
      let s = 0;
      let term = x; // x^(2k+1)/(2k+1)! со знаком
      for (let k = 0; 2 * k + 1 <= n; k++) {
        s += term;
        term *= (-x * x) / ((2 * k + 2) * (2 * k + 3));
      }
      return s;
    };
    const pathOf = (f) => {
      let d = '';
      let pen = false;
      for (let i = 0; i <= 900; i++) {
        const x = -X + (2 * X * i) / 900;
        const y = f(x);
        if (Math.abs(y) > Y * 1.15) {
          pen = false;
          continue;
        }
        d += (pen ? 'L' : 'M') + sx(x).toFixed(1) + ' ' + sy(y).toFixed(1);
        pen = true;
      }
      return d;
    };
    svg.appendChild(S('line', { class: 'axis', x1: 0, x2: W, y1: Hh / 2, y2: Hh / 2 }));
    const curves = [];
    for (let n = 1; n <= 25; n += 2) curves.push(S('path', { class: 'taylor', d: pathOf(poly(n)) }));
    const sine = S('path', { class: 'sine', d: pathOf(Math.sin) });
    svg.append(...curves, sine);
    [sine, ...curves].forEach((p, i) => {
      const len = Math.ceil(p.getTotalLength ? p.getTotalLength() : 4000);
      p.style.setProperty('--len', len);
      p.style.animationDelay = (i === 0 ? 0.1 : 0.35 + i * 0.16).toFixed(2) + 's';
    });
  }

  /* --------------------------------- карта формулы -------------------------------- */
  const T = MC.T;
  // Подсказки «карты формулы»: доверенная разметка курса, на языке страницы
  const SYMBOL_TEXT = MC.i18n.pick({
    ru: {
      theta: '<b>θ</b> — параметры модели: вектор из тысяч, а то и миллиардов чисел. Как с такими объектами обращаться, рассказывает часть III «Линейная алгебра».',
      minus: '<b>Минус</b>: шагаем против градиента — вниз, к минимуму. Так обучается почти любая модель. Урок 6.1 «Градиент и градиентный спуск».',
      eta: '<b>η</b> — темп обучения (learning rate), длина шага. Слишком большой — спуск разлетается, слишком маленький — ползёт. Урок 6.1.',
      nabla: '<b>∇</b> — градиент: стрелка в сторону самого быстрого роста. Он собран из производных — часть II «Анализ», урок 2.2 «Производная». У нейросети его за один проход назад находит обратное распространение ошибки — часть VIII.',
      loss: '<b>L</b> — функция потерь: одно число, которое говорит, насколько модель ошибается. Откуда берутся MSE и log-loss — часть V «Вероятность».',
      caption: 'Наведите на символ или нажмите на него — покажу, в какой части курса он объясняется.',
    },
    en: {
      theta: '<b>θ</b> — the model parameters: a vector of thousands or even billions of numbers. How to handle such objects is the subject of Part III, “Linear algebra”.',
      minus: '<b>Minus</b>: we step against the gradient — downhill, toward the minimum. Almost every model is trained this way. Lesson 6.1, “The gradient and gradient descent”.',
      eta: '<b>η</b> — the learning rate, the length of the step. Too large and descent blows up, too small and it crawls. Lesson 6.1.',
      nabla: '<b>∇</b> — the gradient: an arrow pointing in the direction of fastest growth. It is built from derivatives — Part II, “Calculus”, lesson 2.2, “The derivative”. For a neural network it is found in one backward pass by backpropagation — Part VIII.',
      loss: '<b>L</b> — the loss function: a single number that says how wrong the model is. Where MSE and log-loss come from — Part V, “Probability”.',
      caption: 'Hover over a symbol or tap it — I will show which part of the course explains it.',
    },
    uz: {
      theta: '<b>θ</b> — model parametrlari: minglab, hatto milliardlab sonlardan iborat vektor. Bunday obyektlar bilan qanday ishlash — III qism, «Chiziqli algebra».',
      minus: '<b>Minus</b>: gradiyentga qarshi — pastga, minimum tomon qadam tashlaymiz. Deyarli har qanday model shunday o‘qitiladi. 6.1-dars, «Gradiyent va gradiyent tushish».',
      eta: '<b>η</b> — o‘rganish tezligi (learning rate), qadam uzunligi. Juda katta bo‘lsa — tushish tarqalib ketadi, juda kichik bo‘lsa — sudraladi. 6.1-dars.',
      nabla: '<b>∇</b> — gradiyent: eng tez o‘sish tomonga qaragan strelka. U hosilalardan yig‘iladi — II qism, «Analiz», 2.2-dars, «Hosila». Neyron tarmoqda uni bitta orqaga o‘tishda xatoni teskari tarqatish topadi — VIII qism.',
      loss: '<b>L</b> — yo‘qotish funksiyasi: model qanchalik adashayotganini bildiruvchi bitta son. MSE va log-loss qayerdan kelib chiqadi — V qism, «Ehtimollik».',
      caption: 'Belgi ustiga olib boring yoki uni bosing — u kursning qaysi qismida tushuntirilishini ko‘rsataman.',
    },
  });
  const SYMBOLS = {
    theta: { part: 'III', lesson: '3.2', html: SYMBOL_TEXT.theta },
    minus: { part: 'VI', lesson: '6.1', html: SYMBOL_TEXT.minus },
    eta: { part: 'VI', lesson: '6.1', html: SYMBOL_TEXT.eta },
    nabla: { part: 'II', lesson: '2.2', html: SYMBOL_TEXT.nabla },
    loss: { part: 'V', lesson: null, html: SYMBOL_TEXT.loss },
  };
  const DEFAULT_CAPTION = SYMBOL_TEXT.caption;

  function formulaMap() {
    const box = doc.getElementById('formula');
    const cap = doc.getElementById('formula-caption');
    if (!box || !cap) return;
    const syms = Array.from(box.querySelectorAll('.sym'));
    let pinned = null;
    const show = (key) => {
      syms.forEach((s) => s.classList.toggle('on', s.dataset.key === key));
      doc.querySelectorAll('.part').forEach((p) => p.classList.toggle('hl', !!key && p.dataset.part === SYMBOLS[key].part));
      if (!key) {
        cap.textContent = DEFAULT_CAPTION;
        return;
      }
      const info = SYMBOLS[key];
      cap.innerHTML = info.html; // доверенная разметка курса
      const l = info.lesson && MC.course.byId(info.lesson);
      if (l && l.status === 'ready') cap.append(' ', H('a', { class: 'ul', href: MC.course.href(l.id, MC.page.rootPath()) }, T.openLesson));
      else cap.append(' ', H('a', { class: 'ul', href: '#part-' + info.part }, T.toProgram));
    };
    syms.forEach((s) => {
      s.addEventListener('mouseenter', () => show(s.dataset.key));
      s.addEventListener('mouseleave', () => show(pinned));
      s.addEventListener('focus', () => show(s.dataset.key));
      s.addEventListener('blur', () => show(pinned));
      s.addEventListener('click', () => {
        pinned = pinned === s.dataset.key ? null : s.dataset.key;
        s.setAttribute('aria-pressed', String(pinned === s.dataset.key));
        syms.forEach((o) => o !== s && o.setAttribute('aria-pressed', 'false'));
        show(pinned);
      });
    });
    show(null);
  }

  /* --------------------------------- программа ------------------------------------ */
  /** Текст с подсветкой найденного (безопасно: только textContent). */
  function highlight(text, q) {
    if (!q) return [text];
    const out = [];
    const low = norm(text);
    let at = 0;
    let k;
    while ((k = low.indexOf(q, at)) >= 0) {
      if (k > at) out.push(text.slice(at, k));
      out.push(H('mark', { class: 'hit' }, text.slice(k, k + q.length)));
      at = k + q.length;
    }
    if (at < text.length) out.push(text.slice(at));
    return out;
  }

  const trainersOf = (l) => (MC.course.trainers || []).filter((t) => !t.parent && (t.lesson === l.id || (t.also || []).includes(l.id)));
  // тренажёры по составляющим темы (parent) — кнопками под общим, у его основного урока
  const partsOf = (l) => (MC.course.trainers || []).filter((t) => t.parent && t.lesson === l.id);
  const articlesOf = (l) => (MC.course.articles || []).filter((a) => a.lesson === l.id || (a.also || []).includes(l.id));

  function program() {
    const list = doc.getElementById('parts');
    const q = doc.getElementById('q');
    const stat = doc.getElementById('stat');
    const empty = doc.getElementById('empty');
    const chips = Array.from(doc.querySelectorAll('#filters .chip'));
    if (!list) return;
    let filter = 'all';

    const matches = (l, query, f) => {
      if (f === 'ready' && l.status !== 'ready') return false;
      if (f === 'done' && !MC.progress.isDone(l.id)) return false;
      if (!query) return true;
      return norm([l.id, l.title, l.summary, l.subtitle, (l.keywords || []).join(' '), (l.extras || []).map((x) => x.title + ' ' + x.summary).join(' '), trainersOf(l).concat(partsOf(l)).map((x) => x.title + ' ' + x.summary).join(' '), articlesOf(l).map((x) => x.title + ' ' + x.summary + ' ' + (x.keywords || []).join(' ')).join(' ')].join(' ')).includes(query);
    };

    const row = (l, query) => {
      const done = MC.progress.isDone(l.id);
      const ready = l.status === 'ready';
      const meta = ready
        ? H('span', { class: 'lm' }, done ? H('span', { class: 'tag done' }, MC.ui.icon('check'), T.passed) : null, T.minutes(l.minutes), MC.ui.icon('arrow', 'go'))
        : H('span', { class: 'lm' }, H('span', { class: 'tag' }, T.soon));
      const inner = [H('span', { class: 'ln' }, l.id), H('span', { class: 'lt' }, H('b', null, highlight(l.title, query)), H('span', null, highlight(l.summary, query))), meta];
      // дополнительные страницы-презентации к теме (пока только на русском) — отдельными строками под основной;
      // у подраздела (например, 1.2.1) вместо «+» показываем его номер
      // у готового урока презентация по той же теме (l.presentation) — первой из этих строк
      const own = ready && l.presentation ? [{ href: l.presentation, title: l.title, summary: T.presentationOf }] : [];
      const extras = MC.lang === 'ru' ? own.concat(l.extras || []).map((x) => H('a', { class: 'lrow ready extra', href: MC.page.rootPath() + x.href },
        H('span', { class: 'ln' }, x.id || '+'), H('span', { class: 'lt' }, H('b', null, highlight(x.title, query)), H('span', null, highlight(x.summary, query))),
        H('span', { class: 'lm' }, H('span', { class: 'tag' }, T.presentation), MC.ui.icon('arrow', 'go')))) : [];
      // статьи к теме — на всех трёх языках, с отметкой «пройдено»
      extras.push(...articlesOf(l).map((x) => H('a', { class: 'lrow ready extra article', href: MC.course.articleHref(x.id, MC.page.rootPath()) },
        H('span', { class: 'ln' }, x.mark || '+'), H('span', { class: 'lt' }, H('b', null, highlight(x.title, query)), H('span', null, highlight(x.summary, query))),
        H('span', { class: 'lm' }, MC.progress.isDone(x.id) ? H('span', { class: 'tag done' }, MC.ui.icon('check'), T.passed) : null, H('span', { class: 'tag' }, T.article), T.minutes(x.minutes), MC.ui.icon('arrow', 'go')))));
      // тренажёры к теме — на всех трёх языках
      extras.push(...trainersOf(l).map((x) => H('a', { class: 'lrow ready extra trainer', href: MC.course.trainerHref(x.id, MC.page.rootPath()) },
        H('span', { class: 'ln' }, x.mark || '∂'), H('span', { class: 'lt' }, H('b', null, highlight(x.title, query)), H('span', null, highlight(x.summary, query))),
        H('span', { class: 'lm' }, H('span', { class: 'tag accent' }, T.trainer), MC.ui.icon('arrow', 'go')))));
      const sub = partsOf(l);
      if (sub.length) {
        extras.push(H('nav', { class: 'lrow-parts', 'aria-label': T.trainerParts }, H('p', null, T.trainerParts), H('div', null, sub.map((x) => H('a', { href: MC.course.trainerHref(x.id, MC.page.rootPath()), title: x.summary },
          H('i', { 'aria-hidden': 'true' }, x.mark), H('span', null, highlight(x.title.replace(/^[^:]+: /, ''), query)))))));
      }
      // урок ещё «скоро», но есть отдельная презентация — строка ведёт на неё
      if (!ready && l.presentation && MC.lang === 'ru') {
        inner[2] = H('span', { class: 'lm' }, H('span', { class: 'tag' }, T.presentation), MC.ui.icon('arrow', 'go'));
        return H('li', null, H('a', { class: 'lrow ready', href: MC.page.rootPath() + l.presentation }, inner), ...extras);
      }
      if (ready) return H('li', null, H('a', { class: 'lrow ready', href: MC.course.href(l.id, MC.page.rootPath()) }, inner), ...extras);
      return H('li', null, H('div', { class: 'lrow soon', 'aria-disabled': 'true' }, inner), ...extras);
    };

    // часть-разбор учебника (p.book): без поиска и фильтра — оглавление книги, как у автора; иначе — список уроков
    const bookOrList = (p, ls, query) => {
      const toc = p.book && (MC.lang === 'ru' || (MC.course.books[p.book] || {}).localized) && !query && filter === 'all' ? MC.page.bookToc(p.book, { root: MC.page.rootPath(), openAll: true }) : null;
      if (!toc) return H('ol', { class: 'lessons' }, ls.map((l) => row(l, query)));
      // каталог презентаций с озвучкой по этой книге — ссылкой над оглавлением
      const pres = MC.presentations ? MC.presentations.list.filter((x) => x.book === p.book) : [];
      if (!pres.length) return toc;
      const cat = H('a', { class: 'pres-cat', href: MC.page.rootPath() + 'presentations/' + p.book + '/index.html' },
        MC.ui.icon('presentation'), H('span', null, T.bookPresentations), H('span', { class: 'n' }, String(pres.length)), MC.ui.icon('arrow', 'go'));
      return H('div', null, cat, toc);
    };

    const render = () => {
      const query = norm(q ? q.value.trim() : '');
      let shown = 0;
      // часть-разбор учебника — в конце программы: её оглавление длинное, а темы курса идут подряд
      const parts = MC.course.parts.filter((p) => !p.book).concat(MC.course.parts.filter((p) => p.book))
        .map((p) => {
          const ls = p.lessons.filter((l) => matches(l, query, filter));
          shown += ls.length;
          if (!ls.length) return null;
          return H(
            'article',
            { class: 'part', id: 'part-' + p.id, 'data-part': p.id },
            H('div', { class: 'part-num', 'aria-hidden': 'true' }, p.id),
            H('div', { class: 'part-body' }, H('h3', null, H('span', { class: 'visually-hidden' }, T.part(p.id) + '. '), p.title), H('p', { class: 'desc' }, p.summary), bookOrList(p, ls, query))
          );
        })
        .filter(Boolean);
      list.replaceChildren(...parts);
      if (empty) empty.hidden = shown > 0;
      chips.forEach((c) => {
        const f = c.dataset.filter;
        c.setAttribute('aria-pressed', String(f === filter));
        const n = MC.course.lessons.filter((l) => matches(l, query, f)).length;
        c.querySelector('small').textContent = n;
      });
      const ready = MC.course.ready();
      const done = ready.filter((l) => MC.progress.isDone(l.id)).length;
      if (stat) {
        stat.querySelector('.t').textContent = T.stat(ready.length, MC.course.lessons.length, done);
        stat.querySelector('.meter i').style.transform = 'scaleX(' + (ready.length ? done / ready.length : 0) + ')';
      }
    };
    chips.forEach((c) =>
      c.addEventListener('click', () => {
        filter = c.dataset.filter;
        render();
      })
    );
    if (q) q.addEventListener('input', render);
    MC.bus.on('progress', render);
    root.addEventListener('storage', (e) => e.key === 'mc:progress' && render()); // отметка в соседней вкладке
    render();
  }

  /** Главная кнопка героя: «Продолжить» с последнего открытого урока или «Начать». */
  function cta() {
    const a = doc.getElementById('start');
    if (!a) return;
    const last = MC.course.byId(MC.progress.last());
    const first = MC.course.ready()[0];
    const target = last && last.status === 'ready' ? last : first;
    if (!target) return;
    a.href = MC.course.href(target.id, MC.page.rootPath());
    a.lastChild.textContent = (last && last.status === 'ready' ? T.continue : T.start) + target.title;
  }

  function init() {
    MC.storage.set('lang', MC.lang); // корневая главная перенаправит на этот язык
    const head = MC.page.header(null);
    doc.body.prepend(head);
    MC.page.wireHeader(head);
    const art = doc.getElementById('hero-art');
    if (art) taylorArt(art);
    formulaMap();
    program();
    cta();
    doc.body.appendChild(MC.page.footer());
    MC.math.render(doc.body);
    MC.bus.emit('pageready', { lesson: null, main: doc.querySelector('main') }); // ИИ-наставник
    if (root.location.hash) {
      const t = doc.getElementById(decodeURIComponent(root.location.hash.slice(1)));
      if (t) setTimeout(() => t.scrollIntoView(), 60);
    }
  }

  MC.home = { init, taylorArt, plural };
})(typeof window !== 'undefined' ? window : globalThis);
