/* =====================================================================================
 * presentations.js — презентации с озвучкой по учебникам (сейчас — Куликов) и их показ на уроках.
 *
 * Реестр MC.presentations.list — источник истины: у каждой презентации место в книге
 *   { book: 'kulikov', chapter: 3, paragraph: 1, sub: 'Конгруэнция' }
 * (sub — подпараграф, как в оглавлении MC.course.books.kulikov.toc; без sub — весь параграф;
 * без paragraph — вся глава). По этому месту:
 *   • в уроке по параграфу — значок рядом с заголовком раздела подпараграфа (section#anchor > h2,
 *     anchor — из оглавления) или, для всего параграфа, рядом с заголовком урока;
 *   • в уроке по подпараграфу (book.sub) — рядом с заголовком урока;
 *   • в оглавлении книги (главная, «Оглавление учебника» на уроке) — значок у подпараграфа/параграфа;
 *   • на странице presentations/kulikov/ — каталог по главам и параграфам.
 * По щелчку — окно со списком презентаций этого места: выбор и «Смотреть» (плеер прямо в окне).
 * Нет презентаций — нет значка. Текст и разметку уроков модуль не меняет: только добавляет кнопку.
 * Презентации — только на русском: на en/uz значков нет.
 *
 * MC.presentations.decks — презентации к статьям и тренажёрам (не по учебнику): у статьи кнопка «Смотреть презентацию» стоит в
 * блоке «Слушать лекцию» (voice.js зовёт deckRow), у тренажёра — под блоком after его страницы. Плеер открывается сразу.
 * ===================================================================================== */
