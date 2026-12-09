/* Каталог «Куликов: презентации с озвучкой»: реестр MC.presentations в порядке оглавления книги. */
(function (root) {
  'use strict';
  const MC = root.MC;
  const doc = root.document;
  const H = MC.h;
  const BOOK = 'kulikov';
  const SELF = 'presentations/kulikov/index.html';

  function lessonFor(ch, par, sub) {
    return MC.course.lessons.find((l) => l.status === 'ready' && l.book && l.book.id === BOOK &&
      l.book.chapter === ch && l.book.paragraph === par && (sub ? l.book.sub === sub : !l.book.sub)) || null;
  }

  function card(p, ch, par, sub) {
    const r = MC.page.rootPath();
    const place = MC.presentations.placeLabel(p);
    // где в книге: урок по параграфу (раздел подпараграфа) и, если есть, отдельный урок по подпараграфу
    const where = [];
    const parLesson = lessonFor(p.chapter, p.paragraph, null);
    if (parLesson) where.push(H('a', { class: 'pres-link', href: MC.course.href(parLesson.id, r) + (sub && sub.anchor ? '#' + sub.anchor : '') },
      'Текст книги — урок ' + parLesson.id + (sub ? ', раздел «' + sub.title + '»' : '')));
    const subLesson = p.sub ? lessonFor(p.chapter, p.paragraph, p.sub) : null;
    if (subLesson) where.push(H('a', { class: 'pres-link', href: MC.course.href(subLesson.id, r) }, 'Разбор — урок ' + subLesson.id + ' «' + subLesson.title + '»'));
    const pages = p.pages || (sub && sub.page) || (par && par.page);
    return H('article', { class: 'pres-card', id: p.id },
      H('p', { class: 'pres-place' }, place + (pages ? ' · с. ' + pages : '')),
      H('h3', null, p.title),
      H('p', { class: 'pres-sum' }, p.summary),
      H('p', { class: 'pres-meta' }, [p.scenes ? MC.util.plural(p.scenes, 'сцена', 'сцены', 'сцен') : null, p.minutes ? '≈ ' + p.minutes + ' мин' : null, p.voice ? 'голос ' + p.voice + ', ElevenLabs' : null].filter(Boolean).join(' · ')),
      H('div', { class: 'pres-foot' },
        H('button', { type: 'button', class: 'b1 pres-play', onclick: (e) => MC.presentations.open([p], place, e.currentTarget) }, MC.ui.icon('play'), 'Смотреть'),
        H('a', { class: 'pres-link', href: r + p.href }, 'Страница с конспектом'),
        ...where));
  }

  function build() {
    const book = MC.course.books[BOOK];
    const toc = book.toc;
    const all = MC.presentations.list.filter((p) => p.book === BOOK);
    const out = [H('p', { class: 'pres-count' }, 'В каталоге ' + MC.util.plural(all.length, 'презентация', 'презентации', 'презентаций') + '. Источник: ' + book.cite + '.')];
    for (const c of toc.chapters) {
      const inCh = all.filter((p) => p.chapter === c.n);
      if (!inCh.length) continue;
      const blocks = [];
      for (const p of inCh.filter((x) => x.paragraph == null)) blocks.push(card(p, c, null, null));
      for (const par of c.paragraphs) {
        const inPar = inCh.filter((p) => p.paragraph === par.n);
        if (!inPar.length) continue;
        const cards = [];
        for (const p of inPar.filter((x) => !x.sub)) cards.push(card(p, c, par, null));
        for (const s of par.subs || []) for (const p of inPar.filter((x) => x.sub === s.title)) cards.push(card(p, c, par, s));
        blocks.push(H('section', { class: 'pres-par' }, H('h3', { class: 'pres-ph' }, '§ ' + par.n + '. ' + par.title, H('span', null, 'с. ' + par.page)), cards));
      }
      out.push(H('section', { class: 'pres-ch', id: 'ch-' + c.n }, H('h2', null, H('span', { class: 'pres-chname' }, c.name), c.title), blocks));
    }
    out.push(H('p', { class: 'pres-note' }, 'Цитаты из учебника приводятся дословно, в учебных целях и со ссылкой на источник. Полный текст параграфов с разбором — в уроках части VII.'));
    doc.getElementById('pres-list').replaceChildren(...out);
  }

  function init() {
    MC.storage.set('lang', MC.lang);
    const head = MC.page.header(null, { langHref: (L, r) => (L === 'ru' ? r + SELF : MC.course.home(r, L)) });
    doc.body.prepend(head);
    MC.page.wireHeader(head);
    build();
    doc.body.appendChild(MC.page.footer());
    MC.math.render(doc.body);
    MC.bus.emit('pageready', {
      lesson: null,
      main: doc.getElementById('catalog'),
      page: { id: 'kulikov-presentations', title: 'Куликов: презентации с озвучкой', summary: 'Каталог презентаций с озвучкой по учебнику Куликова.', context: () => '', topic: () => '', label: () => '' },
    });
  }

  MC.app = { init };
})(typeof window !== 'undefined' ? window : globalThis);
