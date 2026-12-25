/* Урок 7.1 «Предисловие» (Куликов, «Алгебра и теория чисел», с. 3–4):
 * рисунок 1 «Карта книги» — три части книги по предисловию (главы 1–4, 5–9, 10–17), каждая глава — плитка
 *   шириной в число её страниц; щелчок по плитке — глава, страницы, параграфы и уроки курса по ним;
 *   данные — из оглавления MC.course.bookToc('kulikov') и программы MC.course во время выполнения;
 * рисунок 2 «Расшифровщик ссылок» — ссылка вида «теорема 4.2.6», «теорема 4.2», «§ 5.1» плюс текущая глава →
 *   глава, параграф, номер и урок курса (по правилам с. 4 предисловия).
 * Якоря предложений в таблице KNOWN проверены по страницам уроков (порядковый номер details.sent). */
(function () {
  'use strict';
  const F = MC.fig;
  const H = MC.h;
  const S = MC.svg;

  const T = MC.i18n.pick({
    ru: {
      aria2: 'Схема ссылки: глава, параграф, номер; оранжевым — номер, взятый из текущей главы',
      boxCh: 'глава', boxPar: 'параграф', boxNo: 'номер', fromCur: 'из текущей главы', fromRef: 'из ссылки',
      fig: (n) => 'Рисунок ' + n,
      t1: 'Карта книги: три части, семнадцать глав',
      t2: 'Расшифровщик ссылок',
      aria1: 'Карта книги: главы как плитки, ширина плитки — число страниц главы',
      all: 'вся книга', part: (r) => 'часть ' + r,
      partHead: (r, a, b, p0, p1) => 'Часть ' + r + ' · главы ' + a + '–' + b + ' · с. ' + p0 + '–' + p1,
      front: 'Предисловие', frontShort: 'Предисл.',
      rParts: 'частей', rCh: 'глав', rPar: 'параграфов', rPages: 'страниц', rLessons: 'уроков курса',
      tileAria: (n, t) => 'Глава ' + n + ': ' + t,
      hint: 'Щёлкните по плитке главы — здесь появятся её страницы, параграфы и уроки курса.',
      chInfo: (name, title, p0, p1, np) => name + ' «' + title + '», с. ' + p0 + '–' + p1 + ', ' + MC.i18n.count(np, { ru: ['параграф', 'параграфа', 'параграфов'] }) + '.',
      inPart: (r) => ' Часть ' + r + ' книги.',
      frontInfo: 'Предисловие, с. 3–4: цель курса, три части книги и система ссылок. Его разбирает этот урок — ',
      partInfo: (r, what) => 'Часть ' + r + ': ' + what,
      what: ['элементы логики, множества и отношения, алгебры и алгебраические системы, основные числовые системы.', 'линейная алгебра: от арифметических векторных пространств до линейного программирования.', 'группы, теория чисел, кольца и кольца полиномов, элементы теории полей.'],
      bookInfo: (c, p) => 'Вся книга: предисловие, ' + MC.i18n.count(c, { ru: ['глава', 'главы', 'глав'] }) + ' и ' + MC.i18n.count(p, { ru: ['параграф', 'параграфа', 'параграфов'] }) + ', литература и предметный указатель. Выберите часть или щёлкните по главе.',
      here: 'вы здесь',
      t2input: 'ссылка', cur: 'текущая глава', ex: 'примеры',
      rCh2: 'глава', rPar2: 'параграф', rNo: 'номер', rLesson: 'урок',
      bad: 'Не понял ссылку. Пишите как в книге: «теорема 4.2.6», «следствие 2.3», «§ 5.1».',
      one: 'Одного номера мало: у теоремы, предложения или следствия нужны хотя бы номер параграфа и номер в параграфе («теорема 4.2»).',
      many: 'Слишком много номеров: в книге их не больше трёх (глава, параграф, номер).',
      noCh: (c) => 'В книге 17 глав, главы ' + c + ' нет.',
      noPar: (c, n, p) => 'В главе ' + c + ' всего ' + MC.i18n.count(n, { ru: ['параграф', 'параграфа', 'параграфов'] }) + ', § ' + p + ' нет.',
      kinds: { thm: 'теорема', par: 'параграф' },
      two: (w, a, b, c) => 'Два номера — ссылка внутри главы: § ' + a + ', ' + w + ' ' + b + ' текущей главы ' + c + '.',
      three: (w, c, a, b) => 'Три номера — ссылка в другую главу: глава ' + c + ', § ' + a + ', ' + w + ' ' + b + '.',
      parOne: (a, c) => 'Один номер после «§» — параграф ' + a + ' той же главы ' + c + '.',
      parTwo: (c, a) => 'Два номера после «§» — параграф другой главы: глава ' + c + ', § ' + a + '.',
      where: (name, title, pn, ptitle, page) => ' ' + name + ' «' + title + '», § ' + pn + ' «' + ptitle + '» (с. ' + page + ').',
      forms: (w, c, a, b) => ' Внутри главы ' + c + ' ' + (/^(теорема|лемма)$/.test(w) ? 'её' : 'его') + ' пишут «' + w + ' ' + a + '.' + b + '», в остальных главах — «' + w + ' ' + c + '.' + a + '.' + b + '».',
      known: (role) => ' В книге это ' + role + ' — номер общий для теорем, предложений, следствий и лемм параграфа.',
      lessonIs: 'Урок курса: ',
      sentIs: (n) => ', предложение № ' + n,
      noNo: '—',
    },
    en: {
      aria2: 'Scheme of the reference: chapter, section, number; orange — taken from the current chapter',
      boxCh: 'chapter', boxPar: 'section', boxNo: 'number', fromCur: 'from the current chapter', fromRef: 'from the reference',
      fig: (n) => 'Figure ' + n,
      t1: 'Map of the book: three parts, seventeen chapters',
      t2: 'Reference decoder',
      aria1: 'Map of the book: chapters as tiles, tile width is the number of pages',
      all: 'whole book', part: (r) => 'part ' + r,
      partHead: (r, a, b, p0, p1) => 'Part ' + r + ' · chapters ' + a + '–' + b + ' · pp. ' + p0 + '–' + p1,
      front: 'Preface', frontShort: 'Pref.',
      rParts: 'parts', rCh: 'chapters', rPar: 'sections', rPages: 'pages', rLessons: 'course lessons',
      tileAria: (n, t) => 'Chapter ' + n + ': ' + t,
      hint: 'Click a chapter tile to see its pages, sections and course lessons.',
      chInfo: (name, title, p0, p1, np) => name + ' “' + title + '”, pp. ' + p0 + '–' + p1 + ', ' + MC.i18n.count(np, { en: ['section', 'sections'] }) + '.',
      inPart: (r) => ' Part ' + r + ' of the book.',
      frontInfo: 'Preface, pp. 3–4: the aim of the course, the three parts of the book and the system of references. It is covered in this lesson — ',
      partInfo: (r, what) => 'Part ' + r + ': ' + what,
      what: ['logic, sets and relations, algebras and algebraic systems, the basic number systems.', 'linear algebra: from arithmetic vector spaces to linear programming.', 'groups, number theory, rings and polynomial rings, elements of field theory.'],
      bookInfo: (c, p) => 'The whole book: preface, ' + c + ' chapters and ' + p + ' sections, references and index. Choose a part or click a chapter.',
      here: 'you are here',
      t2input: 'reference', cur: 'current chapter', ex: 'examples',
      rCh2: 'chapter', rPar2: 'section', rNo: 'number', rLesson: 'lesson',
      bad: 'Could not parse the reference. Write it as in the book: “теорема 4.2.6”, “следствие 2.3”, “§ 5.1”.',
      one: 'One number is not enough: a theorem needs at least the section number and its number in the section (“теорема 4.2”).',
      many: 'Too many numbers: the book uses at most three (chapter, section, number).',
      noCh: (c) => 'The book has 17 chapters; there is no chapter ' + c + '.',
      noPar: (c, n, p) => 'Chapter ' + c + ' has ' + MC.i18n.count(n, { en: ['section', 'sections'] }) + '; there is no § ' + p + '.',
      kinds: { thm: 'theorem', par: 'section' },
      two: (w, a, b, c) => 'Two numbers — a reference within the chapter: § ' + a + ', ' + w + ' ' + b + ' of the current chapter ' + c + '.',
      three: (w, c, a, b) => 'Three numbers — a reference to another chapter: chapter ' + c + ', § ' + a + ', ' + w + ' ' + b + '.',
      parOne: (a, c) => 'One number after “§” — section ' + a + ' of the same chapter ' + c + '.',
      parTwo: (c, a) => 'Two numbers after “§” — a section of another chapter: chapter ' + c + ', § ' + a + '.',
      where: (name, title, pn, ptitle, page) => ' ' + name + ' “' + title + '”, § ' + pn + ' “' + ptitle + '” (p. ' + page + ').',
      forms: (w, c, a, b) => ' Within chapter ' + c + ' it is written “' + w + ' ' + a + '.' + b + '”, elsewhere “' + w + ' ' + c + '.' + a + '.' + b + '”.',
      known: (role) => ' In the book this is ' + role + ' — theorems, propositions, corollaries and lemmas share one counter.',
      lessonIs: 'Course lesson: ',
      sentIs: (n) => ', sentence No. ' + n,
      noNo: '—',
    },
    uz: {
      aria2: 'Havola sxemasi: bob, paragraf, raqam; to‘q sariq — joriy bobdan olingan',
      boxCh: 'bob', boxPar: 'paragraf', boxNo: 'raqam', fromCur: 'joriy bobdan', fromRef: 'havoladan',
      fig: (n) => n + '-rasm',
      t1: 'Kitob xaritasi: uch qism, o‘n yetti bob',
      t2: 'Havolalarni ochuvchi',
      aria1: 'Kitob xaritasi: boblar plitkalar ko‘rinishida, plitka eni — bob sahifalari soni',
      all: 'butun kitob', part: (r) => r + '-qism',
      partHead: (r, a, b, p0, p1) => r + '-qism · ' + a + '–' + b + '-boblar · ' + p0 + '–' + p1 + '-betlar',
      front: 'So‘zboshi', frontShort: 'So‘zb.',
      rParts: 'qism', rCh: 'bob', rPar: 'paragraf', rPages: 'bet', rLessons: 'kurs darsi',
      tileAria: (n, t) => n + '-bob: ' + t,
      hint: 'Bob plitkasini bosing — uning betlari, paragraflari va kurs darslari shu yerda chiqadi.',
      chInfo: (name, title, p0, p1, np) => name + ' «' + title + '», ' + p0 + '–' + p1 + '-betlar, ' + np + ' ta paragraf.',
      inPart: (r) => ' Kitobning ' + r + '-qismi.',
      frontInfo: 'So‘zboshi, 3–4-betlar: kurs maqsadi, kitobning uch qismi va havolalar tizimi. Uni shu dars tahlil qiladi — ',
      partInfo: (r, what) => r + '-qism: ' + what,
      what: ['mantiq elementlari, to‘plamlar va munosabatlar, algebralar va algebraik sistemalar, asosiy son sistemalari.', 'chiziqli algebra: arifmetik vektor fazolardan chiziqli dasturlashgacha.', 'gruppalar, sonlar nazariyasi, halqalar va polinomlar halqalari, maydonlar nazariyasi elementlari.'],
      bookInfo: (c, p) => 'Butun kitob: so‘zboshi, ' + c + ' bob va ' + p + ' paragraf, adabiyot va predmet ko‘rsatkichi. Qismni tanlang yoki bobni bosing.',
      here: 'siz shu yerdasiz',
      t2input: 'havola', cur: 'joriy bob', ex: 'misollar',
      rCh2: 'bob', rPar2: 'paragraf', rNo: 'raqam', rLesson: 'dars',
      bad: 'Havola tushunilmadi. Shunday yozing: «4.2.6-teorema», «2.3-natija», «5.1-§».',
      one: 'Bitta raqam yetmaydi: teorema uchun kamida paragraf raqami va paragrafdagi raqami kerak («4.2-teorema»).',
      many: 'Raqamlar juda ko‘p: kitobda ular uchtadan oshmaydi (bob, paragraf, raqam).',
      noCh: (c) => 'Kitobda 17 bob bor, ' + c + '-bob yo‘q.',
      noPar: (c, n, p) => c + '-bobda ' + n + ' ta paragraf bor, ' + p + '-§ yo‘q.',
      kinds: { thm: 'teorema', par: 'paragraf' },
      two: (w, a, b, c) => 'Ikki raqam — bob ichidagi havola: joriy ' + c + '-bobning ' + a + '-§, ' + b + '-' + w + '.',
      three: (w, c, a, b) => 'Uch raqam — boshqa bobga havola: ' + c + '-bob, ' + a + '-§, ' + b + '-' + w + '.',
      parOne: (a, c) => '«§» dan keyin bitta raqam — shu ' + c + '-bobning ' + a + '-paragrafi.',
      parTwo: (c, a) => '«§» dan keyin ikki raqam — boshqa bob paragrafi: ' + c + '-bob, ' + a + '-§.',
      where: (name, title, pn, ptitle, page) => ' ' + name + ' «' + title + '», ' + pn + '-§ «' + ptitle + '» (' + page + '-bet).',
      forms: (w, c, a, b) => ' ' + c + '-bob ichida u «' + a + '.' + b + '-' + w + '», boshqa boblarda «' + c + '.' + a + '.' + b + '-' + w + '» deb yoziladi.',
      known: (role) => ' Kitobda bu — ' + role + '; teoremalar, tasdiqlar, natijalar va lemmalar raqami umumiy.',
      lessonIs: 'Kurs darsi: ',
      sentIs: (n) => ', ' + n + '-jumla',
      noNo: '—',
    },
  });

  /* Запись ссылок на языке страницы: слово и номер, «§», страница; по-узбекски номер стоит перед словом — «4.2.6-teorema». */
  const UZ = MC.lang === 'uz';
  const WORDS = { теорема: 'teorema', следствие: 'natija', предложение: 'tasdiq', лемма: 'lemma', свойство: 'xossa' };
  const word = (w) => (UZ ? WORDS[w] || w : w);
  const parText = (n) => (UZ ? n + '-§' : '§ ' + n);
  const refText = (ref) => {
    const [w, n] = ref.split(' ');
    return UZ ? (w === '§' ? parText(n) : n + '-' + word(w)) : ref;
  };
  const roleText = (role) => (UZ ? role.replace(/^(\S+) ([\d.]+)/, (_, w, n) => n + '-' + word(w)).replace('(теорема двойственности)', '(ikkilanganlik teoremasi)') : role);

  /* Части книги — по предисловию (с. 3–4): главы 1–4, 5–9, 10–17. */
  const PARTS = [{ r: 'I', a: 1, b: 4 }, { r: 'II', a: 5, b: 9 }, { r: 'III', a: 10, b: 17 }];
  /* Проверенные места: «глава.параграф.номер» → урок, номер предложения на его странице, роль в книге. */
  const KNOWN = {
    '4.2.6': { id: '7.19', s: 52, role: 'теорема 2.6' },
    '4.2.9': { id: '7.19', s: 66, role: 'теорема 2.9' },
    '4.4.2': { id: '7.21', s: 60, role: 'теорема 4.2' },
    '9.2.7': { id: '7.47', s: 40, role: 'теорема 2.7 (теорема двойственности)' },
    '11.3.5': { id: '7.55', s: 60, role: 'следствие 3.5' },
    '13.1.6': { id: '7.64', s: 95, role: 'теорема 1.6' },
    '13.3.11': { id: '7.66', s: 76, role: 'предложение 3.11' },
    '14.3.5': { id: '7.70', s: 42, role: 'лемма 3.5' },
    '17.2.5': { id: '7.80', s: 57, role: 'теорема 2.5' },
    '17.4.2': { id: '7.82', s: 27, role: 'следствие 4.2' },
    '7.5.1': { id: '7.39', s: 6, role: 'предложение 5.1' },
  };

  const width = (fig) => MC.util.clamp(Math.round(fig.plot.clientWidth || 720), 300, 720);
  function onResize(fn) {
    let rt = 0;
    let last = 0;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => {
        const w = window.innerWidth;
        if (w !== last) {
          last = w;
          fn();
        }
      }, 120);
    });
  }
  const root = () => (MC.page && MC.page.rootPath ? MC.page.rootPath() : '../../');
  const lessonLink = (l, hash) => H('a', { href: MC.course.href(l.id, root()) + (hash || '') }, l.id + ' «' + l.title + '»');

  /** Главы книги с границами страниц, параграфами и уроками курса — из оглавления. */
  function chapters() {
    const toc = MC.course.bookToc('kulikov');
    if (!toc) return null;
    const end = toc.back.length ? toc.back[0].page - 1 : null;
    const ch = toc.chapters.map((c, i, arr) => {
      const p0 = c.paragraphs[0].page;
      const p1 = i < arr.length - 1 ? arr[i + 1].paragraphs[0].page - 1 : end;
      const ls = [];
      for (const p of c.paragraphs) {
        if (p.lesson && p.lesson.status === 'ready') ls.push(p.lesson);
        for (const e of p.extras) if (e.status === 'ready') ls.push(e);
      }
      return { n: c.n, name: c.name, title: c.title, p0, p1, pages: p1 - p0 + 1, pars: c.paragraphs, lessons: ls };
    });
    const front = toc.front[0] || null;
    return { ch, front };
  }

  /* ------------------- Рисунок 1: карта книги ------------------- */
  MC.widget('bookmap', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 1), title: T.t1 });
    const data = chapters();
    if (!data) return;
    let part = -1; // −1 — вся книга
    let sel = null; // номер главы или 'front'
    const seg = F.seg([{ value: -1, label: T.all }, ...PARTS.map((p, i) => ({ value: i, label: T.part(p.r) }))], part, (v) => {
      part = v;
      sel = null;
      draw();
    });
    fig.controls.append(seg.el);
    const ro = F.readout(fig.readout, [
      { key: 'ch', label: T.rCh },
      { key: 'par', label: T.rPar },
      { key: 'pg', label: T.rPages },
      { key: 'ls', label: T.rLessons },
    ]);
    const info = H('div', { class: 'fig-note' });
    fig.note.replaceWith(info);

    const partOf = (n) => PARTS.findIndex((p) => n >= p.a && n <= p.b);
    const maxPages = Math.max(...PARTS.map((p) => data.ch.filter((c) => c.n >= p.a && c.n <= p.b).reduce((s, c) => s + c.pages, 0)));

    function tile(svg, x, y, w, h, label, on, aria, pick, key) {
      const g = S('g', { class: 'cell-g', tabindex: '0', role: 'button', 'aria-pressed': String(on), 'aria-label': aria, 'data-key': key });
      g.appendChild(S('rect', { class: 'cell' + (on ? ' on' : ''), x: x + 1.5, y: y + 1.5, width: Math.max(4, w - 3), height: h - 3, rx: 4 }));
      const t = S('text', { class: 'cv', x: x + w / 2, y: y + h / 2 }, label);
      t.style.fontSize = (w < 34 || label.length > 3 ? 14 : 17) + 'px';
      if (on) t.style.fill = 'var(--accent)';
      g.appendChild(t);
      g.addEventListener('click', pick);
      g.addEventListener('keydown', (ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          pick();
        }
      });
      svg.appendChild(g);
    }

    function draw() {
      const focusKey = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-key');
      const W = width(fig);
      const pad = 2;
      const rowH = 40;
      const headH = 22;
      const k = (W - 2 * pad) / maxPages;
      const H0 = headH + rowH + 10 + PARTS.length * (headH + rowH + 10);
      const svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H0, class: 'pl', role: 'group', 'aria-label': T.aria1 });
      let y = 0;
      // предисловие — до первой части
      if (data.front) {
        const t = S('text', { x: pad, y: y + 15 }, T.front + ' · ' + (UZ ? '3–4-betlar' : 'с. 3–4'));
        svg.appendChild(t);
        y += headH;
        const fw = Math.max(110, 2 * k);
        tile(svg, pad, y, fw, rowH, T.frontShort, sel === 'front', T.front, () => {
          sel = 'front';
          draw();
        }, 'front');
        y += rowH + 10;
      }
      PARTS.forEach((p, i) => {
        const cs = data.ch.filter((c) => c.n >= p.a && c.n <= p.b);
        const head = S('text', { x: pad, y: y + 15 }, T.partHead(p.r, p.a, p.b, cs[0].p0, cs[cs.length - 1].p1));
        if (part === i) {
          head.style.fill = 'var(--accent)';
          head.style.fontWeight = '600';
        }
        svg.appendChild(head);
        y += headH;
        if (part === i) {
          const total = cs.reduce((s, c) => s + c.pages, 0);
          const band = S('rect', { class: 'area', x: 0, y: y - 2, width: total * k + 2 * pad, height: rowH + 4, rx: 4 });
          band.style.pointerEvents = 'none';
          svg.appendChild(band);
        }
        let x = pad;
        for (const c of cs) {
          const w = c.pages * k;
          tile(svg, x, y, w, rowH, String(c.n), sel === c.n, T.tileAria(c.n, c.title), () => {
            sel = c.n;
            part = partOf(c.n);
            seg.set(part);
            draw();
          }, 'ch' + c.n);
          x += w;
        }
        y += rowH + 10;
      });
      fig.plot.replaceChildren(svg);
      if (focusKey) {
        const g = svg.querySelector('[data-key="' + focusKey + '"]');
        if (g) g.focus({ preventScroll: true });
      }

      // табло и пояснение
      const scope = sel && sel !== 'front' ? data.ch.filter((c) => c.n === sel) : part >= 0 ? data.ch.filter((c) => c.n >= PARTS[part].a && c.n <= PARTS[part].b) : data.ch;
      ro.set('ch', String(scope.length));
      ro.set('par', String(scope.reduce((s, c) => s + c.pars.length, 0)));
      ro.set('pg', String(scope.reduce((s, c) => s + c.pages, 0)));
      ro.set('ls', String(scope.reduce((s, c) => s + c.lessons.length, 0)), 'accent');
      info.replaceChildren();
      if (sel === 'front') {
        const l = data.front.lesson;
        info.append(T.frontInfo);
        if (l) info.append(lessonLink(l), ' · ' + T.here);
        ro.set('ch', '0');
        ro.set('par', '0');
        ro.set('pg', '2');
        ro.set('ls', l ? '1' : '0', 'accent');
      } else if (sel) {
        const c = data.ch.find((x) => x.n === sel);
        info.append(T.chInfo(c.name, c.title, c.p0, c.p1, c.pars.length) + T.inPart(PARTS[partOf(c.n)].r));
        const ul = H('ul', { class: 'bm-list' });
        for (const p of c.pars) {
          const li = H('li', null, parText(p.n) + '. ' + p.title + (UZ ? ' (' + p.page + '-bet)' : ' (с. ' + p.page + ')'));
          const ls = [p.lesson, ...p.extras].filter((l) => l && l.status === 'ready');
          ls.forEach((l, j) => li.append(j ? ', ' : ' — ', lessonLink(l)));
          ul.append(li);
        }
        info.append(ul);
      } else if (part >= 0) {
        info.append(T.partInfo(PARTS[part].r, T.what[part]) + ' ' + T.hint);
      } else {
        info.append(T.bookInfo(data.ch.length, data.ch.reduce((s, c) => s + c.pars.length, 0)));
      }
    }
    draw();
    onResize(draw);
  });

  /* ------------------- Рисунок 2: расшифровщик ссылок ------------------- */
  const WORD = /^(§|теорем\S*|следстви\S*|предложени\S*|лемм\S*|свойств\S*)?\s*(\d+(?:\s*\.\s*\d+)*)\.?$/;
  /** Узбекская запись («4.2.6-teorema», «5.1-§») → «слово номер», как в книге. */
  const fromUz = (s) => {
    const m = /^(\d+(?:\s*\.\s*\d+)*)\s*-?\s*(§|teorema|natija|tasdiq|lemma|xossa)\S*$/.exec(s) || /^(?:(§|teorema|natija|tasdiq|lemma|xossa)\S*\s*)(\d+(?:\s*\.\s*\d+)*)$/.exec(s);
    if (!m) return s;
    const [w, n] = /^\d/.test(m[1]) ? [m[2], m[1]] : [m[1], m[2]];
    return (Object.keys(WORDS).find((k) => WORDS[k] === w) || w) + ' ' + n;
  };
  const base = (w) => {
    if (!w) return 'теорема';
    if (/^теорем/.test(w)) return 'теорема';
    if (/^следстви/.test(w)) return 'следствие';
    if (/^предложени/.test(w)) return 'предложение';
    if (/^лемм/.test(w)) return 'лемма';
    if (/^свойств/.test(w)) return 'свойство';
    return w;
  };

  /** Разбор ссылки: {err} или {kind: 'par'|'thm', word, ch, par, no, nums}. */
  function parse(str, cur) {
    const s = String(str || '').toLowerCase().replace(/ё/g, 'е').replace(/[«»"“”]/g, '').replace(/\s+/g, ' ').trim();
    const m = WORD.exec(UZ ? fromUz(s) : s);
    if (!m) return { err: T.bad };
    const nums = m[2].split('.').map((x) => parseInt(x.trim(), 10));
    if (m[1] === '§') {
      if (nums.length === 1) return { kind: 'par', ch: cur, par: nums[0], nums };
      if (nums.length === 2) return { kind: 'par', ch: nums[0], par: nums[1], nums };
      return { err: T.many };
    }
    const word = base(m[1]);
    if (nums.length === 1) return { err: T.one };
    if (nums.length === 2) return { kind: 'thm', word, ch: cur, par: nums[0], no: nums[1], nums };
    if (nums.length === 3) return { kind: 'thm', word, ch: nums[0], par: nums[1], no: nums[2], nums };
    return { err: T.many };
  }

  MC.widget('refdecoder', (el, cfg) => {
    const fig = F.shell(el, { kicker: T.fig(cfg.fig || 2), title: T.t2 });
    const data = chapters();
    if (!data) return;
    const input = H('input', { type: 'text', class: 'rd-input', value: cfg.ref || refText('теорема 4.2.6'), 'aria-label': T.t2input, spellcheck: 'false', autocomplete: 'off' });
    input.style.cssText = 'width: 100%; max-width: 260px; height: 32px; padding: 0 10px; border: 1px solid var(--line2); border-radius: 4px; background: var(--card); color: var(--fg); font: inherit; font-size: 15px;';
    const lab = H('label', { class: 'ctl' }, H('span', null, T.t2input), input);
    const cur = F.slider({ label: T.cur, min: 1, max: 17, step: 1, value: cfg.ch || 17, fmt: (v) => String(Math.round(v)), oninput: draw });
    const EX = [
      { ref: 'теорема 4.2.6', ch: 17 },
      { ref: 'теорема 4.2', ch: 4 },
      { ref: 'следствие 11.3.5', ch: 12 },
      { ref: 'лемма 14.3.5', ch: 17 },
      { ref: '§ 5.1', ch: 7 },
      { ref: '§ 1', ch: 11 },
      { ref: 'теорема 2.5', ch: 17 },
    ];
    const ex = F.seg(EX.map((e, i) => ({ value: i, label: refText(e.ref) })), -1, (i) => {
      input.value = refText(EX[i].ref);
      cur.set(EX[i].ch);
      draw();
    }, T.ex);
    ex.el.style.flexWrap = 'wrap';
    ex.el.style.height = 'auto';
    fig.controls.append(lab, cur.el, ex.el);
    input.addEventListener('input', () => {
      ex.set(-1);
      draw();
    });
    const ro = F.readout(fig.readout, [
      { key: 'c', label: T.rCh2 },
      { key: 'p', label: T.rPar2 },
      { key: 'n', label: T.rNo },
      { key: 'l', label: T.rLesson },
    ]);

    /** Схема: три ячейки «глава › параграф › номер»; синие — номера из ссылки, оранжевые — из текущей главы. */
    function scheme(r, ok) {
      const W = width(fig);
      const Hh = 96;
      const svg = S('svg', { viewBox: '0 0 ' + W + ' ' + Hh, class: 'pl', role: 'img', 'aria-label': T.aria2 });
      const cells = [
        { lab: T.boxCh, v: r && !r.err ? r.ch : null, cur: r && !r.err && (r.kind === 'par' ? r.nums.length === 1 : r.nums.length === 2) },
        { lab: T.boxPar, v: r && !r.err ? r.par : null, cur: false },
        { lab: T.boxNo, v: r && !r.err && r.kind === 'thm' ? r.no : null, cur: false, skip: r && !r.err && r.kind === 'par' },
      ];
      const gap = 26;
      const cw = (W - 2 * gap - 4) / 3;
      cells.forEach((c, i) => {
        const x = 2 + i * (cw + gap);
        const rect = S('rect', { class: 'cell' + (ok && c.v != null ? ' on' : ''), x, y: 18, width: cw, height: 44, rx: 4 });
        if (ok && c.cur) rect.style.stroke = 'var(--warm)';
        svg.appendChild(rect);
        svg.appendChild(S('text', { x: x + cw / 2, y: 12, 'text-anchor': 'middle' }, c.lab));
        const t = S('text', { class: 'cv', x: x + cw / 2, y: 40 }, ok && c.v != null ? String(c.v) : '—');
        if (ok && c.v != null) t.style.fill = c.cur ? 'var(--warm)' : 'var(--accent)';
        svg.appendChild(t);
        if (ok && c.v != null) svg.appendChild(S('text', { x: x + cw / 2, y: 80, 'text-anchor': 'middle' }, c.cur ? T.fromCur : T.fromRef));
        if (i < 2) svg.appendChild(S('text', { class: 'cv ch', x: x + cw + gap / 2, y: 40 }, '›'));
      });
      fig.plot.replaceChildren(svg);
    }

    function draw() {
      const c0 = Math.round(cur.get());
      const r = parse(input.value, c0);
      scheme(r, false);
      const note = fig.note;
      note.replaceChildren();
      note.className = 'fig-note';
      const fail = (msg) => {
        ['c', 'p', 'n', 'l'].forEach((k) => ro.set(k, T.noNo));
        note.append(msg);
        note.classList.add('warn');
        note.style.color = 'var(--warm)';
      };
      note.style.color = '';
      if (r.err) return fail(r.err);
      const ch = data.ch.find((x) => x.n === r.ch);
      if (!ch) return fail(T.noCh(r.ch));
      const par = ch.pars.find((p) => p.n === r.par);
      if (!par) return fail(T.noPar(ch.n, ch.pars.length, r.par));
      scheme(r, true);
      ro.set('c', String(ch.n), 'accent');
      ro.set('p', parText(par.n), 'accent');
      ro.set('n', r.kind === 'thm' ? String(r.no) : T.noNo, r.kind === 'thm' ? 'accent' : '');
      let text;
      if (r.kind === 'par') text = r.nums.length === 1 ? T.parOne(par.n, ch.n) : T.parTwo(ch.n, par.n);
      else text = r.nums.length === 2 ? T.two(word(r.word), par.n, r.no, ch.n) : T.three(word(r.word), ch.n, par.n, r.no);
      text += T.where(ch.name, ch.title, par.n, par.title, par.page);
      if (r.kind === 'thm') text += T.forms(word(r.word), ch.n, par.n, r.no);
      const key = ch.n + '.' + par.n + '.' + r.no;
      // свойства нумеруются отдельно от теорем (в § 5.1: теорема 1.1, свойства 1.1–1.5) — проверенные места их не касаются
      const known = r.kind === 'thm' && r.word !== 'свойство' ? KNOWN[key] : null;
      if (known && known.role.split(' ')[0] !== r.word) text += T.known(roleText(known.role));
      note.append(text + ' ');
      const l = par.lesson && par.lesson.status === 'ready' ? par.lesson : null;
      ro.set('l', l ? l.id : T.noNo, l ? 'accent' : '');
      if (l) {
        note.append(T.lessonIs, lessonLink(l, known && known.id === l.id ? '#s' + known.s : ''));
        if (known && known.id === l.id) note.append(T.sentIs(known.s));
        note.append('.');
      }
    }
    draw();
    onResize(draw);
  });
})();