(function (root) {
  'use strict';
  const MC = root.MC;
  const doc = root.document;
  const H = MC.h;

  const list = [
    {
      id: 'kulikov-congruence',
      book: 'kulikov', chapter: 3, paragraph: 1, sub: 'Конгруэнция', pages: '81–82',
      href: 'presentations/kulikov/congruence/index.html',
      title: 'Конгруэнция: когда операцию можно перенести на классы',
      summary: 'Определение конгруэнции, контрпример «знак числа», теорема 1.9 с доказательством и ассоциированная операция; интерактивные таблицы классов и задачи.',
      scenes: 8, minutes: 5, voice: ['Ivan – The Educator', 'Elena Pushkina'],
      added: '2026-12-09',
    },
    {
      id: 'kulikov-congruence-quotes',
      book: 'kulikov', chapter: 3, paragraph: 1, sub: 'Конгруэнция', pages: '81–82',
      href: 'presentations/kulikov/congruence-quotes/index.html',
      title: 'Конгруэнция по цитатам: каждое предложение книги',
      summary: 'Все 12 предложений подраздела по порядку: цитата дословно, что она означает и три примера — остатки по модулю 3, знаки чисел, слова и их длины.',
      scenes: 14, minutes: 14, voice: 'Ivan – The Educator',
      added: '2026-12-09',
    },
    {
      id: 'kulikov-notation',
      book: 'kulikov', chapter: 3, paragraph: 1, sub: 'Аддитивная и мультипликативная формы записи', pages: '80–81',
      href: 'presentations/kulikov/notation/index.html',
      title: 'Сложение и умножение — это язык',
      summary: 'Плюс и точка — два способа записать любую операцию: словарь двух записей, таблицы остатков по модулю 5, множества, функции, законы и дистрибутивность, частые ловушки и живой «переводчик».',
      scenes: 8, minutes: 4, voice: 'Ivan – The Educator',
      added: '2026-12-09',
    },
    {
      id: 'kulikov-notation-quotes',
      book: 'kulikov', chapter: 3, paragraph: 1, sub: 'Аддитивная и мультипликативная формы записи', pages: '80–81',
      href: 'presentations/kulikov/notation-quotes/index.html',
      title: 'Аддитивная и мультипликативная записи по цитатам',
      summary: 'Все 10 предложений подраздела по порядку: цитата дословно, что она означает и три примера — числа, векторы, остатки, множества и функции.',
      scenes: 12, minutes: 11, voice: 'Ivan – The Educator',
      added: '2026-12-09',
    },
  ];

  /** Презентации к статьям: articles — id статей по порядку частей, app — id тренажёра и место кнопки на его странице. */
  const decks = [
    {
      id: 'growth', href: 'presentations/growth/index.html', title: 'Рост функции',
      articles: ['growth', 'critical-points', 'loss-landscape'], app: { id: 'loss', after: '#lecture .gp-parts' },
      scenes: 34, minutes: 14, voice: 'Ivan – The Educator', added: '2026-12-24',
    },
  ];

  // экран проектора со знаком «пуск» — значок презентации
  MC.ui.ICONS.presentation = '<rect x="3" y="4" width="18" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/>' +
    '<path d="M12 16v3.5M8.5 20h7" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M10.3 7.6v4.8l4-2.4z" fill="currentColor"/>';

  const S = {
    btn: 'Презентация с озвучкой',
    btnMany: (n) => 'Презентации с озвучкой · ' + n,
    aria: (where, n) => (n > 1 ? n + ' презентации с озвучкой: ' : 'Презентация с озвучкой: ') + where,
    kicker: 'Презентации с озвучкой',
    play: 'Смотреть',
    page: 'Страница с конспектом',
    all: 'Все презентации по Куликову',
    back: 'К списку',
    separate: 'Открыть отдельно',
    close: 'Закрыть',
    meta: (p) => [p.scenes ? MC.util.plural(p.scenes, 'сцена', 'сцены', 'сцен') : null, p.minutes ? '≈ ' + p.minutes + ' мин' : null, p.voice ? ([].concat(p.voice).length > 1 ? 'голоса: ' : 'голос ') + [].concat(p.voice).join(', ') : null].filter(Boolean).join(' · '),
    deck: 'Смотреть презентацию',
    deckMeta: (n, m) => MC.util.plural(n, 'слайд', 'слайда', 'слайдов') + ' с озвучкой · ' + m + ' мин',
    pick: 'Выберите презентацию и нажмите «Смотреть».',
  };

  const rootPath = () => (MC.page && MC.page.rootPath ? MC.page.rootPath() : (root.MC_BOOT && root.MC_BOOT.root) || './');
  const on = () => MC.lang === 'ru';

  /** Презентации ровно этого места книги. sub: строка — подпараграф, null — весь параграф. */
  function at(book, chapter, paragraph, sub) {
    return list.filter((p) => p.book === book && p.chapter === chapter &&
      (paragraph == null ? p.paragraph == null : p.paragraph === paragraph) &&
      (sub == null ? p.sub == null : p.sub === sub));
  }

  /** Адрес места в книге: «Гл. 3 › § 1 › Конгруэнция». */
  function placeLabel(p) {
    return ['Гл. ' + p.chapter, p.paragraph != null ? '§ ' + p.paragraph : null, p.sub || null].filter(Boolean).join(' › ');
  }

  /* ------------------------------------ окно ------------------------------------ */
  let dlg = null;
  function dialog() {
    if (dlg) return dlg;
    dlg = H('dialog', { class: 'pres-dlg', 'aria-labelledby': 'pres-dlg-title' });
    dlg.addEventListener('close', () => {
      dlg.classList.remove('playing');
      const f = dlg.querySelector('iframe');
      if (f) f.remove(); // остановить звук
      if (dlg._opener && doc.contains(dlg._opener)) dlg._opener.focus();
    });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // щелчок по фону
    root.addEventListener('message', (e) => {
      const f = dlg && dlg.querySelector('iframe');
      if (f && e.source === f.contentWindow && e.data && e.data.type === 'mc-presentation-close') dlg.close();
    });
    doc.body.appendChild(dlg);
    return dlg;
  }

  /** Окно со списком items; now — без выбора, сразу плеер. */
  function open(items, where, opener, now) {
    const d = dialog();
    d._opener = opener || doc.activeElement;
    const r = rootPath();
    let sel = 0;
    const closeBtn = () => H('button', { type: 'button', class: 'pres-x', 'aria-label': S.close, title: S.close, onclick: () => d.close() }, MC.ui.icon('close'));

    function chooser() {
      d.classList.remove('playing');
      const name = MC.util.uid('pres');
      const pageLink = H('a', { class: 'pres-link', href: r + items[sel].href }, S.page);
      const rows = items.map((p, i) => {
        const input = H('input', { type: 'radio', name, value: i, checked: i === sel, onchange: () => { sel = i; pageLink.href = r + items[sel].href; } });
        return H('label', { class: 'pres-item' }, input,
          H('span', { class: 'pres-ic', 'aria-hidden': 'true' }, MC.ui.icon('presentation')),
          H('span', { class: 'pres-txt' },
            H('b', null, p.title),
            H('span', { class: 'pres-sum' }, p.summary),
            H('span', { class: 'pres-meta' }, S.meta(p))));
      });
      const play = H('button', { type: 'button', class: 'b1 pres-play', onclick: () => player() }, MC.ui.icon('play'), S.play);
      // в нативном replaceChildren null стал бы текстом «null»
      d.replaceChildren(...[
        H('div', { class: 'pres-head' },
          H('div', null, H('span', { class: 'pres-kicker' }, S.kicker), H('h2', { id: 'pres-dlg-title' }, where)),
          closeBtn()),
        items.length > 1 ? H('p', { class: 'pres-hint' }, S.pick) : null,
        H('div', { class: 'pres-list', role: 'radiogroup', 'aria-labelledby': 'pres-dlg-title' }, rows),
        H('div', { class: 'pres-foot' }, play, pageLink,
          H('a', { class: 'pres-link', href: r + 'presentations/kulikov/index.html' }, S.all)),
      ].filter(Boolean));
      return play;
    }

    function player() {
      const p = items[sel];
      const frame = H('iframe', { src: r + p.href + '?embed=1' + (p.query || ''), title: p.title, allow: 'autoplay; fullscreen', allowfullscreen: true });
      d.classList.add('playing');
      d.classList.toggle('tall', !!p.articles); // на телефоне под слайдом — субтитры и две строки кнопок
      d.replaceChildren(
        H('div', { class: 'pres-bar' },
          items.length > 1 ? H('button', { type: 'button', class: 'b2 small', onclick: () => chooser().focus() }, MC.ui.icon('back'), S.back) : null,
          H('b', { id: 'pres-dlg-title' }, p.title),
          H('a', { class: 'pres-link', href: r + p.href, target: '_blank', rel: 'noopener' }, S.separate),
          closeBtn()),
        frame);
      frame.focus();
    }

    const play = now ? null : chooser();
    if (now) player();
    if (!d.open) d.showModal();
    if (play) play.focus();
  }

  /** Строка «Смотреть презентацию» для статьи (её часть) или тренажёра (с начала); null — презентации нет. */
  function deckRow(where) {
    if (!on()) return null;
    const p = decks.find((x) => x.articles.includes(where) || (x.app && x.app.id === where));
    if (!p) return null;
    const part = p.articles.indexOf(where) + 1;
    const item = { ...p, query: part > 1 ? '&part=' + part : '' };
    return H('p', { class: 'pres-deck' },
      H('button', { type: 'button', class: 'b2', 'aria-haspopup': 'dialog', onclick: (e) => open([item], p.title, e.currentTarget, true) }, MC.ui.icon('presentation'), S.deck),
      H('span', null, S.deckMeta(p.scenes, p.minutes)));
  }

  /** Тренажёр: строка презентации после своего блока. */
  function decorateApp() {
    const id = doc.documentElement.getAttribute('data-trainer');
    const p = id && decks.find((x) => x.app && x.app.id === id);
    const el = p && doc.querySelector(p.app.after);
    const row = el && deckRow(id);
    if (row) el.after(row);
  }

  /** Кнопка-значок для места в книге; null — презентаций нет. opts.compact — только значок. */
  function button(items, where, opts = {}) {
    if (!on() || !items.length) return null;
    const label = items.length > 1 ? S.btnMany(items.length) : S.btn;
    return H('button', {
      type: 'button', class: 'pres-btn' + (opts.compact ? ' compact' : ''),
      'aria-label': S.aria(where, items.length), title: label, 'aria-haspopup': 'dialog',
      onclick: (e) => { e.preventDefault(); e.stopPropagation(); open(items, where, e.currentTarget); },
    }, MC.ui.icon('presentation'), opts.compact ? null : H('span', null, label));
  }

  /** Значок в оглавлении книги: подпараграф (sub) или параграф (sub = null). */
  function tocMark(book, chapter, paragraph, sub) {
    const items = at(book, chapter, paragraph, sub);
    return button(items, placeLabel({ chapter, paragraph, sub }), { compact: true });
  }

  /** Урок по книге: значки у заголовка урока и у разделов-подпараграфов. */
  function decorate(lesson, main) {
    if (!on() || !lesson || !lesson.book || !lesson.book.chapter || !main) return;
    const b = lesson.book;
    const books = MC.course.books || {};
    const toc = books[b.id] && books[b.id].toc;
    const h1 = doc.querySelector('.lesson-hero h1');
    const place = (sub) => placeLabel({ chapter: b.chapter, paragraph: b.paragraph, sub });
    // заголовок урока: весь параграф или подпараграф, которому посвящён урок
    const top = at(b.id, b.chapter, b.paragraph, b.sub || null);
    const tb = button(top, place(b.sub || null));
    if (tb && h1) h1.appendChild(tb);
    // разделы урока по параграфу — подпараграфы книги (anchor = id раздела)
    if (b.sub || !toc) return;
    const ch = toc.chapters.find((c) => c.n === b.chapter);
    const par = ch && ch.paragraphs.find((p) => p.n === b.paragraph);
    for (const s of (par && par.subs) || []) {
      if (!s.anchor) continue;
      const items = at(b.id, b.chapter, b.paragraph, s.title);
      const h2 = items.length && main.querySelector('section#' + CSS.escape(s.anchor) + ' > h2');
      const btn = h2 && button(items, place(s.title));
      if (btn) h2.appendChild(btn);
    }
  }

  MC.presentations = { list, decks, at, placeLabel, open, button, tocMark, decorate, deckRow };
  if (MC.bus) MC.bus.on('pageready', (e) => { if (e && e.lesson) decorate(e.lesson, e.main); else decorateApp(); });
})(typeof window !== 'undefined' ? window : globalThis);
